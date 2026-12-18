import { translate } from "../translations";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth, useLogout, authFailure } from "../hooks/auth/queries";
import { useSecurityQuery, useSecurityAction } from "../hooks/staff-security/queries";
import {
  securityWrite,
  type SecurityStatus,
  type Enrollment,
  type SecurityResult,
} from "../services/staff-security";
import { TextField, PasswordField, SelectField } from "../components/FormFields";
import AppLink from "../components/AppLink";
import { msg, withLang, type Lang } from "../i18n";
import { ApiError } from "../services/api";
export function securityFailure(error: unknown, lang: Lang) {
  const code = error instanceof ApiError ? (error.details as any)?.code : "";
  const messages: Record<string, [string, string, string]> = {
    MFA_REQUIRED: ["أكمل التحقق بخطوتين أولًا.", "Complete MFA first.", "Schließen Sie zuerst die Zwei-Faktor-Authentifizierung ab."],
    MFA_INVALID: [
      "الرمز غير صحيح أو استُخدم. انتظر الرمز التالي أو استخدم رمز استرداد آخر.",
      "The code is invalid or already used. Wait for the next code or use another recovery code.", "Der Code ist ungültig oder wurde bereits verwendet. Warten Sie auf den nächsten Code oder nutzen Sie einen anderen Wiederherstellungscode.",
    ],
    MFA_EXPIRED: [
      "انتهت مهلة الإعداد. ابدأ من جديد أو سجل الدخول مجددًا.",
      "Setup expired. Start again or sign in again.", "Die Einrichtung ist abgelaufen. Starten Sie erneut oder melden Sie sich erneut an.",
    ],
    REAUTH_REQUIRED: [
      "أكد كلمة المرور والتحقق الثاني من أمان الموظف ثم أعد المحاولة.",
      "Confirm your password and MFA in Staff security, then retry.", "Bestätigen Sie Passwort und zweiten Faktor im Sicherheitsbereich für Mitarbeitende und versuchen Sie es erneut.",
    ],
    STAFF_SUSPENDED: [
      "الحساب موقوف. راجع مسؤول VOIC.",
      "This account is suspended. Contact a VOIC administrator.", "Dieses Konto ist gesperrt. Wenden Sie sich an die VOIC-Administration.",
    ],
    LAST_ADMINISTRATOR: [
      "يجب الإبقاء على مسؤول نشط واحد على الأقل.",
      "At least one active administrator must remain.", "Mindestens ein aktives Administratorkonto muss bestehen bleiben.",
    ],
    EMPLOYEE_CONFLICT: [
      "تغير الحساب. حدّث التفاصيل وراجع الإجراء.",
      "The account changed. Refresh its details and review the action.", "Das Konto wurde geändert. Aktualisieren Sie seine Angaben und prüfen Sie die Aktion erneut.",
    ],
    INVITATION_EXISTS: [
      "الحساب أو الدعوة موجودان. راجع الحساب أو الدعوة الحالية.",
      "This account or invitation already exists. Review the existing record.", "Das Konto oder die Einladung besteht bereits. Prüfen Sie den bestehenden Eintrag.",
    ],
    MFA_SELF_RESET: [
      "استبدل عامل حسابك من أمان الموظف مع إثبات العامل الحالي.",
      "Replace your own factor in Staff security using existing-factor proof.", "Wechseln Sie Ihren zweiten Faktor im Sicherheitsbereich und bestätigen Sie den Wechsel mit dem bisherigen Faktor.",
    ],
  };
  return messages[code] ? messages[code]![lang === "ar" ? 0 : lang === "de" ? 2 : 1] : authFailure(error, lang);
}
type Props = { lang: Lang; go: (href: string) => void };
export function StaffSecurityPage({ lang, go }: Props) {
  const auth = useAuth(),
    logout = useLogout(),
    action = useSecurityAction(),
    query = useSecurityQuery<SecurityStatus>("staff-security/status");
  const [password, setPassword] = useState(""),
    [newPassword, setNewPassword] = useState(""),
    [code, setCode] = useState(""),
    [recovery, setRecovery] = useState(false),
    [enrollment, setEnrollment] = useState<Enrollment | null>(null),
    [codes, setCodes] = useState<string[] | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(null),
    [success, setSuccess] = useState(false),
    [mode, setMode] = useState("reauthenticate");
  const identity = useRef<string | null>(null);
  useEffect(() => {
    const u = auth.session?.user ? `${auth.session.user.id}:${auth.session.user.role}` : undefined;
    if (!auth.pending && u !== identity.current) {
      setPassword("");
      setNewPassword("");
      setCode("");
      setEnrollment(null);
      setCodes(null);
      setError(null);
      identity.current = u || null;
    }
  }, [auth.session?.user?.id, auth.pending]);
  useEffect(() => {
    if (!enrollment) return;
    const timer = setTimeout(
      () => setEnrollment(null),
      Math.max(0, Date.parse(enrollment.expiresAt) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [enrollment]);
  const user = auth.session?.user,
    restricted = auth.session?.staffAuth !== "complete";
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setSuccess(false);
    try {
      const proof = recovery ? { recoveryCode: code.trim() } : { code: code.trim() };
      if (enrollment) {
        const r = await action<SecurityResult>(
          "staff-security/enrollment/confirm",
          { code: code.trim() },
          true,
        );
        setEnrollment(null);
        setCodes(r.recoveryCodes || null);
      } else if (restricted && query.data?.enrolled) {
        await action("staff-security/challenge", proof, true);
        setSuccess(true);
      } else if (!query.data?.enrolled || mode === "replace")
        setEnrollment(
          await action<Enrollment>("staff-security/enrollment", {
            password,
            ...(query.data?.enrolled ? proof : {}),
          }),
        );
      else {
        const r = await action<SecurityResult>(
          `staff-security/${mode === "recovery" ? "recovery-codes" : mode}`,
          { password, ...proof, ...(mode === "password" ? { newPassword } : {}) },
          true,
        );
        setCodes(r.recoveryCodes || null);
        setSuccess(true);
      }
      setPassword("");
      setCode("");
      setNewPassword("");
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  if (!auth.pending && (!user || user.role === "customer"))
    return (
      <main className="section-pad access-page">
        <h1>{translate(lang, "staff-security-pages-forms:staffSecurity")}</h1>
        <AppLink
          go={go}
          href={withLang(user ? "/account" : "/login?returnTo=%2Fstaff%2Fsecurity", lang)}
        >
          {translate(lang, "staff-security-pages-forms:signInToYourStaffAccount")}
        </AppLink>
      </main>
    );
  if (auth.session?.staffAuth === "suspended")
    return (
      <main className="section-pad">
        <h1>{translate(lang, "staff-security-pages-forms:accountSuspended")}</h1>
        <p>{translate(lang, "staff-security-pages-forms:contactAVoicAdministrator")}</p>
        <button
          onClick={async () => {
            await logout.mutateAsync();
            go(withLang("/login", lang));
          }}
        >
          {translate(lang, "staff-security-pages-forms:logOut")}
        </button>
      </main>
    );
  return (
    <main className="section-pad">
      <section className="security-panel auth-card">
        <p className="eyebrow">VOIC</p>
        <h1>{translate(lang, "staff-security-pages-forms:staffSecurityAndMfa")}</h1>
        {auth.pending && <p role="status">{translate(lang, "staff-security-pages-forms:checking")}</p>}
        {user && (
          <p>
            <bdi>{user.email}</bdi>
          </p>
        )}
        {user && auth.session?.staffAuth === "verify_email" ? (
          <AppLink go={go} href={withLang("/verify-email?returnTo=%2Fstaff%2Fsecurity", lang)}>
            {translate(lang, "staff-security-pages-forms:verifyYourEmailFirst")}
          </AppLink>
        ) : (
          <>
            {restricted && !codes && (
              <p>
                {translate(lang, "staff-security-pages-forms:thisSessionIsRestrictedForFiveMinutesStaff")}
              </p>
            )}
            {!!error && <p role="alert">{securityFailure(error, lang)}</p>}
            {query.error && (
              <div role="alert">
                {securityFailure(query.error, lang)}{" "}
                <button onClick={() => query.refetch()}>
                  {translate(lang, "staff-security-pages-forms:retry")}
                </button>
              </div>
            )}
            {codes ? (
              <section aria-label={translate(lang, "staff-security-pages-forms:recoveryCodes")}>
                <h2>{translate(lang, "staff-security-pages-forms:storeTheseCodesPrivately")}</h2>
                <p>
                  {translate(lang, "staff-security-pages-forms:theseAppearOnlyOnceEachCodeWorksOnce")}
                </p>
                <ul className="recovery-codes" dir="ltr">
                  {codes.map((c) => (
                    <li key={c}>
                      <code>{c}</code>
                    </li>
                  ))}
                </ul>
                <button
                  className="button button-primary"
                  onClick={() => {
                    setCodes(null);
                    go(withLang("/staff", lang));
                  }}
                >
                  {translate(lang, "staff-security-pages-forms:iStoredTheCodesSecurely")}
                </button>
              </section>
            ) : (
              query.data && (
                <form className="stack-form" onSubmit={submit}>
                  {enrollment ? (
                    <>
                      <h2>{translate(lang, "staff-security-pages-forms:connectYourAuthenticator")}</h2>
                      <img
                        width="260"
                        height="260"
                        src={enrollment.qr}
                        alt={translate(lang, "staff-security-pages-forms:authenticatorSetupQrCode")}
                      />
                      <p>
                        {translate(lang, "staff-security-pages-forms:privateManualSetupKey")}{" "}
                        <code className="private-secret" dir="ltr">
                          {enrollment.secret}
                        </code>
                      </p>
                      <p>
                        {translate(lang, "staff-security-pages-forms:enterTheCodeToActivateMfaThisStep")}
                      </p>
                    </>
                  ) : (
                    <>
                      {!restricted && query.data.enrolled && (
                        <>
                          <p>
                            {translate(lang, "staff-security-pages-forms:remainingRecoveryCodes")}{" "}
                            {query.data.recoveryRemaining}
                          </p>
                          <SelectField
                            label={translate(lang, "staff-security-pages-forms:securityAction")}
                            value={mode}
                            onChange={(e) => {
                              setMode(e.target.value);
                              setCode("");
                              setPassword("");
                            }}
                          >
                            <option value="reauthenticate">
                              {translate(lang, "staff-security-pages-forms:reauthenticateForSensitiveActions")}
                            </option>
                            <option value="replace">
                              {translate(lang, "staff-security-pages-forms:replaceAuthenticator")}
                            </option>
                            <option value="recovery">
                              {translate(lang, "staff-security-pages-forms:regenerateRecoveryCodes")}
                            </option>
                            <option value="password">
                              {translate(lang, "staff-security-pages-forms:changePassword")}
                            </option>
                          </SelectField>
                          <p>
                            {translate(lang, "staff-security-pages-forms:replacementPasswordChangesAndCodeRegenerationRevokeOther")}
                          </p>
                        </>
                      )}
                      {(!restricted || !query.data.enrolled) && (
                        <PasswordField
                          lang={lang}
                          label={translate(lang, "staff-security-pages-forms:currentPassword")}
                          required
                          maxLength={128}
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                      )}
                      {!restricted && mode === "password" && (
                        <PasswordField
                          lang={lang}
                          label={translate(lang, "staff-security-pages-forms:newPassword")}
                          required
                          minLength={15}
                          maxLength={128}
                          autoComplete="new-password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                        />
                      )}
                      {query.data.enrolled && (
                        <label>
                          <input
                            type="checkbox"
                            checked={recovery}
                            onChange={(e) => {
                              setRecovery(e.target.checked);
                              setCode("");
                            }}
                          />{" "}
                          {translate(lang, "staff-security-pages-forms:useARecoveryCodeInstead")}
                        </label>
                      )}
                    </>
                  )}
                  {(enrollment || query.data.enrolled) && (
                    <TextField
                      label={
                        recovery && !enrollment
                          ? translate(lang, "staff-security-pages-forms:recoveryCode")
                          : translate(lang, "staff-security-pages-forms:authenticatorCode")
                      }
                      dir="ltr"
                      autoComplete="one-time-code"
                      inputMode={recovery && !enrollment ? "text" : "numeric"}
                      required
                      maxLength={recovery && !enrollment ? 35 : 6}
                      pattern={
                        recovery && !enrollment ? "[a-f0-9]{8}(-[a-f0-9]{8}){3}" : "[0-9]{6}"
                      }
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                    />
                  )}
                  <button className="button button-primary" disabled={busy || auth.pending}>
                    {busy
                      ? translate(lang, "staff-security-pages-forms:verifying")
                      : enrollment
                        ? translate(lang, "staff-security-pages-forms:confirmEnrollment")
                        : !query.data.enrolled
                          ? translate(lang, "staff-security-pages-forms:startMfaSetup")
                          : translate(lang, "staff-security-pages-forms:confirm")}
                  </button>
                  {enrollment && (
                    <button
                      type="button"
                      className="text-link"
                      onClick={() => {
                        setEnrollment(null);
                        setCode("");
                      }}
                    >
                      {translate(lang, "staff-security-pages-forms:cancelSetup")}
                    </button>
                  )}
                </form>
              )
            )}
            {success && !codes && (
              <p role="status">{translate(lang, "staff-security-pages-forms:verificationCompleted")}</p>
            )}
            {!restricted && !codes && (
              <AppLink className="button button-secondary" go={go} href={withLang("/staff", lang)}>
                {translate(lang, "staff-security-pages-forms:staffWorkspace")}
              </AppLink>
            )}
          </>
        )}
        <button
          className="text-link"
          disabled={busy || logout.isPending}
          onClick={async () => {
            try {
              await logout.mutateAsync();
              go(withLang("/login", lang));
            } catch (e) {
              setError(e);
            }
          }}
        >
          {translate(lang, "staff-security-pages-forms:logOut")}
        </button>
      </section>
    </main>
  );
}
export function StaffInvitationPage({ lang, go }: Props) {
  const request=useRef<AbortController|null>(null),identity=useRef<string|undefined>(undefined);
  const auth = useAuth(),
    [token, setToken] = useState(
      () => new URLSearchParams(window.location.hash.slice(1)).get("token") || "",
    ),
    [name, setName] = useState(""),
    [country, setCountry] = useState(""),
    [password, setPassword] = useState(""),
    [error, setError] = useState<unknown>(null),
    [busy, setBusy] = useState(false),
    [done, setDone] = useState(false);
  useEffect(()=>()=>request.current?.abort(),[]);
  useEffect(()=>{
    if(auth.pending||!auth.session)return;
    const u=auth.session.user,next=u?`${u.id}:${u.role}`:"anonymous";
    if(identity.current!==undefined&&identity.current!==next){request.current?.abort();setToken("");setPassword("");setName("");setCountry("");setDone(false);setError(null);setBusy(false);}
    identity.current=next;
  },[auth.pending,auth.session?.user?.id,auth.session?.user?.role]);
  useEffect(() => {
    const readInvitation = () => {
      const next = new URLSearchParams(window.location.hash.slice(1)).get("token");
      if (!next) return;
      request.current?.abort();
      request.current = null;
      setToken(next);
      setName("");
      setCountry("");
      setPassword("");
      setError(null);
      setBusy(false);
      setDone(false);
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + window.location.search,
      );
    };
    readInvitation();
    window.addEventListener("hashchange", readInvitation);
    return () => window.removeEventListener("hashchange", readInvitation);
  }, []);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const controller=new AbortController();request.current=controller;
    try {
      const csrf=await auth.csrf();if(controller.signal.aborted)return;
      await securityWrite(
        "staff-invitation/accept",
        { token, name, country, password },
        csrf,controller.signal,
      );
      if(controller.signal.aborted)return;
      setToken("");
      setPassword("");
      setDone(true);
    } catch (e) {
      if(!controller.signal.aborted)setError(e);
    } finally {
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }
  return (
    <main className="section-pad">
      <section className="security-panel auth-card">
        <h1>{translate(lang, "staff-security-pages-forms:acceptStaffInvitation")}</h1>
        <p>
          {translate(lang, "staff-security-pages-forms:setYourOwnPasswordMfaEnrollmentIsRequired")}
        </p>
        {!!error && <p role="alert">{securityFailure(error, lang)}</p>}
        {done ? (
          <>
            <p role="status">
              {translate(lang, "staff-security-pages-forms:yourAccountIsReadySignInAndComplete")}
            </p>
            <AppLink go={go} href={withLang("/login", lang)}>
              {translate(lang, "staff-security-pages-forms:signIn")}
            </AppLink>
          </>
        ) : !token ? (
          <p role="alert">
            {translate(lang, "staff-security-pages-forms:openAValidInvitationLinkFromItsMessage")}
          </p>
        ) : (
          <form className="stack-form" onSubmit={submit}>
            <TextField
              label={translate(lang, "staff-security-pages-forms:name")}
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <TextField
              label={translate(lang, "staff-security-pages-forms:country")}
              required
              maxLength={100}
              value={country}
              onChange={(e) => setCountry(e.target.value)}
            />
            <PasswordField
              lang={lang}
              label={translate(lang, "staff-security-pages-forms:password")}
              required
              minLength={15}
              maxLength={128}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button className="button button-primary" disabled={busy || auth.pending}>
              {translate(lang, "staff-security-pages-forms:acceptInvitation")}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
