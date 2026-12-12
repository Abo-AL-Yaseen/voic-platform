import assert from "node:assert/strict";
import test from "node:test";
import { loadSource } from "./load-source.mjs";

const { inquiryResultCount } = await loadSource("utils/inquiryLabels.ts");
const { staffInquiryFilters, staffInquiryLocation } = await loadSource("utils/staffInquiryLocation.ts");

test("inquiry counts use English singular/plural and all Arabic cardinal forms", () => {
  for (const [count, english, arabic] of [
    [0, "0 results", "لا توجد نتائج"],
    [1, "1 result", "نتيجة واحدة"],
    [2, "2 results", "نتيجتان"],
    [3, "3 results", "٣ نتائج"],
    [10, "10 results", "١٠ نتائج"],
    [11, "11 results", "١١ نتيجة"],
    [99, "99 results", "٩٩ نتيجة"],
    [100, "100 results", "١٠٠ نتيجة"],
    [102, "102 results", "١٠٢ نتيجة"],
    [103, "103 results", "١٠٣ نتائج"],
  ]) {
    assert.equal(inquiryResultCount(count, "en"), english);
    assert.equal(inquiryResultCount(count, "ar"), arabic);
  }
});

test("list URL edits preserve unrelated repeated parameters and reset only the intended filters", () => {
  const original =
    "?lang=en&q=old&status=closed&destination=Nablus&sort=asc&page=4&pageSize=2&tag=a&tag=b";
  const filters = staffInquiryFilters(original);
  const updated = new URL(
    staffInquiryLocation({ ...filters, q: "VOIC-١", page: 1 }, original),
    "https://example.test",
  );
  assert.equal(updated.pathname, "/staff/inquiries");
  assert.equal(updated.searchParams.get("q"), "VOIC-١");
  assert.equal(updated.searchParams.get("lang"), "en");
  assert.equal(updated.searchParams.get("status"), "closed");
  assert.equal(updated.searchParams.get("destination"), "Nablus");
  assert.equal(updated.searchParams.get("page"), "1");
  assert.equal(updated.searchParams.get("pageSize"), "2");
  assert.deepEqual(updated.searchParams.getAll("tag"), ["a", "b"]);
  const cleared = new URL(staffInquiryLocation(staffInquiryFilters(""), original), updated.origin);
  assert.deepEqual(staffInquiryFilters(cleared.search), staffInquiryFilters(""));
  assert.equal(cleared.searchParams.get("lang"), "en");
  assert.deepEqual(cleared.searchParams.getAll("tag"), ["a", "b"]);
  for (const key of ["q", "status", "destination"])
    assert.equal(cleared.searchParams.has(key), false);
});
