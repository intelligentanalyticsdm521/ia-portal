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
import { gradientOfOptions, gradientOfStyle, svgGradient, type Gradient } from "./gradients";
import { shapeD, cropD, outlineD } from "./shapes";
import { asCurve, asEffect, backgroundBand, curvePath, effectPasses, mainPaint, type TextEffect } from "./textEffects";
import { hasLook, imageLook, imageLookSvg } from "./imageTools";
import { gridCells } from "./widgets/design";
import { chartMarks, chartRows, type ChartKind } from "./chart";
// Media Studio parity build (approved mockup, 16 Nov 2026): guides, carried font files, one-color pictures, words as shapes.
import { fontFacesFor, guidesSvg, oneColorFilter } from "./logoDraw";
import { glyphFontFor, wordsAlongPath, wordsPath } from "./glyphs";
import { asPattern, patternSvg } from "./patterns";
import { comboSvg, lineSvg, tableSvg } from "./widgets/canvasMore";
import { countdownSvg, mockupSvg, pickBoxSvg, productCardSvg, reviewCardSvg } from "./widgets/canvasApps";
import { drawingSvg } from "./widgets/drawing";
import { graphicSvg } from "./graphics";
import { caseOf, listed, textShapeOf, wavePath, type TextShape } from "./canvasText";
// Animate (approved Canvas mockup piece 14, 16 Nov 2026): a widget at a moment of its page (MP4, GIF, Present).
import { countUpContent, motionState } from "./animate";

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
  /** Font families the words use (their carried font files go in the SVG). */
  families?: Set<string>;
  /** Words as their letters' outlines where the font has been read (SVG and PDF downloads: the file needs no font). */
  outlineText?: boolean;
  /** The clock (a Countdown's numbers); absent: dashes, so a compile stays the same every time. */
  now?: number;
  /** Animate > Grow: how far the chart being drawn has grown (0 to 1); absent: all the way. */
  grow?: number;
}

/** Note a family the SVG uses, so its carried font file goes with it. */
function useFamily(ctx: SvgCtx, family: string): void {
  ctx.families?.add(family);
}

/**
 * One line of words as its letters' outlines (Words to shapes, Media Studio
 * 16 Nov 2026), or null when the downloads keep words as words: outlining is
 * off, or this font's file has not been read (the words stay words and the
 * carried font file draws them).
 */
