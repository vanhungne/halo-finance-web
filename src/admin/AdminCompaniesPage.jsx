import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { adminDirectoryApi } from "../services/admin/directory";
import AdminNoAccess from "./AdminNoAccess";
import AdminPlanHolder from "./AdminPlanHolder";
import { QueryState } from "./AdminBillingParts";
import { AdminListState, AdminMetrics, AdminPagination, AdminPanel, AdminSearchBox } from "./AdminPrimitives";
import { AdminPageHeader } from "./AdminState";
import { adminNavigationById } from "./adminNavigation";
import { adminQueryKey } from "./adminQueryClient";
import { isUuid } from "./billingAdmin";
import { useAdminAccess } from "./useAdminAccess";
import { useAdminText, writeFilters } from "./useAdminText";

const personPath = (id) => `${adminNavigationById.accounts.path}?person=${id}`;

function CompanyDetail({ id, onBack }) {
  const { x, number, date, english } = useAdminText();
  const { actorId } = useAdminAccess();
  const language = english ? "en-US" : "vi-VN";
  const query = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "company", { id, language }), queryFn: ({ signal }) => adminDirectoryApi.company(id, { signal, headers: { "Accept-Language": language } }), enabled: Boolean(actorId) });
  const company = query.data;
  return <>
    <div><button type="button" className="admin-secondary-button" onClick={onBack}>{x("‹ Danh sách công ty", "‹ All companies")}</button></div>
    <QueryState query={query} x={x} />
    {company && <>
      <AdminPanel title={company.name} meta={x("Tạo ngày ", "Created ") + date(company.createdAt)}>
        <AdminMetrics items={[{ label: x("Số người", "People"), value: number(company.people), help: x("Gồm cả chủ và nhân viên dự án", "With the owner and project members") },
          { label: x("Dự án đang mở", "Open projects"), value: number(company.openProjects) }, { label: x("Dự án đã kết thúc", "Closed projects"), value: number(company.closedProjects) }]} />
        <p>{x("Chủ công ty: ", "Owner: ")}<Link className="admin-text-button admin-name-link" to={personPath(company.owner.id)}>{company.owner.fullName || company.owner.email}</Link> <span className="admin-freshness">{company.owner.email}</span></p>
        <p className="admin-mono">ID {company.id}</p>
        <p className="admin-editor-help">{x("Trang này không hiện số liệu sổ sách của khách.", "This page never shows the customer's books.")}</p>
      </AdminPanel>
      <AdminPlanHolder key={company.id} type="company" id={company.id} name={company.name} />
    </>}
  </>;
}

/** Customers' companies: whose they are, how big and on which plan. */
export default function AdminCompaniesPage() {
  const { x, number, date, english } = useAdminText();
  const { actorId, canRead } = useAdminAccess();
  const enabled = canRead("admin.companies.read");
  const language = english ? "en-US" : "vi-VN";
  const [params, setParams] = useSearchParams();
  const id = params.get("id");
  const open = isUuid(id ?? "");
  const filters = { keyword: params.get("keyword") ?? "", cursor: params.get("cursor") || undefined };
  const set = (changes) => writeFilters(setParams, changes);
  const list = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "companies", { ...filters, language }),
    queryFn: ({ signal }) => adminDirectoryApi.companies(filters, { signal, headers: { "Accept-Language": language } }), enabled: Boolean(actorId && enabled && !open) });
  const rows = list.data?.items ?? [];
  return <div className="admin-content">
    <AdminPageHeader title={x("Công ty", "Companies")} description={x("Tìm công ty của khách, xem chủ, quy mô và gói đang dùng; tặng hoặc thu hồi gói.", "Find a customer's company, its owner, size and plan; give a plan or take one back.")} />
    {!enabled ? <AdminNoAccess /> : open ? <CompanyDetail key={id} id={id} onBack={() => set({ id: "" })} /> : <AdminPanel>
      <div className="admin-toolbar"><AdminSearchBox label={x("Tìm công ty", "Find a company")} value={filters.keyword} onChange={(keyword) => set({ keyword, cursor: "" })} placeholder={x("Tên công ty, tên hoặc email của chủ", "Company name, owner's name or email")} /></div>
      <AdminListState query={list} count={rows.length} onFirst={filters.cursor ? () => set({ cursor: "" }) : undefined} emptyTitle={x("Không có công ty nào", "No companies")} emptyHelp={filters.keyword ? x("Thử từ khoá khác.", "Try another word.") : undefined} />
      {rows.length > 0 && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{x("Công ty", "Company")}</th><th>{x("Chủ", "Owner")}</th><th className="admin-number">{x("Số người", "People")}</th><th className="admin-number">{x("Dự án mở", "Open projects")}</th><th>{x("Gói", "Plan")}</th><th>{x("Ngày tạo", "Created")}</th></tr></thead><tbody>
        {rows.map((row) => <tr key={row.id}>
          <td data-label={x("Công ty", "Company")}><button type="button" className="admin-text-button admin-name-link" onClick={() => set({ id: row.id })}>{row.name}</button></td>
          <td data-label={x("Chủ", "Owner")}><strong>{row.owner.fullName || "—"}</strong><span className="admin-freshness">{row.owner.email}</span></td>
          <td data-label={x("Số người", "People")} className="admin-number">{number(row.people)}</td><td data-label={x("Dự án mở", "Open projects")} className="admin-number">{number(row.openProjects)}</td>
          <td data-label={x("Gói", "Plan")}>{row.planName ?? x("Chưa có gói riêng", "No plan of its own")}{row.planEndsAt && <span className="admin-freshness">{x("đến ", "until ")}{date(row.planEndsAt)}</span>}</td>
          <td data-label={x("Ngày tạo", "Created")} className="admin-nowrap">{date(row.createdAt)}</td></tr>)}
      </tbody></table></div>}
      {list.data && <AdminPagination hasMore={list.data.hasMore} hasFirst={Boolean(filters.cursor)} onFirst={() => set({ cursor: "" })} onNext={() => set({ cursor: list.data.nextCursor })} />}
    </AdminPanel>}
  </div>;
}
