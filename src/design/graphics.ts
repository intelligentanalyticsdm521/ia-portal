/**
 * design/graphics.ts — the Graphic widget's library (Canvas parity 16 Nov
 * 2026; the approved Canvas mockup's "Graphics and illustrations library,
 * searchable" and "Stickers"): drawings made here, in our own code, so they
 * are free and safe to resell (Brandon's answer 12 Nov 2026: "free,
 * resale-safe sets, no vendor subscription").
 *
 * Each graphic is a 100 x 100 drawing in ONE color (`ink`) and, for a
 * sticker, a second color for its words or inner parts (`paper`). `line`
 * graphics are strokes (hand-drawn look), the rest are fills.
 *
 * Pure: no React.
 */

export type GraphicCategory = "illustrations" | "hand-drawn" | "seasonal" | "stickers";

export const GRAPHIC_CATEGORIES: { value: GraphicCategory; label: string }[] = [
  { value: "illustrations", label: "Illustrations" },
  { value: "hand-drawn", label: "Hand-drawn" },
  { value: "seasonal", label: "Seasonal" },
  { value: "stickers", label: "Stickers" },
];

export interface GraphicDef {
  id: string;
  label: string;
  category: GraphicCategory;
  /** Extra search words. */
  words: string;
  /** "line": drawn as strokes; "fill": filled shapes. */
  look: "line" | "fill";
  /** The drawing, 100 x 100. `{ink}` and `{paper}` are replaced by the colors. */
  svg: string;
}

const L = (id: string, label: string, category: GraphicCategory, words: string, svg: string): GraphicDef => ({ id, label, category, words, look: "line", svg });
const F = (id: string, label: string, category: GraphicCategory, words: string, svg: string): GraphicDef => ({ id, label, category, words, look: "fill", svg });

/** A sticker: a shape in the ink with its words in the paper color. */
const sticker = (id: string, label: string, shape: string, words: string, size = 20, extra = ""): GraphicDef =>
  F(id, label, "stickers", `${words.toLowerCase()} sticker label badge`, `${shape}<text x="50" y="${50 + size * 0.36}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="${size}" fill="{paper}">${words}</text>${extra}`);

