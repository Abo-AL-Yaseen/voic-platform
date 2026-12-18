import type { Product, UseKey } from "./catalog";

import { locales, readLanguagePreference, type Lang } from "./locale";
export { resolveLang, type Lang } from "./locale";

export function pick(lang: Lang, ar: string, en: string) {
  if (lang === "ar") return ar;
  return en;
}

export const ui = {
  ar: {
    products: "منتجاتنا",
    chooser: "ساعدني أختار",
    recipes: "من مطبخنا",
    about: "حكايتنا",
    business: "لقطاع الأعمال",
    stores: "نقاط البيع",
    whereToBuy: "أين تجد المنتج؟",
    contact: "تواصل معنا",
    home: "الرئيسية",
    details: "تفاصيل المنتج",
    fullProduct: "عرض صفحة المنتج",
    compare: "أضف للمقارنة",
    inquiry: "استفسر عن هذا المنتج",
    emailHint: "يفتح تطبيق البريد لإرسال استفسارك",
    back: "رجوع",
    next: "التالي",
    reset: "ابدأ من جديد",
  },
  en: {
    products: "Products",
    chooser: "Help Me Choose",
    recipes: "From Our Kitchen",
    about: "Our Story",
    business: "For Business",
    stores: "Points of sale",
    whereToBuy: "Where to buy",
    contact: "Contact Us",
    home: "Home",
    details: "Product details",
    fullProduct: "View product page",
    compare: "Add to comparison",
    inquiry: "Inquire about this product",
    emailHint: "Opens your email app to send your inquiry",
    back: "Back",
    next: "Next",
    reset: "Start over",
  },
  de: {
    products: "Unsere Produkte", chooser: "Auswahlhilfe", recipes: "Aus unserer Küche",
    about: "Unsere Geschichte", business: "Für Unternehmen", stores: "Verkaufsstellen",
    whereToBuy: "Wo gibt es dieses Produkt?", contact: "Kontakt", home: "Startseite",
    details: "Produktdetails", fullProduct: "Produktseite ansehen", compare: "Zum Vergleich hinzufügen",
    inquiry: "Produkt anfragen", emailHint: "Öffnet Ihr E-Mail-Programm für die Anfrage",
    back: "Zurück", next: "Weiter", reset: "Von vorne beginnen",
  },
} as const;

const categories: Record<Product["categoryKey"], [string, string]> = {
  "vegetable-ghee": ["سمن نباتي", "Vegetable ghee"],
  "soybean-oil": ["زيت صويا", "Soybean oil"],
  "corn-oil": ["زيت ذرة", "Corn oil"],
  "sunflower-oil": ["زيت دوار الشمس", "Sunflower oil"],
};

const uses: Record<UseKey, [string, string]> = {
  cooking: ["الطبخ", "Cooking"],
  frying: ["القلي", "Frying"],
  "oriental-sweets": ["الحلويات الشرقية", "Traditional sweets"],
  kunafa: ["الكنافة", "Kunafa"],
  desserts: ["الحلويات", "Desserts"],
  baking: ["المخبوزات", "Baking & pastries"],
  "food-industry": ["الاستخدام المهني", "Food-industry use"],
  salads: ["السلطات", "Salads"],
  pastry: ["المعجنات", "Pastries"],
};

export function productName(product: Product, lang: Lang) {
  return lang === "de" ? product.nameDe ?? "" : lang === "ar" ? product.name : product.englishName;
}

export function secondaryProductName(product: Product, lang: Lang) {
  return lang === "ar" ? product.englishName : product.name;
}

export function productDescription(product: Product, lang: Lang) {
  return lang === "de" ? product.descriptionDe ?? "" : pick(lang, product.description, product.descriptionEn);
}

export function categoryLabel(product: Product, lang: Lang) {
  return product.categoryLabel ?? (lang === "de" ? "" : categories[product.categoryKey]?.[lang === "ar" ? 0 : 1] ?? "");
}

const germanUses: Record<UseKey, string> = {
  "cooking": "Kochen",
  "frying": "Braten und Frittieren",
  "oriental-sweets": "Traditionelle Süßspeisen",
  "kunafa": "Kunafa",
  "desserts": "Desserts",
  "baking": "Backen und Gebäck",
  "food-industry": "Gewerbliche Verwendung",
  "salads": "Salate",
  "pastry": "Gebäck",
};

export function useLabel(key: UseKey, lang: Lang) {
  return lang === "de" ? germanUses[key] : uses[key][lang === "ar" ? 0 : 1];
}

export function formatSize(size: string, lang: Lang) {
  if (lang === "ar") return size;
  const latin = size.replace("كغم", "kg").replace("غم", "g").replace("لتر", lang === "de" ? "l" : "L");
  return lang === "de" ? latin.replace(/(\d)\.(?=\d)/g, "$1,") : latin;
}

export function formatPackaging(value: string, lang: Lang) {
  if (lang === "ar") return value;
  return formatSize(value, lang)
    .replace("تنك", lang === "de" ? "Dose" : "tin")
    .replace("برميل", lang === "de" ? "Fass" : "drum")
    .replace("كرتون", lang === "de" ? "Karton" : "carton");
}

export function withLang(path: string, lang: Lang) {
  const url = new URL(path, window.location.origin);
  if (lang !== "ar" || (readLanguagePreference() ?? "ar") !== "ar") url.searchParams.set("lang", lang);
  else url.searchParams.delete("lang");
  return `${url.pathname}${url.search}${url.hash}`;
}

export const localeName = { ar: locales.ar.name, en: locales.en.name, de: locales.de.name };

export function direction(lang: Lang) {
  return locales[lang].direction;
}

export function arrow(lang: Lang, direction: "forward" | "back" = "forward") {
  const forward = lang === "ar" ? "←" : "→";
  return direction === "forward" ? forward : lang === "ar" ? "→" : "←";
}

export function msg(lang: Lang, values: { ar: string; en: string; de?: string }) {
  return values[lang] ?? "";
}
