import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { createAdminSubscriptionApi, deleteAdminSubscriptionApi, getAdminSubscriptionApi, getAdminSubscriptionCatalogOptionsApi, setAdminSubscriptionStatusApi, updateAdminSubscriptionApi } from "../services/admin";
import { useAdminCapabilities } from "./AdminCapabilitiesContext";
import { useAdminLocale } from "./AdminLocaleContext";
import { adminMessages } from "./adminMessages";
import { adminQueryKey } from "./adminQueryClient";
import { AdminDangerConfirmation, AdminStatusBadge } from "./AdminPrimitives";
import { AdminState } from "./AdminState";
import { buildSubscriptionPayload, formatSubscriptionVnd, subscriptionCommandError } from "./subscriptionCatalog";
import { adminReceiptState } from "./adminCommandOutcome";
import { adminRecoveryJournal, resolveAdminRecovery } from "./adminRecoveryJournal";

const titleKeyForMode = {
  view: "subscriptions.mode.view",
  create: "subscriptions.mode.create",
  edit: "subscriptions.mode.edit",
  delete: "subscriptions.mode.delete",
  status: "subscriptions.mode.status",
};

function resolveFeatureLabel(type, t) {
  const key = `subscriptions.feature.${type}`;
  return Object.hasOwn(adminMessages.vi, key) ? t(key) : type;
}

export default function AdminSubscriptionEditor({ selection, onClose, onCommitted, onBusyChange }) {
  const { t } = useAdminLocale();
  const capabilities = useAdminCapabilities();
  const actorId = capabilities?.data?.actorUserId;
  const readEnabled = capabilities?.status === "success" && capabilities.data?.modules?.some((module) => module.key === "admin.subscriptions.read" && ["V2_READ", "LEGACY_CONTRACT"].includes(module.availability));
  const optionsQuery = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "subscription-options"), queryFn: ({ signal }) => getAdminSubscriptionCatalogOptionsApi({ signal }), enabled: Boolean(actorId && readEnabled && selection.mode === "create"), refetchOnWindowFocus: false, refetchOnReconnect: false });
  const detailQuery = useQuery({ queryKey: adminQueryKey(actorId ?? "anonymous", "subscription-detail", { id: selection.id }), queryFn: ({ signal }) => getAdminSubscriptionApi(selection.id, { signal }), enabled: Boolean(actorId && readEnabled && selection.mode !== "create"), staleTime: 0, refetchOnWindowFocus: false, refetchOnReconnect: false });
  const source = selection.mode === "create" ? optionsQuery : detailQuery;
  const titleKey = titleKeyForMode[selection.mode] ?? "subscriptions.mode.view";
  return <><h2 className="admin-editor-title">{t(titleKey)}</h2>
    {!readEnabled ? <AdminState title={t("subscriptions.noRead")} tone="danger">{t("subscriptions.noReadHelp")}</AdminState>
      : source.isPending || source.isFetching ? <AdminState title={t("subscriptions.loadingDetail")}>{t("subscriptions.loadingDetailHelp")}</AdminState>
        : source.isError ? <AdminState title={t("subscriptions.detailError")} tone="danger" action={<button type="button" className="admin-text-button" onClick={() => source.refetch()}>{t("subscriptions.editorRetry")}</button>}>{t("subscriptions.detailErrorHelp")}</AdminState>
          : <SubscriptionForm key={`${actorId}:${selection.mode}:${selection.id ?? "new"}`} actorId={actorId} selection={selection} plan={detailQuery.data} options={optionsQuery.data} onClose={onClose} onCommitted={onCommitted} onBusyChange={onBusyChange} />}
    {(source.isPending || source.isError || !readEnabled) && <button type="button" className="admin-secondary-button" onClick={onClose}>{t("subscriptions.close")}</button>}
  </>;
}

