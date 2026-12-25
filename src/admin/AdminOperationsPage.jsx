import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, Clock, Globe } from "lucide-react";
import { getAdminMaintenanceApi, getAdminOperationsReadinessApi, setAdminMaintenanceApi } from "../services/admin";
import AdminNoAccess from "./AdminNoAccess";
import { AdminCommandResult, AdminListState, AdminMetrics, AdminPanel, AdminReasonDialog, AdminStatusBadge } from "./AdminPrimitives";
import { AdminPageHeader, AdminState } from "./AdminState";
import { adminQueryKey } from "./adminQueryClient";
import { useAdminAccess } from "./useAdminAccess";
import { useAdminCommand } from "./useAdminCommand";
import { useAdminText } from "./useAdminText";

export default function AdminOperationsPage() {
  const { x, dateTime } = useAdminText();
  const { actorId, canRead, can } = useAdminAccess();
  const enabled = canRead("admin.operations.read");
  const seesMaintenance = canRead("admin.operations.maintenance.read");
  const health = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "operations-readiness"), queryFn: ({ signal }) => getAdminOperationsReadinessApi({ signal }), enabled: Boolean(actorId && enabled), refetchInterval: 60_000 });
  const maintenance = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "maintenance"), queryFn: ({ signal }) => getAdminMaintenanceApi({ signal }), enabled: Boolean(actorId && seesMaintenance) });
  const command = useAdminCommand(actorId);
  const [pending, setPending] = useState(null);
  const ready = health.data?.status === "READY";
  const down = maintenance.data?.enabled;
  const save = async () => {
    const { turnOn, version, reason } = pending;
    if (await command.run({ action: "SYSTEM_CONFIG_UPDATE", version, send: (c) => setAdminMaintenanceApi({ Enabled: turnOn, ExpectedLastUpdatedAt: version, Reason: reason.trim() }, c) })) setPending(null);
  };
  return <div className="admin-content">
    <AdminPageHeader title={x("Vận hành", "Operations")} description={x("Tình trạng máy chủ và chế độ bảo trì. Trang tự kiểm tra lại mỗi phút.", "Server health and maintenance mode. The page checks again every minute.")} />
    {!enabled ? <AdminNoAccess /> : <>
      {!pending && <AdminCommandResult state={command.state} />}
      {health.data ? <AdminMetrics items={[
        { label: x("Máy chủ", "Server"), icon: Activity, value: <AdminStatusBadge tone={ready ? "success" : "danger"}>{ready ? x("Hoạt động bình thường", "Healthy") : x("Đang có sự cố", "Something is wrong")}</AdminStatusBadge> },
        ...(maintenance.data ? [{ label: x("Ứng dụng", "App"), icon: Globe, value: <AdminStatusBadge tone={down ? "warning" : "success"}>{down ? x("Đang bảo trì", "In maintenance") : x("Đang mở cho người dùng", "Open to everyone")}</AdminStatusBadge> }] : []),
        { label: x("Kiểm tra lúc", "Checked"), icon: Clock, value: dateTime(health.data.checkedAt) }]} /> : <AdminPanel><AdminListState query={health} /></AdminPanel>}
      {health.data && !ready && <AdminState tone="danger" title={x("Máy chủ báo chưa sẵn sàng", "The server reports it is not ready")}>{x("Cơ sở dữ liệu hoặc hàng đợi công việc đang lỗi. Kiểm tra nhật ký máy chủ.", "The database or the job queue is failing. Check the server log.")}</AdminState>}
      {seesMaintenance && <AdminPanel title={x("Chế độ bảo trì", "Maintenance mode")} meta={maintenance.data?.lastUpdatedAt ? x("Đổi lần cuối ", "Last changed ") + dateTime(maintenance.data.lastUpdatedAt) : undefined}
        actions={maintenance.data && can("admin.operations.maintenance", "set") && <button type="button" className={down ? "admin-primary-button" : "admin-danger-button"} disabled={command.busy || command.blocked} onClick={() => { command.reset(); setPending({ turnOn: !down, version: maintenance.data.lastUpdatedAt, reason: "" }); }}>{down ? x("Mở lại ứng dụng", "Reopen the app") : x("Bật bảo trì", "Start maintenance")}</button>}>
        <AdminListState query={maintenance} />
        {maintenance.data && <p className="admin-editor-help">{x("Khi bảo trì, người dùng nhận thông báo tạm dừng và không thao tác được. Quản trị viên vẫn vào được.", "During maintenance people see a pause notice and cannot do anything. Administrators still get in.")} {!can("admin.operations.maintenance", "set") && x("Máy chủ chưa mở việc bật hoặc tắt bảo trì từ trang này.", "The server does not yet allow switching it from this page.")}</p>}
      </AdminPanel>}
    </>}
    {pending && <AdminReasonDialog danger={pending.turnOn} title={pending.turnOn ? x("Bật bảo trì?", "Start maintenance?") : x("Mở lại ứng dụng?", "Reopen the app?")} busy={command.busy} error={command.state.status === "error" ? command.state.message : ""} value={pending.reason} onChange={(reason) => setPending((value) => ({ ...value, reason }))}
      confirmLabel={pending.turnOn ? x("Bật bảo trì", "Start maintenance") : x("Mở lại", "Reopen")} onCancel={() => setPending(null)} onConfirm={() => void save()}>{pending.turnOn ? x("Mọi người dùng sẽ bị ngắt ngay.", "Everyone is cut off at once.") : x("Mọi người dùng lại được ngay.", "Everyone can use the app again at once.")}</AdminReasonDialog>}
  </div>;
}
