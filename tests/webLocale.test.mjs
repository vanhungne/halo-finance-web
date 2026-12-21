import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_WEB_TIME_ZONE,
  normalizeWebLang,
  resolveWebLocale,
  toAcceptLanguage,
  resolveAcceptLanguageHeader,
  resolveTimeZoneHeader,
} from '../src/utils/locale.js';
import {
  formatCleanDate,
  formatCleanDateTime,
  formatCompactCreatedAt,
} from '../src/utils/dateFormat.js';
import {
  ACTIVE_TOOLS,
  TOOL_CATALOG,
  TOOL_CATEGORIES,
  localizeTool,
  localizeToolCategory,
} from '../src/pages/tools/toolsCatalog.mjs';
import { toolsMetadata } from '../src/pages/tools/toolsSeo.mjs';
import {
  amountInput,
  currencyText,
  dayText,
  decimal,
  numberText,
  toolErrorText,
} from '../src/pages/tools/toolsMath.mjs';
import {
  CATEGORIES,
  POPULAR_CURRENCIES,
  SPLIT_MODES,
  formatMoney,
  formatSettlementMessage,
  getBalances,
  getCategoryName,
  getSuggestedReimbursements,
  isSettlement,
} from '../src/pages/groupSplit/groupSplitLogic.js';
import { cloneGroup, createNewGroup } from '../src/pages/groupSplit/groupSplitStorage.js';
import {
  ADVICE,
  BANDS,
  MAINTENANCE,
  OPTIONS,
  QUESTIONS,
  STRENGTHS,
  evaluateSurvey,
} from '../src/components/home/financialWellbeing.mjs';
import { authSessionMessage } from '../src/services/auth/sessionMessages.js';

function makeStorage(entries = {}) {
  const map = new Map(Object.entries(entries));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, val) => map.set(key, String(val)),
    removeItem: (key) => map.delete(key),
  };
}

test('locale helper normalizes language tags, prioritizes public vs admin-v2 storage keys, and maps Accept-Language safely in Node', () => {
  assert.equal(normalizeWebLang('en'), 'en');
  assert.equal(normalizeWebLang('EN-US'), 'en');
  assert.equal(normalizeWebLang('vi'), 'vi');
  assert.equal(normalizeWebLang('vi-VN'), 'vi');
  for (const invalid of [null, undefined, '', 'fr', '<script>', 123]) {
    assert.equal(normalizeWebLang(invalid), null);
  }

  // Safe default in Node when window/localStorage are undefined
  assert.equal(resolveWebLocale(), 'vi');
  assert.equal(resolveAcceptLanguageHeader(), 'vi-VN');

  // Denied storage fails closed to 'vi'
  const throwingStorage = {
    get getItem() {
      throw new Error('SecurityError');
    },
  };
  assert.equal(resolveWebLocale({ pathname: '/', storage: throwingStorage }), 'vi');

  // Public routes prefer preferred_lang, fallback halo-admin-locale
  const mixedStorage = makeStorage({ 'preferred_lang': 'en', 'halo-admin-locale': 'vi' });
  assert.equal(resolveWebLocale({ pathname: '/tools/currency-converter/', storage: mixedStorage }), 'en');
  assert.equal(resolveAcceptLanguageHeader({ pathname: '/login', storage: mixedStorage }), 'en-US');

  // Admin V2 routes prefer halo-admin-locale, fallback preferred_lang
  assert.equal(resolveWebLocale({ pathname: '/admin-v2/accounts', storage: mixedStorage }), 'vi');
  assert.equal(resolveAcceptLanguageHeader({ pathname: '/admin-v2/accounts', storage: mixedStorage }), 'vi-VN');

  const adminOnlyEn = makeStorage({ 'halo-admin-locale': 'en' });
  assert.equal(resolveWebLocale({ pathname: '/', storage: adminOnlyEn }), 'en');
  assert.equal(resolveWebLocale({ pathname: '/admin-v2', storage: adminOnlyEn }), 'en');

  assert.equal(toAcceptLanguage('en'), 'en-US');
  assert.equal(toAcceptLanguage('en-GB'), 'en-US');
  assert.equal(toAcceptLanguage('vi'), 'vi-VN');
  assert.equal(toAcceptLanguage('unknown'), 'vi-VN');

  assert.equal(DEFAULT_WEB_TIME_ZONE, 'Asia/Ho_Chi_Minh');
  const resolvedZone = resolveTimeZoneHeader();
  assert.ok(resolvedZone === 'UTC' || resolvedZone.includes('/'));
  assert.equal(resolveTimeZoneHeader({ timeZone: '  America/New_York  ' }), 'America/New_York');
  assert.equal(resolveTimeZoneHeader({ timeZone: 'UTC' }), 'UTC');
  assert.equal(resolveTimeZoneHeader({ timeZone: 'PST' }), 'Asia/Ho_Chi_Minh');
  assert.equal(resolveTimeZoneHeader({ timeZone: '', fallback: 'UTC' }), 'UTC');
  assert.equal(resolveTimeZoneHeader({ timeZone: 'Evil/Zone\r\nX-Injected: 1' }), 'Asia/Ho_Chi_Minh');
});

