import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs";

// Every API request, including mutations, is intercepted. No real CMS/session writes.
const pages = JSON.parse(
  fs.readFileSync(new URL("../../backend/data/pages-baseline.json", import.meta.url), "utf8"),
);
const initialBody = {
  id: "fixture-product",
  slug: "fixture-product",
  nameAr: "منتج اختبار معزول",
  nameEn: "Isolated fixture product",
  descriptionAr: "وصف اختبار",
  descriptionEn: "Fixture description",
  ingredientsAr: null,
  ingredientsEn: "Confirmed fixture ingredients",
  ingredientsApproved: false,
  brandKey: "fixture-brand",
  categoryKey: "cat-one",
  useKeys: ["use-two", "missing-use", "use-one"],
  displayUseKeys: ["use-one"],
  referenceOrder: 317,
  featuredOrder: 2,
  image: "/assets/a9248.png",
  packages: [
    {
      id: "saved-option",
      position: 7,
      sizeKey: "legacy.16",
      sizeAr: "16 كغم",
      sizeEn: "16 kg",
      amount: "16.000",
      unit: "kg",
      packagingAr: "عبوة PET",
      packagingEn: "PET container",
      packagingPublished: true,
      published: true,
    },
  ],
};
function record(body = structuredClone(initialBody), kind = "products") {
  return {
    key: `${kind}:${body.id}`,
    kind,
    id: body.id,
    slug: body.slug,
    version: 4,
    draftId: "draft-4",
    publishedId: "published-1",
    reviewId: null as string | null,
    approvalScope: "development",
    approvedBy: null,
    archived: false,
    draft: { id: "draft-4", number: 4, body },
    published: { id: "published-1", number: 1, body: structuredClone(body) },
    permissions: { canWrite: true, canPublish: false, productionWrites: false },
  };
}
async function fixtures(page: Page, administrator = false, writable = true) {
  let current = record(),
    conflict = false,
    taxonomyFailure = false,
    detailFailure = false,
    saveFailure = false,
    saveDelay = 0;
  const writes: any[] = [],
    published = structuredClone(current.published);
  const terms = {
    categories: [
      { id: "cat-one", ar: "تصنيف أول", en: "First category" },
      { id: "cat-two", ar: "تصنيف ثان", en: "Second category" },
    ],
    uses: [
      { id: "use-one", ar: "استخدام أول", en: "First use" },
      { id: "use-two", ar: "استخدام ثان", en: "Second use" },
    ],
  };
  const role = administrator ? "administrator" : "content_editor",
    permissions = { canWrite: writable, canPublish: administrator };
  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url()),
      path = url.pathname,
      method = route.request().method();
    if (method === "POST") {
      expect(path).toMatch(/^\/api\/v1\/staff\/content\/products\/[^/]+\/actions$/);
      const input = route.request().postDataJSON();
      writes.push(structuredClone(input));
      await new Promise((resolve) => setTimeout(resolve, saveDelay));
      if (saveFailure) return route.fulfill({ status: 503, json: { code: "UNAVAILABLE" } });
      expect(route.request().headers()["x-csrf-token"]).toBe("fixture-only");
      if (conflict) {
        conflict = false;
        current.version++;
        current.draft.body.nameEn = "Newer server name";
        return route.fulfill({ status: 409, json: { code: "CONTENT_CONFLICT" } });
      }
      expect(input.version).toBe(input.action === "create" ? 0 : current.version);
      if (["save", "create"].includes(input.action)) {
        current.draft.body = structuredClone(input.body);
        current.id = input.body.id;
        current.slug = input.body.slug;
        current.reviewId = null;
        current.draftId = `draft-${current.version + 1}`;
        current.draft.id = current.draftId;
        if (input.action === "create") {
          current.publishedId = null;
          current.published = null as any;
        }
      }
      if (input.action === "review") current.reviewId = current.draftId;
      if (input.action === "publish") {
        expect(administrator).toBe(true);
        expect(current.reviewId).toBe(current.draftId);
        current.published = structuredClone(current.draft);
        current.publishedId = current.draftId;
      }
      if (input.action === "archive") {
        current.archived = true;
        current.publishedId = null;
      }
      current.version++;
      return route.fulfill({ json: { ...current, permissions } });
    }
    expect(method).toBe("GET");
    let body: any;
    if (path === "/api/v1/auth/session")
      body = {
        user: {
          id: "isolated-editor",
          name: "Fixture",
          email: "editor@example.test",
          role,
          emailVerified: true,
        },
        csrfToken: "fixture-only",
        staffAuth: "complete",
        permissions: [
          "staff:access",
          "content:edit",
          ...(administrator ? ["staff:manage", "content:publish"] : []),
        ],
      };
    else if (path === "/api/v1/staff/access")
      body = {
        role,
        permissions: [
          "staff:access",
          "content:edit",
          ...(administrator ? ["content:publish"] : []),
        ],
      };
    else if (path.startsWith("/api/v1/content/"))
      body = pages.find((x: any) => x.id === path.split("/").at(-1));
    else if (path === "/api/v1/staff/content/metadata")
      body = {
        brands: [{ id: "fixture-brand", ar: "علامة اختبار", en: "Fixture brand" }],
        permissions,
      };
    else if (path === "/api/v1/staff/content/media")
      body = {
        items: [
          {
            id: "fixture-media",
            url: "/assets/a9248.png",
            source: "original",
            altAr: "صورة اختبار",
            altEn: "Fixture image",
            archived: false,
          },
        ],
        page: 1,
        totalPages: 1,
        total: 1,
        pageSize: 12,
      };
    else if (path.startsWith("/api/v1/staff/content/products/")) {
      if (detailFailure) return route.fulfill({ status: 503, json: { code: "UNAVAILABLE" } });
      body = { ...current, permissions };
    } else if (/\/staff\/content\/(categories|uses)/.test(path)) {
      if (taxonomyFailure) return route.fulfill({ status: 503, json: { code: "UNAVAILABLE" } });
      const [, kind, id] = path.match(/\/content\/(categories|uses)(?:\/([^/]+))?/)!,
        rows = terms[kind as keyof typeof terms];
      body = id
        ? {
            ...record(),
            kind,
            id,
            archived: false,
            published: { body: rows.find((x) => x.id === id) },
          }
        : {
            items: rows.map((x) => ({ id: x.id })),
            page: 1,
            totalPages: 1,
            total: rows.length,
            pageSize: 50,
          };
    } else return route.fulfill({ status: 404, json: { code: "UNUSED_FIXTURE_ENDPOINT" } });
    return route.fulfill({ json: body });
  });
  return {
    writes,
    current: () => current,
    published,
    conflict: () => {
      conflict = true;
    },
    taxonomyFailure: () => {
      taxonomyFailure = true;
    },
    image: (value: string | null) => {
      current.draft.body.image = value as any;
    },
    saveFailure: (value: boolean) => {
      saveFailure = value;
    },
    saveDelay: (value: number) => {
      saveDelay = value;
    },
    detailFailure: (value: boolean) => {
      detailFailure = value;
    },
  };
}

