// Server codes as words. A code this list does not know is shown as it came: never hidden, never guessed.
const words = {
  account: { ACTIVE: ["Đang hoạt động", "Active", "success"], SUSPENDED: ["Tạm dừng", "Suspended", "warning"], DELETED: ["Đã xoá", "Deleted", "danger"] },
  report: { PENDING: ["Chờ xử lý", "Waiting", "warning"], APPROVED: ["Đã xử lý", "Resolved", "success"], REJECTED: ["Từ chối", "Declined", "danger"] },
  campaign: { NOTSTARTED: ["Chưa bắt đầu", "Not started", "warning"], ACTIVE: ["Đang chạy", "Running", "success"], STOPPED: ["Đã dừng", "Stopped", "danger"], COMPLETED: ["Đã kết thúc", "Finished", "neutral"] },
  placement: { APPSLIDE: ["Slide trang chủ App", "App home slide", "neutral"], WEBPOPUP: ["Popup trang chủ Web", "Web home popup", "warning"] },
  outcome: { APPLIED: ["Đã áp dụng", "Applied", "success"], NO_CHANGE: ["Không thay đổi", "No change", "neutral"], STALE_VERSION: ["Dữ liệu đã cũ", "Out of date", "warning"],
    SELF_TARGET_FORBIDDEN: ["Không tự đổi mình", "Own account", "warning"], CANCELLED_BEFORE_ACCEPTANCE: ["Đã chặn", "Blocked", "neutral"] },
  action: {
    SET_ACCOUNT_LIFECYCLE: ["Đổi trạng thái tài khoản", "Change account status"], ACCOUNT_SET_ROLE: ["Đổi quyền tài khoản", "Change account role"],
    REPORT_REPLY: ["Trả lời báo cáo", "Reply to a report"], REPORT_TYPE_CREATE: ["Thêm loại báo cáo", "Add a report type"], REPORT_TYPE_UPDATE: ["Sửa loại báo cáo", "Edit a report type"], REPORT_TYPE_DELETE: ["Xoá loại báo cáo", "Delete a report type"],
    ADVERTISE_CREATE: ["Tạo quảng cáo", "Create a campaign"], ADVERTISE_UPDATE: ["Sửa quảng cáo", "Edit a campaign"], ADVERTISE_DELETE: ["Xoá quảng cáo", "Delete a campaign"], ADVERTISE_SET_STATUS: ["Bật hoặc dừng quảng cáo", "Start or stop a campaign"],
    BLOG_CREATE: ["Tạo bài viết", "Create a post"], BLOG_UPDATE: ["Sửa bài viết", "Edit a post"], BLOG_DELETE: ["Xoá bài viết", "Delete a post"], BLOG_SET_PUBLICATION: ["Đăng hoặc gỡ bài viết", "Publish or unpublish a post"],
    SYSTEM_CONFIG_CREATE: ["Tạo cấu hình", "Create a setting"], SYSTEM_CONFIG_UPDATE: ["Sửa cấu hình", "Edit a setting"], SYSTEM_CONFIG_DELETE: ["Xoá cấu hình", "Delete a setting"],
    SUBSCRIPTION_CREATE: ["Tạo gói cũ", "Create a legacy plan"], SUBSCRIPTION_UPDATE: ["Sửa gói cũ", "Edit a legacy plan"], SUBSCRIPTION_DELETE: ["Xoá gói cũ", "Delete a legacy plan"], SUBSCRIPTION_SET_STATUS: ["Đổi trạng thái gói cũ", "Change a legacy plan's status"],
    BILLING_PLAN_CREATE: ["Tạo gói", "Create a plan"], BILLING_PLAN_UPDATE: ["Sửa tên và mô tả gói", "Edit a plan's text"], BILLING_PLAN_RETIRE: ["Ngừng bán gói", "Take a plan off sale"], BILLING_DRAFT_SAVE: ["Lưu bản nháp gói", "Save a plan draft"],
    BILLING_DRAFT_DISCARD: ["Bỏ bản nháp gói", "Discard a plan draft"], BILLING_PLAN_PUBLISH: ["Phát hành gói", "Publish a plan"], BILLING_SETTINGS_UPDATE: ["Đổi cài đặt áp dụng gói", "Change plan settings"], BILLING_GRANT: ["Tặng gói", "Give a plan"], BILLING_GRANT_REVOKE: ["Thu hồi gói đã tặng", "Take a given plan back"],
    BILLING_CAMPAIGN_CREATE: ["Tạo chương trình voucher", "Create a voucher campaign"], BILLING_CAMPAIGN_PAUSE: ["Dừng hoặc chạy lại voucher", "Pause or resume a campaign"], BILLING_CODES_CREATE: ["Sinh mã voucher", "Make voucher codes"], BILLING_ORDER_CONFIRM: ["Xác nhận đơn hàng", "Confirm an order"],
    BILLING_TRANSFER_SETTLE: ["Xử lý tiền chưa khớp", "Settle unmatched money"],
    RECEIPT_AI_SETTINGS_UPDATE: ["Đổi cài đặt AI", "Change AI settings"],
  },
  target: { ACCOUNT: ["Tài khoản", "Account"], REPORT: ["Báo cáo", "Report"], REPORT_TYPE: ["Loại báo cáo", "Report type"], ADVERTISE: ["Quảng cáo", "Campaign"], BLOG: ["Bài viết", "Post"], SYSTEM_CONFIGURATION: ["Cấu hình", "Setting"], PLATFORM: ["Hệ thống", "System"], CONTENT_MEDIA: ["Ảnh bài viết", "Post image"], SUBSCRIPTION: ["Gói cũ", "Legacy plan"],
    BILLING_PLAN: ["Gói", "Plan"], BILLING_PLAN_VERSION: ["Phiên bản gói", "Plan version"], BILLING_SETTINGS: ["Cài đặt gói", "Plan settings"], BILLING_PERIOD: ["Kỳ dùng gói", "Plan period"], BILLING_VOUCHER_CAMPAIGN: ["Voucher", "Voucher"], BILLING_ORDER: ["Đơn hàng", "Order"], BILLING_TRANSFER: ["Khoản tiền về", "Transfer"], AI_SETTINGS: ["Cài đặt AI", "AI settings"], COMMAND_INTENT: ["Lệnh chưa nhận", "Unreceived command"] },
};

const find = (kind, code) => words[kind]?.[String(code ?? "").toUpperCase()];
export const adminLabel = (kind, code, locale) => find(kind, code)?.[locale === "en" ? 1 : 0] ?? (code || "—");
export const adminTone = (kind, code) => find(kind, code)?.[2] ?? "neutral";
export const adminActionOptions = (locale) => Object.keys(words.action).map((code) => [code, adminLabel("action", code, locale)]).sort((a, b) => a[1].localeCompare(b[1], locale));
