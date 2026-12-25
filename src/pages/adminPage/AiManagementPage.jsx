import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../../components/ui/dialog";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import {
  Bot,
  Sparkles,
  Cpu,
  Database,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Eye,
  Edit3,
  Download,
  Copy,
  Check,
  Play,
  Layers,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  FileText,
  Clock,
  Zap,
  HelpCircle,
  Plus,
  Trash2,
  Sliders,
  Brain,
  ChevronDown,
} from "lucide-react";
import {
  aiManagementService,
  DEFAULT_AI_CONFIG,
  REASONING_LEVELS,
  CLOUDFLARE_VISION_MODELS,
  GROQ_CHAT_MODELS,
} from "../../services/aiManagementService";

export function formatAiReceiptAmount(amount, currency = "VND") {
  const code = String(currency || "VND").trim().toUpperCase() || "VND";
  const numeric = Number(amount ?? 0);
  const safeAmount = Number.isFinite(numeric) ? numeric : 0;

  if (code === "VND") {
    return `${Math.round(safeAmount).toLocaleString("vi-VN")} đ`;
  }
  if (code === "USD") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safeAmount);
  }
  if (code === "JPY" || code === "KRW") {
    return `${Math.round(safeAmount).toLocaleString("en-US")} ${code}`;
  }
  if (/^[A-Z]{3}$/.test(code)) {
    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: code,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(safeAmount);
    } catch {
      return `${safeAmount.toFixed(2)} ${code}`;
    }
  }
  return `${safeAmount.toFixed(2)} ${code}`;
}

