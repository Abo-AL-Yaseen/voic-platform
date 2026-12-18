import { demoMode } from "./demo/mode";
import DemoNavigation from "./demo/DemoNavigation";
import { localized, translate } from "./translations";
import { localeCodes, localeSuffix, readLanguagePreference, rememberLanguage } from "./locale";
import { queryClient } from "./services/queryClient";
import { usePublishedPage, useRecipe } from "./hooks/content/queries";
import ContentStatus from "./components/ContentStatus";
import { updatePageMetadata } from "./utils/pageMetadata";
import { focusBusinessProducts } from "./utils/businessInquiry";
import { isSameStaffList, isStaffList, staffListRestore } from "./utils/staffListNavigation";
import { sizeLabel } from "./utils/productLabels";
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type ComponentType } from "react";
import { assets } from "./catalog";
import {
  arrow,
  direction,
  localeName,
  msg,
  pick,
  productDescription,
  productName,
  resolveLang,
  ui,
  withLang,
  type Lang,
} from "./i18n";
import {
  AboutPage,
  BusinessPage,
  ChooserPage,
  ContactPage,
  NotFoundPage,
  ProductRoutePage,
  RecipeRoutePage,
  RecipesPage,
} from "./Pages";
import ProductsPage from "./ProductsPage";
import { useFeaturedProducts, useProduct } from "./hooks/products/queries";
import { WeeklyTable } from "./features/heritageKitchen/KitchenEntries";
import { kitchenPath, kitchenTitle } from "./features/heritageKitchen/planner";
import CatalogStatus, { ProductTranslation } from "./components/CatalogStatus";
import { decodeRouteSegment } from "./utils/productScope";

import SessionGate from "./components/SessionGate";
import { useAuth, authFailure } from "./hooks/auth/queries";

const StaffSecurityPage = lazy(() =>
  import("./pages/StaffSecurityPages").then((m) => ({ default: m.StaffSecurityPage })),
);
const StaffInvitationPage = lazy(() =>
  import("./pages/StaffSecurityPages").then((m) => ({ default: m.StaffInvitationPage })),
);
const EmployeesPage = lazy(() =>
  import("./pages/StaffAdministrationPages").then((m) => ({ default: m.EmployeesPage })),
);
const AuditPage = lazy(() =>
  import("./pages/StaffAdministrationPages").then((m) => ({ default: m.AuditPage })),
);
const ForgotPasswordPage = lazy(() =>
  import("./pages/AuthPages").then((m) => ({ default: m.ForgotPasswordPage })),
);
const LoginPage = lazy(() => import("./pages/AuthPages").then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() =>
  import("./pages/AuthPages").then((m) => ({ default: m.RegisterPage })),
);
const ResetPasswordPage = lazy(() =>
  import("./pages/AuthPages").then((m) => ({ default: m.ResetPasswordPage })),
);
const VerifyEmailPage = lazy(() =>
  import("./pages/AuthPages").then((m) => ({ default: m.VerifyEmailPage })),
);
const AccountOverviewPage = lazy(() =>
  import("./pages/AccountPages").then((m) => ({ default: m.AccountOverviewPage })),
);
const ProfilePage = lazy(() =>
  import("./pages/AccountPages").then((m) => ({ default: m.ProfilePage })),
);
const SecurityPage = lazy(() =>
  import("./pages/AccountPages").then((m) => ({ default: m.SecurityPage })),
);
const InquiryListPage = lazy(() =>
  import("./pages/AccountPages").then((m) => ({ default: m.InquiryListPage })),
);
const InquiryDetailPage = lazy(() =>
  import("./pages/AccountPages").then((m) => ({ default: m.InquiryDetailPage })),
);
const StaffWorkspace = lazy(() =>
  import("./pages/StaffSalesPages").then((m) => ({ default: m.StaffWorkspace })),
);
const EditorialWorkspace = lazy(() => import("./pages/EditorialPages"));
const StoreLocatorPage = lazy(() => import("./pages/StoreLocatorPage"));
const StaffStoresPage = lazy(() => import("./pages/StaffStoresPage"));
const NewInquiryPage = lazy(() => import("./pages/NewInquiryPage"));
const PrivacyPage = lazy(() => import("./pages/PrivacyPage"));
const HeritageKitchen = lazy(() => import("./features/heritageKitchen/HeritageKitchen"));

