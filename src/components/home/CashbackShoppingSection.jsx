import { ArrowUpRight, Scale, TrendingDown, Wallet } from "lucide-react";
import { useLanguage } from "../../contexts/LanguageContext.jsx";

const CASHBACK_SHOPPING_URL = "https://trolymuasam.vn/";

const HIGHLIGHTS = {
  vi: [
    [
      TrendingDown,
      "Theo dõi lịch sử giá",
      "Xem biến động giá sản phẩm theo thời gian để nhận biết mức giảm thực tế trước khi đặt mua.",
    ],
    [
      Scale,
      "Đối chiếu ưu đãi đa sàn",
      "So sánh nhanh mức giá niêm yết và khuyến mãi hiện có từ nhiều gian hàng trực tuyến trên cùng một trang.",
    ],
    [
      Wallet,
      "Hoàn tiền minh bạch theo đơn",
      "Ghi nhận rõ mức hoàn tiền cho từng đơn hàng hợp lệ, giúp tối ưu ngân sách mua sắm hằng tháng.",
    ],
  ],
  en: [
    [
      TrendingDown,
      "Price history tracking",
      "Review how a product's price changes over time to verify genuine discounts before placing an order.",
    ],
    [
      Scale,
      "Cross-marketplace comparison",
      "Compare listed prices and active promotions across online storefronts in a single view.",
    ],
    [
      Wallet,
      "Transparent order cashback",
      "See clear cashback amounts on eligible orders to keep your monthly shopping budget efficient.",
    ],
  ],
};

export default function CashbackShoppingSection() {
  const { isEnglish } = useLanguage();
  const items = isEnglish ? HIGHLIGHTS.en : HIGHLIGHTS.vi;

  return (
    <section
      id="cashback-shopping"
      aria-labelledby="cashback-shopping-title"
      className="relative bg-white text-slate-900 border-t border-slate-200/80"
    >
      <div className="mx-auto max-w-[1360px] px-4 sm:px-8 lg:px-12">
        {/* Editorial Header + Action Row (Matches CoreSolutionsShowcase & SecurityCompliance) */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-8 sm:mb-10">
          <div className="max-w-2xl">
            <span className="block mb-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0065C9]">
              {isEnglish
                ? "ECOSYSTEM UTILITY • TROLYMUASAM.VN"
                : "TIỆN ÍCH CÙNG HỆ SINH THÁI • TROLYMUASAM.VN"}
            </span>
            <h2
              id="cashback-shopping-title"
              className="title-3d text-3xl sm:text-4xl lg:text-[2.65rem] font-black tracking-tight text-slate-950"
            >
              {isEnglish
                ? "Cashback shopping for everyday orders"
                : "Mua sắm hoàn tiền trực tuyến"}
            </h2>
            <p className="mt-3 text-base sm:text-lg text-slate-600 leading-relaxed">
              {isEnglish
                ? "Check price history, compare marketplace offers and receive cashback on eligible online orders through our companion web platform."
                : "Tra cứu biến động giá, đối chiếu ưu đãi trên các sàn thương mại điện tử và nhận tiền hoàn cho đơn hàng hợp lệ tại nền tảng web liên kết."}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-2 shrink-0">
            <a
              href={CASHBACK_SHOPPING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center justify-center gap-2 rounded-[10px] bg-[#0A1F44] hover:bg-[#0065C9] px-5 py-3 text-sm font-medium text-white transition-colors duration-200 whitespace-nowrap"
            >
              <span>
                {isEnglish
                  ? "Open Cashback Shopping"
                  : "Mở trang Mua sắm hoàn tiền"}
              </span>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
            <span className="text-xs text-slate-500">
              {isEnglish
                ? "Free web utility at trolymuasam.vn"
                : "Tiện ích web miễn phí tại trolymuasam.vn"}
            </span>
          </div>
        </div>

        {/* Connected 1px Architectural Grid Frame (Matches RealAppFeatureGrid & SecurityCompliance) */}
        <ul
          className="grid grid-cols-1 md:grid-cols-3 gap-px p-px list-none border border-slate-200 bg-slate-200 shadow-[0_4px_24px_-4px_rgba(15,23,42,0.04)]"
          aria-labelledby="cashback-shopping-title"
        >
          {items.map((item) => {
            const [Icon, title, description] = item;
            return (
              <li
                key={title}
                className="relative flex flex-col justify-start gap-2.5 bg-white p-6 transition-all duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] hover:z-10 hover:-translate-y-1 hover:shadow-[0_14px_28px_-4px_rgba(15,23,42,0.12),0_4px_10px_-2px_rgba(15,23,42,0.05)]"
              >
                <div className="flex items-center gap-3">
                  <Icon
                    size={20}
                    strokeWidth={2}
                    className="shrink-0 text-slate-900"
                    aria-hidden="true"
                  />
                  <h3 className="!text-[16.5px] !font-bold !leading-[1.4] tracking-[-0.015em] text-slate-900 m-0">
                    {title}
                  </h3>
                </div>
                <p className="!text-[14px] !leading-[1.6] text-[#475467] m-0">
                  {description}
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
