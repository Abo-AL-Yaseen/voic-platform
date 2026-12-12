export const locales = {
  ar: { name: "العربية", direction: "rtl", region: "ar" },
  en: { name: "English", direction: "ltr", region: "en" },
  de: { name: "Deutsch", direction: "ltr", region: "de-DE" },
} as const;

export type Lang = keyof typeof locales;
export const localeCodes = Object.keys(locales) as Lang[];
export const localeSuffix = { ar: "Ar", en: "En", de: "De" } as const;
export const dateLocale: Record<Lang, string> = { ar: "ar-PS", en: "en-GB", de: "de-DE" };
export const regionalLocale = { ar: locales.ar.region, en: locales.en.region, de: locales.de.region };
const preferenceKey = "voic:language";

export function isLang(value: unknown): value is Lang {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(locales, value);
}

export function resolveLang(requested: string | null, preference?: string | null): Lang {
  if (requested !== null) return isLang(requested) ? requested : "ar";
  return isLang(preference) ? preference : "ar";
}

export function readLanguagePreference(): Lang | null {
  try {
    const value = localStorage.getItem(preferenceKey);
    return isLang(value) ? value : null;
  } catch {
    return null;
  }
}

export function rememberLanguage(lang: Lang) {
  try {
    localStorage.setItem(preferenceKey, lang);
  } catch {
    // The explicit URL continues to work when browser storage is unavailable.
  }
}
