import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronDown, Globe, Plus, X } from 'lucide-react';
import { useLanguage } from '../../../contexts/LanguageContext.jsx';
import CurrencyPicker from '../../tools/CurrencyPicker';
import { decimal, multiply, numberText } from '../../tools/toolsMath.mjs';
import {
  CATEGORIES,
  EXPENSE_CATEGORY_ICONS,
  SPLIT_MODES,
  POPULAR_CURRENCIES,
  formatMoney,
  getCategoryName,
  getCurrencyMinorScale,
  minorUnitsToInputString,
  parseMoneyToMinorUnits,
} from '../groupSplitLogic';
import './expenseForm.css';

const QUICK_AMOUNTS_VND = [50000, 100000, 500000, 1000000];
const QUICK_AMOUNTS_USD_CENTS = [
  { minor: 500, label: '+$5' },
  { minor: 1000, label: '+$10' },
  { minor: 2000, label: '+$20' },
  { minor: 5000, label: '+$50' },
  { minor: 10000, label: '+$100' },
];
const QUICK_AMOUNTS_MINOR_2 = [500, 1000, 2000, 5000, 10000];
const QUICK_AMOUNTS_ZERO_OTHER = [500, 1000, 5000, 10000];

const VND_CURRENCY_OPTION = {
  code: 'VND',
  name: 'Đồng Việt Nam (₫)',
  nameEn: 'Vietnamese Dong (₫)',
  defaultRate: 1,
  usdRate: 0.000039,
  flag: '🇻🇳',
};

function getDefaultForeignRate(fromCode, toCode, allCurrencies) {
  const fromItem = allCurrencies.find(c => c.code === fromCode);
  if (!fromItem) return '1';
  if (toCode === 'VND') return String(fromItem.defaultRate || 1);
  if (toCode === 'USD') return String(fromItem.usdRate || Number(((fromItem.defaultRate || 1) / 25400).toPrecision(4)));
  const toItem = allCurrencies.find(c => c.code === toCode);
  if (!toItem || !toItem.defaultRate) return '1';
  return String(Number(((fromItem.defaultRate || 1) / toItem.defaultRate).toPrecision(4)));
}

function formatDraft(value, useDotDecimal = false) {
  if (value === '' || value === null || value === undefined) return '';
  const str = String(value);
  const [whole, fraction] = str.split('.');
  const thousandsSep = useDotDecimal ? ',' : '.';
  const decimalSep = useDotDecimal ? '.' : ',';
  const formattedWhole = whole.replace(/\B(?=(\d{3})+(?!\d))/g, thousandsSep);
  return formattedWhole + (fraction === undefined ? '' : decimalSep + fraction);
}

function AmountInput({ value, onValueChange, precision = 0, useDotDecimal = false, ...props }) {
  const handleChange = event => {
    const field = event.currentTarget;
    const thousandsChar = useDotDecimal ? ',' : '.';
    let raw;
    if (useDotDecimal) {
      raw = field.value.replace(/[$\s,]/g, '');
    } else {
      raw = field.value.replaceAll('.', '').replace(',', '.');
    }
    if (!/^\d{0,15}(?:\.\d*)?$/.test(raw)) return;
    if (raw.includes('.') && (!precision || raw.split('.')[1].length > precision)) return;
    const charactersBeforeCaret = field.value
      .slice(0, field.selectionStart ?? field.value.length)
      .split('')
      .filter(ch => ch !== thousandsChar && ch !== '$' && ch !== ' ')
      .length;
    onValueChange(raw.startsWith('.') ? '0' + raw : raw);
    requestAnimationFrame(() => {
      if (document.activeElement !== field) return;
      let caret = 0;
      let count = 0;
      while (caret < field.value.length && count < charactersBeforeCaret) {
        if (field.value[caret] !== thousandsChar) count++;
        caret++;
      }
      field.setSelectionRange(caret, caret);
    });
  };

  return (
    <input
      {...props}
      type="text"
      inputMode={precision ? 'decimal' : 'numeric'}
      value={formatDraft(value, useDotDecimal)}
      onChange={handleChange}
    />
  );
}

