import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import {
  SPLIT_MODES,
  US_SETTLEMENT_METHODS,
  formatAxisMoneyTick,
  formatMoney,
  formatSettlementMessage,
  getBalances,
  getCurrencyMinorFactor,
  getCurrencyMinorScale,
  getGroupExpenses,
  getSuggestedReimbursements,
  getUsSettlementMethodLabel,
  minorUnitsToInputString,
  parseMoneyToMinorUnits,
} from '../src/pages/groupSplit/groupSplitLogic.js';
import {
  createNewGroup,
  loadGroups,
  saveExpense,
  updateGroup,
} from '../src/pages/groupSplit/groupSplitStorage.js';
import {
  GROUP_SPLIT_MESSAGES,
  getGroupSplitMessage,
} from '../src/i18n/groupSplitMessages.js';

let previousStorage;
beforeEach(() => {
  previousStorage = globalThis.localStorage;
  const values = new Map();
  globalThis.localStorage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
  };
  let now = 1_795_000_000_000;
  mock.method(Date, 'now', () => ++now);
});

afterEach(() => {
  mock.restoreAll();
  if (previousStorage === undefined) delete globalThis.localStorage;
  else globalThis.localStorage = previousStorage;
});

test('currency minor scale and factor distinguish zero-decimal currencies from 2-decimal currencies', () => {
  for (const zeroCode of ['VND', 'JPY', 'KRW', 'vnd', '']) {
    assert.equal(getCurrencyMinorScale(zeroCode || undefined), 0);
    assert.equal(getCurrencyMinorFactor(zeroCode || undefined), 1);
  }
  for (const twoCode of ['USD', 'EUR', 'GBP', 'SGD', 'AUD', 'CAD', 'THB', 'CNY', 'usd']) {
    assert.equal(getCurrencyMinorScale(twoCode), 2);
    assert.equal(getCurrencyMinorFactor(twoCode), 100);
  }
});

test('parseMoneyToMinorUnits, minorUnitsToInputString, formatMoney, and formatAxisMoneyTick use exact integer cents without floating-point drift', () => {
  // Exact string-decimal parsing without IEEE-754 float*100 drift (19.99 * 100 === 1998.9999999999998 in JS float)
  assert.equal(parseMoneyToMinorUnits('19.99', 'USD'), 1999);
  assert.equal(parseMoneyToMinorUnits(19.99, 'USD'), 1999);
  assert.equal(parseMoneyToMinorUnits('10.00', 'USD'), 1000);
  assert.equal(parseMoneyToMinorUnits('12.5', 'USD'), 1250);
  assert.equal(parseMoneyToMinorUnits('$1,250.5', 'USD'), 125050);
  assert.equal(parseMoneyToMinorUnits('$1,250', 'USD'), 125000);
  assert.equal(parseMoneyToMinorUnits('0.01', 'USD'), 1);
  assert.equal(parseMoneyToMinorUnits('.5', 'USD'), 50);
  assert.equal(parseMoneyToMinorUnits('-$3.34', 'USD'), -334);
  assert.equal(parseMoneyToMinorUnits('', 'USD'), 0);

  // Zero-decimal VND parsing remains intact
  assert.equal(parseMoneyToMinorUnits('150000', 'VND'), 150000);
  assert.equal(parseMoneyToMinorUnits('150.000', 'VND'), 150000);
  assert.equal(parseMoneyToMinorUnits('1,500,000', 'VND'), 1500000);

  // Input hydration strings
  assert.equal(minorUnitsToInputString(1250, 'USD'), '12.50');
  assert.equal(minorUnitsToInputString(5, 'USD'), '0.05');
  assert.equal(minorUnitsToInputString(0, 'USD'), '0.00');
  assert.equal(minorUnitsToInputString(-334, 'USD'), '-3.34');
  assert.equal(minorUnitsToInputString(150000, 'VND'), '150000');
  assert.equal(minorUnitsToInputString(null, 'USD'), '');

  // Money formatting
  assert.equal(formatMoney(1250, 'USD', 'en'), '$12.50');
  assert.equal(formatMoney(1250, 'USD', 'vi'), '$12.50');
  assert.equal(formatMoney(-334, 'USD', 'en'), '-$3.34');
  assert.equal(formatMoney(0, 'USD', 'en'), '$0.00');
  assert.equal(formatMoney(150000, 'VND', 'vi'), '150.000 đ');
  assert.equal(formatMoney(150000, 'VND', 'en'), '150,000 VND');

  // Recharts YAxis tick formatting divides USD cents by 100
  assert.equal(formatAxisMoneyTick(1250, 'USD', 'en'), '$12.50');
  assert.equal(formatAxisMoneyTick(2000, 'USD', 'en'), '$20');
  assert.equal(formatAxisMoneyTick(120000, 'USD', 'en'), '$1.2k');
  assert.equal(formatAxisMoneyTick(150000, 'VND', 'vi'), '150k');
  assert.equal(formatAxisMoneyTick(2500000, 'VND', 'vi'), '2.5M');
});

