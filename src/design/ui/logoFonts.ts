/**
 * design/ui/logoFonts.ts — Media Studio's logo fonts (approved mockup
 * MOCKUP_MEDIA_STUDIO_LOGO_2026-11-11, row "Font: your brand fonts and 8 on
 * every computer today; a logo font library to add"; built 16 Nov 2026).
 *
 * Six families whose files ship with the Portal (the @fontsource packages it
 * already depends on, SIL Open Font License): Montserrat, Playfair Display,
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

import montserrat400 from "@fontsource/montserrat/files/montserrat-latin-400-normal.woff?url";
import montserrat700 from "@fontsource/montserrat/files/montserrat-latin-700-normal.woff?url";
import playfair400 from "@fontsource/playfair-display/files/playfair-display-latin-400-normal.woff?url";
import playfair700 from "@fontsource/playfair-display/files/playfair-display-latin-700-normal.woff?url";
import bebas400 from "@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff?url";
import oswald400 from "@fontsource/oswald/files/oswald-latin-400-normal.woff?url";
import oswald700 from "@fontsource/oswald/files/oswald-latin-700-normal.woff?url";
import lora400 from "@fontsource/lora/files/lora-latin-400-normal.woff?url";
import lora700 from "@fontsource/lora/files/lora-latin-700-normal.woff?url";
import poppins400 from "@fontsource/poppins/files/poppins-latin-400-normal.woff?url";
import poppins700 from "@fontsource/poppins/files/poppins-latin-700-normal.woff?url";

/** Family, weight, file. The family names match design/widgets/logo.ts LOGO_FONT_FAMILIES. */
export const LOGO_FONT_FILES: readonly [string, number, string][] = [
  ["Montserrat", 400, montserrat400], ["Montserrat", 700, montserrat700],
  ["Playfair Display", 400, playfair400], ["Playfair Display", 700, playfair700],
  ["Bebas Neue", 400, bebas400],
  ["Oswald", 400, oswald400], ["Oswald", 700, oswald700],
  ["Lora", 400, lora400], ["Lora", 700, lora700],
  ["Poppins", 400, poppins400], ["Poppins", 700, poppins700],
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
  loading = Promise.all(LOGO_FONT_FILES.map(async ([family, weight, url]) => {
    try {
      const r = await fetch(url);
      if (!r.ok) return 0;
      const bytes = new Uint8Array(await r.arrayBuffer());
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
