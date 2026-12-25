import { AdminState } from "./AdminState";
import { useAdminText } from "./useAdminText";

export default function AdminNoAccess() {
  const { x } = useAdminText();
  return <AdminState title={x("Bạn chưa có quyền xem trang này", "You cannot open this page")}>{x("Tải lại trang nếu quyền vừa được cấp.", "Reload the page if access was just given.")}</AdminState>;
}
