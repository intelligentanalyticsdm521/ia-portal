/**
 * design/patterns.ts — pattern fills on a canvas shape (Canvas parity 16 Nov
 * 2026: the old editor's stripes, dots, grid and checks, listed until now in
 * fromScene.ts OLD_EDITOR_ONLY as "Pattern fills").
 *
 * The geometry is the old editor's own (builder/adapters/mybrand/scene.ts
 * patternDef): a tile in user space, so a 12 px stripe stays 12 px whatever
 * the shape's size. The shape is drawn with its fill, then again with the
 * pattern's ink on top.
 *
 * Pure: no React.
 */
export type PatternKind = "stripes" | "dots" | "grid" | "checks";

export const PATTERN_CHOICES: { value: "" | PatternKind; label: string }[] = [
  { value: "", label: "None" },
  { value: "stripes", label: "Stripes" },
  { value: "dots", label: "Dots" },
  { value: "grid", label: "Grid" },
  { value: "checks", label: "Checks" },
];

export function asPattern(v: unknown): PatternKind | null {
  return v === "stripes" || v === "dots" || v === "grid" || v === "checks" ? v : null;
}

const r = (n: number) => String(Math.round(n * 1000) / 1000);

/** The <pattern> element: ink only (the shape's own fill shows between). `ink` is a resolved color. */
export function patternSvg(id: string, kind: PatternKind, ink: string, size: number, angle = 0, unscale?: { x: number; y: number }): string {
  const s = Math.max(2, Math.min(400, Number(size) || 16));
  // A path shape is a 100 x 100 drawing stretched to its frame: `unscale` undoes the stretch so the tile keeps its size.
  const moves = [unscale && (unscale.x !== 1 || unscale.y !== 1) ? `scale(${r(unscale.x)} ${r(unscale.y)})` : "", angle ? `rotate(${r(angle)})` : ""].filter(Boolean).join(" ");
  const turn = moves ? ` patternTransform="${moves}"` : "";
  let body: string;
  if (kind === "stripes") body = `<rect x="0" y="0" width="${r(s / 2)}" height="${r(s)}" fill="${ink}"/>`;
  else if (kind === "dots") body = `<circle cx="${r(s / 2)}" cy="${r(s / 2)}" r="${r(s / 4)}" fill="${ink}"/>`;
  else if (kind === "grid") body = `<path d="M0 0 H${r(s)} M0 0 V${r(s)}" stroke="${ink}" stroke-width="${r(Math.max(0.5, s * 0.125))}" fill="none"/>`;
  else body = `<rect x="0" y="0" width="${r(s / 2)}" height="${r(s / 2)}" fill="${ink}"/><rect x="${r(s / 2)}" y="${r(s / 2)}" width="${r(s / 2)}" height="${r(s / 2)}" fill="${ink}"/>`;
  return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${r(s)}" height="${r(s)}"${turn}>${body}</pattern>`;
}

/** The old editor's pattern (scene PatternSpec) as the Shape widget's options. */
export function patternOptionsFromScene(p: { kind?: string; colour?: string; size?: number; angle?: number } | null | undefined): Record<string, string | number> | null {
  if (!p) return null;
  const kind = p.kind === "stripe" ? "stripes" : p.kind === "dot" ? "dots" : p.kind === "grid" ? "grid" : p.kind === "check" ? "checks" : null;
  if (!kind) return null;
  const out: Record<string, string | number> = { pattern: kind };
  if (typeof p.colour === "string" && /^(#[0-9a-fA-F]{3,8}|rgba?\([\d\s.,%]+\))$/.test(p.colour.trim())) out.patternColor = p.colour.trim();
  if (typeof p.size === "number" && p.size > 0) out.patternSize = Math.round(p.size);
  if (typeof p.angle === "number") out.patternAngle = Math.round(p.angle);
  return out;
}
