/**
 * design/email/compileEmail.ts — THE email compiler (Email Studio, 22 Oct 2026).
 *
 * Same document as every other mode (schema.ts: sections → columns →
 * widgets, content apart from look, a theme reference), compiled for INBOXES:
 *
 *   · tables for layout (Outlook draws email with Word: no flex, no grid);
 *   · every style inline, and only the declarations a widget uses; the one
 *     <style> block holds only what cannot be inline (phones stacking columns,
 *     dark mode) and is left out when neither is needed;
 *   · 600px wide, centered, with the Outlook-only fixed-width table inside a
 *     conditional comment (the only way Word gets a max width);
 *   · absolute picture addresses (a library picture's permanent address);
 *   · no web fonts unless the author switches them on: safe font stacks
 *     chosen to match the Brand kit's fonts (serif or sans);
 *   · a plain-text part generated from the same document;
 *   · the footer's unsubscribe link and every merge tag ({{first name|there}})
 *     left in place for LUMEN's send path to fill per recipient;
 *   · dark-mode safe: color-scheme declared, pure black never used, and the
 *     theme's other scheme applied by Apple Mail / iOS / Outlook.com when the
 *     reader is in dark mode.
 *
 * It is the LIGHTEST output of all modes: no wrappers beyond the two tables
 * every client needs, no classes but the four dark/phone hooks, no script.
 *
 * PURE and deterministic (no Date, no random), like compile.ts. The builder
 * preview runs it with `annotate: true` (data-ds-id only).
 */
import { NEUTRAL_BRAND_KIT, type BrandKit } from "../../lib/brandKit";
import { byteLength, esc, minCss, safeHref, safeSrc, sanitizeRich, textOf } from "../html";
import type { Column, DesignDoc, ImageValue, LinkValue, Section, StyleProps, WidgetNode } from "../schema";
import { colorResolver } from "../canvas";
import { otherScheme, paletteFor, PRESET_SHAPE } from "../themes";
import { inkOn } from "../tokens";
import { asImage } from "../images";
import { emailFontFor } from "../fonts";
import { linkOf, videoSelfHosted, youTubeId } from "../widgets/basic";
import { WIDGETS } from "../widgets";
import { MODES } from "../modes";
import { UNSUBSCRIBE_TOKEN } from "./widgets";
import { customFieldEmailText } from "../widgets/offered";
import { emailGlyph } from "../widgets/ported";
import { iconName } from "../icons";

export const EMAIL_WIDTH = 600;
export const EMAIL_PAD_X = 32;
export const EMAIL_PAD_Y = 24;
const GAP = 16;
/** The content width inside a section's padding. */
export const EMAIL_INNER = EMAIL_WIDTH - 2 * EMAIL_PAD_X;

export interface EmailCompileOptions {
  kit?: BrandKit;
  /** Builder preview only: data-ds-id on sections, columns and widgets. */
  annotate?: boolean;
  /** Absolute origin for root-relative picture addresses ("https://example.com"). */
  origin?: string;
  /** A picture's permanent address (a library picture's signed address expires). */
  imageUrl?: (img: ImageValue) => string | null | undefined;
  /** The sender's name, for the logo's alt text when the doc has none. */
  businessName?: string;
}

export interface EmailImage {
  id: string;
  src: string;
  alt: string;
  width: number | null;
  height: number | null;
  /** An http(s) address a mailbox can fetch. */
  absolute: boolean;
  /** Embedded as data: (most inboxes block it, and it counts toward the size). */
  dataUri: boolean;
  /** A signed library address that stops working (about an hour). */
  expiring: boolean;
  /** An SVG: Gmail and Outlook do not show them. */
  svg: boolean;
}

export interface EmailLink {
  id: string;
  href: string;
  text: string;
}

export interface EmailNote {
  kind: string;
  id: string;
  detail: string;
}

export interface CompiledEmail {
  html: string;
  text: string;
  subject: string;
  preheader: string;
  htmlBytes: number;
  textBytes: number;
  images: EmailImage[];
  links: EmailLink[];
  /** Visible words in the body (footer left out), for the picture-to-text ratio. */
  textChars: number;
  /** Widgets an inbox cannot show (forms, menus, effects …) that were left out. */
  dropped: { id: string; type: string }[];
  notes: EmailNote[];
  hasFooter: boolean;
  multiColumn: boolean;
  /** Widget types used, in registry order. */
  types: string[];
}

/* ── Fonts: safe stacks that match the Brand kit ─────────────────────────── */

const WEB_SAFE = new Set(["arial", "helvetica", "georgia", "times new roman", "times", "verdana", "tahoma", "trebuchet ms", "courier new", "palatino", "garamond", "lucida sans"]);
const SANS = "Arial, Helvetica, sans-serif";
const SERIF = "Georgia, 'Times New Roman', Times, serif";
const MONO = "'Courier New', Courier, monospace";

/** "serif" | "sans" | "mono" for a Brand kit font, from its own stack in the catalog. */
export function fontKind(kit: BrandKit, which: "heading" | "body"): "serif" | "sans" | "mono" {
  const name = String(kit.fonts?.[which] ?? "");
  const stack = (kit.fonts?.catalog ?? []).find((f) => f.value === name)?.stack ?? name;
  const s = stack.toLowerCase();
  if (/mono/.test(s)) return "mono";
  if (/\bserif\b/.test(s.replace(/sans-serif/g, "")) || /georgia|times|garamond|playfair|merriweather|lora|baskerville|serif display/.test(s)) return "serif";
  return "sans";
}

/** The stack an email uses for a Brand kit font: the font itself when it is web-safe (or web fonts are on), then a safe fallback of the same kind. */
export function emailFontStack(kit: BrandKit, which: "heading" | "body", webFonts = false): string {
  const name = String(kit.fonts?.[which] ?? "").trim();
  const kind = fontKind(kit, which);
  const fallback = kind === "serif" ? SERIF : kind === "mono" ? MONO : SANS;
  if (!name) return fallback;
  const safe = WEB_SAFE.has(name.toLowerCase());
  if (safe || webFonts) {
    if (fallback.toLowerCase().startsWith(name.toLowerCase())) return fallback;
    return `'${name.replace(/'/g, "")}', ${fallback}`;
  }
  return fallback;
}

function googleFontsLink(kit: BrandKit): string {
  const names = [...new Set([kit.fonts.heading, kit.fonts.body].map((f) => String(f || "").trim()).filter((f) => f && !WEB_SAFE.has(f.toLowerCase())))];
  if (!names.length) return "";
  const fam = names.map((n) => `family=${encodeURIComponent(n).replace(/%20/g, "+")}:wght@400;700`).join("&");
  return `<link href="https://fonts.googleapis.com/css2?${fam}&display=swap" rel="stylesheet">`;
}

/* ── Colors ──────────────────────────────────────────────────────────────── */

function hex6(c: string): string | null {
  const h = String(c || "").trim().replace("#", "");
  const full = h.length === 3 ? h.split("").map((x) => x + x).join("") : h.length >= 6 ? h.slice(0, 6) : "";
  return /^[0-9a-fA-F]{6}$/.test(full) ? `#${full.toLowerCase()}` : null;
}

/** Mix two hex colors (t = share of b). Non-hex input answers a. */
export function mixHex(a: string, b: string, t: number): string {
  const x = hex6(a);
  const y = hex6(b);
  if (!x || !y) return x ?? a;
  const ch = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
  const out = [0, 1, 2].map((i) => Math.round(ch(x, i) * (1 - t) + ch(y, i) * t).toString(16).padStart(2, "0")).join("");
  return `#${out}`;
}

/** Dark-mode safe: a pure black becomes near-black (inverting clients flip pure black to pure white glare). */
export function darkSafe(c: string): string {
  const h = hex6(c);
  if (h === "#000000") return "#111111";
  return h ?? c;
}

interface Ink {
  bg: string;
  card: string;
  text: string;
  muted: string;
  line: string;
  action: string;
  onAction: string;
  color: ReturnType<typeof colorResolver>;
}

function inkFor(doc: DesignDoc, kit: BrandKit, invert = false): Ink {
  const theme = invert ? otherScheme(doc.theme) : doc.theme;
  const color = colorResolver(theme, kit);
  const p = paletteFor(theme);
  const text = darkSafe(p["text-primary"]);
  const card = darkSafe(p.card);
  const action = darkSafe(color("@action"));
  return {
    bg: darkSafe(p.bg), card, text, muted: darkSafe(p["text-secondary"]),
    line: mixHex(card, text, 0.14), action, onAction: inkOn(action), color,
  };
}

/* ── The compiler ────────────────────────────────────────────────────────── */

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const str = (v: unknown): string => (v === null || v === undefined || typeof v === "object" ? "" : String(v));

function decl(parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(";");
}

interface Ctx {
  ink: Ink;
  headFont: string;
  bodyFont: string;
  radius: number;
  headWeight: number;
  colW: number;
  /** The section's text color, so a widget does not repeat it. */
  sectionText: string;
}

