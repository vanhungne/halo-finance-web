import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ArrowLeftRight, ChartNoAxesCombined, Coins, Landmark } from 'lucide-react';
import Header from '../../components/header/headerComp';
import Footer from '../../components/footer/Footer';
import { useLanguage } from '../../contexts/LanguageContext';
import { CONTENT_DATE, findTool, localizeTool } from './toolsCatalog.mjs';
import ToolsWidget from './ToolsWidgets';
import { ToolIcon } from './ToolsVisual.jsx';
import { trackTool } from './toolsAnalytics.mjs';
import { toolsMetadata } from './toolsSeo.mjs';
import { dayText } from './toolsMath.mjs';
import '../../styles/landingTheme.css';
import './tools.css';

const client = new QueryClient();
const icons = { exchange: ArrowLeftRight, chart: ChartNoAxesCombined, coins: Coins, bank: Landmark };

function Metadata({ tool, lang }) {
  useEffect(() => {
    const meta = toolsMetadata(tool, lang);
    document.title = meta.title;
    document.documentElement.lang = lang;
    for (const [selector, attr, value] of [
      ['meta[name="description"]', 'content', meta.description], ['meta[name="robots"]', 'content', meta.index ? 'index,follow' : 'noindex,follow'],
      ['meta[property="og:title"]', 'content', meta.title], ['meta[property="og:description"]', 'content', meta.description], ['meta[property="og:url"]', 'content', meta.url],
      ['link[rel="canonical"]', 'href', meta.url],
    ]) {
      let el = document.querySelector(selector);
      if (!el) { const match = /^(\w+)\[(\w+)="([^"]+)"\]$/.exec(selector); el = document.createElement(match[1]); el.setAttribute(match[2], match[3]); document.head.append(el); }
      el.setAttribute(attr, value);
    }
    document.querySelectorAll('script[type="application/ld+json"]').forEach(el => el.remove());
    const ld = document.createElement('script'); ld.type = 'application/ld+json'; ld.textContent = JSON.stringify(meta.schema); document.head.append(ld);
  }, [tool, lang]);

  useEffect(() => {
    if (tool) trackTool('tool_open', tool.id);
  }, [tool]);

  return null;
}

function ToolCard({ tool }) {
  const { lang, isEnglish } = useLanguage();
  const localized = localizeTool(tool, lang);
  const Icon = icons[localized.icon], titleId = `related-tool-${localized.id}`;
  const content = (
    <>
      <ToolIcon id={localized.id} fallback={Icon} size={22} />
      <div>
        <h2 id={titleId}>{localized.title}</h2>
        <p>{localized.description}</p>
        <span>{localized.enabled ? (isEnglish ? 'Free to use' : 'Dùng miễn phí') : (isEnglish ? 'Coming soon' : 'Chưa mở')}</span>
      </div>
    </>
  );
  return localized.enabled
    ? <Link className="tools-card" to={localized.path} aria-labelledby={titleId}>{content}</Link>
    : <article className="tools-card unavailable">{content}</article>;
}

