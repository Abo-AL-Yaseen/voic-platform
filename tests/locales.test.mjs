import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { loadSource } from "./load-source.mjs";

const i18n = await loadSource("i18n.ts");
const { translate } = await loadSource("translations.ts");

test("Arabic, English and German are selectable and unsupported links use Arabic RTL", () => {
  assert.deepEqual(Object.keys(i18n.localeName), ["ar", "en", "de"]);
  assert.deepEqual(Object.keys(i18n.ui), ["ar", "en", "de"]);
  for (const locale of [null, "", "ar", "fr", "unknown"]) {
    assert.equal(i18n.resolveLang(locale), "ar");
    assert.equal(i18n.direction(i18n.resolveLang(locale)), "rtl");
    assert.equal(i18n.pick(i18n.resolveLang(locale), "منتجاتنا", "Products"), "منتجاتنا");
  }
  assert.equal(i18n.resolveLang("en", "de"), "en");
  assert.equal(i18n.resolveLang(null, "de"), "de");
  assert.equal(i18n.resolveLang("de"), "de");
  assert.equal(i18n.resolveLang("fr", "de"), "ar");
  assert.equal(i18n.direction("de"), "ltr");
  assert.equal(i18n.direction("en"), "ltr");
  assert.equal(i18n.pick("en", "منتجاتنا", "Products"), "Products");
});

test("legacy locale links retain product, filters and comparison when navigating", () => {
  const originalWindow = globalThis.window;
  globalThis.window = { location: { origin: "https://voic.example" } };
  try {
    const original = new URL(
      "/products/ghazal?lang=de&usage=الطبخ&compare=ghazal&compare=nabateen#details",
      window.location.origin,
    );
    const locale = i18n.resolveLang(original.searchParams.get("lang"));
    const fallback = new URL(i18n.withLang(original.href, locale), original.origin);
    assert.equal(fallback.pathname, "/products/ghazal");
    assert.equal(fallback.searchParams.get("lang"), "de");
    assert.equal(fallback.searchParams.get("usage"), "الطبخ");
    assert.deepEqual(fallback.searchParams.getAll("compare"), ["ghazal", "nabateen"]);
    assert.equal(fallback.hash, "#details");
    const english = new URL(i18n.withLang(fallback.href, "en"), original.origin);
    assert.equal(english.searchParams.get("lang"), "en");
    assert.equal(english.pathname, fallback.pathname);
    assert.equal(english.searchParams.get("usage"), "الطبخ");
  } finally {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  }
});

test("German interpolation uses the resolved locale", () => {
  assert.equal(translate("de", "common:removeItem", { name: "Al-Ghazal" }), "Al-Ghazal entfernen");
  assert.equal(i18n.formatSize("1.7 كغم", "de"), "1,7 kg");
});

test("each feature message has translations with matching interpolation names", async () => {
  const { readdir } = await import("node:fs/promises");
  const folder = new URL("../src/locales/", import.meta.url);
  for (const file of await readdir(folder)) {
    const bundle = JSON.parse(await readFile(new URL(file, folder), "utf8"));
    for (const [key, values] of Object.entries(bundle)) {
      const placeholders = (text) => [...text.matchAll(/\{\{(\w+)(?:,\s*\w+)?\}\}/g)].map((x) => x[1]).sort();
      for (const lang of ["ar", "en", "de"]) {
        assert.equal(typeof values[lang], "string", file + ":" + key + ":" + lang);
        assert.deepEqual(placeholders(values[lang]), placeholders(values.en), file + ":" + key + ":" + lang);
      }
    }
  }
});
