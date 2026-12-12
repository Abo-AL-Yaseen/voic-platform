import { regionalLocale } from "../../locale";
import { localized } from "../../translations";
import type { Lang } from "../../i18n";

export type Translation = Record<Lang, string>;
export const kitchenPath = "/recipes/heritage-kitchen";
export const kitchenTitle = localized("planner:aTableFromNablus");
export const timeOptions = [45, 90, 150, 360] as const;
type Time = (typeof timeOptions)[number];


const ingredients = {
  rice: localized("planner:basmatiRice"),
  lamb: localized("planner:lamb"),
  meat: localized("planner:mincedMeat"),
  chickpeas: localized("planner:cookedChickpeas"),
  lentils: localized("planner:brownLentils"),
  oil: localized("planner:vegetableOil"),
  olive: localized("planner:oliveOil"),
  ghee: localized("planner:alNabatinGhee"),
  onion: localized("planner:onions"),
  garlic: localized("planner:garlic"),
  stock: localized("planner:chickenStockCubes"),
  bay: localized("planner:bayLeaves"),
  cumin: localized("planner:cumin"),
  turmeric: localized("planner:turmeric"),
  pods: localized("planner:cardamomPods"),
  cardamom: localized("planner:groundCardamom"),
  salt: localized("planner:salt"),
  pepper: localized("planner:blackPepper"),
  yogurt: localized("planner:yogurt"),
  coriander: localized("planner:choppedCoriander"),
  flour: localized("planner:flour"),
  starch: localized("planner:starch"),
  nutmeg: localized("planner:nutmeg"),
  water: localized("planner:water"),
  fish: localized("planner:mediumWholeFish"),
  parsley: localized("planner:choppedParsley"),
  lemonJuice: localized("planner:lemonJuice"),
  lemon: localized("planner:lemons"),
  paprika: localized("planner:paprika"),
  saffron: localized("planner:saffron"),
  hotPepper: localized("planner:hotPeppers"),
  carrots: localized("planner:carrots"),
  greenPepper: localized("planner:greenPeppers"),
  tomato: localized("planner:tomatoes"),
  cucumber: localized("planner:cucumbers"),
  mint: localized("planner:driedMint"),
  semolina: localized("planner:fineSemolina"),
  mahlab: localized("planner:groundMahlab"),
  yeast: localized("planner:instantYeast"),
  milk: localized("planner:wholeMilk"),
  dates: localized("planner:mashedDates"),
  cinnamon: localized("planner:cinnamon"),
  sugar: localized("planner:icingSugarOptional"),
  tahini: localized("planner:tahini"),
  sesame: localized("planner:toastedSesame"),
  kataifi: localized("planner:kataifiDough"),
  cheese: localized("planner:desaltedAkkawiCheese"),
  syrup: localized("planner:sugarSyrup"),
  pistachio: localized("planner:crushedPistachios"),
  walnuts: localized("planner:choppedWalnuts"),
} satisfies Record<string, Translation>;

const units = {
  item: localized("planner:ea"),
  leaf: localized("planner:leaf"),
  clove: localized("planner:clove"),
  cup: localized("planner:cup"),
  g: localized("planner:g"),
  L: localized("planner:l"),
  tbsp: localized("planner:tbsp"),
  tsp: localized("planner:tsp"),
} satisfies Record<string, Translation>;

const pluralUnits = {
  item: localized("planner:ea2"),
  leaf: localized("planner:leaves"),
  clove: localized("planner:cloves"),
  cup: localized("planner:cups"),
  g: units.g,
  L: localized("planner:l2"),
  tbsp: localized("planner:tbsp2"),
  tsp: localized("planner:tsp2"),
} satisfies Record<keyof typeof units, Translation>;

const arabicDualUnits: Partial<Record<keyof typeof units, string>> = {
  item: "حبتان",
  leaf: "ورقتان",
  clove: "فصّان",
  cup: "كوبان",
  L: "لتران",
  tbsp: "ملعقتان كبيرتان",
  tsp: "ملعقتان صغيرتان",
};

