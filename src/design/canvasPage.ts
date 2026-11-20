/**
 * design/canvasPage.ts — Canvas Studio's page settings and arrange tools from
 * the approved Canvas mockup (walks/MOCKUP_CANVAS_STUDIO_2026-11-11.html,
 * ledger A1; Canvas parity 16 Nov 2026):
 *   · Tidy up (Shift-click two or more): Equal gaps, Match widths, Match heights;
 *   · Layouts for this page: the same words and pictures arranged another way;
 *   · Styles: a palette and a font pair for the whole design, click again to shuffle;
 *   · Fix contrast (Brand checks): words too faint on what is behind them;
 *   · Document colors: the colors this design already uses (every color control);
 *   · Copy into other sizes: the design refit to each size, as new designs;
 *   · Guides: ready guides (3 columns, 12 columns, 3 by 3), margins and the bleed;
 *   · Page notes; Download settings.
 *
 * Pure: no React, no DOM.
 */
import { canvasBox, canvasWidgets, colorResolver } from "./canvas";
import { resizeDesign } from "./canvasSizes";
import { contrastRatio } from "./tokens";
import { copySection } from "./editOps";
import type { BrandKit } from "../lib/brandKit";
import type { DesignDoc, DesignSite, Frame, PageSize, StyleProps, WidgetNode } from "./schema";

type Item = { id: string; frame: Frame };

/* ── Tidy up ──────────────────────────────────────────────────────────── */

export type TidyHow = "gaps" | "widths" | "heights";

/**
 * Tidy up two or more: "gaps" spreads them with equal gaps along the way they
 * mostly run (across when they are wider spread than tall, else down), keeping
 * the first and the last where they are; "widths" and "heights" make each as
 * wide (tall) as the first one picked, keeping its middle.
 */
export function tidyFrames(items: Item[], how: TidyHow): Record<string, Partial<Frame>> {
  const out: Record<string, Partial<Frame>> = {};
  if (items.length < 2) return out;
  if (how === "widths" || how === "heights") {
    const k = how === "widths" ? "w" : "h";
    const target = items[0].frame[k];
    for (const it of items.slice(1)) {
      const f = it.frame;
      if (k === "w") out[it.id] = { w: target, x: Math.round(f.x + (f.w - target) / 2) };
      else out[it.id] = { h: target, y: Math.round(f.y + (f.h - target) / 2) };
    }
    return out;
  }
  const xs = items.map((i) => i.frame.x + i.frame.w / 2), ys = items.map((i) => i.frame.y + i.frame.h / 2);
  const across = Math.max(...xs) - Math.min(...xs) >= Math.max(...ys) - Math.min(...ys);
  const sorted = [...items].sort((a, b) => (across ? a.frame.x - b.frame.x : a.frame.y - b.frame.y));
  const start = across ? sorted[0].frame.x : sorted[0].frame.y;
  const last = sorted[sorted.length - 1].frame;
  const end = across ? last.x + last.w : last.y + last.h;
  const total = sorted.reduce((s, i) => s + (across ? i.frame.w : i.frame.h), 0);
  const gap = (end - start - total) / (sorted.length - 1);
  let at = start;
  for (const it of sorted) {
    const v = Math.round(at);
    if (across ? v !== it.frame.x : v !== it.frame.y) out[it.id] = across ? { x: v } : { y: v };
    at += (across ? it.frame.w : it.frame.h) + gap;
  }
  return out;
}

/* ── Layouts for this page ────────────────────────────────────────────── */

export type PageLayout = "photo-top" | "photo-left" | "full-photo";

export const PAGE_LAYOUTS: { value: PageLayout; label: string }[] = [
  { value: "photo-top", label: "Photo top" },
  { value: "photo-left", label: "Photo left" },
  { value: "full-photo", label: "Full photo" },
];

const WORDS = new Set(["heading", "text", "text-combo", "text-mark", "button", "icon-list", "qr-code"]);
const PICS = new Set(["image", "frame", "photo-grid"]);

