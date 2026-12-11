import { packageLabel, productUseLabel } from "./utils/productLabels";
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
import { storeRoute } from "./utils/storeLocator";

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
            aria-label={pick(lang, "الصورة غير متوفرة", "Image unavailable")}
          >
            <span>{pick(lang, "الصورة غير متوفرة", "Image unavailable")}</span>
          </div>
        )}
        <div>
          <p className="eyebrow">{categoryLabel(product, lang)}</p>
          <p className="detail-english-name" dir={lang === "ar" ? "ltr" : "rtl"}>
            {secondaryProductName(product, lang)}
          </p>
          <h3>{pick(lang, "عن المنتج", "About the product")}</h3>
          <p>{productDescription(product, lang)}</p>
          {product.useKeys.length > 0 && (
            <>
              <h3>{pick(lang, "الاستخدامات", "Uses")}</h3>
              <ul className="product-use-list">
                {product.useKeys.map((use) => (
                  <li key={use}>{productUseLabel(product, use, lang)}</li>
                ))}
              </ul>
            </>
          )}
          {(product.packaging?.length || product.sizes.length > 0) && (
            <>
              <h3>{pick(lang, "الأحجام وخيارات التعبئة", "Sizes and packaging")}</h3>
              <p>
                {(product.packaging || product.sizes)
                  .map((value) => packageLabel(product, value, lang))
                  .join(" • ")}
              </p>
            </>
          )}
          <div className="product-inquiry">
            <button
              className="button button-primary"
              onClick={() => {
                onClose();
                go(storeRoute(lang, product.id));
              }}
            >
              {t.whereToBuy}
            </button>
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