type IngredientKey = keyof typeof ingredients;
type Unit = keyof typeof units;
type Ingredient =
  | readonly [ingredient: IngredientKey, amount: number, unit: Unit]
  | readonly [ingredient: IngredientKey];
type Product = "nabateen" | "reem-sunflower-oil" | "ghazalein-corn-oil";
type Dish = {
  name: Translation;
  minutes: number;
  portions: number;
  ingredients: readonly Ingredient[];
  slug?: string;
  products?: readonly Product[];
  prep?: Translation;
};
const dishes = {
  qidra: {
    name: localized("planner:nablusStyleLambQidra"),
    minutes: 120,
    portions: 4,
    slug: "qidra-with-lamb",
    products: ["nabateen", "reem-sunflower-oil", "ghazalein-corn-oil"],
    ingredients: [
      ["rice", 2, "cup"],
      ["lamb", 1000, "g"],
      ["chickpeas", 1, "cup"],
      ["oil", 0.5, "cup"],
      ["ghee", 1, "tbsp"],
      ["water", 2, "L"],
      ["onion", 4, "item"],
      ["garlic", 3, "tbsp"],
      ["stock", 1, "item"],
      ["bay", 2, "leaf"],
      ["cumin", 0.5, "tsp"],
      ["turmeric", 1, "tsp"],
      ["pods", 1, "tsp"],
      ["cardamom", 1, "tbsp"],
      ["salt"],
      ["pepper"],
    ],
  },
  fish: {
    name: localized("planner:bakedFishWithVegetables"),
    minutes: 85,
    portions: 4,
    slug: "fish-with-vegetables",
    ingredients: [
      ["fish", 4, "item"],
      ["parsley", 1, "cup"],
      ["lemonJuice", 0.25, "cup"],
      ["olive", 2, "tbsp"],
      ["garlic", 6, "clove"],
      ["turmeric", 1, "tsp"],
      ["cumin", 1, "tsp"],
      ["paprika", 1, "tsp"],
      ["salt", 1, "tsp"],
      ["saffron", 0.5, "tsp"],
      ["pepper", 0.5, "tsp"],
      ["hotPepper", 1, "item"],
      ["carrots", 3, "item"],
      ["bay", 4, "leaf"],
      ["lemon", 1, "item"],
      ["onion", 1, "item"],
      ["greenPepper", 2, "item"],
      ["tomato", 1, "item"],
    ],
  },
  shishbarak: {
    name: localized("planner:shishbarakWithYogurt"),
    minutes: 90,
    portions: 4,
    slug: "shishbarak-with-yogurt",
    products: ["reem-sunflower-oil"],
    ingredients: [
      ["meat", 500, "g"],
      ["flour", 2, "cup"],
      ["onion", 1, "item"],
      ["oil", 2.5, "tbsp"],
      ["nutmeg", 1, "tsp"],
      ["salt"],
      ["pepper"],
      ["yogurt", 1000, "g"],
      ["coriander", 2, "tbsp"],
      ["garlic", 1, "clove"],
      ["starch", 3, "tbsp"],
      ["water", 0.5, "cup"],
      ["water"],
    ],
  },
  mujadara: {
    name: localized("planner:mujadaraWithRiceAndOnions"),
    minutes: 40,
    portions: 4,
    products: ["reem-sunflower-oil"],
    prep: localized("planner:simmerTheLentilsUntilPartlyTenderThenAdd"),
    ingredients: [
      ["lentils", 1, "cup"],
      ["rice", 1, "cup"],
      ["onion", 2, "item"],
      ["oil", 3, "tbsp"],
      ["cumin", 1, "tsp"],
      ["water", 3, "cup"],
      ["salt"],
    ],
  },
  salad: {
    name: localized("planner:choppedArabicSalad"),
    minutes: 15,
    portions: 4,
    prep: localized("planner:chopTheCucumbersAndTomatoesThenTossWith"),
    ingredients: [
      ["tomato", 2, "item"],
      ["cucumber", 2, "item"],
      ["parsley", 0.25, "cup"],
      ["lemonJuice", 2, "tbsp"],
      ["olive", 1, "tbsp"],
      ["salt"],
    ],
  },
  yogurt: {
    name: localized("planner:cucumberAndMintYogurt"),
    minutes: 10,
    portions: 4,
    prep: localized("planner:stirChoppedCucumberGarlicAndMintIntoThe"),
    ingredients: [
      ["yogurt", 400, "g"],
      ["cucumber", 2, "item"],
      ["garlic", 1, "clove"],
      ["mint", 1, "tsp"],
      ["salt"],
    ],
  },
  maamoul: {
    name: localized("planner:dateFilledSemolinaMaamoul"),
    minutes: 300,
    portions: 12,
    slug: "semolina-maamoul",
    products: ["nabateen"],
    ingredients: [
      ["semolina", 500, "g"],
      ["mahlab", 1, "tbsp"],
      ["ghee", 1.5, "cup"],
      ["yeast", 0.5, "tbsp"],
      ["milk", 0.5, "cup"],
      ["dates", 200, "g"],
      ["nutmeg", 1, "tsp"],
      ["cinnamon", 0.5, "tbsp"],
      ["olive"],
      ["sugar"],
    ],
  },
  kunafa: {
    name: localized("planner:nablusStyleCheeseKunafa"),
    minutes: 40,
    portions: 4,
    products: ["nabateen"],
    prep: localized("planner:rubTheKataifiWithGheePressHalfInto"),
    ingredients: [
      ["kataifi", 250, "g"],
      ["cheese", 250, "g"],
      ["ghee", 80, "g"],
      ["syrup", 0.5, "cup"],
      ["pistachio", 2, "tbsp"],
    ],
  },
  dateBites: {
    name: localized("planner:dateAndSesameBites"),
    minutes: 20,
    portions: 4,
    prep: localized("planner:kneadTheDatesWithTheTahiniRollInto"),
    ingredients: [
      ["dates", 160, "g"],
      ["tahini", 2, "tbsp"],
      ["sesame", 2, "tbsp"],
    ],
  },
  datesWalnuts: {
    name: localized("planner:dateAndWalnutBites"),
    minutes: 15,
    portions: 4,
    prep: localized("planner:mixTheDatesWithCinnamonShapeIntoBites"),
    ingredients: [
      ["dates", 140, "g"],
      ["walnuts", 60, "g"],
      ["cinnamon", 0.5, "tsp"],
    ],
  },
} satisfies Record<string, Dish>;

