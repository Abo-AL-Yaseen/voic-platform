import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import StaffProductIdentity from "../components/StaffProductIdentity";
import ProductEditorFields, { ProductPicture, type ProductSection } from "../components/ProductEditorFields";
import RecipeEditorFields, { type RecipeSection } from "../components/RecipeEditorFields";
import { RecipeImagePreview } from "../components/RecipeImage";
import { EditorialImage, EditorTabs } from "../components/EditorialControls";
import { editorIssues, newEditorialIdentity, type EditorIssue, type EditorSection } from "../utils/editorialValidation";
import { ApiError } from "../services/api";
import { useUnsavedEditor } from "../hooks/useUnsavedEditor";
import { useStableListHeight } from "../hooks/useStableListHeight";
import { editorialListFilters, productListLocation } from "../utils/editorialListLocation";
import AppLink from "../components/AppLink";
import Modal from "../Modal";
import { StaffLayout } from "../components/WorkspaceLayouts";
import { RecordPager } from "../components/InquiryConversation";
import { TextField, TextAreaField, SelectField } from "../components/FormFields";
import { useAuth, useLogout } from "../hooks/auth/queries";
import {
  useEditorialList,
  useEditorialDetail,
  useEditorialMetadata,
  useEditorialMutation,
  useMedia,
  useMediaUsage,
  editorialFailure,
} from "../hooks/editorial/queries";
import {
  draftImagePreview,
  mediaPreview,
  savedName,
  type Body,
  type ContentKind,
  type EditorialRecord,
  type EditorialListItem,
  type Media,
} from "../services/editorial";
import { pick, withLang, type Lang } from "../i18n";
const names: Record<string, [string, string]> = {
  products: ["المنتجات", "Products"],
  categories: ["الفئات", "Categories"],
  uses: ["الاستخدامات", "Uses"],
  recipes: ["الوصفات", "Recipes"],
  pages: ["محتوى الصفحات", "Page content"],
  media: ["الوسائط", "Media"],
};
const label = (kind: string, lang: Lang) => names[kind]?.[lang === "ar" ? 0 : 1] || kind;
const route = (kind: string) => (kind === "pages" ? "content" : kind);
const singular = {
  products: ["منتج", "product"], recipes: ["وصفة", "recipe"],
  categories: ["فئة", "category"], uses: ["استخدام", "use"], pages: ["صفحة", "page"],
};
const addLabels = {
  products: ["إضافة منتج", "Add product"], recipes: ["إضافة وصفة", "Add recipe"],
  categories: ["إضافة فئة", "Add category"], uses: ["إضافة استخدام", "Add use"],
};
const initial = (kind: ContentKind): Body =>
  kind === "products"
    ? {
        id: "",
        slug: "",
        nameAr: "",
        nameEn: "",
        descriptionAr: "",
        descriptionEn: "",
        ingredientsAr: null,
        ingredientsEn: null,
        ingredientsApproved: false,
        brandKey: "",
        categoryKey: "",
        useKeys: [],
        displayUseKeys: [],
        referenceOrder: 100,
        featuredOrder: null,
        image: null,
        packages: [],
      }
    : kind === "recipes"
      ? {
          id: "",
          slug: "",
          titleAr: "",
          titleEn: "",
          category: "sweets-baking",
          descriptionAr: "",
          descriptionEn: "",
          productIds: [],
          image: "",
          ingredients: [],
          stepsAr: [""],
          stepsEn: [""],
        }
      : { id: "", slug: "", ar: "", en: "" };
