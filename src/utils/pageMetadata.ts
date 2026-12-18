import { translate } from "../translations";
import type { Lang } from "../i18n";

// Indexing remains closed until an operator supplies an approved HTTPS origin and opts in.
export function updatePageMetadata(path: string, lang: Lang, available: readonly Lang[] = [], description?: string) {
  const configured = import.meta.env.VITE_PUBLIC_ORIGIN as string | undefined;
  let origin: string | undefined;
  try {
    const u = new URL(configured || "");
    if (u.protocol === "https:" && u.origin === configured) origin = u.origin;
  } catch {
    /* A local build has no public domain. */
  }
  const publicRoute =
    /^\/(?:products(?:\/[a-z0-9-]+)?|recipes(?:\/[a-z0-9-]+)?|about|business|contact|privacy|find-your-product|store-locator)?$/.test(
      path,
    );
  const indexable =
    import.meta.env.PROD &&
    import.meta.env.VITE_PUBLIC_INDEXABLE === "true" &&
    !!origin &&
    publicRoute && available.includes(lang);
  let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
  if (!robots) {
    robots = document.createElement("meta");
    robots.name = "robots";
    document.head.append(robots);
  }
  robots.content = indexable ? "index, follow" : "noindex, nofollow";
  let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  const publicHref = (code: Lang) => origin + path + "?lang=" + code;
  if (origin && publicRoute && available.includes(lang)) {
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.append(canonical);
    }
    canonical.href = publicHref(lang);
  } else canonical?.remove();
  document.querySelectorAll("link[data-voic-alternate]").forEach((link) => link.remove());
  if (origin && publicRoute && available.includes(lang)) {
    const alternatives = [...available.map((code) => [code, code] as const)];
    for (const [identity, code] of [...alternatives, ...(available.includes("ar") ? [["x-default", "ar"] as const] : [])]) {
      const link = document.createElement("link");
      link.rel = "alternate";
      link.hreflang = identity;
      link.href = publicHref(code);
      link.dataset.voicAlternate = "";
      document.head.append(link);
    }
  }
  if (publicRoute) {
    const content = description || translate(lang, "common:localizedDescription");
    for (const [attribute, key, value] of [["name", "description", content], ["property", "og:description", content], ["property", "og:title", document.title]]) {
      let tag = document.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
      if (!tag) {
        tag = document.createElement("meta");
        tag.setAttribute(attribute, key);
        document.head.append(tag);
      }
      tag.content = value;
    }
  }
}
