/**
 * render/kitFonts.ts — the brand kit's own fonts, loaded BEFORE the render page draws or measures a word.
 *
 * D-RENDER-FONT-FALLBACK (7 Dec 2026, found reading Intelligent Analytics' December infographics): headings were drawn in
 * the render server's fallback font. The server is a Linux container with no brand fonts installed, and the kit only
 * names a family ("Inter"), so the page fell through to system-ui. A picture drawn through <img> (every export) cannot
 * reach a font the page loaded, so each face is also carried inside the SVG (design/logoDraw.ts registerFontFace).
 *
 * The files ship with the Portal (public/fonts/logo and public/fonts/brand, SIL Open Font License, licenses beside
 * them), so the render never depends on a font service being reachable. A family with no file here keeps the kit's stack.
 */
import { familyName, registerFontFace } from "../design/logoDraw";
import type { BrandKit } from "../lib/brandKit";

const LOGO = "/fonts/logo/";
const BRAND = "/fonts/brand/";
const f = (dir: string, slug: string, weights: number[]): [number, string][] => weights.map((w) => [w, `${dir}${slug}-latin-${w}-normal.woff`]);

/** Family -> [weight, file address]. */
export const KIT_FONT_FILES: Readonly<Record<string, readonly [number, string][]>> = {
  "Inter": f(BRAND, "inter", [400, 600, 700, 800]),
  "Open Sans": f(BRAND, "open-sans", [400, 600, 700, 800]),
  "Roboto": f(BRAND, "roboto", [400, 500, 700, 900]),
  "Lato": f(BRAND, "lato", [400, 700, 900]),
  "Merriweather": f(BRAND, "merriweather", [400, 700, 900]),
  "Inconsolata": f(BRAND, "inconsolata", [400, 700]),
  "Montserrat": [...f(LOGO, "montserrat", [400, 700]), ...f(BRAND, "montserrat", [600, 800])],
  "Poppins": [...f(LOGO, "poppins", [400, 700]), ...f(BRAND, "poppins", [600, 800])],
  "Oswald": f(LOGO, "oswald", [400, 700]),
  "Bebas Neue": f(LOGO, "bebas-neue", [400]),
  "Playfair Display": f(LOGO, "playfair-display", [400, 700]),
  "Lora": f(LOGO, "lora", [400, 700]),
};

function base64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x2000) s += String.fromCharCode(...bytes.subarray(i, i + 0x2000));
  return btoa(s);
}

/** The bundled families the kit's heading and body fonts name (a stack's first name counts). PURE. */
export function kitFamilies(kit: Pick<BrandKit, "fonts">): string[] {
  const out = new Set<string>();
  for (const v of [kit?.fonts?.heading, kit?.fonts?.body]) {
    const name = familyName(String(v || ""));
    const hit = Object.keys(KIT_FONT_FILES).find((k) => k.toLowerCase() === name.toLowerCase());
    if (hit) out.add(hit);
  }
  return [...out];
}

const loaded = new Map<string, Promise<number>>();

/** Read one family's files once: how many faces were added to the page and carried for the SVGs. Never throws. */
function loadFamily(family: string): Promise<number> {
  const hit = loaded.get(family);
  if (hit) return hit;
  const p = Promise.all((KIT_FONT_FILES[family] || []).map(async ([weight, url]) => {
    try {
      const r = await fetch(url);
      if (!r.ok) return 0;
      const bytes = new Uint8Array(await r.arrayBuffer());
      if (bytes.length < 44 || String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) !== "wOFF") return 0;
      registerFontFace(family, weight, `@font-face{font-family:"${family}";font-style:normal;font-weight:${weight};src:url(data:font/woff;base64,${base64(bytes)}) format("woff");}`);
      try {
        const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
        if (fonts && typeof FontFace !== "undefined") fonts.add(await new FontFace(family, bytes.buffer as ArrayBuffer, { weight: String(weight) }).load());
      } catch { /* the SVG still carries the file */ }
      return 1;
    } catch { return 0; }
  })).then((n) => n.reduce((a: number, b: number) => a + b, 0));
  loaded.set(family, p);
  return p;
}

/** Load the kit's fonts and wait until the page has them. Call before measuring or drawing. Never throws. */
export async function loadKitFonts(kit: Pick<BrandKit, "fonts">): Promise<string[]> {
  const families = kitFamilies(kit);
  const counts = await Promise.all(families.map(loadFamily));
  try { await (document as Document & { fonts?: FontFaceSet }).fonts?.ready; } catch { /* nothing to wait for */ }
  return families.filter((_, i) => counts[i] > 0);
}
