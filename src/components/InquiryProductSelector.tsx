import { translate } from "../translations";
import { useState } from "react";
import type { Product } from "../catalog";
import { pick, productName, type Lang } from "../i18n";
import LocatorIcon from "./LocatorIcon";

function ChoiceImage({ image, lang }: { image?: string; lang: Lang }) {
  const [failed, setFailed] = useState<string>();
  return (
    <span className="inquiry-choice-media">
      {image && failed !== image ? (
        <img src={image} alt="" loading="lazy" width={46} height={46} onError={() => setFailed(image)} />
      ) : (
        <span role="img" aria-label={translate(lang, "inquiry-product-selector:imageUnavailable")}>
          <LocatorIcon name="products" size={22} />
        </span>
      )}
    </span>
  );
}

export default function InquiryProductSelector({ products, ids, change, lang, disabled = false }: {
  products: Product[] | undefined; ids: string[]; change: (ids: string[]) => void; lang: Lang;
  disabled?: boolean;
}) {
  const [search, setSearch] = useState("");
  const available = products?.filter((product) => product.translationAvailable !== false);
  const normalize = (value: string) => value.normalize("NFKD").replace(/\p{M}/gu, "").toLocaleLowerCase(lang);
  const q = normalize(search.trim());
  const matches = available?.filter((product) =>
    normalize(product.name + " " + product.englishName + " " + product.brand + " " + product.brandEn).includes(q),
  );
  const localizedName = (id: string) => {
    const product = available?.find((option) => option.id === id);
    return product ? productName(product, lang) : products
      ? translate(lang, "inquiry-product-selector:unavailableProduct") : translate(lang, "inquiry-product-selector:selectedProduct");
  };
  const toggle = (id: string) => change(ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id]);
  return (
    <div className="inquiry-selector">
      <label className="inquiry-product-search">
        <span>{translate(lang, "inquiry-product-selector:searchProducts")}</span>
        <span><LocatorIcon name="search" size={17} />
          <input type="search" value={search} disabled={disabled} onChange={(event) => setSearch(event.target.value)}
            placeholder={translate(lang, "inquiry-product-selector:productOrBrandName")}
            onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} />
        </span>
      </label>
      <div className="inquiry-product-selection">
        <strong role="status">{translate(lang, "inquiry-product-selector:selectedProducts")} · {ids.length}/30</strong>
        {ids.length > 0 && (
          <ul>
            {ids.map((id) => {
              const name = localizedName(id);
              return <li key={id}>
                <button type="button" disabled={disabled} onClick={() => toggle(id)}
                  aria-label={translate(lang, "common:removeItem", { name })}>
                  <bdi>{name}</bdi><span aria-hidden="true">×</span>
                </button>
              </li>;
            })}
          </ul>
        )}
      </div>
      {matches && (matches.length > 0 ? (
        <div className="inquiry-selector-grid">
          {matches.map((product) => (
            <label className="inquiry-product inquiry-choice" key={product.id}>
              <input type="checkbox" checked={ids.includes(product.id)}
                disabled={disabled || (!ids.includes(product.id) && ids.length >= 30)}
                onChange={() => toggle(product.id)} />
              <ChoiceImage image={product.image} lang={lang} />
              <strong><bdi>{productName(product, lang)}</bdi></strong>
            </label>
          ))}
        </div>
      ) : <p role="status">{translate(lang, "inquiry-product-selector:noProductsMatchYourSearch")}</p>)}
    </div>
  );
}
