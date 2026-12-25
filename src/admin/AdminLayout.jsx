import images from "../assets/image";
import { createElement, useContext, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Languages, LogOut, Menu, Moon, Search, Sun, X, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AuthContext } from "../contexts/AuthSessionContext.js";
import { getAdminCapabilitiesApi } from "../services/admin";
import { ADMIN_BASE, adminNavigationByPath, adminNavigationGroups, allowedAdminNavigation } from "./adminNavigation";
import { AdminCapabilitiesContext } from "./AdminCapabilitiesContext";
import { AdminState } from "./AdminState";
import AdminQueryProvider from "./AdminQueryProvider";
import { adminQueryKey } from "./adminQueryClient";
import AdminCommandRecovery from "./AdminCommandRecovery";
import AdminModal from "./AdminModal";
import AdminLocaleProvider from "./AdminLocaleProvider";
import { useAdminLocale } from "./AdminLocaleContext";
import "./admin-design-tokens.css";
import "./admin.css";

const GROUPS_KEY = "halo-admin-closed-groups";

function readPreference(key, fallback) {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}
function readClosedGroups() {
  try { const stored = JSON.parse(readPreference(GROUPS_KEY, "[]")); return Array.isArray(stored) ? stored : []; } catch { return []; }
}
const initials = (name) => (name ?? "").trim().split(/\s+/).filter(Boolean).slice(-2).map((word) => word[0].toUpperCase()).join("") || "A";

function AdminSidebar({ open, onClose, navigation, status, collapsed, onToggle, smallViewport }) {
  const { t } = useAdminLocale();
  const { pathname } = useLocation();
  const [closed, setClosed] = useState(readClosedGroups);
  const active = adminNavigationByPath(pathname);
  const rail = collapsed && !smallViewport;
  useEffect(() => { try { localStorage.setItem(GROUPS_KEY, JSON.stringify(closed)); } catch { /* Groups still open and close. */ } }, [closed]);
  const sidebar = <aside className="admin-sidebar" data-collapsed={rail} aria-label={t("shell.navigation")}>
    <div className="admin-brand">
      <img className="admin-brand-mark" src={images.logo} alt="" /><strong>Trợ Lý Tài Chính</strong>
      {smallViewport ? <button data-initial-focus type="button" className="admin-icon-button" onClick={onClose} aria-label={t("shell.closeNavigation")}><X size={18} /></button>
        : <button type="button" className="admin-icon-button" onClick={onToggle} aria-label={t(rail ? "shell.expandNavigation" : "shell.collapseNavigation")} title={t(rail ? "shell.expandNavigation" : "shell.collapseNavigation")}>{rail ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}</button>}
    </div>
    <nav className="admin-nav">
      {Object.entries(adminNavigationGroups(navigation)).map(([group, items]) => {
        // The group of the open page always shows, so the current page is never hidden in a closed group.
        const shown = rail || group === active.group || !closed.includes(group);
        return <div className="admin-nav-group" key={group}>
          {items.length > 1 && <button type="button" className="admin-nav-label" aria-expanded={shown} onClick={() => setClosed((value) => value.includes(group) ? value.filter((name) => name !== group) : [...value, group])}>{t(`groups.${group}`)}<ChevronDown size={14} aria-hidden="true" /></button>}
          {(shown || items.length === 1) && items.map(({ id, icon, path, titleKey }) => <Link key={id} to={path} className="admin-nav-item" data-active={active.id === id} aria-current={active.id === id ? "page" : undefined}
            aria-label={rail ? t(titleKey) : undefined} title={rail ? t(titleKey) : undefined} onClick={onClose}>{createElement(icon, { size: 17, "aria-hidden": true })}<span>{t(titleKey)}</span></Link>)}
        </div>;
      })}
    </nav>
    {status !== "success" && <p className="admin-sidebar-note" role="status">{t(status === "error" ? "shell.capabilitiesError" : "shell.capabilitiesLoading")}</p>}
  </aside>;
  return smallViewport ? <AdminModal open={open} onClose={onClose} className="admin-navigation-modal" label={t("shell.navigation")}>{sidebar}</AdminModal> : sidebar;
}

