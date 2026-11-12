/**
 * design/textEffects.ts — Text effects and Curve (port from the older Creative
 * Studio, builder/adapters/mybrand/textEffects.ts, 11 Nov 2026).
 *
 * Shadow, Lift, Hollow, Splice, Outline, Echo and Neon are the older studio's
 * own, with its numbers (proportions of the font size, so the same effect
 * reads the same on a caption and a headline). Glitch and Background are the
 * two the parity checklist adds; they are built the same way.
 *
 * One meaning, two drawings:
 *   · the canvas (design/canvas.ts) paints copies of the words behind them
 *     (`effectPasses`) and the words themselves (`mainPaint`);
 *   · a web page writes the same thing as CSS in em (`effectCss`).
 *
 * Curve: arc up, arc down or a full circle, drawn on a path (`curvePath`),
 * the same path on the canvas and on a web page.
 *
 * Pure: no React.
 */

export type TextEffect = "none" | "shadow" | "lift" | "hollow" | "splice" | "outline" | "echo" | "glitch" | "neon" | "background";

export const TEXT_EFFECT_CHOICES: { value: TextEffect; label: string }[] = [
  { value: "none", label: "No effect" },
  { value: "shadow", label: "Shadow" },
  { value: "lift", label: "Lift" },
  { value: "hollow", label: "Hollow" },
  { value: "splice", label: "Splice" },
  { value: "outline", label: "Outline" },
  { value: "echo", label: "Echo" },
  { value: "glitch", label: "Glitch" },
  { value: "neon", label: "Neon" },
  { value: "background", label: "Background" },
];

/** The effects that use the Effect color (the others are black shadows or the words' own color). */
export const EFFECTS_WITH_COLOR: TextEffect[] = ["splice", "outline", "echo", "glitch", "neon", "background"];

export function asEffect(v: unknown): TextEffect {
  return TEXT_EFFECT_CHOICES.some((c) => c.value === v) ? (v as TextEffect) : "none";
}

/** One painted copy of the words, behind them. */
export interface EffectPass {
  dx: number;
  dy: number;
  fill: string;
  opacity: number;
  /** Blur radius, px; 0 = hard edged. */
  blur: number;
}

export interface MainPaint {
  fill: string;
  stroke: string | null;
  strokeWidth: number;
}

/** The second color when none is chosen. */
function secondOf(effect: TextEffect, color: string, second: string | null | undefined): string {
  if (second) return second;
  if (effect === "glitch") return "#00E5FF";
  if (effect === "outline") return "#111827";
  if (effect === "background") return "#FDE68A";
  return color;
}

/** Copies behind the words, back to front (the older studio's numbers; glitch added). */
export function effectPasses(effect: TextEffect, size: number, color: string, second?: string | null): EffectPass[] {
  const s = Math.max(1, size);
  const c2 = secondOf(effect, color, second);
  switch (effect) {
    case "echo": return [{ dx: s * 0.13, dy: s * 0.13, fill: c2, opacity: 0.25, blur: 0 }, { dx: s * 0.065, dy: s * 0.065, fill: c2, opacity: 0.45, blur: 0 }];
    case "splice": return [{ dx: s * 0.06, dy: s * 0.06, fill: c2, opacity: 1, blur: 0 }];
    case "neon": return [{ dx: 0, dy: 0, fill: c2, opacity: 0.55, blur: s * 0.34 }, { dx: 0, dy: 0, fill: c2, opacity: 0.85, blur: s * 0.14 }];
    case "lift": return [{ dx: 0, dy: Math.max(1, Math.round(s * 0.06)), fill: "#000000", opacity: 0.45, blur: Math.max(1.5, s * 0.06) }];
    case "shadow": { const off = Math.max(1, Math.round(s * 0.045)); return [{ dx: off, dy: off, fill: "#000000", opacity: 0.35, blur: 0 }]; }
    case "glitch": return [{ dx: -s * 0.04, dy: 0, fill: c2, opacity: 0.85, blur: 0 }, { dx: s * 0.04, dy: 0, fill: "#FF2E88", opacity: 0.85, blur: 0 }];
    default: return [];
  }
}

/** How the words themselves are painted. Hollow and Splice are see-through. */
export function mainPaint(effect: TextEffect, size: number, color: string, second?: string | null): MainPaint {
  const s = Math.max(1, size);
  if (effect === "hollow") return { fill: "none", stroke: color, strokeWidth: Math.max(1, Math.round(s * 0.05)) };
  if (effect === "splice") return { fill: "none", stroke: color, strokeWidth: Math.max(1, Math.round(s * 0.045)) };
  if (effect === "outline") return { fill: color, stroke: secondOf(effect, color, second), strokeWidth: Math.max(1, Math.round(s * 0.08)) };
  return { fill: color, stroke: null, strokeWidth: 0 };
}

/** Background: the band behind the words, and its padding (share of the font size). */
export function backgroundBand(effect: TextEffect, color: string, second?: string | null): { fill: string; pad: number } | null {
  return effect === "background" ? { fill: secondOf(effect, color, second), pad: 0.25 } : null;
}

