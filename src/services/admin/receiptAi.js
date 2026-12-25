import { adminTransport } from "./adminTransport";

// Receipt scanning AI (backend ReceiptAiAdminController). Keys only travel to the server; it answers with a masked hint, never the key.
const root = "/api/admin/receipt-ai";

export const receiptAiApi = {
  settings: (options) => adminTransport({ url: `${root}/settings`, method: "GET" }, options),
  save: (changes) => adminTransport({ url: `${root}/settings`, method: "PUT", data: changes, headers: { "Content-Type": "application/json" } }),
  // Tries what is typed; an empty field falls back to what is saved.
  test: (candidate) => adminTransport({ url: `${root}/settings/test`, method: "POST", data: candidate, headers: { "Content-Type": "application/json" }, timeout: 65_000 }),
  health: (options) => adminTransport({ url: `${root}/health`, method: "GET" }, options),
  models: (options) => adminTransport({ url: `${root}/models`, method: "GET" }, options),
  analyze: (image, model, options) => {
    const form = new FormData();
    form.append("invoice", image);
    if (model) form.append("model", model);
    return adminTransport({ url: `${root}/analyze`, method: "POST", data: form, timeout: 65_000 }, options);
  },
};
