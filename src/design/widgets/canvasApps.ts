/**
 * design/widgets/canvasApps.ts — the approved Canvas mockup's "Apps" widgets
 * that a printed or posted design can carry (walks/MOCKUP_CANVAS_STUDIO_
 * 2026-11-11.html, ledger A1; Canvas parity 16 Nov 2026): Review card,
 * Product card and Mockup, plus the Countdown's drawing on a canvas (the
 * Countdown widget itself is design/widgets/general.ts COUNTDOWN).
 *
 * Every one is typed in its right panel. Picking a review from your reviews
 * or a product from your price list is a later step (it needs those lists in
 * Canvas Studio); the cards draw the same either way.
 *
 * Pure: no React.
 */
import { esc } from "../html";
import { cssColor } from "../tokens";
import { asImage } from "../images";
import { opt, slot, str, type WidgetDef } from "./types";
import type { WidgetNode } from "../schema";

const CANVAS: WidgetDef["modes"] = ["designhub", "social"];
const r = (n: number) => String(Math.round(n * 100) / 100);

/** Words cut to fit `max` characters, with an ellipsis. */
function fit(s: string, max: number): string {
  const m = Math.max(1, Math.floor(max));
  return s.length > m ? `${s.slice(0, Math.max(1, m - 1)).trimEnd()}…` : s;
}

/** Lines of words that fit `perLine` characters, at most `lines` of them (the last one cut). */
export function wrapChars(text: string, perLine: number, lines: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (!line) line = word;
    else if ((line + " " + word).length <= perLine) line += " " + word;
    else { out.push(line); line = word; }
  }
  if (line) out.push(line);
  if (out.length > lines) { const keep = out.slice(0, lines); keep[lines - 1] = fit(`${keep[lines - 1]} ${out[lines]}`, perLine); return keep; }
  return out;
}

/** Five stars, `n` of them filled, in a row starting at (x, y), each `s` wide. */
export function starsSvg(n: number, x: number, y: number, s: number, on: string, off: string): string {
  const pts = (cx: number, cy: number, R: number) => Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2, rr = i % 2 === 0 ? R : R * 0.45;
    return `${r(cx + rr * Math.cos(a))} ${r(cy + rr * Math.sin(a))}`;
  }).join("L");
  const k = Math.max(0, Math.min(5, Math.round(Number(n) || 0)));
  return Array.from({ length: 5 }, (_, i) => `<path d="M${pts(x + s * i + s / 2, y + s / 2, s * 0.45)}Z" fill="${i < k ? on : off}"/>`).join("");
}

/* ── Review card ──────────────────────────────────────────────────────── */

export const REVIEW_CARD: WidgetDef = {
  type: "review-card", label: "Review card", group: "General", modes: CANVAS, elementor: [],
  hint: "A customer's words and stars on a card.",
  // Never a made-up review (20 Nov 2026, D-STUDIO-WIDGET-FAKE-REVIEW-DEFAULTS): the page templates' placeholder, no stars.
  slots: {
    quote: { type: "text", label: "What they said", default: "Paste a real review here, in your customer's own words.", multiline: true },
    name: { type: "text", label: "Name", default: "Your customer's name" },
    stars: { type: "number", label: "Stars (0 to 5)", default: 0 },
  },
  options: {
    showStars: { label: "Show the stars", type: "bool", default: true, section: "Review" },
    cardColor: { label: "Card color", type: "color", default: "@surface", section: "Card", tab: "style" },
    starColor: { label: "Star color", type: "color", default: "#F5B301", section: "Card", tab: "style" },
    textColor: { label: "Words color", type: "color", default: "@text", section: "Card", tab: "style" },
    radius: { label: "Round the corners (px)", type: "number", default: 16, min: 0, max: 200, section: "Card", tab: "style" },
  },
  css: ".ds-review-card{display:grid;gap:.5em;padding:1.2em;border-radius:16px;background:var(--ds-surface)}",
  render(w, ctx) {
    return `<figure${ctx.root("ds-review-card")}><blockquote>${esc(str(slot(w, REVIEW_CARD, "quote")))}</blockquote><figcaption>${esc(str(slot(w, REVIEW_CARD, "name")))}</figcaption></figure>`;
  },
};

