import { buildReceiptSystemPrompt, normalizeAndValidateReceipt, toLegacyReceiptResult } from "./receiptIntelligence.js";
import { instance } from "./instance.js";

const STORAGE_KEY_CONFIG = "ai_gateway_config";
const STORAGE_KEY_SAMPLES = "ai_receipt_samples";

export const REASONING_LEVELS = [
  {
    id: "low",
    title: "Thấp",
    subtitle: "Nhanh chóng và hiệu quả",
    description: "Tối ưu hóa tốc độ phản hồi (~3-6s), lý tưởng cho quét hóa đơn, biên lai tức thì và bóc tách tự động.",
    model: "gemini-4-carbon",
    badge: "⚡ Siêu Tốc (Khuyên Dùng)",
    latency: "~4-6s",
  },
  {
    id: "medium",
    title: "Trung bình",
    subtitle: "Độ sâu cân bằng",
    description: "Cân bằng hoàn hảo giữa tốc độ và độ chính xác phân tích, phù hợp phân loại thu chi và tư vấn tài chính.",
    model: "gemini-4-neon",
    badge: "⚖️ Cân Bằng",
    latency: "~6-9s",
  },
  {
    id: "high",
    title: "Cao",
    subtitle: "Cực kỳ kỹ lưỡng",
    description: "Suy luận logic nhiều tầng, đối soát chuyên sâu báo cáo tài chính phức tạp và kiểm tra phát hiện sai số.",
    model: "gemini-3.1-pro",
    badge: "🧠 Suy Luận Sâu",
    latency: "~15-25s",
  },
];

export const CLOUDFLARE_VISION_MODELS = [
  {
    id: "@cf/meta/llama-4-scout-17b-16e-instruct",
    name: "Llama 4 Scout 17B Vision (Khuyên dùng - Free 10k Neurons/ngày)",
  },
  {
    id: "@cf/mistralai/mistral-small-3.1-24b-instruct",
    name: "Mistral Small 3.1 24B Vision (Mạnh bảng nhiều dòng hàng)",
  },
  {
    id: "@cf/google/gemma-3-12b-it",
    name: "Google Gemma 3 12B Vision",
  },
];

export const GROQ_CHAT_MODELS = [
  {
    id: "openai/gpt-oss-20b",
    name: "OpenAI GPT-OSS 20B (Free 1.000 câu/ngày - Siêu tốc 1.000 tok/s, khuyên dùng)",
  },
  {
    id: "qwen/qwen3.8-27b",
    name: "Qwen 3.8 27B (Free 1.000 câu/ngày - Rất giỏi tiếng Việt, ~0.2s)",
  },
  {
    id: "openai/gpt-oss-120b",
    name: "OpenAI GPT-OSS 120B (Free 1.000 câu/ngày - Thông minh nhất)",
  },
];

export const DEFAULT_AI_CONFIG = {
  provider: "gateway",
  promptVersion: "receipt-intelligence-v2",
  gatewayUrl: "https://gemini.amzpro.space",
  model: "gemini-4-carbon",
  reasoningLevel: "low",
  apiKey: import.meta.env?.VITE_AI_GATEWAY_API_KEY || "",
  cloudflareAccountId: "",
  cloudflareApiToken: "",
  cloudflareVisionModel: "@cf/meta/llama-4-scout-17b-16e-instruct",
  groqApiKey: "",
  groqChatModel: "openai/gpt-oss-20b",
  temperature: 0.1,
  systemPrompt: buildReceiptSystemPrompt(),
};