const path = "/staff/products/fixture-product";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const input = (page: Page, name: string) => page.getByLabel(name, { exact: true });

for (const lang of ["ar", "en"])
  for (const width of [390, 1440]) {
    test(`${lang} ${width}px: compact tabs, taxonomy, package dialog and a lossless save`, async ({
      page,
    }, info) => {
      const ar = lang === "ar";
      const t = (a: string, e: string) => (ar ? a : e);
      await page.setViewportSize({ width, height: 850 });
      const api = await fixtures(page);
      await page.goto(path + "?lang=" + lang);
      await tab(page, t("المعلومات", "Information")).waitFor();
      await expect(page.getByRole("tabpanel")).toHaveCount(2);
      await tab(page, "English").click();
      const name = input(
        page,
        t("اسم المنتج — مطلوب للنشر", "Product name — required for publication"),
      );
      await name.fill("Edited fixture name");
      await tab(page, "العربية").click();
      await expect(name).toHaveValue(initialBody.nameAr);
      await tab(page, t("التصنيف", "Classification")).click();
      await expect(name).toHaveCount(0);
      await input(page, t("الفئة — مطلوب", "Category — required")).selectOption({
        label: t("تصنيف ثان", "Second category"),
      });
      await button(page, t("اختيار الاستخدامات", "Choose Uses")).click();
      await input(page, t("بحث في الخيارات", "Search options")).fill(t("استخدام أول", "First use"));
      await expect(
        page.getByRole("checkbox", { name: t("استخدام أول", "First use") }),
      ).toBeChecked();
      await expect(
        page.getByText(t("مرجع غير متاح", "Unavailable reference"), { exact: true }),
      ).toBeVisible();
      await tab(page, t("العبوات", "Packaging")).click();
      await button(page, t("إضافة عبوة", "Add package")).click();
      let dialog = page.getByRole("dialog");
      await dialog.getByLabel(t("الحجم بالإنجليزية", "English size")).fill("2 L");
      await dialog.getByLabel(t("المقدار", "Amount"), { exact: true }).fill("2");
      await dialog
        .getByRole("button", { name: t("حفظ العبوة في المسودة", "Save package to draft") })
        .click();
      await expect(dialog.getByRole("alert")).toBeVisible();
      await dialog.getByLabel(t("الوحدة", "Unit"), { exact: true }).selectOption("L");
      await dialog
        .getByRole("button", { name: t("حفظ العبوة في المسودة", "Save package to draft") })
        .click();
      await button(page, t("إزالة", "Remove")).click();
      await button(page, t("تأكيد", "Confirm")).click();
      await expect(button(page, t("إزالة", "Remove"))).toHaveCount(0);
      await button(page, t("تعديل", "Edit")).click();
      dialog = page.getByRole("dialog");
      await expect(dialog.getByLabel(t("المقدار", "Amount"), { exact: true })).toHaveValue(
        "16.000",
      );
      await dialog.getByRole("button", { name: t("إلغاء", "Cancel"), exact: true }).click();
      await tab(page, t("الصورة", "Image")).click();
      await expect(page.locator("img.product-editor-picture")).toBeVisible();
      await button(page, t("إزالة الصورة من المسودة", "Remove draft image")).click();
      await button(page, t("رفع أو اختيار صورة", "Upload or choose image")).click();
      await page
        .getByRole("dialog")
        .getByRole("button", { name: t("اختيار الصورة", "Select image"), exact: true })
        .click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await tab(page, t("المعلومات", "Information")).click();
      await tab(page, "English").click();
      await expect(name).toHaveValue("Edited fixture name");
      await button(page, t("معاينة", "Preview")).click();
      await expect(
        page.getByRole("dialog").getByRole("heading", { name: "Edited fixture name" }),
      ).toBeVisible();
      await page.keyboard.press("Escape");
      await button(page, t("حفظ التغييرات", "Save changes")).click();
      await expect.poll(() => api.writes.length).toBe(1);
      expect(api.writes[0].body).toEqual({
        ...initialBody,
        nameEn: "Edited fixture name",
        categoryKey: "cat-two",
      });
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(width);
      const a11y = await new AxeBuilder({ page })
        .include(".cms-editor")
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      expect(a11y.violations.map(({ id }) => id)).toEqual([]);
      await page.screenshot({
        path: info.outputPath(`product-${lang}-${width}.png`),
        fullPage: true,
      });
    });
  }