export default function AiManagementPage() {
  const [activeTab, setActiveTab] = useState("annotation"); // annotation | dataset | playground | config
  const [config, setConfig] = useState(DEFAULT_AI_CONFIG);
  const [serverSettings, setServerSettings] = useState(null);
  const [isSavingServer, setIsSavingServer] = useState(false);
  const [isTestingServer, setIsTestingServer] = useState(false);
  const [samples, setSamples] = useState([]);
  const [healthStatus, setHealthStatus] = useState(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  const handleSelectReasoning = (levelId) => {
    const levelObj = REASONING_LEVELS.find((l) => l.id === levelId);
    const targetModel = levelObj?.model || config.model;
    const updated = {
      ...config,
      reasoningLevel: levelId,
      model: targetModel,
    };
    setConfig(updated);
    aiManagementService.saveConfig(updated);
  };

  // Selected sample for Review / Annotation Modal
  const [selectedSample, setSelectedSample] = useState(null);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [editFormData, setEditFormData] = useState(null);

  // Playground state
  const [testImageFile, setTestImageFile] = useState(null);
  const [testImageMimeType, setTestImageMimeType] = useState("image/jpeg");
  const [testImagePreview, setTestImagePreview] = useState(null);
  const [testImageBase64, setTestImageBase64] = useState(null);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [testError, setTestError] = useState(null);

  // Filter state
  const [statusFilter, setStatusFilter] = useState("all");
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [availableModels, setAvailableModels] = useState([]);
  const [loadingModels, setLoadingModels] = useState(false);

  const loadModels = async (gatewayUrl = null, apiKey = null) => {
    setLoadingModels(true);
    try {
      const models = await aiManagementService.fetchAvailableModels(
        gatewayUrl || config.gatewayUrl,
        apiKey || config.apiKey
      );
      setAvailableModels(models);
    } catch (err) {
      console.warn("Lỗi loadModels:", err);
    } finally {
      setLoadingModels(false);
    }
  };

  useEffect(() => {
    const loadedConfig = aiManagementService.getConfig();
    setConfig(loadedConfig);
    const loadedSamples = aiManagementService.getSamples();
    setSamples(loadedSamples);

    // Fetch active settings stored on backend server database
    aiManagementService.fetchServerSettings().then((srv) => {
      if (srv) {
        setServerSettings(srv);
        setConfig((prev) => ({
          ...prev,
          gatewayUrl: srv.gatewayUrl ?? prev.gatewayUrl,
          model: srv.cloudflareApiTokenConfigured
            ? (srv.cloudflareVisionModel || "@cf/meta/llama-4-scout-17b-16e-instruct")
            : (srv.receiptModel || prev.model),
          reasoningLevel: srv.reasoningLevel || prev.reasoningLevel,
          cloudflareAccountId: srv.cloudflareAccountId || prev.cloudflareAccountId || "",
          cloudflareVisionModel: srv.cloudflareVisionModel || prev.cloudflareVisionModel || "@cf/meta/llama-4-scout-17b-16e-instruct",
          groqChatModel: (srv.groqChatModel && srv.groqChatModel !== "llama-3.1-8b-instant" && srv.groqChatModel !== "llama-3.3-70b-versatile")
            ? srv.groqChatModel
            : "openai/gpt-oss-20b",
        }));
      }
    });

    setCheckingHealth(true);
    aiManagementService.checkGatewayHealth(loadedConfig)
      .then(setHealthStatus)
      .finally(() => setCheckingHealth(false));
    loadModels(loadedConfig.gatewayUrl, loadedConfig.apiKey);
  }, []);

  const runHealthCheck = async (cfgToTest = null) => {
    setCheckingHealth(true);
    const res = await aiManagementService.checkGatewayHealth(cfgToTest || config);
    setHealthStatus(res);
    setCheckingHealth(false);
  };

  const handleSaveConfig = async () => {
    setIsSavingServer(true);
    try {
      // 1. Lưu trực tiếp lên CSDL máy chủ Backend (SystemConfigurations)
      // Khi lưu xong, TẤT CẢ các app mobile và người dùng đều sẽ dùng cấu hình này
      const saved = await aiManagementService.saveServerSettings({
        gatewayUrl: config.gatewayUrl,
        apiKey: config.apiKey,
        receiptModel: config.model,
        reasoningLevel: config.reasoningLevel,
        cloudflareAccountId: config.cloudflareAccountId,
        cloudflareApiToken: config.cloudflareApiToken,
        cloudflareVisionModel: config.cloudflareVisionModel,
        groqApiKey: config.groqApiKey,
        groqChatModel: config.groqChatModel,
      });
      if (saved) setServerSettings(saved);

      // 2. Đồng bộ bộ nhớ đệm client (không lưu raw secret vào localStorage)
      const safeLocal = { ...config, apiKey: "", cloudflareApiToken: "", groqApiKey: "" };
      setConfig(safeLocal);
      aiManagementService.saveConfig(safeLocal);
      await runHealthCheck(safeLocal);
      await loadModels(safeLocal.gatewayUrl, "");
      alert("Đã lưu cấu hình Cloudflare + Groq + Gateway lên máy chủ thành công! Toàn bộ người dùng Mobile & Web sẽ áp dụng ngay lập tức.");
    } catch (err) {
      console.error("Lỗi khi lưu cấu hình lên máy chủ:", err);
      alert("Không thể lưu cấu hình lên máy chủ: " + (err?.response?.data?.message || err.message));
    } finally {
      setIsSavingServer(false);
    }
  };

  const handleTestServerConnection = async () => {
    setIsTestingServer(true);
    try {
      const result = await aiManagementService.testServerConnection({
        gatewayUrl: config.gatewayUrl,
        apiKey: config.apiKey,
        cloudflareAccountId: config.cloudflareAccountId,
        cloudflareApiToken: config.cloudflareApiToken,
        cloudflareVisionModel: config.cloudflareVisionModel,
        groqApiKey: config.groqApiKey,
        groqChatModel: config.groqChatModel,
      });
      if (result?.healthy) {
        alert("Kiểm tra kết nối thành công! " + (result.message || ""));
      } else {
        alert("Kết nối thất bại: " + (result?.message || "Không xác định"));
      }
    } catch (err) {
      alert("Lỗi khi kiểm tra kết nối từ máy chủ: " + (err?.response?.data?.message || err.message));
    } finally {
      setIsTestingServer(false);
    }
  };

  const handleOpenReview = (sample) => {
    setSelectedSample(sample);
    const baseData = sample.groundTruth
      ? JSON.parse(JSON.stringify(sample.groundTruth))
      : JSON.parse(JSON.stringify(sample.aiResult || {}));
    const resolvedCurrency = String(
      baseData.currency ||
      baseData.currencyCode ||
      sample.aiResult?.currency ||
      sample.aiResult?.currencyCode ||
      "VND"
    ).trim().toUpperCase() || "VND";
    setEditFormData({
      ...baseData,
      currency: resolvedCurrency,
    });
    setIsReviewOpen(true);
  };

  const handleSaveGroundTruth = () => {
    if (!selectedSample || !editFormData) return;
    const updated = {
      ...selectedSample,
      status: "verified",
      groundTruth: editFormData,
      notes: "Đã được Admin xác thực và chuẩn hóa làm Ground Truth cho AI.",
    };
    const nextSamples = aiManagementService.saveSample(updated);
    setSamples(nextSamples);
    setIsReviewOpen(false);
  };

  const readFileAsDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Không thể đọc tệp ảnh đã chọn."));
      reader.readAsDataURL(file);
    });

  const optimizeImageIfNeeded = async (file) => {
    const rawDataUrl = await readFileAsDataUrl(file);
    const shouldCompress = file.size > 1.2 * 1024 * 1024;
    if (!shouldCompress) {
      return {
        dataUrl: rawDataUrl,
        base64: rawDataUrl.split(",")[1] || "",
        mimeType: file.type || "image/jpeg",
      };
    }

    try {
      const img = await new Promise((resolve, reject) => {
        const element = new Image();
        element.onload = () => resolve(element);
        element.onerror = reject;
        element.src = rawDataUrl;
      });
      const maxDim = 1800;
      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;
      if (width > maxDim || height > maxDim) {
        const scale = Math.min(maxDim / width, maxDim / height);
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas context unavailable");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      const compressedUrl = canvas.toDataURL("image/jpeg", 0.88);
      return {
        dataUrl: compressedUrl,
        base64: compressedUrl.split(",")[1] || "",
        mimeType: "image/jpeg",
      };
    } catch {
      return {
        dataUrl: rawDataUrl,
        base64: rawDataUrl.split(",")[1] || "",
        mimeType: file.type || "image/jpeg",
      };
    }
  };

  const processSelectedFile = async (file) => {
    if (!file) return;
    const isAllowedExt = /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name || "");
    if (!file.type?.startsWith("image/") && !isAllowedExt) {
      setTestError("Định dạng tệp không hợp lệ. Vui lòng chọn ảnh JPG, PNG, WEBP hoặc HEIC.");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setTestError("Ảnh vượt quá giới hạn 20MB. Vui lòng chọn ảnh nhỏ hơn.");
      return;
    }

    setTestImageFile(file);
    setTestResult(null);
    setTestError(null);

    try {
      const optimized = await optimizeImageIfNeeded(file);
      setTestImagePreview(optimized.dataUrl);
      setTestImageBase64(optimized.base64);
      setTestImageMimeType(optimized.mimeType);
    } catch (err) {
      setTestError(err?.message || "Không thể xử lý ảnh tải lên.");
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  const handleDropImage = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingImage(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  const handleRunPlayground = async () => {
    if (!testImageBase64) return;
    setIsAnalyzing(true);
    setTestError(null);
    setTestResult(null);

    try {
      const res = await aiManagementService.testAnalyzeReceipt({
        imageBase64: testImageBase64,
        mimeType: testImageMimeType || testImageFile?.type || "image/jpeg",
        customPrompt: config.systemPrompt,
        config,
      });
      if (res && res.success === false) {
        setTestError(res.error || "Lỗi khi phân tích hóa đơn.");
      } else {
        setTestResult(res);
      }
    } catch (err) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.detail ||
        (err?.response?.status === 503
          ? "Lỗi 503: Dịch vụ AI Gateway tạm thời quá tải hoặc chưa sẵn sàng. Vui lòng kiểm tra lại gateway."
          : err.message || "Lỗi khi gọi Gateway.");
      setTestError(msg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleExportJSONL = () => {
    const jsonlContent = aiManagementService.exportToFineTuningJSONL(samples);
    const blob = new Blob([jsonlContent], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gemini_receipt_dataset_${Date.now()}.jsonl`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyFewShot = () => {
    const text = aiManagementService.exportToFewShotPrompt(samples);
    navigator.clipboard.writeText(text);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  const filteredSamples = samples.filter((s) => {
    if (statusFilter === "all") return true;
    return s.status === statusFilter;
  });

  const verifiedCount = samples.filter((s) => s.status === "verified" || s.status === "corrected").length;
  const datasetMetrics = aiManagementService.evaluateDataset(samples);
  const fieldAccuracyValues = Object.values(datasetMetrics.fieldAccuracy || {});
  const averageFieldAccuracy = fieldAccuracyValues.length
    ? fieldAccuracyValues.reduce((sum, value) => sum + value, 0) / fieldAccuracyValues.length
    : null;

  return (
    <div className="space-y-6 w-full">
      {/* Header Banner */}
      <div className="relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-white via-sky-50 to-cyan-50 text-slate-900 p-6 rounded-[1.5rem] shadow-[0_18px_50px_-32px_rgba(14,165,233,0.4)] border border-sky-100">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 bg-sky-100 border border-sky-200 rounded-xl text-sky-600">
              <Bot size={26} />
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Trung Tâm Quản Trị & Huấn Luyện AI</h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              AI Gateway Engine
            </span>
          </div>
          <p className="text-slate-500 text-sm">
            Trích xuất hóa đơn Multimodal AI qua AI Gateway, gán nhãn Ground Truth và xuất tập dữ liệu Train AI.
          </p>
        </div>

        {/* Quick Health Status Indicator */}
        <div className="flex items-center gap-3 bg-white/80 backdrop-blur-md px-4 py-2.5 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-right">
            <div className="text-xs text-slate-500">Gateway Status</div>
            <div className="text-sm font-semibold flex items-center justify-end gap-1.5">
              {checkingHealth ? (
                <span className="flex items-center gap-1 text-amber-400">
                  <RefreshCw size={13} className="animate-spin" /> Kiểm tra...
                </span>
              ) : healthStatus?.healthy ? (
                <span className="flex items-center gap-1 text-emerald-600">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  Hoạt động ({healthStatus.latencyMs}ms)
                </span>
              ) : (
                <span className="flex items-center gap-1 text-rose-600">
                  <AlertTriangle size={13} /> Lỗi kết nối / Cookie
                </span>
              )}
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="bg-white border-slate-200 text-slate-700 hover:bg-sky-50 hover:text-sky-700"
            onClick={() => runHealthCheck()}
            disabled={checkingHealth}
          >
            <RefreshCw size={14} className={checkingHealth ? "animate-spin" : ""} />
          </Button>
        </div>
      </div>

      {/* Health Warning Banner if 503 */}
      {healthStatus && !healthStatus.healthy && (
        <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start gap-3 text-amber-700 dark:text-amber-300">
          <AlertTriangle className="shrink-0 mt-0.5 text-amber-500" size={20} />
          <div className="text-sm space-y-1">
            <p className="font-semibold">Cảnh báo trạng thái AI Gateway: {healthStatus.message}</p>
            <p className="text-xs opacity-90">
              * Gợi ý: Vui lòng kiểm tra lại kết nối AI Gateway tại tab Cấu hình Gateway.
            </p>
          </div>
        </div>
      )}

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 space-x-1">
        <button
          onClick={() => setActiveTab("annotation")}
          className={`flex items-center gap-2 px-4 py-2.5 font-medium text-sm transition-all border-b-2 ${
            activeTab === "annotation"
              ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
              : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
          }`}
        >
          <Layers size={16} />
          Quản lý Hóa Đơn & Gán Nhãn
          <span className="ml-1 px-2 py-0.2 rounded-full text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {samples.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("dataset")}
          className={`flex items-center gap-2 px-4 py-2.5 font-medium text-sm transition-all border-b-2 ${
            activeTab === "dataset"
              ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
              : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
          }`}
        >
          <Database size={16} />
          Bộ Dữ Liệu Train AI (Dataset)
          <span className="ml-1 px-2 py-0.2 rounded-full text-xs bg-emerald-100 text-emerald-700">
            {verifiedCount} Chuẩn
          </span>
        </button>

        <button
          onClick={() => setActiveTab("playground")}
          className={`flex items-center gap-2 px-4 py-2.5 font-medium text-sm transition-all border-b-2 ${
            activeTab === "playground"
              ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
              : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
          }`}
        >
          <Sparkles size={16} />
          AI Playground (Thử Nghiệm Trực Tiếp)
        </button>

        <button
          onClick={() => setActiveTab("config")}
          className={`flex items-center gap-2 px-4 py-2.5 font-medium text-sm transition-all border-b-2 ${
            activeTab === "config"
              ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
              : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
          }`}
        >
          <Sliders size={16} />
          Cấu Hình AI Gateway
        </button>
      </div>

      {/* TAB 1: ANNOTATION / GROUND TRUTH REVIEW */}
      {activeTab === "annotation" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-lg font-semibold">Nhật ký quét & Đối chiếu dữ liệu Ground Truth</h2>
              <p className="text-xs text-slate-500">
                Kiểm tra kết quả AI bóc tách từ ảnh người dùng tải lên, hiệu chỉnh số liệu sai và lưu thành dữ liệu mẫu chuẩn (Ground Truth).
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium">Lọc trạng thái:</span>
              <select
                className="text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">Tất cả ({samples.length})</option>
                <option value="verified">Đã xác thực (Verified)</option>
                <option value="corrected">Đã sửa tay (Corrected)</option>
                <option value="pending">Chờ duyệt (Pending)</option>
              </select>
            </div>
          </div>

          <Card className="shadow-sm border-slate-200 dark:border-slate-800 overflow-hidden">
            <Table>
              <TableHeader className="bg-slate-50 dark:bg-slate-900">
                <TableRow>
                  <TableHead className="w-20">Ảnh</TableHead>
                  <TableHead>Mã lượt quét / Người gửi</TableHead>
                  <TableHead>Tên cửa hàng (AI)</TableHead>
                  <TableHead>Tổng tiền</TableHead>
                  <TableHead>Danh mục gợi ý</TableHead>
                  <TableHead>Độ tin cậy</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSamples.map((sample) => (
                  <TableRow key={sample.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <TableCell>
                      <img
                        src={sample.imageUrl}
                        alt="Receipt"
                        className="w-12 h-14 object-cover rounded-md border border-slate-200 dark:border-slate-700 shadow-sm cursor-pointer hover:scale-105 transition-transform"
                        onClick={() => handleOpenReview(sample)}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold text-xs text-indigo-600 dark:text-indigo-400 font-mono">
                        {sample.id}
                      </div>
                      <div className="text-xs text-slate-700 dark:text-slate-300">{sample.userEmail}</div>
                      <div className="text-[10px] text-slate-400">{sample.uploadedAt}</div>
                    </TableCell>
                    <TableCell className="font-medium text-sm">
                      {sample.groundTruth?.merchant || sample.aiResult?.merchant || "—"}
                    </TableCell>
                    <TableCell className="font-semibold text-sm text-emerald-600 dark:text-emerald-400">
                      {(() => {
                        const sampleCurrency = String(
                          sample.groundTruth?.currency ||
                          sample.groundTruth?.currencyCode ||
                          sample.aiResult?.currency ||
                          sample.aiResult?.currencyCode ||
                          "VND"
                        ).trim().toUpperCase() || "VND";
                        const sampleAmount = sample.groundTruth?.totalAmount ?? sample.aiResult?.totalAmount ?? 0;
                        return (
                          <div className="inline-flex items-center gap-1.5">
                            <span>{formatAiReceiptAmount(sampleAmount, sampleCurrency)}</span>
                            <span
                              className={`px-1.5 py-0.5 text-[10px] font-mono font-bold rounded border ${
                                sampleCurrency === "USD"
                                  ? "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800"
                                  : "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
                              }`}
                            >
                              {sampleCurrency}
                            </span>
                          </div>
                        );
                      })()}
                    </TableCell>
                    <TableCell>
                      <span className="inline-block px-2 py-0.5 text-xs rounded-md bg-slate-100 dark:bg-slate-800 font-medium">
                        {sample.groundTruth?.category || sample.aiResult?.category || "Khác"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <div className="w-16 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              (sample.aiResult?.confidence || 0) >= 0.9
                                ? "bg-emerald-500"
                                : (sample.aiResult?.confidence || 0) >= 0.7
                                ? "bg-amber-500"
                                : "bg-rose-500"
                            }`}
                            style={{ width: `${(sample.aiResult?.confidence || 0) * 100}%` }}
                          />
                        </div>
                        <span className="text-xs text-slate-500 font-mono">
                          {Math.round((sample.aiResult?.confidence || 0) * 100)}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {sample.status === "verified" ? (
                        <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                          <CheckCircle2 size={12} /> Đã chuẩn hóa
                        </span>
                      ) : sample.status === "corrected" ? (
                        <span className="inline-flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 font-medium bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-800">
                          <Edit3 size={12} /> Đã sửa tay
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 font-medium bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                          <Clock size={12} /> Chờ duyệt
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs gap-1 border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                        onClick={() => handleOpenReview(sample)}
                      >
                        <Eye size={13} />
                        Đối chiếu & Gán nhãn
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </div>
      )}

      {/* TAB 2: DATASET & FINE-TUNING */}
      {activeTab === "dataset" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-gradient-to-br from-indigo-50 to-white dark:from-slate-900 dark:to-slate-800 border-indigo-100 dark:border-indigo-900/50">
              <CardHeader className="pb-2">
                <CardDescription className="text-xs">Mẫu Đã Chuẩn Hóa (Ground Truth)</CardDescription>
                <CardTitle className="text-3xl font-bold text-indigo-600">{verifiedCount} mẫu</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-slate-500">
                  Sẵn sàng trích xuất thành tập dữ liệu huấn luyện Supervised Fine-Tuning (SFT).
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-emerald-50 to-white dark:from-slate-900 dark:to-slate-800 border-emerald-100 dark:border-emerald-900/50">
              <CardHeader className="pb-2">
                <CardDescription className="text-xs">Độ Chính Xác Trung Bình AI</CardDescription>
                <CardTitle className="text-3xl font-bold text-emerald-600">
                  {averageFieldAccuracy === null ? "Chưa đủ mẫu" : `${(averageFieldAccuracy * 100).toFixed(1)}%`}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-slate-500">
                  Dựa trên đối chiếu giữa AI Prediction và Ground Truth của Admin.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-purple-50 to-white dark:from-slate-900 dark:to-slate-800 border-purple-100 dark:border-purple-900/50">
              <CardHeader className="pb-2">
                <CardDescription className="text-xs">Định Dạng Xuất Dataset</CardDescription>
                <CardTitle className="text-2xl font-bold text-purple-600">JSONL & Few-Shot</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-slate-500">
                  Tương thích 100% với Google Vertex AI, Gemini Fine-Tuning & OpenAI SFT.
                </p>
              </CardContent>
            </Card>
          </div>

          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Database className="text-indigo-600" size={20} />
                Xuất Dữ Liệu Huấn Luyện (Dataset Export)
              </CardTitle>
              <CardDescription className="text-xs">
                Sử dụng các mẫu hóa đơn đã được Admin kiểm duyệt và gán nhãn chuẩn để huấn luyện hoặc làm ví dụ mồi (Few-Shot) cho Gemini Vision.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm flex items-center gap-2">
                      <Download size={16} className="text-indigo-600" />
                      Xuất File JSONL (Fine-Tuning SFT)
                    </h3>
                    <Badge variant="outline" className="text-xs bg-indigo-50 text-indigo-700">Gemini SFT Format</Badge>
                  </div>
                  <p className="text-xs text-slate-500">
                    Mỗi dòng là một đối tượng JSON gồm `system prompt`, `image input` và `ground truth json output` chuẩn hóa. Nạp trực tiếp vào pipeline huấn luyện mô hình.
                  </p>
                  <Button
                    onClick={handleExportJSONL}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1.5"
                    disabled={verifiedCount === 0}
                  >
                    <Download size={14} /> Tải file dataset ({verifiedCount} mẫu)
                  </Button>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm flex items-center gap-2">
                      <Copy size={16} className="text-emerald-600" />
                      Xuất Few-Shot Examples
                    </h3>
                    <Badge variant="outline" className="text-xs bg-emerald-50 text-emerald-700">Prompt In-Context</Badge>
                  </div>
                  <p className="text-xs text-slate-500">
                    Tự động tạo ra chuỗi ví dụ mẫu thực tế (WinMart, Highlands, Xăng dầu) để gắn trực tiếp vào System Prompt mà không cần tốn chi phí train lại mô hình.
                  </p>
                  <Button
                    onClick={handleCopyFewShot}
                    variant="outline"
                    className="w-full border-emerald-300 text-emerald-700 hover:bg-emerald-50 text-xs gap-1.5"
                    disabled={verifiedCount === 0}
                  >
                    {copiedPrompt ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                    {copiedPrompt ? "Đã sao chép vào bộ nhớ đệm!" : "Sao chép Few-Shot Prompt"}
                  </Button>
                </div>
              </div>

              {/* Preview JSONL Box */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs text-slate-500">
                  <span className="font-semibold">Bản xem trước mẫu dữ liệu huấn luyện (JSONL Entry Preview):</span>
                  <span>1 trong {verifiedCount} mẫu</span>
                </div>
                <pre className="p-4 bg-slate-950 text-emerald-400 rounded-xl text-xs font-mono overflow-x-auto max-h-60 border border-slate-800">
                  {samples.length > 0 && samples[0].groundTruth
                    ? JSON.stringify(
                        {
                          messages: [
                            { role: "system", content: "Financial Receipt Extractor" },
                            { role: "user", content: [{ type: "image_url", url: samples[0].imageUrl }] },
                            { role: "assistant", content: JSON.stringify(samples[0].groundTruth) },
                          ],
                        },
                        null,
                        2
                      )
                    : "// Chưa có mẫu nào được xác nhận"}
                </pre>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 3: AI PLAYGROUND */}
      {activeTab === "playground" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column: Image upload & trigger */}
          <Card className="border-slate-200 dark:border-slate-800 space-y-4 p-6">
            <div>
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Sparkles className="text-indigo-600" size={20} />
                Thử nghiệm phân tích hóa đơn trực tiếp
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Tải lên bất kỳ ảnh hóa đơn nào từ máy tính để kiểm tra khả năng bóc tách thực tế của AI Gateway.
              </p>
            </div>

            {/* Suy Luận Nâng Cao & Model Selector (Chuẩn Google Gemini UI) */}
            <div className="bg-slate-50 dark:bg-slate-900/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Brain size={15} className="text-indigo-600 dark:text-indigo-400" />
                  Suy Luận Nâng Cao (Reasoning Effort):
                </span>
                <button
                  type="button"
                  onClick={() => loadModels(config.gatewayUrl, config.apiKey)}
                  className="text-[11px] text-sky-600 hover:text-sky-700 font-medium flex items-center gap-1"
                  title="Cập nhật danh sách từ Gateway"
                >
                  <RefreshCw size={11} className={loadingModels ? "animate-spin" : ""} />
                  {loadingModels ? "Đang quét..." : "Làm mới danh sách"}
                </button>
              </div>

              {/* 3 Reasoning Levels: Thấp / Trung bình / Cao */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {REASONING_LEVELS.map((lvl) => {
                  const isSelected = (config.reasoningLevel || "low") === lvl.id;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => handleSelectReasoning(lvl.id)}
                      className={`text-left p-3 rounded-xl border text-xs transition-all relative ${
                        isSelected
                          ? "border-indigo-600 bg-indigo-50/90 dark:bg-indigo-950/50 text-indigo-950 dark:text-indigo-200 font-semibold shadow-sm ring-1 ring-indigo-500/20"
                          : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">{lvl.title}</span>
                        {isSelected ? (
                          <Check size={14} className="text-indigo-600 dark:text-indigo-400 shrink-0 font-bold" />
                        ) : (
                          <span className="text-[10px] text-slate-400 font-mono">{lvl.latency}</span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 font-normal mt-0.5 leading-snug">
                        {lvl.subtitle}
                      </div>
                      <div className="mt-2.5 flex items-center justify-between text-[10px] pt-1.5 border-t border-slate-100 dark:border-slate-900">
                        <span className="text-indigo-600 dark:text-indigo-400 font-mono truncate max-w-[130px]">
                          {lvl.model}
                        </span>
                        <span className="text-[10px] font-normal text-slate-400 shrink-0">{lvl.badge}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Footer info: linked model & optional override */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1 px-1 text-slate-500 border-t border-slate-200/60 dark:border-slate-800/60">
                <div className="flex items-center gap-1.5">
                  <Cpu size={12} className="text-slate-400" />
                  <span>Model AI đang chọn:</span>
                  <span className="font-mono font-medium text-slate-800 dark:text-slate-200 bg-slate-200/60 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                    {config.model}
                  </span>
                </div>
                {availableModels.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <span>Chọn thủ công model khác:</span>
                    <select
                      className="text-[11px] bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded px-2 py-0.5 text-slate-700 dark:text-slate-300"
                      value={config.model}
                      onChange={(e) => {
                        const updated = { ...config, model: e.target.value };
                        setConfig(updated);
                        aiManagementService.saveConfig(updated);
                      }}
                    >
                      {availableModels.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.tag || m.id})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>

            {/* Upload Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!isDraggingImage) setIsDraggingImage(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDraggingImage(false);
              }}
              onDrop={handleDropImage}
              className={`border-2 border-dashed rounded-2xl p-6 text-center transition-colors ${
                isDraggingImage
                  ? "border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40"
                  : "border-slate-300 dark:border-slate-700 hover:border-indigo-500 bg-slate-50/50 dark:bg-slate-900/50"
              }`}
            >
              {testImagePreview ? (
                <div className="space-y-3">
                  <img
                    src={testImagePreview}
                    alt="Upload Preview"
                    className="max-h-64 mx-auto rounded-lg shadow-md border border-slate-200 dark:border-slate-700 object-contain"
                  />
                  <div className="flex justify-center gap-2">
                    <label className="cursor-pointer text-xs bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 px-3 py-1.5 rounded-lg font-medium">
                      Đổi ảnh khác
                      <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                    </label>
                  </div>
                </div>
              ) : (
                <label className="cursor-pointer space-y-2 block">
                  <div className="w-12 h-12 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center mx-auto">
                    <UploadCloud size={24} />
                  </div>
                  <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Bấm để chọn ảnh hóa đơn hoặc kéo thả vào đây
                  </div>
                  <p className="text-xs text-slate-400">Hỗ trợ JPG, PNG, WEBP, HEIC tối đa 20MB (tự động tối ưu dung lượng)</p>
                  <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                </label>
              )}
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="text-xs text-slate-500">
                Model đang chạy: <span className="font-semibold text-indigo-600">{config.model}</span>
              </div>
              <Button
                onClick={handleRunPlayground}
                disabled={!testImageBase64 || isAnalyzing}
                className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2 font-medium text-xs px-5 py-2.5"
              >
                {isAnalyzing ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" /> Đang bóc tách bằng AI...
                  </>
                ) : (
                  <>
                    <Play size={14} /> Chạy thử nghiệm ngay
                  </>
                )}
              </Button>
            </div>
          </Card>

          {/* Right Column: AI Output */}
          <Card className="border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
                <h3 className="font-semibold text-sm">Kết quả AI bóc tách (Structured JSON)</h3>
                {testResult?.latencyMs && (
                  <Badge variant="outline" className="text-xs bg-emerald-50 text-emerald-700 font-mono">
                    <Zap size={11} className="mr-1" /> {testResult.latencyMs} ms
                  </Badge>
                )}
              </div>

              {testError ? (
                <div className="mt-4 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs space-y-2">
                  <div className="font-semibold flex items-center gap-1.5 text-sm">
                    <AlertTriangle size={16} /> Lỗi phân tích
                  </div>
                  <p>{testError}</p>
                </div>
              ) : testResult ? (
                <div className="mt-4 space-y-4">
                  {(testResult.analysis?.status === "REJECTED" ||
                    testResult.analysis?.documentType === "NOT_A_RECEIPT" ||
                    testResult.analysis?.warnings?.includes("NOT_A_RECEIPT")) && (
                    <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs space-y-1.5">
                      <div className="font-semibold flex items-center gap-1.5 text-sm">
                        <AlertTriangle size={15} className="text-amber-600 shrink-0" />
                        Ảnh tải lên không phải là hóa đơn / chứng từ tài chính
                      </div>
                      <p className="leading-relaxed text-[11px]">
                        AI Gateway đã nhận và phân tích ảnh thành công nhưng từ chối trích xuất số tiền (<code>NOT_A_RECEIPT</code>) vì ảnh đầu vào không chứa biên lai, hóa đơn hoặc thông tin giao dịch tài chính. Hãy thử tải lên ảnh hóa đơn mua hàng hoặc biên lai chuyển khoản.
                      </p>
                    </div>
                  )}

                  {(testResult.parsed || testResult.data) && (
                    <div className="grid grid-cols-2 gap-3 p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                      <div>
                        <span className="text-slate-400 block text-[11px]">Tên cửa hàng:</span>
                        <span className="font-bold text-slate-800 dark:text-slate-100 text-sm">
                          {(testResult.parsed || testResult.data)?.merchant || "Không xác định"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Tổng số tiền:</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400 text-base">
                          {(() => {
                            const extracted = testResult.parsed || testResult.data;
                            const extractedCurrency = String(
                              extracted?.currencyCode ||
                              extracted?.currency ||
                              extracted?.money?.currencyCode ||
                              testResult.analysis?.money?.currencyCode ||
                              "VND"
                            ).trim().toUpperCase() || "VND";
                            const extractedTotal =
                              extracted?.totalAmount ??
                              extracted?.amount ??
                              extracted?.money?.totalAmount ??
                              0;
                            return `${formatAiReceiptAmount(extractedTotal, extractedCurrency)} (${extractedCurrency})`;
                          })()}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Ngày giao dịch:</span>
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {(testResult.parsed || testResult.data)?.transactionDate || "—"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Danh mục gán:</span>
                        <span className="font-medium text-indigo-600 dark:text-indigo-400">
                          {testResult.parsed?.category || testResult.data?.categoryInfo?.name || testResult.data?.category || "—"}
                        </span>
                      </div>
                    </div>
                  )}

                  {testResult.analysis && (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs shadow-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-semibold text-slate-800">
                          <ShieldCheck size={16} className="text-cyan-600" />
                          Kiểm định & chống gian lận
                        </div>
                        <div className="flex gap-2">
                          <Badge
                            className={
                              testResult.analysis.status === "COMPLETED"
                                ? "bg-emerald-50 text-emerald-700"
                                : testResult.analysis.status === "REJECTED"
                                ? "bg-rose-50 text-rose-700"
                                : "bg-amber-50 text-amber-700"
                            }
                          >
                            {testResult.analysis.status}
                          </Badge>
                          <Badge className={testResult.analysis.fraudRisk?.riskLevel === "LOW" ? "bg-cyan-50 text-cyan-700" : "bg-rose-50 text-rose-700"}>
                            Risk {testResult.analysis.fraudRisk?.score ?? 0}/100
                          </Badge>
                        </div>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2 text-slate-600">
                        <span>Đối soát tổng tiền</span>
                        <strong className={testResult.analysis.reconciliation?.totalMatches === false ? "text-rose-600" : "text-emerald-600"}>
                          {testResult.analysis.reconciliation?.totalMatches === false ? "Không khớp" : "Hợp lệ / chưa đủ dữ liệu"}
                        </strong>
                        <span>Confidence tổng tiền</span>
                        <strong className="text-slate-800">
                          {Math.round((testResult.analysis.confidence?.totalAmount || 0) * 100)}%
                        </strong>
                      </div>
                      {testResult.analysis.warnings?.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {testResult.analysis.warnings.map((warning) => (
                            <span key={warning} className="rounded-md bg-amber-50 px-2 py-1 font-medium text-amber-800">
                              {warning}
                            </span>
                          ))}
                        </div>
                      )}
                      <p className="mt-3 text-[11px] leading-4 text-slate-500">
                        Điểm rủi ro là tín hiệu cần xác minh, không phải kết luận nhân viên gian lận.
                      </p>
                    </div>
                  )}

                  <pre className="p-3 bg-slate-950 text-indigo-300 rounded-xl text-xs font-mono overflow-auto max-h-72 border border-slate-800">
                    {testResult.rawJson || JSON.stringify(testResult.analysis || testResult.parsed || testResult.data || testResult, null, 2)}
                  </pre>
                </div>
              ) : (
                <div className="h-64 flex flex-col items-center justify-center text-slate-400 text-xs space-y-2">
                  <FileText size={32} className="opacity-40" />
                  <p>Chọn ảnh hóa đơn và bấm "Chạy thử nghiệm ngay" để xem kết quả.</p>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* TAB 4: CONFIGURATION */}
      {activeTab === "config" && (
        <div className="space-y-6 max-w-4xl">
          {/* CARD 1: CLOUDFLARE WORKERS AI (RECEIPT OCR + BACKUP VOICE) */}
          <Card className="border-amber-200 dark:border-amber-900/60 shadow-sm">
            <CardHeader className="pb-3 bg-gradient-to-r from-amber-50/80 to-orange-50/50 dark:from-slate-900 dark:to-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Zap size={18} className="text-amber-600" />
                  1. Cloudflare Workers AI — Quét Hóa Đơn AI & Dự Phòng Voice (FREE 10.000 Neurons/ngày)
                </CardTitle>
                <a
                  href="https://dash.cloudflare.com/?to=/:account/ai/workers-ai"
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-amber-700 hover:underline flex items-center gap-1 font-medium"
                >
                  Lấy Account ID & Token Free <ExternalLink size={12} />
                </a>
              </div>
              <CardDescription className="text-xs">
                Dùng cho luồng chụp ảnh hóa đơn trên App Mobile & Playground, đồng thời dự phòng cho chuyển giọng nói Whisper (`@cf/openai/whisper-large-v3-turbo`). Tự động đồng ý license Meta/Google lần đầu.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Cloudflare Account ID (32 ký tự)
                  </label>
                  <Input
                    value={config.cloudflareAccountId || ""}
                    onChange={(e) => setConfig({ ...config, cloudflareAccountId: e.target.value })}
                    placeholder="Ví dụ: a1b2c3d4e5f60718293a4b5c6d7e8f90"
                    className="text-xs font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Model Vision Quét Bill (Cloudflare)
                  </label>
                  <select
                    className="w-full text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-medium"
                    value={config.cloudflareVisionModel || "@cf/meta/llama-4-scout-17b-16e-instruct"}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        cloudflareVisionModel: e.target.value,
                        model: e.target.value,
                      })
                    }
                  >
                    {CLOUDFLARE_VISION_MODELS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span>Cloudflare API Token (Quyền: Workers AI - Read/Edit)</span>
                  {serverSettings?.cloudflareApiTokenConfigured ? (
                    <span className="text-[11px] text-emerald-600 font-medium">
                      Đã lưu trên máy chủ ({serverSettings.cloudflareApiTokenMasked}) — để trống nếu giữ nguyên
                    </span>
                  ) : (
                    <span className="text-[11px] text-amber-600 font-medium">Chưa cấu hình</span>
                  )}
                </label>
                <Input
                  type="password"
                  value={config.cloudflareApiToken || ""}
                  onChange={(e) => setConfig({ ...config, cloudflareApiToken: e.target.value })}
                  placeholder={
                    serverSettings?.cloudflareApiTokenConfigured
                      ? "Đã mã hóa trên server — dán token mới nếu muốn thay đổi"
                      : "Dán Cloudflare API Token vào đây..."
                  }
                  className="text-xs font-mono"
                />
              </div>
            </CardContent>
          </Card>

          {/* CARD 2: GROQ CLOUD FREE (CHAT + VOICE WHISPER) */}
          <Card className="border-emerald-200 dark:border-emerald-900/60 shadow-sm">
            <CardHeader className="pb-3 bg-gradient-to-r from-emerald-50/80 to-teal-50/50 dark:from-slate-900 dark:to-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Bot size={18} className="text-emerald-600" />
                  2. Groq Cloud — Chat Trợ Lý AI (3.000 câu Free/ngày) & Ghi Âm Whisper (2.000 câu Free/ngày)
                </CardTitle>
                <a
                  href="https://console.groq.com/keys"
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-emerald-700 hover:underline flex items-center gap-1 font-medium"
                >
                  Lấy Groq API Key Free (0đ, không cần thẻ) <ExternalLink size={12} />
                </a>
              </div>
              <CardDescription className="text-xs">
                Chỉ cần 1 API Key `gsk_...` duy nhất để chạy cả **Trợ Lý AI Chat** (phản hồi ~0.3s, tự động xoay vòng 3 model Free khi hết hạn mức) lẫn **Ghi âm giọng nói `whisper-large-v3-turbo`** (~0.3s).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                    <span>Groq API Key (`gsk_...`)</span>
                    {serverSettings?.groqApiKeyConfigured ? (
                      <span className="text-[11px] text-emerald-600 font-medium">
                        Đã lưu ({serverSettings.groqApiKeyMasked})
                      </span>
                    ) : (
                      <span className="text-[11px] text-amber-600 font-medium">Chưa cấu hình</span>
                    )}
                  </label>
                  <Input
                    type="password"
                    value={config.groqApiKey || ""}
                    onChange={(e) => setConfig({ ...config, groqApiKey: e.target.value })}
                    placeholder={
                      serverSettings?.groqApiKeyConfigured
                        ? "Đã mã hóa trên server — dán key mới nếu muốn thay đổi"
                        : "gsk_..."
                    }
                    className="text-xs font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Model Chat Ưu Tiên (Tự xoay vòng Free khi chạm 429)
                  </label>
                  <select
                    className="w-full text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-medium"
                    value={config.groqChatModel || "openai/gpt-oss-20b"}
                    onChange={(e) => setConfig({ ...config, groqChatModel: e.target.value })}
                  >
                    {GROQ_CHAT_MODELS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* CARD 3: OPTIONAL BACKUP GATEWAY / GEMINI AI STUDIO */}
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Sliders size={18} className="text-indigo-600" />
                  3. Cổng Gemini / AI Gateway Dự Phòng (Tùy chọn)
                </CardTitle>
                {config.gatewayUrl && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-[11px] h-7 text-rose-600 border-rose-200 hover:bg-rose-50"
                    onClick={() => setConfig({ ...config, gatewayUrl: "" })}
                  >
                    Xóa Gateway cũ đang lỗi
                  </Button>
                )}
              </div>
              <CardDescription className="text-xs">
                Có thể để trống nếu đã dùng Cloudflare + Groq ở trên, hoặc điền `https://generativelanguage.googleapis.com` kèm Google AI Studio Key (`AIza...`) làm tầng dự phòng thứ 2.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Địa chỉ AI Gateway Dự Phòng (Gateway URL)
                  </label>
                  <Input
                    value={config.gatewayUrl || ""}
                    onChange={(e) => setConfig({ ...config, gatewayUrl: e.target.value })}
                    placeholder="Để trống hoặc https://generativelanguage.googleapis.com"
                    className="text-xs font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                    <span>Khóa API Gateway Dự Phòng</span>
                    {serverSettings?.apiKeyConfigured && (
                      <span className="text-[11px] text-slate-500">Đã lưu ({serverSettings.apiKeyMasked})</span>
                    )}
                  </label>
                  <Input
                    type="password"
                    value={config.apiKey || ""}
                    onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
                    placeholder="AIza... hoặc để trống"
                    className="text-xs font-mono"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap justify-between items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isTestingServer}
                  className="text-xs font-medium gap-1.5"
                  onClick={handleTestServerConnection}
                >
                  <RefreshCw size={13} className={isTestingServer ? "animate-spin" : ""} />
                  {isTestingServer ? "Đang kiểm tra thực tế..." : "Test kết nối Cloudflare + Groq ngay"}
                </Button>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    disabled={isSavingServer}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1.5 px-5"
                    onClick={handleSaveConfig}
                  >
                    {isSavingServer ? (
                      <>
                        <RefreshCw size={14} className="animate-spin" /> Đang mã hóa & lưu máy chủ...
                      </>
                    ) : (
                      <>
                        <Check size={14} /> Lưu toàn bộ cấu hình lên máy chủ
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* MODAL: SIDE-BY-SIDE REVIEW & GROUND TRUTH ANNOTATION */}
      {isReviewOpen && selectedSample && editFormData && (
        <Dialog open={isReviewOpen} onOpenChange={setIsReviewOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-lg flex items-center gap-2">
                <Edit3 className="text-indigo-600" size={18} />
                Đối chiếu & Gán nhãn Ground Truth (ID: {selectedSample.id})
              </DialogTitle>
              <DialogDescription className="text-xs">
                So sánh ảnh gốc với dữ liệu AI bóc tách. Sửa các thông số chưa chuẩn để tạo bộ dữ liệu mẫu huấn luyện.
              </DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-4">
              {/* Left Column: Image Preview */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-600">Ảnh hóa đơn người dùng:</div>
                <div className="border border-slate-200 rounded-xl overflow-hidden bg-black/5 max-h-[460px] flex items-center justify-center p-2">
                  <img
                    src={selectedSample.imageUrl}
                    alt="Receipt Original"
                    className="max-h-[440px] w-auto object-contain rounded-lg shadow-sm"
                  />
                </div>
                <div className="text-[11px] text-slate-400 flex justify-between">
                  <span>Nguồn: {selectedSample.source}</span>
                  <span>Thời gian: {selectedSample.uploadedAt}</span>
                </div>
              </div>

              {/* Right Column: Editable Form */}
              <div className="space-y-3.5">
                <div className="text-xs font-semibold text-slate-600 flex justify-between items-center">
                  <span>Thông tin Ground Truth chuẩn hóa:</span>
                  <Badge variant="outline" className="text-[10px]">Editable</Badge>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-slate-500 font-medium">Tên cửa hàng / Đơn vị cung cấp:</label>
                  <Input
                    className="text-xs font-medium"
                    value={editFormData.merchant || ""}
                    onChange={(e) => setEditFormData({ ...editFormData, merchant: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <label className="text-xs text-slate-500 font-medium">
                      Tổng tiền ({editFormData.currency || "VND"}):
                    </label>
                    <Input
                      type="number"
                      step={(editFormData.currency || "VND") === "VND" ? "1" : "0.01"}
                      className="text-xs font-bold text-emerald-600"
                      value={editFormData.totalAmount ?? 0}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, totalAmount: Number(e.target.value) })
                      }
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-slate-500 font-medium">Đơn vị tiền tệ:</label>
                    <select
                      className="w-full h-9 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
                      value={editFormData.currency || "VND"}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, currency: e.target.value })
                      }
                    >
                      <option value="VND">VND (₫)</option>
                      <option value="USD">USD ($)</option>
                      {editFormData.currency &&
                        editFormData.currency !== "VND" &&
                        editFormData.currency !== "USD" && (
                          <option value={editFormData.currency}>{editFormData.currency}</option>
                        )}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs text-slate-500 font-medium">Ngày giao dịch:</label>
                    <Input
                      type="date"
                      className="text-xs"
                      value={editFormData.transactionDate || ""}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, transactionDate: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-slate-500 font-medium">Danh mục chi tiêu chuẩn:</label>
                  <select
                    className="w-full text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
                    value={editFormData.category || "Ăn uống"}
                    onChange={(e) => setEditFormData({ ...editFormData, category: e.target.value })}
                  >
                    <option value="Ăn uống">Ăn uống (Nhà hàng, Quán cafe, Bách hóa)</option>
                    <option value="Mua sắm">Mua sắm (Quần áo, Đồ gia dụng, Siêu thị)</option>
                    <option value="Đi lại">Đi lại (Xăng xe, Grab, Gửi xe, Taxi)</option>
                    <option value="Hóa đơn & Tiện ích">Hóa đơn & Tiện ích (Điện, Nước, Internet)</option>
                    <option value="Y tế & Sức khỏe">Y tế & Sức khỏe (Thuốc men, Bệnh viện)</option>
                    <option value="Giải trí">Giải trí (Xem phim, Du lịch, Thể thao)</option>
                    <option value="Khác">Khác</option>
                  </select>
                </div>

                <div className="space-y-1.5 pt-2">
                  <label className="text-xs text-slate-500 font-medium">Chi tiết các mặt hàng (Items):</label>
                  <div className="max-h-36 overflow-y-auto space-y-1.5 border border-slate-200 dark:border-slate-800 rounded-lg p-2 bg-slate-50/50 dark:bg-slate-900/50">
                    {(editFormData.items || []).map((item, idx) => (
                      <div key={idx} className="flex items-center gap-1.5 text-xs">
                        <Input
                          className="h-7 text-xs flex-1"
                          value={item.name}
                          onChange={(e) => {
                            const newItems = [...editFormData.items];
                            newItems[idx].name = e.target.value;
                            setEditFormData({ ...editFormData, items: newItems });
                          }}
                        />
                        <Input
                          type="number"
                          className="h-7 text-xs w-16"
                          placeholder="SL"
                          value={item.quantity}
                          onChange={(e) => {
                            const newItems = [...editFormData.items];
                            newItems[idx].quantity = Number(e.target.value);
                            setEditFormData({ ...editFormData, items: newItems });
                          }}
                        />
                        <Input
                          type="number"
                          className="h-7 text-xs w-24 text-right"
                          placeholder="Giá"
                          value={item.total}
                          onChange={(e) => {
                            const newItems = [...editFormData.items];
                            newItems[idx].total = Number(e.target.value);
                            setEditFormData({ ...editFormData, items: newItems });
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                  <Button variant="outline" size="sm" className="text-xs" onClick={() => setIsReviewOpen(false)}>
                    Hủy
                  </Button>
                  <Button
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs gap-1.5"
                    onClick={handleSaveGroundTruth}
                  >
                    <CheckCircle2 size={14} /> Xác nhận Ground Truth
                  </Button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
