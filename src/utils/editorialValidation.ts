import { pick, type Lang } from "../i18n";
import type { Body, ContentKind } from "../services/editorial";

export type EditorSection =
  | "information"
  | "image"
  | "packaging"
  | "classification"
  | "ingredients"
  | "preparation"
  | "related";
export type EditorIssue = { field: string; section: EditorSection; locale?: Lang; message: string };

export function editorIssues(kind: ContentKind, body: Body, reviewing: boolean, lang: Lang) {
  const issues: EditorIssue[] = [];
  const add = (field: string, section: EditorSection, ar: string, en: string, de: string, locale?: Lang) =>
    issues.push({ field, section, locale, message: lang === "de" ? de : pick(lang, ar, en) });
  const required = (
    field: string,
    section: EditorSection,
    ar: string,
    en: string,
    de: string,
    locale?: Lang,
  ) => {
    if (reviewing && !body[field]?.trim()) add(field, section, ar, en, de, locale);
  };
  const locales = [
    ["Ar", "ar", "العربية", "Arabic"],
    ["En", "en", "الإنجليزية", "English"],
  ] as const;

  if (kind === "products") {
    if (!body.brandKey) add("brandKey", "information", "اختر العلامة التجارية.", "Select a brand.", "Wählen Sie eine Marke.");
    if (!body.categoryKey)
      add("categoryKey", "classification", "اختر الفئة.", "Select a category.", "Wählen Sie eine Kategorie.");
    if (
      !Number.isInteger(body.referenceOrder) ||
      body.referenceOrder < 0 ||
      body.referenceOrder > 1000000
    )
      add(
        "referenceOrder",
        "information",
        "أدخل ترتيب عرض بين 0 و1000000.",
        "Enter a display order between 0 and 1000000.", "Geben Sie eine Anzeigeposition zwischen 0 und 1.000.000 an.",
      );
    if (
      body.featuredOrder !== null &&
      (!Number.isInteger(body.featuredOrder) || body.featuredOrder < 0 || body.featuredOrder > 3)
    )
      add(
        "featuredOrder",
        "information",
        "أدخل موضعًا بين 0 و3، أو اتركه فارغًا.",
        "Enter a featured position from 0 to 3, or leave it blank.", "Geben Sie eine Position zwischen 0 und 3 an oder lassen Sie das Feld frei.",
      );
    for (const [suffix, locale, ar, en] of locales) {
      required(
        `name${suffix}`,
        "information",
        `أدخل اسم المنتج بـ${ar}.`,
        `Enter the ${en} product name.`, `Geben Sie den Produktnamen auf ${locale === "ar" ? "Arabisch" : "Englisch"} ein.`,
        locale,
      );
      required(
        `description${suffix}`,
        "information",
        `أدخل وصف المنتج بـ${ar}.`,
        `Enter the ${en} product description.`, `Geben Sie die Produktbeschreibung auf ${locale === "ar" ? "Arabisch" : "Englisch"} ein.`,
        locale,
      );
      if (body.ingredientsApproved)
        required(
          `ingredients${suffix}`,
          "information",
          `أدخل المكونات المؤكدة بـ${ar}.`,
          `Enter the confirmed ingredients in ${en}.`, `Geben Sie die bestätigten Zutaten auf ${locale === "ar" ? "Arabisch" : "Englisch"} ein.`,
          locale,
        );
    }
    if (reviewing)
      body.packages.forEach((pack: Body, i: number) => {
        if (
          (pack.published && (!pack.sizeAr.trim() || !pack.sizeEn.trim())) ||
          (pack.packagingPublished && (!pack.packagingAr?.trim() || !pack.packagingEn?.trim()))
        )
          add(
            `package-${pack.id}`,
            "packaging",
            `أكمل ترجمتَي العبوة ${i + 1} قبل إظهارها.`,
            `Complete both labels for package ${i + 1} before showing it.`, `Ergänzen Sie beide Bezeichnungen der Verpackung ${i + 1}, bevor Sie sie anzeigen.`,
          );
      });
  }
  if (kind === "recipes") {
    if (
      body.temperatureC != null &&
      (!Number.isFinite(body.temperatureC) || body.temperatureC < 0 || body.temperatureC > 500)
    )
      add(
        "temperatureC",
        "information",
        "أدخل درجة حرارة بين 0 و500.",
        "Enter a temperature between 0 and 500.", "Geben Sie eine Temperatur zwischen 0 und 500 an.",
      );
    if (reviewing && !body.ingredients.length)
      add(
        "ingredients",
        "ingredients",
        "أضف مكوّنًا واحدًا على الأقل.",
        "Add at least one ingredient.", "Fügen Sie mindestens eine Zutat hinzu.",
      );
    for (const [suffix, locale, ar, en] of locales) {
      required(
        `title${suffix}`,
        "information",
        `أدخل عنوان الوصفة بـ${ar}.`,
        `Enter the ${en} recipe title.`, `Geben Sie den Rezepttitel auf ${locale === "ar" ? "Arabisch" : "Englisch"} ein.`,
        locale,
      );
      required(
        `description${suffix}`,
        "information",
        `أدخل الوصف بـ${ar}.`,
        `Enter the ${en} description.`, `Geben Sie die Beschreibung auf ${locale === "ar" ? "Arabisch" : "Englisch"} ein.`,
        locale,
      );
      if (!reviewing) continue;
      body.ingredients.forEach((item: Body, index: number) => {
        if (!item[`name${suffix}`]?.trim())
          add(
            `ingredient-${index}-${locale}`,
            "ingredients",
            `أدخل اسم المكوّن ${index + 1} بـ${ar}.`,
            `Enter the ${en} name for ingredient ${index + 1}.`, `Geben Sie den Namen der Zutat ${index + 1} auf ${locale === "ar" ? "Arabisch" : "Englisch"} ein.`,
            locale,
          );
      });
      const field = `steps${suffix}`;
      const steps: string[] = body[field];
      if (!steps.length || steps.length < body[suffix === "Ar" ? "stepsEn" : "stepsAr"].length)
        add(
          field,
          "preparation",
          `أكمل خطوات ${ar}. يتطلب النشر العدد نفسه في اللغتين.`,
          `Complete the ${en} steps. Publication requires the same number in both languages.`, `Vervollständigen Sie die Schritte auf ${locale === "ar" ? "Arabisch" : "Englisch"}. Die beiden Sprachfassungen müssen für die Veröffentlichung gleich viele Schritte haben.`,
          locale,
        );
      steps.forEach((step, index) => {
        if (!step.trim())
          add(
            `${field}-${index}`,
            "preparation",
            `أدخل الخطوة ${index + 1} بـ${ar}.`,
            `Enter ${en} step ${index + 1}.`, `Geben Sie Schritt ${index + 1} auf ${locale === "ar" ? "Arabisch" : "Englisch"} ein.`,
            locale,
          );
      });
    }
    body.ingredients.forEach((item: Body, index: number) => {
      if (
        item.amount != null &&
        (!Number.isFinite(item.amount) || item.amount < 0 || item.amount > 1000000)
      )
        add(
          `quantity-${index}`,
          "ingredients",
          "أدخل كمية بين 0 و1000000 أو اتركها فارغة.",
          "Enter a quantity between 0 and 1000000, or leave it blank.", "Geben Sie eine Menge zwischen 0 und 1.000.000 an oder lassen Sie das Feld frei.",
        );
    });
    required(
      "image",
      "related",
      "اختر صورة للوصفة قبل النشر.",
      "Choose a recipe image before publication.", "Wählen Sie vor der Veröffentlichung ein Rezeptbild.",
    );
  }
  if (kind === "categories" || kind === "uses") {
    required("ar", "information", "أدخل الاسم بالعربية.", "Enter the Arabic name.", "Geben Sie den arabischen Namen ein.");
    required("en", "information", "أدخل الاسم بالإنجليزية.", "Enter the English name.", "Geben Sie den englischen Namen ein.");
  }
  return issues;
}

export function newEditorialIdentity(kind: ContentKind) {
  const prefixes = {
    products: "product",
    recipes: "recipe",
    categories: "category",
    uses: "use",
    pages: "page",
  };
  return `${prefixes[kind]}-${crypto.randomUUID()}`;
}
