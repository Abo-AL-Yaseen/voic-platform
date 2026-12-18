import { translate } from "../translations";
import { useState } from "react";
import { pick, type Lang } from "../i18n";
import { draftImagePreview } from "../services/editorial";

// Render new renditions of these exact bundled sources. Staff-selected images use their own URLs.
const photos = new Map([
  ["/assets/site/recipe-qidra-lamb.jpg", {
    name: "qidra-lamb",
    altAr: "طبق قدْرة فلسطينية بالأرز الذهبي ولحم الضأن والحمص",
    altDe: "Palästinensische Qidra mit goldenem Reis, Lammfleisch und Kichererbsen",
    altEn: "Palestinian qidra with golden rice, lamb and chickpeas",
  }],
  ["/assets/site/recipe-fish.jpg", {
    name: "fish",
    altAr: "صينية سمك مشوي بالفرن مع الخضروات وشرائح الليمون",
    altDe: "Ganzer Ofenfisch mit Gemüse und Zitronenscheiben",
    altEn: "Whole oven-baked fish with vegetables and lemon slices",
  }],
  ["/assets/site/recipe-shishbarak.jpg", {
    name: "shishbarak",
    altAr: "حبات شيش برك محشوة في صلصة اللبن مع الكزبرة",
    altDe: "Gefüllte Shishbarak-Teigtaschen in Joghurtsauce mit Koriander",
    altEn: "Stuffed shish barak dumplings in yogurt sauce with coriander",
  }],
  ["/assets/site/recipe-maamoul.jpg", {
    name: "maamoul",
    altAr: "معمول السميد مع حبة مقطوعة تُظهر حشوة التمر",
    altDe: "Grieß-Maamoul, aufgeschnitten mit sichtbarer Dattelfüllung",
    altEn: "Semolina maamoul pastries with a cut pastry showing the date filling",
  }],
]);

const sizesByPlacement = {
  card: "(max-width: 560px) calc(100vw - 40px), (max-width: 800px) 89vw, (max-width: 1440px) calc(44.44vw - 14px), calc(50vw - 94px)",
  detail: "(max-width: 560px) calc(100vw - 40px), (max-width: 900px) 89vw, (max-width: 1440px) 49.4vw, calc(55.56vw - 89px)",
  related: "(max-width: 560px) calc(100vw - 40px), (max-width: 800px) 89vw, (max-width: 1440px) calc(29.63vw - 15px), calc(33.33vw - 68px)",
  preview: "(max-width: 420px) calc(100vw - 64px), 360px",
  thumbnail: "48px",
};

type RecipeImageProps = {
  image: string;
  alt: string;
  lang: Lang;
  placement: keyof typeof sizesByPlacement;
  lazy?: boolean;
  onError?: () => void;
};

export default function RecipeImage({
  image, alt, lang, placement, lazy, onError,
}: RecipeImageProps) {
  const photo = photos.get(image);
  const prefix = photo && `/assets/site/recipe-${photo.name}-photo`;
  const preview = placement === "preview" || placement === "thumbnail";
  const src = prefix ? `${prefix}-768.webp` : preview ? draftImagePreview(image) : image;
  return (
    <img
      className="recipe-photo"
      src={src}
      srcSet={prefix && `${prefix}-480.webp 480w, ${prefix}-768.webp 768w, ${prefix}-1536.webp 1536w`}
      sizes={prefix && sizesByPlacement[placement]}
      alt={alt && photo ? lang === "de" ? photo.altDe : pick(lang, photo.altAr, photo.altEn) : alt}
      width={768}
      height={512}
      loading={lazy ? "lazy" : undefined}
      fetchPriority={placement === "detail" ? "high" : undefined}
      crossOrigin={preview && !photo ? "use-credentials" : "anonymous"}
      onError={onError}
    />
  );
}

export function RecipeImagePreview({
  image, title, lang, thumbnail,
}: { image?: string | null; title?: string; lang: Lang; thumbnail?: boolean }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!image || failed === image) {
    if (thumbnail) return null;
    return (
      <p className="product-image-empty">
        {image
          ? translate(lang, "recipe-image:imageUnavailable")
          : translate(lang, "recipe-image:noImageSelected")}
      </p>
    );
  }

  return (
    <RecipeImage
      image={image}
      alt={thumbnail ? "" : title || translate(lang, "recipe-image:recipeImage")}
      lang={lang}
      placement={thumbnail ? "thumbnail" : "preview"}
      lazy={thumbnail}
      onError={() => setFailed(image)}
    />
  );
}
