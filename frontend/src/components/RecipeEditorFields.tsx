import { localeSuffix, localeCodes } from "../locale";
import { translate } from "../translations";
import { useState, type ReactNode } from "react";
import {
  editorialFailure,
  useEditorialList,
  useRelatedProductDetails,
} from "../hooks/editorial/queries";
import { pick, type Lang } from "../i18n";
import type { Body } from "../services/editorial";
import { LanguageTabs, RelatedPicker } from "./EditorialControls";
import { SelectField, TextAreaField, TextField } from "./FormFields";
import { RecipeImagePreview } from "./RecipeImage";

type Ingredient = {
  nameDe?: string;
  unitDe?: string;
  nameAr: string;
  nameEn: string;
  unitAr?: string | null;
  unitEn?: string | null;
  amount?: number | null;
};
export type RecipeSection = "information" | "ingredients" | "preparation" | "related";
type Props = {
  body: Body;
  set: (key: string, value: any) => void;
  lang: Lang;
  locale: Lang;
  setLocale: (value: Lang) => void;
  section: RecipeSection;
  image: ReactNode;
  errors: Record<string, string>;
};

export default function RecipeEditorFields({
  body,
  set,
  lang,
  locale,
  setLocale,
  section,
  image,
  errors,
}: Props) {
  const suffix = localeSuffix[locale];
  const dir = locale === "ar" ? "rtl" : "ltr";
  if (section === "related")
    return (
      <>
        <div className="cms-image-panel">
          <RecipeImagePreview image={body.image} title={body[`title${localeSuffix[lang]}`] ?? ""} lang={lang} />
          {image}
          {errors.image && (
            <p className="field-error" role="alert" tabIndex={-1} data-cms-field="image">
              {errors.image}
            </p>
          )}
        </div>
        <RecipeProducts ids={body.productIds} set={(ids) => set("productIds", ids)} lang={lang} />
      </>
    );
  if (section === "ingredients")
    return (
      <Ingredients
        items={body.ingredients}
        set={(items) => set("ingredients", items)}
        lang={lang}
        locale={locale}
        setLocale={setLocale}
        errors={errors}
      />
    );
  if (section === "preparation")
    return (
      <Preparation
        body={body}
        set={set}
        lang={lang}
        locale={locale}
        setLocale={setLocale}
        errors={errors}
      />
    );
  const title = `title${suffix}`,
    description = `description${suffix}`,
    time = `knownTime${suffix}`;
  return (
    <>
      <LanguageTabs value={locale} select={setLocale} lang={lang}>
        <div className="cms-fields">
          <TextField
            label={translate(lang, "recipe-editor-fields:recipeTitleRequiredForPublication")}
            lang={locale}
            dir={dir}
            value={body[title] ?? ""}
            data-cms-field={title}
            error={errors[title]}
            maxLength={200}
            onChange={(e) => set(title, e.target.value)}
          />
          <TextAreaField
            label={translate(lang, "recipe-editor-fields:descriptionRequiredForPublication")}
            lang={locale}
            dir={dir}
            value={body[description] ?? ""}
            error={errors[description]}
            data-cms-field={description}
            maxLength={6000}
            onChange={(e) => set(description, e.target.value)}
          />
          <TextField
            label={translate(lang, "recipe-editor-fields:preparationTimeOptional")}
            lang={locale}
            dir={dir}
            value={body[time] ?? ""}
            error={errors[time]}
            data-cms-field={time}
            maxLength={1000}
            onChange={(e) => set(time, e.target.value || null)}
          />
        </div>
      </LanguageTabs>
      <div className="cms-compact-grid">
        <SelectField
          label={translate(lang, "recipe-editor-fields:recipeCategory")}
          value={body.category}
          onChange={(e) => set("category", e.target.value)}
        >
          <option value="sweets-baking">{translate(lang, "recipe-editor-fields:sweetsBaking")}</option>
          <option value="main-dishes">{translate(lang, "recipe-editor-fields:mainDishes")}</option>
        </SelectField>
        <TextField
          type="number"
          min={0}
          max={500}
          label={translate(lang, "recipe-editor-fields:temperatureCOptional")}
          value={body.temperatureC ?? ""}
          data-cms-field="temperatureC"
          error={errors.temperatureC}
          onChange={(e) => set("temperatureC", e.target.value ? e.target.valueAsNumber : null)}
        />
      </div>
    </>
  );
}

