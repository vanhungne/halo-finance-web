import { useEffect, useState } from "react";
import Header from "../../components/header/headerComp.jsx";
import Footer from "../../components/footer/Footer.jsx";
import QrDownloadModal from "../../components/home/QrDownloadModal.jsx";
import { ShieldAlert, Scale, HelpCircle, FileCheck } from "lucide-react";
import { useLanguage } from "../../contexts/LanguageContext.jsx";
import "../../styles/landingTheme.css";

export default function TermsOfServicePage() {
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const { isEnglish } = useLanguage();

  useEffect(() => {
    document.title = isEnglish
      ? "Terms of Service | Trợ Lý Tài Chính"
      : "Điều Khoản Sử Dụng Dịch Vụ | Trợ Lý Tài Chính";
  }, [isEnglish]);

  return (
    <div className="landing-page min-h-screen bg-slate-50/60 text-slate-900 flex flex-col justify-between">
      <Header onOpenQr={() => setQrModalOpen(true)} />

      <main className="relative z-10 mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {/* Page Hero Header */}
        <div className="mb-10 text-left">
          <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-black text-slate-950 tracking-tight leading-tight title-3d">
            {isEnglish ? "Terms of Service" : "Điều Khoản Sử Dụng Dịch Vụ"}
          </h1>
          <p className="mt-3 text-xs sm:text-sm text-slate-500 font-normal leading-relaxed">
            {isEnglish
              ? "Last updated: October 2026 | Applicable to the Trợ Lý Tài Chính mobile app & website"
              : "Cập nhật lần cuối: Tháng 10/2026 | Áp dụng cho ứng dụng di động & website Trợ Lý Tài Chính"}
          </p>
        </div>

        {/* Content Cards */}
        <div className="space-y-6 sm:space-y-8 text-sm leading-relaxed text-slate-600">
          {/* Section 1 */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs">
            <h2 className="flex items-center gap-3 text-lg sm:text-xl font-bold text-slate-950 mb-3.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100 shrink-0">
                <Scale className="h-5 w-5" />
              </span>
              {isEnglish ? "1. Acceptance of Terms" : "1. Chấp thuận các điều khoản"}
            </h2>
            <p className="text-slate-600 leading-relaxed">
              {isEnglish ? (
                <>
                  By downloading, installing, or using the <strong className="font-semibold text-slate-900">Trợ Lý Tài Chính</strong> mobile application or accessing <strong className="font-semibold text-slate-900">trolytaichinh.vn</strong>, you agree to comply with and be bound by these Terms of Service. If you do not agree to any part of these terms, please discontinue use of our application and services.
                </>
              ) : (
                <>
                  Bằng việc tải, cài đặt hoặc sử dụng ứng dụng <strong className="font-semibold text-slate-900">Trợ Lý Tài Chính</strong> hoặc truy cập website <strong className="font-semibold text-slate-900">trolytaichinh.vn</strong>, bạn đồng ý tuân thủ và chịu sự ràng buộc của các Điều khoản Sử dụng này. Nếu bạn không đồng ý với bất kỳ phần nào của các điều khoản, vui lòng ngừng sử dụng ứng dụng và dịch vụ của chúng tôi.
                </>
              )}
            </p>
          </section>

          {/* Section 2 */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs">
            <h2 className="flex items-center gap-3 text-lg sm:text-xl font-bold text-slate-950 mb-3.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100 shrink-0">
                <FileCheck className="h-5 w-5" />
              </span>
              {isEnglish ? "2. User Rights & Responsibilities" : "2. Quyền và trách nhiệm của người sử dụng"}
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-slate-600 marker:text-blue-500">
              <li>
                {isEnglish
                  ? "You are responsible for safeguarding your account credentials (email, password, and 2FA codes). You assume responsibility for actions taken under your authenticated account."
                  : "Bạn có trách nhiệm bảo mật thông tin đăng nhập tài khoản (email, mật khẩu). Mọi hoạt động phát sinh từ tài khoản của bạn sẽ do bạn chịu trách nhiệm hoàn toàn."}
              </li>
              <li>
                {isEnglish
                  ? "You agree to use the service strictly for lawful personal, group, or business financial record-keeping and must not engage in illegal conduct, fraud, money laundering, or technical abuse."
                  : "Bạn cam kết sử dụng ứng dụng vào mục đích quản lý tài chính cá nhân hợp pháp, không sử dụng ứng dụng cho các hành vi vi phạm pháp luật, gian lận, rửa tiền hoặc phá hoại hệ thống kỹ thuật."}
              </li>
              <li>
                {isEnglish
                  ? "You have the right to discontinue using the service and request permanent deletion of your account and personal records at any time."
                  : "Người dùng có quyền chủ động ngừng sử dụng dịch vụ và yêu cầu xóa tài khoản cùng toàn bộ dữ liệu cá nhân bất cứ lúc nào."}
              </li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="rounded-2xl border border-amber-200 bg-amber-50/40 p-6 sm:p-8 shadow-xs">
            <h2 className="flex items-center gap-3 text-lg sm:text-xl font-bold text-amber-950 mb-3.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-100 text-amber-700 border border-amber-200 shrink-0">
                <ShieldAlert className="h-5 w-5" />
              </span>
              {isEnglish
                ? "3. No Financial or Investment Advice Disclaimer"
                : "3. Tuyên bố miễn trừ trách nhiệm về tư vấn đầu tư"}
            </h2>
            <p className="mb-2 text-amber-950 font-semibold">
              {isEnglish
                ? "Trợ Lý Tài Chính is a bookkeeping, analytics, and personal finance management utility."
                : "Trợ Lý Tài Chính là công cụ hỗ trợ ghi chép, thống kê và quản lý tài chính cá nhân."}
            </p>
            <p className="text-amber-900/80 leading-relaxed">
              {isEnglish ? (
                <>
                  Charts, summaries, market reference tools, and forecasts displayed in the platform are provided for informational reference based on user-supplied or public reference data and <strong className="font-semibold text-amber-950">do not constitute financial, tax, securities, or investment advice or any guarantee of return</strong>. You remain solely responsible for your spending and investment decisions.
                </>
              ) : (
                <>
                  Các biểu đồ, phân tích hoặc số liệu dự báo hiển thị trong ứng dụng chỉ mang tính chất tham khảo dựa trên dữ liệu bạn nhập vào, <strong className="font-semibold text-amber-950">không cấu thành bất kỳ lời khuyên đầu tư tài chính, chứng khoán hay cam kết lợi nhuận nào</strong>. Bạn hoàn toàn chịu trách nhiệm đối với các quyết định chi tiêu và đầu tư của chính mình.
                </>
              )}
            </p>
          </section>

          {/* Section 4 */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs">
            <h2 className="flex items-center gap-3 text-lg sm:text-xl font-bold text-slate-950 mb-3.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100 shrink-0">
                <HelpCircle className="h-5 w-5" />
              </span>
              {isEnglish
                ? "4. Intellectual Property & Amendments"
                : "4. Sở hữu trí tuệ & Thay đổi điều khoản"}
            </h2>
            <p className="mb-3 text-slate-600 leading-relaxed">
              {isEnglish
                ? "All trademarks, interfaces, source code, logos, and visual assets associated with Trợ Lý Tài Chính are our exclusive intellectual property. Unauthorized reproduction, reverse engineering, or redistribution without prior written permission is prohibited."
                : "Mọi nhãn hiệu, giao diện, mã nguồn, biểu tượng và đồ họa liên quan đến Trợ Lý Tài Chính thuộc quyền sở hữu trí tuệ độc quyền của chúng tôi. Nghiêm cấm mọi hành vi sao chép, đảo ngược kỹ thuật hoặc phân phối lại khi chưa có sự đồng ý bằng văn bản."}
            </p>
            <p className="text-slate-600 leading-relaxed">
              {isEnglish
                ? "We reserve the right to update these Terms of Service to comply with applicable regulations and product evolution. Continued use of the service after revised terms take effect constitutes your acceptance of the updated terms."
                : "Chúng tôi có quyền điều chỉnh nội dung Điều khoản Sử dụng để phù hợp với quy định pháp luật hiện hành và sự phát triển của sản phẩm. Việc bạn tiếp tục sử dụng ứng dụng sau khi các điều khoản được sửa đổi đồng nghĩa với việc bạn chấp thuận các nội dung mới đó."}
            </p>
          </section>
        </div>
      </main>

      <Footer onOpenQr={() => setQrModalOpen(true)} />

      {/* Modals */}
      <QrDownloadModal isOpen={qrModalOpen} onClose={() => setQrModalOpen(false)} />
    </div>
  );
}
