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
  amount: string | null;
  unit: "g" | "kg" | "L" | null;
  packagingAr: string | null;
  packagingEn: string | null;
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
      alt={pick(lang, "الصورة المحددة", "Selected image")}
      onError={() => setFailed(value)}
    />
  ) : (
    <p className="product-image-empty">
      {value
        ? pick(lang, "تعذّر عرض الصورة.", "Image unavailable.")
        : pick(lang, "لم تُحدد صورة.", "No image selected.")}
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
  brands: { id: string; ar: string; en: string }[];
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
  const suffix = locale === "ar" ? "Ar" : "En";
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
            pick(lang, "اسم المنتج — مطلوب للنشر", "Product name — required for publication"),
            200,
          )}
          {field(
            "description",
            pick(lang, "الوصف — مطلوب للنشر", "Description — required for publication"),
            6000,
            true,
          )}
          {field(
            "ingredients",
            pick(lang, "المكونات — اختياري", "Ingredients — optional"),
            4000,
            true,
          )}
        </div>
      </LanguageTabs>
      <SelectField
        label={pick(lang, "العلامة التجارية — مطلوب", "Brand — required")}
        value={body.brandKey}
        data-cms-field="brandKey"
        error={errors.brandKey}
        onChange={(e) => set("brandKey", e.target.value)}
      >
        <option value="">{pick(lang, "اختر العلامة", "Select brand")}</option>
        {body.brandKey && !brands.some((brand) => brand.id === body.brandKey) && (
          <option value={body.brandKey}>
            {pick(lang, "العلامة الحالية غير متاحة", "Current brand unavailable")}
          </option>
        )}
        {brands.map((brand) => (
          <option key={brand.id} value={brand.id}>
            {brand[lang]}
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
        label={pick(lang, "الفئة — مطلوب", "Category — required")}
        value={body.categoryKey}
        error={error}
        data-cms-field="categoryKey"
        onChange={(e) => set("categoryKey", e.target.value)}
      >
        <option value="">{pick(lang, "اختر الفئة", "Select category")}</option>
        {body.categoryKey && !options.some((option) => option.id === body.categoryKey) && (
          <option value={body.categoryKey}>
            {pick(lang, "الفئة الحالية غير متاحة", "Current category unavailable")}
          </option>
        )}
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option[lang] || option[lang === "ar" ? "en" : "ar"]}
          </option>
        ))}
      </SelectField>
      {[category, uses].map((query, i) =>
        query.error ? (
          <div role="alert" key={i}>
            {editorialFailure(query.error, lang)}{" "}
            <button type="button" className="text-link" onClick={() => void query.refetch()}>
              {pick(lang, "إعادة المحاولة", "Retry")}
            </button>
          </div>
        ) : null,
      )}
      <RelatedPicker
        title={pick(lang, "الاستخدامات", "Uses")}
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
        <summary>{pick(lang, "إعدادات عرض الاستخدامات", "Advanced display uses")}</summary>
        <p>
          {usesMatch
            ? pick(
                lang,
                "تتطابق استخدامات العرض والتصفية حاليًا.",
                "Display and filter uses currently match.",
              )
            : pick(
                lang,
                "يُحفظ اختيار العرض وترتيبه بشكل مستقل.",
                "The display selection and its order are saved independently.",
              )}
        </p>
        <RelatedPicker
          title={pick(lang, "استخدامات العرض", "Display uses")}
          options={uses.data ?? []}
          busy={uses.isPending}
          value={body.displayUseKeys}
          set={(value) => set("displayUseKeys", value)}
          lang={lang}
        />
        <button type="button" className="text-link" onClick={() => setCopy(true)}>
          {pick(lang, "نسخ الاستخدامات الحالية للعرض", "Copy filter uses to display")}
        </button>
      </details>
      {copy && (
        <Modal
          title={pick(lang, "استبدال استخدامات العرض؟", "Replace display uses?")}
          lang={lang}
          onClose={() => setCopy(false)}
        >
          <p>
            {pick(
              lang,
              "سيحل اختيار الاستخدامات الحالي وترتيبه محل استخدامات العرض الحالية.",
              "Your current uses and their order will replace the current display uses.",
            )}
          </p>
          <button
            type="button"
            className="button button-primary"
            onClick={() => {
              set("displayUseKeys", [...body.useKeys]);
              setCopy(false);
            }}
          >
            {pick(lang, "استبدال استخدامات العرض", "Replace display uses")}
          </button>
        </Modal>
      )}
    </div>
  );
}