export const INITIAL_RECEIPT_SAMPLES = [
  {
    id: "rcpt-001",
    imageUrl: "https://images.unsplash.com/photo-1554415707-9e4466bfe0b0?w=600&auto=format&fit=crop&q=80",
    createdAt: "2026-10-10T08:30:00Z",
    userEmail: "reviewer1@example.com",
    status: "verified",
    source: "CAMERA",
    aiResult: {
      merchant: "Highlands Coffee - Vincom Da Nang",
      totalAmount: 115000,
      currency: "VND",
      transactionDate: "2026-10-10",
      category: "Ăn uống",
      confidence: 0.98,
      paymentMethod: "Chuyển khoản",
      items: [
        { name: "Phin Sữa Đá Cỡ Lớn", quantity: 2, unitPrice: 45000, total: 90000 },
        { name: "Bánh Mì Que Gà Phô Mai", quantity: 1, unitPrice: 25000, total: 25000 },
      ],
    },
    groundTruth: {
      merchant: "Highlands Coffee - Vincom Da Nang",
      totalAmount: 115000,
      currency: "VND",
      transactionDate: "2026-10-10",
      category: "Ăn uống",
      confidence: 1.0,
      paymentMethod: "Chuyển khoản",
      items: [
        { name: "Phin Sữa Đá Cỡ Lớn", quantity: 2, unitPrice: 45000, total: 90000 },
        { name: "Bánh Mì Que Gà Phô Mai", quantity: 1, unitPrice: 25000, total: 25000 },
      ],
    },
    notes: "Độ chính xác cao, bóc tách đầy đủ danh sách món.",
  },
  {
    id: "rcpt-002",
    imageUrl: "https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?w=600&auto=format&fit=crop&q=80",
    createdAt: "2026-10-09T19:15:00Z",
    userEmail: "reviewer2@example.com",
    status: "pending",
    source: "CAMERA",
    aiResult: {
      merchant: "Cây xăng Petrolimex Số 15",
      totalAmount: 500000,
      currency: "VND",
      transactionDate: "2026-10-09",
      category: "Di chuyển",
      confidence: 0.92,
      paymentMethod: "Thẻ ATM",
      items: [
        { name: "Xăng RON 95-III", quantity: 21.8, unitPrice: 22930, total: 500000 },
      ],
    },
    groundTruth: null,
    notes: "Chờ Admin gắn nhãn và duyệt vào tập Train Dataset.",
  },
];

const comparableText = (value) => String(value || "").trim().toLowerCase();