test('splitting $10.00 (1000 cents) equally among 3 members preserves 1000 cents with zero drift and settles cleanly with US payment metadata', () => {
  const group = createNewGroup({
    name: 'NYC Brunch',
    lang: 'en',
    participants: [
      { id: 'alice', name: 'Alice', paymentMethod: 'VENMO', paymentHandle: '@alice-nyc' },
      { id: 'bob', name: 'Bob', paymentMethod: 'ZELLE', paymentHandle: 'bob@example.com' },
      { id: 'charlie', name: 'Charlie', paymentMethod: 'CASH_APP', paymentHandle: '$charlie' },
    ],
  });

  // English new group defaults currency to USD
  assert.equal(group.currency, 'USD');
  assert.equal(group.minorUnitsVersion, 1);
  assert.equal(group.participants[0].paymentMethod, 'VENMO');
  assert.equal(group.participants[0].paymentHandle, '@alice-nyc');

  const amountCents = parseMoneyToMinorUnits('10.00', 'USD');
  assert.equal(amountCents, 1000);

  const savedWithExpense = saveExpense(group.id, {
    title: 'Bagels & Coffee',
    amount: amountCents,
    paidById: 'alice',
    date: '2026-12-20',
    category: 'food',
    splitMode: SPLIT_MODES.EVENLY,
    paidFor: [
      { participantId: 'alice', shares: 1 },
      { participantId: 'bob', shares: 1 },
      { participantId: 'charlie', shares: 1 },
    ],
  });
  assert.ok(savedWithExpense);

  const balances = getBalances(savedWithExpense.expenses, savedWithExpense.participants);
  // 333 + 333 + 334 === 1000 cents exact
  const sumShares = balances.alice.paidFor + balances.bob.paidFor + balances.charlie.paidFor;
  assert.equal(sumShares, 1000);
  assert.equal(balances.alice.paid, 1000);
  assert.equal(balances.alice.paidFor, 333);
  assert.equal(balances.bob.paidFor, 333);
  assert.equal(balances.charlie.paidFor, 334);

  // Net balances sum strictly to 0
  assert.equal(balances.alice.total, 667);
  assert.equal(balances.bob.total, -333);
  assert.equal(balances.charlie.total, -334);
  assert.equal(balances.alice.total + balances.bob.total + balances.charlie.total, 0);

  const plan = getSuggestedReimbursements(balances);
  assert.equal(plan.length, 2);
  const totalReimbursed = plan.reduce((sum, r) => sum + r.amount, 0);
  assert.equal(totalReimbursed, 667);

  const summaryEn = formatSettlementMessage(savedWithExpense, balances, plan, 'en');
  assert.match(summaryEn, /Total recorded: \$10\.00 \(1 expense\)/);
  assert.match(summaryEn, /\$3\.33/);
  assert.match(summaryEn, /\$3\.34/);

  // Settle both transfers in cents and record US settlementMethod + paymentHandle
  for (const transfer of plan) {
    const settled = saveExpense(group.id, {
      kind: 'settlement',
      title: `[Settlement] ${transfer.from} paid ${transfer.to}`,
      amount: transfer.amount,
      paidById: transfer.from,
      date: '2026-12-21',
      category: 'other',
      splitMode: SPLIT_MODES.BY_AMOUNT,
      paidFor: [{ participantId: transfer.to, shares: transfer.amount }],
      settlementMethod: 'VENMO',
      paymentHandle: '@alice-nyc',
    });
    assert.ok(settled);
  }

  const afterSettle = loadGroups().find(g => g.id === group.id);
  assert.equal(getGroupExpenses(afterSettle).length, 1);
  const finalBalances = getBalances(afterSettle.expenses, afterSettle.participants);
  assert.equal(finalBalances.alice.total, 0);
  assert.equal(finalBalances.bob.total, 0);
  assert.equal(finalBalances.charlie.total, 0);
  assert.deepEqual(getSuggestedReimbursements(finalBalances), []);

  const recordedSettlements = afterSettle.expenses.filter(e => e.kind === 'settlement');
  assert.equal(recordedSettlements.length, 2);
  assert.equal(recordedSettlements[0].settlementMethod, 'VENMO');
  assert.equal(recordedSettlements[0].paymentHandle, '@alice-nyc');
});

