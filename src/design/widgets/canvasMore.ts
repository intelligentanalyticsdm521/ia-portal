/**
 * design/widgets/canvasMore.ts — Canvas Studio's new widgets from the approved
 * Canvas mockup (walks/MOCKUP_CANVAS_STUDIO_2026-11-11.html, ledger A1;
 * Canvas parity 16 Nov 2026): Line, Graphic, Table and Text combination.
 *
 * Each is ONE definition in the registry (design/widgets/index.ts), offered
 * by the canvas studios through its tool (design/tools.ts). The canvas draws
 * it with `canvasMoreSvg` (design/canvas.ts hands it the frame and the color
 * resolver); `render` draws the same thing as HTML for any other output.
 *
 * Pure: no React.
 */
import { esc } from "../html";
import { cssColor } from "../tokens";
import { GRAPHICS, GRAPHIC_CATEGORIES, graphicSvg } from "../graphics";
import { opt, slot, str, type WidgetDef } from "./types";
import type { WidgetNode } from "../schema";

const CANVAS: WidgetDef["modes"] = ["designhub", "social"];
const r = (n: number) => String(Math.round(n * 100) / 100);

/* ── Line ─────────────────────────────────────────────────────────────── */

export type LineKind = "straight" | "arrow" | "two-way" | "elbow" | "curve";
export type LineEnd = "none" | "arrow" | "dot" | "bar";

/** The line's path in a box `w` x `h`, and the direction (radians) it leaves its start and arrives at its end. */
export function linePath(kind: string, w: number, h: number): { d: string; start: [number, number, number]; end: [number, number, number] } {
  const W = Math.max(1, w), H = Math.max(1, h);
  if (kind === "elbow") return { d: `M0 0H${r(W / 2)}V${r(H)}H${r(W)}`, start: [0, 0, Math.PI], end: [W, H, 0] };
  if (kind === "curve") return { d: `M0 ${r(H)}C${r(W * 0.5)} ${r(H)} ${r(W * 0.5)} 0 ${r(W)} 0`, start: [0, H, Math.PI], end: [W, 0, 0] };
  return { d: `M0 ${r(H / 2)}H${r(W)}`, start: [0, H / 2, Math.PI], end: [W, H / 2, 0] };
}

/** An end cap at (x, y) pointing along `a`. */
function cap(end: LineEnd, x: number, y: number, a: number, t: number, color: string): string {
  if (end === "dot") return `<circle cx="${r(x)}" cy="${r(y)}" r="${r(t * 2)}" fill="${color}"/>`;
  if (end === "bar") {
    const L = t * 3, dx = -Math.sin(a) * L, dy = Math.cos(a) * L;
    return `<path d="M${r(x - dx)} ${r(y - dy)}L${r(x + dx)} ${r(y + dy)}" stroke="${color}" stroke-width="${r(t)}" stroke-linecap="round"/>`;
  }
  if (end === "arrow") {
    const L = Math.max(8, t * 4), Wd = L * 0.6;
    const bx = x - Math.cos(a) * L, by = y - Math.sin(a) * L;
    const px = -Math.sin(a) * Wd, py = Math.cos(a) * Wd;
    return `<path d="M${r(x)} ${r(y)}L${r(bx + px)} ${r(by + py)}L${r(bx - px)} ${r(by - py)}Z" fill="${color}"/>`;
  }
  return "";
}

/** The whole line (path, dashes, end caps) in a box, in a resolved color. */
export function lineSvg(o: Record<string, unknown>, w: number, h: number, color: string): string {
  const kind = String(o.kind ?? "straight") as LineKind;
  const t = Math.max(1, Math.min(40, Number(o.width ?? 4) || 4));
  const dash = String(o.dash ?? "solid");
  const end = (["none", "arrow", "dot", "bar"].includes(String(o.ends)) ? String(o.ends) : "arrow") as LineEnd;
  const p = linePath(kind, w, h);
  // The line stops short of an arrow's point, so the point stays sharp.
  const da = dash === "dashes" ? ` stroke-dasharray="${r(t * 4)} ${r(t * 2.5)}"` : dash === "dots" ? ` stroke-dasharray="0 ${r(t * 2)}"` : "";
  const line = `<path d="${p.d}" fill="none" stroke="${color}" stroke-width="${r(t)}" stroke-linecap="${dash === "dots" ? "round" : "butt"}" stroke-linejoin="round"${da}/>`;
  const atEnd = kind === "straight" ? "none" : end;
  const atStart = kind === "two-way" ? end : "none";
  return line + cap(atEnd, p.end[0], p.end[1], p.end[2], t, color) + cap(atStart, p.start[0], p.start[1], p.start[2], t, color);
}

