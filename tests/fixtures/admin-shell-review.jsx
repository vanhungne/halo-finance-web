import { useState } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { AuthContext } from "../../src/contexts/AuthSessionContext.js";
import { instance } from "../../src/services/instance";
import AdminLayout from "../../src/admin/AdminLayout";
import { adminNavigation } from "../../src/admin/adminNavigation";
import { AdminDangerConfirmation, AdminPanel, AdminPagination } from "../../src/admin/AdminPrimitives";
import "../../src/index.css";

const actor = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
instance.defaults.adapter = async (config) => {
  if (config.url !== "/admin/capabilities") throw new Error("Unexpected synthetic route");
  return { status: 200, headers: {}, config, data: { actorUserId: actor, modules:
    adminNavigation.map((item) => ({ key: item.capability, actions: ["read"], risk: item.risk, availability: "V2_READ" })) } };
};
export function FixturePage() {
  const [open, setOpen] = useState(false);
  return <div className="admin-content"><h1>Kiểm thử shell Admin</h1><AdminPanel title="Dữ liệu giả · Không gọi backend">
    <p>Kiểm tra điều hướng, ngôn ngữ và hộp thoại trên dữ liệu giả.</p>
    <button type="button" className="admin-danger-button" onClick={() => setOpen(true)}>Mở xác nhận kiểm thử</button>
    <AdminPagination page={2} totalPages={3} onPrevious={() => {}} onNext={() => {}} />
    <AdminDangerConfirmation open={open} title="Xác nhận kiểm thử" description="Chỉ đóng hộp thoại, không thay đổi dữ liệu." onCancel={() => setOpen(false)} onConfirm={() => setOpen(false)} />
  </AdminPanel></div>;
}
createRoot(document.getElementById("root")).render(<AuthContext.Provider value={{ auth: { userId: actor, roleName: "Admin", fullName: "Người quản trị kiểm thử" }, logout: async () => {} }}>
  <MemoryRouter initialEntries={["/admin"]}><Routes><Route path="/admin" element={<AdminLayout />}><Route index element={<FixturePage />} /><Route path="*" element={<FixturePage />} /></Route></Routes></MemoryRouter>
</AuthContext.Provider>);
