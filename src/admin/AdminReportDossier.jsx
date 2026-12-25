import { useEffect, useRef, useState } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { RefreshCw, X } from "lucide-react";
import { getAdminReportContentApi, getAdminReportDetailApi, replyAdminReportApi } from "../services/admin";
import { AdminCommandResult, AdminDangerConfirmation, AdminListState, AdminPanel, AdminSelectFilter, AdminStatusBadge } from "./AdminPrimitives";
import { AdminState } from "./AdminState";
import { adminLabel, adminTone } from "./adminLabels";
import { adminQueryKey } from "./adminQueryClient";
import { ADMIN_REPORT_PAGE_SIZE, inspectAdminReportContent, verifyAdminReportContentPage } from "./adminReportContent";
import { useAdminCommand } from "./useAdminCommand";
import { useAdminText } from "./useAdminText";

/** One report: what was written, in parts bound to one version, and the answer. It can be answered only once read to the end. */
export default function AdminReportDossier({ actorId, reportId, mayReply, onClose }) {
  const { x, locale, dateTime } = useAdminText();
  const panel = useRef(null);
  const command = useAdminCommand(actorId);
  const [answer, setAnswer] = useState({ text: "", status: "APPROVED" });
  const [confirming, setConfirming] = useState(false);
  const detail = useQuery({ queryKey: adminQueryKey(actorId, "report-detail", { reportId }), queryFn: ({ signal }) => getAdminReportDetailApi(reportId, { signal }), enabled: Boolean(actorId) });
  const report = detail.data?.report;
  const content = useInfiniteQuery({
    queryKey: adminQueryKey(actorId, "report-content", { reportId, version: report?.version, contentLength: detail.data?.contentLength }),
    queryFn: async ({ pageParam, signal }) => verifyAdminReportContentPage(
      await getAdminReportContentApi(reportId, { Offset: pageParam, Limit: ADMIN_REPORT_PAGE_SIZE, ExpectedVersion: report.version }, { signal }),
      reportId, report.version, detail.data.contentLength, pageParam),
    enabled: Boolean(report?.version), initialPageParam: 0,
    getNextPageParam: (last) => last.nextOffset ?? undefined,
    refetchOnWindowFocus: false, refetchOnReconnect: false, retry: false,
  });
  let inspected = { content: "", complete: false }; let invalid = false;
  if (content.data) {
    try { inspected = inspectAdminReportContent(content.data.pages, reportId, report?.version, detail.data?.contentLength); }
    catch { invalid = true; }
  }
  const reload = async () => {
    const fresh = await detail.refetch();
    // A new version starts its own content query; an unchanged report must also read its failed parts again.
    if (!fresh.isError && fresh.data?.report?.version === report?.version && fresh.data?.contentLength === detail.data?.contentLength) await content.refetch();
  };
  useEffect(() => {
    const previous = document.activeElement;
    panel.current?.focus(); panel.current?.scrollIntoView({ block: "nearest" });
    return () => { if (previous instanceof HTMLElement && previous.isConnected) previous.focus(); };
  }, []);
  const send = async () => {
    setConfirming(false);
    await command.run({ action: "REPORT_REPLY", targetId: report.id, version: report.version, done: x("Đã gửi trả lời cho người báo cáo.", "The answer was sent."), send: (c) => replyAdminReportApi(report.id, { replyContent: answer.text.trim(), status: answer.status }, c) });
  };
  const canAnswer = mayReply && report?.status === "PENDING";
  return <section ref={panel} tabIndex={-1} style={{ outline: "none", scrollMarginTop: "5rem" }} aria-label={x("Chi tiết báo cáo", "Report")}>
    <AdminPanel title={report?.title || x("Chi tiết báo cáo", "Report")} meta={report ? `${report.reporterName || "—"} · ${report.reportTypeName || "—"} · ${dateTime(report.createdAt)}` : undefined}
      actions={<>{report && <AdminStatusBadge tone={adminTone("report", report.status)}>{adminLabel("report", report.status, locale)}</AdminStatusBadge>}
        <button type="button" className="admin-icon-button" onClick={() => void reload()} disabled={detail.isFetching || content.isFetching} aria-label={x("Tải lại", "Reload")} title={x("Tải lại", "Reload")}><RefreshCw size={16} /></button>
        <button type="button" className="admin-icon-button" onClick={onClose} disabled={command.busy} aria-label={x("Đóng", "Close")} title={x("Đóng", "Close")}><X size={16} /></button></>}>
      <AdminListState query={detail} />
      {report && <>
        {content.isPending && <p className="admin-editor-help">{x("Đang tải nội dung…", "Loading the text…")}</p>}
        {content.data && !invalid && !content.isError && <p className="admin-report-content">{inspected.content || x("Báo cáo không có nội dung.", "The report has no text.")}</p>}
        {(content.isError || invalid) && <AdminState tone="danger" title={x("Chưa đọc hết nội dung", "The text is incomplete")}>{x("Báo cáo có thể vừa thay đổi. Bấm Tải lại để đọc bản mới nhất.", "The report may have just changed. Press Reload to read the latest.")}</AdminState>}
        {content.hasNextPage && !content.isError && !invalid && <button className="admin-secondary-button" type="button" onClick={() => void content.fetchNextPage()} disabled={content.isFetchingNextPage}>{content.isFetchingNextPage ? x("Đang tải…", "Loading…") : x("Đọc tiếp", "Read on")}</button>}
        {report.hasAttachment && <p className="admin-editor-help">{x("Báo cáo có tệp đính kèm. Trang này chưa xem được tệp.", "The report has an attachment, which cannot be opened here yet.")}</p>}
        {detail.data.reply && <><h3 className="admin-editor-heading">{x("Đã trả lời", "Answered")} {detail.data.replyAt ? dateTime(detail.data.replyAt) : ""}</h3><p className="admin-report-content">{detail.data.reply}</p></>}
        <AdminCommandResult state={command.state} />
        {canAnswer && <form onSubmit={(event) => { event.preventDefault(); command.reset(); setConfirming(true); }}>
          <h3 className="admin-editor-heading">{x("Trả lời", "Answer")}</h3>
          <fieldset className="admin-editor-fields" disabled={command.busy || command.blocked}><div className="admin-form-grid">
            <AdminSelectFilter label={x("Kết quả", "Result")} value={answer.status} onChange={(status) => setAnswer((value) => ({ ...value, status }))} options={["APPROVED", "REJECTED"].map((code) => [code, adminLabel("report", code, locale)])} />
            <label className="admin-search-label admin-form-wide"><span>{x("Nội dung gửi cho người báo cáo", "Message to the person")}</span><textarea className="admin-search" rows={4} maxLength={500} required value={answer.text} onChange={(event) => setAnswer((value) => ({ ...value, text: event.target.value }))} /></label>
          </div>
          <div className="admin-dialog-actions"><button className="admin-primary-button" type="submit" disabled={!answer.text.trim() || !inspected.complete || invalid || content.isError}>{command.busy ? x("Đang gửi…", "Sending…") : x("Gửi trả lời", "Send answer")}</button></div></fieldset>
          {!inspected.complete && content.data && <p className="admin-editor-help">{x("Đọc hết nội dung báo cáo trước khi trả lời.", "Read the report to the end before answering.")}</p>}
        </form>}
      </>}
    </AdminPanel>
    <AdminDangerConfirmation open={confirming} title={x("Gửi trả lời này?", "Send this answer?")} confirmLabel={x("Gửi trả lời", "Send answer")} onCancel={() => setConfirming(false)} onConfirm={() => void send()}
      description={<><p>{x("Kết quả: ", "Result: ")}<strong>{adminLabel("report", answer.status, locale)}</strong>. {x("Gửi xong không sửa được.", "It cannot be edited afterwards.")}</p><p className="admin-report-content">{answer.text}</p></>} />
  </section>;
}
