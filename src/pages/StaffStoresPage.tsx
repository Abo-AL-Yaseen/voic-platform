import { translate } from "../translations";
import { lazy, Suspense, useDeferredValue, useMemo, useState, type FormEvent } from "react";
import AppLink from "../components/AppLink";
import LocatorIcon from "../components/LocatorIcon";
import { StaffLayout } from "../components/WorkspaceLayouts";
import Modal from "../Modal";
import { useAllProducts } from "../hooks/products/queries";
import { useStaffStores, useStoreWrite } from "../hooks/stores/queries";
import { pick, productName, withLang, type Lang } from "../i18n";
import { ApiError } from "../services/api";
import type { StaffStore, StoreForm, LocationPrecision } from "../services/stores";
import { storeAddress } from "../utils/storeLocator";
import "../locator.css";
import "../staff-stores.css";

const StoreMap = lazy(() => import("../components/StoreMap"));
const pagePath = "/staff/stores";
const newStore = {
  name: "", country: "Germany", region: "", city: "", address: "", phone: null,
  latitude: null, longitude: null, precisionLevel: "missing", productIds: [],
} satisfies StoreForm;

function errorText(error: unknown, lang: Lang) {
  if (error instanceof ApiError) {
    if (error.status === 409) return translate(lang, "staff-stores-page:thisStoreHasChangedCloseTheDialogAnd");
    const field = (error.details as { field?: string } | undefined)?.field;
    if (field === "productIds") return translate(lang, "staff-stores-page:aProductIsNoLongerAvailableSelectProducts");
    if (field === "phone") return translate(lang, "staff-stores-page:checkThePhoneNumber");
    if (field === "latitude" || field === "longitude" || field === "precisionLevel")
      return translate(lang, "staff-stores-page:checkLocationAccuracyAndCoordinates");
  }
  return translate(lang, "staff-stores-page:theChangeCouldNotBeSavedTryAgain");
}

