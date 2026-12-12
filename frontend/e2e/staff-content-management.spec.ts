import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";

const pages = JSON.parse(
  fs.readFileSync(new URL("../../backend/data/pages-baseline.json", import.meta.url), "utf8"),
);
const products = [
  { id: "harvest", nameAr: "زيت الحصاد", nameEn: "Harvest oil", image: "/assets/a9248.png" },
  { id: "kitchen", nameAr: "زيت المطبخ", nameEn: "Kitchen oil", image: "/assets/a9248.png" },
];
const titles = {
  products: ["زيت الحصاد", "Harvest oil"],
  recipes: ["وصفة الشوفان", "Oat recipe"],
  categories: ["زيوت", "Cooking oils"],
  uses: ["قلي", "Frying"],
} as const;
const count = (items: unknown[]) => ({
  items,
  total: items.length,
  totalPages: 1,
  page: 1,
  pageSize: 10,
});
const legacyRecipe = {
  id: "oats",
  slug: "oats",
  titleAr: titles.recipes[0],
  titleEn: titles.recipes[1],
  descriptionAr: "وصف الوصفة",
  descriptionEn: "A recipe description",
  category: "sweets-baking",
  image: products[0].image,
  productIds: ["kitchen", "harvest"],
  knownTimeEn: "10 minutes",
  temperatureC: 180,
  ingredients: [
    { nameAr: "شوفان", nameEn: "Oats", amount: null, unitAr: "غ", unitEn: "g" },
    { nameAr: "ماء", nameEn: "Water", amount: 100, unitAr: "مل", unitEn: "mL" },
  ],
  stepsAr: ["اخلط", "اخبز"],
  stepsEn: ["Mix"],
};

async function fixtures(page: Page) {
  const permissions = { canWrite: true, canPublish: true, productionWrites: false };
  const writes: any[] = [];
  let version = 2;
  let recipe = structuredClone(legacyRecipe);
  let archived = false;
  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url()),
      { pathname } = url;
    const path = pathname.replace("/api/v1", "");
    const method = route.request().method();
    if (method === "POST") {
      const input = route.request().postDataJSON();
      writes.push(input);
      if (path.includes("/categories/"))
        return route.fulfill({ status: 409, json: { code: "CONTENT_REFERENCE" } });
      if (input.action === "save") recipe = input.body;
      if (input.action === "archive") archived = true;
      version++;
      return route.fulfill({ status: 201, json: record("recipes", recipe.id, recipe, archived) });
    }
    if (path === "/auth/session")
      return route.fulfill({
        json: {
          user: {
            id: "fixture-admin",
            name: "Fixture",
            email: "cms@example.test",
            role: "administrator",
            emailVerified: true,
          },
          csrfToken: "fixture",
          staffAuth: "complete",
          permissions: ["staff:access", "content:edit", "content:publish"],
        },
      });
    if (path.startsWith("/content/"))
      return route.fulfill({ json: pages.find((item: any) => path.endsWith("/" + item.id)) });
    if (path.endsWith("/metadata")) return route.fulfill({ json: { brands: [], permissions } });
    if (path.endsWith("/media"))
      return route.fulfill({
        json: count(
          products.map((product) => ({
            id: product.id,
            source: "original",
            url: product.image,
            altAr: product.nameAr,
            altEn: product.nameEn,
            archived: false,
          })),
        ),
      });
    const [, kind, id] = path.match(/^\/staff\/content\/([^/]+)(?:\/([^/]+))?$/) ?? [];
    if (!kind) return route.fulfill({ status: 404, json: {} });
    if (id && kind === "recipes")
      return route.fulfill({ json: record(kind, id, recipe, archived) });
    if (id && kind === "products") {
      const item = products.find((product) => product.id === id);
      return route.fulfill({ json: record(kind, id, item) });
    }
    const items =
      kind === "products"
        ? products
        : [
            {
              id: kind === "recipes" ? recipe.id : kind === "categories" ? "oils" : "frying",
              nameAr: titles[kind as keyof typeof titles][0],
              nameEn: titles[kind as keyof typeof titles][1],
              image: kind === "recipes" ? recipe.image : null,
            },
          ];
    const q = url.searchParams.get("q")?.toLowerCase() || "";
    const rows = items
      .filter((item) => `${item.nameAr} ${item.nameEn}`.toLowerCase().includes(q))
      .map((item) => ({
        ...item,
        slug: item.id,
        version,
        published: !archived,
        changed: false,
        review: false,
        archived,
        updatedAt: "2026-12-10T12:00:00.000Z",
      }));
    return route.fulfill({ json: count(rows) });
  });
  function record(kind: string, id: string, body: unknown, archived = false) {
    const draft = { id: `draft-${version}`, number: version, body };
    return {
      kind,
      key: `${kind}:${id}`,
      id,
      slug: id,
      version,
      draft,
      draftId: draft.id,
      reviewId: null,
      published: archived ? null : draft,
      publishedId: archived ? null : draft.id,
      archived,
      permissions,
      approvalScope: "development",
    };
  }
  return { writes };
}