export function reviewCardSvg(w: WidgetNode, W: number, H: number, color: (v: string | undefined, fb?: string) => string, font: { heading: string; body: string }): string {
  const pad = Math.min(W, H) * 0.08;
  // No rating typed in (0 stars) draws no stars, like the Testimonial: five grey stars read as a rating nobody gave.
  const showStars = opt(w, REVIEW_CARD, "showStars") !== false && Math.round(Number(slot(w, REVIEW_CARD, "stars")) || 0) > 0;
  const ink = color(String(opt(w, REVIEW_CARD, "textColor")), "#0f1f2a");
  const out = [`<rect width="${r(W)}" height="${r(H)}" rx="${r(Number(opt(w, REVIEW_CARD, "radius")) || 0)}" fill="${color(String(opt(w, REVIEW_CARD, "cardColor")), "#ffffff")}"/>`];
  let y = pad;
  const starS = Math.min(H * 0.14, (W - 2 * pad) / 6);
  if (showStars) { out.push(starsSvg(Number(slot(w, REVIEW_CARD, "stars")), pad, y, starS, color(String(opt(w, REVIEW_CARD, "starColor")), "#F5B301"), color("@border", "#e2e8f0"))); y += starS * 1.3; }
  const nameSize = Math.max(8, Math.min(H * 0.1, 28));
  const qSize = Math.max(8, Math.min(H * 0.12, (W - 2 * pad) / 14, 34));
  const room = H - y - pad - nameSize * 1.6;
  const lines = wrapChars(`“${str(slot(w, REVIEW_CARD, "quote"))}”`, Math.max(6, Math.floor((W - 2 * pad) / (qSize * 0.52))), Math.max(1, Math.floor(room / (qSize * 1.25))));
  lines.forEach((l, i) => out.push(`<text x="${r(pad)}" y="${r(y + qSize * (0.9 + i * 1.25))}" font-family="${esc(font.body)}" font-size="${r(qSize)}" font-style="italic" fill="${ink}">${esc(l)}</text>`));
  out.push(`<text x="${r(pad)}" y="${r(H - pad)}" font-family="${esc(font.heading)}" font-size="${r(nameSize)}" font-weight="700" fill="${ink}">${esc(fit(str(slot(w, REVIEW_CARD, "name")), (W - 2 * pad) / (nameSize * 0.6)))}</text>`);
  return out.join("");
}

/* ── Product card ─────────────────────────────────────────────────────── */

export const PRODUCT_CARD: WidgetDef = {
  type: "product-card", label: "Product card", group: "General", modes: CANVAS, elementor: [],
  hint: "A product or service with its picture, price and an order button.",
  slots: {
    image: { type: "image", label: "Picture" },
    name: { type: "text", label: "Name", default: "Black mulch, per yard" },
    price: { type: "text", label: "Price", default: "$45" },
    button: { type: "text", label: "Button words", default: "Order now" },
  },
  options: {
    btn: { label: "Order button", type: "bool", default: true, section: "Product" },
    cardColor: { label: "Card color", type: "color", default: "@surface", section: "Card", tab: "style" },
    priceColor: { label: "Price color", type: "color", default: "@action", section: "Card", tab: "style" },
    buttonColor: { label: "Button color", type: "color", default: "@action", section: "Card", tab: "style" },
    radius: { label: "Round the corners (px)", type: "number", default: 16, min: 0, max: 200, section: "Card", tab: "style" },
  },
  css: ".ds-product-card{display:grid;gap:.4em;padding:1em;border-radius:16px;background:var(--ds-surface)}",
  render(w, ctx) {
    return `<div${ctx.root("ds-product-card")}><strong>${esc(str(slot(w, PRODUCT_CARD, "name")))}</strong><span>${esc(str(slot(w, PRODUCT_CARD, "price")))}</span></div>`;
  },
};

