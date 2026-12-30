export const ADMIN_RECOVERY_STORAGE_KEY = "halo-admin-command-recovery-v1";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const nonzeroId = (value) => typeof value === "string" && uuid.test(value) && value !== "00000000-0000-0000-0000-000000000000";
const actions = new Set([
  "REPORT_REPLY", "REPORT_TYPE_CREATE", "REPORT_TYPE_UPDATE", "REPORT_TYPE_DELETE",
  "SET_ACCOUNT_LIFECYCLE", "ACCOUNT_SET_ROLE",
  "ADVERTISE_CREATE", "ADVERTISE_UPDATE", "ADVERTISE_DELETE", "ADVERTISE_SET_STATUS",
  "BLOG_CREATE", "BLOG_UPDATE", "BLOG_DELETE", "BLOG_SET_PUBLICATION",
  "SYSTEM_CONFIG_CREATE", "SYSTEM_CONFIG_UPDATE", "SYSTEM_CONFIG_DELETE",
  "SUBSCRIPTION_CREATE", "SUBSCRIPTION_UPDATE", "SUBSCRIPTION_DELETE", "SUBSCRIPTION_SET_STATUS",
]);
// Plan commands (backend AdminCommandRecoveryService.Billing): what each one's target and version may be. "none": no target, version "0".
// "unversioned": a target and "0". "draft": a target and a version that may be 0. "settings": the one settings row, no target, a version.
// ownTarget: the receipt names a row of its own (a draft, a period), not the target the command was sent to.
const billing = new Map(Object.entries({
  BILLING_PLAN_CREATE: { shape: "none" }, BILLING_CAMPAIGN_CREATE: { shape: "none" },
  BILLING_GRANT: { shape: "unversioned", ownTarget: true }, BILLING_GRANT_REVOKE: { shape: "unversioned" }, BILLING_CODES_CREATE: { shape: "unversioned" },
  BILLING_DRAFT_SAVE: { shape: "draft", ownTarget: true }, BILLING_DRAFT_DISCARD: { shape: "row", ownTarget: true },
  BILLING_PLAN_PUBLISH: { shape: "row", ownTarget: true }, BILLING_PLAN_UPDATE: { shape: "row" }, BILLING_PLAN_RETIRE: { shape: "row" },
  BILLING_CAMPAIGN_PAUSE: { shape: "row" }, BILLING_ORDER_CONFIRM: { shape: "row" },
  BILLING_TRANSFER_SETTLE: { shape: "unversioned" },
  BILLING_SETTINGS_UPDATE: { shape: "settings" },
}));
const rowVersion = (value) => /^[1-9]\d{0,18}$/.test(value) && BigInt(value) <= 9223372036854775807n;
function validBillingLocator({ shape }, value) {
  const target = shape === "none" || shape === "settings" ? value.targetId === null : nonzeroId(value.targetId);
  const version = shape === "none" || shape === "unversioned" ? value.version === "0"
    : rowVersion(value.version) || (shape === "draft" && value.version === "0");
  return target && version;
}

export function validRecoveryLocator(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)
    || Object.keys(value).sort().join() !== "action,actor,key,targetId,version"
    || !nonzeroId(value.actor) || !nonzeroId(value.key) || !(actions.has(value.action) || billing.has(value.action))) return false;
  if (typeof value.version !== "string" || value.version.length < 1 || value.version.length > 128) return false;
  if (billing.has(value.action)) return validBillingLocator(billing.get(value.action), value);
  if (["SYSTEM_CONFIG_CREATE", "SYSTEM_CONFIG_UPDATE", "SYSTEM_CONFIG_DELETE"].includes(value.action)) {
    if (value.action === "SYSTEM_CONFIG_CREATE") return value.targetId === null && value.version === "0";
    return (value.action === "SYSTEM_CONFIG_UPDATE" ? (value.targetId === null || nonzeroId(value.targetId)) : nonzeroId(value.targetId))
      && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,7})?(?:Z|[+-]\d{2}:\d{2})$/.test(value.version)
      && Number.isFinite(Date.parse(value.version));
  }
  if (!/^[A-Za-z0-9_-]+$/.test(value.version)) return false;
  if (value.action === "REPORT_TYPE_CREATE") {
    return value.targetId === null && value.version === "0";
  }
  if (value.action === "SUBSCRIPTION_CREATE") {
    return value.targetId === null && value.version === "0";
  }
  if (value.action === "ADVERTISE_CREATE") {
    return value.targetId === null && value.version === "0";
  }
  if (value.action === "BLOG_CREATE") {
    return nonzeroId(value.targetId) && value.version === "0";
  }
  if (!nonzeroId(value.targetId) || value.version === "0") return false;
  if (!["SET_ACCOUNT_LIFECYCLE", "ACCOUNT_SET_ROLE"].includes(value.action)
    && (!/^(0|[1-9]\d{0,18})$/.test(value.version) || BigInt(value.version) > 9223372036854775807n)) return false;
  return true;
}