test('formatCleanDate and formatCleanDateTime preserve Vietnamese defaults and format US MM/dd/yyyy + 12h clock in English', () => {
  assert.equal(formatCleanDate(null), '--');
  assert.equal(formatCleanDate('', 'en'), '--');
  assert.equal(formatCleanDateTime(null), '--');
  assert.equal(formatCleanDateTime('', 'en'), '--');

  const afternoon = new Date(2026, 10, 1, 15, 5, 0); // Nov 01, 2026 at 15:05 local
  assert.equal(formatCleanDate(afternoon), '01/11/2026');
  assert.equal(formatCleanDate(afternoon, 'vi'), '01/11/2026');
  assert.equal(formatCleanDate(afternoon, 'en'), '11/01/2026');
  assert.equal(formatCleanDate(afternoon, 'en-US'), '11/01/2026');

  assert.equal(formatCleanDateTime(afternoon), '15:05 · 01/11/2026');
  assert.equal(formatCleanDateTime(afternoon, 'vi'), '15:05 · 01/11/2026');
  assert.equal(formatCleanDateTime(afternoon, 'en'), '3:05 PM · 11/01/2026');
  assert.equal(formatCleanDateTime(afternoon, 'en-US'), '3:05 PM · 11/01/2026');

  const midnight = new Date(2026, 0, 15, 0, 9, 0); // Jan 15, 2026 at 00:09 local
  assert.equal(formatCleanDateTime(midnight, 'vi'), '00:09 · 15/01/2026');
  assert.equal(formatCleanDateTime(midnight, 'en'), '12:09 AM · 01/15/2026');

  const noon = new Date(2026, 2, 25, 12, 30, 0); // Mar 25, 2026 at 12:30 local
  assert.equal(formatCleanDateTime(noon, 'vi'), '12:30 · 25/03/2026');
  assert.equal(formatCleanDateTime(noon, 'en'), '12:30 PM · 03/25/2026');

  // Unparseable ISO-like string fallback respects vi vs en
  assert.equal(formatCleanDate('2026-13-45T10:20:30Z', 'vi'), '45/13/2026');
  assert.equal(formatCleanDate('2026-13-45T10:20:30Z', 'en'), '13/45/2026');

  // Default locale argument automatically follows resolveWebLocale() from window.localStorage
  const prevWindow = globalThis.window;
  globalThis.window = {
    localStorage: makeStorage({ preferred_lang: 'en' }),
    location: { pathname: '/dashboard' },
  };
  try {
    assert.equal(formatCleanDate(afternoon), '11/01/2026');
    assert.equal(formatCleanDateTime(afternoon), '3:05 PM · 11/01/2026');
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }
});

