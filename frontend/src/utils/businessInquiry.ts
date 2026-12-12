import { translate } from "../translations";
import { withLang, type Lang } from "../i18n";

export const businessSectors = [
  { id: "restaurant", ar: "المطاعم والمطابخ المهنية", en: "Restaurants & professional kitchens",
    descriptionAr: "استفسر عن السمن والزيوت للتحضير والطهي في مطبخك.", de: "Restaurants und Großküchen", descriptionDe: "Fragen Sie pflanzliches Ghee und Öle für die Zubereitung in Ihrer Küche an.", descriptionEn: "Ask about ghee and oils for prep and cooking in your kitchen." },
  { id: "sweets", ar: "محلات الحلويات", en: "Sweet shops",
    descriptionAr: "ناقش خيارات السمن والأحجام المناسبة لتحضير الحلويات.", de: "Konditoreien", descriptionDe: "Besprechen Sie mit uns geeignete Ghee-Produkte und Packungsgrößen für Ihre Süßwaren.", descriptionEn: "Discuss ghee and pack sizes for your sweet preparation." },
  { id: "bakery", ar: "المخابز", en: "Bakeries",
    descriptionAr: "اختر منتجات الخَبز واذكر العبوات والكميات التي تحتاجها.", de: "Bäckereien", descriptionDe: "Wählen Sie Produkte zum Backen und geben Sie Ihre benötigten Packungsgrößen und Mengen an.", descriptionEn: "Choose baking products and specify the packs and amounts you need." },
  { id: "distribution", ar: "الموزعون والمستوردون", en: "Distributors & importers",
    descriptionAr: "شارك المنتجات وبلد الوجهة لمناقشة متطلبات التوريد.", de: "Vertrieb und Import", descriptionDe: "Teilen Sie uns die gewünschten Produkte und das Zielland mit, damit wir Ihren Lieferbedarf besprechen können.", descriptionEn: "Share your products and destination to discuss supply requirements." },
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
  return sector ? translate(lang, "common:businessType", { sector: sector[lang] }) : "";
}

export function focusBusinessProducts(url: URL) {
  if (url.pathname !== "/business" || url.hash !== "#business-products") return false;
  const section = document.getElementById("business-products");
  if (!section) return false;
  section.scrollIntoView({ block: "start", behavior: "instant" });
  section.focus({ preventScroll: true });
  return true;
}
