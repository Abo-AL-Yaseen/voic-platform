import { demoMode } from "../demo/mode";
import { dateLocale } from "../locale";
import { translate } from "../translations";
import { ContentDashboard } from "./EditorialPages";
import { useState } from "react";
import { useStableListHeight } from "../hooks/useStableListHeight";
import AppLink from "../components/AppLink";
import { StaffLayout } from "../components/WorkspaceLayouts";
import { IntegrationNotice } from "../components/Feedback";
import { TextField, SelectField } from "../components/FormFields";
import {
  InquiryConversation,
  RecordPager,
  WorkflowComposer,
} from "../components/InquiryConversation";
import { AccountHeading } from "./InquiryAccountPages";
import { useStaffAccess } from "../hooks/account/queries";
import { useAuth, useLogout, authFailure } from "../hooks/auth/queries";
import {
  useStaffInquiry,
  useStaffInquiryList,
  useStaffInquiryStats,
} from "../hooks/staff-inquiries/queries";
import { inquiryFailure } from "../hooks/inquiries/queries";
import { submittedStatuses } from "../services/inquiries";
import { inquiryResultCount, inquiryStatus } from "../utils/inquiryLabels";
import { staffInquiryFilters, staffInquiryLocation } from "../utils/staffInquiryLocation";
import { msg, withLang, type Lang } from "../i18n";
const date = (v: string, lang: Lang) =>
  new Date(v).toLocaleString(dateLocale[lang], {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
type Props = { lang: Lang; go: (href: string) => void; path: string; search: string };
export function StaffWorkspace({ lang, go, path, search }: Props) {
  const access = useStaffAccess(),
    logout = useLogout(),
    user = useAuth().session?.user;
  const sales = !!access.data && ["administrator", "sales"].includes(access.data.role);
  return (
    <StaffLayout lang={lang} go={go} active={path}>
      {!demoMode && <div className="page-actions">
        <button
          type="button"
          className="text-link"
          disabled={logout.isPending}
          onClick={async () => {
            try {
              await logout.mutateAsync();
              go(withLang("/login", lang));
            } catch {}
          }}
        >
          {translate(lang, "staff-sales-pages-forms:logOut")}
        </button>
      </div>}
      {logout.error && <p role="alert">{authFailure(logout.error, lang)}</p>}
      {access.isPending ? (
        <p role="status">{translate(lang, "staff-sales-pages-forms:loadingPermissions")}</p>
      ) : access.error ? (
        <div role="alert">
          <p>{authFailure(access.error, lang)}</p>
          <button onClick={() => access.refetch()}>{translate(lang, "staff-sales-pages-forms:retry")}</button>
        </div>
      ) : !sales ? (
        path === "/staff" ? (
          <ContentDashboard lang={lang} go={go} />
        ) : (
          <UnsupportedStaffSection lang={lang} path={path} />
        )
      ) : (
        <>
          {!user?.emailVerified && (
            <AppLink
              className="button button-secondary"
              go={go}
              href={withLang(`/verify-email?returnTo=${encodeURIComponent(path)}`, lang)}
            >
              {translate(lang, "staff-sales-pages-forms:verifyEmailBeforeUsingAccountActions")}
            </AppLink>
          )}
          {path === "/staff" ? (
            <StaffDashboard lang={lang} go={go} />
          ) : path === "/staff/inquiries" ? (
            <StaffInquiryList lang={lang} go={go} search={search} />
          ) : path.startsWith("/staff/inquiries/") ? (
            <StaffInquiryDetail key={path} lang={lang} id={path.split("/").at(-1) || ""} />
          ) : (
            <UnsupportedStaffSection lang={lang} path={path} />
          )}
        </>
      )}
    </StaffLayout>
  );
}
function UnsupportedStaffSection({ lang, path }: { lang: Lang; path: string }) {
  const title =
    path === "/staff/customers"
      ? translate(lang, "staff-sales-pages-forms:staffCustomerDirectory")
      : path === "/staff/employees"
        ? translate(lang, "staff-sales-pages-forms:employeeManagement")
        : translate(lang, "staff-sales-pages-forms:generalAuditWorkspace");
  return (
    <IntegrationNotice lang={lang} title={title}>
      {translate(lang, "staff-sales-pages-forms:thisSectionIsNotConnectedYetContentManagement")}
    </IntegrationNotice>
  );
}
function StaffDashboard({ lang, go }: { lang: Lang; go: Props["go"] }) {
  const query = useStaffInquiryStats();
  const canManageStores = useAuth().session?.permissions?.includes("stores:manage");
  return (
    <>
      <AccountHeading
        title={translate(lang, "staff-sales-pages-forms:salesDashboard")}
        description={translate(lang, "staff-sales-pages-forms:statisticsForAllSubmittedInquiriesOnlyCustomerDrafts")}
      />
      {canManageStores && <div className="page-actions">
        <AppLink className="button button-secondary" href={withLang("/staff/stores", lang)} go={go}>
          {translate(lang, "staff-sales-pages-forms:managePointsOfSale")}
        </AppLink>
      </div>}
      {query.isPending ? (
        <p role="status">{translate(lang, "staff-sales-pages-forms:loadingStatistics")}</p>
      ) : query.error ? (
        <div role="alert">
          <p>{inquiryFailure(query.error, lang)}</p>
          <button onClick={() => query.refetch()}>{translate(lang, "staff-sales-pages-forms:retry")}</button>
        </div>
      ) : (
        query.data && (
          <>
            <p role="status">
              {translate(lang, "staff-sales-pages-forms:totalSubmittedInquiries")}:{" "}
              {query.data.total}
            </p>
            <div className="staff-overview-grid">
              {submittedStatuses.map((s) => (
                <AppLink
                  key={s}
                  className="staff-overview-link"
                  go={go}
                  href={withLang(
                    staffInquiryLocation({
                      q: "",
                      destination: "",
                      status: s,
                      sort: "desc",
                      page: 1,
                      pageSize: 10,
                    }),
                    lang,
                  )}
                >
                  <h2>{inquiryStatus(s, lang)}</h2>
                  <strong>{query.data!.byStatus[s]}</strong>
                </AppLink>
              ))}
            </div>
            {!query.data.writesEnabled && (
              <p>
                {translate(lang, "staff-sales-pages-forms:staffBusinessActionsAreReadOnlyInThisEnvironment")}
              </p>
            )}
          </>
        )
      )}
      <button className="button button-secondary" onClick={() => query.refetch()}>
        {translate(lang, "staff-sales-pages-forms:refreshStatistics")}
      </button>
      <IntegrationNotice lang={lang} title={translate(lang, "staff-sales-pages-forms:statisticsScope")}>
        {translate(lang, "staff-sales-pages-forms:theseStatisticsDescribeActualInquiriesOnlyRevenueAnd")}
      </IntegrationNotice>
    </>
  );
}
function StaffInquiryList({ lang, go, search }: { lang: Lang; go: Props["go"]; search: string }) {
  const filters = staffInquiryFilters(search),
    query = useStaffInquiryList(filters);
  const [values, setValues] = useState(filters);
  const [lastSearch, setLastSearch] = useState(search);
  if (lastSearch !== search) {
    const previous = staffInquiryFilters(lastSearch);
    setLastSearch(search);
    if (
      previous.q !== filters.q ||
      previous.status !== filters.status ||
      previous.destination !== filters.destination ||
      previous.sort !== filters.sort
    ) {
      setValues(filters);
    }
  }
  const {
    content: results,
    minHeight: resultsHeight,
    preparePageChange,
    prepareUpdate,
  } = useStableListHeight(query.isFetching, filters.page, search);
  const navigate = (patch: Partial<typeof filters>) =>
    go(withLang(staffInquiryLocation({ ...filters, ...patch }, search), lang));
  return (
    <>
      <AccountHeading
        title={translate(lang, "staff-sales-pages-forms:inquiryManagement")}
        description={translate(lang, "staff-sales-pages-forms:submittedInquiriesAndContactInformationNeededForReview")}
      />
      <form
        className="list-toolbar staff-inquiry-toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          prepareUpdate();
          navigate({ ...values, page: 1 });
        }}
      >
        <TextField
          label={translate(lang, "staff-sales-pages-forms:searchReferenceOrCustomer")}
          value={values.q}
          maxLength={100}
          onChange={(e) => setValues({ ...values, q: e.target.value })}
        />
        <TextField
          label={translate(lang, "staff-sales-pages-forms:destinationExactMatch")}
          value={values.destination}
          maxLength={200}
          onChange={(e) => setValues({ ...values, destination: e.target.value })}
        />
        <SelectField
          label={translate(lang, "staff-sales-pages-forms:status")}
          value={values.status}
          onChange={(e) => setValues({ ...values, status: e.target.value })}
        >
          <option value="">{translate(lang, "staff-sales-pages-forms:allStatuses")}</option>
          {submittedStatuses.map((s) => (
            <option key={s} value={s}>
              {inquiryStatus(s, lang)}
            </option>
          ))}
        </SelectField>
        <SelectField
          label={translate(lang, "staff-sales-pages-forms:submissionDateOrder")}
          value={values.sort}
          onChange={(e) => setValues({ ...values, sort: e.target.value })}
        >
          <option value="desc">{translate(lang, "staff-sales-pages-forms:newestFirst")}</option>
          <option value="asc">{translate(lang, "staff-sales-pages-forms:oldestFirst")}</option>
        </SelectField>
        <div className="staff-inquiry-actions">
          <button type="submit" className="button button-primary">
            {translate(lang, "staff-sales-pages-forms:applySearch")}
          </button>
          <AppLink
            className="text-link"
            go={(href) => {
              prepareUpdate();
              go(href);
            }}
            href={withLang(staffInquiryLocation(staffInquiryFilters(""), search), lang)}
          >
            {translate(lang, "staff-sales-pages-forms:clearFilters")}
          </AppLink>
        </div>
      </form>
      <button
        className="button button-secondary"
        onClick={() => {
          prepareUpdate();
          query.refetch();
        }}
      >
        {translate(lang, "staff-sales-pages-forms:refreshList")}
      </button>
      <p className="staff-inquiry-progress" role="status">
        {query.isFetching ? translate(lang, "staff-sales-pages-forms:loadingInquiries") : ""}
      </p>
      <div
        className="staff-inquiry-results"
        style={{ minHeight: resultsHeight }}
        aria-busy={query.isFetching}
      >
        <div ref={results}>
          {query.isPending ? null : query.error ? (
            <div role="alert">
              <p>{inquiryFailure(query.error, lang)}</p>
              <button
                onClick={() => {
                  prepareUpdate();
                  query.refetch();
                }}
              >
                {translate(lang, "staff-sales-pages-forms:retry")}
              </button>
            </div>
          ) : (
            query.data && (
              <>
                <p role="status" className="staff-list-heading" tabIndex={-1}>
                  {inquiryResultCount(query.data.total, lang)}
                </p>
                {!query.data.items.length ? (
                  <p className="shared-state">
                    {translate(lang, "staff-sales-pages-forms:noInquiriesMatchThisSearch")}
                  </p>
                ) : (
                  <div
                    className="responsive-table"
                    role="region"
                    aria-label={translate(lang, "staff-sales-pages-forms:salesInquiries")}
                    tabIndex={0}
                  >
                    <table className="data-table">
                      <thead>
                        <tr>
                          {[
                            translate(lang, "staff-sales-pages-forms:reference"),
                            translate(lang, "staff-sales-pages-forms:customer"),
                            translate(lang, "staff-sales-pages-forms:destination"),
                            translate(lang, "staff-sales-pages-forms:status"),
                            translate(lang, "staff-sales-pages-forms:submittedAt"),
                          ].map((x) => (
                            <th scope="col" key={x}>
                              {x}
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
                                href={withLang(`/staff/inquiries/${i.id}`, lang)}
                              >
                                <bdi dir="ltr">{i.reference}</bdi>
                              </AppLink>
                            </td>
                            <td>
                              {i.customer.name}
                              <br />
                              {i.customer.company}
                              <br />
                              {i.customer.email}
                            </td>
                            <td>{i.destination}</td>
                            <td>{inquiryStatus(i.status, lang)}</td>
                            <td>
                              <bdi dir="ltr">{date(i.submittedAt, lang)}</bdi>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <RecordPager
                  info={{
                    page: filters.page,
                    total: query.data.total,
                    totalPages: query.data.totalPages,
                  }}
                  lang={lang}
                  onPage={(page) => {
                    preparePageChange(page);
                    navigate({ page });
                  }}
                />
              </>
            )
          )}
        </div>
      </div>
    </>
  );
}
function StaffInquiryDetail({ lang, id }: { lang: Lang; id: string }) {
  const [pages, setPages] = useState({ messagePage: 1, historyPage: 1, notePage: 1 }),
    query = useStaffInquiry(id, pages),
    i = query.data;
  return (
    <>
      <AccountHeading
        title={translate(lang, "staff-sales-pages-forms:inquiryDetails")}
        description={i?.reference || ""}
      />
      {query.isPending ? (
        <p role="status">{translate(lang, "staff-sales-pages-forms:loading")}</p>
      ) : query.error ? (
        <div role="alert">
          <p>{inquiryFailure(query.error, lang)}</p>
          <button onClick={() => query.refetch()}>{translate(lang, "staff-sales-pages-forms:retry")}</button>
        </div>
      ) : (
        i && (
          <>
            <p role="status">
              {inquiryStatus(i.status, lang)} · {i.submittedAt && date(i.submittedAt, lang)}
            </p>
            <p className="commercial-note">
              {translate(lang, "staff-sales-pages-forms:anInquiryIsNotAnAcceptedOrderResponding")}
            </p>
            <div className="detail-placeholder-grid inquiry-record-grid">
              <section>
                <h2>{translate(lang, "staff-sales-pages-forms:customerAndContact")}</h2>
                <dl className="inquiry-detail-fields">
                  {[
                    [translate(lang, "staff-sales-pages-forms:name"), i.fields.name],
                    [translate(lang, "staff-sales-pages-forms:company"), i.fields.company],
                    [translate(lang, "staff-sales-pages-forms:email"), i.contactEmail],
                    [translate(lang, "staff-sales-pages-forms:phone"), i.fields.phone],
                    [translate(lang, "staff-sales-pages-forms:destination"), i.fields.destination],
                    [translate(lang, "staff-sales-pages-forms:customerNotes"), i.fields.notes],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value || "—"}</dd>
                    </div>
                  ))}
                </dl>
              </section>
              <section>
                <h2>
                  {translate(lang, "staff-sales-pages-forms:productsAndQuantitiesAtSubmission")}
                </h2>
                {i.items.map((item, index) => (
                  <article className="inquiry-detail-line" key={index}>
                    <h3>{item.snapshot?.name}</h3>
                    <p>{item.snapshot?.description}</p>
                    <p>
                      {item.snapshot?.package ||
                        translate(lang, "staff-sales-pages-forms:discussPackagingWithSales")}
                    </p>
                    <p>
                      {item.quantity}{" "}
                      {item.unit === "packages"
                        ? translate(lang, "staff-sales-pages-forms:packages")
                        : item.unit === "kg"
                          ? translate(lang, "staff-sales-pages-forms:kg")
                          : item.unit === "L"
                            ? translate(lang, "staff-sales-pages-forms:l")
                            : ""}
                    </p>
                    <p>{item.requirements}</p>
                  </article>
                ))}
              </section>
            </div>
            <section className="workspace-section">
              <h2>{translate(lang, "staff-sales-pages-forms:customerVisibleStatusHistory")}</h2>
              <ol>
                {i.history.map((h, index) => (
                  <li key={index}>
                    {inquiryStatus(h.status, lang)} — {date(h.occurredAt, lang)}
                  </li>
                ))}
              </ol>
              <RecordPager
                info={i.historyPagination}
                lang={lang}
                onPage={(historyPage) => setPages({ ...pages, historyPage })}
              />
            </section>
            <InquiryConversation
              record={i}
              lang={lang}
              onPage={(messagePage) => setPages({ ...pages, messagePage })}
            />
            <WorkflowComposer
              key={i.id}
              staff
              record={i}
              lang={lang}
              refresh={() => query.refetch()}
              onApplied={() => setPages({ messagePage: 1, historyPage: 1, notePage: 1 })}
            />
            <section className="workspace-section internal-note">
              <h2>{translate(lang, "staff-sales-pages-forms:internalNotesStaffOnly")}</h2>
              {!i.internalNotes.length ? (
                <p>{translate(lang, "staff-sales-pages-forms:noNotesOnThisPage")}</p>
              ) : (
                i.internalNotes.map((n) => (
                  <article className="inquiry-message" key={n.id}>
                    <time dateTime={n.createdAt}>{date(n.createdAt, lang)}</time>
                    <p>{n.text}</p>
                  </article>
                ))
              )}
              <RecordPager
                info={i.notePagination}
                lang={lang}
                onPage={(notePage) => setPages({ ...pages, notePage })}
              />
            </section>
          </>
        )
      )}
    </>
  );
}
