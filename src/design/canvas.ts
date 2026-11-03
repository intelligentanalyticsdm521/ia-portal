/**
 * design/canvas.ts — the engine's CANVAS output (phase 3): Design Studio, Logo
 * and Social documents compile to one SVG.
 *
 * A canvas document is a fixed size (px, or inches/mm for print, plus bleed);
 * each widget carries a frame (x, y, w, h, rotation) instead of flowing in
 * columns. SVG because:
 *   · a logo must be vector (it is printed on a van and shown at 16 px);
 *   · a print PDF from SVG is vector at any resolution (the browser prints it);
 *   · PNG/JPG come from drawing the same SVG on a canvas at any scale.
 *
 * Colors are resolved to literal values here (a standalone SVG file has no
 * page to inherit CSS variables from); tokens still follow the brand kit and
 * the theme at compile time, so a theme switch restyles and keeps content.
 * Deterministic, like the page compiler.
 */
import { NEUTRAL_BRAND_KIT, fontStack, type BrandKit } from "../lib/brandKit";
import { esc, safeSrc, textOf } from "./html";
import { iconName, svgIcon } from "./icons";
import { qrEncode, qrPath } from "./qr";
import type { DesignDoc, Frame, PageSize, StyleProps, ThemeRef, WidgetNode } from "./schema";
import { contrastRatio, inkOn } from "./tokens";
import { paletteFor } from "./themes";
import { asImage } from "./images";
import { linkOf } from "./widgets/basic";

const DPI = 96;

export function toPx(v: number, unit: PageSize["unit"]): number {
  return unit === "in" ? v * DPI : unit === "mm" ? (v * DPI) / 25.4 : v;
}

export interface CanvasBox {
  /** Trim size in px. */
  width: number;
  height: number;
  /** Bleed on each side, px. */
  bleed: number;
}

export function canvasBox(doc: DesignDoc): CanvasBox {
  const s = doc.size ?? { width: 1080, height: 1080, unit: "px" as const };
  return { width: Math.round(toPx(s.width, s.unit)), height: Math.round(toPx(s.height, s.unit)), bleed: Math.round(toPx(s.bleed ?? 0, s.unit)) };
}

/** Token → literal color, for this theme and kit. */
export function colorResolver(theme: ThemeRef, kit: BrandKit): (v: string | undefined, fallback?: string) => string {
  const p = paletteFor(theme);
  const ratio = contrastRatio(kit.colours.primary, p.bg);
  const action = theme.useBrandColors !== false && (ratio === null || ratio >= 4.5) ? kit.colours.primary : p.accent;
  const map: Record<string, string> = {
    "@primary": kit.colours.primary, "@secondary": kit.colours.secondary, "@brand-accent": kit.colours.accent, "@brand-text": kit.colours.text,
    "@action": action, "@on-action": inkOn(action), "@accent": p.accent, "@accent-2": p["filter-active"], "@text": p["text-primary"],
    "@muted": p["text-secondary"], "@bg": p.bg, "@surface": p.card, "@border": p.border, "@white": "#ffffff", "@transparent": "none",
    "@cat-1": p["cat-1"], "@cat-2": p["cat-2"], "@cat-3": p["cat-3"], "@cat-4": p["cat-4"], "@cat-5": p["cat-5"], "@cat-6": p["cat-6"],
  };
  const LIT = /^(#[0-9a-fA-F]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg]+\)|none|white|black)$/;
  return (v, fallback = "#000000") => {
    if (!v) return fallback;
    const s = String(v).trim();
    if (s.startsWith("@")) return map[s] ?? fallback;
    return LIT.test(s) ? s : fallback;
  };
}

/**
 * How wide a line of words is in a real font (parity spec item 22, K14): the
 * builder hands one in (the browser's own text measuring), so the lines break
 * where the drawn letters do. Absent (the server, tests): the estimate.
 */
export type TextMeasure = (text: string, font: { family: string; size: number; weight: number }) => number;

export interface SvgCtx {
  color: ReturnType<typeof colorResolver>;
  font: (f: string | undefined) => string;
  measure?: TextMeasure;
  kit: BrandKit;
  annotate: boolean;
  /** Images seen, for the exporter to inline. */
  images: string[];
}

/* ── Text: wrapped lines with an estimate of glyph width ─────────────────── */

/** Average advance of a glyph as a share of the font size (Latin, sans). */
const ADVANCE = 0.55;

/** A glyph's estimated advance for a name: wider in CAPITALS and in heavy weights. */
export function markAdvance(upper: boolean, weight: number): number {
  return ADVANCE * (upper ? 1.12 : 1) * (weight >= 700 ? 1.1 : 1);
}

export function wrapLines(text: string, fontSize: number, width: number, upper = false, spacingEm = 0): string[] {
  const per = fontSize * (ADVANCE * (upper ? 1.12 : 1) + spacingEm);
  const max = Math.max(1, Math.floor(width / Math.max(1, per)));
  const out: string[] = [];
  for (const para of text.split(/\n/)) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      if (!line) line = word;
      else if ((line + " " + word).length <= max) line += " " + word;
      else { out.push(line); line = word; }
    }
    out.push(line);
  }
  return out;
}

