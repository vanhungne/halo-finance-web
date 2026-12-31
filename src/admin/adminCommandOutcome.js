const nonBlank = (value) => (typeof value === "string" && value.trim() ? value.trim() : null);

/** Extracts the server's human-readable error message from GlobalExceptionMiddleware ({ message } / { message: string[] }) or legacy { errorMessage }. */
export function adminServerMessage(error) {
  const body = error?.response?.data;
  const message = Array.isArray(body?.message) ? body.message.find((item) => nonBlank(item)) : body?.message;
  return nonBlank(body?.errorMessage) ?? nonBlank(message);
}

const isAuthorityLoss = (status, code) =>
  status === 401 || (status === 403 && (!code || code === "ADMIN_ACTOR_ROLE_REQUIRED"));

/** A failed transport is not proof that a durable mutation was rejected. */
export function adminCommandError(error) {
  const status = error?.response?.status;
  const body = error?.response?.data;
  const code = body?.errorCode ?? "";
  const rejected = body?.details?.status === "REJECTED";
  if (code.startsWith("ADMIN_STEP_UP_")) return { uncertain: false,
    message: code === "ADMIN_STEP_UP_CANCELLED" ? "Đã hủy xác thực. Lệnh chưa được thực hiện." : "Xác thực lệnh chưa hoàn tất. Kiểm tra lại trước khi tiếp tục." };
  const terminal = rejected || [400, 401, 403, 404, 409, 422, 428].includes(status);
  return {
    uncertain: !terminal,
    message: isAuthorityLoss(status, code)
      ? "Phiên đăng nhập hoặc quyền Admin không còn hợp lệ."
      : !terminal
        ? "Chưa xác định kết quả. Kiểm tra lại cùng thao tác; nội dung và khóa gửi được giữ nguyên."
        : code || "Máy chủ đã từ chối thao tác. Kiểm tra dữ liệu và tải lại phiên bản trước khi gửi lệnh khác.",
  };
}

export function adminReceiptState(receipt) {
  if (receipt?.status === "REJECTED") return "error";
  if (receipt?.status === "COMMITTED" && receipt.operationId && receipt.auditId
    && receipt.auditId !== "00000000-0000-0000-0000-000000000000") return "success";
  return "uncertain";
}

const plain = {
  stepUpCancelled: ["Bạn đã huỷ xác nhận mật khẩu. Chưa có gì thay đổi.", "You cancelled the password check. Nothing changed."],
  stepUp: ["Chưa xác nhận được mật khẩu. Chưa có gì thay đổi, hãy thử lại.", "The password check was not completed. Nothing changed; try again."],
  session: ["Phiên đăng nhập hoặc quyền quản trị không còn hiệu lực.", "Your session or admin right is no longer valid."],
  stale: ["Dữ liệu vừa được người khác thay đổi. Tải lại rồi làm lại.", "Someone else just changed this. Reload and try again."],
  uncertain: ["Chưa rõ máy chủ đã lưu hay chưa. Tra cứu ở khung Kết quả thao tác trước khi làm tiếp.", "It is not clear whether the server saved this. Look it up in the command result panel before going on."],
  refused: ["Máy chủ không nhận thay đổi này. Kiểm tra lại nội dung rồi thử lại.", "The server did not accept this change. Check it and try again."],
};
/** The same decision as adminCommandError, said to a person: the server's own sentence when it sent one, never a bare code. */
export function adminCommandMessage(error, locale = "vi") {
  const { uncertain } = adminCommandError(error);
  const status = error?.response?.status;
  const body = error?.response?.data;
  const code = body?.errorCode ?? "";
  const said = adminServerMessage(error);
  const sentence = said && /\s/.test(said) && said.length < 500 ? said : null;
  const key = uncertain ? "uncertain" : code === "ADMIN_STEP_UP_CANCELLED" ? "stepUpCancelled" : code.startsWith("ADMIN_STEP_UP_") ? "stepUp"
    : isAuthorityLoss(status, code) ? "session" : /STALE/.test(code) ? "stale" : "refused";
  return { uncertain, message: key === "refused" && sentence ? sentence : plain[key][locale === "en" ? 1 : 0] };
}
