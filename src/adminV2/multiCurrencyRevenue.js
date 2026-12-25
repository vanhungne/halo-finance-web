import { formatSubscriptionVnd } from "./subscriptionCatalog.js";

const MICRO_SCALE = 1_000_000n;
const ZERO_DECIMAL_CURRENCIES = new Set(["VND", "JPY", "KRW"]);

function parseAmountToMicroUnits(rawAmount) {
  if (rawAmount === null || rawAmount === undefined || rawAmount === "") {
    return 0n;
  }
  if (typeof rawAmount === "bigint") {
    return rawAmount * MICRO_SCALE;
  }
  let text;
  if (typeof rawAmount === "number") {
    if (!Number.isFinite(rawAmount)) {
      throw new TypeError("Monetary amount must be a finite number.");
    }
    text = /e/i.test(String(rawAmount)) ? rawAmount.toFixed(6) : String(rawAmount);
  } else if (typeof rawAmount === "string") {
    text = rawAmount.trim();
    if (!text) return 0n;
  } else {
    throw new TypeError("Unsupported monetary amount type.");
  }

  const match = /^([+-])?(\d+)(?:\.(\d+))?$/.exec(text);
  if (!match) {
    throw new TypeError(`Invalid monetary amount: ${String(rawAmount)}`);
  }

  const negative = match[1] === "-";
  const whole = BigInt(match[2]);
  const fracRaw = (match[3] ?? "") + "0000000";
  const microPart = BigInt(fracRaw.slice(0, 6));
  const roundUp = Number(fracRaw[6]) >= 5 ? 1n : 0n;
  const unsigned = whole * MICRO_SCALE + microPart + roundUp;
  return negative && unsigned > 0n ? -unsigned : unsigned;
}

function microUnitsToNumber(micro) {
  const negative = micro < 0n;
  const abs = negative ? -micro : micro;
  const whole = abs / MICRO_SCALE;
  const remainder = abs % MICRO_SCALE;
  if (remainder === 0n) {
    const exactInt = Number(whole);
    return negative ? -exactInt : exactInt;
  }
  const fracText = String(remainder).padStart(6, "0").replace(/0+$/, "");
  return Number(`${negative ? "-" : ""}${whole}.${fracText}`);
}

/**
 * Strictly aggregates monetary amounts into separate per-currency buckets.
 * Never adds raw VND + USD numbers together.
 */
export function groupAmountsByCurrency(
  items,
  {
    getCurrency = (item) => item?.currencyCode ?? item?.currency,
    getAmount = (item) => item?.amount ?? item?.totalAmount,
  } = {},
) {
  if (!Array.isArray(items) || items.length === 0) return [];

  const buckets = new Map();
  for (const item of items) {
    const rawCode = String(getCurrency(item) ?? "").trim().toUpperCase();
    const currencyCode = rawCode || "UNKNOWN";
    const micro = parseAmountToMicroUnits(getAmount(item));
    buckets.set(currencyCode, (buckets.get(currencyCode) ?? 0n) + micro);
  }

  return Array.from(buckets.entries(), ([currencyCode, microTotal]) => ({
    currencyCode,
    total: microUnitsToNumber(microTotal),
  }));
}

/**
 * Formats a single-currency total with an explicit, locale-appropriate currency label.
 */
export function formatCurrencyTotal(amount, currencyCode, locale = "vi") {
  const isEn = locale === "en";
  const code = String(currencyCode ?? "").trim().toUpperCase() || "UNKNOWN";

  if (code === "VND") {
    if (typeof amount === "string" && /^\d+(?:\.\d{1,2})?$/.test(amount.trim())) {
      return formatSubscriptionVnd(amount.trim(), locale);
    }
    if (typeof amount === "number") {
      if (!Number.isFinite(amount)) return isEn ? "Invalid price" : "Chưa có giá hợp lệ";
      if (Number.isSafeInteger(amount)) {
        if (amount < 0) return `-${formatSubscriptionVnd(Math.abs(amount), locale)}`;
        return formatSubscriptionVnd(amount, locale);
      }
      return formatSubscriptionVnd(amount, locale);
    }
    return formatSubscriptionVnd(amount, locale);
  }

  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) {
    return isEn ? "Invalid amount" : "Số tiền không hợp lệ";
  }

  if (code === "USD") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numeric);
  }

  if (ZERO_DECIMAL_CURRENCIES.has(code)) {
    return `${new Intl.NumberFormat(isEn ? "en-US" : "vi-VN", {
      maximumFractionDigits: 0,
    }).format(Math.round(numeric))} ${code}`;
  }

  if (/^[A-Z]{3}$/.test(code)) {
    try {
      return new Intl.NumberFormat(isEn ? "en-US" : "vi-VN", {
        style: "currency",
        currency: code,
        currencyDisplay: isEn ? "symbol" : "code",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(numeric);
    } catch {
      return `${numeric.toFixed(2)} ${code}`;
    }
  }

  return `${new Intl.NumberFormat(isEn ? "en-US" : "vi-VN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numeric)} ${code}`;
}
