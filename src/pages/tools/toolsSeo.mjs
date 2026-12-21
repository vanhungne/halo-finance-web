import { TOOLS_ORIGIN, localizeTool } from './toolsCatalog.mjs';

export function toolsMetadata(tool, lang = 'vi') {
  const isEn = typeof lang === 'string' && lang.trim().toLowerCase().startsWith('en');
  const localized = tool ? (isEn ? localizeTool(tool, 'en') : tool) : null;
  const path = localized?.path ?? '/tools/not-found/';
  const title = localized?.seoTitle ?? (isEn ? 'Tool not found' : 'Không tìm thấy công cụ');
  const description = localized?.description ?? (isEn
    ? 'This tool does not exist. Choose a utility from the Tools menu or return to the homepage.'
    : 'Công cụ này không tồn tại. Chọn tiện ích trong menu Công cụ hoặc về trang chủ.');
  const url = TOOLS_ORIGIN + path, index = !!localized?.enabled;
  return { title: title + ' | Trợ Lý Tài Chính', description, url, index, schema: [
    index ? { '@context': 'https://schema.org', '@type': 'WebApplication', name: localized.title, description, url, applicationCategory: 'FinanceApplication', operatingSystem: 'Web browser', inLanguage: isEn ? 'en' : 'vi', offers: { '@type': 'Offer', price: '0', priceCurrency: 'VND' } } : null,
  ].filter(Boolean) };
}
