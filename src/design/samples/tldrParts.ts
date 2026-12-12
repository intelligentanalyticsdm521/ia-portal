/**
 * design/samples/tldrParts.ts — the pieces the TLDR social templates are made from
 * (SCOPE_TLDR_SOCIAL_TEMPLATES_2026-11-20, Brandon 20 Nov 2026: "Yes Infographics into short reels."):
 * the fields each template takes and their hard word limits, the checks that clean what IDA (or the
 * owner) wrote into those fields, and the small layout helpers (formats, safe zones, text fitting,
 * widgets) every template uses.
 *
 * Code converts, never a model: IDA writes only the fields; this file clamps them (a field over its
 * word limit is cut at a word boundary, a list is held to its length), and the templates lay them out.
 * Brand tokens only (@action, @on-action, @bg, @surface, @text, @muted, @border): every template opens
 * in each business's own colors, fonts and logo. Nothing here knows any one business's preferences:
 * tone, formats and how often come from what the owner tells IDA.
 *
 * Pure: no DOM, no clock, no random.
 */
import type { CanvasMotion, WidgetNode } from "../schema";
import type { PageMotion } from "../animate";

/* ── Formats ─────────────────────────────────────────────────────────────── */

export type TldrFormat = "square" | "portrait" | "story";
export const FORMAT_SIZE: Record<TldrFormat, { name: string; width: number; height: number }> = {
  square: { name: "square", width: 1080, height: 1080 },
  portrait: { name: "portrait", width: 1080, height: 1350 },
  story: { name: "story", width: 1080, height: 1920 },
};

/** The story's safe zones: nothing important in the top 14% or the bottom 20% (the app draws over them). */
export const SAFE_TOP = 0.14;
export const SAFE_BOTTOM = 0.2;

export interface Lay {
  format: TldrFormat;
  W: number;
  H: number;
  story: boolean;
  x: number;
  w: number;
  /** The content box (inside the safe zones on a story). */
  top: number;
  bottom: number;
  /** Where the footer sits. */
  footerY: number;
}

export function layOf(format: TldrFormat): Lay {
  const { width: W, height: H } = FORMAT_SIZE[format];
  const story = format === "story";
  const top = story ? Math.round(H * SAFE_TOP) + 24 : 96;
  const bottom = story ? Math.round(H * (1 - SAFE_BOTTOM)) : H - 96;
  return { format, W, H, story, x: 90, w: 900, top, bottom, footerY: bottom - 36 };
}

/* ── The seven templates ─────────────────────────────────────────────────── */

export const TLDR_IDS = [
  "ia-tldr-stat", "ia-tldr-carousel", "ia-tldr-before-after", "ia-tldr-howto", "ia-tldr-quote", "ia-tldr-compare", "ia-tldr-take",
] as const;
export type TldrId = (typeof TLDR_IDS)[number];

/** Names shown in the picker. */
export const TLDR_NAMES: Record<TldrId, string> = {
  "ia-tldr-stat": "TLDR: stat count-up",
  "ia-tldr-carousel": "TLDR: carousel",
  "ia-tldr-before-after": "TLDR: before and after",
  "ia-tldr-howto": "TLDR: step by step",
  "ia-tldr-quote": "TLDR: quote",
  "ia-tldr-compare": "TLDR: comparison and checklist",
  "ia-tldr-take": "TLDR: the owner's Take",
};

/** Hard word limits (the scope's section 3). Over the limit = cut at a word boundary. */
export const LIMITS = {
  stat: { eyebrow: 3, hook: 8, meaning: 8, source: 12, compareLabel: 3 },
  carousel: { hook: 10, sub: 6, headline: 7, line: 16, takeaway: 12, minPoints: 3, maxPoints: 8 },
  beforeAfter: { eyebrow: 3, title: 6, item: 5, result: 6, minItems: 2, maxItems: 4 },
  howto: { title: 8, step: 6, path: 10, minSteps: 3, maxSteps: 5 },
  quote: { words: 40, minLines: 2, maxLines: 4 },
  compare: { title: 8, column: 3, name: 4, cell: 5, footer: 8, item: 6, minRows: 3, maxRows: 5, minItems: 3, maxItems: 6 },
  take: { title: 16, pull: 25 },
} as const;