function StoreEditor({ store, lang, onClose, onSaved }: {
  store: StaffStore | null; lang: Lang; onClose: () => void; onSaved: () => void;
}) {
  const [form, setForm] = useState<StoreForm>(() => store ? {
    name: store.name, country: store.country, region: store.region, city: store.city,
    address: store.address, phone: store.phone, latitude: store.latitude, longitude: store.longitude,
    precisionLevel: store.precisionLevel, productIds: store.products.map(({ productId }) => productId),
  } : newStore);
  const [latitude, setLatitude] = useState(String(form.latitude ?? ""));
  const [longitude, setLongitude] = useState(String(form.longitude ?? ""));
  const [productSearch, setProductSearch] = useState("");
  const [mapOpen, setMapOpen] = useState(false);
  const [error, setError] = useState("");
  const catalog = useAllProducts({ locale: lang });
  const mutation = useStoreWrite();
  const productPairs = useMemo(() => new Map(catalog.data?.flatMap((product) => product.translationAvailable === false
    ? [] : [[product.id, { name: productName(product, lang), image: product.image }] as const])), [catalog.data, lang]);
  const q = productSearch.trim().toLocaleLowerCase(lang);
  const candidates = [...productPairs].filter(([, { name }]) => name.toLocaleLowerCase(lang).includes(q));
  const demo = new Set(store?.products.filter((product) => product.demo).map(({ productId }) => productId));
  const lat = latitude.trim() ? Number(latitude) : null;
  const lng = longitude.trim() ? Number(longitude) : null;
  const pinned = useMemo(() => lat !== null && lng !== null && Math.abs(lat) <= 85 && Math.abs(lng) <= 180
    ? [{ id: "editor-location", name: form.name, position: [lng, lat] as [number, number], approximate: form.precisionLevel === "approximate" }] : [],
  [lat, lng, form.name, form.precisionLevel]);

  const input = (key: "name" | "country" | "region" | "city" | "address" | "phone", label: string, limit: number) => (
    <label className={key === "address" ? "staff-store-span" : undefined}>
      <span>{label}</span>
      <input value={form[key] ?? ""} maxLength={limit} required={key !== "phone"}
        type={key === "phone" ? "tel" : "text"} dir="auto"
        onChange={(event) => setForm({ ...form, [key]: event.target.value })} />
    </label>
  );
  const toggle = (id: string) => setForm({
    ...form, productIds: form.productIds.includes(id) ? form.productIds.filter((value) => value !== id) : [...form.productIds, id],
  });

  async function save(event: FormEvent) {
    event.preventDefault();
    const missing = form.precisionLevel === "missing";
    if (!missing && (lat === null || lng === null || !Number.isFinite(lat) || !Number.isFinite(lng))) {
      setError(translate(lang, "staff-stores-page:enterBothCoordinatesOrPickAPointOn"));
      return;
    }
    const value = { ...form, latitude: missing ? null : lat, longitude: missing ? null : lng };
    setError("");
    try {
      await mutation.mutateAsync(store ? { id: store.id, change: { action: "save", version: store.version, store: value } } : value);
      onSaved();
    } catch (failure) { setError(errorText(failure, lang)); }
  }

  return (
    <Modal lang={lang} title={store ? translate(lang, "staff-stores-page:editStore") : translate(lang, "staff-stores-page:addStore")}
      onClose={() => { if (!mutation.isPending) onClose(); }}>
      <form className="staff-store-form" onSubmit={save}>
        <fieldset disabled={mutation.isPending} className="staff-store-grid">
          {input("name", translate(lang, "staff-stores-page:storeName"), 160)}
          {input("country", translate(lang, "staff-stores-page:country"), 100)}
          {input("region", translate(lang, "staff-stores-page:stateOrRegion"), 100)}
          {input("city", translate(lang, "staff-stores-page:city"), 100)}
          {input("address", translate(lang, "staff-stores-page:streetAddress"), 250)}
          {input("phone", translate(lang, "staff-stores-page:phoneOptional"), 40)}
          <label><span id="staff-store-location-accuracy">{translate(lang, "staff-stores-page:locationAccuracy")}</span>
            <select aria-labelledby="staff-store-location-accuracy" value={form.precisionLevel} onChange={(event) => setForm({ ...form, precisionLevel: event.target.value as LocationPrecision })}>
              <option value="missing">{translate(lang, "staff-stores-page:locationUnavailable")}</option>
              <option value="approximate">{translate(lang, "staff-stores-page:approximateArea")}</option>
              <option value="exact">{translate(lang, "staff-stores-page:exactAddress")}</option>
            </select>
          </label>
          {form.precisionLevel !== "missing" && <>
            <label><span>{translate(lang, "staff-stores-page:latitude")}</span>
              <input aria-describedby={mapOpen ? "staff-map-hint" : undefined} dir="ltr" type="number" value={latitude}
                min={-85} max={85} step="any" onChange={(event) => setLatitude(event.target.value)} /></label>
            <label><span>{translate(lang, "staff-stores-page:longitude")}</span>
              <input dir="ltr" type="number" value={longitude} min={-180} max={180} step="any" onChange={(event) => setLongitude(event.target.value)} /></label>
          </>}
          <div className="staff-store-span staff-store-location">
            <button type="button" className="locator-outline" aria-expanded={mapOpen} onClick={() => setMapOpen(!mapOpen)}>
              <LocatorIcon name="map" size={16} />{mapOpen ? translate(lang, "staff-stores-page:hideMap") : translate(lang, "staff-stores-page:pickLocationOnMap")}
            </button>
            {mapOpen && <>
              <p id="staff-map-hint">{translate(lang, "staff-stores-page:clickTheMapToSetALocationOr")}</p>
              <div className="staff-map-frame">
                <Suspense fallback={<p role="status">{translate(lang, "staff-stores-page:loadingMap")}</p>}>
                  <StoreMap lang={lang} stores={pinned} selected={pinned[0]?.id} onPick={([nextLng, nextLat]) => {
                    setLongitude(String(nextLng)); setLatitude(String(nextLat));
                    if (form.precisionLevel === "missing") setForm({ ...form, precisionLevel: "approximate" });
                  }} />
                </Suspense>
              </div>
            </>}
          </div>
        </fieldset>
        <fieldset disabled={mutation.isPending} className="staff-store-product-field">
          <legend>{translate(lang, "staff-stores-page:associatedProducts")} · {form.productIds.length}</legend>
          {form.productIds.length > 0 && (
            <ul className="staff-store-selected">
              {form.productIds.map((id) => {
                const label = productPairs.get(id)?.name ?? translate(lang, "staff-stores-page:unavailableProduct");
                return <li key={id}><button type="button" onClick={() => toggle(id)} aria-label={translate(lang, "common:removeItem", { name: label })}>
                  {label}{demo.has(id) && <small>{translate(lang, "staff-stores-page:demo")}</small>}<span aria-hidden="true">×</span>
                </button></li>;
              })}
            </ul>
          )}
          <label><span>{translate(lang, "staff-stores-page:searchProducts")}</span>
            <input type="search" value={productSearch} onChange={(event) => setProductSearch(event.target.value)} />
          </label>
          {catalog.isPending && <p role="status">{translate(lang, "staff-stores-page:loadingProducts")}</p>}
          {catalog.isError && <p role="alert">{translate(lang, "staff-stores-page:couldNotLoadProducts")} <button type="button" className="text-link" onClick={() => void catalog.refetch()}>{translate(lang, "staff-stores-page:retry")}</button></p>}
          {!catalog.isPending && !catalog.isError && (
            candidates.length ? (
              <ul className="staff-store-picker" aria-label={translate(lang, "staff-stores-page:catalogProducts")}>
                {candidates.map(([id, product]) => <li key={id}><label>
                  <input type="checkbox" checked={form.productIds.includes(id)} onChange={() => toggle(id)} />
                  {product.image ? <img src={product.image} alt="" width={30} height={30} loading="lazy" /> : <LocatorIcon name="products" size={18} />}
                  <span>{product.name}</span>
                </label></li>)}
              </ul>
            ) : <p>{translate(lang, "staff-stores-page:noMatchingProducts")}</p>
          )}
        </fieldset>
        {error && <p className="field-error" role="alert">{error}</p>}
        <div className="staff-store-form-actions">
          {!store && <small>{translate(lang, "staff-stores-page:newStoresStayInactiveUntilActivatedFromThe")}</small>}
          <button type="button" className="locator-outline" disabled={mutation.isPending} onClick={onClose}>{translate(lang, "staff-stores-page:cancel")}</button>
          <button type="submit" className="button button-primary" disabled={mutation.isPending}>
            {mutation.isPending ? translate(lang, "staff-stores-page:saving") : translate(lang, "staff-stores-page:saveStore")}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function StaffStoresPage({ lang, go }: { lang: Lang; go: (href: string) => void }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState<StaffStore | null>();
  const [deleting, setDeleting] = useState<StaffStore>();
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const query = useStaffStores(useDeferredValue(search), status, page);
  const mutation = useStoreWrite();
  const totalPages = query.data?.totalPages ?? 1;
  const title = translate(lang, "staff-stores-page:pointsOfSale");

  async function change(store: StaffStore, remove = false) {
    setError(""); setNotice("");
    try {
      await mutation.mutateAsync({ id: store.id, change: remove
        ? { action: "delete", version: store.version }
        : { action: "active", active: !store.active, version: store.version } });
      if (remove && query.data?.items.length === 1 && page > 1) setPage(page - 1);
      setDeleting(undefined);
      setNotice(remove ? translate(lang, "staff-stores-page:storeDeleted") : translate(lang, "staff-stores-page:storeStatusUpdated"));
    } catch (failure) { setError(errorText(failure, lang)); }
  }

  return (
    <StaffLayout lang={lang} go={go} active={pagePath}>
      <div className="staff-stores">
        <header className="staff-stores-heading">
          <div><h1>{title}</h1><p>{translate(lang, "staff-stores-page:manageStoresLocationsAndAssociatedProducts")}</p></div>
          <button className="button button-primary" type="button" onClick={() => setEditor(null)}>
            <LocatorIcon name="plus" size={17} />{translate(lang, "staff-stores-page:addStore2")}
          </button>
        </header>
        <div className="staff-store-toolbar">
          <label><span>{translate(lang, "staff-stores-page:search")}</span><input type="search" value={search} maxLength={160}
            placeholder={translate(lang, "staff-stores-page:nameAddressOrCity")}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label>
          <label><span id="staff-store-status-label">{translate(lang, "staff-stores-page:status")}</span><select aria-labelledby="staff-store-status-label" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">{translate(lang, "staff-stores-page:allStores")}</option>
            <option value="active">{translate(lang, "staff-stores-page:active")}</option>
            <option value="inactive">{translate(lang, "staff-stores-page:inactive")}</option>
          </select></label>
          <AppLink className="text-link" href={withLang("/store-locator", lang)} go={go}>{translate(lang, "staff-stores-page:viewPublicMap")}</AppLink>
        </div>
        {notice && <p role="status" className="cms-message">{notice}</p>}
        {error && !deleting && <p role="alert" className="field-error">{error} <button className="text-link" type="button" onClick={() => void query.refetch()}>{translate(lang, "staff-stores-page:reloadList")}</button></p>}
        {query.isPending && <p role="status">{translate(lang, "staff-stores-page:loadingStores")}</p>}
        {query.isError && <p role="alert">{translate(lang, "staff-stores-page:couldNotLoadStores")} <button className="text-link" type="button" onClick={() => void query.refetch()}>{translate(lang, "staff-stores-page:retry")}</button></p>}
        {query.data && <>
          <p className="staff-store-count" role="status">{translate(lang, "staff-stores-page:stores")} · {query.data.total}</p>
          {!query.data.items.length && <p>{translate(lang, "staff-stores-page:noStoresInThisView")}</p>}
          <ul className="staff-store-list">
            {query.data.items.map((store) => <li key={store.id} className="staff-store-row">
              <div className="staff-store-identity">
                <span className="locator-list-pin"><LocatorIcon name="pin" size={19} /></span>
                <div><button type="button" className="text-link" onClick={() => setEditor(store)}><strong dir="auto">{store.name}</strong></button>
                  <p dir="auto">{storeAddress(store, lang)}</p>
                  <small>{store.products.length} {translate(lang, "staff-stores-page:associatedProducts2")}
                    {store.precisionLevel !== "exact" && " · " + (store.precisionLevel === "approximate"
                      ? translate(lang, "staff-stores-page:approximateLocation") : translate(lang, "staff-stores-page:noCoordinates"))}</small>
                </div>
              </div>
              <span className={"staff-store-status" + (store.active ? " is-active" : "")}>
                {store.active ? translate(lang, "staff-stores-page:active") : translate(lang, "staff-stores-page:inactive")}
              </span>
              <div className="staff-store-actions">
                <button type="button" className="locator-outline" onClick={() => setEditor(store)}>{translate(lang, "staff-stores-page:edit")}</button>
                <button type="button" className="text-link" disabled={mutation.isPending} onClick={() => void change(store)}>
                  {store.active ? translate(lang, "staff-stores-page:deactivate") : translate(lang, "staff-stores-page:activate")}</button>
                <button type="button" className="text-link staff-store-delete" onClick={() => { setDeleting(store); setError(""); }}>{translate(lang, "staff-stores-page:delete")}</button>
              </div>
            </li>)}
          </ul>
          {totalPages > 1 && <nav className="pagination" aria-label={translate(lang, "staff-stores-page:storePages")}>
            <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>{translate(lang, "staff-stores-page:previous")}</button>
            <span aria-current="page">{page} / {totalPages}</span>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>{translate(lang, "staff-stores-page:next")}</button>
          </nav>}
        </>}
      </div>
      {editor !== undefined && <StoreEditor store={editor} lang={lang} onClose={() => setEditor(undefined)} onSaved={() => {
        setNotice(translate(lang, "staff-stores-page:storeSaved")); setEditor(undefined);
      }} />}
      {deleting && <Modal lang={lang} title={translate(lang, "staff-stores-page:deleteStore")} onClose={() => {
        if (!mutation.isPending) { setDeleting(undefined); setError(""); }
      }}>
        <p>{translate(lang, "staff-stores-page:thisRemovesTheStoreFromTheMapAnd")} <strong dir="auto">{deleting.name}</strong></p>
        {error && <p className="field-error" role="alert">{error}</p>}
        <div className="staff-store-form-actions">
          <button type="button" className="locator-outline" disabled={mutation.isPending} onClick={() => { setDeleting(undefined); setError(""); }}>{translate(lang, "staff-stores-page:cancel")}</button>
          <button type="button" className="button button-primary" disabled={mutation.isPending} onClick={() => void change(deleting, true)}>{translate(lang, "staff-stores-page:confirmDeletion")}</button>
        </div>
      </Modal>}
    </StaffLayout>
  );
}
