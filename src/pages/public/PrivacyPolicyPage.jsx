import { useEffect, useState } from "react";
import Header from "../../components/header/headerComp.jsx";
import Footer from "../../components/footer/Footer.jsx";
import QrDownloadModal from "../../components/home/QrDownloadModal.jsx";
import { Lock, UserCheck, EyeOff, FileText, Database, Bot } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "../../contexts/LanguageContext.jsx";
import "../../styles/landingTheme.css";

export default function PrivacyPolicyPage() {
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const { isEnglish } = useLanguage();

  useEffect(() => {
    document.title = isEnglish
      ? "Privacy Policy | Trợ Lý Tài Chính"
      : "Chính Sách Bảo Mật Quyền Riêng Tư | Trợ Lý Tài Chính";
  }, [isEnglish]);

  return (
    <div className="landing-page min-h-screen bg-slate-50/60 text-slate-900 flex flex-col justify-between">
      <Header onOpenQr={() => setQrModalOpen(true)} />

      <main className="relative z-10 mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {/* Page Hero Header */}
        <div className="mb-10 text-left">
          <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-black text-slate-950 tracking-tight leading-tight title-3d">
            {isEnglish ? "Privacy Policy" : "Chính Sách Bảo Mật Quyền Riêng Tư"}
          </h1>
          <p className="mt-3 text-xs sm:text-sm text-slate-500 font-normal leading-relaxed">
            {isEnglish
              ? "Last updated: December 2026 | Compliant with Vietnam Decree 13/2023/ND-CP, Apple App Store & Google Play Data Safety"
              : "Cập nhật lần cuối: Tháng 12/2026 | Tuân thủ Nghị định 13/2023/NĐ-CP, Apple App Store & Google Play Data Safety"}
          </p>
        </div>

        {/* Content Cards */}
        <div className="space-y-6 sm:space-y-8 text-sm leading-relaxed text-slate-600">
          {/* Section 1 */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs">
            <h2 className="flex items-center gap-3 text-lg sm:text-xl font-bold text-slate-950 mb-3.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100 shrink-0">
                <UserCheck className="h-5 w-5" />
              </span>
              {isEnglish
                ? "1. Introduction & Data Protection Commitment"
                : "1. Giới thiệu & Cam kết bảo vệ dữ liệu"}
            </h2>
            <p className="text-slate-600 leading-relaxed">
              {isEnglish ? (
                <>
                  The <strong className="font-semibold text-slate-900">Trợ Lý Tài Chính</strong> application (owned and operated by the Trợ Lý Tài Chính development team) is committed to respecting and protecting user privacy. We follow transparent data-governance principles, collect only the data strictly necessary to deliver your personal and group finance management experience, and <strong className="font-semibold text-slate-900">never monetize, sell, or share user data with any third party for advertising or commercial profiling</strong>.
                </>
              ) : (
                <>
                  Ứng dụng <strong className="font-semibold text-slate-900">Trợ Lý Tài Chính</strong> (thuộc sở hữu và vận hành bởi đội ngũ phát triển Trợ Lý Tài Chính) cam kết tuyệt đối tôn trọng và bảo vệ quyền riêng tư cá nhân của người sử dụng. Chúng tôi áp dụng các nguyên tắc quản trị dữ liệu minh bạch, chỉ thu thập những dữ liệu cần thiết để phục vụ trực tiếp cho trải nghiệm quản lý thu chi cá nhân của bạn, và <strong className="font-semibold text-slate-900">tuyệt đối không kinh doanh, bán hoặc chia sẻ dữ liệu người dùng cho bất kỳ bên thứ ba nào vì mục đích quảng cáo hoặc thương mại</strong>.
                </>
              )}
            </p>
          </section>

          {/* Section 2 */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs">
            <h2 className="flex items-center gap-3 text-lg sm:text-xl font-bold text-slate-950 mb-4">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100 shrink-0">
                <Database className="h-5 w-5" />
              </span>
              {isEnglish
                ? "2. Data Collected, Collection Methods & Purposes of Use"
                : "2. Dữ liệu thu thập, cách thu thập và toàn bộ mục đích sử dụng"}
            </h2>
            <div className="space-y-4">
              <div className="rounded-xl bg-slate-50/80 p-4 border border-slate-100">
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  {isEnglish ? "a. Account Identification Data:" : "a. Thông tin tài khoản định danh:"}
                </h3>
                <p className="text-slate-600 mt-1.5 leading-relaxed">
                  {isEnglish ? (
                    <>
                      <strong>Collection &amp; scope:</strong> Collected when you register or sign in directly via Email, Google Sign-In, or Sign in with Apple (display name, email address, linked provider identifier, and optional profile avatar). <strong>Purpose:</strong> Identity verification, two-factor authentication (2FA), cross-device synchronization, and account recovery.
                    </>
                  ) : (
                    <>
                      <strong>Cách thu thập &amp; dữ liệu:</strong> Thu thập khi bạn trực tiếp đăng ký hoặc đăng nhập qua Email, Google Sign-In hoặc Sign in with Apple (gồm họ tên hiển thị, địa chỉ email, mã định danh liên kết và ảnh đại diện nếu có). <strong>Mục đích sử dụng:</strong> Xác thực danh tính, bảo mật hai lớp (2FA), đồng bộ tài khoản đa thiết bị và khôi phục quyền truy cập.
                    </>
                  )}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50/80 p-4 border border-slate-100">
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  {isEnglish ? "b. Personal & Group Financial Transaction Data:" : "b. Dữ liệu giao dịch & tài chính cá nhân / nhóm:"}
                </h3>
                <p className="text-slate-600 mt-1.5 leading-relaxed">
                  {isEnglish ? (
                    <>
                      <strong>Collection &amp; scope:</strong> Entered or confirmed directly by you (income and expense amounts, categories, timestamps, notes, wallets, assets, budgets, savings goals, debt ledgers, and group funds/shared expenses). <strong>Purpose:</strong> Generating cash-flow charts, tracking budget limits, reconciling group bill splits, and supporting personal financial bookkeeping.
                    </>
                  ) : (
                    <>
                      <strong>Cách thu thập &amp; dữ liệu:</strong> Do bạn trực tiếp nhập liệu hoặc xác nhận lưu (số tiền thu chi, danh mục chi tiêu, thời gian, ghi chú, ví tiền, tài sản, ngân sách, mục tiêu tiết kiệm, sổ nợ và quỹ chung/nhóm chi tiêu). <strong>Mục đích sử dụng:</strong> Hiển thị thống kê biểu đồ dòng tiền, theo dõi hạn mức ngân sách, đối soát chia tiền nhóm và phục vụ quản lý tài chính cá nhân.
                    </>
                  )}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50/80 p-4 border border-slate-100">
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  {isEnglish
                    ? "c. Inputs Sent to AI Features (Only with Explicit Opt-In Consent):"
                    : "c. Dữ liệu đầu vào gửi tới tính năng AI (Chỉ khi bạn chủ động đồng ý):"}
                </h3>
                <p className="text-slate-600 mt-1.5 leading-relaxed">
                  {isEnglish ? (
                    <>
                      <strong>Collection &amp; scope:</strong> Recorded and transmitted only after you explicitly grant AI data-processing consent in the app and initiate an action: chat messages sent to the AI Assistant (along with your personal category names for matching), voice recordings when you hold the microphone or pick an audio file, and receipt photos captured or selected for OCR scanning. <strong>Purpose:</strong> Natural-language parsing, speech-to-text transcription, and automatic extraction of amounts, dates, and categories into draft transactions for your review.
                    </>
                  ) : (
                    <>
                      <strong>Cách thu thập &amp; dữ liệu:</strong> Chỉ được ghi nhận và truyền tải sau khi bạn bấm đồng ý cho phép chia sẻ dữ liệu AI trong ứng dụng và chủ động thực hiện thao tác: nội dung tin nhắn bạn gửi trong Trợ lý AI (kèm danh sách tên danh mục thu chi cá nhân để đối chiếu), đoạn ghi âm giọng nói khi bạn bấm giữ micro/chọn tệp âm thanh, ảnh hóa đơn khi bạn chụp hoặc chọn từ thư viện để quét OCR. <strong>Mục đích sử dụng:</strong> Phân tích ngôn ngữ tự nhiên, chuyển giọng nói thành văn bản và trích xuất tự động số tiền, ngày, danh mục để tạo bản nháp giao dịch cho bạn xác nhận.
                    </>
                  )}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50/80 p-4 border border-slate-100">
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  {isEnglish
                    ? "d. Device Permissions (Only When Explicitly Granted by You):"
                    : "d. Quyền truy cập thiết bị (Chỉ khi người dùng chủ động cho phép):"}
                </h3>
                <ul className="list-disc pl-5 mt-2 space-y-2 text-slate-600 marker:text-blue-500">
                  <li>
                    <strong className="text-slate-800">{isEnglish ? "Camera:" : "Camera (Máy ảnh):"}</strong>{" "}
                    {isEnglish
                      ? "Used solely when you scan a group/fund QR code to join or capture a receipt photo for OCR extraction. Never activated silently or in the background."
                      : "Chỉ sử dụng khi bạn chủ động quét mã QR nhóm/quỹ để tham gia hoặc chụp ảnh hóa đơn phục vụ bóc tách thu chi tự động (OCR). Chúng tôi không âm thầm chụp ảnh hay bật camera nền."}
                  </li>
                  <li>
                    <strong className="text-slate-800">{isEnglish ? "Photos / Media Library:" : "Thư viện ảnh (Photos / Media Library):"}</strong>{" "}
                    {isEnglish
                      ? "Accesses only the specific receipt image you pick for extraction or saves payment QR images when you tap Save."
                      : "Chỉ truy cập ảnh hóa đơn cụ thể do bạn chọn từ thư viện để tải lên bóc tách hoặc lưu ảnh QR thanh toán khi bạn bấm lưu."}
                  </li>
                  <li>
                    <strong className="text-slate-800">{isEnglish ? "Microphone:" : "Microphone (Micro ghi âm):"}</strong>{" "}
                    {isEnglish
                      ? "Activated only while you actively press the voice-entry button to transcribe spoken transactions (Speech-to-Text). Never records in the background."
                      : "Chỉ kích hoạt khi bạn chủ động bấm nút ghi âm giọng nói để chuyển đổi lời nói thành giao dịch thu chi (Speech-to-Text). Ứng dụng không bao giờ thu âm nền."}
                  </li>
                  <li>
                    <strong className="text-slate-800">{isEnglish ? "Push Notifications:" : "Thông báo đẩy (Push Notifications):"}</strong>{" "}
                    {isEnglish
                      ? "Delivers daily bookkeeping reminders and balance-change alerts for group funds you join. You can disable notifications anytime in your device Settings."
                      : "Để gửi lời nhắc ghi chép thu chi hàng ngày, thông báo biến động số dư quỹ nhóm mà bạn tham gia. Bạn có thể tắt thông báo bất cứ lúc nào trong Cài đặt điện thoại."}
                  </li>
                </ul>
              </div>
            </div>
          </section>

          {/* Section 3: Third-Party AI & Data Sharing Disclosure */}
          <section className="rounded-2xl border border-blue-200/80 bg-white p-6 sm:p-8 shadow-xs">
            <h2 className="flex items-center gap-3 text-lg sm:text-xl font-bold text-slate-950 mb-4">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100 shrink-0">
                <Bot className="h-5 w-5" />
              </span>
              {isEnglish
                ? "3. Third-Party Data Sharing & Artificial Intelligence (AI) Services"
                : "3. Chia sẻ dữ liệu với bên thứ ba & dịch vụ Trí tuệ nhân tạo (AI)"}
            </h2>
            <p className="text-slate-600 leading-relaxed mb-4">
              {isEnglish ? (
                <>
                  The app <strong className="font-semibold text-slate-900">transmits data to third-party AI processors only after you review the in-app disclosure and explicitly tap Agree</strong>. You may decline or revoke this consent at any time under <em>Settings &gt; Allow AI Assistant Data Processing</em>; all manual bookkeeping, debt tracking, budgets, and wallets continue working normally.
                </>
              ) : (
                <>
                  Ứng dụng <strong className="font-semibold text-slate-900">chỉ gửi dữ liệu tới các dịch vụ AI bên thứ ba sau khi bạn đã đọc thông báo minh bạch trong ứng dụng và chủ động chọn Đồng ý</strong>. Bạn có thể từ chối hoặc rút lại quyền này bất kỳ lúc nào tại <em>Cài đặt &gt; Cho phép Trợ lý AI xử lý dữ liệu</em>; toàn bộ tính năng nhập liệu, sổ nợ, ngân sách và ví thủ công vẫn hoạt động bình thường.
                </>
              )}
            </p>
            <div className="space-y-3 mb-4">
              <div className="rounded-xl bg-slate-50/80 p-4 border border-slate-100">
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  {isEnglish
                    ? "• Google LLC (Google Gemini API / Gemini Models)"
                    : "• Google LLC (Google Gemini API / mô hình Gemini)"}
                </h3>
                <p className="text-slate-600 mt-1 leading-relaxed">
                  {isEnglish ? (
                    <>
                      <strong>Data sent:</strong> Text messages sent to the AI Assistant with your category names, voice audio clips (when using microphone input), and receipt images uploaded for OCR. <strong>Purpose:</strong> Financial context parsing, speech recognition, and receipt line-item extraction into draft transactions.
                    </>
                  ) : (
                    <>
                      <strong>Dữ liệu được gửi:</strong> Nội dung văn bản bạn nhắn cho Trợ lý AI kèm tên danh mục thu chi của bạn, đoạn âm thanh giọng nói (khi bạn dùng micro), ảnh hóa đơn bạn tải lên quét OCR. <strong>Mục đích:</strong> Phân tích ngữ cảnh tài chính, nhận diện giọng nói và bóc tách hóa đơn thành bản nháp giao dịch.
                    </>
                  )}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50/80 p-4 border border-slate-100">
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  {isEnglish
                    ? "• Hugging Face, Inc. & OpenAI Whisper (Fallback Speech-to-Text)"
                    : "• Hugging Face, Inc. & OpenAI Whisper (Dịch vụ Speech-to-Text dự phòng)"}
                </h3>
                <p className="text-slate-600 mt-1 leading-relaxed">
                  {isEnglish ? (
                    <>
                      <strong>Data sent:</strong> Only the audio clip you actively record or upload when using voice transaction entry. <strong>Purpose:</strong> Transcribing speech into text so the AI Assistant can draft a transaction.
                    </>
                  ) : (
                    <>
                      <strong>Dữ liệu được gửi:</strong> Chỉ tệp âm thanh bạn chủ động ghi âm hoặc chọn tải lên khi sử dụng tính năng giọng nói. <strong>Mục đích:</strong> Chuyển đổi giọng nói thành văn bản để Trợ lý AI nhận diện giao dịch.
                    </>
                  )}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50/80 p-4 border border-slate-100">
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  {isEnglish
                    ? "• Authentication & Cloud Storage Providers (Apple LLC, Google OAuth, Cloudinary)"
                    : "• Nhà cung cấp xác thực & lưu trữ hạ tầng (Apple LLC, Google OAuth, Cloudinary)"}
                </h3>
                <p className="text-slate-600 mt-1 leading-relaxed">
                  {isEnglish ? (
                    <>
                      <strong>Data sent:</strong> Authentication tokens (when choosing Sign in with Apple / Google) or encrypted receipt/group attachments that you explicitly save with transactions.
                    </>
                  ) : (
                    <>
                      <strong>Dữ liệu được gửi:</strong> Mã xác thực đăng nhập (khi bạn chọn Sign in with Apple / Google) hoặc tệp ảnh hóa đơn/nhóm đã mã hóa bảo vệ do bạn chủ động lưu trữ theo giao dịch.
                    </>
                  )}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50/80 p-4 border border-slate-100">
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  {isEnglish
                    ? "• SePay (Bank Transfer Notification for Plan Purchases)"
                    : "• SePay (thông báo giao dịch chuyển khoản khi mua gói)"}
                </h3>
                <p className="text-slate-600 mt-1 leading-relaxed">
                  {isEnglish ? (
                    <>
                      <strong>Data received:</strong> When you purchase a plan via bank transfer, SePay notifies us of incoming transfers to Trợ Lý Tài Chính&apos;s receiving account (amount, timestamp, reference code, and transfer memo containing the order code). <strong>Purpose:</strong> Matching the exact order to activate your subscription. The app never connects to, reads, or stores your banking credentials or other personal bank transactions.
                    </>
                  ) : (
                    <>
                      <strong>Dữ liệu nhận về:</strong> Khi bạn mua gói bằng chuyển khoản, SePay báo cho chúng tôi giao dịch đến tài khoản nhận tiền của Trợ Lý Tài Chính: số tiền, thời gian, mã tham chiếu và nội dung chuyển khoản (chứa mã đơn). <strong>Mục đích:</strong> Đối chiếu đúng đơn để kích hoạt gói. Ứng dụng không kết nối, không đọc và không lưu thông tin đăng nhập hay giao dịch khác trong tài khoản ngân hàng của bạn.
                    </>
                  )}
                </p>
              </div>
            </div>
            <div className="rounded-xl bg-blue-50/70 p-4 border border-blue-100 text-slate-700 leading-relaxed">
              {isEnglish ? (
                <>
                  <strong className="text-slate-950">Same or Equal Protection Assurance:</strong> We confirm that every third party with whom Trợ Lý Tài Chính shares or delegates data processing must provide <strong>the same or higher level</strong> of personal data protection as stated in this Privacy Policy — including HTTPS/TLS encryption in transit, strict purpose limitation to fulfill user-requested features, zero data resale, and no cross-app advertising or tracking.
                </>
              ) : (
                <>
                  <strong className="text-slate-950">Xác nhận bảo vệ dữ liệu tương đương (Same or Equal Protection):</strong> Chúng tôi xác nhận rằng mọi bên thứ ba mà Trợ Lý Tài Chính chia sẻ hoặc ủy thác xử lý dữ liệu nêu trên đều phải cung cấp mức độ bảo vệ dữ liệu cá nhân <strong>tương đương hoặc cao hơn</strong> các tiêu chuẩn nêu trong Chính sách Bảo mật này — bao gồm mã hóa truyền tải HTTPS/TLS, giới hạn mục đích chỉ xử lý cho yêu cầu tính năng của người dùng, không bán dữ liệu và không sử dụng dữ liệu cá nhân của bạn để quảng cáo hoặc theo dõi xuyên ứng dụng.
                </>
              )}
            </div>
          </section>

          {/* Section 4 */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs">
            <h2 className="flex items-center gap-3 text-lg sm:text-xl font-bold text-slate-950 mb-3.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100 shrink-0">
                <Lock className="h-5 w-5" />
              </span>
              {isEnglish ? "4. Data Security Standards" : "4. Tiêu chuẩn bảo mật dữ liệu"}
            </h2>
            <p className="text-slate-600 leading-relaxed">
              {isEnglish ? (
                <>
                  All traffic between client devices and our servers is encrypted over <strong className="font-semibold text-slate-900">HTTPS / TLS 1.3</strong>. Sensitive records (including receipt payloads and configuration secrets) are safeguarded at rest with <strong className="font-semibold text-slate-900">AES-256</strong> encryption to prevent data leakage or unauthorized access.
                </>
              ) : (
                <>
                  Toàn bộ dữ liệu trao đổi giữa thiết bị người dùng và máy chủ đều được mã hóa bằng giao thức bảo mật cao cấp <strong className="font-semibold text-slate-900">HTTPS / TLS 1.3</strong>. Dữ liệu nhạy cảm (bao gồm nội dung hóa đơn và khóa cấu hình) được bảo vệ nghiêm ngặt bằng mã hóa chuẩn <strong className="font-semibold text-slate-900">AES-256</strong>, phòng chống rò rỉ dữ liệu hoặc truy cập trái phép.
                </>
              )}
            </p>
          </section>

          {/* Section 5 */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs">
            <h2 className="flex items-center gap-3 text-lg sm:text-xl font-bold text-slate-950 mb-3.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100 shrink-0">
                <EyeOff className="h-5 w-5" />
              </span>
              {isEnglish
                ? "5. User Rights & Permanent Account Deletion"
                : "5. Quyền của người dùng & Xóa vĩnh viễn tài khoản (Account Deletion)"}
            </h2>
            <p className="text-slate-600 mb-3 leading-relaxed">
              {isEnglish
                ? "In compliance with Apple App Store Guidelines (5.1.1 & 5.1.2) and Google Play Data Safety requirements, you retain full control over your personal data:"
                : "Tuân thủ chính sách nghiêm ngặt của Apple App Store (Guideline 5.1.1 & 5.1.2) và Google Play Data Safety, chúng tôi trao cho bạn toàn quyền kiểm soát dữ liệu của chính mình:"}
            </p>
            <ul className="list-disc pl-5 space-y-2 text-slate-600 marker:text-blue-500">
              <li>
                {isEnglish ? (
                  <>
                    <strong className="text-slate-800">AI Consent Control:</strong> Enable or revoke third-party AI data processing anytime at <em>Settings &gt; Allow AI Assistant Data Processing</em>.
                  </>
                ) : (
                  <>
                    <strong className="text-slate-800">Kiểm soát quyền AI:</strong> Bạn có thể bật hoặc tắt chia sẻ dữ liệu với dịch vụ AI bên thứ ba bất kỳ lúc nào tại <em>Cài đặt &gt; Cho phép Trợ lý AI xử lý dữ liệu</em>.
                  </>
                )}
              </li>
              <li>
                {isEnglish ? (
                  <>
                    <strong className="text-slate-800">Access &amp; Correction:</strong> View and update your profile details or edit/delete individual transactions at any time inside the app.
                  </>
                ) : (
                  <>
                    <strong className="text-slate-800">Xem và chỉnh sửa:</strong> Bạn có thể xem, chỉnh sửa toàn bộ thông tin cá nhân, sửa/xóa từng giao dịch thu chi bất kỳ lúc nào trong ứng dụng.
                  </>
                )}
              </li>
              <li>
                {isEnglish ? (
                  <>
                    <strong className="text-slate-800">In-App Account Deletion:</strong> Go to <em>Settings &gt; Delete Account</em>. After confirming your credentials or active session, your account and associated transactions, wallets, and receipt attachments will be permanently removed.
                  </>
                ) : (
                  <>
                    <strong className="text-slate-800">Xóa tài khoản ngay trong ứng dụng:</strong> Bạn có thể vào <em>Cài đặt &gt; Xóa tài khoản</em>. Sau khi xác nhận mật khẩu hoặc phiên đăng nhập, tài khoản cùng toàn bộ lịch sử giao dịch, ví tiền, ảnh hóa đơn liên quan sẽ bị xóa khỏi hệ thống.
                  </>
                )}
              </li>
              <li>
                {isEnglish ? (
                  <>
                    <strong className="text-slate-800">Web Account Deletion Request:</strong> If you have uninstalled the app or no longer have access to your device, submit a request online via our{" "}
                    <Link to="/delete-account" className="font-bold text-blue-600 hover:text-blue-700 underline underline-offset-2">
                      Online Account Deletion Request
                    </Link>{" "}
                    portal. Verified requests are permanently erased from our servers within 30 days.
                  </>
                ) : (
                  <>
                    <strong className="text-slate-800">Yêu cầu xóa tài khoản qua Web:</strong> Nếu bạn đã gỡ cài đặt ứng dụng hoặc không có thiết bị, bạn có thể gửi yêu cầu xóa tài khoản trực tiếp qua trang trực tuyến của chúng tôi tại:{" "}
                    <Link to="/delete-account" className="font-bold text-blue-600 hover:text-blue-700 underline underline-offset-2">
                      Yêu Cầu Xóa Tài Khoản Trực Tuyến
                    </Link>
                    . Yêu cầu của bạn sẽ được xác nhận và xóa sạch khỏi máy chủ trong vòng tối đa 30 ngày.
                  </>
                )}
              </li>
            </ul>
          </section>

          {/* Section 6 */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs">
            <h2 className="flex items-center gap-3 text-lg sm:text-xl font-bold text-slate-950 mb-3.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100 shrink-0">
                <FileText className="h-5 w-5" />
              </span>
              {isEnglish
                ? "6. Policy Updates & Contact Information"
                : "6. Thay đổi chính sách & Thông tin liên hệ"}
            </h2>
            <p className="text-slate-600 mb-4 leading-relaxed">
              {isEnglish
                ? "This Privacy Policy may be updated periodically to reflect new legal requirements or product capabilities. Material updates will be clearly announced in the mobile application and on our website."
                : "Chính sách bảo mật này có thể được cập nhật theo thời gian để đáp ứng các quy định pháp luật mới hoặc thay đổi tính năng ứng dụng. Mọi cập nhật sẽ được thông báo rõ ràng trên ứng dụng và website."}
            </p>
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-100 text-xs sm:text-sm text-slate-700 space-y-1.5">
              <p className="font-bold text-slate-900">
                {isEnglish
                  ? "Data Protection Team – Trợ Lý Tài Chính"
                  : "Bộ phận Bảo vệ Dữ liệu – Trợ Lý Tài Chính"}
              </p>
              <p>
                {isEnglish ? "Support email: " : "Email hỗ trợ: "}
                <a href="mailto:hotro.trolytaichinh@gmail.com" className="text-blue-600 hover:underline">
                  hotro.trolytaichinh@gmail.com
                </a>
              </p>
              <p>
                {isEnglish ? "Administrative contact: " : "Email liên hệ ban quản trị: "}
                <a href="mailto:contact@trolytaichinh.vn" className="text-blue-600 hover:underline">
                  contact@trolytaichinh.vn
                </a>
              </p>
              <p>
                Website:{" "}
                <a href="https://trolytaichinh.vn" target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
                  https://trolytaichinh.vn
                </a>
              </p>
            </div>
          </section>
        </div>
      </main>

      <Footer onOpenQr={() => setQrModalOpen(true)} />

      {/* Modals */}
      <QrDownloadModal isOpen={qrModalOpen} onClose={() => setQrModalOpen(false)} />
    </div>
  );
}
