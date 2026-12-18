import emailCodeEntry from "./locales/email-code-entry.json";
import bundleAccountPagesForms from "./locales/account-pages-forms.json";
import bundleAuthPagesForms from "./locales/auth-pages-forms.json";
import bundleEditorialControlsForms from "./locales/editorial-controls-forms.json";
import bundleEditorialPagesForms from "./locales/editorial-pages-forms.json";
import bundleInquiryAccountPagesForms from "./locales/inquiry-account-pages-forms.json";
import bundleInquiryConversationForms from "./locales/inquiry-conversation-forms.json";
import bundleNewInquiryPageForms from "./locales/new-inquiry-page-forms.json";
import bundlePagesForms from "./locales/pages-forms.json";
import bundleProductEditorFieldsForms from "./locales/product-editor-fields-forms.json";
import bundleProductQuickViewForms from "./locales/product-quick-view-forms.json";
import bundleProductsPageForms from "./locales/products-page-forms.json";
import bundleRecipeEditorFieldsForms from "./locales/recipe-editor-fields-forms.json";
import bundleStaffAdministrationPagesForms from "./locales/staff-administration-pages-forms.json";
import bundleStaffProductIdentityForms from "./locales/staff-product-identity-forms.json";
import bundleStaffSalesPagesForms from "./locales/staff-sales-pages-forms.json";
import bundleStaffSecurityPagesForms from "./locales/staff-security-pages-forms.json";
import operations from "./locales/operations.json";
import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import { localeCodes, regionalLocale, type Lang } from "./locale";
import bundleApp from "./locales/app.json";
import bundleAuthPages from "./locales/auth-pages.json";
import bundleCatalog from "./locales/catalog.json";
import bundleCatalogStatus from "./locales/catalog-status.json";
import bundleChooser from "./locales/chooser.json";
import bundleCommon from "./locales/common.json";
import bundleContentStatus from "./locales/content-status.json";
import bundleEditorialControls from "./locales/editorial-controls.json";
import bundleEditorialPages from "./locales/editorial-pages.json";
import bundleFeedback from "./locales/feedback.json";
import bundleFormFields from "./locales/form-fields.json";
import bundleHeritageKitchen from "./locales/heritage-kitchen.json";
import bundleInquiryAccountPages from "./locales/inquiry-account-pages.json";
import bundleInquiryConversation from "./locales/inquiry-conversation.json";
import bundleInquiryForm from "./locales/inquiry-form.json";
import bundleInquiryLabels from "./locales/inquiry-labels.json";
import bundleInquiryProductSelector from "./locales/inquiry-product-selector.json";
import bundleKitchenEntries from "./locales/kitchen-entries.json";
import bundleMap from "./locales/map.json";
import bundleModal from "./locales/modal.json";
import bundlePages from "./locales/pages.json";
import bundlePlanner from "./locales/planner.json";
import bundlePreviewPage from "./locales/preview-page.json";
import bundlePrivacyPage from "./locales/privacy-page.json";
import bundleProductEditorFields from "./locales/product-editor-fields.json";
import bundleProductQuickView from "./locales/product-quick-view.json";
import bundleProductsPage from "./locales/products-page.json";
import bundleRecipeEditorFields from "./locales/recipe-editor-fields.json";
import bundleRecipeImage from "./locales/recipe-image.json";
import bundleRemoteQuickView from "./locales/remote-quick-view.json";
import bundleSessionGate from "./locales/session-gate.json";
import bundleStaffAccessPage from "./locales/staff-access-page.json";
import bundleStaffAdministrationPages from "./locales/staff-administration-pages.json";
import bundleStaffPages from "./locales/staff-pages.json";
import bundleStaffProductIdentity from "./locales/staff-product-identity.json";
import bundleStaffSalesPages from "./locales/staff-sales-pages.json";
import bundleStaffStoresPage from "./locales/staff-stores-page.json";
import bundleStoreLocator from "./locales/store-locator.json";
import bundleStoreLocatorPage from "./locales/store-locator-page.json";
import bundleStoreMap from "./locales/store-map.json";
import bundleUseUnsavedEditor from "./locales/use-unsaved-editor.json";
import bundleWorkspaceLayouts from "./locales/workspace-layouts.json";

