import React, { useState, useEffect, useId, useRef } from 'react';
import { X, Plus, Trash2, AlertCircle, ChevronDown, ChevronUp, CreditCard, Landmark, Wallet } from 'lucide-react';
import { useLanguage } from '../../../contexts/LanguageContext.jsx';
import { getGroupSplitMessage } from '../../../i18n/groupSplitMessages.js';
import {
  AVATAR_COLORS,
  US_SETTLEMENT_METHODS,
  getUsSettlementMethod,
  getUsSettlementMethodLabel,
} from '../groupSplitLogic';
import { VIETNAM_BANKS } from '../vietnamBanks';
import './groupForm.css';
import './expenseForm.css';

const CURRENCY_PRESETS = [
  { code: 'VND', name: 'Đồng Việt Nam (VND)', nameEn: 'Vietnamese Dong (VND)' },
  { code: 'USD', name: 'Đô la Mỹ (USD)', nameEn: 'US Dollar (USD)' },
  { code: 'EUR', name: 'Euro (EUR)', nameEn: 'Euro (EUR)' },
  { code: 'GBP', name: 'Bảng Anh (GBP)', nameEn: 'British Pound (GBP)' },
  { code: 'CAD', name: 'Đô la Canada (CAD)', nameEn: 'Canadian Dollar (CAD)' },
  { code: 'AUD', name: 'Đô la Úc (AUD)', nameEn: 'Australian Dollar (AUD)' },
  { code: 'JPY', name: 'Yên Nhật (JPY)', nameEn: 'Japanese Yen (JPY)' },
  { code: 'CNY', name: 'Nhân dân tệ (CNY)', nameEn: 'Chinese Yuan (CNY)' },
  { code: 'THB', name: 'Baht Thái (THB)', nameEn: 'Thai Baht (THB)' },
  { code: 'KRW', name: 'Won Hàn Quốc (KRW)', nameEn: 'South Korean Won (KRW)' },
  { code: 'SGD', name: 'Đô la Singapore (SGD)', nameEn: 'Singapore Dollar (SGD)' },
];