function Ingredients({
  items,
  set,
  lang,
  locale,
  setLocale,
  errors,
}: {
  items: Ingredient[];
  set: (items: Ingredient[]) => void;
  lang: Lang;
  locale: Lang;
  setLocale: (lang: Lang) => void;
  errors: Record<string, string>;
}) {
  const [keys, setKeys] = useState(() => items.map(() => crypto.randomUUID()));
  const suffix = localeSuffix[locale];
  const dir = locale === "ar" ? "rtl" : "ltr";
  const setItem = (index: number, patch: Partial<Ingredient>) =>
    set(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  const move = (index: number, by: number) => {
    const next = [...items],
      nextKeys = [...keys];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    [nextKeys[index], nextKeys[index + by]] = [nextKeys[index + by], nextKeys[index]];
    setKeys(nextKeys);
    set(next);
  };
  return (
    <LanguageTabs value={locale} select={setLocale} lang={lang}>
      {errors.ingredients && (
        <p className="field-error" role="alert" tabIndex={-1} data-cms-field="ingredients">
          {errors.ingredients}
        </p>
      )}
      <ol className="cms-recipe-rows">
        {items.map((item, i) => (
          <li key={keys[i]} className="cms-ingredient">
            <TextField
              label={translate(lang, "recipe-editor-fields:ingredient", { i1: i + 1 })}
              dir={dir}
              lang={locale}
              value={item[`name${suffix}`]}
              maxLength={400}
              error={errors[`ingredient-${i}-${locale}`]}
              data-cms-field={`ingredient-${i}-${locale}`}
              onChange={(e) => setItem(i, { [`name${suffix}`]: e.target.value })}
            />
            <TextField
              label={translate(lang, "recipe-editor-fields:quantity")}
              type="number"
              step="any"
              min={0}
              max={1000000}
              value={item.amount ?? ""}
              placeholder={translate(lang, "recipe-editor-fields:optional")}
              error={errors[`quantity-${i}`]}
              data-cms-field={`quantity-${i}`}
              onChange={(e) =>
                setItem(i, { amount: e.target.value ? e.target.valueAsNumber : null })
              }
            />
            <TextField
              label={translate(lang, "recipe-editor-fields:unit")}
              dir={dir}
              lang={locale}
              maxLength={100}
              value={item[`unit${suffix}`] ?? ""}
              onChange={(e) => setItem(i, { [`unit${suffix}`]: e.target.value })}
            />
            <div className="cms-inline-actions">
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  setKeys(keys.filter((_, k) => k !== i));
                  set(items.filter((_, k) => k !== i));
                }}
              >
                {translate(lang, "recipe-editor-fields:remove")}
              </button>
              {items.length > 1 && (
                <>
                  <button
                    type="button"
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                    aria-label={translate(lang, "recipe-editor-fields:moveIngredientUp")}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={i === items.length - 1}
                    onClick={() => move(i, 1)}
                    aria-label={translate(lang, "recipe-editor-fields:moveIngredientDown")}
                  >
                    ↓
                  </button>
                </>
              )}
            </div>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="button button-secondary"
        disabled={items.length >= 100}
        onClick={() => {
          setKeys([...keys, crypto.randomUUID()]);
          set([...items, { nameAr: "", nameEn: "", amount: null }]);
        }}
      >
        {translate(lang, "recipe-editor-fields:addIngredient")}
      </button>
    </LanguageTabs>
  );
}

function Preparation({
  body,
  set,
  lang,
  locale,
  setLocale,
  errors,
}: Pick<Props, "body" | "set" | "lang" | "locale" | "setLocale" | "errors">) {
  const [keys, setKeys] = useState<Record<Lang, string[]>>(() => ({
    ar: body.stepsAr.map(() => crypto.randomUUID()),
    en: body.stepsEn.map(() => crypto.randomUUID()),
    de: (body.stepsDe ?? []).map(() => crypto.randomUUID()),
  }));
  const field = `steps${localeSuffix[locale]}`;
  const steps: string[] = body[field] ?? [];
  const replace = (values: string[], ids: string[]) => {
    set(field, values);
    setKeys({ ...keys, [locale]: ids });
  };
  const move = (i: number, offset: number) => {
    const values = [...steps],
      ids = [...keys[locale]];
    [values[i], values[i + offset]] = [values[i + offset], values[i]];
    [ids[i], ids[i + offset]] = [ids[i + offset], ids[i]];
    replace(values, ids);
  };
  return (
    <LanguageTabs value={locale} select={setLocale} lang={lang}>
      {errors[field] && (
        <p className="field-error" role="alert" data-cms-field={field} tabIndex={-1}>
          {errors[field]}
        </p>
      )}
      <ol className="cms-recipe-rows">
        {steps.map((step, i) => (
          <li key={keys[locale][i]} className="cms-step">
            <TextAreaField
              label={translate(lang, "recipe-editor-fields:step", { i1: i + 1 })}
              lang={locale}
              dir={locale === "ar" ? "rtl" : "ltr"}
              value={step}
              maxLength={4000}
              data-cms-field={`${field}-${i}`}
              error={errors[`${field}-${i}`]}
              onChange={(e) =>
                set(
                  field,
                  steps.map((value, index) => (index === i ? e.target.value : value)),
                )
              }
            />
            <div className="cms-inline-actions">
              <button type="button" disabled={!i} onClick={() => move(i, -1)}>
                {translate(lang, "recipe-editor-fields:moveUp")}
              </button>
              <button type="button" disabled={i === steps.length - 1} onClick={() => move(i, 1)}>
                {translate(lang, "recipe-editor-fields:moveDown")}
              </button>
              <button
                type="button"
                className="text-link"
                onClick={() =>
                  replace(
                    steps.filter((_, n) => n !== i),
                    keys[locale].filter((_, n) => n !== i),
                  )
                }
              >
                {translate(lang, "recipe-editor-fields:removeStep")}
              </button>
            </div>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="button button-secondary"
        disabled={steps.length >= 100}
        onClick={() => replace([...steps, ""], [...keys[locale], crypto.randomUUID()])}
      >
        {translate(lang, "recipe-editor-fields:addStep")}
      </button>
    </LanguageTabs>
  );
}

function RecipeProducts({
  ids,
  set,
  lang,
}: {
  ids: string[];
  set: (ids: string[]) => void;
  lang: Lang;
}) {
  const [search, setSearch] = useState("");
  const query = useEditorialList("products", {
    q: search,
    status: "published",
    page: 1,
    pageSize: 50,
  });
  const related = useRelatedProductDetails(ids);
  const options = (query.data?.items ?? []).map((item) => ({
    id: item.id,
    ar: item.nameAr ?? "",
    en: item.nameEn ?? "",
    image: item.image,
  }));
  const selected = related.flatMap((result) => {
    if (!result.data) return [];
    const draft = result.data.draft.body;
    return [{ id: result.data.id, ar: draft.nameAr, en: draft.nameEn, image: draft.image }];
  });
  return (
    <>
      {query.error && (
        <p role="alert">
          {editorialFailure(query.error, lang)}{" "}
          <button type="button" className="text-link" onClick={() => void query.refetch()}>
            {translate(lang, "recipe-editor-fields:retry")}
          </button>
        </p>
      )}
      <RelatedPicker
        title={translate(lang, "recipe-editor-fields:relatedProducts")}
        options={options}
        fallback={selected}
        value={ids}
        set={set}
        onSearch={setSearch}
        busy={query.isFetching}
        lang={lang}
      />
      {(query.data?.total ?? 0) > 50 && (
        <p>
          {translate(lang, "recipe-editor-fields:searchToNarrowTheProductList")}
        </p>
      )}
    </>
  );
}