function outlinedLine(ctx: SvgCtx, family: string, weight: number, size: number, spacing: number, line: string, x: number, y: number, anchor: string): string | null {
  if (!ctx.outlineText) return null;
  const font = glyphFontFor(family, weight);
  if (!font) return null;
  return wordsPath(font, line, size, { x, y, spacing, anchor: anchor === "middle" ? "middle" : anchor === "end" ? "end" : "start" });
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

/**
 * The ported text tools on the canvas (11 Nov 2026): the words painted with
 * their effect (copies behind, the words, a band behind), a text gradient,
 * and on a curve. `words(paint)` draws the <text> with the given paint
 * attributes; everything else is the same for every text widget.
 */
interface WordsPaint {
  id: string;
  size: number;
  /** The words' own color (resolved), or a gradient for them. */
  color: string;
  gradient: Gradient | null;
  effect: TextEffect;
  /** The Effect color, resolved; "" = the effect's own. */
  second: string;
  /** The band rectangles behind each line (Background), in frame px. */
  bands?: { x: number; y: number; w: number; h: number }[];
}

function paintWords(p: WordsPaint, ctx: SvgCtx, words: (paint: string) => string, extraDefs = ""): string {
  const defs: string[] = extraDefs ? [extraDefs] : [];
  let fill = p.color;
  if (p.gradient) {
    const gid = `tg-${p.id}`;
    defs.push(svgGradient(gid, p.gradient, (v) => ctx.color(v)));
    fill = `url(#${gid})`;
  }
  const out: string[] = [];
  const band = backgroundBand(p.effect, p.color, p.second || null);
  if (band && p.bands) for (const b of p.bands) out.push(`<rect x="${r(b.x)}" y="${r(b.y)}" width="${r(b.w)}" height="${r(b.h)}" rx="${r(p.size * 0.15)}" fill="${esc(band.fill)}"/>`);
  effectPasses(p.effect, p.size, p.color, p.second || null).forEach((pass, i) => {
    let filter = "";
    if (pass.blur > 0) {
      const fid = `tb-${p.id}-${i}`;
      defs.push(`<filter id="${esc(fid)}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${r(pass.blur)}"/></filter>`);
      filter = ` filter="url(#${esc(fid)})"`;
    }
    const move = pass.dx || pass.dy ? ` transform="translate(${r(pass.dx)} ${r(pass.dy)})"` : "";
    out.push(`<g${move} opacity="${r(pass.opacity)}"${filter}>${words(`fill="${esc(pass.fill)}"`)}</g>`);
  });
  const main = mainPaint(p.effect, p.size, fill, p.second || null);
  const strokeAttr = main.stroke ? ` stroke="${esc(main.stroke)}" stroke-width="${r(main.strokeWidth)}" stroke-linejoin="round" paint-order="stroke"` : "";
  out.push(words(`fill="${esc(main.fill)}"${strokeAttr}`));
  return `${defs.length ? `<defs>${defs.join("")}</defs>` : ""}${out.join("")}`;
}

/** Does this widget use any of the ported text tools? (Absent: the words draw as they always did.) */
function usesTextTools(o: Record<string, unknown>, st: StyleProps): boolean {
  return asEffect(o.effect) !== "none" || asCurve(o.curve) !== "none" || !!gradientOfStyle(st.textGradient);
}

/** Words on a curve (arc up, arc down, full circle): one line on a path, centered. */
function curvedWords(id: string, text: string, f: Frame, o: Record<string, unknown>, attrs: { family: string; size: number; weight: number; spacing: number; italic?: boolean }, ctx?: SvgCtx): { defs: string; words: (paint: string) => string } {
  const kind = asCurve(o.curve);
  const amount = Number(o.curveAmount ?? 50);
  const d = curvePath(kind, f.w, f.h, Number.isFinite(amount) ? amount : 50, attrs.size);
  const pid = `cv-${id}`;
  if (ctx) useFamily(ctx, attrs.family);
  // Words to shapes: each letter's outline set along the curve, as the words would sit on it.
  const font = ctx?.outlineText ? glyphFontFor(attrs.family, attrs.weight) : null;
  if (font) {
    const shape = wordsAlongPath(font, text, attrs.size, d, attrs.spacing);
    return { defs: "", words: (paint) => `<path d="${shape}" ${paint}/>` };
  }
  return {
    defs: `<path id="${esc(pid)}" d="${d}" fill="none"/>`,
    words: (paint) => `<text font-family="${esc(attrs.family)}" font-size="${r(attrs.size)}" font-weight="${attrs.weight}"${attrs.italic ? ` font-style="italic"` : ""} ${paint} text-anchor="middle"${attrs.spacing ? ` letter-spacing="${r(attrs.spacing)}"` : ""}><textPath href="#${esc(pid)}" xlink:href="#${esc(pid)}" startOffset="50%">${esc(text)}</textPath></text>`,
  };
}

function textBlock(text: string, f: Frame, st: StyleProps, ctx: SvgCtx, defaults: { size: number; weight: number; font: string; color: string }, wd?: WidgetNode): string {
  const size = typeof st.fontSize === "number" ? st.fontSize : defaults.size;
  const weight = typeof st.fontWeight === "number" ? st.fontWeight : defaults.weight;
  const lh = typeof st.lineHeight === "number" ? st.lineHeight : 1.2;
  const upper = st.textTransform === "uppercase";
  const spacing = typeof st.letterSpacing === "number" ? st.letterSpacing : 0;
  // Capitals, lowercase and Title Case (Canvas parity 16 Nov 2026), then a list's bullets or numbers in front of each line.
  const shown = listed(caseOf(text, st.textTransform), st.list);
  const family = ctx.font(st.fontFamily ?? defaults.font);
  const o0 = (wd?.options ?? {}) as Record<string, unknown>;
  // More shapes (Canvas parity 16 Nov 2026): the letters one under another, or the words along a wave. Curve wins when both are set.
  const shape = asCurve(o0.curve) === "none" ? textShapeOf(o0.textShape) : "none";
  if (wd && shape !== "none") return shapedWords(wd.id, shown, f, st, ctx, { family, size, weight, spacing, lh, color: ctx.color(st.color, ctx.color(defaults.color)), shape, amount: Number(o0.pathAmount ?? 50) });
  const italic = st.fontStyle === "italic" ? ` font-style="italic"` : "";
  // The real font when the builder can measure it (letter spacing adds after every letter); else the estimate.
  const m = ctx.measure;
  const lines = m ? wrapMeasured(shown, f.w, (l) => m(l, { family, size, weight }) + spacing * l.length) : wrapLines(shown, size, f.w, upper, spacing / Math.max(1, size));
  const align = st.align ?? "left";
  const anchor = align === "center" ? "middle" : align === "right" ? "end" : "start";
  const x = align === "center" ? f.w / 2 : align === "right" ? f.w : 0;
  const fill = ctx.color(st.color, ctx.color(defaults.color));
  useFamily(ctx, family);
  const tspans = lines.map((l, i) => `<tspan x="${r(x)}" dy="${i === 0 ? r(size * 0.9) : r(size * lh)}">${esc(l)}</tspan>`).join("");
  const o = o0;
  // Words to shapes (SVG and PDF downloads): every line as its letters' outlines, where the font has been read.
  const outlined = lines.map((l, i) => outlinedLine(ctx, family, weight, size, spacing, l, x, size * 0.9 + i * size * lh, anchor));
  const asText = (paint: string) => (outlined.every((d) => d !== null) ? `<path d="${outlined.join("")}" ${paint}/>` : `<text font-family="${esc(family)}" font-size="${r(size)}" font-weight="${weight}"${italic} ${paint} text-anchor="${anchor}"${spacing ? ` letter-spacing="${r(spacing)}"` : ""}>${tspans}</text>`);
  const widthOf = (l: string) => (m ? m(l, { family, size, weight }) + spacing * l.length : l.length * size * (ADVANCE * (upper ? 1.12 : 1)) + spacing * l.length);
  // Underline and strike (Canvas parity 16 Nov 2026): a line under or through each line of words, as wide as the words, in their color.
  const lineX = (l: string) => { const lw = widthOf(l); return { lw, lx: align === "center" ? (f.w - lw) / 2 : align === "right" ? f.w - lw : 0 }; };
  const deco = st.textDecoration === "underline" || st.textDecoration === "line-through" ? lines.map((l, i) => {
    if (!l.trim()) return "";
    const { lw, lx } = lineX(l);
    const base = size * 0.9 + i * size * lh;
    const t = Math.max(1, size * 0.06);
    const y = st.textDecoration === "underline" ? base + size * 0.12 : base - size * 0.3;
    return `<rect x="${r(lx)}" y="${r(y)}" width="${r(lw)}" height="${r(t)}" fill="${esc(fill)}"/>`;
  }).join("") : "";
  if (!wd || !usesTextTools(o, st)) return asText(`fill="${esc(fill)}"`) + deco;
  const effect = asEffect(o.effect);
  const paint: WordsPaint = { id: wd.id, size, color: fill, gradient: gradientOfStyle(st.textGradient), effect, second: o.effectColor ? ctx.color(String(o.effectColor), "") : "" };
  if (asCurve(o.curve) !== "none") {
    const c = curvedWords(wd.id, shown.replace(/\s*\n\s*/g, " "), f, o, { family, size, weight, spacing, italic: !!italic }, ctx);
    return paintWords(paint, ctx, c.words, c.defs);
  }
  // Background: a band behind each line, as wide as the line is.
  paint.bands = lines.map((l, i) => {
    const { lw, lx } = lineX(l);
    const top = i === 0 ? 0 : size * 0.9 + (i - 1) * size * lh + size * (lh - 1) + size * 0.1;
    return { x: lx - size * 0.25, y: (i === 0 ? 0 : top) - size * 0.05, w: lw + size * 0.5, h: size * 1.15 };
  });
  return paintWords(paint, ctx, asText) + deco;
}

/** Vertical words (one letter under another, centered) or words along a wave: one painted <text>, effects included. */
function shapedWords(id: string, text: string, f: Frame, st: StyleProps, ctx: SvgCtx, a: { family: string; size: number; weight: number; spacing: number; lh: number; color: string; shape: TextShape; amount: number }): string {
  useFamily(ctx, a.family);
  const italic = st.fontStyle === "italic" ? ` font-style="italic"` : "";
  const sp = a.spacing ? ` letter-spacing="${r(a.spacing)}"` : "";
  if (a.shape === "vertical") {
    // Each letter on its own line; a space is an empty line; the lines step by the letter's height.
    const chars = [...text.replace(/\s*\n\s*/g, " ")];
    const step = a.size * Math.max(0.9, Math.min(a.lh, 1.3));
    const t = chars.map((ch, i) => `<tspan x="${r(f.w / 2)}" dy="${i === 0 ? r(a.size * 0.9) : r(step)}">${ch === " " ? "&#160;" : esc(ch)}</tspan>`).join("");
    return `<text font-family="${esc(a.family)}" font-size="${r(a.size)}" font-weight="${a.weight}"${italic} fill="${esc(a.color)}" text-anchor="middle"${sp}>${t}</text>`;
  }
  const pid = `wv-${id}`;
  return `<defs><path id="${esc(pid)}" d="${wavePath(f.w, f.h, a.size, a.amount)}" fill="none"/></defs><text font-family="${esc(a.family)}" font-size="${r(a.size)}" font-weight="${a.weight}"${italic} fill="${esc(a.color)}" text-anchor="middle"${sp}><textPath href="#${esc(pid)}" xlink:href="#${esc(pid)}" startOffset="50%">${esc(text.replace(/\s*\n\s*/g, " "))}</textPath></text>`;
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
    default: {
      // The full set (design/shapes.ts, 11 Nov 2026 port): a 100 x 100 path stretched to the frame; the outline keeps its width.
      const d = shapeD(kind);
      if (d) return `<path d="${d}" transform="scale(${r(w / 100)} ${r(h / 100)})" vector-effect="non-scaling-stroke"`;
      return `<rect width="${r(w)}" height="${r(h)}" rx="${r(radius)}"`;
    }
  }
}

