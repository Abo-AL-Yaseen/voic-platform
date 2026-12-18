import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/v1/auth/session", (route) =>
    route.fulfill({ json: { user: null, staffAuth: "none", permissions: [] } }),
  );
});

test("keyboard skip link focuses the rendered landmark in Arabic and English", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const lang of ["ar", "en"]) {
    await page.goto(`/products?lang=${lang}`);
    await expect(page.locator(".catalog-card").first()).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.locator(".skip-link")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("main")).toBeFocused();
    await expect(page.locator("html")).toHaveAttribute("dir", lang === "ar" ? "rtl" : "ltr");
  }
});

test("chooser removes selections independently and carries business selections forward", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/find-your-product?lang=en");
  await page.getByRole("button", { name: "For business", exact: true }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.locator(".choice-grid button").first().click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Help me with supply options", exact: true }).click();
  await page.getByRole("button", { name: "See results", exact: true }).click();
  const card = page.locator(".chooser-results .product-card").first();
  await card.getByRole("checkbox").check();
  await card.getByRole("button", { name: "Add to inquiry", exact: true }).click();
  await expect(page.getByRole("button", { name: "Compare products (1)", exact: true })).toBeDisabled();
  const selected = page.getByRole("list", { name: "Selected products", exact: true });
  await expect(selected.getByRole("button", { name: /from inquiry$/ })).toBeVisible();
  await selected.getByRole("button", { name: /from comparison$/ }).click();
  await expect(card.getByRole("checkbox")).not.toBeChecked();
  await expect(card.getByRole("button", { name: "Added to inquiry", exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: info.outputPath("chooser-mobile.png"), fullPage: true });
  await page.getByRole("link", { name: "Start a business inquiry", exact: true }).click();
  const ids = new URL(page.url()).searchParams.get("products");
  expect(ids).toBeTruthy();
  await page.locator(".business-hero-actions").getByRole("link", {
    name: "Start a supply inquiry",
    exact: true,
  }).click();
  expect(new URL(page.url()).pathname).toBe("/inquiries/new");
  expect(new URL(page.url()).searchParams.get("products")).toBe(ids);
  await expect(page.locator(".inquiry-choice input:checked")).toHaveCount(ids!.split(",").length);
});

test("the prepared contact message can be selected when clipboard access is denied", async ({ page }, info) => {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, "clipboard", {
    get: () => ({ writeText: async () => { throw new DOMException("Denied", "NotAllowedError"); } }),
  }));
  await page.goto("/contact?topic=quality&lang=en");
  const form = page.locator(".inquiry-form");
  await form.getByRole("button", { name: "Copy message", exact: true }).click();
  await expect(form.getByLabel(/Contact name/)).toHaveAttribute("aria-invalid", "true");
  await form.getByLabel(/Contact name/).fill("QA contact");
  await form.getByLabel(/^Email/).fill("qa@example.test");
  await form.getByLabel(/Destination country/).fill("Palestine");
  await form.getByRole("button", { name: "Copy message", exact: true }).click();
  const text = form.getByLabel("Message text to copy", { exact: true });
  await expect(text).toBeFocused();
  await expect(text).toHaveValue(/QA contact/);
  await expect(text).toHaveValue(/Quality and specification documents/);
  expect(await text.evaluate((element: HTMLTextAreaElement) => element.selectionEnd)).toBeGreaterThan(0);
  await page.screenshot({ path: info.outputPath("contact-copy-fallback.png"), fullPage: true });
});

test("recipe category text passes mobile contrast, and an unlinked recipe offers a catalog link", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/recipes?lang=en");
  await expect(page.locator(".recipe-card").first()).toBeVisible();
  const audit = await new AxeBuilder({ page }).include(".recipe-grid").withRules(["color-contrast"]).analyze();
  expect(audit.violations).toEqual([]);
  await page.screenshot({ path: info.outputPath("recipes-contrast.png"), fullPage: true });
  await page.goto("/recipes/fish-with-vegetables?lang=en");
  await expect(page.locator("main h1")).toBeVisible();
  const double = page.getByRole("button", { name: "Double", exact: true });
  await expect(double).toHaveAttribute("aria-pressed", "false");
  await double.press("Enter");
  await expect(double).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Original", exact: true })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await expect(page.locator(".generic-catalog-cta a")).toHaveAttribute("href", "/products?lang=en");
  await expect(page.getByText("No products available here.", { exact: true })).toHaveCount(0);
});

test("catalog keeps both comparison choices after a delayed page and filter change", async ({ page }) => {
  await page.route("**/api/v1/products?*", async (route) => {
    const query = new URL(route.request().url()).searchParams;
    if (query.get("page") === "2" || query.get("q")) {
      const response = await route.fetch();
      await new Promise((resolve) => setTimeout(resolve, 300));
      await route.fulfill({ response });
    } else await route.continue();
  });
  await page.goto("/products?lang=en&business=1");
  const cards = page.locator(".catalog-card");
  const firstName = await cards.first().locator("h3").innerText();
  await cards.first().getByRole("checkbox").check();
  await cards.first().getByRole("button", { name: "Add to inquiry", exact: true }).click();
  const choices = page.getByRole("region", { name: "Products selected for comparison" });
  await expect(choices).toContainText(firstName);
  await page.getByRole("navigation", { name: "Result pages" }).getByRole("button", { name: "Next" }).click();
  await expect(page.locator(".catalog-pagination [role=status]")).toHaveText("2 / 2");
  const secondName = await cards.first().locator("h3").innerText();
  expect(secondName).not.toBe(firstName);
  await cards.first().getByRole("checkbox").check();
  await expect(choices).toContainText(secondName);
  await page.getByLabel("Search products", { exact: true }).fill("absent-voic-qa");
  await expect(page.getByRole("heading", { name: "No products match your search" })).toBeVisible();
  await expect(choices).toContainText(firstName);
  await expect(choices).toContainText(secondName);
  await expect(page.locator(".inquiry-selection-bar")).toContainText(firstName);
  await expect(page.locator(".inquiry-selection-bar")).not.toContainText(secondName);
});