test('formatCompactCreatedAt keeps default Vietnamese output identical and formats clean English without Vietnamese tokens', () => {
  const createdIso = '2026-11-01T08:05:00.000Z'; // 15:05 on 01/11/2026 Asia/Ho_Chi_Minh
  const sameDayNow = '2026-11-01T10:00:00.000Z';
  const laterMonthNow = '2026-12-10T10:00:00.000Z';
  const nextYearNow = '2027-01-10T10:00:00.000Z';

  assert.deepEqual(formatCompactCreatedAt(createdIso, sameDayNow), {
    text: '15:05',
    fullText: '15:05 · ngày 01/11/2026',
    dateTime: createdIso,
  });
  assert.deepEqual(formatCompactCreatedAt(createdIso, laterMonthNow, 'vi'), {
    text: '15:05 · ngày 01/11',
    fullText: '15:05 · ngày 01/11/2026',
    dateTime: createdIso,
  });

  const enSameDay = formatCompactCreatedAt(createdIso, sameDayNow, 'en');
  assert.equal(enSameDay.text, '15:05');
  assert.ok(!enSameDay.fullText.includes('ngày'));
  assert.match(enSameDay.fullText, /^15:05 · Nov 01, 2026$/);

  const enLaterMonth = formatCompactCreatedAt(createdIso, laterMonthNow, 'en');
  assert.ok(!enLaterMonth.text.includes('ngày'));
  assert.match(enLaterMonth.text, /^15:05 · Nov 01$/);

  const enNextYear = formatCompactCreatedAt(createdIso, nextYearNow, 'en');
  assert.match(enNextYear.text, /^15:05 · Nov 01, 2026$/);
  assert.equal(formatCompactCreatedAt('', sameDayNow, 'en'), null);
});

test('tools catalog, SEO metadata, and math formatters preserve Vietnamese prerender defaults while providing full English parity', () => {
  assert.equal(ACTIVE_TOOLS.length, 8);

  for (const cat of TOOL_CATEGORIES) {
    assert.equal(localizeToolCategory(cat, 'vi'), cat);
    const enCat = localizeToolCategory(cat, 'en');
    assert.ok(enCat && enCat !== cat);
  }

  for (const tool of TOOL_CATALOG) {
    const viTool = localizeTool(tool, 'vi');
    const enTool = localizeTool(tool, 'en');
    assert.equal(viTool.title, tool.title);
    assert.equal(viTool.heading, tool.heading);
    assert.notEqual(enTool.title, tool.title);
    assert.notEqual(enTool.heading, tool.heading);
    assert.notEqual(enTool.seoTitle, tool.seoTitle);
    assert.notEqual(enTool.description, tool.description);

    const viMeta = toolsMetadata(tool);
    const enMeta = toolsMetadata(tool, 'en');
    assert.equal(viMeta.url, enMeta.url);
    assert.equal(viMeta.index, enMeta.index);
    assert.ok(viMeta.title.includes(tool.seoTitle));
    assert.ok(enMeta.title.includes(tool.en.seoTitle));

    if (tool.enabled) {
      assert.equal(enTool.steps.length, 3);
      assert.ok(enTool.faqs.length >= 3);
      assert.ok(enTool.method.length > 100);
      assert.ok(enTool.limit.length > 100);
      assert.equal(viMeta.schema[0].inLanguage, 'vi');
      assert.equal(enMeta.schema[0].inLanguage, 'en');
      assert.equal(enMeta.schema[0].name, enTool.title);
    }
  }

  const notFoundVi = toolsMetadata(null);
  const notFoundEn = toolsMetadata(null, 'en');
  assert.match(notFoundVi.title, /Không tìm thấy công cụ/);
  assert.match(notFoundEn.title, /Tool not found/);

  assert.equal(dayText('2026-11-04'), '04/11/2026');
  assert.equal(dayText('2026-11-04', 'en'), 'Nov 04, 2026');
  assert.equal(dayText(null, 'vi'), 'Chưa có ngày dữ liệu');
  assert.equal(dayText(null, 'en'), 'No data date available');
  assert.equal(currencyText(decimal('2574600'), 'VND'), '2.574.600 VND');
  assert.equal(currencyText(decimal('2574600'), 'VND', 'en'), '2,574,600 VND');
  assert.equal(numberText(decimal('1234.56'), 2, 'en'), '1,234.56');
  assert.throws(() => amountInput('-5', 'en'), /Enter a non-negative number/);
  assert.match(toolErrorText({ code: 'HTTP_429' }, 'en'), /Rate limit/);
  assert.match(toolErrorText({ code: 'HTTP_429' }, 'vi'), /giới hạn/);
});