for (const lang of ["ar", "en"] as const) {
  test(`${lang}: four lists support named search and authorized actions`, async ({
    page,
  }, info) => {
    const ar = lang === "ar";
    await page.setViewportSize({ width: ar ? 390 : 1440, height: 880 });
    await fixtures(page);
    const add = ar
      ? ["إضافة منتج", "إضافة وصفة", "إضافة فئة", "إضافة استخدام"]
      : ["Add product", "Add recipe", "Add category", "Add use"];
    for (const [i, kind] of (["products", "recipes", "categories", "uses"] as const).entries()) {
      await page.goto(`/staff/${kind}?lang=${lang}`);
      await expect(page.getByRole("link", { name: add[i], exact: true })).toBeVisible();
      const name = titles[kind][ar ? 0 : 1];
      const row = page.getByRole("row").filter({ hasText: name });
      await expect(row.getByRole("link", { name, exact: true })).toBeVisible();
      await expect(
        row.getByRole("link", { name: ar ? "تعديل" : "Edit", exact: true }),
      ).toBeVisible();
      await page.getByRole("textbox", { name: ar ? "بحث بالاسم" : "Search by name" }).fill(name);
      await page.getByRole("button", { name: ar ? "تطبيق" : "Apply", exact: true }).click();
      await expect(page.locator("tbody tr")).toHaveCount(1);
      await page.screenshot({ path: info.outputPath(`list-${kind}-${lang}.png`), fullPage: true });
      if (kind === "categories") {
        await row.getByRole("button", { name: ar ? "أرشفة" : "Archive", exact: true }).click();
        const dialog = page.getByRole("dialog");
        await expect(dialog).toContainText(name);
        await dialog
          .getByRole("button", { name: ar ? "تأكيد الأرشفة" : "Confirm archive", exact: true })
          .click();
        await expect(dialog.getByRole("alert")).toContainText(ar ? "مرتبط" : "linked");
      }
    }
  });
}

test("recipe sections preserve bilingual data and provide a name-based product picker", async ({
  page,
}, info) => {
  const api = await fixtures(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/staff/recipes/oats?lang=en");
  const tab = (name: string) => page.getByRole("tab", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await tab("Ingredients").click();
  await expect(page.getByLabel("Quantity", { exact: true }).first()).toHaveValue("");
  await button("Add ingredient").click();
  await page.getByLabel("Ingredient 3").fill("Salt");
  await tab("العربية").click();
  await page.getByLabel("Ingredient 3").fill("ملح");
  await tab("English").click();
  await expect(page.getByLabel("Ingredient 3")).toHaveValue("Salt");
  await button("Remove").last().click();
  await tab("Preparation").click();
  await expect(page.locator(".cms-step")).toHaveCount(1);
  await button("Add step").click();
  await page.getByLabel("Step 2").fill("Bake");
  await button("Move up").last().click();
  await expect(page.getByLabel("Step 1")).toHaveValue("Bake");
  await button("Remove step").first().click();
  await tab("العربية").click();
  await expect(page.getByLabel("Step 2")).toHaveValue("اخبز");
  await tab("Image and related products").click();
  await expect(page.getByRole("tabpanel", { name: "Image and related products" })
    .getByRole("img", { name: "Oat recipe" })).toBeVisible();
  await button("Choose Related products").click();
  await page.getByLabel("Search options").fill("Harvest");
  await expect(page.getByRole("checkbox", { name: "Harvest oil" })).toBeChecked();
  await expect(page.locator(".cms-picker-options img")).toBeVisible();
  await page.getByRole("checkbox", { name: "Harvest oil" }).uncheck();
  await page.getByRole("checkbox", { name: "Harvest oil" }).check();
  await tab("Information").click();
  await tab("English").click();
  await page.getByLabel("Recipe title — required for publication").fill("Updated oat recipe");
  await button("Preview").click();
  await expect(page.getByRole("dialog")).toContainText("Updated oat recipe");
  await page.keyboard.press("Escape");
  await button("Save changes").click();
  await expect.poll(() => api.writes.length).toBe(1);
  expect(api.writes[0].body).toEqual({ ...legacyRecipe, titleEn: "Updated oat recipe" });
  await expect(page.getByRole("status").filter({ hasText: "Draft saved." })).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(390);
  await page.screenshot({ path: info.outputPath("recipe-en-mobile.png"), fullPage: true });
});

test("long names and a large list stay paged on a narrow screen", async ({ page }) => {
  await fixtures(page);
  const requests: number[] = [];
  await page.route("**/api/v1/staff/content/products?*", (route) => {
    const params = new URL(route.request().url()).searchParams;
    const current = Number(params.get("page"));
    const size = Number(params.get("pageSize"));
    requests.push(current);
    expect(size).toBe(10);
    const items = Array.from({ length: size }, (_, index) => {
      const number = (current - 1) * size + index + 1;
      return {
        id: `fixture-${number}`, slug: `fixture-${number}`, nameAr: `منتج اختباري ${number}`,
        nameEn: `Fixture ${number} ${"Extra-long product name ".repeat(7)}`, image: null, version: 1,
        archived: false, published: true, review: false, changed: false, updatedAt: "2026-12-10T12:00:00.000Z",
      };
    });
    return route.fulfill({ json: { items, total: 240, totalPages: 24, page: current, pageSize: size } });
  });
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/staff/products?lang=en&page=18");
  await expect(page.locator("tbody tr")).toHaveCount(10);
  await expect(page.locator("tbody tr").first()).toContainText("Fixture 171");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.locator("tbody tr").first()).toContainText("Fixture 181");
  await expect(page.locator("tbody tr")).toHaveCount(10);
  expect(requests).toContain(19);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
