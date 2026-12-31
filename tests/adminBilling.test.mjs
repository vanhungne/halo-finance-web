import test from "node:test";
import assert from "node:assert/strict";
import { campaignPayload, draftForm, draftPayload, emptyCampaign, fromVietnamInput, grantPayload, grantablePlans, holderNote, periodStatusOf, settingsForm, settingsPayload, toVietnamInput } from "../src/admin/billingAdmin.js";
import { adminCommandMessage, adminServerMessage } from "../src/admin/adminCommandOutcome.js";
import { recoveryResponseMatches, terminalRecoveryReceipt, validRecoveryLocator } from "../src/admin/adminRecoveryJournal.js";

const actor = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const target = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const own = "99999999-9999-4999-8999-999999999999";
const key = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const empty = "00000000-0000-0000-0000-000000000000";
const receipt = { status: "COMMITTED", targetId: target, operationId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd", auditId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee" };
const locator = (action, targetId, version) => ({ actor, action, targetId, key, version });

test("times are typed in Vietnam time and an untouched one goes back exactly as it came", () => {
  assert.equal(toVietnamInput("2026-12-31T17:30:45Z"), "2027-01-01T00:30");
  assert.equal(fromVietnamInput("2027-01-01T00:30", "2026-12-31T17:30:45Z"), "2026-12-31T17:30:45Z");
  assert.equal(fromVietnamInput("2027-01-01T00:31", "2026-12-31T17:30:45Z"), "2027-01-01T00:31:00+07:00");
  assert.equal(fromVietnamInput(""), null);
  assert.throws(() => fromVietnamInput("2027-13-01T00:00"));
});

test("settings go back whole: clearing the business date is the only thing that clears it", () => {
  const settings = { businessEnforcedFrom: "2027-01-31T17:00:00Z", personalEnforcedFrom: null, personalPaused: false, checkoutAndroidEnabled: true, checkoutIosEnabled: false, trialPlanId: target, trialDays: 14 };
  const form = settingsForm(settings);
  assert.deepEqual(settingsPayload(settings, form).payload, settings);
  assert.equal(settingsPayload(settings, { ...form, businessFrom: "" }).payload.businessEnforcedFrom, null);
  assert.equal(settingsPayload(settings, { ...form, trialDays: "0" }).error, "trialDays");
});

test("a draft starts from the draft, else from what is on sale, and sends every feature", () => {
  const features = [{ key: "personal.categories", limit: null }, { key: "personal.saving_goals", limit: 3 }, { key: "personal.ai.receipt_scan.daily", limit: 0 }];
  const plan = { kind: "personal", isDefault: false, versions: [{ status: "published", features, prices: [{ periodDays: 30, amount: "29000" }] }] };
  const form = draftForm(plan);
  assert.deepEqual(draftPayload(plan, form).payload, { entitlements: { "personal.categories": null, "personal.saving_goals": 3, "personal.ai.receipt_scan.daily": 0 }, prices: [{ periodDays: 30, amount: "29000" }] });
  for (const amount of ["29500", "0", "29.000", "1e6", ""]) assert.equal(draftPayload(plan, { ...form, prices: [{ periodDays: "30", amount }] }).error, "prices", amount);
  assert.equal(draftPayload(plan, { ...form, prices: [] }).error, "prices");
  assert.equal(draftPayload(plan, { ...form, prices: [form.prices[0], form.prices[0]] }).error, "prices", "one price per period");
  assert.equal(draftPayload(plan, { ...form, values: { ...form.values, "personal.categories": "-1" } }).error, "personal.categories");
  assert.deepEqual(draftPayload({ ...plan, isDefault: true }, form).payload.prices, [], "a default plan is never priced");
  assert.equal(Object.keys(draftPayload({ kind: "business", isDefault: true }, draftForm({ kind: "business", versions: [] })).payload.entitlements).length, 7);
});

