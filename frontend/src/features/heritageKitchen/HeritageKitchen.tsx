import { useEffect, useRef, useState } from "react";
import type { Product } from "../../catalog";
import AppLink from "../../components/AppLink";
import CatalogStatus from "../../components/CatalogStatus";
import ContentStatus from "../../components/ContentStatus";
import { useRecipe } from "../../hooks/content/queries";
import { useProductLookup, visibleData } from "../../hooks/products/queries";
import { arrow, msg, pick, productName, ui, withLang } from "../../i18n";
import type { KitchenNavigation } from "./KitchenEntries";
import KitchenPhoto from "./KitchenPhoto";
import {
  availableDishes,
  formatAmount,
  getDish,
  getOccasion,
  kitchenTitle,
  makePlan,
  occasionIds,
  planPath,
  planQuery,
  readPlan,
  shoppingList,
  timeOptions,
  type Course,
  type DishId,
  type Occasion,
  type Plan,
} from "./planner";

const storageKey = "voic:heritage-kitchen:saved-plans";

const saveMessages = {
  saved: { ar: "انحفظت السفرة على هذا الجهاز.", en: "Table saved on this device." },
  removed: { ar: "انحذفت السفرة المحفوظة.", en: "Saved table removed." },
  saveError: { ar: "هالمتصفّح ما قدر يحفظ التغيير.", en: "This browser couldn’t save the change." },
  list: { ar: "اننسخت قائمة التسوّق.", en: "Shopping list copied." },
  link: { ar: "اننسخ رابط السفرة.", en: "Table link copied." },
};
type Status = keyof typeof saveMessages;

function getSaved() {
  const stored = localStorage.getItem(storageKey);
  try {
    const saved: unknown = JSON.parse(stored ?? "[]");
    return Array.isArray(saved)
      ? Array.from(
          new Set(
            saved
              .filter((query): query is string => typeof query === "string")
              .map((query) => planQuery(readPlan(query))),
          ),
        )
      : [];
  } catch {
    return [];
  }
}

function DishCard({
  lang,
  go,
  id,
  course,
  options,
  products,
  onSwap,
}: KitchenNavigation & {
  id: DishId;
  course: Course;
  options: DishId[];
  products: Product[] | undefined;
  onSwap: (id: string) => void;
}) {
  const dish = getDish(id);
  const recipe = useRecipe(dish.slug, lang);
  const publishedRecipe = recipe.isError ? undefined : recipe.data;
  const image = publishedRecipe?.image;
  const recommended = (dish.products ?? []).map((productId) =>
    products?.find((product) => product.id === productId && product.translationAvailable !== false),
  );
  return (
    <article className="hk-dish">
      <div>
        <p className="eyebrow">{course.label[lang]}</p>
        <h3>{dish.name[lang]}</h3>
        <p className="hk-time">
          {pick(lang, "حوالي", "About")} {new Intl.NumberFormat(lang).format(dish.minutes)}{" "}
          {pick(lang, "دقيقة", "minutes")}
        </p>
      </div>
      {image && (
        <div className="hk-dish-photo">
          <KitchenPhoto key={image} image={image} lang={lang} />
        </div>
      )}
      {dish.prep && <p className="hk-prep">{dish.prep[lang]}</p>}
      {dish.slug && <ContentStatus query={recipe} lang={lang} />}
      {(publishedRecipe || recommended.some(Boolean)) && (
        <div className="hk-dish-links">
          {publishedRecipe && (
            <AppLink
              className="text-link"
              href={withLang(`/recipes/${encodeURIComponent(publishedRecipe.slug)}`, lang)}
              go={go}
            >
              {pick(lang, "الوصفة الأصلية", "Original recipe")} {arrow(lang)}
            </AppLink>
          )}
          {recommended.map(
            (product) =>
              product && (
                <AppLink
                  key={product.id}
                  className="hk-product-link"
                  href={withLang(`/products/${encodeURIComponent(product.slug)}`, lang)}
                  go={go}
                >
                  {productName(product, lang)}
                </AppLink>
              ),
          )}
        </div>
      )}
      {products && recommended.some((product) => !product) && (
        <p className="hk-prep" role="status">
          {pick(
            lang,
            "بعض المنتجات المقترحة غير متاحة.",
            "Some suggested products are unavailable.",
          )}
        </p>
      )}
      {options.length > 1 && (
        <label className="hk-swap">
          <span>
            {pick(lang, "بدّل", "Swap")} {course.label[lang]}
          </span>
          <select value={id} onChange={(event) => onSwap(event.target.value)}>
            {options.map((option) => (
              <option key={option} value={option}>
                {getDish(option).name[lang]}
              </option>
            ))}
          </select>
        </label>
      )}
    </article>
  );
}