/**
 * The same words and pictures, arranged another way: the largest picture is
 * the photo; the words (headings, text, buttons, lists, the QR code) stack in
 * their reading order (top to bottom, then left to right) in the room the
 * photo leaves. Anything else stays where it is. Null when there is no photo.
 */
export function layoutPage(doc: DesignDoc, layout: PageLayout): { patches: Record<string, Partial<Frame>>; photo: string } | null {
  const box = canvasBox(doc);
  const all = canvasWidgets(doc).filter((w) => w.frame && !w.frame.lock) as (WidgetNode & { frame: Frame })[];
  const pics = all.filter((w) => PICS.has(w.type)).sort((a, b) => b.frame.w * b.frame.h - a.frame.w * a.frame.h);
  const photo = pics[0];
  if (!photo) return null;
  const words = all.filter((w) => WORDS.has(w.type)).sort((a, b) => a.frame.y - b.frame.y || a.frame.x - b.frame.x);
  const m = Math.round(Math.min(box.width, box.height) * 0.06);
  const out: Record<string, Partial<Frame>> = {};
  let room: { x: number; y: number; w: number; h: number };
  if (layout === "photo-top") {
    const ph = Math.round(box.height * 0.5);
    out[photo.id] = { x: 0, y: 0, w: box.width, h: ph, rotate: undefined };
    room = { x: m, y: ph + m, w: box.width - 2 * m, h: box.height - ph - 2 * m };
  } else if (layout === "photo-left") {
    const pw = Math.round(box.width * 0.5);
    out[photo.id] = { x: 0, y: 0, w: pw, h: box.height, rotate: undefined };
    room = { x: pw + m, y: m, w: box.width - pw - 2 * m, h: box.height - 2 * m };
  } else {
    out[photo.id] = { x: 0, y: 0, w: box.width, h: box.height, rotate: undefined };
    room = { x: m, y: Math.round(box.height * 0.45), w: box.width - 2 * m, h: Math.round(box.height * 0.55) - m };
  }
  // Stack the words in the room, each keeping its share of the room's height (scaled down if they do not fit).
  const gap = Math.round(m * 0.4);
  const need = words.reduce((s, w) => s + w.frame.h, 0) + gap * Math.max(0, words.length - 1);
  const k = need > room.h ? room.h / Math.max(1, need) : 1;
  let y = room.y;
  for (const w of words) {
    const h = Math.max(8, Math.round(w.frame.h * k));
    const wide = Math.min(room.w, w.type === "button" || w.type === "qr-code" ? w.frame.w : room.w);
    out[w.id] = { x: room.x, y: Math.round(y), w: wide, h, rotate: undefined };
    y += h + gap * k;
  }
  // The photo goes to the back so the words sit on it (Full photo): the caller sends `photo` to the back.
  return { patches: out, photo: photo.id };
}

/* ── Styles: a palette and a font pair for the whole design ───────────── */

export interface DesignStyle {
  id: string;
  label: string;
  /** Dark (words), main (bands, shapes), accent (badges, buttons), light (page). Tokens follow the Brand kit. */
  colors: [string, string, string, string];
  /** Heading and body fonts: "heading" / "body" are the Brand kit's. */
  fonts: [string, string];
}

export const DESIGN_STYLES: DesignStyle[] = [
  { id: "brand", label: "Your brand", colors: ["@brand-text", "@primary", "@brand-accent", "@bg"], fonts: ["heading", "body"] },
  { id: "warm", label: "Warm", colors: ["#4A2C2A", "#C8553D", "#F28F3B", "#FFF3E0"], fonts: ["heading", "body"] },
  { id: "serif", label: "Bold serif and clean", colors: ["#16352A", "#2F7D4F", "#E9B44C", "#F6F1E4"], fonts: ["Georgia, 'Times New Roman', serif", "Arial, Helvetica, sans-serif"] },
  { id: "rounded", label: "Rounded and friendly", colors: ["#1E3A5F", "#3D8BFD", "#FFB547", "#F4F8FF"], fonts: ["'Trebuchet MS', Helvetica, sans-serif", "Verdana, Geneva, sans-serif"] },
];

