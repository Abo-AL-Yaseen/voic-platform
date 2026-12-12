import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const kitchenPath = "/recipes/heritage-kitchen";
const storageKey = "voic:heritage-kitchen:saved-plans";

async function useGuestSession(page: Page) {
  await page.route("**/api/v1/auth/session", (route) =>
    route.fulfill({ json: { user: null, staffAuth: "none", permissions: [] } }),
  );
}

test.beforeEach(async ({ page }) => {
  await useGuestSession(page);
});

for (const lang of ["ar", "en"]) {
  test(`opens both entry cards and keeps the ${lang} layout, metadata and focus`, async ({
    page,
  }, info) => {
    const arabic = lang === "ar";
    const title = arabic ? "سفرة من نابلس" : "A Table from Nablus";
    await page.clock.setFixedTime(new Date("2026-12-12T12:00:00+02:00"));
    await page.goto(`/?lang=${lang}`);
    const weekly = page.locator("#products + .hk-feature");
    await expect(page.locator("#products + .hk-feature + #story")).toHaveCount(1);
    const photo = weekly.locator("img");
    await photo.scrollIntoViewIfNeeded();
    await expect
      .poll(() => photo.evaluate((img: HTMLImageElement) => img.currentSrc))
      .toMatch(/recipe-qidra-lamb-photo-\d+\.webp/);
    await weekly.getByRole("link").click();
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeFocused();
    expect(new URL(page.url()).searchParams.get("menu")).toBe("qidra,salad");

    await page.goto(`/recipes?lang=${lang}`);
    const entry = page.locator(".page-intro + .hk-entry");
    await expect(page.locator(".hk-entry + .recipe-filters")).toBeVisible();
    await entry.getByRole("link").click();
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();

    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${kitchenPath}?lang=${lang}`);
      await expect(page).toHaveTitle(`${title} | VOIC`);
      await expect(page.locator("html")).toHaveAttribute("dir", arabic ? "rtl" : "ltr");
      await expect(page.locator("main")).toHaveAttribute("id", "main-content");
      await expect(page.locator(".hk-dish-photo img")).toHaveAttribute(
        "src",
        /recipe-qidra-lamb-photo-768\.webp/,
      );
      const geometry = await page.locator(".hk-grid").evaluate((grid) => ({
        columns: getComputedStyle(grid).gridTemplateColumns.split(" ").length,
        width: document.documentElement.scrollWidth,
      }));
      expect(geometry.columns).toBe(width > 760 ? 2 : 1);
      expect(geometry.width).toBeLessThanOrEqual(width);
      if (width !== 320) {
        await page.screenshot({
          path: info.outputPath(`planner-${lang}-${width}.png`),
          fullPage: true,
        });
      }
    }
    const scan = await new AxeBuilder({ page }).include(".hk-page").analyze();
    expect(scan.violations).toEqual([]);
  });
}

test("updates portions and menu, preserves the plan across languages, and copies a shareable plan", async ({
  page,
  context,
  browser,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(`${kitchenPath}?lang=en`);
  const guests = page.getByRole("combobox", { name: "Guests", exact: true });
  const mainDish = page.locator(".hk-dish h3").first();
  const rice = page.locator(".hk-shopping li").filter({ hasText: "Basmati rice" });
  await expect(guests).toHaveValue("8");
  await expect(rice).toContainText("4 cups");
  await guests.selectOption("1");
  await expect(rice).toContainText("0.5 cups");
  await guests.selectOption("24");
  await expect(rice).toContainText("12 cups");

  await page.getByRole("combobox", { name: "Occasion", exact: true }).selectOption("ramadan");
  await expect(mainDish).toHaveText("Shishbarak with yogurt");
  await page.getByRole("combobox", { name: "Time available", exact: true }).selectOption("45");
  await expect(mainDish).toHaveText("Mujadara with rice and onions");
  await page.getByRole("combobox", { name: "Time available", exact: true }).selectOption("150");
  await page.getByRole("combobox", { name: "Swap Main dish", exact: true }).selectOption("qidra");
  await expect(rice).toContainText("12 cups");
  await page.locator(".site-header select").selectOption("ar");
  await expect(page.getByRole("combobox", { name: "عدد الأشخاص", exact: true })).toHaveValue("24");
  await expect(page.getByRole("combobox", { name: "المناسبة", exact: true })).toHaveValue(
    "ramadan",
  );
  await expect(mainDish).toContainText("قدرة نابلسية");
  await page.locator(".site-header select").selectOption("en");
  await expect(rice).toContainText("12 cups");

  await page.getByRole("button", { name: "Copy list", exact: true }).click();
  await expect(page.getByText("Shopping list copied.")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "Basmati rice — 12 cups",
  );
  await page.getByRole("button", { name: "Copy share link", exact: true }).click();
  await expect(page.getByText("Table link copied.")).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(link).searchParams.get("time")).toBe("150");

  const otherContext = await browser.newContext();
  try {
    const recipient = await otherContext.newPage();
    await useGuestSession(recipient);
    await recipient.goto(link);
    await expect(recipient.getByRole("combobox", { name: "Guests", exact: true })).toHaveValue(
      "24",
    );
    await expect(recipient.getByRole("combobox", { name: "Occasion", exact: true })).toHaveValue(
      "ramadan",
    );
    await expect(
      recipient.getByRole("combobox", { name: "Swap Main dish", exact: true }),
    ).toHaveValue("qidra");
    await expect(recipient.getByRole("heading", { name: "Saved on this device" })).toHaveCount(0);
  } finally {
    await otherContext.close();
  }
});

test("offers manual copying, saves and opens locally, and reports a failed delete", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(Navigator.prototype, "clipboard", {
      get: () => ({
        writeText: async () => {
          throw new DOMException("Denied", "NotAllowedError");
        },
      }),
    }),
  );
  await page.goto(`${kitchenPath}?lang=en`);
  const guests = page.getByRole("combobox", { name: "Guests", exact: true });
  await guests.selectOption("1");
  await page.getByRole("button", { name: "Copy list", exact: true }).click();
  const list = page.getByLabel("Copy the list manually");
  await expect(list).toBeFocused();
  await expect(list).toHaveValue(/Basmati rice — 0\.5 cups/);
  await page.getByRole("button", { name: "Copy share link", exact: true }).click();
  await expect(page.getByLabel("Copy the link manually")).toHaveValue(/guests=1/);
  const save = page.getByRole("button", { name: "Save on this device", exact: true });
  await save.click();
  await save.click();
  const saved = page.locator(".hk-saved");
  await expect(saved.getByRole("heading", { name: "Saved on this device" })).toBeVisible();
  await expect(saved.getByRole("listitem")).toHaveCount(1);
  await page.reload();
  await expect(guests).toHaveValue("8");
  await saved.getByRole("button", { name: /^Family gathering/ }).click();
  await expect(guests).toHaveValue("1");

  await page.evaluate((key) => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (storageKey, value) {
      if (storageKey === key) throw new DOMException("Quota exceeded", "QuotaExceededError");
      write.call(this, storageKey, value);
    };
  }, storageKey);
  await saved.getByRole("button", { name: /^Remove / }).click();
  await expect(page.getByText("This browser couldn’t save the change.")).toBeVisible();
  await expect(saved.getByRole("listitem")).toHaveCount(1);
  await page.reload();
  await saved.getByRole("button", { name: /^Remove / }).click();
  await page.reload();
  await expect(saved.getByRole("listitem")).toHaveCount(0);
});

test("keeps planning available when storage reads and writes are denied", async ({ page }) => {
  await page.addInitScript((key) => {
    const read = Storage.prototype.getItem;
    Storage.prototype.getItem = function (storageKey) {
      if (storageKey === key) throw new DOMException("Denied", "SecurityError");
      return read.call(this, storageKey);
    };
  }, storageKey);
  await page.goto(`${kitchenPath}?lang=en`);
  await expect(page.getByText("Couldn’t read the tables saved on this device.")).toBeVisible();
  await page.getByRole("combobox", { name: "Guests", exact: true }).selectOption("24");
  await expect(page.locator(".hk-shopping li").filter({ hasText: "Basmati rice" })).toContainText(
    "12 cups",
  );
  await page.getByRole("button", { name: "Save on this device", exact: true }).click();
  await expect(page.getByText("This browser couldn’t save the change.")).toBeVisible();
});

test("handles unavailable published links and retries product reads", async ({ page }) => {
  await page.route("**/api/v1/recipes/qidra-with-lamb?*", (route) =>
    route.fulfill({ status: 404, json: { statusCode: 404 } }),
  );
  let failLookup = true;
  await page.route("**/api/v1/products/lookup?*", async (route) => {
    if (failLookup) {
      await route.fulfill({ status: 503, json: { statusCode: 503 } });
      return;
    }
    const response = await route.fetch();
    const data = await response.json();
    data.items = data.items.filter((item: { id: string }) => item.id !== "nabateen");
    data.unavailableIds.push("nabateen");
    await route.fulfill({ response, json: data });
  });
  await page.goto(`${kitchenPath}?lang=en`);
  const menu = page.locator(".hk-menu");
  await expect(menu.getByText("This content is currently unavailable.")).toBeVisible();
  await expect(menu.getByText("Could not load products. Please try again.")).toBeVisible();
  await expect(menu.getByRole("link", { name: /Original recipe/ })).toHaveCount(0);
  await expect(menu.locator(".hk-product-link")).toHaveCount(0);
  failLookup = false;
  await menu.getByRole("button", { name: "Retry", exact: true }).first().click();
  await expect(menu.getByText("Some suggested products are unavailable.")).toBeVisible();
  await expect(menu.locator('.hk-product-link[href*="nabateen"]')).toHaveCount(0);
  await expect(menu.locator('.hk-product-link[href*="reem-sunflower-oil"]')).toBeVisible();
  await expect(page.locator(".hk-shopping li").filter({ hasText: "Basmati rice" })).toContainText(
    "4 cups",
  );
});

test("opens the published recipe, product and the product’s store locator", async ({ page }) => {
  await page.goto(`${kitchenPath}?lang=en`);
  await page.getByRole("link", { name: /Original recipe/ }).click();
  await expect(page.locator("main h1")).toContainText(/qidra/i);
  await page.goBack();
  await page.locator('.hk-product-link[href*="nabateen"]').click();
  await expect(page.locator("main h1")).toContainText(/Al-Nabatin/i);
  await page.locator(".where-to-buy").click();
  await expect(page.getByRole("heading", { level: 1, name: "Points of sale" })).toBeVisible();
  expect(new URL(page.url()).searchParams.get("product")).toBe("nabateen");
  await expect(page.getByRole("combobox", { name: "Product", exact: true })).toHaveValue(
    "nabateen",
  );
});
