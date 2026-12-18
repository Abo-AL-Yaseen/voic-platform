import { demoMode } from "../demo/mode";
import { localized } from "../translations";
import { useId, useState, type ReactNode } from "react";
import AppLink from "./AppLink";
import { msg, ui, withLang, type Lang } from "../i18n";
import { useLogout, useAuth, authFailure } from "../hooks/auth/queries";

type NavItem = { href: string; label: string };

export function AccountLayout({
  lang,
  go,
  active,
  children,
}: {
  lang: Lang;
  go: (href: string) => void;
  active: string;
  children: ReactNode;
}) {
  const logout = useLogout();
  const items: NavItem[] = [
    { href: "/account", label: msg(lang, localized("workspace-layouts:overview")) },
    {
      href: "/account/inquiries",
      label: msg(lang, localized("workspace-layouts:myInquiries")),
    },
    {
      href: "/account/profile",
      label: msg(lang, localized("workspace-layouts:profile")),
    },
    {
      href: "/account/security",
      label: msg(lang, localized("workspace-layouts:accountSecurity")),
    },
  ];
  return (
    <main className="workspace-shell account-shell section-pad">
      <aside className="workspace-sidebar">
        <p className="eyebrow">{msg(lang, localized("workspace-layouts:voicAccount"))}</p>
        <nav
          aria-label={msg(lang, localized("workspace-layouts:accountNavigation"))}
        >
          {items.map((item) => (
            <AppLink
              key={item.href}
              href={withLang(item.href, lang)}
              go={go}
              className={active === item.href ? "active" : undefined}
            >
              {item.label}
            </AppLink>
          ))}
        </nav>
        <button
          className="text-link"
          type="button"
          disabled={logout.isPending}
          onClick={async () => {
            try {
              await logout.mutateAsync();
              go(withLang("/login", lang));
            } catch {}
          }}
        >
          {msg(lang, localized("workspace-layouts:logOut"))}
        </button>
        {logout.error && <p role="alert">{authFailure(logout.error, lang)}</p>}
      </aside>
      <div className="workspace-content">{children}</div>
    </main>
  );
}

export const staffNavigation: NavItem[] = [
  { href: "/staff", label: "Dashboard" },
  { href: "/staff/stores", label: "Points of sale" },
  { href: "/staff/inquiries", label: "Inquiries" },
  { href: "/staff/products", label: "Products" },
  { href: "/staff/categories", label: "Categories" },
  { href: "/staff/uses", label: "Uses" },
  { href: "/staff/recipes", label: "Recipes" },
  { href: "/staff/content", label: "Page content" },
  { href: "/staff/media", label: "Media" },
  { href: "/staff/customers", label: "Customers" },
  { href: "/staff/employees", label: "Employees" },
  { href: "/staff/audit-log", label: "Audit log" },
  { href: "/staff/security", label: "Staff security" },
];

export function StaffLayout({
  lang,
  go,
  active,
  children,
  preview = false,
}: {
  lang: Lang;
  go: (href: string) => void;
  active: string;
  children: ReactNode;
  preview?: boolean;
}) {
  const permissions = useAuth().session?.permissions || [];
  const [menuOpen, setMenuOpen] = useState(false);
  const navigationId = useId();
  const visible = (href: string) =>
    demoMode ? href === "/staff" || href === "/staff/inquiries" : href === "/staff/security" ||
    (href === "/staff"
      ? permissions.includes("staff:access")
      : href === "/staff/stores"
        ? permissions.includes("stores:manage")
        : href === "/staff/employees"
        ? permissions.includes("employees:manage")
        : href === "/staff/audit-log"
          ? permissions.includes("audit:read")
          : /^\/staff\/(inquiries|customers)/.test(href)
            ? permissions.includes("inquiries:manage")
            : permissions.includes("content:edit"));
  return (
    <main className={`workspace-shell staff-shell${active === "/staff/stores" ? " staff-store-workspace" : ""}`}>
      <aside className="workspace-sidebar staff-sidebar">
        <AppLink href={withLang("/", lang)} go={go} className="workspace-brand">
          VOIC
        </AppLink>
        <span>{msg(lang, localized("workspace-layouts:staffWorkspace"))}</span>
        <button
          type="button"
          className="staff-menu-toggle"
          aria-expanded={menuOpen}
          aria-controls={navigationId}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {msg(lang, localized("workspace-layouts:staffMenu"))}
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </button>
        <nav
          id={navigationId}
          aria-label={msg(lang, localized("workspace-layouts:staffNavigation"))}
        >
          {staffNavigation
            .filter((item) => preview || visible(item.href))
            .map((item) => (
              <AppLink
                key={item.href}
                href={
                  preview
                    ? withLang(
                        `/__preview?screen=${encodeURIComponent(item.href.slice(1).split("/").join("-"))}`,
                        lang,
                      )
                    : withLang(item.href, lang)
                }
                go={(href) => {
                  setMenuOpen(false);
                  go(href);
                }}
                className={active === item.href ? "active" : undefined}
                aria-current={active === item.href ? "page" : undefined}
              >
                {msg(
                  lang,
                  (
                    {
                      "Staff security": localized("workspace-layouts:staffSecurity"),
                      Dashboard: localized("workspace-layouts:dashboard"),
                      "Points of sale": localized("workspace-layouts:pointsOfSale"),
                      Inquiries: localized("workspace-layouts:inquiries"),
                      Products: localized("workspace-layouts:products"),
                      Categories: localized("workspace-layouts:categories"),
                      Uses: localized("workspace-layouts:uses"),
                      Recipes: localized("workspace-layouts:recipes"),
                      "Page content": localized("workspace-layouts:pageContent"),
                      Media: localized("workspace-layouts:media"),
                      Customers: localized("workspace-layouts:customers"),
                      "Employees & permissions": localized("workspace-layouts:employeesPermissions"),
                      Employees: localized("workspace-layouts:employees"),
                      "Audit log": localized("workspace-layouts:auditLog"),
                    } as Record<string, { ar: string; en: string }>
                  )[item.label] || { ar: "قسم غير متصل", en: item.label },
                )}
              </AppLink>
            ))}
        </nav>
      </aside>
      <div className="workspace-content staff-content">
        <header className="workspace-topbar">
          <span>
            {ui[lang].home} /{" "}
            {active.startsWith("/staff/inquiries")
              ? msg(lang, localized("workspace-layouts:inquiries"))
              : msg(lang, localized("workspace-layouts:staffWorkspace"))}
          </span>
          {preview && <strong>Frontend preview</strong>}
        </header>
        {children}
      </div>
    </main>
  );
}

export function TranslationTabs({ lang }: { lang: Lang }) {
  return (
    <div className="translation-tabs" role="tablist" aria-label="Translations">
      {[
        ["ar", "العربية"],
        ["en", "English"],
      ].map(([code, label]) => (
        <button
          key={code}
          role="tab"
          aria-selected={lang === code}
          className={lang === code ? "active" : ""}
          type="button"
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function Pagination({ lang }: { lang: Lang }) {
  return (
    <nav className="pagination" aria-label={msg(lang, localized("workspace-layouts:pagination"))}>
      <button type="button" disabled>
        {msg(lang, localized("workspace-layouts:previous"))}
      </button>
      <span aria-current="page">1</span>
      <button type="button" disabled>
        {msg(lang, localized("workspace-layouts:next"))}
      </button>
    </nav>
  );
}
