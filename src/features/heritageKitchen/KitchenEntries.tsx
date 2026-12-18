import { translate } from "../../translations";
import AppLink from "../../components/AppLink";
import ContentStatus from "../../components/ContentStatus";
import { useRecipe } from "../../hooks/content/queries";
import { arrow, msg, pick, withLang, type Lang } from "../../i18n";
import KitchenPhoto from "./KitchenPhoto";
import { getDish, kitchenPath, kitchenTitle, planPath, weeklyPlan } from "./planner";
import "./heritageKitchen.css";

export type KitchenNavigation = { lang: Lang; go: (href: string) => void };

export function WeeklyTable({ lang, go }: KitchenNavigation) {
  const plan = weeklyPlan();
  const dish = getDish(plan.dishes[0]);
  const recipe = useRecipe(dish.slug, lang);
  const image = recipe.isError ? undefined : recipe.data?.image;
  return (
    <section className="hk-feature section-pad" aria-labelledby="weekly-table-title">
      <div className="hk-feature-card">
        <div className="hk-feature-copy">
          <p className="eyebrow">{translate(lang, "kitchen-entries:fromOurKitchen")}</p>
          <h2 id="weekly-table-title">{translate(lang, "kitchen-entries:thisWeekSTable")}</h2>
          <p className="hk-weekly-dish">{dish.name[lang]}</p>
          <p>
            {translate(lang, "kitchen-entries:pickYourDishesAndGuestCountThenTake")}
          </p>
          <AppLink className="button button-primary" href={withLang(planPath(plan), lang)} go={go}>
            {translate(lang, "kitchen-entries:planThisWeekSTable")} {arrow(lang)}
          </AppLink>
          {dish.slug && recipe.isError && <ContentStatus query={recipe} lang={lang} />}
        </div>
        {dish.slug && (
          <div className="hk-feature-picture">
            {image && <KitchenPhoto key={image} image={image} lang={lang} />}
          </div>
        )}
      </div>
    </section>
  );
}

export function KitchenEntry({ lang, go }: KitchenNavigation) {
  return (
    <aside className="hk-entry">
      <div>
        <h2>{msg(lang, kitchenTitle)}</h2>
        <p>
          {translate(lang, "kitchen-entries:chooseAnOccasionBuildAMenuAndScale")}
        </p>
      </div>
      <AppLink href={withLang(kitchenPath, lang)} go={go} className="button button-primary">
        {translate(lang, "kitchen-entries:planYourTable")} {arrow(lang)}
      </AppLink>
    </aside>
  );
}
