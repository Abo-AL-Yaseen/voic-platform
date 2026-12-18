import { localeSuffix, regionalLocale } from "./locale";
import { translate } from "./translations";
import { usePublishedPage, useRecipes, useRecipe } from "./hooks/content/queries";
import ContentStatus from "./components/ContentStatus";
import RecipeImage from "./components/RecipeImage";
import { KitchenEntry } from "./features/heritageKitchen/KitchenEntries";
import { sizeLabel, productUseLabel } from "./utils/productLabels";
import { useEffect, useState } from "react";
import { type Product, type UseKey } from "./catalog";
import {
  categoryLabel,
  arrow,
  formatSize,
  pick,
  productDescription,
  productName,
  secondaryProductName,
  ui,
  useLabel,
  withLang,
  type Lang,
} from "./i18n";
import InquiryForm from "./InquiryForm";
import Modal from "./Modal";
import RemoteQuickView from "./components/RemoteQuickView";
import CatalogStatus, { ProductTranslation } from "./components/CatalogStatus";
import {
  useProduct,
  useRelatedProducts,
  useAllProducts,
  useProductLookup,
  useProductFilters,
  useSelectedProducts,
  visibleData,
} from "./hooks/products/queries";
import type { Recipe } from "./recipes";
import { uniqueProductIds } from "./utils/productScope";
import WhereToBuyLink from "./components/WhereToBuyLink";
import ProductPackages from "./components/ProductPackages";
import InquiryProductSelector from "./components/InquiryProductSelector";
import LocatorIcon from "./components/LocatorIcon";
import { businessSectors, focusBusinessProducts, inquiryHref } from "./utils/businessInquiry";
import { storeRoute } from "./utils/storeLocator";

type PageProps = { lang: Lang; go: (href: string) => void; search?: string };

function PageLink({
  href,
  go,
  className,
  children,
}: {
  href: string;
  go: (href: string) => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      className={className}
      onClick={(event) => {
        if (!event.metaKey && !event.ctrlKey && !event.shiftKey) {
          event.preventDefault();
          go(href);
        }
      }}
    >
      {children}
    </a>
  );
}

