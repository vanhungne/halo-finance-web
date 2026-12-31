import { useId } from "react";
import { adminServerMessage } from "./adminCommandOutcome";
import { AdminModal } from "./AdminPrimitives";
import { AdminSkeleton, AdminState } from "./AdminState";

/** Presentation shared by the tabs of the plans page. */
export const Field = ({ label, help, children }) => <label className="admin-search-label"><span>{label}</span>{children}{help && <small className="admin-editor-help">{help}</small>}</label>;

export const Check = ({ label, checked, onChange, disabled }) => <label className="admin-subscription-toggle">
  <input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} /> {label}</label>;

export function CommandNote({ state, x }) {
  // The shared panel at the top already tells about a command whose outcome is unknown.
  if (state.status === "idle" || state.status === "uncertain") return null;
  const title = { loading: x("Đang xử lý", "Working"), success: x("Đã xong", "Done"), error: x("Chưa thực hiện", "Not done") }[state.status];
  return <AdminState live title={title} tone={state.status === "success" ? "success" : state.status === "error" ? "danger" : "neutral"}>{state.message}</AdminState>;
}

export function QueryState({ query, x, empty }) {
  if (query.isPending) return <AdminSkeleton label={x("Đang tải…", "Loading…")} />;
  if (query.isError) return <AdminState tone="danger" title={x("Không tải được", "Could not load")}
    action={<button type="button" className="admin-secondary-button" onClick={() => void query.refetch()}>{x("Thử lại", "Retry")}</button>}>
    {adminServerMessage(query.error) ?? x("Kiểm tra kết nối rồi thử lại.", "Check the connection and try again.")}</AdminState>;
  return Array.isArray(query.data) && query.data.length === 0 ? <AdminState kind="empty" title={empty} /> : null;
}

/** A form in a dialog: closes only when nothing is being sent. */
export function FormDialog({ title, onClose, onSubmit, submitLabel, disabled, command, error, x, children }) {
  const id = useId();
  return <AdminModal open busy={command.busy} onClose={onClose} className="admin-dialog" labelledBy={id}>
    <form className="admin-subscription-editor" onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
      <h2 id={id}>{title}</h2>
      <fieldset className="admin-editor-fields" disabled={command.busy}>{children}</fieldset>
      {error && <AdminState tone="danger" title={x("Kiểm tra lại", "Check this")}>{error}</AdminState>}
      <CommandNote state={command.state} x={x} />
      <div className="admin-dialog-actions">
        <button type="button" className="admin-secondary-button" onClick={onClose} disabled={command.busy}>{x("Đóng", "Close")}</button>
        <button type="submit" className="admin-primary-button" disabled={disabled || command.busy || command.blocked}>{command.busy ? x("Đang gửi…", "Sending…") : submitLabel}</button>
      </div>
    </form>
  </AdminModal>;
}
