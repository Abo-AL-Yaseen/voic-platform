import { ui, type Lang } from "../i18n";
import { storeRoute } from "../utils/storeLocator";
import AppLink from "./AppLink";
import LocatorIcon from "./LocatorIcon";

export default function WhereToBuyLink({ productId, lang, go }: {
  productId: string; lang: Lang; go: (href: string) => void;
}) {
  return (
    <AppLink className="button button-primary where-to-buy" href={storeRoute(lang, productId)} go={go}>
      <LocatorIcon name="pin" size={17} />
      <span>{ui[lang].whereToBuy}</span>
    </AppLink>
  );
}
