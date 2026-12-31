/**
 * Logic tính toán công nợ và quyết toán chi tiêu nhóm (Group Expense Splitter)
 * Tham khảo và kế thừa thuật toán tối ưu hóa giao dịch từ Spliit.
 * 100% Client-side, không phụ thuộc backend.
 */

const isEnLang = lang => typeof lang === 'string' && lang.trim().toLowerCase().startsWith('en');

export const CATEGORIES = [
  { id: 'food', name: 'Ăn uống', nameEn: 'Food & Dining', icon: '🍜', color: 'bg-amber-100 text-amber-700' },
  { id: 'coffee', name: 'Cà phê & Đồ uống', nameEn: 'Coffee & Drinks', icon: '☕', color: 'bg-cyan-100 text-cyan-800' },
  { id: 'transport', name: 'Đi lại & Xăng xe', nameEn: 'Transport & Fuel', icon: '🚗', color: 'bg-blue-100 text-blue-700' },
  { id: 'hotel', name: 'Chỗ ở & Khách sạn', nameEn: 'Accommodation & Hotel', icon: '🏨', color: 'bg-indigo-100 text-indigo-700' },
  { id: 'ticket', name: 'Vé & Vui chơi', nameEn: 'Tickets & Activities', icon: '🎟️', color: 'bg-purple-100 text-purple-700' },
  { id: 'shopping', name: 'Mua sắm & Đi chợ', nameEn: 'Shopping & Groceries', icon: '🛒', color: 'bg-emerald-100 text-emerald-700' },
  { id: 'other', name: 'Chi phí khác', nameEn: 'Other Expenses', icon: '💡', color: 'bg-slate-100 text-slate-700' },
];

export const EXPENSE_CATEGORY_ICONS = ['🍽️', '☕', '🚗', '🏨', '🎟️', '🛒', '🎁', '✈️', '⛽', '📦', '🏠', '💡'];

export function getExpenseCategory(group, id) {
  return CATEGORIES.find(category => category.id === id) ||
    group.expenseCategories?.find(category => category.id === id) ||
    CATEGORIES.find(category => category.id === 'other');
}

export function getCategoryName(cat, lang = 'vi') {
  if (!cat) return isEnLang(lang) ? 'Other Expenses' : 'Chi phí khác';
  if (isEnLang(lang) && cat.nameEn) return cat.nameEn;
  return cat.name || '';
}

export const SPLIT_MODES = {
  EVENLY: 'EVENLY',           // Chia đều
  BY_AMOUNT: 'BY_AMOUNT',     // Chia theo số tiền cụ thể
  BY_PERCENTAGE: 'BY_PERCENTAGE', // Chia theo phần trăm (%)
  BY_SHARES: 'BY_SHARES',     // Chia theo phần / hệ số
};

export function isSettlement(entry) {
  if (entry?.kind) return entry.kind === 'settlement';

  // Older versions wrote transfers as exact-amount expenses with these generated labels.
  return typeof entry?.title === 'string' && entry.title.startsWith('[Quyết toán] ') &&
    typeof entry.notes === 'string' && entry.notes.startsWith('Ghi nhận quyết toán công nợ giữa ') &&
    entry.splitMode === SPLIT_MODES.BY_AMOUNT &&
    !(entry.payers?.length > 1) &&
    entry.paidFor?.length === 1 &&
    Boolean(entry.paidById && entry.paidFor[0]?.participantId) &&
    entry.paidById !== entry.paidFor[0].participantId &&
    Number(entry.amount) === Number(entry.paidFor[0].shares);
}

export function getGroupExpenses(group) {
  return (group.expenses || []).filter(entry => !isSettlement(entry));
}

export const AVATAR_COLORS = [
  '#0A8DE6', '#10b981', '#0ea5e9', '#ec4899', '#8b5cf6',
  '#06b6d4', '#2563eb', '#6366f1', '#14b8a6', '#84cc16'
];

