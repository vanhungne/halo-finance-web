/**
 * Clean date and time formatters for Web App, removing raw milliseconds and timezone artifacts.
 */

import { resolveWebLocale } from "./locale.js";

const isEnglishLocale = (locale) =>
  typeof locale === "string" && locale.trim().toLowerCase().startsWith("en");

export const formatCleanDate = (value, locale = resolveWebLocale()) => {
  if (!value) return "--";
  const isEn = isEnglishLocale(locale);
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    // Fallback: strip ISO offset/milliseconds via regex
    const parts = String(value)
      .replace(/T.*/, "")
      .split("-");
    if (isEn && parts.length === 3) {
      return `${parts[1]}/${parts[2]}/${parts[0]}`;
    }
    return parts.reverse().join("/");
  }
  const day = String(parsed.getDate()).padStart(2, "0");
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const year = parsed.getFullYear();
  return isEn ? `${month}/${day}/${year}` : `${day}/${month}/${year}`;
};

export const formatCleanDateTime = (value, locale = resolveWebLocale()) => {
  if (!value) return "--";
  const isEn = isEnglishLocale(locale);
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return String(value).replace(/\.\d+.*$/, "").replace("T", " ");
  }
  const rawHours = parsed.getHours();
  const minutes = String(parsed.getMinutes()).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const year = parsed.getFullYear();
  if (isEn) {
    const period = rawHours >= 12 ? "PM" : "AM";
    const hour12 = rawHours % 12 || 12;
    return `${hour12}:${minutes} ${period} · ${month}/${day}/${year}`;
  }
  const hours = String(rawHours).padStart(2, "0");
  return `${hours}:${minutes} · ${day}/${month}/${year}`;
};

const createdDateParts = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

const enShortDateNoYear = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Ho_Chi_Minh', month: 'short', day: '2-digit',
});

const enFullDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Ho_Chi_Minh', month: 'short', day: '2-digit', year: 'numeric',
});

/** Compact creation time in the Vietnamese or English calendar; retain the full date for accessibility. */
export function formatCompactCreatedAt(value, now = new Date(), locale = 'vi') {
  if (value == null || value === '') return null;
  const date = new Date(value), current = new Date(now);
  if (!Number.isFinite(date.getTime()) || !Number.isFinite(current.getTime())) return null;
  const parts = input => Object.fromEntries(createdDateParts.formatToParts(input).filter(p => p.type !== 'literal').map(p => [p.type, p.value]));
  const created = parts(date), today = parts(current);
  const fullDate = `${created.day}/${created.month}/${created.year}`;
  const shortDate = created.year === today.year
    ? created.month === today.month ? created.day : `${created.day}/${created.month}`
    : fullDate;
  const time = `${created.hour}:${created.minute}`;
  const sameDay = created.year === today.year && created.month === today.month && created.day === today.day;
  if (typeof locale === 'string' && locale.trim().toLowerCase().startsWith('en')) {
    const enFull = enFullDate.format(date);
    const enShort = created.year === today.year ? enShortDateNoYear.format(date) : enFull;
    return {
      text: sameDay ? time : `${time} · ${enShort}`,
      fullText: `${time} · ${enFull}`,
      dateTime: date.toISOString(),
    };
  }
  return { text: sameDay ? time : `${time} · ngày ${shortDate}`, fullText: `${time} · ngày ${fullDate}`, dateTime: date.toISOString() };
}
