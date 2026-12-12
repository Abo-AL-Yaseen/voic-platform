import { IsNull } from "typeorm";
import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import type { DataSource, EntityManager } from "typeorm";
import { CatalogPackage, CatalogTerm, CatalogTranslation } from "../catalog/catalog.entities.js";
import { ContentDocument, ContentMedia, ContentRevision, type ContentBody } from "./content.entities.js";
import { editorLock, recordRevision } from "./content.service.js";
import { germanContentAvailable, validateContent } from "./content.validation.js";

type TextPatch = { expected: string; de: string };
type Patch = {
  expected?: Record<string, unknown>;
  de?: ContentBody;
  previousGermanIngredients?: Record<string, string>;
  previousGermanSteps?: string[];
  previousGermanTime?: string;
  texts?: Record<string, TextPatch>;
  rows?: { columns: number[]; expected: string[][]; de: string[][] };
};

const containers: Record<string, string> = { tin: "Dose", drum: "Fass", carton: "Karton" };
const equal = isDeepStrictEqual;

function translateRevision(body: ContentBody, patch: Patch, kind: string): boolean {
  for (const [key, expected] of Object.entries(patch.expected ?? {})) {
    const value = key === "ingredients" && kind === "recipes"
      ? body.ingredients.map((i: ContentBody) => [i.nameEn, i.unitEn, i.amount ?? null])
      : body[key];
    if (!equal(value ?? null, expected)) return false;
  }
  for (const [key, text] of Object.entries(patch.texts ?? {})) {
    const field = body.texts[key];
    if (!field || field.en !== text.expected || (field.de && field.de !== text.de)) return false;
    field.de = text.de;
  }
  if (patch.rows) {
    const { columns, expected, de } = patch.rows;
    if (!equal(body.rows.map((r: string[]) => columns.map((i) => r[i])), expected) ||
        (body.rowsDe?.length && !equal(body.rowsDe, de))) return false;
    body.rowsDe = de;
  }
  for (const [key, value] of Object.entries(patch.de ?? {})) {
    if (key === "ingredients" && kind === "recipes") {
      for (const [i, ingredient] of body.ingredients.entries()) {
        for (const [field, text] of Object.entries(value[i])) {
          const previous = field === "nameDe" ? patch.previousGermanIngredients?.[i] : undefined;
          if (ingredient[field] && ingredient[field] !== text && ingredient[field] !== previous) return false;
          ingredient[field] = text;
        }
      }
    } else {
      const previous = key === "stepsDe" ? patch.previousGermanSteps : key === "knownTimeDe" ? patch.previousGermanTime : undefined;
      if (body[key] && !equal(body[key], value) && !equal(body[key], previous)) return false;
      body[key] = value;
    }
  }
  if (kind === "products") {
    for (const p of body.packages) {
      const label = containers[String(p.packagingEn ?? "").trim().toLowerCase()];
      if (label && !p.packagingDe) p.packagingDe = label;
    }
  }
  return true;
}

async function updatePublicLabels(m: EntityManager, d: ContentDocument, b: ContentBody) {
  if (d.kind === "products") {
    const value = (text: string | null, approved = true) =>
      ({ value: text || null, published: !!text && approved });
    await m.insert(CatalogTranslation, {
      productId: d.id, locale: "de", published: true,
      fields: {
        name: value(b.nameDe), description: value(b.descriptionDe),
        ingredients: value(b.ingredientsDe, b.ingredientsApproved),
        aliases: { value: [], published: false },
      },
    });
    for (const pack of b.packages) {
      if (pack.packagingDe)
        await m.update(CatalogPackage, { id: pack.id, productId: d.id, packagingDe: IsNull() },
          { packagingDe: pack.packagingDe });
    }
  } else if (d.kind === "categories" || d.kind === "uses") {
    await m.update(CatalogTerm, { id: d.id, kind: d.kind === "categories" ? "category" : "usage" },
      { de: b.de });
  }
  const label = b.titleDe ?? b.nameDe;
  const expectedLabel = b.titleEn ?? b.nameEn;
  if (b.image && label) {
    const media = await m.findOneBy(ContentMedia, { url: b.image });
    if (media && !media.altDe && !media.archived && media.source === "original" && media.altEn === expectedLabel) {
      await m.update(ContentMedia, { id: media.id, version: media.version },
        { altDe: label, version: media.version + 1 });
    }
  }
}

export async function importGermanContent(source: DataSource, apply = false) {
  const baseline: Record<string, Patch> = JSON.parse(readFileSync("data/german-baseline.json", "utf8"));
  return source.transaction(async (m) => {
    await editorLock(m);
    const updated: string[] = [], unchanged: string[] = [], conflicts: string[] = [];
    for (const [key, patch] of Object.entries(baseline)) {
      const d = await m.findOneBy(ContentDocument, { key });
      if (!d || d.archived || d.approvalScope !== "development" || !d.publishedId ||
          d.reviewId || d.draftId !== d.publishedId) {
        conflicts.push(key);
        continue;
      }
      const previous = await m.findOneByOrFail(ContentRevision, { id: d.publishedId });
      const body = structuredClone(previous.body);
      if (!translateRevision(body, patch, d.kind) || !germanContentAvailable(d.kind, body)) {
        conflicts.push(key);
        continue;
      }
      if (equal(body, previous.body)) {
        unchanged.push(key);
        continue;
      }
      if (d.kind === "products" && await m.existsBy(CatalogTranslation, { productId: d.id, locale: "de" })) {
        conflicts.push(key);
        continue;
      }
      validateContent(d.kind, body, true);
      updated.push(key);
      if (!apply) continue;
      d.version += 1;
      const revision = await recordRevision(m, d, body, null);
      d.draftId = revision.id;
      d.publishedId = revision.id;
      d.updatedAt = new Date();
      await m.save(d);
      await updatePublicLabels(m, d, body);
    }
    return { applied: apply, updated, unchanged, conflicts };
  });
}