/* ── Fields ──────────────────────────────────────────────────────────────── */

export interface StatFields { eyebrow: string; hook: string; value: string; prefix?: string; suffix?: string; meaning: string; compare?: { label: string; value: string }[]; source: string }
export interface CarouselFields { hook: string; sub: string; points: { headline: string; line: string }[]; takeaway: string; url?: string }
export interface BeforeAfterFields { eyebrow: string; title: string; before: string[]; after: string[]; result: string; pictures?: { before: string; after: string } }
export interface HowtoFields { title: string; steps: { title: string; path: string }[]; demo?: string; url?: string }
export interface QuoteFields { words: string; source: { kind: "owner" | "public"; name: string; role?: string; publication?: string; date?: string; link?: string }; markLine?: number }
export interface CompareFields { layout: "compare" | "checklist"; title: string; columns?: [string, string]; rows?: { name: string; left: string; right: string; tick?: boolean }[]; footer?: string; items?: string[] }
export interface TakeFields { title: string; date?: string; pull?: string; owner: string; photo?: string; url?: string }
export type TldrFields = StatFields | CarouselFields | BeforeAfterFields | HowtoFields | QuoteFields | CompareFields | TakeFields;

/** The first n words of a line, cut at a word boundary; whitespace squeezed. PURE. */
export function cutWords(v: unknown, n: number): string {
  const t = String(v ?? "").replace(/\s+/g, " ").trim();
  if (!t) return "";
  const w = t.split(" ");
  return w.length > n ? w.slice(0, n).join(" ").replace(/[,;:\-–—]+$/, "") : t;
}
export const wordCount = (v: unknown): number => { const t = String(v ?? "").replace(/\s+/g, " ").trim(); return t ? t.split(" ").length : 0; };
const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const str = (v: unknown): string => String(v ?? "").replace(/\s+/g, " ").trim();

/** A number written the way a person writes it ("1,250", "42.5"); anything else is not a number. PURE. */
export function cleanNumber(v: unknown): string {
  const t = str(v).replace(/[^\d.,]/g, "");
  return /\d/.test(t) ? t : "";
}
/** The numeric value of a written number ("1,250" -> 1250). PURE. */
export const valueOf = (v: unknown): number => Number(cleanNumber(v).replace(/,/g, ""));

/**
 * The change from `before` to `now` as a chip ("+25%", "-12%"), computed by code, never written by the model. "" when
 * there is nothing to compare. PURE.
 */
export function deltaOf(now: unknown, before: unknown): string {
  const a = valueOf(now), b = valueOf(before);
  if (!Number.isFinite(a) || !Number.isFinite(b) || !b) return "";
  const pct = Math.round(((a - b) / Math.abs(b)) * 100);
  return `${pct > 0 ? "+" : pct < 0 ? "-" : ""}${Math.abs(pct)}%`;
}

export interface Cleaned<F> { fields: F | null; problems: string[] }

/**
 * Clean one template's fields: word limits, list lengths, numbers. `fields` is null when what is needed is missing
 * (the picker then falls back, scope section 4); `problems` says what was cut or missing, in plain words. PURE.
 */