test("a campaign sends only the fields of its kind", () => {
  const form = { ...emptyCampaign(), name: " Khai trương ", reason: "Thử", percent: "20", amountOff: "50000", sharedCode: "TET2027" };
  const percent = campaignPayload(form).payload;
  assert.deepEqual([percent.name, percent.percent, percent.amountOff, percent.grantDays, percent.sharedCode, percent.maxRedemptions], ["Khai trương", 20, null, null, "TET2027", null]);
  const days = campaignPayload({ ...form, kind: "days", planId: target, periodDays: "30" }).payload;
  assert.deepEqual([days.percent, days.amountOff, days.grantDays, days.periodDays, days.sharedCode], [null, null, 30, null, null]);
  assert.equal(campaignPayload({ ...form, kind: "days" }).error, "planId");
  assert.equal(campaignPayload({ ...form, percent: "51" }).error, "percent");
  assert.equal(campaignPayload({ ...form, kind: "amount", amountOff: "50500" }).error, "amountOff");
  assert.equal(campaignPayload({ ...form, startsAt: "2027-01-02T00:00", endsAt: "2027-01-01T00:00" }).error, "endsAt");
});

test("a grant names who, what, how long and why", () => {
  const form = { subjectType: "company", subjectId: ` ${target} `, planId: own, days: "30", reason: " Bù sự cố " };
  assert.deepEqual(grantPayload(form).payload, { subjectType: "company", subjectId: target, planId: own, days: 30, reason: "Bù sự cố" });
  for (const [change, error] of [[{ subjectId: "x" }, "subjectId"], [{ planId: "" }, "planId"], [{ days: "367" }, "days"], [{ reason: " " }, "reason"]]) assert.equal(grantPayload({ ...form, ...change }).error, error);
});

test("a refused command shows the server's sentence, never a bare code; an unknown outcome never reads as refused", () => {
  const http = (status, data) => ({ response: { status, data } });
  assert.deepEqual(adminCommandMessage(http(409, { errorCode: "BILLING_NO_DRAFT", message: "Gói này chưa có bản nháp." })), { uncertain: false, message: "Gói này chưa có bản nháp." });
  assert.deepEqual(adminCommandMessage(http(400, { code: 400, message: ["Số ngày dùng thử không hợp lệ."] })), { uncertain: false, message: "Số ngày dùng thử không hợp lệ." });
  assert.deepEqual(adminCommandMessage(http(409, { errorCode: "BILLING_NO_DRAFT", errorMessage: "Gói này chưa có bản nháp." })), { uncertain: false, message: "Gói này chưa có bản nháp." });
  assert.equal(adminServerMessage(http(400, { errorMessage: "   ", message: "Câu thông báo thật." })), "Câu thông báo thật.");
  assert.equal(adminServerMessage(http(400, { message: ["", "Lỗi đầu tiên hợp lệ."] })), "Lỗi đầu tiên hợp lệ.");
  assert.equal(adminServerMessage(http(400, { message: { invalid: true } })), null);
  assert.equal(adminServerMessage(http(400, { message: "" })), null);
  assert.equal(adminCommandMessage(http(502, { message: "Bad gateway here" })).uncertain, true);
  assert.equal(adminCommandMessage(new Error("Network Error")).uncertain, true);
  assert.match(adminCommandMessage(http(403, { errorCode: "ADMIN_STEP_UP_CANCELLED", message: "ADMIN_STEP_UP_CANCELLED" })).message, /huỷ xác nhận mật khẩu/);
  assert.match(adminCommandMessage(http(409, { errorCode: "ADMIN_STALE_VERSION" })).message, /vừa được người khác thay đổi/);
  assert.match(adminCommandMessage(http(400, { errorCode: "SOME_CODE", message: "SOME_CODE" }), "en").message, /did not accept/);
  assert.match(adminCommandMessage(http(400, { errorCode: "SOME_CODE", errorMessage: "SOME_CODE" }), "en").message, /did not accept/);
});

test("each plan command is saved for recovery with exactly the target and version it was sent with", () => {
  const good = [["BILLING_PLAN_CREATE", null, "0"], ["BILLING_CAMPAIGN_CREATE", null, "0"], ["BILLING_SETTINGS_UPDATE", null, "3"], ["BILLING_GRANT", target, "0"], ["BILLING_GRANT_REVOKE", target, "0"], ["BILLING_CODES_CREATE", target, "0"],
    ["BILLING_DRAFT_SAVE", target, "0"], ["BILLING_DRAFT_SAVE", target, "2"], ["BILLING_DRAFT_DISCARD", target, "1"], ["BILLING_PLAN_PUBLISH", target, "1"], ["BILLING_PLAN_UPDATE", target, "1"],
    ["BILLING_PLAN_RETIRE", target, "1"], ["BILLING_CAMPAIGN_PAUSE", target, "1"], ["BILLING_ORDER_CONFIRM", target, "1"]];
  for (const args of good) assert.equal(validRecoveryLocator(locator(...args)), true, args.join());
  for (const args of [["BILLING_PLAN_CREATE", target, "0"], ["BILLING_PLAN_CREATE", null, "1"], ["BILLING_SETTINGS_UPDATE", null, "0"], ["BILLING_SETTINGS_UPDATE", target, "1"], ["BILLING_GRANT", null, "0"],
    ["BILLING_GRANT", target, "1"], ["BILLING_PLAN_PUBLISH", target, "0"], ["BILLING_ORDER_CONFIRM", target, "x"], ["BILLING_OTHER", target, "1"]])
    assert.equal(validRecoveryLocator(locator(...args)), false, args.join());
});

