import { expect, test } from "@playwright/test";

test("German preference preserves query, hash and history while explicit locale wins", async ({ page }) => {
  await page.goto("/products?usage=cooking&page=2#product-list");
  const language = page.locator(".site-header select");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await language.selectOption("de");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page).toHaveURL(/usage=cooking.*page=2.*lang=de#product-list$/);
  await page.goBack();
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await page.goForward();
  await expect(language).toHaveValue("de");
  await page.reload();
  await expect(language).toHaveValue("de");
  await page.goto("/");
  await expect(page.locator("main h1")).toContainText("Geschmack, der uns verbindet");
  await page.goto("/?lang=en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.goto("/?lang=fr");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("German catalog, product filter and locator read real public content", async ({ page, request }) => {
  const response = await request.get("/api/v1/products?lang=de&q=Sonnenblumenöl&sort=asc");
  expect(response.ok()).toBeTruthy();
  const products = (await response.json()).items;
  expect(products.some((product: { id: string }) => product.id === "reem-sunflower-oil")).toBeTruthy();
  expect(products.every((product: { availableLocales: string[] }) => product.availableLocales.includes("de"))).toBeTruthy();
  await page.goto("/products/nabateen?lang=de");
  await expect(page.locator("main h1")).toHaveText("Al-Nabatin");
  await expect(page.getByText("1,7 kg", { exact: true }).first()).toBeVisible();
  await page.getByRole("link", { name: "Wo gibt es dieses Produkt?", exact: true }).first().click();
  await expect(page).toHaveURL(/store-locator.*product=nabateen.*lang=de/);
  await expect(page.locator(".locator-results h2")).toContainText("Geschäfte für Al-Nabatin");
  await page.locator(".locator-store-select").first().click();
  await expect(page.getByRole("link", { name: "Route planen" }).first()).toBeVisible();
});

test("German chooser compares 2 kg cooking products", async ({ page }) => {
  await page.goto("/find-your-product?lang=de");
  await page.getByRole("button", { name: "Für den Haushalt", exact: true }).click();
  await page.getByRole("button", { name: "Weiter", exact: true }).click();
  await page.getByRole("button", { name: "Kochen", exact: true }).click();
  await page.getByRole("button", { name: "Weiter", exact: true }).click();
  await page.getByRole("button", { name: "2 kg", exact: true }).click();
  await page.getByRole("button", { name: "Ergebnisse anzeigen", exact: true }).click();
  await expect(page.locator(".chooser-results .product-card")).toHaveCount(2);
  for (const option of await page.getByRole("checkbox", { name: "Zum Vergleich hinzufügen" }).all())
    await option.check();
  await page.getByRole("button", { name: /Produkte vergleichen/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("columnheader", { name: "Al-Kawakib" })).toBeVisible();
  await expect(dialog.getByRole("columnheader", { name: "Al-Ghazal" })).toBeVisible();
});

test("German planner opens an existing plan, scales quantities and uses the published recipe", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/recipes/heritage-kitchen?lang=de&occasion=ramadan&guests=8&time=150");
  await expect(page.locator(".hk-dish h3").first()).toContainText("Shishbarak");
  await page.locator(".hk-swap select").first().selectOption("qidra");
  const rice = page.locator(".hk-shopping li").filter({ hasText: /Basmati/ });
  await expect(rice).toContainText("4 Tassen");
  await page.getByRole("combobox", { name: "Gäste" }).selectOption("12");
  await expect(rice).toContainText("6 Tassen");
  await page.getByRole("button", { name: "Liste kopieren", exact: true }).click();
  await expect(page.getByText("Einkaufsliste kopiert.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Auf diesem Gerät speichern", exact: true }).click();
  await expect(page.getByText("Das Menü wurde auf diesem Gerät gespeichert.")).toBeVisible();
  await page.getByRole("button", { name: "Link zum Teilen kopieren", exact: true }).click();
  const share = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(share).searchParams.get("guests")).toBe("12");
  expect(new URL(share).searchParams.get("lang")).toBe("de");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole("link", { name: /Originalrezept/ }).first().click();
  await expect(page.locator("h1")).toHaveText("Qidra mit Lamm");
  await page.getByRole("button", { name: "Doppelte Menge" }).click();
  await page.getByRole("checkbox").first().check();
  await expect(page.getByRole("checkbox").first()).toBeChecked();
  await expect(page.getByRole("checkbox").first()).toHaveAccessibleName(/4 Tassen/);
});

test("switching language preserves unsaved customer form values", async ({ page }) => {
  await page.goto("/register?lang=de");
  await page.getByLabel("Vollständiger Name", { exact: true }).fill("Müller");
  await page.locator(".site-header select").selectOption("en");
  await expect(page.getByLabel("Full name", { exact: true })).toHaveValue("Müller");
  await page.locator(".site-header select").selectOption("de");
  await expect(page.getByLabel("Vollständiger Name", { exact: true })).toHaveValue("Müller");
});

test("German staff invitation reads a new fragment on the same page and clears old inputs", async ({ page }) => {
  await page.goto("/staff-invitation?lang=de#token=" + "a".repeat(64));
  const name = page.getByLabel("Name", { exact: true });
  const password = page.getByLabel("Passwort", { exact: true });
  await expect(name).toBeVisible();
  await expect.poll(() => new URL(page.url()).hash).toBe("");
  await name.fill("Frühere Einladung");
  await password.fill("temporary test input");
  await page.evaluate(() => { window.location.hash = "token=" + "b".repeat(64); });
  await expect(name).toHaveValue("");
  await expect(password).toHaveValue("");
  await expect.poll(() => new URL(page.url()).hash).toBe("");
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
});
