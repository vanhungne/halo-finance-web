import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { instance } from "../../src/services/instance";
import { getAdminCapabilitiesApi } from "../../src/services/admin";
import { AuthContext } from "../../src/contexts/AuthSessionContext.js";
import AdminQueryProvider from "../../src/admin/AdminQueryProvider";
import { AdminPanel } from "../../src/admin/AdminPrimitives";
import "../../src/index.css";
import "../../src/admin/admin-design-tokens.css";
import "../../src/admin/admin.css";

const actor = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
instance.defaults.adapter = async (config) => {
  if (config.url !== "/admin/capabilities") throw new Error("Unexpected synthetic route");
  if (window.__denyAdmin) throw new AxiosError("Synthetic current-role denial", "ERR_BAD_RESPONSE", config, undefined,
    { data: { errorCode: "ADMIN_ACTOR_ROLE_REQUIRED" }, status: 403, statusText: "Forbidden", headers: {}, config });
  return { data: { actorUserId: actor, modules: [] }, status: 200, statusText: "OK", headers: {}, config };
};

function ProtectedView() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["admin", actor, "capabilities"], queryFn: ({ signal }) => getAdminCapabilitiesApi({ signal }) });
  useEffect(() => {
    window.__oldAdminClient = client;
    client.setQueryData(["admin", actor, "sensitive-fixture"], { text: "SYNTHETIC PRIVATE CACHE" });
  }, [client]);
  return <div className="admin-root" data-admin-theme="light"><main className="admin-content"><AdminPanel title="Dữ liệu Admin kiểm thử">
    {query.data && <p>SYNTHETIC PRIVATE METADATA</p>}
    <label className="admin-search-label">Biểu mẫu đang soạn<textarea className="admin-search" rows={3} /></label>
    <button type="button" className="admin-primary-button" onClick={() => { window.__denyAdmin = true; void query.refetch(); }}>Giả lập máy chủ thu hồi quyền</button>
  </AdminPanel></main></div>;
}

// Keep the fixture component exportable so the Vite refresh lint rule can
// analyse it without treating this browser-only harness as an invalid module.
export { ProtectedView };

createRoot(document.getElementById("root")).render(<AuthContext.Provider value={{ auth: { userId: actor, roleName: "Admin" }, logout: () => { window.__fixtureLogout = true; window.dispatchEvent(new Event("auth:session-cleared")); } }}>
  <p>SYNTHETIC AUTHORITY FIXTURE · No backend calls</p><AdminQueryProvider><ProtectedView /></AdminQueryProvider>
</AuthContext.Provider>);
