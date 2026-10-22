/**
 * design/html.ts — escaping, safe links, the rich-text allow-list and the
 * content hash. Imports nothing, so every widget file can use it.
 */

/** HTML-escape a value for a text node or a double-quoted attribute. */
export function esc(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** A link the published page may carry. javascript:, data: and vbscript: are refused. */
export function safeHref(raw: unknown): string {
  const s = String(raw ?? "").trim();
  if (!s) return "#";
  const lower = s.replace(/[\s\u0000-\u001f]+/g, "").toLowerCase();
  if (/^(javascript|data|vbscript):/.test(lower)) return "#";
  return s;
}

/** A picture address: http(s), root-relative, relative or a data:image. */
export function safeSrc(raw: unknown): string {
  const s = String(raw ?? "").trim();
  if (/^data:image\/(png|jpe?g|gif|webp|avif|svg\+xml);/i.test(s)) return s;
  const lower = s.toLowerCase();
  if (/^(javascript|data|vbscript):/.test(lower)) return "";
  return s;
}

const RICH_TAGS = new Set([
  "p", "br", "strong", "b", "em", "i", "u", "s", "a", "ul", "ol", "li",
  "h2", "h3", "h4", "h5", "h6", "blockquote", "code", "span", "sup", "sub", "small", "mark",
]);
const VOID = new Set(["br"]);

/**
 * Rich text keeps a small set of tags and, on <a>, only href/target/rel.
 * Everything else is dropped as markup (its text stays). Deterministic and
 * DOM-free, so the server and the preview clean it the same way.
 */
export function sanitizeRich(raw: unknown): string {
  const s = String(raw ?? "");
  // Drop whole blocks whose content is code, not text.
  const noBlocks = s.replace(/<(script|style|iframe|object|embed|template|noscript)\b[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");
  return noBlocks.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g, (whole, tagRaw: string, attrs: string) => {
    const tag = tagRaw.toLowerCase();
    if (!RICH_TAGS.has(tag)) return "";
    const closing = whole.startsWith("</");
    if (closing) return VOID.has(tag) ? "" : `</${tag}>`;
    if (tag !== "a") return `<${tag}>`;
    const href = /\bhref\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attrs);
    const target = /\btarget\s*=\s*("_blank"|'_blank'|_blank)/i.test(attrs);
    const h = href ? safeHref(href[2] ?? href[3] ?? href[4] ?? "") : "#";
    return `<a href="${esc(h)}"${target ? ' target="_blank" rel="noopener"' : ""}>`;
  });
}

/** Plain text of some HTML (for word counts, alt text and voice checks). */
export function textOf(html: unknown): string {
  return String(html ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
}

/** FNV-1a, 32 bit, as 8 hex digits. Same bytes in the browser and in node. */
export function hash8(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

/** UTF-8 byte length without TextEncoder differences. */
export function byteLength(s: string): number {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff) { n += 4; i++; }
    else n += 3;
  }
  return n;
}

/** Attribute list from pairs; falsy values are left out, `true` is a bare attribute. */
export function attrs(pairs: [string, string | number | boolean | null | undefined][]): string {
  let out = "";
  for (const [k, v] of pairs) {
    if (v === undefined || v === null || v === false || v === "") continue;
    out += v === true ? ` ${k}` : ` ${k}="${esc(v)}"`;
  }
  return out;
}

/** Minify CSS we wrote ourselves (no comments, collapsed whitespace). */
export function minCss(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([{};:,>])\s*/g, "$1")
    .replace(/;}/g, "}")
    .trim();
}

/** Minify JS we wrote ourselves: comment lines and indentation only (safe). */
export function minJs(js: string): string {
  return js.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("//")).join("\n");
}
