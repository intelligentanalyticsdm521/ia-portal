// lib/draftPreview.ts — the pure half of "every draft previews as it will look,
// and Edit opens its builder" (scope SCOPE_DRAFT_PREVIEW_AND_BUILDER_EDIT
// 2026-10-27). No React, no MSAL, no import.meta, so test/draft-preview.test.mjs
// imports it directly.
//
//   draftKindOf      which preview and which builder a Needs-you row gets
//   draftView        the row's fields under one set of names, whatever the
//                    product called them; a field the server does not send yet
//                    is null and the preview draws without it
//   PREVIEW_DEVICES  the four widths a blog post is drawn at
//   cutCaption       each network's "more" cut-off
//   *PatchBody       what the builders' Save sends, in each route's own names
import { decidePathOk, roleKeyOf, type NeedsSource } from "./team";
import { markdownBlocks, markdownInline, type MdInline } from "./agentKnowledge";

export type DraftKind = "blog" | "social" | "email" | "reply";

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);
function jsonish(v: unknown): unknown {
  if (typeof v !== "string") return v;
  const t = v.trim();
  if (!t.startsWith("{") && !t.startsWith("[")) return v;
  try { return JSON.parse(t); } catch { return v; }
}

/** The kind a role's work is, for a draft that names only its role (the chat's draft card). */
export function draftKindOfRole(roleKey: string | null | undefined): DraftKind | null {
  const r = roleKeyOf(roleKey || "");
  if (r === "arion.blog") return "blog";
  if (r === "arion.social") return "social";
  if (r === "spark.bulk") return "email";
  if (r === "arion.reviews" || r === "oliver.assistant" || r === "oliver.outreach") return "reply";
  return null;
}

/**
 * Which preview a row gets. The row's own content type first (ARION's
 * blog_post / social_post / social_carousel), then the fields only one kind
 * carries (a preview link is a blog post's, per-channel captions a social
 * post's, a campaign route an email's), then the role it came from. Anything
 * else is a reply (a review reply, an inquiry reply, a follow-up).
 */
export function draftKindOf(row: { source?: NeedsSource | string; agent?: string | null; job_key?: string | null; detail?: unknown; decide?: unknown }): DraftKind {
  const d = obj(row.detail);
  const type = str(d.content_type);
  if (type === "blog_post") return "blog";
  if (type === "social_post" || type === "social_carousel") return "social";
  const approvePath = str(obj(obj(row.decide).approve).path) || "";
  if (row.source === "spark" && (approvePath.startsWith("/api/v1/campaign-agent/") || row.agent === "campaign")) return "email";
  if (str(d.preview_path)) return "blog";
  if (d.captions && typeof d.captions === "object") return "social";
  const byRole = draftKindOfRole(row.job_key);
  if (byRole === "email" && row.source !== "spark") return "reply";
  return byRole || "reply";
}

// ── Social ──────────────────────────────────────────────────────────────────

export type SocialChannel = "facebook" | "instagram" | "linkedin" | "x" | "google";
export const MOCKUP_CHANNELS: readonly SocialChannel[] = ["facebook", "instagram", "linkedin"];

export const CHANNEL_NAME: Readonly<Record<string, string>> = Object.freeze({
  facebook: "Facebook", instagram: "Instagram", linkedin: "LinkedIn", x: "X", google: "Google profile", gbp: "Google profile",
});

/** Where each network folds a long caption, and what its "more" link says. */
export const CUT_OFF: Readonly<Record<string, { chars: number; lines?: number; more: string }>> = Object.freeze({
  instagram: { chars: 125, more: "... more" },
  facebook: { chars: 480, lines: 5, more: "See more" },
  linkedin: { chars: 210, more: "...see more" },
});

/** A caption as the network first shows it: cut at its point, on a word, with whether anything was cut. */
export function cutCaption(text: string, channel: string): { shown: string; cut: boolean; more: string | null } {
  const t = String(text || "");
  const rule = CUT_OFF[channel];
  if (!rule) return { shown: t, cut: false, more: null };
  let end = t.length;
  if (rule.lines) {
    let at = -1;
    for (let i = 0; i < rule.lines; i++) { at = t.indexOf("\n", at + 1); if (at < 0) break; }
    if (at >= 0) end = Math.min(end, at);
  }
  if (t.length > rule.chars) end = Math.min(end, rule.chars);
  if (end >= t.length) return { shown: t, cut: false, more: null };
  let shown = t.slice(0, end);
  // Never cut a word in half: back up to the last space when there is one close by.
  if (end === rule.chars && /\S/.test(t[end] || "")) {
    const sp = shown.lastIndexOf(" ");
    if (sp > rule.chars * 0.6) shown = shown.slice(0, sp);
  }
  return { shown: shown.replace(/\s+$/, ""), cut: true, more: rule.more };
}