/**
 * Lines that fit `width` when each is as wide as `widthOf` says (the real
 * font): words stay whole, a word wider than the box gets a line of its own.
 */
export function wrapMeasured(text: string, width: number, widthOf: (line: string) => number): string[] {
  const out: string[] = [];
  for (const para of text.split(/\n/)) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      if (!line) line = word;
      else if (widthOf(`${line} ${word}`) <= width + 0.5) line += ` ${word}`;
      else { out.push(line); line = word; }
    }
    out.push(line);
  }
  return out;
}

function textBlock(text: string, f: Frame, st: StyleProps, ctx: SvgCtx, defaults: { size: number; weight: number; font: string; color: string }): string {
  const size = typeof st.fontSize === "number" ? st.fontSize : defaults.size;
  const weight = typeof st.fontWeight === "number" ? st.fontWeight : defaults.weight;
  const lh = typeof st.lineHeight === "number" ? st.lineHeight : 1.2;
  const upper = st.textTransform === "uppercase";
  const spacing = typeof st.letterSpacing === "number" ? st.letterSpacing : 0;
  const shown = upper ? text.toUpperCase() : text;
  const family = ctx.font(st.fontFamily ?? defaults.font);
  // The real font when the builder can measure it (letter spacing adds after every letter); else the estimate.
  const m = ctx.measure;
  const lines = m ? wrapMeasured(shown, f.w, (l) => m(l, { family, size, weight }) + spacing * l.length) : wrapLines(shown, size, f.w, upper, spacing / Math.max(1, size));
  const align = st.align ?? "left";
  const anchor = align === "center" ? "middle" : align === "right" ? "end" : "start";
  const x = align === "center" ? f.w / 2 : align === "right" ? f.w : 0;
  const fill = ctx.color(st.color, ctx.color(defaults.color));
  const tspans = lines.map((l, i) => `<tspan x="${r(x)}" dy="${i === 0 ? r(size * 0.9) : r(size * lh)}">${esc(l)}</tspan>`).join("");
  return `<text font-family="${esc(ctx.font(st.fontFamily ?? defaults.font))}" font-size="${r(size)}" font-weight="${weight}" fill="${esc(fill)}" text-anchor="${anchor}"${spacing ? ` letter-spacing="${r(spacing)}"` : ""}>${tspans}</text>`;
}

const r = (n: number) => String(Math.round(n * 100) / 100);

function shapePath(kind: string, w: number, h: number, radius: number): string {
  switch (kind) {
    case "ellipse": return `<ellipse cx="${r(w / 2)}" cy="${r(h / 2)}" rx="${r(w / 2)}" ry="${r(h / 2)}"`;
    case "triangle": return `<path d="M${r(w / 2)} 0L${r(w)} ${r(h)}H0Z"`;
    case "line": return `<path d="M0 ${r(h / 2)}H${r(w)}"`;
    case "star": {
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI / 5) * i - Math.PI / 2;
        const rr = i % 2 === 0 ? 1 : 0.45;
        pts.push(`${r(w / 2 + (w / 2) * rr * Math.cos(a))} ${r(h / 2 + (h / 2) * rr * Math.sin(a))}`);
      }
      return `<path d="M${pts.join("L")}Z"`;
    }
    default: return `<rect width="${r(w)}" height="${r(h)}" rx="${r(radius)}"`;
  }
}

