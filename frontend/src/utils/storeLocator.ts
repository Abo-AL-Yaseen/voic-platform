import { translate } from "../translations";
import { withLang, pick, type Lang } from "../i18n";
import type { StoreFields, StoreFilters } from "../services/stores";

export type Coordinates = [longitude: number, latitude: number];

export function storePosition(store: StoreFields): Coordinates | null {
  return store.longitude === null || store.latitude === null ? null : [store.longitude, store.latitude];
}

export function mapLabel(lang: Lang, area: string) {
  if (lang === "de" && area === "Germany") return "Deutschland";
  return lang === "ar" ? ({
    Berlin: "برلين", Thüringen: "تورينغن", Erfurt: "إرفورت", Weimar: "فايمار", Germany: "ألمانيا",
  } as Record<string, string>)[area] ?? area : area;
}

export function storeAddress(store: StoreFields, lang: Lang) {
  return [store.address, mapLabel(lang, store.city), mapLabel(lang, store.country)].join(translate(lang, "store-locator:text"));
}

export function storeRoute(lang: Lang, product?: string) {
  const params = new URLSearchParams();
  if (product) params.set("product", product);
  return withLang("/store-locator" + (params.size ? "?" + params : ""), lang);
}

export function productSelection(search: string) {
  const value = new URLSearchParams(search).get("product") ?? "";
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 64 ? value : "";
}

export function routeFilters(search: string): StoreFilters {
  const params = new URLSearchParams(search);
  return {
    product: productSelection(search),
    q: (params.get("q") || "").slice(0, 160),
    region: (params.get("region") || "").slice(0, 100),
    city: (params.get("city") || "").slice(0, 100),
  };
}

export function directionsLink(store: StoreFields) {
  const point = storePosition(store);
  if (!point) return null;
  const [lng, lat] = point;
  return store.precisionLevel === "exact"
    ? "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent([lat, lng].join(","))
    : "https://www.openstreetmap.org/#map=15/" + lat + "/" + lng;
}

export function formatDistance(from: Coordinates, to: Coordinates, lang: Lang) {
  const radians = Math.PI / 180;
  const latitudeDelta = (to[1] - from[1]) * radians;
  const longitudeDelta = (to[0] - from[0]) * radians;
  const arc = Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(from[1] * radians) * Math.cos(to[1] * radians) * Math.sin(longitudeDelta / 2) ** 2;
  const km = 6371 * 2 * Math.asin(Math.sqrt(Math.min(arc, 1)));
  const number = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(km);
  return translate(lang, "common:distance", { distance: number });
}
