import { localeSuffix, localeCodes } from "../locale";
import { translate } from "../translations";
import { useState, type ReactNode } from "react";
import { TextField, TextAreaField, SelectField } from "./FormFields";
import { useEditorialTaxonomy, editorialFailure } from "../hooks/editorial/queries";
import { draftImagePreview, type Body } from "../services/editorial";
import { pick, type Lang } from "../i18n";
import { LanguageTabs, RelatedPicker } from "./EditorialControls";
import Modal from "../Modal";

type Package = {
  id: string;
  position: number;
  sizeKey: string;
  sizeAr: string;
  sizeEn: string;
  sizeDe?: string | null;
  amount: string | null;
  unit: "g" | "kg" | "L" | null;
  packagingAr: string | null;
  packagingEn: string | null;
  packagingDe?: string | null;
  packagingPublished: boolean;
  published: boolean;
};

export function ProductPicture({ value, lang }: { value?: string | null; lang: Lang }) {
  const [failed, setFailed] = useState<string | null>(null);
  return value && failed !== value ? (
    <img
      className="product-editor-picture"
      src={draftImagePreview(value)}
      crossOrigin="use-credentials"
      alt={translate(lang, "product-editor-fields:selectedImage")}
      onError={() => setFailed(value)}
    />
  ) : (
    <p className="product-image-empty">
      {value
        ? translate(lang, "product-editor-fields:imageUnavailable")
        : translate(lang, "product-editor-fields:noImageSelected")}
    </p>
  );
}

export type ProductSection = "information" | "image" | "packaging" | "classification";
type Props = {
  body: Body;
  set: (key: string, value: any) => void;
  lang: Lang;
  locale: Lang;
  setLocale: (locale: Lang) => void;
  section: ProductSection;
  savedPackages: string[];
  brands: { id: string; ar: string; en: string; de?: string | null }[];
  image: ReactNode;
  errors: Record<string, string>;
};

export default function ProductEditorFields({
  body,
  set,
  lang,
  locale,
  setLocale,
  section,
  savedPackages,
  brands,
  image,
  errors,
}: Props) {
  const suffix = localeSuffix[locale];
  if (section === "image")
    return (
      <div className="cms-image-panel">
        <ProductPicture value={body.image} lang={lang} />
        {image}
      </div>
    );
  if (section === "packaging")
    return (
      <Packaging
        packages={body.packages}
        saved={savedPackages}
        lang={lang}
        set={(packages) => set("packages", packages)}
        errors={errors}
      />
    );
  if (section === "classification")
    return <ProductClassification body={body} set={set} lang={lang} error={errors.categoryKey} />;
  const field = (key: string, label: string, max: number, multiline = false) => {
    const Field = multiline ? TextAreaField : TextField;
    const name = key + suffix;
    return (
      <Field
        label={label}
        value={body[name] ?? ""}
        dir={locale === "ar" ? "rtl" : "ltr"}
        lang={locale}
        data-cms-field={name}
        error={errors[name]}
        maxLength={max}
        onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
          set(name, key === "ingredients" && !e.target.value ? null : e.target.value)
        }
      />
    );
  };
  return (
    <>
      <LanguageTabs value={locale} select={setLocale} lang={lang}>
        <div className="cms-fields">
          {field(
            "name",
            translate(lang, "product-editor-fields:productNameRequiredForPublication"),
            200,
          )}
          {field(
            "description",
            translate(lang, "product-editor-fields:descriptionRequiredForPublication"),
            6000,
            true,
          )}
          {field(
            "ingredients",
            translate(lang, "product-editor-fields:ingredientsOptional"),
            4000,
            true,
          )}
        </div>
      </LanguageTabs>
      <SelectField
        label={translate(lang, "product-editor-fields:brandRequired")}
        value={body.brandKey}
        data-cms-field="brandKey"
        error={errors.brandKey}
        onChange={(e) => set("brandKey", e.target.value)}
      >
        <option value="">{translate(lang, "product-editor-fields:selectBrand")}</option>
        {body.brandKey && !brands.some((brand) => brand.id === body.brandKey) && (
          <option value={body.brandKey}>
            {translate(lang, "product-editor-fields:currentBrandUnavailable")}
          </option>
        )}
        {brands.map((brand) => (
          <option key={brand.id} value={brand.id}>
            {brand[lang === "ar" ? "ar" : "en"]}
          </option>
        ))}
      </SelectField>
    </>
  );
}

