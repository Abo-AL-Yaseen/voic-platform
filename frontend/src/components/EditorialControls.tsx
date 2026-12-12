import { useId, useState, type ReactNode } from "react";
import { pick, type Lang } from "../i18n";
import { draftImagePreview } from "../services/editorial";
import { TextField } from "./FormFields";

export function EditorTabs<T extends string>({
  tabs,
  value,
  select,
  label,
  lang,
  children,
}: {
  tabs: { key: T; label: string }[];
  value: T;
  select: (key: T) => void;
  label: string;
  lang: Lang;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div className="cms-tabs">
      <div role="tablist" aria-label={label} className="product-language-tabs">
        {tabs.map((tab, index) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            id={`${id}-${tab.key}`}
            aria-controls={`${id}-${tab.key}-panel`}
            aria-selected={tab.key === value}
            tabIndex={tab.key === value ? 0 : -1}
            onClick={() => select(tab.key)}
            onKeyDown={(event) => {
              const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
              if (!step && event.key !== "Home" && event.key !== "End") return;
              event.preventDefault();
              const next =
                tabs[
                  event.key === "Home"
                    ? 0
                    : event.key === "End"
                      ? tabs.length - 1
                      : (index + tabs.length + (lang === "ar" ? -step : step)) % tabs.length
                ];
              select(next.key);
              document.getElementById(`${id}-${next.key}`)?.focus();
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.key}
          id={`${id}-${tab.key}-panel`}
          role="tabpanel"
          aria-labelledby={`${id}-${tab.key}`}
          hidden={value !== tab.key}
          className="cms-tab-panel"
        >
          {value === tab.key && children}
        </div>
      ))}
    </div>
  );
}

export function LanguageTabs({
  value,
  select,
  lang,
  children,
}: {
  value: Lang;
  select: (value: Lang) => void;
  lang: Lang;
  children: ReactNode;
}) {
  return (
    <EditorTabs
      tabs={[
        { key: "ar", label: "العربية" },
        { key: "en", label: "English" },
      ]}
      value={value}
      select={select}
      label={pick(lang, "لغة المحتوى", "Content language")}
      lang={lang}
    >
      {children}
    </EditorTabs>
  );
}

export function EditorialImage({ value, className }: { value?: string | null; className: string }) {
  const [failed, setFailed] = useState<string>();
  if (!value || failed === value) return null;
  return (
    <img
      className={className}
      src={draftImagePreview(value)}
      crossOrigin="use-credentials"
      alt=""
      onError={() => setFailed(value)}
    />
  );
}

export type PickerOption = { id: string; ar: string; en: string; image?: string | null };

export function RelatedPicker({
  title,
  options,
  value,
  set,
  lang,
  fallback = [],
  onSearch,
  busy = false,
}: {
  title: string;
  options: PickerOption[];
  value: string[];
  set: (next: string[]) => void;
  lang: Lang;
  fallback?: PickerOption[];
  onSearch?: (search: string) => void;
  busy?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const id = useId();
  const optionsById = new Map([...fallback, ...options].map((option) => [option.id, option]));
  const name = (option?: PickerOption) =>
    option?.[lang]?.trim() ||
    option?.[lang === "ar" ? "en" : "ar"]?.trim() ||
    pick(lang, "مرجع غير متاح", "Unavailable reference");
  const results = options.filter(
    (o) => onSearch || `${o.ar} ${o.en}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const move = (index: number, step: number) => {
    const next = [...value];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    set(next);
  };
  return (
    <fieldset className="cms-picker">
      <legend>{title}</legend>
      {!!value.length && (
        <ul className="cms-chips">
          {value.map((key, index) => {
            const option = optionsById.get(key);
            const text = name(option);
            return (
              <li key={key}>
                <EditorialImage value={option?.image} className="cms-picker-thumb" />
                <span>{text}</span>
                <button
                  type="button"
                  aria-label={`${pick(lang, "إزالة", "Remove")} ${text}`}
                  onClick={() => {
                    set(value.filter((v) => v !== key));
                    requestAnimationFrame(() => document.getElementById(id)?.focus());
                  }}
                >
                  ×
                </button>
                {value.length > 1 && (
                  <>
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                      aria-label={`${pick(lang, "نقل لأعلى", "Move up")} ${text}`}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={index === value.length - 1}
                      onClick={() => move(index, 1)}
                      aria-label={`${pick(lang, "نقل لأسفل", "Move down")} ${text}`}
                    >
                      ↓
                    </button>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <button
        id={id}
        type="button"
        className="button button-secondary"
        aria-expanded={open}
        aria-controls={`${id}-options`}
        onClick={() => setOpen(!open)}
      >
        {open
          ? pick(lang, "إغلاق الخيارات", "Close options")
          : pick(lang, "اختيار", "Choose") + " " + title}
      </button>
      <div id={`${id}-options`} hidden={!open}>
        {open && (
          <>
            <TextField
              label={pick(lang, "بحث في الخيارات", "Search options")}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                onSearch?.(event.target.value);
              }}
            />
            <div className="cms-picker-options" aria-busy={busy}>
              {results.map((option) => (
                <label key={option.id} className="check-option">
                  <input
                    type="checkbox"
                    checked={value.includes(option.id)}
                    disabled={!value.includes(option.id) && value.length >= 100}
                    onChange={(event) =>
                      set(
                        event.target.checked
                          ? [...value, option.id]
                          : value.filter((v) => v !== option.id),
                      )
                    }
                  />
                  <EditorialImage value={option.image} className="cms-picker-thumb" />
                  {name(option)}
                </label>
              ))}
              {!results.length && (
                <p role="status">
                  {busy
                    ? pick(lang, "جارٍ التحميل…", "Loading…")
                    : pick(lang, "لا توجد خيارات مطابقة.", "No matching options.")}
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </fieldset>
  );
}
