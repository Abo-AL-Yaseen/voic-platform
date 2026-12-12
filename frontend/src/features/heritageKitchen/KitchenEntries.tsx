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
          <p className="eyebrow">{pick(lang, "من مطبخنا", "From our kitchen")}</p>
          <h2 id="weekly-table-title">{pick(lang, "سفرة هالأسبوع", "This week’s table")}</h2>
          <p className="hk-weekly-dish">{dish.name[lang]}</p>
          <p>
            {pick(
              lang,
              "اختار أطباقك وحدّد عدد الأشخاص، وخذ معك قائمة المقادير.",
              "Pick your dishes and guest count, then take the shopping list with you.",
            )}
          </p>
          <AppLink className="button button-primary" href={withLang(planPath(plan), lang)} go={go}>
            {pick(lang, "خطّط سفرة هالأسبوع", "Plan this week’s table")} {arrow(lang)}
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
          {pick(
            lang,
            "اختار المناسبة، رتّب الأطباق، واحسب المقادير على قدّ ضيوفك.",
            "Choose an occasion, build a menu and scale the ingredients for your guests.",
          )}
        </p>
      </div>
      <AppLink href={withLang(kitchenPath, lang)} go={go} className="button button-primary">
        {pick(lang, "خطّط سفرتك", "Plan your table")} {arrow(lang)}
      </AppLink>
    </aside>
  );
}