/**
 * A style on every page of the design: the page background takes the light
 * color; words the dark one (headings in the heading font, the rest in the
 * body font); shapes, lines and graphics take the main and accent colors in
 * turn; buttons the accent. `turn` shuffles which of the main and accent
 * colors goes where (click the same style again).
 */
export function applyDesignStyle(site: DesignSite, styleId: string, turn = 0): DesignSite {
  const s = DESIGN_STYLES.find((x) => x.id === styleId) ?? DESIGN_STYLES[0];
  const [dark, main, accent, light] = s.colors;
  const pair = turn % 2 === 0 ? [main, accent] : [accent, main];
  return {
    ...site,
    pages: site.pages.map((doc) => {
      let n = 0;
      const paint = (w: WidgetNode): WidgetNode => {
        const st: StyleProps = { ...(w.style?.base ?? {}) };
        const o = { ...(w.options ?? {}) };
        if (w.type === "heading" || w.type === "text-mark" || w.type === "text-combo") { st.fontFamily = s.fonts[0]; st.color = dark; }
        else if (w.type === "text" || w.type === "icon-list" || w.type === "table") { st.fontFamily = s.fonts[1]; st.color = dark; }
        if (w.type === "text-combo") o.accentColor = pair[1];
        if (w.type === "button") { st.background = pair[1]; st.fontFamily = s.fonts[1]; }
        if (w.type === "shape" || w.type === "graphic" || w.type === "line") {
          const c = pair[n++ % 2];
          if (w.type === "shape") o.fill = c; else o.color = c;
        }
        if (w.type === "icon") st.color = pair[0];
        if (w.type === "table") o.headerColor = pair[0];
        return { ...w, style: { ...(w.style ?? {}), base: st }, ...(Object.keys(o).length ? { options: o } : {}) };
      };
      return {
        ...doc,
        sections: doc.sections.map((sec, i) => ({
          ...sec,
          ...(i === 0 ? { style: { ...(sec.style ?? {}), base: { ...(sec.style?.base ?? {}), background: light, gradient: undefined } } } : {}),
          columns: sec.columns.map((c) => ({ ...c, widgets: c.widgets.map(paint) })),
        })),
      };
    }),
  };
}

/* ── Fix contrast ─────────────────────────────────────────────────────── */

/** Words whose color reads at less than 4.5 : 1 on the page's background, made dark or light (whichever reads). */
export function fixContrast(doc: DesignDoc, kit: BrandKit): { site: (site: DesignSite, page: number) => DesignSite; count: number } {
  const color = colorResolver(doc.theme, kit);
  const bg = color(doc.sections[0]?.style?.base?.background, color("@bg"));
  const ids: string[] = [];
  for (const w of canvasWidgets(doc)) {
    if (!["heading", "text", "text-mark", "icon-list", "text-combo"].includes(w.type)) continue;
    const c = color(w.style?.base?.color, color("@text"));
    const r = contrastRatio(c, bg);
    if (r !== null && r < 4.5) ids.push(w.id);
  }
  const dark = "#111418", light = "#FFFFFF";
  const better = (contrastRatio(dark, bg) ?? 21) >= (contrastRatio(light, bg) ?? 1) ? dark : light;
  return {
    count: ids.length,
    site: (site, page) => ({
      ...site,
      pages: site.pages.map((d, i) => (i !== page ? d : {
        ...d,
        sections: d.sections.map((s) => ({ ...s, columns: s.columns.map((c) => ({ ...c, widgets: c.widgets.map((w) => (ids.includes(w.id) ? { ...w, style: { ...(w.style ?? {}), base: { ...(w.style?.base ?? {}), color: better } } } : w)) })) })),
      })),
    }),
  };
}

/* ── Document colors ──────────────────────────────────────────────────── */

