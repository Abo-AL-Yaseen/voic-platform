export const storeIconPath = "M3 9.5 5 4h14l2 5.5v1a2.5 2.5 0 0 1-4.5 1.5 2.5 2.5 0 0 1-4.5 0 2.5 2.5 0 0 1-4.5 0A2.5 2.5 0 0 1 3 10.5v-1ZM5 13v7h14v-7M10 20v-5h4v5";

const paths = {
  pin: "M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z M12 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z",
  search: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM16 16l4 4",
  locate: "M12 2v4m0 12v4M2 12h4m12 0h4m-10-7a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm0 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  plus: "M5 12h14m-7-7v14",
  minus: "M5 12h14",
  compass: "M5 19 9 9l10-4-4 10-10 4Z M9 9l6 6",
  list: "M9 5h11M9 12h11M9 19h11M4 5h.01M4 12h.01M4 19h.01",
  map: "m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15",
  fit: "M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5",
  reset: "M4 11a8 8 0 1 1 3 7m-3-7V5m0 6h6",
  chevron: "m6 9 6 6 6-6",
  products: "m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M4 7.5l8 4.5v9M8 5.2l8 4.5",
  store: storeIconPath,
  restaurant: "M5 4v7a3 3 0 0 0 6 0V4M8 4v16M18 20V4c-2 1-3 3-3 6v3h3",
  sweets: "M6 12a4 4 0 0 1 3-4 3 3 0 0 1 6 0 4 4 0 0 1 3 4m-1 0-2 8H9l-2-8m-2 0h14",
  bakery: "M5 15a7 7 0 1 1 14 0v4H5v-4Zm4-5 2 3m2-4 2 3",
  distribution: "m3 8 5-3 5 3v6l-5 3-5-3V8Zm0 0 5 3 5-3m-5 3v6m5-9 4-2 4 2v6l-4 2-4-2m4-4 4-2m-4 2v6",
};
export default function LocatorIcon({ name, size = 19 }: { name: keyof typeof paths; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>;
}
