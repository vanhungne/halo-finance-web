import { Check, X, Minus, FileSpreadsheet, Smartphone } from "lucide-react";
import images from "../../assets/image";
import { useLanguage } from "../../contexts/LanguageContext";

const COMPARISON_ROWS = [
  {
    feature: "Quét & bóc tách hóa đơn bằng AI",
    featureEn: "AI Receipt Scanning & Extraction",
    subtitle: "Chụp ảnh bill ăn uống, mua sắm; AI tự điền tên món, số tiền và ngày giờ",
    subtitleEn: "Snap dining or shopping bills; AI fills in items, amounts, and timestamps automatically",
    tltc: {
      status: "full",
      text: "Tự động nhận diện trong 3 giây, không cần gõ tay",
      textEn: "Automatic recognition in 3 seconds, no manual typing",
    },
    otherApps: {
      status: "partial",
      text: "Thường giới hạn lượt quét hoặc chỉ có ở bản trả phí",
      textEn: "Usually limited scans or locked behind a paid plan",
    },
    manual: {
      status: "none",
      text: "Phải tự nhìn hóa đơn và gõ tay từng khoản chi",
      textEn: "Must read receipts manually and type every expense by hand",
    },
  },
  {
    feature: "Quỹ nhóm",
    featureEn: "Group Funds",
    subtitle: "Theo dõi số dư, thu chi và tiến độ đóng quỹ của từng thành viên",
    subtitleEn: "Track balances, income/expenses, and each member's contribution progress",
    tltc: {
      status: "full",
      text: "Mỗi quỹ có sổ riêng, danh sách người đã đóng và mã VietQR nộp quỹ",
      textEn: "Dedicated ledger per fund, paid-member tracking, and VietQR contribution codes",
    },
    otherApps: {
      status: "partial",
      text: "Tùy ứng dụng, có thể cần danh sách riêng để theo dõi người đã đóng",
      textEn: "Varies by app; often requires a separate sheet to track who has paid",
    },
    manual: {
      status: "partial",
      text: "Thủ quỹ tự đối chiếu từng khoản thu với danh sách thành viên",
      textEn: "Treasurer manually reconciles every transfer against the member list",
    },
  },
  {
    feature: "Nhóm chi tiêu",
    featureEn: "Group Expenses",
    subtitle: "Chia chi phí đi chơi, ăn uống hoặc ở chung theo từng khoản",
    subtitleEn: "Split travel, dining, or shared living expenses item by item",
    tltc: {
      status: "full",
      text: "Tính phần mỗi người, bù trừ các khoản đã ứng và theo dõi hoàn trả",
      textEn: "Calculates each share, nets out advances, and tracks repayments via VietQR (VND) or Zelle, Venmo, PayPal & Cash App handles (USD)",
    },
    otherApps: {
      status: "partial",
      text: "Cách chia và khả năng theo dõi hoàn trả tùy từng ứng dụng",
      textEn: "Splitting rules and repayment tracking vary across apps",
    },
    manual: {
      status: "partial",
      text: "Tự cộng các khoản mỗi người đã trả và trừ đi phần họ phải chịu",
      textEn: "Manually sum what each person paid and subtract what they owe",
    },
  },
  {
    feature: "Quản lý ngân sách & Hạn mức chi tiêu",
    featureEn: "Budgeting & Spending Limits",
    subtitle: "Đặt giới hạn chi tiêu theo danh mục (như 50/30/20) để tránh 'cháy túi'",
    subtitleEn: "Set category spending caps (such as 50/30/20) to prevent overspending",
    tltc: {
      status: "full",
      text: "Cảnh báo trực quan khi chi tiêu chạm ngưỡng ngân sách",
      textEn: "Visual alerts whenever spending approaches your budget threshold",
    },
    otherApps: {
      status: "partial",
      text: "Bị giới hạn số ví hoặc số danh mục ở bản miễn phí",
      textEn: "Limited wallets or budget categories on the free tier",
    },
    manual: {
      status: "partial",
      text: "Phải tự nhớ hoặc tự lập công thức tính toán thủ công",
      textEn: "Requires memorizing limits or building spreadsheet formulas manually",
    },
  },
  {
    feature: "Chi phí sử dụng",
    featureEn: "Cost of Use",
    subtitle: "Mở đầy đủ mọi tính năng, không có gói tính phí hay chi phí ẩn",
    subtitleEn: "Full access to features without subscription tiers or hidden charges",
    tltc: {
      status: "full",
      text: "100% Hoàn toàn miễn phí cho mọi người dùng",
      textEn: "100% completely free for all users",
    },
    otherApps: {
      status: "none",
      text: "Thu phí theo gói tháng/năm (39.000đ – 199.000đ/tháng)",
      textEn: "Monthly or annual subscription fees (39,000 – 199,000 VND/month)",
    },
    manual: {
      status: "full",
      text: "Không tốn tiền mua ứng dụng nhưng mất nhiều thời gian",
      textEn: "Free of app fees, but costs significant manual effort and time",
    },
  },
  {
    feature: "Trải nghiệm không quảng cáo",
    featureEn: "Ad-Free Experience",
    subtitle: "Giao diện gọn gàng, tập trung hoàn toàn vào việc quản lý tài chính",
    subtitleEn: "Clean interface focused entirely on managing your finances",
    tltc: {
      status: "full",
      text: "Cam kết không chèn banner hay video quảng cáo làm phiền",
      textEn: "Zero intrusive banner or video advertisements",
    },
    otherApps: {
      status: "none",
      text: "Thường xuyên hiện banner hoặc video quảng cáo ngắt quãng",
      textEn: "Frequent banner or interstitial video ads on free tiers",
    },
    manual: {
      status: "full",
      text: "Không có quảng cáo",
      textEn: "No advertisements",
    },
  },
  {
    feature: "Báo cáo trực quan & Xuất file Excel, PDF",
    featureEn: "Visual Reports & Excel/PDF Export",
    subtitle: "Biểu đồ thu chi theo thời gian, danh mục và sao kê chi tiết",
    subtitleEn: "Cash-flow charts over time, category breakdowns, and detailed statements",
    tltc: {
      status: "full",
      text: "Xem biểu đồ trực quan, xuất file Excel và PDF không giới hạn",
      textEn: "Interactive visual charts with unlimited Excel and PDF exports",
    },
    otherApps: {
      status: "partial",
      text: "Tính năng xuất file Excel thường yêu cầu trả phí",
      textEn: "Exporting to Excel or PDF usually requires a paid upgrade",
    },
    manual: {
      status: "full",
      text: "Mất nhiều công sức tự tổng hợp số liệu và vẽ biểu đồ",
      textEn: "Time-consuming to aggregate figures and build charts manually",
    },
  },
  {
    feature: "Đồng bộ đa nền tảng (Điện thoại & Máy tính)",
    featureEn: "Cross-Platform Sync (Mobile & Web)",
    subtitle: "Ghi chép nhanh trên app di động, đối soát thoải mái trên web máy tính",
    subtitleEn: "Log expenses on the go via mobile, reconcile comfortably on desktop web",
    tltc: {
      status: "full",
      text: "Đồng bộ tức thì giữa Mobile App (iOS/Android) và Web Portal",
      textEn: "Instant sync across Mobile App (iOS/Android) and Web Tools",
    },
    otherApps: {
      status: "partial",
      text: "Chủ yếu chỉ có trên điện thoại, thiếu giao diện web khi ngồi làm việc",
      textEn: "Mostly mobile-only, lacking a convenient desktop web companion",
    },
    manual: {
      status: "none",
      text: "File Excel mở trên điện thoại rất bất tiện và dễ lỗi hiển thị",
      textEn: "Spreadsheets are cramped and error-prone on phone screens",
    },
  },
  {
    feature: "Bảo mật & Quyền riêng tư dữ liệu",
    featureEn: "Data Security & Privacy",
    subtitle: "Dữ liệu tài chính thuộc về riêng bạn, có bảo mật vân tay và Face ID",
    subtitleEn: "Your financial records stay yours, protected with biometrics and encryption",
    tltc: {
      status: "full",
      text: "Mã hóa tiêu chuẩn cao, cam kết không bán dữ liệu người dùng",
      textEn: "High-standard encryption; we never sell user financial data",
    },
    otherApps: {
      status: "partial",
      text: "Chính sách dữ liệu chưa rõ ràng, có thể chia sẻ cho bên thứ ba",
      textEn: "Varying privacy policies; data may be shared with third-party ad networks",
    },
    manual: {
      status: "none",
      text: "Nguy cơ mất trắng nếu hỏng ổ cứng, xóa nhầm file hoặc mất sổ",
      textEn: "Risk of total loss from drive failure, accidental deletion, or lost notebooks",
    },
  },
];

