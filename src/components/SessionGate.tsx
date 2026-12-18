import { localized } from "../translations";
import type { ReactNode } from "react";
import { useAuth } from "../hooks/auth/queries";
import { msg, withLang, type Lang } from "../i18n";
import AppLink from "./AppLink";

export default function SessionGate({
  lang,
  go,
  staff = false,
  inquiries = false,
  content = false,
  administration = false,
  security = false,
  children,
}: {
  lang: Lang;
  go: (href: string) => void;
  staff?: boolean;
  inquiries?: boolean;
  content?: boolean;
  administration?: boolean;
  security?: boolean;
  children: ReactNode;
}) {
  const auth = useAuth(),
    user = auth.session?.user;
  if (auth.pending)
    return (
      <main className="section-pad" role="status">
        {msg(lang, localized("session-gate:checkingSession"))}
      </main>
    );
  if (auth.error || !auth.session)
    return (
      <main className="section-pad" role="alert">
        {msg(lang, localized("session-gate:theSessionCouldNotBeChecked"))}
        <button onClick={auth.retry}>{msg(lang, localized("session-gate:retry"))}</button>
      </main>
    );
  if (!user)
    return (
      <main className="access-page section-pad">
        <div>
          <h1>{msg(lang, localized("session-gate:signInToContinue"))}</h1>
          <AppLink
            className="button button-primary"
            go={go}
            href={withLang(
              `/login?returnTo=${encodeURIComponent(window.location.pathname + window.location.search)}${auth.session.sessionExpired ? "&expired=1" : ""}`,
              lang,
            )}
          >
            {msg(lang, localized("session-gate:signIn"))}
          </AppLink>
        </div>
      </main>
    );
  if (staff && user.role !== "customer" && !security && auth.session.staffAuth !== "complete")
    return (
      <main className="access-page section-pad">
        <section>
          <h1>{msg(lang, localized("session-gate:completeStaffVerification"))}</h1>
          <p>
            {msg(lang, localized("session-gate:thisSessionIsRestrictedCompleteVerificationToAccess"))}
          </p>
          <AppLink
            className="button button-primary"
            go={go}
            href={withLang("/staff/security", lang)}
          >
            {msg(lang, localized("session-gate:staffSecurity"))}
          </AppLink>
        </section>
      </main>
    );
  if (
    staff
      ? user.role === "customer" ||
        (inquiries && user.role === "content_editor") ||
        (content && user.role === "sales") ||
        (administration && user.role !== "administrator")
      : user.role !== "customer"
  )
    return (
      <main className="access-page access-denied section-pad" aria-labelledby="access-denied-title">
        <section className="access-denied-card">
          <p className="eyebrow">VOIC</p>
          <h1 id="access-denied-title">
            {msg(lang, localized("session-gate:youDoNotHaveAccessToThisWorkspace"))}
          </h1>
          <p>
            {msg(lang, localized("session-gate:thisWorkspaceRequiresADifferentRoleYouCan"))}
          </p>
          <AppLink
            className="button button-primary"
            go={go}
            href={withLang(user.role === "customer" ? "/account" : "/staff", lang)}
          >
            {user.role === "customer"
              ? msg(lang, localized("session-gate:returnToMyAccount"))
              : msg(lang, localized("session-gate:returnToMyWorkspace"))}
          </AppLink>
        </section>
      </main>
    );
  return <div key={`${user.id}:${user.role}:${auth.epoch}`}>{children}</div>;
}
