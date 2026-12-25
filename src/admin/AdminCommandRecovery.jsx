import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { cancelUnseenAdminCommandApi, getAdminCommandRecoveryApi } from "../services/admin";
import { AdminDangerConfirmation, AdminPanel, AdminStatusBadge } from "./AdminPrimitives";
import { useAdminCommandRecovery } from "./useAdminCommandRecovery";
import { adminRecoveryJournal, recoveryResponseMatches, unseenRecoveryCanBeCancelled } from "./adminRecoveryJournal";
import { useAdminCapabilities } from "./AdminCapabilitiesContext";
import { invalidateAdminRecoveredCommand } from "./adminQueryClient";
import { useAdminLocale } from "./AdminLocaleContext";
import { adminLabel } from "./adminLabels";

export default function AdminCommandRecovery({ actor, onDisposition }) {
  const { locale, t } = useAdminLocale();
  const recovery = useAdminCommandRecovery(actor);
  const capabilities = useAdminCapabilities();
  const enabled = capabilities?.status === "success" && capabilities.data?.actorUserId === actor
    && capabilities.data.modules?.some((module) => module.key === "admin.commands.recovery" && module.availability === "V2_READ" && module.actions?.includes("lookup"));
  const [result, setResult] = useState(null); const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(null);
  const client = useQueryClient();
  const locator = recovery.locator;
  const visibleResult = result?.actor === actor && (!locator || result.key === locator.key) ? result : null;
  const dispositionEnabled = enabled && capabilities.data.modules?.some((module) => module.key === "admin.commands.disposition"
    && module.availability === "V2_COMMAND" && module.actions?.includes("cancel-unseen"));
  const lookup = async () => {
    if (!locator || busy || !enabled) return;
    const showResult = (value) => setResult({ ...value, actor, key: locator.key });
    setBusy(true); setResult(null);
    try {
      const response = await getAdminCommandRecoveryApi(locator);
      if (recoveryResponseMatches(locator, response) && adminRecoveryJournal.resolve(locator, response.receipt)) {
        showResult({ terminal: true, receipt: response.receipt, message: t(response.state === "COMMITTED" ? "recovery.committed" : "recovery.rejected") });
        await invalidateAdminRecoveredCommand(client, actor, locator.action);
      } else if (adminRecoveryJournal.resolveDisposition(locator, response)) {
        showResult({ terminal: true, disposition: response.disposition, message: t("recovery.cancelled") });
        onDisposition?.();
        await invalidateAdminRecoveredCommand(client, actor, locator.action);
      } else showResult({ canCancelUnseen: unseenRecoveryCanBeCancelled(locator, response), message: t(response?.state === "PENDING" ? "recovery.pending" : "recovery.unknown") });
    } catch (error) {
      showResult({ message: t([401, 403].includes(error.response?.status) ? "recovery.denied" : "recovery.offline") });
    } finally { setBusy(false); }
  };
  const cancelUnseen = async () => {
    setConfirming(null);
    if (!locator || !confirming || !["actor", "action", "targetId", "key", "version"].every((field) => confirming[field] === locator[field])
        || busy || !dispositionEnabled || !visibleResult?.canCancelUnseen) return;
    setBusy(true);
    try {
      const response = await cancelUnseenAdminCommandApi(locator);
      if (adminRecoveryJournal.resolveDisposition(locator, response)) {
        setResult({ actor, key: locator.key, terminal: true, disposition: response.disposition, message: t("recovery.cancelled") });
        onDisposition?.();
        await invalidateAdminRecoveredCommand(client, actor, locator.action);
      } else if (recoveryResponseMatches(locator, response) && adminRecoveryJournal.resolve(locator, response.receipt)) {
        setResult({ actor, key: locator.key, terminal: true, receipt: response.receipt, message: t("recovery.acceptedBeforeCancel") });
        await invalidateAdminRecoveredCommand(client, actor, locator.action);
        onDisposition?.();
      } else setResult({ actor, key: locator.key, message: t("recovery.noDecision") });
    } catch {
      setResult({ actor, key: locator.key, message: t("recovery.cancelUnknown") });
    } finally { setBusy(false); }
  };
  if (!locator && !recovery.blocked && !visibleResult) return null;
  return <div className="admin-recovery"><AdminPanel title={t("recovery.title")} meta={locator ? adminLabel("action", locator.action, locale) : undefined}>
    <div role="status" aria-live="polite">
      {recovery.blocked && <p>{t("recovery.storageBlocked")}</p>}
      {locator && <p>{t("recovery.waiting")}</p>}
      {locator && !enabled && <p>{t("recovery.lookupClosed")}</p>}
      {visibleResult && <p>{visibleResult.message}</p>}
      {visibleResult?.receipt && <p className="admin-recovery-receipt"><AdminStatusBadge tone={visibleResult.receipt.status === "COMMITTED" ? "success" : "danger"}>{t(visibleResult.receipt.status === "COMMITTED" ? "recovery.saved" : "recovery.refused")}</AdminStatusBadge><span>{t("common.reference")}: {visibleResult.receipt.operationId}</span></p>}
      {visibleResult?.disposition && <p className="admin-recovery-receipt"><AdminStatusBadge>{t("recovery.cancelledBadge")}</AdminStatusBadge><span>{t("recovery.decisionId", { id: visibleResult.disposition.operationId })}</span><span>{t("recovery.auditId", { id: visibleResult.disposition.auditId })}</span></p>}
    </div>
    {locator && <button type="button" className="admin-primary-button" disabled={busy || !enabled} onClick={lookup}>{t(busy ? "recovery.looking" : "recovery.lookup")}</button>}
    {locator && visibleResult?.canCancelUnseen && dispositionEnabled && <button type="button" className="admin-text-button" disabled={busy} onClick={() => setConfirming(locator)}>{t("recovery.cancelTitle")}</button>}
    {!locator && visibleResult?.terminal && <button type="button" className="admin-text-button" onClick={() => setResult(null)}>{t("recovery.close")}</button>}
    <AdminDangerConfirmation open={Boolean(confirming)} title={t("recovery.cancelTitle")} description={t("recovery.cancelDescription")} confirmLabel={t("recovery.cancelConfirm")} busy={busy} onCancel={() => setConfirming(null)} onConfirm={() => void cancelUnseen()} />
  </AdminPanel></div>;
}