type PreviewProps = { lang: Lang; go: (href: string) => void; search: string };
const previewModulePath = "/src/pages/PreviewPage.tsx";
const PreviewPage =
  import.meta.env.MODE !== "production"
    ? lazy(
        () =>
          import(/* @vite-ignore */ previewModulePath) as Promise<{
            default: ComponentType<PreviewProps>;
          }>,
      )
    : null;

function AppLink({
  href,
  go,
  className,
  children,
}: {
  href: string;
  go: (href: string) => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      className={className}
      onClick={(event) => {
        if (!event.metaKey && !event.ctrlKey && !event.shiftKey) {
          event.preventDefault();
          go(href);
        }
      }}
    >
      {children}
    </a>
  );
}

function RouteContent({
  children,
  path,
  lang,
  focus,
}: {
  children: React.ReactNode;
  path: string;
  lang: Lang;
  focus: { current: boolean };
}) {
  useEffect(() => {
    const apply = () => {
      const main = document.querySelector("main");
      if (main) {
        main.id = "main-content";
        main.tabIndex = -1;
      }
      if (!focus.current || path === "/") {
        focus.current = false;
        return !!main;
      }
      const heading = main?.querySelector<HTMLElement>("h1");
      if (!heading) return false;
      heading.tabIndex = -1;
      heading.classList.add("route-heading");
      heading.focus({ preventScroll: true });
      focus.current = false;
      return true;
    };
    if (apply()) return;
    let timer: ReturnType<typeof setTimeout>;
    const observer = new MutationObserver(() => {
      if (apply()) {
        observer.disconnect();
        clearTimeout(timer);
      }
    });
    observer.observe(document.getElementById("root")!, { childList: true, subtree: true });
    timer = setTimeout(() => observer.disconnect(), 10000);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [path, lang, focus]);
  return <>{children}</>;
}

export default function App() {
  const auth = useAuth();
  useEffect(() => {
    const c = new BroadcastChannel("voic-publication");
    c.onmessage = () => {
      void queryClient.invalidateQueries({
        predicate: (q) => ["products", "published-content"].includes(String(q.queryKey[0])),
      });
    };
    return () => c.close();
  }, []);
  const [menuOpen, setMenuOpen] = useState(false);
  const [location, setLocation] = useState(() => window.location.pathname + window.location.search + window.location.hash);
  const homeScroll = useRef(0);
  const routeFocus = useRef(false);
  const historyPosition = useRef<number>(window.history.state?.voicPosition ?? 0);
  const staffScroll = useRef(new Map<number, number>());
  const reversingNavigation = useRef(false);
  useEffect(() => {
    window.history.replaceState(
      { ...window.history.state, voicPosition: historyPosition.current },
      "",
    );
    if (isStaffList(window.location.pathname)) window.history.scrollRestoration = "manual";
  }, [location]);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const url = new URL(location, window.location.origin);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const requestedLang = url.searchParams.get("lang");
  const lang = resolveLang(requestedLang, readLanguagePreference());
  const t = ui[lang];
  const pageId = ({ "/": "home", "/about": "about", "/business": "business",
    "/contact": "contact", "/privacy": "privacy" } as Record<string, string>)[path];
  const recipeId = path === kitchenPath ? undefined : /^\/recipes\/([^/]+)$/.exec(path)?.[1];
  const productId = /^\/products\/([^/]+)$/.exec(path)?.[1];
  const editorialPage = usePublishedPage(pageId, lang);
  const recipeMetadata = useRecipe(recipeId, lang);
  const productMetadata = useProduct(productId ?? "", lang);
  const available = editorialPage.data?.availableLocales ??
    recipeMetadata.data?.availableLocales ??
    productMetadata.data?.availableLocales ??
    (!pageId && !recipeId && !productId ? localeCodes : undefined);

  useEffect(() => {
    const handlePop = () => {
      const nextPosition = window.history.state?.voicPosition ?? 0;
      if (reversingNavigation.current) {
        reversingNavigation.current = false;
        return;
      }
      const event = new CustomEvent("voic:before-navigation", {
        cancelable: true,
        detail: window.location.href,
      });
      // During popstate the URL already changed; supply the previous path to the guard.
      Object.defineProperty(event, "fromPath", { value: path });
      if (!window.dispatchEvent(event)) {
        reversingNavigation.current = true;
        window.history.go(historyPosition.current - nextPosition);
        return;
      }
      const preserveListScroll = isSameStaffList(path, window.location.pathname);
      if (isStaffList(path)) staffScroll.current.set(historyPosition.current, window.scrollY);
      historyPosition.current = nextPosition;
      if (preserveListScroll) {
        window.history.scrollRestoration = "manual";
        const top = staffScroll.current.get(nextPosition) ?? window.history.state?.voicStaffScroll;
        window.dispatchEvent(new CustomEvent(staffListRestore, { detail: top ?? 0 }));
      }
      setLocation(window.location.pathname + window.location.search);
      setMenuOpen(false);
      // Restore once the destination list has rendered, when its full height is available.
      if (preserveListScroll) return;
      requestAnimationFrame(() => {
        if (focusBusinessProducts(new URL(window.location.href))) return;
        window.scrollTo({
          top: window.location.pathname === "/" ? homeScroll.current : 0,
          behavior: "instant",
        });
      });
    };
    window.addEventListener("popstate", handlePop);
    return () => window.removeEventListener("popstate", handlePop);
  }, [path]);

  useLayoutEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = direction(lang);

    document.querySelector("main")?.setAttribute("id", "main-content");
    const routeTitle =
      path === "/store-locator" || path === "/staff/stores"
        ? t.stores
        : path === "/"
        ? translate(lang, "app:home")
        : path.startsWith("/products")
          ? t.products
          : path.startsWith("/recipes")
            ? t.recipes
            : path === "/find-your-product"
              ? t.chooser
              : path === "/business"
                ? t.business
                : path === "/about"
                  ? t.about
                  : path === "/contact"
                    ? t.contact
                    : path === "/login"
                      ? msg(lang, localized("app:signIn"))
                      : path === "/register"
                        ? msg(lang, localized("app:createAccount"))
                        : path === "/verify-email"
                          ? msg(lang, localized("app:verifyEmail"))
                          : path === "/forgot-password"
                            ? msg(lang, localized("app:recoverPassword"))
                            : path === "/reset-password"
                              ? msg(lang, localized("app:resetPassword"))
                              : path.startsWith("/account")
                                ? msg(lang, localized("app:myAccount"))
                                : path.startsWith("/inquiries")
                                  ? msg(lang, localized("app:supplyInquiry"))
                                  : path.startsWith("/staff")
                                    ? msg(lang, localized("app:staffWorkspace"))
                                    : path === "/privacy"
                                      ? msg(lang, localized("app:privacyPolicy"))
                                      : translate(lang, "app:pageNotFound");
    document.title = `${path === kitchenPath ? msg(lang, kitchenTitle) : routeTitle} | VOIC`;
  }, [lang, path, t]);

  useEffect(() => {
    const recipe = recipeMetadata.data;
    const product = productMetadata.data;
    const title = recipe?.[`title${localeSuffix[lang]}`] || (product?.translationAvailable ? productName(product, lang) : "");
    if (title) document.title = title + " | VOIC";
    const description = recipe?.[`description${localeSuffix[lang]}`] || (product?.translationAvailable ? productDescription(product, lang) : undefined);
    updatePageMetadata(path, lang, available, description);
  }, [lang, path, available, recipeMetadata.data, productMetadata.data]);

  useEffect(() => {
    if (!menuOpen) return;
    navRef.current?.querySelector<HTMLElement>("a")?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  function pushLocation(href: string) {
    if (isStaffList(path)) {
      const top = window.scrollY;
      staffScroll.current.set(historyPosition.current, top);
      window.history.replaceState({ ...window.history.state, voicStaffScroll: top }, "");
    }
    const position = historyPosition.current + 1;
    for (const entry of staffScroll.current.keys())
      if (entry >= position) staffScroll.current.delete(entry);
    historyPosition.current = position;
    window.history.pushState({ voicPosition: position }, "", href);
    const nextPath = window.location.pathname;
    window.history.scrollRestoration = isStaffList(nextPath) ? "manual" : "auto";
  }

  function go(href: string) {
    if (
      !window.dispatchEvent(
        new CustomEvent("voic:before-navigation", { cancelable: true, detail: href }),
      )
    )
      return;
    const nextPath = new URL(href, window.location.origin).pathname;
    const preserveListScroll = isSameStaffList(path, nextPath);
    if (preserveListScroll && new URL(href, window.location.origin).href === window.location.href)
      return;
    routeFocus.current = nextPath !== path;
    if (path === "/") homeScroll.current = window.scrollY;
    pushLocation(href);
    setLocation(window.location.pathname + window.location.search);
    setMenuOpen(false);
    // Filtering this list updates history without navigating to a different page.
    if (preserveListScroll) return;
    requestAnimationFrame(() => {
      if (focusBusinessProducts(new URL(window.location.href))) return;
      window.scrollTo({
        top: href.split("?")[0] === "/" ? homeScroll.current : 0,
        behavior: "instant",
      });
    });
  }

  function updateSearch(params: URLSearchParams) {
    if (lang !== "ar" || (readLanguagePreference() ?? "ar") !== "ar") params.set("lang", lang);
    else params.delete("lang");
    const href = `/products${params.size ? `?${params}` : ""}`;
    pushLocation(href);
    setLocation(href);
  }

  function replacePageSearch(href: string) {
    if (href === window.location.pathname + window.location.search + window.location.hash) return;
    window.history.replaceState(window.history.state, "", href);
    setLocation(href);
  }

  function setLanguage(nextLang: Lang) {
    const next = new URL(window.location.href);
    if (nextLang === lang) return;
    if (!next.searchParams.has("lang")) {
      const prior = new URL(next);
      prior.searchParams.set("lang", lang);
      window.history.replaceState(window.history.state, "", prior);
    }
    rememberLanguage(nextLang);
    next.searchParams.set("lang", nextLang);
    const href = `${next.pathname}${next.search}${next.hash}`;
    pushLocation(href);
    setLocation(href);
    setMenuOpen(false);
  }

  const navItems = [
    ["/products", t.products],
    ["/store-locator", t.stores],
    ["/find-your-product", t.chooser],
    ["/recipes", t.recipes],
    ["/about", t.about],
    ["/business", t.business],
  ];

  if (import.meta.env.MODE !== "production") {
    if (path === "/__preview" && PreviewPage) {
      return (
        <Suspense
          fallback={<main className="section-pad preview-loading">Loading frontend preview…</main>}
        >
          <PreviewPage lang={lang} go={go} search={url.search} />
        </Suspense>
      );
    }
  }

  let page: React.ReactNode;
  const productMatch = /^\/products\/([^/]+)$/.exec(path);
  const recipeMatch = /^\/recipes\/([^/]+)$/.exec(path);
  if (path === "/") {
    page = <HomePage lang={lang} go={go} />;
  } else if (path === "/products") {
    page = (
      <ProductsPage
        search={url.search}
        updateSearch={updateSearch}
        goHome={() => go(withLang("/", lang))}
        lang={lang}
        go={go}
      />
    );
  } else if (productMatch) {
    page = (
      <ProductRoutePage
        id={decodeRouteSegment(productMatch[1])}
        lang={lang}
        go={go}
        search={url.search}
      />
    );
  } else if (path === "/find-your-product") {
    page = <ChooserPage lang={lang} go={go} search={url.search} />;
  } else if (path === "/store-locator") {
    page = <StoreLocatorPage lang={lang} go={go} search={url.search} updateSearch={replacePageSearch} />;
  } else if (path === "/business") {
    page = <BusinessPage lang={lang} go={go} search={url.search} updateSearch={replacePageSearch} />;
  } else if (path === "/about") {
    page = <AboutPage lang={lang} go={go} search={url.search} />;
  } else if (path === "/contact") {
    page = <ContactPage lang={lang} go={go} search={url.search} />;
  } else if (path === "/recipes") {
    page = <RecipesPage lang={lang} go={go} search={url.search} />;
  } else if (path === kitchenPath) {
    const planParams = new URLSearchParams(url.search);
    planParams.delete("lang");
    page = <HeritageKitchen key={planParams.toString()} lang={lang} go={go} search={url.search} />;
  } else if (recipeMatch) {
    page = <RecipeRoutePage id={decodeRouteSegment(recipeMatch[1])} lang={lang} go={go} />;
  } else if (path === "/login") {
    page = <LoginPage lang={lang} go={go} search={url.search} />;
  } else if (path === "/register") {
    page = <RegisterPage lang={lang} go={go} search={url.search} />;
  } else if (path === "/verify-email") {
    page = <VerifyEmailPage lang={lang} go={go} search={url.search} />;
  } else if (path === "/forgot-password") {
    page = <ForgotPasswordPage lang={lang} go={go} search={url.search} />;
  } else if (path === "/reset-password") {
    page = <ResetPasswordPage lang={lang} go={go} search={url.search} />;
  } else if (path === "/inquiries/new") {
    page = <NewInquiryPage lang={lang} go={go} search={url.search} />;
  } else if (path === "/account" || path.startsWith("/account/")) {
    page = (
      <SessionGate lang={lang} go={go}>
        {path === "/account/profile" ? (
          <ProfilePage lang={lang} go={go} />
        ) : path === "/account/security" ? (
          <SecurityPage lang={lang} go={go} />
        ) : path === "/account/inquiries" ? (
          <InquiryListPage lang={lang} go={go} search={url.search} />
        ) : /^\/account\/inquiries\/[a-f0-9-]{36}$/.test(path) ? (
          <InquiryDetailPage lang={lang} go={go} inquiryId={path.split("/").at(-1)} />
        ) : path === "/account" ? (
          <AccountOverviewPage lang={lang} go={go} />
        ) : (
          <NotFoundPage lang={lang} go={go} />
        )}
      </SessionGate>
    );
  } else if (path === "/staff-invitation") {
    page = <StaffInvitationPage lang={lang} go={go} />;
  } else if (path === "/staff/security") {
    page = <StaffSecurityPage lang={lang} go={go} />;
  } else if (path === "/staff" || path.startsWith("/staff/")) {
    page = (
      <SessionGate
        lang={lang}
        go={go}
        staff
        administration={/^\/staff\/(employees|audit-log|stores)(\/|$)/.test(path)}
        inquiries={path.startsWith("/staff/inquiries")}
        content={/^\/staff\/(products|categories|uses|recipes|content|media)(\/|$)/.test(path)}
      >
        {path === "/staff/stores" ? (
          <StaffStoresPage lang={lang} go={go} />
        ) : /^\/staff\/(products|categories|uses|recipes|content|media)(\/|$)/.test(path) ? (
          <EditorialWorkspace lang={lang} go={go} path={path} search={url.search} />
        ) : path === "/staff/employees" ? (
          <EmployeesPage lang={lang} go={go} />
        ) : path === "/staff/audit-log" ? (
          <AuditPage lang={lang} go={go} />
        ) : (
          <StaffWorkspace lang={lang} go={go} path={path} search={url.search} />
        )}
      </SessionGate>
    );
  } else if (path === "/privacy") {
    page = <PrivacyPage lang={lang} go={go} />;
  } else {
    page = <NotFoundPage lang={lang} go={go} />;
  }

  return (
    <div className="site-shell" dir={direction(lang)}>
      {demoMode && <DemoNavigation lang={lang} staff={auth.session?.user?.role === "administrator"} />}
      {auth.transitionError && path !== "/login" && (
        <p className="inline-alert" role="alert">
          {authFailure(auth.transitionError, lang)}
        </p>
      )}
      <a className="skip-link" href="#main-content">
        {msg(lang, localized("app:skipToContent"))}
      </a>
      <div className="identity-strip">
        <PublishedIdentity lang={lang} />
      </div>
      <header className="site-header">
        <AppLink href={withLang("/", lang)} go={go} className="brand-button">
          <img
            crossOrigin="anonymous"
            src={assets.logo}
            alt={translate(lang, "app:vegetableOilIndustriesCo")}
          />
        </AppLink>
        <nav
          ref={navRef}
          className={`main-nav ${menuOpen ? "is-open" : ""}`}
          aria-label={translate(lang, "app:mainNavigation")}
        >
          {navItems.map(([href, label]) => (
            <AppLink
              key={href}
              href={withLang(href, lang)}
              go={go}
              className={path === href || path.startsWith(`${href}/`) ? "active" : undefined}
            >
              {label}
            </AppLink>
          ))}
        </nav>
        <div className="header-actions">
          <label className="language-select">
            <span className="visually-hidden">{msg(lang, localized("app:language"))}</span>
            <select value={lang} onChange={(event) => setLanguage(event.target.value as Lang)}>
              {(Object.keys(localeName) as Lang[]).map((code) => (
                <option key={code} value={code}>
                  {localeName[code]}
                </option>
              ))}
            </select>
          </label>
          <AppLink
            className="header-login"
            href={withLang(
              auth.session?.user
                ? auth.session.user.role === "customer"
                  ? "/account"
                  : "/staff"
                : "/login",
              lang,
            )}
            go={go}
          >
            {auth.session?.user
              ? msg(lang, localized("app:myAccount"))
              : msg(lang, localized("app:signIn2"))}
          </AppLink>
          <AppLink
            className="button button-primary header-contact"
            href={withLang("/contact", lang)}
            go={go}
          >
            {t.contact}
          </AppLink>
          <button
            ref={menuButtonRef}
            className="menu-button"
            aria-label={translate(lang, menuOpen ? "common:closeMenu" : "common:openMenu")}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>
      <Suspense
        fallback={
          <main className="section-pad" role="status">
            {translate(lang, "app:loading")}
          </main>
        }
      >
        <RouteContent path={path} lang={lang} focus={routeFocus}>
          {page}
        </RouteContent>
      </Suspense>
      <SiteFooter lang={lang} go={go} />
    </div>
  );
}

function HomePage({ lang, go }: { lang: Lang; go: (href: string) => void }) {
  const featuredQuery = useFeaturedProducts(lang);
  const featuredProducts = featuredQuery.data?.items ?? [];
  const contentQuery = usePublishedPage("home", lang),
    content = contentQuery.data;
  if (!content || contentQuery.isError) return <ContentStatus query={contentQuery} lang={lang} />;
  return (
    <main>
      <section className="hero section-pad" id="home">
        <div className="hero-copy">
          <p className="eyebrow">{content.texts["text-0"][lang]}</p>
          <h1>
            {content.texts["text-1"][lang]}
            <br />
            {content.texts["text-2"][lang]}
          </h1>
          <p className="hero-description">{content.texts["text-3"][lang]}</p>
          <div className="hero-actions">
            <AppLink className="button button-primary" href={withLang("/products", lang)} go={go}>
              {translate(lang, "app:exploreOurProducts")}
            </AppLink>
            <AppLink
              className="button button-secondary"
              href={withLang("/find-your-product", lang)}
              go={go}
            >
              {ui[lang].chooser}
            </AppLink>
          </div>
          <p className="hero-note">{content.texts["text-5"][lang]}</p>
        </div>
        <div className="hero-art" aria-label={content.texts["text-6"][lang]}>
          <img
            crossOrigin="anonymous"
            className="hero-food"
            src={content.images.kunafa}
            alt={content.texts["text-7"][lang]}
          />
          <div className="product-backdrop" />
          <img
            crossOrigin="anonymous"
            className="hero-product"
            src={content.images.ghazal}
            alt={content.texts["text-8"][lang]}
          />
          <div className="hero-caption">
            <strong>{content.texts["text-9"][lang]}</strong>
            <span>{content.texts["text-10"][lang]}</span>
          </div>
        </div>
      </section>
      <section className="usage-section section-pad" id="chooser">
        <div className="section-heading split-heading">
          <div>
            <h2>{content.texts["text-11"][lang]}</h2>
          </div>
          <p>{content.texts["text-12"][lang]}</p>
        </div>
        <div className="usage-grid">
          {content.rows
            .map(([title, titleEn, text, textEn, image, filter], index) => ({
              titleDe: content.rowsDe?.[index]?.[0],
              textDe: content.rowsDe?.[index]?.[1],
              title,
              titleEn,
              text,
              textEn,
              image,
              filter,
            }))
            .map((card) => (
              <AppLink
                className="usage-card"
                key={card.title}
                href={withLang(`/products?usage=${encodeURIComponent(card.filter)}`, lang)}
                go={go}
              >
                <img crossOrigin="anonymous" src={card.image} alt="" />
                <strong>
                  {lang === "de" ? card.titleDe : lang === "ar" ? card.title : card.titleEn} {arrow(lang)}
                </strong>
                <span>{lang === "de" ? card.textDe : lang === "ar" ? card.text : card.textEn}</span>
              </AppLink>
            ))}
        </div>
      </section>
      <section className="products-section section-pad" id="products">
        <div className="section-heading split-heading">
          <div>
            <h2>{content.texts["text-16"][lang]}</h2>
            <p>{content.texts["text-17"][lang]}</p>
          </div>
          <AppLink className="text-link" href={withLang("/products", lang)} go={go}>
            {translate(lang, "app:browseAllProducts")} {arrow(lang)}
          </AppLink>
        </div>
        <CatalogStatus
          query={featuredQuery}
          lang={lang}
          empty={featuredQuery.data?.items.length === 0}
        />
        <div className="product-grid" id="product-list">
          {featuredProducts.map((product) => (
            <ProductTranslation key={product.id} product={product} lang={lang}>
              <article className="product-card">
                <img crossOrigin="anonymous" src={product.image} alt={productName(product, lang)} />
                <h3>{productName(product, lang)}</h3>
                <p>{productDescription(product, lang)}</p>
                <strong className="sizes">
                  {product.sizes.map((size) => sizeLabel(product, size, lang)).join(" • ")}
                </strong>
                <AppLink href={withLang(`/products?product=${product.id}`, lang)} go={go}>
                  {translate(lang, "app:exploreProduct")} {arrow(lang)}
                </AppLink>
              </article>
            </ProductTranslation>
          ))}
        </div>
      </section>
      <WeeklyTable lang={lang} go={go} />
      <section className="story-section section-pad" id="story">
        <div className="story-copy">
          <p className="eyebrow">{content.texts["text-20"][lang]}</p>
          <h2>{content.texts["text-21"][lang]}</h2>
          <p>{content.texts["text-22"][lang]}</p>
          <AppLink className="button button-primary" href={withLang("/about", lang)} go={go}>
            {translate(lang, "app:discoverOurStory")}
          </AppLink>
        </div>
        <figure className="story-image">
          <img
            crossOrigin="anonymous"
            src={content.images.factory}
            alt={content.texts["text-24"][lang]}
          />
          <figcaption>{content.texts["text-25"][lang]}</figcaption>
        </figure>
      </section>
      <section className="business-section section-pad" id="business">
        <div className="business-copy">
          <p>{content.texts["text-26"][lang]}</p>
          <h2>{content.texts["text-27"][lang]}</h2>
          <p>{content.texts["text-28"][lang]}</p>
          <AppLink className="button button-light" href={withLang("/business", lang)} go={go}>
            {translate(lang, "app:exploreBusinessOptions")}
          </AppLink>
        </div>
        <img
          crossOrigin="anonymous"
          src={content.images.kawakeb}
          alt={content.texts["text-30"][lang]}
        />
      </section>
    </main>
  );
}

function SiteFooter({ lang, go }: { lang: Lang; go: (href: string) => void }) {
  const contentQuery = usePublishedPage("shared", lang),
    content = contentQuery.data;
  if (!content || contentQuery.isError) return <ContentStatus query={contentQuery} lang={lang} />;
  return (
    <footer className="site-footer section-pad" id="footer">
      <div className="footer-grid expanded-footer-grid">
        <div className="footer-brand">
          <img crossOrigin="anonymous" src={assets.logo} alt={content.texts["text-31"][lang]} />
          <p>{content.texts["text-32"][lang]}</p>
        </div>
        <div>
          <h3>{translate(lang, "app:explore")}</h3>
          <div className="footer-link-list">
            {[
              ["/products", ui[lang].products],
              ["/store-locator", ui[lang].stores],
              ["/find-your-product", ui[lang].chooser],
              ["/recipes", ui[lang].recipes],
              ["/about", ui[lang].about],
              ["/business", ui[lang].business],
            ].map(([href, label]) => (
              <AppLink key={href} href={withLang(href, lang)} go={go}>
                {label}
              </AppLink>
            ))}
          </div>
        </div>
        <div>
          <h3>{translate(lang, "app:contact")}</h3>
          <a href={`mailto:${content.links.email}`} dir="ltr">
            {content.links.email}
          </a>
          <a href={`tel:${content.links.phone.replace(/ /g, "")}`} dir="ltr">
            {content.links.phone}
          </a>
          <p>{content.texts["address-short"][lang]}</p>
        </div>
        <div>
          <h3>{translate(lang, "app:followOurStory")}</h3>
          <p className="social-links">
            <a href={content.links.instagram} target="_blank" rel="noreferrer">
              Instagram
            </a>
            <span>•</span>
            <a href={content.links.facebook} target="_blank" rel="noreferrer">
              Facebook
            </a>
            <span>•</span>
            <a href="https://www.linkedin.com/company/voic.ltd" target="_blank" rel="noreferrer">
              LinkedIn
            </a>
          </p>
        </div>
      </div>
      <div className="footer-bottom">
        <div>
          <AppLink href={withLang("/products", lang)} go={go}>
            {ui[lang].products}
          </AppLink>
          <span>|</span>
          <AppLink href={withLang("/contact", lang)} go={go}>
            {ui[lang].contact}
          </AppLink>
          <span>|</span>
          <AppLink href={withLang("/about", lang)} go={go}>
            {ui[lang].about}
          </AppLink>
          <span>|</span>
          <AppLink href={withLang("/privacy", lang)} go={go}>
            {msg(lang, localized("app:privacyPolicy"))}
          </AppLink>
        </div>
        <p>© {content.texts["text-38"][lang]}</p>
      </div>
    </footer>
  );
}

function PublishedIdentity({ lang }: { lang: Lang }) {
  const q = usePublishedPage("header", lang);
  return q.data && !q.isError ? (
    <>{q.data.texts.identity[lang]}</>
  ) : (
    <ContentStatus query={q} lang={lang} />
  );
}
