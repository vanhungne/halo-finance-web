import { adminTransport } from "./adminTransport";

// Plans, vouchers, orders and grants (backend AdminBillingController). These routes are not in contracts/admin.openapi.json yet, so they
// are written by hand over the same transport (session, step-up, cancellation) the generated client uses.
const root = "/api/admin/billing";
const id = (value) => encodeURIComponent(value);
const read = (url, options, params) => adminTransport({ url: root + url, method: "GET", params }, options);
// version: what If-Match carries; left out for a command that takes none.
const send = (method, url, data, { idempotencyKey, expectedVersion, language }) => adminTransport({
  url: root + url, method, data, headers: { "Content-Type": "application/json" },
}, { headers: { "Idempotency-Key": idempotencyKey, "Accept-Language": language, ...(expectedVersion === undefined ? {} : { "If-Match": expectedVersion }) } });

export const adminBillingApi = {
  plans: (options) => read("/plans", options),
  settings: (options) => read("/settings", options),
  campaigns: (options) => read("/vouchers", options),
  orders: (status, options, code) => read("/orders", options, { ...(status ? { status } : {}), ...(code ? { code } : {}), take: 100 }),
  ordersOf: (type, holderId, options) => read("/orders", options, { [type === "company" ? "companyId" : "userId"]: holderId, take: 100 }),
  transfers: (settled, options) => read("/transfers", options, { settled }),
  revenue: ({ from, to }, options) => read("/revenue", options, { from, to }),
  holder: (type, holderId, options) => read((type === "company" ? "/companies/" : "/users/") + id(holderId), options),

  createPlan: (data, command) => send("POST", "/plans", data, command),
  updatePlan: (planId, data, command) => send("PATCH", `/plans/${id(planId)}`, data, command),
  saveDraft: (planId, data, command) => send("PUT", `/plans/${id(planId)}/draft`, data, command),
  discardDraft: (planId, command) => send("DELETE", `/plans/${id(planId)}/draft`, undefined, command),
  publish: (planId, command) => send("POST", `/plans/${id(planId)}/publish`, undefined, command),
  retire: (planId, command) => send("POST", `/plans/${id(planId)}/retire`, undefined, command),
  updateSettings: (data, command) => send("PUT", "/settings", data, command),
  grant: (data, command) => send("POST", "/grants", data, command),
  revokeGrant: (periodId, reason, command) => send("POST", `/grants/${id(periodId)}/revoke`, { reason }, command),
  createCampaign: (data, command) => send("POST", "/vouchers", data, command),
  pauseCampaign: (campaignId, paused, command) => send("POST", `/vouchers/${id(campaignId)}/pause`, { paused }, command),
  createCodes: (campaignId, data, command) => send("POST", `/vouchers/${id(campaignId)}/codes`, data, command),
  settleTransfer: (transferId, note, command) => send("POST", `/transfers/${id(transferId)}/settle`, { note }, command),
  confirmOrder: (orderId, reason, command) => send("POST", `/orders/${id(orderId)}/confirm`, { reason }, command),
};