export function terminalRecoveryReceipt(locator, receipt) {
  return validRecoveryLocator(locator) && ["COMMITTED", "REJECTED"].includes(receipt?.status)
    && nonzeroId(receipt.operationId) && nonzeroId(receipt.auditId)
    // The settings are one row without an id: their receipt carries the empty one.
    && (locator.action === "BILLING_SETTINGS_UPDATE" ? receipt.targetId === "00000000-0000-0000-0000-000000000000" : nonzeroId(receipt.targetId))
    && !(billing.has(locator.action) && receipt.status !== "COMMITTED")
    && (["ADVERTISE_CREATE", "SUBSCRIPTION_CREATE", "REPORT_TYPE_CREATE", "BLOG_CREATE", "SYSTEM_CONFIG_CREATE"].includes(locator.action)
      || billing.get(locator.action)?.ownTarget || locator.targetId === null || receipt.targetId.toLowerCase() === locator.targetId.toLowerCase());
}

export function recoveryResponseMatches(locator, response) {
  return response?.action === locator.action && response?.expectedVersion === locator.version
    && response?.scopeId?.toLowerCase() === (locator.targetId ?? "00000000-0000-0000-0000-000000000000").toLowerCase()
    && response.state === response.receipt?.status && terminalRecoveryReceipt(locator, response.receipt);
}

const responseIdentityMatches = (locator, response) => validRecoveryLocator(locator) && response?.action === locator.action
  && response?.expectedVersion === locator.version
  && response?.scopeId?.toLowerCase() === (locator.targetId ?? "00000000-0000-0000-0000-000000000000").toLowerCase();

export function unseenRecoveryCanBeCancelled(locator, response) {
  return responseIdentityMatches(locator, response) && response.state === "UNKNOWN" && response.receipt == null
    && response.disposition == null && response.canCancelUnseen === true;
}

export function cancelledRecoveryResponseMatches(locator, response) {
  return responseIdentityMatches(locator, response) && response.state === "CANCELLED" && response.receipt === null
    && response.canCancelUnseen === false && response.disposition?.outcomeCode === "CANCELLED_BEFORE_ACCEPTANCE"
    && nonzeroId(response.disposition.operationId) && nonzeroId(response.disposition.auditId);
}

/** One unresolved intent per tab. Only opaque recovery metadata is persisted. */
export function createAdminRecoveryJournal(storage) {
  const listeners = new Set();
  const emit = (event) => listeners.forEach((listener) => listener(event));
  const readRaw = () => {
    const raw = storage().getItem(ADMIN_RECOVERY_STORAGE_KEY);
    if (raw === null) return null;
    if (raw.length > 1024) throw new Error("Recovery metadata is invalid.");
    const value = JSON.parse(raw);
    if (!validRecoveryLocator(value)) throw new Error("Recovery metadata is invalid.");
    return value;
  };
  const same = (left, right) => left && right && ["actor", "action", "targetId", "key", "version"].every((field) => left[field] === right[field]);
  return {
    read(actor) {
      const value = readRaw();
      if (value && value.actor !== actor) throw new Error("Recovery belongs to another session.");
      return value;
    },
    bindActor(actor) { const value = readRaw(); if (value && value.actor !== actor) this.clear(); },
    reserve(locator) {
      if (!validRecoveryLocator(locator)) throw new Error("Invalid recovery identity.");
      const current = readRaw();
      if (current && !same(current, locator)) throw new Error("Resolve the previous Admin command first.");
      const encoded = JSON.stringify(locator); storage().setItem(ADMIN_RECOVERY_STORAGE_KEY, encoded);
      if (storage().getItem(ADMIN_RECOVERY_STORAGE_KEY) !== encoded) throw new Error("Recovery metadata could not be saved.");
      emit({ type: "changed" });
    },
    resolve(locator, receipt) {
      if (!same(readRaw(), locator) || !terminalRecoveryReceipt(locator, receipt)) return false;
      storage().removeItem(ADMIN_RECOVERY_STORAGE_KEY);
      if (storage().getItem(ADMIN_RECOVERY_STORAGE_KEY) !== null) throw new Error("Recovery metadata could not be cleared.");
      emit({ type: "resolved", locator, receipt }); return true;
    },
    resolveDisposition(locator, response) {
      if (!same(readRaw(), locator) || !cancelledRecoveryResponseMatches(locator, response)) return false;
      storage().removeItem(ADMIN_RECOVERY_STORAGE_KEY);
      if (storage().getItem(ADMIN_RECOVERY_STORAGE_KEY) !== null) throw new Error("Recovery metadata could not be cleared.");
      emit({ type: "disposed", locator, disposition: response.disposition }); return true;
    },
    clear() { storage().removeItem(ADMIN_RECOVERY_STORAGE_KEY); emit({ type: "changed" }); },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
  };
}

export const adminRecoveryJournal = createAdminRecoveryJournal(() => window.sessionStorage);
export function resolveAdminRecovery(locator, receipt) {
  try { return adminRecoveryJournal.resolve(locator, receipt); } catch { return false; }
}
if (typeof window !== "undefined") {
  const clear = () => { try { adminRecoveryJournal.clear(); } catch { /* The next read blocks writes if storage remains unavailable. */ } };
  window.addEventListener("auth:logout", clear);
  window.addEventListener("auth:session-cleared", clear);
}
