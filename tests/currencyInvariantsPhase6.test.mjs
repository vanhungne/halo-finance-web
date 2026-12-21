import assert from "node:assert/strict";
import test from "node:test";
import {
  SPLIT_MODES,
  formatMoney,
  getBalances,
  getSuggestedReimbursements,
  minorUnitsToInputString,
  parseMoneyToMinorUnits,
} from "../src/pages/groupSplit/groupSplitLogic.js";
import { formatSubscriptionVnd } from "../src/adminV2/subscriptionCatalog.js";
import {
  formatCurrencyTotal,
  groupAmountsByCurrency,
} from "../src/adminV2/multiCurrencyRevenue.js";
import { adminMessages, adminTranslate } from "../src/adminV2/adminMessages.js";

test("USD cent parsing and minor-unit round-trips preserve exact integer cents with zero floating-point drift", () => {
  const exactCases = [
    ["19.99", 1999],
    ["19.90", 1990],
    ["0.01", 1],
    ["0.10", 10],
    ["0.20", 20],
    ["0.29", 29],
    ["0.57", 57],
    ["0.58", 58],
    ["4.10", 410],
    ["47.83", 4783],
    ["100.01", 10001],
    ["999,999.99", 99999999],
    ["$999,999.99", 99999999],
    ["-$19.99", -1999],
  ];

  for (const [input, expectedCents] of exactCases) {
    assert.equal(
      parseMoneyToMinorUnits(input, "USD"),
      expectedCents,
      `Expected ${input} -> ${expectedCents} cents`,
    );
  }

  // Classic 0.10 + 0.20 === 0.30 invariant in integer cents
  const sumTenAndTwentyCents =
    parseMoneyToMinorUnits("0.10", "USD") + parseMoneyToMinorUnits("0.20", "USD");
  assert.equal(sumTenAndTwentyCents, 30);
  assert.equal(minorUnitsToInputString(sumTenAndTwentyCents, "USD"), "0.30");
  assert.equal(formatMoney(sumTenAndTwentyCents, "USD", "en"), "$0.30");
  assert.equal(formatMoney(sumTenAndTwentyCents, "USD", "vi"), "$0.30");

  // Round-trip minorUnitsToInputString <-> parseMoneyToMinorUnits for USD and VND
  const usdRoundTripCents = [
    0, 1, 9, 10, 29, 30, 57, 58, 99, 100, 333, 334, 1990, 1999, 4783, 10001,
    99999999, -1, -334, -1999,
  ];
  for (const cents of usdRoundTripCents) {
    const str = minorUnitsToInputString(cents, "USD");
    assert.match(str, /^-?\d+\.\d{2}$/);
    assert.equal(parseMoneyToMinorUnits(str, "USD"), cents);
  }

  const vndRoundTripUnits = [0, 1000, 65000, 199000, 1500000, 43250000, -50000];
  for (const dong of vndRoundTripUnits) {
    const str = minorUnitsToInputString(dong, "VND");
    assert.match(str, /^-?\d+$/);
    assert.equal(parseMoneyToMinorUnits(str, "VND"), dong);
  }
});

