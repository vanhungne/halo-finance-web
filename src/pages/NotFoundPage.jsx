import { Link } from "react-router-dom";
import { useContext, useEffect } from "react";
import { AuthContext } from "../contexts/AuthSessionContext.js";
import { useLanguage } from "../contexts/LanguageContext.jsx";

export default function NotFoundPage() {
  const { auth } = useContext(AuthContext);
  const { isEnglish } = useLanguage();
  const roles = auth?.roleName;
  const isAdmin = (Array.isArray(roles) ? roles : [roles]).includes("Admin");
  const redirectPath = isAdmin ? "/admin" : "/";

  useEffect(() => {
    document.title = isEnglish ? "404 Not Found | Trợ Lý Tài Chính" : "404 Không tìm thấy trang | Trợ Lý Tài Chính";
  }, [isEnglish]);

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-100 px-4 text-center">
      <h1 className="text-6xl font-bold text-gray-800 mb-4">404</h1>
      <p className="text-xl text-gray-600 mb-6">
        {isEnglish ? "Oops! The page you are looking for does not exist." : "Oops! Trang bạn tìm không tồn tại."}
      </p>
      <Link
        to={redirectPath}
        className="px-6 py-3 bg-blue-500 text-white rounded hover:bg-blue-600 transition"
      >
        {isEnglish
          ? isAdmin
            ? "Back to Admin Dashboard"
            : "Back to Home"
          : `Quay về ${isAdmin ? "Dashboard Admin" : "trang chủ"}`}
      </Link>
    </div>
  );
}
