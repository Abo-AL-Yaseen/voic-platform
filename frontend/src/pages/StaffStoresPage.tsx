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
    if (error.status === 409) return pick(lang, "عدّل شخص آخر هذا السجل. أغلق النافذة وأعد تحميل القائمة.", "This store has changed. Close the dialog and reload the list.");
    const field = (error.details as { field?: string } | undefined)?.field;
    if (field === "productIds") return pick(lang, "تغيّرت حالة أحد المنتجات. أعد اختياره من الكتالوج.", "A product is no longer available. Select products from the current catalog.");
    if (field === "phone") return pick(lang, "تحقّق من رقم الهاتف.", "Check the phone number.");
    if (field === "latitude" || field === "longitude" || field === "precisionLevel")
      return pick(lang, "تحقّق من دقة الموقع والإحداثيات.", "Check location accuracy and coordinates.");
  }
  return pick(lang, "تعذّر حفظ التغيير. جرّب مرة أخرى.", "The change could not be saved. Try again.");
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
      setError(pick(lang, "أدخل خط العرض وخط الطول أو اختر نقطة على الخريطة.", "Enter both coordinates or pick a point on the map."));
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
    <Modal lang={lang} title={store ? pick(lang, "تعديل نقطة بيع", "Edit store") : pick(lang, "إضافة نقطة بيع", "Add store")}
      onClose={() => { if (!mutation.isPending) onClose(); }}>
      <form className="staff-store-form" onSubmit={save}>
        <fieldset disabled={mutation.isPending} className="staff-store-grid">
          {input("name", pick(lang, "اسم المتجر", "Store name"), 160)}
          {input("country", pick(lang, "البلد", "Country"), 100)}
          {input("region", pick(lang, "الولاية أو المنطقة", "State or region"), 100)}
          {input("city", pick(lang, "المدينة", "City"), 100)}
          {input("address", pick(lang, "عنوان الشارع", "Street address"), 250)}
          {input("phone", pick(lang, "الهاتف (اختياري)", "Phone (optional)"), 40)}
          <label><span>{pick(lang, "دقة الموقع", "Location accuracy")}</span>
            <select value={form.precisionLevel} onChange={(event) => setForm({ ...form, precisionLevel: event.target.value as LocationPrecision })}>
              <option value="missing">{pick(lang, "الموقع غير محدد", "Location unavailable")}</option>
              <option value="approximate">{pick(lang, "موقع تقريبي", "Approximate area")}</option>
              <option value="exact">{pick(lang, "عنوان دقيق", "Exact address")}</option>
            </select>
          </label>
          {form.precisionLevel !== "missing" && <>
            <label><span>{pick(lang, "خط العرض", "Latitude")}</span>
              <input aria-describedby={mapOpen ? "staff-map-hint" : undefined} dir="ltr" type="number" value={latitude}
                min={-85} max={85} step="any" onChange={(event) => setLatitude(event.target.value)} /></label>
            <label><span>{pick(lang, "خط الطول", "Longitude")}</span>
              <input dir="ltr" type="number" value={longitude} min={-180} max={180} step="any" onChange={(event) => setLongitude(event.target.value)} /></label>
          </>}
          <div className="staff-store-span staff-store-location">
            <button type="button" className="locator-outline" aria-expanded={mapOpen} onClick={() => setMapOpen(!mapOpen)}>
              <LocatorIcon name="map" size={16} />{mapOpen ? pick(lang, "إخفاء الخريطة", "Hide map") : pick(lang, "اختيار موقع على الخريطة", "Pick location on map")}
            </button>
            {mapOpen && <>
              <p id="staff-map-hint">{pick(lang, "انقر على الخريطة لتحديد الموقع، أو أدخل الإحداثيات أعلاه.", "Click the map to set a location, or enter the coordinates above.")}</p>
              <div className="staff-map-frame">
                <Suspense fallback={<p role="status">{pick(lang, "جارٍ تحميل الخريطة…", "Loading map…")}</p>}>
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
          <legend>{pick(lang, "المنتجات المرتبطة", "Associated products")} · {form.productIds.length}</legend>
          {form.productIds.length > 0 && (
            <ul className="staff-store-selected">
              {form.productIds.map((id) => {
                const label = productPairs.get(id)?.name ?? pick(lang, "منتج غير متاح", "Unavailable product");
                return <li key={id}><button type="button" onClick={() => toggle(id)} aria-label={pick(lang, "إزالة " + label, "Remove " + label)}>
                  {label}{demo.has(id) && <small>{pick(lang, "تجريبي", "Demo")}</small>}<span aria-hidden="true">×</span>
                </button></li>;
              })}
            </ul>
          )}
          <label><span>{pick(lang, "البحث عن منتج", "Search products")}</span>
            <input type="search" value={productSearch} onChange={(event) => setProductSearch(event.target.value)} />
          </label>
          {catalog.isPending && <p role="status">{pick(lang, "جارٍ تحميل المنتجات…", "Loading products…")}</p>}
          {catalog.isError && <p role="alert">{pick(lang, "تعذّر تحميل المنتجات.", "Could not load products.")} <button type="button" className="text-link" onClick={() => void catalog.refetch()}>{pick(lang, "إعادة المحاولة", "Retry")}</button></p>}
          {!catalog.isPending && !catalog.isError && (
            candidates.length ? (
              <ul className="staff-store-picker" aria-label={pick(lang, "منتجات الكتالوج", "Catalog products")}>
                {candidates.map(([id, product]) => <li key={id}><label>
                  <input type="checkbox" checked={form.productIds.includes(id)} onChange={() => toggle(id)} />
                  {product.image ? <img src={product.image} alt="" width={30} height={30} loading="lazy" /> : <LocatorIcon name="products" size={18} />}
                  <span>{product.name}</span>
                </label></li>)}
              </ul>
            ) : <p>{pick(lang, "لا توجد منتجات مطابقة.", "No matching products.")}</p>
          )}
        </fieldset>
        {error && <p className="field-error" role="alert">{error}</p>}
        <div className="staff-store-form-actions">
          {!store && <small>{pick(lang, "يُحفظ المتجر غير مفعّل إلى أن تفعّله من القائمة.", "New stores stay inactive until activated from the list.")}</small>}
          <button type="button" className="locator-outline" disabled={mutation.isPending} onClick={onClose}>{pick(lang, "إلغاء", "Cancel")}</button>
          <button type="submit" className="button button-primary" disabled={mutation.isPending}>
            {mutation.isPending ? pick(lang, "جارٍ الحفظ…", "Saving…") : pick(lang, "حفظ المتجر", "Save store")}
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
  const title = pick(lang, "نقاط البيع", "Points of sale");

  async function change(store: StaffStore, remove = false) {
    setError(""); setNotice("");
    try {
      await mutation.mutateAsync({ id: store.id, change: remove
        ? { action: "delete", version: store.version }
        : { action: "active", active: !store.active, version: store.version } });
      if (remove && query.data?.items.length === 1 && page > 1) setPage(page - 1);
      setDeleting(undefined);
      setNotice(remove ? pick(lang, "حُذف المتجر.", "Store deleted.") : pick(lang, "تم تحديث حالة المتجر.", "Store status updated."));
    } catch (failure) { setError(errorText(failure, lang)); }
  }

  return (
    <StaffLayout lang={lang} go={go} active={pagePath}>
      <div className="staff-stores">
        <header className="staff-stores-heading">
          <div><h1>{title}</h1><p>{pick(lang, "إدارة المتاجر ومواقعها والمنتجات المرتبطة بها.", "Manage stores, locations and associated products.")}</p></div>
          <button className="button button-primary" type="button" onClick={() => setEditor(null)}>
            <LocatorIcon name="plus" size={17} />{pick(lang, "إضافة متجر", "Add store")}
          </button>
        </header>
        <div className="staff-store-toolbar">
          <label><span>{pick(lang, "بحث", "Search")}</span><input type="search" value={search} maxLength={160}
            placeholder={pick(lang, "اسم، عنوان أو مدينة", "Name, address or city")}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label>
          <label><span>{pick(lang, "الحالة", "Status")}</span><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">{pick(lang, "كل المتاجر", "All stores")}</option>
            <option value="active">{pick(lang, "مفعّل", "Active")}</option>
            <option value="inactive">{pick(lang, "غير مفعّل", "Inactive")}</option>
          </select></label>
          <AppLink className="text-link" href={withLang("/store-locator", lang)} go={go}>{pick(lang, "عرض الخريطة العامة", "View public map")}</AppLink>
        </div>
        {notice && <p role="status" className="cms-message">{notice}</p>}
        {error && !deleting && <p role="alert" className="field-error">{error} <button className="text-link" type="button" onClick={() => void query.refetch()}>{pick(lang, "تحديث القائمة", "Reload list")}</button></p>}
        {query.isPending && <p role="status">{pick(lang, "جارٍ تحميل المتاجر…", "Loading stores…")}</p>}
        {query.isError && <p role="alert">{pick(lang, "تعذّر تحميل المتاجر.", "Could not load stores.")} <button className="text-link" type="button" onClick={() => void query.refetch()}>{pick(lang, "إعادة المحاولة", "Retry")}</button></p>}
        {query.data && <>
          <p className="staff-store-count" role="status">{pick(lang, "المتاجر", "Stores")} · {query.data.total}</p>
          {!query.data.items.length && <p>{pick(lang, "لا توجد متاجر في هذه القائمة.", "No stores in this view.")}</p>}
          <ul className="staff-store-list">
            {query.data.items.map((store) => <li key={store.id} className="staff-store-row">
              <div className="staff-store-identity">
                <span className="locator-list-pin"><LocatorIcon name="pin" size={19} /></span>
                <div><button type="button" className="text-link" onClick={() => setEditor(store)}><strong dir="auto">{store.name}</strong></button>
                  <p dir="auto">{storeAddress(store, lang)}</p>
                  <small>{store.products.length} {pick(lang, "منتجات مرتبطة", "associated products")}
                    {store.precisionLevel !== "exact" && " · " + (store.precisionLevel === "approximate"
                      ? pick(lang, "موقع تقريبي", "Approximate location") : pick(lang, "بلا إحداثيات", "No coordinates"))}</small>
                </div>
              </div>
              <span className={"staff-store-status" + (store.active ? " is-active" : "")}>
                {store.active ? pick(lang, "مفعّل", "Active") : pick(lang, "غير مفعّل", "Inactive")}
              </span>
              <div className="staff-store-actions">
                <button type="button" className="locator-outline" onClick={() => setEditor(store)}>{pick(lang, "تعديل", "Edit")}</button>
                <button type="button" className="text-link" disabled={mutation.isPending} onClick={() => void change(store)}>
                  {store.active ? pick(lang, "إلغاء التفعيل", "Deactivate") : pick(lang, "تفعيل", "Activate")}</button>
                <button type="button" className="text-link staff-store-delete" onClick={() => { setDeleting(store); setError(""); }}>{pick(lang, "حذف", "Delete")}</button>
              </div>
            </li>)}
          </ul>
          {totalPages > 1 && <nav className="pagination" aria-label={pick(lang, "صفحات المتاجر", "Store pages")}>
            <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>{pick(lang, "السابق", "Previous")}</button>
            <span aria-current="page">{page} / {totalPages}</span>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>{pick(lang, "التالي", "Next")}</button>
          </nav>}
        </>}
      </div>
      {editor !== undefined && <StoreEditor store={editor} lang={lang} onClose={() => setEditor(undefined)} onSaved={() => {
        setNotice(pick(lang, "حُفظ المتجر.", "Store saved.")); setEditor(undefined);
      }} />}
      {deleting && <Modal lang={lang} title={pick(lang, "حذف المتجر؟", "Delete store?")} onClose={() => {
        if (!mutation.isPending) { setDeleting(undefined); setError(""); }
      }}>
        <p>{pick(lang, "سيختفي المتجر من الخريطة ومن قائمة الإدارة.", "This removes the store from the map and the management list.")} <strong dir="auto">{deleting.name}</strong></p>
        {error && <p className="field-error" role="alert">{error}</p>}
        <div className="staff-store-form-actions">
          <button type="button" className="locator-outline" disabled={mutation.isPending} onClick={() => { setDeleting(undefined); setError(""); }}>{pick(lang, "إلغاء", "Cancel")}</button>
          <button type="button" className="button button-primary" disabled={mutation.isPending} onClick={() => void change(deleting, true)}>{pick(lang, "تأكيد الحذف", "Confirm deletion")}</button>
        </div>
      </Modal>}
    </StaffLayout>
  );
}
