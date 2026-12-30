import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Sparkles,
  CheckCircle2,
  ScanLine,
  Mic,
  Split,
  Wallet,
  ShieldCheck,
  Smartphone,
  ShoppingBag,
  ArrowUpRight,
  Pause,
  Play,
  ChevronRight,
} from "lucide-react";
import { useLanguage } from "../../contexts/LanguageContext";

const BADGE_TONES = {
  amber: "bg-amber-400/15 text-amber-200 border-amber-400/40",
  emerald: "bg-emerald-400/15 text-emerald-200 border-emerald-400/30",
  sky: "bg-sky-400/15 text-sky-200 border-sky-400/30",
  cyan: "bg-cyan-400/15 text-cyan-200 border-cyan-400/30",
  indigo: "bg-indigo-400/15 text-indigo-200 border-indigo-400/30",
};

const ICON_TONES = {
  amber: "text-amber-300",
  emerald: "text-emerald-300",
  sky: "text-sky-300",
  cyan: "text-cyan-300",
  indigo: "text-indigo-300",
};

const ANNOUNCEMENTS = [
  {
    id: "shopping-cashback",
    icon: ShoppingBag,
    tone: "amber",
    badgeVi: "TRỢ LÝ MUA SẮM",
    badgeEn: "SHOPEE CASHBACK",
    descVi: "Mới: Dán link Shopee nhận tiền hoàn miễn phí — giữ nguyên 100% Voucher & rút nhanh qua VietQR",
    descEn: "New: Paste Shopee links to earn free cashback — keep 100% Vouchers & withdraw via VietQR",
    href: "https://trolymuasam.vn/?utm_source=trolytaichinh&utm_medium=topbar",
    isExternal: true,
  },
  {
    id: "free-platform",
    icon: CheckCircle2,
    tone: "emerald",
    badgeVi: "100% MIỄN PHÍ",
    badgeEn: "100% FREE",
    descVi: "Nền tảng quản lý tài chính trọn đời miễn phí — không phí duy trì, không phụ phí ẩn",
    descEn: "Lifetime free financial platform — zero maintenance fees and zero hidden charges",
    href: "#free-commitment",
  },
  {
    id: "ai-scanner",
    icon: ScanLine,
    tone: "sky",
    badgeVi: "QUÉT BILL AI 3S",
    badgeEn: "3S AI SCANNER",
    descVi: "Chụp ảnh hóa đơn ăn uống, siêu thị — AI tự bóc tách từng món chuẩn xác trong 3 giây",
    descEn: "Snap dining or grocery receipts — AI extracts itemized expenses automatically in 3 seconds",
    href: "#solutions-personal",
  },
  {
    id: "voice-ai",
    icon: Mic,
    tone: "cyan",
    badgeVi: "GIỌNG NÓI AI",
    badgeEn: "AI VOICE LOG",
    descVi: "Nói tự nhiên như trò chuyện để tự động ghi nhận thu chi đa danh mục tức thì",
    descEn: "Speak naturally to draft and categorize multi-item income & expenses effortlessly",
    href: "#features",
  },
  {
    id: "group-funds",
    icon: Wallet,
    tone: "emerald",
    badgeVi: "QUỸ NHÓM",
    badgeEn: "GROUP FUNDS",
    descVi: "Theo dõi số dư từng quỹ và xem thành viên nào đã đóng",
    descEn: "Track each fund’s balance and see who has contributed",
    href: "#solutions-fund",
  },
  {
    id: "group-expenses",
    icon: Split,
    tone: "amber",
    badgeVi: "NHÓM CHI TIÊU",
    badgeEn: "GROUP EXPENSES",
    descVi: "Chia chi phí chuyến đi và xem ai cần hoàn trả bao nhiêu",
    descEn: "Split trip expenses and see who owes what",
    href: "#solutions-group",
  },
  {
    id: "aes-security",
    icon: ShieldCheck,
    tone: "emerald",
    badgeVi: "BẢO MẬT AES-256",
    badgeEn: "AES-256 SECURITY",
    descVi: "Mã hóa dữ liệu chuẩn ngân hàng và tuân thủ nghiêm ngặt Nghị định 13/2023/NĐ-CP",
    descEn: "Bank-grade AES-256 encryption with strict personal data privacy protection",
    href: "#security",
  },
  {
    id: "multi-platform",
    icon: Smartphone,
    tone: "sky",
    badgeVi: "KHÔNG QUẢNG CÁO",
    badgeEn: "AD-FREE SYNC",
    descVi: "Trải nghiệm tinh gọn không quảng cáo, đồng bộ tức thì trên iOS, Android và Web",
    descEn: "Distraction-free experience with instant cloud sync across iOS, Android & Web",
    href: "#download",
  },
];