const bundles = {
  "email-code-entry": emailCodeEntry,
  "account-pages-forms": bundleAccountPagesForms,
  "auth-pages-forms": bundleAuthPagesForms,
  "editorial-controls-forms": bundleEditorialControlsForms,
  "editorial-pages-forms": bundleEditorialPagesForms,
  "inquiry-account-pages-forms": bundleInquiryAccountPagesForms,
  "inquiry-conversation-forms": bundleInquiryConversationForms,
  "new-inquiry-page-forms": bundleNewInquiryPageForms,
  "pages-forms": bundlePagesForms,
  "product-editor-fields-forms": bundleProductEditorFieldsForms,
  "product-quick-view-forms": bundleProductQuickViewForms,
  "products-page-forms": bundleProductsPageForms,
  "recipe-editor-fields-forms": bundleRecipeEditorFieldsForms,
  "staff-administration-pages-forms": bundleStaffAdministrationPagesForms,
  "staff-product-identity-forms": bundleStaffProductIdentityForms,
  "staff-sales-pages-forms": bundleStaffSalesPagesForms,
  "staff-security-pages-forms": bundleStaffSecurityPagesForms,
  operations,
  "app": bundleApp,
  "auth-pages": bundleAuthPages,
  "catalog": bundleCatalog,
  "catalog-status": bundleCatalogStatus,
  "chooser": bundleChooser,
  "common": bundleCommon,
  "content-status": bundleContentStatus,
  "editorial-controls": bundleEditorialControls,
  "editorial-pages": bundleEditorialPages,
  "feedback": bundleFeedback,
  "form-fields": bundleFormFields,
  "heritage-kitchen": bundleHeritageKitchen,
  "inquiry-account-pages": bundleInquiryAccountPages,
  "inquiry-conversation": bundleInquiryConversation,
  "inquiry-form": bundleInquiryForm,
  "inquiry-labels": bundleInquiryLabels,
  "inquiry-product-selector": bundleInquiryProductSelector,
  "kitchen-entries": bundleKitchenEntries,
  "map": bundleMap,
  "modal": bundleModal,
  "pages": bundlePages,
  "planner": bundlePlanner,
  "preview-page": bundlePreviewPage,
  "privacy-page": bundlePrivacyPage,
  "product-editor-fields": bundleProductEditorFields,
  "product-quick-view": bundleProductQuickView,
  "products-page": bundleProductsPage,
  "recipe-editor-fields": bundleRecipeEditorFields,
  "recipe-image": bundleRecipeImage,
  "remote-quick-view": bundleRemoteQuickView,
  "session-gate": bundleSessionGate,
  "staff-access-page": bundleStaffAccessPage,
  "staff-administration-pages": bundleStaffAdministrationPages,
  "staff-pages": bundleStaffPages,
  "staff-product-identity": bundleStaffProductIdentity,
  "staff-sales-pages": bundleStaffSalesPages,
  "staff-stores-page": bundleStaffStoresPage,
  "store-locator": bundleStoreLocator,
  "store-locator-page": bundleStoreLocatorPage,
  "store-map": bundleStoreMap,
  "use-unsaved-editor": bundleUseUnsavedEditor,
  "workspace-layouts": bundleWorkspaceLayouts,
};

type Bundles = typeof bundles;
type Namespace = keyof Bundles;
export type MessageKey = {
  [N in Namespace]: `${N}:${keyof Bundles[N] & string}`
}[Namespace];
type Values = Record<string, string | number | undefined>;

const resources = Object.fromEntries(localeCodes.map((lang) => [lang, Object.fromEntries(
  Object.entries(bundles).map(([namespace, entries]) => [namespace, Object.fromEntries(
    Object.entries(entries).map(([key, entry]) => [key, entry[lang]]),
  )]),
)]));

const i18n = i18next.createInstance();
void i18n.use(initReactI18next).init({
  resources,
  supportedLngs: localeCodes,
  fallbackLng: false,
  lng: "ar",
  initAsync: false,
  interpolation: { escapeValue: false },
});

export function translate(lang: Lang, key: MessageKey, params?: Values): string {
  return i18n.t(key, { ...params, lng: lang });
}

export function localized(key: MessageKey): Record<Lang, string> {
  return { ar: translate("ar", key), en: translate("en", key), de: translate("de", key) };
}

export function storeClusterLabel(lang: Lang, count: number): string {
  if (lang === "ar") return translate(lang, "map:expandCluster_other", { count });
  const plural = new Intl.PluralRules(regionalLocale[lang]).select(count);
  return translate(lang, plural === "one" ? "map:expandCluster_one" : "map:expandCluster_other", { count });
}

export function translateCount(lang: Lang, key: "common:results" | "common:stores" | "common:storesFor", count: number, params?: Values) {
  return i18n.t(key, { ...params, count, lng: lang, locale: regionalLocale[lang] });
}
