import { lazy, Suspense } from "react";
import { createBrowserRouter } from "react-router-dom";
import adminRoute from "./route/adminRoute";
import FormerAdminAddress from "../admin/FormerAdminAddress";
import ROUTES from ".";
import LoginPage from "../pages/authenPage/LoginPage";
import publicRoute from "./route/publicRoute";
import ProtectedRoute from "./route/protectedRoute";
import NotFoundPage from "../pages/NotFoundPage";
import ConfirmEmailSuccess from "../pages/ConfirmEmailSuccess";
import ConfirmEmailFail from "../pages/ConfirmEmailFail";

// The console and its styles load only for someone who opens it, not with the public site.
const AdminLayout = lazy(() => import("../admin/AdminLayout"));

export const router = createBrowserRouter([
    {
        path: "/",
        children: [...publicRoute]
    },
    {
        path: ROUTES.LOGIN_PAGE,
        element: <LoginPage />,
    },
    {
        path: ROUTES.CONFIRM_EMAIL_SUCCESS_PAGE,
        element: <ConfirmEmailSuccess />,
    },
    {
        path: ROUTES.CONFIRM_EMAIL_FAIL_PAGE,
        element: <ConfirmEmailFail />,
    },
    {
        element: <ProtectedRoute allowedRoles={["Admin"]} />,
        children: [
            {
                path: "/admin",
                element: <Suspense fallback={null}><AdminLayout /></Suspense>,
                children: adminRoute,
            },
            { path: "/admin-v2/*", element: <FormerAdminAddress /> },
        ],
    },
    {
        path: "*",
        element: <NotFoundPage />,
    },
])
