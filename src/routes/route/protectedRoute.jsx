import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useContext } from "react";
import { AuthContext } from "../../contexts/AuthSessionContext.js";

export default function ProtectedRoute({ allowedRoles }) {
  const { auth, loading } = useContext(AuthContext);
  const location = useLocation();

  if (loading) return <div>Loading...</div>;
  if (!auth) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  const userRoles = Array.isArray(auth?.roleName) ? auth.roleName : [auth?.roleName];
  if (allowedRoles && !allowedRoles.some(r => userRoles.includes(r))) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
