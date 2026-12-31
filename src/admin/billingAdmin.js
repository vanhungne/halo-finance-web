// Pure rules of the plans admin page (no React). Money stays digits; every time typed or shown is Vietnam time (UTC+7 all year).

const VN_OFFSET_MS = 7 * 3600 * 1000;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Every key the backend's BillingFeatures knows. The server refuses a draft that misses one, so a key added there shows up at once.
export const BILLING_FEATURES = Object.freeze({
  business: [
    { key: "biz.seats", type: "limit", vi: "Người dùng (tính cả chủ)", en: "Users (owner included)" },
    { key: "biz.active_projects", type: "limit", vi: "Dự án đang mở", en: "Open projects" },
    { key: "biz.role.viewer", type: "flag", vi: "Vai trò Thành viên (chỉ xem)", en: "Viewer role (view only)" },
    { key: "biz.role.accountant", type: "flag", vi: "Vai trò Kế toán và duyệt 2 bước", en: "Accountant role and two-step approval" },
    { key: "biz.period_close", type: "flag", vi: "Khoá sổ kỳ", en: "Period close" },
    { key: "biz.ai.receipt_scan.daily", type: "limit", vi: "Quét hoá đơn AI mỗi ngày", en: "AI receipt scans per day" },
    { key: "biz.ai.voice.daily", type: "limit", vi: "Nhập bằng giọng nói mỗi ngày", en: "Voice entries per day" },
  ],
  personal: [
    { key: "personal.categories", type: "limit", vi: "Danh mục tự tạo", en: "Custom categories" },
    { key: "personal.saving_goals", type: "limit", vi: "Mục tiêu tiết kiệm đang mở", en: "Open saving goals" },
    { key: "personal.ai.receipt_scan.daily", type: "limit", vi: "Quét hoá đơn AI mỗi ngày", en: "AI receipt scans per day" },
  ],
});

export const isUuid = (value) => uuid.test(String(value ?? "").trim());

// An instant as the value of a datetime-local input in Vietnam time, and back. "" and null are "not set".
export function toVietnamInput(iso) {
  const at = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(at) ? "" : new Date(at + VN_OFFSET_MS).toISOString().slice(0, 16);
}
// original: what the server sent. A field nobody touched goes back exactly as it came, seconds included, so it is not taken for a change.
export function fromVietnamInput(value, original = null) {
  if (!value) return null;
  if (original && value === toVietnamInput(original)) return original;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) || Number.isNaN(Date.parse(`${value}:00+07:00`))) throw new RangeError("INVALID_DATE");
  return `${value}:00+07:00`;
}
export function vietnamDateTime(iso, english = false) {
  const at = iso ? new Date(iso) : null;
  if (!at || Number.isNaN(at.getTime())) return "—";
  return new Intl.DateTimeFormat(english ? "en-GB" : "vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(at);
}

const whole = (text, min, max) => {
  const value = String(text ?? "").trim();
  if (!/^\d{1,9}$/.test(value) || Number(value) < min || Number(value) > max) return undefined;
  return Number(value);
};
const optionalWhole = (text, min, max) => String(text ?? "").trim() === "" ? null : whole(text, min, max);

// The draft form of a plan: from its draft, else what is on sale now, else empty. Limits are text ("" is unlimited), flags booleans.
export function draftForm(plan) {
  const versions = plan?.versions ?? [];
  const source = versions.find((row) => row.status === "draft") ?? versions.find((row) => row.status === "published");
  const values = Object.fromEntries((BILLING_FEATURES[plan?.kind] ?? []).map((feature) => {
    const held = source?.features?.find((row) => row.key === feature.key);
    return [feature.key, feature.type === "flag" ? held?.enabled === true : source ? String(held?.limit ?? "") : "0"];
  }));
  return { values, prices: (source?.prices ?? []).map((price) => ({ periodDays: String(price.periodDays), amount: price.amount })) };
}

// The request, or { error } naming the field to fix. The server checks everything again.
export function draftPayload(plan, form) {
  const entitlements = {};
  for (const feature of BILLING_FEATURES[plan.kind]) {
    if (feature.type === "flag") { entitlements[feature.key] = form.values[feature.key] === true; continue; }
    const limit = optionalWhole(form.values[feature.key], 0, 1_000_000);
    if (limit === undefined) return { error: feature.key };
    entitlements[feature.key] = limit;
  }
  const prices = [];
  for (const row of plan.isDefault ? [] : form.prices) {
    const periodDays = whole(row.periodDays, 1, 1095);
    const amount = String(row.amount ?? "").trim();
    if (periodDays === undefined || prices.some((price) => price.periodDays === periodDays)
      || !/^[1-9]\d{3,11}$/.test(amount) || !amount.endsWith("000")) return { error: "prices" };
    prices.push({ periodDays, amount });
  }
  if (!plan.isDefault && (prices.length < 1 || prices.length > 4)) return { error: "prices" };
  return { payload: { entitlements, prices } };
}

export const emptyCampaign = () => ({ name: "", kind: "percent", planKind: "business", percent: "10", amountOff: "", planId: "", periodDays: "", grantDays: "30",
  newCustomersOnly: false, startsAt: "", endsAt: "", maxRedemptions: "", maxPerBuyer: "1", sharedCode: "", reason: "" });

// Only the fields of the chosen kind are sent, so a value left in a hidden field cannot reach the server.
export function campaignPayload(form) {
  const name = form.name.trim(); const reason = form.reason.trim();
  if (!name) return { error: "name" };
  if (!reason) return { error: "reason" };
  const percent = form.kind === "percent" ? whole(form.percent, 1, 50) : null;
  if (percent === undefined) return { error: "percent" };
  const amountOff = form.kind === "amount" ? form.amountOff.trim() : null;
  if (amountOff !== null && !/^[1-9]\d*000$/.test(amountOff)) return { error: "amountOff" };
  const grantDays = form.kind === "days" ? whole(form.grantDays, 1, 366) : null;
  if (grantDays === undefined) return { error: "grantDays" };
  if (form.kind === "days" && !form.planId) return { error: "planId" };
  const periodDays = form.kind === "days" ? null : optionalWhole(form.periodDays, 1, 1095);
  if (periodDays === undefined) return { error: "periodDays" };
  const maxRedemptions = optionalWhole(form.maxRedemptions, 1, 1_000_000);
  if (maxRedemptions === undefined) return { error: "maxRedemptions" };
  const maxPerBuyer = whole(form.maxPerBuyer, 1, 100);
  if (maxPerBuyer === undefined) return { error: "maxPerBuyer" };
  let startsAt; let endsAt;
  try { startsAt = fromVietnamInput(form.startsAt); endsAt = fromVietnamInput(form.endsAt); } catch { return { error: "endsAt" }; }
  if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) return { error: "endsAt" };
  const sharedCode = form.kind === "days" ? null : form.sharedCode.trim() || null;
  return { payload: { name, kind: form.kind, planKind: form.planKind, percent, amountOff, planId: form.planId || null, periodDays, grantDays,
    newCustomersOnly: form.newCustomersOnly, startsAt, endsAt, maxRedemptions, maxPerBuyer, sharedCode, reason } };
}