/**
 * A person's own HTML for an email (Raw HTML, ported from the older email builder 26 Nov 2026): as typed, minus
 * what an inbox must never run. Scripts, frames, objects and forms' code go; so does every on-event attribute
 * and every javascript: address. Tables, inline styles and a <style> block stay (that is what it is for).
 */
export function emailOwnHtml(raw: string): string {
  return String(raw ?? "")
    .replace(/<(script|iframe|object|embed|noscript|template)\b[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<\/?(script|iframe|object|embed|base|meta|link)\b[^>]*>/gi, "")
    .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src|action)\s*=\s*("\s*(?:javascript|vbscript|data:text)[^"]*"|'\s*(?:javascript|vbscript|data:text)[^']*')/gi, '$1="#"');
}

export class EmailCompiler {
  private kit: BrandKit;
  private images: EmailImage[] = [];
  private links: EmailLink[] = [];
  private notes: EmailNote[] = [];
  private dropped: { id: string; type: string }[] = [];
  private used = new Set<string>();
  private text: string[] = [];
  private bodyChars = 0;
  private hasFooter = false;
  private multiColumn = false;
  /** Hide on phone / on desktop was asked somewhere: the media queries go in the head. */
  private hidePhone = false;
  private hideDesktop = false;
  private ink: Ink;
  private headFont: string;
  private bodyFont: string;
  /** Structure's eye: ids hidden in the editor only. */
  private editorHidden = new Set<string>();

  constructor(private doc: DesignDoc, private o: EmailCompileOptions = {}) {
    this.kit = o.kit ?? NEUTRAL_BRAND_KIT;
    this.ink = inkFor(doc, this.kit);
    const web = !!doc.email?.webFonts;
    this.headFont = emailFontStack(this.kit, "heading", web);
    this.bodyFont = emailFontStack(this.kit, "body", web);
    const walk = (list: WidgetNode[]) => list.forEach((w) => { if (w.editorHidden) this.editorHidden.add(w.id); if (w.children) walk(w.children); });
    for (const s of doc.sections) { if (s.editorHidden) this.editorHidden.add(s.id); for (const c of s.columns) { if (c.editorHidden) this.editorHidden.add(c.id); walk(c.widgets); } }
  }

  private a(id: string): string {
    return this.o.annotate ? ` data-ds-id="${esc(id)}"${this.editorHidden.has(id) ? " data-ds-hidden" : ""}` : "";
  }

  private note(kind: string, id: string, detail: string) {
    this.notes.push({ kind, id, detail });
  }

  private say(line: string, counts = true) {
    this.text.push(line);
    if (counts) this.bodyChars += line.replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim().length;
  }

  /** An href an inbox can follow, or "" (and a note) when it cannot. */
  private href(l: LinkValue | null, id: string, text: string): string {
    if (!l) return "";
    let h = safeHref(l.href);
    if (h === "#" || !h || /^https?:\/\/$/i.test(h)) { this.note("link-nowhere", id, `"${text}" goes nowhere`); return ""; }
    if (h.startsWith("/") && !h.startsWith("//")) {
      if (this.o.origin) h = this.o.origin.replace(/\/+$/, "") + h;
      else this.note("link-relative", id, `"${text}" points at ${h}, which only works on a website`);
    }
    this.links.push({ id, href: h, text });
    return h;
  }

