import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarClock, CircleCheck, ImagePlus, LoaderCircle, Megaphone, Play, Plus } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { createAdminAdvertiseApi, deleteAdminAdvertiseApi, getAdminAdvertiseListApi, getAdminAdvertiseStatisticApi, setAdvertiseStatusApi, updateAdminAdvertiseApi } from "../services/admin";
import { uploadAdvertiseImageApi } from "../services/advertise";
import AdminNoAccess from "./AdminNoAccess";
import { AdminCommandResult, AdminListState, AdminMetrics, AdminModal, AdminPagination, AdminPanel, AdminReasonDialog, AdminSearchBox, AdminSelectFilter, AdminStatusBadge } from "./AdminPrimitives";
import { AdminPageHeader, AdminState } from "./AdminState";
import { adminLabel, adminTone } from "./adminLabels";
import { isValidAdvertiseImageUrl, isValidAdvertiseRedirectUrl } from "./advertiseForm";
import { adminQueryKey, parseAdminLimit } from "./adminQueryClient";
import { fromVietnamInput, toVietnamInput } from "./billingAdmin";
import { useAdminAccess } from "./useAdminAccess";
import { useAdminCommand } from "./useAdminCommand";
import { totalPagesOf, useAdminText, writeFilters } from "./useAdminText";

const apiDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value ?? "") ? value.split("-").reverse().join("/") : undefined;
const languageOf = (value) => { const code = (value || "vi-VN").trim().toLowerCase(); return code === "all" ? "all" : code.startsWith("en") ? "en-US" : "vi-VN"; };
const placementOf = (value) => { const code = String(value ?? "").trim().toLowerCase(); return code === "webpopup" || code === "web_popup" || code === "web-popup" || code === "popup" ? "WebPopup" : "AppSlide"; };

