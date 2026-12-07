/**
 * design/chart.ts — the Chart widget's drawing (port from the older Creative
 * Studio's chart layer, builder/adapters/mybrand/scene.ts chartToSvg,
 * 11 Nov 2026): bar, line and ring as it drew them, plus pie and progress
 * from the parity checklist. Numbers from the widget's data table; colors are
 * the theme's chart colors (or one color per row).
 *
 * The SAME geometry on the canvas (attributes) and on a web page (style, so a
 * theme variable works): the caller hands `paint`.
 *
 * Pure: no React.
 */

export type ChartKind = "bar" | "line" | "pie" | "ring" | "progress";

export const CHART_CHOICES: { value: ChartKind; label: string }[] = [
  { value: "bar", label: "Bars" },
  { value: "line", label: "Line" },
  { value: "pie", label: "Pie" },
  { value: "ring", label: "Ring" },
  { value: "progress", label: "Progress (the first row, out of 100)" },
];

export interface ChartRow {
  label: string;
  value: number;
  color?: string;
}

/** The rows of a data table slot, tolerant of half-filled rows. */
export function chartRows(v: unknown): ChartRow[] {
  if (!Array.isArray(v)) return [];
  return v.map((r) => {
    const o = (r ?? {}) as Record<string, unknown>;
    const value = Number(String(o.value ?? "").replace(/[^0-9.\-]/g, ""));
    return { label: String(o.label ?? ""), value: Number.isFinite(value) ? Math.max(0, value) : 0, ...(o.color ? { color: String(o.color) } : {}) };
  });
}

/** The number written on a mark: whole numbers whole, else one decimal (the older studio's rule). */
export function chartValue(value: number, prefix = "", suffix = ""): string {
  const n = Number(value) || 0;
  return `${prefix}${Number.isInteger(n) ? String(n) : n.toFixed(1)}${suffix}`;
}

const CYCLE = ["@cat-1", "@cat-2", "@cat-3", "@cat-4", "@cat-5", "@cat-6"];
const r = (n: number) => String(Math.round(n * 100) / 100);

export interface ChartDraw {
  kind: ChartKind;
  rows: ChartRow[];
  w: number;
  h: number;
  showValues?: boolean;
  prefix?: string;
  suffix?: string;
  /** A paint attribute for a color token or literal: fill="#.." on the canvas, style="fill:var(..)" on a web page. */
  paint: (what: "fill" | "stroke", color: string) => string;
  font: string;
  esc: (s: string) => string;
  /**
   * Animate > Grow (Canvas Studio, 16 Nov 2026): how far the chart has grown, 0 to 1: bars rise, the
   * line draws from the left, pie and ring slices sweep round, progress fills, and the numbers count
   * with them. Absent: the whole chart (the bytes as before).
   */
  grow?: number;
  /** Progress only: the ring alone, thicker, with no number or label inside (the number is set beside it; 7 Dec 2026 infographics). */
  bare?: boolean;
}

/** A line's points as far as `x` from the left (the last point cut where the line reaches it). */
export function lineUpTo(pts: { x: number; y: number }[], x: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.x <= x + 1e-9) { out.push(p); continue; }
    const a = pts[i - 1];
    if (a) { const k = (x - a.x) / Math.max(1e-9, p.x - a.x); out.push({ x, y: a.y + (p.y - a.y) * k }); }
    break;
  }
  return out;
}

