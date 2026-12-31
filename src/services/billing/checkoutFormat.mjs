// Pure helpers of the plan checkout page. Money arrives from the API as a string of whole đồng and is only grouped here, never
// turned into a binary floating-point number. Instants arrive as ISO 8601 with an offset (UTC) and are shown in the viewer's
// local time zone.

// "1990000" -> "1.990.000 đ" (vi) or "1,990,000 VND" (en). Anything that is not whole đồng shows as an em dash.
export function formatMoney(amount, isEnglish = false) {
  const text = typeof amount === "string" ? amount.trim() : "";
  if (!/^\d{1,15}$/.test(text)) return "—";
  const digits = text.replace(/^0+(?=\d)/, "");
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, isEnglish ? "," : ".");
  return isEnglish ? `${grouped} VND` : `${grouped} đ`;
}

// The one-time code from the app's link: "#c=<43 base64url characters>". Null when the fragment holds nothing usable.
export function readHandoffCode(hash) {
  const params = new URLSearchParams(String(hash ?? "").replace(/^#/, ""));
  const code = params.get("c");
  return code && /^[A-Za-z0-9_-]{20,128}$/.test(code) ? code : null;
}

// Only SePay's VietQR image is shown: https, host qr.sepay.vn, path /img, no credentials or port.
export function safeQrUrl(value) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "qr.sepay.vn" && url.pathname === "/img" && !url.username && !url.password && !url.port
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

export function formatDateTime(value, isEnglish = false) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(isEnglish ? "en-GB" : "vi-VN", { dateStyle: "short", timeStyle: "short" }).format(date);
}

export function formatDate(value, isEnglish = false) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(isEnglish ? "en-GB" : "vi-VN", { dateStyle: "short" }).format(date);
}

// Seconds left until an instant, never negative.
export function secondsUntil(value, now = Date.now()) {
  const end = value ? new Date(value).getTime() : NaN;
  return Number.isNaN(end) ? 0 : Math.max(0, Math.floor((end - now) / 1000));
}

export function formatCountdown(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

// 30 -> "30 ngày" / "1 tháng"; 365 -> "1 năm".
export function periodLabel(days, isEnglish = false) {
  if (days === 365) return isEnglish ? "1 year" : "1 năm";
  if (days === 30) return isEnglish ? "1 month" : "1 tháng";
  if (days % 30 === 0 && days <= 360) return isEnglish ? `${days / 30} months` : `${days / 30} tháng`;
  return isEnglish ? `${days} days` : `${days} ngày`;
}

// One Idempotency-Key per attempt to buy: a retry of the same choice (a double tap, a lost answer) repeats the key and gets the same order.
// forget() once that order is over: the server answers a key with its own order for ever, so buying the same plan again needs a new one.
export function orderKeys(makeKey) {
  let current = { choice: null, key: null };
  return {
    keyFor(choice) {
      if (current.choice !== choice) current = { choice, key: makeKey() };
      return current.key;
    },
    forget() { current = { choice: null, key: null }; },
  };
}

// How far the server's clock is ahead of this device's, from an HTTP Date header; null when it cannot be read. A phone whose clock is wrong
// would otherwise see its session as already over.
export function clockSkew(dateHeader, now = Date.now()) {
  const server = typeof dateHeader === "string" ? Date.parse(dateHeader) : NaN;
  return Number.isNaN(server) ? null : server - now;
}

// What is still missing of an order, as digits: "0" when enough has arrived. null when nothing has arrived (or the figures cannot be read).
export function stillMissing(amount, received) {
  if (![amount, received].every((text) => /^\d{1,15}$/.test(text ?? "")) || BigInt(received) === 0n) return null;
  const left = BigInt(amount) - BigInt(received);
  return left > 0n ? left.toString() : "0";
}

// While an open (pending) order is active, the effective checkout session expiry is bounded to at least the order's expiry.
export function effectiveSessionExpiry(sessionExpiresAt, order) {
  if (order?.status !== "pending" || !order?.expiresAt) return sessionExpiresAt ?? null;
  const sessionAt = sessionExpiresAt ? Date.parse(sessionExpiresAt) : NaN;
  const orderAt = Date.parse(order.expiresAt);
  if (Number.isNaN(orderAt)) return sessionExpiresAt ?? null;
  if (Number.isNaN(sessionAt) || orderAt > sessionAt) return order.expiresAt;
  return sessionExpiresAt;
}
