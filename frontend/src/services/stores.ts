import { apiRequest } from "./api";
import { resolvePublicMedia } from "../utils/publicMedia";
import type { Lang } from "../i18n";

export type StoreProduct = { id: string; slug: string; name: string; image: string | null };
export type LocationPrecision = "exact" | "approximate" | "missing";
export type StoreFields = {
  name: string;
  country: string;
  region: string;
  city: string;
  address: string;
  phone: string | null;
  latitude: number | null;
  longitude: number | null;
  precisionLevel: LocationPrecision;
};
export type PublicStore = StoreFields & { id: string; productIds: string[] };
export type StaffStore = StoreFields & {
  id: string;
  active: boolean;
  version: number;
  products: { productId: string; demo: boolean }[];
};
export type StoreForm = StoreFields & { productIds: string[] };
export type StoreAction =
  | { action: "save"; version: number; store: StoreForm }
  | { action: "active"; version: number; active: boolean }
  | { action: "delete"; version: number };
export type StoreFilters = { q: string; city: string; region: string; product: string };
export type StoreResults = {
  items: PublicStore[];
  areas: { region: string; cities: string[] }[];
  products: StoreProduct[];
  total: number;
};

const base = () => import.meta.env.VITE_API_BASE_URL || window.location.origin;
const publicPath = "/api/v1/stores";
const staffPath = "/api/v1/staff/stores";

export async function readStores(lang: Lang, filters: StoreFilters, signal: AbortSignal) {
  const query = new URLSearchParams({ lang, ...filters });
  const origin = base();
  return resolvePublicMedia(await apiRequest<StoreResults>(origin, publicPath + "?" + query, { signal }), origin);
}

export function readStaffStores(q: string, status: string, page: number, signal: AbortSignal) {
  const query = new URLSearchParams({ q, status, page: String(page) });
  return apiRequest<{ items: StaffStore[]; total: number; page: number; totalPages: number }>(
    base(), staffPath + "?" + query, { signal },
  );
}

export function writeStore(csrf: string, item: StoreForm | { id: string; change: StoreAction }) {
  const path = "id" in item ? staffPath + "/" + encodeURIComponent(item.id) + "/actions" : staffPath;
  return apiRequest<{ id: string; version: number }>(base(), path, {
    method: "POST",
    headers: { "X-CSRF-Token": csrf },
    body: "id" in item ? item.change : item,
  });
}
