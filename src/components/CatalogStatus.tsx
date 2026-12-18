import { translate } from "../translations";
import type { ReactNode } from "react";
import { ApiError } from "../services/api";
import type { Product } from "../catalog";
import { pick, withLang, type Lang } from "../i18n";

export default function CatalogStatus({
  query,
  lang,
  empty = false,
}: {
  query: {
    isPending: boolean;
    isError: boolean;
    isFetching?: boolean;
    data?: unknown;
    error: unknown;
    refetch: () => unknown;
  };
  lang: Lang;
  empty?: boolean;
}) {
  if (query.isPending)
    return (
      <p className="catalog-feedback" role="status">
        {translate(lang, "catalog-status:loadingProducts")}
      </p>
    );
  if (query.isError) {
    const status = query.error instanceof ApiError ? query.error.status : 0;
    return (
      <div className="catalog-feedback" role="alert">
        <p>
          {status === 404
            ? translate(lang, "catalog-status:productNotFoundOrUnavailable")
            : status === 400
              ? translate(lang, "catalog-status:invalidLinkOrFiltersChangeTheSelectionOr")
              : query.data
                ? translate(lang, "catalog-status:couldNotRefreshPreviouslyLoadedInformationIsShown")
                : translate(lang, "catalog-status:couldNotLoadProductsPleaseTryAgain")}
        </p>
        {status !== 400 && status !== 404 && (
          <button className="button button-secondary" onClick={() => query.refetch()}>
            {translate(lang, "catalog-status:retry")}
          </button>
        )}
      </div>
    );
  }
  if (query.isFetching)
    return (
      <p className="catalog-feedback" role="status">
        {translate(lang, "catalog-status:refreshingProducts")}
      </p>
    );
  return empty ? (
    <p className="catalog-feedback" role="status">
      {translate(lang, "catalog-status:noProductsAvailableHere")}
    </p>
  ) : null;
}
export function ProductTranslation({
  product,
  lang,
  children,
}: {
  product: Product;
  lang: Lang;
  children: ReactNode;
}) {
  if (product.translationAvailable !== false) return children;
  return (
    <div className="catalog-feedback" role="status">
      <p>
        {translate(lang, "catalog-status:productInformationIsUnavailableInThisLanguage")}
      </p>
      {product.availableLocales
        ?.filter((l) => l !== lang)
        .map((locale) => (
          <a
            key={locale}
            className="text-link"
            href={withLang(window.location.pathname + window.location.search, locale)}
          >
            {translate(locale, "catalog-status:english")}
          </a>
        ))}
    </div>
  );
}