/**
 * The effect as CSS declarations for a web page, in em so it follows the
 * size. `second` is a CSS color (already resolved), or "" for the default.
 */
export function effectCss(effect: TextEffect, second: string): string[] {
  const mix = (c: string, pct: number) => `color-mix(in srgb,${c} ${pct}%,transparent)`;
  const c2 = second || "currentColor";
  switch (effect) {
    case "shadow": return ["text-shadow:.045em .045em 0 rgba(0,0,0,.35)"];
    case "lift": return ["text-shadow:0 .06em .06em rgba(0,0,0,.45)"];
    case "hollow": return ["-webkit-text-fill-color:transparent", "-webkit-text-stroke:.05em currentColor"];
    case "splice": return ["-webkit-text-fill-color:transparent", "-webkit-text-stroke:.045em currentColor", `text-shadow:.06em .06em 0 ${second || "currentColor"}`];
    case "outline": return [`-webkit-text-stroke:.08em ${second || "#111827"}`, "paint-order:stroke fill"];
    case "echo": return [`text-shadow:.065em .065em 0 ${mix(c2, 45)},.13em .13em 0 ${mix(c2, 25)}`];
    case "glitch": return [`text-shadow:-.04em 0 0 ${second || "#00E5FF"},.04em 0 0 #FF2E88`];
    case "neon": return [`text-shadow:0 0 .14em ${c2},0 0 .34em ${mix(c2, 55)}`];
    case "background": return [`background:${second || "#FDE68A"}`, "padding:.1em .3em", "border-radius:.15em", "-webkit-box-decoration-break:clone", "box-decoration-break:clone"];
    default: return [];
  }
}

/* ── Curve ─────────────────────────────────────────────────────────────── */

export type CurveKind = "none" | "up" | "down" | "circle";

export const CURVE_CHOICES: { value: CurveKind; label: string }[] = [
  { value: "none", label: "Straight" },
  { value: "up", label: "Arc up" },
  { value: "down", label: "Arc down" },
  { value: "circle", label: "Full circle" },
];

export function asCurve(v: unknown): CurveKind {
  return v === "up" || v === "down" || v === "circle" ? v : "none";
}

const n2 = (n: number) => String(Math.round(n * 100) / 100);

/**
 * The path the words run along, in a box `w` x `h`, for a font `size`.
 * Arc up and Arc down bow by `amount` percent of half the width (100 = a
 * half circle); Full circle runs around the middle of the box, starting at
 * the top. The words sit centered on it (startOffset 50%).
 */
export function curvePath(kind: CurveKind, w: number, h: number, amount: number, size: number): string {
  const W = Math.max(1, w);
  if (kind === "circle") {
    const R = Math.max(4, Math.min(W, Math.max(1, h)) / 2 - size);
    const cx = W / 2;
    const cy = Math.max(1, h) / 2;
    return `M${n2(cx)} ${n2(cy + R)}A${n2(R)} ${n2(R)} 0 1 1 ${n2(cx)} ${n2(cy - R)}A${n2(R)} ${n2(R)} 0 1 1 ${n2(cx)} ${n2(cy + R)}`;
  }
  const half = W / 2;
  const b = Math.max(1, (Math.max(5, Math.min(100, amount)) / 100) * half);
  const r = (half * half + b * b) / (2 * b);
  if (kind === "down") return `M0 ${n2(size)}A${n2(r)} ${n2(r)} 0 0 0 ${n2(W)} ${n2(size)}`;
  return `M0 ${n2(size + b)}A${n2(r)} ${n2(r)} 0 0 1 ${n2(W)} ${n2(size + b)}`;
}

/** How tall a box an arc needs (words above or below the bow included). */
export function curveHeight(kind: CurveKind, w: number, amount: number, size: number): number {
  if (kind === "circle") return w;
  const b = Math.max(1, (Math.max(5, Math.min(100, amount)) / 100) * (w / 2));
  return Math.ceil(size * 1.3 + b);
}

/**
 * A curved line as inline SVG for a web page: the words on the path, in the
 * heading's own font and color (currentColor), sized to fill the arc.
 */
export function curveSvgHtml(id: string, words: string, kind: CurveKind, amount: number, esc: (s: string) => string): string {
  const W = 1000;
  const chars = Math.max(1, [...words].length);
  const arc = kind === "circle" ? Math.PI * (W / 2) * 1.6 : W * 1.05;
  const size = Math.round(Math.max(30, Math.min(140, arc / (chars * 0.6))));
  const H = kind === "circle" ? W : curveHeight(kind, W, amount, size);
  const d = curvePath(kind, W, H, amount, size);
  const pid = `cv-${id}`;
  return `<svg class="ds-curve" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(words)}"><path id="${esc(pid)}" d="${d}" fill="none"/><text font-size="${size}" fill="currentColor" text-anchor="middle"><textPath href="#${esc(pid)}" startOffset="50%">${esc(words)}</textPath></text></svg>`;
}
