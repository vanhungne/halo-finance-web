import { createElement, useEffect, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, Search } from "lucide-react";
import { adminServerMessage } from "./adminCommandOutcome";
import { AdminSkeleton, AdminState } from "./AdminState";
import AdminModal from "./AdminModal";
import { useAdminLocale } from "./AdminLocaleContext";

export { default as AdminModal } from "./AdminModal";

/** Shared admin presentation. No data fetching and no domain rules in here. */
export function AdminPanel({ title, meta, actions, children, className = "" }) {
  return <section className={`admin-panel ${className}`.trim()}>
    {(title || meta || actions) && <header className="admin-panel-header"><div><h2>{title}</h2>{meta && <p>{meta}</p>}</div>{actions && <div className="admin-row-actions">{actions}</div>}</header>}
    <div className="admin-panel-body">{children}</div>
  </section>;
}

/** The figures of a page in one ruled strip: [{ label, value, icon, help }]. */
export function AdminMetrics({ items }) {
  return <div className="admin-metric-grid">{items.map(({ label, value, icon, help }) => <div className="admin-metric" key={label}>
    <div className="admin-metric-label">{icon && createElement(icon, { size: 16, "aria-hidden": true })}{label}</div>
    <div className="admin-metric-value">{value}</div>
    {help && <div className="admin-metric-help">{help}</div>}
  </div>)}</div>;
}

export function AdminStatusBadge({ children, tone = "neutral", icon = null }) {
  return <span className="admin-status" data-tone={tone}>{icon}{children}</span>;
}

const TYPING_PAUSE_MS = 300;

/** Keeps what is typed itself and passes it on once typing pauses. The filters live in the address, which changes a moment later: a box
 *  showing the address directly loses letters typed in between, and asks the server at every letter. */
