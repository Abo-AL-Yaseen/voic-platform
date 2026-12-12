import { dateLocale } from "../locale";
import { translate } from "../translations";
import { useEffect, useRef, useState } from "react";
import { StaffLayout } from "../components/WorkspaceLayouts";
import { TextField, SelectField, TextAreaField } from "../components/FormFields";
import AppLink from "../components/AppLink";
import { useSecurityQuery, useSecurityAction } from "../hooks/staff-security/queries";
import { useAuth } from "../hooks/auth/queries";
import { securityFailure } from "./StaffSecurityPages";
import {
  params,
  type Employee,
  type Invitation,
  type Page,
  type AuditEvent,
} from "../services/staff-security";
import { msg, withLang, type Lang } from "../i18n";
type Props = { lang: Lang; go: (href: string) => void };
const roles = ["administrator", "sales", "content_editor"] as const;
const roleName = (r: string, l: Lang) =>
  ({
    administrator: translate(l, "staff-administration-pages-forms:administrator"),
    sales: translate(l, "staff-administration-pages-forms:sales"),
    content_editor: translate(l, "staff-administration-pages-forms:contentEditor"),
    customer: translate(l, "staff-administration-pages-forms:customer"),
  })[r] || r;
function Pager({
  data,
  change,
  lang,
}: {
  data?: { page: number; totalPages: number };
  change: (v: number) => void;
  lang: Lang;
}) {
  return data && data.totalPages > 1 ? (
    <nav className="pagination" aria-label={translate(lang, "staff-administration-pages-forms:pages")}>
      <button disabled={data.page <= 1} onClick={() => change(data.page - 1)}>
        {translate(lang, "staff-administration-pages-forms:previous")}
      </button>
      <span>
        {data.page} / {data.totalPages}
      </span>
      <button disabled={data.page >= data.totalPages} onClick={() => change(data.page + 1)}>
        {translate(lang, "staff-administration-pages-forms:next")}
      </button>
    </nav>
  ) : null;
}
export function EmployeesPage({ lang, go }: Props) {
  const auth = useAuth(),
    action = useSecurityAction();
  const [invitationPage, setInvitationPage] = useState(1);
  const [filters, setFilters] = useState({ q: "", role: "", status: "", page: 1 }),
    [lookup, setLookup] = useState(""),
    [lookupEmail, setLookupEmail] = useState(""),
    [selected, setSelected] = useState(""),
    [email, setEmail] = useState(""),
    [inviteRole, setInviteRole] = useState("sales"),
    [reason, setReason] = useState(""),
    [targetRole, setTargetRole] = useState("sales"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(null),
    [notice, setNotice] = useState(""),
    [pending, setPending] = useState<{
      path: string;
      body: Record<string, unknown>;
      title: string;
      target: string;
    } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null),
    focus = useRef<HTMLElement | null>(null);
  const list = useSecurityQuery<Page<Employee>>(
      `staff/employees?${params(filters)}`,
      "employees:manage",
    ),
    invitations = useSecurityQuery<Page<Invitation>>(
      `staff/invitations?pageSize=20&page=${invitationPage}`,
      "employees:manage",
    );
  const detail = useSecurityQuery<Employee>(
    selected
      ? `staff/employees/${selected}`
      : "staff/employees/lookup?email=" + encodeURIComponent(lookupEmail),
    selected || lookupEmail ? "employees:manage" : "disabled",
  );
  useEffect(() => {
    if (pending) {
      focus.current = document.activeElement as HTMLElement;
      dialog.current?.showModal();
      dialog.current?.querySelector<HTMLElement>("button")?.focus();
    } else if (dialog.current?.open) {
      dialog.current.close();
      focus.current?.focus();
    }
  }, [pending]);
  const request = (path: string, body: Record<string, unknown>, title: string, target?: string) => {
    if (busy) return;
    setError(null);
    setPending({
      path,
      body: { ...body, key: crypto.randomUUID(), reason },
      title,
      target: target || String(body.email || detail.data?.email || path),
    });
  };
  async function confirm() {
    if (!pending || busy) return;
    setBusy(true);
    setError(null);
    try {
      const r = await action<{ delivery?: string }>(pending.path, pending.body);
      setPending(null);
      setNotice(
        r.delivery === "captured"
          ? translate(lang, "staff-administration-pages-forms:invitationSavedInLocalMailCaptureOnly")
          : r.delivery === "failed"
            ? translate(lang, "staff-administration-pages-forms:invitationSavedDeliveryFailedUseResend")
            : translate(lang, "staff-administration-pages-forms:actionSaved"),
      );
      await auth.refresh();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <StaffLayout lang={lang} go={go} active="/staff/employees">
      <header className="workspace-page-heading">
        <h1>{translate(lang, "staff-administration-pages-forms:employeeManagement")}</h1>
      </header>
      <p>
        {translate(lang, "staff-administration-pages-forms:sensitiveActionsRequirePasswordAndMfaVerificationWithin")}
      </p>
      <AppLink className="text-link" go={go} href={withLang("/staff/security", lang)}>
        {translate(lang, "staff-administration-pages-forms:reauthenticateInStaffSecurity")}
      </AppLink>
      {!!error && <p role="alert">{securityFailure(error, lang)}</p>}
      {notice && <p role="status">{notice}</p>}
      <div className="security-grid">
        <section className="workspace-card">
          <h2>{translate(lang, "staff-administration-pages-forms:employees")}</h2>
          <form
            className="stack-form"
            onSubmit={(e) => {
              e.preventDefault();
              void list.refetch();
            }}
          >
            <TextField
              label={translate(lang, "staff-administration-pages-forms:searchNameOrEmail")}
              maxLength={100}
              value={filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value, page: 1 })}
            />
            <SelectField
              label={translate(lang, "staff-administration-pages-forms:role")}
              value={filters.role}
              onChange={(e) => setFilters({ ...filters, role: e.target.value, page: 1 })}
            >
              <option value="">{translate(lang, "staff-administration-pages-forms:all")}</option>
              {roles.map((r) => (
                <option key={r} value={r}>
                  {roleName(r, lang)}
                </option>
              ))}
            </SelectField>
            <SelectField
              label={translate(lang, "staff-administration-pages-forms:status")}
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
            >
              <option value="">{translate(lang, "staff-administration-pages-forms:all")}</option>
              <option value="active">{translate(lang, "staff-administration-pages-forms:active")}</option>
              <option value="suspended">{translate(lang, "staff-administration-pages-forms:suspended")}</option>
            </SelectField>
            <button>{translate(lang, "staff-administration-pages-forms:refresh")}</button>
          </form>
          {list.error && <p role="alert">{securityFailure(list.error, lang)}</p>}
          {list.isPending && <p role="status">{translate(lang, "staff-administration-pages-forms:loading")}</p>}
          <ul className="employee-list">
            {list.data?.items.map((u) => (
              <li key={u.id}>
                <button
                  className="text-link"
                  onClick={() => {
                    setSelected(u.id);
                    setLookupEmail("");
                  }}
                >
                  <bdi>
                    {u.name} · {u.email}
                  </bdi>
                </button>
                <p>
                  {roleName(u.role, lang)} ·{" "}
                  {u.suspendedAt ? translate(lang, "staff-administration-pages-forms:suspended") : translate(lang, "staff-administration-pages-forms:active")}
                </p>
              </li>
            ))}
          </ul>
          {list.data && !list.data.items.length && <p>{translate(lang, "staff-administration-pages-forms:noResults")}</p>}
          <Pager data={list.data} lang={lang} change={(page) => setFilters({ ...filters, page })} />
        </section>
        <section className="workspace-card">
          <h2>{translate(lang, "staff-administration-pages-forms:inviteANewEmployee")}</h2>
          <form
            className="stack-form"
            onSubmit={(e) => {
              e.preventDefault();
              request(
                "staff/invitations",
                { email, role: inviteRole, lang },
                translate(lang, "staff-administration-pages-forms:confirmInvitation"),
              );
            }}
          >
            <TextField
              label={translate(lang, "staff-administration-pages-forms:invitationEmail")}
              type="email"
              dir="ltr"
              required
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <SelectField
              label={translate(lang, "staff-administration-pages-forms:invitationRole")}
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
            >
              {roles.map((r) => (
                <option key={r} value={r}>
                  {roleName(r, lang)}
                </option>
              ))}
            </SelectField>
            <TextAreaField
              label={translate(lang, "staff-administration-pages-forms:actionReasonAtLeast10Characters")}
              required
              minLength={10}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            <button className="button button-primary" disabled={busy}>
              {translate(lang, "staff-administration-pages-forms:createInvitation")}
            </button>
          </form>
          <h2>{translate(lang, "staff-administration-pages-forms:explicitlyPromoteAnExistingAccount")}</h2>
          <form
            className="stack-form"
            onSubmit={(e) => {
              e.preventDefault();
              setSelected("");
              setLookupEmail(lookup.trim().toLowerCase());
            }}
          >
            <TextField
              label={translate(lang, "staff-administration-pages-forms:existingAccountEmail")}
              required
              type="email"
              maxLength={254}
              value={lookup}
              onChange={(e) => setLookup(e.target.value)}
            />
            <button>{translate(lang, "staff-administration-pages-forms:reviewAccount")}</button>
          </form>
          <p>
            {translate(lang, "staff-administration-pages-forms:passwordProfileAndInquiriesArePreserved")}
          </p>
        </section>
      </div>
      {(selected || lookupEmail) && (
        <section className="workspace-card">
          <h2>{translate(lang, "staff-administration-pages-forms:accountDetails")}</h2>
          {detail.error && <p role="alert">{securityFailure(detail.error, lang)}</p>}
          {detail.data && (
            <>
              <p>
                <bdi>
                  {detail.data.name} · {detail.data.email}
                </bdi>
              </p>
              <p>
                {roleName(detail.data.role, lang)} ·{" "}
                {detail.data.mfaEnrolled
                  ? translate(lang, "staff-administration-pages-forms:mfaEnrolled")
                  : translate(lang, "staff-administration-pages-forms:mfaEnrollmentRequired")}
              </p>
              <p>
                {translate(lang, "staff-administration-pages-forms:version")} {detail.data.version}
              </p>
              <SelectField
                label={translate(lang, "staff-administration-pages-forms:newRole")}
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
              >
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {roleName(r, lang)}
                  </option>
                ))}
              </SelectField>
              <div className="page-actions">
                {(detail.data.role === "customer"
                  ? ["promote"]
                  : [
                      "role",
                      detail.data.suspendedAt ? "activate" : "suspend",
                      "revoke_sessions",
                      "reset_mfa",
                    ]
                ).map((a) => (
                  <button
                    key={a}
                    className="button button-secondary"
                    disabled={busy || reason.trim().length < 10}
                    onClick={() =>
                      request(
                        `staff/employees/${detail.data!.id}/actions`,
                        {
                          version: detail.data!.version,
                          action: a,
                          ...(["role", "promote"].includes(a) ? { role: targetRole } : {}),
                          ...(a === "promote" ? { expectedRole: "customer" } : {}),
                        },
                        {
                          promote: translate(lang, "staff-administration-pages-forms:confirmAccountPromotion"),
                          role: translate(lang, "staff-administration-pages-forms:confirmRoleChange"),
                          activate: translate(lang, "staff-administration-pages-forms:confirmReactivation"),
                          suspend: translate(lang, "staff-administration-pages-forms:confirmSuspension"),
                          revoke_sessions: translate(lang, "staff-administration-pages-forms:confirmSessionRevocation"),
                          reset_mfa: translate(lang, "staff-administration-pages-forms:confirmMfaReset"),
                        }[a] || a,
                      )
                    }
                  >
                    {
                      {
                        promote: translate(lang, "staff-administration-pages-forms:promoteToStaff"),
                        role: translate(lang, "staff-administration-pages-forms:changeRole"),
                        activate: translate(lang, "staff-administration-pages-forms:reactivate"),
                        suspend: translate(lang, "staff-administration-pages-forms:suspend"),
                        revoke_sessions: translate(lang, "staff-administration-pages-forms:revokeSessions"),
                        reset_mfa: translate(lang, "staff-administration-pages-forms:resetMfa"),
                      }[a]
                    }
                  </button>
                ))}
              </div>
              <button onClick={() => detail.refetch()}>
                {translate(lang, "staff-administration-pages-forms:refreshDetails")}
              </button>
            </>
          )}
        </section>
      )}
      <section className="workspace-card">
        <h2>{translate(lang, "staff-administration-pages-forms:recentInvitations")}</h2>
        {invitations.error && <p role="alert">{securityFailure(invitations.error, lang)}</p>}
        <ul className="employee-list">
          {invitations.data?.items.map((i) => (
            <li key={i.id}>
              <bdi>{i.email}</bdi> · {roleName(i.role, lang)}
              <p>
                {i.consumedAt
                  ? translate(lang, "staff-administration-pages-forms:accepted")
                  : i.revokedAt
                    ? translate(lang, "staff-administration-pages-forms:revoked")
                    : Date.parse(i.expiresAt) <= Date.now()
                      ? translate(lang, "staff-administration-pages-forms:expired")
                      : translate(lang, "staff-administration-pages-forms:pending")}
              </p>
              {!i.consumedAt && !i.revokedAt && (
                <div className="page-actions">
                  {["resend", "revoke"].map((a) => (
                    <button
                      key={a}
                      disabled={busy || reason.trim().length < 10}
                      onClick={() =>
                        request(
                          `staff/invitations/${i.id}/actions`,
                          { action: a, lang },
                          a === "resend"
                            ? translate(lang, "staff-administration-pages-forms:confirmRenewedInvitation")
                            : translate(lang, "staff-administration-pages-forms:confirmInvitationRevocation"),
                          i.email,
                        )
                      }
                    >
                      {a === "resend"
                        ? translate(lang, "staff-administration-pages-forms:resend")
                        : translate(lang, "staff-administration-pages-forms:revokeInvitation")}
                    </button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
      <Pager data={invitations.data} lang={lang} change={setInvitationPage} />
      <dialog
        ref={dialog}
        className="workflow-dialog staff-administration-dialog"
        aria-labelledby="employee-confirm-title"
        onClose={() => {
          setPending(null);
          focus.current?.focus();
        }}
        onCancel={(e) => {
          if (busy) e.preventDefault();
          else setPending(null);
        }}
      >
        <h2 id="employee-confirm-title">{pending?.title}</h2>
        <p>
          {translate(lang, "staff-administration-pages-forms:theReasonIsRecordedAndSessionsMayBe")}
        </p>
        <p>
          <bdi>{pending?.target}</bdi>
        </p>
        <p>{reason}</p>
        {!!error && <p role="alert">{securityFailure(error, lang)}</p>}
        <div className="page-actions">
          <button disabled={busy} onClick={() => setPending(null)}>
            {translate(lang, "staff-administration-pages-forms:cancel")}
          </button>
          <button className="button button-primary" disabled={busy} onClick={confirm}>
            {busy ? translate(lang, "staff-administration-pages-forms:saving") : translate(lang, "staff-administration-pages-forms:confirmAction")}
          </button>
        </div>
      </dialog>
    </StaffLayout>
  );
}
export function AuditPage({ lang, go }: Props) {
  const [form, setForm] = useState({ actor: "", action: "", target: "", from: "", to: "" }),
    [filters, setFilters] = useState<Record<string, string | number>>({ page: 1 });
  const query = useSecurityQuery<Page<AuditEvent>>(`staff/audit?${params(filters)}`, "audit:read");
  return (
    <StaffLayout lang={lang} go={go} active="/staff/audit-log">
      <header className="workspace-page-heading">
        <h1>{translate(lang, "staff-administration-pages-forms:auditLog")}</h1>
      </header>
      <p>
        {translate(lang, "staff-administration-pages-forms:staffSecurityEditorialAndInquiryHistoryHistoricalRecords")}
      </p>
      <form
        className="security-grid"
        onSubmit={(e) => {
          e.preventDefault();
          setFilters({
            ...form,
            from: form.from ? new Date(form.from).toISOString() : "",
            to: form.to ? new Date(form.to).toISOString() : "",
            page: 1,
          });
        }}
      >
        {(
          [
            ["actor", translate(lang, "staff-administration-pages-forms:actorId")],
            ["action", translate(lang, "staff-administration-pages-forms:exactAction")],
            ["target", translate(lang, "staff-administration-pages-forms:exactTarget")],
            ["from", translate(lang, "staff-administration-pages-forms:fromDate")],
            ["to", translate(lang, "staff-administration-pages-forms:toDate")],
          ] as const
        ).map(([k, label]) => (
          <TextField
            key={k}
            label={label}
            type={k === "from" || k === "to" ? "datetime-local" : "text"}
            value={form[k]}
            onChange={(e) => setForm({ ...form, [k]: e.target.value })}
          />
        ))}
        <button className="button button-secondary">
          {translate(lang, "staff-administration-pages-forms:applyFilters")}
        </button>
      </form>
      {query.isPending && <p role="status">{translate(lang, "staff-administration-pages-forms:loading")}</p>}
      {query.error && (
        <p role="alert">
          {securityFailure(query.error, lang)}{" "}
          <button onClick={() => query.refetch()}>{translate(lang, "staff-administration-pages-forms:retry")}</button>
        </p>
      )}
      <ul className="audit-list">
        {query.data?.items.map((e) => (
          <li className="workspace-card" key={e.id}>
            <h2>
              <bdi>{e.action}</bdi>
            </h2>
            <time dateTime={e.createdAt}>
              {new Date(e.createdAt).toLocaleString(dateLocale[lang])}
            </time>
            <p>
              {translate(lang, "staff-administration-pages-forms:actor")}{" "}
              <bdi>
                {e.actorId || "operator"} ({e.actorRole})
              </bdi>
            </p>
            <p>
              {translate(lang, "staff-administration-pages-forms:target")} <bdi>{e.target}</bdi>
            </p>
            <p>
              {translate(lang, "staff-administration-pages-forms:requestId")}{" "}
              <bdi>{e.requestId || translate(lang, "staff-administration-pages-forms:historicalEvent")}</bdi>
            </p>
            <dl>
              {Object.entries(e.changes).map(([k, v]) => (
                <div key={k}>
                  <dt>
                    <bdi>{k}</bdi>
                  </dt>
                  <dd>{String(v ?? "—")}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      {query.data && !query.data.items.length && (
        <p>{translate(lang, "staff-administration-pages-forms:noMatchingRecords")}</p>
      )}
      <Pager data={query.data} lang={lang} change={(page) => setFilters({ ...filters, page })} />
    </StaffLayout>
  );
}
