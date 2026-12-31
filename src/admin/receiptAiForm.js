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

export const receiptImageProblem = (file) => !file || !/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type) ? "type" : file.size > 10 * 1024 * 1024 ? "size" : null;

const warnings = {
  TOTAL_MISSING: ["Không thấy tổng tiền", "No total found"], CURRENCY_MISSING: ["Không rõ loại tiền", "Currency unclear"], DATE_MISSING: ["Không thấy ngày", "No date found"], DATE_IN_FUTURE: ["Ngày ở tương lai", "Date in the future"],
  LOW_CONFIDENCE: ["Độ chắc chắn thấp", "Low confidence"], TOTAL_MISMATCH: ["Tổng tiền không khớp", "Total does not add up"], LINE_ITEMS_MISMATCH: ["Các dòng hàng không khớp tổng", "Lines do not add up"], ARITHMETIC_MISMATCH: ["Phép tính không khớp", "The sums do not match"],
  IMAGE_TOO_DARK: ["Ảnh quá tối", "Image too dark"], IMAGE_TOO_BRIGHT: ["Ảnh quá sáng", "Image too bright"], IMAGE_LOW_CONTRAST: ["Ảnh ít tương phản", "Low contrast"], IMAGE_BLURRY: ["Ảnh mờ", "Blurry image"], IMAGE_CROPPED: ["Ảnh bị cắt", "Cropped image"],
  MULTIPLE_RECEIPTS: ["Nhiều hoá đơn trong một ảnh", "Several receipts"], INVALID_TAX_CODE: ["Mã số thuế không hợp lệ", "Invalid tax code"], NOT_A_RECEIPT: ["Không phải hoá đơn", "Not a receipt"], POSSIBLE_TAMPERING: ["Có dấu hiệu chỉnh sửa", "May have been edited"], POSSIBLE_DUPLICATE: ["Có thể trùng", "May be a duplicate"],
};
export const receiptWarning = (code, english = false) => warnings[code]?.[english ? 1 : 0] ?? code;