export default function HeritageKitchen({
  lang,
  go,
  search,
}: KitchenNavigation & { search: string }) {
  const [plan, setPlan] = useState(() => readPlan(search));
  const [saved, setSaved] = useState(() => {
    try {
      return getSaved();
    } catch {
      return null;
    }
  });
  const [status, setStatus] = useState<Status>();
  const [manualCopy, setManualCopy] = useState<{ text: string; kind: "list" | "link" }>();
  const copyField = useRef<HTMLTextAreaElement>(null);
  const occasion = getOccasion(plan.occasion);
  const items = shoppingList(plan);
  const query = planQuery(plan);
  const number = new Intl.NumberFormat(lang);
  const shopLines = items.map((row) => `${row.name[lang]} — ${formatAmount(row, lang)}`);
  const productIds = [...new Set(plan.dishes.flatMap((id) => getDish(id).products ?? []))];
  const productQuery = useProductLookup(productIds, lang);
  const products = visibleData(productQuery)?.items;

  useEffect(() => {
    if (!manualCopy) return;
    copyField.current?.focus();
    copyField.current?.select();
  }, [manualCopy]);

  function changePlan(next: Plan) {
    setManualCopy(undefined);
    setStatus(undefined);
    setPlan(next);
  }

  async function copy(kind: "list" | "link", value: string) {
    setStatus(undefined);
    setManualCopy(undefined);
    try {
      await navigator.clipboard.writeText(value);
      setStatus(kind);
    } catch {
      setManualCopy({ kind, text: value });
    }
  }

  function store(update: (current: string[]) => string[], nextStatus: Status) {
    setManualCopy(undefined);
    try {
      const next = update(getSaved());
      localStorage.setItem(storageKey, JSON.stringify(next));
      setSaved(next);
      setStatus(nextStatus);
    } catch {
      setStatus("saveError");
    }
  }

  function saveTable() {
    store((current) => [query, ...current.filter((entry) => entry !== query)], "saved");
  }

  return (
    <main className="hk-page page-shell section-pad">
      <nav className="hk-breadcrumb" aria-label={pick(lang, "مسار التنقل", "Breadcrumb")}>
        <AppLink href={withLang("/", lang)} go={go}>
          {ui[lang].home}
        </AppLink>
        <span aria-hidden="true">/</span>
        <AppLink href={withLang("/recipes", lang)} go={go}>
          {ui[lang].recipes}
        </AppLink>
      </nav>
      <header className="hk-intro">
        <p className="eyebrow">VOIC Heritage Kitchen</p>
        <h1>{msg(lang, kitchenTitle)}</h1>
        <p>
          {pick(
            lang,
            "من عزومة العيلة لضيافة العيد، اختار الأطباق واحسب مقادير السفرة على قدّ ضيوفك.",
            "From family gatherings to Eid sweets, choose dishes and scale the ingredients to your table.",
          )}
        </p>
      </header>

      <section className="hk-controls" aria-label={pick(lang, "إعدادات السفرة", "Table settings")}>
        <label>
          <span>{pick(lang, "المناسبة", "Occasion")}</span>
          <select
            value={plan.occasion}
            onChange={(event) => changePlan(makePlan(event.target.value as Occasion, plan.guests))}
          >
            {occasionIds.map((id) => (
              <option key={id} value={id}>
                {getOccasion(id).label[lang]}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>{pick(lang, "عدد الأشخاص", "Guests")}</span>
          <select
            value={plan.guests}
            onChange={(event) =>
              changePlan(
                makePlan(plan.occasion, Number(event.target.value), plan.time, plan.dishes),
              )
            }
          >
            {Array.from({ length: 24 }, (_, index) => index + 1).map((guests) => (
              <option key={guests} value={guests}>
                {number.format(guests)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>{pick(lang, "وقت التحضير المتاح", "Time available")}</span>
          <select
            value={plan.time}
            onChange={(event) => {
              const time = timeOptions.find((value) => String(value) === event.target.value);
              if (time) changePlan(makePlan(plan.occasion, plan.guests, time, plan.dishes));
            }}
          >
            {timeOptions.map((time) => (
              <option key={time} value={time}>
                {time === 360
                  ? pick(lang, "٦ ساعات", "6 hours")
                  : `${number.format(time)} ${pick(lang, "دقيقة", "minutes")}`}
              </option>
            ))}
          </select>
        </label>
        <p>
          {pick(
            lang,
            "الأوقات تقديرية وبتفترض إنك بتحضّر الأطباق مع بعض.",
            "Times are approximate and assume dishes are prepared in parallel.",
          )}
        </p>
      </section>

      <div className="hk-grid">
        <section aria-labelledby="hk-menu-title" className="hk-menu">
          <h2 id="hk-menu-title">{pick(lang, "أطباق السفرة", "Your menu")}</h2>
          {productIds.length > 0 && <CatalogStatus query={productQuery} lang={lang} />}
          {occasion.courses.map((course, index) => (
            <DishCard
              key={course.label.en}
              lang={lang}
              go={go}
              id={plan.dishes[index]}
              course={course}
              options={availableDishes(course, plan.time)}
              products={products}
              onSwap={(replacement) => {
                const selected = plan.dishes.map((id, position) =>
                  position === index ? replacement : id,
                );
                changePlan(makePlan(plan.occasion, plan.guests, plan.time, selected));
              }}
            />
          ))}
        </section>

        <section aria-labelledby="hk-list-title" className="hk-shopping">
          <h2 id="hk-list-title">{pick(lang, "قائمة التسوّق", "Shopping list")}</h2>
          <p>
            {pick(
              lang,
              "المقادير تقديرية حسب حصص السفرة. بتلاقي الكميات الأصلية في الوصفات المنشورة.",
              "These estimates use the planner’s portions. Published recipes show their original quantities.",
            )}
          </p>
          <ul>
            {items.map((row) => (
              <li key={row.key}>
                <span>{row.name[lang]}</span>
                <strong>{formatAmount(row, lang)}</strong>
              </li>
            ))}
          </ul>
          <div className="hk-actions">
            <button
              type="button"
              className="button button-primary"
              onClick={() => void copy("list", shopLines.join("\n"))}
            >
              {pick(lang, "انسخ القائمة", "Copy list")}
            </button>
            <button type="button" className="button button-secondary" onClick={saveTable}>
              {pick(lang, "احفظ على هذا الجهاز", "Save on this device")}
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={() =>
                void copy(
                  "link",
                  new URL(withLang(planPath(plan), lang), window.location.origin).href,
                )
              }
            >
              {pick(lang, "انسخ رابط المشاركة", "Copy share link")}
            </button>
          </div>
          <p className="hk-status" role="status">
            {status && saveMessages[status][lang]}
          </p>
          {manualCopy && (
            <label className="hk-manual-copy">
              <span>
                {manualCopy.kind === "link"
                  ? pick(lang, "انسخ الرابط يدوياً", "Copy the link manually")
                  : pick(lang, "انسخ القائمة يدوياً", "Copy the list manually")}
              </span>
              <textarea
                ref={copyField}
                dir={manualCopy.kind === "link" ? "ltr" : undefined}
                readOnly
                value={manualCopy.text}
                rows={manualCopy.kind === "link" ? 2 : 5}
                onFocus={(event) => event.target.select()}
              />
            </label>
          )}
          {saved === null && (
            <p className="hk-status" role="status">
              {pick(
                lang,
                "تعذّر فتح السفرات المحفوظة على هذا الجهاز.",
                "Couldn’t read the tables saved on this device.",
              )}
            </p>
          )}
          {!!saved?.length && (
            <div className="hk-saved">
              <h3>{pick(lang, "محفوظة على هذا الجهاز", "Saved on this device")}</h3>
              <ul>
                {saved.map((entry) => {
                  const stored = readPlan(entry);
                  const guestLabel = pick(lang, "عدد الضيوف", "Guests");
                  const label = `${getOccasion(stored.occasion).label[lang]} · ${guestLabel} ${number.format(stored.guests)}`;
                  return (
                    <li key={entry}>
                      <button
                        type="button"
                        className="text-link"
                        onClick={() => changePlan(stored)}
                      >
                        {label}
                        <small>{getDish(stored.dishes[0]).name[lang]}</small>
                      </button>
                      <button
                        type="button"
                        className="hk-remove"
                        aria-label={`${pick(lang, "احذف", "Remove")} ${label} · ${getDish(stored.dishes[0]).name[lang]}`}
                        onClick={() =>
                          store((current) => current.filter((item) => item !== entry), "removed")
                        }
                      >
                        {pick(lang, "احذف", "Remove")}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
