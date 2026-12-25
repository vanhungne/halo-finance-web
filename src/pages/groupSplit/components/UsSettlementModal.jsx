import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Copy, CreditCard, Wallet, X } from 'lucide-react';
import { useLanguage } from '../../../contexts/LanguageContext.jsx';
import { getGroupSplitMessage } from '../../../i18n/groupSplitMessages.js';
import {
  US_SETTLEMENT_METHODS,
  formatMoney,
  getUsSettlementMethod,
  getUsSettlementMethodLabel,
  minorUnitsToInputString,
} from '../groupSplitLogic';

export default function UsSettlementModal({
  isOpen,
  onClose,
  reimbursement,
  fromParticipant,
  toParticipant,
  currency = 'USD',
  initialMethod,
  onUpdateParticipantBank,
  onConfirmPaid,
  isReadOnly = false,
}) {
  const { lang, isEnglish } = useLanguage();
  const dialogRef = useRef(null);
  const [copiedField, setCopiedField] = useState(null);
  const [selectedMethod, setSelectedMethod] = useState(
    initialMethod || toParticipant?.paymentMethod || 'ZELLE'
  );
  const [isEditingHandle, setIsEditingHandle] = useState(false);
  const [draftMethod, setDraftMethod] = useState(toParticipant?.paymentMethod || 'ZELLE');
  const [draftHandle, setDraftHandle] = useState(toParticipant?.paymentHandle || '');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (isOpen && dialog && !dialog.open) {
      dialog.showModal();
      dialog.scrollTop = 0;
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const nextMethod = initialMethod || toParticipant?.paymentMethod || 'ZELLE';
    setSelectedMethod(nextMethod);
    setDraftMethod(toParticipant?.paymentMethod || nextMethod);
    setDraftHandle(toParticipant?.paymentHandle || '');
    setIsEditingHandle(false);
    setCopiedField(null);
  }, [isOpen, initialMethod, toParticipant]);

  if (!isOpen || !reimbursement || !toParticipant || !fromParticipant) return null;

  const amount = reimbursement.amount;
  const methodMeta = getUsSettlementMethod(selectedMethod);
  const savedHandle = (toParticipant.paymentHandle || '').trim();
  const transferMemo = `${isEnglish ? 'Settle' : 'Quyết toán'}: ${fromParticipant.name} → ${toParticipant.name}`;

  const handleCopy = (text, fieldName) => {
    if (!text) return;
    navigator.clipboard?.writeText(String(text));
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2200);
  };

  const handleSavePaymentDetails = (event) => {
    event.preventDefault();
    if (isReadOnly) return;
    const nextHandle = draftMethod === 'CASH' ? '' : draftHandle.trim();
    onUpdateParticipantBank?.(toParticipant.id, {
      paymentMethod: draftMethod,
      paymentHandle: nextHandle,
    });
    setSelectedMethod(draftMethod);
    setIsEditingHandle(false);
  };

  const draftMeta = getUsSettlementMethod(draftMethod);

  return (
    <dialog
      ref={dialogRef}
      lang={lang}
      aria-label={getGroupSplitMessage(lang, 'usSettlementTitle')}
      onClose={onClose}
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      className="group-vietqr-dialog m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto overscroll-contain rounded-3xl border border-slate-100 bg-white p-0 shadow-2xl backdrop:bg-slate-900/60 backdrop:backdrop-blur-sm"
    >
      <div className="space-y-4 p-5 sm:p-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Wallet className="w-4 h-4 text-blue-600" aria-hidden="true" />
            <span>{getGroupSplitMessage(lang, 'usSettlementTitle')}</span>
          </h3>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label={isEnglish ? 'Close' : 'Đóng'}
            className="grid size-9 place-items-center rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Who pays whom summary pill */}
        <div className="grid grid-cols-2 items-center gap-x-3 gap-y-2 rounded-2xl border border-slate-200/80 bg-slate-50 p-3 text-xs sm:flex sm:justify-between sm:gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className="w-7 h-7 rounded-lg text-white font-bold flex items-center justify-center text-xs shrink-0"
              style={{ backgroundColor: fromParticipant.avatarColor || '#ef4444' }}
            >
              {fromParticipant.name.charAt(0).toUpperCase()}
            </div>
            <span className="min-w-0 font-semibold text-slate-800 [overflow-wrap:anywhere]">{fromParticipant.name}</span>
          </div>

          <div className="col-span-2 row-start-2 flex shrink-0 items-center justify-center gap-1.5 font-bold text-blue-600">
            <span>{formatMoney(amount, currency, lang)}</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          </div>

          <div className="col-start-2 row-start-1 flex min-w-0 items-center justify-end gap-2">
            <span className="min-w-0 font-semibold text-slate-800 [overflow-wrap:anywhere]">{toParticipant.name}</span>
            <div
              className="w-7 h-7 rounded-lg text-white font-bold flex items-center justify-center text-xs shrink-0"
              style={{ backgroundColor: toParticipant.avatarColor || '#10b981' }}
            >
              {toParticipant.name.charAt(0).toUpperCase()}
            </div>
          </div>
        </div>

        {/* US Payment Method Options Grid */}
        <div>
          <span className="block text-xs font-semibold text-slate-600 mb-2">
            {getGroupSplitMessage(lang, 'paymentMethodLabel')}
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2" role="group" aria-label={getGroupSplitMessage(lang, 'paymentMethodLabel')}>
            {US_SETTLEMENT_METHODS.map(option => {
              const active = selectedMethod === option.code;
              const isPreferred = toParticipant.paymentMethod === option.code;
              return (
                <button
                  key={option.code}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedMethod(option.code)}
                  className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'border-blue-600 bg-blue-50 text-blue-900 ring-1 ring-blue-600'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{getUsSettlementMethodLabel(option.code, lang)}</span>
                  {isPreferred && (
                    <span className="text-[10px] font-medium text-emerald-700">
                      {isEnglish ? 'Preferred' : 'Ưu tiên'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Recipient Handle & Copy Card */}
        {isEditingHandle && !isReadOnly ? (
          <form onSubmit={handleSavePaymentDetails} className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-blue-600" />
                <span>
                  {isEnglish
                    ? `Payment details for ${toParticipant.name}`
                    : `Tài khoản nhận của ${toParticipant.name}`}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setIsEditingHandle(false)}
                className="text-xs text-slate-500 hover:text-slate-700 cursor-pointer"
              >
                {isEnglish ? 'Cancel' : 'Hủy'}
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {getGroupSplitMessage(lang, 'paymentMethodLabel')}
              </label>
              <select
                value={draftMethod}
                onChange={e => setDraftMethod(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-blue-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {US_SETTLEMENT_METHODS.map(opt => (
                  <option key={opt.code} value={opt.code}>
                    {getUsSettlementMethodLabel(opt.code, lang)}
                  </option>
                ))}
              </select>
            </div>

            {draftMeta.requiresHandle && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  {getGroupSplitMessage(lang, 'paymentHandleLabel')}
                </label>
                <input
                  type="text"
                  placeholder={isEnglish ? draftMeta.placeholderEn : draftMeta.placeholderVi}
                  value={draftHandle}
                  onChange={e => setDraftHandle(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-blue-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm cursor-pointer"
              >
                {getGroupSplitMessage(lang, 'savePaymentInfo')}
              </button>
            </div>
          </form>
        ) : (
          <div className="group-vietqr-details bg-slate-50/80 rounded-2xl p-3.5 border border-slate-200/80 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">{getGroupSplitMessage(lang, 'paymentMethodLabel')}:</span>
              <span className="font-bold text-slate-800">
                {getUsSettlementMethodLabel(selectedMethod, lang)}
              </span>
            </div>

            {methodMeta.requiresHandle && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 shrink-0">{getGroupSplitMessage(lang, 'paymentHandleLabel')}:</span>
                {savedHandle ? (
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono font-bold text-sm text-slate-900 truncate">{savedHandle}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(savedHandle, 'handle')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer shrink-0"
                    >
                      {copiedField === 'handle' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{getGroupSplitMessage(lang, 'copiedHandle')}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{getGroupSplitMessage(lang, 'copyHandle')}</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <span className="text-slate-500 italic text-right">
                    {isReadOnly
                      ? getGroupSplitMessage(lang, 'readOnlyNoPaymentInfo')
                      : getGroupSplitMessage(lang, 'noHandleConfigured')}
                  </span>
                )}
              </div>
            )}

            <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
              <span className="text-slate-500">{isEnglish ? 'Amount:' : 'Số tiền:'}</span>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-blue-600">{formatMoney(amount, currency, lang)}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(minorUnitsToInputString(amount, currency), 'amount')}
                  className="p-1 rounded-md hover:bg-white text-slate-500 hover:text-blue-600 transition-colors cursor-pointer"
                  title={getGroupSplitMessage(lang, 'copyAmount')}
                >
                  {copiedField === 'amount' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="shrink-0 text-slate-500">{isEnglish ? 'Note:' : 'Ghi chú:'}</span>
              <div className="flex items-center gap-2 min-w-0">
                <span className="truncate font-medium text-slate-700">{transferMemo}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(transferMemo, 'memo')}
                  className="p-1 rounded-md hover:bg-white text-slate-500 hover:text-blue-600 transition-colors cursor-pointer shrink-0"
                  title={isEnglish ? 'Copy note' : 'Chép ghi chú'}
                >
                  {copiedField === 'memo' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {!isReadOnly && (
              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setDraftMethod(toParticipant.paymentMethod || selectedMethod);
                    setDraftHandle(toParticipant.paymentHandle || '');
                    setIsEditingHandle(true);
                  }}
                  className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  {getGroupSplitMessage(lang, 'editPaymentInfo')}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Footer Actions */}
        {!isReadOnly && (
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="min-h-10 rounded-xl bg-slate-100 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-200 cursor-pointer"
            >
              {isEnglish ? 'Close' : 'Đóng'}
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirmPaid?.(reimbursement, {
                  settlementMethod: selectedMethod,
                  paymentHandle: selectedMethod === 'CASH' ? '' : savedHandle,
                });
                dialogRef.current?.close();
              }}
              className="min-h-10 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700 shadow-sm cursor-pointer"
            >
              {getGroupSplitMessage(lang, 'markAsPaid')} ({getUsSettlementMethodLabel(selectedMethod, lang)})
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}