/** One widget as SVG, drawn at the origin of its frame. */
export function widgetSvg(wd: WidgetNode, f: Frame, ctx: SvgCtx): string {
  const st: StyleProps = wd.style?.base ?? {};
  const c = wd.content ?? {};
  const o = wd.options ?? {};
  switch (wd.type) {
    case "heading": {
      const lv = String(o.level ?? "h2");
      const size = lv === "h1" ? 64 : lv === "h2" ? 48 : lv === "h3" ? 34 : 26;
      return textBlock(String(c.text ?? ""), f, st, ctx, { size, weight: 800, font: "heading", color: "@text" });
    }
    case "text":
      return textBlock(textOf(c.body), f, st, ctx, { size: 22, weight: 400, font: "body", color: "@text" });
    case "text-mark": {
      const weight = Number(o.weight ?? 800);
      const upper = o.case === "upper";
      const spacingEm = Number(o.spacing ?? 2) / 100;
      const tag = String(c.tagline ?? "");
      const markWords = upper ? String(c.text ?? "").toUpperCase() : String(c.text ?? "");
      // Fit the name to the box: by the real font's width when measured, else the estimate.
      const per100 = ctx.measure && markWords ? (ctx.measure(markWords, { family: ctx.font(st.fontFamily ?? "heading"), size: 100, weight }) + spacingEm * 100 * markWords.length) / 100 : 0;
      // The estimate (no measure: the template picker's previews) allows for
      // capitals and heavy letters, which run wider than the average glyph:
      // a long name in CAPITALS overflowed the Badge and Emblem starters
      // (Media Studio > Templates, dev copy, 3 Nov 2026).
      const fitW = per100 > 0 ? f.w / per100 : (f.w * 0.94) / Math.max(1, String(c.text ?? "").length * (markAdvance(upper, weight) + spacingEm));
      const nameSize = typeof st.fontSize === "number" ? st.fontSize : Math.max(12, Math.min(f.h * (tag ? 0.62 : 0.8), fitW));
      const fill = ctx.color(st.color, ctx.color("@text"));
      const name = upper ? String(c.text ?? "").toUpperCase() : String(c.text ?? "");
      const align = st.align ?? "left";
      const anchor = align === "center" ? "middle" : align === "right" ? "end" : "start";
      const x = align === "center" ? f.w / 2 : align === "right" ? f.w : 0;
      const main = `<text x="${r(x)}" y="${r(nameSize * 0.9)}" font-family="${esc(ctx.font(st.fontFamily ?? "heading"))}" font-size="${r(nameSize)}" font-weight="${weight}" letter-spacing="${r(spacingEm * nameSize)}" fill="${esc(fill)}" text-anchor="${anchor}">${esc(name)}</text>`;
      const sub = tag ? `<text x="${r(x)}" y="${r(nameSize * 0.9 + nameSize * 0.5)}" font-family="${esc(ctx.font("body"))}" font-size="${r(nameSize * 0.32)}" fill="${esc(ctx.color("@muted"))}" text-anchor="${anchor}">${esc(tag)}</text>` : "";
      return main + sub;
    }
    case "shape": {
      const fill = ctx.color(String(o.fill ?? "@action"), "none");
      const stroke = o.stroke ? ctx.color(String(o.stroke), "none") : "none";
      const sw = Number(o.strokeWidth ?? 0);
      const kind = String(o.kind ?? "rect");
      return `${shapePath(kind, f.w, f.h, Number(o.radius ?? 0))} fill="${kind === "line" ? "none" : esc(fill)}" stroke="${esc(kind === "line" ? (stroke === "none" ? fill : stroke) : stroke)}" stroke-width="${kind === "line" ? Math.max(1, sw || 4) : sw}"/>`;
    }
    case "image":
    case "site-logo": {
      const img = asImage(c.image) ?? (wd.type === "site-logo" && ctx.kit.logo_url ? { src: ctx.kit.logo_url, alt: "Logo" } : null);
      if (!img) return "";
      const src = safeSrc(img.src);
      ctx.images.push(src);
      const fit = o.fit === "cover" ? "xMidYMid slice" : "xMidYMid meet";
      return `<image href="${esc(src)}" width="${r(f.w)}" height="${r(f.h)}" preserveAspectRatio="${fit}"${typeof st.radius === "number" && st.radius > 0 ? ` clip-path="inset(0 round ${st.radius}px)"` : ""}/>`;
    }
    case "icon": {
      const size = Math.min(f.w, f.h);
      const fill = ctx.color(st.color, ctx.color("@action"));
      const icon = svgIcon(c.icon && typeof c.icon === "object" ? c.icon : iconName(c.icon), size).replace("<svg", `<svg x="${r((f.w - size) / 2)}" y="${r((f.h - size) / 2)}" style="color:${fill}"`).replace(/stroke="currentColor"/, `stroke="${esc(fill)}"`);
      return icon;
    }
    case "qr-code": {
      const m = qrEncode(String(c.url || " "), (["L", "M", "Q", "H"].includes(String(o.level)) ? o.level : "M") as "L" | "M" | "Q" | "H");
      const total = m.size + 8;
      const side = Math.min(f.w, f.h);
      return `<svg x="${r((f.w - side) / 2)}" y="${r((f.h - side) / 2)}" width="${r(side)}" height="${r(side)}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#fff"/><path d="${qrPath(m)}" fill="${esc(ctx.color(st.color, "#000000"))}"/></svg>`;
    }
    case "button": {
      const fill = ctx.color(st.background, ctx.color("@action"));
      const ink = ctx.color(st.color, inkOn(fill.startsWith("#") ? fill : "#000000"));
      const rad = typeof st.radius === "number" ? st.radius : Math.min(12, f.h / 4);
      const size = typeof st.fontSize === "number" ? st.fontSize : Math.min(f.h * 0.42, 28);
      const label = String(c.label ?? "");
      void linkOf;
      return `<rect width="${r(f.w)}" height="${r(f.h)}" rx="${r(rad)}" fill="${esc(fill)}"/><text x="${r(f.w / 2)}" y="${r(f.h / 2 + size * 0.35)}" text-anchor="middle" font-family="${esc(ctx.font("body"))}" font-size="${r(size)}" font-weight="700" fill="${esc(ink)}">${esc(label)}</text>`;
    }
    case "divider":
      return `<path d="M0 ${r(f.h / 2)}H${r(f.w)}" stroke="${esc(ctx.color(st.color, ctx.color("@border")))}" stroke-width="${Number(o.weight ?? 2)}"/>`;
    case "icon-list": {
      const items = Array.isArray(c.items) ? (c.items as Record<string, unknown>[]) : [];
      const size = typeof st.fontSize === "number" ? st.fontSize : 22;
      const fill = ctx.color(st.color, ctx.color("@text"));
      return items.map((it, i) => `<circle cx="${r(size * 0.35)}" cy="${r(i * size * 1.6 + size * 0.6)}" r="${r(size * 0.18)}" fill="${esc(ctx.color("@action"))}"/><text x="${r(size)}" y="${r(i * size * 1.6 + size * 0.9)}" font-family="${esc(ctx.font("body"))}" font-size="${r(size)}" fill="${esc(fill)}">${esc(String(it.text ?? ""))}</text>`).join("");
    }
    default:
      return "";
  }
}

