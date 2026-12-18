import type { Product } from "../catalog";
import type { Lang } from "../i18n";
import { packageLabel } from "../utils/productLabels";

export default function ProductPackages({ product, lang }: { product: Product; lang: Lang }) {
  const rows = product.packageSummaries ?? (product.packaging || product.sizes).map((value) => ({
    size: packageLabel(product, value, lang), detail: null,
  }));
  const unique = new Map(rows.map((row) => [JSON.stringify(row), row]));
  if (!unique.size) return null;
  return (
    <span className="product-package-summaries">
      {Array.from(unique, ([key, { size, detail }]) => (
        <span className="product-package-summary" key={key}>
          <bdi>{size}</bdi>{detail && <><span aria-hidden="true"> · </span><bdi>{detail}</bdi></>}
        </span>
      ))}
    </span>
  );
}