export const LINE: WidgetDef = {
  type: "line", label: "Line", group: "Design", modes: CANVAS, elementor: [], tool: "line",
  hint: "Lines, arrows and connectors, with end caps, dashes, an elbow or a curve.",
  slots: {},
  options: {
    kind: { label: "Kind", type: "select", default: "arrow", choices: [{ value: "straight", label: "Straight" }, { value: "arrow", label: "Arrow" }, { value: "two-way", label: "Two-way" }, { value: "elbow", label: "Elbow" }, { value: "curve", label: "Curve" }], section: "Line" },
    dash: { label: "Dashes", type: "select", default: "solid", choices: [{ value: "solid", label: "Solid" }, { value: "dashes", label: "Dashes" }, { value: "dots", label: "Dots" }], section: "Line" },
    ends: { label: "Ends", type: "select", default: "arrow", choices: [{ value: "none", label: "None" }, { value: "arrow", label: "Arrow" }, { value: "dot", label: "Dot" }, { value: "bar", label: "Bar" }], section: "Line", when: { key: "kind", not: ["straight"] } },
    color: { label: "Color", type: "color", default: "@text", section: "Look", tab: "style" },
    width: { label: "Thickness", type: "number", default: 4, min: 1, max: 40, section: "Look", tab: "style" },
  },
  css: ".ds-line{display:block;width:100%;height:auto;overflow:visible}",
  render(w, ctx) {
    const o = (w.options ?? {}) as Record<string, unknown>;
    return `<svg${ctx.root("ds-line")} viewBox="0 0 400 60" aria-hidden="true">${lineSvg(o, 400, 60, esc(cssColor(String(opt(w, LINE, "color"))) || "currentColor"))}</svg>`;
  },
};

/* ── Table ────────────────────────────────────────────────────────────── */

/** Cells from typed or pasted words: one row per line, cells split by a tab (a spreadsheet's paste) or " | ". */
export function tableCells(text: string): string[][] {
  const lines = String(text ?? "").replace(/\r\n?/g, "\n").split("\n");
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  return lines.map((l) => (l.includes("\t") ? l.split("\t") : l.split(/\s*\|\s*/)).map((c) => c.trim()));
}

/** The words as the table keeps them (" | " between cells), from a grid. */
export function tableText(cells: string[][]): string {
  return cells.map((row) => row.join(" | ")).join("\n");
}

/** A grid exactly `rows` x `cols`: extra cells dropped, missing ones empty. */
export function tableGrid(text: string, rows: number, cols: number): string[][] {
  const c = tableCells(text);
  return Array.from({ length: Math.max(1, rows) }, (_, i) => Array.from({ length: Math.max(1, cols) }, (_, j) => c[i]?.[j] ?? ""));
}

/**
 * Merged cells: a cell holding only "<" joins the cell on its left (that cell
 * spans one more column). Returns, per row, the cells drawn with their span.
 */
export function tableSpans(grid: string[][]): { text: string; col: number; span: number }[][] {
  return grid.map((row) => {
    const out: { text: string; col: number; span: number }[] = [];
    row.forEach((t, j) => {
      if (t === "<" && out.length) out[out.length - 1].span++;
      else out.push({ text: t === "<" ? "" : t, col: j, span: 1 });
    });
    return out;
  });
}

/** Pasted spreadsheet words as the Table's content and size. */
export function pastedTable(text: string): { data: string; rows: number; cols: number } | null {
  const c = tableCells(text).filter((row) => row.some((x) => x));
  if (!c.length) return null;
  const cols = Math.max(...c.map((row) => row.length));
  return { data: tableText(c.map((row) => Array.from({ length: cols }, (_, j) => row[j] ?? ""))), rows: c.length, cols };
}

