import { adminTransport } from "./adminTransport";

// Companies and people as support looks them up (backend AdminCompanyDirectoryController): owner, size and plan, never a figure of their books.
const read = (url, options, params) => adminTransport({ url: "/api/admin" + url, method: "GET", params }, options);
const id = (value) => encodeURIComponent(value);

export const adminDirectoryApi = {
  companies: ({ keyword, cursor, limit = 20 } = {}, options) => read("/companies", options, { limit, ...(keyword ? { keyword } : {}), ...(cursor ? { cursor } : {}) }),
  company: (companyId, options) => read("/companies/" + id(companyId), options),
  person: (userId, options) => read("/accounts/" + id(userId), options),
};