/** How many hashtags a caption carries. */
export function hashtagCount(text: string | null | undefined): number {
  return (String(text || "").match(/(^|[^\w&])#[\p{L}\p{N}_]+/gu) || []).length;
}

/** A markdown caption as the network shows it: words, with no markdown marks. */
export function plainCaption(md: string | null | undefined): string {
  const s = String(md || "");
  if (!s.trim()) return "";
  return s
    .replace(/\r\n?/g, "\n")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*|__([^_]+)__/g, "$1$2")
    .replace(/(^|\s)\*([^*\s][^*]*)\*/g, "$1$2")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, "$1 $2")
    .replace(/`([^`]+)`/g, "$1")
    .trim();
}

/** True when every channel the draft goes on has its own words (so no one body is "the default"). PURE. */
export function draftHasOwnWords(channels: ReadonlyArray<string> | null | undefined, captions: Record<string, string> | null | undefined): boolean {
  const list = (channels || []).filter(Boolean);
  if (!list.length || !captions) return false;
  return list.every((c) => typeof captions[c] === "string" && captions[c].trim() !== "");
}

/** The channel's own caption, else the post's one body. */
export function captionFor(view: Pick<DraftView, "captions" | "body">, channel: string): string {
  const own = view.captions?.[channel];
  return plainCaption(typeof own === "string" && own.trim() ? own : view.body || "");
}

/**
 * The picture's shape on a channel, as width over height: Instagram's feed is
 * square; Facebook and LinkedIn show the picture's own shape, no wider than
 * the 1.91:1 link shape and no taller than 4:5. Unknown size: the link shape.
 */
export function pictureRatio(channel: string, width?: number | null, height?: number | null): number {
  if (channel === "instagram") return 1;
  if (!width || !height || width <= 0 || height <= 0) return 1.91;
  return Math.min(1.91, Math.max(0.8, width / height));
}

// ── Blog ────────────────────────────────────────────────────────────────────

export interface PreviewDevice { key: "wide" | "desktop" | "tablet" | "phone"; label: string; width: number }
export const PREVIEW_DEVICES: readonly PreviewDevice[] = Object.freeze([
  { key: "wide", label: "Extra wide", width: 1920 },
  { key: "desktop", label: "Desktop", width: 1280 },
  { key: "tablet", label: "Tablet", width: 768 },
  { key: "phone", label: "Phone", width: 390 },
]);

/** How far a page drawn at its true width is shrunk to fit the box (never grown). */
export function deviceScale(boxWidth: number, deviceWidth: number): number {
  if (!boxWidth || !deviceWidth || boxWidth <= 0 || deviceWidth <= 0) return 1;
  return Math.min(1, Math.max(0.1, boxWidth / deviceWidth));
}

export type PreviewAnswer =
  | { kind: "url"; url: string; expiresAt: string | null }
  | { kind: "html"; html: string; words: string | null; code: string | null }
  | { kind: "none"; words: string };

export const PREVIEW_FAILED_WORDS = "The preview couldn't be made just now. Try again in a minute.";

/** What the preview route answered: WordPress's own preview link, or the page's HTML to draw ourselves. */
export function previewAnswer(out: unknown): PreviewAnswer {
  const o = obj(out);
  const d = o.data && typeof o.data === "object" ? obj(o.data) : o;
  const url = str(d.url);
  if (d.ok !== false && url && /^https:\/\//i.test(url)) return { kind: "url", url, expiresAt: str(d.expires_at) };
  const html = str(d.html);
  if (html) return { kind: "html", html, words: str(d.words), code: str(d.code) };
  return { kind: "none", words: str(d.words) || str(o.words) || PREVIEW_FAILED_WORDS };
}

const escHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function inlineHtml(parts: MdInline[]): string {
  return parts.map((p) => {
    if (p.type === "strong") return `<strong>${escHtml(p.text)}</strong>`;
    if (p.type === "em") return `<em>${escHtml(p.text)}</em>`;
    if (p.type === "code") return `<code>${escHtml(p.text)}</code>`;
    if (p.type === "link") return `<a href="${escHtml(p.href)}">${escHtml(p.text)}</a>`;
    return escHtml(p.text);
  }).join("");
}

/** A draft's markdown as HTML (every word escaped; only web links become links). */
export function markdownToHtml(md: string | null | undefined): string {
  return markdownBlocks(md).map((b) => {
    if (b.type === "heading") { const l = Math.min(6, Math.max(2, b.level)); return `<h${l}>${inlineHtml(markdownInline(b.text))}</h${l}>`; }
    if (b.type === "para") return `<p>${inlineHtml(markdownInline(b.text))}</p>`;
    if (b.type === "list") return `<${b.ordered ? "ol" : "ul"}>${b.items.map((i) => `<li>${inlineHtml(markdownInline(i))}</li>`).join("")}</${b.ordered ? "ol" : "ul"}>`;
    if (b.type === "quote") return `<blockquote>${inlineHtml(markdownInline(b.text))}</blockquote>`;
    if (b.type === "code") return `<pre><code>${escHtml(b.text)}</code></pre>`;
    if (b.type === "table") return `<table>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${inlineHtml(markdownInline(c))}</td>`).join("")}</tr>`).join("")}</table>`;
    return "<hr>";
  }).join("\n");
}

const ARTICLE_CSS = "body{margin:0;background:#fff;color:#1f2937;font:18px/1.7 Georgia,'Times New Roman',serif}"
  + "article{max-width:760px;margin:0 auto;padding:40px 24px 64px}"
  + "h1,h2,h3,h4{font-family:system-ui,-apple-system,'Segoe UI',Arial,sans-serif;line-height:1.25;color:#111827}"
  + "h1{font-size:2.2em;margin:.2em 0 .6em}h2{font-size:1.5em;margin:1.4em 0 .5em}h3{font-size:1.2em;margin:1.2em 0 .4em}"
  + "img{max-width:100%;height:auto;border-radius:6px}figure{margin:1.2em 0}.hero{width:100%;aspect-ratio:16/9;object-fit:cover;margin-bottom:24px}"
  + "a{color:#1d4ed8}blockquote{border-left:3px solid #d1d5db;margin:1em 0;padding-left:1em;color:#4b5563;font-style:italic}"
  + "table{border-collapse:collapse}td{border:1px solid #e5e7eb;padding:4px 8px}@media (max-width:600px){body{font-size:16px}article{padding:24px 16px}}";

/**
 * A blog post drawn in a plain article style, for when the website's own
 * preview is not there (the plugin needs an update, or the site isn't
 * WordPress). A whole page already (it has <html>) is drawn as it is.
 */
export function articleDocument(o: { title?: string | null; html: string; imageUrl?: string | null }): string {
  const html = String(o.html || "");
  if (/<html[\s>]/i.test(html)) return html;
  const hero = o.imageUrl && /^(https?:|data:image\/)/i.test(o.imageUrl) ? `<img class="hero" src="${escHtml(o.imageUrl)}" alt="">` : "";
  // An article has one headline (D-IDA-BLOG-PREVIEW-TITLE-TWICE, 12 Dec 2026: a first draft whose markdown opens with
  // its own "# Title" was drawn under the row's title, the same words twice).
  const one = oneHeadline(o.title, html);
  const title = one.title ? `<h1>${one.title}</h1>` : "";
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${ARTICLE_CSS}</style></head><body><article>${hero}${title}${one.html}</article></body></html>`;
}

