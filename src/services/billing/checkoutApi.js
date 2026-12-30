import axios from "axios";
import { apiBaseURL } from "../auth/session.js";
import { clockSkew } from "./checkoutFormat.mjs";

// The plan checkout page (/checkout) has no customer login: the app's one-time link is exchanged for a 30-minute session token
// that travels in the Checkout-Session header and lives in page memory only. This transport is deliberately separate from the
// admin one: no stored credentials, no cookies, no session interceptors.
const checkout = axios.create({ baseURL: apiBaseURL, timeout: 15_000, withCredentials: false });

// Milliseconds the server is ahead of this device, null until an answer says so.
export const serverClock = { skew: null };

export class CheckoutError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function toError(error, isEnglish) {
  const response = error?.response;
  if (!response) {
    return new CheckoutError(0, "NETWORK", isEnglish
      ? "Could not reach the server. Check your connection and try again."
      : "Không kết nối được máy chủ. Hãy kiểm tra mạng và thử lại.");
  }
  const data = response.data ?? {};
  const raw = Array.isArray(data.message) ? data.message[0] : data.message;
  const fallback = response.status === 429
    ? (isEnglish ? "Too many requests. Try again in a few minutes." : "Bạn thao tác quá nhanh. Hãy thử lại sau ít phút.")
    : (isEnglish ? "Something went wrong. Try again." : "Có lỗi xảy ra. Hãy thử lại.");
  return new CheckoutError(response.status, data.errorCode ?? data.code ?? `HTTP_${response.status}`,
    typeof raw === "string" && raw ? raw : fallback, data.details);
}

async function send(config, isEnglish) {
  try {
    const response = await checkout.request({
      ...config,
      headers: { "Accept-Language": isEnglish ? "en-US" : "vi-VN", ...config.headers },
    });
    serverClock.skew = clockSkew(response.headers?.date) ?? serverClock.skew;
    return response.data;
  } catch (error) {
    throw toError(error, isEnglish);
  }
}

const session = (token) => ({ "Checkout-Session": token });

export const openCheckoutSession = (code, isEnglish) =>
  send({ method: "post", url: "billing/checkout-sessions", data: { code } }, isEnglish);

export const getCheckout = (token, isEnglish) =>
  send({ method: "get", url: "billing/checkout", headers: session(token) }, isEnglish);

export const quoteCheckout = (token, { planId, periodDays, voucherCode }, isEnglish) =>
  send({ method: "post", url: "billing/checkout/quote", headers: session(token), data: { planId, periodDays, voucherCode: voucherCode || null } }, isEnglish);

// The Idempotency-Key makes a retried tap return the same order.
export const createCheckoutOrder = (token, { planId, periodDays, voucherCode, expectedAmount }, idempotencyKey, isEnglish) =>
  send({
    method: "post", url: "billing/checkout/orders",
    headers: { ...session(token), "Idempotency-Key": idempotencyKey },
    data: { planId, periodDays, voucherCode: voucherCode || null, expectedAmount },
  }, isEnglish);

export const getCheckoutOrder = (token, code, isEnglish) =>
  send({ method: "get", url: `billing/checkout/orders/${encodeURIComponent(code)}`, headers: session(token) }, isEnglish);

export const cancelCheckoutOrder = (token, code, isEnglish) =>
  send({ method: "post", url: `billing/checkout/orders/${encodeURIComponent(code)}/cancel`, headers: session(token) }, isEnglish);