const HEX = /^#[0-9a-fA-F]{6}$/;

/** The literal colors the design already uses (words, fills, lines, the page), most used first, at most 12. */
export function documentColors(site: DesignSite): string[] {
  const count = new Map<string, number>();
  const see = (v: unknown) => { if (typeof v === "string" && HEX.test(v.trim())) { const k = v.trim().toUpperCase(); count.set(k, (count.get(k) ?? 0) + 1); } };
  for (const doc of site.pages) {
    see(doc.sections[0]?.style?.base?.background);
    for (const w of canvasWidgets(doc)) {
      const b = w.style?.base ?? {};
      see(b.color); see(b.background); see(b.border?.color);
      for (const k of ["fill", "fill2", "stroke", "color", "color2", "accentColor", "headerColor", "cellColor", "lineColor", "textColor", "patternColor", "border"]) see(w.options?.[k]);
    }
  }
  return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([c]) => c);
}

/* ── Copy into other sizes ────────────────────────────────────────────── */

/** The whole design (every page) refit to another size, named for it: a new design to save. */
export function copyToSize(site: DesignSite, size: PageSize, sizeLabel: string): DesignSite {
  let next: DesignSite = site;
  for (let i = 0; i < site.pages.length; i++) next = resizeDesign(next, i, size, "fit");
  const name = site.pages[0]?.title ?? site.name;
  return { ...next, pages: next.pages.map((p, i) => (i === 0 ? { ...p, title: `${name} (${sizeLabel})` } : p)) };
}

/* ── Guides, page notes, download settings (kept in the page's ext) ───── */

export type ReadyGuide = "" | "3-columns" | "12-columns" | "3x3";

export interface PageGuides {
  rulers?: boolean;
  margins?: boolean;
  bleed?: boolean;
  ready?: ReadyGuide;
  /** A story or reel page (1080 x 1920): shade the top 14% and the bottom 20%, where the app draws its own buttons. */
  safeZone?: boolean;
}

/** The share of a story the app covers at the top and the bottom (nothing important goes there). */
export const STORY_SAFE = { top: 0.14, bottom: 0.2 } as const;
/** Is this page tall enough to be a story or reel (taller than 9:14)? The safe-zone guide is offered for these. */
export const isStoryShape = (w: number, h: number): boolean => w > 0 && w / h < 0.65;

/** The guide lines (canvas px, trim box) a ready guide draws: x lines and y lines. */
export function readyGuideLines(ready: ReadyGuide | undefined, w: number, h: number): { x: number[]; y: number[] } {
  if (ready === "3-columns") return { x: [w / 3, (2 * w) / 3], y: [] };
  if (ready === "12-columns") return { x: Array.from({ length: 11 }, (_, i) => ((i + 1) * w) / 12), y: [] };
  if (ready === "3x3") return { x: [w / 3, (2 * w) / 3], y: [h / 3, (2 * h) / 3] };
  return { x: [], y: [] };
}

/** The margin inset (px) for a page: the size's own margin (print), else 5% of its short side. */
export function marginOf(doc: DesignDoc): number {
  const b = canvasBox(doc);
  const s = doc.size;
  if (s?.margin && s.unit !== "px") return Math.round((s.margin * 96) / (s.unit === "mm" ? 25.4 : 1));
  return Math.round(Math.min(b.width, b.height) * 0.05);
}

export interface DownloadSettings {
  /** PNG with no page background. */
  transparent?: boolean;
  /** PNG and JPG scale: 1, 2 or 3 (screen sizes); print sizes always use 300 dpi. */
  scale?: 1 | 2 | 3;
  /** JPG quality, 10 to 100. */
  quality?: number;
  /** Print PDF: the bleed and crop marks. */
  bleed?: boolean;
  cropMarks?: boolean;
  /** "all", "this", or the page numbers typed ("1, 3-4"). */
  pages?: string;
  /** MP4 and GIF (Animate, 16 Nov 2026): reel 1080 x 1920, square 1080 x 1080 or wide 1920 x 1080. Absent: the design's own shape. */
  videoSize?: "reel" | "square" | "wide";
}