/**
 * The Text mark (the logo's lettering) and the Curved text (a Text mark that
 * starts bent): the name fitted to its box, its effect and curve, and the
 * tagline under it in its own font, letter spacing and color (Media Studio,
 * 16 Nov 2026). With outlining on, the letters are their outlines.
 */
function textMarkSvg(wd: WidgetNode, f: Frame, st: StyleProps, ctx: SvgCtx): string {
  const c = wd.content ?? {};
  const o = (wd.options ?? {}) as Record<string, unknown>;
  const curved = wd.type === "curved-text";
  const weight = Number(o.weight ?? (curved ? 700 : 800));
  const upper = (o.case ?? (curved ? "upper" : "none")) === "upper";
  const spacingEm = Number(o.spacing ?? (curved ? 18 : 2)) / 100;
  const tag = curved ? "" : String(c.tagline ?? "");
  const family = ctx.font(st.fontFamily ?? "heading");
  useFamily(ctx, family);
  const name = upper ? String(c.text ?? "").toUpperCase() : String(c.text ?? "");
  const mo: Record<string, unknown> = curved && asCurve(o.curve) === "none" ? { ...o, curve: "up" } : o;
  // Fit the name to the box: by the real font's width when measured, else the estimate.
  const per100 = ctx.measure && name ? (ctx.measure(name, { family, size: 100, weight }) + spacingEm * 100 * name.length) / 100 : 0;
  // The estimate (no measure: the template picker's previews) allows for
  // capitals and heavy letters, which run wider than the average glyph:
  // a long name in CAPITALS overflowed the Badge and Emblem starters
  // (Media Studio > Templates, dev copy, 3 Nov 2026).
  let nameSize: number;
  if (typeof st.fontSize === "number") nameSize = st.fontSize;
  else if (curved) {
    // Sized so the words fill most of the arc (or the circle).
    const kind = asCurve(mo.curve);
    const arc = kind === "circle" ? Math.PI * Math.min(f.w, f.h) * 0.8 : f.w * 0.95;
    nameSize = Math.max(8, Math.min(f.h * (kind === "circle" ? 0.16 : 0.45), arc / Math.max(1, [...name].length * (markAdvance(upper, weight) + spacingEm))));
  } else {
    const fitW = per100 > 0 ? f.w / per100 : (f.w * 0.94) / Math.max(1, String(c.text ?? "").length * (markAdvance(upper, weight) + spacingEm));
    nameSize = Math.max(12, Math.min(f.h * (tag ? 0.62 : 0.8), fitW));
  }
  const fill = ctx.color(st.color, ctx.color("@text"));
  const align = st.align ?? (curved ? "center" : "left");
  const anchor = align === "center" ? "middle" : align === "right" ? "end" : "start";
  const x = align === "center" ? f.w / 2 : align === "right" ? f.w : 0;
  const spacing = spacingEm * nameSize;
  const outlined = outlinedLine(ctx, family, weight, nameSize, spacing, name, x, nameSize * 0.9, anchor);
  const markText = (paint: string) => (outlined !== null
    ? `<path d="${outlined}" ${paint}/>`
    : `<text x="${r(x)}" y="${r(nameSize * 0.9)}" font-family="${esc(family)}" font-size="${r(nameSize)}" font-weight="${weight}" letter-spacing="${r(spacing)}" ${paint} text-anchor="${anchor}">${esc(name)}</text>`);
  let main = markText(`fill="${esc(fill)}"`);
  // Text effects, a text gradient and Curve (11 Nov 2026 port): badge lettering.
  // More shapes (Canvas parity 16 Nov 2026): the name one letter under another, or along a wave.
  const markShape: TextShape = asCurve(mo.curve) === "none" ? textShapeOf(mo.textShape) : "none";
  if (markShape !== "none") main = shapedWords(wd.id, name, f, st, ctx, { family, size: typeof st.fontSize === "number" ? st.fontSize : markShape === "vertical" ? Math.max(12, Math.min(f.w * 0.8, f.h / Math.max(1, name.length) / 1.05)) : nameSize, weight, spacing, lh: 1.05, color: fill, shape: markShape, amount: Number(mo.pathAmount ?? 50) });
  else if (usesTextTools(mo, st)) {
    const paint: WordsPaint = { id: wd.id, size: nameSize, color: fill, gradient: gradientOfStyle(st.textGradient), effect: asEffect(mo.effect), second: mo.effectColor ? ctx.color(String(mo.effectColor), "") : "" };
    if (asCurve(mo.curve) !== "none") {
      const cw = curvedWords(wd.id, name, f, mo, { family, size: nameSize, weight, spacing }, ctx);
      main = paintWords(paint, ctx, cw.words, cw.defs);
    } else {
      const est = per100 > 0 ? per100 * nameSize : name.length * nameSize * (markAdvance(upper, weight) + spacingEm);
      const bx = align === "center" ? (f.w - est) / 2 : align === "right" ? f.w - est : 0;
      paint.bands = [{ x: bx - nameSize * 0.25, y: -nameSize * 0.05, w: est + nameSize * 0.5, h: nameSize * 1.15 }];
      main = paintWords(paint, ctx, markText);
    }
  }
  if (!tag) return main;
  // The tagline: its own font, letter spacing and color (Style > Tagline); the brand body font in the muted color when not set.
  const tFamily = ctx.font(typeof o.taglineFont === "string" && o.taglineFont ? o.taglineFont : "body");
  useFamily(ctx, tFamily);
  const tSize = nameSize * 0.32;
  const tSpacing = (Number(o.taglineSpacing ?? 0) / 100) * tSize;
  const tFill = typeof o.taglineColor === "string" && o.taglineColor ? ctx.color(o.taglineColor, ctx.color("@muted")) : ctx.color("@muted");
  // Under an arc bowed up (the Badge layout) the tagline sits at the foot of the box, clear of the arc's ends.
  const ty = asCurve(mo.curve) === "up" ? f.h - tSize * 0.25 : nameSize * 0.9 + nameSize * 0.5;
  const tOut = outlinedLine(ctx, tFamily, 400, tSize, tSpacing, tag, x, ty, anchor);
  const sub = tOut !== null
    ? `<path d="${tOut}" fill="${esc(tFill)}"/>`
    : `<text x="${r(x)}" y="${r(ty)}" font-family="${esc(tFamily)}" font-size="${r(tSize)}" fill="${esc(tFill)}" text-anchor="${anchor}"${tSpacing ? ` letter-spacing="${r(tSpacing)}"` : ""}>${esc(tag)}</text>`;
  return main + sub;
}