export type DishId = keyof typeof dishes;
export type Course = { label: Translation; options: readonly DishId[] };
const main = localized("planner:mainDish");
const side = localized("planner:sideDish");
const sweets = localized("planner:dessert");
const occasions = {
  family: {
    label: localized("planner:familyGathering"),
    time: 150,
    courses: [
      { label: main, options: ["qidra", "shishbarak", "mujadara"] },
      { label: side, options: ["salad", "yogurt"] },
    ],
  },
  everyday: {
    label: localized("planner:everydayCooking"),
    time: 90,
    courses: [
      { label: main, options: ["fish", "mujadara", "shishbarak"] },
      { label: side, options: ["yogurt", "salad"] },
    ],
  },
  ramadan: {
    label: localized("planner:ramadanTable"),
    time: 150,
    courses: [
      { label: main, options: ["shishbarak", "mujadara", "qidra"] },
      { label: side, options: ["salad", "yogurt"] },
      { label: sweets, options: ["dateBites", "datesWalnuts"] },
    ],
  },
  eid: {
    label: localized("planner:eidSweets"),
    time: 360,
    courses: [
      { label: sweets, options: ["maamoul", "datesWalnuts"] },
      { label: localized("planner:forServing"), options: ["dateBites"] },
    ],
  },
  nablus: {
    label: localized("planner:nablusDesserts"),
    time: 45,
    courses: [
      { label: sweets, options: ["kunafa"] },
      { label: localized("planner:forServing"), options: ["datesWalnuts", "dateBites"] },
    ],
  },
} satisfies Record<string, { label: Translation; time: Time; courses: Course[] }>;