function ProductClassification({
  body,
  set,
  lang,
  error,
}: {
  body: Body;
  set: Props["set"];
  lang: Lang;
  error?: string;
}) {
  const category = useEditorialTaxonomy("categories");
  const uses = useEditorialTaxonomy("uses");
  const options = category.data ?? [];
  const [copy, setCopy] = useState(false);
  const usesMatch = JSON.stringify(body.useKeys) === JSON.stringify(body.displayUseKeys);
  return (
    <div className="cms-fields">
      <SelectField
        label={translate(lang, "product-editor-fields:categoryRequired")}
        value={body.categoryKey}
        error={error}
        data-cms-field="categoryKey"
        onChange={(e) => set("categoryKey", e.target.value)}
      >
        <option value="">{translate(lang, "product-editor-fields:selectCategory")}</option>
        {body.categoryKey && !options.some((option) => option.id === body.categoryKey) && (
          <option value={body.categoryKey}>
            {translate(lang, "product-editor-fields:currentCategoryUnavailable")}
          </option>
        )}
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option[lang] || (lang === "de" ? translate(lang, "common:unavailable") : option[lang === "ar" ? "en" : "ar"])}
          </option>
        ))}
      </SelectField>
      {[category, uses].map((query, i) =>
        query.error ? (
          <div role="alert" key={i}>
            {editorialFailure(query.error, lang)}{" "}
            <button type="button" className="text-link" onClick={() => void query.refetch()}>
              {translate(lang, "product-editor-fields:retry")}
            </button>
          </div>
        ) : null,
      )}
      <RelatedPicker
        title={translate(lang, "product-editor-fields:uses")}
        options={uses.data ?? []}
        busy={uses.isPending}
        value={body.useKeys}
        set={(value) => {
          set("useKeys", value);
          if (usesMatch) set("displayUseKeys", [...value]);
        }}
        lang={lang}
      />
      <details className="cms-advanced">
        <summary>{translate(lang, "product-editor-fields:advancedDisplayUses")}</summary>
        <p>
          {usesMatch
            ? translate(lang, "product-editor-fields:displayAndFilterUsesCurrentlyMatch")
            : translate(lang, "product-editor-fields:theDisplaySelectionAndItsOrderAreSaved")}
        </p>
        <RelatedPicker
          title={translate(lang, "product-editor-fields:displayUses")}
          options={uses.data ?? []}
          busy={uses.isPending}
          value={body.displayUseKeys}
          set={(value) => set("displayUseKeys", value)}
          lang={lang}
        />
        <button type="button" className="text-link" onClick={() => setCopy(true)}>
          {translate(lang, "product-editor-fields:copyFilterUsesToDisplay")}
        </button>
      </details>
      {copy && (
        <Modal
          title={translate(lang, "product-editor-fields:replaceDisplayUses")}
          lang={lang}
          onClose={() => setCopy(false)}
        >
          <p>
            {translate(lang, "product-editor-fields:yourCurrentUsesAndTheirOrderWillReplace")}
          </p>
          <button
            type="button"
            className="button button-primary"
            onClick={() => {
              set("displayUseKeys", [...body.useKeys]);
              setCopy(false);
            }}
          >
            {translate(lang, "product-editor-fields:replaceDisplayUses2")}
          </button>
        </Modal>
      )}
    </div>
  );
}

function packageName(pack: Package, lang: Lang) {
  return (
    pack[`size${localeSuffix[lang]}`] ||
    (pack.amount ? `${pack.amount} ${pack.unit}` : translate(lang, "product-editor-fields:sizeNotSet"))
  );
}

