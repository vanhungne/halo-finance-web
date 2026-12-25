import { AlertTriangle, CheckCircle2, Inbox, Info } from "lucide-react";

const icons = { neutral: Info, success: CheckCircle2, warning: AlertTriangle, danger: AlertTriangle };

/** One notice. kind="empty" is the centred form a list shows when it has nothing. */
export function AdminState({ title, children, tone = "neutral", kind, action, live = false }) {
  const Icon = kind === "empty" ? Inbox : icons[tone] ?? Info;
  return <div className="admin-state" data-tone={tone} data-kind={kind} role={tone === "danger" ? "alert" : live ? "status" : undefined}>
    <Icon size={18} aria-hidden="true" />
    <div><strong>{title}</strong>{children && <div className="admin-state-text">{children}</div>}</div>
    {action}
  </div>;
}

/** Rows standing in for a list that is on its way. */
export function AdminSkeleton({ label, rows = 6 }) {
  return <div className="admin-skeleton" role="status" aria-busy="true" aria-label={label}>
    {Array.from({ length: rows }, (_, row) => <div key={row} aria-hidden="true"><i /><i /><i /><i /></div>)}
  </div>;
}

export function AdminPageHeader({ title, description, freshness, actions }) {
  return <header className="admin-page-header">
    <div><h1>{title}</h1>{description && <p>{description}</p>}{freshness && <span className="admin-freshness">{freshness}</span>}</div>
    {actions && <div className="admin-page-actions">{actions}</div>}
  </header>;
}