export const TABLE: WidgetDef = {
  type: "table", label: "Table", group: "Design", modes: CANVAS, elementor: [], tool: "table",
  hint: "Rows and columns: prices, hours, a schedule. Paste straight from a spreadsheet.",
  slots: {
    data: { type: "text", label: "Cells (one row per line, | between cells; a cell with only < joins the cell on its left)", multiline: true, default: "Service | Small yard | Large yard\nMowing | $35 | $55\nClean-up | $90 | $150" },
  },
  options: {
    rows: { label: "Rows", type: "number", default: 3, min: 1, max: 30, section: "Table" },
    cols: { label: "Columns", type: "number", default: 3, min: 1, max: 12, section: "Table" },
    header: { label: "Header row", type: "bool", default: true, section: "Table" },
    headerColor: { label: "Header color", type: "color", default: "@action", section: "Cells", tab: "style" },
    cellColor: { label: "Cell color", type: "color", default: "@surface", section: "Cells", tab: "style" },
    lineColor: { label: "Line color", type: "color", default: "@border", section: "Cells", tab: "style" },
    textColor: { label: "Words color", type: "color", default: "@text", section: "Cells", tab: "style" },
  },
  css: ".ds-table{border-collapse:collapse;width:100%}.ds-table td,.ds-table th{border:1px solid var(--ds-border);padding:.5em .7em;text-align:left}.ds-table th{background:var(--ds-action);color:var(--ds-on-action)}",
  render(w, ctx) {
    const grid = tableGrid(str(slot(w, TABLE, "data")), Number(opt(w, TABLE, "rows")) || 3, Number(opt(w, TABLE, "cols")) || 3);
    const head = opt(w, TABLE, "header") !== false;
    const rows = tableSpans(grid).map((row, i) => `<tr>${row.map((c) => { const tag = head && i === 0 ? "th" : "td"; return `<${tag}${c.span > 1 ? ` colspan="${c.span}"` : ""}>${esc(c.text)}</${tag}>`; }).join("")}</tr>`).join("");
    return `<table${ctx.root("ds-table")}>${rows}</table>`;
  },
};

/** The table on the canvas: cells, header band, lines and words, in a box. */
export function tableSvg(w: WidgetNode, W: number, H: number, color: (v: string | undefined, fb?: string) => string, font: string, size?: number): string {
  const rows = Math.max(1, Number(opt(w, TABLE, "rows")) || 3);
  const cols = Math.max(1, Number(opt(w, TABLE, "cols")) || 3);
  const grid = tableGrid(str(slot(w, TABLE, "data")), rows, cols);
  const head = opt(w, TABLE, "header") !== false;
  const cw = W / cols, rh = H / rows;
  const fs = size ?? Math.max(8, Math.min(rh * 0.42, cw * 0.18, 40));
  const line = color(String(opt(w, TABLE, "lineColor")), "#cbd5e1");
  const cell = color(String(opt(w, TABLE, "cellColor")), "#ffffff");
  const band = color(String(opt(w, TABLE, "headerColor")), "#0f1f2a");
  const ink = color(String(opt(w, TABLE, "textColor")), "#0f1f2a");
  const out: string[] = [`<rect width="${r(W)}" height="${r(H)}" fill="${cell}"/>`];
  if (head) out.push(`<rect width="${r(W)}" height="${r(rh)}" fill="${band}"/>`);
  const onBand = inkOnHex(band);
  tableSpans(grid).forEach((row, i) => {
    row.forEach((c) => {
      const x = c.col * cw, y = i * rh, cwSpan = cw * c.span;
      out.push(`<rect x="${r(x)}" y="${r(y)}" width="${r(cwSpan)}" height="${r(rh)}" fill="none" stroke="${line}" stroke-width="1"/>`);
      if (c.text) {
        const max = Math.max(1, Math.floor((cwSpan - fs * 0.8) / (fs * 0.55)));
        const t = c.text.length > max ? `${c.text.slice(0, Math.max(1, max - 1))}…` : c.text;
        out.push(`<text x="${r(x + fs * 0.4)}" y="${r(y + rh / 2 + fs * 0.35)}" font-family="${esc(font)}" font-size="${r(fs)}" font-weight="${head && i === 0 ? 700 : 400}" fill="${head && i === 0 ? onBand : ink}">${esc(t)}</text>`);
      }
    });
  });
  return out.join("");
}

