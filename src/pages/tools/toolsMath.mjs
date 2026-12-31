// Exact decimal arithmetic for informational conversions. Round only at presentation.
const isEnLang = lang => typeof lang === 'string' && lang.trim().toLowerCase().startsWith('en');

export function decimal(value) {
  const text = String(value);
  const match = /^(-?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(text);
  if (!match || text.length > 80) throw Error('INVALID_NUMBER');
  const fraction = match[3] ?? '', exponent = Number(match[4] ?? 0) - fraction.length;
  if (Math.abs(exponent) > 40) throw Error('NUMBER_TOO_LARGE');
  const n = BigInt(match[2] + fraction) * (match[1] ? -1n : 1n);
  return exponent >= 0 ? { n: n * 10n ** BigInt(exponent), d: 1n } : { n, d: 10n ** BigInt(-exponent) };
}
export const multiply = (a, b) => ({ n: a.n * b.n, d: a.d * b.d });
export function divide(a, b) { if (!b.n) throw Error('ZERO_DIVISOR'); return { n: a.n * b.d, d: a.d * b.n }; }
export function amountInput(value, lang = 'vi') {
  const text = String(value).trim();
  if (isEnLang(lang)) {
    if (!/^(?:\d{1,3}(?:,\d{3})+|\d{1,18})(?:\.\d{1,6})?$/.test(text) || text.split('.')[0].replaceAll(',', '').length > 18) {
      throw Error('Enter a non-negative number up to 18 digits; use a dot for decimals.');
    }
    return decimal(text.replaceAll(',', ''));
  }
  if (!/^(?:\d{1,3}(?:\.\d{3})+|\d{1,18})(?:,\d{1,6})?$/.test(text) || text.split(',')[0].replaceAll('.', '').length > 18) {
    throw Error('Nhập số không âm, tối đa 18 chữ số; dùng dấu phẩy cho phần thập phân.');
  }
  return decimal(text.replaceAll('.', '').replace(',', '.'));
}
export function formatAmountInput(value, lang = 'vi') {
  amountInput(value, lang);
  if (isEnLang(lang)) {
    const [whole, fraction] = String(value).trim().replaceAll(',', '').split('.');
    return BigInt(whole).toLocaleString('en-US') + (fraction == null ? '' : '.' + fraction);
  }
  const [whole, fraction] = String(value).trim().replaceAll('.', '').split(',');
  return BigInt(whole).toLocaleString('vi-VN') + (fraction == null ? '' : ',' + fraction);
}
export function numberText(value, digits = 2, lang = 'vi') {
  const en = isEnLang(lang);
  const scale = 10n ** BigInt(digits), negative = value.n * value.d < 0n;
  const n = value.n < 0n ? -value.n : value.n, d = value.d < 0n ? -value.d : value.d;
  if (!d) throw Error('INVALID_NUMBER');
  const rounded = (n * scale * 2n + d) / (d * 2n);
  const sep = en ? '.' : ',';
  return (negative && rounded ? '−' : '') + (rounded / scale).toLocaleString(en ? 'en-US' : 'vi-VN') +
    (digits ? sep + String(rounded % scale).padStart(digits, '0') : '');
}
export const currencyDigits = code => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits;
export const currencyText = (value, code = 'VND', lang = 'vi') => numberText(value, currencyDigits(code), lang) + ' ' + code;
export const convert = (amount, rate, lang = 'vi') => multiply(amountInput(amount, lang), decimal(rate));
export function metalValue(price, fx, grams) {
  return multiply(divide(multiply(decimal(price), decimal(fx)), decimal('31.1034768')), decimal(grams));
}
export const purchasingPower = (amount, from, to, lang = 'vi') => multiply(amountInput(amount, lang), divide(decimal(to), decimal(from)));

const enDayFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC', month: 'short', day: '2-digit', year: 'numeric',
});

export const dayText = (value, lang = 'vi') => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) {
    return isEnLang(lang) ? 'No data date available' : 'Chưa có ngày dữ liệu';
  }
  if (isEnLang(lang)) {
    return enDayFormatter.format(new Date(value + 'T00:00:00Z'));
  }
  return value.split('-').reverse().join('/');
};

export const timeText = (value, lang = 'vi') => new Intl.DateTimeFormat(isEnLang(lang) ? 'en-US' : 'vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh', dateStyle: isEnLang(lang) ? 'medium' : 'short', timeStyle: 'short',
}).format(new Date(value));

export function toolErrorText(error, lang = 'vi') {
  const en = isEnLang(lang);
  const code = error?.code ?? '';
  if (code === 'SCHEMA') return en ? 'Data is not in the expected format. Please try again later.' : 'Dữ liệu chưa đúng định dạng. Vui lòng thử lại sau.';
  if (code === 'ABORTED') return en ? 'Request cancelled.' : 'Đã hủy yêu cầu.';
  if (code === 'HTTP_429') return en ? 'Rate limit reached temporarily. Please try again later.' : 'Tạm thời giới hạn lượt truy cập. Hãy thử lại sau.';
  if (code.startsWith('HTTP_')) return en ? 'Unable to load data right now. Please try again later.' : 'Chưa tải được dữ liệu. Hãy thử lại sau.';
  if (code === 'TIMEOUT') return en ? 'Connection timed out. You can try reloading.' : 'Kết nối quá thời gian chờ. Bạn có thể thử tải lại.';
  if (code === 'NETWORK') return en ? 'Unable to load data. Check your network connection and try again.' : 'Chưa tải được dữ liệu. Hãy kiểm tra mạng rồi thử lại.';
  if (!en && error?.message) return error.message;
  return en ? 'Unable to load data right now. Please try again later.' : 'Chưa tải được dữ liệu. Hãy thử lại sau.';
}

export const today = () => new Date().toISOString().slice(0, 10);
export function ago(days) { const date = new Date(); date.setUTCDate(date.getUTCDate() - days); return date.toISOString().slice(0, 10); }
