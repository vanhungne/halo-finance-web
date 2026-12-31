import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ScanText } from "lucide-react";
import { receiptAiApi } from "../services/admin/receiptAi";
import { adminServerMessage } from "./adminCommandOutcome";
import AdminNoAccess from "./AdminNoAccess";
import { Field } from "./AdminBillingParts";
import { AdminDangerConfirmation, AdminListState, AdminPanel, AdminSelectFilter, AdminStatusBadge } from "./AdminPrimitives";
import { AdminPageHeader, AdminState } from "./AdminState";
import { adminQueryKey } from "./adminQueryClient";
import {
  RECEIPT_AI_PROVIDERS,
  isReceiptTotalMissing,
  receiptAiChanges,
  receiptAiFormOf,
  receiptImageProblem,
  receiptProviderBadge,
  receiptWarning,
  summarizeReceiptAiTest,
  syncReceiptAiForm,
} from "./receiptAiForm";
import { useAdminAccess } from "./useAdminAccess";
import { useAdminText } from "./useAdminText";

const reasonOf = (error, fallback) => adminServerMessage(error) ?? fallback;

function Connections({ settings, health, onSaved, x }) {
  const [form, setForm] = useState(() => receiptAiFormOf(settings));
  const [state, setState] = useState({ busy: "", tone: "neutral", message: "" });
  const [testResult, setTestResult] = useState(null);
  const [clearing, setClearing] = useState(null);
  const prevSettings = useRef(settings);
  useEffect(() => {
    if (prevSettings.current === settings) return;
    const previous = prevSettings.current;
    prevSettings.current = settings;
    setForm((current) => syncReceiptAiForm(previous, settings, current));
  }, [settings]);
  const changes = receiptAiChanges(settings, form);
  const dirty = Object.keys(changes).length > 0;
  const set = (key, value) => {
    setState({ busy: "", tone: "neutral", message: "" });
    setTestResult(null);
    setForm((current) => ({ ...current, [key]: value }));
  };
  const sourceOf = (key) => ({ dashboard: x("lưu tại đây", "saved here"), configuration: x("đặt trên máy chủ", "set on the server") })[String(settings[`${key}Source`] ?? "").toLowerCase()] ?? "";
  const save = async (payload) => {
    setState({ busy: "save", tone: "neutral", message: "" });
    try {
      const next = await receiptAiApi.save(payload);
      prevSettings.current = next;
      setForm((current) => syncReceiptAiForm(settings, next, current, payload));
      setTestResult(null);
      setState({ busy: "", tone: "neutral", message: "" });
      await onSaved(next);
    } catch (error) { setState({ busy: "", tone: "danger", message: reasonOf(error, x("Chưa lưu được. Hãy thử lại.", "Not saved. Try again.")) }); }
  };
  const test = async () => {
    setState({ busy: "test", tone: "neutral", message: "" });
    try {
      const { receiptModel, reasoningLevel: _level, ...rest } = form;
      const result = await receiptAiApi.test(Object.fromEntries(Object.entries({ ...rest, model: receiptModel }).filter(([, value]) => value.trim())));
      setTestResult(result);
      const summary = summarizeReceiptAiTest(result, settings, form, x);
      setState({ busy: "", ...summary });
    } catch (error) {
      setTestResult(null);
      setState({ busy: "", tone: "danger", message: reasonOf(error, x("Không kiểm tra được kết nối.", "The connection could not be tested.")) });
    }
  };
  return <form onSubmit={(event) => { event.preventDefault(); void save(changes); }}>
    <AdminPanel title={x("Dịch vụ AI", "AI services")} meta={x("Máy chủ ưu tiên AI Gateway (gemini.amzpro.space) trước, sau đó mới dự phòng sang Groq và Cloudflare.", "The server prioritizes AI Gateway first, then falls back to Groq and Cloudflare.")}>
      {RECEIPT_AI_PROVIDERS.map((provider) => {
        const hint = settings[`${provider.secret}Masked`];
        const badge = receiptProviderBadge(provider, settings, health, testResult, form);
        return <fieldset key={provider.id} className="admin-editor-fields" disabled={Boolean(state.busy)}>
          <h3 className="admin-editor-heading">{provider.name} {badge && <AdminStatusBadge tone={badge === "working" ? "success" : badge === "down" ? "danger" : "neutral"}>{badge === "working" ? x("Đang hoạt động", "Working") : badge === "down" ? x("Không trả lời", "Not answering") : x("Chưa cấu hình", "Not set up")}</AdminStatusBadge>}</h3>
          <div className="admin-form-grid">
            <Field label={provider.secretLabel} help={hint ? <>{x("Đang dùng ", "In use: ")}<span className="admin-mono">{hint}</span> ({sourceOf(provider.secret)}). {x("Để trống là giữ nguyên.", "Leave empty to keep it.")}</> : x("Chưa có.", "None yet.")}>
              <input className="admin-search" type="password" autoComplete="new-password" value={form[provider.secret]} onChange={(event) => set(provider.secret, event.target.value)} /></Field>
            {provider.fields.map((field) => {
              const src = sourceOf(field.key);
              return <Field key={field.key} label={x(field.vi, field.en)} help={settings[field.key] && src ? src : x("Để trống là dùng mặc định.", "Empty uses the default.")}>
                <input className="admin-search" autoComplete="off" value={form[field.key]} onChange={(event) => set(field.key, event.target.value)} /></Field>;
            })}
          </div>
          {String(settings[`${provider.secret}Source`] ?? "").toLowerCase() === "dashboard" && <button type="button" className="admin-text-button admin-text-button-danger" onClick={() => setClearing(provider)}>{x("Xoá khoá đang lưu", "Remove the saved key")}</button>}
        </fieldset>;
      })}
      {state.message && <div aria-live="polite"><AdminState tone={state.tone} title={state.tone === "success" ? x("Kết nối tốt", "Connection works") : state.tone === "warning" ? x("Cần kiểm tra lại", "Needs checking") : x("Chưa được", "Did not work")}>{state.message}</AdminState></div>}
      <div className="admin-dialog-actions"><button type="button" className="admin-secondary-button" disabled={Boolean(state.busy)} onClick={() => void test()}>{state.busy === "test" ? x("Đang kiểm tra…", "Testing…") : x("Kiểm tra kết nối", "Test the connection")}</button>
        <button type="submit" className="admin-primary-button" disabled={!dirty || Boolean(state.busy)}>{state.busy === "save" ? x("Đang lưu…", "Saving…") : x("Lưu", "Save")}</button></div>
    </AdminPanel>
    <AdminDangerConfirmation open={Boolean(clearing)} title={x("Xoá khoá đang lưu?", "Remove the saved key?")} confirmLabel={x("Xoá khoá", "Remove")} onCancel={() => setClearing(null)} onConfirm={() => { const { secret } = clearing; setClearing(null); void save({ [secret]: "" }); }}
      description={clearing && <><strong>{clearing.name}</strong>. {x("Máy chủ quay về khoá đặt sẵn trên máy chủ, nếu có. Nếu không, dịch vụ này ngừng dùng.", "The server falls back to the key set on it, if any. Otherwise this service stops being used.")}</>} />
  </form>;
}