export const GRAPHICS: GraphicDef[] = [
  // Hand-drawn
  L("sunburst", "Sunburst", "hand-drawn", "sun rays shine", `<circle cx="50" cy="50" r="15"/><path d="M50 10v16M50 74v16M10 50h16M74 50h16M22 22l11 11M67 67l11 11M78 22L67 33M33 67L22 78"/>`),
  L("scribble", "Scribble", "hand-drawn", "squiggle doodle", `<path d="M8 66c12-34 20 18 32-14s20 18 32-14 14 10 20 10"/>`),
  L("swoosh", "Swoosh underline", "hand-drawn", "underline brush stroke", `<path d="M6 62c28-12 60-14 88-6"/><path d="M14 72c24-8 50-8 70-2"/>`),
  L("circle-scribble", "Circled", "hand-drawn", "circle around ring", `<path d="M80 30C70 14 30 12 16 32c-12 18 2 44 32 46 30 2 46-18 38-38-6-14-26-22-44-18"/>`),
  L("arrow-drawn", "Hand-drawn arrow", "hand-drawn", "arrow point here", `<path d="M10 78c16-30 40-46 72-50"/><path d="M68 18l16 10-12 14"/>`),
  L("arrow-loop", "Loop arrow", "hand-drawn", "arrow curl twist", `<path d="M10 70c18 0 30-10 26-26s-18-10-14 2 26 14 52-6"/><path d="M66 30l10 10-14 4"/>`),
  L("sparkle-drawn", "Sparkles", "hand-drawn", "shine twinkle new", `<path d="M40 18v28M26 32h28M72 50v20M62 60h20M30 70v12M24 76h12"/>`),
  L("heart-drawn", "Doodle heart", "hand-drawn", "love like", `<path d="M50 84C24 64 12 50 14 34c2-14 18-20 30-10l6 6 6-6c12-10 28-4 30 10 2 16-10 30-36 50z"/>`),
  L("star-drawn", "Doodle star", "hand-drawn", "favorite best", `<path d="M50 10l11 26 28 2-21 18 7 28-25-15-25 15 7-28-21-18 28-2z"/>`),
  L("swirl", "Swirl", "hand-drawn", "spiral curl", `<path d="M50 50c0-6 8-6 8 0 0 10-16 10-16 0 0-14 24-14 24 0 0 18-32 18-32 0 0-22 40-22 40 0"/>`),
  L("wave-lines", "Wave lines", "hand-drawn", "water waves", `<path d="M8 36c10-8 18-8 28 0s18 8 28 0 18-8 28 0M8 56c10-8 18-8 28 0s18 8 28 0 18-8 28 0M8 76c10-8 18-8 28 0s18 8 28 0 18-8 28 0"/>`),
  F("confetti", "Confetti", "hand-drawn", "party celebrate", `<rect x="14" y="20" width="8" height="14" rx="2" transform="rotate(-20 18 27)"/><rect x="60" y="14" width="8" height="14" rx="2" transform="rotate(30 64 21)"/><circle cx="40" cy="44" r="5"/><rect x="74" y="50" width="8" height="14" rx="2" transform="rotate(-35 78 57)"/><circle cx="22" cy="70" r="4"/><rect x="44" y="72" width="8" height="14" rx="2" transform="rotate(15 48 79)"/><circle cx="84" cy="84" r="4"/><circle cx="56" cy="34" r="3"/>`),
  // Illustrations
  F("house", "House", "illustrations", "home real estate roof", `<path d="M50 12L8 48h12v40h22V64h16v24h22V48h12z"/>`),
  F("leaves", "Leaves", "illustrations", "leaf plant garden lawn", `<path d="M20 82C20 48 44 22 80 18c0 36-22 62-60 64z"/><path d="M20 82L62 40" stroke="{paper}" stroke-width="3" fill="none"/>`),
  F("tree", "Tree", "illustrations", "tree landscaping park", `<circle cx="50" cy="36" r="26"/><circle cx="30" cy="50" r="16"/><circle cx="70" cy="50" r="16"/><rect x="45" y="56" width="10" height="34" rx="2"/>`),
  F("flower", "Flower", "illustrations", "bloom spring garden", `<circle cx="50" cy="30" r="13"/><circle cx="31" cy="44" r="13"/><circle cx="69" cy="44" r="13"/><circle cx="38" cy="64" r="13"/><circle cx="62" cy="64" r="13"/><circle cx="50" cy="48" r="9" fill="{paper}"/>`),
  F("truck", "Truck", "illustrations", "van delivery moving service", `<path d="M6 30h52v38H6zM58 42h20l14 14v12H58z"/><circle cx="24" cy="72" r="9" fill="{paper}" stroke="{ink}" stroke-width="6"/><circle cx="74" cy="72" r="9" fill="{paper}" stroke="{ink}" stroke-width="6"/>`),
  F("wrench", "Wrench", "illustrations", "tool repair fix plumber", `<path d="M66 8a22 22 0 0 0-20 30L10 74l16 16 36-36a22 22 0 0 0 30-20l-14 8-10-10z"/>`),
  F("paintbrush", "Paintbrush", "illustrations", "paint painter brush", `<path d="M70 8l22 22-34 34-22-22z"/><path d="M32 46l22 22c-4 14-18 24-40 24 2-20 6-38 18-46z"/>`),
  F("coffee", "Coffee cup", "illustrations", "cafe drink mug", `<path d="M14 34h56v28a24 24 0 0 1-24 24H38a24 24 0 0 1-24-24z"/><path d="M70 40h8a12 12 0 0 1 0 24h-8" fill="none" stroke="{ink}" stroke-width="7"/><path d="M30 12c-4 6 4 10 0 16M46 12c-4 6 4 10 0 16" fill="none" stroke="{ink}" stroke-width="4" stroke-linecap="round"/>`),
  F("cake", "Cake", "illustrations", "birthday bakery", `<rect x="14" y="48" width="72" height="38" rx="6"/><path d="M14 60c8 6 16 6 24 0s16-6 24 0 16 6 24 0" fill="none" stroke="{paper}" stroke-width="4"/><rect x="47" y="26" width="6" height="20"/><path d="M50 12c6 6 6 12 0 14-6-2-6-8 0-14z"/>`),
  F("speech", "Speech bubble", "illustrations", "talk chat quote", `<path d="M14 14h72a8 8 0 0 1 8 8v40a8 8 0 0 1-8 8H44L24 88V70H14a8 8 0 0 1-8-8V22a8 8 0 0 1 8-8z"/>`),
  F("map-pin", "Map pin", "illustrations", "location address find us", `<path d="M50 6a30 30 0 0 0-30 30c0 24 30 58 30 58s30-34 30-58A30 30 0 0 0 50 6z"/><circle cx="50" cy="36" r="11" fill="{paper}"/>`),
  F("phone", "Phone", "illustrations", "call contact", `<path d="M30 8l14 22-10 10a50 50 0 0 0 26 26l10-10 22 14-8 20C50 92 8 50 10 22z"/>`),
  F("thumbs-up", "Thumbs up", "illustrations", "like good review", `<path d="M10 44h16v44H10zM32 88V46l18-36c8 0 12 6 10 14l-4 16h28c6 0 10 6 8 12l-8 30c-2 4-6 6-10 6z"/>`),
  // Seasonal
  F("snowflake", "Snowflake", "seasonal", "winter snow holiday christmas", `<path d="M47 6h6v88h-6z"/><path d="M47 6h6v88h-6z" transform="rotate(60 50 50)"/><path d="M47 6h6v88h-6z" transform="rotate(120 50 50)"/><circle cx="50" cy="50" r="8"/>`),
  F("pumpkin", "Pumpkin", "seasonal", "fall autumn halloween harvest", `<ellipse cx="32" cy="56" rx="20" ry="30"/><ellipse cx="68" cy="56" rx="20" ry="30"/><ellipse cx="50" cy="56" rx="22" ry="32"/><path d="M48 24c0-8 4-14 10-16l3 4c-5 2-7 6-7 12z"/>`),
  F("fall-leaf", "Maple leaf", "seasonal", "fall autumn leaf", `<path d="M50 6l8 20 14-8-4 18 18-2-10 14 12 10-22 4 4 16-20-12-20 12 4-16-22-4 12-10-10-14 18 2-4-18 14 8z"/><rect x="48" y="70" width="4" height="24"/>`),
  F("gift", "Gift", "seasonal", "present holiday christmas birthday", `<rect x="10" y="36" width="80" height="18"/><rect x="16" y="54" width="68" height="36"/><rect x="45" y="36" width="10" height="54" fill="{paper}"/><path d="M50 36c-10-18-30-18-28-4 2 6 18 6 28 4zM50 36c10-18 30-18 28-4-2 6-18 6-28 4z"/>`),
  F("balloon", "Balloon", "seasonal", "party birthday celebrate", `<ellipse cx="50" cy="38" rx="26" ry="32"/><path d="M46 70h8l-4 6z"/><path d="M50 76c-6 8 6 12 0 20" fill="none" stroke="{ink}" stroke-width="2"/>`),
  F("shamrock", "Shamrock", "seasonal", "st patricks clover luck", `<circle cx="36" cy="38" r="16"/><circle cx="64" cy="38" r="16"/><circle cx="50" cy="60" r="16"/><path d="M48 64c0 14-4 22-10 30l5 2c6-8 9-18 9-32z"/>`),
  F("easter-egg", "Egg", "seasonal", "easter spring", `<path d="M50 6c18 0 34 30 34 52a34 34 0 0 1-68 0C16 36 32 6 50 6z"/><path d="M18 50l10-8 10 8 12-8 12 8 10-8 10 8" fill="none" stroke="{paper}" stroke-width="4"/>`),
  F("firework", "Firework", "seasonal", "fourth of july new year celebrate", `<circle cx="50" cy="50" r="6"/><path d="M50 8v24M50 68v24M8 50h24M68 50h24M20 20l17 17M63 63l17 17M80 20L63 37M37 63L20 80" stroke="{ink}" stroke-width="5" stroke-linecap="round"/>`),
  F("sun", "Sun", "seasonal", "summer sunny", `<circle cx="50" cy="50" r="20"/><path d="M50 6v14M50 80v14M6 50h14M80 50h14M19 19l10 10M71 71l10 10M81 19L71 29M29 71L19 81" stroke="{ink}" stroke-width="6" stroke-linecap="round"/>`),
  F("heart-flag", "Heart", "seasonal", "valentines love", `<path d="M50 88C20 64 6 48 6 30 6 16 18 6 30 6c8 0 16 4 20 12 4-8 12-12 20-12 12 0 24 10 24 24 0 18-14 34-44 58z"/>`),
  // Stickers (still)
  sticker("sale", "Sale", `<path d="M50 4l10 10 14-2 4 14 12 8-6 13 6 13-12 8-4 14-14-2-10 10-10-10-14 2-4-14-12-8 6-13-6-13 12-8 4-14 14 2z" fill="{ink}"/>`, "SALE", 22),
  sticker("new", "New", `<circle cx="50" cy="50" r="44" fill="{ink}"/>`, "NEW", 24),
  sticker("open", "Open", `<rect x="4" y="28" width="92" height="44" rx="22" fill="{ink}"/>`, "OPEN", 24),
  sticker("off20", "20% off", `<path d="M50 2l12 12 16-2 2 16 14 10-8 14 8 14-14 10-2 16-16-2-12 12-12-12-16 2-2-16-14-10 8-14-8-14 14-10 2-16 16 2z" fill="{ink}"/>`, "20% OFF", 16),
  sticker("thanks", "Thank you", `<rect x="4" y="30" width="92" height="40" rx="6" fill="{ink}"/>`, "THANK YOU", 13),
  sticker("hot", "Hot deal", `<path d="M50 4c10 18 34 26 34 52a34 34 0 0 1-68 0c0-14 8-22 12-28 2 10 8 14 12 14-4-16 2-28 10-38z" fill="{ink}"/>`, "HOT", 22),
  sticker("free", "Free", `<path d="M8 20h84l-10 30 10 30H8l10-30z" fill="{ink}"/>`, "FREE", 22),
  sticker("best", "Best value", `<circle cx="50" cy="42" r="34" fill="{ink}"/><path d="M30 68l-8 28 16-8 12 12 2-28zM70 68l8 28-16-8-12 12-2-28z" fill="{ink}"/>`, "BEST", 18, ""),
  sticker("booknow", "Book now", `<path d="M10 28h80a6 6 0 0 1 6 6v32a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6V34a6 6 0 0 1 6-6z" fill="{ink}"/>`, "BOOK NOW", 14),
];