export default function AdminAdvertisingPage() {
  const { x, locale, number, dateTime } = useAdminText();
  const { actorId, canRead, can } = useAdminAccess();
  const enabled = canRead("admin.advertising.read");
  const mayStatus = can("admin.advertising.mutate", "change-status");
  const mayEdit = can("admin.advertising.crud");
  const [params, setParams] = useSearchParams();
  const set = (changes) => writeFilters(setParams, changes);
  const start = params.get("start") ?? ""; const end = params.get("end") ?? "";
  const wrongRange = Boolean(start && end && start > end);
  const page = /^[1-9]\d{0,4}$/.test(params.get("page") ?? "") ? Number(params.get("page")) : 1;
  // The server filters by date only when it gets both days.
  const filters = { Search: params.get("keyword") ?? "", Status: params.get("status") || undefined, Locale: params.get("locale") || undefined, Placement: params.get("placement") || undefined, StartDate: start && end ? apiDay(start) : undefined, EndDate: start && end ? apiDay(end) : undefined,
    SortBy: params.get("sort") === "ClickCount" ? "ClickCount" : "CreatedTime", IsDescending: true, PageIndex: page, PageSize: parseAdminLimit(params.get("size"), 20) };
  const on = Boolean(actorId && enabled);
  const list = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "advertising", filters), queryFn: ({ signal }) => getAdminAdvertiseListApi(filters, { signal }), enabled: on && !wrongRange });
  const stats = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "advertising-statistics"), queryFn: ({ signal }) => getAdminAdvertiseStatisticApi({ signal }), enabled: on, staleTime: 60_000 });
  const command = useAdminCommand(actorId);
  const [editor, setEditor] = useState(null);
  const [error, setError] = useState("");
  const [upload, setUpload] = useState({ busy: false, error: "" });
  const [switching, setSwitching] = useState(null);
  const [removing, setRemoving] = useState(null);
  const file = useRef(null);
  const adverts = list.data?.items ?? [];
  const locked = command.busy || command.blocked;
  const failed = command.state.status === "error" ? command.state.message : "";
  const languages = { "vi-VN": "Tiếng Việt", "en-US": "English", all: x("Mọi ngôn ngữ", "All languages") };
  const placements = { AppSlide: x("Slide trang chủ App", "App home slide"), WebPopup: x("Popup trang chủ Web", "Web home popup") };
  const change = (changes) => setEditor((value) => value && ({ ...value, form: { ...value.form, ...changes } }));

  const open = (advert, defaultPlacement = null) => {
    command.reset(); setError(""); setUpload({ busy: false, error: "" });
    const initialPlacement = advert ? placementOf(advert.placement) : placementOf(defaultPlacement || params.get("placement"));
    setEditor({ advert, form: { Title: advert?.title ?? "", Description: advert?.description ?? "", ImageUrl: advert?.imageUrl ?? "", RedirectUrl: advert?.redirectUrl ?? "", Locale: languageOf(advert?.locale), Placement: initialPlacement, StartDate: toVietnamInput(advert?.startDate), EndDate: toVietnamInput(advert?.endDate), Reason: "" } });
  };
  const choose = async (picked) => {
    if (!picked) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(picked.type)) { setUpload({ busy: false, error: x("Chọn ảnh PNG, JPG, WEBP hoặc GIF.", "Choose a PNG, JPG, WEBP or GIF image.") }); return; }
    if (picked.size > 5 * 1024 * 1024) { setUpload({ busy: false, error: x("Ảnh tối đa 5 MB.", "The image may be at most 5 MB.") }); return; }
    setUpload({ busy: true, error: "" });
    try {
      const answer = await uploadAdvertiseImageApi(picked);
      const url = typeof answer === "string" ? answer : answer?.imageUrl;
      if (!url?.startsWith("https://")) throw new Error("no address");
      change({ ImageUrl: url }); setUpload({ busy: false, error: "" });
    } catch { setUpload({ busy: false, error: x("Không tải ảnh lên được. Hãy thử lại.", "The image could not be uploaded. Try again.") }); }
  };
  const save = async () => {
    const { advert, form } = editor;
    let StartDate; let EndDate;
    try { StartDate = fromVietnamInput(form.StartDate, advert?.startDate); EndDate = fromVietnamInput(form.EndDate, advert?.endDate); } catch { StartDate = null; }
    if (!StartDate || !EndDate || Date.parse(EndDate) <= Date.parse(StartDate)) { setError(x("Thời gian kết thúc phải sau thời gian bắt đầu.", "The end must be after the start.")); return; }
    if (!isValidAdvertiseImageUrl(form.ImageUrl)) { setError(x("Cần địa chỉ ảnh quảng cáo hợp lệ bắt đầu bằng https:// (tối đa 255 ký tự).", "A valid https:// banner image address is needed (at most 255 characters).")); return; }
    const normalizedPlacement = placementOf(form.Placement);
    const isWebPopup = normalizedPlacement === "WebPopup";
    if (!isValidAdvertiseRedirectUrl(form.RedirectUrl, normalizedPlacement)) {
      setError(isWebPopup
        ? x("Popup trang chủ Web cần liên kết hợp lệ bắt đầu bằng https:// (tối đa 255 ký tự).", "A Web homepage popup requires a valid https:// link (at most 255 characters).")
        : x("Liên kết phải là địa chỉ web hợp lệ (https://...) hoặc màn ứng dụng dạng app://ten-man (tối đa 255 ký tự).", "The link must be a valid web address (https://...) or an app route like app://screen-name (at most 255 characters)."));
      return;
    }
    setError("");
    const payload = { Title: form.Title.trim(), Description: form.Description.trim(), ImageUrl: form.ImageUrl.trim(), RedirectUrl: form.RedirectUrl.trim(), Locale: form.Locale, Placement: placementOf(form.Placement), StartDate: new Date(StartDate).toISOString(), EndDate: new Date(EndDate).toISOString(), ...(advert ? { Reason: form.Reason.trim() } : {}) };
    if (await command.run(advert ? { action: "ADVERTISE_UPDATE", targetId: advert.id, version: advert.version, send: (c) => updateAdminAdvertiseApi(advert.id, payload, c) }
      : { action: "ADVERTISE_CREATE", version: "0", send: (c) => createAdminAdvertiseApi(payload, c) })) setEditor(null);
  };
  const flip = async () => {
    const { advert, isActive, reason } = switching;
    if (await command.run({ action: "ADVERTISE_SET_STATUS", targetId: advert.id, version: advert.version, send: (c) => setAdvertiseStatusApi(advert.id, { isActive, reason: reason.trim() }, c) })) setSwitching(null);
  };
  const remove = async () => {
    const { advert, reason } = removing;
    if (await command.run({ action: "ADVERTISE_DELETE", targetId: advert.id, version: advert.version, send: (c) => deleteAdminAdvertiseApi(advert.id, { Reason: reason.trim() }, c) })) setRemoving(null);
  };
  const nameOf = (advert) => advert.title || advert.redirectUrl || "—";

  return <div className="admin-content">
    <AdminPageHeader title={x("Quảng cáo", "Campaigns")} description={x("Quản lý ảnh slide trên ứng dụng di động và popup nổi trên trang chủ Website theo thời gian và ngôn ngữ bạn chọn.", "Manage home slides in the mobile app and homepage popups on the website, for the time and language you choose.")}
      actions={enabled && mayEdit && <div className="admin-row-actions"><button type="button" className="admin-secondary-button" disabled={locked} onClick={() => open(null, "WebPopup")}><Plus size={16} aria-hidden="true" />{x("Tạo Popup Web", "New Web popup")}</button><button type="button" className="admin-primary-button" disabled={locked} onClick={() => open(null, "AppSlide")}><Plus size={16} aria-hidden="true" />{x("Tạo Slide App", "New App slide")}</button></div>} />
    {!enabled ? <AdminNoAccess /> : <>
      {!editor && !switching && !removing && <AdminCommandResult state={command.state} />}
      {stats.data && <AdminMetrics items={[{ label: x("Tổng quảng cáo", "All campaigns"), icon: Megaphone, value: number(stats.data.totalAdvertises) }, { label: x("Đang chạy", "Running"), icon: Play, value: number(stats.data.activeAdvertises) },
        { label: x("Chưa bắt đầu", "Not started"), icon: CalendarClock, value: number(stats.data.notStartedAdvertises) }, { label: x("Đã kết thúc", "Finished"), icon: CircleCheck, value: number(stats.data.completedAdvertises) }]} />}
      <AdminPanel>
        <div className="admin-toolbar">
          <AdminSearchBox label={x("Tìm quảng cáo", "Find a campaign")} value={filters.Search} onChange={(keyword) => set({ keyword, page: "" })} placeholder={x("Tiêu đề hoặc mô tả", "Title or description")} />
          <AdminSelectFilter label={x("Loại hiển thị", "Placement")} value={params.get("placement") ?? ""} onChange={(placement) => set({ placement, page: "" })} options={[["", x("Tất cả", "All")], ...Object.entries(placements)]} />
          <AdminSelectFilter label={x("Trạng thái", "Status")} value={params.get("status") ?? ""} onChange={(status) => set({ status, page: "" })} options={[["", x("Tất cả", "All")], ...["NotStarted", "Active", "Stopped", "Completed"].map((code) => [code, adminLabel("campaign", code, locale)])]} />
          <AdminSelectFilter label={x("Ngôn ngữ", "Language")} value={params.get("locale") ?? ""} onChange={(value) => set({ locale: value, page: "" })} options={[["", x("Tất cả", "All")], ...Object.entries(languages)]} />
          <label className="admin-search-label"><span>{x("Từ ngày", "From")}</span><input className="admin-search" type="date" value={start} onChange={(event) => set({ start: event.target.value, page: "" })} /></label>
          <label className="admin-search-label"><span>{x("Đến ngày", "To")}</span><input className="admin-search" type="date" value={end} onChange={(event) => set({ end: event.target.value, page: "" })} /></label>
          <AdminSelectFilter label={x("Sắp xếp", "Sort")} value={filters.SortBy} onChange={(sort) => set({ sort: sort === "ClickCount" ? sort : "", page: "" })} options={[["CreatedTime", x("Mới nhất", "Newest")], ["ClickCount", x("Nhiều lượt bấm nhất", "Most clicks")]]} />
        </div>
        {wrongRange ? <AdminState tone="warning" title={x("Ngày đầu phải trước ngày cuối", "The first day must not be after the last")} /> : <>
          {Boolean(start) !== Boolean(end) && <AdminState title={x("Chọn đủ hai ngày để lọc theo thời gian", "Choose both days to filter by time")} />}
          <AdminListState query={list} count={adverts.length} emptyTitle={x("Không có quảng cáo nào", "No campaigns")} emptyHelp={filters.Search || filters.Status || filters.Locale || filters.Placement || filters.StartDate ? x("Thử đổi bộ lọc.", "Try other filters.") : undefined} />
          {adverts.length > 0 && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{x("Quảng cáo", "Campaign")}</th><th>{x("Vị trí", "Placement")}</th><th>{x("Trạng thái", "Status")}</th><th>{x("Thời gian chạy", "Runs")}</th><th>{x("Ngôn ngữ", "Language")}</th><th className="admin-number">{x("Lượt bấm", "Clicks")}</th><th className="admin-actions">{x("Thao tác", "Actions")}</th></tr></thead><tbody>
            {adverts.map((advert) => { const placementCode = placementOf(advert.placement); const statusCode = String(advert.status ?? "").toUpperCase(); const isActive = statusCode === "ACTIVE"; const isCompleted = statusCode === "COMPLETED"; return <tr key={advert.id}><td data-label={x("Quảng cáo", "Campaign")}><div className="admin-campaign-cell">{advert.imageUrl && <img src={advert.imageUrl} alt="" className={`admin-campaign-thumb${placementCode === "WebPopup" ? " admin-campaign-thumb-popup" : ""}`} />}<div><strong>{advert.title || x("Không có tiêu đề", "Untitled")}</strong><span className="admin-freshness">{advert.redirectUrl || "—"}</span></div></div></td>
              <td data-label={x("Vị trí", "Placement")}><AdminStatusBadge tone={adminTone("placement", placementCode)}>{adminLabel("placement", placementCode, locale)}</AdminStatusBadge></td>
              <td data-label={x("Trạng thái", "Status")}><AdminStatusBadge tone={adminTone("campaign", advert.status)}>{adminLabel("campaign", advert.status, locale)}</AdminStatusBadge></td>
              <td data-label={x("Thời gian", "Runs")}><span>{dateTime(advert.startDate)}</span><span className="admin-freshness">{x("đến ", "to ")}{dateTime(advert.endDate)}</span></td><td data-label={x("Ngôn ngữ", "Language")}>{languages[languageOf(advert.locale)]}</td><td data-label={x("Lượt bấm", "Clicks")} className="admin-number">{number(advert.clickCount ?? 0)}</td>
              <td className="admin-actions"><div className="admin-row-actions">
                {mayStatus && !isCompleted && <button type="button" className="admin-text-button" disabled={locked} onClick={() => { command.reset(); setSwitching({ advert, isActive: !isActive, reason: "" }); }}>{isActive ? x("Dừng", "Stop") : x("Chạy", "Start")}</button>}
                {mayEdit && <button type="button" className="admin-text-button" disabled={locked} onClick={() => open(advert)}>{x("Sửa", "Edit")}</button>}
                {mayEdit && <button type="button" className="admin-text-button admin-text-button-danger" disabled={locked} onClick={() => { command.reset(); setRemoving({ advert, reason: "" }); }}>{x("Xoá", "Delete")}</button>}
              </div></td></tr>; })}
          </tbody></table></div>}
          {totalPagesOf(list.data, filters.PageSize) > 1 && <AdminPagination page={page} totalPages={totalPagesOf(list.data, filters.PageSize)} onFirst={() => set({ page: "" })} onPrevious={() => set({ page: page - 1 })} onNext={() => set({ page: page + 1 })} />}
        </>}
      </AdminPanel>
    </>}
    {editor && <AdminModal open busy={command.busy || upload.busy} onClose={() => setEditor(null)} className="admin-command-dialog" labelledBy="admin-advertise-editor-title"><form onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <div className="admin-command-heading"><h2 id="admin-advertise-editor-title">{editor.advert ? x("Sửa quảng cáo", "Edit campaign") : x("Tạo quảng cáo", "New campaign")}</h2></div>
      <fieldset className="admin-editor-fields" disabled={command.busy}><div className="admin-form-grid">
        <div className="admin-image-field"><span className="admin-image-field-label">{x("Ảnh quảng cáo", "Banner image")}</span>
          <input ref={file} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(event) => { const picked = event.target.files?.[0]; event.target.value = ""; void choose(picked); }} />
          <div className="admin-image-dropzone" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); void choose(event.dataTransfer?.files?.[0]); }}>
            {editor.form.ImageUrl.startsWith("https://") ? <div className="admin-image-preview-wrap"><img src={editor.form.ImageUrl} alt={x("Ảnh đang chọn", "Chosen image")} className="admin-image-preview" /><div className="admin-image-actions"><button type="button" className="admin-text-button" disabled={upload.busy} onClick={() => file.current?.click()}>{upload.busy ? x("Đang tải lên…", "Uploading…") : x("Đổi ảnh", "Replace")}</button></div></div>
              : <button type="button" className="admin-image-picker-trigger" disabled={upload.busy} onClick={() => file.current?.click()}>{upload.busy ? <LoaderCircle size={22} className="admin-spin" aria-hidden="true" /> : <ImagePlus size={22} aria-hidden="true" />}<strong>{upload.busy ? x("Đang tải lên…", "Uploading…") : x("Chọn ảnh từ máy", "Choose an image")}</strong><span>{x("hoặc kéo thả vào đây. PNG, JPG, WEBP, GIF, tối đa 5 MB", "or drop it here. PNG, JPG, WEBP, GIF, up to 5 MB")}</span></button>}
          </div>
          {upload.error && <p className="admin-image-status" data-status="error" role="alert">{upload.error}</p>}
          <label className="admin-search-label"><span>{x("hoặc dán địa chỉ ảnh (https)", "or paste an image address (https)")}</span><input className="admin-search" type="url" maxLength={255} value={editor.form.ImageUrl} onChange={(event) => change({ ImageUrl: event.target.value })} /></label>
        </div>
        <AdminSelectFilter label={x("Loại hiển thị", "Placement")} value={editor.form.Placement} onChange={(Placement) => change({ Placement })} options={Object.entries(placements)} />
        <AdminSelectFilter label={x("Hiện cho người dùng", "Shown to people using")} value={editor.form.Locale} onChange={(Locale) => change({ Locale })} options={Object.entries(languages)} />
        <label className="admin-search-label admin-form-wide"><span>{x("Tiêu đề (không bắt buộc)", "Title (optional)")}</span><input className="admin-search" maxLength={255} value={editor.form.Title} onChange={(event) => change({ Title: event.target.value })} /></label>
        <label className="admin-search-label admin-form-wide"><span>{x("Mở khi bấm vào", "Opens when tapped")}</span><input className="admin-search" maxLength={255} required value={editor.form.RedirectUrl} onChange={(event) => change({ RedirectUrl: event.target.value })} /><small className="admin-editor-help">{placementOf(editor.form.Placement) === "WebPopup" ? x("Popup hiện giữa màn hình trang chủ Web (nhập liên kết https://...). Sau khi khách đóng 1 lần, popup sẽ tự ẩn trong suốt ngày hôm đó.", "Shown as a centered popup on the Web homepage (enter an https://... link). Once closed by a visitor, it stays hidden for the rest of that day.") : x("Trang web https:// hoặc một màn trong ứng dụng, ví dụ app://camera, app://group-fund, app://premium.", "An https:// page or a screen of the app, for example app://camera, app://group-fund, app://premium.")}</small></label>
        <label className="admin-search-label"><span>{x("Bắt đầu (giờ Việt Nam)", "Starts (Vietnam time)")}</span><input className="admin-search" type="datetime-local" required value={editor.form.StartDate} onChange={(event) => change({ StartDate: event.target.value })} /></label>
        <label className="admin-search-label"><span>{x("Kết thúc (giờ Việt Nam)", "Ends (Vietnam time)")}</span><input className="admin-search" type="datetime-local" required value={editor.form.EndDate} onChange={(event) => change({ EndDate: event.target.value })} /></label>
        <label className="admin-search-label admin-form-wide"><span>{x("Mô tả (không bắt buộc)", "Description (optional)")}</span><textarea className="admin-search" rows={2} maxLength={1000} value={editor.form.Description} onChange={(event) => change({ Description: event.target.value })} /></label>
        {editor.advert && <label className="admin-search-label admin-form-wide"><span>{x("Lý do sửa", "Reason")}</span><input className="admin-search" maxLength={500} required value={editor.form.Reason} onChange={(event) => change({ Reason: event.target.value })} /></label>}
      </div></fieldset>
      {(error || failed) && <AdminState tone="danger" title={x("Chưa lưu được", "Not saved")}>{error || failed}</AdminState>}
      <div className="admin-dialog-actions"><button type="button" className="admin-secondary-button" disabled={command.busy || upload.busy} onClick={() => setEditor(null)}>{x("Huỷ", "Cancel")}</button><button type="submit" className="admin-primary-button" disabled={locked || upload.busy}>{command.busy ? x("Đang lưu…", "Saving…") : x("Lưu quảng cáo", "Save campaign")}</button></div>
    </form></AdminModal>}
    {switching && <AdminReasonDialog title={switching.isActive ? x("Chạy quảng cáo này?", "Start this campaign?") : x("Dừng quảng cáo này?", "Stop this campaign?")} busy={command.busy} error={failed} value={switching.reason} onChange={(reason) => setSwitching((value) => ({ ...value, reason }))}
      confirmLabel={switching.isActive ? x("Chạy", "Start") : x("Dừng", "Stop")} onCancel={() => setSwitching(null)} onConfirm={() => void flip()}><strong>{nameOf(switching.advert)}</strong>. {switching.isActive ? x("Quảng cáo hiện trong ứng dụng theo thời gian đã đặt.", "It shows in the app for its set time.") : x("Quảng cáo không còn hiện trong ứng dụng.", "It no longer shows in the app.")}</AdminReasonDialog>}
    {removing && <AdminReasonDialog danger title={x("Xoá quảng cáo này?", "Delete this campaign?")} busy={command.busy} error={failed} value={removing.reason} onChange={(reason) => setRemoving((value) => ({ ...value, reason }))} confirmLabel={x("Xoá", "Delete")} onCancel={() => setRemoving(null)} onConfirm={() => void remove()}><strong>{nameOf(removing.advert)}</strong></AdminReasonDialog>}
  </div>;
}