test("split conservation invariant holds across prime participant counts (3, 7, 11) for USD cent amounts ($10.00, $100.01, $47.83)", () => {
  const primeCounts = [3, 7, 11];
  const usdAmounts = [
    ["$10.00", 1000],
    ["$100.01", 10001],
    ["$47.83", 4783],
  ];

  for (const count of primeCounts) {
    const participants = Array.from({ length: count }, (_, idx) => ({
      id: `member_${String(idx + 1).padStart(2, "0")}`,
      name: `Member ${idx + 1}`,
    }));

    for (const [amountText, expectedCents] of usdAmounts) {
      const cents = parseMoneyToMinorUnits(amountText, "USD");
      assert.equal(cents, expectedCents);

      const splitModesToVerify = [
        {
          mode: SPLIT_MODES.EVENLY,
          paidFor: participants.map((p) => ({ participantId: p.id, shares: 1 })),
        },
        {
          mode: SPLIT_MODES.BY_SHARES,
          paidFor: participants.map((p, idx) => ({
            participantId: p.id,
            shares: (idx % 3) + 1,
          })),
        },
        {
          mode: SPLIT_MODES.BY_PERCENTAGE,
          paidFor: participants.map((p) => ({
            participantId: p.id,
            shares: 100 / count,
          })),
        },
      ];

      for (const { mode, paidFor } of splitModesToVerify) {
        const expenses = [
          {
            id: `exp_${count}_${cents}_${mode}`,
            title: `Dinner ${amountText}`,
            amount: cents,
            paidById: participants[0].id,
            splitMode: mode,
            paidFor,
          },
        ];

        const balances = getBalances(expenses, participants);
        const entries = Object.values(balances);
        assert.equal(entries.length, count);

        for (const entry of entries) {
          assert.ok(Number.isSafeInteger(entry.paid));
          assert.ok(Number.isSafeInteger(entry.paidFor));
          assert.ok(Number.isSafeInteger(entry.total));
          assert.equal(entry.total, entry.paid - entry.paidFor);
        }

        const sumPaid = entries.reduce((acc, b) => acc + b.paid, 0);
        const sumOwed = entries.reduce((acc, b) => acc + b.paidFor, 0);
        const sumNet = entries.reduce((acc, b) => acc + b.total, 0);
        const totalPositiveNet = entries
          .filter((b) => b.total > 0)
          .reduce((acc, b) => acc + b.total, 0);
        const totalNegativeNet = entries
          .filter((b) => b.total < 0)
          .reduce((acc, b) => acc - b.total, 0);

        // Conservation invariants: sum(owed) === sum(paid) === expense cents, net === 0
        assert.equal(sumPaid, expectedCents);
        assert.equal(sumOwed, sumPaid);
        assert.equal(sumNet, 0);
        assert.equal(totalPositiveNet, totalNegativeNet);

        const reimbursements = getSuggestedReimbursements(balances);
        assert.ok(reimbursements.length <= count - 1);
        for (const transfer of reimbursements) {
          assert.ok(Number.isSafeInteger(transfer.amount) && transfer.amount > 0);
        }
        const sumReimbursements = reimbursements.reduce((acc, r) => acc + r.amount, 0);
        assert.equal(sumReimbursements, totalPositiveNet);

        // Executing all suggested reimbursements settles every participant strictly to 0
        const settlementEntries = reimbursements.map((r, idx) => ({
          id: `settle_${idx}`,
          kind: "settlement",
          title: `[Settlement] ${r.from} -> ${r.to}`,
          amount: r.amount,
          paidById: r.from,
          splitMode: SPLIT_MODES.BY_AMOUNT,
          paidFor: [{ participantId: r.to, shares: r.amount }],
        }));
        const settledBalances = getBalances(
          [...expenses, ...settlementEntries],
          participants,
        );
        for (const entry of Object.values(settledBalances)) {
          assert.equal(entry.total, 0);
        }
        assert.deepEqual(getSuggestedReimbursements(settledBalances), []);
      }
    }

    // Multi-expense rotating-payer conservation check across all 3 USD amounts combined
    const combinedCents = usdAmounts.reduce((acc, [, c]) => acc + c, 0);
    const multiExpenses = usdAmounts.map(([label, cents], idx) => ({
      id: `multi_${count}_${idx}`,
      title: `Bill ${label}`,
      amount: cents,
      paidById: participants[idx % count].id,
      splitMode: SPLIT_MODES.EVENLY,
      paidFor: participants.map((p) => ({ participantId: p.id, shares: 1 })),
    }));
    const multiBalances = getBalances(multiExpenses, participants);
    const multiEntries = Object.values(multiBalances);
    const multiPaid = multiEntries.reduce((acc, b) => acc + b.paid, 0);
    const multiOwed = multiEntries.reduce((acc, b) => acc + b.paidFor, 0);
    const multiPositiveNet = multiEntries
      .filter((b) => b.total > 0)
      .reduce((acc, b) => acc + b.total, 0);
    const multiPlan = getSuggestedReimbursements(multiBalances);
    assert.equal(multiPaid, combinedCents);
    assert.equal(multiOwed, multiPaid);
    assert.equal(
      multiPlan.reduce((acc, r) => acc + r.amount, 0),
      multiPositiveNet,
    );
  }
});