test('legacy pre-Phase-2 non-VND float groups migrate once on load without re-scaling on subsequent loads or altering VND groups', () => {
  const legacyUsdGroup = {
    id: 'legacy-usd',
    name: 'SF Roadtrip',
    currency: 'USD',
    isReadOnly: false,
    participants: [
      { id: 'p1', name: 'Dana' },
      { id: 'p2', name: 'Evan' },
    ],
    expenses: [
      {
        id: 'e1',
        title: 'Gas',
        amount: 19.99,
        paidById: 'p1',
        splitMode: SPLIT_MODES.EVENLY,
        paidFor: [{ participantId: 'p1', shares: 1 }, { participantId: 'p2', shares: 1 }],
      },
      {
        id: 'e2',
        title: 'Snacks',
        amount: 12.5,
        paidById: 'p2',
         payers: [{ participantId: 'p2', amount: 12.5 }],
        splitMode: SPLIT_MODES.BY_AMOUNT,
        paidFor: [{ participantId: 'p1', shares: 5.25 }, { participantId: 'p2', shares: 7.25 }],
      },
    ],
  };
  const legacyVndGroup = {
    id: 'legacy-vnd',
    name: 'Hội An',
    currency: 'VND',
    isReadOnly: false,
    participants: [{ id: 'p1', name: 'An' }, { id: 'p2', name: 'Bình' }],
    expenses: [
      {
        id: 'v1',
        title: 'Cơm gà',
        amount: 150000,
        paidById: 'p1',
        splitMode: SPLIT_MODES.EVENLY,
        paidFor: [{ participantId: 'p1', shares: 1 }, { participantId: 'p2', shares: 1 }],
      },
    ],
  };

  localStorage.setItem('halo_group_splitter_v1', JSON.stringify([legacyUsdGroup, legacyVndGroup]));

  const firstLoad = loadGroups();
  const migratedUsd = firstLoad.find(g => g.id === 'legacy-usd');
  const untouchedVnd = firstLoad.find(g => g.id === 'legacy-vnd');

  assert.equal(migratedUsd.minorUnitsVersion, 1);
  assert.equal(migratedUsd.expenses[0].amount, 1999);
  // EVENLY share weights remain 1 (not scaled by 100)
  assert.equal(migratedUsd.expenses[0].paidFor[0].shares, 1);
  assert.equal(migratedUsd.expenses[1].amount, 1250);
  assert.equal(migratedUsd.expenses[1].payers[0].amount, 1250);
  // BY_AMOUNT shares scale to cents
  assert.equal(migratedUsd.expenses[1].paidFor[0].shares, 525);
  assert.equal(migratedUsd.expenses[1].paidFor[1].shares, 725);

  // VND group remains untouched
  assert.equal(untouchedVnd.expenses[0].amount, 150000);

  // Second load is idempotent (does not multiply by 100 again)
  const secondLoad = loadGroups();
  assert.equal(secondLoad.find(g => g.id === 'legacy-usd').expenses[0].amount, 1999);
});

test('group currency can be changed while empty and is locked once expenses exist', () => {
  const group = createNewGroup({
    name: 'Flexible Group',
    lang: 'en',
    participants: [{ id: 'a', name: 'Alex' }, { id: 'b', name: 'Blair' }],
  });
  assert.equal(group.currency, 'USD');

  const switchedToEur = updateGroup(group.id, { currency: 'EUR' });
  assert.equal(switchedToEur.currency, 'EUR');

  assert.ok(saveExpense(group.id, {
    title: 'Train tickets',
    amount: 4500,
    paidById: 'a',
    splitMode: SPLIT_MODES.EVENLY,
    paidFor: [{ participantId: 'a', shares: 1 }, { participantId: 'b', shares: 1 }],
  }));

  const attemptedChange = updateGroup(group.id, { name: 'Europe Rail', currency: 'VND' });
  assert.equal(attemptedChange.name, 'Europe Rail');
  assert.equal(attemptedChange.currency, 'EUR');
});

test('i18n groupSplitMessages dictionary maintains 100% vi/en key parity and covers all US settlement methods', () => {
  assert.deepEqual(
    Object.keys(GROUP_SPLIT_MESSAGES.vi).sort(),
    Object.keys(GROUP_SPLIT_MESSAGES.en).sort(),
  );
  for (const key of Object.keys(GROUP_SPLIT_MESSAGES.vi)) {
    assert.ok(GROUP_SPLIT_MESSAGES.vi[key].trim().length > 0, `Empty vi key: ${key}`);
    assert.ok(GROUP_SPLIT_MESSAGES.en[key].trim().length > 0, `Empty en key: ${key}`);
    assert.equal(getGroupSplitMessage('vi', key), GROUP_SPLIT_MESSAGES.vi[key]);
    assert.equal(getGroupSplitMessage('en', key), GROUP_SPLIT_MESSAGES.en[key]);
  }

  const methodCodes = US_SETTLEMENT_METHODS.map(m => m.code);
  assert.deepEqual(methodCodes, ['ZELLE', 'VENMO', 'PAYPAL', 'CASH_APP', 'BANK_TRANSFER', 'CASH']);
  for (const code of methodCodes) {
    assert.ok(getUsSettlementMethodLabel(code, 'en').length > 0);
    assert.ok(getUsSettlementMethodLabel(code, 'vi').length > 0);
  }
});
