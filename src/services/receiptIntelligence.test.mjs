import test from "node:test";
import assert from "node:assert/strict";
import { normalizeAndValidateReceipt, toLegacyReceiptResult } from "./receiptIntelligence.js";
import { REASONING_LEVELS } from "./aiManagementService.js";

test("normalizes Vietnamese money and completes a reconciled receipt", () => {
  const result = normalizeAndValidateReceipt({
    schemaVersion: "2.0",
    documentType: "RETAIL_RECEIPT",
    isFinancialDocument: true,
    merchant: { name: "Cửa hàng A", taxCode: "0312345678" },
    document: { transactionDate: "09/10/2026" },
    money: { currencyCode: "VND", subtotal: "100.000", taxAmount: "8.000", totalAmount: "108.000" },
    lineItems: [{ description: "Mặt hàng", lineTotal: "100.000" }],
    confidence: { overall: 0.96, totalAmount: 0.99 },
    quality: {},
    fraudAssessment: {},
    warnings: [],
  });

  assert.equal(result.money.totalAmount, 108000);
  assert.equal(result.document.transactionDate, "2026-10-09");
  assert.equal(result.reconciliation.totalMatches, true);
  assert.equal(result.status, "COMPLETED");
});

test("holds an edited and arithmetically inconsistent receipt", () => {
  const result = normalizeAndValidateReceipt({
    schemaVersion: "2.0",
    documentType: "VAT_INVOICE",
    isFinancialDocument: true,
    merchant: { name: "Nhà hàng A", taxCode: "0312345678" },
    document: { transactionDate: "2026-10-09" },
    money: { currencyCode: "VND", subtotal: 100000, taxAmount: 8000, totalAmount: 150000 },
    lineItems: [{ description: "Bữa trưa", lineTotal: 100000 }],
    confidence: { overall: 0.96, totalAmount: 0.98 },
    quality: {},
    fraudAssessment: {
      visualTamperingSuspected: true,
      overwrittenAmountSuspected: true,
      suspiciousReason: "Vùng tổng tiền có nền và phông chữ khác",
    },
    warnings: [],
  });

  assert.equal(result.status, "NEEDS_REVIEW");
  assert.equal(result.fraudRisk.riskLevel, "CRITICAL");
  assert.equal(result.fraudRisk.decision, "HOLD_FOR_REVIEW");
  assert.ok(result.warnings.includes("POSSIBLE_TAMPERING"));
  assert.ok(result.warnings.includes("TOTAL_MISMATCH"));
});

test("historical duplicate is a backend-context risk, not an AI guess", () => {
  const result = normalizeAndValidateReceipt({
    documentType: "RETAIL_RECEIPT",
    isFinancialDocument: true,
    merchant: { name: "Cửa hàng A" },
    document: { transactionDate: "2026-10-09" },
    money: { currencyCode: "VND", totalAmount: 100000 },
    lineItems: [],
    confidence: { overall: 0.95, totalAmount: 0.98 },
    quality: {},
    fraudAssessment: {},
    warnings: [],
  }, { duplicateDocument: true, duplicateCount: 1 });

  assert.equal(result.fraudRisk.requiresManualReview, true);
  assert.ok(result.warnings.includes("POSSIBLE_DUPLICATE"));
});

test("normalizes backend ExpenseOcrResponse fields (categoryInfo, fieldConfidence, status)", () => {
  const result = normalizeAndValidateReceipt({
    schemaVersion: "2.0",
    status: "COMPLETED",
    requiresReview: false,
    amount: 115000,
    currency: "VND",
    transactionDate: "2026-11-19T00:00:00+00:00",
    dateDefaulted: false,
    categoryInfo: { id: "cat-food", name: "Ăn uống" },
    documentType: "RESTAURANT_RECEIPT",
    merchant: "Highlands Coffee",
    merchantTaxCode: "0102879179",
    subtotal: 115000,
    taxAmount: 0,
    confidence: 0.96,
    fieldConfidence: {
      merchant: 0.98,
      transactionDate: 0.95,
      totalAmount: 0.99,
      currency: 0.99,
      lineItems: 0.94,
      category: 0.95,
    },
    items: [
      { description: "Phin Sữa Đá", quantity: 2, unitPrice: 45000, lineTotal: 90000 },
      { description: "Bánh Mì Que", quantity: 1, unitPrice: 25000, lineTotal: 25000 },
    ],
    warnings: [],
    fraudRisk: {
      score: 0,
      riskLevel: "LOW",
      decision: "ALLOW",
      requiresManualReview: false,
      reasons: [],
    },
  });

  const legacy = toLegacyReceiptResult(result);
  assert.equal(result.status, "COMPLETED");
  assert.equal(result.confidence.totalAmount, 0.99);
  assert.equal(legacy.category, "Ăn uống");
  assert.equal(legacy.totalAmount, 115000);
  assert.ok(!result.warnings.includes("LOW_CONFIDENCE"));
});

test("preserves REJECTED status and clears defaulted date for non-receipt images", () => {
  const result = normalizeAndValidateReceipt({
    schemaVersion: "2.0",
    status: "REJECTED",
    requiresReview: false,
    amount: 0,
    currency: "VND",
    transactionDate: "2026-11-19T10:00:00+00:00",
    dateDefaulted: true,
    documentType: "NOT_A_RECEIPT",
    merchant: "",
    confidence: 0.1,
    fieldConfidence: { totalAmount: 0 },
    items: [],
    warnings: ["NOT_A_RECEIPT", "TOTAL_MISSING"],
  });

  assert.equal(result.isFinancialDocument, false);
  assert.equal(result.status, "REJECTED");
  assert.equal(result.document.transactionDate, null);
  assert.ok(result.warnings.includes("NOT_A_RECEIPT"));
});

test("REASONING_LEVELS use valid Gemini 4 / 3.1 gateway models and exclude retired models", () => {
  const low = REASONING_LEVELS.find((lvl) => lvl.id === "low");
  const medium = REASONING_LEVELS.find((lvl) => lvl.id === "medium");
  const high = REASONING_LEVELS.find((lvl) => lvl.id === "high");
  assert.equal(low?.model, "gemini-4-carbon");
  assert.equal(medium?.model, "gemini-4-neon");
  assert.equal(high?.model, "gemini-3.1-pro");
  const retired = new Set(["gemini-3.7-flash", "gemini-3.5-flash-lite", "gemini-3.8-flash"]);
  assert.ok(REASONING_LEVELS.every((lvl) => !retired.has(lvl.model)));
});