/** White or near-black words on a hex color, whichever reads. */
function inkOnHex(hex: string): string {
  const m = /^#([0-9a-f]{6})/i.exec(hex);
  if (!m) return "#ffffff";
  const n = parseInt(m[1], 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.6 ? "#0f1f2a" : "#ffffff";
}

/* ── Graphic ──────────────────────────────────────────────────────────── */

export const GRAPHIC: WidgetDef = {
  type: "graphic", label: "Graphic", group: "Design", modes: CANVAS, elementor: [], tool: "graphic",
  hint: "Illustrations, hand-drawn marks, seasonal pictures and stickers, made by us: free to use and to sell.",
  slots: {},
  options: {
    // Picked in the library picker (design/ui/CanvasWidgetExtras.tsx), with a picture of each, never this list.
    graphic: { label: "Graphic", type: "select", default: "sparkle-drawn", choices: GRAPHICS.map((g) => ({ value: g.id, label: g.label })), section: "Graphic", showIf: () => false },
    color: { label: "Color", type: "color", default: "@action", section: "Colors", tab: "style" },
    color2: { label: "Second color (words on a sticker, inner parts)", type: "color", default: "@white", section: "Colors", tab: "style" },
    lineWidth: { label: "Line thickness (hand-drawn)", type: "number", default: 5, min: 1, max: 20, section: "Colors", tab: "style" },
  },
  css: ".ds-graphic{display:block;width:100%;height:auto}",
  render(w, ctx) {
    const ink = esc(cssColor(String(opt(w, GRAPHIC, "color"))) || "currentColor");
    const paper = esc(cssColor(String(opt(w, GRAPHIC, "color2"))) || "#fff");
    return `<svg${ctx.root("ds-graphic")} viewBox="0 0 100 100" aria-hidden="true">${graphicSvg(String(opt(w, GRAPHIC, "graphic")), 100, 100, ink, paper, Number(opt(w, GRAPHIC, "lineWidth")) || 5)}</svg>`;
  },
};

export { GRAPHIC_CATEGORIES };

/* ── Text combination ─────────────────────────────────────────────────── */

export interface TextCombo {
  id: string;
  label: string;
  top: string;
  bottom: string;
  /** Share of the box's height each line takes. */
  topShare: number;
  bottomShare: number;
  topWeight: number;
  bottomWeight: number;
  /** Which line wears the accent color. */
  accent: "top" | "bottom";
  upper: boolean;
  /** "heading" or "body": which Brand kit font each line uses. */
  topFont: "heading" | "body";
  bottomFont: "heading" | "body";
}

export const TEXT_COMBOS: TextCombo[] = [
  { id: "big-sale", label: "Big sale", top: "Big", bottom: "Sale", topShare: 0.3, bottomShare: 0.6, topWeight: 600, bottomWeight: 900, accent: "bottom", upper: true, topFont: "body", bottomFont: "heading" },
  { id: "thank-you", label: "Thank you", top: "Thank you", bottom: "for choosing us", topShare: 0.6, bottomShare: 0.26, topWeight: 800, bottomWeight: 400, accent: "top", upper: false, topFont: "heading", bottomFont: "body" },
  { id: "now-open", label: "Now open", top: "Now", bottom: "Open", topShare: 0.3, bottomShare: 0.6, topWeight: 500, bottomWeight: 900, accent: "bottom", upper: true, topFont: "body", bottomFont: "heading" },
  { id: "percent-off", label: "20% off", top: "20% off", bottom: "your first visit", topShare: 0.62, bottomShare: 0.24, topWeight: 900, bottomWeight: 500, accent: "top", upper: true, topFont: "heading", bottomFont: "body" },
  { id: "grand-opening", label: "Grand opening", top: "Grand", bottom: "Opening", topShare: 0.42, bottomShare: 0.46, topWeight: 400, bottomWeight: 900, accent: "top", upper: true, topFont: "body", bottomFont: "heading" },
  { id: "book-today", label: "Book today", top: "Book today", bottom: "Spots fill fast", topShare: 0.56, bottomShare: 0.28, topWeight: 800, bottomWeight: 500, accent: "top", upper: false, topFont: "heading", bottomFont: "body" },
  { id: "save-date", label: "Save the date", top: "Save the date", bottom: "April 15", topShare: 0.3, bottomShare: 0.56, topWeight: 600, bottomWeight: 900, accent: "bottom", upper: true, topFont: "body", bottomFont: "heading" },
  { id: "were-hiring", label: "We're hiring", top: "We're", bottom: "Hiring", topShare: 0.32, bottomShare: 0.58, topWeight: 500, bottomWeight: 900, accent: "bottom", upper: true, topFont: "body", bottomFont: "heading" },
];

export const TEXT_COMBO_BY_ID: Record<string, TextCombo> = Object.fromEntries(TEXT_COMBOS.map((c) => [c.id, c]));

export const TEXT_COMBO: WidgetDef = {
  type: "text-combo", label: "Text combination", group: "Design", modes: CANVAS, elementor: [], tool: "text-combo",
  hint: "A heading and a line that already look right together. Each line stays editable.",
  slots: {
    top: { type: "text", label: "First line", default: "Big" },
    bottom: { type: "text", label: "Second line", default: "Sale" },
  },
  options: {
    // Picked with the combination buttons (design/ui/CanvasWidgetExtras.tsx), which set the words too.
    combo: { label: "Combination", type: "select", default: "big-sale", choices: TEXT_COMBOS.map((c) => ({ value: c.id, label: c.label })), section: "Combination", showIf: () => false },
    accentColor: { label: "Accent color (one line)", type: "color", default: "@action", section: "Colors", tab: "style" },
  },
  css: ".ds-combo{display:grid;gap:.1em;line-height:1}.ds-combo b{font-family:var(--ds-font-heading)}",
  render(w, ctx) {
    const c = TEXT_COMBO_BY_ID[String(opt(w, TEXT_COMBO, "combo"))] ?? TEXT_COMBOS[0];
    const t = str(slot(w, TEXT_COMBO, "top")), b = str(slot(w, TEXT_COMBO, "bottom"));
    const up = (s: string) => (c.upper ? s.toUpperCase() : s);
    return `<div${ctx.root("ds-combo")}><span style="font-weight:${c.topWeight};font-size:${r(c.topShare * 4)}em">${esc(up(t))}</span><b style="font-weight:${c.bottomWeight};font-size:${r(c.bottomShare * 4)}em">${esc(up(b))}</b></div>`;
  },
};

/** The combination on the canvas: two centered lines, each fitted to the box's width. */
export function comboSvg(w: WidgetNode, W: number, H: number, o: { color: string; accent: string; font: (f: "heading" | "body") => string; measure?: (text: string, font: { family: string; size: number; weight: number }) => number; align?: string; italic?: boolean }): string {
  const c = TEXT_COMBO_BY_ID[String(opt(w, TEXT_COMBO, "combo"))] ?? TEXT_COMBOS[0];
  const lines = [
    { text: str(slot(w, TEXT_COMBO, "top")), share: c.topShare, weight: c.topWeight, font: o.font(c.topFont), fill: c.accent === "top" ? o.accent : o.color },
    { text: str(slot(w, TEXT_COMBO, "bottom")), share: c.bottomShare, weight: c.bottomWeight, font: o.font(c.bottomFont), fill: c.accent === "bottom" ? o.accent : o.color },
  ];
  const align = o.align === "left" || o.align === "right" ? o.align : "center";
  const x = align === "left" ? 0 : align === "right" ? W : W / 2;
  const anchor = align === "left" ? "start" : align === "right" ? "end" : "middle";
  let y = 0;
  const gap = H * (1 - c.topShare - c.bottomShare) / 2;
  return lines.map((l, i) => {
    const words = c.upper ? l.text.toUpperCase() : l.text;
    const per100 = o.measure && words ? o.measure(words, { family: l.font, size: 100, weight: l.weight }) / 100 : words.length * 0.6 * (c.upper ? 1.12 : 1);
    const size = Math.max(6, Math.min(H * l.share, (W * 0.98) / Math.max(0.01, per100)));
    y += (i === 0 ? 0 : gap) + size * 0.9 + (i === 0 ? (H * l.share - size) / 2 : 0);
    const out = `<text x="${r(x)}" y="${r(y)}" font-family="${esc(l.font)}" font-size="${r(size)}" font-weight="${l.weight}"${o.italic ? ` font-style="italic"` : ""} fill="${l.fill}" text-anchor="${anchor}">${esc(words)}</text>`;
    y += size * 0.15;
    return out;
  }).join("");
}

export const CANVAS_MORE_WIDGETS: WidgetDef[] = [LINE, GRAPHIC, TABLE, TEXT_COMBO];