export default function CompetitorComparison() {
  const { isEnglish } = useLanguage();

  return (
    <section id="comparison" className="relative overflow-hidden bg-slate-50/70 py-20 sm:py-28 text-slate-900 border-t border-slate-200/80">

      <div className="mx-auto max-w-[1360px] px-4 sm:px-8 lg:px-12 relative z-10">
        {/* Header */}
        <div className="mx-auto max-w-3xl text-center">
          <span className="block mb-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0065C9]">
            {isEnglish ? "SOLUTION COMPARISON" : "SO SÁNH GIẢI PHÁP"}
          </span>
          <h2 className="text-3xl font-black tracking-tight sm:text-4xl lg:text-[2.65rem] text-slate-950 title-3d">
            {isEnglish ? "Why Choose Trợ Lý Tài Chính?" : "Tại Sao Nên Chọn Trợ Lý Tài Chính?"}
          </h2>
          <p className="mt-3 text-sm text-slate-600 sm:text-base leading-relaxed">
            {isEnglish
              ? "A side-by-side comparison of Trợ Lý Tài Chính against traditional manual bookkeeping and paid budgeting apps — helping you pick the best fit."
              : "Bảng so sánh chi tiết giữa Trợ Lý Tài Chính với phương pháp ghi chép truyền thống và các ứng dụng có phí trên thị trường — giúp bạn dễ dàng chọn giải pháp phù hợp nhất."}
          </p>
        </div>

        {/* Mobile Swipe Hint */}
        <div className="mt-6 flex items-center justify-center gap-1.5 text-xs font-bold text-blue-700 sm:hidden bg-blue-50/90 py-2.5 px-4 rounded-xl border border-blue-200">
          <span>{isEnglish ? "Swipe horizontally to compare criteria" : "Vuốt ngang để so sánh các tiêu chí"}</span>
        </div>

        {/* Responsive Comparison Table Container - Sharp Square Corners (rounded-none) */}
        <p className="mt-5 text-sm text-slate-600 sm:hidden">
          {isEnglish ? "Scroll horizontally to view the full comparison table." : "Lướt ngang để xem đầy đủ bảng so sánh."}
        </p>
        <div
          role="region"
          aria-label={isEnglish ? "Feature comparison table" : "Bảng so sánh tính năng"}
          tabIndex={0}
          className="mt-3 sm:mt-12 overflow-x-auto overscroll-x-contain rounded-none border border-slate-200/90 bg-white p-3 shadow-lg sm:p-6"
        >
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 text-xs sm:text-sm uppercase tracking-wider">
                <th className="py-4 px-4 font-bold text-slate-500 w-[34%]">
                  {isEnglish ? "Feature Criteria" : "Tiêu chí tính năng"}
                </th>

                {/* Trợ Lý Tài Chính Column Header - Highlighted */}
                <th className="py-4 px-4 bg-gradient-to-b from-blue-50/90 to-blue-100/40 border-x border-blue-200/60 w-[26%] text-blue-900 font-black">
                  <div className="flex items-center gap-2">
                    <img
                      src={images.logo}
                      width={512}
                      height={512}
                      alt=""
                      className="h-7 w-7 shrink-0 object-contain drop-shadow-xs"
                    />
                    <span className="text-sm">Trợ Lý Tài Chính</span>
                  </div>
                  <div className="text-[11px] font-bold text-emerald-600 mt-1 uppercase tracking-wider">
                    {isEnglish ? "★ 100% Completely Free" : "★ 100% Hoàn Toàn Miễn Phí"}
                  </div>
                </th>

                {/* Other Apps Column */}
                <th className="py-4 px-4 text-slate-700 font-bold w-[20%]">
                  <div className="flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-slate-400" />
                    <span>{isEnglish ? "Other Paid Apps" : "App Thu Phí Khác"}</span>
                  </div>
                  <div className="text-[11px] font-medium text-slate-400 mt-1 normal-case">
                    Money Lover, MISA...
                  </div>
                </th>

                {/* Manual Excel Column */}
                <th className="py-4 px-4 text-slate-700 font-bold w-[20%]">
                  <div className="flex items-center gap-1.5">
                    <FileSpreadsheet className="w-4 h-4 text-slate-400" />
                    <span>{isEnglish ? "Notebook / Excel" : "Ghi Sổ / Excel"}</span>
                  </div>
                  <div className="text-[11px] font-medium text-slate-400 mt-1 normal-case">
                    {isEnglish ? "Manual bookkeeping" : "Ghi chép thủ công"}
                  </div>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature} className="hover:bg-slate-50/60 transition-colors">
                  {/* Feature & Description */}
                  <td className="py-4 px-4 align-top">
                    <strong className="block text-slate-900 font-bold text-[13.5px]">
                      {isEnglish ? row.featureEn : row.feature}
                    </strong>
                    <span className="block text-[11.5px] text-slate-500 mt-0.5 leading-relaxed font-normal">
                      {isEnglish ? row.subtitleEn : row.subtitle}
                    </span>
                  </td>

                  {/* Trợ Lý Tài Chính Value - Highlighted Column */}
                  <td className="py-4 px-4 align-top bg-blue-50/40 border-x border-blue-600/20 font-semibold text-slate-900">
                    <div className="flex items-start gap-2">
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-500 text-white mt-0.5 shadow-2xs">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                      <span className="text-xs sm:text-sm text-blue-950 font-bold">
                        {isEnglish ? row.tltc.textEn : row.tltc.text}
                      </span>
                    </div>
                  </td>

                  {/* Other Apps Value */}
                  <td className="py-4 px-4 align-top text-slate-600">
                    <div className="flex items-start gap-2">
                      {row.otherApps.status === "full" ? (
                        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700 mt-0.5">
                          <Check className="w-3 h-3 stroke-[2.5]" />
                        </span>
                      ) : row.otherApps.status === "partial" ? (
                        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-700 mt-0.5">
                          <Minus className="w-3 h-3 stroke-[3]" />
                        </span>
                      ) : (
                        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-100 text-rose-600 mt-0.5">
                          <X className="w-3 h-3 stroke-[2.5]" />
                        </span>
                      )}
                      <span className="text-xs leading-relaxed text-slate-600">
                        {isEnglish ? row.otherApps.textEn : row.otherApps.text}
                      </span>
                    </div>
                  </td>

                  {/* Manual / Excel Value */}
                  <td className="py-4 px-4 align-top text-slate-600">
                    <div className="flex items-start gap-2">
                      {row.manual.status === "full" ? (
                        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700 mt-0.5">
                          <Check className="w-3 h-3 stroke-[2.5]" />
                        </span>
                      ) : row.manual.status === "partial" ? (
                        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-700 mt-0.5">
                          <Minus className="w-3 h-3 stroke-[3]" />
                        </span>
                      ) : (
                        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-slate-200 text-slate-500 mt-0.5">
                          <X className="w-3 h-3 stroke-[2.5]" />
                        </span>
                      )}
                      <span className="text-xs leading-relaxed text-slate-500">
                        {isEnglish ? row.manual.textEn : row.manual.text}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