export function cleanFields(id: TldrId, raw: unknown): Cleaned<TldrFields> {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const problems: string[] = [];
  const cut = (label: string, v: unknown, n: number) => { const o = str(v); const c = cutWords(o, n); if (c !== o) problems.push(`${label} was cut to ${n} words`); return c; };
  const none = (why: string): Cleaned<TldrFields> => ({ fields: null, problems: [...problems, why] });
  switch (id) {
    case "ia-tldr-stat": {
      const L = LIMITS.stat;
      const value = cleanNumber(r.value);
      const source = cut("the source", r.source, L.source);
      if (!value) return none("a number is needed");
      if (!source) return none("a number with no source is not used");
      const compare = arr<Record<string, unknown>>(r.compare).slice(0, 2).map((c) => ({ label: cutWords(c?.label, L.compareLabel), value: cleanNumber(c?.value) })).filter((c) => c.label && c.value);
      const f: StatFields = {
        eyebrow: cut("the eyebrow", r.eyebrow, L.eyebrow), hook: cut("the hook", r.hook, L.hook), value,
        prefix: str(r.prefix).slice(0, 3), suffix: str(r.suffix).slice(0, 4), meaning: cut("the meaning", r.meaning, L.meaning), source,
        ...(compare.length ? { compare } : {}),
      };
      if (!f.hook) return none("a hook is needed");
      return { fields: f, problems };
    }
    case "ia-tldr-carousel": {
      const L = LIMITS.carousel;
      const points = arr<Record<string, unknown>>(r.points).map((p) => ({ headline: cutWords(p?.headline, L.headline), line: cutWords(p?.line, L.line) })).filter((p) => p.headline).slice(0, L.maxPoints);
      if (points.length < L.minPoints) return none(`at least ${L.minPoints} points are needed`);
      const f: CarouselFields = { hook: cut("the hook", r.hook, L.hook), sub: cut("the line under the hook", r.sub, L.sub), points, takeaway: cut("the takeaway", r.takeaway, L.takeaway), url: str(r.url) || undefined };
      if (!f.hook) return none("a hook is needed");
      return { fields: f, problems };
    }
    case "ia-tldr-before-after": {
      const L = LIMITS.beforeAfter;
      const list = (v: unknown) => arr<unknown>(v).map((x) => cutWords(x, L.item)).filter(Boolean).slice(0, L.maxItems);
      const pics = r.pictures && typeof r.pictures === "object" ? (r.pictures as Record<string, unknown>) : null;
      const pictures = pics && str(pics.before) && str(pics.after) ? { before: str(pics.before), after: str(pics.after) } : undefined;
      const before = list(r.before), after = list(r.after);
      if (!pictures && (before.length < L.minItems || after.length < L.minItems)) return none(`at least ${L.minItems} before and ${L.minItems} after lines are needed`);
      const f: BeforeAfterFields = { eyebrow: cut("the eyebrow", r.eyebrow, LIMITS.stat.eyebrow), title: cut("the title", r.title, L.title), before, after, result: cut("the result", r.result, L.result), ...(pictures ? { pictures } : {}) };
      if (!f.title) return none("a title is needed");
      return { fields: f, problems };
    }
    case "ia-tldr-howto": {
      const L = LIMITS.howto;
      const steps = arr<Record<string, unknown>>(r.steps).map((s) => ({ title: cutWords(s?.title, L.step), path: cutWords(s?.path, L.path) })).filter((s) => s.title).slice(0, L.maxSteps);
      if (steps.length < L.minSteps) return none(`at least ${L.minSteps} steps are needed`);
      const f: HowtoFields = { title: cut("the title", r.title, L.title), steps, demo: str(r.demo) || undefined, url: str(r.url) || undefined };
      if (!f.title) return none("a title is needed");
      return { fields: f, problems };
    }
    case "ia-tldr-quote": {
      const words = cut("the quote", r.words, LIMITS.quote.words);
      const s = (r.source && typeof r.source === "object" ? r.source : {}) as Record<string, unknown>;
      const kind = s.kind === "public" ? "public" : s.kind === "owner" ? "owner" : null;
      const name = str(s.name);
      if (!words) return none("the words are needed");
      if (!kind || !name) return none("a quote needs its owner or a named source");
      if (kind === "public" && !str(s.link)) return none("a public quote needs its link");
      const f: QuoteFields = {
        words, source: { kind, name, role: str(s.role) || undefined, publication: str(s.publication) || undefined, date: str(s.date) || undefined, link: str(s.link) || undefined },
        markLine: Number.isInteger(r.markLine) ? Number(r.markLine) : undefined,
      };
      return { fields: f, problems };
    }
    case "ia-tldr-compare": {
      const L = LIMITS.compare;
      const layout = r.layout === "checklist" ? "checklist" : "compare";
      const title = cut("the title", r.title, L.title);
      if (!title) return none("a title is needed");
      if (layout === "checklist") {
        const items = arr<unknown>(r.items).map((x) => cutWords(x, L.item)).filter(Boolean).slice(0, L.maxItems);
        if (items.length < L.minItems) return none(`at least ${L.minItems} items are needed`);
        return { fields: { layout, title, items }, problems };
      }
      const cols = arr<unknown>(r.columns).map((c) => cutWords(c, L.column));
      const rows = arr<Record<string, unknown>>(r.rows).map((x) => ({ name: cutWords(x?.name, L.name), left: cutWords(x?.left, L.cell), right: cutWords(x?.right, L.cell), tick: x?.tick === true })).filter((x) => x.name).slice(0, L.maxRows);
      if (cols.length < 2 || !cols[0] || !cols[1]) return none("two column names are needed");
      if (rows.length < L.minRows) return none(`at least ${L.minRows} rows are needed`);
      return { fields: { layout, title, columns: [cols[0], cols[1]], rows, footer: cut("the footer", r.footer, L.footer) }, problems };
    }
    case "ia-tldr-take": {
      const L = LIMITS.take;
      const title = cut("the title", r.title, L.title);
      const owner = str(r.owner).slice(0, 40);
      if (!title) return none("the Take's title is needed");
      if (!owner) return none("the owner's name is needed");
      return { fields: { title, owner, date: str(r.date).slice(0, 40) || undefined, pull: cut("the pull line", r.pull, L.pull) || undefined, photo: str(r.photo) || undefined, url: str(r.url) || undefined }, problems };
    }
  }
}