type Props = { lang: Lang; go: (href: string) => void; path: string; search: string };
export function ContentDashboard({ lang, go }: { lang: Lang; go: Props["go"] }) {
  return (
    <>
      <h1>{pick(lang, "إدارة المحتوى", "Content management")}</h1>
      <p>
        {pick(
          lang,
          "مسودات ومراجعة ونشر بإذن المسؤول. دليل العملاء العام للموظفين غير متصل.",
          "Drafts, review and administrator publication. The general staff customer directory remains disconnected.",
        )}
      </p>
      <div className="staff-overview-grid">
        {Object.keys(names).map((k) => (
          <AppLink
            key={k}
            go={go}
            className="staff-overview-link"
            href={withLang(`/staff/${route(k)}`, lang)}
          >
            {label(k, lang)}
          </AppLink>
        ))}
      </div>
    </>
  );
}
export default function EditorialWorkspace({ lang, go, path, search }: Props) {
  const logout = useLogout();
  const parts = path.split("/"),
    kind = (parts[2] === "content" ? "pages" : parts[2]) as ContentKind | "media",
    id = parts[3] || "";
  const listPath = `/staff/${route(kind)}`;
  const unavailable = parts.length > 4 || (kind === "media" && !!id) || (kind === "pages" && id === "new");
  const returnTo = new URLSearchParams(search).get("returnTo");
  const back = withLang(returnTo?.startsWith(listPath + "?") ? returnTo : listPath, lang);
  return (
    <StaffLayout lang={lang} go={go} active={`/staff/${route(kind)}`}>
      <div className="page-actions">
        <button
          className="text-link"
          onClick={async () => {
            if (
              !window.dispatchEvent(
                new CustomEvent("voic:before-navigation", {
                  cancelable: true,
                  detail: withLang("/login", lang),
                }),
              )
            )
              return;
            try {
              await logout.mutateAsync();
              go(withLang("/login", lang));
            } catch {}
          }}
        >
          {pick(lang, "تسجيل الخروج", "Log out")}
        </button>
        <AppLink go={go} href={withLang("/staff", lang)}>
          {pick(lang, "لوحة الموظفين", "Staff dashboard")}
        </AppLink>
      </div>
      {!id && !unavailable && (
        <header className="workspace-page-heading cms-editor-heading">
          <h1>{label(kind, lang)}</h1>
        </header>
      )}
      {unavailable ? (
        <section className="cms-message">
          <h1>{pick(lang, "الصفحة غير موجودة", "Page not found")}</h1>
          <AppLink className="text-link" go={go} href={withLang(listPath, lang)}>
            {pick(lang, "العودة إلى القائمة", "Back to list")}
          </AppLink>
        </section>
      ) : kind === "media" ? (
        <MediaLibrary lang={lang} />
      ) : id ? (
        <EditorRoute key={`${kind}:${id}`} kind={kind} id={id} lang={lang} go={go} back={back} />
      ) : (
        <EditorialList
          key={kind}
          kind={kind}
          lang={lang}
          go={go}
          search={search}
        />
      )}
    </StaffLayout>
  );
}
function EditorialList({
  kind,
  lang,
  go,
  search,
}: {
  kind: ContentKind;
  lang: Lang;
  go: Props["go"];
  search: string;
}) {
  const filters = editorialListFilters(search),
    q = useEditorialList(kind, filters);
  const metadata = useEditorialMetadata();
  const permissions = metadata.data?.permissions;
  const [archive, setArchive] = useState<EditorialListItem>();
  const [archivedNotice, setArchivedNotice] = useState("");
  const [searchText, setSearchText] = useState(filters.q),
    [status, setStatus] = useState(filters.status);
  const [lastSearch, setLastSearch] = useState(search);
  if (lastSearch !== search) {
    const previous = editorialListFilters(lastSearch);
    setLastSearch(search);
    if (previous.q !== filters.q || previous.status !== filters.status) {
      setSearchText(filters.q);
      setStatus(filters.status);
    }
  }
  const products = kind === "products";
  const {
    content: results,
    minHeight,
    preparePageChange,
    prepareUpdate,
  } = useStableListHeight(q.isFetching, filters.page, search);
  const [previewRefresh, setPreviewRefresh] = useState(0);
  const navigate = (page = 1) =>
    go(
      withLang(
        products
          ? productListLocation(search, { ...filters, q: searchText, status, page })
          : `/staff/${route(kind)}?${new URLSearchParams({ q: searchText, status, page: String(page) })}`,
        lang,
      ),
    );
  const editorHref = (id: string) => {
    const params = new URLSearchParams(search);
    params.delete("lang");
    const base = `/staff/${route(kind)}/${encodeURIComponent(id)}`;
    return withLang(params.size
      ? `${base}?${new URLSearchParams({ returnTo: `/staff/${route(kind)}?${params}` })}`
      : base, lang);
  };
  return (
    <>
      <div className={products ? "page-actions staff-product-actions" : "page-actions"}>
        {kind !== "pages" && permissions?.canWrite && (
          <AppLink
            className="button button-primary"
            go={go}
            href={editorHref("new")}
          >
            {pick(lang, addLabels[kind][0], addLabels[kind][1])}
          </AppLink>
        )}
        <button
          className="button button-secondary"
          onClick={async () => {
            if (products) prepareUpdate();
            await q.refetch();
            setPreviewRefresh((previous) => previous + 1);
          }}
        >
          {pick(lang, "تحديث", "Refresh")}
        </button>
      </div>
      {metadata.error && <p role="alert">{editorialFailure(metadata.error, lang)}{" "}
        <button type="button" className="text-link" onClick={() => void metadata.refetch()}>
          {pick(lang, "إعادة المحاولة", "Retry")}
        </button>
      </p>}
      {archivedNotice && <p role="status">{archivedNotice}</p>}
      <form
        className={products ? "list-toolbar staff-product-toolbar" : "list-toolbar"}
        onSubmit={(e) => {
          e.preventDefault();
          if (products) prepareUpdate();
          navigate();
        }}
      >
        <TextField
          label={pick(lang, "بحث بالاسم", "Search by name")}
          value={searchText}
          maxLength={100}
          onChange={(e) => setSearchText(e.target.value)}
        />
        <SelectField
          label={pick(lang, "حالة التحرير", "Editorial state")}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          {[
            ["", "الكل", "All"],
            ["draft", "مسودة", "Draft"],
            ["review", "بانتظار المراجعة", "In review"],
            ["published", "منشور", "Published"],
            ["archived", "مؤرشف", "Archived"],
          ].map(([v, ar, en]) => (
            <option key={v} value={v}>
              {pick(lang, ar, en)}
            </option>
          ))}
        </SelectField>
        {products ? (
          <div className="staff-product-actions">
            <button type="submit" className="button button-secondary">
              {pick(lang, "تطبيق", "Apply")}
            </button>
          </div>
        ) : (
          <button type="submit" className="button button-secondary">
            {pick(lang, "تطبيق", "Apply")}
          </button>
        )}
      </form>
      {products && (
        <>
          <p className="staff-list-progress" role="status">
            {q.isFetching ? pick(lang, "جارٍ تحميل المنتجات…", "Loading products…") : ""}
          </p>
        </>
      )}
      <EditorialListResults
        products={products}
        fetching={q.isFetching}
        content={results}
        minHeight={minHeight}
      >
        {q.isPending ? (
          products ? null : (
            <p role="status">{pick(lang, "جارٍ التحميل…", "Loading…")}</p>
          )
        ) : q.error ? (
          <div role="alert">
            <p>{editorialFailure(q.error, lang)}</p>
            <button
              onClick={() => {
                if (products) prepareUpdate();
                q.refetch();
              }}
            >
              {pick(lang, "إعادة المحاولة", "Retry")}
            </button>
          </div>
        ) : (
          q.data && (
            <>
              <p
                className={products ? "staff-list-heading" : undefined}
                tabIndex={products ? -1 : undefined}
              >
                {lang === "ar" ? (
                  <>{pick(lang, "عدد النتائج", "Results")} <bdi>{new Intl.NumberFormat(lang).format(q.data.total)}</bdi></>
                ) : (
                  <><bdi>{q.data.total}</bdi> {q.data.total === 1 ? singular[kind][1] : label(kind, lang).toLowerCase()}</>
                )}
              </p>
              {!q.data.items.length ? (
                <div className="cms-empty">
                  <p>{filters.q || filters.status
                    ? pick(lang, "لم نجد نتائج. جرّب اسمًا آخر أو امسح عوامل التصفية.", "No matches. Try another name or clear the filters.")
                    : pick(lang, "لا توجد عناصر بعد.", "There are no items yet.")}</p>
                  {(filters.q || filters.status) && <button type="button" className="text-link" onClick={() => go(withLang(`/staff/${route(kind)}`, lang))}>
                    {pick(lang, "مسح عوامل التصفية", "Clear filters")}
                  </button>}
                </div>
              ) : (
                <div
                  className="responsive-table"
                  role={products ? "region" : undefined}
                  tabIndex={products ? 0 : undefined}
                  aria-label={products ? pick(lang, "قائمة المنتجات", "Product list") : undefined}
                >
                  <table className="data-table cms-management-table">
                    <thead>
                      <tr>
                        {[
                          pick(lang, "الاسم", "Name"),
                          pick(lang, "الحالة", "State"),
                          pick(lang, "الإجراءات", "Actions"),
                        ].map((x) => (
                          <th scope="col" key={x}>
                            {x}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {q.data.items.map((i) => {
                        const name = savedName(i, lang) || savedName(i, lang === "ar" ? "en" : "ar") ||
                          (kind === "pages" ? i.id : pick(lang, "مسودة دون اسم", "Untitled draft"));
                        const href = editorHref(i.id);
                        return (
                        <tr key={i.id}>
                          <td>
                            {products && i.nameAr === undefined ? (
                              <StaffProductIdentity
                                id={i.id}
                                version={i.version}
                                updatedAt={i.updatedAt}
                                refresh={previewRefresh}
                                lang={lang}
                                go={go}
                              />
                            ) : (
                              <AppLink go={go} href={href} className="cms-list-identity">
                                {(products || kind === "recipes") && (
                                  <span className="cms-list-thumbnail">
                                    {kind === "recipes" ? (
                                      <RecipeImagePreview image={i.image} lang={lang} thumbnail />
                                    ) : (
                                      <EditorialImage value={i.image} className="cms-list-photo" />
                                    )}
                                  </span>
                                )}
                                <bdi>{name}</bdi>
                              </AppLink>
                            )}
                          </td>
                          <td>
                            <span className="cms-state-pill">{i.archived
                              ? pick(lang, "مؤرشف", "Archived")
                              : i.review
                                ? pick(lang, "بانتظار المراجعة", "In review")
                                : i.published
                                  ? i.changed ? pick(lang, "منشور · مسودة جديدة", "Published · draft changes") : pick(lang, "منشور", "Published")
                                  : pick(lang, "مسودة", "Draft")}</span>
                          </td>
                          <td>
                            <div className="cms-inline-actions">
                              <AppLink go={go} href={href} className="text-link">
                                {permissions?.canWrite && !i.archived ? pick(lang, "تعديل", "Edit") : pick(lang, "عرض", "View")}
                              </AppLink>
                              {kind !== "pages" && permissions?.canWrite && permissions.canPublish && !i.archived &&
                                <button type="button" className="text-link" onClick={() => setArchive(i)}>
                                  {pick(lang, "أرشفة", "Archive")}
                                </button>}
                            </div>
                          </td>
                        </tr>
                      );})}
                    </tbody>
                  </table>
                </div>
              )}
              <RecordPager
                info={q.data}
                lang={lang}
                onPage={(page) => {
                  if (products) preparePageChange(page);
                  navigate(page);
                }}
              />
            </>
          )
        )}
      </EditorialListResults>
      {archive && <ArchiveDialog kind={kind} id={archive.id} version={archive.version}
        published={archive.published} lang={lang}
        name={savedName(archive, lang) || savedName(archive, lang === "ar" ? "en" : "ar") || pick(lang, "مسودة دون اسم", "Untitled draft")}
        close={() => setArchive(undefined)} onArchived={() => {
          setArchive(undefined);
          setArchivedNotice(pick(lang, "أُرشف السجل. تبقى مراجعاته في السجل.", "Item archived. Its revision history is retained."));
        }} />}
    </>
  );
}
function EditorialListResults({
  products,
  fetching,
  content,
  minHeight,
  children,
}: {
  products: boolean;
  fetching: boolean;
  content: RefObject<HTMLDivElement | null>;
  minHeight?: number;
  children: ReactNode;
}) {
  return products ? (
    <div className="staff-product-results" style={{ minHeight }} aria-busy={fetching}>
      <div ref={content}>{children}</div>
    </div>
  ) : (
    <>{children}</>
  );
}
function EditorRoute({
  kind,
  id,
  lang,
  go,
  back,
}: {
  kind: ContentKind;
  id: string;
  lang: Lang;
  go: Props["go"];
  back: string;
}) {
  const q = useEditorialDetail(kind, id),
    meta = useEditorialMetadata();
  if (meta.isPending || (id !== "new" && q.isPending))
    return <p role="status">{pick(lang, "جارٍ التحميل…", "Loading…")}</p>;
  const retainInput = true;
  if (
    (meta.error && (!retainInput || !meta.data)) ||
    (id !== "new" && q.error && (!retainInput || !q.data))
  )
    return (
      <div role="alert">
        <p>{editorialFailure(meta.error || q.error, lang)}</p>
        <button
          onClick={() => {
            q.refetch();
            meta.refetch();
          }}
        >
          {pick(lang, "إعادة المحاولة", "Retry")}
        </button>
      </div>
    );
  return (
    <>
      {retainInput && (meta.error || q.error) && (
        <div role="alert">
          <p>
            {editorialFailure(meta.error || q.error, lang)}{" "}
            {pick(
              lang,
              "بقيت مدخلاتك؛ تعذر تحديث بيانات المحرر.",
              "Your input is retained; editor data could not be refreshed.",
            )}
          </p>
          <button
            type="button"
            className="text-link"
            onClick={() => {
              void q.refetch();
              void meta.refetch();
            }}
          >
            {pick(lang, "إعادة المحاولة", "Retry")}
          </button>
        </div>
      )}
      <Editor
        kind={kind}
        id={id}
        lang={lang}
        go={go}
        back={back}
        initial={q.data}
        current={q.data}
        refresh={() => q.refetch()}
        permissions={meta.data!.permissions}
        brands={meta.data!.brands}
      />
    </>
  );
}
function ArchiveDialog({ kind, id, version, name, published, lang, close, onArchived }: {
  kind: ContentKind; id: string; version: number; name: string; published: boolean;
  lang: Lang; close: () => void; onArchived: () => void;
}) {
  const mutation = useEditorialMutation();
  const [key] = useState(() => crypto.randomUUID());
  const [error, setError] = useState("");
  const [changed, setChanged] = useState(false);
  const pending = useRef(false);
  const confirmArchive = async () => {
    if (pending.current || changed) return;
    pending.current = true;
    setError("");
    try {
      await mutation.mutateAsync({
        kind, id, path: `/${kind}/${encodeURIComponent(id)}/actions`,
        body: { action: "archive", key, version },
      });
      onArchived();
    } catch (e) {
      const code = errorCode(e);
      setChanged(code === "CONTENT_CONFLICT" || code === "CONTENT_ARCHIVED");
      setError(code === "CONTENT_CONFLICT"
        ? pick(lang, "تغيّر السجل. أغلق النافذة وافتح الأرشفة مجددًا بعد التحديث.", "This item changed. Close the dialog, refresh, and open Archive again.")
        : editorialFailure(e, lang));
    } finally {
      pending.current = false;
    }
  };
  const dismiss = () => { if (!pending.current) close(); };
  return <Modal title={pick(lang, `أرشفة «${name}»؟`, `Archive “${name}”?`)} lang={lang} onClose={dismiss}>
    <p>{published
      ? pick(lang, "سيختفي العنصر من الموقع فور الأرشفة. تبقى بياناته ومراجعاته وسجل التدقيق محفوظة.",
        "Archiving hides this item from the website immediately and keeps its data, revisions, and audit history.")
      : pick(lang, "ستُنقل المسودة إلى المؤرشفات. تبقى بياناتها ومراجعاتها وسجل التدقيق محفوظة.",
        "The draft moves to Archived. Its data, revisions, and audit history are kept.")}</p>
    {error && <p role="alert">{error}</p>}
    <div className="cms-inline-actions">
      <button type="button" className="button button-primary" disabled={mutation.isPending || changed} onClick={() => void confirmArchive()}>
        {mutation.isPending ? pick(lang, "جارٍ الأرشفة…", "Archiving…") : pick(lang, "تأكيد الأرشفة", "Confirm archive")}
      </button>
      <button type="button" className="button button-secondary" disabled={mutation.isPending} onClick={dismiss}>
        {pick(lang, "إلغاء", "Cancel")}
      </button>
    </div>
  </Modal>;
}

const errorCode = (error: unknown) =>
  error instanceof ApiError ? (error.details as { code?: string } | undefined)?.code : undefined;

function Editor({
  kind, id, lang, go, initial: record, current, refresh, permissions, brands, back,
}: {
  kind: ContentKind; id: string; lang: Lang; go: Props["go"]; initial?: EditorialRecord;
  current?: EditorialRecord;
  refresh: () => Promise<{ data?: EditorialRecord; error: unknown }>;
  permissions: { canWrite: boolean; canPublish: boolean };
  brands: { id: string; ar: string; en: string }[];
  back: string;
}) {
  const [body, setBody] = useState<Body>(() => {
    if (record) return structuredClone(record.draft.body);
    const value = initial(kind);
    value.id = value.slug = newEditorialIdentity(kind);
    return value;
  });
  const [version, setVersion] = useState(record?.version ?? 0);
  const [saved, setSaved] = useState(() => JSON.stringify(body));
  const [issues, setIssues] = useState<EditorIssue[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [locale, setLocale] = useState<Lang>(lang);
  const [section, setSection] = useState<EditorSection>("information");
  const [fieldsKey, resetFields] = useState(0);
  const [preview, setPreview] = useState(false);
  const [comparison, setComparison] = useState<EditorialRecord>();
  const [conflict, setConflict] = useState(false);
  const [confirm, setConfirm] = useState<"publish" | "unpublish" | "archive">();
  const [approve, setApprove] = useState(false);
  const [legal, setLegal] = useState(false);
  const attempt = useRef<{ signature: string; key: string } | undefined>(undefined);
  const focusField = useRef("");
  const form = useRef<HTMLFormElement>(null);
  const mutation = useEditorialMutation();
  const pending = mutation.isPending;
  const dirty = JSON.stringify(body) !== saved;
  const stale = !!current && current.version !== version;
  const canWrite = permissions.canWrite && (current?.permissions.canWrite ?? true) && !current?.archived;
  const canPublish = canWrite && permissions.canPublish && (current?.permissions.canPublish ?? true);
  const isNew = id === "new";
  const savedNavigation = useUnsavedEditor(true, dirty, lang);
  const errors = Object.fromEntries(issues.map((issue) => [issue.field, issue.message]));
  useEffect(() => {
    if (!current || !stale || dirty || pending || conflict) return;
    setBody(structuredClone(current.draft.body));
    setSaved(JSON.stringify(current.draft.body));
    setVersion(current.version);
    resetFields((key) => key + 1);
  }, [current, stale, dirty, pending, conflict]);
  const name = (value: Body) => {
    const key = lang === "ar" ? "Ar" : "En";
    const alternate = lang === "ar" ? "En" : "Ar";
    return (value[`name${key}`] || value[`title${key}`] || value[lang] ||
      value[`name${alternate}`] || value[`title${alternate}`] || value[lang === "ar" ? "en" : "ar"] ||
      (kind === "pages" ? value.id : pick(lang, "مسودة دون اسم", "Untitled draft"))) as string;
  };
  useEffect(() => {
    if (!focusField.current) return;
    const target = form.current?.querySelector<HTMLElement>(`[data-cms-field="${CSS.escape(focusField.current)}"]`);
    if (target) {
      const advanced = target.closest("details");
      if (advanced) advanced.open = true;
      target.focus();
      focusField.current = "";
    }
  }, [section, locale, issues]);
  const goToIssue = (issue: EditorIssue) => {
    focusField.current = issue.field;
    setSection(issue.section);
    if (issue.locale) setLocale(issue.locale);
    requestAnimationFrame(() => {
      if (!focusField.current) return;
      const target = form.current?.querySelector<HTMLElement>(`[data-cms-field="${CSS.escape(issue.field)}"]`);
      const advanced = target?.closest("details");
      if (advanced) advanced.open = true;
      target?.focus();
      focusField.current = "";
    });
  };
  const act = async (action: "save" | "review" | "publish" | "unpublish") => {
    if (pending || !canWrite || stale || conflict || (action !== "save" && dirty)) return;
    if ((action === "publish" || action === "unpublish") && !canPublish) return;
    const caught = action !== "unpublish" ? editorIssues(kind, body, action !== "save", lang) : [];
    setIssues(caught);
    if (caught.length) {
      goToIssue(caught[0]);
      return;
    }
    const actual = action === "save" && isNew ? "create" : action;
    const payload = {
      version, action: actual,
      ...((actual === "save" || actual === "create") ? { body } : {}),
      ...(actual === "publish" ? {
        approveForProduction: approve,
        confirmation: approve ? "APPROVE BOTH LOCALES" : undefined,
        legalApproval: legal ? "LEGAL REVIEW COMPLETE" : undefined,
      } : {}),
    };
    const signature = JSON.stringify(payload);
    const key = attempt.current?.signature === signature ? attempt.current.key : crypto.randomUUID();
    attempt.current = { signature, key };
    setError("");
    setNotice("");
    setConfirm(undefined);
    try {
      const result = await mutation.mutateAsync({
        kind, id: body.id, path: `/${kind}/${encodeURIComponent(body.id)}/actions`,
        body: { ...payload, key },
      });
      setBody(structuredClone(result.draft.body));
      setSaved(JSON.stringify(result.draft.body));
      setVersion(result.version);
      attempt.current = undefined;
      setNotice(action === "publish" ? pick(lang, "تم النشر.", "Published.")
        : action === "review" ? pick(lang, "أُرسلت المسودة للمراجعة.", "Draft submitted for review.")
        : action === "unpublish" ? pick(lang, "أُلغي النشر.", "Unpublished.")
        : pick(lang, "حُفظت المسودة.", "Draft saved."));
      if (isNew) {
        savedNavigation();
        const next = new URL(withLang(`/staff/${route(kind)}/${encodeURIComponent(result.id)}`, lang), location.origin);
        next.searchParams.set("returnTo", back);
        go(next.pathname + next.search);
      }
    } catch (e) {
      const code = errorCode(e);
      if (code === "CONTENT_CONFLICT") setConflict(true);
      if (isNew && code === "CONTENT_UNIQUE") {
        const generated = newEditorialIdentity(kind);
        setBody((previous) => ({ ...previous, id: generated, slug: generated }));
        setError(pick(lang, "كان الرابط مستخدمًا. أُنشئ رابط آخر. احفظ مرة أخرى.", "That link was in use. A new link was generated. Save again."));
      } else {
        setError(editorialFailure(e, lang));
      }
    }
  };
  const set = (key: string, value: any) => {
    setBody((previous) => ({ ...previous, [key]: value }));
    setIssues((previous) => previous.filter((issue) => issue.field !== key &&
      !((key === "packages" && issue.section === "packaging") ||
        (key === "ingredients" && issue.section === "ingredients") ||
        (key.startsWith("steps") && issue.field.startsWith(key)))));
    setNotice("");
  };
  const needsReview = current && !current.archived && current.draftId !== current.reviewId && current.draftId !== current.publishedId;
  const readyToPublish = current?.reviewId && current.reviewId === current.draftId && !current.archived;
  const publishLabel = current?.publishedId
    ? pick(lang, "تحديث النسخة المنشورة", "Update published version")
    : pick(lang, "نشر", "Publish");
  const workflowDisabled = pending || dirty || stale || conflict;
  const publicationHint = !canWrite || stale || conflict || pending ? "" :
    dirty && current ? pick(lang, "احفظ التعديلات قبل مراجعة النسخة الجديدة.", "Save changes before submitting the new revision for review.") :
    needsReview ? canPublish
      ? pick(lang, "أرسل المسودة للمراجعة لإظهار زر النشر.", "Submit this draft for review to enable publishing.")
      : pick(lang, "أرسل المسودة للمراجعة كي ينشرها مسؤول.", "Send the draft for an administrator to publish.")
    : readyToPublish && !canPublish
      ? pick(lang, "بانتظار أن ينشر مسؤول هذه المسودة.", "An administrator can now publish this draft.")
      : "";
  const state = current?.archived ? pick(lang, "مؤرشف", "Archived")
    : readyToPublish ? pick(lang, "بانتظار المراجعة", "In review")
    : current?.publishedId && current.publishedId === current.draftId ? pick(lang, "منشور", "Published")
    : pick(lang, "مسودة", "Draft");
  const actionLabel = canWrite ? pick(lang, "تعديل", "Edit") : pick(lang, "عرض", "View");
  const title = isNew && kind !== "pages" ? pick(lang, addLabels[kind][0], addLabels[kind][1])
    : `${actionLabel} ${name(current?.draft.body ?? body)}`;

  const image = <ImageField value={body.image} set={(value) => set("image", value || (kind === "products" ? null : ""))}
    lang={lang} hidePath disabled={!canWrite || pending} />;
  const tabs = kind === "products"
    ? [
        { key: "information", label: pick(lang, "المعلومات", "Information") },
        { key: "image", label: pick(lang, "الصورة", "Image") },
        { key: "packaging", label: pick(lang, "العبوات", "Packaging") },
        { key: "classification", label: pick(lang, "التصنيف", "Classification") },
      ] as const
    : [
        { key: "information", label: pick(lang, "المعلومات", "Information") },
        { key: "ingredients", label: pick(lang, "المكونات", "Ingredients") },
        { key: "preparation", label: pick(lang, "التحضير", "Preparation") },
        { key: "related", label: pick(lang, "الصورة والمنتجات المرتبطة", "Image and related products") },
      ] as const;

  return <div className="cms-editor">
    <AppLink className="text-link cms-back" go={go} href={back}>{pick(lang, "العودة إلى القائمة", "Back to list")}</AppLink>
    <header className="workspace-page-heading cms-editor-heading">
      <h1>{title}</h1>
      <div className="cms-inline-actions">
        <span className="cms-state-pill">{state}</span>
        {canPublish && current && kind !== "pages" &&
          <button type="button" className="text-link" disabled={workflowDisabled} onClick={() => setConfirm("archive")}>
            {pick(lang, "أرشفة", "Archive")}
          </button>}
      </div>
    </header>
    {!canWrite && !current?.archived && <p role="status">
      {pick(lang, "يمكنك مشاهدة السجل. الكتابة غير متاحة لحسابك حاليًا.", "You can view this item. Editing is currently unavailable for your account.")}
    </p>}
    {(stale || conflict) && <div role="alert" className="cms-message">
      <p>{pick(lang, "حُفظت نسخة أحدث. قارنها بمدخلاتك قبل الحفظ.", "A newer version was saved. Compare it with your changes before saving.")}</p>
      <button type="button" className="button button-secondary" onClick={async () => {
        const latest = await refresh();
        if (latest.data && !latest.error) { setComparison(latest.data); setError(""); }
        else setError(editorialFailure(latest.error, lang));
      }}>{pick(lang, "مقارنة النسخ", "Compare revisions")}</button>
    </div>}
    {error && <p role="alert" className="cms-message">{error}</p>}
    {!!issues.length && <div className="error-summary" role="alert">
      <strong>{pick(lang, "راجع الحقول المحددة.", "Check the highlighted fields.")}</strong>
      <ul>{issues.map((issue) => <li key={issue.field}>
        <button type="button" className="text-link" onClick={() => goToIssue(issue)}>{issue.message}</button>
      </li>)}</ul>
    </div>}
    <form className="workspace-form editorial-form cms-editor-form" ref={form} noValidate
      onSubmit={(event) => { event.preventDefault(); void act("save"); }}>
      <fieldset disabled={pending || !canWrite}>
        {kind === "products" || kind === "recipes" ? (
          <EditorTabs<EditorSection> tabs={[...tabs]} value={section} select={setSection} lang={lang}
            label={pick(lang, "أقسام التحرير", "Editor sections")}>
            {kind === "products" ? <ProductEditorFields body={body} set={set} lang={lang} locale={locale}
              setLocale={setLocale} section={section as ProductSection} savedPackages={JSON.parse(saved).packages.map((p: { id: string }) => p.id)}
              brands={brands} image={image} errors={errors} />
              : <RecipeEditorFields key={fieldsKey} body={body} set={set} lang={lang} locale={locale}
                setLocale={setLocale} section={section as RecipeSection} image={image} errors={errors} />}
          </EditorTabs>
        ) : kind === "categories" || kind === "uses" ? (
          <div className="cms-compact-grid">
            <TextField label={pick(lang, "الاسم بالعربية — مطلوب للنشر", "Arabic name — required for publication")}
              dir="rtl" lang="ar" value={body.ar} maxLength={100} error={errors.ar} data-cms-field="ar"
              onChange={(event) => set("ar", event.target.value)} />
            <TextField label={pick(lang, "الاسم بالإنجليزية — مطلوب للنشر", "English name — required for publication")}
              dir="ltr" lang="en" value={body.en} maxLength={100} error={errors.en} data-cms-field="en"
              onChange={(event) => set("en", event.target.value)} />
          </div>
        ) : <BodyFields body={body} set={set} lang={lang} />}
        <details className="cms-advanced">
          <summary>{pick(lang, "إعدادات متقدمة", "Advanced settings")}</summary>
          <div className="cms-compact-grid">
            <TextField label={pick(lang, "المعرّف", "ID")} dir="ltr" value={body.id} readOnly />
            <TextField label={pick(lang, "الرابط", "URL slug")} dir="ltr" value={body.slug} readOnly />
            {kind === "products" && <>
              <TextField label={pick(lang, "ترتيب العرض", "Display order")} type="number" min="0" max="1000000"
                data-cms-field="referenceOrder" error={errors.referenceOrder} value={body.referenceOrder}
                onChange={(e) => set("referenceOrder", e.target.valueAsNumber)} />
              <TextField label={pick(lang, "موضع المنتج المميز", "Featured position")} type="number" min="0" max="3"
                data-cms-field="featuredOrder" error={errors.featuredOrder} value={body.featuredOrder ?? ""}
                onChange={(e) => set("featuredOrder", e.target.value ? e.target.valueAsNumber : null)} />
              <label className="check-option"><input type="checkbox" checked={body.ingredientsApproved}
                onChange={(e) => set("ingredientsApproved", e.target.checked)} />
                {pick(lang, "المكونات مؤكدة باللغتين", "Ingredients confirmed in both languages")}</label>
            </>}
          </div>
          {current && <p>{pick(lang, "نسخة المسودة", "Draft revision")} <bdi>{current.draft.number}</bdi>
            {" · "}{pick(lang, "النسخة المنشورة", "Published revision")} <bdi>{current.published?.number ?? "—"}</bdi></p>}
        </details>
      </fieldset>
      <div className="cms-action-bar">
        <div className="cms-inline-actions">
          {canWrite && <button type="submit" className="button button-primary" disabled={pending || stale || conflict || (!isNew && !dirty)}>
            {pending ? pick(lang, "جارٍ الحفظ…", "Saving…") : pick(lang, "حفظ التغييرات", "Save changes")}
          </button>}
          <button type="button" className="button button-secondary" onClick={() => setPreview(true)}>{pick(lang, "معاينة", "Preview")}</button>
          {canWrite && needsReview && <button type="button" className="button button-secondary" disabled={workflowDisabled}
            onClick={() => void act("review")}>
            {pick(lang, "إرسال للمراجعة", "Submit for review")}
          </button>}
          {canPublish && readyToPublish && <button type="button" className="button button-primary" disabled={workflowDisabled}
            onClick={() => { setApprove(false); setLegal(false); setConfirm("publish"); }}>
            {publishLabel}
          </button>}
        </div>
        {canWrite && <small role="status">
          {notice || (dirty ? pick(lang, "تغييرات غير محفوظة", "Unsaved changes")
            : pick(lang, "الحفظ للمسودة فقط.", "Saves to draft."))}
        </small>}
        {publicationHint && <small>{publicationHint}</small>}
      </div>
    </form>
    {canPublish && current?.publishedId && (
      <button type="button" className="text-link cms-unpublish" disabled={workflowDisabled} onClick={() => setConfirm("unpublish")}>
        {pick(lang, "إلغاء النشر", "Unpublish")}
      </button>
    )}
    {canPublish && kind === "pages" && current && (
      <button type="button" className="text-link" disabled={workflowDisabled} onClick={() => setConfirm("archive")}>
        {pick(lang, "أرشفة", "Archive")}
      </button>
    )}
    {preview && <Modal title={pick(lang, "معاينة المسودة الحالية", "Current draft preview")}
      lang={lang} onClose={() => setPreview(false)}><DraftPreview body={body} lang={kind === "products" || kind === "recipes" ? locale : lang} /></Modal>}
    {comparison && <Modal title={pick(lang, "مقارنة النسخ", "Compare revisions")}
      lang={lang} onClose={() => setComparison(undefined)}>
      <div className="cms-compact-grid">
        <div><h3>{pick(lang, "مدخلاتي", "My changes")}</h3><DraftPreview body={body} lang={locale} /></div>
        <div><h3>{pick(lang, "نسخة الخادم", "Server version")}</h3><DraftPreview body={comparison.draft.body} lang={locale} /></div>
      </div>
      <div className="cms-inline-actions">
        <button type="button" className="button button-secondary" onClick={() => {
          setVersion(comparison.version); setSaved(JSON.stringify(comparison.draft.body));
          setConflict(false); setComparison(undefined);
        }}>{pick(lang, "الاحتفاظ بمدخلاتي", "Keep my changes")}</button>
        <button type="button" className="button button-secondary" onClick={() => {
          setBody(structuredClone(comparison.draft.body)); setSaved(JSON.stringify(comparison.draft.body));
          setVersion(comparison.version); setIssues([]); setConflict(false); setComparison(undefined); resetFields((key) => key + 1);
        }}>{pick(lang, "استخدام نسخة الخادم", "Use server version")}</button>
      </div>
    </Modal>}
    {confirm === "archive" && canPublish && current &&
      <ArchiveDialog kind={kind} id={id} version={version} name={name(current.draft.body)}
        published={!!current.publishedId} lang={lang} close={() => setConfirm(undefined)} onArchived={() => {
          setConfirm(undefined); go(back);
        }} />}
    {(confirm === "publish" || confirm === "unpublish") && canPublish && <Modal
      title={confirm === "publish" ? publishLabel : pick(lang, "تأكيد إلغاء النشر", "Confirm unpublish")}
      lang={lang} onClose={() => setConfirm(undefined)}>
      <p>{confirm === "publish"
        ? pick(lang, `ستنشر المسودة المحفوظة لـ«${name(body)}» على الموقع.`, `Publish the saved draft of “${name(body)}” to the website.`)
        : pick(lang, `سيختفي «${name(body)}» من الموقع مع حفظ المسودة.`, `Hide “${name(body)}” from the website and keep its draft.`)}</p>
      {confirm === "publish" && <>
        <label className="check-option"><input type="checkbox" checked={approve} onChange={(e) => setApprove(e.target.checked)} />
          {pick(lang, "اعتماد الشركة للنشر الإنتاجي باللغتين (اختياري)", "Company approval for production in both languages (optional)")}
        </label>
        {kind === "pages" && id === "privacy" && <label className="check-option">
          <input type="checkbox" checked={legal} onChange={(e) => setLegal(e.target.checked)} />
          {pick(lang, "اكتملت المراجعة القانونية.", "Legal review is complete.")}
        </label>}
      </>}
      <div className="cms-inline-actions">
        <button type="button" className="button button-primary" onClick={() => void act(confirm)} disabled={workflowDisabled}>
          {confirm === "publish" ? pick(lang, "تأكيد النشر", "Confirm publication") : pick(lang, "إلغاء النشر", "Unpublish")}
        </button>
        <button type="button" className="button button-secondary" onClick={() => setConfirm(undefined)}>{pick(lang, "إلغاء", "Cancel")}</button>
      </div>
    </Modal>}
  </div>;
}

function BodyFields({ body: b, set, lang }: {
  body: Body; set: (key: string, value: any) => void; lang: Lang;
}) {
  return (
    <>
      {Object.entries(b.texts).map(([key, pair]: [string, any]) => (
        <div className="form-grid cms-row" key={key}>
          {(["ar", "en"] as const).map((l) => (
            <TextAreaField
              key={l}
              label={`${pick(lang, "نص عربي", "Arabic text")} / ${l === "ar" ? "العربية" : "English"} — ${String(pair[lang]).slice(0, 70)}`}
              value={pair[l]}
              maxLength={6000}
              onChange={(e) =>
                set("texts", { ...b.texts, [key]: { ...pair, [l]: e.target.value } })
              }
            />
          ))}
        </div>
      ))}
      {Object.entries(b.links).map(([k, v]) => (
        <TextField
          key={k}
          label={pick(lang, "رابط أو قناة تواصل", "Link or contact channel") + ` — ${k}`}
          value={v as string}
          onChange={(e) => set("links", { ...b.links, [k]: e.target.value })}
        />
      ))}
      {Object.entries(b.images).map(([k, v]) => (
        <ImageField
          key={k}
          label={k}
          value={v as string}
          set={(v) => set("images", { ...b.images, [k]: v })}
          lang={lang}
        />
      ))}
      {b.rows.map((row: string[], n: number) => (
        <div className="cms-row" key={n}>
          {row.map((value, index) => (
            <TextAreaField
              key={index}
              label={`${pick(lang, "حقل القسم المرتب", "Ordered section field")} ${n + 1}.${index + 1}`}
              value={value}
              onChange={(e) =>
                set(
                  "rows",
                  b.rows.map((r: any, i: number) =>
                    i === n ? r.map((v: any, j: number) => (j === index ? e.target.value : v)) : r,
                  ),
                )
              }
            />
          ))}
        </div>
      ))}
      {!!b.featuredProductIds.length && (
        <StringList
          label={pick(
            lang,
            "المنتجات الأربعة في الرئيسية بالترتيب",
            "Four homepage products, in order",
          )}
          value={b.featuredProductIds}
          set={(v) => set("featuredProductIds", v)}
          lang={lang}
        />
      )}
    </>
  );
}
function StringList({
  label,
  value,
  set,
  lang,
  multiline = false,
}: {
  label: string;
  value: string[];
  set: (v: string[]) => void;
  lang: Lang;
  multiline?: boolean;
}) {
  return (
    <fieldset className="cms-list">
      <legend>{label}</legend>
      {value.map((v, n) => {
        const Field = multiline ? TextAreaField : TextField;
        return (
          <div className="cms-list-row" key={n}>
            <Field
              label={`${label} ${n + 1}`}
              value={v}
              onChange={(e: any) => set(value.map((x, i) => (i === n ? e.target.value : x)))}
            />
            <button
              type="button"
              aria-label={pick(lang, "إزالة", "Remove") + ` ${n + 1}`}
              onClick={() => set(value.filter((_, i) => i !== n))}
            >
              ×
            </button>
            <button
              type="button"
              disabled={!n}
              aria-label={pick(lang, "نقل لأعلى", "Move up") + ` ${n + 1}`}
              onClick={() => {
                const a = [...value];
                [a[n - 1], a[n]] = [a[n], a[n - 1]];
                set(a);
              }}
            >
              ↑
            </button>
          </div>
        );
      })}
      <button type="button" className="text-link" onClick={() => set([...value, ""])}>
        {pick(lang, "إضافة بند", "Add item")}
      </button>
    </fieldset>
  );
}
function DraftPreview({ body, lang }: { body: Body; lang: Lang }) {
  if ("nameAr" in body)
    return (
      <section className="draft-preview">
        <h2>
          {body[lang === "ar" ? "nameAr" : "nameEn"] ||
            pick(lang, "الاسم غير متاح", "Name unavailable")}
        </h2>
        <ProductPicture value={body.image} lang={lang} />
        <p className="cms-plain">{body[lang === "ar" ? "descriptionAr" : "descriptionEn"]}</p>
        {body.ingredientsApproved && (
          <p className="cms-plain">{body[lang === "ar" ? "ingredientsAr" : "ingredientsEn"]}</p>
        )}
        <h3>{pick(lang, "العبوات والأحجام", "Packaging and sizes")}</h3>
        <ul>
          {body.packages.map((p: any) => (
            <li key={p.id}>
              {p[lang === "ar" ? "sizeAr" : "sizeEn"] ||
                pick(lang, "الحجم غير متاح", "Size unavailable")}
              {p.packagingPublished &&
                ` — ${p[lang === "ar" ? "packagingAr" : "packagingEn"] || ""}`}
              {!p.published && ` (${pick(lang, "غير مفعّل للعرض", "Not enabled for display")})`}
            </li>
          ))}
        </ul>
      </section>
    );
  if ("titleAr" in body) {
    const suffix = lang === "ar" ? "Ar" : "En";
    return <section className="draft-preview">
      <h2>{body[`title${suffix}`] || pick(lang, "عنوان غير متاح", "Title unavailable")}</h2>
      <RecipeImagePreview image={body.image} title={body[`title${suffix}`]} lang={lang} />
      <p className="cms-plain">{body[`description${suffix}`]}</p>
      <h3>{pick(lang, "المكونات", "Ingredients")}</h3>
      <ul>{body.ingredients.map((ingredient: Body, index: number) =>
        <li key={index}>{[ingredient.amount, ingredient[`unit${suffix}`], ingredient[`name${suffix}`]]
          .filter((value) => value != null && value !== "").join(" ")}</li>)}</ul>
      <h3>{pick(lang, "التحضير", "Preparation")}</h3>
      <ol>{body[`steps${suffix}`].map((step: string, index: number) =>
        <li key={index} className="cms-plain">{step}</li>)}</ol>
    </section>;
  }
  if ("ar" in body && "en" in body)
    return <div className="cms-compact-grid"><p lang="ar" dir="rtl">{body.ar}</p>
      <p lang="en" dir="ltr">{body.en}</p></div>;
  const render = (v: any, key: string): any =>
    v == null ? null : Array.isArray(v) ? (
      <ol>
        {v.map((x, n) => (
          <li key={n}>{render(x, `${key}-${n}`)}</li>
        ))}
      </ol>
    ) : typeof v === "object" ? (
      <dl>
        {Object.entries(v).map(([k, x]) => (
          <div key={k}>
            <dt>
              <bdi>{k}</bdi>
            </dt>
            <dd>{render(x, k)}</dd>
          </div>
        ))}
      </dl>
    ) : typeof v === "string" && /^\/(assets\/|api\/v1\/media\/)/.test(v) ? (
      <img
        crossOrigin="use-credentials"
        className="cms-media-preview"
        src={draftImagePreview(v)}
        alt={pick(lang, "معاينة صورة المسودة", "Draft image preview")}
      />
    ) : (
      <p className="cms-plain">{String(v)}</p>
    );
  return (
    <section className="draft-preview">
      <h2>
        {body[lang === "ar" ? "nameAr" : "nameEn"] ||
          body[lang === "ar" ? "titleAr" : "titleEn"] ||
          body[lang] ||
          body.id}
      </h2>
      {render(body, "root")}
    </section>
  );
}
export function ImageField({
  value,
  set,
  lang,
  label: caption,
  hidePath = false,
  disabled = false,
}: {
  value: string | null;
  set: (v: string) => void;
  lang: Lang;
  label?: string;
  hidePath?: boolean;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const chooseButton = useRef<HTMLButtonElement>(null);
  return (
    <div className="cms-image-field">
      {!hidePath && (
        <p>
          {caption || pick(lang, "الصورة", "Image")}:{" "}
          <bdi>{value || pick(lang, "لا توجد صورة", "No image")}</bdi>
        </p>
      )}
      <div className="page-actions">
        <button
          type="button"
          ref={chooseButton}
          className="button button-secondary"
          disabled={disabled}
          onClick={() => setOpen(true)}
        >
          {hidePath && value
            ? pick(lang, "استبدال الصورة", "Replace image")
            : pick(lang, "رفع أو اختيار صورة", "Upload or choose image")}
        </button>
        {value && (
          <button
            type="button"
            className="text-link"
            disabled={disabled}
            onClick={() => {
              set("");
              requestAnimationFrame(() => chooseButton.current?.focus());
            }}
          >
            {pick(lang, "إزالة الصورة من المسودة", "Remove draft image")}
          </button>
        )}
      </div>
      {open && !disabled && (
        <Modal
          title={pick(lang, "اختيار صورة مسجلة", "Select registered image")}
          lang={lang}
          onClose={() => setOpen(false)}
        >
          <MediaLibrary
            lang={lang}
            select={(m) => {
              set(m.url);
              setOpen(false);
            }}
          />
        </Modal>
      )}
    </div>
  );
}
function MediaLibrary({ lang, select }: { lang: Lang; select?: (m: Media) => void }) {
  const [page, setPage] = useState(1),
    [q, setQ] = useState(""),
    [selected, setSelected] = useState<Media | null>(null),
    [altAr, setAltAr] = useState(""),
    [altEn, setAltEn] = useState(""),
    [file, setFile] = useState<File | null>(null),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const query = useMedia({ q, page, pageSize: 12, status: "" }),
    meta = useEditorialMetadata(),
    mutation = useEditorialMutation<Media>();
  const upload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setError("");
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error();
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const uploaded = await mutation.mutateAsync({
        kind: "media",
        path: "/media/upload",
        body: { key: crypto.randomUUID(), filename: file.name, data, altAr, altEn },
      });
      if (select) {
        select(uploaded);
        return;
      }
      setNotice(
        pick(
          lang,
          "حُفظت الصورة في التخزين المحلي الدائم.",
          "Image saved in persistent local storage.",
        ),
      );
      setFile(null);
      setPage(1);
    } catch (e) {
      setError(editorialFailure(e, lang));
    }
  };
  return (
    <>
      {(select ? meta.data?.permissions.canWrite : true) && (
        <details className="cms-advanced" open={!select || undefined}>
          <summary>{pick(lang, "رفع صورة", "Upload image")}</summary>
          <form className="workspace-form" onSubmit={upload}>
          <h2>{pick(lang, "رفع صورة فعلية", "Upload image")}</h2>
          <p>
            {pick(
              lang,
              "PNG أو JPEG أو WebP، حتى 5 ميغابايت و6000 بكسل لكل بُعد و24 مليون بكسل؛ لا SVG أو صور متحركة.",
              "PNG, JPEG or WebP, up to 5 MiB, 6000 pixels per side and 24 megapixels; no SVG or animation.",
            )}
          </p>
          <label className="form-field">
            <span>{pick(lang, "ملف الصورة", "Image file")}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={!meta.data?.permissions.canWrite || mutation.isPending}
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
          <div className="form-grid">
            <TextField
              label={pick(lang, "النص البديل بالعربية", "Arabic alt text")}
              value={altAr}
              required
              maxLength={300}
              onChange={(e) => setAltAr(e.target.value)}
            />
            <TextField
              label={pick(lang, "النص البديل بالإنجليزية", "English alt text")}
              value={altEn}
              required
              maxLength={300}
              onChange={(e) => setAltEn(e.target.value)}
            />
          </div>
          <button
            className="button button-primary"
            disabled={!file || !meta.data?.permissions.canWrite || mutation.isPending}
          >
            {pick(lang, "رفع الصورة", "Upload image")}
          </button>
          </form>
        </details>
      )}
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      <TextField
        label={pick(lang, "بحث الوسائط", "Search media")}
        value={q}
        maxLength={100}
        onChange={(e) => {
          setQ(e.target.value);
          setPage(1);
        }}
      />
      {query.isPending ? (
        <p role="status">{pick(lang, "جارٍ التحميل…", "Loading…")}</p>
      ) : query.error ? (
        <p role="alert">{editorialFailure(query.error, lang)}</p>
      ) : (
        query.data && (
          <>
            <div className="cms-media-grid">
              {query.data.items.map((m) => (
                <article key={m.id}>
                  <img
                    crossOrigin="use-credentials"
                    src={mediaPreview(m)}
                    alt={lang === "ar" ? m.altAr : m.altEn}
                    loading="lazy"
                  />
                  <p>
                    {(lang === "ar" ? m.altAr : m.altEn) ||
                      pick(lang, "النص البديل ناقص", "Alt text missing")}
                  </p>
                  {!select && <bdi>{m.id}</bdi>}
                  <div className="page-actions">
                    {select ? (
                      <button
                        type="button"
                        className="button button-secondary"
                        disabled={m.archived}
                        onClick={() => select(m)}
                      >
                        {pick(lang, "اختيار الصورة", "Select image")}
                      </button>
                    ) : (
                      <button className="button button-secondary" onClick={() => setSelected(m)}>
                        {pick(lang, "الخصائص والاستخدام", "Properties and usage")}
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
            {!query.data.items.length && (
              <p>{pick(lang, "لا توجد وسائط تطابق البحث.", "No media match this search.")}</p>
            )}
            <RecordPager info={query.data} lang={lang} onPage={setPage} />
          </>
        )
      )}
      {selected && (
        <Modal
          title={pick(lang, "خصائص الوسيط واستخدامه", "Media properties and usage")}
          lang={lang}
          onClose={() => setSelected(null)}
        >
          <MediaProperties
            key={selected.id}
            media={selected}
            lang={lang}
            close={() => setSelected(null)}
          />
        </Modal>
      )}
    </>
  );
}
function MediaProperties({ media, lang, close }: { media: Media; lang: Lang; close: () => void }) {
  const [ar, setAr] = useState(media.altAr),
    [en, setEn] = useState(media.altEn),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState("");
  const usage = useMediaUsage(media.id),
    mutation = useEditorialMutation<any>(),
    meta = useEditorialMetadata();
  const action = async (a: string) => {
    try {
      await mutation.mutateAsync({
        kind: "media",
        path: `/media/${media.id}/actions`,
        body: {
          key: crypto.randomUUID(),
          version: media.version,
          action: a,
          ...(a === "save" ? { altAr: ar, altEn: en } : {}),
        },
      });
      close();
    } catch (e) {
      setError(editorialFailure(e, lang));
      setConfirm("");
    }
  };
  return (
    <>
      <img
        crossOrigin="use-credentials"
        className="cms-media-preview"
        src={mediaPreview(media)}
        alt={lang === "ar" ? ar : en}
      />
      <TextField
        label={pick(lang, "النص البديل بالعربية", "Arabic alt text")}
        value={ar}
        onChange={(e) => setAr(e.target.value)}
      />
      <TextField
        label={pick(lang, "النص البديل بالإنجليزية", "English alt text")}
        value={en}
        onChange={(e) => setEn(e.target.value)}
      />
      {error && <p role="alert">{error}</p>}
      <p>
        {pick(lang, "عدد المراجع في النسخ المحتفظ بها", "References in retained revisions")}:{" "}
        {usage.data?.total ?? "…"}
      </p>
      {usage.data?.items.map((i) => (
        <p key={i.revisionId}>
          <bdi>{i.documentKey}</bdi>
        </p>
      ))}
      <div className="page-actions">
        <button
          className="button button-primary"
          disabled={mutation.isPending || !meta.data?.permissions.canWrite}
          onClick={() => action("save")}
        >
          {pick(lang, "حفظ النص البديل", "Save alt text")}
        </button>
        <button
          className="button button-secondary"
          disabled={mutation.isPending || !meta.data?.permissions.canWrite || !!usage.data?.total}
          onClick={() => setConfirm("archive")}
        >
          {pick(lang, "أرشفة", "Archive")}
        </button>
        {media.source === "upload" && (
          <button
            className="button button-secondary"
            disabled={mutation.isPending || !meta.data?.permissions.canWrite || !!usage.data?.total}
            onClick={() => setConfirm("delete")}
          >
            {pick(lang, "حذف الملف غير المستخدم", "Delete unused file")}
          </button>
        )}
      </div>
      {confirm && (
        <div role="alert">
          <p>
            {pick(
              lang,
              "تأكيد الإجراء على هذا الملف غير المستخدم؟",
              "Confirm this action on this unused file?",
            )}
          </p>
          <button className="button button-primary" onClick={() => action(confirm)}>
            {pick(lang, "تأكيد الإجراء", "Confirm action")}
          </button>
          <button className="button button-secondary" onClick={() => setConfirm("")}>
            {pick(lang, "إلغاء", "Cancel")}
          </button>
        </div>
      )}
    </>
  );
}
