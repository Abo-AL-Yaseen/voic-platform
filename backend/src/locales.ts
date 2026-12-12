export const locales = ["ar", "en", "de"] as const;
export type Locale = (typeof locales)[number];

export function resolveLocale(requested: unknown): Locale {
  return requested === "de" || requested === "en" ? requested : "ar";
}

export const localeSuffix = { ar: "Ar", en: "En", de: "De" } as const;
export const regionalLocale = { ar: "ar", en: "en", de: "de-DE" } as const;
