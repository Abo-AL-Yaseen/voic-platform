import { Fragment, lazy, Suspense, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import LocatorIcon from "../components/LocatorIcon";
import AppLink from "../components/AppLink";
import type { MapStore } from "../components/StoreMap";
import { emptyStoreFilters, useStores } from "../hooks/stores/queries";
import { pick, withLang, type Lang } from "../i18n";
import type { PublicStore, StoreFilters, StoreProduct } from "../services/stores";
import {
  directionsLink, formatDistance, mapLabel, routeFilters, storeAddress, storePosition, type Coordinates,
} from "../utils/storeLocator";
import "../locator.css";

const StoreMap = lazy(() => import("../components/StoreMap"));
const noStores: PublicStore[] = [];

function resultCount(total: number, lang: Lang) {
  const count = new Intl.NumberFormat(lang).format(total);
  if (lang === "en") return count + (total === 1 ? " store" : " stores");
  switch (new Intl.PluralRules("ar").select(total)) {
    case "zero": return "لا توجد متاجر";
    case "one": return "متجر واحد";
    case "two": return "متجران";
    case "few": return count + " متاجر";
    case "many": return count + " متجرًا";
    default: return count + " متجر";
  }
}

function StoreCard({
  store, selected, lang, select, products, position, short,
}: {
  store: PublicStore; selected: boolean; lang: Lang; select: () => void;
  products: Map<string, StoreProduct>; position: Coordinates | null; short: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const address = storeAddress(store, lang);
  const destination = directionsLink(store);
  const coordinates = storePosition(store);
  const names = store.productIds.flatMap((id) => {
    const product = products.get(id);
    return product ? [product] : [];
  });
  const thumbnails = selected ? names : names.slice(0, 3);
  const approximate = store.precisionLevel === "approximate";
  const missing = store.precisionLevel === "missing";
  return (
    <li className={"locator-store" + (selected ? " is-selected" : "") + (short ? "" : " locator-peek-hidden")} data-card={store.id}>
      <button type="button" className="locator-store-select" aria-pressed={selected} onClick={select}>
        <span className="locator-list-pin"><LocatorIcon name="store" size={20} /></span>
        <span>
          <strong><bdi>{store.name}</bdi></strong>
          <span className="locator-address">
            {[store.address, mapLabel(lang, store.city), mapLabel(lang, store.country)].map((part, index) => (
              <Fragment key={index}>{index > 0 && pick(lang, "، ", ", ")}<bdi>{part}</bdi></Fragment>
            ))}
          </span>
        </span>
        <LocatorIcon name="chevron" size={16} />
      </button>
      {(approximate || missing || (coordinates && position)) && (
        <div className="locator-location-meta">
          {(approximate || missing) && <span>{approximate
            ? pick(lang, "موقع تقريبي", "Approximate location")
            : pick(lang, "الموقع غير محدد", "Location unavailable")}</span>}
          {coordinates && position && <span>{formatDistance(position, coordinates, lang)} · {pick(lang, "خط مستقيم", "straight line")}</span>}
        </div>
      )}
      {thumbnails.length > 0 && (
        <ul className={"locator-store-products" + (selected ? " is-expanded" : "")} aria-label={pick(lang, "المنتجات المرتبطة", "Associated products")}>
          {thumbnails.map((product) => (
            <li key={product.id} title={product.name}>
              {product.image ? <img src={product.image} alt="" width={38} height={38} loading="lazy" />
                : <span className="locator-product-placeholder"><LocatorIcon name="products" size={17} /></span>}
              <bdi className={selected ? "" : "visually-hidden"}>{product.name}</bdi>
            </li>
          ))}
          {!selected && names.length > thumbnails.length && <li className="locator-more-products">+{names.length - thumbnails.length}</li>}
        </ul>
      )}
      {selected && (
        <div className="locator-store-actions">
          {store.phone && <a dir="ltr" className="text-link" href={"tel:" + store.phone.replace(/[^\d+]/g, "")}>{store.phone}</a>}
          {destination ? (
            <a className="button button-primary locator-directions" href={destination} target="_blank" rel="noopener noreferrer">
              <LocatorIcon name={approximate ? "map" : "compass"} size={18} />
              {approximate ? pick(lang, "عرض المنطقة", "View area") : pick(lang, "الاتجاهات", "Directions")}
            </a>
          ) : (
            <button className="button button-primary locator-directions" type="button" onClick={async () => {
              try { await navigator.clipboard.writeText(address); setCopied(true); }
              catch { setCopied(false); }
            }}>{copied ? pick(lang, "تم نسخ العنوان", "Address copied") : pick(lang, "نسخ العنوان", "Copy address")}</button>
          )}
        </div>
      )}
    </li>
  );
}

type Sheet = "peek" | "expanded" | "list";

export default function StoreLocatorPage({ lang, search, go, updateSearch }: {
  lang: Lang; search: string; go: (path: string) => void; updateSearch: (path: string) => void;
}) {
  const [filters, setFilters] = useState(() => routeFilters(search));
  const deferred = useDeferredValue(filters);
  const results = useStores(lang, deferred);
  const [sheet, setSheet] = useState<Sheet>("peek");
  const [selection, setSelection] = useState<string>();
  const [position, setPosition] = useState<Coordinates | null>(null);
  const [location, setLocation] = useState<"idle" | "requesting" | "denied" | "unavailable">("idle");
  const resultList = useRef<HTMLUListElement>(null);
  const dragStart = useRef(0);
  const dragHandled = useRef(false);
  const items = results.data?.items ?? noStores;
  const selected = items.some(({ id }) => id === selection) ? selection : undefined;
  const peek = selected ?? items[0]?.id;
  const products = useMemo(() => new Map(results.data?.products.map((product) => [product.id, product])), [results.data?.products]);
  const points = useMemo(() => items.flatMap((store): MapStore[] => {
    const position = storePosition(store);
    return position ? [{ id: store.id, name: store.name, position, approximate: store.precisionLevel === "approximate" }] : [];
  }), [items]);
  const areas = results.data?.areas ?? [];
  const areaRegion = filters.region || areas.find(({ cities }) => cities.includes(filters.city))?.region || "";
  const areaValue = JSON.stringify([areaRegion, filters.city]);
  const areaAvailable = areas.some(({ region, cities }) => region === areaRegion && (!filters.city || cities.includes(filters.city)));
  const changed = Object.values(filters).some(Boolean);

  useEffect(() => { setFilters(routeFilters(search)); }, [search]);
  useEffect(() => {
    const list = resultList.current;
    if (!list || !selected) return;
    const card = Array.from(list.children).find((child) => (child as HTMLElement).dataset.card === selected);
    if (!card) return;
    const listBox = list.getBoundingClientRect();
    const cardBox = card.getBoundingClientRect();
    if (cardBox.top < listBox.top || cardBox.bottom > listBox.bottom) {
      list.scrollTo({
        top: list.scrollTop + cardBox.top - listBox.top - 6,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
    }
  }, [selected, sheet]);

  function update(next: StoreFilters) {
    setFilters(next);
    setSelection(undefined);
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(next)) if (value) params.set(key, value);
    const href = withLang("/store-locator" + (params.size ? "?" + params : ""), lang);
    updateSearch(href);
  }

  function locate() {
    if (!navigator.geolocation) {
      setLocation("unavailable");
      return;
    }
    if (location === "requesting") return;
    setLocation("requesting");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setPosition([coords.longitude, coords.latitude]); setLocation("idle"); },
      ({ code }) => setLocation(code === 1 ? "denied" : "unavailable"),
      { timeout: 9000, maximumAge: 120000 },
    );
  }

  function select(id: string) {
    setSelection(id);
  }

  const locationFeedback = location === "denied"
    ? pick(lang, "لم تُمنح صلاحية الموقع. يمكنك اختيار المدينة أو البحث بالعنوان.", "Location permission was denied. Search by address or choose a city.")
    : location === "unavailable"
      ? pick(lang, "تعذّر تحديد موقعك. يمكنك مواصلة البحث بالمدينة أو العنوان.", "Your location is unavailable. You can still search by city or address.")
      : location === "requesting" ? pick(lang, "جارٍ تحديد موقعك…", "Finding your location…") : "";

  const product = products.get(filters.product);
  return (
    <main id="main-content" className="locator-page section-pad">
      <header className="locator-heading">
        <div><AppLink go={go} href={withLang("/products", lang)} className="locator-back">{pick(lang, "المنتجات", "Products")}</AppLink>
          <h1>{pick(lang, "نقاط البيع", "Points of sale")}</h1>
        </div>
        <p>{pick(lang, "اعثر على متجر يبيع منتجات VOIC بالقرب منك.", "Find a store for your VOIC products.")}</p>
      </header>
      <section className={"locator-workspace locator-sheet-" + sheet} aria-label={pick(lang, "البحث عن متاجر", "Find stores")}>
        <div className="locator-filters" role="group" aria-label={pick(lang, "تصفية المتاجر", "Filter stores")}>
          <label className="locator-filter locator-product-filter">
            <span id="locator-product-label">{pick(lang, "المنتج", "Product")}</span>
            <span className="locator-filter-control">
              {product?.image ? <img src={product.image} alt="" width={24} height={24} /> : <LocatorIcon name="products" size={17} />}
              <select aria-labelledby="locator-product-label" value={filters.product} onChange={(event) => update({ ...filters, product: event.target.value })}>
                <option value="">{pick(lang, "كل المنتجات", "All products")}</option>
                {filters.product && !product && <option value={filters.product}>{results.data
                  ? pick(lang, "المنتج غير متاح", "Product unavailable") : pick(lang, "المنتج المحدد", "Selected product")}</option>}
                {Array.from(products.values(), (item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </span>
          </label>
          <label className="locator-filter">
            <span id="locator-area-label">{pick(lang, "المدينة أو الولاية", "City or region")}</span>
            <span className="locator-filter-control">
              <LocatorIcon name="pin" size={16} />
              <select aria-labelledby="locator-area-label" value={areaValue} onChange={(event) => {
                const [region, city] = JSON.parse(event.target.value) as [string, string];
                update({ ...filters, region, city });
              }}>
                <option value={JSON.stringify(["", ""])}>{pick(lang, "كل المناطق", "All areas")}</option>
                {(filters.region || filters.city) && !areaAvailable && <option value={areaValue}>
                  {mapLabel(lang, filters.city || filters.region)}
                </option>}
                {areas.map(({ region, cities }) => <optgroup key={region} label={mapLabel(lang, region)}>
                  <option value={JSON.stringify([region, ""])}>{mapLabel(lang, region)} · {pick(lang, "الولاية", "region")}</option>
                  {cities.map((city) => <option key={city} value={JSON.stringify([region, city])}>{mapLabel(lang, city)}</option>)}
                </optgroup>)}
              </select>
            </span>
          </label>
          <label className="locator-filter locator-search-filter">
            <span id="locator-search-label">{pick(lang, "بحث", "Search")}</span>
            <span className="locator-filter-control"><LocatorIcon name="search" size={17} /><input type="search" aria-labelledby="locator-search-label" value={filters.q} maxLength={160}
              placeholder={pick(lang, "اسم أو عنوان", "Name or address")}
              onChange={(event) => update({ ...filters, q: event.target.value })} /></span>
          </label>
          <button type="button" className="locator-reset" disabled={!changed}
            onClick={() => update(emptyStoreFilters)} title={pick(lang, "مسح الفلاتر", "Reset filters")}>
            <LocatorIcon name="reset" size={16} /><span>{pick(lang, "مسح", "Reset")}</span>
          </button>
        </div>
        <div className="locator-map-stage">
          <Suspense fallback={<div className="locator-map-notice" role="status">{pick(lang, "جارٍ تحميل الخريطة…", "Loading map…")}</div>}>
            <StoreMap lang={lang} stores={points} selected={selected} userPosition={position} locate={locate} onSelect={select} />
          </Suspense>
        </div>
        <aside className="locator-results" aria-label={pick(lang, "نتائج البحث", "Search results")}>
          <button type="button" className="locator-sheet-handle" aria-controls={items.length ? "locator-store-results" : undefined}
            aria-expanded={sheet !== "peek"} aria-label={sheet === "peek" ? pick(lang, "توسيع النتائج", "Expand results") : pick(lang, "طي النتائج", "Collapse results")}
            onClick={() => {
              if (dragHandled.current) { dragHandled.current = false; return; }
              setSheet(sheet === "peek" ? "expanded" : "peek");
            }}
            onPointerDown={(event) => {
              dragHandled.current = false;
              dragStart.current = event.clientY;
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerUp={(event) => {
              const delta = event.clientY - dragStart.current;
              if (Math.abs(delta) < 25) return;
              dragHandled.current = true;
              setSheet(delta < 0 ? "expanded" : "peek");
            }}>
            <span />
          </button>
          <header className="locator-results-head">
            <h2>
              <span role="status">
                {results.isPlaceholderData || deferred !== filters
                  ? pick(lang, "جارٍ تحديث النتائج…", "Updating results…")
                  : results.data && !results.isError ? (
                    <>{resultCount(results.data.total, lang)}{product && <>{pick(lang, " لمنتج ", " for ")}<bdi>{product.name}</bdi></>}</>
                  ) : pick(lang, "المتاجر", "Stores")}
              </span>
            </h2>
            <div className="locator-views" role="group" aria-label={pick(lang, "طريقة العرض", "Results view")}>
              <button type="button" aria-pressed={sheet !== "list"} onClick={() => setSheet("peek")}><LocatorIcon name="map" size={16} />{pick(lang, "خريطة", "Map")}</button>
              <button type="button" aria-pressed={sheet === "list"} onClick={() => setSheet("list")}><LocatorIcon name="list" size={16} />{pick(lang, "قائمة", "List")}</button>
            </div>
          </header>
          {locationFeedback && <div className="locator-feedback" role="status">{locationFeedback}</div>}
          {results.isError && <div className="locator-results-message" role="alert">
            <strong>{pick(lang, "تعذّر تحميل المتاجر", "Stores could not be loaded")}</strong>
            <button type="button" className="locator-outline" onClick={() => void results.refetch()}>{pick(lang, "إعادة المحاولة", "Retry")}</button>
          </div>}
          {results.isPending && <div className="locator-results-message" role="status">{pick(lang, "جارٍ تحميل المتاجر…", "Loading stores…")}</div>}
          {!results.isError && !results.isPending && !items.length && (
            <div className="locator-results-message">
              <LocatorIcon name="search" size={25} />
              <strong>{pick(lang, "لا توجد متاجر مطابقة", "No matching stores")}</strong>
              <p>{pick(lang, "جرّب منتجًا آخر أو منطقة أوسع.", "Try another product or a wider area.")}</p>
              {changed && <button type="button" className="locator-outline" onClick={() => update(emptyStoreFilters)}>{pick(lang, "مسح الفلاتر", "Clear filters")}</button>}
            </div>
          )}
          {items.length > 0 && <>
            <ul className="locator-store-results" id="locator-store-results" ref={resultList}
              aria-busy={results.isFetching} tabIndex={0} aria-label={pick(lang, "المتاجر المطابقة", "Matching stores")}>
              {items.map((store) => <StoreCard key={store.id} store={store} lang={lang} products={products} position={position}
                short={peek === store.id} selected={selected === store.id} select={() => select(store.id)} />)}
            </ul>
            {items.length > 1 && <button className="locator-show-all locator-outline" type="button" onClick={() => setSheet("expanded")}>{pick(lang, "عرض كل المتاجر", "Show all stores")}</button>}
          </>}
          <p className="locator-stock-note">{pick(lang, "اسأل المتجر عن توفّر المنتج قبل الزيارة.", "Check product availability with the store before visiting.")}</p>
        </aside>
      </section>
    </main>
  );
}
