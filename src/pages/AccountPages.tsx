import { translate } from "../translations";
import { useState } from "react";
import AppLink from "../components/AppLink";
import { StatusBadge } from "../components/Feedback";
import { PasswordField, SelectField, TextField } from "../components/FormFields";
import { AccountLayout } from "../components/WorkspaceLayouts";
import { msg, withLang, type Lang } from "../i18n";
import { useAuth, useLogout, usePasswordChange, authFailure } from "../hooks/auth/queries";
import { useProfile, useSaveProfile } from "../hooks/account/queries";
import { InquiryCounts } from "./InquiryAccountPages";
import type { ProfileInput, User } from "../services/auth";

type Props = {
  lang: Lang;
  go: (href: string) => void;
  preview?: boolean;
  inquiryId?: string;
  search?: string;
};
export function AccountAccessPage({ lang, go, search = "" }: Props) {
  const returnTo = `/account${search}`;
  return (
    <main className="access-page section-pad">
      <div>
        <p className="eyebrow">VOIC</p>
        <h1>{translate(lang, "account-pages-forms:signInToViewYourAccount")}</h1>
        <p>
          {translate(lang, "account-pages-forms:productsAndRecipesRemainPublic")}
        </p>
        <div className="page-actions">
          <AppLink
            href={withLang(`/login?returnTo=${encodeURIComponent(returnTo)}&expired=1`, lang)}
            go={go}
            className="button button-primary"
          >
            {translate(lang, "account-pages-forms:signIn")}
          </AppLink>
          <AppLink
            href={withLang(`/register?returnTo=${encodeURIComponent(returnTo)}`, lang)}
            go={go}
            className="button button-secondary"
          >
            {translate(lang, "account-pages-forms:createAccount")}
          </AppLink>
        </div>
      </div>
    </main>
  );
}
function PreviewHeader({
  lang,
  title,
  description,
}: {
  lang: Lang;
  title: string;
  description: string;
}) {
  return (
    <header className="workspace-page-heading">
      <div>
        <p className="eyebrow">VOIC</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </header>
  );
}
export function AccountOverviewPage({ lang, go }: Props) {
  const user = useAuth().session?.user;
  return (
    <AccountLayout lang={lang} go={go} active="/account">
      <PreviewHeader
        lang={lang}
        title={translate(lang, "account-pages-forms:accountOverview")}
        description={user?.name || ""}
      />
      <div className="account-summary-grid">
        <section>
          <span>{translate(lang, "account-pages-forms:emailStatus")}</span>
          <StatusBadge
            status={user?.emailVerified ? "success" : "warning"}
            label={
              user?.emailVerified
                ? translate(lang, "account-pages-forms:verified")
                : translate(lang, "account-pages-forms:notVerifiedYet")
            }
          />
          <p>{user?.email}</p>
          {!user?.emailVerified && (
            <AppLink
              className="text-link"
              go={go}
              href={withLang("/verify-email?returnTo=/account", lang)}
            >
              {translate(lang, "account-pages-forms:verifyEmail")}
            </AppLink>
          )}
        </section>
        <InquiryCounts lang={lang} go={go} />
      </div>
    </AccountLayout>
  );
}
export function ProfilePage({ lang, go }: Props) {
  const query = useProfile(),
    save = useSaveProfile();
  if (query.isPending)
    return (
      <p role="status" className="section-pad">
        {translate(lang, "account-pages-forms:loadingProfile")}
      </p>
    );
  if (query.isError || !query.data)
    return (
      <div className="section-pad" role="alert">
        {authFailure(query.error, lang)}{" "}
        <button onClick={() => query.refetch()}>{translate(lang, "account-pages-forms:retry")}</button>
      </div>
    );
  return <ProfileForm key={query.data.id} initial={query.data} lang={lang} go={go} save={save} />;
}
function ProfileForm({
  initial,
  lang,
  go,
  save,
}: {
  initial: User;
  lang: Lang;
  go: Props["go"];
  save: ReturnType<typeof useSaveProfile>;
}) {
  const [values, setValues] = useState<ProfileInput>({
    name: initial.name,
    kind: initial.kind,
    company: initial.company || "",
    country: initial.country,
    phone: initial.phone || "",
  });
  const set = (key: keyof ProfileInput, value: string) => setValues({ ...values, [key]: value });
  return (
    <AccountLayout lang={lang} go={go} active="/account/profile">
      <PreviewHeader
        lang={lang}
        title={translate(lang, "account-pages-forms:profile")}
        description={translate(lang, "account-pages-forms:updateYourNameAndContactDetails")}
      />
      <form
        className="workspace-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!save.isPending)
            save.mutate({
              ...values,
              company: values.kind === "company" ? values.company : undefined,
            });
        }}
        onReset={() =>
          setValues({
            name: initial.name,
            kind: initial.kind,
            company: initial.company || "",
            country: initial.country,
            phone: initial.phone || "",
          })
        }
      >
        <div className="form-grid">
          <TextField
            label={translate(lang, "account-pages-forms:fullName")}
            value={values.name}
            onChange={(e) => set("name", e.target.value)}
            required
            maxLength={100}
          />
          <SelectField
            label={translate(lang, "account-pages-forms:accountType")}
            value={values.kind}
            onChange={(e) => set("kind", e.target.value)}
          >
            <option value="individual">{translate(lang, "account-pages-forms:individual")}</option>
            <option value="company">{translate(lang, "account-pages-forms:company")}</option>
          </SelectField>
          {values.kind === "company" && (
            <TextField
              label={translate(lang, "account-pages-forms:companyName")}
              value={values.company || ""}
              onChange={(e) => set("company", e.target.value)}
              required
              maxLength={150}
            />
          )}
          <TextField
            label={translate(lang, "account-pages-forms:country")}
            value={values.country}
            onChange={(e) => set("country", e.target.value)}
            required
            maxLength={100}
          />
          <TextField
            label={translate(lang, "account-pages-forms:phoneOptional")}
            value={values.phone || ""}
            onChange={(e) => set("phone", e.target.value)}
            maxLength={40}
          />
          <TextField
            label={translate(lang, "account-pages-forms:email")}
            value={initial.email}
            disabled
            hint={translate(lang, "account-pages-forms:thisEmailIsUsedToSignInAnd")}
          />
        </div>
        <div className="page-actions">
          <button className="button button-primary" disabled={save.isPending}>
            {translate(lang, "account-pages-forms:saveChanges")}
          </button>
          <button className="button button-secondary" type="reset">
            {translate(lang, "account-pages-forms:cancel")}
          </button>
        </div>
        {save.isSuccess && <p role="status">{translate(lang, "account-pages-forms:changesSaved")}</p>}
        {save.error && <p role="alert">{authFailure(save.error, lang)}</p>}
      </form>
    </AccountLayout>
  );
}
export function SecurityPage({ lang, go }: Props) {
  const change = usePasswordChange(),
    logout = useLogout();
  const [values, setValues] = useState({ currentPassword: "", password: "", confirm: "" }),
    [error, setError] = useState("");
  const set = (key: keyof typeof values, value: string) => setValues({ ...values, [key]: value });
  return (
    <AccountLayout lang={lang} go={go} active="/account/security">
      <PreviewHeader
        lang={lang}
        title={translate(lang, "account-pages-forms:accountSecurity")}
        description={translate(lang, "account-pages-forms:changingYourPasswordRevokesEveryAccountSessionAnd")}
      />
      <form
        className="workspace-form compact-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (change.isPending) return;
          if (values.password !== values.confirm) {
            setError(translate(lang, "account-pages-forms:passwordsDoNotMatch"));
            return;
          }
          setError("");
          try {
            await change.mutateAsync({
              currentPassword: values.currentPassword,
              password: values.password,
            });
            go(withLang("/login?changed=1", lang));
          } catch {}
        }}
      >
        <PasswordField
          lang={lang}
          label={translate(lang, "account-pages-forms:currentPassword")}
          autoComplete="current-password"
          value={values.currentPassword}
          onChange={(e) => set("currentPassword", e.target.value)}
          required
          maxLength={128}
        />
        <PasswordField
          lang={lang}
          label={translate(lang, "account-pages-forms:newPassword")}
          autoComplete="new-password"
          value={values.password}
          onChange={(e) => set("password", e.target.value)}
          required
          minLength={15}
          maxLength={128}
          hint={translate(lang, "account-pages-forms:atLeast15Characters")}
        />
        <PasswordField
          lang={lang}
          label={translate(lang, "account-pages-forms:confirmPassword")}
          autoComplete="new-password"
          value={values.confirm}
          onChange={(e) => set("confirm", e.target.value)}
          required
          minLength={15}
          maxLength={128}
        />
        <button className="button button-primary" disabled={change.isPending}>
          {translate(lang, "account-pages-forms:updatePassword")}
        </button>
        {(error || change.error) && <p role="alert">{error || authFailure(change.error, lang)}</p>}
      </form>
      <section className="workspace-section">
        <h2>{translate(lang, "account-pages-forms:currentSession")}</h2>
        <button
          className="button button-secondary"
          disabled={logout.isPending}
          onClick={async () => {
            try {
              await logout.mutateAsync();
              go(withLang("/login", lang));
            } catch {}
          }}
        >
          {translate(lang, "account-pages-forms:logOutOfThisSession")}
        </button>
        {logout.error && <p role="alert">{authFailure(logout.error, lang)}</p>}
      </section>
    </AccountLayout>
  );
}
export { InquiryListPage, InquiryDetailPage } from "./InquiryAccountPages";
