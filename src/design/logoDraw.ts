/**
 * design/logoDraw.ts — the small drawing pieces the canvas compiler takes
 * from the Media Studio parity build (16 Nov 2026), kept apart from
 * design/canvas.ts so that file only calls them:
 *
 *   · guidesSvg     center lines and the safe zone, on the stage only;
 *   · font faces    the logo fonts' own files, carried inside the SVG (an SVG
 *                   drawn through <img>, as every download is, cannot reach a
 *                   font the page loaded; builder/adapters/mybrand/fontEmbed.ts
 *                   has the long story). The builder reads the files and puts
 *                   each @font-face here; the compiler adds the ones a design
 *                   uses;
 *   · oneColorFilter  a picture filled with one color where it is not
 *                   see-through (the all black and all white versions).
 *
 * Pure: no imports from the compiler, no DOM.
 */
import type { DesignDoc } from "./schema";

/** Center lines and the safe zone (10% in from each edge), as SVG over the design; never in a download. */
export function guidesSvg(doc: DesignDoc, W: number, H: number, off = 0): string {
  const s = (doc.ext?.logo ?? {}) as { guides?: boolean; safe?: boolean };
  if (!s.guides && !s.safe) return "";
  const out: string[] = [];
  if (s.guides) out.push(`<path d="M${off + W / 2} ${off}V${off + H}M${off} ${off + H / 2}H${off + W}" stroke="#E11D48" stroke-width="1.5" stroke-dasharray="6 5" fill="none" vector-effect="non-scaling-stroke"/>`);
  if (s.safe) out.push(`<rect x="${off + W * 0.1}" y="${off + H * 0.1}" width="${W * 0.8}" height="${H * 0.8}" stroke="#2563EB" stroke-width="1.5" stroke-dasharray="4 4" fill="none" vector-effect="non-scaling-stroke"/>`);
  return `<g data-ds-guides="1" pointer-events="none">${out.join("")}</g>`;
}

/* ── Font faces carried inside the SVG ───────────────────────────────────── */

const FACES = new Map<string, string>();

/** The builder hands in a family's @font-face (its file as data) once it has read it. */
export function registerFontFace(family: string, weight: number, css: string): void {
  if (css) FACES.set(`${family.toLowerCase()}|${weight}`, css);
}

/** The family a stored font names first ("'Bebas Neue', sans-serif" is Bebas Neue). */
export function familyName(stack: string): string {
  return String(stack || "").split(",")[0].trim().replace(/^['"]|['"]$/g, "");
}

/** The @font-face blocks for the families this SVG uses (every weight read), or "". */
export function fontFacesFor(families: Iterable<string>): string {
  const want = new Set([...families].map((f) => familyName(f).toLowerCase()).filter(Boolean));
  const out: string[] = [];
  for (const [k, css] of FACES) if (want.has(k.split("|")[0])) out.push(css);
  return out.length ? `<style>${out.join("")}</style>` : "";
}

/** For the tests. */
export function clearFontFaces(): void {
  FACES.clear();
}

/** A filter that paints every visible pixel of a picture in one color. */
export function oneColorFilter(id: string, color: string): string {
  const safe = /^#[0-9a-fA-F]{3,8}$/.test(color) ? color : "#000000";
  return `<filter id="${id}" color-interpolation-filters="sRGB"><feFlood flood-color="${safe}"/><feComposite in2="SourceAlpha" operator="in"/></filter>`;
}
