import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ShieldCheck, UserCheck, UserRound, UserX } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { getAdminAccountRoleApi, getAdminAccountsApi, getAdminUserStatisticApi, setAccountLifecycleApi, setAdminAccountRoleApi } from "../services/admin";
import AdminNoAccess from "./AdminNoAccess";
import AdminPersonDetail from "./AdminPersonDetail";
import { AdminCommandResult, AdminListState, AdminMetrics, AdminModal, AdminPagination, AdminPanel, AdminReasonDialog, AdminSearchBox, AdminSelectFilter, AdminStatusBadge } from "./AdminPrimitives";
import { AdminPageHeader, AdminState } from "./AdminState";
import { adminLabel, adminTone } from "./adminLabels";
import { adminQueryKey, parseAdminLimit } from "./adminQueryClient";
import { isUuid } from "./billingAdmin";
import { useAdminAccess } from "./useAdminAccess";
import { useAdminCommand } from "./useAdminCommand";
import { useAdminText, writeFilters } from "./useAdminText";

export default function AdminUsersPage() {
  const { x, locale, number, date } = useAdminText();
  const { actorId, canRead, can } = useAdminAccess();
  const enabled = canRead("admin.accounts.read");
  const mayChange = can("admin.accounts.lifecycle");
  const mayOpen = canRead("admin.companies.read");
  const mayRole = can("admin.accounts.roles", "set-role");
  const [params, setParams] = useSearchParams();
  const active = params.get("active");
  const person = mayOpen && isUuid(params.get("person") ?? "") ? params.get("person") : null;
  const filters = { keyword: params.get("keyword") ?? "", isActive: active === "true" ? true : active === "false" ? false : null, limit: parseAdminLimit(params.get("size"), 20), cursor: params.get("cursor") || undefined };
  const set = (changes) => writeFilters(setParams, changes);
  const list = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "accounts", filters), queryFn: ({ signal }) => getAdminAccountsApi(filters, { signal }), enabled: Boolean(actorId && enabled) });
  const stats = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "account-statistics"), queryFn: ({ signal }) => getAdminUserStatisticApi({ signal }), enabled: Boolean(actorId && enabled), staleTime: 60_000 });
  const command = useAdminCommand(actorId);
  const [change, setChange] = useState(null);
  const [role, setRole] = useState(null);
  const [roleError, setRoleError] = useState("");
  const users = list.data?.items ?? [];
  const locked = command.busy || command.blocked;
  const nameOf = (user) => user.fullName || user.email;
  const words = {
    ACTIVE: { action: x("Kích hoạt lại", "Reactivate"), help: x("Người này đăng nhập và dùng ứng dụng lại được.", "They can sign in and use the app again.") },
    SUSPENDED: { action: x("Tạm dừng", "Suspend"), help: x("Người này bị đăng xuất và không đăng nhập được cho tới khi kích hoạt lại. Dữ liệu vẫn giữ nguyên.", "They are signed out and cannot sign in until reactivated. Their data stays.") },
    DELETED: { action: x("Xoá tài khoản", "Delete account"), help: x("Người này bị đăng xuất và không dùng tài khoản được nữa.", "They are signed out and can no longer use the account.") },
  };

  const start = (user, desiredState) => { command.reset(); setChange({ user, desiredState, reason: "" }); };
  const submitChange = async () => {
    const { user, desiredState, reason } = change;
    if (await command.run({ action: "SET_ACCOUNT_LIFECYCLE", targetId: user.id, version: user.version, send: (c) => setAccountLifecycleApi(user.id, { desiredState, reason: reason.trim() }, c) })) setChange(null);
  };
  const openRole = async (user) => {
    command.reset(); setRoleError("");
    try { const current = await getAdminAccountRoleApi(user.id); const nextDefault = current.role === "ADMIN" ? "ADMIN" : "MEMBER"; setRole({ user, current: current.role, next: nextDefault, version: current.version, reason: "" }); }
    catch { setRoleError(x(`Chưa đọc được quyền của ${nameOf(user)}. Hãy thử lại.`, `Could not read the role of ${nameOf(user)}. Try again.`)); }
  };
  const submitRole = async () => {
    if (await command.run({ action: "ACCOUNT_SET_ROLE", targetId: role.user.id, version: role.version, send: (c) => setAdminAccountRoleApi(role.user.id, { Role: role.next, Reason: role.reason.trim() }, c) })) setRole(null);
  };
  const roleName = { ADMIN: x("Quản trị viên", "Administrator"), MEMBER: x("Người dùng", "Member") };

  return <div className="admin-content">
    <AdminPageHeader title={x("Tài khoản", "Accounts")} description={x("Tìm người dùng, tạm dừng hoặc kích hoạt lại tài khoản, và cấp quyền quản trị.", "Find people, suspend or reactivate accounts, and give admin rights.")} />
    {!enabled ? <AdminNoAccess /> : person ? <AdminPersonDetail key={person} id={person} onBack={() => set({ person: "" })} /> : <>
      {!change && !role && <AdminCommandResult state={command.state} />}
      {roleError && <AdminState tone="danger" title={roleError} />}
      {stats.data && <AdminMetrics items={[
        { label: x("Tổng tài khoản", "All accounts"), icon: UserRound, value: number(stats.data.totalUsers) }, { label: x("Có dùng trong 90 ngày qua", "Used in the last 90 days"), icon: UserCheck, value: number(stats.data.activeUsers) },
        { label: x("Không dùng trong 90 ngày qua", "Not used in the last 90 days"), icon: UserX, value: number(stats.data.inactiveUsers) }, { label: x("Bật xác thực hai lớp", "Two-step sign-in on"), icon: ShieldCheck, value: number(stats.data.enabled2FAUsers) }]} />}
      <AdminPanel>
        <div className="admin-toolbar">
          <AdminSearchBox label={x("Tìm tài khoản", "Find an account")} value={filters.keyword} onChange={(keyword) => set({ keyword, cursor: "" })} placeholder={x("Tên hoặc email", "Name or email")} />
          <AdminSelectFilter label={x("Trạng thái", "Status")} value={active ?? ""} onChange={(value) => set({ active: value, cursor: "" })} options={[["", x("Tất cả", "All")], ["true", x("Đang hoạt động", "Active")], ["false", x("Tạm dừng", "Suspended")]]} />
        </div>
        <AdminListState query={list} count={users.length} onFirst={filters.cursor ? () => set({ cursor: "" }) : undefined} emptyTitle={x("Không có tài khoản nào", "No accounts")} emptyHelp={filters.keyword || active ? x("Thử đổi từ khoá hoặc trạng thái.", "Try another name or status.") : undefined} />
        {users.length > 0 && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{x("Người dùng", "Person")}</th><th>{x("Trạng thái", "Status")}</th><th>{x("Xác thực hai lớp", "Two-step sign-in")}</th><th>{x("Ngày tạo", "Joined")}</th><th className="admin-actions">{x("Thao tác", "Actions")}</th></tr></thead><tbody>
          {users.map((user) => { const state = user.lifecycleState || (user.isActive ? "ACTIVE" : "SUSPENDED"); const isSelf = Boolean(actorId && user.id === actorId); return <tr key={user.id}>
            <td data-label={x("Người dùng", "Person")}>{mayOpen && state !== "DELETED" ? <button type="button" className="admin-text-button admin-name-link" onClick={() => set({ person: user.id })}>{user.fullName || user.email || "—"}</button> : <strong>{user.fullName || "—"}</strong>}<span className="admin-freshness">{user.email || "—"}</span></td>
            <td data-label={x("Trạng thái", "Status")}><AdminStatusBadge tone={adminTone("account", state)}>{adminLabel("account", state, locale)}</AdminStatusBadge></td>
            <td data-label={x("Hai lớp", "Two-step")}>{user.twoFactorEnabled ? x("Đã bật", "On") : <span className="admin-mono">{x("Chưa bật", "Off")}</span>}</td>
            <td data-label={x("Ngày tạo", "Joined")} className="admin-nowrap">{date(user.createdTime ?? user.createdAt)}</td>
            <td className="admin-actions"><div className="admin-row-actions">
              {mayOpen && state !== "DELETED" && <button type="button" className="admin-text-button" onClick={() => set({ person: user.id })}>{x("Gói & công ty", "Plan & companies")}</button>}
              {isSelf ? <span className="admin-freshness">{x("Tài khoản của bạn", "Your account")}</span> : <>
                {mayRole && state !== "DELETED" && <button type="button" className="admin-text-button" disabled={locked} onClick={() => void openRole(user)}>{x("Quyền", "Role")}</button>}
                {mayChange && state !== "DELETED" && <button type="button" className="admin-text-button" disabled={locked} onClick={() => start(user, state === "ACTIVE" ? "SUSPENDED" : "ACTIVE")}>{words[state === "ACTIVE" ? "SUSPENDED" : "ACTIVE"].action}</button>}
                {mayChange && state !== "DELETED" && <button type="button" className="admin-text-button admin-text-button-danger" disabled={locked} onClick={() => start(user, "DELETED")}>{x("Xoá", "Delete")}</button>}
              </>}
            </div></td></tr>; })}
        </tbody></table></div>}
        {list.data && <AdminPagination hasMore={list.data.hasMore} hasFirst={Boolean(filters.cursor)} onFirst={() => set({ cursor: "" })} onNext={() => set({ cursor: list.data.nextCursor })} />}
      </AdminPanel>
    </>}
    {change && <AdminReasonDialog title={`${words[change.desiredState].action}: ${nameOf(change.user)}`} danger={change.desiredState !== "ACTIVE"} busy={command.busy} error={command.state.status === "error" ? command.state.message : ""}
      value={change.reason} onChange={(reason) => setChange((value) => ({ ...value, reason }))} confirmLabel={words[change.desiredState].action} onCancel={() => setChange(null)} onConfirm={() => void submitChange()}>{words[change.desiredState].help}</AdminReasonDialog>}
    {role && <AdminModal open busy={command.busy} onClose={() => setRole(null)} className="admin-dialog" labelledBy="admin-role-title">
      <form onSubmit={(event) => { event.preventDefault(); void submitRole(); }}>
        <h2 id="admin-role-title">{x("Quyền của ", "Role of ")}{nameOf(role.user)}</h2>
        <fieldset className="admin-editor-fields" disabled={command.busy}><div className="admin-form-grid">
          <AdminSelectFilter label={x("Quyền", "Role")} value={role.next} onChange={(next) => setRole((value) => ({ ...value, next }))} options={Object.entries(roleName)} />
          <label className="admin-search-label admin-form-wide"><span>{x("Lý do", "Reason")}</span><textarea className="admin-search" rows={3} maxLength={500} required value={role.reason} onChange={(event) => setRole((value) => ({ ...value, reason: event.target.value }))} /></label>
        </div></fieldset>
        <p className="admin-editor-help">{x("Đổi quyền sẽ đăng xuất người này khỏi mọi thiết bị. Quản trị viên xem và thay đổi được mọi mục trong trang này.", "Changing the role signs them out everywhere. An administrator can see and change everything in this console.")}</p>
        {command.state.status === "error" && <AdminState tone="danger" title={x("Chưa đổi được quyền", "The role was not changed")}>{command.state.message}</AdminState>}
        <div className="admin-dialog-actions"><button type="button" className="admin-secondary-button" disabled={command.busy} onClick={() => setRole(null)}>{x("Huỷ", "Cancel")}</button>
          <button type="submit" className="admin-primary-button" disabled={locked || role.next === role.current || !role.reason.trim()}>{command.busy ? x("Đang lưu…", "Saving…") : x("Lưu quyền", "Save role")}</button></div>
      </form>
    </AdminModal>}
  </div>;
}
