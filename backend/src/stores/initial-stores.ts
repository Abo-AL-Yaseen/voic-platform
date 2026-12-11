import type { StoreFields } from "./store.input.js";

// Address points: Berlin Open Data (dl-de-zero-2.0) and © GDI-Th (see docs/store-locator.md).
// The two unnumbered branches share a street-area centroid, not storefront coordinates.
const addresses = [
  ["azzam-supermarket", "Azzam Supermarket", "Berlin", "Berlin", "Sonnenallee, Neukölln", 52.47775, 13.44776, "approximate"],
  ["al-madina-supermarkt", "Al-Madina Supermarkt", "Berlin", "Berlin", "Sonnenallee, Neukölln", 52.47775, 13.44776, "approximate"],
  ["baraka-supermarkt", "BARAKA Supermarkt", "Berlin", "Berlin", "Sonnenallee 39", 52.48591763, 13.43128936, "exact"],
  ["bolu-lebensmittel", "BOLU Lebensmittel", "Berlin", "Berlin", "Kleiststraße 32", 52.50040867, 13.3483801, "exact"],
  ["eurogida", "Eurogida", "Berlin", "Berlin", "Badstraße 9", 52.55007978, 13.38594861, "exact"],
  ["bereket-market", "Bereket Market", "Berlin", "Berlin", "Hermannstraße 166", 52.46955692, 13.43038475, "exact"],
  ["harb-trading", "Harb Trading & Contracting GmbH", "Berlin", "Berlin", "Potsdamer Straße 93", 52.50136663, 13.36452327, "exact"],
  ["babas-big-bazar", "Baba’s Big Bazar", "Thüringen", "Erfurt", "Am Alten Nordhäuser Bahnhof 23", 50.982413, 11.052149, "exact"],
  ["danyal-markt", "Danyal Markt", "Thüringen", "Erfurt", "Johannesstraße 3", 50.978719, 11.034883, "exact"],
  ["alsalam-lebensmittel", "Alsalam für orientalische Lebensmittel", "Thüringen", "Erfurt", "Trommsdorffstraße 7", 50.975085, 11.039926, "exact"],
  ["alkhair-markt", "Alkhair Markt / سوق الخير", "Thüringen", "Erfurt", "Berliner Platz 1", 51.003563, 11.005170, "exact"],
  ["abu-somar", "Orientalische Lebensmittel Abu Somar", "Thüringen", "Weimar", "Jakobstraße 18", 50.982216, 11.329902, "exact"],
  ["al-sultan", "السلطان للمواد العربية", "Thüringen", "Weimar", "Jakobstraße 29", 50.983284, 11.328478, "exact"],
] as const;

export const initialStores: (StoreFields & { id: string })[] = addresses.map(
  ([slug, name, region, city, address, latitude, longitude, precisionLevel]) => ({
    id: `seed-${slug}`, name, country: "Germany", region, city, address,
    phone: null, latitude, longitude, precisionLevel,
  }),
);

type SeedProduct = { id: string; categoryKey: string };
export function seedProductIds(products: SeedProduct[], index: number) {
  const ghee = products.filter(({ categoryKey }) => categoryKey === "vegetable-ghee");
  const other = products.filter(({ categoryKey }) => categoryKey !== "vegetable-ghee");
  const rotate = (items: SeedProduct[], start: number, count: number) =>
    Array.from({ length: Math.min(items.length, count) },
      (_, offset) => items[(start + offset) % items.length]!.id);
  return [
    ...rotate(ghee, index, 2 + (index % 2)),
    ...rotate(other, index * 3, 1 + (index % 3)),
  ];
}
