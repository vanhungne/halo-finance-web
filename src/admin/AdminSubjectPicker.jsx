import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getAdminAccountsApi } from "../services/admin";
import { adminDirectoryApi } from "../services/admin/directory";
import { QueryState } from "./AdminBillingParts";
import AdminPlanHolder from "./AdminPlanHolder";
import { AdminPanel, AdminSearchBox, AdminSelectFilter } from "./AdminPrimitives";
import { adminQueryKey } from "./adminQueryClient";
import { useAdminAccess } from "./useAdminAccess";
import { useAdminText } from "./useAdminText";

const LIMIT = 8;

/** Finds a company or a person by name or email, then shows their plan. Nobody has to know an ID. */
export default function AdminSubjectPicker() {
  const { x, english } = useAdminText();
  const { actorId } = useAdminAccess();
  const language = english ? "en-US" : "vi-VN";
  const [type, setType] = useState("company");
  const [keyword, setKeyword] = useState("");
  const [chosen, setChosen] = useState(null);
  const words = keyword.trim();
  const found = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", type === "company" ? "companies" : "accounts", { picker: true, keyword: words, language }), enabled: Boolean(actorId && words && !chosen),
    queryFn: async ({ signal }) => {
      const page = type === "company" ? await adminDirectoryApi.companies({ keyword: words, limit: LIMIT }, { signal }) : await getAdminAccountsApi({ keyword: words, limit: LIMIT }, { signal });
      return page.items
        .filter((row) => type === "company" || row.lifecycleState !== "DELETED")
        .map((row) => type === "company" ? { id: row.id, name: row.name, detail: [row.owner.fullName, row.owner.email].filter(Boolean).join(" · ") } : { id: row.id, name: row.fullName || row.email, detail: row.email });
    } });
  return <>
    <AdminPanel title={x("Tra cứu và tặng gói", "Look up and give a plan")}>
      <div className="admin-toolbar">
        <AdminSelectFilter label={x("Tìm", "Find")} value={type} onChange={(next) => { setType(next); setChosen(null); }} options={[["company", x("Công ty", "A company")], ["user", x("Người dùng", "A person")]]} />
        <AdminSearchBox label={x("Tên hoặc email", "Name or email")} value={keyword} onChange={(next) => { setKeyword(next); setChosen(null); }} placeholder={type === "company" ? x("Tên công ty, tên hoặc email của chủ", "Company name, owner's name or email") : x("Tên hoặc email", "Name or email")} />
      </div>
      {!words && <p className="admin-editor-help">{x("Gõ tên hoặc email để tìm. Công ty dùng gói kinh doanh, người dùng dùng gói cá nhân.", "Type a name or an email to search. Companies hold business plans, people hold personal plans.")}</p>}
      {words && !chosen && <><QueryState query={found} x={x} empty={x("Không tìm thấy", "Nothing found")} />
        {found.data?.length > 0 && <div className="admin-table-wrap"><table className="admin-table"><tbody>{found.data.map((row) => <tr key={row.id}><td><strong>{row.name}</strong><span className="admin-freshness">{row.detail}</span></td>
          <td className="admin-actions"><button type="button" className="admin-text-button" onClick={() => setChosen(row)}>{x("Chọn", "Choose")}</button></td></tr>)}</tbody></table></div>}
        {found.data?.length === LIMIT && <p className="admin-editor-help">{x(`Hiện ${LIMIT} kết quả đầu. Gõ thêm để thu hẹp.`, `The first ${LIMIT} results. Type more to narrow them.`)}</p>}</>}
      {chosen && <p><strong>{chosen.name}</strong> <span className="admin-freshness">{chosen.detail}</span> <button type="button" className="admin-text-button" onClick={() => setChosen(null)}>{x("Chọn lại", "Choose again")}</button></p>}
    </AdminPanel>
    {chosen && <AdminPlanHolder key={type + chosen.id} type={type} id={chosen.id} name={chosen.name} />}
  </>;
}