function AdminShell() {
  const { t, locale, setLocale } = useAdminLocale();
  const { auth, logout } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => readPreference("halo-admin-sidebar", "expanded") === "collapsed");
  const [theme, setTheme] = useState(() => readPreference("halo-admin-theme", "light") === "dark" ? "dark" : "light");
  const [smallViewport, setSmallViewport] = useState(() => window.matchMedia("(max-width: 900px)").matches);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const [commandActiveIndex, setCommandActiveIndex] = useState(0);
  const [sessionOpen, setSessionOpen] = useState(false);
  const [recoveryRevision, setRecoveryRevision] = useState(0);
  const sessionMenuRef = useRef(null);
  const capabilityQuery = useQuery({
    queryKey: adminQueryKey(auth?.userId ?? "anonymous", "capabilities"),
    queryFn: ({ signal }) => getAdminCapabilitiesApi({ signal }),
    enabled: Boolean(auth?.userId),
    refetchInterval: 60_000,
  });
  const capabilityProjection = useMemo(() => ({
    status: capabilityQuery.isError ? "error" : capabilityQuery.isSuccess && capabilityQuery.data?.actorUserId === auth?.userId ? "success" : "loading",
    data: capabilityQuery.isError || capabilityQuery.data?.actorUserId !== auth?.userId ? null : capabilityQuery.data,
  }), [auth?.userId, capabilityQuery.isError, capabilityQuery.isSuccess, capabilityQuery.data]);
  const route = adminNavigationByPath(location.pathname);
  const availableNavigation = useMemo(() => allowedAdminNavigation(capabilityProjection), [capabilityProjection]);
  const commandResults = useMemo(() => {
    const query = commandQuery.trim().toLowerCase();
    if (!query) return availableNavigation;
    return availableNavigation.filter((item) => [t(item.titleKey), t(`groups.${item.group}`), ...item.aliases].join(" ").toLowerCase().includes(query));
  }, [availableNavigation, commandQuery, t]);
  const openCommand = () => {
    setCommandQuery("");
    setCommandActiveIndex(0);
    setCommandOpen(true);
  };

  const closeCommand = () => {
    setCommandOpen(false);
    setCommandQuery("");
    setCommandActiveIndex(0);
  };

  const selectCommandResult = (item) => {
    if (!item) return;
    closeCommand();
    navigate(item.path);
  };

  useEffect(() => {
    document.documentElement.dataset.adminTheme = theme === "dark" ? "dark" : "light";
    try { localStorage.setItem("halo-admin-theme", theme); } catch { /* Theme remains usable in memory. */ }
  }, [theme]);

  useEffect(() => {
    try { localStorage.setItem("halo-admin-sidebar", sidebarCollapsed ? "collapsed" : "expanded"); } catch { /* Navigation remains usable in memory. */ }
  }, [sidebarCollapsed]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 900px)");
    const changed = () => { setSmallViewport(media.matches); setSidebarOpen(false); };
    media.addEventListener("change", changed);
    return () => media.removeEventListener("change", changed);
  }, []);

  useEffect(() => {
    setCommandActiveIndex((index) => commandResults.length === 0 ? 0 : Math.min(index, commandResults.length - 1));
  }, [commandResults.length]);

  useEffect(() => {
    if (!sessionOpen) return undefined;
    const onPointerDown = (event) => { if (!sessionMenuRef.current?.contains(event.target)) setSessionOpen(false); };
    const onKeyDown = (event) => { if (event.key === "Escape") setSessionOpen(false); };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => { document.removeEventListener("pointerdown", onPointerDown); window.removeEventListener("keydown", onKeyDown); };
  }, [sessionOpen]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        if (document.querySelector("dialog[open]")) return;
        event.preventDefault();
        openCommand();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return <AdminCapabilitiesContext.Provider value={capabilityProjection}>
    <div className="admin-root" data-admin-theme={theme} lang={locale}>
    <a href="#admin-main-content" className="admin-skip-link">{t("shell.skip")}</a>
    <div className="admin-shell">
      <AdminSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} navigation={availableNavigation} status={capabilityProjection.status} collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed((value) => !value)} smallViewport={smallViewport} />
      <div className="admin-main">
        <header className="admin-header">
          <button type="button" className="admin-icon-button admin-menu-button" onClick={() => setSidebarOpen(true)} aria-label={t("shell.openNavigation")} aria-expanded={sidebarOpen}><Menu size={18} /></button>
          <div className="admin-breadcrumb"><Link to={ADMIN_BASE}>{t("shell.controlPlane")}</Link><ChevronRight size={14} aria-hidden="true" /><strong>{t(route.titleKey)}</strong></div>
          <button type="button" className="admin-command-trigger" onClick={openCommand} aria-label={t("shell.openSearch")} title={t("shell.openSearch")}><Search size={16} aria-hidden="true" /><span>{t("shell.search")}</span><kbd>Ctrl K</kbd></button>
          <button type="button" className="admin-icon-button" onClick={() => setTheme((value) => value === "dark" ? "light" : "dark")} aria-label={t(theme === "dark" ? "shell.lightTheme" : "shell.darkTheme")} title={t(theme === "dark" ? "shell.lightTheme" : "shell.darkTheme")}>
            {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <div className="admin-session-menu" ref={sessionMenuRef}>
            <button className="admin-session-trigger" type="button" aria-expanded={sessionOpen} aria-haspopup="menu" aria-label={auth?.fullName ?? t("shell.operator")} onClick={() => setSessionOpen((value) => !value)}>
              <span className="admin-avatar" aria-hidden="true">{initials(auth?.fullName)}</span><span className="admin-operator">{auth?.fullName ?? t("shell.operator")}</span><ChevronDown size={15} aria-hidden="true" />
            </button>
            {sessionOpen && <div className="admin-session-menu-popover" role="menu">
              <div className="admin-session-details"><strong>{auth?.fullName ?? t("shell.operator")}</strong>{auth?.email && <span>{auth.email}</span>}</div>
              <button type="button" role="menuitem" className="admin-session-menu-item" lang={locale === "en" ? "vi" : "en"} onClick={() => { setSessionOpen(false); setLocale(locale === "en" ? "vi" : "en"); }}><Languages size={16} aria-hidden="true" />{locale === "en" ? "Tiếng Việt" : "English"}</button>
              <button type="button" role="menuitem" className="admin-session-menu-item" data-tone="danger" onClick={() => { setSessionOpen(false); void logout(); }}><LogOut size={16} aria-hidden="true" />{t("shell.signOut")}</button>
            </div>}
          </div>
        </header>
        <main id="admin-main-content" tabIndex={-1}><AdminCommandRecovery actor={auth?.userId} onDisposition={() => setRecoveryRevision((value) => value + 1)} /><Outlet key={recoveryRevision} /></main>
      </div>
    </div>
    <AdminModal open={commandOpen} onClose={closeCommand} className="admin-command-dialog" labelledBy="admin-command-title">
      <div className="admin-command-heading"><h2 id="admin-command-title">{t("shell.navigate")}</h2><button type="button" className="admin-icon-button" onClick={closeCommand} aria-label={t("shell.closeSearch")}><X size={16} /></button></div>
      <label className="admin-command-input"><Search size={16} aria-hidden="true" /><span className="sr-only">{t("shell.searchLabel")}</span><input data-initial-focus value={commandQuery} onChange={(event) => { setCommandQuery(event.target.value); setCommandActiveIndex(0); }} onKeyDown={(event) => {
        if (!commandResults.length) return;
        if (event.key === "ArrowDown") { event.preventDefault(); setCommandActiveIndex((index) => (index + 1) % commandResults.length); }
        if (event.key === "ArrowUp") { event.preventDefault(); setCommandActiveIndex((index) => (index - 1 + commandResults.length) % commandResults.length); }
        if (event.key === "Home") { event.preventDefault(); setCommandActiveIndex(0); }
        if (event.key === "End") { event.preventDefault(); setCommandActiveIndex(commandResults.length - 1); }
        if (event.key === "Enter") { event.preventDefault(); selectCommandResult(commandResults[commandActiveIndex]); }
      }} aria-controls="admin-command-results" aria-activedescendant={commandResults[commandActiveIndex] ? `admin-command-result-${commandResults[commandActiveIndex].id}` : undefined} placeholder={t("shell.searchPlaceholder")} /></label>
      {commandResults.length === 0 && <AdminState title={t("shell.noMatches")}>{t("shell.tryAnother")}</AdminState>}
      <div id="admin-command-results" className="admin-command-results" role="listbox" aria-label={t("shell.searchLabel")}>{commandResults.map((item, index) => { const Icon = item.icon; const active = index === commandActiveIndex; return <Link id={`admin-command-result-${item.id}`} key={item.id} to={item.path} role="option" aria-selected={active} onMouseEnter={() => setCommandActiveIndex(index)} onClick={(event) => { event.preventDefault(); selectCommandResult(item); }} className="admin-command-result" data-active={active}><Icon size={17} aria-hidden="true" /><span><strong>{t(item.titleKey)}</strong><small>{t(`groups.${item.group}`)}</small></span></Link>; })}</div>
    </AdminModal>
    </div>
  </AdminCapabilitiesContext.Provider>;
}

export default function AdminLayout() {
  return <AdminLocaleProvider><AdminQueryProvider><AdminShell /></AdminQueryProvider></AdminLocaleProvider>;
}
