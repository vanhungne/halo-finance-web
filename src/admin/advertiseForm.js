// Pure URL rules of the advertising admin page, aligned with backend AdminAdvertiseCommandService.

const MAX_URL_LENGTH = 255;

function isCleanHttpUrl(raw, allowHttp = false) {
  if (!raw || raw.length > MAX_URL_LENGTH || /\s/.test(raw)) return false;
  if (!(allowHttp ? /^https?:\/\/\S+$/i : /^https:\/\/\S+$/i).test(raw)) return false;
  try {
    const url = new URL(raw);
    const protocolOk = url.protocol === "https:" || (allowHttp && url.protocol === "http:");
    return protocolOk && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function isValidAdvertiseImageUrl(value) {
  return isCleanHttpUrl(String(value ?? "").trim(), false);
}

export function isValidAdvertiseRedirectUrl(value, placement) {
  const raw = String(value ?? "").trim();
  if (!raw || raw.length > MAX_URL_LENGTH || /\s/.test(raw)) return false;
  const isWebPopup = String(placement ?? "").trim().toLowerCase() === "webpopup";
  if (isWebPopup) return isCleanHttpUrl(raw, false);
  if (/^app:\/\/[a-z0-9-]+$/i.test(raw)) return true;
  return isCleanHttpUrl(raw, true);
}
