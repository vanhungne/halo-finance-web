import { createContext } from "react";

const GLOBAL_KEY = "__HALO_WEB_LANGUAGE_CONTEXT__";

export const LanguageContext =
  globalThis[GLOBAL_KEY] ||
  (globalThis[GLOBAL_KEY] = createContext(undefined));