export type Occasion = keyof typeof occasions;
export type Plan = { occasion: Occasion; guests: number; time: Time; dishes: DishId[] };
export const occasionIds = Object.keys(occasions) as Occasion[];
export const getOccasion = (id: Occasion) => occasions[id];
export const getDish = (id: DishId): Dish => dishes[id];

function isOccasion(value: string | null): value is Occasion {
  return value !== null && Object.prototype.hasOwnProperty.call(occasions, value);
}

export function availableDishes(course: Course, time: Time) {
  return course.options.filter((id) => getDish(id).minutes <= time);
}

export function makePlan(
  occasion: Occasion,
  guests: number,
  time: Time = occasions[occasion].time,
  selected: readonly string[] = [],
): Plan {
  return {
    occasion,
    guests:
      Number.isFinite(guests) && guests !== 0 ? Math.max(1, Math.min(24, Math.round(guests))) : 8,
    time,
    dishes: occasions[occasion].courses.map((course, index) => {
      const choices = availableDishes(course, time);
      return choices.find((id) => id === selected[index]) ?? choices[0];
    }),
  };
}

export function readPlan(search: string): Plan {
  const params = new URLSearchParams(search);
  const requested = params.get("occasion");
  const occasion = isOccasion(requested) ? requested : "family";
  const time = timeOptions.find((option) => String(option) === params.get("time"));
  return makePlan(occasion, Number(params.get("guests")), time, params.get("menu")?.split(","));
}

export function planQuery(plan: Plan) {
  return new URLSearchParams({
    occasion: plan.occasion,
    guests: String(plan.guests),
    time: String(plan.time),
    menu: plan.dishes.join(","),
  }).toString();
}

export function planPath(plan: Plan) {
  return `${kitchenPath}?${planQuery(plan)}`;
}

const weeklyOccasions: readonly Occasion[] = ["family", "everyday", "eid"];
export function weeklyPlan(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Hebron",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now);
  const [year, month, day] = ["year", "month", "day"].map((type) =>
    Number(parts.find((part) => part.type === type)?.value),
  );
  const monday = Date.UTC(2026, 11, 7);
  const week = Math.floor((Date.UTC(year, month - 1, day) - monday) / (7 * 86_400_000));
  const index = ((week % weeklyOccasions.length) + weeklyOccasions.length) % weeklyOccasions.length;
  return makePlan(weeklyOccasions[index], 8);
}

export function shoppingList(plan: Plan) {
  const list = new Map<string, { name: Translation; unit?: Unit; amount?: number }>();
  for (const id of plan.dishes) {
    const dish = getDish(id);
    for (const [ingredient, amount, unit] of dish.ingredients) {
      const key = `${ingredient}:${unit ?? ""}`;
      if (amount === undefined || unit === undefined) {
        list.set(key, { name: ingredients[ingredient] });
      } else {
        const scaled = (amount * plan.guests) / dish.portions;
        list.set(key, {
          name: ingredients[ingredient],
          unit,
          amount: (list.get(key)?.amount ?? 0) + scaled,
        });
      }
    }
  }
  return [...list.entries()].map(([key, row]) => ({ key, ...row }));
}

export function formatAmount(row: ReturnType<typeof shoppingList>[number], lang: Lang) {
  if (row.amount === undefined || !row.unit) return localized("planner:asNeeded")[lang];

  const options = { maximumFractionDigits: 2 };
  const plural = new Intl.PluralRules(regionalLocale[lang], options).select(row.amount);
  const dual = arabicDualUnits[row.unit];
  if (lang === "ar" && plural === "two" && dual) return dual;

  const usePlural = lang === "ar" ? plural === "few" : plural !== "one";
  const label = usePlural ? pluralUnits : units;
  return `${new Intl.NumberFormat(regionalLocale[lang], options).format(row.amount)} ${label[row.unit][lang]}`;
}
