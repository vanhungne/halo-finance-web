import { useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Plus,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useLanguage } from "../../contexts/LanguageContext";

const SAMPLE_FUNDS = [
  {
    id: "lop-12d",
    nameVi: "Quỹ lớp 12D",
    nameEn: "Class 12D Fund",
    balance: "5.650.000đ",
    paidCount: 18,
    totalCount: 30,
    perMember: "500.000đ/người",
    perMemberEn: "500,000đ/member",
    percent: 60,
    sponsorVi: "Tài trợ +3.000.000đ",
    sponsorEn: "Sponsor +3,000,000đ",
    members: [
      { name: "Trần Thị Mai", roleVi: "Thủ quỹ", roleEn: "Treasurer", paid: true, amount: "500.000 đ" },
      { name: "Lê Hoàng Phúc", roleVi: "Thành viên", roleEn: "Member", paid: true, amount: "500.000 đ" },
      { name: "Phạm Hải Đăng", roleVi: "Thành viên", roleEn: "Member", paid: false, amount: "0 đ" },
    ],
  },
  {
    id: "team-mkt",
    nameVi: "Quỹ team Quý 4",
    nameEn: "Team Q4 Fund",
    balance: "12.400.000đ",
    paidCount: 8,
    totalCount: 8,
    perMember: "1.550.000đ/người",
    perMemberEn: "1,550,000đ/member",
    percent: 100,
    sponsorVi: "Đã xuất Excel 12/2026",
    sponsorEn: "Exported Dec 2026",
    members: [
      { name: "Nguyễn Minh Tuấn", roleVi: "Trưởng nhóm", roleEn: "Lead", paid: true, amount: "1.550.000 đ" },
      { name: "Vũ Bảo Ngọc", roleVi: "Thành viên", roleEn: "Member", paid: true, amount: "1.550.000 đ" },
      { name: "Đặng Thu Hà", roleVi: "Thành viên", roleEn: "Member", paid: true, amount: "1.550.000 đ" },
    ],
  },
];