export function settingsForm(settings) {
  return { businessFrom: toVietnamInput(settings.businessEnforcedFrom), personalFrom: toVietnamInput(settings.personalEnforcedFrom), personalPaused: settings.personalPaused,
    android: settings.checkoutAndroidEnabled, ios: settings.checkoutIosEnabled, trialPlanId: settings.trialPlanId ?? "", trialDays: String(settings.trialDays) };
}
// The whole row goes back: a field left out would be cleared.
export function settingsPayload(settings, form) {
  const trialDays = whole(form.trialDays, 1, 60);
  if (trialDays === undefined) return { error: "trialDays" };
  try {
    return { payload: { personalEnforcedFrom: fromVietnamInput(form.personalFrom, settings.personalEnforcedFrom), personalPaused: form.personalPaused,
      checkoutAndroidEnabled: form.android, checkoutIosEnabled: form.ios, trialPlanId: form.trialPlanId || null, trialDays,
      businessEnforcedFrom: fromVietnamInput(form.businessFrom, settings.businessEnforcedFrom) } };
  } catch { return { error: "date" }; }
}

export const grantDays = [30, 90, 365];

/** The plans that can be given: on sale, of the subject's kind, never a default plan. */
export const grantablePlans = (plans, type) => plans.filter((plan) => plan.kind === (type === "company" ? "business" : "personal") && !plan.isDefault && !plan.retiredAt && plan.versions.some((row) => row.status === "published"));

/** Why a plan may change nothing yet for this customer; null when plans already apply. */
export function holderNote(type, current, x) {
  if (type === "user") return current.mode === "free" ? x("Phần cá nhân đang miễn phí cho mọi người: gói tặng chỉ có tác dụng từ ngày áp dụng gói cá nhân.", "The personal side is free for everyone: a gift takes effect once personal plans apply.")
    : current.mode === "scheduled" ? x("Gói cá nhân chưa tới ngày áp dụng.", "Personal plans do not apply yet.") : null;
  return current.enforcement === "off" ? x("Chưa áp giới hạn gói kinh doanh nên khách chưa thấy khác biệt. Đặt ngày ở Gói & thanh toán, mục Áp dụng.", "Business limits are not applied, so the customer sees no difference yet. Set the date under Plans & payments.")
    : current.enforcement === "scheduled" ? x("Giới hạn gói kinh doanh chưa tới ngày áp dụng.", "Business limits do not apply yet.") : null;
}

export function grantPayload(form) {
  const days = whole(form.days, 1, 366);
  if (!isUuid(form.subjectId)) return { error: "subjectId" };
  if (!form.planId) return { error: "planId" };
  if (days === undefined) return { error: "days" };
  if (!form.reason.trim()) return { error: "reason" };
  return { payload: { subjectType: form.subjectType, subjectId: form.subjectId.trim(), planId: form.planId, days, reason: form.reason.trim() } };
}

export const PERIOD_START_SKEW_MS = 30_000;

/** Classifies a held plan period ("revoked" | "ended" | "upcoming" | "running"), tolerating up to 30s of client-behind-server clock skew. */
export function periodStatusOf(row, now) {
  if (row?.revokedAt) return "revoked";
  if (Date.parse(row?.endsAt) <= now) return "ended";
  if (Date.parse(row?.startsAt) > now + PERIOD_START_SKEW_MS) return "upcoming";
  return "running";
}
