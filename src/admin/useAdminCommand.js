import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { adminCommandMessage, adminReceiptState } from "./adminCommandOutcome";
import { useAdminLocale } from "./AdminLocaleContext";
import { invalidateAdminRecoveredCommand } from "./adminQueryClient";
import { adminRecoveryJournal, resolveAdminRecovery } from "./adminRecoveryJournal";
import { useAdminCommandRecovery } from "./useAdminCommandRecovery";

const idle = { status: "idle", message: "", receipt: null };

/** Sends one admin command at a time. Its identity is saved before it leaves, so an answer that never arrives is settled by the shared
 *  "Kết quả thao tác" panel; until then nothing else can be sent. */
export function useAdminCommand(actorId) {
  const { locale, t } = useAdminLocale();
  const language = locale === "en" ? "en-US" : "vi-VN";
  const client = useQueryClient();
  const recovery = useAdminCommandRecovery(actorId);
  const [state, setState] = useState(idle);
  const sending = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const show = useCallback((next) => { if (mounted.current) setState(next); }, []);
  const blocked = recovery.blocked || Boolean(recovery.locator);

  // send(command) makes the request; resolves to its answer when the server committed it, otherwise to null with the reason in `state`.
  const run = useCallback(async ({ action, targetId = null, version, send, done }) => {
    if (sending.current || !actorId) return null;
    const locator = { actor: actorId, action, targetId, key: crypto.randomUUID(), version: version === undefined ? "0" : String(version) };
    sending.current = true;
    show({ status: "loading", message: t("command.sending") });
    let sent = false;
    try {
      adminRecoveryJournal.reserve(locator);
      sent = true;
      const answer = await send({ idempotencyKey: locator.key, expectedVersion: version === undefined ? undefined : locator.version, language });
      const receipt = answer?.receipt ?? answer;
      const outcome = adminReceiptState(receipt);
      if (outcome === "uncertain" || !resolveAdminRecovery(locator, receipt)) {
        show({ status: "uncertain", message: t("command.uncertain") });
        return null;
      }
      if (outcome === "error") { show({ status: "error", message: t("command.rejected"), receipt }); return null; }
      await invalidateAdminRecoveredCommand(client, actorId, action).catch(() => {});
      show({ status: "success", message: done ?? t("command.saved"), receipt });
      return answer;
    } catch (error) {
      const result = sent ? adminCommandMessage(error, locale) : { uncertain: false,
        message: t("command.blocked") };
      if (sent && !result.uncertain) {
        try { if (adminRecoveryJournal.read(actorId)?.key === locator.key) adminRecoveryJournal.clear(); } catch { /* The next read blocks writes while storage is unavailable. */ }
      }
      show({ status: result.uncertain ? "uncertain" : "error", message: result.message });
      return null;
    } finally { sending.current = false; }
  }, [actorId, client, language, locale, show, t]);
  const reset = useCallback(() => setState(idle), []);
  useEffect(() => {
    if (state.status !== "loading") return undefined;
    const preventLoss = (event) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", preventLoss);
    return () => window.removeEventListener("beforeunload", preventLoss);
  }, [state.status]);
  return { state, run, reset, busy: state.status === "loading", blocked };
}
