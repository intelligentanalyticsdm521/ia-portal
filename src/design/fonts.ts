/**
 * design/fonts.ts — the Typography font list (parity spec item 11, 1 Nov
 * 2026): the brand kit's two fonts first, then fonts every computer has, then
 * a short list of web fonts. Only the fonts a page uses are loaded, with one
 * stylesheet link, and only on pages and documents (an email uses a safe
 * stack unless "Use my Brand kit fonts" is on).
 *
 * A literal family is stored as a CSS stack ("'Poppins', sans-serif"), so it
 * reads right even before the font arrives. Pure.
 */

export interface FontChoice {
  /** What is stored and written as font-family. */
  value: string;
  label: string;
  kind: "system" | "web";
  /** serif or sans: what an email falls back to. */
  serif?: boolean;
  /** The weights the family has (100-900). */
  weights: number[];
}

const ALL = [100, 200, 300, 400, 500, 600, 700, 800, 900];
const sys = (label: string, value: string, serif = false): FontChoice => ({ value, label, kind: "system", serif, weights: [400, 700] });
const web = (family: string, serif = false, weights = ALL): FontChoice => ({ value: `'${family}', ${serif ? "serif" : "sans-serif"}`, label: family, kind: "web", serif, weights });

export const FONT_CHOICES: readonly FontChoice[] = [
  sys("Arial / Helvetica", "Arial, Helvetica, sans-serif"),
  sys("Georgia", "Georgia, 'Times New Roman', serif", true),
  sys("Times New Roman", "'Times New Roman', Times, serif", true),
  sys("Verdana", "Verdana, Geneva, sans-serif"),
  sys("Tahoma", "Tahoma, Geneva, sans-serif"),
  sys("Trebuchet", "'Trebuchet MS', Helvetica, sans-serif"),
  sys("Courier (typewriter)", "'Courier New', Courier, monospace"),
  sys("System font", "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"),
  web("Inter"), web("Roboto", false, [100, 300, 400, 500, 700, 900]), web("Open Sans", false, [300, 400, 500, 600, 700, 800]),
  web("Lato", false, [100, 300, 400, 700, 900]), web("Montserrat"), web("Poppins"), web("Raleway"), web("Nunito", false, [200, 300, 400, 500, 600, 700, 800, 900]),
  web("Work Sans"), web("DM Sans"), web("Manrope", false, [200, 300, 400, 500, 600, 700, 800]), web("Rubik", false, [300, 400, 500, 600, 700, 800, 900]), web("Karla", false, [200, 300, 400, 500, 600, 700, 800]),
  web("Oswald", false, [200, 300, 400, 500, 600, 700]), web("Bebas Neue", false, [400]),
  web("Playfair Display", true, [400, 500, 600, 700, 800, 900]), web("Merriweather", true, [300, 400, 700, 900]), web("Lora", true, [400, 500, 600, 700]),
  web("PT Serif", true, [400, 700]), web("Libre Baskerville", true, [400, 700]),
  // The website sign-up's Brand step fonts (Brandon approved MOCKUP_BRAND_STEP_2026-12-08, decision 1): the 12 new ones
  // join Design Studio and Website Studio too. Web only: their files are not bundled for pictures and PDFs
  // (render/kitFonts.ts), so an export falls back to the kit's stack as it does for any unbundled family.
  web("Quicksand", false, [300, 400, 500, 600, 700]), web("Archivo Black", false, [400]), web("Anton", false, [400]),
  web("Fredoka", false, [300, 400, 500, 600, 700]), web("Baloo 2", false, [400, 500, 600, 700, 800]), web("Bungee", false, [400]),
  web("Lilita One", false, [400]), web("Chewy", false, [400]), web("Caveat", false, [400, 500, 600, 700]),
  web("Kalam", false, [300, 400, 700]), web("Patrick Hand", false, [400]), web("Permanent Marker", false, [400]),
];

const BY_VALUE = new Map(FONT_CHOICES.map((f) => [f.value, f]));
const BY_LABEL = new Map(FONT_CHOICES.filter((f) => f.kind === "web").map((f) => [f.label.toLowerCase(), f]));

/**
 * A stored font: the exact stack the Typography list writes, or (Brand kit, the AI website builder)
 * a bare family or any stack whose FIRST family is a web font ("Oswald", "Oswald,system-ui,sans-serif").
 * Hotfix 8 Dec 2026: IA Game Lab's Oswald headings never loaded, because only the exact stack matched.
 */
export function fontChoice(value: string | undefined): FontChoice | undefined {
  if (!value) return undefined;
  const exact = BY_VALUE.get(value);
  if (exact) return exact;
  const first = value.split(",")[0].trim().replace(/^['"]|['"]$/g, "").trim().toLowerCase();
  return first ? BY_LABEL.get(first) : undefined;
}

/** The web fonts among these families, sorted (deterministic). */
export function webFontsUsed(families: Iterable<string | undefined>): FontChoice[] {
  const out = new Map<string, FontChoice>();
  for (const f of families) { const c = fontChoice(f); if (c?.kind === "web") out.set(c.label, c); }
  return [...out.values()].sort((a, b) => a.label.localeCompare(b.label));
}

/** One stylesheet link for the web fonts a page uses, or "". */
export function webFontLink(fonts: FontChoice[]): string {
  if (!fonts.length) return "";
  const fam = fonts.map((f) => `family=${encodeURIComponent(f.label).replace(/%20/g, "+")}:wght@${f.weights.join(";")}`).join("&");
  return `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?${fam}&amp;display=swap">`;
}

/** An email's font for a chosen family: the family itself only when web fonts are on; else a safe stack of its kind. */
export function emailFontFor(value: string, webFontsOn: boolean): string {
  const c = fontChoice(value);
  if (!c) return "";
  if (c.kind === "system" || webFontsOn) return c.value;
  return c.serif ? "Georgia, 'Times New Roman', serif" : "Arial, Helvetica, sans-serif";
}