test("failed saves, optimistic conflicts, archive controls, and hidden saved packages", async ({
  page,
}) => {
  const api = await fixtures(page, true);
  await page.goto(path + "?lang=en");
  const name = input(page, "Product name — required for publication");
  await name.fill("Retained text");
  api.saveFailure(true);
  await button(page, "Save changes").click();
  await expect(page.getByRole("alert")).toContainText("Your input remains");
  await expect(name).toHaveValue("Retained text");
  api.saveFailure(false);
  api.conflict();
  await button(page, "Save changes").click();
  await button(page, "Compare revisions").click();
  await expect(page.getByRole("dialog").getByText("Newer server name")).toBeVisible();
  await button(page, "Keep my changes").click();
  await expect(name).toHaveValue("Retained text");
  await tab(page, "Packaging").click();
  await button(page, "Hide").click();
  await expect(page.getByRole("dialog")).toContainText("references are retained");
  await button(page, "Confirm").click();
  await button(page, "Save changes").click();
  await expect(page.getByRole("status").filter({ hasText: "Draft saved." })).toBeVisible();
  expect(api.current().draft.body.packages).toEqual([
    { ...initialBody.packages[0], published: false },
  ]);
  await button(page, "Submit for review").click();
  await button(page, "Update published version").click();
  await expect(api.writes.at(-1)?.action).toBe("review");
  await button(page, "Confirm publication").click();
  await expect.poll(() => api.writes.at(-1)?.action).toBe("publish");
  await button(page, "Archive").click();
  await expect(page.getByRole("dialog")).toContainText("Retained text");
  await button(page, "Confirm archive").click();
  await expect.poll(() => api.writes.at(-1)?.action).toBe("archive");
});

