// HTML is supplied only by the protected policy preview, never an editor draft.
export function adminBlogPreviewDocument(html, tokens = {}) {
  const css = Object.entries(tokens).map(([name, value]) => `--admin-${name}:${value};`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'"><meta name="referrer" content="no-referrer"><style>:root{${css}}body{background:var(--admin-surface);color:var(--admin-text);font-family:var(--admin-font-sans);font-size:var(--admin-text-body);line-height:1.6;padding:var(--admin-space-3);overflow-wrap:anywhere}img{display:none}a{pointer-events:none}pre{white-space:pre-wrap}</style></head><body>${html}</body></html>`;
}

export async function collectAdminBlogSource(blogId, version, field, length, fetchPage, signal) {
  if (!/^[1-9]\d*$/.test(version) || !["html", "json"].includes(field) || !Number.isSafeInteger(length)
      || length < 0 || length > (field === "html" ? 250000 : 1000000)) throw new Error("Content requires review before editing.");
  const chunks = []; let offset = 0;
  do {
    const page = await fetchPage(blogId, { Field: field, Offset: offset, Limit: 10000, ExpectedVersion: version }, { signal });
    if (page.blogId !== blogId || page.version !== version || page.field !== field || page.offset !== offset || page.contentLength !== length
        || typeof page.content !== "string" || [...page.content].length !== Math.min(10000, length - offset)) throw new Error("Content changed or the source page is incomplete.");
    chunks.push(page.content); offset += [...page.content].length;
    if (page.nextOffset !== (offset < length ? offset : null)) throw new Error("Invalid source continuation.");
  } while (offset < length);
  return chunks.join("");
}

const VISUAL_TAGS = new Set(["p", "br", "strong", "b", "em", "i", "u", "s", "ol", "ul", "li", "h1", "h2", "h3", "h4", "blockquote", "pre", "code", "a", "img", "hr"]);
/** Whether the visual editor can hold a stored post without dropping anything from it. If not, only its source may be edited. */
export function canEditVisually(html, json) {
  const tags = [...String(html ?? "").matchAll(/<\s*\/?\s*([a-z][a-z0-9]*)/gi)].map((match) => match[1].toLowerCase());
  if (tags.some((tag) => !VISUAL_TAGS.has(tag)) || /<[^>]*\s(?:style|align|colspan|rowspan)\s*=/i.test(html ?? "")) return false;
  const source = typeof json === "string" ? json : JSON.stringify(json ?? {});
  return !/"type"\s*:\s*"(?!doc"|paragraph"|text"|heading"|bulletList"|orderedList"|listItem"|blockquote"|codeBlock"|hardBreak"|horizontalRule"|image"|bold"|italic"|underline"|strike"|code"|link")/.test(source)
    && !/"textAlign"\s*:\s*"(?!left")/.test(source);
}
