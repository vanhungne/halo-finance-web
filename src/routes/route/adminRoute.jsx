import { lazy } from "react";
import AdminRouteView from "../../admin/AdminRouteView";
import FormerAdminAddress from "../../admin/FormerAdminAddress";
import { adminNavigation, adminRouteSegment } from "../../admin/adminNavigation";

const pages = {
  "command-center": lazy(() => import("../../admin/AdminOverviewPage")),
  accounts: lazy(() => import("../../admin/AdminUsersPage")),
  companies: lazy(() => import("../../admin/AdminCompaniesPage")),
  reports: lazy(() => import("../../admin/AdminReportsPage")),
  content: lazy(() => import("../../admin/AdminContentPage")),
  advertising: lazy(() => import("../../admin/AdminAdvertisingPage")),
  billing: lazy(() => import("../../admin/AdminBillingPage")),
  revenue: lazy(() => import("../../admin/AdminRevenuePage")),
  subscriptions: lazy(() => import("../../admin/AdminSubscriptionsPage")),
  "receipt-ai": lazy(() => import("../../admin/AdminReceiptAiPage")),
  configuration: lazy(() => import("../../admin/AdminConfigurationPage")),
  operations: lazy(() => import("../../admin/AdminOperationsPage")),
  platform: lazy(() => import("../../admin/AdminPlatformPage")),
  audit: lazy(() => import("../../admin/AdminAuditPage")),
};

const adminRoute = [
  ...adminNavigation.map(({ id }) => {
    const element = <AdminRouteView routeId={id} page={pages[id]} />;
    const path = adminRouteSegment(id);
    return path ? { path, element } : { index: true, element };
  }),
  ...adminNavigation.flatMap(({ formerSegments }) => formerSegments).map((path) => ({ path, element: <FormerAdminAddress /> })),
  { path: "blogs/:id", element: <FormerAdminAddress /> },
];

export default adminRoute;