function Breadcrumb({
  lang,
  go,
  items,
}: PageProps & { items: { label: string; href?: string }[] }) {
  return (
    <nav
      className="breadcrumb page-breadcrumb"
      aria-label={translate(lang, "pages:breadcrumb")}
    >
      <PageLink href={withLang("/", lang)} go={go}>
        {ui[lang].home}
      </PageLink>
      {items.map((item) => (
        <span className="breadcrumb-segment" key={item.label}>
          <span aria-hidden="true">/</span>
          {item.href ? (
            <PageLink href={withLang(item.href, lang)} go={go}>
              {item.label}
            </PageLink>
          ) : (
            <span aria-current="page">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

function ProductImage({ product, lang }: { product: Product; lang: Lang }) {
  return product.image ? (
    <img crossOrigin="anonymous" src={product.image} alt={productName(product, lang)} />
  ) : (
    <div
      className="missing-product-image"
      role="img"
      aria-label={translate(lang, "pages:imageUnavailable")}
    >
      {translate(lang, "pages:imageUnavailable")}
    </div>
  );
}

function ProductMiniCard({
  product,
  lang,
  go,
  onQuick,
  reason,
  selectable,
  selected,
  onSelect,
  onInquiry,
  inquirySelected,
}: {
  product: Product;
  lang: Lang;
  go: (href: string) => void;
  onQuick?: () => void;
  reason?: string;
  selectable?: boolean;
  selected?: boolean;
  onSelect?: () => void;
  onInquiry?: () => void;
  inquirySelected?: boolean;
}) {
  return (
    <ProductTranslation product={product} lang={lang}>
      <article className="product-card catalog-card mini-product-card">
        <ProductImage product={product} lang={lang} />
        <span className="product-type">{categoryLabel(product, lang)}</span>
        <h3>{productName(product, lang)}</h3>
        <span className="product-english-name" dir={lang === "ar" ? "ltr" : "rtl"}>
          {secondaryProductName(product, lang)}
        </span>
        <p>{reason || productDescription(product, lang)}</p>
        {product.sizes.length > 0 && (
          <strong className="sizes">
            {product.sizes.map((size) => sizeLabel(product, size, lang)).join(" • ")}
          </strong>
        )}
        <div className="mini-card-actions">
          {onQuick && (
            <button className="button button-secondary" onClick={onQuick}>
              {ui[lang].details}
            </button>
          )}
          <PageLink
            href={withLang(`/products/${product.slug}`, lang)}
            go={go}
            className="text-link"
          >
            {ui[lang].fullProduct} {arrow(lang)}
          </PageLink>
          <WhereToBuyLink productId={product.id} lang={lang} go={go} />
        </div>
        {selectable && (
          <label className="check-option compare-option">
            <input type="checkbox" checked={selected} onChange={onSelect} />
            <span>{ui[lang].compare}</span>
          </label>
        )}
        {onInquiry && (
          <button
            className={`inquiry-select-button ${inquirySelected ? "is-selected" : ""}`}
            aria-pressed={inquirySelected}
            onClick={onInquiry}
          >
            {inquirySelected
              ? translate(lang, "pages:addedToInquiry")
              : translate(lang, "pages:addToInquiry")}
          </button>
        )}
      </article>
    </ProductTranslation>
  );
}

export function ProductDetailPage({ product, lang, go }: PageProps & { product: Product }) {
  const relatedQuery = useRelatedProducts(product.id, lang);
  const related = relatedQuery.data?.items ?? [];
  const recipeQuery = useRecipes({ lang, productId: product.id, pageSize: 3 });
  const relatedRecipes = recipeQuery.isError ? [] : recipeQuery.data?.items || [];
  return (
    <main id="main-content" className="page-shell product-page section-pad">
      <Breadcrumb
        lang={lang}
        go={go}
        items={[
          { label: ui[lang].products, href: "/products" },
          { label: productName(product, lang) },
        ]}
      />
      <section className="product-page-hero">
        <div className="product-page-image">
          <ProductImage product={product} lang={lang} />
        </div>
        <div className="product-page-copy">
          <p className="eyebrow">{categoryLabel(product, lang)}</p>
          <h1>{productName(product, lang)}</h1>
          <p className="secondary-title" dir={lang === "ar" ? "ltr" : "rtl"}>
            {secondaryProductName(product, lang)}
          </p>
          <p className="lead">{productDescription(product, lang)}</p>
          {product.useKeys.length > 0 && (
            <div className="detail-block">
              <h2>{translate(lang, "pages:uses")}</h2>
              <ul className="product-use-list">
                {product.useKeys.map((use) => (
                  <li key={use}>{productUseLabel(product, use, lang)}</li>
                ))}
              </ul>
            </div>
          )}
          {(product.packaging?.length || product.sizes.length > 0) && (
            <div className="detail-block">
              <h2>{translate(lang, "pages:sizesAndPackaging")}</h2>
              <p><ProductPackages product={product} lang={lang} /></p>
            </div>
          )}
          {product.ingredientsAr && (
            <div className="detail-block">
              <h2>{translate(lang, "pages:ingredients")}</h2>
              <p>{product[`ingredients${localeSuffix[lang]}`]}</p>
            </div>
          )}
          <div className="product-page-actions">
            <WhereToBuyLink productId={product.id} lang={lang} go={go} />
            <PageLink
              className="text-link"
              href={withLang(`/business?products=${product.id}`, lang)}
              go={go}
            >
              {ui[lang].business}
            </PageLink>
          </div>
        </div>
      </section>
      <ContentStatus query={recipeQuery} lang={lang} />
      {relatedRecipes.length > 0 && (
        <section className="related-section">
          <div className="page-section-heading">
            <h2>{translate(lang, "pages:recipesUsingThisProduct")}</h2>
          </div>
          <div className="related-recipe-grid">
            {relatedRecipes.map((recipe) => (
              <PageLink
                key={recipe.slug}
                href={withLang(`/recipes/${recipe.slug}`, lang)}
                go={go}
                className="related-recipe"
              >
                <RecipeImage image={recipe.image} alt="" lang={lang} placement="related" lazy />
                <strong>{recipe[`title${localeSuffix[lang]}`]}</strong>
              </PageLink>
            ))}
          </div>
        </section>
      )}
      <section className="related-section">
        <div className="page-section-heading">
          <h2>{translate(lang, "pages:relatedProducts")}</h2>
        </div>
        <CatalogStatus
          query={relatedQuery}
          lang={lang}
          empty={relatedQuery.data?.items.length === 0}
        />
        <div className="three-grid">
          {related.map((item) => (
            <ProductMiniCard key={item.id} product={item} lang={lang} go={go} />
          ))}
        </div>
      </section>
    </main>
  );
}

export function ProductRoutePage({ id, lang, go, search }: PageProps & { id: string }) {
  const query = useProduct(id, lang),
    product = visibleData(query);
  useEffect(() => {
    if (product) document.title = `${productName(product, lang) || ui[lang].products} | VOIC`;
    else if (query.isError)
      document.title = `${translate(lang, "pages:productUnavailable")} | VOIC`;
  }, [product, lang, query.isError]);
  if (product?.translationAvailable !== false && product)
    return (
      <>
        <CatalogStatus query={query} lang={lang} />
        <ProductDetailPage product={product} lang={lang} go={go} search={search} />
      </>
    );
  return (
    <main className="page-shell section-pad">
      <h1>{ui[lang].products}</h1>
      <CatalogStatus query={query} lang={lang} />
      {product && (
        <ProductTranslation product={product} lang={lang}>
          {null}
        </ProductTranslation>
      )}
      <PageLink href={withLang("/products", lang)} go={go}>
        {ui[lang].products}
      </PageLink>
    </main>
  );
}

const chooserUses: UseKey[] = ["cooking", "frying", "oriental-sweets", "baking", "food-industry"];

export function ChooserPage({ lang, go }: PageProps) {
  const [step, setStep] = useState(1);
  const [audience, setAudience] = useState<"home" | "business" | "">("");
  const [use, setUse] = useState<UseKey | "">("");
  const [size, setSize] = useState("");
  const [quick, setQuick] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [inquirySelected, setInquirySelected] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const chooserQuery = useAllProducts({ locale: lang, use: use ? [use] : undefined });
  const filtersQuery = useProductFilters(lang);
  const selectionIds = uniqueProductIds([...selected, ...(audience === "business" ? inquirySelected : [])]);
  const selectionQueries = useSelectedProducts(selectionIds, lang);
  const useMatches = use ? (chooserQuery.data ?? []) : [];
  const chooserUseLabel = (key: UseKey) =>
    filtersQuery.data?.recommendationUses.find((c) => c.value === key)?.label ??
    useLabel(key, lang);
  const chooserSizeLabel = (value: string) =>
    useMatches.find((p) => p.sizes.includes(value))?.sizeLabels?.[value] ?? formatSize(value, lang);
  const availableSizes = [...new Set(useMatches.flatMap((product) => product.sizes))].sort(
    (a, b) => Number.parseFloat(a) - Number.parseFloat(b),
  );
  const results =
    step === 4
      ? useMatches.filter((product) => !size || size === "none" || product.sizes.includes(size))
      : [];
  const chooseUse = (value: UseKey) => {
    setUse(value);
  };
  useEffect(() => {
    if (
      chooserQuery.data &&
      size &&
      size !== "none" &&
      !chooserQuery.data.some((p) => p.sizes.includes(size))
    )
      setSize("");
  }, [chooserQuery.data, size]);
  const toggleCompare = (id: string) => {
    if (selected.includes(id)) setSelected(selected.filter((item) => item !== id));
    else if (selected.length === 3)
      setNotice(
        translate(lang, "pages:youCanCompareUpToThreeProducts"),
      );
    else {
      setSelected([...selected, id]);
      setNotice("");
    }
  };
  const reset = () => {
    setStep(1);
    setAudience("");
    setUse("");
    setSize("");
    setSelected([]);
    setInquirySelected([]);
    setNotice("");
  };
  return (
    <main className="page-shell chooser-page section-pad">
      <Breadcrumb lang={lang} go={go} items={[{ label: ui[lang].chooser }]} />
      <section className="page-intro centered-intro">
        <p className="eyebrow">{translate(lang, "pages:aSimpleGuidedChoice")}</p>
        <h1>{translate(lang, "pages:letUsHelpYouChoose")}</h1>
        <p>
          {translate(lang, "pages:tellUsHowYouPlanToUseThe")}
        </p>
      </section>
      <div
        className="chooser-progress"
        aria-label={translate(lang, "pages:progress")}
        aria-live="polite"
      >
        <span>
          {translate(lang, "pages:stepOf3", { minStep3: Math.min(step, 3) })}
        </span>
        <div>
          <i style={{ width: `${Math.min(step, 3) * 33.333}%` }} />
        </div>
      </div>
      <CatalogStatus query={chooserQuery} lang={lang} />
      <CatalogStatus query={filtersQuery} lang={lang} />
      {step < 4 && (
        <section className="chooser-panel">
          {step === 1 && (
            <>
              <h2>
                {translate(lang, "pages:areYouChoosingForHomeOrBusiness")}
              </h2>
              <div className="choice-grid two-choice-grid">
                {[
                  ["home", translate(lang, "pages:forHome")],
                  ["business", translate(lang, "pages:forBusiness")],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    className={`choice-button ${audience === value ? "is-selected" : ""}`}
                    aria-pressed={audience === value}
                    onClick={() => setAudience(value as "home" | "business")}
                  >
                    <strong>{label}</strong>
                  </button>
                ))}
              </div>
            </>
          )}
          {step === 2 && (
            <>
              <h2>{translate(lang, "pages:whatIsTheMainUse")}</h2>
              <div className="choice-grid">
                {chooserUses
                  .filter((key) =>
                    filtersQuery.data?.recommendationUses.some((c) => c.value === key),
                  )
                  .map((item) => (
                    <button
                      key={item}
                      className={`choice-button ${use === item ? "is-selected" : ""}`}
                      aria-pressed={use === item}
                      onClick={() => chooseUse(item)}
                    >
                      <strong>{chooserUseLabel(item)}</strong>
                    </button>
                  ))}
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <h2>{translate(lang, "pages:whichPackSizeSuitsYou")}</h2>
              <div className="size-choice-groups">
                <div className="choice-grid size-choice-grid">
                  {availableSizes.map((item) => (
                    <button
                      key={item}
                      className={`choice-button ${size === item ? "is-selected" : ""}`}
                      aria-pressed={size === item}
                      onClick={() => setSize(item)}
                    >
                      <strong>{chooserSizeLabel(item)}</strong>
                    </button>
                  ))}
                  <button
                    className={`choice-button ${size === "none" ? "is-selected" : ""}`}
                    aria-pressed={size === "none"}
                    onClick={() => setSize("none")}
                  >
                    <strong>
                      {translate(lang, audience === "business" ? "chooser:supplyHelp" : "chooser:noPreference")}
                    </strong>
                  </button>
                </div>
              </div>
            </>
          )}
          <div className="chooser-controls">
            <button
              className="button button-secondary"
              disabled={step === 1}
              onClick={() => setStep(step - 1)}
            >
              {ui[lang].back}
            </button>
            <button
              className="button button-primary"
              disabled={(step === 1 && !audience) || (step === 2 && !use) || (step === 3 && !size)}
              onClick={() => setStep(step + 1)}
            >
              {step === 3 ? translate(lang, "pages:seeResults") : ui[lang].next}
            </button>
          </div>
        </section>
      )}
      {step === 4 && chooserQuery.data && (
        <section className="chooser-results">
          <div className="page-section-heading split-heading">
            <div>
              <p className="eyebrow">{translate(lang, "pages:yourResults")}</p>
              <h2>
                {results.length
                  ? translate(lang, "pages:optionsMatchingYourChoices")
                  : translate(lang, "pages:noExactMatchForAllYourChoices")}
              </h2>
            </div>
            <div className="result-edit-actions">
              <button className="text-link" onClick={() => setStep(2)}>
                {translate(lang, "pages:editAnswers")}
              </button>
              <button className="text-link" onClick={reset}>
                {ui[lang].reset}
              </button>
            </div>
          </div>
          {results.length ? (
            <div className="three-grid">
              {results.map((product) => (
                <ProductMiniCard
                  key={product.id}
                  product={product}
                  lang={lang}
                  go={go}
                  onQuick={() => setQuick(product.id)}
                  selectable
                  selected={selected.includes(product.id)}
                  onSelect={() => toggleCompare(product.id)}
                  onInquiry={audience === "business" ? () =>
                    setInquirySelected((current) =>
                      current.includes(product.id)
                        ? current.filter((id) => id !== product.id)
                        : [...current, product.id],
                    )
                  : undefined}
                  inquirySelected={inquirySelected.includes(product.id)}
                  reason={translate(lang, size === "none" ? "pages:matchesYourUse" : "pages:matchesYourUseAndSize", { use: lang === "en" ? chooserUseLabel(use as UseKey).toLowerCase() : chooserUseLabel(use as UseKey), size: chooserSizeLabel(size) })}
                />
              ))}
            </div>
          ) : (
            <div className="no-match">
              <p>
                {translate(lang, "pages:editTheUseOrSizeBrowseTheFull")}
              </p>
              <div>
                <button className="button button-secondary" onClick={() => setStep(2)}>
                  {translate(lang, "pages:editAnswers")}
                </button>
                <PageLink
                  href={withLang("/products", lang)}
                  go={go}
                  className="button button-primary"
                >
                  {ui[lang].products}
                </PageLink>
                <PageLink href={withLang("/contact", lang)} go={go} className="text-link">
                  {ui[lang].contact}
                </PageLink>
              </div>
            </div>
          )}
          {audience === "business" && results.length > 0 && (
            <PageLink
              href={withLang(
                `/business?products=${results.map((product) => product.id).join(",")}`,
                lang,
              )}
              go={go}
              className="button button-primary chooser-business-cta"
            >
              {translate(lang, "pages:startABusinessInquiry")}
            </PageLink>
          )}
          {notice && (
            <p className="comparison-notice" role="alert">
              {notice}
            </p>
          )}
          {selected.length > 0 && (
            <button
              className="button button-secondary chooser-compare-button"
              disabled={selected.length < 2}
              onClick={() =>
                go(
                  withLang(
                    `/products?${selected.map((id) => `compare=${encodeURIComponent(id)}`).join("&")}`,
                    lang,
                  ),
                )
              }
            >
              {translate(lang, "pages:compareProducts", { length: selected.length })}
            </button>
          )}
          {selected.length === 1 && (
            <p className="field-hint">{translate(lang, "pages:selectOneMoreProductToCompare")}</p>
          )}
          {audience === "business" && inquirySelected.length > 0 && (
            <PageLink
              href={withLang(`/business?products=${inquirySelected.join(",")}`, lang)}
              go={go}
              className="button button-primary chooser-inquiry-button"
            >
              {translate(lang, "pages:continueInquiryWithProducts", { length: inquirySelected.length })}
            </PageLink>
          )}
        </section>
      )}
      {selectionIds.length > 0 && (
        <ul className="chooser-selections" aria-label={translate(lang, "pages:selectedProducts")}>
          {selectionIds.map((id, index) => {
            const query = selectionQueries[index];
            const product = visibleData(query);
            const name = product ? productName(product, lang) || id : id;
            return (
              <li key={id}>
                <strong><bdi>{name}</bdi></strong>
                <CatalogStatus query={query} lang={lang} />
                <div className="chooser-selection-actions">
                  {selected.includes(id) && (
                    <button type="button" className="text-link"
                      aria-label={translate(lang, "pages:removeFromComparison", { name: name })}
                      onClick={() => {
                        setSelected((ids) => ids.filter((value) => value !== id));
                        setNotice("");
                      }}>
                      {translate(lang, "pages:removeFromComparison2")}
                    </button>
                  )}
                  {audience === "business" && inquirySelected.includes(id) && (
                    <button type="button" className="text-link"
                      aria-label={translate(lang, "pages:removeFromInquiry", { name: name })}
                      onClick={() => setInquirySelected((ids) => ids.filter((value) => value !== id))}>
                      {translate(lang, "pages:removeFromInquiry2")}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {quick && <RemoteQuickView id={quick} lang={lang} onClose={() => setQuick(null)} go={go} />}
    </main>
  );
}

export function BusinessPage({ lang, go, search = "", updateSearch }: PageProps & {
  updateSearch: (href: string) => void;
}) {
  const params = new URLSearchParams(search);
  const selected = uniqueProductIds([
    ...(params.get("product") ? [params.get("product")!] : []),
    ...(params.get("products")?.split(",") || []),
  ]).slice(0, 30);
  const startHref = inquiryHref(lang, selected);
  const startLabel = translate(lang, "pages:startASupplyInquiry");
  const professionalIds = ["kawakeb", "nabateen", "balqa", "mumtaz", "aseel", "kawkab-soybean-oil"];
  const professionalQuery = useProductLookup(professionalIds, lang);
  const catalog = useAllProducts({ locale: lang });
  const contentQuery = usePublishedPage("business", lang);
  const shared = usePublishedPage("shared", lang);
  const content = contentQuery.data;
  const hasContent = !!content && !contentQuery.isError;
  useEffect(() => {
    if (hasContent) focusBusinessProducts(new URL(window.location.href));
  }, [hasContent]);
  if (!content || contentQuery.isError) return <ContentStatus query={contentQuery} lang={lang} />;

  function selectProducts(ids: string[]) {
    params.delete("product");
    if (ids.length) params.set("products", ids.join(","));
    else params.delete("products");
    updateSearch(withLang("/business?" + params + window.location.hash, lang));
  }

  return (
    <main id="main-content" className="page-shell business-page">
      <section className="business-page-hero section-pad">
        <div>
          <Breadcrumb lang={lang} go={go} items={[{ label: ui[lang].business }]} />
          <p className="eyebrow">{content.texts["text-39"][lang]}</p>
          <h1>{content.texts["text-40"][lang]}</h1>
          <p className="lead">{content.texts["text-41"][lang]}</p>
          <div className="business-hero-actions">
            <PageLink className="button button-light business-start" href={startHref} go={go}>{startLabel}</PageLink>
            <PageLink className="button business-choose" href={withLang("/business" + search + "#business-products", lang)} go={go}>
              {translate(lang, "pages:chooseProducts")}
            </PageLink>
          </div>
        </div>
        <img crossOrigin="anonymous" src={content.images.hero} alt={content.texts["text-43"][lang]} />
      </section>
      <section className="section-pad audience-section">
        <div className="page-section-heading">
          <h2>{content.texts["text-44"][lang]}</h2>
        </div>
        <div className="audience-grid">
          {businessSectors.map((sector) => (
            <article key={sector.id} className="audience-path">
              <span className="audience-icon"><LocatorIcon name={sector.id} size={25} /></span>
              <h3>{sector[lang]}</h3>
              <p>{sector[`description${localeSuffix[lang]}`]}</p>
              <PageLink href={inquiryHref(lang, selected, sector.id)} go={go} className="text-link">
                {translate(lang, "pages:startASectorInquiry")} {arrow(lang)}
              </PageLink>
            </article>
          ))}
        </div>
      </section>
      <section className="section-pad professional-products">
        <div className="page-section-heading">
          <p className="eyebrow">{content.texts["text-45"][lang]}</p>
          <h2>{content.texts["text-46"][lang]}</h2>
        </div>
        <div className="professional-list">
          <CatalogStatus query={professionalQuery} lang={lang} empty={professionalQuery.data?.items.length === 0} />
          {professionalQuery.data?.items.map((product) => (
            <ProductTranslation key={product.id} product={product} lang={lang}>
              <PageLink href={withLang(`/products/${product.slug}`, lang)} go={go} className="professional-row">
                <ProductImage product={product} lang={lang} />
                <div>
                  <strong>{productName(product, lang)}</strong>
                  <ProductPackages product={product} lang={lang} />
                </div>
                <b aria-hidden="true">{arrow(lang)}</b>
              </PageLink>
            </ProductTranslation>
          ))}
        </div>
      </section>
      <section className="section-pad inquiry-section business-selection" id="business-products" tabIndex={-1}>
        <div className="page-section-heading">
          <h2>{translate(lang, "pages:chooseProductsForASupplyInquiry")}</h2>
          <p>{translate(lang, "pages:setPacksQuantitiesAndTheDestinationInYour")}</p>
        </div>
        <CatalogStatus query={catalog} lang={lang} empty={catalog.data?.length === 0} />
        <InquiryProductSelector products={catalog.data} ids={selected} change={selectProducts} lang={lang} />
        <div className="business-selection-actions">
          <PageLink href={startHref} go={go} className="button button-primary">{startLabel}</PageLink>
          <PageLink href={withLang("/account/inquiries", lang)} go={go} className="button button-secondary">
            {translate(lang, "pages:myInquiriesAndReplies")}
          </PageLink>
        </div>
        {shared.data && !shared.isError && <a className="text-link business-email" href={`mailto:${shared.data.links.email}`}>
          {translate(lang, "pages:emailUsOpensYourEmailApp")}
        </a>}
      </section>
      <section className="section-pad faq-section">
        <div className="page-section-heading"><h2>{content.texts["text-53"][lang]}</h2></div>
        <div className="faq-list">
          {content.rows.map(([qAr, qEn, aAr, aEn], index) => {
            let answer = lang === "de" ? content.rowsDe?.[index]?.[1] ?? "" : pick(lang, aAr, aEn);
            let link: { href: string; text: string } | undefined;
            switch (qEn) {
              case "How do I request a quotation?":
                answer = translate(lang, "pages:startASupplyInquiryChooseProductsThenSign");
                link = { href: startHref, text: startLabel };
                break;
              case "Can I inquire about supply to Germany?":
                answer = translate(lang, "pages:enterGermanyAsTheDestinationInYourSupply");
                link = { href: storeRoute(lang), text: ui[lang].stores };
                break;
              case "Can I buy directly from the website?":
                answer = translate(lang, "pages:supplyInquiriesLetYouDiscussSupplyWithThe");
                link = { href: storeRoute(lang), text: ui[lang].stores };
                break;
              case "How do I obtain packaging and specification details?":
                answer = translate(lang, "pages:chooseTheProductAndAListedPackOr");
                link = { href: withLang("/account/inquiries", lang), text: translate(lang, "pages:myInquiries") };
                break;
            }
            return <details key={qAr}>
              <summary>{lang === "de" ? content.rowsDe?.[index]?.[0] : pick(lang, qAr, qEn)}</summary>
              <p>{answer}</p>
              {link && <PageLink href={link.href} go={go} className="text-link">{link.text}</PageLink>}
            </details>;
          })}
        </div>
      </section>
    </main>
  );
}

export function AboutPage({ lang, go }: PageProps) {
  const contentQuery = usePublishedPage("about", lang),
    content = contentQuery.data;
  if (!content || contentQuery.isError) return <ContentStatus query={contentQuery} lang={lang} />;
  const milestones = content.rows.map(([year, ar, en, image], index) => [year, ar, lang === "de" ? content.rowsDe?.[index]?.[0] ?? "" : en, image]);
  return (
    <main className="page-shell about-page">
      <section className="about-hero section-pad">
        <Breadcrumb lang={lang} go={go} items={[{ label: ui[lang].about }]} />
        <div className="about-hero-grid">
          <div>
            <p className="eyebrow">{content.texts["text-54"][lang]}</p>
            <h1>{content.texts["text-55"][lang]}</h1>
            <p className="lead">{content.texts["text-56"][lang]}</p>
          </div>
          <img
            crossOrigin="anonymous"
            src={content.images.factory}
            alt={content.texts["text-57"][lang]}
          />
        </div>
      </section>
      <section className="section-pad timeline-section">
        <div className="page-section-heading">
          <h2>{content.texts["text-58"][lang]}</h2>
        </div>
        <div className="timeline">
          {milestones.map(([year, ar, en, image]) => (
            <article key={year} className="timeline-item">
              <img crossOrigin="anonymous" src={image} alt="" loading="lazy" />
              <div>
                <span>{year}</span>
                <p>{pick(lang, ar, en)}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="section-pad purpose-section">
        <article>
          <p className="eyebrow">{content.texts["text-59"][lang]}</p>
          <h2>{content.texts["text-60"][lang]}</h2>
        </article>
        <article>
          <p className="eyebrow">{content.texts["text-61"][lang]}</p>
          <p>{content.texts["text-62"][lang]}</p>
        </article>
      </section>
      <section className="quality-section section-pad">
        <div>
          <p className="eyebrow">{content.texts["text-63"][lang]}</p>
          <h2>{content.texts["text-64"][lang]}</h2>
          <p>{content.texts["text-65"][lang]}</p>
          <PageLink
            href={withLang("/contact?topic=quality", lang)}
            go={go}
            className="button button-primary"
          >
            {translate(lang, "pages:askAboutSpecificationsAndQualityDocuments")}
          </PageLink>
        </div>
        <img
          crossOrigin="anonymous"
          src={content.images.quality}
          alt={content.texts["text-67"][lang]}
        />
      </section>
    </main>
  );
}

export function ContactPage({ lang, go, search = "" }: PageProps) {
  const params = new URLSearchParams(search);
  const mapQuery = encodeURIComponent(
    "Vegetable Oil Industries Co Eastern Industrial Area Nablus Palestine",
  );
  const contentQuery = usePublishedPage("contact", lang),
    content = contentQuery.data;
  const sharedQuery = usePublishedPage("shared", lang),
    shared = sharedQuery.data;
  if (!shared || sharedQuery.isError) return <ContentStatus query={sharedQuery} lang={lang} />;
  if (!content || contentQuery.isError) return <ContentStatus query={contentQuery} lang={lang} />;
  return (
    <main className="page-shell contact-page section-pad">
      <Breadcrumb lang={lang} go={go} items={[{ label: ui[lang].contact }]} />
      <section className="page-intro">
        <p className="eyebrow">{content.texts["text-68"][lang]}</p>
        <h1>{content.texts["text-69"][lang]}</h1>
        <p>{content.texts["text-70"][lang]}</p>
      </section>
      <div className="contact-layout">
        <section className="contact-details">
          <article>
            <span>{translate(lang, "pages:email")}</span>
            <a href={`mailto:${shared.links.email}`} dir="ltr" aria-label={shared.links.email}>
              {shared.links.email}
            </a>
          </article>
          <article>
            <span>{translate(lang, "pages:telephone")}</span>
            <a
              href={`tel:${shared.links["phone"].replace(/ /g, "")}`}
              dir="ltr"
              aria-label={shared.links["phone"]}
            >
              {shared.links["phone"]}
            </a>
            <a
              href={`tel:${shared.links["phone-secondary"].replace(/ /g, "")}`}
              dir="ltr"
              aria-label={shared.links["phone-secondary"]}
            >
              {shared.links["phone-secondary"]}
            </a>
          </article>
          <article>
            <span>{translate(lang, "pages:address")}</span>
            <p>{shared.texts.address[lang]}</p>
            <p>{content.texts["text-75"][lang]}</p>
            <a href={content.links.map} target="_blank" rel="noreferrer" className="text-link">
              {translate(lang, "pages:searchForTheLocationOnTheMap")}{" "}
              {arrow(lang)}
            </a>
          </article>
          <article className="secondary-contact">
            <span>{translate(lang, "pages:fax")}</span>
            <p dir="ltr">{shared.links.fax}</p>
          </article>
        </section>
        <section className="contact-form-wrap">
          <h2>{translate(lang, "pages:prepareAMessage")}</h2>
          <InquiryForm
            lang={lang}
            mode="contact"
            initialProductId={params.get("product") || undefined}
            initialTopic={
              params.get("topic") === "quality"
                ? translate(lang, "pages:qualityAndSpecificationDocuments")
                : ""
            }
          />
        </section>
      </div>
    </main>
  );
}

export function RecipesPage({ lang, go }: PageProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const recipesQuery = useRecipes({ lang, q: query, category, page, pageSize: 12 });
  const visible = recipesQuery.isError ? [] : recipesQuery.data?.items || [];
  const linkedQuery = useProductLookup([...new Set(visible.flatMap((r) => r.productIds))], lang);
  const products = linkedQuery.data?.items ?? [];
  return (
    <main className="page-shell recipes-page section-pad">
      <Breadcrumb lang={lang} go={go} items={[{ label: ui[lang].recipes }]} />
      <section className="page-intro">
        <p className="eyebrow">{translate(lang, "pages:recipesFromOurKitchen")}</p>
        <h1>{translate(lang, "pages:fromOurKitchen")}</h1>
        <p>
          {translate(lang, "pages:recipesThatBringUsAroundTheTableFrom")}
        </p>
      </section>
      <KitchenEntry lang={lang} go={go} />
      <div className="recipe-filters">
        <label>
          <span>{translate(lang, "pages:searchRecipes")}</span>
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={translate(lang, "pages:recipeName")}
          />
        </label>
        <label>
          <span>{translate(lang, "pages:category")}</span>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{translate(lang, "pages:allRecipes")}</option>
            <option value="sweets-baking">
              {translate(lang, "pages:sweetsBaking")}
            </option>
            <option value="main-dishes">{translate(lang, "pages:mainDishes")}</option>
          </select>
        </label>
      </div>
      <ContentStatus query={recipesQuery} lang={lang} />
      <CatalogStatus query={linkedQuery} lang={lang} />
      <div className="recipe-grid">
        {visible.map((recipe, index) => {
          const linked = recipe.productIds
            .map((id) => products.find((product) => product.id === id))
            .filter(Boolean);
          return (
            <article className="recipe-card" key={recipe.slug}>
              <PageLink href={withLang(`/recipes/${recipe.slug}`, lang)} go={go}>
                <RecipeImage
                  image={recipe.image}
                  alt={recipe[`title${localeSuffix[lang]}`] ?? ""}
                  lang={lang}
                  placement="card"
                  lazy={index >= 2}
                />
              </PageLink>
              <div>
                <span>
                  {recipe.category === "sweets-baking"
                    ? translate(lang, "pages:sweetsBaking")
                    : translate(lang, "pages:mainDishes")}
                </span>
                <h2>{recipe[`title${localeSuffix[lang]}`]}</h2>
                <p>{recipe[`description${localeSuffix[lang]}`]}</p>
                {linked.length > 0 && (
                  <small>
                    {translate(lang, "pages:uses2")}{" "}
                    {linked.map((p) => productName(p!, lang)).join(" • ")}
                  </small>
                )}
                <PageLink
                  href={withLang(`/recipes/${recipe.slug}`, lang)}
                  go={go}
                  className="text-link"
                >
                  {translate(lang, "pages:viewRecipe")} {arrow(lang)}
                </PageLink>
              </div>
            </article>
          );
        })}
      </div>
      {recipesQuery.data && !recipesQuery.isError && !visible.length && (
        <div className="catalog-empty">
          <h2>{translate(lang, "pages:noRecipesMatchYourSearch")}</h2>
          <button
            className="button button-primary"
            onClick={() => {
              setQuery("");
              setCategory("");
            }}
          >
            {translate(lang, "pages:clearSearch")}
          </button>
        </div>
      )}
      {recipesQuery.data && recipesQuery.data.totalPages > 1 && (
        <nav className="page-actions">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
            {translate(lang, "pages:previous")}
          </button>
          <bdi>
            {page} / {recipesQuery.data.totalPages}
          </bdi>
          <button disabled={page >= recipesQuery.data.totalPages} onClick={() => setPage(page + 1)}>
            {translate(lang, "pages:next")}
          </button>
        </nav>
      )}
    </main>
  );
}

const germanRecipeUnits = [
  ["Tasse", "Tassen"],
  ["Zehe", "Zehen"],
  ["Blatt", "Blätter"],
  ["Prise", "Prisen"],
] as const;

function recipeUnit(unit: string, amount: number, lang: Lang) {
  if (lang !== "de") return unit;
  const form = germanRecipeUnits.find(([one, other]) => unit === one || unit === other);
  if (!form) return unit;
  return new Intl.PluralRules(regionalLocale.de).select(amount) === "one" ? form[0] : form[1];
}

function formatAmount(value: number, lang: Lang) {
  const rounded = Math.round(value * 100) / 100;
  const fractions: Record<string, string> = { "0.25": "¼", "0.5": "½", "0.75": "¾", "1.5": "1½" };
  return (
    (lang !== "de" ? fractions[String(rounded)] : undefined) ||
    new Intl.NumberFormat(regionalLocale[lang], { maximumFractionDigits: 2 }).format(rounded)
  );
}

export function RecipeDetailPage({ recipe, lang, go }: PageProps & { recipe: Recipe }) {
  const [multiplier, setMultiplier] = useState(1);
  const relatedQuery = useRecipes({ lang, category: recipe.category, pageSize: 4 });
  const related = (relatedQuery.isError ? [] : relatedQuery.data?.items || [])
    .filter((item) => item.slug !== recipe.slug)
    .slice(0, 3);
  const linkedQuery = useProductLookup(recipe.productIds, lang);
  const linkedProducts = linkedQuery.data?.items ?? [];
  return (
    <main className="page-shell recipe-detail-page">
      <div className="section-pad">
        <Breadcrumb
          lang={lang}
          go={go}
          items={[
            { label: ui[lang].recipes, href: "/recipes" },
            { label: recipe[`title${localeSuffix[lang]}`] ?? "" },
          ]}
        />
        <section className="recipe-hero">
          <div>
            <p className="eyebrow">
              {recipe.category === "sweets-baking"
                ? translate(lang, "pages:sweetsBaking")
                : translate(lang, "pages:mainDishes")}
            </p>
            <h1>{recipe[`title${localeSuffix[lang]}`]}</h1>
            <p>{recipe[`description${localeSuffix[lang]}`]}</p>
            {recipe[`knownTime${localeSuffix[lang]}`] && (
              <span>{recipe[`knownTime${localeSuffix[lang]}`] ?? ""}</span>
            )}
          </div>
          <RecipeImage
            image={recipe.image}
            alt={recipe[`title${localeSuffix[lang]}`] ?? ""}
            lang={lang}
            placement="detail"
          />
        </section>
      </div>
      <div className="recipe-body section-pad">
        <section className="ingredients-panel">
          <div className="recipe-section-title">
            <h2>{translate(lang, "pages:ingredients")}</h2>
            <button className="text-link print-button" onClick={() => window.print()}>
              {translate(lang, "pages:printRecipe")}
            </button>
          </div>
          <fieldset className="quantity-switch">
            <legend>{translate(lang, "pages:recipeQuantity")}</legend>
            {([
              [0.5, "pages:halfQuantity"],
              [1, "pages:originalQuantity"],
              [2, "pages:doubleQuantity"],
            ] as const).map(([value, key]) => (
              <button
                key={value}
                className={multiplier === value ? "is-selected" : ""}
                aria-pressed={multiplier === value}
                onClick={() => setMultiplier(value as number)}
                type="button"
              >
                {translate(lang, key)}
              </button>
            ))}
          </fieldset>
          <ul className="ingredient-list">
            {recipe.ingredients.map((ingredient, index) => (
              <li key={`${ingredient.nameAr}-${index}`}>
                <label>
                  <input type="checkbox" />
                  <span>
                    {ingredient.amount !== undefined && (
                      <b>
                        {formatAmount(ingredient.amount * multiplier, lang)}{" "}
                        {recipeUnit(ingredient[`unit${localeSuffix[lang]}`] ?? "", ingredient.amount * multiplier, lang)}{" "}
                      </b>
                    )}
                    {ingredient[`name${localeSuffix[lang]}`]}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </section>
        <section className="method-panel">
          <h2>{translate(lang, "pages:method")}</h2>
          <ol>
            {(recipe[`steps${localeSuffix[lang]}`] ?? []).map((step, index) => (
              <li key={index}>
                <span>{index + 1}</span>
                <p>{step}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
      {recipe.productIds.length > 0 && (
        <CatalogStatus query={linkedQuery} lang={lang} empty={linkedQuery.data?.items.length === 0} />
      )}
      {linkedProducts.length > 0 ? (
        <section className="section-pad recipe-products">
          <div className="page-section-heading">
            <h2>{translate(lang, "pages:productsUsedInThisRecipe")}</h2>
          </div>
          <div className="three-grid">
            {linkedProducts.map((product) => (
              <ProductMiniCard key={product.id} product={product} lang={lang} go={go} />
            ))}
          </div>
        </section>
      ) : (
        <section className="section-pad generic-catalog-cta">
          <p>
            {translate(lang, "pages:exploreOurVegetableGheeAndOilRange")}
          </p>
          <PageLink href={withLang("/products", lang)} go={go} className="button button-secondary">
            {ui[lang].products}
          </PageLink>
        </section>
      )}
      <ContentStatus query={relatedQuery} lang={lang} />
      {related.length > 0 && (
        <section className="section-pad related-section">
          <div className="page-section-heading">
            <h2>{translate(lang, "pages:relatedRecipes")}</h2>
          </div>
          <div className="related-recipe-grid">
            {related.map((item) => (
              <PageLink
                key={item.slug}
                href={withLang(`/recipes/${item.slug}`, lang)}
                go={go}
                className="related-recipe"
              >
                <RecipeImage image={item.image} alt="" lang={lang} placement="related" lazy />
                <strong>{item[`title${localeSuffix[lang]}`]}</strong>
              </PageLink>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

export function NotFoundPage({ lang, go }: PageProps) {
  return (
    <main className="page-shell not-found-page section-pad">
      <div>
        <span>404</span>
        <h1>{translate(lang, "pages:pageNotFound")}</h1>
        <p>
          {translate(lang, "pages:thePageYouOpenedIsUnavailableReturnHome")}
        </p>
        <div>
          <PageLink href={withLang("/", lang)} go={go} className="button button-primary">
            {ui[lang].home}
          </PageLink>
          <PageLink href={withLang("/products", lang)} go={go} className="button button-secondary">
            {ui[lang].products}
          </PageLink>
        </div>
      </div>
    </main>
  );
}

export function RecipeRoutePage({ id, lang, go }: PageProps & { id: string }) {
  const q = useRecipe(id, lang);
  if (!q.data || q.isError)
    return (
      <main>
        <ContentStatus query={q} lang={lang} />
      </main>
    );
  return <RecipeDetailPage key={q.data.slug} recipe={q.data} lang={lang} go={go} />;
}