function Trial({ models, english, x }) {
  const [image, setImage] = useState(null);
  const [model, setModel] = useState("");
  const [state, setState] = useState({ busy: false, error: "", result: null, seconds: 0 });
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!image) { setPreview(""); return undefined; }
    const url = URL.createObjectURL(image); setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);
  const choose = (file) => {
    if (!file) return;
    const problem = receiptImageProblem(file);
    setImage(problem ? null : file);
    setState({ busy: false, result: null, seconds: 0, error: problem === "type" ? x("Chọn ảnh JPG, PNG, WEBP hoặc HEIC.", "Choose a JPG, PNG, WEBP or HEIC image.") : problem === "size" ? x("Ảnh tối đa 15 MB.", "The image may be at most 15 MB.") : "" });
  };
  const scan = async () => {
    const started = Date.now();
    setState({ busy: true, error: "", result: null, seconds: 0 });
    try { const result = await receiptAiApi.analyze(image, model); setState({ busy: false, error: "", result, seconds: (Date.now() - started) / 1000 }); }
    catch (error) { setState({ busy: false, result: null, seconds: 0, error: reasonOf(error, x("Không quét được ảnh này. Kiểm tra kết nối dịch vụ AI.", "This image could not be scanned. Check the AI services.")) }); }
  };
  const { result } = state;
  const totalMissing = isReceiptTotalMissing(result);
  const money = (value) => {
    if (value === null || value === undefined) return "—";
    try { return new Intl.NumberFormat(english ? "en-GB" : "vi-VN", { style: "currency", currency: result.currency || "VND" }).format(value); } catch { return `${value} ${result.currency ?? ""}`; }
  };
  const parsedTxDate = !result?.dateDefaulted && result?.transactionDate ? new Date(result.transactionDate) : null;
  const txDateText = !parsedTxDate || Number.isNaN(parsedTxDate.getTime())
    ? x("Không đọc được", "Not read")
    : new Intl.DateTimeFormat(english ? "en-GB" : "vi-VN", { dateStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(parsedTxDate);
  return <AdminPanel title={x("Quét thử", "Try a scan")} meta={x("Gửi ảnh qua đúng đường mà ứng dụng dùng. Kết quả không được lưu thành giao dịch.", "Sends an image the way the app does. Nothing is saved as a transaction.")}>
    <div className="admin-toolbar">
      <label className="admin-search-label"><span>{x("Ảnh hoá đơn", "Receipt image")}</span><input className="admin-search" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" disabled={state.busy} onChange={(event) => choose(event.target.files?.[0])} /></label>
      {models.length > 0 && <AdminSelectFilter label="Model" value={model} onChange={setModel} options={[["", x("Như ứng dụng đang dùng", "As the app uses")], ...models]} />}
      <button type="button" className="admin-primary-button" disabled={!image || state.busy} onClick={() => void scan()}><ScanText size={16} aria-hidden="true" />{state.busy ? x("Đang quét…", "Scanning…") : x("Quét", "Scan")}</button>
    </div>
    {state.error && <AdminState tone="danger" title={x("Chưa quét được", "Not scanned")}>{state.error}</AdminState>}
    {(preview || result) && <div className="admin-columns">
      {preview && <img src={preview} alt={x("Ảnh đang chọn", "Chosen image")} className="admin-image-preview" />}
      {result && <div aria-live="polite">
        <dl className="admin-facts">
          {[[x("Cửa hàng", "Shop"), result.merchant || "—"], [x("Tổng tiền", "Total"), totalMissing ? "—" : money(result.amount)], [x("Ngày", "Date"), txDateText],
            [x("Danh mục", "Category"), result.categoryInfo?.name || "—"], [x("Thuế", "Tax"), totalMissing ? "—" : money(result.taxAmount)], [x("Mã số thuế", "Tax code"), result.merchantTaxCode || "—"], [x("Số hoá đơn", "Invoice number"), result.documentNumber || "—"],
            [x("Độ chắc chắn", "Confidence"), `${Math.round((result.confidence ?? 0) * 100)}%`], [x("Thời gian quét", "Time taken"), x(`${state.seconds.toFixed(1)} giây`, `${state.seconds.toFixed(1)} s`)]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        {result.note && <AdminState tone={result.status === "REJECTED" ? "danger" : "neutral"} title={result.status === "REJECTED" ? x("Không nhận là hoá đơn", "Rejected") : x("Ghi chú", "Note")}>{result.note}</AdminState>}
        {result.warnings?.length > 0 && <AdminState tone="warning" title={x("Cần kiểm tra lại", "Needs checking")}>{result.warnings.map((code) => receiptWarning(code, english)).join(". ")}</AdminState>}
        {result.items?.length > 0 && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{x("Mặt hàng", "Item")}</th><th className="admin-number">{x("Số lượng", "Quantity")}</th><th className="admin-number">{x("Thành tiền", "Amount")}</th></tr></thead><tbody>
          {result.items.map((item, index) => <tr key={index}><td data-label={x("Mặt hàng", "Item")}>{item.description}</td><td data-label={x("Số lượng", "Quantity")} className="admin-number">{item.quantity}</td><td data-label={x("Thành tiền", "Amount")} className="admin-number">{money(item.lineTotal)}</td></tr>)}</tbody></table></div>}
      </div>}
    </div>}
  </AdminPanel>;
}

/** The AI that reads receipts for the app: which services it may use, whether they answer, and a trial scan. */
export default function AdminReceiptAiPage() {
  const { x, english } = useAdminText();
  const { actorId, canRead } = useAdminAccess();
  const enabled = canRead("admin.ai.settings");
  const client = useQueryClient();
  const key = (name) => adminQueryKey(actorId ?? "anonymous", name);
  const on = Boolean(actorId && enabled);
  const settings = useQuery({ queryKey: key("receipt-ai-settings"), queryFn: ({ signal }) => receiptAiApi.settings({ signal }), enabled: on, refetchOnWindowFocus: false });
  const health = useQuery({ queryKey: key("receipt-ai-health"), queryFn: ({ signal }) => receiptAiApi.health({ signal }), enabled: on, refetchOnWindowFocus: false });
  const models = useQuery({ queryKey: key("receipt-ai-models"), queryFn: ({ signal }) => receiptAiApi.models({ signal }), enabled: on, refetchOnWindowFocus: false });
  const [saves, setSaves] = useState(0);
  const saved = async (next) => {
    client.setQueryData(key("receipt-ai-settings"), next);
    setSaves((count) => count + 1);
    await Promise.all(["receipt-ai-health", "receipt-ai-models"].map((name) => client.invalidateQueries({ queryKey: key(name) })));
  };
  const modelList = (models.data?.models ?? []).map((model) => { const id = model.id ?? String(model.name ?? "").replace(/^models\//, ""); return [id, model.displayName ?? id]; }).filter(([id]) => id);
  return <div className="admin-content">
    <AdminPageHeader title={x("AI quét hoá đơn", "Receipt scanning AI")} description={x("Dịch vụ AI đọc ảnh hoá đơn cho ứng dụng. Khoá đã lưu không bao giờ hiện lại đầy đủ.", "The AI services that read receipt images for the app. A saved key is never shown in full again.")} />
    {!enabled ? <AdminNoAccess /> : <>
      {saves > 0 && <AdminState tone="success" title={x("Đã lưu", "Saved")}>{x("Ứng dụng dùng cấu hình mới ngay.", "The app uses the new settings at once.")}</AdminState>}
      {settings.data ? <Connections settings={settings.data} health={health.data} onSaved={saved} x={x} /> : <AdminPanel><AdminListState query={settings} /></AdminPanel>}
      <Trial models={modelList} english={english} x={x} />
    </>}
  </div>;
}
