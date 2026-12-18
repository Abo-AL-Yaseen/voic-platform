import { useState } from "react";
import RecipeImage from "../../components/RecipeImage";
import type { Lang } from "../../i18n";

export default function KitchenPhoto({ image, lang }: { image: string; lang: Lang }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;

  return (
    <RecipeImage
      image={image}
      lang={lang}
      alt=""
      placement="card"
      lazy
      onError={() => setFailed(true)}
    />
  );
}
