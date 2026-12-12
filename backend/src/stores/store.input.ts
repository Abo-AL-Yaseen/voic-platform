import { resolveLocale } from "../locales.js";
import { BadRequestException } from "@nestjs/common";
import { normalize } from "../catalog/catalog.query.js";
import type { LocatorStore, LocationPrecision } from "./store.entities.js";

export type StoreFields = Pick<LocatorStore,
  "name" | "country" | "region" | "city" | "address" | "phone" |
  "latitude" | "longitude" | "precisionLevel"
>;
export const storeSearch = (value: string) => normalize(value).replace(/\p{M}/gu, "");
const productKey = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const areaAliases: Record<string, string> = {
  Berlin: "برلين", Thüringen: "تورينغن", Erfurt: "إرفورت", Weimar: "فايمار", Germany: "ألمانيا",
};

function invalid(field: string): never {
  throw new BadRequestException({ code: "INVALID_STORE_FIELD", field });
}

function object(value: unknown, allowed: string[]) {
  if (!value || typeof value !== "object" || Array.isArray(value)) invalid("body");
  const fields = value as Record<string, unknown>;
  if (Object.keys(fields).some((key) => !allowed.includes(key))) invalid("body");
  return fields;
}

function text(value: unknown, key: string, limit: number, optional = false) {
  if (value === undefined && optional) return "";
  if (typeof value !== "string" || value.length > limit || /[\p{Cc}]/u.test(value))
    invalid(key);
  const result = value.trim();
  if (!optional && !result) invalid(key);
  return result;
}

function coordinate(value: unknown, field: string, limit: number) {
  if (typeof value !== "number" || !Number.isFinite(value) || Math.abs(value) > limit)
    invalid(field);
  return value;
}

export function parseStore(value: unknown): StoreFields & { productIds: string[] } {
  const input = object(value, [
    "name", "country", "region", "city", "address", "phone",
    "latitude", "longitude", "precisionLevel", "productIds",
  ]);
  const { precisionLevel, productIds } = input;
  if (precisionLevel !== "exact" && precisionLevel !== "approximate" && precisionLevel !== "missing")
    invalid("precisionLevel");
  const withPosition = precisionLevel !== "missing";
  if (!withPosition && (input.latitude !== null || input.longitude !== null)) invalid("precisionLevel");
  if (!Array.isArray(productIds) || productIds.length > 100 ||
      productIds.some((id) => typeof id !== "string" || id.length > 64 || !productKey.test(id)))
    invalid("productIds");
  const phone = input.phone === null ? null : text(input.phone, "phone", 40, true) || null;
  if (phone && !/^\+?[\d(). -]{3,40}$/.test(phone)) invalid("phone");
  return {
    name: text(input.name, "name", 160),
    country: text(input.country, "country", 100),
    region: text(input.region, "region", 100),
    city: text(input.city, "city", 100),
    address: text(input.address, "address", 250),
    phone,
    precisionLevel: precisionLevel as LocationPrecision,
    latitude: withPosition ? coordinate(input.latitude, "latitude", 85) : null,
    longitude: withPosition ? coordinate(input.longitude, "longitude", 180) : null,
    productIds: [...new Set<string>(productIds)],
  };
}

export function parseStoreAction(value: unknown) {
  const input = object(value, ["action", "version", "store", "active"]);
  const { action, version } = input;
  if (typeof version !== "number" || !Number.isSafeInteger(version) ||
      version < 1 || version >= 2147483647) invalid("version");
  if (action === "save") return { action, version, store: parseStore(input.store) } as const;
  if (action === "active" && typeof input.active === "boolean")
    return { action, version, active: input.active } as const;
  if (action === "delete") return { action, version } as const;
  return invalid("action");
}

export function publicFilters(query: Record<string, unknown>) {
  const input = object(query, ["lang", "q", "region", "city", "product"]);
  const product = text(input.product, "product", 64, true);
  if (product && !productKey.test(product)) invalid("product");
  return {
    lang: resolveLocale(text(input.lang, "lang", 16, true)),
    q: storeSearch(text(input.q, "q", 160, true)),
    region: text(input.region, "region", 100, true),
    city: text(input.city, "city", 100, true),
    product,
  };
}

export function staffFilters(query: Record<string, unknown>) {
  const input = object(query, ["q", "status", "page"]);
  const status = text(input.status, "status", 10, true);
  if (status && !["active", "inactive"].includes(status)) invalid("status");
  const page = text(input.page, "page", 5, true) || "1";
  if (!/^[1-9]\d{0,4}$/.test(page)) invalid("page");
  return { q: storeSearch(text(input.q, "q", 160, true)), status, page: Number(page) };
}

export function matchesStore(store: StoreFields, query: string) {
  const areas = [store.city, store.region, store.country];
  return !query || storeSearch([store.name, store.address, ...areas, ...areas.map((area) => areaAliases[area] ?? "")].join(" "))
    .includes(query);
}