export default function GroupFundShowcaseMockup() {
  const { isEnglish } = useLanguage();
  const [viewMode, setViewMode] = useState("fund");
  const [selectedFundId, setSelectedFundId] = useState("lop-12d");
  const selectedFund = SAMPLE_FUNDS.find((f) => f.id === selectedFundId) || SAMPLE_FUNDS[0];

  return (
    <div data-landing-preview className="w-full max-w-[390px] mx-auto">
      {/* Mode Switcher */}
      <div
        role="tablist"
        aria-label={isEnglish ? "Group showcase mode" : "Chế độ xem nhóm"}
        className="mb-4 grid grid-cols-2 rounded-xl border border-slate-200 bg-white p-1 shadow-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === "fund"}
          onClick={() => setViewMode("fund")}
          className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
            viewMode === "fund"
              ? "bg-[#0A1F44] text-white"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          {isEnglish ? "Group Funds" : "Quản lý quỹ nhóm"}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === "split"}
          onClick={() => setViewMode("split")}
          className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
            viewMode === "split"
              ? "bg-[#0A1F44] text-white"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          {isEnglish ? "Split Bills & QR" : "Chia tiền & VietQR"}
        </button>
      </div>

      {/* Crisp iPhone Bezel */}
      <div className="relative mx-auto w-full max-w-[348px] rounded-[2.6rem] border-[8px] border-[#0F172A] bg-[#0F172A] shadow-[0_24px_56px_-18px_rgba(10,31,68,0.28)]">
        <div className="relative overflow-hidden rounded-[2.1rem] bg-[#F8FAFC] text-slate-900">
          {/* Status bar & Dynamic Island */}
          <div className="flex items-center justify-between px-6 pt-3 pb-2 bg-white">
            <span className="text-[11px] font-bold text-slate-900">9:41</span>
            <div className="h-4 w-20 rounded-full bg-[#0F172A]" aria-hidden="true" />
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-semibold text-slate-700">5G</span>
              <span className="inline-block h-2.5 w-4 rounded-[3px] border border-slate-800 p-[1.5px]">
                <span className="block h-full w-full rounded-[1px] bg-slate-900" />
              </span>
            </div>
          </div>

          {viewMode === "fund" ? (
            <div className="p-3.5 space-y-2.5 min-h-[470px] flex flex-col justify-between">
              <div className="space-y-2.5">
                {/* App Top Bar matching client screenshot */}
                <div className="flex items-center justify-between px-1 pb-1">
                  <div className="flex items-center gap-2">
                    <ArrowLeft className="h-4 w-4 text-slate-800" aria-hidden="true" />
                    <span className="text-[14px] font-extrabold text-slate-900 tracking-tight">
                      {isEnglish ? "Group Fund Manager" : "Quản lý quỹ nhóm"}
                    </span>
                  </div>
                  <span className="rounded-md bg-[#EBF4FE] px-2 py-0.5 text-[10px] font-bold text-[#0065C9]">
                    {SAMPLE_FUNDS.length} {isEnglish ? "funds" : "quỹ"}
                  </span>
                </div>

                {/* Isolation Banner matching real mobile banner */}
                <div className="flex items-start gap-2 rounded-xl border border-[#DCE8F8] bg-[#EEF5FF] px-2.5 py-2">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0065C9]" aria-hidden="true" />
                  <p className="text-[10.5px] leading-snug font-medium text-[#1E3A5F]">
                    {isEnglish
                      ? "Each fund manages an isolated balance & ledger, never commingled."
                      : "Mỗi quỹ quản lý số dư và thu chi riêng biệt, không cộng dồn"}
                  </p>
                </div>

                {/* Fund Cards */}
                <div className="space-y-2">
                  {SAMPLE_FUNDS.map((fund) => {
                    const isSelected = fund.id === selectedFund.id;
                    return (
                      <button
                        key={fund.id}
                        type="button"
                        onClick={() => setSelectedFundId(fund.id)}
                        className={`w-full text-left rounded-xl border p-2.5 transition-all cursor-pointer ${
                          isSelected
                            ? "border-[#0065C9] bg-white shadow-xs ring-2 ring-[#0065C9]/10"
                            : "border-slate-200 bg-white/90 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#EBF4FE] text-[#0065C9]">
                            <Users className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <p className="truncate text-[12px] font-bold text-slate-900">
                                {isEnglish ? fund.nameEn : fund.nameVi}
                              </p>
                              <span className="shrink-0 text-[12px] font-extrabold text-[#0065C9] tabular-nums">
                                {fund.balance}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[10px] text-slate-500">
                              {isEnglish ? "Paid" : "Đã nộp"}: {fund.paidCount}/{fund.totalCount}{" "}
                              {isEnglish ? "members" : "người"} • {isEnglish ? fund.perMemberEn : fund.perMember}
                            </p>
                          </div>
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-[#0065C9]"
                              style={{ width: `${fund.percent}%` }}
                            />
                          </div>
                          <span className="text-[10px] font-bold text-[#0065C9] tabular-nums">
                            {fund.percent}%
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Live Contribution Breakdown for Selected Fund */}
                <div className="rounded-xl border border-slate-200 bg-white p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
                    <span className="text-[10.5px] font-bold text-slate-800 whitespace-nowrap">
                      {isEnglish ? "Contribution Status" : "Theo dõi đóng quỹ"}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 whitespace-nowrap">
                      <Sparkles className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                      {isEnglish ? selectedFund.sponsorEn : selectedFund.sponsorVi}
                    </span>
                  </div>
                  {selectedFund.members.map((member) => (
                    <div
                      key={member.name}
                      className="flex items-center justify-between text-[11px] py-0.5"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        {member.paid ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                        ) : (
                          <Clock className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                        )}
                        <span className="truncate font-medium text-slate-800">{member.name}</span>
                        <span className="text-[9.5px] text-slate-400">
                          • {isEnglish ? member.roleEn : member.roleVi}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 font-bold tabular-nums ${
                          member.paid ? "text-emerald-700" : "text-amber-700"
                        }`}
                      >
                        {member.paid ? member.amount : isEnglish ? "Pending" : "Chưa nộp"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom Action Bar */}
              <div className="flex items-center justify-between pt-1">
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10.5px] font-semibold text-slate-700">
                  <FileSpreadsheet className="h-3.5 w-3.5 text-[#0065C9]" aria-hidden="true" />
                  <span>{isEnglish ? "Excel / VietQR" : "Xuất Excel • VietQR"}</span>
                </div>
                <div
                  className="grid h-9 w-9 place-items-center rounded-full bg-[#0065C9] text-white shadow-sm"
                  aria-hidden="true"
                >
                  <Plus className="h-4 w-4" />
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3.5 space-y-2.5 min-h-[470px] flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-1 pb-1">
                  <span className="text-[14px] font-extrabold text-slate-900">
                    {isEnglish ? "Smart Bill Splitting" : "Chia tiền & VietQR 1 chạm"}
                  </span>
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    {isEnglish ? "3 transfers" : "Còn 3 lượt"}
                  </span>
                </div>

                <div className="rounded-xl bg-[#0A1F44] p-3 text-white">
                  <p className="text-[10.5px] text-sky-200 font-medium">
                    {isEnglish ? "Net Debt Optimization" : "Thuật toán rút gọn nợ"}
                  </p>
                  <p className="mt-1 text-[16px] font-extrabold tabular-nums">
                    {isEnglish ? "12 transfers → only 3" : "12 lượt chuyển → chỉ còn 3 lượt"}
                  </p>
                  <p className="mt-0.5 text-[10px] text-slate-300">
                    {isEnglish
                      ? "Automatically nets out overlapping group debts."
                      : "Triệt tiêu các khoản bù trừ chéo trong cả chuyến đi."}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {isEnglish ? "Recommended Transfers" : "Gợi ý quyết toán tối ưu"}
                  </p>
                  {[
                    { from: "Minh → Nam", noteVi: "Tiền khách sạn", noteEn: "Hotel booking", amt: "1.200.000 đ" },
                    { from: "Lan → Nam", noteVi: "Tiền ăn tối nhóm", noteEn: "Group dinner", amt: "800.000 đ" },
                    { from: "Huy → Nam", noteVi: "Di chuyển & vé", noteEn: "Transport & tickets", amt: "450.000 đ" },
                  ].map((row) => (
                    <div
                      key={row.from}
                      className="flex items-center justify-between border-b border-slate-100 last:border-0 pb-1.5 last:pb-0 text-[11px]"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{row.from}</p>
                        <p className="text-[10px] text-slate-500">
                          {isEnglish ? row.noteEn : row.noteVi}
                        </p>
                      </div>
                      <span className="font-extrabold text-[#0065C9] tabular-nums">{row.amt}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#DCE8F8] bg-[#EEF5FF] p-2.5 flex items-center gap-2.5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white border border-slate-200 text-[#0065C9]">
                  <QrCode className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-bold text-[#0A1F44]">
                    {isEnglish ? "Prefilled VietQR Code" : "Sinh mã VietQR tự động"}
                  </p>
                  <p className="text-[10px] text-slate-600">
                    {isEnglish
                      ? "Bank, amount & transfer note filled in 1 tap."
                      : "Đầy đủ STK, số tiền & nội dung chuyển khoản."}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="mt-3 text-center text-[11px] font-medium text-slate-500">
        {isEnglish
          ? "Interactive illustration • Tap tabs or sample funds to preview"
          : "Minh họa tương tác • Chạm để xem chuyển đổi giữa các quỹ và chia tiền"}
      </p>
    </div>
  );
}
