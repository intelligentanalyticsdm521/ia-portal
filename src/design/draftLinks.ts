/**
 * design/draftLinks.ts - the Studio's preview menu draws a link to a page that is only a draft AS a draft (Codex 9 Dec 2026
 * r3: the preview's menu listed a draft like any live link). Only the preview's HTML is changed, after it is compiled: the
 * compiler (and so every published page) is untouched. PURE.
 */
const STYLE = '<style data-ds-draft-links>.ds-nav a[data-draft]{outline:1px dashed currentColor;outline-offset:2px;border-radius:3px;opacity:.75}.ds-nav a[data-draft]::after{content:"Draft";font-size:.7em;font-weight:700;margin-left:.4em;text-transform:uppercase;letter-spacing:.04em}</style>';

/** The preview html with each menu link whose address is in `paths` marked data-draft, and the style that draws it. */
export function markDraftLinks(html: string, paths: readonly string[]): string {
  if (!html || !paths.length) return html;
  const want = new Set(paths.map((p) => (p.endsWith("/") ? p : `${p}/`)));
  let hit = false;
  const out = html.replace(/<nav\b[^>]*\bds-nav\b[^>]*>[\s\S]*?<\/nav>/g, (nav) => nav.replace(/<a href="([^"]*)"/g, (m, href: string) => {
    const h = href.replace(/&amp;/g, "&").split(/[?#]/)[0];
    if (!want.has(h.endsWith("/") ? h : `${h}/`) || h === "/") return m;
    hit = true;
    return `<a href="${href}" data-draft="true" title="Draft: not in your live menu until the page is published"`;
  }));
  return hit ? out.replace("</head>", () => `${STYLE}</head>`) : out;
}
