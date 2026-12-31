import { useLanguage } from "../../contexts/LanguageContext";

export default function RouteLoadingFallback({ kind }) {
  const { isEnglish } = useLanguage();
  if (kind === "tools") {
    return <p>{isEnglish ? "Opening tools…" : "Đang mở công cụ…"}</p>;
  }
  if (kind === "checkout") {
    return <p className="p-6 text-sm text-slate-500">{isEnglish ? "Opening the checkout…" : "Đang mở trang thanh toán…"}</p>;
  }
  return (
    <div className="min-h-[50vh] flex items-center justify-center text-sm text-slate-500">
      {isEnglish ? "Loading Split Bills..." : "Đang tải Split Bills..."}
    </div>
  );
}
