import { translate } from "../translations";
import { useEffect, useState } from "react";
import { TextField } from "./FormFields";
import { useAuthAction, authFailure } from "../hooks/auth/queries";
import { resendEmailCode, type EmailChallenge } from "../services/auth";
import { normalizeEmailCode } from "../utils/emailCode";
import { type Lang } from "../i18n";

export function EmailCodeEntry({
  challenge,
  lang,
  pending,
  error,
  confirm,
  replaced,
}: {
  challenge: EmailChallenge;
  lang: Lang;
  pending: boolean;
  error: unknown;
  confirm: (code: string) => Promise<void>;
  replaced: (next: EmailChallenge) => void;
}) {
  const [code, setCode] = useState(""),
    [now, setNow] = useState(Date.now());
  const resend = useAuthAction(resendEmailCode);
  useEffect(() => {
    setCode("");
    resend.reset();
  }, [challenge.challengeId]);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const wait = Math.max(0, Math.ceil((Date.parse(challenge.resendAt) - now) / 1000));
  const expired = Date.parse(challenge.expiresAt) <= now;
  return (
    <>
      <p>
        {translate(lang, "email-code-entry:recipient")}{" "}
        <bdi dir="ltr">{challenge.recipient}</bdi>.
      </p>
      <form
        className="stack-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (pending || expired || !/^[0-9]{8}$/.test(code)) return;
          try {
            await confirm(code);
            setCode("");
          } catch {
            /* Safe mutation error below. */
          }
        }}
      >
        <TextField
          label={translate(lang, "email-code-entry:code")}
          className="email-code-input"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          dir="ltr"
          maxLength={8}
          minLength={8}
          pattern="[0-9]{8}"
          required
          value={code}
          onChange={(e) => setCode(normalizeEmailCode(e.target.value).slice(0, 8))}
          onPaste={(e) => {
            e.preventDefault();
            setCode(normalizeEmailCode(e.clipboardData.getData("text")).slice(0, 8));
          }}
          hint={translate(lang, "email-code-entry:hint")}
          error={error ? authFailure(error, lang) : undefined}
        />
        {expired && (
          <p role="alert">
            {translate(lang, "email-code-entry:expired")}
          </p>
        )}
        <button className="button button-primary" disabled={pending || resend.isPending || expired}>
          {pending
            ? translate(lang, "email-code-entry:verifying")
            : challenge.purpose === "verify"
              ? translate(lang, "email-code-entry:confirm")
              : translate(lang, "email-code-entry:confirmRecovery")}
        </button>
      </form>
      {resend.error && (
        <p className="inline-alert" role="alert">
          {authFailure(resend.error, lang)}
        </p>
      )}
      <button
        type="button"
        className="button button-secondary"
        disabled={wait > 0 || pending || resend.isPending}
        onClick={async () => {
          try {
            replaced(await resend.mutateAsync({ challengeId: challenge.challengeId }));
          } catch {
            /* Safe mutation error above. */
          }
        }}
      >
        {resend.isPending
          ? translate(lang, "email-code-entry:requesting")
          : wait > 0
            ? translate(lang, "email-code-entry:resendWaiting", { seconds: wait })
            : translate(lang, "email-code-entry:resend")}
      </button>
      <p className="form-hint">
        {translate(lang, "email-code-entry:latest")}
      </p>
    </>
  );
}