/**
 * A picture's border and shadow (an Image's Style > Frame and corners, Shadow; Canvas
 * parity 16 Nov 2026). The border follows the crop shape or the rounded box; Drop, Glow
 * and Outline are one SVG filter around the picture; Curved is a soft dark curve under it.
 * Nothing set: the picture as it was (older designs keep their bytes).
 */
export function pictureDressing(pic: string, id: string, f: Frame, st: StyleProps, ctx: SvgCtx, shape = ""): string {
  const bw = st.border && st.border.width > 0 ? st.border.width : 0;
  const sh = st.pictureShadow;
  if (!bw && !sh) return pic;
  const rad = typeof st.radius === "number" ? st.radius : 0;
  const d = shape ? cropD(shape) : null;
  const ring = bw
    ? (d ? `<path d="${d}" transform="scale(${r(f.w / 100)} ${r(f.h / 100)})" vector-effect="non-scaling-stroke" fill="none" stroke="${esc(ctx.color(st.border!.color, "#ffffff"))}" stroke-width="${r(bw)}"/>`
      : `<rect x="${r(bw / 2)}" y="${r(bw / 2)}" width="${r(Math.max(0, f.w - bw))}" height="${r(Math.max(0, f.h - bw))}" rx="${r(Math.max(0, rad - bw / 2))}" fill="none" stroke="${esc(ctx.color(st.border!.color, "#ffffff"))}" stroke-width="${r(bw)}"/>`)
    : "";
  const body = pic + ring;
  if (!sh) return body;
  const k = Math.max(4, Math.min(f.w, f.h) * 0.04);
  if (sh === "curved") {
    const fid = `pcv-${id}`;
    return `<defs><filter id="${esc(fid)}" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="${r(k * 0.8)}"/></filter></defs><path d="M${r(f.w * 0.08)} ${r(f.h - k)}Q${r(f.w / 2)} ${r(f.h + k * 2.2)} ${r(f.w * 0.92)} ${r(f.h - k)}" fill="none" stroke="#000" stroke-opacity="0.45" stroke-width="${r(k * 1.4)}" filter="url(#${esc(fid)})"/>${body}`;
  }
  const fid = `psh-${id}`;
  const glow = ctx.color("@action", "#2563EB");
  const fx = sh === "drop" ? `<feDropShadow dx="0" dy="${r(k * 0.6)}" stdDeviation="${r(k * 0.7)}" flood-color="#000" flood-opacity="0.35"/>`
    : sh === "glow" ? `<feDropShadow dx="0" dy="0" stdDeviation="${r(k * 1.2)}" flood-color="${esc(glow)}" flood-opacity="0.85"/>`
    : `<feMorphology in="SourceAlpha" operator="dilate" radius="${r(Math.max(2, k * 0.5))}" result="o"/><feFlood flood-color="${esc(ctx.color(st.border?.color ?? "@text", "#111418"))}"/><feComposite in2="o" operator="in" result="c"/><feMerge><feMergeNode in="c"/><feMergeNode in="SourceGraphic"/></feMerge>`;
  return `<defs><filter id="${esc(fid)}" x="-25%" y="-25%" width="150%" height="150%">${fx}</filter></defs><g filter="url(#${esc(fid)})">${body}</g>`;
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
      return textBlock(String(c.text ?? ""), f, st, ctx, { size, weight: 800, font: "heading", color: "@text" }, wd);
    }
    case "text":
      return textBlock(textOf(c.body), f, st, ctx, { size: 22, weight: 400, font: "body", color: "@text" }, wd);
    case "text-mark":
    // A Curved text widget is a Text mark that starts bent (approved Media Studio mockup, 16 Nov 2026).
    case "curved-text":
      return textMarkSvg(wd, f, st, ctx);
    case "shape": {
      let fill = ctx.color(String(o.fill ?? "@action"), "none");
      const stroke = o.stroke ? ctx.color(String(o.stroke), "none") : "none";
      const sw = Number(o.strokeWidth ?? 0);
      const kind = String(o.kind ?? "rect");
      // A gradient fill (11 Nov 2026 port): linear or radial, from Fill to the second color.
      const g = kind === "line" ? null : gradientOfOptions(o as Record<string, unknown>);
      const defs = g ? `<defs>${svgGradient(`sg-${wd.id}`, g, (v) => ctx.color(v))}</defs>` : "";
      if (g) fill = `url(#sg-${wd.id})`;
      // A combined shape (Combine shapes, Outline to shape; Media Studio 16 Nov 2026): its own outline, 100 x 100, stretched to the frame.
      const own = kind === "custom" ? cleanPathD(wd.ext?.path) : "";
      const geom = own ? `<path d="${own}" transform="scale(${r(f.w / 100)} ${r(f.h / 100)})" vector-effect="non-scaling-stroke" fill-rule="evenodd"` : shapePath(kind, f.w, f.h, Number(o.radius ?? 0));
      // Dashes or dots along the outline (Shape > Outline > Outline style).
      const lw = kind === "line" ? Math.max(1, sw || 4) : sw;
      const dash = o.dash === "dashes" && lw > 0 ? ` stroke-dasharray="${r(lw * 3)} ${r(lw * 2)}"` : o.dash === "dots" && lw > 0 ? ` stroke-dasharray="0 ${r(lw * 2)}" stroke-linecap="round"` : "";
      // A pattern (Canvas parity 16 Nov 2026): the shape in its fill, the pattern's ink over it, then its outline.
      const pat = kind === "line" ? null : asPattern(o.pattern);
      if (pat) {
        const pid = `pt-${wd.id}`;
        const pdefs = `<defs>${patternSvg(pid, pat, esc(ctx.color(String(o.patternColor ?? "@white"), "#ffffff")), Number(o.patternSize ?? 16), pat === "stripes" ? Number(o.patternAngle ?? 45) : 0, own || shapeD(kind) ? { x: 100 / Math.max(1, f.w), y: 100 / Math.max(1, f.h) } : undefined)}</defs>`;
        return `${defs}${pdefs}${geom} fill="${esc(fill)}" stroke="none"/>${geom} fill="url(#${pid})" stroke="none"/>${sw > 0 && stroke !== "none" ? `${geom} fill="none" stroke="${esc(stroke)}" stroke-width="${sw}"${dash}/>` : ""}`;
      }
      return `${defs}${geom} fill="${kind === "line" ? "none" : esc(fill)}" stroke="${esc(kind === "line" ? (stroke === "none" ? fill : stroke) : stroke)}" stroke-width="${lw}"${dash}/>`;
    }
    case "image":
    case "site-logo": {
      const img = asImage(c.image) ?? (wd.type === "site-logo" && ctx.kit.logo_url ? { src: ctx.kit.logo_url, alt: "Logo" } : null);
      if (!img) return "";
      // The all black and all white logo versions: the picture filled with the one color where it is not see-through.
      if (typeof wd.ext?.oneColor === "string") {
        const one = { ...wd, ext: { ...wd.ext, oneColor: undefined } } as WidgetNode;
        const fid = `oc-${wd.id}`;
        return `<defs>${oneColorFilter(fid, String(wd.ext.oneColor))}</defs><g filter="url(#${esc(fid)})">${widgetSvg(one, f, ctx)}</g>`;
      }
      const src = safeSrc(img.src);
      ctx.images.push(src);
      // anchor "left" (7 Dec 2026 infographics): a logo that sits at the left edge of its box, not in its middle.
      const fit = o.fit === "cover" ? "xMidYMid slice" : o.anchor === "left" ? "xMinYMid meet" : "xMidYMid meet";
      // Crop, straighten, flip and adjust (11 Nov 2026 port), and the crop to a ratio: one SVG clip, filter and turn.
      const look = imageLook(o as Record<string, unknown>);
      const ratio = String(o.ratio ?? "");
      if (hasLook(look) || /^\d+\/\d+$/.test(ratio)) {
        return pictureDressing(imageLookSvg({ id: wd.id, href: src, w: f.w, h: f.h, look, ratio, fit: o.fit === "cover" || hasLook(look) || ratio ? "cover" : "contain", color: (v) => ctx.color(v), radius: typeof st.radius === "number" ? st.radius : 0 }), wd.id, f, st, ctx, look.shape);
      }
      return pictureDressing(`<image href="${esc(src)}" width="${r(f.w)}" height="${r(f.h)}" preserveAspectRatio="${fit}"${typeof st.radius === "number" && st.radius > 0 ? ` clip-path="inset(0 round ${st.radius}px)"` : ""}/>`, wd.id, f, st, ctx, look.shape);
    }
    case "frame": {
      // A photo inside a shape (11 Nov 2026 port): the picture clipped to the shape, a border along the shape, a colored well when empty.
      const shape = String(o.shape ?? "circle");
      const d = cropD(shape) ?? cropD("circle")!;
      const tf = `transform="scale(${r(f.w / 100)} ${r(f.h / 100)})"`;
      const img = asImage(c.image);
      let inner: string;
      if (img) {
        const src = safeSrc(img.src);
        ctx.images.push(src);
        inner = imageLookSvg({ id: wd.id, href: src, w: f.w, h: f.h, look: { ...imageLook({}), shape }, color: (v) => ctx.color(v) });
      } else inner = `<path d="${d}" ${tf} fill="${esc(ctx.color(String(o.well ?? "@surface"), "#e2e8f0"))}"/>`;
      const bw = Number(o.borderWidth ?? 0);
      const ring = o.border && bw > 0 ? `<path d="${d}" ${tf} vector-effect="non-scaling-stroke" fill="none" stroke="${esc(ctx.color(String(o.border), "none"))}" stroke-width="${bw}"/>` : "";
      return inner + ring;
    }
    case "photo-grid": {
      // A photo collage with spacing (11 Nov 2026 port).
      const cells = gridCells(String(o.layout ?? "2x2"), f.w, f.h, Number(o.gap ?? 8));
      const items = Array.isArray(c.photos) ? (c.photos as Record<string, unknown>[]) : [];
      const rad = Number(o.radius ?? 0);
      const well = ctx.color(String(o.well ?? "@surface"), "#e2e8f0");
      return cells.map((cell, i) => {
        const img = asImage(items[i]?.image as never);
        const cid = `pg-${wd.id}-${i}`;
        const clip = `<defs><clipPath id="${esc(cid)}"><rect x="${r(cell.x)}" y="${r(cell.y)}" width="${r(cell.w)}" height="${r(cell.h)}" rx="${r(rad)}"/></clipPath></defs>`;
        if (!img) return `<rect x="${r(cell.x)}" y="${r(cell.y)}" width="${r(cell.w)}" height="${r(cell.h)}" rx="${r(rad)}" fill="${esc(well)}"/>`;
        const src = safeSrc(img.src);
        ctx.images.push(src);
        return `${clip}<image href="${esc(src)}" x="${r(cell.x)}" y="${r(cell.y)}" width="${r(cell.w)}" height="${r(cell.h)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${esc(cid)})"/>`;
      }).join("");
    }
    case "chart": {
      // Bar, line, pie, ring and progress from the data table (11 Nov 2026 port of the older studio's chart layer).
      return chartMarks({
        kind: String(o.kind ?? "bar") as ChartKind, rows: chartRows(c.rows), w: f.w, h: f.h, showValues: o.showValues === true,
        prefix: String(o.prefix ?? ""), suffix: String(o.suffix ?? ""),
        paint: (what, col) => `${what}="${esc(ctx.color(col, "#64748b"))}"`, font: ctx.font("body"), esc,
        ...(typeof ctx.grow === "number" && ctx.grow < 1 ? { grow: ctx.grow } : {}),
        ...(o.bare === true ? { bare: true } : {}),
      });
    }
    // Canvas parity (16 Nov 2026): Line, Graphic, Table and Text combination (design/widgets/canvasMore.ts).
    case "line":
      return lineSvg(o as Record<string, unknown>, f.w, f.h, esc(ctx.color(String(o.color ?? "@text"), "#0f1f2a")));
    case "graphic":
      return graphicSvg(String(o.graphic ?? "sparkle-drawn"), f.w, f.h, esc(ctx.color(String(o.color ?? "@action"), "#2563eb")), esc(ctx.color(String(o.color2 ?? "@white"), "#ffffff")), Number(o.lineWidth ?? 5) || 5);
    case "table":
      return tableSvg(wd, f.w, f.h, (v, fb) => esc(ctx.color(v, fb)), ctx.font(st.fontFamily ?? "body"), typeof st.fontSize === "number" ? st.fontSize : undefined);
    case "text-combo":
      return comboSvg(wd, f.w, f.h, { color: esc(ctx.color(st.color, ctx.color("@text"))), accent: esc(ctx.color(String(o.accentColor ?? "@action"), "#2563eb")), font: (k) => ctx.font(st.fontFamily && k === "heading" ? st.fontFamily : k), measure: ctx.measure, align: st.align, italic: st.fontStyle === "italic" });
    // The mockup's Apps (Canvas parity 16 Nov 2026, design/widgets/canvasApps.ts).
    case "template":
      return pickBoxSvg("Template: pick one on the right", f.w, f.h, ctx.annotate);
    case "your-designs":
      return pickBoxSvg("Your designs: pick one on the right", f.w, f.h, ctx.annotate);
    case "drawing":
      return drawingSvg(wd, f.w, f.h, (v, fb) => esc(ctx.color(v, fb)));
    case "review-card":
      return reviewCardSvg(wd, f.w, f.h, (v, fb) => esc(ctx.color(v, fb)), { heading: ctx.font("heading"), body: ctx.font("body") });
    case "product-card":
      return productCardSvg(wd, f.w, f.h, (v, fb) => esc(ctx.color(v, fb)), { heading: ctx.font("heading"), body: ctx.font("body") }, ctx.images, safeSrc);
    case "mockup":
      return mockupSvg(wd, f.w, f.h, (v, fb) => esc(ctx.color(v, fb)), ctx.kit.logo_url ?? null, ctx.images, safeSrc);
    case "countdown":
      return countdownSvg(String(c.until ?? ""), String(o.shows ?? "dhm"), f.w, f.h, ctx.now, (v, fb) => esc(ctx.color(v, fb)), { heading: ctx.font("heading"), body: ctx.font("body") });
    case "icon": {
      const size = Math.min(f.w, f.h);
      const fill = ctx.color(st.color, ctx.color("@action"));
      let icon = svgIcon(c.icon && typeof c.icon === "object" ? c.icon : iconName(c.icon), size).replace("<svg", `<svg x="${r((f.w - size) / 2)}" y="${r((f.h - size) / 2)}" style="color:${fill}"`).replace(/stroke="currentColor"/, `stroke="${esc(fill)}"`);
      // Style > Look (Media Studio, 16 Nov 2026): line thickness, solid (the drawing filled), flip left to right.
      const lw = Number(o.lineWidth ?? 2);
      if (Number.isFinite(lw) && lw !== 2) icon = icon.replace(/stroke-width="2"/, `stroke-width="${r(Math.max(0.5, Math.min(4, lw)))}"`);
      if (o.look === "solid") icon = icon.replace(/fill="none"/, `fill="${esc(fill)}"`);
      if (o.flip === true) icon = `<g transform="translate(${r(f.w)} 0) scale(-1 1)">${icon}</g>`;
      return icon;
    }
    case "monogram": {
      // Your initials in a shape (Media Studio, 16 Nov 2026).
      const kind = String(o.kind ?? "ellipse");
      const side = Math.min(f.w, f.h);
      const ox = (f.w - side) / 2, oy = (f.h - side) / 2;
      const d = kind === "none" ? null : kind === "rounded" ? cropD("rounded") : outlineD(kind) ?? outlineD("ellipse");
      const shape = d ? `<path d="${d}" transform="translate(${r(ox)} ${r(oy)}) scale(${r(side / 100)})" fill="${esc(ctx.color(String(o.fill ?? "@action"), "#000000"))}"/>` : "";
      const letters = String(c.text ?? "").trim().slice(0, 3);
      const family = ctx.font(st.fontFamily ?? "heading");
      useFamily(ctx, family);
      const weight = Number(o.weight ?? 800);
      const size = typeof st.fontSize === "number" ? st.fontSize : side * (letters.length > 2 ? 0.36 : 0.46);
      const ink = ctx.color(String(o.letters ?? (kind === "none" ? "@text" : "@on-action")), "#ffffff");
      const outlined = outlinedLine(ctx, family, weight, size, 0, letters, f.w / 2, f.h / 2 + size * 0.35, "middle");
      return shape + (outlined !== null ? `<path d="${outlined}" fill="${esc(ink)}"/>` : `<text x="${r(f.w / 2)}" y="${r(f.h / 2 + size * 0.35)}" text-anchor="middle" font-family="${esc(family)}" font-size="${r(size)}" font-weight="${weight}" fill="${esc(ink)}">${esc(letters)}</text>`);
    }
    case "logo-template":
      // A dashed frame around the logo while it is designed (the stage only); never in a download.
      return ctx.annotate ? `<rect x="2" y="2" width="${r(Math.max(0, f.w - 4))}" height="${r(Math.max(0, f.h - 4))}" fill="none" stroke="#94A3B8" stroke-width="2" stroke-dasharray="10 7" vector-effect="non-scaling-stroke"/>` : "";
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
export const CANVAS_TYPES = new Set(["heading", "text", "text-mark", "shape", "image", "site-logo", "icon", "qr-code", "button", "divider", "icon-list", "frame", "photo-grid", "chart",
  // Media Studio parity (16 Nov 2026): Logo template, Curved text, Monogram.
  "logo-template", "curved-text", "monogram",
  // Canvas parity (16 Nov 2026): the approved Canvas mockup's Line, Graphic, Table and Text combination.
  "line", "graphic", "table", "text-combo",
  // The mockup's Apps (16 Nov 2026).
  "review-card", "product-card", "countdown", "mockup", "drawing", "template", "your-designs"]);