function ToolDetail({ tool }) {
  const { lang, isEnglish } = useLanguage();
  const localized = localizeTool(tool, lang);
  const illustrated = ['gold-price', 'silver-price', 'currency-converter', 'exchange-rate-history'].includes(localized.id);
  return (
    <>
      <div className={`tools-intro detail${illustrated ? ' tools-intro--illustrated' : ''}`}>
        {illustrated && <div className="tools-intro__visual"><ToolIcon id={localized.id} size={96} /></div>}
        <div><h1>{localized.heading}</h1><p>{localized.description}</p></div>
      </div>
      <section className="tool-widget" aria-label={isEnglish ? `${localized.title} tool` : 'Công cụ ' + localized.title}>
        {localized.id !== 'currency-converter' && <p className="tool-hint">{localized.hint ?? localized.description}</p>}
        {localized.enabled
          ? <ToolsWidget key={tool.id} id={tool.id} />
          : (isEnglish
            ? <p>This utility is not yet open and does not collect account details. You can still <Link to="/tools/bank-bin-lookup/">look up bank codes</Link> or use other utilities.</p>
            : <p>Công cụ này chưa mở và không thu thập thông tin tài khoản. Bạn vẫn có thể <Link to="/tools/bank-bin-lookup/">tra cứu mã ngân hàng</Link> hoặc sử dụng các tiện ích khác.</p>)}
      </section>
      {localized.enabled && (
        <div className="tools-content">
          <section><h2>{isEnglish ? 'How to use' : 'Cách sử dụng'}</h2><ol>{localized.steps.map(step => <li key={step}>{step}</li>)}</ol></section>
          <section><h2>{isEnglish ? 'Methodology and units' : 'Phương pháp và đơn vị'}</h2><p>{localized.method}</p></section>
          <section><h2>{isEnglish ? 'Understanding the results' : 'Hiểu đúng kết quả'}</h2><p>{localized.limit}</p></section>
          <section><h2>{isEnglish ? 'Frequently asked questions' : 'Câu hỏi thường gặp'}</h2>{localized.faqs.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
          <p className="tool-note">
            {isEnglish
              ? <>Content reviewed on {dayText(CONTENT_DATE, 'en')}. Data update timestamps appear alongside the figures above. <a href="/privacy">Privacy Policy</a> · <a href="/terms">Terms of Service</a>.</>
              : <>Nội dung rà soát ngày {dayText(CONTENT_DATE)}. Thời điểm cập nhật được ghi cùng số liệu phía trên. <a href="/privacy">Chính sách bảo mật</a> · <a href="/terms">Điều khoản sử dụng</a>.</>}
          </p>
        </div>
      )}
      {['gold-price', 'silver-price'].includes(localized.id) && <p className="tool-note">Icon: <a href="/tools-assets/CREDITS.txt" target="_blank" rel="noreferrer">Willdabeast · CC BY 3.0</a>.</p>}
      <section className="tools-related">
        <h2>{isEnglish ? 'Related tools' : 'Công cụ liên quan'}</h2>
        <div className="tools-grid">{localized.related.map(findTool).filter(t => t?.enabled).map(t => <ToolCard key={t.id} tool={t} />)}</div>
      </section>
    </>
  );
}

export default function ToolsPage() {
  const { lang, isEnglish } = useLanguage();
  const { pathname } = useLocation();
  const normalizedPath = pathname.replace(/\/{2,}/g, '/');
  const slug = normalizedPath.replace(/^\/tools\/?/, '').replace(/\/$/, ''), tool = findTool(slug);
  useEffect(() => {
    if (!slug && typeof window !== 'undefined') window.location.replace('/');
  }, [slug]);
  if (!slug) return null;
  return (
    <QueryClientProvider client={client}>
      <div className="landing-page tools-surface" onClickCapture={event => {
        const a = event.target.closest?.('a[href]');
        if (!a || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || a.target || a.download) return;
        const url = new URL(a.href);
        if (a.closest('.tools-related')) trackTool('tool_related_click', tool?.id, { to_tool_id: findTool(url.pathname.split('/')[2])?.id });
        if (a.closest('.tools-app-cta')) trackTool('tool_app_cta_click', tool?.id);
        if (url.origin === location.origin && !url.pathname.startsWith('/tools')) { event.preventDefault(); location.assign(url.href); }
      }}>
        <a className="tools-skip" href="#tools-main">{isEnglish ? 'Skip to tool' : 'Đến công cụ'}</a>
        <Header hideAnnouncement />
        <Metadata tool={tool} lang={lang} />
        <main id="tools-main" className="tools-main" lang={lang}>
          {tool
            ? <ToolDetail key={tool.id} tool={tool} />
            : (isEnglish
              ? <section className="tools-intro"><h1>Tool not found</h1><p>No tool exists at this URL. <a href="/">Return to home</a> or choose a utility from the Tools menu.</p></section>
              : <section className="tools-intro"><h1>Không tìm thấy công cụ</h1><p>Đường dẫn này chưa có công cụ. <a href="/">Về trang chủ</a> hoặc chọn tiện ích trong menu Công cụ.</p></section>)}
          <aside className="tools-app-cta">
            <div>
              <h2>{isEnglish ? 'Continue managing your daily finances' : 'Tiếp tục quản lý tài chính hằng ngày'}</h2>
              <p>{isEnglish
                ? 'Track personal spending, split group expenses, and monitor business cash flow in the Trợ Lý Tài Chính app.'
                : 'Ghi chép thu chi cá nhân, chia tiền nhóm và theo dõi dòng tiền kinh doanh trong ứng dụng Trợ Lý Tài Chính.'}</p>
            </div>
            <a href="/#download" className="tool-button">{isEnglish ? 'Explore the app' : 'Tìm hiểu ứng dụng'}</a>
          </aside>
          <aside className="tools-app-cta" style={{ marginTop: '12px' }}>
            <div>
              <h2>{isEnglish ? 'Save extra when shopping on Shopee' : 'Mua sắm Shopee nhận thêm tiền hoàn'}</h2>
              <p>{isEnglish
                ? 'Paste any Shopee product link on Trợ Lý Mua Sắm to keep 100% of your vouchers and withdraw cashback for free via VietQR.'
                : 'Dán link sản phẩm Shopee tại Trợ Lý Mua Sắm để giữ nguyên 100% mã Freeship, Voucher và nhận tiền hoàn rút miễn phí qua VietQR.'}</p>
            </div>
            <a
              href="https://trolymuasam.vn/?utm_source=trolytaichinh&utm_medium=tools_cta"
              target="_blank"
              rel="noopener noreferrer"
              className="tool-button"
            >
              {isEnglish ? 'Open Trợ Lý Mua Sắm ↗' : 'Mở Trợ Lý Mua Sắm ↗'}
            </a>
          </aside>
        </main>
        <Footer />
      </div>
    </QueryClientProvider>
  );
}