  /** A picture's address for an inbox, recorded for the guards. */
  private src(img: ImageValue, id: string): string {
    const lasting = str(this.o.imageUrl?.(img) ?? "");
    let s = lasting || safeSrc(img.src);
    if (s.startsWith("//")) s = `https:${s}`;
    if (s.startsWith("/") && this.o.origin) s = this.o.origin.replace(/\/+$/, "") + s;
    const dataUri = /^data:/i.test(s);
    const absolute = /^https?:\/\//i.test(s);
    // A library picture (assetId) gets its lasting address when the email is finished; while building,
    // its signed address is fine. Finished (imageUrl given) without one, it would break within the hour.
    const covered = !!img.assetId && (this.o.imageUrl ? !!lasting : true);
    const expiring = absolute && /[?&]sig=/.test(s) && /[?&]se=/.test(s) && !covered;
    const svg = /^data:image\/svg/i.test(s) || /\.svg(\?|#|$)/i.test(s);
    this.images.push({ id, src: dataUri ? s.slice(0, 40) : s, alt: img.alt ?? "", width: num(img.width) ? img.width : null, height: num(img.height) ? img.height : null, absolute, dataUri, expiring, svg });
    return s;
  }

  private styleOf(w: { style?: { base?: StyleProps } }): StyleProps {
    return w.style?.base ?? {};
  }

  /** A part's own look (Image box title, Testimonial quote, …) as inline declarations, or "". */
  private part(w: WidgetNode, key: string, ctx: Ctx): string {
    const p = w.style?.parts?.[key];
    return p ? this.inline(p, ctx) : "";
  }

  /** Style props an inbox can take, inline. The first eight keep the order they always had. */
  private inline(st: StyleProps, ctx: Ctx): string {
    const b = st.border;
    return decl([
      st.color ? `color:${darkSafe(ctx.ink.color(st.color, ctx.sectionText))}` : "",
      st.background ? `background:${darkSafe(ctx.ink.color(st.background, "transparent"))}` : "",
      st.align ? `text-align:${st.align}` : "",
      num(st.fontSize) ? `font-size:${st.fontSize}px` : "",
      num(st.fontWeight) ? `font-weight:${st.fontWeight}` : "",
      st.fontFamily === "heading" ? `font-family:${esc(ctx.headFont)}` : st.fontFamily === "body" ? `font-family:${esc(ctx.bodyFont)}` : st.fontFamily && emailFontFor(st.fontFamily, !!this.doc.email?.webFonts) ? `font-family:${esc(emailFontFor(st.fontFamily, !!this.doc.email?.webFonts))}` : "",
      num(st.padding?.top) ? `padding-top:${st.padding!.top}px` : "",
      num(st.padding?.bottom) ? `padding-bottom:${st.padding!.bottom}px` : "",
      // Added 28 Oct 2026 (Style and Advanced tabs), after the original eight so older emails keep their bytes.
      num(st.padding?.left) ? `padding-left:${st.padding!.left}px` : "",
      num(st.padding?.right) ? `padding-right:${st.padding!.right}px` : "",
      num(st.margin?.top) ? `margin-top:${st.margin!.top}px` : "",
      num(st.margin?.bottom) ? `margin-bottom:${st.margin!.bottom}px` : "",
      num(st.lineHeight) ? `line-height:${st.lineHeight}` : "",
      num(st.letterSpacing) ? `letter-spacing:${st.letterSpacing}px` : "",
      st.textTransform ? `text-transform:${st.textTransform}` : "",
      st.fontStyle === "italic" ? "font-style:italic" : "",
      st.textDecoration === "underline" || st.textDecoration === "line-through" ? `text-decoration:${st.textDecoration}` : st.textDecoration === "none" ? "text-decoration:none" : "",
      b && num(b.width) ? `border:${b.width}px ${b.style ?? "solid"} ${darkSafe(ctx.ink.color(b.color, ctx.ink.line))}` : "",
      num(st.radius) ? `border-radius:${st.radius}px` : "",
      num(st.width) ? `width:${Math.min(st.width, ctx.colW)}px;max-width:100%` : "",
    ]);
  }

  /** Hide on phone / desktop (Advanced, Responsive): a class the head's media query reads; "" when not asked. */
  private hideClass(s: { hideOn?: { desktop?: boolean; tablet?: boolean; phone?: boolean } } | undefined): string {
    const h = s?.hideOn;
    const out: string[] = [];
    if (h?.phone) { this.hidePhone = true; out.push("ehp"); }
    if (h?.desktop) { this.hideDesktop = true; out.push("ehd"); }
    return out.join(" ");
  }

  /** Put the preview's id on EVERY top-level element of a run of blocks, so the selection covers all of them. */
  private annotateAll(html: string, id: string): string {
    if (!this.o.annotate) return html;
    let depth = 0;
    return html.replace(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^>]*)>/g, (m, close: string, tag: string, rest: string) => {
      if (tag.toLowerCase() === "br") return m;
      if (close) { depth = Math.max(0, depth - 1); return m; }
      const top = depth === 0;
      depth++;
      return top ? `<${tag}${rest}${this.a(id)}>` : m;
    });
  }

  /** Inline the few rules rich text needs; the cell's font and color cascade. */
  private rich(html: string, ctx: Ctx, id: string, extra = ""): string {
    let s = sanitizeRich(html).trim();
    if (!s) return "";
    if (!/^<(p|ul|ol|h[2-6]|blockquote)\b/i.test(s)) s = `<p>${s}</p>`;
    const x = extra ? `;${extra}` : "";
    s = s.replace(/<p>/g, `<p style="margin:0 0 16px${x}">`)
      .replace(/<(ul|ol)>/g, `<$1 style="margin:0 0 16px;padding-left:24px${x}">`)
      .replace(/<li>/g, '<li style="margin:0 0 6px">')
      .replace(/<blockquote>/g, `<blockquote style="margin:0 0 16px;padding-left:14px;border-left:3px solid ${ctx.ink.line}">`)
      .replace(/<(h[2-6])>/g, `<$1 style="margin:0 0 10px;font-family:${esc(ctx.headFont)};font-size:18px;line-height:1.3">`);
    s = s.replace(/<a href="([^"]*)"([^>]*)>([\s\S]*?)<\/a>/g, (_m, href: string, rest: string, inner: string) => {
      const h = this.href({ href: href.replace(/&amp;/g, "&") }, id, textOf(inner));
      return h ? `<a href="${esc(h)}"${rest} style="color:${ctx.ink.action}">${inner}</a>` : inner;
    });
    return s;
  }

  private plainRich(html: string): string {
    const withLinks = sanitizeRich(html)
      .replace(/<a href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (_m, h: string, t: string) => `${textOf(t)} (${h.replace(/&amp;/g, "&")})`)
      .replace(/<li>/g, "\n- ").replace(/<\/(p|h[2-6]|blockquote|ul|ol)>/g, "\n\n").replace(/<br>/g, "\n");
    return withLinks.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
      .split("\n").map((l) => l.trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  private button(label: string, link: LinkValue | null, variant: string, size: string, align: string | undefined, id: string, ctx: Ctx, annotate = true): string {
    const href = this.href(link, id, label);
    this.say(href ? `${label}: ${href}` : label);
    const fs = size === "s" ? 14 : size === "l" ? 18 : 16;
    const pad = size === "s" ? "10px 18px" : size === "l" ? "16px 32px" : "13px 26px";
    const a = annotate ? this.a(id) : "";
    if (variant === "ghost") {
      return `<p style="margin:0 0 16px${align && align !== "left" ? `;text-align:${align}` : ""}"${a}><a href="${esc(href || "#")}" style="color:${ctx.ink.action};font-weight:700;text-decoration:none">${esc(label)} &rarr;</a></p>`;
    }
    const filled = variant !== "outline";
    // Outlook ignores padding on a link, so the cell carries it there only (mso-padding-alt): the button keeps its size in Word too.
    const td = decl([`border-radius:${ctx.radius}px`, filled ? `background:${ctx.ink.action}` : `border:2px solid ${ctx.ink.action}`, `mso-padding-alt:${pad}`]);
    const aStyle = decl(["display:inline-block", `padding:${pad}`, `font-family:${esc(ctx.bodyFont)}`, `font-size:${fs}px`, "font-weight:700", "line-height:1.2", `color:${filled ? ctx.ink.onAction : ctx.ink.action}`, "text-decoration:none", `border-radius:${ctx.radius}px`]);
    const tAlign = align === "center" ? ' align="center"' : align === "right" ? ' align="right"' : "";
    return `<table role="presentation" border="0" cellpadding="0" cellspacing="0"${tAlign} style="margin:0 0 16px"${a}><tr><td${filled ? ` bgcolor="${ctx.ink.action}"` : ""} style="${td}"><a href="${esc(href || "#")}" style="${aStyle}">${esc(label)}</a></td></tr></table>`;
  }

  private img(img: ImageValue, id: string, ctx: Ctx, opts: { link?: LinkValue | null; align?: string; maxW?: number; annotate?: boolean } = {}): string {
    const src = this.src(img, id);
    if (!src) return "";
    const natural = num(img.width) && img.width > 0 ? Math.round(img.width) : null;
    const w = Math.min(opts.maxW ?? ctx.colW, natural ?? ctx.colW);
    const h = natural && num(img.height) && img.height > 0 ? Math.round((img.height * w) / natural) : null;
    if (!img.alt) this.note("image-no-alt", id, src.slice(0, 80));
    const center = opts.align === "center" && w < ctx.colW;
    const style = decl(["display:block", `width:100%`, `max-width:${w}px`, "height:auto", "border:0", center ? "margin:0 auto 16px" : "margin:0 0 16px", ctx.radius ? `border-radius:${ctx.radius}px` : ""]);
    const tag = `<img src="${esc(src)}" alt="${esc(img.alt ?? "")}" width="${w}"${h ? ` height="${h}"` : ""} style="${style}"${opts.annotate === false ? "" : this.a(id)}>`;
    const href = opts.link ? this.href(opts.link, id, img.alt || "picture") : "";
    return href ? `<a href="${esc(href)}">${tag}</a>` : tag;
  }

  widget(w: WidgetNode, ctx: Ctx): string {
    const def = WIDGETS[w.type];
    const allowed = MODES.email.widgets.includes(w.type);
    if (!def || !allowed) {
      this.dropped.push({ id: w.id, type: w.type });
      this.note("dropped", w.id, `${def?.label ?? w.type} cannot be shown in an email`);
      return this.o.annotate ? `<p style="margin:0 0 16px;padding:8px;border:1px dashed #b91c1c;color:#b91c1c;font-size:12px"${this.a(w.id)}>${esc(def?.label ?? w.type)}: not in emails, left out</p>` : "";
    }
    const st = this.styleOf(w);
    if (st.hidden) return "";
    const hide = this.hideClass(w.style);
    const html = this.widgetBody(w, def, st, ctx);
    // Hide on phone / desktop: one wrapper carrying the class, only when asked.
    return hide && html ? `<div class="${hide}">${html}</div>` : html;
  }

  private widgetBody(w: WidgetNode, def: NonNullable<(typeof WIDGETS)[string]>, st: StyleProps, ctx: Ctx): string {
    if (w.style?.animation || w.style?.ambient) this.note("effect", w.id, "Effects do not play in email; it shows still.");
    this.used.add(w.type);
    const c = w.content ?? {};
    const own = this.inline(st, ctx);
    const opt = (k: string) => w.options?.[k] ?? def.options?.[k]?.default ?? "";
    switch (w.type) {
      case "group": return this.box(w, ctx, own, opt);
      case "heading": {
        const level = String(opt("level"));
        const tag = /^h[1-3]$/.test(level) ? level : level === "p" ? "p" : "h3";
        const size = String(opt("size"));
        const px = size === "xl" ? 32 : size === "l" ? 26 : size === "m" ? 20 : size === "s" ? 16 : tag === "h1" ? 28 : tag === "h2" ? 22 : 18;
        const text = str(c.text);
        const link = linkOf(c.link);
        const href = link ? this.href(link, w.id, text) : "";
        this.say(text);
        this.say("");
        // Highlighted words (G5): inboxes cannot paint words with a gradient, so they take its first color.
        const hw = typeof c.highlight === "string" ? c.highlight.trim() : "";
        const hat = hw ? text.indexOf(hw) : -1;
        const hc = hat >= 0 ? darkSafe(ctx.ink.color(String(opt("hlFrom") || "@action"), ctx.ink.action)) : "";
        const words = hat >= 0 && hc ? `${esc(text.slice(0, hat))}<span style="color:${esc(hc)}">${esc(hw)}</span>${esc(text.slice(hat + hw.length))}` : esc(text);
        const inner = href ? `<a href="${esc(href)}" style="color:inherit;text-decoration:none">${words}</a>` : words;
        const style = decl([`margin:0 0 12px`, `font-family:${esc(ctx.headFont)}`, `font-size:${px}px`, "line-height:1.25", `font-weight:${ctx.headWeight}`, own]);
        return `<${tag} style="${style}"${this.a(w.id)}>${inner}</${tag}>`;
      }
      case "text": {
        const body = str(c.body ?? def.slots.body?.default);
        const html = this.rich(body, ctx, w.id);
        this.say(this.plainRich(body));
        this.say("");
        if (!html) return "";
        // No wrapper unless the author styled it; the preview's id rides on every paragraph, so the selection covers all of the text.
        return own ? `<div style="${own}"${this.a(w.id)}>${html}</div>` : this.annotateAll(html, w.id);
      }
      case "button": {
        const label = str(c.label ?? def.slots.label?.default) || "Learn more";
        const html = this.button(label, linkOf(c.link ?? def.slots.link?.default), String(opt("variant")), String(opt("size")), st.align, w.id, ctx);
        this.say("");
        return html;
      }
      case "buttons": {
        const items = Array.isArray(c.items) ? (c.items as Record<string, unknown>[]) : (def.slots.items?.default as Record<string, unknown>[]) ?? [];
        const cells = items.map((r) => `<td valign="middle" style="padding:0 12px 0 0">${this.button(str(r.label) || "Learn more", linkOf(r.link), ["outline", "ghost"].includes(str(r.variant)) ? str(r.variant) : "primary", String(opt("size")), undefined, w.id, ctx, false).replace(' style="margin:0 0 16px"', "")}</td>`).join("");
        this.say("");
        return `<table role="presentation" border="0" cellpadding="0" cellspacing="0"${st.align === "center" ? ' align="center"' : ""} style="margin:0 0 16px"${this.a(w.id)}><tr>${cells}</tr></table>`;
      }
      case "image": {
        const img = asImage(c.image);
        if (!img) return this.o.annotate ? `<p style="margin:0 0 16px;padding:24px;border:1px dashed ${ctx.ink.line};text-align:center;color:${ctx.ink.muted};font-size:13px"${this.a(w.id)}>Pick a picture</p>` : "";
        if (String(opt("fit")) === "cover") this.note("image-fit", w.id, "A picture shows whole in email (it is not cropped to fill a box).");
        const cap = str(c.caption);
        const link = linkOf(c.link);
        let out = this.img(img, w.id, ctx, { link, align: st.align });
        if (link) this.say(`${img.alt || "Picture"}: ${this.links[this.links.length - 1]?.href ?? ""}`);
        if (cap) { out += `<p style="margin:-8px 0 16px;font-size:13px;color:${ctx.ink.muted}">${esc(cap)}</p>`; this.say(cap); }
        return out;
      }
      case "site-logo": {
        const h = Math.max(16, Math.min(200, Number(opt("height")) || 48));
        const own = asImage(c.image);
        const name = this.o.businessName || this.doc.title;
        const src = own?.src || this.kit.logo_url;
        const link = linkOf(c.link);
        const useLink = link && link.href !== "/" && link.href !== "#" ? link : null;
        if (!src) {
          this.say(name);
          return `<p style="margin:0 0 16px;font-family:${esc(ctx.headFont)};font-size:22px;font-weight:700${st.align ? `;text-align:${st.align}` : ""}"${this.a(w.id)}>${esc(name)}</p>`;
        }
        const img: ImageValue = own ?? { src, alt: name };
        const width = num(img.width) && num(img.height) && img.height > 0 ? Math.round((img.width * h) / img.height) : null;
        const s = this.src({ ...img, alt: img.alt || name }, w.id);
        const tag = `<img src="${esc(s)}" alt="${esc(img.alt || name)}"${width ? ` width="${width}"` : ""} height="${h}" style="${decl(["display:block", "border:0", `height:${h}px`, width ? `width:${width}px` : "width:auto", st.align === "center" ? "margin:0 auto 16px" : st.align === "right" ? "margin:0 0 16px auto" : "margin:0 0 16px"])}"${this.a(w.id)}>`;
        const href = useLink ? this.href(useLink, w.id, name) : "";
        return href ? `<a href="${esc(href)}">${tag}</a>` : tag;
      }
      case "divider": {
        const t = Math.max(1, Math.min(12, Number(opt("weight")) || 1));
        this.say("----");
        return `<p style="margin:16px 0;border-top:${t}px solid ${ctx.ink.line};font-size:1px;line-height:1px"${this.a(w.id)}>&nbsp;</p>`;
      }
      case "spacer": {
        const h = Math.max(0, Math.min(200, Number(opt("height")) || 0));
        return `<div style="height:${h}px;line-height:${h}px;font-size:1px"${this.a(w.id)}>&nbsp;</div>`;
      }
      case "image-box": {
        const img = asImage(c.image);
        const title = str(c.title ?? def.slots.title?.default);
        const body = str(c.body ?? def.slots.body?.default);
        const link = linkOf(c.link);
        const more = str(c.linkLabel) || "Read more";
        this.say(title);
        let out = img ? this.img(img, w.id, ctx, { link, annotate: false }) : "";
        const pic = this.part(w, "picture", ctx);
        if (pic && out) out = out.replace(/(<img [^>]*style="[^"]*)"/, `$1;${pic}"`);
        const href = link ? this.href(link, w.id, title) : "";
        const tSt = this.part(w, "title", ctx);
        out += `<h3 style="margin:0 0 8px;font-family:${esc(ctx.headFont)};font-size:20px;line-height:1.3;font-weight:${ctx.headWeight}${tSt ? `;${tSt}` : ""}">${href ? `<a href="${esc(href)}" style="color:inherit;text-decoration:none">${esc(title)}</a>` : esc(title)}</h3>`;
        out += this.rich(body, ctx, w.id, this.part(w, "text", ctx));
        this.say(this.plainRich(body));
        const lSt = this.part(w, "link", ctx);
        if (href) { out += `<p style="margin:0 0 16px"><a href="${esc(href)}" style="color:${ctx.ink.action};font-weight:700;text-decoration:none${lSt ? `;${lSt}` : ""}">${esc(more)} &rarr;</a></p>`; this.say(`${more}: ${href}`); }
        this.say("");
        return `<div${own ? ` style="${own}"` : ""}${this.a(w.id)}>${out}</div>`;
      }
      case "testimonial": {
        // No stars given = none drawn (20 Nov 2026, D-STUDIO-WIDGET-FAKE-REVIEW-DEFAULTS: this filled in five).
        const stars = Math.max(0, Math.min(5, Math.round(Number(c.stars ?? def.slots.stars?.default ?? 0)) || 0));
        const quote = str(c.quote ?? def.slots.quote?.default);
        const name = str(c.name ?? def.slots.name?.default);
        const role = str(c.role);
        this.say(`"${quote}" (${[name, role].filter(Boolean).join(", ")})`);
        this.say("");
        const pp = (k: string) => { const d = this.part(w, k, ctx); return d ? `;${d}` : ""; };
        return `<div${own ? ` style="${own}"` : ""}${this.a(w.id)}>${stars ? `<p style="margin:0 0 6px;color:#c98a0b;font-size:18px;letter-spacing:2px${pp("stars")}">${"&#9733;".repeat(stars)}</p>` : ""}<p style="margin:0 0 8px;font-size:18px;line-height:1.5;font-style:italic${pp("quote")}">&ldquo;${esc(quote)}&rdquo;</p><p style="margin:0 0 16px;color:${ctx.ink.muted}${pp("details")}"><b style="color:${ctx.sectionText}${pp("name")}">${esc(name)}</b>${role ? `, ${esc(role)}` : ""}</p></div>`;
      }
      case "counter": {
        const value = str(c.prefix) + str(c.value ?? def.slots.value?.default) + str(c.suffix);
        const label = str(c.label ?? def.slots.label?.default);
        this.say(`${value} ${label}`.trim());
        this.say("");
        const pp = (k: string) => { const d = this.part(w, k, ctx); return d ? `;${d}` : ""; };
        return `<div style="${decl(["margin:0 0 16px", own])}"${this.a(w.id)}><p style="margin:0;font-family:${esc(ctx.headFont)};font-size:40px;line-height:1.1;font-weight:${ctx.headWeight};color:${ctx.ink.action}${pp("number")}">${esc(value)}</p><p style="margin:0;color:${ctx.ink.muted}${pp("label")}">${esc(label)}</p></div>`;
      }
      case "rating": {
        const v = Math.max(0, Math.min(5, Number(c.value ?? def.slots.value?.default) || 0));
        const full = Math.round(v);
        const label = str(c.label);
        this.say(`${v} out of 5 stars${label ? ` ${label}` : ""}`);
        return `<p style="${decl(["margin:0 0 16px", own])}"${this.a(w.id)}><span style="color:#c98a0b;font-size:18px;letter-spacing:2px">${"&#9733;".repeat(full)}${"&#9734;".repeat(5 - full)}</span>${label ? ` ${esc(label)}` : ""}</p>`;
      }
      case "progress-bar": {
        const v = Math.max(0, Math.min(100, Math.round(Number(c.value ?? def.slots.value?.default) || 0)));
        const label = str(c.label ?? def.slots.label?.default);
        const show = c.showValue !== false;
        this.say(`${label}: ${v}%`);
        const bar = this.part(w, "bar", ctx);
        const track = this.part(w, "track", ctx);
        // A two-cell table: Outlook draws the filled share without CSS widths on divs.
        const filled = v ? `<td width="${v}%" bgcolor="${ctx.ink.action}" style="${decl([`background:${ctx.ink.action}`, "height:10px", "font-size:1px", "line-height:1px", bar])}">&nbsp;</td>` : "";
        const rest = v < 100 ? `<td style="height:10px;font-size:1px;line-height:1px">&nbsp;</td>` : "";
        return `<div style="${decl(["margin:0 0 16px", own])}"${this.a(w.id)}><p style="margin:0 0 6px;font-weight:700${(() => { const d = this.part(w, "label", ctx); return d ? `;${d}` : ""; })()}">${esc(label)}${show ? ` &middot; ${v}%` : ""}</p><table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="${decl([`background:${ctx.ink.line}`, "border-radius:6px", track])}"><tr>${filled}${rest}</tr></table></div>`;
      }
      case "alert": {
        const title = str(c.title ?? def.slots.title?.default);
        const body = str(c.body ?? def.slots.body?.default);
        const kind = String(opt("kind"));
        const edge = kind === "success" ? "#15803d" : kind === "warning" ? "#b45309" : kind === "danger" ? "#b91c1c" : ctx.ink.action;
        this.say(title);
        this.say(this.plainRich(body));
        this.say("");
        const tSt = this.part(w, "title", ctx);
        return `<div style="${decl(["margin:0 0 16px", "padding:14px 16px", `border-left:4px solid ${edge}`, `background:${mixHex(ctx.ink.card, ctx.ink.text, 0.05)}`, own])}"${this.a(w.id)}>${title ? `<p style="margin:0 0 6px;font-weight:700${tSt ? `;${tSt}` : ""}">${esc(title)}</p>` : ""}${this.rich(body, ctx, w.id, this.part(w, "text", ctx)).replace(/margin:0 0 16px/g, "margin:0 0 6px")}</div>`;
      }
      case "cta": {
        const title = str(c.title ?? def.slots.title?.default);
        const body = str(c.body ?? def.slots.body?.default);
        const label = str(c.button ?? def.slots.button?.default);
        this.say(title);
        this.say(this.plainRich(body));
        const tSt = this.part(w, "title", ctx);
        const inner = `<h3 style="margin:0 0 8px;font-family:${esc(ctx.headFont)};font-size:24px;line-height:1.3;font-weight:${ctx.headWeight};color:${ctx.ink.onAction}${tSt ? `;${tSt}` : ""}">${esc(title)}</h3>${this.rich(body, ctx, w.id, decl([`color:${ctx.ink.onAction}`, this.part(w, "text", ctx)]))}`
          + (label ? this.button(label, linkOf(c.link ?? def.slots.link?.default), "outline", "m", "center", w.id, ctx, false).replace(new RegExp(ctx.ink.action, "g"), ctx.ink.onAction) : "");
        this.say("");
        return `<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="margin:0 0 16px"${this.a(w.id)}><tr><td align="center" bgcolor="${ctx.ink.action}" style="${decl([`background:${ctx.ink.action}`, "padding:28px 20px", "text-align:center", `border-radius:${ctx.radius}px`, own])}">${inner}</td></tr></table>`;
      }
      case "icon-list": {
        const rows = Array.isArray(c.items) ? (c.items as Record<string, unknown>[]) : (def.slots.items?.default as Record<string, unknown>[]) ?? [];
        const iSt = this.part(w, "icon", ctx);
        const tSt = this.part(w, "text", ctx);
        // Icons are SVG, which Gmail and Outlook do not show: a check mark in the action color instead.
        const lis = rows.map((r) => {
          const t = str(r.text);
          const h = this.href(linkOf(r.link), w.id, t);
          this.say(`- ${t}${h ? ` (${h})` : ""}`);
          return `<tr><td valign="top" style="${decl(["padding:0 8px 6px 0", `color:${ctx.ink.action}`, "font-weight:700", iSt])}">&#10003;</td><td valign="top" style="${decl(["padding:0 0 6px", tSt])}">${h ? `<a href="${esc(h)}" style="color:inherit">${esc(t)}</a>` : esc(t)}</td></tr>`;
        }).join("");
        this.say("");
        return `<table role="presentation" border="0" cellpadding="0" cellspacing="0" style="${decl(["margin:0 0 16px", own])}"${this.a(w.id)}>${lis}</table>`;
      }
      case "social-icons": {
        const NAMES: Record<string, string> = { facebook: "Facebook", instagram: "Instagram", linkedin: "LinkedIn", "x-social": "X", youtube: "YouTube", tiktok: "TikTok", google: "Google", website: "Website" };
        const rows = Array.isArray(c.links) ? (c.links as Record<string, unknown>[]) : (def.slots.links?.default as Record<string, unknown>[]) ?? [];
        const parts = rows.map((r) => {
          const label = NAMES[str(r.network)] ?? "Website";
          const h = this.href(linkOf(r.link), w.id, label);
          if (!h) return "";
          this.say(`${label}: ${h}`);
          return `<a href="${esc(h)}" style="color:${ctx.ink.action};text-decoration:none;font-weight:700">${esc(label)}</a>`;
        }).filter(Boolean);
        this.say("");
        if (!parts.length) return "";
        return `<p style="${decl(["margin:0 0 16px", "font-size:14px", `text-align:${st.align ?? "center"}`])}"${this.a(w.id)}>${parts.join(" &nbsp;&middot;&nbsp; ")}</p>`;
      }
      case "video": {
        const title = str(c.title) || "Video";
        if (videoSelfHosted(w)) {
          // Self hosted: the poster picture (or a button) linking to the file. Inboxes do not play video.
          const file = str(c.file).trim();
          if (!file) return this.o.annotate ? `<p style="margin:0 0 16px;padding:24px;border:1px dashed ${ctx.ink.line};text-align:center;color:${ctx.ink.muted};font-size:13px"${this.a(w.id)}>Add the video file's address</p>` : "";
          const watch: LinkValue = { href: file };
          this.note("video", w.id, "A video is its picture with a link to watch it: inboxes do not play video.");
          const poster = asImage(c.poster);
          if (!poster) return this.button(`▶ Watch: ${title}`, watch, "primary", "m", st.align ?? "center", w.id, ctx);
          const pic = this.img({ ...poster, alt: `Play the video: ${title}` }, w.id, ctx, { link: watch, align: "center", annotate: false });
          this.say(`Watch the video: ${watch.href}`);
          return `<div${this.a(w.id)}>${pic}<p style="margin:-8px 0 16px;text-align:center;font-size:14px"><a href="${esc(safeHref(watch.href))}" style="color:${ctx.ink.action};font-weight:700;text-decoration:none">&#9654; Watch the video</a></p></div>`;
        }
        const url = str(c.url);
        const yt = youTubeId(url);
        const vimeo = /vimeo\.com\/(\d+)/.exec(url)?.[1] ?? "";
        if (!yt && !vimeo) return this.o.annotate ? `<p style="margin:0 0 16px;padding:24px;border:1px dashed ${ctx.ink.line};text-align:center;color:${ctx.ink.muted};font-size:13px"${this.a(w.id)}>Paste a YouTube or Vimeo address</p>` : "";
        const watch: LinkValue = { href: yt ? `https://www.youtube.com/watch?v=${yt}` : `https://vimeo.com/${vimeo}` };
        this.note("video", w.id, "A video is its picture with a link to watch it: inboxes do not play video.");
        if (!yt) return this.button(`▶ Watch: ${title}`, watch, "primary", "m", st.align ?? "center", w.id, ctx);
        const pic = this.img({ src: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`, alt: `Play the video: ${title}`, width: 480, height: 360 }, w.id, ctx, { link: watch, align: "center", annotate: false });
        this.say(`Watch the video: ${watch.href}`);
        return `<div${this.a(w.id)}>${pic}<p style="margin:-8px 0 16px;text-align:center;font-size:14px"><a href="${esc(watch.href)}" style="color:${ctx.ink.action};font-weight:700;text-decoration:none">&#9654; Watch the video</a></p></div>`;
      }
      case "custom-field": {
        // Custom field (the offer file's custom_field, 26 Nov 2026): the merge tag LUMEN fills per recipient, styled like text.
        const value = customFieldEmailText(c);
        if (!value) return "";
        const label = str(c.label).trim();
        this.say(`${label ? `${label} ` : ""}${value}`);
        this.say("");
        return `<p style="${decl(["margin:0 0 16px", own])}"${this.a(w.id)}>${label ? `<strong>${esc(label)}</strong> ` : ""}${esc(value)}</p>`;
      }
      // ── Ported from the older email builder (Gate D, 26 Nov 2026; design/widgets/ported.ts) ──────────────
      case "book-now": {
        // Book now: the Button, going to the business's booking page. No address = left out, never a button that goes nowhere.
        const link = linkOf(c.link);
        const label = str(c.label ?? def.slots.label?.default) || "Book now";
        if (!link || link.href.trim() === "#") {
          this.note("book-now", w.id, "Book now has no booking page address yet, so it is left out of the email.");
          return this.o.annotate ? this.hint("Book now: not set up yet. Press Use my booking page in the panel on the right.", w.id, ctx) : "";
        }
        const html = this.button(label, link, String(opt("variant")), String(opt("size")), st.align, w.id, ctx);
        this.say("");
        return html;
      }
      case "icon": {
        // Inboxes do not show SVG (Gmail, Outlook): the icon is a character every inbox draws, in the action color.
        const size = Math.max(12, Math.min(96, Number(opt("size")) || 40));
        const href = this.href(linkOf(c.link), w.id, str(c.label) || "icon");
        const view = String(opt("view"));
        const round = String(opt("shape")) === "square" ? `${ctx.radius}px` : "50%";
        const box = view === "stacked" ? [`background:${ctx.ink.action}`, `color:${ctx.ink.onAction}`, "padding:.35em .5em", `border-radius:${round}`]
          : view === "framed" ? [`border:2px solid ${ctx.ink.action}`, "padding:.3em .45em", `border-radius:${round}`] : [];
        const glyph = emailGlyph(iconName(c.icon ?? def.slots.icon?.default));
        const inner = href ? `<a href="${esc(href)}" style="color:inherit;text-decoration:none">${glyph}</a>` : glyph;
        return `<p style="${decl(["margin:0 0 16px", st.align ? `text-align:${st.align}` : ""])}"${this.a(w.id)}><span style="${decl(["display:inline-block", `font-size:${size}px`, "line-height:1", `color:${ctx.ink.action}`, ...box, own])}">${inner}</span></p>`;
      }
      case "icon-box": {
        const title = str(c.title ?? def.slots.title?.default);
        const body = str(c.body ?? def.slots.body?.default);
        const href = this.href(linkOf(c.link), w.id, title);
        const size = Math.max(12, Math.min(96, Number(opt("iconSize")) || 36));
        const glyph = `<span style="${decl(["display:inline-block", `font-size:${size}px`, "line-height:1", `color:${ctx.ink.action}`, this.part(w, "icon", ctx)])}">${emailGlyph(iconName(c.icon ?? def.slots.icon?.default))}</span>`;
        const tSt = this.part(w, "title", ctx);
        const h = `<h3 style="margin:0 0 6px;font-family:${esc(ctx.headFont)};font-size:19px;line-height:1.3;font-weight:${ctx.headWeight}${tSt ? `;${tSt}` : ""}">${href ? `<a href="${esc(href)}" style="color:inherit;text-decoration:none">${esc(title)}</a>` : esc(title)}</h3>`;
        const words = `${h}${this.rich(body, ctx, w.id, decl([`color:${ctx.ink.muted}`, this.part(w, "text", ctx)]))}`;
        this.say(title);
        this.say(this.plainRich(body));
        if (href) this.say(href);
        this.say("");
        const layout = String(opt("layout"));
        if (layout === "left" || layout === "right") {
          const icon = `<td valign="top" width="${size + 16}" style="padding:${layout === "left" ? "0 14px 0 0" : "0 0 0 14px"}">${glyph}</td>`;
          const text = `<td valign="top">${words}</td>`;
          return `<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="${decl(["margin:0 0 16px", own])}"${this.a(w.id)}><tr>${layout === "left" ? icon + text : text + icon}</tr></table>`;
        }
        return `<div style="${decl(["margin:0 0 16px", own])}"${this.a(w.id)}><p style="margin:0 0 8px">${glyph}</p>${words}</div>`;
      }
      case "price-table": {
        // One plan as a card, drawn with a table so every inbox shows it.
        const g = (k: string) => str(c[k] ?? def.slots[k]?.default);
        const name = g("name");
        const price = g("price");
        const period = g("period");
        const was = str(c.was);
        const sub = str(c.subtitle);
        const note = str(c.note);
        const ribbon = str(c.ribbon);
        const btn = g("button");
        const feats = (Array.isArray(c.features) ? (c.features as Record<string, unknown>[]) : (def.slots.features?.default as Record<string, unknown>[]) ?? []).map((f) => str(f.text)).filter(Boolean);
        this.say(name);
        if (sub) this.say(sub);
        this.say(`${was ? `(was ${was}) ` : ""}${price}${period ? ` ${period}` : ""}`.trim());
        feats.forEach((f) => this.say(`- ${f}`));
        const part = (k: string) => { const d = this.part(w, k, ctx); return d ? `;${d}` : ""; };
        let inner = ribbon ? `<p style="margin:0 0 10px"><span style="display:inline-block;background:${ctx.ink.action};color:${ctx.ink.onAction};font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px${part("ribbon")}">${esc(ribbon)}</span></p>` : "";
        inner += `<h3 style="margin:0 0 6px;font-family:${esc(ctx.headFont)};font-size:19px;line-height:1.3;font-weight:${ctx.headWeight}${part("name")}">${esc(name)}</h3>`;
        if (sub) inner += `<p style="margin:0 0 10px;color:${ctx.ink.muted}${part("subtitle")}">${esc(sub)}</p>`;
        inner += `<p style="margin:0 0 14px;font-size:34px;font-weight:800;line-height:1.1${part("price")}">${was ? `<span style="font-size:16px;font-weight:400;color:${ctx.ink.muted};text-decoration:line-through${part("was")}">${esc(was)}</span>&nbsp;` : ""}${esc(price)}${period ? ` <span style="font-size:14px;font-weight:400;color:${ctx.ink.muted}${part("period")}">${esc(period)}</span>` : ""}</p>`;
        inner += feats.map((f) => `<p style="margin:0 0 6px${part("features")}"><span style="color:${ctx.ink.action};font-weight:700">&#10003;</span> ${esc(f)}</p>`).join("");
        if (btn) inner += `<div style="padding-top:10px">${this.button(btn, linkOf(c.link ?? def.slots.link?.default), "primary", "m", "center", w.id, ctx, false).replace(' style="margin:0 0 16px"', ' style="margin:0 auto"')}</div>`;
        if (note) { inner += `<p style="margin:10px 0 0;font-size:13px;color:${ctx.ink.muted}${part("note")}">${esc(note)}</p>`; this.say(note); }
        this.say("");
        return `<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="margin:0 0 16px"${this.a(w.id)}><tr><td align="center" style="${decl(["padding:24px 20px", `border:1px solid ${ctx.ink.line}`, `border-radius:${ctx.radius}px`, `background:${ctx.ink.card}`, "text-align:center", own])}">${inner}</td></tr></table>`;
      }
      case "price-list": {
        const rows = (Array.isArray(c.items) ? (c.items as Record<string, unknown>[]) : (def.slots.items?.default as Record<string, unknown>[]) ?? []).filter((r) => str(r.title).trim() || str(r.price).trim());
        if (!rows.length) return this.o.annotate ? this.hint("Add your first item: press + Add an item in the panel on the right. Nothing is sent until there is one.", w.id, ctx) : "";
        const gap = Math.max(0, Math.min(80, Number(opt("gap")) || 0));
        const iw = Math.max(32, Math.min(160, Number(opt("imageWidth")) || 80));
        const va = ({ top: "top", center: "middle", bottom: "bottom" } as Record<string, string>)[String(opt("vAlign"))] ?? "top";
        const tSt = this.part(w, "title", ctx);
        const pSt = this.part(w, "price", ctx);
        const dSt = this.part(w, "description", ctx);
        const anyPic = rows.some((r) => asImage(r.image as never));
        const trs = rows.map((r, i) => {
          const title = str(r.title).trim();
          const price = str(r.price).trim();
          const desc = str(r.description).trim();
          const img = asImage(r.image as never);
          const href = this.href(linkOf(r.link), w.id, title);
          const pad = i === rows.length - 1 ? 0 : gap;
          this.say(`${title}${price ? `: ${price}` : ""}${href ? ` (${href})` : ""}`);
          if (desc) this.say(`  ${desc}`);
          const pic = anyPic ? `<td valign="${va}" width="${iw + 12}" style="padding:0 12px ${pad}px 0">${img ? this.img({ ...img, alt: img.alt || title }, w.id, ctx, { maxW: iw, annotate: false }).replace("margin:0 0 16px", "margin:0") : ""}</td>` : "";
          return `<tr>${pic}<td valign="${va}" style="padding:0 0 ${pad}px"><span style="${decl(["font-weight:700", tSt])}">${href ? `<a href="${esc(href)}" style="color:inherit;text-decoration:none">${esc(title)}</a>` : esc(title)}</span>${desc ? `<br><span style="${decl([`color:${ctx.ink.muted}`, "font-size:14px", dSt])}">${esc(desc)}</span>` : ""}</td><td align="right" valign="${va}" style="${decl([`padding:0 0 ${pad}px 12px`, "font-weight:700", "white-space:nowrap", pSt])}">${esc(price)}</td></tr>`;
        }).join("");
        this.say("");
        return `<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="${decl(["margin:0 0 16px", own])}"${this.a(w.id)}>${trs}</table>`;
      }
      case "html": {
        // Your own HTML, as typed, minus what an inbox must never run (scripts, frames, on-click code).
        const raw = str(c.code ?? "");
        const safe = emailOwnHtml(raw);
        if (!safe.replace(/<!--[\s\S]*?-->/g, "").trim()) return this.o.annotate ? this.hint("Raw HTML: paste your code in the panel on the right.", w.id, ctx) : "";
        this.note("raw-html", w.id, `${safe.length} characters of your own HTML go in as typed. Look at it in the inbox preview before you send.`);
        this.say(textOf(safe));
        this.say("");
        return `<div${own ? ` style="${own}"` : ""}${this.a(w.id)}>${safe}</div>`;
      }
      case "product-cards": {
        const rows = (Array.isArray(c.items) ? (c.items as Record<string, unknown>[]) : (def.slots.items?.default as Record<string, unknown>[]) ?? []).filter((r) => str(r.title) || str(r.price) || str(r.text) || asImage(r.image as never));
        if (!rows.length) return this.o.annotate ? this.hint("Add your first card: press + Add a card, or Add from my shop, in the panel on the right. Nothing is sent until there is one.", w.id, ctx) : "";
        const per = Math.max(1, Math.min(2, Number(opt("columns")) || 2));
        return this.cardGrid(rows, per, ctx, w.id, own, (r, colW) => {
          const title = str(r.title);
          const price = str(r.price);
          const text = str(r.text);
          const tags = str(r.tags).split(",").map((t) => t.trim()).filter(Boolean);
          const btn = str(r.button);
          const img = asImage(r.image as never);
          this.say(`${title}${price ? `: ${price}` : ""}`);
          if (text) this.say(text);
          let out = img ? this.img({ ...img, alt: img.alt || title }, w.id, { ...ctx, colW }, { annotate: false }) : "";
          if (title) out += `<h3 style="${decl(["margin:0 0 4px", `font-family:${esc(ctx.headFont)}`, "font-size:18px", "line-height:1.3", `font-weight:${ctx.headWeight}`, this.part(w, "title", ctx)])}">${esc(title)}</h3>`;
          if (price) out += `<p style="${decl(["margin:0 0 6px", "font-weight:700", "font-size:18px", this.part(w, "price", ctx)])}">${esc(price)}</p>`;
          if (text) out += `<p style="${decl(["margin:0 0 8px", `color:${ctx.ink.muted}`, this.part(w, "text", ctx)])}">${esc(text)}</p>`;
          if (tags.length) out += `<p style="margin:0 0 10px;font-size:12px;color:${ctx.ink.muted}">${tags.map(esc).join(" &middot; ")}</p>`;
          if (btn) out += this.button(btn, linkOf(r.link), "primary", "s", undefined, w.id, { ...ctx, colW }, false);
          this.say("");
          return out;
        });
      }
      case "email-posts": {
        const rows = (Array.isArray(c.posts) ? (c.posts as Record<string, unknown>[]) : []).filter((r) => str(r.title).trim());
        if (!rows.length) return this.o.annotate ? this.hint("Add your first story: press + Add a story in the panel on the right. Nothing is sent until there is one.", w.id, ctx) : "";
        const on = (k: string) => opt(k) !== false;
        const more = str(c.more ?? def.slots.more?.default) || "Read more";
        const per = Math.max(1, Math.min(2, Number(opt("columns")) || 1));
        return this.cardGrid(rows, per, ctx, w.id, own, (r, colW) => {
          const title = str(r.title).trim();
          const sum = on("showExcerpt") ? str(r.excerpt).trim() : "";
          const date = on("showDate") ? str(r.date).trim() : "";
          const img = on("showImage") ? asImage(r.image as never) : null;
          const link = linkOf(r.link);
          const href = this.href(link, w.id, title);
          this.say(`${title}${href ? `: ${href}` : ""}`);
          if (sum) this.say(sum);
          this.say("");
          let out = img ? this.img({ ...img, alt: img.alt || title }, w.id, { ...ctx, colW }, { link: href ? link : null, annotate: false }) : "";
          out += `<h3 style="${decl(["margin:0 0 4px", `font-family:${esc(ctx.headFont)}`, "font-size:19px", "line-height:1.3", `font-weight:${ctx.headWeight}`, this.part(w, "title", ctx)])}">${href ? `<a href="${esc(href)}" style="color:inherit;text-decoration:none">${esc(title)}</a>` : esc(title)}</h3>`;
          if (date) out += `<p style="margin:0 0 6px;font-size:12px;color:${ctx.ink.muted}">${esc(date)}</p>`;
          if (sum) out += `<p style="${decl(["margin:0 0 8px", this.part(w, "text", ctx)])}">${esc(sum)}</p>`;
          if (href && on("showMore")) out += `<p style="margin:0 0 16px"><a href="${esc(href)}" style="${decl([`color:${ctx.ink.action}`, "font-weight:700", "text-decoration:none", this.part(w, "link", ctx)])}">${esc(more)} &rarr;</a></p>`;
          return out;
        });
      }
      case "email-footer": {
        this.hasFooter = true;
        const line = (k: string) => str(c[k] ?? def.slots[k]?.default);
        const unsub = line("unsubscribe") || "Unsubscribe";
        const p = (t: string) => (t ? `<p style="margin:0 0 6px">${esc(t)}</p>` : "");
        this.text.push("", line("business"), line("address"), line("why"), `${unsub}: ${UNSUBSCRIBE_TOKEN}`);
        this.links.push({ id: w.id, href: UNSUBSCRIBE_TOKEN, text: unsub });
        return `<div class="em" style="${decl([`color:${ctx.ink.muted}`, "font-size:12px", "line-height:1.5", "text-align:center", own])}"${this.a(w.id)}>${p(line("business"))}${p(line("address"))}${p(line("why"))}<p style="margin:0"><a href="${UNSUBSCRIBE_TOKEN}" style="color:${ctx.ink.muted};text-decoration:underline">${esc(unsub)}</a></p></div>`;
      }
      default:
        return "";
    }
  }

  /** A dashed line only the author sees while editing (never in a sent email). */
  private hint(words: string, id: string, ctx: Ctx): string {
    return `<p style="margin:0 0 16px;padding:16px;border:1px dashed ${ctx.ink.line};text-align:center;color:${ctx.ink.muted};font-size:13px"${this.a(id)}>${esc(words)}</p>`;
  }

  /** Cards in rows of `per` cells that stack on a phone (.ecol), as a Box side by side does. */
  private cardGrid(rows: Record<string, unknown>[], per: number, ctx: Ctx, id: string, own: string, card: (r: Record<string, unknown>, colW: number) => string): string {
    if (per <= 1) return `<div style="${decl(["margin:0 0 16px", own])}"${this.a(id)}>${rows.map((r) => `<div style="margin:0 0 20px">${card(r, ctx.colW)}</div>`).join("")}</div>`;
    const w = Math.floor((ctx.colW - GAP * (per - 1)) / per);
    this.multiColumn = true;
    let trs = "";
    for (let i = 0; i < rows.length; i += per) {
      const cells = rows.slice(i, i + per);
      trs += `<tr>${cells.map((r, n) => { const last = n === per - 1; return `<td class="ecol" width="${w + (last ? 0 : GAP)}" valign="top" style="${decl([`width:${w + (last ? 0 : GAP)}px`, last ? "" : `padding-right:${GAP}px`, "padding-bottom:16px"])}">${card(r, w)}</td>`; }).join("")}</tr>`;
    }
    return `<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="${decl(["margin:0 0 16px", own])}"${this.a(id)}>${trs}</table>`;
  }

  /**
   * Children side by side (a Box or a column set to a row), as a one-row
   * table: Outlook has no flex. The cells stack on a phone (.ecol).
   */
  private rowTable(items: WidgetNode[], ctx: Ctx, o: { gap: number; valign: string; perRow?: number; style?: string; id?: string }): string {
    const per = Math.max(1, o.perRow ?? items.length);
    const avail = ctx.colW - o.gap * (per - 1);
    const w = Math.floor(avail / per);
    const rows: WidgetNode[][] = [];
    for (let i = 0; i < items.length; i += per) rows.push(items.slice(i, i + per));
    this.multiColumn = true;
    const trs = rows.map((r) => `<tr>${r.map((x, i) => {
      const last = i === per - 1 || i === r.length - 1;
      return `<td class="ecol" width="${w + (last ? 0 : o.gap)}" valign="${o.valign}" style="${decl([`width:${w + (last ? 0 : o.gap)}px`, last ? "" : `padding-right:${o.gap}px`])}">${this.widget(x, { ...ctx, colW: w })}</td>`;
    }).join("")}</tr>`).join("");
    return `<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0"${o.style ? ` style="${o.style}"` : ""}${o.id ? this.a(o.id) : ""}>${trs}</table>`;
  }

  /** A Box (Elementor's Container) in an inbox: a row is a table, a grid is rows of cells, a column is its children in order. */
  private box(w: WidgetNode, ctx: Ctx, own: string, opt: (k: string) => string | number | boolean): string {
    const dir = String(opt("direction"));
    const kids = [...(w.children ?? [])];
    if (opt("reverse") === true && dir !== "grid") kids.reverse();
    const gap = Math.max(0, Math.min(120, Number(opt("gap")) || 0));
    const valign = ({ start: "top", center: "middle", end: "bottom", stretch: "top" } as Record<string, string>)[String(opt("align"))] ?? "top";
    if (!kids.length) return this.o.annotate ? `<p style="margin:0 0 16px;padding:16px;border:1px dashed ${ctx.ink.line};text-align:center;color:${ctx.ink.muted};font-size:13px"${this.a(w.id)}>Drop widgets in this box</p>` : "";
    if (dir === "row" || dir === "grid") {
      const per = dir === "grid" ? Math.max(1, Math.min(6, Number(opt("columns")) || 2)) : kids.length;
      return this.rowTable(kids, ctx, { gap, valign, perRow: per, style: decl(["margin:0 0 16px", own]) || undefined, id: w.id });
    }
    const inner = kids.map((k) => this.widget(k, ctx)).join("");
    return `<div${own ? ` style="${own}"` : ""}${this.a(w.id)}>${inner}</div>`;
  }

  private column(c: Column, ctx: Ctx): string {
    // A column set to lay its widgets side by side (Container direction row) draws them as a row of cells.
    const row = c.flex ? (c.flex.direction ?? (c.layout === "row" ? "row" : "column")) === "row" : false;
    const list = c.flex?.reverse ? [...c.widgets].reverse() : c.widgets;
    if (row && list.length > 1) {
      const valign = ({ start: "top", center: "middle", end: "bottom", stretch: "top" } as Record<string, string>)[c.flex?.align ?? "start"] ?? "top";
      return this.rowTable(list, ctx, { gap: typeof c.flex?.gap === "number" ? c.flex.gap : GAP, valign });
    }
    return list.map((w) => this.widget(w, ctx)).join("");
  }

  section(s: Section): string {
    if (s.audience === "internal" && !this.o.annotate) return "";
    const st = s.style?.base ?? {};
    const ink = s.invert ? inkFor(this.doc, this.kit, true) : this.ink;
    const bg = st.background ? darkSafe(ink.color(st.background, ink.card)) : s.invert ? ink.bg : "";
    const text = st.color ? darkSafe(ink.color(st.color, ink.text)) : s.invert ? ink.text : "";
    const top = num(st.padding?.top) ? st.padding!.top : EMAIL_PAD_Y;
    const bottom = num(st.padding?.bottom) ? st.padding!.bottom : EMAIL_PAD_Y;
    // A band with its own colors keeps them in dark mode; the rest follow the reader's scheme.
    const own = !!(bg || text);
    const tdStyle = decl([top === bottom ? `padding:${top}px ${EMAIL_PAD_X}px` : `padding:${top}px ${EMAIL_PAD_X}px ${bottom}px`, bg ? `background:${bg}` : "", text ? `color:${text}` : "", st.align ? `text-align:${st.align}` : ""]);
    const shape = PRESET_SHAPE[this.doc.theme.preset] ?? PRESET_SHAPE.simple;
    const ctx: Ctx = {
      ink, headFont: this.headFont, bodyFont: this.bodyFont,
      radius: parseInt(shape.radius, 10) || 0, headWeight: Math.min(800, parseInt(shape["heading-weight"], 10) || 700),
      colW: EMAIL_INNER, sectionText: text || ink.text,
    };
    const cols0 = s.columns.filter((c) => c.widgets.length || this.o.annotate);
    const cols = s.flex?.reverse ? [...cols0].reverse() : cols0;
    let inner: string;
    if (s.flex?.direction === "column" && cols.length > 1) {
      // Columns set to sit under each other: each column in turn, full width.
      inner = cols.map((c) => `<div${this.a(c.id)}>${this.column(c, ctx)}</div>`).join("");
    } else if (cols.length <= 1) {
      inner = cols.length ? this.column(cols[0], ctx) : "";
      // The builder's hint in an empty section (never sent).
      if (this.o.annotate && !inner && cols[0]) inner = `<p style="margin:0;color:${ctx.ink.muted};font-size:13px"${this.a(cols[0].id)}>Add a widget here</p>`;
    } else {
      this.multiColumn = true;
      const spans = cols.map((c) => (num(c.span) && c.span > 0 ? Math.min(12, c.span) : 1));
      const total = spans.reduce((a, b) => a + b, 0);
      const avail = EMAIL_INNER - GAP * (cols.length - 1);
      const widths = spans.map((x) => Math.floor((avail * x) / total));
      inner = `<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0"><tr>${cols.map((c, i) => {
        const pad = i < cols.length - 1 ? `padding-right:${GAP}px` : "";
        // The builder's hint in an empty column (never sent): somewhere to drop a widget.
        const html = this.column(c, { ...ctx, colW: widths[i] }) || (this.o.annotate ? `<p style="margin:0;padding:16px 8px;border:1px dashed ${ctx.ink.line};text-align:center;color:${ctx.ink.muted};font-size:13px">Drop a widget here</p>` : "");
        return `<td class="ecol" width="${widths[i] + (i < cols.length - 1 ? GAP : 0)}" valign="top" style="${decl([`width:${widths[i] + (i < cols.length - 1 ? GAP : 0)}px`, pad])}"${this.a(c.id)}>${html}</td>`;
      }).join("")}</tr></table>`;
    }
    this.say("");
    const hide = this.hideClass(s.style);
    const cls = [own ? "" : "et", hide].filter(Boolean).join(" ");
    return `<tr><td${cls ? ` class="${cls}"` : ""}${bg ? ` bgcolor="${bg}"` : ""} style="${tdStyle}"${this.a(s.id)}>${inner}</td></tr>`;
  }

  compile(): CompiledEmail {
    const doc = this.doc;
    const meta = doc.email ?? {};
    // The subject is the author's: an empty one is a stop in the checks, never filled from the design's name.
    const subject = str(meta.subject).trim();
    const preheader = str(meta.preheader);
    const rows = doc.sections.map((s) => this.section(s)).join("");
    const ink = this.ink;
    const lightTheme = doc.theme.scheme === "light";
    const dark = lightTheme ? inkFor(doc, this.kit, true) : null;

    // The only CSS that cannot be inline: phones stack columns; dark mode swaps the base colors.
    let css = "";
    if (this.multiColumn) css += `@media (max-width:620px){.ecol{display:block!important;width:100%!important;padding:0 0 8px!important}}`;
    if (this.hidePhone) css += `@media (max-width:620px){.ehp{display:none!important;max-height:0!important;overflow:hidden!important}}`;
    if (this.hideDesktop) css += `@media (min-width:621px){.ehd{display:none!important}}`;
    if (dark) {
      const d = `.eb{background:${dark.bg}!important}.ec{background:${dark.card}!important}.et{color:${dark.text}!important}.em{color:${dark.muted}!important}`;
      css += `@media (prefers-color-scheme:dark){${d}}`;
      // Outlook.com's dark mode marks the body instead of using the media query.
      css += d.replace(/\.(e[bcmt])\{/g, "[data-ogsc] .$1{").replace(/\[data-ogsc\] \.(e[bc])\{/g, "[data-ogsb] .$1{");
    }
    const webFonts = !!meta.webFonts;
    const fontsLink = webFonts ? googleFontsLink(this.kit) : "";
    const head = [
      '<meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width,initial-scale=1">',
      '<meta name="x-apple-disable-message-reformatting">',
      `<meta name="color-scheme" content="${lightTheme ? "light dark" : "dark"}">`,
      `<meta name="supported-color-schemes" content="${lightTheme ? "light dark" : "dark"}">`,
      `<title>${esc(subject || doc.title || "")}</title>`,
      fontsLink,
      fontsLink ? `<!--[if mso]><style>body,table,td,p,a,h1,h2,h3{font-family:Arial,Helvetica,sans-serif!important}</style><![endif]-->` : "",
      css ? `<style>${minCss(css)}</style>` : "",
    ].join("");
    // The preview text, then filler so the body's first words do not trail after it.
    const pre = preheader ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${esc(preheader)}${"&#847;&zwnj;&nbsp;".repeat(12)}</div>` : "";
    const body = [
      `<body class="eb" style="margin:0;padding:0;background:${ink.bg}">`,
      pre,
      `<table role="presentation" class="eb" width="100%" border="0" cellpadding="0" cellspacing="0" bgcolor="${ink.bg}" style="background:${ink.bg}"><tr><td align="center" style="padding:24px 8px">`,
      `<!--[if mso]><table role="presentation" width="${EMAIL_WIDTH}" border="0" cellpadding="0" cellspacing="0"><tr><td><![endif]-->`,
      `<table role="presentation" class="ec" width="100%" border="0" cellpadding="0" cellspacing="0" bgcolor="${ink.card}" style="${decl([`max-width:${EMAIL_WIDTH}px`, `background:${ink.card}`, `color:${ink.text}`, `font-family:${esc(this.bodyFont)}`, "font-size:16px", "line-height:1.6", "border-radius:8px"])}">${rows}</table>`,
      `<!--[if mso]></td></tr></table><![endif]-->`,
      `</td></tr></table></body>`,
    ].join("");
    const html = `<!doctype html><html lang="en"><head>${head}</head>${body}</html>`;
    const text = this.text.join("\n").split("\n").map((l) => l.trimEnd()).join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
    const order = Object.keys(WIDGETS);
    return {
      html, text, subject, preheader,
      htmlBytes: byteLength(html), textBytes: byteLength(text),
      images: this.images, links: this.links, textChars: this.bodyChars,
      dropped: this.dropped, notes: this.notes, hasFooter: this.hasFooter, multiColumn: this.multiColumn,
      types: order.filter((t) => this.used.has(t)),
    };
  }
}

export function compileEmail(doc: DesignDoc, o: EmailCompileOptions = {}): CompiledEmail {
  return new EmailCompiler(doc, o).compile();
}

/** What is sent, with the preview's annotations taken out (the determinism test checks they are the only difference). */
export function stripEmailAnnotations(html: string): string {
  return html.replace(/ data-ds-id="[^"]*"/g, "");
}