export const aiManagementService = {
  // --- Backend Persistence Endpoints ---
  async fetchServerSettings() {
    try {
      const response = await instance.get("admin/receipt-ai/settings");
      return response.data;
    } catch (err) {
      console.warn("fetchServerSettings:", err?.message || err);
      return null;
    }
  },

  async saveServerSettings({
    gatewayUrl,
    apiKey,
    receiptModel,
    reasoningLevel,
    cloudflareAccountId,
    cloudflareApiToken,
    cloudflareVisionModel,
    groqApiKey,
    groqChatModel,
  }) {
    const payload = {};
    if (gatewayUrl !== undefined) payload.gatewayUrl = gatewayUrl;
    if (apiKey !== undefined && apiKey !== "") payload.apiKey = apiKey;
    if (receiptModel !== undefined) payload.receiptModel = receiptModel;
    if (reasoningLevel !== undefined) payload.reasoningLevel = reasoningLevel;
    if (cloudflareAccountId !== undefined) payload.cloudflareAccountId = cloudflareAccountId;
    if (cloudflareApiToken !== undefined && cloudflareApiToken !== "") payload.cloudflareApiToken = cloudflareApiToken;
    if (cloudflareVisionModel !== undefined) payload.cloudflareVisionModel = cloudflareVisionModel;
    if (groqApiKey !== undefined && groqApiKey !== "") payload.groqApiKey = groqApiKey;
    if (groqChatModel !== undefined) payload.groqChatModel = groqChatModel;
    const response = await instance.put("admin/receipt-ai/settings", payload);
    return response.data;
  },

  async testServerConnection({
    gatewayUrl,
    apiKey,
    cloudflareAccountId,
    cloudflareApiToken,
    cloudflareVisionModel,
    groqApiKey,
    groqChatModel,
  }) {
    const response = await instance.post("admin/receipt-ai/settings/test", {
      gatewayUrl: gatewayUrl || undefined,
      apiKey: apiKey || undefined,
      cloudflareAccountId: cloudflareAccountId || undefined,
      cloudflareApiToken: cloudflareApiToken || undefined,
      cloudflareVisionModel: cloudflareVisionModel || undefined,
      groqApiKey: groqApiKey || undefined,
      groqChatModel: groqChatModel || undefined,
    });
    return response.data;
  },

  // --- Local Settings Cache ---
  getConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_CONFIG);
      if (!raw) return DEFAULT_AI_CONFIG;
      const stored = JSON.parse(raw);
      const isDeprecatedUrl = !stored.gatewayUrl || stored.gatewayUrl.includes("gemini.amz.io.vn");
      const gatewayUrl = isDeprecatedUrl ? DEFAULT_AI_CONFIG.gatewayUrl : stored.gatewayUrl;
      const apiKey = (!stored.apiKey || stored.apiKey.startsWith("gemi-z4YS"))
        ? DEFAULT_AI_CONFIG.apiKey
        : stored.apiKey;
      const migratedModel = (stored.model === "gemini-3.7-flash" || stored.model === "gemini-3.5-flash-lite" || stored.model === "gemini-3.8-flash")
        ? "gemini-4-carbon"
        : (stored.model || DEFAULT_AI_CONFIG.model);
      return {
        ...DEFAULT_AI_CONFIG,
        ...stored,
        model: migratedModel,
        gatewayUrl,
        apiKey,
        provider: "gateway",
      };
    } catch {
      return DEFAULT_AI_CONFIG;
    }
  },

  saveConfig(nextConfig) {
    const current = this.getConfig();
    const toSave = {
      ...current,
      ...nextConfig,
      provider: "gateway",
    };
    localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(toSave));
    return toSave;
  },

  getSamples() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SAMPLES);
      if (!raw) {
        localStorage.setItem(STORAGE_KEY_SAMPLES, JSON.stringify(INITIAL_RECEIPT_SAMPLES));
        return INITIAL_RECEIPT_SAMPLES;
      }
      return JSON.parse(raw);
    } catch {
      return INITIAL_RECEIPT_SAMPLES;
    }
  },

  saveSample(updated) {
    const samples = this.getSamples();
    const index = samples.findIndex((sample) => sample.id === updated.id);
    const nextSamples = index >= 0
      ? samples.map((sample, i) => (i === index ? updated : sample))
      : [updated, ...samples];
    localStorage.setItem(STORAGE_KEY_SAMPLES, JSON.stringify(nextSamples));
    return nextSamples;
  },

  deleteSample(id) {
    const samples = this.getSamples().filter((sample) => sample.id !== id);
    localStorage.setItem(STORAGE_KEY_SAMPLES, JSON.stringify(samples));
    return samples;
  },

  async checkGatewayHealth(customConfig = null) {
    // 1. Try server-side health check first (same path mobile uses)
    try {
      const res = await instance.get("admin/receipt-ai/health");
      if (res.data) {
        return {
          healthy: res.data.healthy,
          latencyMs: res.data.latencyMs,
          gateway: res.data.gateway,
          model: res.data.model || "gemini-3.5-flash-lite",
          message: res.data.message,
          checkedAt: new Date().toISOString(),
        };
      }
    } catch (serverErr) {
      // Backend not yet reachable or not logged in
    }

    // 2. Direct browser check (only for local gateway)
    const config = customConfig || this.getConfig();
    const cleanUrl = (config.gatewayUrl || DEFAULT_AI_CONFIG.gatewayUrl).replace(/\/+$/, "");

    if (cleanUrl.includes("localhost") || cleanUrl.includes("127.0.0.1")) {
      const startTime = performance.now();
      try {
        await fetch(`${cleanUrl}/healthz`, {
          method: "GET",
          mode: "no-cors",
          cache: "no-cache",
        });

        const latencyMs = Math.max(1, Math.round(performance.now() - startTime));
        return {
          healthy: true,
          latencyMs,
          gateway: cleanUrl,
          model: config.model || "gemini-3.5-flash-lite",
          message: `AI Gateway trực tuyến (${latencyMs}ms) — Sẵn sàng phân tích`,
          checkedAt: new Date().toISOString(),
        };
      } catch (gatewayErr) {
        return {
          healthy: false,
          latencyMs: null,
          gateway: cleanUrl,
          model: config.model || "gemini-3.5-flash-lite",
          message: `Không thể kết nối đến máy chủ AI Gateway: ${gatewayErr.message}`,
          checkedAt: new Date().toISOString(),
        };
      }
    }

    return {
      healthy: false,
      latencyMs: null,
      gateway: cleanUrl || "trolytaichinh-api",
      model: config.model || "@cf/mistralai/mistral-small-3.1-24b-instruct",
      message: "Chưa kết nối được API quản trị AI trên máy chủ (kiểm tra đăng nhập Admin hoặc kết nối mạng).",
      checkedAt: new Date().toISOString(),
    };
  },

  async fetchAvailableModels(customGatewayUrl = null, customApiKey = null) {
    // 1. Try fetching models through backend admin endpoint
    try {
      const res = await instance.get("admin/receipt-ai/models");
      if (res.data?.models && Array.isArray(res.data.models) && res.data.models.length > 0) {
        return res.data.models.map((m) => {
          const id = m.name ? m.name.replace(/^models\//, "") : (m.id || m.baseModelId || m.displayName);
          return {
            id: id,
            name: m.displayName || id,
            description: m.description || "",
            supportedGenerationMethods: m.supportedGenerationMethods || [],
          };
        });
      }
    } catch (e) {
      // Fallback to local or predefined list
    }

    // 2. Direct gateway call from browser (only if localhost or 127.0.0.1)
    const config = this.getConfig();
    const gateway = (customGatewayUrl || config.gatewayUrl || DEFAULT_AI_CONFIG.gatewayUrl).replace(/\/+$/, "");
    const apiKey = customApiKey || config.apiKey || "";

    if (gateway.includes("localhost") || gateway.includes("127.0.0.1")) {
      try {
        const headers = { Accept: "application/json" };
        if (apiKey) {
          headers["x-goog-api-key"] = apiKey;
          headers["Authorization"] = `Bearer ${apiKey}`;
        }

        const res = await fetch(`${gateway}/v1beta/models`, {
          method: "GET",
          headers,
        });

        if (res.ok) {
          const data = await res.json();
          const list = data.models || data.data || [];
          return list.map((m) => {
            const id = m.name ? m.name.replace(/^models\//, "") : (m.baseModelId || m.displayName);
            return {
              id: id,
              name: m.displayName || id,
              description: m.description || "",
              supportedGenerationMethods: m.supportedGenerationMethods || [],
            };
          });
        }
      } catch (err) {
        // ignore local fetch error
      }
    }

    return [
      { id: "gemini-4-carbon", name: "Gemini 4 Carbon (Frontier Flagship - Khuyên dùng)", description: "Mô hình thế hệ 4 bóc tách biên lai nhanh và chính xác nhất" },
      { id: "gemini-4-neon", name: "Gemini 4 Neon (Deeper Analysis)", description: "Mô hình phân tích sâu, ổn định cao" },
      { id: "gemini-4-helium", name: "Gemini 4 Helium (Ultra Fast Workhorse)", description: "Mô hình đa phương thức tốc độ cao" },
      { id: "gemini-4-argon", name: "Gemini 4 Argon (Frontier)", description: "Mô hình đa phương thức chuyên sâu" },
      { id: "gemini-3.1-pro", name: "Gemini 3.1 Pro (Suy Luận Đa Tầng)", description: "Chuyên sâu đối soát báo cáo tài chính phức tạp" },
    ];
  },

  async testAnalyzeReceipt({ imageBase64, mimeType = "image/jpeg", customPrompt = null, config: inputConfig = null }) {
    const startTime = performance.now();
    const config = inputConfig || this.getConfig();

    const isLocalGateway = Boolean(
      config.gatewayUrl &&
      (config.gatewayUrl.includes("localhost") || config.gatewayUrl.includes("127.0.0.1"))
    );

    // 1. Primary path: Use the backend Admin AI Analysis proxy.
    // This routes through the server (no CORS issues with gemini.amzpro.space, API key remains secure on server).
    if (!isLocalGateway) {
      try {
        const form = new FormData();
        const safeMime = mimeType || "image/jpeg";
        const ext = safeMime.includes("png")
          ? "png"
          : safeMime.includes("webp")
          ? "webp"
          : safeMime.includes("heic")
          ? "heic"
          : safeMime.includes("heif")
          ? "heif"
          : "jpg";
        const blob = this.base64ToBlob(imageBase64, safeMime);
        form.append("invoice", blob, `receipt.${ext}`);
        const effectiveModel = config.model || config.cloudflareVisionModel;
        if (effectiveModel) form.append("model", effectiveModel);
        if (config.reasoningLevel) form.append("reasoningLevel", config.reasoningLevel);

        // NOTE: Do NOT set "Content-Type": "multipart/form-data" header manually in Axios,
        // so that Axios automatically sets Content-Type with the correct boundary!
        const response = await instance.post("admin/receipt-ai/analyze", form, { timeout: 65_000 });

        const latencyMs = Math.round(performance.now() - startTime);
        const backendData = response.data;
        let analysis = null;
        let parsed = null;
        try {
          analysis = normalizeAndValidateReceipt(backendData);
          parsed = toLegacyReceiptResult(analysis);
        } catch {
          parsed = backendData?.data || backendData;
          analysis = backendData;
        }

        return {
          success: true,
          data: response.data,
          parsed: parsed || backendData,
          analysis: analysis || backendData,
          rawJson: JSON.stringify(response.data, null, 2),
          latencyMs,
          model: config.model || backendData?.model || "Backend-OCR-Pipeline",
          endpoint: "/api/admin/receipt-ai/analyze",
        };
      } catch (backendErr) {
        console.warn("Backend admin analyze failed:", backendErr);
        const status = backendErr?.response?.status;
        const latencyMs = Math.round(performance.now() - startTime);

        const serverMsg = backendErr?.response?.data?.message || backendErr?.response?.data?.error;

        if (status === 401) {
          const isSessionExpired = !serverMsg || serverMsg.toLowerCase().includes("chưa đăng nhập") || serverMsg.toLowerCase().includes("hết hạn");
          return {
            success: false,
            error: isSessionExpired
              ? "Phiên đăng nhập Quản trị viên đã hết hạn hoặc bạn chưa đăng nhập. Vui lòng đăng nhập lại tài khoản Admin."
              : `Lỗi xác thực (401): ${serverMsg}`,
            latencyMs,
          };
        }

        if (status === 403) {
          return {
            success: false,
            error: "Tài khoản hiện tại không có quyền Admin để thử nghiệm tính năng này.",
            latencyMs,
          };
        }

        const msg = serverMsg || backendErr?.message;
        return {
          success: false,
          error: `Lỗi phân tích qua máy chủ Backend: ${msg || "Không thể xử lý hóa đơn"}`,
          latencyMs,
        };
      }
    }

    // 2. Direct browser gateway call (Only used when testing a local gateway like localhost/127.0.0.1)
    try {
      const apiKey = config.apiKey || "";
      const model = config.model || "gemini-3.5-flash-lite";
      const promptText = (customPrompt || config.systemPrompt || buildReceiptSystemPrompt()) +
        "\n\nHãy trích xuất thông tin hóa đơn sau và trả về DUY NHẤT một chuỗi JSON chuẩn RFC 8259.";

      const cleanGateway = (config.gatewayUrl || DEFAULT_AI_CONFIG.gatewayUrl).replace(/\/+$/, "");
      const endpoint = `${cleanGateway}/v1beta/models/${model}:generateContent`;

      const headers = { "Content-Type": "application/json" };
      if (apiKey) {
        headers["x-goog-api-key"] = apiKey;
        headers["Authorization"] = `Bearer ${apiKey}`;
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                { text: promptText },
                {
                  inlineData: {
                    mimeType: mimeType,
                    data: imageBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
          },
        }),
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`AI Gateway trả về mã HTTP ${res.status}: ${errorText.substring(0, 300)}`);
      }

      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) throw new Error("Gateway không trả về nội dung text trong parts[0]");

      const latencyMs = Math.round(performance.now() - startTime);
      const rawParsed = this.safeParseReceiptJson(rawText);
      let analysis = null;
      let parsed = null;

      try {
        analysis = normalizeAndValidateReceipt(rawParsed);
        parsed = toLegacyReceiptResult(analysis);
      } catch (normErr) {
        console.warn("Failed to normalize receipt analysis:", normErr);
        parsed = rawParsed;
        analysis = rawParsed;
      }

      return {
        success: true,
        data: parsed,
        parsed,
        analysis,
        rawJson: rawText,
        latencyMs,
        modelUsed: model,
        endpointUsed: endpoint,
      };
    } catch (directErr) {
      return {
        success: false,
        error: directErr?.message || "Lỗi khi gọi AI Gateway trực tiếp",
        latencyMs: Math.round(performance.now() - startTime),
      };
    }
  },

  safeParseReceiptJson(text) {
    if (!text) throw new Error("Không có phản hồi từ mô hình AI");
    let cleaned = text.trim();
    if (cleaned.startsWith("```json")) cleaned = cleaned.replace(/^```json\s*/i, "").replace(/\s*```$/, "");
    else if (cleaned.startsWith("```")) cleaned = cleaned.replace(/^```\s*/, "").replace(/\s*```$/, "");

    try {
      return JSON.parse(cleaned);
    } catch (err) {
      const firstBrace = cleaned.indexOf("{");
      const lastBrace = cleaned.lastIndexOf("}");
      if (firstBrace >= 0 && lastBrace > firstBrace) {
        return JSON.parse(cleaned.substring(firstBrace, lastBrace + 1));
      }
      throw new Error("Không thể phân tích phản hồi JSON từ AI: " + err.message);
    }
  },

  base64ToBlob(base64Data, contentType = "image/jpeg") {
    const sliceSize = 512;
    const byteCharacters = atob(base64Data);
    const byteArrays = [];

    for (let offset = 0; offset < byteCharacters.length; offset += sliceSize) {
      const slice = byteCharacters.slice(offset, offset + sliceSize);
      const byteNumbers = new Array(slice.length);
      for (let i = 0; i < slice.length; i++) {
        byteNumbers[i] = slice.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      byteArrays.push(byteArray);
    }

    return new Blob(byteArrays, { type: contentType });
  },

  evaluateDataset(samples = []) {
    const evaluated = (samples || []).filter((sample) => sample.groundTruth && sample.aiResult);
    if (!evaluated.length) return { sampleCount: 0, fieldAccuracy: {}, amountMae: null };
    const fields = ["merchant", "currency", "transactionDate", "category"];
    const correct = Object.fromEntries(fields.map((field) => [field, 0]));
    let amountError = 0;
    let amountCount = 0;
    evaluated.forEach((sample) => {
      fields.forEach((field) => {
        if (comparableText(sample.aiResult[field]) === comparableText(sample.groundTruth[field])) correct[field] += 1;
      });
      const predicted = Number(sample.aiResult.totalAmount);
      const expected = Number(sample.groundTruth.totalAmount);
      if (Number.isFinite(predicted) && Number.isFinite(expected)) {
        amountError += Math.abs(predicted - expected);
        amountCount += 1;
      }
    });
    return {
      sampleCount: evaluated.length,
      fieldAccuracy: Object.fromEntries(fields.map((field) => [field, correct[field] / evaluated.length])),
      amountMae: amountCount ? amountError / amountCount : null,
    };
  },

  exportToFineTuningJSONL(samples = []) {
    const config = this.getConfig();
    return (samples || [])
      .filter((sample) => sample.groundTruth && (sample.status === "verified" || sample.status === "corrected"))
      .map((sample) => JSON.stringify({
        messages: [
          { role: "system", content: config.systemPrompt || buildReceiptSystemPrompt() },
          {
            role: "user",
            content: [
              { type: "text", text: "Phân tích chứng từ và trả về JSON theo Receipt Intelligence schema v2." },
              { type: "image_url", image_url: { url: sample.imageUrl } },
            ],
          },
          { role: "assistant", content: JSON.stringify(sample.groundTruth) },
        ],
        metadata: { sampleId: sample.id, source: sample.source, reviewed: true },
      }))
      .join("\n");
  },

  exportToFewShotPrompt(samples = []) {
    const verified = (samples || []).filter((sample) => sample.groundTruth && (sample.status === "verified" || sample.status === "corrected"));
    const examples = verified.map((sample, index) => (
      `### Ví dụ ${index + 1}\nKết quả Ground Truth:\n${JSON.stringify(sample.groundTruth, null, 2)}`
    )).join("\n\n");
    return `CÁC MẪU ĐÃ ĐƯỢC CON NGƯỜI KIỂM DUYỆT:\n\n${examples}`;
  },

  computeMetrics(samples) {
    return this.evaluateDataset(samples);
  },

  exportDatasetJson(samples) {
    return this.exportToFineTuningJSONL(samples);
  },
};