/** The page numbers (0-based) a Pages setting picks, out of `count`, `current` for "this". */
export function pagesPicked(pages: string | undefined, count: number, current: number): number[] {
  const p = String(pages ?? "all").trim().toLowerCase();
  if (!p || p === "all") return Array.from({ length: count }, (_, i) => i);
  if (p === "this") return [current];
  const out = new Set<number>();
  for (const part of p.split(/[,\s]+/)) {
    const m = /^(\d+)(?:-(\d+))?$/.exec(part);
    if (!m) continue;
    const a = Number(m[1]), b = m[2] ? Number(m[2]) : a;
    for (let i = Math.min(a, b); i <= Math.max(a, b); i++) if (i >= 1 && i <= count) out.add(i - 1);
  }
  return out.size ? [...out].sort((a, b) => a - b) : [current];
}

/** Crop marks for a print page: short lines at each trim corner, in the bleed (px of the sheet with bleed). */
export function cropMarksSvg(trimW: number, trimH: number, bleed: number): string {
  if (bleed <= 0) return "";
  const L = Math.max(4, bleed * 0.8), b = bleed;
  const x0 = b, y0 = b, x1 = b + trimW, y1 = b + trimH;
  const q = (n: number) => String(Math.round(n * 100) / 100);
  const seg = (x: number, y: number, dx: number, dy: number) => `M${q(x)} ${q(y)}l${q(dx)} ${q(dy)}`;
  const d = [
    seg(x0, y0 - b, 0, L), seg(x0 - b, y0, L, 0), seg(x1, y0 - b, 0, L), seg(x1 + b, y0, -L, 0),
    seg(x0, y1 + b, 0, -L), seg(x0 - b, y1, L, 0), seg(x1, y1 + b, 0, -L), seg(x1 + b, y1, -L, 0),
  ].join("");
  return `<path d="${d}" stroke="#000" stroke-width="0.75" fill="none"/>`;
}

/** The design's download settings (kept on its first page's ext). */
export function downloadSettingsOf(doc: DesignDoc | null | undefined): DownloadSettings {
  const d = (doc?.ext as { download?: DownloadSettings } | undefined)?.download;
  return d && typeof d === "object" ? d : {};
}

/** A page's own guides (kept on the page's ext). */
export function guidesOf(doc: DesignDoc | null | undefined): PageGuides {
  const g = (doc?.ext as { guides?: PageGuides } | undefined)?.guides;
  return g && typeof g === "object" ? g : {};
}

/** A page's notes for you or the printer (kept on the page's ext). */
export function notesOf(doc: DesignDoc | null | undefined): string {
  const n = (doc?.ext as { notes?: unknown } | undefined)?.notes;
  return typeof n === "string" ? n : "";
}

/** One page's ext with a key set (or taken away when empty). */
export function withPageExt(site: DesignSite, page: number, key: "download" | "guides" | "notes", value: unknown): DesignSite {
  return {
    ...site,
    pages: site.pages.map((p, i) => {
      if (i !== page) return p;
      const ext = { ...(p.ext ?? {}) } as Record<string, unknown>;
      const empty = value === undefined || value === "" || (typeof value === "object" && value !== null && !Object.values(value).some((v) => v !== undefined && v !== false && v !== ""));
      if (empty) delete ext[key]; else ext[key] = value;
      const next = { ...p, ext };
      if (!Object.keys(ext).length) delete (next as { ext?: unknown }).ext;
      return next;
    }),
  };
}

/* ── Template widget and Your designs widget (Canvas parity 16 Nov 2026) ─ */

/** A page from another design, refit to `size`, with fresh ids so nothing clashes in this design. */
function adoptPage(site: DesignSite, from: DesignDoc, size: PageSize | undefined, id: string, title: string, taken: Set<string>): DesignDoc {
  const one: DesignSite = { ...site, pages: [from] };
  const fitted = size ? resizeDesign(one, 0, size, "fit").pages[0] : from;
  return { ...fitted, id, title, theme: site.theme, sections: fitted.sections.map((s) => copySection(site, s, taken)) };
}