export const POPULAR_CURRENCIES = [
  { code: 'USD', name: 'Đô la Mỹ ($)', nameEn: 'US Dollar ($)', defaultRate: 25400, usdRate: 1, flag: '🇺🇸' },
  { code: 'EUR', name: 'Euro (€)', nameEn: 'Euro (€)', defaultRate: 27500, usdRate: 1.08, flag: '🇪🇺' },
  { code: 'GBP', name: 'Bảng Anh (£)', nameEn: 'British Pound (£)', defaultRate: 32200, usdRate: 1.27, flag: '🇬🇧' },
  { code: 'CAD', name: 'Đô la Canada (C$)', nameEn: 'Canadian Dollar (C$)', defaultRate: 18500, usdRate: 0.73, flag: '🇨🇦' },
  { code: 'AUD', name: 'Đô la Úc (A$)', nameEn: 'Australian Dollar (A$)', defaultRate: 16800, usdRate: 0.66, flag: '🇦🇺' },
  { code: 'THB', name: 'Baht Thái (฿)', nameEn: 'Thai Baht (฿)', defaultRate: 740, usdRate: 0.029, flag: '🇹🇭' },
  { code: 'JPY', name: 'Yên Nhật (¥)', nameEn: 'Japanese Yen (¥)', defaultRate: 165, usdRate: 0.0065, flag: '🇯🇵' },
  { code: 'KRW', name: 'Won Hàn (₩)', nameEn: 'South Korean Won (₩)', defaultRate: 18.5, usdRate: 0.00073, flag: '🇰🇷' },
  { code: 'SGD', name: 'Đô la Sing (S$)', nameEn: 'Singapore Dollar (S$)', defaultRate: 19300, usdRate: 0.76, flag: '🇸🇬' },
  { code: 'CNY', name: 'Nhân dân tệ (¥)', nameEn: 'Chinese Yuan (¥)', defaultRate: 3520, usdRate: 0.14, flag: '🇨🇳' },
  { code: 'TWD', name: 'Tân Đài tệ (NT$)', nameEn: 'New Taiwan Dollar (NT$)', defaultRate: 790, usdRate: 0.031, flag: '🇹🇼' },
  { code: 'LAK', name: 'Kíp Lào (₭)', nameEn: 'Lao Kip (₭)', defaultRate: 1.15, usdRate: 0.000045, flag: '🇱🇦' },
];

export const ZERO_DECIMAL_CURRENCIES = new Set(['VND', 'JPY', 'KRW']);

export const US_SETTLEMENT_METHODS = [
  { code: 'ZELLE', label: 'Zelle', labelVi: 'Zelle', requiresHandle: true, placeholderEn: 'Email or US phone number', placeholderVi: 'Email hoặc số điện thoại Mỹ' },
  { code: 'VENMO', label: 'Venmo', labelVi: 'Venmo', requiresHandle: true, placeholderEn: '@venmo-username', placeholderVi: '@username Venmo' },
  { code: 'PAYPAL', label: 'PayPal', labelVi: 'PayPal', requiresHandle: true, placeholderEn: '@paypalme or email', placeholderVi: '@paypalme hoặc email' },
  { code: 'CASH_APP', label: 'Cash App', labelVi: 'Cash App', requiresHandle: true, placeholderEn: '$cashtag', placeholderVi: '$cashtag' },
  { code: 'BANK_TRANSFER', label: 'Bank Transfer', labelVi: 'Chuyển khoản ngân hàng', requiresHandle: true, placeholderEn: 'Bank / routing / account details', placeholderVi: 'Ngân hàng / số tài khoản' },
  { code: 'CASH', label: 'Cash', labelVi: 'Tiền mặt', requiresHandle: false, placeholderEn: 'In-person cash payment', placeholderVi: 'Thanh toán tiền mặt' },
];

export function getUsSettlementMethod(code) {
  const normalized = String(code || '').trim().toUpperCase();
  return US_SETTLEMENT_METHODS.find(item => item.code === normalized) || US_SETTLEMENT_METHODS[0];
}

export function getUsSettlementMethodLabel(code, lang = 'vi') {
  const found = US_SETTLEMENT_METHODS.find(item => item.code === String(code || '').trim().toUpperCase());
  if (!found) return String(code || '');
  return isEnLang(lang) ? found.label : found.labelVi;
}