/** Blank lead-in before an article's first words: white space, comments, empty paragraphs. */
const LEAD_BLANKS = String.raw`(?:\s|<!--[\s\S]*?-->|<(?:p|div)[^>]*>(?:\s|&nbsp;|<br\s*\/?>)*<\/(?:p|div)>)*`;

/** True when an article's HTML opens with an <h1> of its own, before any other words. PURE. */
export function opensWithHeadline(html: string | null | undefined): boolean {
  return new RegExp(String.raw`^${LEAD_BLANKS}<h1[\s>]`, "i").test(String(html || ""));
}

/** A heading's words for comparing: no tags or entities, letters and digits only, lower case. PURE. */
const headingWords = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** A heading's main title: the words before a subtitle mark (":", "|", a spaced or long dash). PURE. */
const mainTitle = (s: string) => s.replace(/<[^>]+>/g, " ").split(/\s*(?::|\||\s[-–—]\s|[–—])\s*/)[0];
/**
 * The same headline: the same words, or one is the other with a subtitle after a subtitle mark ("Topic" and
 * "Topic: What ..."). A longer heading that merely starts with the title's words is a different heading (Gate E). PURE.
 */
const sameHeadline = (heading: string, title: string) => {
  const h = headingWords(heading), t = headingWords(title);
  if (!h || !t) return false;
  return h === t || headingWords(mainTitle(heading)) === t || headingWords(mainTitle(title)) === h;
};

