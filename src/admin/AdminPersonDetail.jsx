import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { adminDirectoryApi } from "../services/admin/directory";
import { QueryState } from "./AdminBillingParts";
import AdminPlanHolder from "./AdminPlanHolder";
import { AdminPanel, AdminStatusBadge } from "./AdminPrimitives";
import { AdminState } from "./AdminState";
import { adminLabel, adminTone } from "./adminLabels";
import { adminNavigationById } from "./adminNavigation";
import { adminQueryKey } from "./adminQueryClient";
import { useAdminAccess } from "./useAdminAccess";
import { useAdminText } from "./useAdminText";

/** One person: the account, the companies they are in, their personal plan and orders. */
export default function AdminPersonDetail({ id, onBack }) {
  const { x, locale, date, english } = useAdminText();
  const { actorId } = useAdminAccess();
  const language = english ? "en-US" : "vi-VN";
  const query = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "person", { id, language }), queryFn: ({ signal }) => adminDirectoryApi.person(id, { signal, headers: { "Accept-Language": language } }), enabled: Boolean(actorId) });
  const account = query.data?.account;
  const companies = query.data?.companies ?? [];
  const roles = { owner: x("Chủ công ty", "Owner"), accountant: x("Kế toán", "Accountant"), viewer: x("Thành viên", "Member"), employee: x("Nhân viên dự án", "Project member") };
  const name = account ? account.fullName || account.email : "";
  return <>
    <div><button type="button" className="admin-secondary-button" onClick={onBack}>{x("‹ Danh sách tài khoản", "‹ All accounts")}</button></div>
    <QueryState query={query} x={x} />
    {account && <>
      <AdminPanel title={name} meta={account.email}>
        <p><AdminStatusBadge tone={adminTone("account", account.lifecycleState)}>{adminLabel("account", account.lifecycleState, locale)}</AdminStatusBadge> {x("Tham gia ", "Joined ")}{date(account.createdAt)}
          {account.lastAccessAt && <>{x(", dùng gần nhất ", ", last used ")}{date(account.lastAccessAt)}</>}</p>
        <p>{x("Xác thực hai lớp: ", "Two-step sign-in: ")}{account.twoFactorEnabled ? x("đã bật", "on") : x("chưa bật", "off")}</p>
        <p className="admin-mono">ID {account.id}</p>
      </AdminPanel>
      <AdminPanel title={x("Công ty", "Companies")}>
        {companies.length === 0 ? <AdminState kind="empty" title={x("Chưa ở công ty nào", "Not in any company")} /> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{x("Công ty", "Company")}</th><th>{x("Vai trò", "Role")}</th></tr></thead><tbody>
          {companies.map((row) => <tr key={row.id}><td data-label={x("Công ty", "Company")}><Link className="admin-text-button admin-name-link" to={`${adminNavigationById.companies.path}?id=${row.id}`}>{row.name}</Link></td><td data-label={x("Vai trò", "Role")}>{roles[row.role] ?? row.role}</td></tr>)}
        </tbody></table></div>}
        {companies.some((row) => row.role === "owner") && <p className="admin-editor-help">{x("Muốn tặng gói kinh doanh cho người này, mở công ty của họ rồi bấm Tặng gói.", "To give this person a business plan, open their company and choose Give a plan.")}</p>}
      </AdminPanel>
      <AdminPlanHolder key={account.id} type="user" id={account.id} name={name} />
    </>}
  </>;
}