function Packaging({
  packages,
  saved,
  lang,
  set,
  errors,
}: {
  packages: Package[];
  saved: string[];
  lang: Lang;
  set: (value: Package[]) => void;
  errors: Record<string, string>;
}) {
  const [editing, setEditing] = useState<Package>();
  const [removing, setRemoving] = useState<Package>();
  const [error, setError] = useState("");
  const open = (pack: Package) => {
    setError("");
    setEditing({ ...pack });
  };
  const add = () => {
    const id = crypto.randomUUID();
    open({
      id: `option-${id}`,
      position: Math.min(100, 1 + Math.max(-1, ...packages.map((p) => p.position))),
      sizeKey: `size-${id}`,
      sizeAr: "",
      sizeEn: "",
      amount: null,
      unit: null,
      packagingAr: null,
      packagingEn: null,
      packagingPublished: false,
      published: false,
    });
  };
  const move = (index: number, offset: number) => {
    const next = [...packages];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    set(next.map((pack, position) => ({ ...pack, position })));
  };
  const apply = () => {
    if (!editing) return;
    const { amount, unit, position, sizeKey } = editing;
    if (
      (amount === null) !== (unit === null) ||
      (amount !== null && (!/^\d{1,7}(?:\.\d{1,3})?$/.test(amount) || +amount <= 0))
    ) {
      setError(
        translate(lang, "product-editor-fields:enterAPositiveAmountAndItsUnitOr"),
      );
      return;
    }
    if (
      !Number.isInteger(position) ||
      position < 0 ||
      position > 100 ||
      !/^[A-Za-z0-9]+(?:[.-][A-Za-z0-9]+)*$/.test(sizeKey) ||
      sizeKey.length > 64
    ) {
      setError(
        translate(lang, "product-editor-fields:checkTheOrderAndSizeKeyUnderAdvanced"),
      );
      return;
    }
    set(
      packages.some((p) => p.id === editing.id)
        ? packages.map((p) => (p.id === editing.id ? editing : p))
        : [...packages, editing],
    );
    setEditing(undefined);
  };
  return (
    <>
      {!packages.length && (
        <p>
          {translate(lang, "product-editor-fields:addAPackageWhenTheProductHasA")}
        </p>
      )}
      <ul className="cms-compact-rows">
        {packages.map((pack, index) => (
          <li key={pack.id}>
            <div>
              <strong>{packageName(pack, lang)}</strong>
              <small>
                {pack[`packaging${localeSuffix[lang]}`] ||
                  translate(lang, "product-editor-fields:containerNotSet")}
              </small>
            </div>
            <span>
              {pack.published
                ? translate(lang, "product-editor-fields:visibleAfterPublication")
                : translate(lang, "product-editor-fields:hidden")}
            </span>
            <div className="cms-inline-actions">
              <button
                type="button"
                className="text-link"
                data-cms-field={`package-${pack.id}`}
                onClick={() => open(pack)}
              >
                {translate(lang, "product-editor-fields:edit")}
              </button>
              <button
                type="button"
                className="text-link"
                onClick={() => setRemoving(pack)}
                disabled={saved.includes(pack.id) && !pack.published}
              >
                {saved.includes(pack.id)
                  ? translate(lang, "product-editor-fields:hide")
                  : translate(lang, "product-editor-fields:remove")}
              </button>
              {packages.length > 1 && (
                <>
                  <button
                    type="button"
                    disabled={!index}
                    onClick={() => move(index, -1)}
                    aria-label={translate(lang, "product-editor-fields:moveUp")}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={index === packages.length - 1}
                    onClick={() => move(index, 1)}
                    aria-label={translate(lang, "product-editor-fields:moveDown")}
                  >
                    ↓
                  </button>
                </>
              )}
            </div>
            {errors[`package-${pack.id}`] && (
              <p role="alert" className="field-error">
                {errors[`package-${pack.id}`]}
              </p>
            )}
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="button button-secondary"
        disabled={packages.length >= 30}
        onClick={add}
      >
        {translate(lang, "product-editor-fields:addPackage")}
      </button>
      {editing && (
        <Modal
          title={
            packages.some((p) => p.id === editing.id)
              ? translate(lang, "product-editor-fields:editPackage")
              : translate(lang, "product-editor-fields:addPackage")
          }
          lang={lang}
          onClose={() => setEditing(undefined)}
        >
          <div className="cms-compact-grid">
            {(
              [
                ["sizeAr", "الحجم بالعربية", "Arabic size", "Größe auf Arabisch"],
                ["sizeEn", "الحجم بالإنجليزية", "English size", "Größe auf Englisch"],
                ["sizeDe", "الحجم بالألمانية", "German size", "Größe auf Deutsch"],
                ["packagingAr", "نوع العبوة بالعربية", "Arabic container", "Verpackungsart auf Arabisch"],
                ["packagingEn", "نوع العبوة بالإنجليزية", "English container", "Verpackungsart auf Englisch"],
                ["packagingDe", "نوع العبوة بالألمانية", "German container", "Verpackungsart auf Deutsch"],
              ] as const
            ).map(([key, ar, en, de]) => (
              <TextField
                key={key}
                label={{ ar, en, de }[lang]}
                dir={key.endsWith("Ar") ? "rtl" : "ltr"}
                maxLength={key.startsWith("size") ? 100 : 150}
                value={editing[key] ?? ""}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    [key]: e.target.value || (key.startsWith("packaging") ? null : ""),
                  })
                }
              />
            ))}
            <TextField
              label={translate(lang, "product-editor-fields:amount")}
              inputMode="decimal"
              value={editing.amount ?? ""}
              error={error || undefined}
              onChange={(e) => {
                setError("");
                setEditing({ ...editing, amount: (lang === "de" ? e.target.value.replace(",", ".") : e.target.value) || null });
              }}
            />
            <SelectField
              label={translate(lang, "product-editor-fields:unit")}
              value={editing.unit ?? ""}
              onChange={(e) => {
                setError("");
                setEditing({ ...editing, unit: (e.target.value || null) as Package["unit"] });
              }}
            >
              <option value="">{translate(lang, "product-editor-fields:notSet")}</option>
              <option value="g">{translate(lang, "product-editor-fields:gramsG")}</option>
              <option value="kg">{translate(lang, "product-editor-fields:kilogramsKg")}</option>
              <option value="L">{translate(lang, "product-editor-fields:litersL")}</option>
            </SelectField>
          </div>
          <label className="check-option">
            <input
              type="checkbox"
              checked={editing.published}
              onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
            />
            {translate(lang, "product-editor-fields:showSizeAfterPublication")}
          </label>
          <label className="check-option">
            <input
              type="checkbox"
              checked={editing.packagingPublished}
              onChange={(e) => setEditing({ ...editing, packagingPublished: e.target.checked })}
            />
            {translate(lang, "product-editor-fields:showContainerAfterPublication")}
          </label>
          <details className="cms-advanced">
            <summary>{translate(lang, "product-editor-fields:advancedSettings")}</summary>
            <div className="cms-compact-grid">
              <TextField
                label={translate(lang, "product-editor-fields:packageId")}
                value={editing.id}
                readOnly
              />
              <TextField
                label={translate(lang, "product-editor-fields:sizeKey")}
                maxLength={64}
                value={editing.sizeKey}
                onChange={(e) => setEditing({ ...editing, sizeKey: e.target.value })}
              />
              <TextField
                label={translate(lang, "product-editor-fields:displayOrder")}
                type="number"
                min="0"
                max="100"
                value={editing.position}
                onChange={(e) => setEditing({ ...editing, position: e.target.valueAsNumber })}
              />
            </div>
          </details>
          <div className="cms-inline-actions">
            <button type="button" className="button button-primary" onClick={apply}>
              {translate(lang, "product-editor-fields:savePackageToDraft")}
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setEditing(undefined)}
            >
              {translate(lang, "product-editor-fields:cancel")}
            </button>
          </div>
        </Modal>
      )}
      {removing && (
        <Modal
          title={`${saved.includes(removing.id) ? translate(lang, "product-editor-fields:hide") : translate(lang, "product-editor-fields:remove")} ${packageName(removing, lang)}?`}
          lang={lang}
          onClose={() => setRemoving(undefined)}
        >
          <p>
            {saved.includes(removing.id)
              ? translate(lang, "product-editor-fields:thePackageAndItsReferencesAreRetainedThe")
              : translate(lang, "product-editor-fields:thisPackageWillBeRemovedFromTheDraft")}
          </p>
          <button
            type="button"
            className="button button-primary"
            onClick={() => {
              set(
                saved.includes(removing.id)
                  ? packages.map((p) => (p.id === removing.id ? { ...p, published: false } : p))
                  : packages.filter((p) => p.id !== removing.id),
              );
              setRemoving(undefined);
            }}
          >
            {translate(lang, "product-editor-fields:confirm")}
          </button>
        </Modal>
      )}
    </>
  );
}