test("a receipt settles a plan command only when it is about the right row", () => {
  assert.equal(terminalRecoveryReceipt(locator("BILLING_ORDER_CONFIRM", target, "1"), receipt), true);
  assert.equal(terminalRecoveryReceipt(locator("BILLING_ORDER_CONFIRM", target, "1"), { ...receipt, targetId: own }), false);
  assert.equal(terminalRecoveryReceipt(locator("BILLING_GRANT", target, "0"), { ...receipt, targetId: own }), true, "a grant answers with the period it made");
  assert.equal(terminalRecoveryReceipt(locator("BILLING_SETTINGS_UPDATE", null, "1"), { ...receipt, targetId: empty }), true);
  assert.equal(terminalRecoveryReceipt(locator("BILLING_PLAN_CREATE", null, "0"), { ...receipt, targetId: empty }), false);
  assert.equal(terminalRecoveryReceipt(locator("BILLING_GRANT_REVOKE", target, "0"), { ...receipt, targetId: own }), false, "taking a gift back answers with that very period");
  const response = { action: "BILLING_SETTINGS_UPDATE", scopeId: empty, expectedVersion: "1", state: "COMMITTED", receipt: { ...receipt, targetId: empty } };
  assert.equal(recoveryResponseMatches(locator("BILLING_SETTINGS_UPDATE", null, "1"), response), true);
  assert.equal(recoveryResponseMatches(locator("BILLING_SETTINGS_UPDATE", null, "2"), response), false);
});

test("only plans on sale of the right kind can be given, and the admin is told when a plan changes nothing yet", () => {
  const plan = (id, kind, extra = {}) => ({ id, kind, isDefault: false, retiredAt: null, versions: [{ status: "published" }], ...extra });
  const plans = [plan("biz", "business"), plan("me", "personal"), plan("free", "business", { isDefault: true }), plan("old", "business", { retiredAt: "2026-01-01" }), plan("draft", "business", { versions: [{ status: "draft" }] })];
  assert.deepEqual(grantablePlans(plans, "company").map((p) => p.id), ["biz"]);
  assert.deepEqual(grantablePlans(plans, "user").map((p) => p.id), ["me"]);
  const x = (vi) => vi;
  assert.match(holderNote("company", { enforcement: "off" }, x), /Chưa áp giới hạn/);
  assert.equal(holderNote("company", { enforcement: "on" }, x), null);
  assert.match(holderNote("user", { mode: "free" }, x), /đang miễn phí/);
  assert.equal(holderNote("user", { mode: "enforced" }, x), null);
});

test("periodStatusOf tolerates up to 30 seconds of client-behind-server clock skew on active grants", () => {
  const now = Date.parse("2026-12-31T10:00:00Z");
  assert.equal(periodStatusOf({ startsAt: "2026-12-31T10:00:12Z", endsAt: "2027-01-30T10:00:12Z", revokedAt: null }, now), "running");
  assert.equal(periodStatusOf({ startsAt: "2026-12-31T10:00:30Z", endsAt: "2027-01-30T10:00:30Z", revokedAt: null }, now), "running");
  assert.equal(periodStatusOf({ startsAt: "2026-12-31T10:00:31Z", endsAt: "2027-01-30T10:00:31Z", revokedAt: null }, now), "upcoming");
  assert.equal(periodStatusOf({ startsAt: "2026-12-01T10:00:00Z", endsAt: "2026-12-31T10:00:00Z", revokedAt: null }, now), "ended");
  assert.equal(periodStatusOf({ startsAt: "2026-12-31T10:00:05Z", endsAt: "2027-01-30T10:00:05Z", revokedAt: "2026-12-31T10:01:00Z" }, now), "revoked");
});
