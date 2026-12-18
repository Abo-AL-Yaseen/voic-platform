import type { Lang } from "./locale";
export type Ingredient = {
  amount?: number;
  unitAr?: string;
  unitEn?: string;
  unitDe?: string;
  nameAr: string;
  nameEn: string;
  nameDe?: string;
};

export type Recipe = {
  publishedRevision?: string;
  availableLocales?: Lang[];
  slug: string;
  titleAr: string;
  titleEn: string;
  titleDe?: string;
  category: "sweets-baking" | "main-dishes";
  descriptionAr: string;
  descriptionEn: string;
  descriptionDe?: string;
  productIds: string[];
  image: string;
  ingredients: Ingredient[];
  stepsAr: string[];
  stepsEn: string[];
  stepsDe?: string[];
  knownTimeAr?: string;
  knownTimeEn?: string;
  knownTimeDe?: string;
  temperatureC?: number;
};
