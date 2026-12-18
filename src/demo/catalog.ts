import type { Product } from "../catalog";
import type { PageContent } from "../services/content";
import type { Recipe } from "../recipes";
import type { PublicStore } from "../services/stores";
import type { FilterChoice, FilterKey } from "../services/products";
import { categoryLabel, formatPackaging, formatSize, productName, useLabel } from "../i18n";
import { resolveLang, type Lang } from "../locale";
import data from "./content.json";

export const demoProducts = data.products as Product[];
const pages = data.pages as unknown as PageContent[];
const recipes = data.recipes as Recipe[];
const stores = data.stores as PublicStore[];
const categories: Record<string, string> = data.categoryDe;

const normalize = (value: string) =>
  value.normalize("NFKD").replace(/\p{M}/gu, "").replace(/ß/g, "ss").toLowerCase().trim();

export function productView(product: Product, lang: Lang): Product {
  return {
    ...product,
    translationAvailable: true,
    availableLocales: ["ar", "en", "de"],
    categoryLabel: lang === "de"
      ? categories["categories:" + product.categoryKey]
      : categoryLabel(product, lang),
    packageOptions: product.sizes.map((size, index) => ({
      id: product.id + "-" + index,
      label: formatPackaging(product.packaging?.[index] || size, lang),
    })),
  };
}

export function pageOf<T>(items: T[], params: URLSearchParams, defaultSize = 12) {
  const page = Math.max(1, Number(params.get("page")) || 1);
  const pageSize = Math.max(1, Number(params.get("pageSize")) || defaultSize);
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return { items: items.slice((page - 1) * pageSize, page * pageSize), total, page, pageSize, totalPages };
}

function choices(key: FilterKey, product: Product, lang: Lang): FilterChoice[] {
  switch (key) {
    case "brand":
      return [{ value: product.brandEn, label: lang === "ar" ? product.brand : product.brandEn, legacyValues: [product.brand, product.brandEn] }];
    case "category":
      return [{ value: product.categoryKey, label: productView(product, lang).categoryLabel!, legacyValues: [product.category] }];
    case "size":
      return product.sizes.map((size) => ({ value: size, label: formatSize(size, lang), legacyValues: [size] }));
    case "usage":
      return product.useKeys.map((value) => ({ value, label: useLabel(value, lang), legacyValues: [useLabel(value, "ar"), useLabel(value, "en")] }));
  }
}

const filterKeys: FilterKey[] = ["brand", "category", "usage", "size"];
const uniqueChoices = (values: FilterChoice[]) => [...new Map(values.map((value) => [value.value, value])).values()];

export function readDemoCatalog(url: URL) {
  const p = url.searchParams;
  const lang = resolveLang(p.get("lang"));
  const [resource, id, action] = url.pathname.slice("/api/v1/".length).split("/").map(decodeURIComponent);
  const localized = demoProducts.map((product) => productView(product, lang));
  if (resource === "products") {
    if (id === "featured") {
      const featured = pages.find((page) => page.id === "home")!.featuredProductIds;
      return { items: featured.flatMap((key) => localized.filter((product) => product.id === key)) };
    }
    if (id === "lookup") {
      const ids = p.getAll("ids").flatMap((value) => value.split(","));
      return { items: localized.filter((product) => ids.includes(product.id)), unavailableIds: ids.filter((key) => !localized.some((product) => product.id === key)) };
    }
    if (id === "filters") {
      return {
        groups: filterKeys.map((key) => ({ key, choices: uniqueChoices(demoProducts.flatMap((product) => choices(key, product, lang))) })),
        recommendationUses: uniqueChoices(demoProducts.flatMap((product) => choices("usage", product, lang))),
      };
    }
    if (id) {
      const product = localized.find((entry) => entry.id === id || entry.slug === id);
      if (action === "related") return { items: localized.filter((entry) => entry.id !== id && entry.categoryKey === product?.categoryKey).slice(0, 3) };
      return product;
    }
    const q = normalize(p.get("q") || "");
    const exactUses = p.getAll("use");
    const filtered = localized.filter((product) => {
      const searchable = [product.name, product.englishName, product.nameDe, product.description, product.descriptionEn, product.descriptionDe, ...product.uses].join(" ");
      return normalize(searchable).includes(q)
        && exactUses.every((use) => product.useKeys.some((key) => key === use))
        && filterKeys.every((key) => {
          const wanted = p.getAll(key);
          return !wanted.length || choices(key, product, lang).some((choice) => wanted.some((value) => value === choice.value || choice.legacyValues.includes(value)));
        });
    });
    const sort = p.get("sort");
    if (sort !== "reference") filtered.sort((a, b) => productName(a, lang).localeCompare(productName(b, lang), lang) * (sort === "desc" ? -1 : 1));
    const result = pageOf(filtered, p, 6);
    return { ...result, totalPublished: localized.length, nextPage: result.page < result.totalPages ? result.page + 1 : null, invalidPage: result.page > result.totalPages };
  }
  if (resource === "content") return pages.find((page) => page.id === id);
  if (resource === "recipes") {
    if (id) return recipes.find((recipe) => recipe.slug === id);
    return pageOf(recipes.filter((recipe) =>
      (!p.get("category") || p.get("category") === recipe.category)
      && (!p.get("productId") || recipe.productIds.includes(p.get("productId")!))
      && normalize([recipe.titleAr, recipe.titleEn, recipe.titleDe, recipe.descriptionAr, recipe.descriptionEn, recipe.descriptionDe].join(" ")).includes(normalize(p.get("q") || ""))), p);
  }
  if (resource === "stores") {
    const items = stores.filter((store) =>
      (!p.get("region") || store.region === p.get("region"))
      && (!p.get("city") || store.city === p.get("city"))
      && (!p.get("product") || store.productIds.includes(p.get("product")!))
      && normalize([store.name, store.address, store.city].join(" ")).includes(normalize(p.get("q") || "")));
    return {
      items, total: items.length,
      areas: [...new Set(stores.map((store) => store.region))].map((region) => ({
        region, cities: [...new Set(stores.filter((store) => store.region === region).map((store) => store.city))],
      })),
      products: localized.map((product) => ({ id: product.id, slug: product.slug, name: productName(product, lang), image: product.image || null })),
    };
  }
}