test("multiCurrencyRevenue strictly separates VND and USD buckets without raw cross-currency addition or float drift", () => {
  assert.deepEqual(groupAmountsByCurrency([]), []);
  assert.deepEqual(groupAmountsByCurrency(null), []);

  const ledgerItems = [
    { id: 1, currency: "VND", amount: 199000 },
    { id: 2, currency: "USD", amount: "19.99" },
    { id: 3, currency: "vnd", amount: "299000" },
    { id: 4, currency: "usd", amount: 0.01 },
    { id: 5, currency: "USD", amount: 0.1 },
    { id: 6, currency: "USD", amount: 0.2 },
  ];

  const grouped = groupAmountsByCurrency(ledgerItems, {
    getCurrency: (item) => item.currency,
    getAmount: (item) => item.amount,
  });

  assert.deepEqual(grouped, [
    { currencyCode: "VND", total: 498000 },
    { currencyCode: "USD", total: 20.3 },
  ]);

  // Never mixes VND (498,000) + USD (20.30) into a meaningless 498,020.3 number
  assert.equal(grouped.length, 2);
  assert.notEqual(grouped[0].total, 498020.3);

  // Unlabelled currency items stay isolated in UNKNOWN rather than polluting VND or USD
  const withUnknown = groupAmountsByCurrency([
    { currencyCode: "VND", totalAmount: 100000 },
    { currencyCode: "", totalAmount: 25 },
  ]);
  assert.deepEqual(withUnknown, [
    { currencyCode: "VND", total: 100000 },
    { currencyCode: "UNKNOWN", total: 25 },
  ]);

  // Malformed monetary values fail closed
  assert.throws(
    () => groupAmountsByCurrency([{ currency: "USD", amount: Number.NaN }]),
    TypeError,
  );
  assert.throws(
    () => groupAmountsByCurrency([{ currency: "USD", amount: "12,34,56" }]),
    TypeError,
  );

  assert.equal(formatCurrencyTotal(498000, "VND", "vi"), "498.000 ₫");
  assert.equal(formatCurrencyTotal(498000, "VND", "en"), "498,000 VND");
  assert.equal(formatCurrencyTotal(20.3, "USD", "en"), "$20.30");
  assert.equal(formatCurrencyTotal(20.3, "USD", "vi"), "$20.30");
  assert.equal(formatCurrencyTotal(1250.5, "USD", "en"), "$1,250.50");
});

test("Admin V2 formatSubscriptionVnd and adminMessages preserve byte-identical Vietnamese defaults and clear English VND labels", () => {
  // 1-arg default Vietnamese output remains 100% byte-identical
  assert.equal(formatSubscriptionVnd(199000), "199.000 ₫");
  assert.equal(formatSubscriptionVnd("9007199254740993"), "9.007.199.254.740.993 ₫");
  assert.equal(formatSubscriptionVnd("100.50"), "100,50 ₫");
  assert.equal(formatSubscriptionVnd(undefined), "Chưa có giá hợp lệ");
  assert.equal(formatSubscriptionVnd(100.5), "Xem giá ở chi tiết");

  // English locale uses commas + explicit VND code
  assert.equal(formatSubscriptionVnd(199000, "en"), "199,000 VND");
  assert.equal(formatSubscriptionVnd("9007199254740993", "en"), "9,007,199,254,740,993 VND");
  assert.equal(formatSubscriptionVnd("100.50", "en"), "100.50 VND");
  assert.equal(formatSubscriptionVnd(undefined, "en"), "Invalid price");
  assert.equal(formatSubscriptionVnd(100.5, "en"), "See price in details");
  assert.equal(formatSubscriptionVnd(Number("9007199254740993"), "en"), "See price in details");

  // Admin message dictionary multi-currency clarity & symmetry
  assert.deepEqual(
    Object.keys(adminMessages.vi).sort(),
    Object.keys(adminMessages.en).sort(),
  );
  assert.equal(
    adminTranslate("vi", "overview.revenueMonthly"),
    "Doanh thu gói tháng này (VND)",
  );
  assert.equal(
    adminTranslate("en", "overview.revenueMonthly"),
    "Plan revenue this month (VND)",
  );
  assert.equal(adminTranslate("vi", "subscriptions.price"), "Giá (VND)");
  assert.equal(adminTranslate("en", "subscriptions.price"), "Price (VND)");
});
