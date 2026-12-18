import { localized } from "../translations";
import AppLink from "../components/AppLink";
import { StatusBadge } from "../components/Feedback";
import { msg, withLang, type Lang } from "../i18n";

export default function StaffAccessPage({ lang, go }: { lang: Lang; go: (href: string) => void }) {
  return (
    <main className="access-page staff-access-page section-pad">
      <div>
        <StatusBadge
          status="warning"
          label={msg(lang, localized("staff-access-page:restrictedAccess"))}
        />
        <h1>{msg(lang, localized("staff-access-page:staffWorkspace"))}</h1>
        <p>
          {msg(lang, localized("staff-access-page:anEmployeeSessionAndServerEnforcedPermissionsAreRequired"))}
        </p>
        <AppLink
          href={withLang(`/login?returnTo=${encodeURIComponent("/staff")}`, lang)}
          go={go}
          className="button button-primary"
        >
          {msg(lang, localized("staff-access-page:sharedSignIn"))}
        </AppLink>
      </div>
    </main>
  );
}
