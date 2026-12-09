import {
  Users,
  QrCode,
  PiggyBank,
  TrendingUp,
  ShieldCheck,
  Building2,
  FileSpreadsheet,
  Coins,
  ScanLine,
} from "lucide-react";
import images from "../../assets/image";
import GroupFundShowcaseMockup from "./GroupFundShowcaseMockup";
import { useLanguage } from "../../contexts/LanguageContext";

export default function CoreSolutionsShowcase() {
  const { isEnglish } = useLanguage();

  return (
    <div id="solutions" className="relative bg-white text-slate-900 overflow-hidden">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-8 lg:px-12 py-16 sm:py-24 space-y-20 sm:space-y-28">

        {/* ================================================================= */}
        {/* PHẦN 1: QUẢN LÝ TÀI CHÍNH CÁ NHÂN (Ảnh Trái - Thông Tin Phải)      */}
        {/* ================================================================= */}
        <section
          id="solutions-personal"
          aria-labelledby="title-personal"
          className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center"
        >
          {/* CỘT HÌNH ẢNH MOBILE HERO (BÊN TRÁI) */}
          <div className="order-2 lg:order-1 lg:col-span-5">
            <div className="relative rounded-2xl border border-slate-200/80 bg-[#F4F7FB] px-5 py-7 sm:px-8 sm:py-9 flex flex-col items-center justify-center">
              <div className="mb-4 flex w-full flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-800 shadow-2xs">
                  <span className="font-extrabold text-[#0065C9]">AI</span>
                  <span>Highlands Coffee • 65.000đ</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 font-bold text-emerald-700">
                  <PiggyBank className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>+2.500.000đ (72%)</span>
                </span>
              </div>

              <img
                src={images.mockupPersonal}
                alt="Giao diện Quản lý thu chi cá nhân trên Trợ Lý Tài Chính"
                className="w-auto h-auto max-h-[430px] sm:max-h-[470px] max-w-[270px] sm:max-w-[320px] object-contain block drop-shadow-[0_18px_36px_rgba(15,23,42,0.14)]"
                loading="lazy"
              />
            </div>
          </div>

          {/* CỘT THÔNG TIN (BÊN PHẢI) */}
          <div className="order-1 lg:order-2 lg:col-span-7 flex flex-col justify-center space-y-5">
            <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#0065C9]">
              {isEnglish ? "PERSONAL FINANCE" : "GIẢI PHÁP CÁ NHÂN"}
            </span>
            <h2
              id="title-personal"
              className="title-3d text-3xl sm:text-4xl lg:text-[2.75rem] font-black text-slate-950 tracking-tight leading-[1.18]"
            >
              {isEnglish ? (
                <>
                  Master personal spending. <br className="hidden sm:inline" />
                  Clear down to the last penny.
                </>
              ) : (
                <>
                  Quản lý thu chi cá nhân. <br className="hidden sm:inline" />
                  Rõ ràng từng đồng, <span className="inline-block">nhẹ gánh âu lo.</span>
                </>
              )}
            </h2>

            {/* Mô Tả Dẫn Dắt */}
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl font-normal">
              {isEnglish
                ? "Keep daily expenses, income streams and automated savings goals organized in one frictionless space. Understand your cash flow so you can save more and stress less."
                : "Gom toàn bộ thu nhập, các khoản chi sinh hoạt và mục tiêu tích lũy vào một góc nhìn tinh gọn. Tự động nhận diện dòng tiền để bạn biết chính xác tiền của mình đang đi đâu mỗi ngày."}
            </p>

            {/* 3 Tính Năng Cốt Lõi (Dính nhau, Không bo góc, Icon ngang hàng Title, Title nhỏ lại) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 border border-slate-200 bg-white pt-0">
              <div className="p-3.5 sm:p-4 border-b sm:border-b-0 sm:border-r border-slate-200 transition-colors hover:bg-slate-50/70">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <ScanLine className="w-3.5 h-3.5 shrink-0 text-slate-800" />
                  <span className="solution-feature-title font-bold text-slate-900 text-xs sm:text-[13px] leading-snug">
                    {isEnglish ? "AI Receipt OCR (3s)" : "Bóc tách hóa đơn AI 3s"}
                  </span>
                </div>
                <p className="solution-feature-desc text-[11px] sm:text-xs text-slate-500 leading-relaxed font-normal">
                  {isEnglish
                    ? "Snap meal or grocery bills — AI extracts line items and categorizes wallets in seconds."
                    : "Chụp bill ăn uống, siêu thị hoặc ảnh chuyển khoản — AI đọc số tiền và lưu sổ tự động."}
                </p>
              </div>

              <div className="p-3.5 sm:p-4 border-b sm:border-b-0 sm:border-r border-slate-200 transition-colors hover:bg-slate-50/70">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <PiggyBank className="w-3.5 h-3.5 shrink-0 text-slate-800" />
                  <span className="solution-feature-title font-bold text-slate-900 text-xs sm:text-[13px] leading-snug">
                    {isEnglish ? "Smart Budgets & 6-Jars" : "Ngân sách & 6 Lọ tài chính"}
                  </span>
                </div>
                <p className="solution-feature-desc text-[11px] sm:text-xs text-slate-500 leading-relaxed font-normal">
                  {isEnglish
                    ? "Set limits per category with proactive alerts before overspending."
                    : "Thiết lập hạn mức chi tiêu theo tháng, cảnh báo trước khi bạn kịp tiêu lạm vào tiền tiết kiệm."}
                </p>
              </div>

              <div className="p-3.5 sm:p-4 transition-colors hover:bg-slate-50/70">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <TrendingUp className="w-3.5 h-3.5 shrink-0 text-slate-800" />
                  <span className="solution-feature-title font-bold text-slate-900 text-xs sm:text-[13px] leading-snug">
                    {isEnglish ? "Debts & Visual Analytics" : "Sổ nợ & Biểu đồ trực quan"}
                  </span>
                </div>
                <p className="solution-feature-desc text-[11px] sm:text-xs text-slate-500 leading-relaxed font-normal">
                  {isEnglish
                    ? "Monitor loans, interest repayment schedules and cash flow patterns."
                    : "Ghi nhớ ai nợ mình, mình nợ ai kèm lịch hẹn trả nợ và biểu đồ dòng tiền sinh động."}
                </p>
              </div>
            </div>


          </div>
        </section>

        {/* ================================================================= */}
        {/* PHẦN 2: CHIA TIỀN NHÓM & QUỸ CHUNG (Thông Tin Trái - Ảnh Phải)     */}
        {/* ================================================================= */}
        <section
          id="solutions-group"
          aria-labelledby="title-group"
          className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center"
        >
          {/* CỘT THÔNG TIN (BÊN TRÁI - SO LE) */}
          <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#0065C9]/20 bg-[#EEF5FF] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#0065C9]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{isEnglish ? "FEATURED • GROUP FUNDS & SPLITS" : "TRỌNG TÂM • QUẢN LÝ QUỸ NHÓM"}</span>
            </div>
            {/* Tiêu Đề */}
            <h2
              id="title-group"
              className="title-3d text-3xl sm:text-4xl lg:text-[2.75rem] font-black text-slate-950 tracking-tight leading-[1.18]"
            >
              {isEnglish ? (
                <>
                  Group funds & shared expenses. <br className="hidden sm:inline" />
                  Isolated balances, clear contributions.
                </>
              ) : (
                <>
                  Quản lý quỹ nhóm & Chia tiền. <br className="hidden sm:inline" />
                  Tách biệt số dư, <span className="inline-block">minh bạch từng thành viên.</span>
                </>
              )}
            </h2>

            {/* Mô Tả Dẫn Dắt */}
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl font-normal">
              {isEnglish
                ? "Built for class funds, clubs, teams, families and group trips. Each fund keeps an isolated balance and cash-flow ledger without commingling—see who has paid or still owes at a glance, record sponsors, and settle bills via 1-tap VietQR."
                : "Giải pháp chuyên biệt cho quỹ lớp, quỹ team, câu lạc bộ, gia đình và những chuyến đi chung. Mỗi quỹ quản lý số dư và thu chi riêng biệt không cộng dồn — theo dõi rõ ai đã nộp, chưa nộp theo định mức, ghi nhận nhà tài trợ và thanh toán VietQR chỉ 1 chạm."}
            </p>

            {/* 4 Tính Năng Cốt Lõi (Lưới 2x2 dính nhau, Không bo góc) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 border border-slate-200 bg-white pt-0">
              <div className="p-3.5 sm:p-4 border-b sm:border-r border-slate-200 transition-colors hover:bg-slate-50/70">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-slate-800" />
                  <span className="solution-feature-title font-bold text-slate-900 text-xs sm:text-[13px] leading-snug">
                    {isEnglish ? "Isolated Fund Balances" : "Quỹ nhóm tách biệt 100%"}
                  </span>
                </div>
                <p className="solution-feature-desc text-[11px] sm:text-xs text-slate-500 leading-relaxed font-normal">
                  {isEnglish
                    ? "Every fund keeps its own balance and income/expense ledger—never commingled across groups or personal wallets."
                    : "Mỗi quỹ (quỹ lớp, quỹ team, gia đình) quản lý số dư và thu chi riêng biệt, tuyệt đối không cộng dồn."}
                </p>
              </div>

              <div className="p-3.5 sm:p-4 border-b border-slate-200 transition-colors hover:bg-slate-50/70">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <Users className="w-3.5 h-3.5 shrink-0 text-slate-800" />
                  <span className="solution-feature-title font-bold text-slate-900 text-xs sm:text-[13px] leading-snug">
                    {isEnglish ? "Member Payment Progress" : "Theo dõi đã nộp từng người"}
                  </span>
                </div>
                <p className="solution-feature-desc text-[11px] sm:text-xs text-slate-500 leading-relaxed font-normal">
                  {isEnglish
                    ? "Set per-member target dues and monitor real-time paid vs. unpaid member status effortlessly."
                    : "Thiết lập định mức mỗi thành viên, thống kê tức thì ai đã nộp, còn thiếu và tiến độ thu quỹ."}
                </p>
              </div>

              <div className="p-3.5 sm:p-4 border-b sm:border-b-0 sm:border-r border-slate-200 transition-colors hover:bg-slate-50/70">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <FileSpreadsheet className="w-3.5 h-3.5 shrink-0 text-slate-800" />
                  <span className="solution-feature-title font-bold text-slate-900 text-xs sm:text-[13px] leading-snug">
                    {isEnglish ? "Sponsors, Ledger & Exports" : "Thu chi, tài trợ & xuất sao kê"}
                  </span>
                </div>
                <p className="solution-feature-desc text-[11px] sm:text-xs text-slate-500 leading-relaxed font-normal">
                  {isEnglish
                    ? "Log fund receipts, sponsors and expenses with attachments, then export Excel/PDF summaries anytime."
                    : "Ghi rõ từng khoản thu, chi, tiền tài trợ kèm ảnh chứng từ và xuất báo cáo Excel / PDF minh bạch."}
                </p>
              </div>

              <div className="p-3.5 sm:p-4 transition-colors hover:bg-slate-50/70">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <QrCode className="w-3.5 h-3.5 shrink-0 text-slate-800" />
                  <span className="solution-feature-title font-bold text-slate-900 text-xs sm:text-[13px] leading-snug">
                    {isEnglish ? "Smart Split & VietQR 1-Tap" : "Chia tiền & VietQR 1 chạm"}
                  </span>
                </div>
                <p className="solution-feature-desc text-[11px] sm:text-xs text-slate-500 leading-relaxed font-normal">
                  {isEnglish
                    ? "Minimize transfers automatically and generate prefilled VietQR codes for fund dues and trip settlements."
                    : "Rút gọn nợ ít lượt chuyển nhất và sinh sẵn mã VietQR để thành viên đóng quỹ, trả tiền tức thì."}
                </p>
              </div>
            </div>


          </div>

          {/* CỘT HÌNH ẢNH MOBILE HERO (BÊN PHẢI - TƯƠNG TÁC QUỸ NHÓM THẬT) */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200/80 bg-[#F4F7FB] px-4 py-6 sm:px-6 sm:py-8">
              <GroupFundShowcaseMockup />
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* PHẦN 3: DÒNG TIỀN KINH DOANH & DỰ ÁN (Ảnh Trái - Thông Tin Phải)   */}
        {/* ================================================================= */}
        <section
          id="solutions-business"
          aria-labelledby="title-business"
          className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center"
        >
          {/* CỘT HÌNH ẢNH MOBILE HERO (BÊN TRÁI - SO LE) */}
          <div className="order-2 lg:order-1 lg:col-span-5">
            <div className="relative rounded-2xl border border-slate-200/80 bg-[#F4F7FB] px-5 py-7 sm:px-8 sm:py-9 flex flex-col items-center justify-center">
              <div className="mb-4 flex w-full flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 font-bold text-emerald-700">
                  <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>+43.250.000đ (50.6%)</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-800 shadow-2xs">
                  <span className="font-bold text-[#0065C9]">✓</span>
                  <span>Tạm ứng: 5.000.000đ</span>
                </span>
              </div>

              <img
                src={images.mockupBusiness}
                alt="Giao diện Dòng tiền kinh doanh & Dự án trên Trợ Lý Tài Chính"
                className="w-auto h-auto max-h-[430px] sm:max-h-[470px] max-w-[270px] sm:max-w-[320px] object-contain block drop-shadow-[0_18px_36px_rgba(15,23,42,0.14)]"
                loading="lazy"
              />
            </div>
          </div>

          {/* CỘT THÔNG TIN (BÊN PHẢI) */}
          <div className="order-1 lg:order-2 lg:col-span-7 flex flex-col justify-center space-y-5">
            <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#0065C9]">
              {isEnglish ? "BUSINESS & PROJECTS" : "KINH DOANH & DỰ ÁN"}
            </span>
            <h2
              id="title-business"
              className="title-3d text-3xl sm:text-4xl lg:text-[2.75rem] font-black text-slate-950 tracking-tight leading-[1.18]"
            >
              {isEnglish ? (
                <>
                  Business & Project Cash Flow. <br className="hidden sm:inline" />
                  Separate revenue, command profit.
                </>
              ) : (
                <>
                  Dòng tiền kinh doanh & Dự án. <br className="hidden sm:inline" />
                  Tách bạch doanh thu, <span className="inline-block">kiểm soát lợi nhuận.</span>
                </>
              )}
            </h2>

            {/* Mô Tả Dẫn Dắt */}
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl font-normal">
              {isEnglish
                ? "Built for shop owners, freelancers, SMBs and multi-project managers. Keep personal funds and business capital separate, track actual vs accrued revenues, and review expense claims with ease."
                : "Dành riêng cho chủ shop online, hộ kinh doanh, freelancer và người chạy nhiều dự án. Không còn nhầm lẫn giữa tiền cá nhân và vốn làm ăn, quản lý thu chi chuẩn xác theo từng hợp đồng."}
            </p>

            {/* 3 Tính Năng Cốt Lõi (Dính nhau, Không bo góc, Icon ngang hàng Title, Title nhỏ lại) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 border border-slate-200 bg-white pt-0">
              <div className="p-3.5 sm:p-4 border-b sm:border-b-0 sm:border-r border-slate-200 transition-colors hover:bg-slate-50/70">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <Building2 className="w-3.5 h-3.5 shrink-0 text-slate-800" />
                  <span className="solution-feature-title font-bold text-slate-900 text-xs sm:text-[13px] leading-snug">
                    {isEnglish ? "Multi-Entity & Projects" : "Đa công ty & Đa dự án"}
                  </span>
                </div>
                <p className="solution-feature-desc text-[11px] sm:text-xs text-slate-500 leading-relaxed font-normal">
                  {isEnglish
                    ? "Isolate finances per shop or contract without data mixing."
                    : "Dữ liệu thu chi được tách riêng theo từng cửa hàng, chi nhánh hoặc dự án độc lập."}
                </p>
              </div>

              <div className="p-3.5 sm:p-4 border-b sm:border-b-0 sm:border-r border-slate-200 transition-colors hover:bg-slate-50/70">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <Coins className="w-3.5 h-3.5 shrink-0 text-slate-800" />
                  <span className="solution-feature-title font-bold text-slate-900 text-xs sm:text-[13px] leading-snug">
                    {isEnglish ? "Cash Flow vs Accruals" : "Thực thu chi vs Ghi nhận"}
                  </span>
                </div>
                <p className="solution-feature-desc text-[11px] sm:text-xs text-slate-500 leading-relaxed font-normal">
                  {isEnglish
                    ? "Track received, paid, outstanding balances and advance deposits."
                    : "Phân biệt rõ ràng tiền đã thực thu về ví với doanh thu ghi nhận và công nợ gối đầu."}
                </p>
              </div>

              <div className="p-3.5 sm:p-4 transition-colors hover:bg-slate-50/70">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <FileSpreadsheet className="w-3.5 h-3.5 shrink-0 text-slate-800" />
                  <span className="solution-feature-title font-bold text-slate-900 text-xs sm:text-[13px] leading-snug">
                    {isEnglish ? "Advances & Excel Reports" : "Tạm ứng & Báo cáo Excel"}
                  </span>
                </div>
                <p className="solution-feature-desc text-[11px] sm:text-xs text-slate-500 leading-relaxed font-normal">
                  {isEnglish
                    ? "Review employee requests and export P&L statements in 1 click."
                    : "Chủ doanh nghiệp duyệt tạm ứng nhân viên và xuất báo cáo kết quả kinh doanh tức thì."}
                </p>
              </div>
            </div>


          </div>
        </section>

      </div>
    </div>
  );
}