function packageName(pack: Package, lang: Lang) {
  return (
    (lang === "ar" ? pack.sizeAr : pack.sizeEn) ||
    (pack.amount ? `${pack.amount} ${pack.unit}` : pick(lang, "حجم غير محدد", "Size not set"))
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
        pick(
          lang,
          "أدخل مقدارًا موجبًا ووحدة، أو اترك الحقلين فارغين.",
          "Enter a positive amount and its unit, or leave both fields empty.",
        ),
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
        pick(
          lang,
          "راجع الترتيب ومفتاح الحجم في الإعدادات المتقدمة.",
          "Check the order and size key under Advanced settings.",
        ),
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
          {pick(
            lang,
            "أضف عبوة إذا كان للمنتج حجم أو نوع تعبئة معروف.",
            "Add a package when the product has a known size or container.",
          )}
        </p>
      )}
      <ul className="cms-compact-rows">
        {packages.map((pack, index) => (
          <li key={pack.id}>
            <div>
              <strong>{packageName(pack, lang)}</strong>
              <small>
                {(lang === "ar" ? pack.packagingAr : pack.packagingEn) ||
                  pick(lang, "نوع التعبئة غير محدد", "Container not set")}
              </small>
            </div>
            <span>
              {pack.published
                ? pick(lang, "ظاهر بعد النشر", "Visible after publication")
                : pick(lang, "مخفي", "Hidden")}
            </span>
            <div className="cms-inline-actions">
              <button
                type="button"
                className="text-link"
                data-cms-field={`package-${pack.id}`}
                onClick={() => open(pack)}
              >
                {pick(lang, "تعديل", "Edit")}
              </button>
              <button
                type="button"
                className="text-link"
                onClick={() => setRemoving(pack)}
                disabled={saved.includes(pack.id) && !pack.published}
              >
                {saved.includes(pack.id)
                  ? pick(lang, "إخفاء", "Hide")
                  : pick(lang, "إزالة", "Remove")}
              </button>
              {packages.length > 1 && (
                <>
                  <button
                    type="button"
                    disabled={!index}
                    onClick={() => move(index, -1)}
                    aria-label={pick(lang, "نقل لأعلى", "Move up")}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={index === packages.length - 1}
                    onClick={() => move(index, 1)}
                    aria-label={pick(lang, "نقل لأسفل", "Move down")}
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
        {pick(lang, "إضافة عبوة", "Add package")}
      </button>
      {editing && (
        <Modal
          title={
            packages.some((p) => p.id === editing.id)
              ? pick(lang, "تعديل العبوة", "Edit package")
              : pick(lang, "إضافة عبوة", "Add package")
          }
          lang={lang}
          onClose={() => setEditing(undefined)}
        >
          <div className="cms-compact-grid">
            {(
              [
                ["sizeAr", "الحجم بالعربية", "Arabic size"],
                ["sizeEn", "الحجم بالإنجليزية", "English size"],
                ["packagingAr", "نوع العبوة بالعربية", "Arabic container"],
                ["packagingEn", "نوع العبوة بالإنجليزية", "English container"],
              ] as const
            ).map(([key, ar, en]) => (
              <TextField
                key={key}
                label={pick(lang, ar, en)}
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
              label={pick(lang, "المقدار", "Amount")}
              inputMode="decimal"
              value={editing.amount ?? ""}
              error={error || undefined}
              onChange={(e) => {
                setError("");
                setEditing({ ...editing, amount: e.target.value || null });
              }}
            />
            <SelectField
              label={pick(lang, "الوحدة", "Unit")}
              value={editing.unit ?? ""}
              onChange={(e) => {
                setError("");
                setEditing({ ...editing, unit: (e.target.value || null) as Package["unit"] });
              }}
            >
              <option value="">{pick(lang, "غير محددة", "Not set")}</option>
              <option value="g">{pick(lang, "غرام (g)", "Grams (g)")}</option>
              <option value="kg">{pick(lang, "كيلوغرام (kg)", "Kilograms (kg)")}</option>
              <option value="L">{pick(lang, "لتر (L)", "Liters (L)")}</option>
            </SelectField>
          </div>
          <label className="check-option">
            <input
              type="checkbox"
              checked={editing.published}
              onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
            />
            {pick(lang, "إظهار الحجم عند النشر", "Show size after publication")}
          </label>
          <label className="check-option">
            <input
              type="checkbox"
              checked={editing.packagingPublished}
              onChange={(e) => setEditing({ ...editing, packagingPublished: e.target.checked })}
            />
            {pick(lang, "إظهار نوع التعبئة عند النشر", "Show container after publication")}
          </label>
          <details className="cms-advanced">
            <summary>{pick(lang, "إعدادات متقدمة", "Advanced settings")}</summary>
            <div className="cms-compact-grid">
              <TextField
                label={pick(lang, "معرّف العبوة", "Package ID")}
                value={editing.id}
                readOnly
              />
              <TextField
                label={pick(lang, "مفتاح الحجم", "Size key")}
                maxLength={64}
                value={editing.sizeKey}
                onChange={(e) => setEditing({ ...editing, sizeKey: e.target.value })}
              />
              <TextField
                label={pick(lang, "ترتيب العرض", "Display order")}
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
              {pick(lang, "حفظ العبوة في المسودة", "Save package to draft")}
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setEditing(undefined)}
            >
              {pick(lang, "إلغاء", "Cancel")}
            </button>
          </div>
        </Modal>
      )}
      {removing && (
        <Modal
          title={`${saved.includes(removing.id) ? pick(lang, "إخفاء", "Hide") : pick(lang, "إزالة", "Remove")} ${packageName(removing, lang)}?`}
          lang={lang}
          onClose={() => setRemoving(undefined)}
        >
          <p>
            {saved.includes(removing.id)
              ? pick(
                  lang,
                  "تُحفظ بيانات العبوة ومراجعها. يتوقف عرضها بعد نشر المسودة.",
                  "The package and its references are retained. The website hides it after the draft is published.",
                )
              : pick(
                  lang,
                  "ستُزال العبوة من هذه المسودة.",
                  "This package will be removed from the draft.",
                )}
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
            {pick(lang, "تأكيد", "Confirm")}
          </button>
        </Modal>
      )}
    </>
  );
}