export default function GroupFormModal({
  isOpen,
  onClose,
  onSave,
  groupToEdit = null,
  inline = false
}) {
  const { lang, isEnglish } = useLanguage();
  const isEditMode = !!groupToEdit;
  const hasExpenses = isEditMode && (groupToEdit?.expenses || []).length > 0;
  const fieldId = useId(), dialogRef = useRef(null), nameRef = useRef(null), errorRef = useRef(null);

  const formRef = useRef(null);
  const closeRef = useRef(null);

  const defaultNewCurrency = isEnglish ? 'USD' : 'VND';
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState(defaultNewCurrency);
  const [information, setInformation] = useState('');
  const [participants, setParticipants] = useState([
    { name: '' },
    { name: '' },
    { name: '' }
  ]);
  const [expandedPaymentIndex, setExpandedPaymentIndex] = useState(null);

  const [errorMsg, setErrorMsg] = useState('');
  const [showNotes, setShowNotes] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (groupToEdit) {
      setName(groupToEdit.name || '');
      setCurrency(groupToEdit.currency || 'VND');
      setInformation(groupToEdit.information || '');
      setShowNotes(!!groupToEdit.information);
      const existingParts = (groupToEdit.participants || []).map(p => ({
        id: p.id,
        name: p.name,
        avatarColor: p.avatarColor,
        bankCode: p.bankCode || '',
        bankAccount: p.bankAccount || '',
        bankAccountName: p.bankAccountName || '',
        paymentMethod: p.paymentMethod || '',
        paymentHandle: p.paymentHandle || '',
      }));
      setParticipants(existingParts.length > 0 ? existingParts : [{ name: '' }, { name: '' }]);
    } else {
      setName('');
      setCurrency(isEnglish ? 'USD' : 'VND');
      setInformation('');
      setShowNotes(false);
      setParticipants([
        { name: '' },
        { name: '' },
        { name: '' }
      ]);
    }
    setExpandedPaymentIndex(null);
    setErrorMsg('');
  }, [isOpen, groupToEdit, isEnglish]);

  useEffect(() => {
    if (!isOpen || !dialogRef.current) return;
    const dialog = dialogRef.current, previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    const frame = requestAnimationFrame(() => {
      const target = window.matchMedia('(min-width: 640px)').matches ? nameRef.current : closeRef.current;
      target?.focus({ preventScroll: true });
    });
    return () => {
      cancelAnimationFrame(frame);
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [isOpen]);

  useEffect(() => {
    if (!errorMsg) return;
    errorRef.current?.focus({ preventScroll: true });
    errorRef.current?.scrollIntoView({ block: 'nearest' });
  }, [errorMsg]);

  if (!isOpen) return null;

  const isVndCurrency = currency === 'VND';

  const handleAddParticipant = () => {
    setParticipants(prev => [
      ...prev,
      { name: '', bankCode: '', bankAccount: '', bankAccountName: '', paymentMethod: '', paymentHandle: '' }
    ]);
    requestAnimationFrame(() => formRef.current?.querySelector(`input[data-participant-index="${participants.length}"]`)?.focus());
  };

  const handleUpdateParticipantField = (index, field, val) => {
    setParticipants(prev => prev.map((participant, position) => (
      position === index ? { ...participant, [field]: val } : participant
    )));
  };

  const handleRemoveParticipant = (index) => {
    if (participants.length <= 1) {
      setErrorMsg(isEnglish ? 'A group requires at least 1 member.' : 'Nhóm cần ít nhất 1 thành viên');
      return;
    }
    const targetId = participants[index]?.id;
    if (targetId && Array.isArray(groupToEdit?.expenses)) {
      const usedInExpense = groupToEdit.expenses.some(exp =>
        exp.paidById === targetId ||
        (Array.isArray(exp.payers) && exp.payers.some(p => p.participantId === targetId && (Number(p.amount) || 0) > 0)) ||
        (Array.isArray(exp.paidFor) && exp.paidFor.some(pf => pf.participantId === targetId && (Number(pf.shares) || 0) > 0))
      );
      if (usedInExpense) {
        setErrorMsg(isEnglish
          ? 'Cannot remove a member who already participates in recorded expenses.'
          : 'Không thể xóa thành viên đã phát sinh giao dịch trong nhóm.');
        return;
      }
    }
    setErrorMsg('');
    setParticipants(prev => prev.filter((_, idx) => idx !== index));
    if (expandedPaymentIndex === index) setExpandedPaymentIndex(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!name.trim()) {
      setErrorMsg(isEnglish ? 'Please enter a name for your group.' : 'Vui lòng nhập tên nhóm của bạn');
      return;
    }

    const normalizedParts = participants
      .map((p, idx) => ({
        id: p.id || ('p-' + (idx + 1) + '-' + Math.random().toString(36).substring(2, 6)),
        name: (p.name || '').trim(),
        avatarColor: p.avatarColor || AVATAR_COLORS[idx % AVATAR_COLORS.length],
        bankCode: p.bankCode || '',
        bankAccount: (p.bankAccount || '').trim(),
        bankAccountName: (p.bankAccountName || '').trim().toUpperCase(),
        paymentMethod: p.paymentMethod || '',
        paymentHandle: p.paymentMethod === 'CASH' ? '' : (p.paymentHandle || '').trim(),
      }));
    const validParts = normalizedParts.filter(p => p.name.length > 0);

    if (validParts.length === 0) {
      setErrorMsg(isEnglish ? 'Please enter a name for at least 1 member.' : 'Vui lòng nhập tên cho ít nhất 1 thành viên');
      return;
    }

    const namesSet = new Set();
    for (const p of validParts) {
      const lower = p.name.toLowerCase();
      if (namesSet.has(lower)) {
        setErrorMsg(isEnglish
          ? `Member name "${p.name}" is duplicated. Please give each member a distinct name.`
          : `Tên "${p.name}" bị trùng lặp. Vui lòng đặt tên khác nhau cho mỗi thành viên.`);
        return;
      }
      namesSet.add(lower);
    }

    const effectiveCurrency = hasExpenses ? (groupToEdit.currency || 'VND') : (currency.trim() || defaultNewCurrency);

    const saved = onSave({
      ...(isEditMode ? { id: groupToEdit.id } : {}),
      name: name.trim(),
      currency: effectiveCurrency,
      information: information.trim(),
      participants: validParts
    });

    if (saved === null || saved === false) {
      setErrorMsg(isEnglish ? 'Could not save group. Please try again.' : 'Chưa lưu được nhóm. Vui lòng thử lại.');
      return;
    }

    if (!inline) onClose();
  };

  const form = (
    <form ref={formRef} onSubmit={handleSubmit} noValidate>
      <header className={inline ? 'group-form-header' : 'expense-dialog-header'}>
        <h2 id={`${fieldId}-title`}>
          {inline
            ? (isEnglish ? 'Group details' : 'Thông tin nhóm')
            : isEditMode
              ? (isEnglish ? 'Edit group' : 'Chỉnh sửa nhóm')
              : (isEnglish ? 'Create group' : 'Tạo nhóm')}
        </h2>
        {!inline && (
          <button
            ref={closeRef}
            type="button"
            className="expense-icon-button"
            onClick={onClose}
            aria-label={isEnglish ? 'Close' : 'Đóng'}
          >
            <X size={20} aria-hidden="true" />
          </button>
        )}
      </header>

      <div className={inline ? 'group-form-body' : 'expense-dialog-body'}>
        {errorMsg && (
          <div ref={errorRef} className="group-form-error" role="alert" tabIndex={-1}>
            <AlertCircle size={16} aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}
        <div className="group-form-fields">
          <div className="group-form-field">
            <label htmlFor={`${fieldId}-name`}>
              {isEnglish ? 'Group name' : 'Tên nhóm'} <span aria-hidden="true">*</span>
            </label>
            <input
              ref={nameRef}
              id={`${fieldId}-name`}
              type="text"
              required
              placeholder={isEnglish ? 'e.g. NYC Weekend Trip' : 'Ví dụ: Du lịch Đà Lạt'}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className="group-form-field">
            <label htmlFor={`${fieldId}-currency`}>{isEnglish ? 'Currency' : 'Tiền tệ'}</label>
            <select
              id={`${fieldId}-currency`}
              value={currency}
              disabled={hasExpenses}
              onChange={(event) => setCurrency(event.target.value)}
            >
              {!CURRENCY_PRESETS.some(item => item.code === currency) && (
                <option value={currency}>
                  {currency} · {isEnglish ? 'Current unit' : 'Đơn vị đang dùng'}
                </option>
              )}
              {CURRENCY_PRESETS.map(item => (
                <option key={item.code} value={item.code}>
                  {isEnglish ? item.nameEn : item.name}
                </option>
              ))}
            </select>
            {hasExpenses && (
              <p className="group-form-hint">
                {getGroupSplitMessage(lang, 'currencyLockedHint')}
              </p>
            )}
          </div>
        </div>

        <div className="group-form-notes">
          <button
            type="button"
            className={inline ? 'group-form-note-toggle' : 'expense-text-button expense-notes-toggle self-start'}
            aria-expanded={showNotes}
            aria-controls={`${fieldId}-notes`}
            onClick={() => setShowNotes(value => !value)}
          >
            {!inline && <ChevronDown size={15} aria-hidden="true" />}
            {showNotes
              ? (isEnglish ? 'Hide notes' : 'Ẩn ghi chú')
              : (isEnglish ? 'Add notes (optional)' : 'Thêm ghi chú (không bắt buộc)')}
          </button>
          {showNotes && (
            <textarea
              id={`${fieldId}-notes`}
              aria-label={isEnglish ? 'Group notes' : 'Ghi chú nhóm'}
              rows={2}
              placeholder={isEnglish ? 'Itinerary, locations, or shared group notes' : 'Lịch trình, địa điểm hoặc lưu ý cho nhóm'}
              value={information}
              onChange={(event) => setInformation(event.target.value)}
            />
          )}
        </div>

        <section className="group-form-members" aria-labelledby={`${fieldId}-members`}>
          <div className="group-form-member-header">
            <div>
              <h3 id={`${fieldId}-members`}>
                {isEnglish ? 'Members' : 'Thành viên'} <span>({participants.length})</span>
              </h3>
              <p className="group-form-hint">
                {isVndCurrency
                  ? getGroupSplitMessage(lang, 'paymentDrawerHintVnd')
                  : getGroupSplitMessage(lang, 'paymentDrawerHintUs')}
              </p>
            </div>
            <button type="button" className="group-form-add" onClick={handleAddParticipant}>
              <Plus size={16} aria-hidden="true" /> {isEnglish ? 'Add member' : 'Thêm thành viên'}
            </button>
          </div>
          <div className="group-form-member-list">
            {participants.map((item, index) => {
              const isExpanded = expandedPaymentIndex === index;
              const hasVndBank = !!(item.bankCode && item.bankAccount);
              const hasUsPayment = !!(item.paymentMethod && (item.paymentMethod === 'CASH' || item.paymentHandle));
              const isConfigured = isVndCurrency ? hasVndBank : hasUsPayment;
              const currentUsMethod = item.paymentMethod || 'ZELLE';
              const usMethodMeta = getUsSettlementMethod(currentUsMethod);

              let badgeLabel;
              if (isVndCurrency) {
                badgeLabel = hasVndBank
                  ? `${item.bankCode} •••${item.bankAccount.slice(-3)}`
                  : getGroupSplitMessage(lang, 'addBankShort');
              } else {
                badgeLabel = hasUsPayment
                  ? getUsSettlementMethodLabel(item.paymentMethod, lang)
                  : getGroupSplitMessage(lang, 'addPaymentShort');
              }

              return (
                <div key={item.id || index} className="group-form-member-block">
                  <div className="group-form-member">
                    <span className="group-form-member-index" aria-hidden="true">{index + 1}</span>
                    <input
                      type="text"
                      aria-label={isEnglish ? `Member ${index + 1} name` : `Tên thành viên ${index + 1}`}
                      data-participant-index={index}
                      placeholder={isEnglish ? `Member ${index + 1} name` : `Tên thành viên ${index + 1}`}
                      value={item.name}
                      autoComplete="off"
                      onChange={(event) => handleUpdateParticipantField(index, 'name', event.target.value)}
                    />
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedPaymentIndex(isExpanded ? null : index)}
                      className={`group-form-payment-toggle${isConfigured ? ' is-configured' : ''}`}
                      title={isVndCurrency
                        ? (isEnglish ? 'Configure receiving bank account' : 'Cài đặt STK ngân hàng nhận VietQR')
                        : getGroupSplitMessage(lang, 'paymentMethodLabel')}
                    >
                      {isVndCurrency
                        ? (hasVndBank ? <Landmark size={13} aria-hidden="true" /> : <CreditCard size={13} aria-hidden="true" />)
                        : <Wallet size={13} aria-hidden="true" />}
                      <span>{badgeLabel}</span>
                      {isExpanded ? <ChevronUp size={13} aria-hidden="true" /> : <ChevronDown size={13} aria-hidden="true" />}
                    </button>
                    <button
                      type="button"
                      className="group-form-remove"
                      disabled={participants.length <= 1}
                      onClick={() => handleRemoveParticipant(index)}
                      aria-label={isEnglish
                        ? `Remove member ${item.name || index + 1}`
                        : `Xóa thành viên ${item.name || index + 1}`}
                    >
                      <Trash2 size={17} aria-hidden="true" />
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="group-form-payment-drawer">
                      {isVndCurrency ? (
                        <>
                          <div className="group-form-payment-grid">
                            <label className="expense-field">
                              <span>{isEnglish ? 'Bank' : 'Ngân hàng'}</span>
                              <select
                                value={item.bankCode || 'VCB'}
                                onChange={(e) => handleUpdateParticipantField(index, 'bankCode', e.target.value)}
                              >
                                {VIETNAM_BANKS.map(b => (
                                  <option key={b.code} value={b.code}>
                                    {b.shortName} ({b.code})
                                  </option>
                                ))}
                              </select>
                            </label>
                            <label className="expense-field">
                              <span>{isEnglish ? 'Account number' : 'Số tài khoản'}</span>
                              <input
                                type="text"
                                placeholder={isEnglish ? 'Account number...' : 'Nhập số tài khoản...'}
                                value={item.bankAccount || ''}
                                onChange={(e) => {
                                  const nextAcc = e.target.value;
                                  handleUpdateParticipantField(index, 'bankAccount', nextAcc);
                                  if (!item.bankCode && nextAcc.trim()) {
                                    handleUpdateParticipantField(index, 'bankCode', 'VCB');
                                  }
                                }}
                              />
                            </label>
                          </div>
                          <label className="expense-field">
                            <span>{isEnglish ? 'Account holder (no accents)' : 'Tên chủ tài khoản (không dấu)'}</span>
                            <input
                              type="text"
                              placeholder={isEnglish ? 'e.g. NGUYEN VAN A' : 'VD: NGUYEN VAN A'}
                              value={item.bankAccountName || ''}
                              onChange={(e) => handleUpdateParticipantField(index, 'bankAccountName', e.target.value.toUpperCase())}
                            />
                          </label>
                        </>
                      ) : (
                        <div className="group-form-payment-grid">
                          <label className="expense-field">
                            <span>{getGroupSplitMessage(lang, 'paymentMethodLabel')}</span>
                            <select
                              value={currentUsMethod}
                              onChange={(e) => handleUpdateParticipantField(index, 'paymentMethod', e.target.value)}
                            >
                              {US_SETTLEMENT_METHODS.map(opt => (
                                <option key={opt.code} value={opt.code}>
                                  {getUsSettlementMethodLabel(opt.code, lang)}
                                </option>
                              ))}
                            </select>
                          </label>
                          {usMethodMeta.requiresHandle && (
                            <label className="expense-field">
                              <span>{getGroupSplitMessage(lang, 'paymentHandleLabel')}</span>
                              <input
                                type="text"
                                placeholder={isEnglish ? usMethodMeta.placeholderEn : usMethodMeta.placeholderVi}
                                value={item.paymentHandle || ''}
                                onChange={(e) => {
                                  const nextHandle = e.target.value;
                                  handleUpdateParticipantField(index, 'paymentHandle', nextHandle);
                                  if (!item.paymentMethod && nextHandle.trim()) {
                                    handleUpdateParticipantField(index, 'paymentMethod', 'ZELLE');
                                  }
                                }}
                              />
                            </label>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <footer className={inline ? 'group-form-footer' : 'expense-dialog-footer'}>
        <div>
          <button type="button" className={inline ? 'group-form-cancel' : 'expense-cancel'} onClick={onClose}>
            {isEnglish ? 'Cancel' : 'Hủy'}
          </button>
          <button type="submit" className={inline ? 'group-form-submit' : 'expense-submit'}>
            {isEditMode
              ? (isEnglish ? 'Save changes' : 'Lưu thay đổi')
              : (isEnglish ? 'Create group' : 'Tạo nhóm')}
          </button>
        </div>
      </footer>
    </form>
  );

  if (inline) {
    return (
      <div role="region" aria-labelledby={`${fieldId}-title`} className="group-form-inline mx-auto my-6 max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-white">
        {form}
      </div>
    );
  }

  return (
    <dialog
      ref={dialogRef}
      className="expense-dialog group-form-dialog"
      aria-labelledby={`${fieldId}-title`}
      lang={lang}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onKeyDown={(event) => {
        if (event.key !== 'Tab') return;
        const controls = [...event.currentTarget.querySelectorAll('button:not([disabled]), input, select:not([disabled]), textarea')]
          .filter(control => control.getClientRects().length > 0);
        const first = controls[0], last = controls.at(-1);
        const focused = document.activeElement;
        if (event.shiftKey && (focused === first || !controls.includes(focused))) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && (focused === last || !controls.includes(focused))) {
          event.preventDefault();
          first?.focus();
        }
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
      }}
    >
      {form}
    </dialog>
  );
}
