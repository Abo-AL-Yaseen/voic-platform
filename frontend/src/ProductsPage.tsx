import { translate } from "./translations";
import { sizeLabel, productUseLabel } from "./utils/productLabels";
import { useEffect, useState } from "react";
import type { Product } from "./catalog";
import type { FilterKey } from "./services/products";
import {
  useProducts,
  useProductFilters,
  useProductLookup,
  useSelectedProducts,
  visibleData,
} from "./hooks/products/queries";
import { scopeFromSearch, uniqueProductIds } from "./utils/productScope";
import CatalogStatus, { ProductTranslation } from "./components/CatalogStatus";
import RemoteQuickView from "./components/RemoteQuickView";
import {
  categoryLabel,
  pick,
  productDescription,
  productName,
  secondaryProductName,
  ui,
  withLang,
  type Lang,
} from "./i18n";
import Modal from "./Modal";
import WhereToBuyLink from "./components/WhereToBuyLink";
import ProductPackages from "./components/ProductPackages";

export default function ProductsPage({
  search,
  updateSearch,
  goHome,
  lang,
  go,
}: {
  search: string;
  updateSearch: (params: URLSearchParams) => void;
  goHome: () => void;
  lang: Lang;
  go: (href: string) => void;
}) {
  const params = new URLSearchParams(search);
  const businessCatalog = params.get("business") === "1";
  const listQuery = useProducts(scopeFromSearch(search, lang));
  const filtersQuery = useProductFilters(lang);
  const results = listQuery.data?.items ?? [];
  const filterGroups = (filtersQuery.data?.groups ?? []).map((group) => ({
    ...group,
    title: group.key,
    choices: group.choices.map((choice) => choice.value),
    sections:
      group.key === "size"
        ? [
            {
              title: "الوزن",
              choices: group.choices.filter((c) => !c.value.endsWith("-L")).map((c) => c.value),
            },
            {
              title: "الحجم",
              choices: group.choices.filter((c) => c.value.endsWith("-L")).map((c) => c.value),
            },
          ].filter((section) => section.choices.length)
        : undefined,
  }));
  const [initialCompared] = useState(() => uniqueProductIds(params.getAll("compare")));
  const initialLookup = useProductLookup(initialCompared, lang);
  const [initialized, setInitialized] = useState(!initialCompared.length);
  const [selected, setSelected] = useState<string[]>([]);
  const [inquirySelected, setInquirySelected] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);
  const [notice, setNotice] = useState("");
  const selectedQueries = useSelectedProducts(selected, lang);
  const inquiryQueries = useSelectedProducts(inquirySelected, lang);
  const compared = selectedQueries.flatMap((query) => {
    const p = visibleData(query);
    return p && p.translationAvailable !== false ? [p] : [];
  });
  const detail = params.get("product");
  useEffect(() => {
    if (initialized || !initialLookup.data) return;
    const ids = initialLookup.data.items.map((p) => p.id).slice(0, 3);
    setSelected(ids);
    setComparing(ids.length >= 2);
    setInitialized(true);
    if (initialLookup.data.unavailableIds.length || initialLookup.data.items.length > 3)
      setNotice(
        translate(lang, "products-page:someComparisonIdsAreUnavailableOrExceedThe"),
      );
  }, [initialized, initialLookup.data, lang]);
  const chips = (["category", "brand", "usage", "size"] as FilterKey[]).flatMap((key) =>
    params.getAll(key).map((value) => ({ key, value })),
  );
  const hasFilters = chips.length > 0 || !!params.get("q");
  const t = ui[lang];

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(search);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page" && key !== "product") next.delete("page");
    updateSearch(next);
  }
  function toggleFilter(key: FilterKey, value: string) {
    const next = new URLSearchParams(search);
    const choice = filtersQuery.data?.groups
      .find((g) => g.key === key)
      ?.choices.find((c) => c.value === value);
    const values = next.getAll(key).map((v) => (choice?.legacyValues.includes(v) ? value : v));
    next.delete(key);
    (values.includes(value) ? values.filter((item) => item !== value) : [...values, value]).forEach(
      (item) => next.append(key, item),
    );
    next.delete("page");
    updateSearch(next);
  }
  function clearFilters() {
    const next = new URLSearchParams(search);
    ["q", "category", "brand", "usage", "size"].forEach((key) => next.delete(key));
    next.delete("page");
    updateSearch(next);
  }
  function toggleSelection(product: Product) {
    setInitialized(true);
    if (selected.includes(product.id)) {
      setSelected(selected.filter((id) => id !== product.id));
      setNotice("");
    } else if (selected.length === 3) {
      setNotice(
        translate(lang, "products-page:youCanCompareUpToThreeProductsRemove"),
      );
    } else {
      setSelected([...selected, product.id]);
      setNotice("");
    }
  }
  function toggleInquiry(product: Product) {
    setInquirySelected((current) =>
      current.includes(product.id)
        ? current.filter((id) => id !== product.id)
        : [...current, product.id],
    );
  }
  const groupTitle = (key: FilterKey, _fallback: string) =>
    ({
      category: translate(lang, "products-page:category"),
      brand: translate(lang, "products-page:brand"),
      usage: translate(lang, "products-page:use"),
      size: translate(lang, "products-page:packSize"),
    })[key];
  const choiceLabel = (key: FilterKey, value: string) =>
    filtersQuery.data?.groups
      .find((g) => g.key === key)
      ?.choices.find((c) => c.value === value || c.legacyValues.includes(value))?.label || value;
  const filterChecked = (key: FilterKey, choice: string) => {
    const c = filtersQuery.data?.groups
      .find((g) => g.key === key)
      ?.choices.find((c) => c.value === choice);
    return params.getAll(key).some((v) => v === choice || c?.legacyValues.includes(v));
  };

  return (
    <main className={`catalog-page section-pad ${selected.length ? "has-comparison" : ""}`}>
      <nav className="breadcrumb" aria-label={translate(lang, "products-page:breadcrumb")}>
        <button onClick={goHome}>{t.home}</button>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{t.products}</span>
      </nav>
      <section className="catalog-intro" aria-labelledby="catalog-title">
        <p className="eyebrow">
          {translate(lang, "products-page:fromOurNablusFactoryToYourKitchen")}
        </p>
        <h1 id="catalog-title">
          {translate(lang, "products-page:aProductForEveryRecipe")}
        </h1>
        <p>
          {translate(lang, "products-page:exploreOurProductsAndChooseWhatSuitsYour")}
        </p>
        <div className="collection-note">
          <strong>{businessCatalog ? t.business : translate(lang, "products-page:vegetableGheeAndOils")}</strong>
          <span>
            {translate(lang, businessCatalog ? "catalog:businessIntro" : "catalog:intro")}
          </span>
        </div>
      </section>
      <div className="catalog-toolbar">
        <div className="catalog-search">
          <label htmlFor="product-search">{translate(lang, "products-page:searchProducts")}</label>
          <input
            id="product-search"
            type="search"
            placeholder={translate(lang, "products-page:searchProducts2")}
            value={params.get("q") || ""}
            onChange={(event) => setParam("q", event.target.value)}
          />
        </div>
        <div className="catalog-sort">
          <label htmlFor="product-sort">{translate(lang, "products-page:sortProducts")}</label>
          <select
            id="product-sort"
            value={params.get("sort") === "desc" ? "desc" : "asc"}
            onChange={(event) => setParam("sort", event.target.value)}
          >
            <option value="asc">{translate(lang, "products-page:alphabeticalAZ")}</option>
            <option value="desc">{translate(lang, "products-page:alphabeticalZA")}</option>
          </select>
        </div>
      </div>
      <div className="catalog-results-heading">
        <p role="status" aria-live="polite">
          {translate(lang, "products-page:ofProducts", { total: listQuery.data?.total ?? "—", totalpublished: listQuery.data?.totalPublished ?? "—" })}
        </p>
        <button className="text-link" onClick={clearFilters} disabled={!hasFilters}>
          {translate(lang, "products-page:clearFilters")}
        </button>
      </div>
      {!initialized && <CatalogStatus query={initialLookup} lang={lang} />}
      {notice && !selected.length && <p role="alert">{notice}</p>}
      {hasFilters && (
        <div className="filter-chips" aria-label={translate(lang, "products-page:activeFilters")}>
          {params.get("q") && (
            <button onClick={() => setParam("q", "")}>
              {translate(lang, "products-page:search")} {params.get("q")} <span aria-hidden="true">×</span>
            </button>
          )}
          {chips.map(({ key, value }) => (
            <button key={`${key}-${value}`} onClick={() => toggleFilter(key, value)}>
              {choiceLabel(key, value)} <span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
      )}
      <div className="catalog-layout">
        <aside
          className="catalog-sidebar"
          aria-label={translate(lang, "products-page:filterProducts")}
        >
          <h2>{translate(lang, "products-page:chooseWhatSuitsYou")}</h2>
          <CatalogStatus query={filtersQuery} lang={lang} />
          {filterGroups.map(({ key, title, choices, sections }) => (
            <fieldset key={key}>
              <legend>{groupTitle(key, title)}</legend>
              {(sections || [{ title: "", choices }]).map((section) => (
                <div className="filter-choice-group" key={section.title || key}>
                  {section.title && (
                    <p className="filter-subheading">
                      {translate(lang, section.title === "الوزن" ? "catalog:weight" : "catalog:volume")}
                    </p>
                  )}
                  {section.choices.map((choice) => (
                    <label className="check-option" key={choice}>
                      <input
                        type="checkbox"
                        checked={filterChecked(key, choice)}
                        onChange={() => toggleFilter(key, choice)}
                      />
                      <span>{choiceLabel(key, choice)}</span>
                    </label>
                  ))}
                </div>
              ))}
            </fieldset>
          ))}
        </aside>
        <section className="catalog-results" aria-label={t.products}>
          <CatalogStatus query={listQuery} lang={lang} />
          {listQuery.data &&
            !listQuery.data.invalidPage &&
            (results.length ? (
              <div className="product-grid catalog-grid">
                {results.map((product) => (
                  <ProductTranslation key={product.id} product={product} lang={lang}>
                    <article className="product-card catalog-card">
                      {product.image ? (
                        <img src={product.image} alt={productName(product, lang)} loading="lazy" />
                      ) : (
                        <div
                          className="missing-product-image"
                          role="img"
                          aria-label={translate(lang, "products-page:imageUnavailable")}
                        >
                          <span>{translate(lang, "products-page:imageUnavailable")}</span>
                        </div>
                      )}
                      <h3>{productName(product, lang)}</h3>
                      <span className="product-english-name" dir={lang === "ar" ? "ltr" : "rtl"}>
                        {secondaryProductName(product, lang)}
                      </span>
                      <span className="product-type">{categoryLabel(product, lang)}</span>
                      <p>{productDescription(product, lang)}</p>
                      {product.sizes.length > 0 && (
                        <strong className="sizes">
                          {product.sizes.map((size) => sizeLabel(product, size, lang)).join(" • ")}
                        </strong>
                      )}
                      <button
                        className="button button-secondary"
                        aria-label={`${t.details}: ${productName(product, lang)}`}
                        onClick={() => setParam("product", product.id)}
                      >
                        {t.details}
                      </button>
                      <WhereToBuyLink productId={product.id} lang={lang} go={go} />
                      {businessCatalog && <button
                        className={`inquiry-select-button ${inquirySelected.includes(product.id) ? "is-selected" : ""}`}
                        aria-pressed={inquirySelected.includes(product.id)}
                        onClick={() => toggleInquiry(product)}
                      >
                        {inquirySelected.includes(product.id)
                          ? translate(lang, "products-page:addedToInquiry")
                          : translate(lang, "products-page:addToInquiry")}
                      </button>}
                      <label className="check-option compare-option">
                        <input
                          type="checkbox"
                          checked={selected.includes(product.id)}
                          onChange={() => toggleSelection(product)}
                        />
                        <span>{t.compare}</span>
                      </label>
                    </article>
                  </ProductTranslation>
                ))}
              </div>
            ) : (
              <div className="catalog-empty">
                <h2>
                  {listQuery.data.totalPublished === 0
                    ? translate(lang, "products-page:noPublishedProductsYet")
                    : translate(lang, "products-page:noProductsMatchYourSearch")}
                </h2>
                <p>
                  {translate(lang, "products-page:tryChangingTheSearchTermOrFilters")}
                </p>
                <button className="button button-primary" onClick={clearFilters}>
                  {translate(lang, "products-page:clearFilters")}
                </button>
              </div>
            ))}
          {listQuery.data?.invalidPage && (
            <p role="alert">
              {translate(lang, "products-page:thisPageIsNoLongerValidReturnTo")}{" "}
              <button onClick={() => setParam("page", "1")}>
                {translate(lang, "products-page:firstPage")}
              </button>
            </p>
          )}
          {listQuery.data && listQuery.data.totalPages > 1 && (
            <nav
              className="catalog-pagination"
              aria-label={translate(lang, "products-page:resultPages")}
            >
              <button
                className="button button-secondary"
                disabled={listQuery.data.page <= 1}
                onClick={() => setParam("page", String(listQuery.data!.page - 1))}
              >
                {ui[lang].back}
              </button>
              <span role="status">
                {listQuery.data.page} / {listQuery.data.totalPages}
              </span>
              <button
                className="button button-secondary"
                disabled={!listQuery.data.nextPage}
                onClick={() => setParam("page", String(listQuery.data!.nextPage))}
              >
                {ui[lang].next}
              </button>
            </nav>
          )}
        </section>
      </div>
      {selected.length > 0 && (
        <section
          className="comparison-bar"
          aria-label={translate(lang, "products-page:productsSelectedForComparison")}
        >
          <div className="comparison-selected">
            <strong>
              {translate(lang, "products-page:compare3", { length: selected.length })}
            </strong>
            {selected.map((id, index) => (
              <div key={id}>
                <button onClick={() => setSelected((ids) => ids.filter((value) => value !== id))}>
                  {visibleData(selectedQueries[index])
                    ? productName(visibleData(selectedQueries[index])!, lang) || id
                    : id}{" "}
                  <span aria-hidden="true">×</span>
                </button>
                <CatalogStatus query={selectedQueries[index]} lang={lang} />
                {visibleData(selectedQueries[index])?.translationAvailable === false && (
                  <ProductTranslation product={visibleData(selectedQueries[index])!} lang={lang}>
                    {null}
                  </ProductTranslation>
                )}
              </div>
            ))}
          </div>
          <div className="comparison-actions">
            <button
              className="text-link"
              onClick={() => {
                setSelected([]);
                setNotice("");
              }}
            >
              {translate(lang, "products-page:clearSelection")}
            </button>
            <button className="button button-primary" onClick={() => setComparing(true)}>
              {translate(lang, "products-page:compareProducts")}
            </button>
          </div>
          <p className="comparison-notice" role="alert">
            {notice}
          </p>
        </section>
      )}
      {businessCatalog && inquirySelected.length > 0 && (
        <section className="inquiry-selection-bar" aria-live="polite">
          <div>
            <strong>
              {translate(lang, "products-page:productsSelectedForInquiry", { length: inquirySelected.length })}
            </strong>
            <span>
              {translate(lang, "products-page:inquirySelectionIsNotLimitedToThreeProducts")}
            </span>
          </div>
          <div>
            {inquirySelected.map((id, index) => (
              <div key={id}>
                <button
                  className="text-link"
                  onClick={() => setInquirySelected((ids) => ids.filter((v) => v !== id))}
                >
                  {visibleData(inquiryQueries[index])
                    ? productName(visibleData(inquiryQueries[index])!, lang) || id
                    : id}{" "}
                  ×
                </button>
                <CatalogStatus query={inquiryQueries[index]} lang={lang} />
              </div>
            ))}
          </div>
          <button
            className="button button-primary"
            disabled={inquiryQueries.some((q) => !visibleData(q))}
            onClick={() =>
              go(
                withLang(
                  `/business?products=${encodeURIComponent(inquirySelected.join(","))}`,
                  lang,
                ),
              )
            }
          >
            {translate(lang, "products-page:continueInquiry")}
          </button>
        </section>
      )}
      {detail && (
        <RemoteQuickView id={detail} lang={lang} onClose={() => setParam("product", "")} go={go} />
      )}
      {comparing && (
        <Modal
          title={translate(lang, "products-page:productComparison")}
          onClose={() => setComparing(false)}
          lang={lang}
        >
          {selected.map((id, index) => (
            <div key={id}>
              <CatalogStatus query={selectedQueries[index]} lang={lang} />
              {visibleData(selectedQueries[index])?.translationAvailable === false && (
                <ProductTranslation product={visibleData(selectedQueries[index])!} lang={lang}>
                  {null}
                </ProductTranslation>
              )}
            </div>
          ))}
          <p className="comparison-intro">
            {translate(lang, "products-page:compareProductTypeUsesAndPackFormatsTo")}
          </p>
          <div
            className="comparison-table-wrap"
            tabIndex={0}
            role="region"
            aria-label={translate(lang, "products-page:productComparisonTable")}
          >
            <table className="comparison-table">
              <thead>
                <tr>
                  <th scope="col">{translate(lang, "products-page:product")}</th>
                  {compared.map((product) => (
                    <th scope="col" key={product.id}>
                      {productName(product, lang)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">{translate(lang, "products-page:otherName")}</th>
                  {compared.map((product) => (
                    <td key={product.id}>{secondaryProductName(product, lang)}</td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">{translate(lang, "products-page:productType")}</th>
                  {compared.map((product) => (
                    <td key={product.id}>{categoryLabel(product, lang)}</td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">{translate(lang, "products-page:uses")}</th>
                  {compared.map((product) => (
                    <td key={product.id}>
                      {product.useKeys.length
                        ? product.useKeys
                            .map((use) => productUseLabel(product, use, lang))
                            .join(" • ")
                        : "—"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">{translate(lang, "products-page:sizesAndPackaging")}</th>
                  {compared.map((product) => (
                    <td key={product.id}>
                      {(product.packaging || product.sizes).length
                        ? <ProductPackages product={product} lang={lang} />
                        : "—"}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </Modal>
      )}
    </main>
  );
}