/** A stored outline path, only path letters and numbers (a combined shape's own outline). */
export function cleanPathD(v: unknown): string {
  const s = typeof v === "string" ? v.slice(0, 200_000) : "";
  return /^[MmLlHhVvCcSsQqTtAaZz0-9eE.,\s+-]*$/.test(s) ? s.trim() : "";
}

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
  /**
   * Words as their letters' outlines where the font has been read (the SVG
   * and the sign shop's PDF from Media Studio: the file needs no font).
   */
  outlineText?: boolean;
  /** The clock, for a Countdown's numbers (the builder and the downloads pass it; Canvas parity 16 Nov 2026). */
  now?: number;
  /**
   * Animate (16 Nov 2026): draw the page `t` seconds into its `length`, each widget where its
   * moves put it then (design/animate.ts). Absent: every widget where it ends up (the stills).
   */
  motion?: { t: number; length: number };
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
    color, kit, annotate: !!o.annotate, images: [], measure: o.measure, families: new Set<string>(), outlineText: !!o.outlineText, now: o.now,
    font: (f) => (f === "heading" ? fontStack(kit, "heading") : f === "body" || !f ? fontStack(kit, "body") : f),
  };
  const fill = (v: string) => (o.data ? v.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_m, k) => o.data![k] ?? "__________") : v);
  const sectionBg = doc.sections[0]?.style?.base?.background;
  // The page's gradient (This design > Background, 11 Nov 2026 port): wins over its one color.
  const pageGrad = gradientOfStyle(doc.sections[0]?.style?.base?.gradient);
  const bgFill = pageGrad ? "url(#page-bg)" : color(sectionBg, color("@bg"));
  const bgDefs = pageGrad ? `<defs>${svgGradient("page-bg", pageGrad, (v) => color(v))}</defs>` : "";
  // A photo or a pattern behind it (This design, Canvas parity 16 Nov 2026): over the page's color, under everything else.
  const base = doc.sections[0]?.style?.base;
  const bgImg = asImage(base?.backgroundImage);
  let behind = "";
  if (bgImg?.src) { const src = safeSrc(bgImg.src); ctx.images.push(src); behind += `<image href="${esc(src)}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>`; }
  const bgPat = asPattern(base?.bgPattern?.kind);
  if (bgPat) behind += `<defs>${patternSvg("page-pt", bgPat, esc(color(base?.bgPattern?.color, "#ffffff")), Number(base?.bgPattern?.size ?? 24))}</defs><rect x="0" y="0" width="${W}" height="${H}" fill="url(#page-pt)"/>`;
  const bg = o.transparent ? "" : `${bgDefs}<rect x="0" y="0" width="${W}" height="${H}" fill="${esc(bgFill)}"/>${behind}`;
  const items = canvasWidgets(doc).map((w) => {
    if (!w.frame) return "";
    const f = w.frame;
    // Hidden (K5): not in the exports; faint in the editor so it can be found and shown again.
    if (f.hidden && !o.annotate) return "";
    // Animate (16 Nov 2026): where this widget is at this moment of its page; not there yet (or gone): nothing drawn.
    const ms = o.motion && f.anim ? motionState(f.anim, o.motion.t, o.motion.length, box) : null;
    if (ms && ms.opacity <= 0.001) return "";
    let content = { ...w, content: JSON.parse(fill(JSON.stringify(w.content ?? {}))) } as WidgetNode;
    if (ms && f.anim?.in === "count" && ms.progress < 1) content = { ...content, content: countUpContent(content.content ?? {}, ms.progress) as WidgetNode["content"] };
    ctx.grow = ms && f.anim?.in === "grow" ? ms.progress : undefined;
    const drawn = widgetSvg(content, f, ctx);
    ctx.grow = undefined;
    if (!drawn) return "";
    // Flip left to right, top to bottom (Canvas parity 16 Nov 2026): the drawing mirrored inside its frame.
    let inner = f.flipH || f.flipV ? `<g transform="translate(${f.flipH ? r(f.w) : 0} ${f.flipV ? r(f.h) : 0}) scale(${f.flipH ? -1 : 1} ${f.flipV ? -1 : 1})">${drawn}</g>` : drawn;
    // Wipe: shown from the left, as far as it has come.
    if (ms && ms.wipe < 1) {
      // "down" (a line that draws down, 20 Nov 2026 TLDR templates): from the top; else from the left.
      const clip = ms.wipeDir === "down"
        ? `<rect x="${r(-f.w)}" y="${r(-f.h)}" width="${r(f.w * 3)}" height="${r(f.h + f.h * ms.wipe)}"/>`
        : `<rect x="${r(-f.w)}" y="${r(-f.h)}" width="${r(f.w + f.w * ms.wipe)}" height="${r(f.h * 3)}"/>`;
      inner = `<clipPath id="mw-${esc(w.id)}">${clip}</clipPath><g clip-path="url(#mw-${esc(w.id)})">${inner}</g>`;
    }
    const turn = (f.rotate ?? 0) + (ms?.rotate ?? 0);
    const rot = turn ? ` rotate(${r(turn)} ${r(f.w / 2)} ${r(f.h / 2)})` : "";
    const grow = ms && ms.scale !== 1 ? ` translate(${r(f.w / 2)} ${r(f.h / 2)}) scale(${r(Math.max(0.001, ms.scale))}) translate(${r(-f.w / 2)} ${r(-f.h / 2)})` : "";
    const opv = (f.hidden ? 0.25 : typeof f.opacity === "number" && f.opacity < 1 ? Math.max(0, f.opacity) : 1) * (ms ? ms.opacity : 1);
    const op = opv < 1 ? ` opacity="${r(opv)}"` : "";
    const ann = o.annotate ? ` data-ds-id="${esc(w.id)}"` : "";
    // An invisible hit box so a click anywhere in the frame selects it on the canvas.
    const hit = o.annotate ? `<rect width="${r(f.w)}" height="${r(f.h)}" fill="transparent"/>` : "";
    return `<g transform="translate(${r(f.x + bleed + (ms?.dx ?? 0))} ${r(f.y + bleed + (ms?.dy ?? 0))})${rot}${grow}"${op}${ann}>${hit}${inner}</g>`;
  }).join("");
  // The logo fonts' own files, carried for the families the words use (a font the page loaded never reaches an SVG drawn through <img>).
  const faces = fontFacesFor(ctx.families ?? []);
  // Center lines and the safe zone (Media Studio's Guides): on the stage only.
  const guides = o.annotate ? guidesSvg(doc, box.width, box.height, bleed) : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><title>${esc(doc.title)}</title>${faces}${bg}${items}${guides}</svg>`;
  return { svg, width: W, height: H, box, images: [...new Set(ctx.images)].sort() };
}

/**
 * A page that shows (and prints) the canvas at its real size: the print PDF is vector.
 * More than one page (11 Nov 2026 port): every page, one sheet each, in order.
 */
export function canvasPrintHtml(c: CompiledCanvas | CompiledCanvas[], doc: DesignDoc, o: { bleed?: boolean } = {}): string {
  const all = Array.isArray(c) ? c : [c];
  const s = doc.size ?? { width: all[0].width, height: all[0].height, unit: "px" as const };
  const unit = s.unit === "px" ? "px" : s.unit;
  // Download settings > Print PDF: bleed (Canvas parity 16 Nov 2026): off prints the trim size.
  const bleed = o.bleed === false ? 0 : s.bleed ?? 0;
  const w = s.width + 2 * bleed;
  const h = s.height + 2 * bleed;
  const many = all.length > 1 ? "svg{break-after:page}svg:last-child{break-after:auto}" : "";
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(doc.title)}</title><style>@page{size:${w}${unit} ${h}${unit};margin:0}html,body{margin:0;padding:0}svg{display:block;width:${w}${unit};height:${h}${unit}}${many}</style></head><body>${all.map((x) => x.svg).join("")}</body></html>`;
}

