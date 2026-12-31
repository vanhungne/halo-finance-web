// Google sign-in with PKCE (RFC 7636, S256). The server sends this tab back only a short-lived one-time code, and only the verifier made here
// can turn it into a session (POST /api/auth/oauth-exchange), so a crafted link cannot sign this browser in and no token travels in the address.
// The verifier is kept in sessionStorage for the redirect round trip only: this tab, at most 10 minutes, read once and removed. It is useless
// without the code, which itself works once and expires after 3 minutes.
const STORAGE_KEY = "halo.oauth.pkce.v1";
const MAX_PENDING_MS = 10 * 60 * 1000;
const CODE = /^[A-Za-z0-9_-]{32,128}$/;

export const base64Url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export async function pkceChallenge(verifier, subtle = globalThis.crypto?.subtle) {
  if (!subtle?.digest) throw new Error("WebCrypto unavailable");
  return base64Url(new Uint8Array(await subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
}

export async function createPkcePair(cryptoApi = globalThis.crypto) {
  if (!cryptoApi?.getRandomValues || !cryptoApi?.subtle) throw new Error("WebCrypto unavailable");
  const verifier = base64Url(cryptoApi.getRandomValues(new Uint8Array(32)));
  return { verifier, challenge: await pkceChallenge(verifier, cryptoApi.subtle) };
}

export function savePendingVerifier(storage, verifier, now = Date.now()) {
  storage.setItem(STORAGE_KEY, JSON.stringify({ verifier, expiresAt: now + MAX_PENDING_MS }));
}

// Read once: the value is removed whatever it holds.
export function takePendingVerifier(storage, now = Date.now()) {
  let raw = null;
  try { raw = storage.getItem(STORAGE_KEY); } catch { return null; }
  try { storage.removeItem(STORAGE_KEY); } catch { /* useless once its code is spent */ }
  try {
    const parsed = raw ? JSON.parse(raw) : null;
    return typeof parsed?.verifier === "string" && parsed.expiresAt > now ? parsed.verifier : null;
  } catch { return null; }
}

// Only `code` and `error` count; tokens in the address (an older server or a crafted link) are ignored. `present`: the address carried any
// sign-in parameter, so the page removes them from the history.
export function readOAuthReturn(search) {
  const params = new URLSearchParams(search);
  const code = params.get("code");
  return {
    code: code && CODE.test(code) ? code : null,
    error: params.get("error") || null,
    present: ["code", "error", "accessToken", "refreshToken"].some((key) => params.has(key)),
  };
}

export const oauthLoginUrl = ({ returnUrl, challenge, baseUrl = import.meta.env?.VITE_APP_URL_API ?? "/api/" }) =>
  `${String(baseUrl || "/api/").replace(/\/+$/, "")}/auth/oauth-login?` + new URLSearchParams({
    provider: "Google", returnUrl, codeChallenge: challenge, codeChallengeMethod: "S256",
  }).toString();
