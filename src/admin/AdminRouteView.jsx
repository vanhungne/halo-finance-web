import { Component, Suspense } from "react";
import { AdminSkeleton, AdminState } from "./AdminState";
import { useAdminLocale } from "./AdminLocaleContext";

function PageLoading() {
  const { t } = useAdminLocale();
  return <div className="admin-content"><AdminSkeleton label={t("route.loading")} /></div>;
}

function PageFailure() {
  const { t } = useAdminLocale();
  return <div className="admin-content">
    <AdminState title={t("route.failed")} tone="danger" action={
      <button type="button" className="admin-primary-button" onClick={() => window.location.reload()}>{t("route.reload")}</button>
    }>{t("route.failedDescription")}</AdminState>
  </div>;
}

class PageBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <PageFailure /> : this.props.children; }
}

/** Loading/render failure replaces the page; the session, shell and recovery stay mounted. */
export default function AdminRouteView({ page, routeId }) {
  const Page = page;
  return <PageBoundary key={routeId}><Suspense fallback={<PageLoading />}><Page /></Suspense></PageBoundary>;
}
