import { useState } from "react";
import { Plus } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { getAdminMembershipStatisticApi, getAdminSubscriptionListApi } from "../services/admin";
import AdminNoAccess from "./AdminNoAccess";
import { AdminListState, AdminModal, AdminPagination, AdminPanel, AdminSearchBox, AdminSelectFilter, AdminStatusBadge } from "./AdminPrimitives";
import { AdminPageHeader } from "./AdminState";
import AdminSubscriptionEditor from "./AdminSubscriptionEditor";
import { adminQueryKey, parseAdminLimit } from "./adminQueryClient";
import { useAdminAccess } from "./useAdminAccess";
import { totalPagesOf, useAdminText, writeFilters } from "./useAdminText";

/** The plans and purchases from before "Gói & thanh toán". Nothing new is sold here; it stays so what people already bought can be looked up. */
export default function AdminSubscriptionsPage() {
  const { x, money, number, date, dateTime } = useAdminText();
  const { actorId, canRead, can } = useAdminAccess();
  const enabled = canRead("admin.subscriptions.read");
  const client = useQueryClient();
  const [params, setParams] = useSearchParams();
  const set = (changes) => writeFilters(setParams, changes);
  const tab = params.get("tab") === "members" ? "members" : "plans";
  const page = /^[1-9]\d{0,4}$/.test(params.get("page") ?? "") ? Number(params.get("page")) : 1;
  const size = parseAdminLimit(params.get("size"), 20);
  const keyword = params.get("keyword") ?? "";
  const active = { true: true, false: false }[params.get("active")];
  const filters = tab === "plans" ? { Keyword: keyword, IsActive: active, PageIndex: page, PageSize: size } : { Keyword: keyword, PageIndex: page, PageSize: size };
  const on = Boolean(actorId && enabled);
  const plans = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "subscriptions", filters), queryFn: ({ signal }) => getAdminSubscriptionListApi(filters, { signal }), enabled: on && tab === "plans" });
  const members = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "old-memberships", filters), queryFn: ({ signal }) => getAdminMembershipStatisticApi(filters, { signal }), enabled: on && tab === "members" });
  const [selection, setSelection] = useState(null);
  const [busy, setBusy] = useState(false);
  const list = tab === "plans" ? plans : members;
  const items = list.data?.items ?? [];
  const close = () => { if (!busy) setSelection(null); };
  const open = (mode, id) => setSelection({ mode, id });

  return <div className="admin-content">
    <AdminPageHeader title={x("Gói cũ", "Old plans")} description={x("Các gói bán trước khi có trang Gói & thanh toán, và những người đã mua. Gói mới tạo ở trang Gói & thanh toán.", "Plans sold before the Plans & payments page, and who bought them. New plans are made on that page.")}
      actions={enabled && tab === "plans" && can("admin.subscriptions.crud", "create") && <button type="button" className="admin-secondary-button" onClick={() => open("create")}><Plus size={16} aria-hidden="true" />{x("Tạo gói kiểu cũ", "New old-style plan")}</button>} />
    {!enabled ? <AdminNoAccess /> : <>
      <div className="admin-tabs" role="tablist" aria-label={x("Gói cũ", "Old plans")}>{[["plans", x("Gói", "Plans")], ["members", x("Lượt mua", "Purchases")]].map(([key, label]) => <button key={key} type="button" role="tab" id={`old-tab-${key}`} aria-controls="old-panel" aria-selected={tab === key} onClick={() => setParams(key === "members" ? { tab: key } : {})}>{label}</button>)}</div>
      <div id="old-panel" role="tabpanel" aria-labelledby={`old-tab-${tab}`}><AdminPanel>
        <div className="admin-toolbar">
          <AdminSearchBox label={tab === "plans" ? x("Tìm gói", "Find a plan") : x("Tìm người mua", "Find a buyer")} value={keyword} onChange={(value) => set({ keyword: value, page: "" })} placeholder={tab === "plans" ? x("Tên gói", "Plan name") : x("Tên người mua", "Buyer's name")} />
          {tab === "plans" && <AdminSelectFilter label={x("Trạng thái", "Status")} value={params.get("active") ?? ""} onChange={(value) => set({ active: value, page: "" })} options={[["", x("Tất cả", "All")], ["true", x("Đang bán", "On sale")], ["false", x("Đã ngừng bán", "Off sale")]]} />}
        </div>
        <AdminListState query={list} count={items.length} emptyTitle={tab === "plans" ? x("Không có gói nào", "No plans") : x("Chưa có lượt mua nào", "No purchases")} emptyHelp={keyword || active !== undefined ? x("Thử đổi bộ lọc.", "Try other filters.") : undefined} />
        {items.length > 0 && tab === "plans" && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{x("Gói", "Plan")}</th><th className="admin-number">{x("Giá", "Price")}</th><th className="admin-number">{x("Thời hạn", "Length")}</th><th>{x("Trạng thái", "Status")}</th><th>{x("Cập nhật", "Updated")}</th><th className="admin-actions">{x("Thao tác", "Actions")}</th></tr></thead><tbody>
          {items.map((plan) => <tr key={plan.id}><td data-label={x("Gói", "Plan")}><strong>{plan.name || "—"}</strong>{plan.description && <span className="admin-freshness">{plan.description}</span>}</td><td data-label={x("Giá", "Price")} className="admin-number">{money(String(plan.price ?? ""))}</td>
            <td data-label={x("Thời hạn", "Length")} className="admin-number">{x(`${number(plan.durationInDays ?? 0)} ngày`, `${number(plan.durationInDays ?? 0)} days`)}</td><td data-label={x("Trạng thái", "Status")}><AdminStatusBadge tone={plan.isActive ? "success" : "neutral"}>{plan.isActive ? x("Đang bán", "On sale") : x("Đã ngừng bán", "Off sale")}</AdminStatusBadge></td><td data-label={x("Cập nhật", "Updated")} className="admin-nowrap">{date(plan.lastUpdatedTime)}</td>
            <td className="admin-actions"><div className="admin-row-actions"><button type="button" className="admin-text-button" onClick={() => open("view", plan.id)}>{x("Xem", "View")}</button>{can("admin.subscriptions.crud", "update") && <button type="button" className="admin-text-button" onClick={() => open("edit", plan.id)}>{x("Sửa", "Edit")}</button>}
              {can("admin.subscriptions.mutate", "retire") && plan.isActive && <button type="button" className="admin-text-button admin-text-button-danger" onClick={() => open("status", plan.id)}>{x("Ngừng bán", "Take off sale")}</button>}{can("admin.subscriptions.crud", "delete") && !plan.isActive && <button type="button" className="admin-text-button admin-text-button-danger" onClick={() => open("delete", plan.id)}>{x("Xoá", "Delete")}</button>}</div></td></tr>)}
        </tbody></table></div>}
        {items.length > 0 && tab === "members" && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{x("Người mua", "Buyer")}</th><th>{x("Gói", "Plan")}</th><th className="admin-number">{x("Giá", "Price")}</th><th>{x("Nguồn", "Source")}</th><th>{x("Thời hạn", "Period")}</th><th>{x("Mua lúc", "Bought")}</th></tr></thead><tbody>
          {items.map((row) => <tr key={row.id}><td data-label={x("Người mua", "Buyer")}><strong>{row.buyer?.fullName || "—"}</strong></td><td data-label={x("Gói", "Plan")}>{row.plan?.name || "—"}</td><td data-label={x("Giá", "Price")} className="admin-number">{money(String(row.plan?.price ?? ""))}</td><td data-label={x("Nguồn", "Source")}>{row.source || "—"}</td>
            <td data-label={x("Thời hạn", "Period")} className="admin-nowrap">{date(row.startDate)} – {date(row.endDate)}</td><td data-label={x("Mua lúc", "Bought")} className="admin-nowrap">{dateTime(row.createdTime)}</td></tr>)}
        </tbody></table></div>}
        {totalPagesOf(list.data, size) > 1 && <AdminPagination page={page} totalPages={totalPagesOf(list.data, size)} onFirst={() => set({ page: "" })} onPrevious={() => set({ page: page - 1 })} onNext={() => set({ page: page + 1 })} />}
      </AdminPanel></div>
    </>}
    {selection && <AdminModal open busy={busy} onClose={close} className="admin-command-dialog" label={x("Gói cũ", "Old plan")}>
      <AdminSubscriptionEditor key={`${actorId}:${selection.mode}:${selection.id ?? "new"}`} selection={selection} onBusyChange={setBusy} onClose={close} onCommitted={() => { void client.invalidateQueries({ queryKey: ["admin", actorId, "subscriptions"] }); }} /></AdminModal>}
  </div>;
}
