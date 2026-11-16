/**
 * design/widgets/drawing.ts — the Drawing widget (approved Canvas mockup,
 * "Pen, marker, highlighter, eraser, color, thickness, see-through": the
 * Drawing widget, its tools in its right panel; Canvas parity 16 Nov 2026).
 *
 * The drawing is ONE widget: its lines are kept in its content as strokes,
 * each point a share (0 to 1000) of the widget's width and height, so the
 * drawing stretches with the widget. The stage turns the pointer into strokes
 * while the widget is selected and Draw is on (design/ui/CanvasParts.tsx).
 *
 * Pure: no React.
 */
import { esc } from "../html";
import { cssColor } from "../tokens";
import { opt, type WidgetDef } from "./types";
import type { WidgetNode } from "../schema";

export type DrawTool = "pen" | "marker" | "highlighter" | "eraser";

export interface Stroke {
  tool: Exclude<DrawTool, "eraser">;
  color: string;
  /** Thickness, px at the widget's size when drawn. */
  width: number;
  /** See-through, 0 to 90 (%). */
  see: number;
  /** "x y x y ...", each 0 to 1000. */
  pts: string;
}

export const DRAW_TOOLS: { value: DrawTool; label: string }[] = [
  { value: "pen", label: "Pen" }, { value: "marker", label: "Marker" }, { value: "highlighter", label: "Highlighter" }, { value: "eraser", label: "Eraser" },
];

export const DRAWING: WidgetDef = {
  type: "drawing", label: "Drawing", group: "Design", modes: ["designhub", "social"], elementor: [], tool: "drawing",
  hint: "Pen, marker, highlighter: draw on the design. The drawing is one piece you can move, resize and turn.",
  slots: {},
  options: {
    tool: { label: "Tool", type: "select", default: "marker", choices: DRAW_TOOLS, section: "Draw" },
    color: { label: "Color", type: "color", default: "@action", section: "Draw" },
    width: { label: "Thickness (px)", type: "number", default: 8, min: 1, max: 80, section: "Draw" },
    see: { label: "See-through (%)", type: "number", default: 0, min: 0, max: 90, section: "Draw" },
    smooth: { label: "Smooth my lines", type: "bool", default: true, section: "Draw" },
  },
  css: ".ds-drawing{display:block;width:100%;height:auto}",
  render(w, ctx) {
    return `<svg${ctx.root("ds-drawing")} viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">${drawingSvg(w, 1000, 1000, (v, fb) => esc(cssColor(v ?? "") || fb || "currentColor"))}</svg>`;
  },
};

/** The strokes a Drawing keeps (tolerant of half-made ones). */
export function strokesOf(w: WidgetNode): Stroke[] {
  const raw = (w.content as Record<string, unknown> | undefined)?.strokes;
  if (!Array.isArray(raw)) return [];
  return raw.filter((s): s is Stroke => !!s && typeof s === "object" && typeof (s as Stroke).pts === "string" && (s as Stroke).pts.trim().length > 0);
}

/** Points as pairs. */
export function pointsOf(pts: string): [number, number][] {
  const n = pts.trim().split(/\s+/).map(Number).filter((v) => Number.isFinite(v));
  const out: [number, number][] = [];
  for (let i = 0; i + 1 < n.length; i += 2) out.push([n[i], n[i + 1]]);
  return out;
}

const q = (n: number) => String(Math.round(n * 10) / 10);

/** Smooth my lines: two rounds of corner cutting (Chaikin), the ends kept. */
export function smoothPoints(p: [number, number][]): [number, number][] {
  let pts = p;
  for (let round = 0; round < 2 && pts.length > 2; round++) {
    const out: [number, number][] = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      out.push([x0 * 0.75 + x1 * 0.25, y0 * 0.75 + y1 * 0.25], [x0 * 0.25 + x1 * 0.75, y0 * 0.25 + y1 * 0.75]);
    }
    out.push(pts[pts.length - 1]);
    pts = out;
  }
  return pts;
}

/** A finished stroke from the pointer's points (0 to 1000), smoothed when asked, kept to one decimal. */
export function makeStroke(points: [number, number][], o: { tool: Exclude<DrawTool, "eraser">; color: string; width: number; see: number; smooth: boolean }): Stroke | null {
  if (!points.length) return null;
  const p = o.smooth ? smoothPoints(points) : points;
  return { tool: o.tool, color: o.color, width: Math.max(1, Math.min(80, o.width)), see: Math.max(0, Math.min(90, o.see)), pts: p.map(([x, y]) => `${q(Math.max(0, Math.min(1000, x)))} ${q(Math.max(0, Math.min(1000, y)))}`).join(" ") };
}

/** The eraser: every stroke a point of the eraser's path comes within `reach` (0 to 1000 units) of is taken away. */
export function eraseStrokes(strokes: Stroke[], path: [number, number][], reach: number): Stroke[] {
  return strokes.filter((s) => {
    const p = pointsOf(s.pts);
    const segs: [[number, number], [number, number]][] = p.length === 1 ? [[p[0], p[0]]] : p.slice(1).map((b, i) => [p[i], b]);
    return !segs.some(([a, b]) => path.some((e) => segmentDistance(e, a, b) <= reach));
  });
}

/** How far a point is from a line segment. */
export function segmentDistance([px, py]: [number, number], [ax, ay]: [number, number], [bx, by]: [number, number]): number {
  const dx = bx - ax, dy = by - ay;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** The drawing as SVG in a box `W` x `H`. A pen is as thick as asked, a marker half again, a highlighter twice and see-through. */
export function drawingSvg(w: WidgetNode, W: number, H: number, color: (v: string | undefined, fb?: string) => string): string {
  const kx = W / 1000, ky = H / 1000;
  return strokesOf(w).map((s) => {
    const pts = pointsOf(s.pts);
    if (!pts.length) return "";
    const width = s.width * (s.tool === "marker" ? 1.5 : s.tool === "highlighter" ? 2.5 : 1);
    const op = Math.max(0.05, (1 - (s.see ?? 0) / 100) * (s.tool === "highlighter" ? 0.45 : 1));
    const d = pts.length === 1 ? `M${q(pts[0][0] * kx)} ${q(pts[0][1] * ky)}h0.01` : `M${pts.map(([x, y]) => `${q(x * kx)} ${q(y * ky)}`).join("L")}`;
    return `<path d="${d}" fill="none" stroke="${color(s.color, "#0f1f2a")}" stroke-width="${q(width)}" stroke-linecap="${s.tool === "highlighter" ? "square" : "round"}" stroke-linejoin="round"${op < 1 ? ` stroke-opacity="${q(op)}"` : ""}/>`;
  }).join("");
}

/** The pen as the right panel has it set (for the stage). */
export function penOf(w: WidgetNode): { tool: DrawTool; color: string; width: number; see: number; smooth: boolean } {
  return {
    tool: (["pen", "marker", "highlighter", "eraser"].includes(String(opt(w, DRAWING, "tool"))) ? String(opt(w, DRAWING, "tool")) : "marker") as DrawTool,
    color: String(opt(w, DRAWING, "color") || "@action"),
    width: Number(opt(w, DRAWING, "width")) || 8,
    see: Number(opt(w, DRAWING, "see")) || 0,
    smooth: opt(w, DRAWING, "smooth") !== false,
  };
}
