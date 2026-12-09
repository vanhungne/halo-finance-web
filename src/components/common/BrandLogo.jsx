import images from "../../assets/image.js";
import { useLanguage } from "../../contexts/LanguageContext.jsx";

const VARIANT_CONFIG = {
  header: {
    coinSize: "h-9 w-9 sm:h-11 sm:w-11",
    titleWrap: "text-[16px] sm:text-[18px] font-bold tracking-[-0.025em] leading-[1.25] whitespace-nowrap",
    primaryWord: "text-[#0A1F44]",
    accentWord: "text-[#C97E10]",
    subtitle: "text-[11px] sm:text-[11.5px] font-medium text-slate-500 tracking-[0.005em] leading-[1.35] whitespace-nowrap",
  },
  drawer: {
    coinSize: "h-9 w-9",
    titleWrap: "text-[16px] font-bold tracking-[-0.025em] leading-[1.25] whitespace-nowrap",
    primaryWord: "text-[#0A1F44]",
    accentWord: "text-[#C97E10]",
    subtitle: "text-[11px] font-medium text-slate-500 tracking-[0.005em] leading-[1.35] whitespace-nowrap",
  },
  footer: {
    coinSize: "h-12 w-12 sm:h-13 sm:w-13",
    titleWrap: "text-[20px] sm:text-[22px] font-bold tracking-[-0.025em] leading-[1.25] whitespace-nowrap",
    primaryWord: "text-white",
    accentWord: "text-[#F6C453]",
    subtitle: "text-[12px] sm:text-[12.5px] font-medium text-slate-400 tracking-[0.005em] leading-[1.35] whitespace-nowrap",
  },
  login: {
    coinSize: "h-10 w-10 sm:h-11 sm:w-11",
    titleWrap: "text-[17px] sm:text-[18px] font-bold tracking-[-0.025em] leading-[1.25] whitespace-nowrap",
    primaryWord: "text-white",
    accentWord: "text-[#60A5FA]",
    subtitle: "text-[11.5px] font-medium text-slate-300/90 tracking-[0.005em] leading-[1.35] whitespace-nowrap",
  },
};

export default function BrandLogo({ variant = "header", coinSrc }) {
  const { isEnglish } = useLanguage();
  const styles = VARIANT_CONFIG[variant] || VARIANT_CONFIG.header;
  const src = coinSrc || images.logo;

  return (
    <span className="inline-flex items-center gap-2.5 sm:gap-3 min-w-0">
      <img
        src={src}
        width={512}
        height={512}
        alt="Trợ Lý Tài Chính"
        className={`${styles.coinSize} shrink-0 object-contain drop-shadow-[0_2px_8px_rgba(211,138,28,0.28)] transition-transform duration-200 group-hover:scale-105`}
      />
      <span className="flex flex-col text-left gap-0.5 py-0.5">
        <span className={styles.titleWrap}>
          <span className={styles.primaryWord}>Trợ Lý </span>
          <span className={styles.accentWord}>Tài Chính</span>
        </span>
        <span className={styles.subtitle}>
          {isEnglish ? "Smart Finance & AI Receipts" : "Sổ thu chi & Hóa đơn AI"}
        </span>
      </span>
    </span>
  );
}
