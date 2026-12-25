import { Navigate, useLocation } from "react-router-dom";
import { currentAdminPath } from "./adminNavigation";

/** Bookmarks and links of the two earlier consoles (/admin and /admin-v2) keep working. */
export default function FormerAdminAddress() {
  const { pathname, search, hash } = useLocation();
  const path = currentAdminPath(pathname);
  return <Navigate to={path.includes("?") ? path : path + search + hash} replace />;
}