/* ── Layout helpers ──────────────────────────────────────────────────────── */

export const esc = (s: string) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** A web address as it is shown: no protocol, no query, no trailing slash. PURE. */
export function displayUrl(u: string | null | undefined): string {
  const t = String(u || "").trim().replace(/^https?:\/\//i, "").replace(/[?#].*$/, "").replace(/^www\./i, "").replace(/\/+$/, "");
  return t.slice(0, 60);
}

function wrapCount(text: string, per: number): number {
  let lines = 1, cur = 0;
  for (const w of text.split(/\s+/).filter(Boolean)) {
    const need = cur ? w.length + 1 : w.length;
    if (cur && cur + need > per) { lines++; cur = w.length; } else cur += need;
  }
  return lines;
}

/** The largest font size, from max down to min, at which the words fit a w x h box (about 0.56 em a letter). PURE. */
export function fitSize(text: string, w: number, h: number, max: number, min: number, lineHeight = 1.15): number {
  for (let s = max; s >= min; s -= 2) {
    const per = Math.max(1, Math.floor(w / (s * 0.56)));
    if (wrapCount(text, per) * s * lineHeight <= h) return s;
  }
  return min;
}
/** How many lines the words take at a size (the same estimate), so the next block can sit under them. PURE. */
export function linesAt(text: string, w: number, size: number): number {
  return wrapCount(text, Math.max(1, Math.floor(w / (size * 0.56))));
}

export type Align = "left" | "center" | "right";

export const move = (w: WidgetNode, anim: CanvasMotion): WidgetNode => ({ ...w, frame: { ...w.frame!, anim } });

export function head(id: string, text: string, x: number, y: number, w: number, h: number, size: number, color: string, align: Align = "left", extra: Record<string, unknown> = {}): WidgetNode {
  return { id, type: "heading", content: { text }, options: { level: "h1" }, style: { base: { fontSize: size, color, align, lineHeight: 1.12, ...extra } }, frame: { x, y, w, h } };
}
export function para(id: string, body: string, x: number, y: number, w: number, h: number, size: number, color: string, align: Align = "left", extra: Record<string, unknown> = {}): WidgetNode {
  return { id, type: "text", content: { body: `<p>${esc(body)}</p>` }, style: { base: { fontSize: size, color, align, lineHeight: 1.25, ...extra } }, frame: { x, y, w, h } };
}
export function shape(id: string, fill: string, x: number, y: number, w: number, h: number, kind: "rect" | "ellipse" = "rect", radius?: number): WidgetNode {
  return { id, type: "shape", content: {}, options: { kind, fill, ...(radius ? { radius } : {}) }, frame: { x, y, w, h } };
}
export function iconOf(id: string, name: string, color: string, x: number, y: number, s: number): WidgetNode {
  return { id, type: "icon", content: { icon: name }, style: { base: { color } }, frame: { x, y, w: s, h: s } };
}
export function logoOf(id: string, x: number, y: number, w: number, h: number): WidgetNode {
  return { id, type: "site-logo", content: {}, frame: { x, y, w, h } };
}
export function buttonOf(id: string, label: string, x: number, y: number, w: number, h: number, onBrand: boolean): WidgetNode {
  return { id, type: "button", content: { label }, style: { base: { fontSize: 44, ...(onBrand ? { background: "@on-action", color: "@action" } : {}) } }, frame: { x, y, w, h } };
}
/** A picture (a real photo or screenshot the owner supplied), cropped to its box; `round` makes it a circle. */
export function pictureOf(id: string, src: string, x: number, y: number, w: number, h: number, round = false): WidgetNode {
  return { id, type: "image", content: { image: { src, alt: "" } }, options: { fit: "cover" }, style: round ? { base: { radius: Math.round(Math.max(w, h)) } } : { base: { radius: 24 } }, frame: { x, y, w, h } };
}
export function chartOf(id: string, rows: { label: string; value: string; color: string }[], x: number, y: number, w: number, h: number, kind: "bar" | "progress" = "bar"): WidgetNode {
  return { id, type: "chart", content: { rows }, options: { kind, showValues: true }, frame: { x, y, w, h } };
}

/** One page of a TLDR deck, before it is dressed as a design page. */
export interface TldrPage { title: string; background: string; motion: PageMotion; widgets: WidgetNode[] }

/** The small bold capitals line over a headline, with the short divider under it. */
export function eyebrow(id: string, text: string, y: number, l: Lay, onBrand: boolean, at = 0.1): WidgetNode[] {
  return [
    move(para(`${id}-eb`, text, l.x, y, l.w, 40, 28, onBrand ? "@on-action" : "@action", "left", { fontWeight: 700, textTransform: "uppercase", letterSpacing: 3 }), { in: "wipe", after: at }),
    move(shape(`${id}-dv`, onBrand ? "@on-action" : "@action", l.x, y + 46, 72, 7, "rect", 3), { in: "wipe", after: at + 0.2 }),
  ];
}

/** The footer: the business's name as a wordmark, and the slide counter "n / N". */
export function footer(id: string, l: Lay, business: string, n: number, N: number, onBrand: boolean): WidgetNode[] {
  const c = onBrand ? "@on-action" : "@muted";
  const out: WidgetNode[] = [];
  if (business) out.push(para(`${id}-ft`, business, l.x, l.footerY, 600, 36, 24, c, "left", { fontWeight: 700, textTransform: "uppercase", letterSpacing: 2 }));
  if (N > 1) out.push(para(`${id}-ct`, `${n} / ${N}`, l.x + 600, l.footerY, 300, 36, 26, c, "right", { fontWeight: 600 }));
  return out;
}

/* ── The infographic family (7 Dec 2026) ─────────────────────────────────── */
/*
 * The owner's ask, 7 Dec 2026: "A simple background picture with like 1-2 sentence that have like a fun design or
 * that switch the sentences. I don't need fancy slides... either a actual graph or a background picture."
 * One frame (4:5), a background picture or a REAL chart, one or two short bold sentences, a small logo, about
 * 8 seconds, looping. Four looks (approved mockup reviews/ia-infographics): two sentences that swap over a
 * picture, one line with a marker on its key word over a picture, a ring that fills with its number counting up,
 * bars that grow. A chart is drawn only from a number that has its source; nothing here makes a number up.
 */

// "ia-info-design" (10 Dec 2026, IDA voice phase 2; the owner review: "for the visual pieces we want sleek modern designs,
// infographic style", then after IA's own visual round: "I don't really want to get pigeon holed into a style"): five
// whole designs (dark tech grid, light editorial, bold poster, full photo with overlay, light infographic), each a
// different layout family, light or dark, colour use and mood, with a picture, the points as a diagram, or words only.
// Drawn for the IDA voice calibration's two look questions; ARION's writer is not offered it until it is approved.
export const INFO_IDS = ["ia-info-photo-swap", "ia-info-photo-marker", "ia-info-chart-ring", "ia-info-chart-bars", "ia-info-design"] as const;
/** The five designs of ia-info-design, in the calibration's order (LUMEN calibration.DESIGN_STYLES). */
export const INFO_DESIGNS = ["tech", "editorial", "poster", "overlay", "stats"] as const;
export type InfoDesign = (typeof INFO_DESIGNS)[number];
export const INFO_VISUALS = ["photo", "diagram", "type"] as const;
export type InfoId = (typeof INFO_IDS)[number];
export const isInfoId = (v: unknown): v is InfoId => (INFO_IDS as readonly string[]).includes(String(v));

export const INFO_NAMES: Record<InfoId, string> = {
  "ia-info-photo-swap": "Infographic: picture, two sentences that swap",
  "ia-info-photo-marker": "Infographic: picture, one line with a marker",
  "ia-info-chart-ring": "Infographic: a ring that fills",
  "ia-info-chart-bars": "Infographic: bars that grow",
  "ia-info-design": "Infographic: five designs, a picture, a diagram or words",
};

/**
 * Hard word limits. Over the limit = cut at a word boundary. A sentence may be up to 12 words: the writer is asked for
 * nine or fewer and never sends a sentence chopped mid-thought (arion-api lib/socialPlan/infographic.js fitSentence),
 * and twelve still fit the frame at the smallest size.
 */
export const INFO_LIMITS = { tag: 3, sentence: 12, line: 12, mark: 3, caption: 12, headline: 8, label: 6, source: 16, minBars: 2, maxBars: 4 } as const;
/** One loop, seconds (the approved mockup's 8 s; the ask: 5 to 10 s). */
export const INFO_SECONDS = 8;

export interface PhotoSwapFields { tag?: string; first: string; second: string; mark?: string; photo?: string }
export interface PhotoMarkerFields { tag?: string; line: string; mark?: string; photo?: string }
export interface ChartRingFields { tag?: string; value: string; caption: string; headline: string; mark?: string; source: string }
export interface ChartBarsFields { tag?: string; headline: string; mark?: string; rows: { label: string; value: string }[]; prefix?: string; suffix?: string; source: string }
export interface DesignCardFields { design?: InfoDesign; visual?: (typeof INFO_VISUALS)[number]; tag?: string; headline: string; mark?: string; points: string[]; photo?: string }
export type InfoFields = PhotoSwapFields | PhotoMarkerFields | ChartRingFields | ChartBarsFields | DesignCardFields;

const lettersOf = (v: string) => v.toLowerCase().replace(/[^a-z0-9%$]+/g, " ").trim();
/** The marked words, kept only when they are in the sentence, word for word (else nothing is marked). PURE. */
export function markIn(mark: unknown, sentence: string): string {
  const m = cutWords(mark, INFO_LIMITS.mark);
  return m && ` ${lettersOf(sentence)} `.includes(` ${lettersOf(m)} `) ? m : "";
}
/** A picture address that can be drawn: a data picture or an https address. PURE. */
export function photoOf(v: unknown): string | undefined {
  const s = String(v ?? "").trim();
  return /^data:image\/(png|jpe?g|webp);base64,/i.test(s) || /^https:\/\//i.test(s) ? s : undefined;
}

/**
 * Clean one infographic's fields: word limits, the marked word really in its sentence, and for a chart a number
 * AND its source (no source, no chart). `fields` is null when what the look needs is missing. PURE.
 */
export function cleanInfoFields(id: InfoId, raw: unknown): Cleaned<InfoFields> {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const problems: string[] = [];
  const L = INFO_LIMITS;
  const cut = (label: string, v: unknown, n: number) => { const o = str(v); const c = cutWords(o, n); if (c !== o) problems.push(`${label} was cut to ${n} words`); return c; };
  const none = (why: string): Cleaned<InfoFields> => ({ fields: null, problems: [...problems, why] });
  const tag = cutWords(r.tag, L.tag) || undefined;
  switch (id) {
    case "ia-info-photo-swap": {
      const first = cut("the first sentence", r.first, L.sentence);
      const second = cut("the second sentence", r.second, L.sentence);
      if (!first || !second) return none("two short sentences are needed");
      return { fields: { tag, first, second, mark: markIn(r.mark, second) || undefined, photo: photoOf(r.photo) }, problems };
    }
    case "ia-info-photo-marker": {
      const line = cut("the line", r.line, L.line);
      if (!line) return none("a line is needed");
      return { fields: { tag, line, mark: markIn(r.mark, line) || undefined, photo: photoOf(r.photo) }, problems };
    }
    case "ia-info-chart-ring": {
      const value = cleanNumber(r.value);
      const source = cut("the source", r.source, L.source);
      if (!value) return none("a number is needed");
      if (!source) return none("a number with no source is not used");
      const n = valueOf(value);
      if (!(n >= 0 && n <= 100)) return none("a ring shows a share out of 100");
      const headline = cut("the headline", r.headline, L.headline);
      const caption = cut("the caption", r.caption, L.caption);
      if (!caption) return none("what the number counts is needed");
      return { fields: { tag, value, caption, headline, mark: markIn(r.mark, headline) || undefined, source }, problems };
    }
    case "ia-info-chart-bars": {
      const source = cut("the source", r.source, L.source);
      const rows = arr<Record<string, unknown>>(r.rows).map((x) => ({ label: cutWords(x?.label, L.label), value: cleanNumber(x?.value) })).filter((x) => x.label && x.value).slice(0, L.maxBars);
      if (rows.length < L.minBars) return none(`at least ${L.minBars} bars with real numbers are needed`);
      if (!source) return none("a number with no source is not used");
      const headline = cut("the headline", r.headline, L.headline);
      if (!headline) return none("a headline is needed");
      return { fields: { tag, headline, mark: markIn(r.mark, headline) || undefined, rows, prefix: str(r.prefix).slice(0, 3) || undefined, suffix: str(r.suffix).slice(0, 4) || undefined, source }, problems };
    }
    case "ia-info-design": {
      const headline = cut("the headline", r.headline, L.sentence);
      if (!headline) return none("a headline is needed");
      const points = arr<unknown>(r.points).map((x) => cutWords(x, L.label)).filter(Boolean).slice(0, 3);
      if (points.length < 2) return none("two or three short points are needed");
      const design = (INFO_DESIGNS as readonly string[]).includes(String(r.design)) ? (r.design as InfoDesign) : "editorial";
      const visual = (INFO_VISUALS as readonly string[]).includes(String(r.visual)) ? (r.visual as DesignCardFields["visual"]) : undefined;
      return { fields: { design, ...(visual ? { visual } : {}), tag, headline, mark: markIn(r.mark, headline) || undefined, points, photo: photoOf(r.photo) }, problems };
    }
  }
}