/**
 * The stage's redraw (DEFECT 11 Nov 2026: after Image > Choose picture > Use
 * this picture, every item and the background went blank for about a second).
 * The stage used to load a whole new page for every change, so the design was
 * cleared before the new picture had arrived. Now the stage keeps one page and
 * hands each new drawing here: when it holds a picture not yet loaded, the
 * last drawing stays on screen and the new one is drawn once the picture is
 * ready (or has failed). A newer drawing wins over one still waiting. The
 * first drawing is drawn at once (there is nothing to keep), and a drawing
 * the same as the one on screen is not drawn again.
 *
 * `draw` puts the SVG on the stage; `load` resolves when a picture is ready to
 * show (the builder: the browser's own image loading and decoding).
 */
export function canvasPainter(o: { draw: (svg: string) => void; load: (src: string) => Promise<unknown> }): (c: { svg: string; images: string[] }) => Promise<boolean> {
  const ready = new Set<string>();
  let latest = 0;
  let shown: string | null = null;
  const put = (svg: string, images: string[]) => {
    for (const s of images) ready.add(s);
    if (svg === shown) return false;
    shown = svg;
    o.draw(svg);
    return true;
  };
  return (c) => {
    const mine = ++latest;
    const waiting = c.images.filter((s) => !ready.has(s));
    if (shown === null || !waiting.length) return Promise.resolve(put(c.svg, c.images));
    return Promise.all(waiting.map((s) => o.load(s).catch(() => undefined))).then(() => (mine === latest ? put(c.svg, c.images) : false));
  };
}