export default function TopAnnouncementBar() {
  const { lang } = useLanguage();
  const { pathname } = useLocation();
  const [isPaused, setIsPaused] = useState(false);
  const isEn = lang === "en";

  const toAnchor = (href) =>
    href.startsWith("#") && pathname !== "/" ? `/${href}` : href;

  const renderTrackItems = (prefix) =>
    ANNOUNCEMENTS.map((item) => {
      const Icon = item.icon;
      const badge = isEn ? item.badgeEn : item.badgeVi;
      const desc = isEn ? item.descEn : item.descVi;
      const badgeTone = BADGE_TONES[item.tone] || BADGE_TONES.sky;
      const iconTone = ICON_TONES[item.tone] || ICON_TONES.sky;

      const inner = (
        <>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border font-bold text-[10px] tracking-wide shrink-0 transition-transform duration-200 group-hover/item:scale-[1.03] ${badgeTone}`}
          >
            <Icon className={`w-3 h-3 shrink-0 ${iconTone}`} aria-hidden="true" />
            <span>{badge}</span>
          </span>

          <span className="text-slate-100/95 font-medium group-hover/item:text-white transition-colors">
            {desc}
          </span>

          <ChevronRight
            className="w-3 h-3 text-sky-300/60 shrink-0 transition-transform duration-200 group-hover/item:translate-x-0.5 group-hover/item:text-sky-200"
            aria-hidden="true"
          />

          <span
            className="ml-1.5 h-1 w-1 rounded-full bg-sky-300/35 shrink-0"
            aria-hidden="true"
          />
        </>
      );

      const itemClass =
        "group/item inline-flex items-center gap-2 px-3.5 py-1 hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-sky-300 rounded-full transition-colors shrink-0";

      if (item.isRoute) {
        return (
          <Link
            key={`${prefix}-${item.id}`}
            to={item.href}
            tabIndex={prefix === "track-2" ? -1 : undefined}
            className={itemClass}
          >
            {inner}
          </Link>
        );
      }

      return (
        <a
          key={`${prefix}-${item.id}`}
          href={item.isExternal ? item.href : toAnchor(item.href)}
          target={item.isExternal ? "_blank" : undefined}
          rel={item.isExternal ? "noopener noreferrer" : undefined}
          tabIndex={prefix === "track-2" ? -1 : undefined}
          className={itemClass}
        >
          {inner}
        </a>
      );
    });

  return (
    <aside
      data-paused={isPaused ? "true" : "false"}
      aria-label={
        isEn
          ? "Platform announcement & highlights"
          : "Thông báo nền tảng hoàn toàn miễn phí"
      }
      className="top-announcement-bar group relative z-50 h-9 text-white border-b border-white/10 overflow-hidden text-[11px] font-medium select-none bg-[#0A1F44]"
    >
      {/* Subtle Top Specular Hairline */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/10"
        aria-hidden="true"
      />

      <div className="relative flex h-full w-full items-center">
        {/* Subtle Live Fintech Status Pill on Desktop */}
        <div className="hidden lg:flex items-center gap-1.5 pl-4 pr-3 h-full border-r border-white/10 bg-[#071633] shrink-0 z-10">
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
          </span>
          <Sparkles className="w-3 h-3 text-amber-300 shrink-0" aria-hidden="true" />
          <span className="text-[10px] font-bold tracking-wider uppercase text-slate-100 whitespace-nowrap">
            {isEn ? "AI FinTech Free" : "Trợ Lý Tài Chính AI"}
          </span>
        </div>

        {/* Edge-masked Continuous Marquee */}
        <div className="flex-1 min-w-0 h-full pr-2 marquee-mask flex items-center overflow-hidden">
          <div className="marquee-track items-center cursor-pointer">
            {renderTrackItems("track-1")}
          </div>

          <div
            className="marquee-track items-center cursor-pointer"
            aria-hidden="true"
          >
            {renderTrackItems("track-2")}
          </div>
        </div>

        {/* Quick Ecosystem Link + Accessible Pause / Resume Toggle on Tablet/Desktop */}
        <div className="hidden md:flex items-center gap-2 pl-3 pr-3.5 h-full border-l border-white/10 bg-[#071633] shrink-0 z-10">
          <a
            href="https://trolymuasam.vn/?utm_source=trolytaichinh&utm_medium=topbar_cta"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-400/15 px-2.5 py-0.5 text-[10.5px] font-extrabold text-amber-200 hover:bg-amber-400/25 hover:text-white transition-colors whitespace-nowrap"
          >
            <ShoppingBag className="w-3 h-3 text-amber-300" aria-hidden="true" />
            <span>{isEn ? "Shopee Cashback" : "Hoàn tiền Shopee"}</span>
            <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={() => setIsPaused((prev) => !prev)}
            aria-pressed={isPaused}
            aria-label={
              isPaused
                ? isEn
                  ? "Resume announcement ticker"
                  : "Tiếp tục chạy dòng thông báo"
                : isEn
                ? "Pause announcement ticker"
                : "Tạm dừng dòng thông báo"
            }
            title={
              isPaused
                ? isEn
                  ? "Resume ticker"
                  : "Tiếp tục chạy"
                : isEn
                ? "Pause ticker"
                : "Tạm dừng"
            }
            className="grid h-6 w-6 place-items-center rounded-md text-sky-200/80 hover:text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-sky-300 transition-colors cursor-pointer"
          >
            {isPaused ? (
              <Play className="w-3 h-3 fill-current" aria-hidden="true" />
            ) : (
              <Pause className="w-3 h-3" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}