function pageIdFree(site: DesignSite, base: string): string {
  let n = site.pages.length + 1;
  while (site.pages.some((p) => p.id === `${base}-${n}`)) n++;
  return `${base}-${n}`;
}

/**
 * The Template widget's Load: the template's pages, refit to this page's
 * size, either in place of this page ("replace": the first takes its name
 * and place) or as new pages after it ("add"). A template of one page loads
 * one page, as always; a template of more (the infographic reels, 16 Nov
 * 2026) brings every page, each with its Page move and length, up to the
 * page limit. The Template widget itself goes; every part of the template
 * stays its own widget. Undo puts it back.
 */
export function loadTemplateInto(site: DesignSite, page: number, tpl: DesignSite, how: "replace" | "add", templateWidgetId: string | null, maxPages = 20): { site: DesignSite; page: number } {
  const cur = site.pages[page];
  const src = tpl.pages[0];
  if (!cur || !src) return { site, page };
  const taken = new Set<string>();
  const dropTpl = (d: DesignDoc): DesignDoc => (templateWidgetId ? { ...d, sections: d.sections.map((s) => ({ ...s, columns: s.columns.map((c) => ({ ...c, widgets: c.widgets.filter((w) => w.id !== templateWidgetId) })) })) } : d);
  // The template's other pages, after the first, while the design has room.
  const more = (into: DesignSite, after: number): DesignSite => {
    let next = into;
    let at = after;
    for (const p of tpl.pages.slice(1)) {
      if (next.pages.length >= maxPages) break;
      const added = adoptPage(next, p, cur.size, pageIdFree(next, "page"), p.title || "Template", taken);
      next = { ...next, pages: [...next.pages.slice(0, at + 1), added, ...next.pages.slice(at + 1)] };
      at++;
    }
    return next;
  };
  if (how === "replace") {
    const fresh = adoptPage(site, src, cur.size, cur.id, cur.title, taken);
    // This page's own settings (notes, guides, the design's Download settings on page 1) stay; the template's Page move comes in.
    const ext = { ...(cur.ext ?? {}), ...(fresh.ext ?? {}) };
    const first: DesignDoc = Object.keys(ext).length ? { ...fresh, ext } : fresh;
    return { site: more({ ...site, pages: site.pages.map((p, i) => (i === page ? first : p)) }, page), page };
  }
  if (site.pages.length >= maxPages) return { site, page };
  const added = adoptPage(site, src, cur.size, pageIdFree(site, "page"), src.title || "Template", taken);
  const pages = site.pages.map((p, i) => (i === page ? dropTpl(p) : p));
  return { site: more({ ...site, pages: [...pages.slice(0, page + 1), added, ...pages.slice(page + 1)] }, page + 1), page: page + 1 };
}

/** Your designs widget: another design's pages after this design's last page, refit to this design's size, fresh ids. */
export function addDesignPages(site: DesignSite, other: DesignSite, widgetId: string | null, page: number, maxPages = 20): { site: DesignSite; added: number } {
  const size = site.pages[page]?.size;
  const taken = new Set<string>();
  let next: DesignSite = {
    ...site,
    pages: site.pages.map((p, i) => (i === page && widgetId ? { ...p, sections: p.sections.map((s) => ({ ...s, columns: s.columns.map((c) => ({ ...c, widgets: c.widgets.filter((w) => w.id !== widgetId) })) })) } : p)),
  };
  let added = 0;
  for (const src of other.pages) {
    if (next.pages.length >= maxPages) break;
    const pg = adoptPage(next, src, size, pageIdFree(next, "page"), src.title || `Page ${next.pages.length + 1}`, taken);
    next = { ...next, pages: [...next.pages, pg] };
    added++;
  }
  return { site: next, added };
}