export default function ExpenseModal({
  isOpen,
  onClose,
  onSave,
  group,
  expenseToEdit
}) {
  const { lang, isEnglish } = useLanguage();
  const participants = useMemo(() => group?.participants || [], [group?.participants]);
  const currency = group?.currency || 'VND';
  const minorScale = getCurrencyMinorScale(currency);
  const useDotDecimal = minorScale > 0 || isEnglish;
  const moneyPrecision = minorScale;
  const moneyPlaceholder = minorScale === 2 ? '0.00' : '0';

  const splitOptions = useMemo(() => (isEnglish
    ? [
        [SPLIT_MODES.EVENLY, 'Evenly'],
        [SPLIT_MODES.BY_AMOUNT, 'By exact amount'],
        [SPLIT_MODES.BY_PERCENTAGE, 'By percentage'],
        [SPLIT_MODES.BY_SHARES, 'By shares'],
      ]
    : [
        [SPLIT_MODES.EVENLY, 'Chia đều'],
        [SPLIT_MODES.BY_AMOUNT, 'Theo số tiền'],
        [SPLIT_MODES.BY_PERCENTAGE, 'Theo phần trăm'],
        [SPLIT_MODES.BY_SHARES, 'Theo tỷ lệ phần'],
      ]), [isEnglish]);

  const allCurrencyDefinitions = useMemo(() => [...POPULAR_CURRENCIES, VND_CURRENCY_OPTION], []);

  const foreignCurrencyOptions = useMemo(() => (
    allCurrencyDefinitions
      .filter(item => item.code !== currency)
      .map(item => ({
        ...item,
        name: isEnglish ? (item.nameEn || item.name) : item.name,
      }))
  ), [allCurrencyDefinitions, currency, isEnglish]);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [payerMode, setPayerMode] = useState('single'); // 'single' | 'multiple'
  const [paidById, setPaidById] = useState('');
  const [payers, setPayers] = useState([]); // [{ participantId, amount: inputString }]
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState('food');
  const [splitMode, setSplitMode] = useState(SPLIT_MODES.EVENLY);
  const [paidFor, setPaidFor] = useState([]);
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [showNotes, setShowNotes] = useState(false);
  const [newCategories, setNewCategories] = useState([]);
  const [addingCategory, setAddingCategory] = useState(false);
  const [categoryName, setCategoryName] = useState('');
  const [categoryIcon, setCategoryIcon] = useState(EXPENSE_CATEGORY_ICONS[0]);
  const [categoryError, setCategoryError] = useState('');
  const dialogRef = useRef(null);
  const titleId = useId();
  const categoryOptions = [...CATEGORIES, ...(group.expenseCategories || []), ...newCategories];

  // Foreign currency quick converter
  const defaultForeignCode = currency === 'VND' ? 'THB' : (currency === 'EUR' ? 'USD' : 'EUR');
  const [showCurrencyConverter, setShowCurrencyConverter] = useState(false);
  const [foreignCurrency, setForeignCurrency] = useState(defaultForeignCode);
  const [foreignAmount, setForeignAmount] = useState('');
  const [customExchangeRate, setCustomExchangeRate] = useState(() =>
    getDefaultForeignRate(defaultForeignCode, currency, allCurrencyDefinitions)
  );

  useEffect(() => {
    if (!isOpen) return;

    const initialForeign = currency === 'VND' ? 'THB' : (currency === 'EUR' ? 'USD' : 'EUR');
    setForeignCurrency(initialForeign);
    setCustomExchangeRate(getDefaultForeignRate(initialForeign, currency, allCurrencyDefinitions));

    if (expenseToEdit) {
      const editMode = expenseToEdit.splitMode || SPLIT_MODES.EVENLY;
      setTitle(expenseToEdit.title || '');
      setAmount(expenseToEdit.amount ? minorUnitsToInputString(expenseToEdit.amount, currency) : '');
      const isMulti = Array.isArray(expenseToEdit.payers) && expenseToEdit.payers.length > 1;
      setPayerMode(isMulti ? 'multiple' : 'single');
      setPaidById(expenseToEdit.paidById || (participants[0]?.id || ''));
      if (isMulti) {
        setPayers(participants.map(p => {
          const found = expenseToEdit.payers.find(item => item.participantId === p.id);
          return {
            participantId: p.id,
            amount: found && Number(found.amount) > 0 ? minorUnitsToInputString(found.amount, currency) : ''
          };
        }));
      } else {
        const defaultPid = expenseToEdit.paidById || participants[0]?.id;
        setPayers(participants.map(p => ({
          participantId: p.id,
          amount: p.id === defaultPid && expenseToEdit.amount
            ? minorUnitsToInputString(expenseToEdit.amount, currency)
            : ''
        })));
      }
      setDate(expenseToEdit.date || new Date().toISOString().slice(0, 10));
      setCategory(expenseToEdit.category || 'food');
      setSplitMode(editMode);
      if (Array.isArray(expenseToEdit.paidFor) && expenseToEdit.paidFor.length > 0) {
        setPaidFor(expenseToEdit.paidFor.map(item => ({
          ...item,
          shares: editMode === SPLIT_MODES.BY_AMOUNT
            ? (Number(item.shares) > 0 ? minorUnitsToInputString(item.shares, currency) : '')
            : item.shares
        })));
      } else {
        setPaidFor(participants.map(p => ({ participantId: p.id, shares: 1 })));
      }
      setNotes(expenseToEdit.notes || '');
    } else {
      setTitle('');
      setAmount('');
      setPayerMode('single');
      const defaultId = participants[0]?.id || '';
      setPaidById(defaultId);
      setPayers(participants.map(p => ({ participantId: p.id, amount: '' })));
      setDate(new Date().toISOString().slice(0, 10));
      setCategory('food');
      setSplitMode(SPLIT_MODES.EVENLY);
      setPaidFor(participants.map(p => ({ participantId: p.id, shares: 1 })));
      setNotes('');
    }
    setErrorMsg('');
    setShowNotes(false);
    setShowCurrencyConverter(false);
    setForeignAmount('');
    setNewCategories([]);
    setAddingCategory(false);
    setCategoryName('');
    setCategoryIcon(EXPENSE_CATEGORY_ICONS[0]);
    setCategoryError('');
  }, [isOpen, expenseToEdit, participants, currency, allCurrencyDefinitions]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [isOpen]);

  if (!isOpen) return null;

  const parsedAmount = parseMoneyToMinorUnits(amount, currency);

  const handleQuickAddMinorUnits = (addedMinorUnits) => {
    const nextMinor = Math.max(0, parsedAmount) + addedMinorUnits;
    setAmount(minorUnitsToInputString(nextMinor, currency));
  };

  const handleUpdatePayerAmount = (participantId, value) => {
    setPayers(previous => previous.some(payer => payer.participantId === participantId)
      ? previous.map(payer => payer.participantId === participantId ? { ...payer, amount: value } : payer)
      : [...previous, { participantId, amount: value }]);
  };

  const handleSplitPaymentEvenly = () => {
    if (participants.length === 0 || parsedAmount <= 0) return;
    const share = Math.floor(parsedAmount / participants.length);
    let rem = parsedAmount;
    const newPayers = participants.map((p, idx) => {
      const isLast = idx === participants.length - 1;
      const amt = isLast ? rem : share;
      rem -= amt;
      return { participantId: p.id, amount: minorUnitsToInputString(amt, currency) };
    });
    setPayers(newPayers);
  };

  const sumPayers = payers.reduce((sum, p) => sum + parseMoneyToMinorUnits(p.amount, currency), 0);
  const diffPayers = parsedAmount - sumPayers;

  const handleToggleParticipantEvenly = (pId) => {
    const exists = paidFor.some(item => item.participantId === pId);
    if (exists) {
      if (paidFor.length === 1) return;
      setPaidFor(paidFor.filter(item => item.participantId !== pId));
    } else {
      setPaidFor([...paidFor, { participantId: pId, shares: 1 }]);
    }
  };

  const handleSelectAllParticipants = () => {
    setPaidFor(participants.map(p => ({ participantId: p.id, shares: 1 })));
  };

  const handleSplitModeChange = (nextMode) => {
    setSplitMode(nextMode);
    if (nextMode === SPLIT_MODES.EVENLY) {
      setPaidFor(participants.map(p => ({ participantId: p.id, shares: 1 })));
    } else if (nextMode === SPLIT_MODES.BY_SHARES) {
      setPaidFor(participants.map(p => ({ participantId: p.id, shares: 1 })));
    } else if (nextMode === SPLIT_MODES.BY_AMOUNT) {
      if (parsedAmount > 0 && participants.length > 0) {
        const share = Math.floor(parsedAmount / participants.length);
        let rem = parsedAmount;
        setPaidFor(participants.map((p, idx) => {
          const isLast = idx === participants.length - 1;
          const amt = isLast ? rem : share;
          rem -= amt;
          return { participantId: p.id, shares: minorUnitsToInputString(amt, currency) };
        }));
      } else {
        setPaidFor(participants.map(p => ({ participantId: p.id, shares: '' })));
      }
    } else if (nextMode === SPLIT_MODES.BY_PERCENTAGE) {
      setPaidFor(participants.map(p => ({ participantId: p.id, shares: '' })));
    }
  };

  const handleUpdateShare = (pId, value) => {
    const updated = paidFor.map(item => {
      if (item.participantId === pId) {
        return { ...item, shares: value };
      }
      return item;
    });

    if (!updated.some(item => item.participantId === pId)) {
      updated.push({ participantId: pId, shares: value });
    }

    setPaidFor(updated);
  };

  let convertedMinorUnits = 0;
  try {
    const cleanForeign = foreignAmount.replace(/\.$/, '');
    const cleanRate = customExchangeRate.replace(/\.$/, '');
    if (cleanForeign && cleanRate) {
      const product = multiply(decimal(cleanForeign), decimal(cleanRate));
      const majorText = numberText(product, minorScale, 'en').replaceAll(',', '');
      convertedMinorUnits = parseMoneyToMinorUnits(majorText, currency);
    }
  } catch {
    convertedMinorUnits = 0;
  }
  const convertedDisplay = formatMoney(convertedMinorUnits, currency, lang);

  const handleAddCategory = () => {
    const name = categoryName.trim();
    if (!name) {
      setCategoryError(isEnglish ? 'Enter a category name.' : 'Nhập tên danh mục.');
      return;
    }
    const lowerName = name.toLocaleLowerCase(isEnglish ? 'en-US' : 'vi-VN');
    if (categoryOptions.some(option => (
      option.name.toLocaleLowerCase('vi-VN') === lowerName ||
      (option.nameEn && option.nameEn.toLocaleLowerCase('en-US') === lowerName)
    ))) {
      setCategoryError(isEnglish ? 'This category already exists in the group.' : 'Danh mục này đã có trong nhóm.');
      return;
    }
    const id = 'custom-' + crypto.getRandomValues(new Uint32Array(2)).join('-');
    setNewCategories(previous => [...previous, { id, name, icon: categoryIcon, color: 'bg-slate-100 text-slate-700' }]);
    setCategory(id);
    setAddingCategory(false);
    setCategoryName('');
    setCategoryError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!title.trim()) {
      setErrorMsg(isEnglish ? 'Please enter an expense title.' : 'Vui lòng nhập tên khoản chi tiêu');
      return;
    }

    if (!Number.isSafeInteger(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg(isEnglish ? 'Enter an amount greater than 0 within the supported range.' : 'Nhập số tiền lớn hơn 0 trong phạm vi hỗ trợ.');
      return;
    }

    let finalPayers = [];
    let finalPaidById = paidById;

    if (payerMode === 'multiple') {
      const activePayers = payers
        .map(p => ({ participantId: p.participantId, amount: parseMoneyToMinorUnits(p.amount, currency) }))
        .filter(p => p.amount > 0);
      if (activePayers.length === 0) {
        setErrorMsg(isEnglish ? 'Please enter an amount for at least one payer.' : 'Vui lòng nhập số tiền cho ít nhất 1 người thanh toán');
        return;
      }
      if (diffPayers !== 0) {
        setErrorMsg(isEnglish
          ? `Total paid (${formatMoney(sumPayers, group.currency, lang)}) does not match the bill total (${formatMoney(parsedAmount, group.currency, lang)}).`
          : `Tổng số tiền người trả (${formatMoney(sumPayers, group.currency, lang)}) chưa khớp với tổng hóa đơn (${formatMoney(parsedAmount, group.currency, lang)})`);
        return;
      }
      finalPayers = activePayers;
      finalPaidById = activePayers[0].participantId;
    } else {
      if (!paidById) {
        setErrorMsg(isEnglish ? 'Please select who paid.' : 'Vui lòng chọn người thanh toán');
        return;
      }
      finalPaidById = paidById;
      finalPayers = [{ participantId: paidById, amount: parsedAmount }];
    }

    if (paidFor.length === 0) {
      setErrorMsg(isEnglish ? 'Select at least one person sharing this expense.' : 'Phải có ít nhất 1 người cùng chia sẻ chi phí này');
      return;
    }

    let normalizedPaidFor = [];
    if (splitMode === SPLIT_MODES.BY_AMOUNT) {
      normalizedPaidFor = paidFor.map(item => ({
        participantId: item.participantId,
        shares: parseMoneyToMinorUnits(item.shares, currency),
      }));
      const sumShares = normalizedPaidFor.reduce((sum, item) => sum + item.shares, 0);
      if (sumShares !== parsedAmount) {
        setErrorMsg(isEnglish
          ? `Sum of individual amounts (${formatMoney(sumShares, group.currency, lang)}) does not match the total (${formatMoney(parsedAmount, group.currency, lang)}).`
          : `Tổng số tiền chia lẻ (${formatMoney(sumShares, group.currency, lang)}) không khớp với tổng tiền (${formatMoney(parsedAmount, group.currency, lang)})`);
        return;
      }
    } else if (splitMode === SPLIT_MODES.BY_PERCENTAGE) {
      const sumPct = paidFor.reduce((sum, item) => sum + (Number(item.shares) || 0), 0);
      if (Math.abs(sumPct - 100) > 0.1) {
        setErrorMsg(isEnglish
          ? `Percentages must add up to 100% (Current: ${sumPct}%).`
          : `Tổng phần trăm phải bằng 100% (Hiện tại: ${sumPct}%)`);
        return;
      }
      normalizedPaidFor = paidFor.map(item => ({ ...item, shares: Number(item.shares) || 0 }));
    } else {
      const sumShares = paidFor.reduce((sum, item) => sum + (Number(item.shares) || 0), 0);
      if (sumShares <= 0) {
        setErrorMsg(isEnglish
          ? 'Total shares must be greater than 0.'
          : 'Tổng số phần chia phải lớn hơn 0.');
        return;
      }
      normalizedPaidFor = paidFor.map(item => ({ ...item, shares: Number(item.shares) || 0 }));
    }

    const saved = onSave({
      ...(expenseToEdit ? { id: expenseToEdit.id } : {}),
      title: title.trim(),
      amount: parsedAmount,
      paidById: finalPaidById,
      payers: finalPayers,
      date,
      category,
      splitMode,
      paidFor: normalizedPaidFor,
      notes: notes.trim()
    }, newCategories);

    if (!saved) {
      setErrorMsg(isEnglish ? 'Could not save expense. Please try again.' : 'Chưa lưu được khoản chi. Vui lòng thử lại.');
      return;
    }
    onClose();
  };

  const quickChips = currency === 'USD'
    ? QUICK_AMOUNTS_USD_CENTS
    : currency === 'VND'
      ? QUICK_AMOUNTS_VND.map(val => ({
          minor: val,
          label: `+${formatDraft(val, isEnglish)}`,
        }))
      : minorScale === 2
        ? QUICK_AMOUNTS_MINOR_2.map(val => ({
            minor: val,
            label: `+${formatMoney(val, currency, lang).replace(/\.00$/, '')}`,
          }))
        : QUICK_AMOUNTS_ZERO_OTHER.map(val => ({
            minor: val,
            label: `+${formatMoney(val, currency, lang)}`,
          }));

  return (
    <dialog
      ref={dialogRef}
      lang={lang}
      className="expense-dialog"
      aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
    >
      <form onSubmit={handleSubmit}>
        <header className="expense-dialog-header">
          <h2 id={titleId}>
            {expenseToEdit
              ? (isEnglish ? 'Edit expense' : 'Chỉnh sửa khoản chi')
              : (isEnglish ? 'Add expense' : 'Thêm khoản chi')}
          </h2>
          <button type="button" className="expense-icon-button" onClick={onClose} aria-label={isEnglish ? 'Close' : 'Đóng'}>
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="expense-dialog-body">
          <label className="expense-field">
            <span>{isEnglish ? 'What was this expense for?' : 'Khoản chi là gì?'} <span className="expense-required">*</span></span>
            <input
              value={title}
              onChange={event => setTitle(event.target.value)}
              placeholder={isEnglish ? 'e.g. Lunch' : 'Ví dụ: Ăn trưa'}
              required
            />
          </label>

          <div>
            <label className="expense-field">
              <span>{isEnglish ? `Amount (${currency})` : `Số tiền (${currency})`} <span className="expense-required">*</span></span>
              <AmountInput
                value={amount}
                onValueChange={setAmount}
                precision={moneyPrecision}
                useDotDecimal={useDotDecimal}
                placeholder={moneyPlaceholder}
                required
              />
            </label>
            <div className="expense-quick-amounts" aria-label={isEnglish ? 'Quick add amounts' : 'Cộng nhanh số tiền'}>
              {quickChips.map(chip => (
                <button key={chip.minor} type="button" onClick={() => handleQuickAddMinorUnits(chip.minor)}>
                  {chip.label}
                </button>
              ))}
            </div>
            <button type="button" className="expense-text-button" aria-expanded={showCurrencyConverter} onClick={() => setShowCurrencyConverter(value => !value)}>
              <Globe size={16} aria-hidden="true" /> {isEnglish ? 'Convert foreign currency' : 'Quy đổi ngoại tệ'}
            </button>
            {showCurrencyConverter && (
              <div className="expense-subform">
                <div className="expense-converter-grid">
                  <div className="expense-currency-picker">
                    <CurrencyPicker
                      label={isEnglish ? 'Foreign currency' : 'Ngoại tệ'}
                      value={foreignCurrency}
                      options={foreignCurrencyOptions}
                      compact
                      onChange={code => {
                        setForeignCurrency(code);
                        setCustomExchangeRate(getDefaultForeignRate(code, currency, allCurrencyDefinitions));
                      }}
                    />
                  </div>
                  <label className="expense-field">
                    <span>{isEnglish ? 'Foreign amount' : 'Số ngoại tệ'}</span>
                    <AmountInput
                      value={foreignAmount}
                      onValueChange={setForeignAmount}
                      precision={6}
                      useDotDecimal={useDotDecimal}
                      placeholder="0"
                    />
                  </label>
                  <label className="expense-field">
                    <span>{isEnglish ? `Exchange rate (${currency})` : `Tỷ giá (${currency})`}</span>
                    <AmountInput
                      value={customExchangeRate}
                      onValueChange={setCustomExchangeRate}
                      precision={6}
                      useDotDecimal={useDotDecimal}
                    />
                  </label>
                </div>
                <div className="expense-inline">
                  <span>
                    {isEnglish ? 'Converted' : 'Thành tiền'}{' '}
                    <strong>{convertedDisplay}</strong>
                  </span>
                  <button
                    type="button"
                    className="expense-text-button"
                    disabled={!Number.isSafeInteger(convertedMinorUnits) || convertedMinorUnits <= 0}
                    onClick={() => {
                      setAmount(minorUnitsToInputString(convertedMinorUnits, currency));
                      const note = `[${formatDraft(foreignAmount, useDotDecimal)} ${foreignCurrency} × ${formatDraft(customExchangeRate, useDotDecimal)}]`;
                      setNotes(previous => previous ? `${previous} ${note}` : note);
                      setShowCurrencyConverter(false);
                    }}
                  >
                    {isEnglish ? 'Apply' : 'Áp dụng'}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="expense-field">
              <span>{isEnglish ? 'Category' : 'Danh mục chi tiêu'}</span>
              <select value={category} onChange={event => setCategory(event.target.value)}>
                {!categoryOptions.some(option => option.id === category) && (
                  <option value={category}>💡 {isEnglish ? 'Other Expenses' : 'Chi phí khác'}</option>
                )}
                {categoryOptions.map(option => (
                  <option key={option.id} value={option.id}>
                    {option.icon} {getCategoryName(option, lang)}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="expense-text-button" aria-expanded={addingCategory} onClick={() => {
              setAddingCategory(value => !value);
              setCategoryError('');
            }}>
              <Plus size={16} aria-hidden="true" /> {isEnglish ? 'Add category' : 'Thêm danh mục'}
            </button>
            {addingCategory && (
              <div className="expense-subform">
                <label className="expense-field">
                  <span>{isEnglish ? 'Category name' : 'Tên danh mục'}</span>
                  <input
                    value={categoryName}
                    onChange={event => { setCategoryName(event.target.value); setCategoryError(''); }}
                    maxLength={60}
                    placeholder={isEnglish ? 'e.g. Shared supplies' : 'Ví dụ: Đồ dùng chung'}
                    onKeyDown={event => {
                      if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                        event.preventDefault();
                        handleAddCategory();
                      }
                    }}
                  />
                </label>
                <div className="expense-icon-options" role="group" aria-label={isEnglish ? 'Choose category icon' : 'Chọn biểu tượng danh mục'}>
                  {EXPENSE_CATEGORY_ICONS.map(icon => (
                    <button key={icon} type="button" aria-label={isEnglish ? `Icon ${icon}` : `Biểu tượng ${icon}`} aria-pressed={categoryIcon === icon} onClick={() => setCategoryIcon(icon)}>{icon}</button>
                  ))}
                </div>
                {categoryError && <p className="expense-error" role="alert">{categoryError}</p>}
                <div className="expense-inline">
                  <small>{isEnglish ? 'Saved with this expense.' : 'Danh mục được lưu khi lưu khoản chi.'}</small>
                  <button type="button" className="expense-text-button" onClick={handleAddCategory}>
                    {isEnglish ? 'Use category' : 'Dùng danh mục'}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="expense-two-columns">
            <label className="expense-field">
              <span>{isEnglish ? 'Payment mode' : 'Hình thức thanh toán'}</span>
              <select value={payerMode} onChange={event => {
                const mode = event.target.value;
                setPayerMode(mode);
                if (mode === 'multiple' && !payers.some(payer => parseMoneyToMinorUnits(payer.amount, currency) > 0)) {
                  setPayers(participants.map(member => ({
                    participantId: member.id,
                    amount: member.id === paidById && parsedAmount > 0 ? minorUnitsToInputString(parsedAmount, currency) : ''
                  })));
                }
              }}>
                <option value="single">{isEnglish ? 'Single payer' : 'Một người trả'}</option>
                <option value="multiple">{isEnglish ? 'Multiple payers' : 'Nhiều người cùng trả'}</option>
              </select>
            </label>
            <label className="expense-field">
              <span>{isEnglish ? 'Expense date' : 'Ngày chi'}</span>
              <input type="date" value={date} onChange={event => setDate(event.target.value)} required />
            </label>
          </div>

          {payerMode === 'single' ? (
            <label className="expense-field">
              <span>{isEnglish ? 'Paid by' : 'Người đã trả'}</span>
              <select value={paidById} onChange={event => setPaidById(event.target.value)} required>
                {participants.map(member => <option key={member.id} value={member.id}>{member.name}</option>)}
              </select>
            </label>
          ) : (
            <section className="expense-people" aria-label={isEnglish ? 'Amount paid by each person' : 'Số tiền từng người đã trả'}>
              <div className="expense-inline">
                <h3>{isEnglish ? 'Amount paid by each person' : 'Số tiền từng người đã trả'}</h3>
                <button type="button" className="expense-text-button" onClick={handleSplitPaymentEvenly}>
                  {isEnglish ? 'Split equally' : 'Chia đều'}
                </button>
              </div>
              {participants.map(member => (
                <label className="expense-person" key={member.id}>
                  <span>{member.name}</span>
                  <AmountInput
                    aria-label={isEnglish ? `Amount paid by ${member.name}` : `Số tiền ${member.name} đã trả`}
                    value={payers.find(payer => payer.participantId === member.id)?.amount ?? ''}
                    onValueChange={value => handleUpdatePayerAmount(member.id, value)}
                    precision={moneyPrecision}
                    useDotDecimal={useDotDecimal}
                    placeholder={moneyPlaceholder}
                  />
                </label>
              ))}
              <p className="expense-subtext">
                {isEnglish
                  ? `Entered ${formatMoney(sumPayers, currency, lang)} / ${formatMoney(parsedAmount, currency, lang)}`
                  : `Đã nhập ${formatMoney(sumPayers, currency, lang)} / ${formatMoney(parsedAmount, currency, lang)}`}
              </p>
            </section>
          )}

          <section className="expense-people" aria-label={isEnglish ? 'Split expense' : 'Chia chi phí'}>
            <label className="expense-field">
              <span>{isEnglish ? 'How to split' : 'Cách chia chi phí'}</span>
              <select value={splitMode} onChange={event => handleSplitModeChange(event.target.value)}>
                {splitOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            {splitMode === SPLIT_MODES.EVENLY && (
              <button type="button" className="expense-text-button" onClick={handleSelectAllParticipants}>
                {isEnglish ? 'Select all' : 'Chọn tất cả'}
              </button>
            )}
            {participants.map(member => {
              const item = paidFor.find(part => part.participantId === member.id);
              return splitMode === SPLIT_MODES.EVENLY ? (
                <label className="expense-person expense-person-check" key={member.id}>
                  <span><input type="checkbox" checked={!!item} onChange={() => handleToggleParticipantEvenly(member.id)} /> {member.name}</span>
                  {item && parsedAmount > 0 && (
                    <span className="expense-subtext">{formatMoney(Math.floor(parsedAmount / paidFor.length), currency, lang)}</span>
                  )}
                </label>
              ) : (
                <label className="expense-person" key={member.id}>
                  <span>
                    {member.name}
                    {splitMode === SPLIT_MODES.BY_PERCENTAGE
                      ? ' (%)'
                      : splitMode === SPLIT_MODES.BY_SHARES
                        ? (isEnglish ? ' (shares)' : ' (phần)')
                        : ''}
                  </span>
                  <AmountInput
                    aria-label={isEnglish ? `Share for ${member.name}` : `Phần chia của ${member.name}`}
                    value={item?.shares ?? ''}
                    onValueChange={value => handleUpdateShare(member.id, value)}
                    precision={splitMode === SPLIT_MODES.BY_AMOUNT ? moneyPrecision : 6}
                    useDotDecimal={splitMode === SPLIT_MODES.BY_AMOUNT ? useDotDecimal : isEnglish}
                    placeholder={splitMode === SPLIT_MODES.BY_AMOUNT ? moneyPlaceholder : '0'}
                  />
                </label>
              );
            })}
          </section>

          <div>
            <button type="button" className="expense-text-button expense-notes-toggle" aria-expanded={showNotes} onClick={() => setShowNotes(value => !value)}>
              <ChevronDown size={16} aria-hidden="true" />{' '}
              {notes && !showNotes
                ? (isEnglish ? 'View notes' : 'Xem ghi chú')
                : (isEnglish ? 'Additional notes' : 'Ghi chú thêm')}
            </button>
            {showNotes && (
              <textarea
                aria-label={isEnglish ? 'Additional notes' : 'Ghi chú thêm'}
                rows={2}
                value={notes}
                onChange={event => setNotes(event.target.value)}
                placeholder={isEnglish ? 'Optional notes...' : 'Nhập ghi chú nếu cần'}
              />
            )}
          </div>
        </div>

        <footer className="expense-dialog-footer">
          {errorMsg && <p className="expense-error" role="alert">{errorMsg}</p>}
          <div>
            <button type="button" className="expense-cancel" onClick={onClose}>
              {isEnglish ? 'Cancel' : 'Hủy'}
            </button>
            <button type="submit" className="expense-submit">
              {expenseToEdit
                ? (isEnglish ? 'Save changes' : 'Lưu thay đổi')
                : (isEnglish ? 'Add expense' : 'Thêm khoản chi')}
            </button>
          </div>
        </footer>
      </form>
    </dialog>
  );
}
