import { useQuery } from "@tanstack/react-query";
import { getAdminPlatformSecurityApi } from "../services/admin";
import AdminNoAccess from "./AdminNoAccess";
import { AdminListState, AdminPanel, AdminStatusBadge } from "./AdminPrimitives";
import { AdminPageHeader } from "./AdminState";
import { adminNavigation } from "./adminNavigation";
import { adminQueryKey } from "./adminQueryClient";
import { useAdminAccess } from "./useAdminAccess";
import { useAdminLocale } from "./AdminLocaleContext";
import { useAdminText } from "./useAdminText";

/** What protects admin changes, and what this session may open. Read only. */
export default function AdminPlatformPage() {
  const { t } = useAdminLocale();
  const { x, dateTime } = useAdminText();
  const { actorId, canRead, modules } = useAdminAccess();
  const enabled = canRead("admin.platform.read");
  const query = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "platform-security"), queryFn: ({ signal }) => getAdminPlatformSecurityApi({ signal }), enabled: Boolean(actorId && enabled) });
  const posture = query.data;
  const rules = posture ? [
    [x("Gửi trùng một thay đổi thì chỉ lưu một lần", "A change sent twice is saved once"), posture.idempotencyRequiredForMutations],
    [x("Không ghi đè lên thay đổi của người khác", "Nobody overwrites someone else's change"), posture.versionRequiredForMutableResources],
    [x("Không hiện khoá bí mật và giá trị cấu hình", "Secrets and setting values are never shown"), posture.secretValuesRedacted],
  ] : [];
  const areas = modules.map((module) => {
    const area = module.key.replace(/^admin\./, "").replace(/\.(read|mutate|crud|lifecycle|roles|reply|settings|recovery|disposition)$/, "").replace("report-types", "reports").replace("operations.maintenance", "operations");
    const page = adminNavigation.find((item) => item.capability.startsWith(`admin.${area}`)) ;
    return { ...module, order: page ? adminNavigation.indexOf(page) : adminNavigation.length, title: page ? t(page.titleKey) : area === "commands" ? x("Tra cứu lệnh", "Command look-up") : area };
  }).sort((left, right) => left.order - right.order);
  const access = { V2_COMMAND: [x("Được thay đổi", "May change"), "success"], V2_READ: [x("Được xem", "May view"), "neutral"], LEGACY_CONTRACT: [x("Được dùng", "May use"), "neutral"], CONTRACT_GAP: [x("Chưa mở", "Not open yet"), "warning"] };
  return <div className="admin-content">
    <AdminPageHeader title={x("Bảo mật & quyền", "Security & access")} description={x("Các lớp bảo vệ đang bật và những việc tài khoản này được làm.", "The protections in force and what this account may do.")} freshness={posture?.asOf ? x("Cập nhật ", "As of ") + dateTime(posture.asOf) : undefined} />
    {!enabled ? <AdminNoAccess /> : <>
      <AdminPanel title={x("Bảo vệ thay đổi", "How changes are protected")}><AdminListState query={query} />
        {posture && <div className="admin-table-wrap"><table className="admin-table"><tbody>{rules.map(([rule, held]) => <tr key={rule}><td>{rule}</td><td className="admin-number"><AdminStatusBadge tone={held ? "success" : "danger"}>{held ? x("Đang bật", "On") : x("Đang tắt", "Off")}</AdminStatusBadge></td></tr>)}</tbody></table></div>}</AdminPanel>
      <AdminPanel title={x("Quyền của tài khoản này", "What this account may do")}><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{x("Khu vực", "Area")}</th><th>{x("Mã quyền", "Permission")}</th><th className="admin-number">{x("Mức", "Level")}</th></tr></thead><tbody>
        {areas.map((module) => <tr key={module.key}><td data-label={x("Khu vực", "Area")}><strong>{module.title}</strong></td><td data-label={x("Mã quyền", "Permission")}><span className="admin-mono">{module.key}{module.actions?.length ? `: ${module.actions.join(", ")}` : ""}</span></td>
          <td data-label={x("Mức", "Level")} className="admin-number"><AdminStatusBadge tone={access[module.availability]?.[1] ?? "neutral"}>{access[module.availability]?.[0] ?? module.availability}</AdminStatusBadge></td></tr>)}
      </tbody></table></div></AdminPanel>
    </>}
  </div>;
}
