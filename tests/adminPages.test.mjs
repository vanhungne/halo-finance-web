import test from "node:test";
import assert from "node:assert/strict";
import { adminNavigation, currentAdminPath } from "../src/admin/adminNavigation.js";
import { canEditVisually } from "../src/admin/adminBlogContent.js";
import { parseAdminLimit } from "../src/admin/adminQueryClient.js";
import { receiptAiChanges, receiptAiFormOf, receiptImageProblem } from "../src/admin/receiptAiForm.js";
import { axisTicks, changePercent, rangeProblem, revenueBars, revenueRange, vietnamToday } from "../src/admin/revenueView.js";
import { adminMessages } from "../src/admin/adminMessages.js";

test("addresses of the two earlier consoles lead to a page that exists", () => {
  const expected = { "/admin-v2": "/admin", "/admin-v2/users": "/admin/users", "/admin/ads": "/admin/advertising", "/admin/blogs": "/admin/content", "/admin/blogs/create": "/admin/content",
    "/admin/packages": "/admin/subscriptions", "/admin/transaction": "/admin/billing", "/admin/config": "/admin/configuration", "/admin/ai-management": "/admin/receipt-ai", "/admin-v2/platform/": "/admin/platform" };
  for (const [from, to] of Object.entries(expected)) {
    assert.equal(currentAdminPath(from), to);
    assert.ok(adminNavigation.some((item) => item.path === to), to);
  }
  assert.equal(currentAdminPath("/admin/blogs/3B121F9B-4180-4f51-9ee5-6b26fb0d6059"), "/admin/content?blogId=3b121f9b-4180-4f51-9ee5-6b26fb0d6059");
});

test("every page and group has a name in both languages", () => {
  for (const locale of ["vi", "en"]) for (const item of adminNavigation) {
    assert.ok(adminMessages[locale][item.titleKey], item.titleKey);
    assert.ok(adminMessages[locale][`groups.${item.group}`], item.group);
  }
});

test("a page size left out of the address uses the page's own size", () => {
  assert.equal(parseAdminLimit(null, 20), 20);
  assert.equal(parseAdminLimit("", 20), 20);
  assert.equal(parseAdminLimit("abc", 20), 20);
  assert.equal(parseAdminLimit("50", 20), 50);
  assert.equal(parseAdminLimit("0", 20), 1);
  assert.equal(parseAdminLimit("5000", 20), 100);
});

test("sales ranges are Vietnam days and stay within what the server answers", () => {
  assert.equal(vietnamToday(Date.parse("2026-12-25T17:00:00Z")), "2026-12-26");
  assert.equal(vietnamToday(Date.parse("2026-12-25T16:59:59Z")), "2026-12-25");
  assert.deepEqual(revenueRange("last-month", "2027-01-15"), { from: "2026-12-01", to: "2026-12-31" });
  assert.deepEqual(revenueRange("30", "2026-12-26"), { from: "2026-11-27", to: "2026-12-26" });
  assert.equal(rangeProblem("2026-01-01", "2026-12-31"), null);
  assert.equal(rangeProblem("2026-01-02", "2026-01-01"), "order");
  assert.equal(rangeProblem("2025-01-01", "2026-12-31"), "long");
  assert.equal(rangeProblem("", "2026-12-31"), "incomplete");
});

test("long ranges are summed by month without losing a đồng", () => {
  const days = Array.from({ length: 70 }, (_, index) => ({ date: new Date(Date.UTC(2026, 0, 1 + index)).toISOString().slice(0, 10), revenue: "9007199254740993", orders: 1 }));
  const bars = revenueBars(days);
  assert.deepEqual(bars.map((bar) => bar.key), ["2026-01", "2026-02", "2026-03"]);
  assert.equal(bars[0].revenue, (9007199254740993n * 31n).toString());
  assert.equal(bars.reduce((sum, bar) => sum + bar.orders, 0), 70);
  assert.equal(revenueBars(days.slice(0, 62)).length, 62);
  assert.deepEqual(axisTicks([0, 0]), [0]);
  assert.ok(axisTicks([449000]).at(-1) >= 449000);
  assert.equal(changePercent("150", "100"), 50);
  assert.equal(changePercent("150", "0"), null);
});

test("a post the visual editor would damage opens as source only", () => {
  assert.equal(canEditVisually("<h2>A</h2><p><strong>b</strong></p>", { type: "doc", content: [{ type: "paragraph" }] }), true);
  assert.equal(canEditVisually("<table><tr><td>1</td></tr></table>", {}), false);
  assert.equal(canEditVisually('<p style="color:red">x</p>', {}), false);
  assert.equal(canEditVisually("<p>x</p>", { type: "doc", content: [{ type: "youtube" }] }), false);
});

test("the AI form sends only what changed and never an empty key", () => {
  const settings = { groqChatModel: "a", cloudflareAccountId: "id", gatewayUrl: null };
  const form = receiptAiFormOf(settings);
  assert.equal(form.groqApiKey, "");
  assert.deepEqual(receiptAiChanges(settings, form), {});
  assert.deepEqual(receiptAiChanges(settings, { ...form, groqChatModel: "", groqApiKey: " k " }), { groqChatModel: "", groqApiKey: "k" });
  assert.equal(receiptImageProblem({ type: "application/pdf", size: 1 }), "type");
  assert.equal(receiptImageProblem({ type: "image/png", size: 11 * 1024 * 1024 }), "size");
  assert.equal(receiptImageProblem({ type: "image/png", size: 1000 }), null);
});