/** The chart's marks, drawn in a box `w` x `h` at the origin. "" when there is nothing to draw. */
export function chartMarks(o: ChartDraw): string {
  const { w, h, esc } = o;
  const g = typeof o.grow === "number" && o.grow < 1 ? Math.max(0, o.grow) : null;
  // Growing: every value (and the number written on it) at its share of the way; the scale stays the whole chart's.
  const full = o.rows;
  const rows = g === null ? full : full.map((v) => ({ ...v, value: v.value * g }));
  if (!rows.length || w <= 0 || h <= 0) return "";
  const color = (i: number) => rows[i]?.color || CYCLE[i % CYCLE.length];
  // The number written on a mark while it grows: whole while the real one is whole (no 4.4 on the way to 12).
  const said = (i: number) => (g !== null && Number.isInteger(full[i].value) ? Math.round(rows[i].value) : rows[i].value);
  const labelSize = Math.max(10, Math.round(Math.min(w, h) * 0.055));
  const valueSize = Math.max(9, Math.round(labelSize * 0.92));
  const txt = (x: number, y: number, size: number, words: string, weight = 400) =>
    `<text x="${r(x)}" y="${r(y)}" font-family="${esc(o.font)}" font-size="${size}" font-weight="${weight}" ${o.paint("fill", "@text")} text-anchor="middle">${esc(words)}</text>`;
  const parts: string[] = [];
  if (o.kind === "bar") {
    const labelBand = labelSize * 1.6;
    const valueBand = o.showValues ? valueSize * 1.35 : 0;
    const plotH = Math.max(1, h - labelBand);
    const max = Math.max(...full.map((v) => v.value), 1);
    const slot = w / rows.length;
    const barW = slot * 0.68;
    rows.forEach((v, i) => {
      const barH = (v.value / max) * (plotH - valueBand);
      const bx = i * slot + (slot - barW) / 2;
      parts.push(`<rect x="${r(bx)}" y="${r(plotH - barH)}" width="${r(barW)}" height="${r(barH)}" rx="${r(Math.min(6, barW / 6))}" ${o.paint("fill", color(i))}/>`);
      if (o.showValues) parts.push(txt(bx + barW / 2, plotH - barH - valueSize * 0.4, valueSize, chartValue(said(i), o.prefix, o.suffix), 600));
      if (v.label) parts.push(txt(bx + barW / 2, plotH + labelSize * 1.15, labelSize, v.label));
    });
  } else if (o.kind === "line") {
    const hasLabels = rows.some((v) => v.label);
    const plotH = Math.max(1, h - (hasLabels ? labelSize * 1.6 : 0));
    const max = Math.max(...full.map((v) => v.value), 1);
    const stepX = rows.length > 1 ? (w * 0.9) / (rows.length - 1) : 0;
    // Growing, the line draws from the left: its points at their full height, shown as far as it has come.
    const pts = (g === null ? rows : full).map((v, i) => ({ x: rows.length > 1 ? w * 0.05 + i * stepX : w / 2, y: plotH - (v.value / max) * plotH * 0.85 }));
    const reach = rows.length > 1 ? w * 0.05 + w * 0.9 * (g ?? 1) : w;
    const shown = g === null ? pts : lineUpTo(pts, reach);
    if (shown.length) parts.push(`<polyline points="${shown.map((p) => `${r(p.x)},${r(p.y)}`).join(" ")}" fill="none" ${o.paint("stroke", color(0))} stroke-width="${Math.max(2, Math.round(Math.min(w, h) * 0.012))}" stroke-linejoin="round" stroke-linecap="round"/>`);
    pts.forEach((p, i) => {
      if (g !== null && p.x > reach + 0.5) return;
      parts.push(`<circle cx="${r(p.x)}" cy="${r(p.y)}" r="${Math.max(3, Math.round(Math.min(w, h) * 0.016))}" ${o.paint("fill", color(i))}/>`);
      if (o.showValues) parts.push(txt(p.x, p.y - valueSize * 0.8, valueSize, chartValue(full[i].value, o.prefix, o.suffix), 600));
      if (rows[i].label) parts.push(txt(p.x, plotH + labelSize * 1.15, labelSize, rows[i].label));
    });
  } else if (o.kind === "pie" || o.kind === "ring") {
    const cx = w / 2, cy = h / 2;
    const R = (Math.min(w, h) / 2) * 0.92;
    const ring = o.kind === "pie" ? R : R * 0.38;
    const rMid = R - ring / 2;
    const total = full.reduce((a, v) => a + v.value, 0) || 1;
    const circ = 2 * Math.PI * rMid;
    let offset = 0;
    rows.forEach((v, i) => {
      const frac = v.value / total;
      const dash = Math.max(0, frac * circ - (o.kind === "pie" ? 0 : 1.5));
      parts.push(`<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(rMid)}" fill="none" ${o.paint("stroke", color(i))} stroke-width="${r(ring)}" stroke-dasharray="${r(dash)} ${r(circ - dash)}" stroke-dashoffset="${r(-offset * circ)}" transform="rotate(-90 ${r(cx)} ${r(cy)})"/>`);
      offset += frac;
    });
    if (o.showValues && o.kind === "ring") parts.push(txt(cx, cy + valueSize * 0.35, Math.round(valueSize * 1.6), chartValue(said(0), o.prefix, o.suffix), 700));
  } else {
    // Progress: the first row out of 100, as a ring.
    const v = Math.max(0, Math.min(100, said(0)));
    const cx = w / 2, cy = h / 2;
    const R = (Math.min(w, h) / 2) * 0.92;
    const ring = R * (o.bare ? 0.3 : 0.2);
    const rMid = R - ring / 2;
    const circ = 2 * Math.PI * rMid;
    // The real share while it grows (not the rounded number written on it), so a bare ring fills smoothly.
    const share = o.bare ? Math.max(0, Math.min(100, rows[0].value)) : v;
    parts.push(`<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(rMid)}" fill="none" ${o.paint("stroke", "@border")} stroke-width="${r(ring)}"/>`);
    parts.push(`<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(rMid)}" fill="none" ${o.paint("stroke", color(0))} stroke-width="${r(ring)}" stroke-linecap="${o.bare ? "butt" : "round"}" stroke-dasharray="${r((share / 100) * circ)} ${r(circ)}" transform="rotate(-90 ${r(cx)} ${r(cy)})"/>`);
    if (o.bare) return parts.join("");
    parts.push(txt(cx, cy + R * 0.12, Math.round(R * 0.36), chartValue(v, o.prefix, o.suffix || "%"), 700));
    if (rows[0].label) parts.push(txt(cx, cy + R * 0.42, Math.round(R * 0.14), rows[0].label));
  }
  return parts.join("");
}
