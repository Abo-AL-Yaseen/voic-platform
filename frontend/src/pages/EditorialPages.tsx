import { localeSuffix, localeCodes, locales } from "../locale";
import { translate } from "../translations";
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
const names: Record<string, [string, string, string]> = {
  products: ["المنتجات", "Products", "Produkte"],
  categories: ["الفئات", "Categories", "Kategorien"],
  uses: ["الاستخدامات", "Uses", "Verwendung"],
  recipes: ["الوصفات", "Recipes", "Rezepte"],
  pages: ["محتوى الصفحات", "Page content", "Seiteninhalte"],
  media: ["الوسائط", "Media", "Medien"],
};
const label = (kind: string, lang: Lang) => names[kind]?.[lang === "ar" ? 0 : lang === "de" ? 2 : 1] || kind;
const route = (kind: string) => (kind === "pages" ? "content" : kind);
const singular = {
  products: ["منتج", "product"], recipes: ["وصفة", "recipe"],
  categories: ["فئة", "category"], uses: ["استخدام", "use"], pages: ["صفحة", "page"],
};
const addLabels = {
  products: ["إضافة منتج", "Add product", "Produkt hinzufügen"], recipes: ["إضافة وصفة", "Add recipe", "Rezept hinzufügen"],
  categories: ["إضافة فئة", "Add category", "Kategorie hinzufügen"], uses: ["إضافة استخدام", "Add use", "Verwendungszweck hinzufügen"],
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
      <h1>{translate(lang, "editorial-pages:contentManagement")}</h1>
      <p>
        {translate(lang, "editorial-pages:draftsReviewAndAdministratorPublicationTheGeneralStaff")}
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
          {translate(lang, "editorial-pages:logOut")}
        </button>
        <AppLink go={go} href={withLang("/staff", lang)}>
          {translate(lang, "editorial-pages:staffDashboard")}
        </AppLink>
      </div>
      {!id && !unavailable && (
        <header className="workspace-page-heading cms-editor-heading">
          <h1>{label(kind, lang)}</h1>
        </header>
      )}
      {unavailable ? (
        <section className="cms-message">
          <h1>{translate(lang, "editorial-pages:pageNotFound")}</h1>
          <AppLink className="text-link" go={go} href={withLang(listPath, lang)}>
            {translate(lang, "editorial-pages:backToList")}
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
            {addLabels[kind][lang === "ar" ? 0 : lang === "de" ? 2 : 1]}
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
          {translate(lang, "editorial-pages:refresh")}
        </button>
      </div>
      {metadata.error && <p role="alert">{editorialFailure(metadata.error, lang)}{" "}
        <button type="button" className="text-link" onClick={() => void metadata.refetch()}>
          {translate(lang, "editorial-pages:retry")}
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
          label={translate(lang, "editorial-pages:searchByName")}
          value={searchText}
          maxLength={100}
          onChange={(e) => setSearchText(e.target.value)}
        />
        <SelectField
          label={translate(lang, "editorial-pages:editorialState")}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          {[
            ["", "الكل", "All", "Alle"],
            ["draft", "مسودة", "Draft", "Entwurf"],
            ["review", "بانتظار المراجعة", "In review", "In Prüfung"],
            ["published", "منشور", "Published", "Veröffentlicht"],
            ["archived", "مؤرشف", "Archived", "Archiviert"],
          ].map(([v, ar, en, de]) => (
            <option key={v} value={v}>
              {{ ar, en, de }[lang]}
            </option>
          ))}
        </SelectField>
        {products ? (
          <div className="staff-product-actions">
            <button type="submit" className="button button-secondary">
              {translate(lang, "editorial-pages:apply")}
            </button>
          </div>
        ) : (
          <button type="submit" className="button button-secondary">
            {translate(lang, "editorial-pages:apply")}
          </button>
        )}
      </form>
      {products && (
        <>
          <p className="staff-list-progress" role="status">
            {q.isFetching ? translate(lang, "editorial-pages:loadingProducts") : ""}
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
            <p role="status">{translate(lang, "editorial-pages:loading")}</p>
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
              {translate(lang, "editorial-pages:retry")}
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
                  <>{translate(lang, "editorial-pages:results")} <bdi>{new Intl.NumberFormat(lang).format(q.data.total)}</bdi></>
                ) : (
                  <><bdi>{q.data.total}</bdi> {q.data.total === 1 ? singular[kind][1] : label(kind, lang).toLowerCase()}</>
                )}
              </p>
              {!q.data.items.length ? (
                <div className="cms-empty">
                  <p>{filters.q || filters.status
                    ? translate(lang, "editorial-pages:noMatchesTryAnotherNameOrClearThe")
                    : translate(lang, "editorial-pages:thereAreNoItemsYet")}</p>
                  {(filters.q || filters.status) && <button type="button" className="text-link" onClick={() => go(withLang(`/staff/${route(kind)}`, lang))}>
                    {translate(lang, "editorial-pages:clearFilters")}
                  </button>}
                </div>
              ) : (
                <div
                  className="responsive-table"
                  role={products ? "region" : undefined}
                  tabIndex={products ? 0 : undefined}
                  aria-label={products ? translate(lang, "editorial-pages:productList") : undefined}
                >
                  <table className="data-table cms-management-table">
                    <thead>
                      <tr>
                        {[
                          translate(lang, "editorial-pages:name"),
                          translate(lang, "editorial-pages:state"),
                          translate(lang, "editorial-pages:actions"),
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
                          (kind === "pages" ? i.id : translate(lang, "editorial-pages:untitledDraft"));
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
                              ? translate(lang, "editorial-pages:archived")
                              : i.review
                                ? translate(lang, "editorial-pages:inReview")
                                : i.published
                                  ? i.changed ? translate(lang, "editorial-pages:publishedDraftChanges") : translate(lang, "editorial-pages:published")
                                  : translate(lang, "editorial-pages:draft")}</span>
                          </td>
                          <td>
                            <div className="cms-inline-actions">
                              <AppLink go={go} href={href} className="text-link">
                                {permissions?.canWrite && !i.archived ? translate(lang, "editorial-pages:edit") : translate(lang, "editorial-pages:view")}
                              </AppLink>
                              {kind !== "pages" && permissions?.canWrite && permissions.canPublish && !i.archived &&
                                <button type="button" className="text-link" onClick={() => setArchive(i)}>
                                  {translate(lang, "editorial-pages:archive")}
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
        name={savedName(archive, lang) || savedName(archive, lang === "ar" ? "en" : "ar") || translate(lang, "editorial-pages:untitledDraft")}
        close={() => setArchive(undefined)} onArchived={() => {
          setArchive(undefined);
          setArchivedNotice(translate(lang, "editorial-pages:itemArchivedItsRevisionHistoryIsRetained"));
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
    return <p role="status">{translate(lang, "editorial-pages:loading")}</p>;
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
          {translate(lang, "editorial-pages:retry")}
        </button>
      </div>
    );
  return (
    <>
      {retainInput && (meta.error || q.error) && (
        <div role="alert">
          <p>
            {editorialFailure(meta.error || q.error, lang)}{" "}
            {translate(lang, "editorial-pages:yourInputIsRetainedEditorDataCouldNot")}
          </p>
          <button
            type="button"
            className="text-link"
            onClick={() => {
              void q.refetch();
              void meta.refetch();
            }}
          >
            {translate(lang, "editorial-pages:retry")}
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
        ? translate(lang, "editorial-pages:thisItemChangedCloseTheDialogRefreshAnd")
        : editorialFailure(e, lang));
    } finally {
      pending.current = false;
    }
  };
  const dismiss = () => { if (!pending.current) close(); };
  return <Modal title={translate(lang, "editorial-pages:archive2", { name: name })} lang={lang} onClose={dismiss}>
    <p>{published
      ? translate(lang, "editorial-pages:archivingHidesThisItemFromTheWebsiteImmediately")
      : translate(lang, "editorial-pages:theDraftMovesToArchivedItsDataRevisions")}</p>
    {error && <p role="alert">{error}</p>}
    <div className="cms-inline-actions">
      <button type="button" className="button button-primary" disabled={mutation.isPending || changed} onClick={() => void confirmArchive()}>
        {mutation.isPending ? translate(lang, "editorial-pages:archiving") : translate(lang, "editorial-pages:confirmArchive")}
      </button>
      <button type="button" className="button button-secondary" disabled={mutation.isPending} onClick={dismiss}>
        {translate(lang, "editorial-pages:cancel")}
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
    const key = localeSuffix[lang];
    const alternate = lang === "ar" ? "En" : "Ar";
    return (value[`name${key}`] || value[`title${key}`] || value[lang] ||
      value[`name${alternate}`] || value[`title${alternate}`] || value[lang === "ar" ? "en" : "ar"] ||
      (kind === "pages" ? value.id : translate(lang, "editorial-pages:untitledDraft"))) as string;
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
      setNotice(action === "publish" ? translate(lang, "editorial-pages:published2")
        : action === "review" ? translate(lang, "editorial-pages:draftSubmittedForReview")
        : action === "unpublish" ? translate(lang, "editorial-pages:unpublished")
        : translate(lang, "editorial-pages:draftSaved"));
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
        setError(translate(lang, "editorial-pages:thatLinkWasInUseANewLink"));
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
    ? translate(lang, "editorial-pages:updatePublishedVersion")
    : translate(lang, "editorial-pages:publish");
  const workflowDisabled = pending || dirty || stale || conflict;
  const publicationHint = !canWrite || stale || conflict || pending ? "" :
    dirty && current ? translate(lang, "editorial-pages:saveChangesBeforeSubmittingTheNewRevisionFor") :
    needsReview ? canPublish
      ? translate(lang, "editorial-pages:submitThisDraftForReviewToEnablePublishing")
      : translate(lang, "editorial-pages:sendTheDraftForAnAdministratorToPublish")
    : readyToPublish && !canPublish
      ? translate(lang, "editorial-pages:anAdministratorCanNowPublishThisDraft")
      : "";
  const state = current?.archived ? translate(lang, "editorial-pages:archived")
    : readyToPublish ? translate(lang, "editorial-pages:inReview")
    : current?.publishedId && current.publishedId === current.draftId ? translate(lang, "editorial-pages:published")
    : translate(lang, "editorial-pages:draft");
  const actionLabel = canWrite ? translate(lang, "editorial-pages:edit") : translate(lang, "editorial-pages:view");
  const title = isNew && kind !== "pages" ? addLabels[kind][lang === "ar" ? 0 : lang === "de" ? 2 : 1]
    : `${actionLabel} ${name(current?.draft.body ?? body)}`;

  const image = <ImageField value={body.image} set={(value) => set("image", value || (kind === "products" ? null : ""))}
    lang={lang} hidePath disabled={!canWrite || pending} />;
  const tabs = kind === "products"
    ? [
        { key: "information", label: translate(lang, "editorial-pages:information") },
        { key: "image", label: translate(lang, "editorial-pages:image") },
        { key: "packaging", label: translate(lang, "editorial-pages:packaging") },
        { key: "classification", label: translate(lang, "editorial-pages:classification") },
      ] as const
    : [
        { key: "information", label: translate(lang, "editorial-pages:information") },
        { key: "ingredients", label: translate(lang, "editorial-pages:ingredients") },
        { key: "preparation", label: translate(lang, "editorial-pages:preparation") },
        { key: "related", label: translate(lang, "editorial-pages:imageAndRelatedProducts") },
      ] as const;

  return <div className="cms-editor">
    <AppLink className="text-link cms-back" go={go} href={back}>{translate(lang, "editorial-pages:backToList")}</AppLink>
    <header className="workspace-page-heading cms-editor-heading">
      <h1>{title}</h1>
      <div className="cms-inline-actions">
        <span className="cms-state-pill">{state}</span>
        {canPublish && current && kind !== "pages" &&
          <button type="button" className="text-link" disabled={workflowDisabled} onClick={() => setConfirm("archive")}>
            {translate(lang, "editorial-pages:archive")}
          </button>}
      </div>
    </header>
    {!canWrite && !current?.archived && <p role="status">
      {translate(lang, "editorial-pages:youCanViewThisItemEditingIsCurrently")}
    </p>}
    {(stale || conflict) && <div role="alert" className="cms-message">
      <p>{translate(lang, "editorial-pages:aNewerVersionWasSavedCompareItWith")}</p>
      <button type="button" className="button button-secondary" onClick={async () => {
        const latest = await refresh();
        if (latest.data && !latest.error) { setComparison(latest.data); setError(""); }
        else setError(editorialFailure(latest.error, lang));
      }}>{translate(lang, "editorial-pages:compareRevisions")}</button>
    </div>}
    {error && <p role="alert" className="cms-message">{error}</p>}
    {!!issues.length && <div className="error-summary" role="alert">
      <strong>{translate(lang, "editorial-pages:checkTheHighlightedFields")}</strong>
      <ul>{issues.map((issue) => <li key={issue.field}>
        <button type="button" className="text-link" onClick={() => goToIssue(issue)}>{issue.message}</button>
      </li>)}</ul>
    </div>}
    <form className="workspace-form editorial-form cms-editor-form" ref={form} noValidate
      onSubmit={(event) => { event.preventDefault(); void act("save"); }}>
      <fieldset disabled={pending || !canWrite}>
        {kind === "products" || kind === "recipes" ? (
          <EditorTabs<EditorSection> tabs={[...tabs]} value={section} select={setSection} lang={lang}
            label={translate(lang, "editorial-pages:editorSections")}>
            {kind === "products" ? <ProductEditorFields body={body} set={set} lang={lang} locale={locale}
              setLocale={setLocale} section={section as ProductSection} savedPackages={JSON.parse(saved).packages.map((p: { id: string }) => p.id)}
              brands={brands} image={image} errors={errors} />
              : <RecipeEditorFields key={fieldsKey} body={body} set={set} lang={lang} locale={locale}
                setLocale={setLocale} section={section as RecipeSection} image={image} errors={errors} />}
          </EditorTabs>
        ) : kind === "categories" || kind === "uses" ? (
          <div className="cms-compact-grid">
            <TextField label={translate(lang, "editorial-pages:arabicNameRequiredForPublication")}
              dir="rtl" lang="ar" value={body.ar} maxLength={100} error={errors.ar} data-cms-field="ar"
              onChange={(event) => set("ar", event.target.value)} />
            <TextField label={translate(lang, "editorial-pages:englishNameRequiredForPublication")}
              dir="ltr" lang="en" value={body.en} maxLength={100} error={errors.en} data-cms-field="en"
              onChange={(event) => set("en", event.target.value)} />
            <TextField label={translate(lang, "editorial-pages:germanName")}
              dir="ltr" lang="de" value={body.de ?? ""} maxLength={100}
              onChange={(event) => set("de", event.target.value)} />
          </div>
        ) : <BodyFields body={body} set={set} lang={lang} />}
        <details className="cms-advanced">
          <summary>{translate(lang, "editorial-pages:advancedSettings")}</summary>
          <div className="cms-compact-grid">
            <TextField label={translate(lang, "editorial-pages:id")} dir="ltr" value={body.id} readOnly />
            <TextField label={translate(lang, "editorial-pages:urlSlug")} dir="ltr" value={body.slug} readOnly />
            {kind === "products" && <>
              <TextField label={translate(lang, "editorial-pages:displayOrder")} type="number" min="0" max="1000000"
                data-cms-field="referenceOrder" error={errors.referenceOrder} value={body.referenceOrder}
                onChange={(e) => set("referenceOrder", e.target.valueAsNumber)} />
              <TextField label={translate(lang, "editorial-pages:featuredPosition")} type="number" min="0" max="3"
                data-cms-field="featuredOrder" error={errors.featuredOrder} value={body.featuredOrder ?? ""}
                onChange={(e) => set("featuredOrder", e.target.value ? e.target.valueAsNumber : null)} />
              <label className="check-option"><input type="checkbox" checked={body.ingredientsApproved}
                onChange={(e) => set("ingredientsApproved", e.target.checked)} />
                {translate(lang, "editorial-pages:ingredientsConfirmedInBothLanguages")}</label>
            </>}
          </div>
          {current && <p>{translate(lang, "editorial-pages:draftRevision")} <bdi>{current.draft.number}</bdi>
            {" · "}{translate(lang, "editorial-pages:publishedRevision")} <bdi>{current.published?.number ?? "—"}</bdi></p>}
        </details>
      </fieldset>
      <div className="cms-action-bar">
        <div className="cms-inline-actions">
          {canWrite && <button type="submit" className="button button-primary" disabled={pending || stale || conflict || (!isNew && !dirty)}>
            {pending ? translate(lang, "editorial-pages:saving") : translate(lang, "editorial-pages:saveChanges")}
          </button>}
          <button type="button" className="button button-secondary" onClick={() => setPreview(true)}>{translate(lang, "editorial-pages:preview")}</button>
          {canWrite && needsReview && <button type="button" className="button button-secondary" disabled={workflowDisabled}
            onClick={() => void act("review")}>
            {translate(lang, "editorial-pages:submitForReview")}
          </button>}
          {canPublish && readyToPublish && <button type="button" className="button button-primary" disabled={workflowDisabled}
            onClick={() => { setApprove(false); setLegal(false); setConfirm("publish"); }}>
            {publishLabel}
          </button>}
        </div>
        {canWrite && <small role="status">
          {notice || (dirty ? translate(lang, "editorial-pages:unsavedChanges")
            : translate(lang, "editorial-pages:savesToDraft"))}
        </small>}
        {publicationHint && <small>{publicationHint}</small>}
      </div>
    </form>
    {canPublish && current?.publishedId && (
      <button type="button" className="text-link cms-unpublish" disabled={workflowDisabled} onClick={() => setConfirm("unpublish")}>
        {translate(lang, "editorial-pages:unpublish")}
      </button>
    )}
    {canPublish && kind === "pages" && current && (
      <button type="button" className="text-link" disabled={workflowDisabled} onClick={() => setConfirm("archive")}>
        {translate(lang, "editorial-pages:archive")}
      </button>
    )}
    {preview && <Modal title={translate(lang, "editorial-pages:currentDraftPreview")}
      lang={lang} onClose={() => setPreview(false)}><DraftPreview body={body} lang={kind === "products" || kind === "recipes" ? locale : lang} /></Modal>}
    {comparison && <Modal title={translate(lang, "editorial-pages:compareRevisions")}
      lang={lang} onClose={() => setComparison(undefined)}>
      <div className="cms-compact-grid">
        <div><h3>{translate(lang, "editorial-pages:myChanges")}</h3><DraftPreview body={body} lang={locale} /></div>
        <div><h3>{translate(lang, "editorial-pages:serverVersion")}</h3><DraftPreview body={comparison.draft.body} lang={locale} /></div>
      </div>
      <div className="cms-inline-actions">
        <button type="button" className="button button-secondary" onClick={() => {
          setVersion(comparison.version); setSaved(JSON.stringify(comparison.draft.body));
          setConflict(false); setComparison(undefined);
        }}>{translate(lang, "editorial-pages:keepMyChanges")}</button>
        <button type="button" className="button button-secondary" onClick={() => {
          setBody(structuredClone(comparison.draft.body)); setSaved(JSON.stringify(comparison.draft.body));
          setVersion(comparison.version); setIssues([]); setConflict(false); setComparison(undefined); resetFields((key) => key + 1);
        }}>{translate(lang, "editorial-pages:useServerVersion")}</button>
      </div>
    </Modal>}
    {confirm === "archive" && canPublish && current &&
      <ArchiveDialog kind={kind} id={id} version={version} name={name(current.draft.body)}
        published={!!current.publishedId} lang={lang} close={() => setConfirm(undefined)} onArchived={() => {
          setConfirm(undefined); go(back);
        }} />}
    {(confirm === "publish" || confirm === "unpublish") && canPublish && <Modal
      title={confirm === "publish" ? publishLabel : translate(lang, "editorial-pages:confirmUnpublish")}
      lang={lang} onClose={() => setConfirm(undefined)}>
      <p>{confirm === "publish"
        ? translate(lang, "editorial-pages:publishTheSavedDraftOfToThe", { nameBody: name(body) })
        : translate(lang, "editorial-pages:hideFromTheWebsiteAndKeepIts", { nameBody: name(body) })}</p>
      {confirm === "publish" && <>
        <label className="check-option"><input type="checkbox" checked={approve} onChange={(e) => setApprove(e.target.checked)} />
          {translate(lang, "editorial-pages:companyApprovalForProductionInBothLanguagesOptional")}
        </label>
        {kind === "pages" && id === "privacy" && <label className="check-option">
          <input type="checkbox" checked={legal} onChange={(e) => setLegal(e.target.checked)} />
          {translate(lang, "editorial-pages:legalReviewIsComplete")}
        </label>}
      </>}
      <div className="cms-inline-actions">
        <button type="button" className="button button-primary" onClick={() => void act(confirm)} disabled={workflowDisabled}>
          {confirm === "publish" ? translate(lang, "editorial-pages:confirmPublication") : translate(lang, "editorial-pages:unpublish")}
        </button>
        <button type="button" className="button button-secondary" onClick={() => setConfirm(undefined)}>{translate(lang, "editorial-pages:cancel")}</button>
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
          {localeCodes.map((l) => (
            <TextAreaField
              key={l}
              label={`${locales[l].name} — ${String(pair[lang] ?? pair.en).slice(0, 70)}`}
              value={pair[l] ?? ""}
              lang={l}
              dir={locales[l].direction}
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
          label={translate(lang, "editorial-pages:linkOrContactChannel") + ` — ${k}`}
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
              label={`${translate(lang, "editorial-pages:orderedSectionField")} ${n + 1}.${index + 1}`}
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
      {b.rows.map((_: string[], index: number) => {
        const count = b.id === "about" ? 1 : ["home", "business"].includes(b.id) ? 2 : 0;
        return Array.from({ length: count }, (_, column) => (
          <TextAreaField
            key={`${index}-${column}`}
            label={`Deutsch — ${translate(lang, "editorial-pages:orderedSectionField")} ${index + 1}.${column + 1}`}
            value={b.rowsDe?.[index]?.[column] ?? ""}
            lang="de" dir="ltr"
            maxLength={6000}
            onChange={(event) => {
              const rows = b.rows.map((_: unknown, row: number) =>
                Array.from({ length: count }, (_, field) => b.rowsDe?.[row]?.[field] ?? ""),
              );
              rows[index][column] = event.target.value;
              set("rowsDe", rows);
            }}
          />
        ));
      })}
      {!!b.featuredProductIds.length && (
        <StringList
          label={translate(lang, "editorial-pages:fourHomepageProductsInOrder")}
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
              aria-label={translate(lang, "editorial-pages:remove") + ` ${n + 1}`}
              onClick={() => set(value.filter((_, i) => i !== n))}
            >
              ×
            </button>
            <button
              type="button"
              disabled={!n}
              aria-label={translate(lang, "editorial-pages:moveUp") + ` ${n + 1}`}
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
        {translate(lang, "editorial-pages:addItem")}
      </button>
    </fieldset>
  );
}
function DraftPreview({ body, lang }: { body: Body; lang: Lang }) {
  if ("nameAr" in body)
    return (
      <section className="draft-preview">
        <h2>
          {body[`name${localeSuffix[lang]}`] ||
            translate(lang, "editorial-pages:nameUnavailable")}
        </h2>
        <ProductPicture value={body.image} lang={lang} />
        <p className="cms-plain">{body[`description${localeSuffix[lang]}`]}</p>
        {body.ingredientsApproved && (
          <p className="cms-plain">{body[`ingredients${localeSuffix[lang]}`]}</p>
        )}
        <h3>{translate(lang, "editorial-pages:packagingAndSizes")}</h3>
        <ul>
          {body.packages.map((p: any) => (
            <li key={p.id}>
              {p[`size${localeSuffix[lang]}`] ||
                translate(lang, "editorial-pages:sizeUnavailable")}
              {p.packagingPublished &&
                ` — ${p[`packaging${localeSuffix[lang]}`] || ""}`}
              {!p.published && ` (${translate(lang, "editorial-pages:notEnabledForDisplay")})`}
            </li>
          ))}
        </ul>
      </section>
    );
  if ("titleAr" in body) {
    const suffix = localeSuffix[lang];
    return <section className="draft-preview">
      <h2>{body[`title${suffix}`] || translate(lang, "editorial-pages:titleUnavailable")}</h2>
      <RecipeImagePreview image={body.image} title={body[`title${suffix}`]} lang={lang} />
      <p className="cms-plain">{body[`description${suffix}`]}</p>
      <h3>{translate(lang, "editorial-pages:ingredients")}</h3>
      <ul>{body.ingredients.map((ingredient: Body, index: number) =>
        <li key={index}>{[ingredient.amount, ingredient[`unit${suffix}`], ingredient[`name${suffix}`]]
          .filter((value) => value != null && value !== "").join(" ")}</li>)}</ul>
      <h3>{translate(lang, "editorial-pages:preparation")}</h3>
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
        alt={translate(lang, "editorial-pages:draftImagePreview")}
      />
    ) : (
      <p className="cms-plain">{String(v)}</p>
    );
  return (
    <section className="draft-preview">
      <h2>
        {body[`name${localeSuffix[lang]}`] ||
          body[`title${localeSuffix[lang]}`] ||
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
          {caption || translate(lang, "editorial-pages:image")}:{" "}
          <bdi>{value || translate(lang, "editorial-pages:noImage")}</bdi>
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
            ? translate(lang, "editorial-pages:replaceImage")
            : translate(lang, "editorial-pages:uploadOrChooseImage")}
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
            {translate(lang, "editorial-pages:removeDraftImage")}
          </button>
        )}
      </div>
      {open && !disabled && (
        <Modal
          title={translate(lang, "editorial-pages:selectRegisteredImage")}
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
    [altDe, setAltDe] = useState(""),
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
        body: { key: crypto.randomUUID(), filename: file.name, data, altAr, altEn, altDe },
      });
      if (select) {
        select(uploaded);
        return;
      }
      setNotice(
        translate(lang, "editorial-pages:imageSavedInPersistentLocalStorage"),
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
          <summary>{translate(lang, "editorial-pages:uploadImage")}</summary>
          <form className="workspace-form" onSubmit={upload}>
          <h2>{translate(lang, "editorial-pages:uploadImage2")}</h2>
          <p>
            {translate(lang, "editorial-pages:pngJpegOrWebpUpTo5Mib")}
          </p>
          <label className="form-field">
            <span>{translate(lang, "editorial-pages:imageFile")}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={!meta.data?.permissions.canWrite || mutation.isPending}
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
          <div className="form-grid">
            <TextField
              label={translate(lang, "editorial-pages:arabicAltText")}
              value={altAr}
              required
              maxLength={300}
              onChange={(e) => setAltAr(e.target.value)}
            />
            <TextField
              label={translate(lang, "editorial-pages:englishAltText")}
              value={altEn}
              required
              maxLength={300}
              onChange={(e) => setAltEn(e.target.value)}
            />
            <TextField label={translate(lang, "common:germanAltText")} lang="de"
              value={altDe} maxLength={300} onChange={(e) => setAltDe(e.target.value)} />
          </div>
          <button
            className="button button-primary"
            disabled={!file || !meta.data?.permissions.canWrite || mutation.isPending}
          >
            {translate(lang, "editorial-pages:uploadImage3")}
          </button>
          </form>
        </details>
      )}
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      <TextField
        label={translate(lang, "editorial-pages:searchMedia")}
        value={q}
        maxLength={100}
        onChange={(e) => {
          setQ(e.target.value);
          setPage(1);
        }}
      />
      {query.isPending ? (
        <p role="status">{translate(lang, "editorial-pages:loading")}</p>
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
                    alt={m[`alt${localeSuffix[lang]}`] ?? ""}
                    loading="lazy"
                  />
                  <p>
                    {m[`alt${localeSuffix[lang]}`] ||
                      translate(lang, "editorial-pages:altTextMissing")}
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
                        {translate(lang, "editorial-pages:selectImage")}
                      </button>
                    ) : (
                      <button className="button button-secondary" onClick={() => setSelected(m)}>
                        {translate(lang, "editorial-pages:propertiesAndUsage")}
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
            {!query.data.items.length && (
              <p>{translate(lang, "editorial-pages:noMediaMatchThisSearch")}</p>
            )}
            <RecordPager info={query.data} lang={lang} onPage={setPage} />
          </>
        )
      )}
      {selected && (
        <Modal
          title={translate(lang, "editorial-pages:mediaPropertiesAndUsage")}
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
    [de, setDe] = useState(media.altDe ?? ""),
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
          ...(a === "save" ? { altAr: ar, altEn: en, altDe: de } : {}),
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
        alt={{ ar, en, de }[lang]}
      />
      <TextField
        label={translate(lang, "editorial-pages:arabicAltText")}
        value={ar}
        onChange={(e) => setAr(e.target.value)}
      />
      <TextField
        label={translate(lang, "editorial-pages:englishAltText")}
        value={en}
        onChange={(e) => setEn(e.target.value)}
      />
      <TextField label={translate(lang, "common:germanAltText")} lang="de" value={de} onChange={(e) => setDe(e.target.value)} />
      {error && <p role="alert">{error}</p>}
      <p>
        {translate(lang, "editorial-pages:referencesInRetainedRevisions")}:{" "}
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
          {translate(lang, "editorial-pages:saveAltText")}
        </button>
        <button
          className="button button-secondary"
          disabled={mutation.isPending || !meta.data?.permissions.canWrite || !!usage.data?.total}
          onClick={() => setConfirm("archive")}
        >
          {translate(lang, "editorial-pages:archive")}
        </button>
        {media.source === "upload" && (
          <button
            className="button button-secondary"
            disabled={mutation.isPending || !meta.data?.permissions.canWrite || !!usage.data?.total}
            onClick={() => setConfirm("delete")}
          >
            {translate(lang, "editorial-pages:deleteUnusedFile")}
          </button>
        )}
      </div>
      {confirm && (
        <div role="alert">
          <p>
            {translate(lang, "editorial-pages:confirmThisActionOnThisUnusedFile")}
          </p>
          <button className="button button-primary" onClick={() => action(confirm)}>
            {translate(lang, "editorial-pages:confirmAction")}
          </button>
          <button className="button button-secondary" onClick={() => setConfirm("")}>
            {translate(lang, "editorial-pages:cancel")}
          </button>
        </div>
      )}
    </>
  );
}