export function productCardSvg(w: WidgetNode, W: number, H: number, color: (v: string | undefined, fb?: string) => string, font: { heading: string; body: string }, images: string[], safe: (s: string) => string): string {
  const rad = Number(opt(w, PRODUCT_CARD, "radius")) || 0;
  const pad = Math.min(W, H) * 0.06;
  const out = [`<rect width="${r(W)}" height="${r(H)}" rx="${r(rad)}" fill="${color(String(opt(w, PRODUCT_CARD, "cardColor")), "#ffffff")}"/>`];
  const picH = H * 0.55;
  const img = asImage(w.content.image);
  const cid = `pc-${w.id}`;
  out.push(`<defs><clipPath id="${esc(cid)}"><rect x="${r(pad)}" y="${r(pad)}" width="${r(W - 2 * pad)}" height="${r(picH - pad)}" rx="${r(Math.max(0, rad - pad / 2))}"/></clipPath></defs>`);
  if (img?.src) { const src = safe(img.src); images.push(src); out.push(`<image href="${esc(src)}" x="${r(pad)}" y="${r(pad)}" width="${r(W - 2 * pad)}" height="${r(picH - pad)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${esc(cid)})"/>`); }
  else out.push(`<rect x="${r(pad)}" y="${r(pad)}" width="${r(W - 2 * pad)}" height="${r(picH - pad)}" rx="${r(Math.max(0, rad - pad / 2))}" fill="${color("@border", "#e2e8f0")}"/>`);
  const nameSize = Math.max(8, Math.min(H * 0.07, (W - 2 * pad) / 10));
  const priceSize = nameSize * 1.3;
  out.push(`<text x="${r(pad)}" y="${r(picH + pad + nameSize)}" font-family="${esc(font.heading)}" font-size="${r(nameSize)}" font-weight="700" fill="${color("@text", "#0f1f2a")}">${esc(fit(str(slot(w, PRODUCT_CARD, "name")), (W - 2 * pad) / (nameSize * 0.58)))}</text>`);
  out.push(`<text x="${r(pad)}" y="${r(picH + pad + nameSize * 1.4 + priceSize)}" font-family="${esc(font.heading)}" font-size="${r(priceSize)}" font-weight="800" fill="${color(String(opt(w, PRODUCT_CARD, "priceColor")), "#2563eb")}">${esc(str(slot(w, PRODUCT_CARD, "price")))}</text>`);
  if (opt(w, PRODUCT_CARD, "btn") !== false) {
    const bh = Math.max(16, H * 0.11), bw = W - 2 * pad, by = H - pad - bh;
    const fill = color(String(opt(w, PRODUCT_CARD, "buttonColor")), "#2563eb");
    out.push(`<rect x="${r(pad)}" y="${r(by)}" width="${r(bw)}" height="${r(bh)}" rx="${r(bh / 2)}" fill="${fill}"/><text x="${r(W / 2)}" y="${r(by + bh / 2 + bh * 0.16)}" text-anchor="middle" font-family="${esc(font.body)}" font-size="${r(bh * 0.42)}" font-weight="700" fill="#ffffff">${esc(str(slot(w, PRODUCT_CARD, "button")))}</text>`);
  }
  return out.join("");
}

/* ── Mockup: your logo (or a picture) on a van, a shirt, a sign, a card, a phone ── */

export type MockupThing = "van" | "shirt" | "sign" | "card" | "phone";

export const MOCKUP_THINGS: { value: MockupThing; label: string }[] = [
  { value: "van", label: "Van" }, { value: "shirt", label: "Shirt" }, { value: "sign", label: "Yard sign" }, { value: "card", label: "Business card" }, { value: "phone", label: "Phone" },
];

