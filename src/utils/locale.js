export const WEB_LANG_STORAGE_KEY = "preferred_lang";
export const ADMIN_LANG_STORAGE_KEY = "halo-admin-locale";
export const DEFAULT_WEB_TIME_ZONE = "Asia/Ho_Chi_Minh";

function hasControlOrSpace(value) {
  if (/\s/.test(value)) return true;
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

export function resolveTimeZoneHeader({ timeZone, fallback = DEFAULT_WEB_TIME_ZONE } = {}) {
  try {
    const candidate = timeZone ?? Intl.DateTimeFormat().resolvedOptions()?.timeZone;
    if (typeof candidate !== "string") return fallback;
    const trimmed = candidate.trim();
    if (!trimmed || hasControlOrSpace(trimmed)) return fallback;
    if (trimmed === "UTC" || trimmed.includes("/")) return trimmed;
    return fallback;
  } catch {
    return fallback;
  }
}

export function normalizeWebLang(value) {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  if (!normalized) return null;
  if (normalized.startsWith("en")) return "en";
  if (normalized === "vi" || normalized.startsWith("vi-") || normalized.startsWith("vi_")) return "vi";
  return null;
}

export function resolveWebLocale({ pathname, storage } = {}) {
  try {
    const resolvedStorage =
      storage !== undefined
        ? storage
        : typeof window !== "undefined"
          ? window.localStorage
          : null;
    const resolvedPathname =
      pathname !== undefined
        ? String(pathname || "")
        : typeof window !== "undefined"
          ? window.location?.pathname || ""
          : "";

    const keys = resolvedPathname.startsWith("/admin-v2")
      ? [ADMIN_LANG_STORAGE_KEY, WEB_LANG_STORAGE_KEY]
      : [WEB_LANG_STORAGE_KEY, ADMIN_LANG_STORAGE_KEY];

    for (const key of keys) {
      const candidate = normalizeWebLang(resolvedStorage?.getItem?.(key));
      if (candidate) return candidate;
    }
    return "vi";
  } catch {
    return "vi";
  }
}

export function toAcceptLanguage(lang) {
  return normalizeWebLang(lang) === "en" ? "en-US" : "vi-VN";
}

export function resolveAcceptLanguageHeader(options) {
  return toAcceptLanguage(resolveWebLocale(options));
}