export function AdminSearchBox({ label, value, onChange, placeholder, maxLength = 100 }) {
  const [text, setText] = useState(value);
  const passed = useRef(value);
  const timer = useRef(null);
  useEffect(() => { if (value !== passed.current) { clearTimeout(timer.current); passed.current = value; setText(value); } }, [value]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const type = (next) => {
    setText(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { passed.current = next; onChange(next); }, TYPING_PAUSE_MS);
  };
  return <label className="admin-search-label admin-search-box"><span>{label}</span><Search size={16} aria-hidden="true" />
    <input className="admin-search" type="search" maxLength={maxLength} value={text} onChange={(event) => type(event.target.value)} placeholder={placeholder} /></label>;
}

/** options: [[value, label]] */
export function AdminSelectFilter({ label, value, onChange, options }) {
  return <label className="admin-search-label"><span>{label}</span><select className="admin-search" value={value} onChange={(event) => onChange(event.target.value)}>
    {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select></label>;
}

/** What a list shows instead of its rows: loading, a failure with a way to try again, or nothing. Null when there are rows. */
export function AdminListState({ query, count, emptyTitle, emptyHelp, onFirst }) {
  const { t } = useAdminLocale();
  if (query.isPending) return <AdminSkeleton label={t("common.loading")} />;
  if (query.isError) return <AdminState tone="danger" title={t("common.unavailable")}
    action={<div className="admin-row-actions">
      {onFirst && <button type="button" className="admin-secondary-button" onClick={onFirst}>{t("pagination.firstPage")}</button>}
      <button type="button" className="admin-secondary-button" onClick={() => void query.refetch()}>{t("common.retry")}</button>
    </div>}>{adminServerMessage(query.error) ?? t("common.projectionError")}</AdminState>;
  return count === 0 ? <AdminState kind="empty" title={emptyTitle}>{emptyHelp}</AdminState> : null;
}

/** The result of the last command. The references let support find it in the history. */
export function AdminCommandResult({ state, successTitle, errorTitle, children }) {
  const { t } = useAdminLocale();
  const receipt = state?.receipt ?? state?.data;
  if (state?.status === "success") return <AdminState title={successTitle ?? t("common.committed")} tone="success">{children ?? t("common.commitMessage")}
    {receipt?.operationId && <span className="admin-freshness">{t("common.reference")}: {receipt.operationId}</span>}</AdminState>;
  if (state?.status === "error") return <AdminState title={errorTitle ?? t("common.rejected")} tone="danger">{state.message || t("common.rejectMessage")}</AdminState>;
  return null;
}

export function AdminDangerConfirmation({ open, title, description, confirmLabel, cancelLabel, busy = false, onCancel, onConfirm }) {
  const { t } = useAdminLocale();
  const id = useId();
  return <AdminModal open={open} busy={busy} onClose={onCancel} className="admin-dialog" role="alertdialog" labelledBy={`${id}-title`} describedBy={`${id}-description`}>
      <h2 id={`${id}-title`}>{title}</h2>
      <div id={`${id}-description`} className="admin-dialog-copy">{description}</div>
      <div className="admin-dialog-actions">
        <button data-initial-focus className="admin-secondary-button" type="button" onClick={onCancel} disabled={busy}>{cancelLabel ?? t("common.cancel")}</button>
        <button className="admin-danger-button" type="button" onClick={onConfirm} disabled={busy}>{busy ? t("common.applying") : confirmLabel ?? t("common.confirm")}</button>
      </div>
  </AdminModal>;
}

/** Confirms one action and asks why. value/onChange hold the reason; optional lets it stay empty. */
export function AdminReasonDialog({ title, children, value, onChange, confirmLabel, danger = false, optional = false, busy, error, onCancel, onConfirm }) {
  const { t } = useAdminLocale();
  const id = useId();
  return <AdminModal open busy={busy} onClose={onCancel} className="admin-dialog" labelledBy={id}>
    <h2 id={id}>{title}</h2>
    <div className="admin-dialog-copy">{children}</div>
    <label className="admin-search-label"><span>{t(optional ? "common.reasonOptional" : "common.reason")}</span>
      <textarea data-initial-focus className="admin-search" rows={3} maxLength={500} required={!optional} disabled={busy} value={value} onChange={(event) => onChange(event.target.value)} /></label>
    {error && <AdminState tone="danger" title={t("common.rejected")}>{error}</AdminState>}
    <div className="admin-dialog-actions">
      <button className="admin-secondary-button" type="button" onClick={onCancel} disabled={busy}>{t("common.cancel")}</button>
      <button className={danger ? "admin-danger-button" : "admin-primary-button"} type="button" onClick={onConfirm} disabled={busy || (!optional && !value.trim())}>{busy ? t("common.applying") : confirmLabel}</button>
    </div>
  </AdminModal>;
}

/** Numbered pages (page/totalPages) or, for a list the server pages by cursor, first page and next page (hasMore). */
export function AdminPagination({ page, totalPages, onPrevious, onNext, onFirst, hasMore, hasFirst = Number(page) > 1 }) {
  const { t } = useAdminLocale();
  if (!totalPages && !hasMore && !hasFirst) return null;
  const canNext = totalPages ? Number(page) < Number(totalPages) : Boolean(hasMore);
  return <nav className="admin-pagination" aria-label={t("pagination.label")}><span>{totalPages ? t("pagination.page", { page, total: totalPages }) : hasMore ? t("pagination.cursor") : ""}</span><div className="admin-pagination-actions">
    {onFirst && <button className="admin-icon-button" type="button" disabled={!hasFirst} onClick={onFirst} aria-label={t("pagination.first")} title={t("pagination.first")}><ChevronsLeft size={16} /></button>}
    {onPrevious && <button className="admin-icon-button" type="button" disabled={!(Number(page) > 1)} onClick={onPrevious} aria-label={t("pagination.previous")} title={t("pagination.previous")}><ChevronLeft size={16} /></button>}
    <button className="admin-icon-button" type="button" disabled={!canNext} onClick={onNext} aria-label={t("pagination.next")} title={t("pagination.next")}><ChevronRight size={16} /></button>
  </div></nav>;
}