/** Each thing drawn in a 200 x 140 box: its body, and the place (x, y, w, h) the logo goes. */
const THINGS: Record<MockupThing, { body: string; place: [number, number, number, number] }> = {
  van: {
    body: `<path d="M10 40 H120 L150 70 H190 V115 H10 Z" fill="{main}"/><path d="M122 46 H142 L162 70 H122 Z" fill="#cbd5e1"/><circle cx="50" cy="118" r="16" fill="#1f2937"/><circle cx="50" cy="118" r="7" fill="#94a3b8"/><circle cx="160" cy="118" r="16" fill="#1f2937"/><circle cx="160" cy="118" r="7" fill="#94a3b8"/>`,
    place: [20, 52, 92, 48],
  },
  shirt: {
    body: `<path d="M70 10 Q100 26 130 10 L176 30 L160 62 L142 54 V132 H58 V54 L40 62 L24 30 Z" fill="{main}"/>`,
    place: [72, 40, 56, 40],
  },
  sign: {
    body: `<rect x="40" y="10" width="120" height="84" rx="4" fill="{main}"/><rect x="58" y="94" width="5" height="44" fill="#64748b"/><rect x="137" y="94" width="5" height="44" fill="#64748b"/>`,
    place: [50, 20, 100, 64],
  },
  card: {
    body: `<rect x="22" y="28" width="156" height="90" rx="6" fill="{main}" stroke="#cbd5e1"/>`,
    place: [40, 42, 120, 62],
  },
  phone: {
    body: `<rect x="70" y="4" width="62" height="132" rx="10" fill="#111827"/><rect x="75" y="14" width="52" height="110" rx="4" fill="{main}"/>`,
    place: [78, 40, 46, 46],
  },
};

export const MOCKUP: WidgetDef = {
  type: "mockup", label: "Mockup", group: "Design", modes: CANVAS, elementor: [],
  hint: "Your logo, or a picture, on a van, a shirt, a yard sign, a business card or a phone.",
  slots: { image: { type: "image", label: "Picture (empty = your Brand kit logo)" } },
  options: {
    thing: { label: "Thing", type: "select", default: "van", choices: MOCKUP_THINGS, section: "Mockup" },
    color: { label: "Its color", type: "color", default: "#ffffff", section: "Colors", tab: "style" },
  },
  css: ".ds-mockup{display:block;width:100%;height:auto}",
  render(w, ctx) {
    const t = THINGS[String(opt(w, MOCKUP, "thing")) as MockupThing] ?? THINGS.van;
    return `<svg${ctx.root("ds-mockup")} viewBox="0 0 200 140" aria-hidden="true">${t.body.replace(/\{main\}/g, esc(cssColor(String(opt(w, MOCKUP, "color"))) || "#fff"))}</svg>`;
  },
};

export function mockupSvg(w: WidgetNode, W: number, H: number, color: (v: string | undefined, fb?: string) => string, logo: string | null, images: string[], safe: (s: string) => string): string {
  const t = THINGS[String(opt(w, MOCKUP, "thing")) as MockupThing] ?? THINGS.van;
  const k = Math.min(W / 200, H / 140);
  const ox = (W - 200 * k) / 2, oy = (H - 140 * k) / 2;
  const own = asImage(w.content.image)?.src ?? logo;
  const [px, py, pw, ph] = t.place;
  let pic = "";
  if (own) { const src = safe(own); images.push(src); pic = `<image href="${esc(src)}" x="${px}" y="${py}" width="${pw}" height="${ph}" preserveAspectRatio="xMidYMid meet"/>`; }
  else pic = `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="none" stroke="#94a3b8" stroke-dasharray="4 3"/>`;
  return `<g transform="translate(${r(ox)} ${r(oy)}) scale(${r(k)})">${t.body.replace(/\{main\}/g, color(String(opt(w, MOCKUP, "color")), "#ffffff"))}${pic}</g>`;
}

/* ── Countdown on a canvas ───────────────────────────────────────────── */

