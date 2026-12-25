import React, { useId, useMemo, useRef, useState } from 'react';
import { Check, Copy, FileSpreadsheet, MessageSquare, QrCode, Wallet } from 'lucide-react';
import dayjs from 'dayjs';
import { useLanguage } from '../../../contexts/LanguageContext.jsx';
import { getGroupSplitMessage } from '../../../i18n/groupSplitMessages.js';
import {
  SPLIT_MODES,
  US_SETTLEMENT_METHODS,
  exportGroupToCSV,
  formatMoney,
  formatSettlementMessage,
  getUsSettlementMethodLabel,
  isSettlement,
} from '../groupSplitLogic';
import VietQrModal from './VietQrModal';
import UsSettlementModal from './UsSettlementModal';

const actionClass = 'inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600 cursor-pointer';

export default function SettleUpTab({ group, balances, reimbursements, onSaveExpense, onDeleteExpense, onUpdateParticipantBank }) {
  const { lang, isEnglish } = useLanguage();
  const [qrModalData, setQrModalData] = useState(null);
  const [usModalData, setUsModalData] = useState(null);
  const [selectedMethods, setSelectedMethods] = useState({});
  const [copiedHandleKey, setCopiedHandleKey] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const [actionStatus, setActionStatus] = useState('');
  const messageDialog = useRef(null);
  const messageField = useRef(null);
  const headingId = useId();
  const messageTitleId = useId();
  const isReadOnly = !!group.isReadOnly;
  const currency = group.currency || 'VND';
  const isVndGroup = currency === 'VND';
  const settlements = (group.expenses || []).filter(isSettlement);
  const participantsMap = useMemo(() => new Map(
    (group.participants || []).map(participant => [participant.id, participant])
  ), [group.participants]);

  const settlementMessage = useMemo(
    () => formatSettlementMessage(group, balances, reimbursements, lang),
    [group, balances, reimbursements, lang],
  );

  const handleCopySettlementMessage = async () => {
    try {
      await navigator.clipboard.writeText(settlementMessage);
      setCopyStatus(isEnglish ? 'Copied settlement summary.' : 'Đã sao chép nội dung.');
    } catch {
      messageField.current?.focus();
      messageField.current?.select();
      setCopyStatus(isEnglish
        ? 'Could not copy automatically. Please copy the selected text.'
        : 'Không sao chép tự động được. Hãy sao chép phần nội dung đã chọn.');
    }
  };

  const handleCopyHandle = (key, handleText) => {
    if (!handleText) return;
    navigator.clipboard?.writeText(String(handleText));
    setCopiedHandleKey(key);
    setTimeout(() => setCopiedHandleKey(prev => (prev === key ? '' : prev)), 2200);
  };

  const handleRecordRepayment = (reimbursement, paymentMeta = null) => {
    if (isReadOnly) return;

    const { from, to, amount } = reimbursement;
    const fallbackMember = isEnglish ? 'Member' : 'Thành viên';
    const fromParticipant = participantsMap.get(from);
    const toParticipant = participantsMap.get(to);
    const fromName = fromParticipant?.name || fallbackMember;
    const toName = toParticipant?.name || fallbackMember;

    const rowKey = `${from}-${to}`;
    const chosenMethod = !isVndGroup
      ? (paymentMeta?.settlementMethod || selectedMethods[rowKey] || toParticipant?.paymentMethod || 'ZELLE')
      : undefined;
    const chosenHandle = !isVndGroup
      ? (paymentMeta?.paymentHandle !== undefined
          ? paymentMeta.paymentHandle
          : (chosenMethod === 'CASH' ? '' : (toParticipant?.paymentHandle || '').trim()))
      : undefined;
    const methodLabel = chosenMethod ? getUsSettlementMethodLabel(chosenMethod, lang) : '';

    const confirmText = isEnglish
      ? `Confirm that ${fromName} paid ${formatMoney(amount, currency, lang)} to ${toName}${methodLabel ? ` via ${methodLabel}` : ''}?`
      : `Xác nhận ${fromName} đã trả ${formatMoney(amount, currency, lang)} cho ${toName}${methodLabel ? ` qua ${methodLabel}` : ''}?`;
    if (!window.confirm(confirmText)) return;

    const saved = onSaveExpense({
      kind: 'settlement',
      title: isEnglish ? `[Settlement] ${fromName} paid ${toName}` : `[Quyết toán] ${fromName} trả cho ${toName}`,
      amount,
      paidById: from,
      date: new Date().toISOString().slice(0, 10),
      category: 'other',
      splitMode: SPLIT_MODES.BY_AMOUNT,
      paidFor: [{ participantId: to, shares: amount }],
      ...(chosenMethod ? { settlementMethod: chosenMethod } : {}),
      ...(chosenHandle ? { paymentHandle: chosenHandle } : {}),
      notes: isEnglish
        ? `Recorded debt settlement between ${fromName} and ${toName}${methodLabel ? ` (${methodLabel}${chosenHandle ? `: ${chosenHandle}` : ''})` : ''}`
        : `Ghi nhận quyết toán công nợ giữa ${fromName} và ${toName}${methodLabel ? ` (${methodLabel}${chosenHandle ? `: ${chosenHandle}` : ''})` : ''}`
    });
    setActionStatus(saved
      ? ''
      : (isEnglish
        ? 'Could not record settlement. Check the current balances and try again.'
        : 'Chưa lưu được khoản quyết toán. Hãy kiểm tra số dư rồi thử lại.'));
  };

  return (
    <section aria-labelledby={headingId} className="rounded-xl border border-slate-200 bg-white p-4 text-slate-700 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2 id={headingId} className="text-lg font-semibold text-slate-900 sm:text-xl">
            {isEnglish ? 'Suggested transfers' : 'Các khoản cần chuyển'}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {isEnglish
              ? 'Suggested transfers to settle all group balances in the fewest steps.'
              : 'Gợi ý ai cần chuyển tiền cho ai để cân bằng chi phí nhóm.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-x-1">
          <button
            type="button"
            onClick={() => { setCopyStatus(''); messageDialog.current?.showModal(); }}
            className={actionClass}
          >
            <MessageSquare className="size-4" aria-hidden="true" />
            {isEnglish ? 'Summary text' : 'Mẫu gửi'}
          </button>
          <button type="button" onClick={() => exportGroupToCSV(group, lang)} className={actionClass}>
            <FileSpreadsheet className="size-4" aria-hidden="true" />
            {isEnglish ? 'Download CSV' : 'Tải CSV'}
          </button>
        </div>
      </div>
      <dialog
        ref={messageDialog}
        lang={lang}
        aria-labelledby={messageTitleId}
        className="m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-xl backdrop:bg-slate-900/55 sm:p-6"
      >
        <h3 id={messageTitleId} className="text-base font-semibold">
          {isEnglish ? 'Settlement summary' : 'Mẫu gửi'}
        </h3>
        <p className="mt-1 text-sm text-slate-600">
          {isEnglish ? 'Copy this summary to send to group members.' : 'Sao chép nội dung để gửi cho các thành viên.'}
        </p>
        <textarea
          ref={messageField}
          aria-label={isEnglish ? 'Settlement summary text' : 'Nội dung quyết toán'}
          readOnly
          value={settlementMessage}
          className="mt-4 h-[clamp(9rem,55dvh,30rem)] w-full resize-y rounded-xl border border-slate-300 bg-slate-50 p-3 text-base leading-relaxed text-slate-800 sm:text-sm"
        />
        <p role="status" className="mt-2 text-sm text-slate-700">{copyStatus}</p>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => messageDialog.current?.close()}
            className="min-h-11 rounded-xl bg-slate-100 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            {isEnglish ? 'Close' : 'Đóng'}
          </button>
          <button
            type="button"
            onClick={handleCopySettlementMessage}
            className="min-h-11 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            {isEnglish ? 'Copy summary' : 'Sao chép nội dung'}
          </button>
        </div>
      </dialog>

      {reimbursements.length ? (
        <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
          {reimbursements.map(reimbursement => {
            const { from, to, amount } = reimbursement;
            const rowKey = `${from}-${to}`;
            const fallbackName = isEnglish ? 'Member' : 'Thành viên';
            const fromParticipant = participantsMap.get(from) || { name: fallbackName };
            const toParticipant = participantsMap.get(to) || { name: fallbackName };
            const activeUsMethod = selectedMethods[rowKey] || toParticipant.paymentMethod || 'ZELLE';
            const recipientHandle = (toParticipant.paymentHandle || '').trim();

            return (
              <li key={rowKey} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 py-2.5 text-sm lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1.25fr)]">
                <div className="col-start-1 row-start-1 self-center py-1.5 text-slate-800 [overflow-wrap:anywhere]">
                  <p>
                    <strong>{fromParticipant.name}</strong> {isEnglish ? 'owes' : 'cần trả cho'} <strong>{toParticipant.name}</strong>
                  </p>
                  {!isVndGroup && recipientHandle && activeUsMethod !== 'CASH' && (
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-slate-800">
                        {getUsSettlementMethodLabel(toParticipant.paymentMethod || activeUsMethod, lang)}: {recipientHandle}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyHandle(rowKey, recipientHandle)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer"
                      >
                        {copiedHandleKey === rowKey ? (
                          <>
                            <Check className="size-3 text-emerald-600" aria-hidden="true" />
                            <span>{getGroupSplitMessage(lang, 'copiedHandle')}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="size-3" aria-hidden="true" />
                            <span>{getGroupSplitMessage(lang, 'copyHandle')}</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
                <span className="col-start-2 row-start-1 max-w-36 self-center py-2 text-right font-semibold tabular-nums text-slate-900 [overflow-wrap:anywhere] sm:max-w-56 lg:text-center">
                  {formatMoney(amount, currency, lang)}
                </span>
                <div className="col-span-2 -ml-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 lg:col-span-1 lg:col-start-3 lg:row-start-1 lg:ml-0 lg:justify-end">
                  {!isVndGroup && (
                    <select
                      aria-label={getGroupSplitMessage(lang, 'paymentMethodLabel')}
                      value={activeUsMethod}
                      onChange={event => setSelectedMethods(prev => ({ ...prev, [rowKey]: event.target.value }))}
                      className="min-h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                    >
                      {US_SETTLEMENT_METHODS.map(opt => (
                        <option key={opt.code} value={opt.code}>
                          {getUsSettlementMethodLabel(opt.code, lang)}
                        </option>
                      ))}
                    </select>
                  )}
                  {!isReadOnly && (
                    <button type="button" onClick={() => handleRecordRepayment(reimbursement)} className={`${actionClass} text-emerald-800 underline underline-offset-4`}>
                      <strong className="font-bold">{isEnglish ? 'Mark as paid' : 'Ghi nhận đã trả'}</strong>
                    </button>
                  )}
                  {isVndGroup ? (
                    <button
                      type="button"
                      onClick={() => setQrModalData({ reimbursement, fromParticipant, toParticipant })}
                      className={actionClass}
                    >
                      <QrCode className="size-4" aria-hidden="true" />
                      {isEnglish ? 'VietQR code' : 'Mã VietQR'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setUsModalData({ reimbursement, initialMethod: activeUsMethod })}
                      className={actionClass}
                    >
                      <Wallet className="size-4" aria-hidden="true" />
                      {getGroupSplitMessage(lang, 'usSettlementButton')}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-4 border-t border-slate-100 pt-4 text-sm text-slate-700">
          {isEnglish ? 'No transfers needed.' : 'Không có khoản nào cần chuyển.'}
        </p>
      )}
      <p role="status" className="text-sm text-slate-700 empty:hidden">{actionStatus}</p>
      {settlements.length > 0 && (
        <details className="mt-4 border-t border-slate-100 pt-2 text-sm">
          <summary className="w-fit cursor-pointer rounded py-2 font-medium">
            {isEnglish ? `Settled (${settlements.length})` : `Đã quyết toán (${settlements.length})`}
          </summary>
          <ul className="divide-y divide-slate-100">
            {settlements.map(entry => {
              const fallbackName = isEnglish ? 'Member' : 'Thành viên';
              const from = participantsMap.get(entry.paidById)?.name || fallbackName;
              const to = participantsMap.get(entry.paidFor?.[0]?.participantId)?.name || fallbackName;
              const date = entry.date ? dayjs(entry.date) : null;
              const methodBadge = entry.settlementMethod
                ? getUsSettlementMethodLabel(entry.settlementMethod, lang)
                : '';
              return (
                <li key={entry.id} className="flex flex-wrap items-center justify-between gap-x-3 py-2 [overflow-wrap:anywhere]">
                  <span>
                    <strong>{from}</strong> {isEnglish ? 'paid' : 'đã trả cho'} <strong>{to}</strong>
                    {methodBadge && (
                      <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-700">
                        {getGroupSplitMessage(lang, 'settledVia')} {methodBadge}
                        {entry.paymentHandle ? ` (${entry.paymentHandle})` : ''}
                      </span>
                    )}
                    {date?.isValid() && (
                      <time className="ml-2 text-xs text-slate-600" dateTime={date.format('YYYY-MM-DD')}>
                        {isEnglish ? date.locale('en').format('MMM DD, YYYY') : date.format('DD/MM/YYYY')}
                      </time>
                    )}
                  </span>
                  <strong className="tabular-nums">{formatMoney(entry.amount, currency, lang)}</strong>
                  {!isReadOnly && (
                    <button
                      type="button"
                      className={actionClass}
                      onClick={() => {
                        const undoConfirm = isEnglish
                          ? `Undo settlement of ${formatMoney(entry.amount, currency, lang)} from ${from} to ${to}?`
                          : `Hủy ghi nhận ${from} đã trả ${formatMoney(entry.amount, currency, lang)} cho ${to}?`;
                        if (window.confirm(undoConfirm)) {
                          setActionStatus(onDeleteExpense(entry.id)
                            ? ''
                            : (isEnglish
                              ? 'Could not undo settlement. Please try again.'
                              : 'Chưa hủy được khoản quyết toán. Vui lòng thử lại.'));
                        }
                      }}
                    >
                      {isEnglish ? 'Undo' : 'Hủy ghi nhận'}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </details>
      )}
      {isVndGroup && qrModalData && (
        <VietQrModal
          isOpen={!!qrModalData}
          onClose={() => setQrModalData(null)}
          reimbursement={qrModalData.reimbursement}
          fromParticipant={participantsMap.get(qrModalData.reimbursement.from)}
          toParticipant={participantsMap.get(qrModalData.reimbursement.to)}
          currency={currency}
          onUpdateParticipantBank={onUpdateParticipantBank}
          isReadOnly={isReadOnly}
        />
      )}
      {!isVndGroup && usModalData && (
        <UsSettlementModal
          isOpen={!!usModalData}
          onClose={() => setUsModalData(null)}
          reimbursement={usModalData.reimbursement}
          fromParticipant={participantsMap.get(usModalData.reimbursement.from)}
          toParticipant={participantsMap.get(usModalData.reimbursement.to)}
          currency={currency}
          initialMethod={usModalData.initialMethod}
          onUpdateParticipantBank={onUpdateParticipantBank}
          onConfirmPaid={handleRecordRepayment}
          isReadOnly={isReadOnly}
        />
      )}
    </section>
  );
}