/**
 * The article's one headline (as HTML) and the words under it. The words' own <h1> is the headline and the row's title
 * is not added; an opening <h1>/<h2> with the title's own words (markdown "# " is drawn as <h2>) becomes the headline
 * and leaves the words; otherwise the row's title leads. PURE.
 */
export function oneHeadline(title: string | null | undefined, html: string): { title: string; html: string } {
  if (opensWithHeadline(html)) return { title: "", html };
  const m = new RegExp(String.raw`^${LEAD_BLANKS}<(h[12])[^>]*>([\s\S]*?)<\/\1>`, "i").exec(html);
  const t = String(title || "").trim();
  if (m && t && sameHeadline(m[2], t)) return { title: m[2].trim(), html: html.slice(m[0].length).replace(/^\s+/, "") };
  return { title: t ? escHtml(t) : "", html };
}

const EMPTY_BITS = "(?:\\s|&nbsp;|<br\\s*/?>)*";

/**
 * An article's HTML without the blocks that show nothing: an empty list item, a list with no items, an empty paragraph, and a
 * heading with nothing under it (the next heading is at its level or higher, or the article ends). Repeated until nothing more
 * goes, because taking an empty list out can leave its heading bare (agent output r4, 9 Dec 2026, Codex r10: a heading, then an
 * empty list). The same rule ARION applies when a draft is saved (arion-api lib/contentAgent/ownerNotes.js). PURE.
 */
export function dropEmptyBlocks(html: string | null | undefined): string {
  let out = String(html ?? "");
  if (!out) return out;
  for (let pass = 0; pass < 6; pass++) {
    const before = out;
    out = out
      .replace(new RegExp(`<li\\b[^>]*>${EMPTY_BITS}</li>`, "gi"), "")
      .replace(new RegExp(`<(ul|ol)\\b[^>]*>${EMPTY_BITS}</\\1>`, "gi"), "")
      .replace(new RegExp(`<(p|blockquote)\\b[^>]*>${EMPTY_BITS}</\\1>`, "gi"), "");
    const parts = out.split(/(<h([1-6])\b[^>]*>[\s\S]*?<\/h\2>)/i);
    const keep: string[] = [];
    for (let i = 0; i < parts.length; i += 3) {
      keep.push(parts[i] ?? "");
      const whole = parts[i + 1];
      if (!whole) continue;
      const level = Number(parts[i + 2]);
      const under = String(parts[i + 3] ?? "").replace(/<!--[\s\S]*?-->/g, "").trim();
      const next = parts[i + 5] ? Number(parts[i + 5]) : null;
      if (!(!under && (next == null || next <= level))) keep.push(whole);
    }
    out = keep.join("").replace(/\n{3,}/g, "\n\n");
    if (out === before) break;
  }
  return out.trim();
}

/** The blog post's body as HTML: its HTML when the row has it, else its markdown made HTML; never an empty block. */
export function blogBodyHtml(view: Pick<DraftView, "bodyHtml" | "body">): string {
  return dropEmptyBlocks(view.bodyHtml || markdownToHtml(view.body));
}

/**
 * The blog body to READ in a preview (never to edit or save: the editor keeps blogBodyHtml). A markdown draft that opens
 * with its own "# " line wrote its own headline, which markdownToHtml draws as <h2> like the site's sections; here it is
 * the article's <h1>, so articleDocument does not draw the row's title (a plan item's topic) above it as a second
 * headline (D-IDA-BLOG-PREVIEW-TITLE-TWICE, production re-click 12 Dec 2026: "How a short weekly look ..." over the
 * draft's own "Weekly Invoice Checks, Steady Cash"). PURE.
 */
