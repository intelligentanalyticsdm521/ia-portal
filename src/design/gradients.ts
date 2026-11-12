/**
 * design/gradients.ts — gradients in the color control (port from the older
 * Creative Studio, which had them on shapes and the page; 11 Nov 2026).
 *
 * Linear (with an angle) and radial, two colors, for a shape's fill, the
 * words and the page background. One spec, two drawings: an SVG gradient for
 * the canvas (design/canvas.ts) and a CSS gradient for a web page or a
 * document (design/tokens.ts, design/widgets/design.ts). Colors stay tokens
 * until drawn, so a theme or Brand kit change restyles the gradient too.
 *
 * Pure: no React.
 */

export type GradientKind = "linear" | "radial";

export interface Gradient {
  kind: GradientKind;
  from: string;
  to: string;
  /** Linear only: CSS degrees (0 = to the top, 90 = to the right). 180 when absent. */
  angle?: number;
}

const r = (n: number) => String(Math.round(n * 1000) / 1000);

/** A gradient from widget options (a Shape's fill): fillType, fill, fill2, fillAngle. Null when it is one color. */
export function gradientOfOptions(o: Record<string, unknown> | undefined, keys = { type: "fillType", from: "fill", to: "fill2", angle: "fillAngle" }): Gradient | null {
  const kind = String(o?.[keys.type] ?? "");
  if (kind !== "linear" && kind !== "radial") return null;
  const from = String(o?.[keys.from] ?? "") || "@action";
  const to = String(o?.[keys.to] ?? "") || "@brand-accent";
  const a = Number(o?.[keys.angle]);
  return { kind, from, to, ...(Number.isFinite(a) ? { angle: a } : {}) };
}

/** A StyleProps gradient ({from, to, angle, kind?, type?}) as a Gradient; null when absent. Radial is kind or type (G7, 12 Nov 2026). */
export function gradientOfStyle(g: { from?: string; to?: string; angle?: number; kind?: GradientKind; type?: GradientKind } | undefined | null): Gradient | null {
  if (!g || !g.from || !g.to) return null;
  return { kind: g.kind === "radial" || g.type === "radial" ? "radial" : "linear", from: g.from, to: g.to, ...(typeof g.angle === "number" ? { angle: g.angle } : {}) };
}

/** The SVG gradient element (objectBoundingBox units), colors resolved by `color`; `web` writes them as style (theme variables). */
export function svgGradient(id: string, g: Gradient, color: (v: string) => string, web = false): string {
  // On a web page the colors may be theme variables, which only CSS reads: style, not attributes.
  const stop = (at: string, c: string) => (web ? `<stop offset="${at}" style="stop-color:${escAttr(c)}"/>` : `<stop offset="${at}" stop-color="${escAttr(c)}"/>`);
  const stops = stop("0", color(g.from)) + stop("1", color(g.to));
  if (g.kind === "radial") return `<radialGradient id="${escAttr(id)}" cx="0.5" cy="0.5" r="0.5">${stops}</radialGradient>`;
  // CSS angle: 0 = toward the top, clockwise. In the 0..1 box, the line runs through the middle.
  const a = ((typeof g.angle === "number" ? g.angle : 180) * Math.PI) / 180;
  const dx = Math.sin(a) / 2;
  const dy = -Math.cos(a) / 2;
  return `<linearGradient id="${escAttr(id)}" x1="${r(0.5 - dx)}" y1="${r(0.5 - dy)}" x2="${r(0.5 + dx)}" y2="${r(0.5 + dy)}">${stops}</linearGradient>`;
}

/** The CSS gradient, colors resolved by `color` ("" when either color is missing). */
export function cssGradient(g: Gradient, color: (v: string) => string): string {
  const a = color(g.from);
  const b = color(g.to);
  if (!a || !b) return "";
  if (g.kind === "radial") return `radial-gradient(circle,${a},${b})`;
  return `linear-gradient(${typeof g.angle === "number" ? g.angle : 180}deg,${a},${b})`;
}

function escAttr(s: string): string {
  return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}