export const GRAPHIC_BY_ID: Record<string, GraphicDef> = Object.fromEntries(GRAPHICS.map((g) => [g.id, g]));

/** The graphics a search and a category show, in the library's order. */
export function findGraphics(q: string, category?: string): GraphicDef[] {
  const words = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return GRAPHICS.filter((g) => (!category || g.category === category) && words.every((w) => `${g.label} ${g.words} ${g.category}`.toLowerCase().includes(w)));
}

/**
 * One graphic as SVG in a box `w` x `h` (kept square in the middle), in the
 * two colors. `id` keeps nothing in it from clashing (it has no ids itself).
 */
export function graphicSvg(id: string, w: number, h: number, ink: string, paper: string, strokeWidth = 5): string {
  const g = GRAPHIC_BY_ID[id] ?? GRAPHICS[0];
  const side = Math.min(w, h);
  const k = side / 100;
  const body = g.svg.replace(/\{ink\}/g, ink).replace(/\{paper\}/g, paper);
  const paint = g.look === "line"
    ? `fill="none" stroke="${ink}" stroke-width="${Math.round(strokeWidth * 100) / 100}" stroke-linecap="round" stroke-linejoin="round"`
    : `fill="${ink}"`;
  const r = (n: number) => String(Math.round(n * 100) / 100);
  return `<g transform="translate(${r((w - side) / 2)} ${r((h - side) / 2)}) scale(${r(k)})" ${paint}>${body}</g>`;
}