/**
 * Số chữ số thập phân đơn vị nhỏ nhất (0 cho VND/JPY/KRW, 2 cho USD/EUR/GBP/SGD/AUD/CAD/THB/CNY...)
 */
export function getCurrencyMinorScale(currency = 'VND') {
  const code = String(currency || 'VND').trim().toUpperCase();
  if (!code || ZERO_DECIMAL_CURRENCIES.has(code)) return 0;
  if (!/^[A-Z]{3}$/.test(code)) return 0;
  return 2;
}

export function getCurrencyMinorFactor(currency = 'VND') {
  return getCurrencyMinorScale(currency) === 2 ? 100 : 1;
}

/**
 * Chuyển chuỗi số tiền (VD: "19.99", "$1,250.5", "150000") sang số nguyên đơn vị nhỏ nhất (minor units).
 * Tuyệt đối không nhân số thực (parseFloat(x) * 100) để tránh sai số dấu phẩy động IEEE-754.
 */
export function parseMoneyToMinorUnits(input, currency = 'VND') {
  if (input === null || input === undefined || input === '') return 0;
  const scale = getCurrencyMinorScale(currency);

  let raw;
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return 0;
    raw = !/e/i.test(String(input)) ? String(input) : input.toFixed(scale + 4);
  } else {
    raw = String(input).trim();
  }
  if (!raw) return 0;

  // Detect leading negative sign before any digits (e.g. "-12.50", "-$12.50", "$-12.50")
  const firstDigitIdx = raw.search(/\d/);
  const prefix = firstDigitIdx >= 0 ? raw.slice(0, firstDigitIdx) : raw;
  const negative = /[-−]/.test(prefix);

  // Strip currency codes, currency symbols ($ € £ ¥ ₩ ฿ ₫ đ), spaces, and leading/trailing signs
  const cleaned = raw
    .replace(/[A-Za-z$€£¥₩฿₫đ\s+−-]/g, '')
    .trim();

  if (!cleaned || !/\d/.test(cleaned) || /[^\d.,]/.test(cleaned)) return 0;

  let wholeStr = '0';
  let fracStr = '';

  const hasDot = cleaned.includes('.');
  const hasComma = cleaned.includes(',');

  if (hasDot && hasComma) {
    const lastDot = cleaned.lastIndexOf('.');
    const lastComma = cleaned.lastIndexOf(',');
    if (lastDot > lastComma) {
      // Comma is thousands separator, dot is decimal separator (e.g. "1,250.50")
      const noCommas = cleaned.replaceAll(',', '');
      const parts = noCommas.split('.');
      if (parts.length > 2) return 0;
      wholeStr = parts[0] || '0';
      fracStr = parts[1] || '';
    } else {
      // Dot is thousands separator, comma is decimal separator (e.g. "1.250,50")
      const noDots = cleaned.replaceAll('.', '');
      const parts = noDots.split(',');
      if (parts.length > 2) return 0;
      wholeStr = parts[0] || '0';
      fracStr = parts[1] || '';
    }
  } else if (hasComma) {
    const parts = cleaned.split(',');
    if (parts.length > 2) {
      if (!/^\d{1,3}(,\d{3})+$/.test(cleaned)) return 0;
      wholeStr = parts.join('');
    } else if (/^\d{1,3},\d{3}$/.test(cleaned)) {
      // Single comma followed by exactly 3 digits -> thousands separator ("1,250" or "150,000")
      wholeStr = parts.join('');
    } else {
      wholeStr = parts[0] || '0';
      fracStr = parts[1] || '';
    }
  } else if (hasDot) {
    const parts = cleaned.split('.');
    if (parts.length > 2) {
      if (!/^\d{1,3}(\.\d{3})+$/.test(cleaned)) return 0;
      wholeStr = parts.join('');
    } else if (scale === 0 && /^\d{1,3}\.\d{3}$/.test(cleaned)) {
      // In zero-decimal currencies (VND), "150.000" is 150,000
      wholeStr = parts.join('');
    } else {
      wholeStr = parts[0] || '0';
      fracStr = parts[1] || '';
    }
  } else {
    wholeStr = cleaned;
  }

  if (!/^\d+$/.test(wholeStr) || !/^\d*$/.test(fracStr)) return 0;

  let minor;
  if (scale === 0) {
    const roundUp = fracStr.length > 0 && Number(fracStr[0]) >= 5 ? 1n : 0n;
    minor = BigInt(wholeStr) + roundUp;
  } else {
    const padded = fracStr + '000';
    const twoDigits = BigInt(padded.slice(0, 2));
    const roundUp = Number(padded[2]) >= 5 ? 1n : 0n;
    minor = BigInt(wholeStr) * 100n + twoDigits + roundUp;
  }

  if (negative && minor > 0n) {
    minor = -minor;
  }
  return Number(minor);
}

