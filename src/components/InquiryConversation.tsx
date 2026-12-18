import { dateLocale } from "../locale";
import { translate } from "../translations";
import { useEffect, useRef, useState } from "react";
import { TextAreaField, SelectField } from "./FormFields";
import { useWorkflowAction } from "../hooks/staff-inquiries/queries";
import { inquiryFailure } from "../hooks/inquiries/queries";
import { ApiError } from "../services/api";
import type { Inquiry, InquiryStatus, PageInfo } from "../services/inquiries";
import type { StaffInquiry, StaffAction, Reply } from "../services/staffInquiries";
import { inquiryStatus } from "../utils/inquiryLabels";
import { msg, type Lang } from "../i18n";
export function RecordPager({
  info,
  lang,
  onPage,
}: {
  info: PageInfo;
  lang: Lang;
  onPage: (page: number) => void;
}) {
  if (info.totalPages <= 1) return null;
  return (
    <div className="page-actions record-pager">
      <button
        type="button"
        className="button button-secondary"
        disabled={info.page <= 1}
        onClick={() => onPage(info.page - 1)}
      >
        {translate(lang, "inquiry-conversation-forms:previous")}
      </button>
      <bdi>
        {info.page} / {info.totalPages}
      </bdi>
      <button
        type="button"
        className="button button-secondary"
        disabled={info.page >= info.totalPages}
        onClick={() => onPage(info.page + 1)}
      >
        {translate(lang, "inquiry-conversation-forms:next")}
      </button>
    </div>
  );
}
export function InquiryConversation({
  record,
  lang,
  onPage,
}: {
  record: Inquiry;
  lang: Lang;
  onPage: (page: number) => void;
}) {
  return (
    <section className="workspace-section inquiry-conversation">
      <h2>{translate(lang, "inquiry-conversation-forms:conversationWithTheCompany")}</h2>
      {!record.messages.length ? (
        <p>{translate(lang, "inquiry-conversation-forms:noMessagesOnThisPage")}</p>
      ) : (
        <ol>
          {record.messages.map((m) => (
            <li key={m.id} className={`inquiry-message ${m.sender}`}>
              <strong>
                {m.sender === "staff"
                  ? translate(lang, "inquiry-conversation-forms:companyStaff")
                  : translate(lang, "inquiry-conversation-forms:customer")}
              </strong>
              <time dateTime={m.createdAt} dir="ltr">
                <bdi>{new Date(m.createdAt).toLocaleString(dateLocale[lang])}</bdi>
              </time>
              <p>{m.text}</p>
            </li>
          ))}
        </ol>
      )}
      <RecordPager info={record.messagePagination} lang={lang} onPage={onPage} />
    </section>
  );
}
export function WorkflowComposer({
  record,
  staff = false,
  lang,
  refresh,
  onApplied,
}: {
  record: Inquiry;
  staff?: boolean;
  lang: Lang;
  refresh: () => Promise<{ data?: Inquiry; error?: unknown }>;
  onApplied: () => void;
}) {
  const mutation = useWorkflowAction(staff),
    [text, setText] = useState(""),
    [note, setNote] = useState(""),
    [status, setStatus] = useState(""),
    [revision, setRevision] = useState(record.revision),
    [notice, setNotice] = useState(""),
    [uncertain, setUncertain] = useState(false),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState<StaffAction | null>(null);
  const dialog = useRef<HTMLDialogElement>(null),
    attempt = useRef<{ signature: string; body: StaffAction | Reply } | null>(null);
  const permissions = (record as StaffInquiry).permissions,
    open = !["draft", "closed", "cancelled"].includes(record.status),
    stale = revision !== record.revision;
  const busy = mutation.isPending || uncertain,
    allowed = staff ? permissions?.writesEnabled : open;
  useEffect(() => {
    if (confirm && !dialog.current?.open) dialog.current?.showModal();
  }, [confirm]);
  const success = (result: { record: Inquiry }, type: string) => {
    setRevision(result.record.revision);
    if (type === "note") setNote("");
    else setText("");
    setStatus("");
    attempt.current = null;
    setUncertain(false);
    setError("");
    setNotice(translate(lang, "inquiry-conversation-forms:savedSuccessfully"));
    onApplied();
  };
  const send = async (body: StaffAction | Reply) => {
    if (mutation.isPending) return;
    setError("");
    setNotice("");
    try {
      const result = await mutation.mutateAsync({ id: record.id, body });
      success(result, "type" in body ? body.type : "reply");
    } catch (e) {
      setError(inquiryFailure(e, lang));
      if (!(e instanceof ApiError) || e.status === 0 || e.status >= 500) setUncertain(true);
    }
  };
  const prepare = (internal = false) => {
    if (busy || stale) return;
    const type = internal ? "note" : status ? "status" : "message",
      value = internal ? note : text;
    if (
      (internal ||
        !staff ||
        !status ||
        ["awaiting_customer", "responded", "closed"].includes(status)) &&
      !value.trim()
    ) {
      setError(
        translate(lang, "inquiry-conversation-forms:enterExplanatoryTextInTheCorrespondingField"),
      );
      return;
    }
    const input = staff
      ? {
          revision,
          type,
          status: status && type === "status" ? (status as InquiryStatus) : undefined,
          text: value,
        }
      : { revision, text: value };
    const signature = JSON.stringify(input);
    const body =
      attempt.current?.signature === signature
        ? attempt.current.body
        : ({ ...input, key: crypto.randomUUID() } as StaffAction | Reply);
    attempt.current = { signature, body };
    if (staff && type === "status" && status === "closed") setConfirm(body as StaffAction);
    else void send(body);
  };
  const review = async () => {
    const result = await refresh();
    if (result.data) {
      setRevision(result.data.revision);
      setError("");
      setNotice(
        translate(lang, "inquiry-conversation-forms:recordRefreshedReviewStateAndMessagesYourUnsent"),
      );
    } else setError(inquiryFailure(result.error, lang));
  };
  return (
    <section className="workspace-section">
      {open && (
        <div className="page-actions">
          <button
            type="button"
            className="button button-secondary"
            disabled={mutation.isPending || uncertain}
            onClick={() => void review()}
          >
            {translate(lang, "inquiry-conversation-forms:refreshAndReviewKeepingText")}
          </button>
        </div>
      )}
      {open && stale && (
        <p role="alert">
          {translate(lang, "inquiry-conversation-forms:aNewUpdateArrivedReviewTheRecordBefore")}
        </p>
      )}
      <p role="status" aria-live="polite">
        {mutation.isPending ? translate(lang, "inquiry-conversation-forms:saving") : notice}
      </p>
      {error && <p role="alert">{error}</p>}
      {!open ? (
        <div>
          <p>{translate(lang, "inquiry-conversation-forms:thisInquiryIsReadOnly")}</p>
          {(text || note) && (
            <section className="retained-composer">
              <h2>
                {translate(lang, "inquiry-conversation-forms:unsentTextRetainedOnThisPage")}
              </h2>
              {text && (
                <>
                  <h3>{translate(lang, "inquiry-conversation-forms:unsentCustomerMessage")}</h3>
                  <pre>{text}</pre>
                </>
              )}
              {note && (
                <>
                  <h3>{translate(lang, "inquiry-conversation-forms:unsavedInternalNote")}</h3>
                  <pre>{note}</pre>
                </>
              )}
              <button
                className="button button-secondary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText([text, note].filter(Boolean).join("\n\n"));
                    setNotice(translate(lang, "inquiry-conversation-forms:unsentTextCopied"));
                  } catch {
                    setError(
                      translate(lang, "inquiry-conversation-forms:copyFailedSelectTheDisplayedTextAndCopy"),
                    );
                  }
                }}
              >
                {translate(lang, "inquiry-conversation-forms:copyUnsentText")}
              </button>
            </section>
          )}
        </div>
      ) : !allowed ? (
        <p>
          {translate(lang, "inquiry-conversation-forms:staffActionsAreUnavailableInThisEnvironment")}
        </p>
      ) : (
        <div className={staff ? "staff-message-grid" : ""}>
          <form
            className="workspace-form"
            onSubmit={(e) => {
              e.preventDefault();
              prepare();
            }}
          >
            <h2>
              {staff
                ? translate(lang, "inquiry-conversation-forms:customerVisibleMessage")
                : translate(lang, "inquiry-conversation-forms:sendAdditionalInformation")}
            </h2>
            <TextAreaField
              label={
                staff
                  ? translate(lang, "inquiry-conversation-forms:messageToCustomer")
                  : translate(lang, "inquiry-conversation-forms:yourReplyToTheCompany")
              }
              rows={5}
              maxLength={4000}
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={busy}
              hint={translate(lang, "inquiry-conversation-forms:plainTextUpTo4000CharactersTheOriginal")}
            />
            {staff && (
              <SelectField
                label={translate(lang, "inquiry-conversation-forms:nextStatus")}
                value={status}
                disabled={busy}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="">
                  {translate(lang, "inquiry-conversation-forms:messageOnlyKeepStatus")}
                </option>
                {status && !permissions.transitions.includes(status as InquiryStatus) && (
                  <option value={status} disabled>
                    {inquiryStatus(status, lang)} — {translate(lang, "inquiry-conversation-forms:unavailable")}
                  </option>
                )}
                {permissions.transitions.map((s) => (
                  <option key={s} value={s}>
                    {inquiryStatus(s, lang)}
                  </option>
                ))}
              </SelectField>
            )}
            <button
              className="button button-primary"
              disabled={
                busy ||
                stale ||
                (staff &&
                  (!permissions.canMessage ||
                    (!!status && !permissions.transitions.includes(status as InquiryStatus))))
              }
            >
              {staff
                ? translate(lang, "inquiry-conversation-forms:sendToCustomer")
                : translate(lang, "inquiry-conversation-forms:sendReply")}
            </button>
          </form>
          {staff && (
            <form
              className="workspace-form internal-note"
              onSubmit={(e) => {
                e.preventDefault();
                prepare(true);
              }}
            >
              <h2>{translate(lang, "inquiry-conversation-forms:privateInternalNote")}</h2>
              <p>
                {translate(lang, "inquiry-conversation-forms:visibleOnlyToAuthorizedStaffNeverSentTo")}
              </p>
              <TextAreaField
                label={translate(lang, "inquiry-conversation-forms:internalNoteText")}
                rows={5}
                required
                maxLength={4000}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                disabled={busy}
              />
              <button
                className="button button-secondary"
                disabled={busy || stale || !permissions.canNote}
              >
                {translate(lang, "inquiry-conversation-forms:saveInternalNote")}
              </button>
            </form>
          )}
        </div>
      )}
      {uncertain && (
        <div role="alert">
          <p>
            {translate(lang, "inquiry-conversation-forms:theResultIsUncertainCheckItBeforeRetrying")}
          </p>
          <button
            className="button button-secondary"
            disabled={mutation.isPending}
            onClick={async () => {
              const body = attempt.current?.body;
              if (!body) return;
              try {
                const r = await mutation.mutateAsync({
                  id: record.id,
                  body: { key: body.key },
                  resolve: true,
                });
                success(r, "type" in body ? body.type : "reply");
              } catch (e) {
                if (e instanceof ApiError && e.status === 404) {
                  setUncertain(false);
                  setNotice(
                    translate(lang, "inquiry-conversation-forms:noAcknowledgmentFoundYouCanRetryTheSame"),
                  );
                } else setError(inquiryFailure(e, lang));
              }
            }}
          >
            {translate(lang, "inquiry-conversation-forms:checkActionResult")}
          </button>
        </div>
      )}
      <dialog
        ref={dialog}
        aria-labelledby="close-inquiry-title"
        aria-describedby="close-inquiry-description"
        className="workflow-dialog"
        onCancel={() => setConfirm(null)}
        onClose={() => setConfirm(null)}
      >
        <h2 id="close-inquiry-title">
          {translate(lang, "inquiry-conversation-forms:confirmClosingInquiry")}
        </h2>
        <p id="close-inquiry-description">
          {translate(lang, "inquiry-conversation-forms:theInquiryBecomesReadOnlyClosingDoesNotMean")}
        </p>
        <div className="page-actions">
          <button
            className="button button-secondary"
            type="button"
            onClick={() => dialog.current?.close()}
          >
            {translate(lang, "inquiry-conversation-forms:cancel")}
          </button>
          <button
            className="button button-primary"
            type="button"
            onClick={() => {
              const body = confirm;
              dialog.current?.close();
              if (body) void send(body);
            }}
          >
            {translate(lang, "inquiry-conversation-forms:confirmClose")}
          </button>
        </div>
      </dialog>
    </section>
  );
}