test("new product generates an identity, validates hidden sections, and protects unsaved input", async ({
  page,
}) => {
  const api = await fixtures(page);
  await page.goto("/staff/products/new?lang=en");
  await input(page, "Product name — required for publication").fill("New fixture");
  await button(page, "Save changes").click();
  await expect(input(page, "Brand — required")).toHaveAttribute("aria-invalid", "true");
  await input(page, "Brand — required").selectOption({ label: "Fixture brand" });
  await button(page, "Save changes").click();
  await expect(tab(page, "Classification")).toHaveAttribute("aria-selected", "true");
  await expect(input(page, "Category — required")).toBeFocused();
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("link", { name: "Back to list" }).click();
  await expect(page).toHaveURL(/\/staff\/products\/new/);
  await input(page, "Category — required").selectOption({ label: "First category" });
  await button(page, "Save changes").click();
  await expect(page).toHaveURL(/\/staff\/products\/product-/);
  expect(api.writes[0].body).toMatchObject({ nameEn: "New fixture", nameAr: "" });
  expect(api.writes[0].body.id).toEqual(api.writes[0].body.slug);
  await expect(button(page, "Archive")).toHaveCount(0);
});

test("read-only editor offers preview without mutations", async ({ page }) => {
  await fixtures(page, true, false);
  await page.goto(path + "?lang=en");
  await expect(button(page, "Preview")).toBeVisible();
  await expect(button(page, "Save changes")).toHaveCount(0);
  await expect(button(page, "Archive")).toHaveCount(0);
});

test("publishing guidance reflects the saved draft, review status and staff role", async ({ page }, info) => {
  await fixtures(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(path + "?lang=en");
  await expect(page.getByText("Send the draft for an administrator to publish.", { exact: true })).toBeVisible();
  await button(page, "Submit for review").click();
  await expect(page.getByText("An administrator can now publish this draft.", { exact: true })).toBeVisible();
  await expect(button(page, "Update published version")).toHaveCount(0);
  await button(page, "Staff menu").click();
  await expect(page.getByRole("navigation", { name: "Staff navigation" }).getByRole("link", { name: "Products", exact: true }))
    .toHaveAttribute("aria-current", "page");
  await page.screenshot({ path: info.outputPath("review-guidance-mobile.png"), fullPage: true });
});

test("unsupported content and media URLs display recovery links without crashing", async ({ page }) => {
  await fixtures(page, true);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.name));
  for (const [url, destination] of [
    ["/staff/content/new", "/staff/content"],
    ["/staff/media/unknown", "/staff/media"],
    ["/staff/products/fixture-product/unknown", "/staff/products"],
  ]) {
    await page.goto(url + "?lang=en");
    await expect(page.getByRole("heading", { name: "Page not found", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to list", exact: true })).toHaveAttribute("href", destination + "?lang=en");
  }
  expect(errors).toEqual([]);
});

test("preview keeps keyboard focus inside the dialog and returns it to the opener", async ({ page }) => {
  await fixtures(page);
  await page.goto(path + "?lang=en");
  const preview = button(page, "Preview");
  await preview.click();
  const dialog = page.getByRole("dialog");
  const close = dialog.getByRole("button", { name: "Close dialog", exact: true });
  await expect(close).toBeFocused();
  await dialog.evaluate((element) => {
    const hidden = document.createElement("div");
    hidden.hidden = true;
    hidden.append(document.createElement("button"));
    element.append(hidden);
  });
  await page.keyboard.press("Shift+Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(preview).toBeFocused();
});
