// Pure rules of the receipt AI page (no React).

export const RECEIPT_AI_PROVIDERS = Object.freeze([
  { id: "gateway", name: "AI Gateway (gemini.amzpro.space)", healthy: "gatewayHealthy", secret: "apiKey", fields: [{ key: "gatewayUrl", vi: "Địa chỉ", en: "Address" }, { key: "receiptModel", vi: "Model đọc hoá đơn", en: "Receipt model" }, { key: "reasoningLevel", vi: "Mức suy luận", en: "Reasoning level" }], secretLabel: "API key" },
  { id: "groq", name: "Groq", healthy: "groqHealthy", secret: "groqApiKey", fields: [{ key: "groqChatModel", vi: "Model trò chuyện", en: "Chat model" }], secretLabel: "API key" },
  { id: "cloudflare", name: "Cloudflare Workers AI", healthy: "cloudflareHealthy", secret: "cloudflareApiToken", fields: [{ key: "cloudflareAccountId", vi: "Account ID", en: "Account ID" }, { key: "cloudflareVisionModel", vi: "Model đọc ảnh", en: "Vision model" }], secretLabel: "API token" },
]);

const plainKeys = RECEIPT_AI_PROVIDERS.flatMap((provider) => provider.fields.map((field) => field.key));
const secretKeys = RECEIPT_AI_PROVIDERS.map((provider) => provider.secret);

export const receiptAiFormOf = (settings) => Object.fromEntries([...plainKeys.map((key) => [key, settings?.[key] ?? ""]), ...secretKeys.map((key) => [key, ""])]);

/** Only what was changed. An empty key field means "keep the saved key"; an emptied plain field goes back to the server's default. */
export function receiptAiChanges(settings, form) {
  const changes = {};
  for (const key of plainKeys) if (form[key].trim() !== (settings?.[key] ?? "")) changes[key] = form[key].trim();
  for (const key of secretKeys) if (form[key].trim()) changes[key] = form[key].trim();
  return changes;
}

/** Preserves unsaved edits in unaffected fields when another field (such as a single saved key) is saved or cleared. */
export function syncReceiptAiForm(prevSettings, nextSettings, currentForm, savedPayload = null) {
  const next = { ...currentForm };
  for (const key of plainKeys) {
    const wasSaved = savedPayload !== null && Object.hasOwn(savedPayload, key);
    const wasDirty = (currentForm?.[key] ?? "").trim() !== (prevSettings?.[key] ?? "");
    if (wasSaved || !wasDirty) next[key] = nextSettings?.[key] ?? "";
  }
  for (const key of secretKeys) {
    const wasSaved = savedPayload !== null && Object.hasOwn(savedPayload, key);
    next[key] = wasSaved ? "" : (currentForm?.[key] ?? "");
  }
  return next;
}

/** Whether a provider has all required credentials/fields configured (saved on server, or effectively with candidate form values). */
export function receiptProviderReady(providerId, settings, form = null) {
  const hasSecret = (secretKey) => Boolean(form?.[secretKey]?.trim() || settings?.[`${secretKey}Configured`]);
  const hasText = (key) => Boolean(String(form?.[key]?.trim() || settings?.[key] || "").trim());
  if (providerId === "gateway") return hasSecret("apiKey") && hasText("gatewayUrl");
  if (providerId === "cloudflare") return hasSecret("cloudflareApiToken") && hasText("cloudflareAccountId");
  if (providerId === "groq") return hasSecret("groqApiKey");
  return false;
}

/** True when the provider is either configured or has candidate values entered/modified in the form during a connection test. */
export function receiptProviderTested(provider, settings, form = null) {
  if (receiptProviderReady(provider.id, settings, form)) return true;
  if (!form) return false;
  if (form[provider.secret]?.trim()) return true;
  const changes = receiptAiChanges(settings, form);
  return provider.fields.some((field) => Boolean(changes[field.key]));
}

/** Badge status for a provider heading ("working" | "down" | "unconfigured" | null), previewing testResult when available. */
export function receiptProviderBadge(provider, settings, health, testResult = null, form = null) {
  const source = testResult ?? health;
  if (!source) return null;
  if (source[provider.healthy]) return "working";
  const configured = testResult ? receiptProviderTested(provider, settings, form) : receiptProviderReady(provider.id, settings);
  return configured ? "down" : "unconfigured";
}