export function blogReadHtml(view: Pick<DraftView, "bodyHtml" | "body">): string {
  const html = blogBodyHtml(view);
  // A heading line: up to three spaces of indent (four is code), after any blank lines (Codex 12 Dec 2026).
  if (view.bodyHtml || !/^(?:[ \t]*\r?\n)*[ ]{0,3}#[ \t]+\S/.test(String(view.body ?? ""))) return html;
  return html.replace(/^<h2>([\s\S]*?)<\/h2>/, "<h1>$1</h1>");
}

// ── Email ───────────────────────────────────────────────────────────────────

/** An email body as a whole document, so the inbox views can treat it as one (a fragment gets a plain shell). */
export function emailDocument(bodyHtml: string | null | undefined): string {
  const s = String(bodyHtml || "");
  if (/<html[\s>]/i.test(s)) return s;
  const looksHtml = /<[a-z][^>]*>/i.test(s);
  const inner = looksHtml ? s : s.split(/\n{2,}/).map((p) => `<p>${escHtml(p).replace(/\n/g, "<br>")}</p>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style></style></head><body style="margin:0;background:#f3f4f6"><div style="max-width:600px;margin:0 auto;background:#fff;padding:24px;font:16px/1.6 Arial,sans-serif;color:#1f2937">${inner}</div></body></html>`;
}

/** A plain-text copy of an email body. */
export function htmlToPlain(html: string | null | undefined): string {
  return String(html || "")
    .replace(/<(script|style|head)\b[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|h[1-6]|li|tr)>/gi, "\n").replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&")
    .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

// ── One view of the row ─────────────────────────────────────────────────────

export interface DraftView {
  id: string;
  title: string | null;
  /** The words as the draft keeps them (markdown for ARION, HTML or text for SPARK). */
  body: string | null;
  bodyHtml: string | null;
  metaDescription: string | null;
  captions: Record<string, string> | null;
  channels: string[];
  imageUrl: string | null;
  imageWidth: number | null;
  imageHeight: number | null;
  /** A reel's playable MP4, a carousel's slides in order, and the words of a reel's screens (20 Nov 2026). */
  slideUrls?: string[];
  /** The other files one infographic render made (its reel, its story, a carousel's PDF), each a link. */
  extras?: { name: string; label: string; url: string }[];
  reelScreens?: string[];
  businessName: string | null;
  logoUrl: string | null;
  previewPath: string | null;
  subject: string | null;
  preheader: string | null;
  fromName: string | null;
  documentJson: unknown;
  editPath: string | null;
  /** A reel's MP4 (Ask IDA's chat previews, 20 Nov 2026: Social Hub's signed address); drawn in place of the picture. */
  videoUrl?: string | null;
  /** A carousel's slides (Ask IDA's chat previews): drawn as a swipeable row in place of the picture. */
  slides?: CarouselSlide[] | null;
}

/** One carousel slide: its heading and its words (arion-api carouselRenderer.planSlides). */
export interface CarouselSlide { heading: string; body: string }

/**
 * A carousel's slides from its words, as ARION lays them out for the picture (arion-api
 * lib/contentAgent/carouselRenderer.js planSlides): from the first "## " heading on, each H2 section is a
 * slide; with none, the title and the words. At most 10. PURE.
 */
export function carouselSlides(body: string | null | undefined, title?: string | null): CarouselSlide[] {
  const md = String(body || "").split(String.fromCharCode(13)).join("");
  const first = md.search(/^##\s+/m);
  const plain = (t: string) => t.replace(/\*\*|__|`/g, "").replace(/^\s*[-*]\s+/gm, "").replace(/\s+/g, " ").trim();
  if (first !== -1) {
    return md.slice(first).split(/^##\s+/m).filter((x) => x.trim()).slice(0, 10).map((sec) => {
      const [h, ...rest] = sec.split("\n");
      return { heading: plain(h).slice(0, 120), body: plain(rest.join(" ")).slice(0, 300) };
    });
  }
  return [{ heading: plain(String(title || "")).slice(0, 120), body: "" }, { heading: "", body: plain(md).slice(0, 300) }].filter((x) => x.heading || x.body);
}

function strList(v: unknown): string[] {
  const x = jsonish(v);
  if (Array.isArray(x)) return x.map((s) => (typeof s === "string" ? s.trim().toLowerCase() : "")).filter(Boolean);
  if (typeof x === "string") return x.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return [];
}

function captionsOf(v: unknown): Record<string, string> | null {
  const c = obj(jsonish(v));
  const out: Record<string, string> = {};
  for (const [k, val] of Object.entries(c)) if (typeof val === "string" && val.trim()) out[k.toLowerCase()] = val;
  return Object.keys(out).length ? out : null;
}

/** A media address the card may load: https, or a path on this site. */
function mediaUrl(v: unknown): string | null {
  const u = typeof v === "string" ? v.trim() : "";
  return /^https:\/\//i.test(u) || /^\/(?!\/)/.test(u) ? u : null;
}

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null);

/** Every field the previews and builders read, from wherever the row keeps it. */
export function draftView(row: { id?: string | number; detail?: unknown; plan?: unknown }): DraftView {
  const d = obj(row.detail);
  const plan = obj(row.plan ?? d.plan);
  const pick = (...keys: string[]): unknown => {
    for (const src of [d, plan, obj(row)]) for (const k of keys) if (src[k] !== undefined && src[k] !== null && src[k] !== "") return src[k];
    return null;
  };
  const image = pick("featured_image_url", "featured_image", "image_url", "asset_url");
  const imageObj = obj(image);
  const imageUrl = typeof image === "string" ? image : str(imageObj.url) || str(imageObj.src) || str(imageObj.uri);
  const captions = captionsOf(d.captions);
  const channels = strList(pick("channels", "channels_json"));
  const previewPath = str(d.preview_path);
  const editPath = str(d.edit_path);
  return {
    id: String(row.id ?? ""),
    title: str(d.title) || str(d.subject),
    body: str(d.body),
    bodyHtml: str(d.body_html),
    metaDescription: str(d.meta_description),
    captions,
    channels: channels.length ? channels : captions ? Object.keys(captions) : [],
    imageUrl: imageUrl && /^(https?:|data:image\/|\/)/i.test(imageUrl) ? imageUrl : null,
    imageWidth: num(imageObj.width) ?? num(d.featured_image_width),
    imageHeight: num(imageObj.height) ?? num(d.featured_image_height),
    videoUrl: mediaUrl(d.video_url),
    slideUrls: Array.isArray(d.slide_urls) ? d.slide_urls.map(mediaUrl).filter((u): u is string => !!u) : [],
    extras: Array.isArray(d.extras) ? d.extras.map((x) => { const o = obj(x); const url = mediaUrl(o.url); return url && str(o.label) ? { name: str(o.name), label: str(o.label), url } : null; }).filter((x): x is { name: string; label: string; url: string } => !!x) : [],
    reelScreens: Array.isArray(d.reel_screens) ? d.reel_screens.filter((x): x is string => typeof x === "string" && !!x.trim()) : [],
    businessName: str(d.business_name),
    logoUrl: str(d.logo_url) || str(d.business_logo_url),
    // Only a path on the product's own address is ever called.
    previewPath: previewPath && decidePathOk("arion", previewPath) ? previewPath : null,
    subject: str(d.subject),
    preheader: str(d.preheader),
    fromName: str(d.from_name),
    documentJson: d.document_json ?? null,
    editPath: editPath && decidePathOk("spark", editPath) ? editPath : null,
  };
}

/** The channels a social post gets a mockup for: the ones it goes to, else the three main ones. */
export function mockupChannels(view: Pick<DraftView, "channels">): string[] {
  const list = view.channels.map((c) => (c === "gbp" ? "google" : c)).filter((c, i, a) => a.indexOf(c) === i);
  return list.length ? list : [...MOCKUP_CHANNELS];
}

// ── What each builder's Save sends ──────────────────────────────────────────

/** ARION's owner edit (no approval): PATCH /arion/content-agent/output/:id. */
export function arionEditPath(id: string | number): string {
  return `/arion/content-agent/output/${encodeURIComponent(String(id))}`;
}

/** The social composer's Save: the one body, and each channel's own caption where it differs. */
export function socialPatchBody(o: { body: string; perPlatform: Partial<Record<string, string>>; channels: string[] }): { body_markdown: string; captions: Record<string, string> } {
  const captions: Record<string, string> = {};
  for (const ch of o.channels) {
    const v = (o.perPlatform[ch] || "").trim();
    captions[ch] = v || o.body;
  }
  return { body_markdown: o.body, captions };
}

/** The post editor's Save. */
export function blogPatchBody(o: { title: string; bodyHtml: string; metaDescription: string }): { title: string; body_html: string; meta_description: string } {
  return { title: o.title.trim(), body_html: o.bodyHtml, meta_description: o.metaDescription.trim() };
}

/** Email Studio's "Save the draft": LUMEN's PATCH {edit_path}. */
export function emailPatchBody(f: { subject: string; preheader: string; html: string; text: string; document_json: unknown }): Record<string, unknown> {
  return { subject_line: f.subject.trim(), preheader: f.preheader.trim(), body_html: f.html, body_text: f.text, document_json: f.document_json };
}

/** The SPARK campaign a Campaigns address asks to open (?campaign=<id>, with or without &open=1). */
export function campaignToOpen(params: { get(name: string): string | null }): number | null {
  const raw = params.get("campaign");
  if (!raw || !/^\d+$/.test(raw.trim())) return null;
  const n = Number(raw);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

/** A chat draft gets the preview when it carries the product's id and its role's work has a builder. */
export function chatPreviewKind(draft: { refs?: string[] | null; role_key?: string | null } | null | undefined): DraftKind | null {
  if (!draft?.refs?.length) return null;
  const k = draftKindOfRole(draft.role_key);
  return k && k !== "reply" ? k : null;
}

// ── The Needs you editor: "When it goes out" and "Tell ARION what to change" ──
// (Brandon's approved mockup, 31 Oct 2026, SCOPE_ARION_EDITOR_TELL_AGENT_AND_DATE_2026-10-31.)

export const TELL_WORDS = Object.freeze({
  whenTitle: "When it goes out",
  tellTitle: "Tell ARION what to change",
  rewrite: "Rewrite this post",
  keep: "Keep this post, write a new one for this slot",
  line: "ARION writes it again with your note. It comes back here for your approval.",
  placeholder: "For example: I don't like this fact. Use a different one.",
  sameChannels: "Same channels.",
  noNote: "Tell ARION what to change first.",
  keepNeedsDate: "Pick a new date for this post in When it goes out first. The new post takes its old slot.",
  working: "Sending your note to ARION…",
  rewritingNow: "ARION is writing it again with your note (up to a minute)…",
  closeToSee: "Close this window to see Needs you again.",
});

/** "Rewrite this post": POST /arion/content-plan/output/:id/rewrite { note, planned_at? }. */
export function arionRewritePath(outputId: string | number): string {
  return `/arion/content-plan/output/${encodeURIComponent(String(outputId))}/rewrite`;
}

/** "Keep this post, write a new one for this slot": POST /arion/content-plan/output/:id/keep-and-write { note, planned_at }. */
export function arionKeepPath(outputId: string | number): string {
  return `/arion/content-plan/output/${encodeURIComponent(String(outputId))}/keep-and-write`;
}

/** "When it goes out" on a planned post: PATCH /arion/content-plan/:itemId { planned_at }. */
export function arionPlanItemPath(itemId: string): string {
  return `/arion/content-plan/${encodeURIComponent(itemId)}`;
}

/**
 * What "When it goes out" is for this row: a planned post moves its plan row
 * (its time is on the business's clock); an unplanned social post sets the
 * time Approve and schedule uses; anything else has no box (null). PURE.
 */
export type WhenBox =
  | { mode: "planned"; itemId: string; plannedAt: string; timeZone: string | null }
  | { mode: "schedule" };
export function whenBoxOf(row: unknown, kind: DraftKind): WhenBox | null {
  const r = obj(row);
  const plan = obj(r.plan);
  const itemId = str(plan.item_id);
  const plannedAt = str(plan.planned_at);
  if (itemId && plannedAt) return { mode: "planned", itemId, plannedAt, timeZone: str(plan.time_zone) };
  const approve = obj(obj(r.decide).approve);
  if (kind === "social" && approve.when === "schedule") return { mode: "schedule" };
  return null;
}

/** Whether the row can be told what to change: an ARION draft still waiting for the owner. PURE. */
export function canTellArion(row: unknown, kind: DraftKind): boolean {
  const r = obj(row);
  if ((str(r.source) || str(r.product)) !== "arion") return false;
  if (kind !== "blog" && kind !== "social") return false;
  return r.status === "proposed" && !!obj(r.decide).approve;
}

/** "Keep this post, write a new one for this slot" needs a slot: only a planned post has one. PURE. */
export function canKeepAndWrite(box: WhenBox | null): boolean {
  return box?.mode === "planned";
}

/** Two picker values ("YYYY-MM-DDTHH:mm") name the same minute. PURE. */
export function samePickerTime(a: string | null | undefined, b: string | null | undefined): boolean {
  return (a || "").slice(0, 16) === (b || "").slice(0, 16);
}

/** The line beside the date once it is changed: "Was Thu, Nov 26, 5:00 PM. Same channels." (null when unchanged). PURE. */
export function wasLine(oldWords: string | null, changed: boolean): string | null {
  if (!changed || !oldWords) return null;
  return `Was ${oldWords}. ${TELL_WORDS.sameChannels}`;
}

/** The body the two buttons send: the note, and the new date when the post moved. PURE. */
export function tellBody(note: string, movedTo: string | null): { note: string; planned_at?: string } {
  return movedTo ? { note: note.trim(), planned_at: movedTo } : { note: note.trim() };
}

/** The sentence ARION answered with (either envelope), else the fallback. PURE. */
export function answerWords(out: unknown, fallback: string): string {
  const o = obj(out);
  return str(obj(o.data).words) || str(o.words) || fallback;
}

// ── What the check on a saved edit found (9 Dec 2026, Codex r8 edit-clears-hold) ──────────────────────────────

/** What the server's check on the words as saved found: `held` still held, `words` why (the exact words), `cleared` the hold went. */
export interface Recheck { held: boolean; cleared: boolean; words: string | null }

/**
 * The re-check an edit's answer carries: LUMEN answers { data: row, recheck } and ARION { data: { ..., recheck } } (or the
 * envelope already taken off). null when the product said nothing (the draft was not held, or an older server). PURE.
 */
export function recheckOf(out: unknown): Recheck | null {
  const o = obj(out);
  const r = obj(o.recheck && typeof o.recheck === "object" ? o.recheck : obj(o.data).recheck);
  if (!Object.keys(r).length || typeof r.held !== "boolean") return null;
  return { held: r.held, cleared: r.cleared === true || (!r.held && r.cleared !== false), words: str(r.words) || null };
}

/**
 * The sentence the editor says after a save of a HELD draft: the hold went, or it is still held and names the words. Null when
 * the draft was not held. PURE.
 */
export function recheckSaid(r: Recheck | null, wasHeld: boolean): { ok: boolean; words: string } | null {
  if (!wasHeld) return null;
  if (!r) return { ok: true, words: "Saved. IDA checks the words again when you press Approve." };
  if (!r.held) return { ok: true, words: "Hold cleared. Saved, and IDA checked the words again: nothing trips the rules now, so the hold is gone. You can approve it." };
  return { ok: false, words: `Still held: ${r.words || "Something in it still trips one of your rules."} (Saved. IDA checked the words again.)` };
}

/**
 * What would clear a hold that is about a statement the business cannot back (a named university or agency, research, or its
 * own practice, with no source): say what to do for each place, since the editor shows no source (agent output r3, 9 Dec
 * 2026: "held on an NDSU Extension statement" with nothing saying how to clear it). Null for any other hold. PURE.
 */
export function clearsWords(words: string | null | undefined): string | null {
  const t = str(words) || "";
  if (!/cannot back|no source given/i.test(t)) return null;
  return "To clear each one: remove the claim, or name your source by adding it under Proof you allow in Your business. Then save: IDA checks them again.";
}

/**
 * The words a hold names, quoted ("The words: \"...\"" on a campaign, 'In the post, "..."' on a blog or social draft), so the
 * editor can point at them. PURE.
 */
export function heldQuotes(words: string | null | undefined): string[] {
  const t = str(words) || "";
  const out: string[] = [];
  for (const m of t.matchAll(/(?:The words:|In [^"“'‘,]{2,40},)\s*["“'‘](.+?)["”'’](?=[:.\s]|$)/g)) {
    const q = m[1].trim();
    if (q && !out.includes(q)) out.push(q);
  }
  return out;
}