/**
 * Chuyển số nguyên minor units sang chuỗi hiển thị cho ô nhập liệu ("12.50" cho USD, "150000" cho VND).
 */
export function minorUnitsToInputString(minorUnits, currency = 'VND') {
  if (minorUnits === '' || minorUnits === null || minorUnits === undefined) return '';
  const num = Math.round(Number(minorUnits));
  if (!Number.isFinite(num)) return '';
  const scale = getCurrencyMinorScale(currency);
  if (scale === 0) {
    return String(num || 0);
  }
  const sign = num < 0 ? '-' : '';
  const abs = BigInt(Math.abs(num));
  const whole = abs / 100n;
  const cents = String(abs % 100n).padStart(2, '0');
  return `${sign}${whole}.${cents}`;
}

/**
 * Định dạng tiền tệ VND hoặc theo đơn vị tiền tệ chỉ định (nhận vào integer minor units).
 */
export function formatMoney(minorUnits, currency = 'VND', lang = 'vi') {
  const num = Math.round(Number(minorUnits) || 0) || 0;
  const en = isEnLang(lang);
  const code = String(currency || 'VND').trim().toUpperCase() || 'VND';
  const scale = getCurrencyMinorScale(code);

  if (scale === 2) {
    const major = num / 100;
    return new Intl.NumberFormat(lang === 'vi' ? 'en-US' : 'en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(major);
  }

  if (code === 'VND') {
    if (en) {
      return new Intl.NumberFormat('en-US').format(num) + ' VND';
    }
    return new Intl.NumberFormat('vi-VN').format(num) + ' đ';
  }
  if (!/^[A-Z]{3}$/.test(code)) {
    return new Intl.NumberFormat(en ? 'en-US' : 'vi-VN').format(num) + ' ' + (currency || code);
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: code,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
}

/**
 * Định dạng nhãn trục tung biểu đồ (YAxis tickFormatter) tương thích minor units (cents vs VND).
 */
export function formatAxisMoneyTick(minorUnits, currency = 'VND', lang = 'vi') {
  const num = Number(minorUnits) || 0;
  const code = String(currency || 'VND').trim().toUpperCase() || 'VND';
  const scale = getCurrencyMinorScale(code);

  if (scale === 0) {
    if (Math.abs(num) >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
    if (Math.abs(num) >= 1_000) return `${(num / 1_000).toFixed(0)}k`;
    return num;
  }

  const major = num / 100;
  const sign = major < 0 ? '-' : '';
  const absMajor = Math.abs(major);
  let symbol = '$';
  try {
    symbol = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(0).replace(/0/g, '').trim();
  } catch {
    symbol = code + ' ';
  }

  if (absMajor >= 1_000_000) {
    return `${sign}${symbol}${(absMajor / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (absMajor >= 1_000) {
    return `${sign}${symbol}${(absMajor / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  if (Math.round(num) % 100 === 0) {
    return `${sign}${symbol}${Math.round(absMajor)}`;
  }
  return formatMoney(num, code, lang);
}

/**
 * Tính toán số dư công nợ của từng thành viên trong nhóm
 * @param {Array} expenses Danh sách các khoản chi tiêu
 * @param {Array} participants Danh sách thành viên
 * @returns {Record<string, { paid: number, paidFor: number, total: number }>}
 */
export function getBalances(expenses = [], participants = []) {
  const balances = {};
  const settlements = [];

  participants.forEach(p => {
    balances[p.id] = { paid: 0, paidFor: 0, total: 0 };
  });

  for (const expense of expenses) {
    const amount = Number(expense.amount) || 0;
    if (amount <= 0) continue;

    if (isSettlement(expense)) {
      const from = expense.paidById;
      const to = expense.paidFor?.[0]?.participantId;
      if (from && to && from !== to && Number.isSafeInteger(amount)) settlements.push({ from, to, amount });
      continue;
    }

    // Hỗ trợ cả 1 người trả (paidById) hoặc nhiều người cùng trả (payers)
    if (Array.isArray(expense.payers) && expense.payers.length > 0) {
      for (const payer of expense.payers) {
        const pid = payer.participantId;
        const pAmount = Number(payer.amount) || 0;
        if (pAmount <= 0) continue;
        if (!balances[pid]) {
          balances[pid] = { paid: 0, paidFor: 0, total: 0 };
        }
        balances[pid].paid += pAmount;
      }
    } else {
      const paidById = expense.paidById;
      if (paidById) {
        if (!balances[paidById]) {
          balances[paidById] = { paid: 0, paidFor: 0, total: 0 };
        }
        balances[paidById].paid += amount;
      }
    }

    const paidForList = expense.paidFor || [];
    if (paidForList.length === 0) continue;

    const splitMode = expense.splitMode || SPLIT_MODES.EVENLY;
    let remaining = amount;

    if (splitMode === SPLIT_MODES.EVENLY) {
      const share = Math.floor(amount / paidForList.length);
      paidForList.forEach((item, index) => {
        const isLast = index === paidForList.length - 1;
        const participantId = item.participantId;
        if (!balances[participantId]) {
          balances[participantId] = { paid: 0, paidFor: 0, total: 0 };
        }
        const itemAmount = isLast ? remaining : share;
        remaining -= itemAmount;
        balances[participantId].paidFor += itemAmount;
      });
    } else if (splitMode === SPLIT_MODES.BY_AMOUNT) {
      paidForList.forEach(item => {
        const participantId = item.participantId;
        if (!balances[participantId]) {
          balances[participantId] = { paid: 0, paidFor: 0, total: 0 };
        }
        const itemAmount = Math.round(Number(item.shares) || 0);
        balances[participantId].paidFor += itemAmount;
      });
    } else if (splitMode === SPLIT_MODES.BY_PERCENTAGE) {
      const rawTotalPct = paidForList.reduce((sum, item) => sum + (Number(item.shares) || 0), 0);
      let lastPositiveIdx = -1;
      for (let i = paidForList.length - 1; i >= 0; i--) {
        if ((Number(paidForList[i].shares) || 0) > 0) { lastPositiveIdx = i; break; }
      }
      const totalPct = rawTotalPct || 100;
      const remainderIdx = lastPositiveIdx >= 0 ? lastPositiveIdx : paidForList.length - 1;
      paidForList.forEach((item, index) => {
        const participantId = item.participantId;
        if (!balances[participantId]) {
          balances[participantId] = { paid: 0, paidFor: 0, total: 0 };
        }
        const pct = Number(item.shares) || 0;
        if (pct <= 0 && lastPositiveIdx >= 0) return;
        const itemAmount = index === remainderIdx ? remaining : Math.round((amount * pct) / totalPct);
        remaining -= itemAmount;
        balances[participantId].paidFor += itemAmount;
      });
    } else if (splitMode === SPLIT_MODES.BY_SHARES) {
      const rawTotalShares = paidForList.reduce((sum, item) => sum + (Number(item.shares) || 0), 0);
      let lastPositiveIdx = -1;
      for (let i = paidForList.length - 1; i >= 0; i--) {
        if ((Number(paidForList[i].shares) || 0) > 0) { lastPositiveIdx = i; break; }
      }
      const totalShares = rawTotalShares || 1;
      const remainderIdx = lastPositiveIdx >= 0 ? lastPositiveIdx : paidForList.length - 1;
      paidForList.forEach((item, index) => {
        const participantId = item.participantId;
        if (!balances[participantId]) {
          balances[participantId] = { paid: 0, paidFor: 0, total: 0 };
        }
        const shares = Number(item.shares) || 0;
        if (shares <= 0 && lastPositiveIdx >= 0) return;
        const itemAmount = index === remainderIdx ? remaining : Math.round((amount * shares) / totalShares);
        remaining -= itemAmount;
        balances[participantId].paidFor += itemAmount;
      });
    }
  }

  // Làm tròn và tính số dư ròng (total = paid - paidFor)
  for (const id in balances) {
    balances[id].paid = Math.round(balances[id].paid);
    balances[id].paidFor = Math.round(balances[id].paidFor);
    balances[id].total = balances[id].paid - balances[id].paidFor;
  }

  for (const { from, to, amount } of settlements) {
    balances[from] ??= { paid: 0, paidFor: 0, total: 0 };
    balances[to] ??= { paid: 0, paidFor: 0, total: 0 };
    balances[from].total += amount;
    balances[to].total -= amount;
  }

  return balances;
}

/**
 * Thuật toán quyết toán nợ tối ưu (Greedy Debt Simplification từ Spliit)
 * Tìm số giao dịch chuyển tiền ít nhất để giải phóng toàn bộ công nợ trong nhóm.
 * @param {Record<string, { total: number }>} balances
 * @returns {Array<{ from: string, to: string, amount: number }>}
 */
export function getSuggestedReimbursements(balances = {}) {
  const balancesArray = Object.entries(balances)
    .map(([participantId, { total }]) => ({ participantId, total: Math.round(total) }))
    .filter(b => b.total !== 0);

  // Sắp xếp: dương trước, âm sau
  balancesArray.sort((b1, b2) => {
    if (b1.total > 0 && b2.total < 0) return -1;
    if (b2.total > 0 && b1.total < 0) return 1;
    return b1.participantId < b2.participantId ? -1 : 1;
  });

  const reimbursements = [];

  while (balancesArray.length > 1) {
    const first = balancesArray[0]; // Người được nhận nhiều nhất (dương)
    const last = balancesArray[balancesArray.length - 1]; // Người nợ nhiều nhất (âm)

    if (first.total <= 0 || last.total >= 0) break;

    const amount = first.total + last.total;

    if (amount === 0) {
      // Both members are settled. Leaving a zero at either end would stop
      // the loop before processing the remaining members.
      reimbursements.push({ from: last.participantId, to: first.participantId, amount: first.total });
      balancesArray.shift();
      balancesArray.pop();
    } else if (first.total > -last.total) {
      // Người nợ trả hết nợ của họ cho người nhận
      reimbursements.push({
        from: last.participantId,
        to: first.participantId,
        amount: -last.total,
      });
      first.total = amount;
      balancesArray.pop();
    } else {
      // Người nợ trả một phần, người nhận nhận đủ
      reimbursements.push({
        from: last.participantId,
        to: first.participantId,
        amount: first.total,
      });
      last.total = amount;
      balancesArray.shift();
    }
  }

  return reimbursements.filter(r => r.amount > 0);
}

export function formatSettlementMessage(group, balances, reimbursements, lang = 'vi') {
  const en = isEnLang(lang);
  const participants = group.participants || [];
  const expenses = getGroupExpenses(group);
  const names = new Map(participants.map(member => [member.id, member.name]));
  const total = expenses.reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
  const money = amount => formatMoney(amount, group.currency, lang);

  if (en) {
    const lines = [
      `🧾 GROUP EXPENSE SETTLEMENT: ${group.name.toUpperCase()}`,
      `👥 Members: ${participants.length} ${participants.length === 1 ? 'person' : 'people'}`,
      `💰 Total recorded: ${money(total)} (${expenses.length} ${expenses.length === 1 ? 'expense' : 'expenses'})`,
      '',
      '💸 SUGGESTED TRANSFERS',
    ];

    if (reimbursements.length === 0) lines.push('No transfers needed.');
    reimbursements.forEach(({ from, to, amount }, index) => {
      lines.push(`${index + 1}. ${names.get(from) || 'Member'} → ${names.get(to) || 'Member'}: ${money(amount)}`);
    });

    lines.push('', '📊 MEMBER BREAKDOWN');
    participants.forEach(({ id, name }) => {
      const { paid, paidFor, total: balance } = balances[id] || { paid: 0, paidFor: 0, total: 0 };
      const status = balance > 0 ? `Gets back ${money(balance)}` : balance < 0 ? `Owes ${money(-balance)}` : 'Settled';
      lines.push(`• ${name}: Paid ${money(paid)} | Share ${money(paidFor)} | ${status}`);
    });

    return lines.join('\n');
  }

  const lines = [
    `🧾 QUYẾT TOÁN CHI TIÊU NHÓM: ${group.name.toUpperCase()}`,
    `👥 Số thành viên: ${participants.length} người`,
    `💰 Tổng ghi nhận: ${money(total)} (${expenses.length} khoản)`,
    '',
    '💸 CÁC KHOẢN CẦN CHUYỂN',
  ];

  if (reimbursements.length === 0) lines.push('Không có khoản chuyển được đề xuất.');
  reimbursements.forEach(({ from, to, amount }, index) => {
    lines.push(`${index + 1}. ${names.get(from) || 'Thành viên'} → ${names.get(to) || 'Thành viên'}: ${money(amount)}`);
  });

  lines.push('', '📊 CHI TIẾT TỪNG THÀNH VIÊN');
  participants.forEach(({ id, name }) => {
    const { paid, paidFor, total: balance } = balances[id] || { paid: 0, paidFor: 0, total: 0 };
    const status = balance > 0 ? `Nhận lại ${money(balance)}` : balance < 0 ? `Cần trả ${money(-balance)}` : 'Đã cân bằng';
    lines.push(`• ${name}: Đã trả ${money(paid)} | Phần chia ${money(paidFor)} | ${status}`);
  });

  return lines.join('\n');
}

/**
 * Xuất dữ liệu nhóm ra file CSV
 */
export function exportGroupToCSV(group, lang = 'vi') {
  const en = isEnLang(lang);
  const participantsMap = {};
  (group.participants || []).forEach(p => {
    participantsMap[p.id] = p.name;
  });

  const headers = en
    ? ['No.', 'Expense', 'Amount', 'Paid by', 'Date', 'Category', 'Split mode', 'Notes']
    : ['STT', 'Khoản chi tiêu', 'Số tiền', 'Người trả', 'Ngày', 'Danh mục', 'Hình thức chia', 'Ghi chú'];

  const rows = getGroupExpenses(group).map((e, idx) => {
    const cat = getCategoryName(getExpenseCategory(group, e.category), lang).replace(/"/g, '""');
    let paidBy = participantsMap[e.paidById] || (en ? 'Unknown' : 'Không xác định');
    if (Array.isArray(e.payers) && e.payers.length > 1) {
      paidBy = e.payers
        .map(p => `${participantsMap[p.participantId] || (en ? 'Member' : 'Thành viên')} (${formatMoney(p.amount, group.currency, lang)})`)
        .join(' + ');
    }
    const splitLabel = e.splitMode === SPLIT_MODES.EVENLY
      ? (en ? 'Evenly' : 'Chia đều')
      : (en ? 'Custom' : 'Tùy chỉnh');
    return [
      idx + 1,
      `"${(e.title || '').replace(/"/g, '""')}"`,
      minorUnitsToInputString(e.amount || 0, group.currency),
      `"${paidBy}"`,
      e.date || '',
      `"${cat}"`,
      `"${splitLabel}"`,
      `"${(e.notes || '').replace(/"/g, '""')}"`
    ];
  });

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${group.name.replace(/\s+/g, '_')}_${en ? 'Expenses' : 'Chi_Tieu'}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
