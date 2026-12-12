import { translate } from "./translations";
import { productUseLabel } from "./utils/productLabels";
import type { ReactNode } from "react";
import type { Product } from "./catalog";
import {
  categoryLabel,
  productDescription,
  productName,
  secondaryProductName,
  ui,
  withLang,
  pick,
  arrow,
  type Lang,
} from "./i18n";
import Modal from "./Modal";
import WhereToBuyLink from "./components/WhereToBuyLink";
import ProductPackages from "./components/ProductPackages";

export default function ProductQuickView({
  product,
  lang,
  onClose,
  go,
  feedback,
}: {
  product: Product;
  lang: Lang;
  onClose: () => void;
  go: (href: string) => void;
  feedback?: ReactNode;
}) {
  const t = ui[lang];
  return (
    <Modal title={productName(product, lang)} onClose={onClose} lang={lang}>
      {feedback}
      <div className="product-detail">
        {product.image ? (
          <img crossOrigin="anonymous" src={product.image} alt={productName(product, lang)} />
        ) : (
          <div
            className="missing-product-image detail-missing-image"
            role="img"
            aria-label={translate(lang, "product-quick-view:imageUnavailable")}
          >
            <span>{translate(lang, "product-quick-view:imageUnavailable")}</span>
          </div>
        )}
        <div>
          <p className="eyebrow">{categoryLabel(product, lang)}</p>
          <p className="detail-english-name" dir={lang === "ar" ? "ltr" : "rtl"}>
            {secondaryProductName(product, lang)}
          </p>
          <h3>{translate(lang, "product-quick-view:aboutTheProduct")}</h3>
          <p>{productDescription(product, lang)}</p>
          {product.useKeys.length > 0 && (
            <>
              <h3>{translate(lang, "product-quick-view:uses")}</h3>
              <ul className="product-use-list">
                {product.useKeys.map((use) => (
                  <li key={use}>{productUseLabel(product, use, lang)}</li>
                ))}
              </ul>
            </>
          )}
          {(product.packaging?.length || product.sizes.length > 0) && (
            <>
              <h3>{translate(lang, "product-quick-view:sizesAndPackaging")}</h3>
              <p><ProductPackages product={product} lang={lang} /></p>
            </>
          )}
          <div className="product-inquiry">
            <WhereToBuyLink productId={product.id} lang={lang} go={(href) => {
              onClose();
              go(href);
            }} />
            <button
              className="text-link quick-full-link"
              onClick={() => {
                onClose();
                go(withLang(`/business?products=${product.id}`, lang));
              }}
            >
              {t.business}
            </button>
            <button
              className="text-link quick-full-link"
              onClick={() => {
                onClose();
                go(withLang(`/products/${product.slug}`, lang));
              }}
            >
              {t.fullProduct} {arrow(lang)}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
