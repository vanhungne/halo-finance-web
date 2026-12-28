export const HOME_POPUP_DISMISS_STORAGE_KEY = "halo_web_home_popup_dismissed_v1";

const memoryFallback = new Map();

/**
 * Formats a Date into local calendar YYYY-MM-DD so dismissal expires at local midnight.
 * @param {Date} [now]
 * @returns {string}
 */
export function getLocalDayKey(now = new Date()) {
  const d = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function readRawRecord(storage) {
  try {
    if (storage && typeof storage.getItem === "function") {
      const val = storage.getItem(HOME_POPUP_DISMISS_STORAGE_KEY);
      if (val) return val;
    }
  } catch {
    // Fall back to in-memory record when browser blocks storage access.
  }
  return memoryFallback.get(HOME_POPUP_DISMISS_STORAGE_KEY) ?? null;
}

/**
 * Checks whether the visitor has already dismissed the homepage popup during today's local date.
 * @param {Storage|null|undefined} storage
 * @param {Date} [now]
 * @returns {boolean}
 */
export function isHomePopupDismissedToday(storage, now = new Date()) {
  const raw = readRawRecord(storage);
  if (!raw) return false;
  try {
    const parsed = JSON.parse(raw);
    return parsed?.date === getLocalDayKey(now);
  } catch {
    return raw === getLocalDayKey(now);
  }
}

/**
 * Marks the homepage popup as dismissed for the remainder of today's local calendar date.
 * @param {Storage|null|undefined} storage
 * @param {string|null} [adId]
 * @param {Date} [now]
 * @returns {{ date: string, adId: string|null, dismissedAt: string }}
 */
export function dismissHomePopupForToday(storage, adId = null, now = new Date()) {
  const d = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  const record = {
    date: getLocalDayKey(d),
    adId: adId ? String(adId) : null,
    dismissedAt: d.toISOString(),
  };
  const serialized = JSON.stringify(record);
  memoryFallback.set(HOME_POPUP_DISMISS_STORAGE_KEY, serialized);
  try {
    if (storage && typeof storage.setItem === "function") {
      storage.setItem(HOME_POPUP_DISMISS_STORAGE_KEY, serialized);
    }
  } catch {
    // Memory fallback keeps it dismissed for the active session even in strict private mode.
  }
  return record;
}

/**
 * Clears the in-memory fallback (primarily for deterministic unit testing).
 */
export function resetHomePopupMemoryFallback() {
  memoryFallback.clear();
}

/**
 * Filters all eligible active WebPopup campaigns matching the active web language,
 * preserving server ordering (newest first) and deduplicating by id/imageUrl.
 * Rejects AppSlide ads or unsafe non-HTTP(S) image/redirect URLs.
 * @param {Array} ads
 * @param {"vi"|"en"|string} [lang="vi"]
 * @returns {Array<{ id: string|null, key: string, title: string, description: string, imageUrl: string, redirectUrl: string, locale: string }>}
 */
export function filterEligibleWebPopupAds(ads, lang = "vi") {
  if (!Array.isArray(ads) || ads.length === 0) return [];
  const targetLocale = String(lang || "vi").toLowerCase().startsWith("en") ? "en-us" : "vi-vn";
  const seenKeys = new Set();
  const eligible = [];

  for (const ad of ads) {
    if (!ad || typeof ad !== "object") continue;
    const rawPlacement = String(ad.placement ?? "WebPopup").trim().toLowerCase();
    const isPopupPlacement =
      rawPlacement === "webpopup" ||
      rawPlacement === "web_popup" ||
      rawPlacement === "web-popup" ||
      rawPlacement === "popup";
    if (!isPopupPlacement) continue;

    const imageUrl = String(ad.imageUrl ?? "").trim();
    const redirectUrl = String(ad.redirectUrl ?? "").trim();
    if (!/^https:\/\//i.test(imageUrl)) continue;
    if (!/^https?:\/\//i.test(redirectUrl)) continue;

    const rawLocale = String(ad.locale ?? "all").trim().toLowerCase();
    const localeMatches =
      !rawLocale ||
      rawLocale === "all" ||
      (targetLocale === "en-us" ? rawLocale.startsWith("en") : rawLocale.startsWith("vi"));
    if (!localeMatches) continue;

    const dedupeKey = ad.id ? `id:${ad.id}` : `img:${imageUrl}|url:${redirectUrl}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    eligible.push({
      id: ad.id ?? null,
      key: dedupeKey,
      title: String(ad.title ?? "").trim(),
      description: String(ad.description ?? "").trim(),
      imageUrl,
      redirectUrl,
      locale: ad.locale ?? "all",
    });
  }

  return eligible;
}

/**
 * Picks the first eligible active WebPopup campaign matching the active web language.
 * @param {Array} ads
 * @param {"vi"|"en"|string} [lang="vi"]
 * @returns {object|null}
 */
export function pickEligibleWebPopupAd(ads, lang = "vi") {
  const list = filterEligibleWebPopupAds(ads, lang);
  return list[0] ?? null;
}
