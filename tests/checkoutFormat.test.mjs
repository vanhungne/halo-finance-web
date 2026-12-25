import { test } from "node:test";
import assert from "node:assert/strict";
import { formatMoney, readHandoffCode, safeQrUrl, secondsUntil, formatCountdown, periodLabel } from "../src/services/billing/checkoutFormat.mjs";

test("money is grouped from the whole-đồng string without floating point", () => {
  assert.equal(formatMoney("199000"), "199.000 đ");
  assert.equal(formatMoney("1990000", true), "1,990,000 VND");
  assert.equal(formatMoney("0"), "0 đ");
  assert.equal(formatMoney("999999999999999"), "999.999.999.999.999 đ");
  for (const bad of [undefined, null, 199000, "", "199000.5", "-1000", "1e6", "1234567890123456"]) assert.equal(formatMoney(bad), "—");
});

test("the handoff code is read from the fragment only when it can be a code", () => {
  const code = "a".repeat(43);
  assert.equal(readHandoffCode(`#c=${code}`), code);
  assert.equal(readHandoffCode(`c=${code}`), code);
  assert.equal(readHandoffCode("#c=short"), null);
  assert.equal(readHandoffCode("#c=" + "a".repeat(42) + "%3C"), null);
  assert.equal(readHandoffCode(""), null);
  assert.equal(readHandoffCode(undefined), null);
});

test("only SePay's QR image is shown", () => {
  const good = "https://qr.sepay.vn/img?acc=0123456789&bank=MBBank&amount=199000&des=HALOABCD2345";
  assert.equal(safeQrUrl(good), good);
  for (const bad of ["http://qr.sepay.vn/img?acc=1", "https://qr.sepay.vn.evil.example/img", "https://evil.example/img", "https://user@qr.sepay.vn/img",
    "https://qr.sepay.vn:444/img", "https://qr.sepay.vn/other", "javascript:alert(1)", "", null]) assert.equal(safeQrUrl(bad), null);
});

test("countdown and period labels", () => {
  assert.equal(secondsUntil("2026-12-26T10:00:30Z", Date.parse("2026-12-26T10:00:00Z")), 30);
  assert.equal(secondsUntil("2026-12-26T09:00:00Z", Date.parse("2026-12-26T10:00:00Z")), 0);
  assert.equal(secondsUntil("not a date"), 0);
  assert.equal(formatCountdown(1799), "29:59");
  assert.equal(formatCountdown(-5), "00:00");
  assert.equal(periodLabel(30), "1 tháng");
  assert.equal(periodLabel(365, true), "1 year");
  assert.equal(periodLabel(90), "3 tháng");
  assert.equal(periodLabel(14, true), "14 days");
});
