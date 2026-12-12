import { pick, withLang, type Lang } from "../i18n";

export const businessSectors = [
  { id: "restaurant", ar: "المطاعم والمطابخ المهنية", en: "Restaurants & professional kitchens",
    descriptionAr: "استفسر عن السمن والزيوت للتحضير والطهي في مطبخك.", descriptionEn: "Ask about ghee and oils for prep and cooking in your kitchen." },
  { id: "sweets", ar: "محلات الحلويات", en: "Sweet shops",
    descriptionAr: "ناقش خيارات السمن والأحجام المناسبة لتحضير الحلويات.", descriptionEn: "Discuss ghee and pack sizes for your sweet preparation." },
  { id: "bakery", ar: "المخابز", en: "Bakeries",
    descriptionAr: "اختر منتجات الخَبز واذكر العبوات والكميات التي تحتاجها.", descriptionEn: "Choose baking products and specify the packs and amounts you need." },
  { id: "distribution", ar: "الموزعون والمستوردون", en: "Distributors & importers",
    descriptionAr: "شارك المنتجات وبلد الوجهة لمناقشة متطلبات التوريد.", descriptionEn: "Share your products and destination to discuss supply requirements." },
] as const;

export function inquiryLocation(ids: string[], sector?: string | null, draft?: string) {
  const params = new URLSearchParams();
  if (draft) params.set("draft", draft);
  if (ids.length) params.set("products", ids.join(","));
  if (sector && businessSectors.some(({ id }) => id === sector)) params.set("sector", sector);
  return "/inquiries/new" + (params.size ? "?" + params : "");
}

export function inquiryHref(lang: Lang, ids: string[], sector?: string | null) {
  return withLang(inquiryLocation(ids, sector), lang);
}

export function businessSectorNote(search: string, lang: Lang) {
  const id = new URLSearchParams(search).get("sector");
  const sector = businessSectors.find((item) => item.id === id);
  return sector ? pick(lang, "نوع النشاط: " + sector.ar, "Business type: " + sector.en) : "";
}

export function focusBusinessProducts(url: URL) {
  if (url.pathname !== "/business" || url.hash !== "#business-products") return false;
  const section = document.getElementById("business-products");
  if (!section) return false;
  section.scrollIntoView({ block: "start", behavior: "instant" });
  section.focus({ preventScroll: true });
  return true;
}
