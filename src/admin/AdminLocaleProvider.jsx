import { useMemo, useState } from "react";
import { AdminLocaleContext } from "./AdminLocaleContext";
import { ADMIN_LOCALE_STORAGE_KEY, adminTranslate, normalizeAdminLocale, readAdminLocale } from "./adminMessages";

export default function AdminLocaleProvider({ children }) {
  const [locale, changeLocale] = useState(() => readAdminLocale(() => window.localStorage));
  const value = useMemo(() => ({ locale, t: (key, params) => adminTranslate(locale, key, params), setLocale: (next) => {
    const normalized = normalizeAdminLocale(next);
    changeLocale(normalized);
    try {
      window.localStorage.setItem(ADMIN_LOCALE_STORAGE_KEY, normalized);
      window.localStorage.setItem("preferred_lang", normalized);
    } catch { /* In-memory preference remains usable. */ }
  } }), [locale]);
  return <AdminLocaleContext.Provider value={value}>{children}</AdminLocaleContext.Provider>;
}
