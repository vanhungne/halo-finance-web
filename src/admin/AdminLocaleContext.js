import { createContext, useContext } from "react";
import { adminTranslate } from "./adminMessages";

export const AdminLocaleContext = createContext({ locale: "vi", setLocale: () => {}, t: (key, params) => adminTranslate("vi", key, params) });
export const useAdminLocale = () => useContext(AdminLocaleContext);