/** Days, hours and minutes from `now` to `until` ("2027-04-15 17:00"); null when the date cannot be read. */
export function countdownParts(until: string, now: number): { days: number; hours: number; minutes: number } | null {
  const end = Date.parse(String(until || "").trim().replace(" ", "T"));
  if (!Number.isFinite(end)) return null;
  const s = Math.max(0, Math.floor((end - now) / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60) };
}

/**
 * The Countdown drawn on a canvas: boxes with the days, hours and minutes left
 * when it is drawn (a download keeps the numbers of the moment it was made),
 * or the days only. Without a clock (`now` absent: tests, the server), dashes.
 */
export function countdownSvg(until: string, shows: string, W: number, H: number, now: number | undefined, color: (v: string | undefined, fb?: string) => string, font: { heading: string; body: string }): string {
  const p = now === undefined ? null : countdownParts(until, now);
  const cells: [string, string][] = shows === "days"
    ? [[p ? String(p.days) : "–", "days"]]
    : [[p ? String(p.days) : "–", "days"], [p ? String(p.hours) : "–", "hours"], [p ? String(p.minutes) : "–", "minutes"]];
  const gap = W * 0.04;
  const cw = (W - gap * (cells.length - 1)) / cells.length;
  const n = Math.min(H * 0.5, cw * 0.45);
  return cells.map(([v, l], i) => {
    const x = i * (cw + gap);
    return `<rect x="${r(x)}" width="${r(cw)}" height="${r(H)}" rx="${r(Math.min(cw, H) * 0.12)}" fill="${color("@surface", "#ffffff")}" stroke="${color("@border", "#e2e8f0")}"/><text x="${r(x + cw / 2)}" y="${r(H * 0.55)}" text-anchor="middle" font-family="${esc(font.heading)}" font-size="${r(n)}" font-weight="800" fill="${color("@text", "#0f1f2a")}">${esc(v)}</text><text x="${r(x + cw / 2)}" y="${r(H * 0.82)}" text-anchor="middle" font-family="${esc(font.body)}" font-size="${r(n * 0.36)}" fill="${color("@muted", "#64748b")}">${l}</text>`;
  }).join("");
}

/* ── Template and Your designs: a box you drop, then pick in the right panel ── */

/** The Template widget (approved Canvas mockup): drop it, pick a template in its right panel; loading lays the template's widgets on the page and the box goes. */
export const TEMPLATE_BOX: WidgetDef = {
  type: "template", label: "Template", group: "Design", modes: CANVAS, elementor: [], tool: "template",
  hint: "Drop it, then pick a template in the right panel.",
  slots: {},
  css: ".ds-template-box{display:none}",
  render() { return ""; },
};

/** The Your designs widget: pick another of your designs in its right panel and add its pages to this one. */
export const YOUR_DESIGNS: WidgetDef = {
  type: "your-designs", label: "Your designs", group: "Design", modes: CANVAS, elementor: [], tool: "your-designs",
  hint: "Bring in pages from another design.",
  slots: {},
  css: ".ds-your-designs{display:none}",
  render() { return ""; },
};

/** The box on the stage only (never in a download): dashed, with what to do next. */
export function pickBoxSvg(words: string, W: number, H: number, annotate: boolean): string {
  if (!annotate) return "";
  const size = Math.max(10, Math.min(28, W / 22));
  return `<rect x="1" y="1" width="${r(Math.max(0, W - 2))}" height="${r(Math.max(0, H - 2))}" rx="8" fill="rgba(148,163,184,.12)" stroke="#94A3B8" stroke-width="2" stroke-dasharray="10 6"/><text x="${r(W / 2)}" y="${r(H / 2)}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="${r(size)}" fill="#475569">${esc(words)}</text>`;
}

export const CANVAS_APP_WIDGETS: WidgetDef[] = [REVIEW_CARD, PRODUCT_CARD, MOCKUP, TEMPLATE_BOX, YOUR_DESIGNS];
