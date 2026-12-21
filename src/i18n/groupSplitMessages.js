/**
 * Bilingual (vi / en) dictionary for Web Group Split Phase 2
 * (Minor-unit multi-currency & US settlement methods).
 */

export const GROUP_SPLIT_MESSAGES = {
  vi: {
    usSettlementTitle: 'Tùy chọn thanh toán (Mỹ & Quốc tế)',
    usSettlementButton: 'Thanh toán',
    paymentMethodLabel: 'Phương thức nhận tiền',
    paymentHandleLabel: 'Tài khoản / Handle nhận tiền',
    methodZelle: 'Zelle',
    methodVenmo: 'Venmo',
    methodPaypal: 'PayPal',
    methodCashApp: 'Cash App',
    methodBankTransfer: 'Chuyển khoản ngân hàng',
    methodCash: 'Tiền mặt',
    placeholderZelle: 'Email hoặc số điện thoại Mỹ',
    placeholderVenmo: '@username Venmo',
    placeholderPaypal: '@paypalme hoặc email',
    placeholderCashApp: '$cashtag',
    placeholderBankTransfer: 'Ngân hàng / số tài khoản / routing',
    placeholderCash: 'Thanh toán tiền mặt trực tiếp',
    copyHandle: 'Chép handle',
    copiedHandle: 'Đã chép handle',
    copyAmount: 'Chép số tiền',
    copiedAmount: 'Đã chép số tiền',
    markAsPaid: 'Ghi nhận đã trả',
    editPaymentInfo: 'Cập nhật tài khoản nhận',
    savePaymentInfo: 'Lưu thông tin nhận tiền',
    noHandleConfigured: 'Chưa lưu handle nhận tiền cho thành viên này.',
    readOnlyNoPaymentInfo: 'Chủ nhóm chưa bổ sung thông tin nhận tiền cho thành viên này.',
    currencyLockedHint: 'Không thể đổi đơn vị tiền tệ khi nhóm đã có khoản chi.',
    settledVia: 'qua',
    paymentDrawerHintVnd: 'Bấm nút STK để cài ngân hàng nhận VietQR',
    paymentDrawerHintUs: 'Bấm nút Nhận tiền để lưu Zelle / Venmo / PayPal / Cash App',
    addBankShort: '+ STK',
    addPaymentShort: '+ Nhận tiền',
  },
  en: {
    usSettlementTitle: 'US Settlement Options',
    usSettlementButton: 'Settle options',
    paymentMethodLabel: 'Payment method',
    paymentHandleLabel: 'Payment handle / account',
    methodZelle: 'Zelle',
    methodVenmo: 'Venmo',
    methodPaypal: 'PayPal',
    methodCashApp: 'Cash App',
    methodBankTransfer: 'Bank Transfer',
    methodCash: 'Cash',
    placeholderZelle: 'Email or US phone number',
    placeholderVenmo: '@venmo-username',
    placeholderPaypal: '@paypalme or email',
    placeholderCashApp: '$cashtag',
    placeholderBankTransfer: 'Bank / routing / account details',
    placeholderCash: 'In-person cash payment',
    copyHandle: 'Copy Handle',
    copiedHandle: 'Copied!',
    copyAmount: 'Copy amount',
    copiedAmount: 'Copied!',
    markAsPaid: 'Mark as paid',
    editPaymentInfo: 'Edit payment handle',
    savePaymentInfo: 'Save payment details',
    noHandleConfigured: 'No payment handle saved for this member yet.',
    readOnlyNoPaymentInfo: 'Payment details have not been added for this member yet.',
    currencyLockedHint: 'Currency is locked once expenses have been recorded.',
    settledVia: 'via',
    paymentDrawerHintVnd: 'Click bank badge to configure VietQR account',
    paymentDrawerHintUs: 'Click payment badge to save Zelle / Venmo / PayPal / Cash App handle',
    addBankShort: '+ Bank',
    addPaymentShort: '+ Handle',
  },
};

export function getGroupSplitMessage(lang = 'vi', key) {
  const isEn = typeof lang === 'string' && lang.trim().toLowerCase().startsWith('en');
  const dict = isEn ? GROUP_SPLIT_MESSAGES.en : GROUP_SPLIT_MESSAGES.vi;
  return dict[key] ?? GROUP_SPLIT_MESSAGES.vi[key] ?? key;
}
