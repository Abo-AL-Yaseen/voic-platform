import { dateLocale } from "../locale";
import { translate } from "../translations";
import { useState } from "react";
import AppLink from "../components/AppLink";
import { AccountLayout } from "../components/WorkspaceLayouts";
import { SelectField, TextField } from "../components/FormFields";
import {
  useInquiries,
  useInquiry,
  useInquiryCounts,
  inquiryFailure,
} from "../hooks/inquiries/queries";
import { submittedStatuses, type InquiryFilters } from "../services/inquiries";
import { inquiryStatus } from "../utils/inquiryLabels";
import {
  InquiryConversation,
  RecordPager,
  WorkflowComposer,
} from "../components/InquiryConversation";
import { useAuth } from "../hooks/auth/queries";
import { msg, productName, withLang, type Lang } from "../i18n";
import { useSelectedProducts, visibleData } from "../hooks/products/queries";
import CatalogStatus from "../components/CatalogStatus";
type Props = {
  lang: Lang;
  go: (href: string) => void;
  inquiryId?: string;
  search?: string;
  preview?: boolean;
};
export { inquiryStatus } from "../utils/inquiryLabels";
const date = (value: string, lang: Lang) =>
  new Date(value).toLocaleString(dateLocale[lang], {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
export function AccountHeading({ title, description }: { title: string; description: string }) {
  return (
    <header className="workspace-page-heading">
      <div>
        <p className="eyebrow">VOIC</p>
        <h1>{title}</h1>
        <p>{description.startsWith("VOIC-") ? <bdi dir="ltr">{description}</bdi> : description}</p>
      </div>
    </header>
  );
}
export function InquiryCounts({ lang, go }: Props) {
  const query = useInquiryCounts();
  return (
    <section>
      <span>{translate(lang, "inquiry-account-pages-forms:supplyInquiries")}</span>
      {query.isPending ? (
        <p role="status">{translate(lang, "inquiry-account-pages-forms:loading")}</p>
      ) : query.error ? (
        <div role="alert">
          <p>{inquiryFailure(query.error, lang)}</p>
          <button onClick={() => query.refetch()}>{translate(lang, "inquiry-account-pages-forms:retry")}</button>
        </div>
      ) : (
        query.data && (
          <>
            <strong>{query.data.total}</strong>
            <p>
              {query.data.draft} {translate(lang, "inquiry-account-pages-forms:drafts")} · {query.data.submitted}{" "}
              {translate(lang, "inquiry-account-pages-forms:submitted")}
            </p>
          </>
        )
      )}
      <AppLink className="text-link" go={go} href={withLang("/account/inquiries", lang)}>
        {translate(lang, "inquiry-account-pages-forms:viewMyInquiries")}
      </AppLink>
    </section>
  );
}
export function InquiryListPage({ lang, go, search = "" }: Props) {
  const params = new URLSearchParams(search),
    status = params.get("status");
  const [filters, setFilters] = useState<InquiryFilters>({
    q: "",
    status:
      status === "draft" || submittedStatuses.includes(status as (typeof submittedStatuses)[number])
        ? (status as InquiryFilters["status"])
        : "",
    sort: "desc",
    page: 1,
    pageSize: 10,
  });
  const [q, setQ] = useState("");
  const query = useInquiries(filters);
  const set = (patch: Partial<InquiryFilters>) => setFilters({ ...filters, ...patch, page: 1 });
  return (
    <AccountLayout lang={lang} go={go} active="/account/inquiries">
      <AccountHeading
        title={translate(lang, "inquiry-account-pages-forms:myInquiries")}
        description={translate(lang, "inquiry-account-pages-forms:yourDraftsAndSupplyInquiriesSubmittedFromThis")}
      />
      <AppLink className="button button-primary" go={go} href={withLang("/inquiries/new", lang)}>
        {translate(lang, "inquiry-account-pages-forms:newInquiry")}
      </AppLink>
      <form
        className="list-toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          set({ q });
        }}
      >
        <TextField
          label={translate(lang, "inquiry-account-pages-forms:searchReference")}
          type="search"
          value={q}
          maxLength={32}
          pattern="[A-Za-z0-9-]*"
          onChange={(e) => setQ(e.target.value)}
        />
        <button className="button button-secondary">{translate(lang, "inquiry-account-pages-forms:search")}</button>
        <SelectField
          label={translate(lang, "inquiry-account-pages-forms:status")}
          value={filters.status}
          onChange={(e) => set({ status: e.target.value as InquiryFilters["status"] })}
        >
          <option value="">{translate(lang, "inquiry-account-pages-forms:allStatuses")}</option>
          {["draft", ...submittedStatuses].map((s) => (
            <option value={s} key={s}>
              {inquiryStatus(s, lang)}
            </option>
          ))}
        </SelectField>
        <SelectField
          label={translate(lang, "inquiry-account-pages-forms:dateOrder")}
          value={filters.sort}
          onChange={(e) => set({ sort: e.target.value as "asc" | "desc" })}
        >
          <option value="desc">{translate(lang, "inquiry-account-pages-forms:newestFirst")}</option>
          <option value="asc">{translate(lang, "inquiry-account-pages-forms:oldestFirst")}</option>
        </SelectField>
      </form>
      {query.isPending ? (
        <p role="status">{translate(lang, "inquiry-account-pages-forms:loadingInquiries")}</p>
      ) : query.error ? (
        <div role="alert">
          <p>{inquiryFailure(query.error, lang)}</p>
          <button className="button button-secondary" onClick={() => query.refetch()}>
            {translate(lang, "inquiry-account-pages-forms:retry")}
          </button>
        </div>
      ) : (
        query.data && (
          <>
            <p role="status">
              {query.data.total} {translate(lang, "inquiry-account-pages-forms:results")}
            </p>
            {!query.data.items.length ? (
              <p className="shared-state">
                {translate(lang, "inquiry-account-pages-forms:noInquiriesMatchThisSearch")}
              </p>
            ) : (
              <div
                className="responsive-table"
                role="region"
                aria-label={translate(lang, "inquiry-account-pages-forms:inquiryList")}
                tabIndex={0}
              >
                <table className="data-table">
                  <thead>
                    <tr>
                      {[
                        translate(lang, "inquiry-account-pages-forms:reference"),
                        translate(lang, "inquiry-account-pages-forms:destination"),
                        translate(lang, "inquiry-account-pages-forms:status"),
                        translate(lang, "inquiry-account-pages-forms:date"),
                      ].map((label) => (
                        <th key={label} scope="col">
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {query.data.items.map((i) => (
                      <tr key={i.id}>
                        <td>
                          <AppLink
                            className="text-link"
                            go={go}
                            href={withLang(`/account/inquiries/${i.id}`, lang)}
                          >
                            <bdi dir="ltr">{i.reference}</bdi>
                          </AppLink>
                        </td>
                        <td>{i.destination || "—"}</td>
                        <td>{inquiryStatus(i.status, lang)}</td>
                        <td>
                          <bdi dir="ltr">{date(i.createdAt, lang)}</bdi>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <nav className="page-actions" aria-label={translate(lang, "inquiry-account-pages-forms:inquiryPages")}>
              <button
                className="button button-secondary"
                disabled={filters.page <= 1}
                onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
              >
                {translate(lang, "inquiry-account-pages-forms:previous")}
              </button>
              <span>
                {filters.page} / {query.data.totalPages}
              </span>
              <button
                className="button button-secondary"
                disabled={filters.page >= query.data.totalPages}
                onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
              >
                {translate(lang, "inquiry-account-pages-forms:next")}
              </button>
            </nav>
          </>
        )
      )}
    </AccountLayout>
  );
}
export function InquiryDetailPage({ lang, go, inquiryId = "" }: Props) {
  const [pages, setPages] = useState({ messagePage: 1, historyPage: 1 });
  const user = useAuth().session?.user;
  const query = useInquiry(inquiryId, pages),
    i = query.data;
  const currentProducts = useSelectedProducts(
    i?.status === "draft" ? i.items.map((x) => x.productId) : [],
    lang,
  );
  return (
    <AccountLayout lang={lang} go={go} active="/account/inquiries">
      <AccountHeading
        title={translate(lang, "inquiry-account-pages-forms:inquiryDetails")}
        description={
          i?.reference || translate(lang, "inquiry-account-pages-forms:aRecordPrivateToYourAccount")
        }
      />
      {query.isPending ? (
        <p role="status">{translate(lang, "inquiry-account-pages-forms:loading")}</p>
      ) : query.error ? (
        <div role="alert">
          <p>{inquiryFailure(query.error, lang)}</p>
          <button className="button button-secondary" onClick={() => query.refetch()}>
            {translate(lang, "inquiry-account-pages-forms:retry")}
          </button>
        </div>
      ) : (
        i && (
          <>
            <p role="status">
              {inquiryStatus(i.status, lang)} · {date(i.createdAt, lang)}
            </p>
            {i.status === "draft" ? (
              <AppLink
                className="button button-primary"
                go={go}
                href={withLang(`/inquiries/new?draft=${i.id}`, lang)}
              >
                {translate(lang, "inquiry-account-pages-forms:continueDraft")}
              </AppLink>
            ) : (
              <p className="commercial-note">
                {translate(lang, "inquiry-account-pages-forms:yourInquiryHasBeenSentToTheCompany")}
              </p>
            )}
            <section className="workspace-section">
              <h2>{translate(lang, "inquiry-account-pages-forms:productsAndQuantities")}</h2>
              {!i.items.length && (
                <p>
                  {translate(lang, "inquiry-account-pages-forms:noProductsHaveBeenSavedToThisDraft")}
                </p>
              )}
              {i.items.map((item, index) => (
                <article className="inquiry-detail-line" key={index}>
                  {i.status === "draft" && (
                    <CatalogStatus query={currentProducts[index]} lang={lang} />
                  )}
                  <h3>
                    {item.snapshot?.name ||
                      (currentProducts[index] && visibleData(currentProducts[index])
                        ? productName(visibleData(currentProducts[index])!, lang)
                        : item.productId)}
                  </h3>
                  <p>{item.snapshot?.description}</p>
                  <p>
                    {item.snapshot?.package ||
                      (item.packageId
                        ? (currentProducts[index] &&
                            visibleData(currentProducts[index])?.packageOptions?.find(
                              (p) => p.id === item.packageId,
                            )?.label) ||
                          translate(lang, "inquiry-account-pages-forms:packageOptionCurrentlyUnavailableContinueTheDraftTo")
                        : translate(lang, "inquiry-account-pages-forms:discussPackagingWithSales"))}
                  </p>
                  <p>
                    {item.quantity ?? ""}{" "}
                    {item.unit === "packages"
                      ? translate(lang, "inquiry-account-pages-forms:packages")
                      : item.unit === "kg"
                        ? translate(lang, "inquiry-account-pages-forms:kg")
                        : item.unit === "L"
                          ? translate(lang, "inquiry-account-pages-forms:l")
                          : ""}
                  </p>
                  <p>{item.requirements}</p>
                </article>
              ))}
            </section>
            <section className="workspace-section">
              <h2>{translate(lang, "inquiry-account-pages-forms:contactAndDestination")}</h2>
              <dl className="inquiry-detail-fields">
                {[
                  [translate(lang, "inquiry-account-pages-forms:name"), i.fields.name],
                  [translate(lang, "inquiry-account-pages-forms:company"), i.fields.company],
                  [translate(lang, "inquiry-account-pages-forms:destination"), i.fields.destination],
                  [translate(lang, "inquiry-account-pages-forms:email"), i.contactEmail],
                  [translate(lang, "inquiry-account-pages-forms:phone"), i.fields.phone],
                  [translate(lang, "inquiry-account-pages-forms:notes"), i.fields.notes],
                  [translate(lang, "inquiry-account-pages-forms:lastSaved"), date(i.updatedAt, lang)],
                  [
                    translate(lang, "inquiry-account-pages-forms:submittedAt"),
                    i.submittedAt ? date(i.submittedAt, lang) : "—",
                  ],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value || "—"}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section className="workspace-section">
              <h2>{translate(lang, "inquiry-account-pages-forms:statusHistory")}</h2>
              {!i.history.length ? (
                <p>{translate(lang, "inquiry-account-pages-forms:thisDraftHasNotBeenSubmitted")}</p>
              ) : (
                <ol>
                  {i.history.map((h, index) => (
                    <li key={index}>
                      {inquiryStatus(h.status, lang)} — {date(h.occurredAt, lang)}
                    </li>
                  ))}
                </ol>
              )}
              <RecordPager
                info={i.historyPagination}
                lang={lang}
                onPage={(historyPage) => setPages({ ...pages, historyPage })}
              />
            </section>
            {i.status !== "draft" && (
              <>
                <InquiryConversation
                  record={i}
                  lang={lang}
                  onPage={(messagePage) => setPages({ ...pages, messagePage })}
                />
                {user?.emailVerified ? (
                  <WorkflowComposer
                    key={i.id}
                    record={i}
                    lang={lang}
                    refresh={() => query.refetch()}
                    onApplied={() => setPages({ messagePage: 1, historyPage: 1 })}
                  />
                ) : (
                  <AppLink
                    className="button button-secondary"
                    go={go}
                    href={withLang(
                      `/verify-email?returnTo=${encodeURIComponent(`/account/inquiries/${i.id}`)}`,
                      lang,
                    )}
                  >
                    {translate(lang, "inquiry-account-pages-forms:verifyEmailToReply")}
                  </AppLink>
                )}
              </>
            )}
            {!!i.notifications.length && (
              <section className="workspace-section">
                <h2>{translate(lang, "inquiry-account-pages-forms:notifications")}</h2>
                {i.notifications.map((n) => (
                  <p key={n.audience}>
                    {n.audience === "customer"
                      ? translate(lang, "inquiry-account-pages-forms:customerAcknowledgment")
                      : translate(lang, "inquiry-account-pages-forms:companyNotification")}
                    :{" "}
                    {n.state === "captured"
                      ? translate(lang, "inquiry-account-pages-forms:notSentByEmailYouCanFollowUpdates")
                      : n.state === "sent"
                        ? translate(lang, "inquiry-account-pages-forms:notificationSentByEmail")
                        : n.state === "failed"
                          ? translate(lang, "inquiry-account-pages-forms:notificationFailedInquiryRemainsSaved")
                          : translate(lang, "inquiry-account-pages-forms:pendingDeliveryOrRetry")}
                  </p>
                ))}
                <button className="text-link" onClick={() => query.refetch()}>
                  {translate(lang, "inquiry-account-pages-forms:refreshState")}
                </button>
              </section>
            )}
            <div className="page-actions">
              <AppLink
                className="button button-secondary"
                go={go}
                href={withLang("/account/inquiries", lang)}
              >
                {translate(lang, "inquiry-account-pages-forms:allMyInquiries")}
              </AppLink>
              <AppLink
                className="button button-primary"
                go={go}
                href={withLang("/inquiries/new", lang)}
              >
                {translate(lang, "inquiry-account-pages-forms:newInquiry")}
              </AppLink>
            </div>
          </>
        )
      )}
    </AccountLayout>
  );
}
