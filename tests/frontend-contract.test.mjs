import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("locale and preview routing contracts are explicit", async () => {
  const [app, i18n] = await Promise.all([read("src/App.tsx"), read("src/locale.ts")]);
  assert.match(i18n, /de: { name: "Deutsch", direction: "ltr", region: "de-DE" }/);
  assert.match(app, /path === "\/login"/);
  assert.match(app, /path === "\/inquiries\/new"/);
  assert.match(app, /path === "\/privacy"/);
  assert.match(app, /import\.meta\.env\.MODE !== "production"[\s\S]*path === "\/__preview"/);
});

test("private credentials and roles are not persisted in browser storage", async () => {
  const files = await Promise.all([
    read("src/App.tsx"),
    read("src/pages/AuthPages.tsx"),
    read("src/pages/AccountPages.tsx"),
    read("src/pages/NewInquiryPage.tsx"),
    read("src/pages/StaffPages.tsx"),
  ]);
  const source = files.join("\n");
  assert.doesNotMatch(source, /localStorage|sessionStorage/);
  assert.doesNotMatch(source, /\bfetch\s*\(/);
});
