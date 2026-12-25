import { useAdminCapabilities } from "./AdminCapabilitiesContext";

const READABLE = ["V2_READ", "LEGACY_CONTRACT"];

/** What this session may do, as the server says it. The server checks again on every request; this only decides what to show. */
export function useAdminAccess() {
  const projection = useAdminCapabilities();
  const modules = projection?.status === "success" ? projection.data?.modules ?? [] : [];
  const find = (key) => modules.find((module) => module.key === key);
  return {
    actorId: projection?.data?.actorUserId,
    modules,
    canRead: (key) => READABLE.includes(find(key)?.availability),
    can: (key, action) => { const module = find(key); return module?.availability === "V2_COMMAND" && (!action || module.actions?.includes(action) === true); },
  };
}