/** Types the canvas draws. The canvas modes' panels offer only these. */
export const CANVAS_TYPES = new Set(["heading", "text", "text-mark", "shape", "image", "site-logo", "icon", "qr-code", "button", "divider", "icon-list"]);

export interface CanvasOptions {
  kit?: BrandKit;
  annotate?: boolean;
  /** Leave the bleed out (screen exports) or in (print). Default: in when the size has bleed. */
  withBleed?: boolean;
  /** No background fill (a logo on transparent). */
  transparent?: boolean;
  /** Merge values for {{tokens}}. */
  data?: Record<string, string>;
  /** The browser's text measuring, so lines break where the real font does (item 22). */
  measure?: TextMeasure;
}

export interface CompiledCanvas {
  svg: string;
  /** Output size in px (trim, plus bleed when included). */
  width: number;
  height: number;
  box: CanvasBox;
  images: string[];
}

/** Every widget with a frame, in paint order (later = on top). */
export function canvasWidgets(doc: DesignDoc): WidgetNode[] {
  const out: WidgetNode[] = [];
  for (const s of doc.sections) for (const c of s.columns) for (const w of c.widgets) out.push(w);
  return out;
}

export function compileCanvas(doc: DesignDoc, o: CanvasOptions = {}): CompiledCanvas {
  const kit = o.kit ?? NEUTRAL_BRAND_KIT;
  const box = canvasBox(doc);
  const bleed = o.withBleed === false ? 0 : box.bleed;
  const W = box.width + bleed * 2;
  const H = box.height + bleed * 2;
  const color = colorResolver(doc.theme, kit);
  const ctx: SvgCtx = {
    color, kit, annotate: !!o.annotate, images: [], measure: o.measure,
    font: (f) => (f === "heading" ? fontStack(kit, "heading") : f === "body" || !f ? fontStack(kit, "body") : f),
  };
  const fill = (v: string) => (o.data ? v.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_m, k) => o.data![k] ?? "__________") : v);
  const sectionBg = doc.sections[0]?.style?.base?.background;
  const bg = o.transparent ? "" : `<rect x="0" y="0" width="${W}" height="${H}" fill="${esc(color(sectionBg, color("@bg")))}"/>`;
  const items = canvasWidgets(doc).map((w) => {
    if (!w.frame) return "";
    const f = w.frame;
    // Hidden (K5): not in the exports; faint in the editor so it can be found and shown again.
    if (f.hidden && !o.annotate) return "";
    const content = { ...w, content: JSON.parse(fill(JSON.stringify(w.content ?? {}))) } as WidgetNode;
    const inner = widgetSvg(content, f, ctx);
    if (!inner) return "";
    const rot = f.rotate ? ` rotate(${r(f.rotate)} ${r(f.w / 2)} ${r(f.h / 2)})` : "";
    const opv = f.hidden ? 0.25 : typeof f.opacity === "number" && f.opacity < 1 ? Math.max(0, f.opacity) : 1;
    const op = opv < 1 ? ` opacity="${r(opv)}"` : "";
    const ann = o.annotate ? ` data-ds-id="${esc(w.id)}"` : "";
    // An invisible hit box so a click anywhere in the frame selects it on the canvas.
    const hit = o.annotate ? `<rect width="${r(f.w)}" height="${r(f.h)}" fill="transparent"/>` : "";
    return `<g transform="translate(${r(f.x + bleed)} ${r(f.y + bleed)})${rot}"${op}${ann}>${hit}${inner}</g>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><title>${esc(doc.title)}</title>${bg}${items}</svg>`;
  return { svg, width: W, height: H, box, images: [...new Set(ctx.images)].sort() };
}

/** A page that shows (and prints) the canvas at its real size: the print PDF is vector. */
export function canvasPrintHtml(c: CompiledCanvas, doc: DesignDoc): string {
  const s = doc.size ?? { width: c.width, height: c.height, unit: "px" as const };
  const unit = s.unit === "px" ? "px" : s.unit;
  const bleed = s.bleed ?? 0;
  const w = s.width + 2 * bleed;
  const h = s.height + 2 * bleed;
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(doc.title)}</title><style>@page{size:${w}${unit} ${h}${unit};margin:0}html,body{margin:0;padding:0}svg{display:block;width:${w}${unit};height:${h}${unit}}</style></head><body>${c.svg}</body></html>`;
}