/** Evaluates a connection test response so broken candidate/configured providers are never hidden behind a fallback's success. */
export function summarizeReceiptAiTest(result, settings, form, x) {
  const working = RECEIPT_AI_PROVIDERS.filter((provider) => Boolean(result?.[provider.healthy])).map((provider) => provider.name);
  const failed = RECEIPT_AI_PROVIDERS
    .filter((provider) => result?.[provider.healthy] === false && receiptProviderTested(provider, settings, form))
    .map((provider) => provider.name);
  if (!result?.healthy) {
    return {
      tone: "danger",
      message: result?.message || x("Không dịch vụ nào trả lời.", "No service answered."),
    };
  }
  const modelInfo = result.model ? ` — model: ${result.model}` : "";
  if (failed.length > 0) {
    const detail = result.message ? ` (${result.message})` : "";
    return {
      tone: "warning",
      message: x(
        `Kết nối được: ${working.join(", ")}${modelInfo} (${result.latencyMs} ms), nhưng chưa kết nối được: ${failed.join(", ")}${detail}.`,
        `Connected: ${working.join(", ")}${modelInfo} (${result.latencyMs} ms), but failed: ${failed.join(", ")}${detail}.`,
      ),
    };
  }
  return {
    tone: "success",
    message: x(
      `Kết nối được: ${working.join(", ")}${modelInfo} (${result.latencyMs} ms).`,
      `Connected: ${working.join(", ")}${modelInfo} (${result.latencyMs} ms).`,
    ),
  };
}

export const RECEIPT_IMAGE_MAX_BYTES = 15 * 1024 * 1024;
const ALLOWED_RECEIPT_MIME = /^image\/(jpeg|png|webp|heic|heif)$/i;
const ALLOWED_RECEIPT_EXT = /\.(jpe?g|png|webp|heic|heif)$/i;

export function receiptImageProblem(file) {
  if (!file) return "type";
  const type = String(file.type ?? "").trim().toLowerCase();
  const validType = ALLOWED_RECEIPT_MIME.test(type)
    || ((type === "" || type === "application/octet-stream") && ALLOWED_RECEIPT_EXT.test(String(file.name ?? "").trim()));
  if (!validType) return "type";
  return file.size > RECEIPT_IMAGE_MAX_BYTES ? "size" : null;
}

export const isReceiptTotalMissing = (result) => Boolean(
  !result || result.status === "REJECTED" || result.warnings?.includes("NOT_A_RECEIPT") || result.warnings?.includes("TOTAL_MISSING"),
);

const warnings = {
  TOTAL_MISSING: ["Không thấy tổng tiền", "No total found"], CURRENCY_MISSING: ["Không rõ loại tiền", "Currency unclear"], DATE_MISSING: ["Không thấy ngày", "No date found"], DATE_IN_FUTURE: ["Ngày ở tương lai", "Date in the future"],
  LOW_CONFIDENCE: ["Độ chắc chắn thấp", "Low confidence"], TOTAL_MISMATCH: ["Tổng tiền không khớp", "Total does not add up"], LINE_ITEMS_MISMATCH: ["Các dòng hàng không khớp tổng", "Lines do not add up"], ARITHMETIC_MISMATCH: ["Phép tính không khớp", "The sums do not match"],
  IMAGE_TOO_DARK: ["Ảnh quá tối", "Image too dark"], IMAGE_TOO_BRIGHT: ["Ảnh quá sáng", "Image too bright"], IMAGE_LOW_CONTRAST: ["Ảnh ít tương phản", "Low contrast"], IMAGE_BLURRY: ["Ảnh mờ", "Blurry image"], IMAGE_CROPPED: ["Ảnh bị cắt", "Cropped image"],
  MULTIPLE_RECEIPTS: ["Nhiều hoá đơn trong một ảnh", "Several receipts"], INVALID_TAX_CODE: ["Mã số thuế không hợp lệ", "Invalid tax code"], NOT_A_RECEIPT: ["Không phải hoá đơn", "Not a receipt"], POSSIBLE_TAMPERING: ["Có dấu hiệu chỉnh sửa", "May have been edited"], POSSIBLE_DUPLICATE: ["Có thể trùng", "May be a duplicate"],
  SUBMISSION_ANOMALY: ["Phát hiện bất thường", "Submission anomaly"],
};
export const receiptWarning = (code, english = false) => warnings[code]?.[english ? 1 : 0] ?? code;
