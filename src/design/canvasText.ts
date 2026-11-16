/**
 * design/canvasText.ts — the Canvas Studio text tools added for the approved
 * Canvas Studio mockup (walks/MOCKUP_CANVAS_STUDIO_2026-11-11.html, parity
 * checklist rows "Bold, italic, underline, strike, case, lists" and "Vertical
 * text, text on a custom path"; Canvas parity build 16 Nov 2026).
 *
 * Pure: no React, no DOM. The canvas (design/canvas.ts) draws with these; the
 * panel (design/widgets/toolOptions.ts) offers TEXT_SHAPE_CHOICES.
 */
import type { StyleProps } from "./schema";

const r = (n: number) => String(Math.round(n * 100) / 100);

/** Capitals, lowercase or Title Case, as Style > Typography > Capitals says (Canvas parity 16 Nov 2026). */
export function caseOf(text: string, t: StyleProps["textTransform"]): string {
  if (t === "uppercase") return text.toUpperCase();
  if (t === "lowercase") return text.toLowerCase();
  if (t === "capitalize") return text.replace(/(^|[\s(\-"“])(\p{L})/gu, (_m, a: string, b: string) => a + b.toUpperCase());
  return text;
}

/** A list (Style > Typography > List): a bullet, or the line's number, in front of each line the author typed. */
export function listed(text: string, list: StyleProps["list"]): string {
  if (list !== "bullet" && list !== "number") return text;
  let n = 0;
  return text.split(/\n/).map((p) => (p.trim() ? `${list === "bullet" ? "•" : `${++n}.`} ${p.trim()}` : p)).join("\n");
}

export type TextShape = "none" | "vertical" | "wave";
export const TEXT_SHAPE_CHOICES: { value: TextShape; label: string }[] = [
  { value: "none", label: "None" },
  { value: "vertical", label: "Vertical (letters one under another)" },
  { value: "wave", label: "On a path (a wave)" },
];
export function textShapeOf(v: unknown): TextShape {
  return v === "vertical" || v === "wave" ? v : "none";
}

/** The wave the words run along in a box `w` x `h`: two humps, `amount` percent of the room above and below the words. */
export function wavePath(w: number, h: number, size: number, amount: number): string {
  const W = Math.max(1, w);
  const mid = Math.max(size, h / 2);
  const room = Math.max(0, Math.min(h / 2 - size * 0.6, h));
  const a = Math.max(2, (Math.max(5, Math.min(100, amount)) / 100) * Math.max(size * 0.5, room));
  const q = W / 4;
  return `M0 ${r(mid)}Q${r(q / 2)} ${r(mid - a)} ${r(q)} ${r(mid)}T${r(2 * q)} ${r(mid)}T${r(3 * q)} ${r(mid)}T${r(W)} ${r(mid)}`;
}

