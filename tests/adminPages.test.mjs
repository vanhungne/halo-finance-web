import test from "node:test";
import assert from "node:assert/strict";
import { adminNavigation, currentAdminPath } from "../src/admin/adminNavigation.js";
import { canEditVisually } from "../src/admin/adminBlogContent.js";
import { parseAdminLimit } from "../src/admin/adminQueryClient.js";
import { isValidAdvertiseImageUrl, isValidAdvertiseRedirectUrl } from "../src/admin/advertiseForm.js";
import {
  RECEIPT_AI_PROVIDERS,
  isReceiptTotalMissing,
  receiptAiChanges,
  receiptAiFormOf,
  receiptImageProblem,
  receiptProviderBadge,
  receiptProviderReady,
  receiptWarning,
  summarizeReceiptAiTest,
  syncReceiptAiForm,
} from "../src/admin/receiptAiForm.js";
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

test("the AI form sends only what changed, preserves dirty edits on single-key removal, and validates 15 MB + HEIC uploads", () => {
  const settings = {
    gatewayUrl: "https://gemini.amzpro.space",
    apiKeyConfigured: false,
    groqChatModel: "openai/gpt-oss-20b",
    groqApiKeyConfigured: true,
    cloudflareAccountId: "",
    cloudflareApiTokenConfigured: true,
    cloudflareVisionModel: "@cf/meta/llama-4-scout-17b-16e-instruct",
  };
  const form = receiptAiFormOf(settings);
  assert.equal(form.groqApiKey, "");
  assert.deepEqual(receiptAiChanges(settings, form), {});
  assert.deepEqual(receiptAiChanges(settings, { ...form, groqChatModel: "", groqApiKey: " k " }), { groqChatModel: "", groqApiKey: "k" });

  // Provider readiness requires all mandatory parts (e.g. token + account ID for Cloudflare, key + URL for Gateway).
  assert.equal(receiptProviderReady("gateway", settings), false);
  assert.equal(receiptProviderReady("gateway", { ...settings, apiKeyConfigured: true }), true);
  assert.equal(receiptProviderReady("cloudflare", settings), false);
  assert.equal(receiptProviderReady("cloudflare", { ...settings, cloudflareAccountId: "cf-acc-1" }), true);
  assert.equal(receiptProviderReady("groq", settings), true);

  const cfProvider = RECEIPT_AI_PROVIDERS.find((p) => p.id === "cloudflare");
  assert.equal(receiptProviderBadge(cfProvider, settings, { cloudflareHealthy: false }), "unconfigured");
  assert.equal(receiptProviderBadge(cfProvider, { ...settings, cloudflareAccountId: "cf-acc-1" }, { cloudflareHealthy: false }), "down");

  // Partial test failure (e.g. broken candidate Gateway key while Groq fallback succeeds) surfaces a warning and previews testResult badges.
  const candidateForm = { ...form, apiKey: "bad-candidate-key" };
  const probeResult = {
    healthy: true,
    gatewayHealthy: false,
    groqHealthy: true,
    cloudflareHealthy: false,
    latencyMs: 140,
    model: "openai/gpt-oss-20b",
    message: "AI Gateway từ chối API key (HTTP 401/403). | Groq Chat+Voice Free OK (120ms)",
  };
  const summary = summarizeReceiptAiTest(probeResult, settings, candidateForm, (vi) => vi);
  assert.equal(summary.tone, "warning");
  assert.match(summary.message, /openai\/gpt-oss-20b/);
  assert.match(summary.message, /AI Gateway từ chối API key/);
  const gwProvider = RECEIPT_AI_PROVIDERS.find((p) => p.id === "gateway");
  assert.equal(receiptProviderBadge(gwProvider, settings, { gatewayHealthy: false }, probeResult, candidateForm), "down");

  const fullOk = summarizeReceiptAiTest(
    { healthy: true, gatewayHealthy: false, groqHealthy: true, cloudflareHealthy: false, latencyMs: 95, model: "openai/gpt-oss-20b" },
    settings,
    form,
    (vi) => vi,
  );
  assert.equal(fullOk.tone, "success");
  assert.match(fullOk.message, /openai\/gpt-oss-20b/);

  // Clearing one saved key preserves unsaved edits in unaffected fields.
  const dirtyForm = { ...form, gatewayUrl: "https://custom-gw.example", apiKey: "unsaved-gw-key", groqApiKey: "should-clear" };
  const nextSettings = { ...settings, groqApiKeyConfigured: false };
  const synced = syncReceiptAiForm(settings, nextSettings, dirtyForm, { groqApiKey: "" });
  assert.equal(synced.gatewayUrl, "https://custom-gw.example");
  assert.equal(synced.apiKey, "unsaved-gw-key");
  assert.equal(synced.groqApiKey, "");

  // Receipt image checks: 15 MB cap + Windows empty/octet-stream MIME fallback for .heic/.heif/.jpg/.png/.webp.
  assert.equal(receiptImageProblem({ type: "application/pdf", name: "receipt.pdf", size: 1 }), "type");
  assert.equal(receiptImageProblem({ type: "application/pdf", name: "fake.heic", size: 1 }), "type");
  assert.equal(receiptImageProblem({ type: "", name: "IMG_001.HEIC", size: 1024 }), null);
  assert.equal(receiptImageProblem({ type: "application/octet-stream", name: "photo.heif", size: 1024 }), null);
  assert.equal(receiptImageProblem({ type: "", name: "notes.txt", size: 1024 }), "type");
  assert.equal(receiptImageProblem({ type: "image/png", size: 15 * 1024 * 1024 }), null);
  assert.equal(receiptImageProblem({ type: "image/png", size: 16 * 1024 * 1024 }), "size");
  assert.equal(receiptWarning("SUBMISSION_ANOMALY", false), "Phát hiện bất thường");
  assert.equal(receiptWarning("SUBMISSION_ANOMALY", true), "Submission anomaly");
  assert.equal(isReceiptTotalMissing({ status: "REJECTED", amount: 0, warnings: [] }), true);
  assert.equal(isReceiptTotalMissing({ status: "NEEDS_REVIEW", amount: 0, warnings: ["TOTAL_MISSING"] }), true);
  assert.equal(isReceiptTotalMissing({ status: "COMPLETED", amount: 120000, warnings: [] }), false);
});

