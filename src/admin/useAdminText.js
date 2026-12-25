import { useMemo } from "react";
import { useAdminLocale } from "./AdminLocaleContext";
import { formatMoney } from "../services/billing/checkoutFormat.mjs";

/** Words and figures of a page in the admin's language. x(vi, en) picks the sentence; times are always Vietnam time. */
export function useAdminText() {
  const { locale } = useAdminLocale();
  return useMemo(() => {
    const english = locale === "en";
    const tag = english ? "en-GB" : "vi-VN";
    const format = (options) => {
      const formatter = new Intl.DateTimeFormat(tag, { ...options, timeZone: "Asia/Ho_Chi_Minh" });
      return (value) => { const at = value ? new Date(value) : null; return !at || Number.isNaN(at.getTime()) ? "—" : formatter.format(at); };
    };
    const numbers = new Intl.NumberFormat(tag);
    return {
      locale, english, x: (vi, en) => english ? en : vi,
      date: format({ day: "2-digit", month: "2-digit", year: "numeric" }),
      dateTime: format({ day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }),
      number: (value) => value === null || value === undefined ? "—" : numbers.format(value),
      money: (digits) => formatMoney(digits, english),
    };
  }, [locale]);
}

/** Reads and writes the filters kept in the address, so a view can be reloaded, shared and gone back to. */
export function writeFilters(setSearchParams, changes) {
  setSearchParams((current) => {
    const next = new URLSearchParams(current);
    for (const [key, value] of Object.entries(changes)) {
      if (value === "" || value === null || value === undefined) next.delete(key);
      else next.set(key, String(value));
    }
    return next;
  });
}

export const totalPagesOf = (page, size) => page?.totalPages ?? (page?.totalItems ? Math.ceil(page.totalItems / size) : 0);
