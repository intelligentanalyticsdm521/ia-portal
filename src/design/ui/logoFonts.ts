/**
 * design/ui/logoFonts.ts — Media Studio's logo fonts (approved mockup
 * MOCKUP_MEDIA_STUDIO_LOGO_2026-11-11, row "Font: your brand fonts and 8 on
 * every computer today; a logo font library to add"; built 16 Nov 2026).
 *
 * Six families whose files ship with the Portal (copied from the @fontsource
 * packages it already depends on, SIL Open Font License, licenses beside them): Montserrat, Playfair Display,
 * Bebas Neue, Oswald, Lora and Poppins. Once read, each one:
 *   1. joins the page's fonts (so the canvas measures and draws it);
 *   2. is carried inside every SVG that uses it (design/logoDraw.ts): a
 *      download drawn through <img> cannot reach the page's fonts;
 *   3. has its letters' outlines read (design/glyphs.ts), so the SVG and the
 *      sign shop's PDF turn the words into shapes and need no font.
 *
 * The WOFF 1.0 files are read (their tables are zlib-packed, which the
 * browser unpacks with DecompressionStream); WOFF2 needs Brotli, which no
 * browser stream unpacks. Our code only, no font service.
 */
import { fontTables, parseFont, registerGlyphFont } from "../glyphs";
import { registerFontFace } from "../logoDraw";

/**
 * Family, weight, file. The family names match design/widgets/logo.ts
 * LOGO_FONT_FAMILIES. The files are copies of the @fontsource WOFF files with
 * their licenses, in public/fonts/logo/, fetched when Media Studio opens (a
 * module import of a font file would make every bundle that reaches the
 * builder need a font loader).
 */
const DIR = "/fonts/logo/";
export const LOGO_FONT_FILES: readonly [string, number, string][] = [
  ["Montserrat", 400, "montserrat-latin-400-normal.woff"], ["Montserrat", 700, "montserrat-latin-700-normal.woff"],
  ["Playfair Display", 400, "playfair-display-latin-400-normal.woff"], ["Playfair Display", 700, "playfair-display-latin-700-normal.woff"],
  ["Bebas Neue", 400, "bebas-neue-latin-400-normal.woff"],
  ["Oswald", 400, "oswald-latin-400-normal.woff"], ["Oswald", 700, "oswald-latin-700-normal.woff"],
  ["Lora", 400, "lora-latin-400-normal.woff"], ["Lora", 700, "lora-latin-700-normal.woff"],
  ["Poppins", 400, "poppins-latin-400-normal.woff"], ["Poppins", 700, "poppins-latin-700-normal.woff"],
];

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const ds = new DecompressionStream("deflate");
  const out = new Response(new Blob([data as BlobPart]).stream().pipeThrough(ds));
  return new Uint8Array(await out.arrayBuffer());
}

function base64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x2000) s += String.fromCharCode(...bytes.subarray(i, i + 0x2000));
  return btoa(s);
}

let loading: Promise<number> | null = null;

/** Read the six families once (every later call answers the same promise): how many files were read. */
export function loadLogoFonts(): Promise<number> {
  if (loading) return loading;
  loading = Promise.all(LOGO_FONT_FILES.map(async ([family, weight, file]) => {
    try {
      const r = await fetch(`${DIR}${file}`);
      if (!r.ok) return 0;
      const bytes = new Uint8Array(await r.arrayBuffer());
      // A WOFF file starts "wOFF"; anything else (a page sent in its place) is left alone.
      if (bytes.length < 44 || String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) !== "wOFF") return 0;
      registerFontFace(family, weight, `@font-face{font-family:"${family}";font-style:normal;font-weight:${weight};src:url(data:font/woff;base64,${base64(bytes)}) format("woff");}`);
      try {
        const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
        if (fonts && typeof FontFace !== "undefined") { const face = new FontFace(family, bytes.buffer as ArrayBuffer, { weight: String(weight) }); fonts.add(await face.load()); }
      } catch { /* the page keeps its fallback; the downloads still carry the file */ }
      try {
        const tables: Record<string, Uint8Array> = {};
        for (const t of fontTables(bytes)) tables[t.tag] = t.packed ? await inflate(t.data) : t.data;
        registerGlyphFont(family, weight, parseFont(tables));
      } catch { /* its words stay words in the SVG (the carried file draws them) */ }
      return 1;
    } catch {
      return 0;
    }
  })).then((n) => n.reduce((a: number, b: number) => a + b, 0));
  return loading;
}