test('Group Split categories, currencies, money formatting, settlement messages, and storage support both vi and en', () => {
  for (const cat of CATEGORIES) {
    assert.ok(cat.name && cat.nameEn && cat.name !== cat.nameEn);
    assert.equal(getCategoryName(cat, 'vi'), cat.name);
    assert.equal(getCategoryName(cat, 'en'), cat.nameEn);
  }
  for (const cur of POPULAR_CURRENCIES) {
    assert.ok(cur.name && cur.nameEn);
  }

  assert.equal(formatMoney(200000, 'VND'), '200.000 đ');
  assert.equal(formatMoney(200000, 'VND', 'en'), '200,000 VND');

  const participants = [{ id: 'a', name: 'An' }, { id: 'b', name: 'Binh' }];
  const expenses = [
    { title: 'Dinner', amount: 200000, paidById: 'a', paidFor: [{ participantId: 'a' }, { participantId: 'b' }] },
  ];
  const group = { name: 'Da Lat Trip', currency: 'VND', participants, expenses };
  const balances = getBalances(expenses, participants);
  const plan = getSuggestedReimbursements(balances);

  const msgVi = formatSettlementMessage(group, balances, plan);
  const msgEn = formatSettlementMessage(group, balances, plan, 'en');
  assert.match(msgVi, /Tổng ghi nhận: 200\.000 đ \(1 khoản\)/);
  assert.match(msgVi, /Binh → An: 100\.000 đ/);
  assert.match(msgEn, /GROUP EXPENSE SETTLEMENT: DA LAT TRIP/);
  assert.match(msgEn, /Total recorded: 200,000 VND \(1 expense\)/);
  assert.match(msgEn, /Binh → An: 100,000 VND/);

  assert.equal(isSettlement({ kind: 'settlement', title: '[Settlement] Binh paid An', amount: 100000, paidById: 'b', paidFor: [{ participantId: 'a', shares: 100000 }], splitMode: SPLIT_MODES.BY_AMOUNT }), true);

  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = makeStorage();
  try {
    const enGroup = createNewGroup({ name: '', currency: 'VND', participants: [], lang: 'en' });
    assert.equal(enGroup.name, 'New group');
    assert.equal(enGroup.participants[0].name, 'Member 1');
    const clonedEn = cloneGroup(enGroup.id, 'en');
    assert.match(clonedEn.name, /\(My copy\)$/);
  } finally {
    if (prevStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prevStorage;
  }
});

test('financial well-being survey and auth session messages cover both vi and en cleanly', () => {
  const answers = Object.fromEntries(QUESTIONS.map((q) => [q.id, 2]));
  const result = evaluateSurvey(answers, '18-61', 'self');
  assert.equal(result.score, 50);

  for (const lang of ['vi', 'en']) {
    assert.equal(OPTIONS[lang].length, 2);
    for (const band of BANDS) assert.ok(band[lang]);
    for (const q of QUESTIONS) assert.ok(q[lang]);
    for (const key of Object.keys(ADVICE)) assert.equal(ADVICE[key][lang].length, 2);
    for (const key of Object.keys(STRENGTHS)) assert.ok(STRENGTHS[key][lang]);
    assert.equal(MAINTENANCE[lang].length, 3);
    assert.ok(authSessionMessage('AUTH_CREDENTIALS_REJECTED', lang).length > 5);
  }
  assert.notEqual(
    authSessionMessage('AUTH_CREDENTIALS_REJECTED', 'vi'),
    authSessionMessage('AUTH_CREDENTIALS_REJECTED', 'en'),
  );
});
