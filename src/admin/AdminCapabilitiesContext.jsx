import { createContext, useContext } from "react";

export const AdminCapabilitiesContext = createContext(null);

export function useAdminCapabilities() {
  return useContext(AdminCapabilitiesContext);
}