test("advertising URL validation aligns WebPopup and AppSlide rules with AdminAdvertiseCommandService", () => {
  assert.equal(isValidAdvertiseImageUrl("https://cdn.example.com/banner.webp"), true);
  assert.equal(isValidAdvertiseImageUrl("http://cdn.example.com/banner.webp"), false);
  assert.equal(isValidAdvertiseImageUrl("https://user:pass@cdn.example.com/banner.webp"), false);
  assert.equal(isValidAdvertiseImageUrl("https://cdn.example.com/" + "a".repeat(250)), false);

  assert.equal(isValidAdvertiseRedirectUrl("https://trolytaichinh.vn/promo", "WebPopup"), true);
  assert.equal(isValidAdvertiseRedirectUrl("http://trolytaichinh.vn/promo", "WebPopup"), false);
  assert.equal(isValidAdvertiseRedirectUrl("app://camera", "WebPopup"), false);

  assert.equal(isValidAdvertiseRedirectUrl("https://trolytaichinh.vn/promo", "AppSlide"), true);
  assert.equal(isValidAdvertiseRedirectUrl("app://group-fund", "AppSlide"), true);
  assert.equal(isValidAdvertiseRedirectUrl("app://camera/extra?x=1", "AppSlide"), false);
  assert.equal(isValidAdvertiseRedirectUrl("https://trolytaichinh.vn/" + "a".repeat(250), "AppSlide"), false);
});