function SubscriptionForm({ actorId, selection, plan, options, onClose, onCommitted, onBusyChange }) {
  const { mode } = selection;
  const { locale, t } = useAdminLocale();
  const capabilities = useAdminCapabilities();
  const action = mode === "edit" ? "update" : mode === "status" ? (plan?.isActive ? "retire" : "activate") : mode;
  const capabilityKey = mode === "status" ? "admin.subscriptions.mutate" : "admin.subscriptions.crud";
  const commandEnabled = capabilities?.status === "success" && capabilities.data?.actorUserId === actorId && capabilities.data.modules?.some((module) => module.key === capabilityKey && module.availability === "V2_COMMAND" && module.actions?.includes(action));
  const [form, setForm] = useState(() => ({ name: plan?.name ?? "", description: plan?.description ?? "", features: plan?.features?.join("\n") ?? "", price: plan?.price ?? "", durationInDays: String(plan?.durationInDays ?? 30), featurePermissions: [], reason: "", isActive: !plan?.isActive }));
  const [state, setState] = useState({ status: "idle", message: "", receipt: null });
  const [confirming, setConfirming] = useState(false);
  const [newFeature, setNewFeature] = useState("");
  const attemptRef = useRef(null);
  const sendingRef = useRef(false);
  const mountedRef = useRef(true);
  const headingRef = useRef(null);
  const locked = state.status === "loading" || state.status === "uncertain" || state.status === "success";
  const availableFeatures = options?.featureTypes?.filter((type) => !form.featurePermissions.some((permission) => permission.featureType === type)) ?? [];
  useEffect(() => { mountedRef.current = true; headingRef.current?.focus(); return () => { mountedRef.current = false; }; }, []);
  useEffect(() => { onBusyChange(state.status === "loading" || state.status === "uncertain"); }, [onBusyChange, state.status]);
  useEffect(() => {
    if (state.status !== "loading" && state.status !== "uncertain") return undefined;
    const preventLoss = (event) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", preventLoss);
    return () => window.removeEventListener("beforeunload", preventLoss);
  }, [state.status]);
  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }));
  const updatePermission = (type, changes) => setForm((current) => ({ ...current, featurePermissions: current.featurePermissions.map((permission) => permission.featureType === type ? { ...permission, ...changes } : permission) }));
  const submit = async () => {
    if (sendingRef.current || !commandEnabled || mode === "view") return;
    let attempt = attemptRef.current;
    if (!attempt) {
      try {
        if (mode !== "create" && !/^\d+$/.test(plan?.version ?? "")) throw new Error(t("subscriptions.invalidVersion"));
        const idempotencyKey = crypto.randomUUID();
        const expectedVersion = mode === "create" ? "0" : String(plan?.version ?? "");
        const actionName = mode === "create" ? "SUBSCRIPTION_CREATE" : mode === "edit" ? "SUBSCRIPTION_UPDATE" : mode === "delete" ? "SUBSCRIPTION_DELETE" : "SUBSCRIPTION_SET_STATUS";
        attempt = {
          payload: buildSubscriptionPayload(mode, form, options), idempotencyKey, expectedVersion,
          locator: { actor: actorId, action: actionName, targetId: mode === "create" ? null : plan?.id, key: idempotencyKey, version: expectedVersion },
        };
        attemptRef.current = attempt;
      } catch (error) { setState({ status: "error", message: error.message, receipt: null }); return; }
    }
    sendingRef.current = true;
    onBusyChange(true);
    setConfirming(false);
    setState({ status: "loading", message: t("subscriptions.submitting"), receipt: null });
    let sent = false;
    try {
      adminRecoveryJournal.reserve(attempt.locator);
      sent = true;
      const receipt = mode === "create" ? await createAdminSubscriptionApi(attempt.payload, attempt)
        : mode === "edit" ? await updateAdminSubscriptionApi(plan.id, attempt.payload, attempt)
          : mode === "delete" ? await deleteAdminSubscriptionApi(plan.id, attempt.payload, attempt)
            : await setAdminSubscriptionStatusApi(plan.id, attempt.payload, attempt);
      if (!mountedRef.current) return;
      const outcome = adminReceiptState(receipt);
      if (outcome === "uncertain") {
        setState({ status: "uncertain", message: t("subscriptions.uncertain"), receipt: null });
        return;
      }
      resolveAdminRecovery(attempt.locator, receipt);
      attemptRef.current = null;
      setState({ status: outcome, message: outcome === "success" ? t("subscriptions.saved") : t("subscriptions.rejected"), receipt });
      if (outcome === "success") onCommitted(receipt);
    } catch (error) {
      if (!mountedRef.current) return;
      const result = sent ? subscriptionCommandError(error, locale) : { uncertain: false, message: t("subscriptions.notSent") };
      if (!result.uncertain) {
        try {
          const current = adminRecoveryJournal.read(actorId);
          if (current && current.key === attempt.locator.key && current.action === attempt.locator.action) adminRecoveryJournal.clear();
        } catch { /* Storage failure remains fail-closed. */ }
        attemptRef.current = null;
      }
      setState({ status: result.uncertain ? "uncertain" : "error", message: result.message, receipt: null });
    } finally { sendingRef.current = false; }
  };
  const requestSubmit = (event) => { event.preventDefault(); if (mode === "delete" || mode === "status") setConfirming(true); else void submit(); };
  const readOnly = mode !== "create" && mode !== "edit";
  return <div className="admin-subscription-editor">
    <h3 className="admin-editor-heading" ref={headingRef} tabIndex={-1}>{mode === "create" ? t("subscriptions.createHeading") : plan?.name}</h3>
    {mode !== "create" && <div className="admin-subscription-summary"><span className="admin-mono">{formatSubscriptionVnd(plan?.price, locale)}</span><span>{plan?.durationInDays} {t("common.days")}</span><AdminStatusBadge tone={plan?.isActive ? "success" : "neutral"}>{plan?.isActive ? t("subscriptions.active") : t("subscriptions.inactive")}</AdminStatusBadge><span className="admin-freshness">{t("subscriptions.version", { version: plan?.version ?? "" })}</span></div>}
    {mode === "edit" && <p className="admin-editor-help">{t("subscriptions.editProtection")}</p>}
    {mode === "delete" && <p className="admin-editor-help">{t("subscriptions.deleteProtection")}</p>}
    {mode === "create" && <p className="admin-editor-help">{t("subscriptions.createHelp")}</p>}
    <form onSubmit={requestSubmit}>
      {!readOnly && <fieldset disabled={locked || !commandEnabled} className="admin-editor-fields">
        <div className="admin-form-grid"><label className="admin-search-label">{t("subscriptions.name")}<input className="admin-search" required maxLength={255} value={form.name} onChange={(event) => setField("name", event.target.value)} /></label>
          {mode === "create" && <>
            <label className="admin-search-label"><span id="admin-subscription-price-label">{t("subscriptions.priceVnd")}</span><input className="admin-search admin-mono" inputMode="numeric" pattern="[0-9]+" required value={form.price} onChange={(event) => setField("price", event.target.value)} aria-labelledby="admin-subscription-price-label" aria-describedby="admin-subscription-price-help" /><small id="admin-subscription-price-help">{t("subscriptions.maximumPrice", { price: formatSubscriptionVnd(options?.maximumPrice, locale) })}</small></label>
            <label className="admin-search-label"><span id="admin-subscription-duration-label">{t("subscriptions.durationDays")}</span><input className="admin-search" inputMode="numeric" pattern="[0-9]+" required value={form.durationInDays} onChange={(event) => setField("durationInDays", event.target.value)} aria-labelledby="admin-subscription-duration-label" aria-describedby="admin-subscription-duration-help" /><small id="admin-subscription-duration-help">{t("subscriptions.durationRange", { min: options?.minimumDurationInDays ?? "", max: options?.maximumDurationInDays ?? "" })}</small></label>
          </>}
        </div>
        <div className="admin-form-grid"><label className="admin-search-label">{t("subscriptions.descriptionField")}<textarea className="admin-search" rows={3} maxLength={500} value={form.description} onChange={(event) => setField("description", event.target.value)} /></label><label className="admin-search-label">{t("subscriptions.featureLabelsField")}<textarea className="admin-search" rows={3} value={form.features} onChange={(event) => setField("features", event.target.value)} /><small>{t("subscriptions.featureLabelsHelp")}</small></label></div>
        {mode === "create" && <><h3 className="admin-editor-heading">{t("subscriptions.featurePermissions")}</h3><div className="admin-toolbar"><label className="admin-search-label"><span id="admin-subscription-feature-label">{t("subscriptions.addPermission")}</span><select className="admin-search" aria-labelledby="admin-subscription-feature-label" value={newFeature} onChange={(event) => setNewFeature(event.target.value)}><option value="">{t("subscriptions.chooseFeature")}</option>{availableFeatures.map((type) => <option key={type} value={type}>{resolveFeatureLabel(type, t)}</option>)}</select></label><button className="admin-text-button" type="button" disabled={!newFeature || !availableFeatures.includes(newFeature)} onClick={() => { setField("featurePermissions", [...form.featurePermissions, { featureType: newFeature, isEnabled: true, maxLimit: "" }]); setNewFeature(""); }}><Plus size={15} aria-hidden="true" /> {t("subscriptions.add")}</button></div>
          {form.featurePermissions.length === 0 ? <p className="admin-editor-help">{t("subscriptions.noPermissionsSelected")}</p> : <div className="admin-subscription-grants">{form.featurePermissions.map((permission) => <div className="admin-subscription-grant" key={permission.featureType}><label className="admin-subscription-toggle"><input type="checkbox" checked={permission.isEnabled} onChange={(event) => updatePermission(permission.featureType, { isEnabled: event.target.checked })} />{resolveFeatureLabel(permission.featureType, t)}</label><label className="admin-search-label">{t("subscriptions.limit")}<input className="admin-search" inputMode="numeric" pattern="[0-9]*" placeholder={t("subscriptions.noLimit")} value={permission.maxLimit} onChange={(event) => updatePermission(permission.featureType, { maxLimit: event.target.value })} /></label><button type="button" className="admin-icon-button" aria-label={t("subscriptions.removePermission", { feature: resolveFeatureLabel(permission.featureType, t) })} onClick={() => setField("featurePermissions", form.featurePermissions.filter((item) => item.featureType !== permission.featureType))}><Trash2 size={15} aria-hidden="true" /></button></div>)}</div>}
        </>}
      </fieldset>}
      {mode === "view" && <><p className="admin-editor-help">{plan?.description || t("subscriptions.noDescription")}</p><h3 className="admin-editor-heading">{t("subscriptions.displayLabels")}</h3>{plan?.features?.length ? <ul className="admin-subscription-labels">{plan.features.map((feature, index) => <li key={`${index}:${feature}`}>{feature}</li>)}</ul> : <p className="admin-editor-help">{t("subscriptions.noLabels")}</p>}</>}
      {mode !== "create" && <><h3 className="admin-editor-heading">{t("subscriptions.currentPermissions")}</h3>{plan?.featurePermissions?.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{t("subscriptions.feature")}</th><th>{t("subscriptions.permission")}</th><th>{t("subscriptions.limit")}</th></tr></thead><tbody>{plan.featurePermissions.map((permission) => <tr key={permission.featureType}><td data-label={t("subscriptions.feature")}>{resolveFeatureLabel(permission.featureType, t)}</td><td data-label={t("subscriptions.permission")}>{permission.isEnabled ? t("subscriptions.granted") : t("subscriptions.notGranted")}</td><td data-label={t("subscriptions.limit")} className="admin-mono">{permission.maxLimit ?? t("subscriptions.noLimit")}</td></tr>)}</tbody></table></div> : <p className="admin-editor-help">{t("subscriptions.noPermissions")}</p>}</>}
      {mode !== "view" && mode !== "create" && <div className="admin-form-grid"><label className="admin-search-label">{t("subscriptions.reasonOptional")}<textarea className="admin-search" rows={2} maxLength={500} value={form.reason} disabled={locked || !commandEnabled} onChange={(event) => setField("reason", event.target.value)} /></label></div>}
      {state.status !== "idle" && <div aria-live="polite"><AdminState title={state.status === "success" ? t("subscriptions.completed") : state.status === "loading" ? t("subscriptions.processing") : state.status === "uncertain" ? t("subscriptions.checkResult") : t("subscriptions.notExecuted")} tone={state.status === "success" ? "success" : state.status === "error" ? "danger" : "neutral"}>{state.message}{state.receipt && <div className="admin-freshness">{t("subscriptions.operationId")} <span className="admin-mono">{state.receipt.operationId}</span> · {t("subscriptions.auditId")} <span className="admin-mono">{state.receipt.auditId}</span></div>}</AdminState></div>}
      {mode !== "view" && !commandEnabled && <AdminState title={t("subscriptions.commandUnavailable")}>{t("subscriptions.commandUnavailableHelp")}</AdminState>}
      <div className="admin-dialog-actions"><button className="admin-secondary-button" type="button" onClick={onClose} disabled={state.status === "loading" || state.status === "uncertain"}>{t("subscriptions.close")}</button>{mode !== "view" && commandEnabled && state.status !== "success" && <button className={mode === "delete" ? "admin-danger-button" : "admin-primary-button"} type="submit" disabled={state.status === "loading"}>{state.status === "loading" ? t("subscriptions.processingButton") : state.status === "uncertain" ? t("subscriptions.retrySame") : mode === "create" ? t("subscriptions.createButton") : mode === "edit" ? t("subscriptions.saveButton") : mode === "delete" ? t("subscriptions.deleteButton") : plan?.isActive ? t("subscriptions.retireButton") : t("subscriptions.activateButton")}</button>}</div>
    </form>
    <AdminDangerConfirmation open={confirming} title={mode === "delete" ? t("subscriptions.deleteConfirm") : plan?.isActive ? t("subscriptions.retireConfirm") : t("subscriptions.activateConfirm")} description={t("subscriptions.confirmDescription", { name: plan?.name ?? "" })} confirmLabel={mode === "delete" ? t("subscriptions.deleteButton") : t("common.confirm")} cancelLabel={t("subscriptions.back")} onCancel={() => setConfirming(false)} onConfirm={() => void submit()} />
  </div>;
}
