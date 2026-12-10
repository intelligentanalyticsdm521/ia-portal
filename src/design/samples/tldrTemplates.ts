/**
 * design/samples/tldrTemplates.ts — the TLDR social templates: styled infographic posts and short
 * infographic reels for IDA's social plan (Brandon 20 Nov 2026: "Yes Infographics into short reels.";
 * SCOPE_TLDR_SOCIAL_TEMPLATES_2026-11-20 and its mockup, every recommended option).
 *
 *   T1 stat count-up      T2 TLDR carousel (+ its slideshow reel)     T3 before and after
 *   T4 step by step       T5 quote / insight                          T6 comparison and checklist
 *   T7 the owner's Take   T8 story frames (T8a from T1, T8b from T4: variant "story" of each)
 *
 * ONE generator for the editor and the render server: `tldrDeck(id, fields, opts)` lays a template out
 * at a format (square 1080 x 1080, portrait 1080 x 1350, story 1080 x 1920) from its fields, with
 * Canvas Studio's own widgets and Animate's moves. The templates in Canvas Studio's picker are the same
 * generator over placeholder fields (the owner types over them); the render server's page
 * (render/socialRender.ts) runs it over the words IDA wrote. Brand tokens only, so each opens in the
 * business's own colors, fonts and logo. Nothing here names a business or states anyone's preference.
 *
 * Pure: no DOM, no random ids (the same fields draw the same every time).
 */
import { DEFAULT_THEME, type DesignDoc, type DesignSite, type PageSize, type WidgetNode } from "../schema";
import type { IaTemplate } from "./canvasTemplates";
import {
  FORMAT_SIZE, LIMITS, TLDR_IDS, TLDR_NAMES, chartOf, cleanFields, deltaOf, displayUrl, eyebrow, fitSize, footer, head, iconOf, layOf, linesAt, logoOf, move,
  para, pictureOf, shape, buttonOf, cutWords, valueOf,
  type BeforeAfterFields, type CarouselFields, type CompareFields, type HowtoFields, type Lay, type QuoteFields, type StatFields, type TakeFields,
  type TldrFields, type TldrFormat, type TldrId, type TldrPage,
  INFO_IDS, INFO_NAMES, cleanInfoFields, isInfoId,
  type ChartBarsFields, type ChartRingFields, type InfoId, type DesignCardFields, type PhotoMarkerFields, type PhotoSwapFields,
} from "./tldrParts";
import { chartBarsPages, chartRingPages, estimateWidth, designPages, photoMarkerPages, photoSwapPages, type InfoCtx, type WidthOf } from "./infographicPages";

export { TLDR_IDS, TLDR_NAMES, cleanFields, INFO_IDS, INFO_NAMES, cleanInfoFields, isInfoId };
export type { TldrFormat, TldrId, InfoId, WidthOf };

export interface TldrEnd { cta?: string | null; site?: string | null; line?: string | null }
export interface TldrOptions {
  format: TldrFormat;
  business?: string;
  end?: TldrEnd;
  /** "story": the story frames (T8a for the stat, T8b for the how-to); every other template is the same in a story. */
  variant?: "story";
  /** The infographic family: the browser's own text measuring (the render server, the editor); an estimate without it. */
  widthOf?: WidthOf;
  /** The infographic family: false when the business has no logo (its name is set instead). Absent = it has one. */
  logo?: boolean;
  /** The infographic family: the logo's own width over its height, when known (the render server measures it). */
  logoAspect?: number | null;
}
export interface TldrDeck {
  id: TldrId | InfoId;
  /** The infographic family: the still picture when it is not one of the pages (two sentences that swap: both, stacked). */
  stillDoc?: DesignDoc;
  format: TldrFormat;
  pages: DesignDoc[];
  /** The page that is the still picture (the PNG). */
  still: number;
  /** A carousel: every page but is a slide (PNG and PDF page); the others have none. */
  slides: number[];
  seconds: number;
}

/* ── Page furniture ──────────────────────────────────────────────────────── */

/** story = a 9:16 layout (safe zones); frames = the story frames variant (T8a, T8b), a different screen set. */
interface Ctx { l: Lay; id: TldrId; business: string; end: TldrEnd; story: boolean; frames: boolean }

const gap = (n: number) => Math.round(n * 10) / 10;

/** The last page: the end line (web address), the plan's button (none without one), the logo. */
function endPage(c: Ctx, seconds: number, mv: TldrPage["motion"]["move"], o: { line?: string; sticker?: boolean; sub?: string } = {}): TldrPage {
  const { l } = c;
  const line = (o.line || c.end.line || displayUrl(c.end.site) || c.business || "").trim();
  const cy = Math.round((l.top + l.bottom) / 2);
  // A web address has no spaces: it cannot wrap, so its size comes from its length (about 0.58 em a letter).
  const size = /\s/.test(line) ? fitSize(line, l.w, 200, 88, 40, 1.12) : Math.max(36, Math.min(88, Math.floor(l.w / (Math.max(1, line.length) * 0.58))));
  const lineY = o.sticker ? l.top + 40 : cy - 220;
  const widgets: WidgetNode[] = [];
  if (line) widgets.push(move(head("end-line", line, l.x, lineY, l.w, Math.max(120, linesAt(line, l.w, size) * size * 1.12), size, "@on-action", "center"), { in: "pop" }));
  let y = lineY + Math.max(120, linesAt(line, l.w, size) * size * 1.12) + 24;
  if (o.sub) { widgets.push(move(para("end-sub", o.sub, l.x, y, l.w, 60, 36, "@on-action", "center", { fontWeight: 600 }), { in: "fade", after: 0.4 })); y += 80; }
  if (o.sticker) y = Math.round(l.H * 0.56); // the space for the link sticker the owner adds in the app
  else if (c.end.cta) { widgets.push(move(buttonOf("end-cta", c.end.cta, 240, y + 20, 600, 120, true), { in: "rise", after: 0.5 })); y += 180; }
  widgets.push(move(logoOf("end-logo", 390, Math.min(y + 20, l.bottom - 130), 300, 110), { in: "fade", after: 0.9 }));
  return { title: "Last page", background: "@action", motion: { seconds, ...(mv ? { move: mv } : {}) }, widgets };
}

/** A heading block that takes the height its lines need. */
function block(id: string, text: string, l: Lay, y: number, maxH: number, max: number, min: number, color: string, align: "left" | "center" = "left", w = l.w, x = l.x): { w: WidgetNode; h: number; size: number } {
  const size = fitSize(text, w, maxH, max, min, 1.12);
  const h = Math.min(maxH, Math.ceil(linesAt(text, w, size) * size * 1.14) + 8);
  return { w: head(id, text, x, y, w, h, size, color, align), h, size };
}
/** A paragraph block that takes the height its lines need. */
function lines(id: string, text: string, l: Lay, y: number, maxH: number, max: number, min: number, color: string, align: "left" | "center" = "left", w = l.w, x = l.x, extra: Record<string, unknown> = {}): { w: WidgetNode; h: number; size: number } {
  const size = fitSize(text, w, maxH, max, min, 1.25);
  const h = Math.min(maxH, Math.ceil(linesAt(text, w, size) * size * 1.27) + 8);
  return { w: para(id, text, x, y, w, h, size, color, align, extra), h, size };
}

/* ── T2 TLDR carousel ────────────────────────────────────────────────────── */

const SLIDE_SECONDS = 2.6;

/** The reel's top progress segments: each a track, the done ones filled, the current one drawing in. */
function progress(l: Lay, i: number, N: number, onBrand = false): WidgetNode[] {
  const track = onBrand ? "@on-action" : "@border";
  const done = onBrand ? "@on-action" : "@action";
  const gapPx = 10;
  const w = Math.floor((l.w - gapPx * (N - 1)) / N);
  const out: WidgetNode[] = [];
  const y = Math.round(l.H * 0.06);
  for (let k = 0; k < N; k++) {
    const x = l.x + k * (w + gapPx);
    const t = shape(`pg-t${k}`, track, x, y, w, 8, "rect", 4);
    if (onBrand) t.frame = { ...t.frame!, opacity: 0.3 };
    out.push(t);
    if (k < i) out.push(shape(`pg-d${k}`, done, x, y, w, 8, "rect", 4));
    else if (k === i) out.push(move(shape(`pg-d${k}`, done, x, y, w, 8, "rect", 4), { in: "wipe", speed: "slow" }));
  }
  return out;
}

function carouselPages(c: Ctx, f: CarouselFields): TldrPage[] {
  const { l } = c;
  const N = f.points.length + 2;
  const reel = c.story;
  const pages: TldrPage[] = [];
  const over = reel ? 0 : 0;

  // Cover
  {
    const y0 = l.top + (reel ? 150 : 40);
    const hook = block("cv-hook", f.hook, l, y0 + 120, reel ? 640 : l.H * 0.4, reel ? 124 : 112, 56, "@on-action");
    const w: WidgetNode[] = [
      ...(reel ? progress(l, 0, N, true) : []),
      move(shape("cv-chip", "@on-action", l.x, y0, 200, 68, "rect", 34), { in: "pop", after: 0.1 }),
      move(para("cv-chip-t", "TL;DR", l.x, y0 + 12, 200, 48, 34, "@action", "center", { fontWeight: 800, letterSpacing: 2 }), { in: "pop", after: 0.1 }),
      move(hook.w, { in: "rise", after: 0.3 }),
    ];
    if (f.sub) { const s = lines("cv-sub", f.sub, l, y0 + 120 + hook.h + 28, 140, 44, 30, "@on-action"); w.push(move(s.w, { in: "fade", after: 0.9 })); }
    if (!reel) w.push(move(para("cv-swipe", "Swipe  →", l.x, l.bottom - 150, l.w, 50, 34, "@on-action", "left", { fontWeight: 700 }), { in: "breathe", after: 1.2 }));
    w.push(...footer("cv", l, c.business, 1, N, true));
    pages.push({ title: "Cover", background: "@action", motion: { seconds: SLIDE_SECONDS }, widgets: w });
  }
  // Points: the block (eyebrow, headline, line) sits in the middle of the slide; the numeral behind it, top right.
  f.points.forEach((p, i) => {
    const n = i + 1;
    const maxH = reel ? 560 : 380;
    const hl = block(`p${n}-hl`, p.headline, l, 0, maxH, 110, 56, "@text");
    const ln = p.line ? lines(`p${n}-line`, p.line, l, 0, reel ? 520 : 340, 50, 32, "@muted") : null;
    const total = 100 + hl.h + (ln ? ln.h + 40 : 0);
    const y0 = Math.round(l.top + Math.max(0, (l.bottom - 110 - l.top - total) / 2) + (reel ? 0 : 40));
    const w: WidgetNode[] = [
      ...(reel ? progress(l, n, N) : []),
      move(head(`p${n}-num`, String(n).padStart(2, "0"), l.x, l.top - 10, l.w, 420, 380, "@border", "right", { fontWeight: 800 }), { in: "pan", after: 0.15 }),
      ...eyebrow(`p${n}`, `Point ${n}`, y0, l, false, 0.25),
      move({ ...hl.w, frame: { ...hl.w.frame!, y: y0 + 100 } }, { in: "rise", after: 0.4 }),
    ];
    if (ln) w.push(move({ ...ln.w, frame: { ...ln.w.frame!, y: y0 + 100 + hl.h + 40 } }, { in: "fade", after: 0.8 }));
    w.push(...footer(`p${n}`, l, c.business, n + 1, N, false));
    pages.push({ title: `Point ${n}`, background: "@bg", motion: { seconds: SLIDE_SECONDS, move: "slide" }, widgets: w });
  });
  // Takeaway
  {
    const y0 = l.top + (reel ? 150 : 60);
    const t = block("tk-t", f.takeaway || f.hook, l, y0 + 90, reel ? 640 : 420, 100, 52, "@on-action");
    const w: WidgetNode[] = [
      ...(reel ? progress(l, N - 1, N, true) : []),
      ...eyebrow("tk", "The takeaway", y0, l, true, 0.3),
      move(t.w, { in: "rise", after: 0.5 }),
    ];
    const addr = displayUrl(f.url) || displayUrl(c.end.site);
    if (addr) {
      const aw = Math.min(l.w, Math.max(360, addr.length * 24 + 80));
      const ay = y0 + 90 + t.h + 56;
      w.push(move(shape("tk-pill", "@on-action", l.x, ay, aw, 78, "rect", 39), { in: "pop", after: 1.0 }));
      w.push(move(para("tk-url", addr, l.x, ay + 16, aw, 50, 34, "@action", "center", { fontWeight: 700 }), { in: "pop", after: 1.0 }));
    }
    w.push(...footer("tk", l, c.business, N, N, true));
    pages.push({ title: "Takeaway", background: "@action", motion: { seconds: SLIDE_SECONDS, move: "circle-wipe" }, widgets: w });
  }
  void over; void gap;
  return pages;
}

/* ── T4 step by step ─────────────────────────────────────────────────────── */

function howtoPages(c: Ctx, f: HowtoFields): TldrPage[] {
  const { l } = c;
  const n = f.steps.length;
  const total = n === 3 ? 10 : n === 4 ? 12 : 14;
  const addr = displayUrl(f.url) || displayUrl(c.end.site);
  const demoLine = f.demo ? `Demo: ${displayUrl(f.demo)}` : "";

  if (c.frames) {
    // T8b How-to story: one step a screen, 3 s each, "Step k of N", the demo line on the last screen.
    const pages: TldrPage[] = [];
    const t = block("t", f.title, l, l.top + 220, 520, 104, 56, "@on-action", "center");
    pages.push({ title: "How to", background: "@action", motion: { seconds: 2.5 }, widgets: [
      ...eyebrow("h", "How to", l.top + 120, l, true),
      move(t.w, { in: "rise", after: 0.35 }),
      move(para("h-n", `${n} steps`, l.x, l.top + 220 + t.h + 30, l.w, 60, 42, "@on-action", "center"), { in: "fade", after: 0.9 }),
    ] });
    f.steps.forEach((s, i) => {
      const k = i + 1;
      const ttl = block(`s${k}-t`, s.title, l, l.top + 560, 330, 80, 48, "@text", "center");
      pages.push({ title: `Step ${k}`, background: "@bg", motion: { seconds: 3, move: "slide" }, widgets: [
        move(para(`s${k}-of`, `Step ${k} of ${n}`, l.x, l.top + 60, l.w, 50, 34, "@muted", "center", { fontWeight: 700, textTransform: "uppercase", letterSpacing: 3 }), { in: "fade", after: 0.1 }),
        move(shape(`s${k}-c`, "@action", 390, l.top + 150, 300, 300, "ellipse"), { in: "pop", after: 0.1 }),
        move(head(`s${k}-n`, String(k), 390, l.top + 195, 300, 220, 210, "@on-action", "center"), { in: "pop", after: 0.1 }),
        move(ttl.w, { in: "rise", after: 0.5 }),
        ...(s.path ? [move(para(`s${k}-p`, s.path, l.x, l.top + 560 + ttl.h + 30, l.w, 120, 34, "@muted", "center"), { in: "fade", after: 1.0 })] : []),
        ...(i === n - 1 && demoLine ? [move(para(`s${k}-d`, demoLine, l.x, l.bottom - 160, l.w, 50, 34, "@action", "center", { fontWeight: 700 }), { in: "fade", after: 1.6 })] : []),
        ...footer(`s${k}`, l, c.business, k, n, false),
      ] });
    });
    pages.push(endPage(c, 2.5, "dissolve", { line: addr, sub: demoLine }));
    return pages;
  }

  const t = block("t", f.title, l, l.top + 140, 420, 96, 52, "@on-action");
  const p1: TldrPage = { title: "How to", background: "@action", motion: { seconds: 2.5 }, widgets: [
    ...eyebrow("h", "How to", l.top + 40, l, true),
    move(t.w, { in: "rise", after: 0.35 }),
    move(para("h-n", `${n} steps`, l.x, l.top + 140 + t.h + 28, l.w, 60, 40, "@on-action"), { in: "fade", after: 0.9 }),
    ...footer("h", l, c.business, 1, 1, true),
  ] };
  // P2: the same title glides to the top (Match and move); the connector draws DOWN; each step in turn.
  const p2Seconds = total - 5;
  const ts = 56;
  const tHead = head("t", f.title, l.x, l.top - 20, l.w, Math.ceil(linesAt(f.title, l.w, ts) * ts * 1.14) + 6, ts, "@text");
  const y0 = l.top - 20 + tHead.frame!.h + 50;
  const pitch = Math.min(320, Math.floor((l.bottom - 110 - y0) / n));
  const circle = Math.min(150, pitch - 50);
  const pw: WidgetNode[] = [tHead];
  pw.push(move(shape("conn", "@border", l.x + circle / 2 - 4, y0 + circle / 2, 8, pitch * (n - 1), "rect", 4), { in: "wipe", dir: "down", speed: "slow", after: 0.2 }));
  const spacing = 1.3;
  f.steps.forEach((s, i) => {
    const at = gap(0.3 + spacing * i);
    const y = y0 + pitch * i;
    const ttl = lines(`st${i + 1}-t`, s.title, l, y + 4, pitch - 70, 56, 34, "@text", "left", l.w - circle - 40, l.x + circle + 40, { fontWeight: 700 });
    pw.push(move(shape(`st${i + 1}-c`, "@action", l.x, y, circle, circle, "ellipse"), { in: "pop", after: at }));
    pw.push(move(head(`st${i + 1}-n`, String(i + 1), l.x, y + Math.round(circle * 0.18), circle, circle, Math.round(circle * 0.55), "@on-action", "center"), { in: "pop", after: at }));
    pw.push(move(ttl.w, { in: "pan", after: gap(at + 0.15) }));
    if (s.path) pw.push(move(para(`st${i + 1}-p`, s.path, l.x + circle + 40, y + 4 + ttl.h + 4, l.w - circle - 40, 60, 30, "@muted"), { in: "pan", after: gap(at + 0.25) }));
  });
  pw.push(...footer("st", l, c.business, 1, 1, false));
  const p2: TldrPage = { title: "The steps", background: "@bg", motion: { seconds: p2Seconds, move: "match-move" }, widgets: pw };
  const end = endPage(c, 2.5, "dissolve", { line: addr, sub: demoLine });
  if (f.demo) {
    // The demo: a play circle first, "Watch the demo" under it; the address and logo follow.
    end.widgets = [
      move(shape("end-play", "@on-action", 450, l.top + 60, 180, 180, "ellipse"), { in: "pop", after: 0.1 }),
      move(iconOf("end-play-i", "play", "@action", 495, l.top + 105, 90), { in: "pop", after: 0.1 }),
      move(head("end-watch", "Watch the demo", l.x, l.top + 280, l.w, 110, 72, "@on-action", "center"), { in: "rise", after: 0.4 }),
      ...(addr ? [move(para("end-addr", addr, l.x, l.top + 410, l.w, 60, 42, "@on-action", "center", { fontWeight: 700 }), { in: "pop", after: 0.8 })] : []),
      ...(demoLine ? [move(para("end-demo", demoLine, l.x, l.top + 480, l.w, 50, 34, "@on-action", "center"), { in: "fade", after: 1.0 })] : []),
      move(logoOf("end-logo", 390, Math.min(l.top + 570, l.bottom - 130), 300, 110), { in: "fade", after: 1.1 }),
    ];
  }
  return [{ ...p1, motion: { seconds: 2.5 } }, p2, end];
}

/* ── T7 the owner's Take ─────────────────────────────────────────────────── */

function takePages(c: Ctx, f: TakeFields): TldrPage[] {
  const { l } = c;
  const addr = displayUrl(f.url) || displayUrl(c.end.site);
  const badgeText = `${f.owner}'s Take`;
  const bw = Math.min(l.w, Math.max(300, badgeText.length * 26 + 70));
  const title = block("tk-title", f.title, l, 0, c.story ? 620 : 360, 92, 44, "@text");
  const pullBlock = f.pull ? lines("tk-pull", `“${f.pull}”`, l, 0, c.story ? 360 : 220, 44, 30, "@text", "left", l.w, l.x, { fontStyle: "italic" }) : null;
  const total = 200 + title.h + 56 + (pullBlock ? pullBlock.h + 36 : 0) + 110;
  const y0 = Math.round(l.top + Math.max(c.story ? 80 : 0, (l.bottom - 110 - l.top - total) / 2));
  title.w.frame!.y = y0 + 200;
  const w: WidgetNode[] = [
    move(shape("tk-badge", "@action", l.x, y0, bw, 72, "rect", 36), { in: "wipe", after: 0.1 }),
    move(para("tk-badge-t", badgeText, l.x, y0 + 14, bw, 48, 32, "@on-action", "center", { fontWeight: 800, textTransform: "uppercase", letterSpacing: 2 }), { in: "wipe", after: 0.1 }),
    ...(f.date ? [move(para("tk-meta", f.date, l.x, y0 + 100, l.w, 40, 30, "@muted", "left", { fontWeight: 600 }), { in: "fade", after: 0.4 })] : []),
    move(title.w, { in: "rise", after: 0.6 }),
    move(shape("tk-ul", "@action", l.x, y0 + 200 + title.h + 18, 160, 8, "rect", 4), { in: "wipe", after: 1.2 }),
  ];
  let y = y0 + 200 + title.h + 56;
  if (pullBlock) {
    pullBlock.w.frame!.y = y;
    w.push(move(pullBlock.w, { in: "fade", after: 1.6 }));
    y += pullBlock.h + 36;
  }
  const py = Math.min(y, l.bottom - 220);
  const initials = f.owner.split(/\s+/).map((p) => p[0] || "").join("").slice(0, 2).toUpperCase();
  if (f.photo) w.push(move(pictureOf("tk-photo", f.photo, l.x, py, 110, 110, true), { in: "pop", after: 2.0 }));
  else {
    w.push(move(shape("tk-photo", "@action", l.x, py, 110, 110, "ellipse"), { in: "pop", after: 2.0 }));
    w.push(move(head("tk-init", initials, l.x, py + 26, 110, 70, 52, "@on-action", "center"), { in: "pop", after: 2.0 }));
  }
  w.push(move(para("tk-name", f.owner, l.x + 140, py + 34, 600, 44, 36, "@text", "left", { fontWeight: 700 }), { in: "fade", after: 2.2 }));
  w.push(...footer("tk", l, c.business, 1, 1, false));
  const p1: TldrPage = { title: "The Take", background: "@surface", motion: { seconds: 7.5 }, widgets: w };
  const end = endPage(c, 2.5, "slide", { line: addr, sub: "Read my take" });
  return [p1, end];
}

/* ── T1 stat count-up ────────────────────────────────────────────────────── */

function statPages(c: Ctx, f: StatFields): TldrPage[] {
  const { l } = c;
  const shown = `${f.prefix || ""}${f.value}${f.suffix || ""}`;
  const addr = displayUrl(c.end.site);
  const hook = block("hk", f.hook, l, 0, c.story ? 520 : 420, 104, 52, "@on-action");
  const hy = Math.round((l.top + l.bottom) / 2 - hook.h / 2);
  const p1: TldrPage = { title: "The hook", background: "@action", motion: { seconds: c.frames ? 2.2 : 2.5 }, widgets: [
    ...(f.eyebrow ? eyebrow("h", f.eyebrow, hy - 110, l, true) : []),
    move({ ...hook.w, frame: { ...hook.w.frame!, y: hy } }, { in: "rise", after: 0.45 }),
    ...footer("h", l, c.business, 1, 1, true),
  ] };
  const cmp = (f.compare || []).slice(0, 2);
  const withBars = cmp.length > 0 && !c.frames;
  const numSize = c.frames ? fitSize(shown, l.w, 420, 360, 140, 1) : fitSize(shown, l.w, 330, 280, 120, 1);
  const numH = Math.round(numSize * 1.15);
  const y0 = l.top + (f.eyebrow ? 70 : 0) + (c.frames ? 120 : 0);
  const w: WidgetNode[] = [
    ...(f.eyebrow ? eyebrow("n", f.eyebrow, l.top + (c.frames ? 100 : 0), l, false, 0.1) : []),
    move(head("num", shown, l.x, y0 + 40, l.w, numH, numSize, "@action", c.frames ? "center" : "left", { fontWeight: 800 }), { in: "count", after: 0.3 }),
  ];
  let y = y0 + 40 + numH + 20;
  if (f.meaning) { const m = lines("mean", f.meaning, l, y, 130, 52, 34, "@text", c.frames ? "center" : "left"); w.push(move(m.w, { in: "rise", after: 1.4 })); y += m.h + 30; }
  if (withBars) {
    const rows = [...cmp.map((x) => ({ label: x.label, value: String(valueOf(x.value)), color: "@border" })), { label: "Now", value: String(valueOf(f.value)), color: "@action" }];
    const ch = Math.min(rows.length * 120, l.bottom - 150 - y - 40);
    if (ch > 150) {
      w.push(move(chartOf("bars", rows, l.x, y, l.w, ch, "bar"), { in: "grow", after: 1.8 }));
      y += ch + 16;
    }
    const d = deltaOf(f.value, cmp[0].value);
    if (d) {
      w.push(move(shape("delta-c", "@action", l.x + l.w - 220, l.top + (f.eyebrow ? 20 : 0), 220, 72, "rect", 36), { in: "pop", after: 2.7 }));
      w.push(move(para("delta-t", d, l.x + l.w - 220, l.top + (f.eyebrow ? 20 : 0) + 12, 220, 48, 36, "@on-action", "center", { fontWeight: 800 }), { in: "pop", after: 2.7 }));
    }
  }
  w.push(move(para("src", `Source: ${f.source}`, l.x, l.bottom - 100, l.w, 44, 26, "@muted"), { in: "fade", after: 3.1 }));
  w.push(...footer("n", l, c.business, 1, 1, false));
  const p2: TldrPage = { title: "The number", background: "@bg", motion: { seconds: 5, move: "slide" }, widgets: w };
  const end = endPage(c, c.frames ? 2.8 : 2.5, "dissolve", { line: addr || c.end.line || undefined, sticker: c.frames });
  return [p1, p2, end];
}

/* ── T3 before and after ─────────────────────────────────────────────────── */

function beforeAfterPages(c: Ctx, f: BeforeAfterFields): TldrPage[] {
  const { l } = c;
  const addr = displayUrl(c.end.site);
  const titleB = block("ba-t", f.title, l, l.top + (f.eyebrow ? 70 : 0), 200, 80, 44, "@text");
  const areaTop = l.top + (f.eyebrow ? 70 : 0) + titleB.h + 30;
  const resultH = f.result ? 110 : 0;
  const areaH = l.bottom - 80 - areaTop - resultH;
  const half = Math.floor((areaH - 20) / 2);
  const w: WidgetNode[] = [
    ...(f.eyebrow ? eyebrow("ba", f.eyebrow, l.top, l, false) : []),
    move(titleB.w, { in: "rise", after: 0.25 }),
    shape("ba-bp", "@surface", l.x, areaTop, l.w, half, "rect", 24),
    move(para("ba-bt", "Before", l.x + 30, areaTop + 22, 400, 40, 28, "@muted", "left", { fontWeight: 800, textTransform: "uppercase", letterSpacing: 3 }), { in: "fade", after: 0.4 }),
  ];
  const rowH = Math.min(88, Math.floor((half - 90) / Math.max(1, f.before.length)));
  const rowSize = Math.max(30, Math.min(46, rowH - 22));
  if (f.pictures) w.push(move(pictureOf("ba-bpic", f.pictures.before, l.x + 20, areaTop + 70, l.w - 40, half - 90), { in: "fade", after: 0.6 }));
  else f.before.forEach((t, i) => {
    const y = areaTop + 80 + i * rowH;
    w.push(move(iconOf(`ba-bi${i}`, "x", "@muted", l.x + 30, y + 4, 44), { in: "tumble", after: gap(0.6 + i * 0.25) }));
    w.push(move(para(`ba-b${i}`, t, l.x + 96, y, l.w - 130, rowH, rowSize, "@text"), { in: "tumble", after: gap(0.6 + i * 0.25) }));
  });
  const ay = areaTop + half + 20;
  w.push(move(shape("ba-ap", "@action", l.x, ay, l.w, half, "rect", 24), { in: "wipe", speed: "slow", after: 3.0 }));
  w.push(move(para("ba-at", "After", l.x + 30, ay + 22, 400, 40, 28, "@on-action", "left", { fontWeight: 800, textTransform: "uppercase", letterSpacing: 3 }), { in: "fade", after: 3.7 }));
  const rowH2 = Math.min(88, Math.floor((half - 90) / Math.max(1, f.after.length)));
  const rowSize2 = Math.max(30, Math.min(46, rowH2 - 22));
  if (f.pictures) w.push(move(pictureOf("ba-apic", f.pictures.after, l.x + 20, ay + 70, l.w - 40, half - 90), { in: "fade", after: 3.9 }));
  else f.after.forEach((t, i) => {
    const y = ay + 80 + i * rowH2;
    w.push(move(iconOf(`ba-ai${i}`, "check", "@on-action", l.x + 30, y + 4, 44), { in: "pan", after: gap(3.9 + i * 0.3) }));
    w.push(move(para(`ba-a${i}`, t, l.x + 96, y, l.w - 130, rowH2, rowSize2, "@on-action", "left", { fontWeight: 600 }), { in: "pan", after: gap(3.9 + i * 0.3) }));
  });
  if (f.result) w.push(move(head("ba-r", f.result, l.x, areaTop + half * 2 + 40, l.w, 90, fitSize(f.result, l.w, 90, 60, 36, 1.12), "@action", "center"), { in: "rise", after: 5.0 }));
  w.push(...footer("ba", l, c.business, 1, 1, false));
  return [{ title: "Before and after", background: "@bg", motion: { seconds: 6.5 }, widgets: w }, endPage(c, 2.5, "dissolve", { line: addr || c.end.line || undefined })];
}

/* ── T5 quote / insight ──────────────────────────────────────────────────── */

/** The words split into 2 to 4 balanced lines (by words, never mid-word). PURE. */
export function quoteLines(words: string): string[] {
  const ws = words.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const n = Math.max(LIMITS.quote.minLines, Math.min(LIMITS.quote.maxLines, Math.ceil(ws.length / 5)));
  const out: string[] = [];
  let from = 0;
  for (let i = 0; i < n; i++) {
    const take = Math.ceil((ws.length - from) / (n - i));
    out.push(ws.slice(from, from + take).join(" "));
    from += take;
  }
  return out.filter(Boolean);
}

function quotePages(c: Ctx, f: QuoteFields): TldrPage[] {
  const { l } = c;
  const addr = displayUrl(c.end.site);
  const ls = quoteLines(f.words);
  const longest = ls.reduce((a, b) => (b.length > a.length ? b : a), "");
  const size = fitSize(longest, l.w, 120, 84, 40, 1) ;
  const lh = Math.round(size * 1.28);
  const total = lh * ls.length;
  const top = Math.round((l.top + l.bottom) / 2 - total / 2 - 100);
  const mark = Math.max(0, Math.min(ls.length - 1, f.markLine ?? Math.floor(ls.length / 2)));
  const w: WidgetNode[] = [
    move(head("q-mark", "“", l.x, top - 250, 300, 380, 300, "@action", "left", { fontWeight: 800 }), { in: "pop", after: 0.1 }),
    move(shape("q-hi", "@action", l.x, top + mark * lh + Math.round(size * 1.0), Math.min(l.w, Math.round(ls[mark].length * size * 0.56) + 20), Math.round(size * 0.14), "rect", 6), { in: "wipe", after: 2.1 }),
  ];
  ls.forEach((t, i) => w.push(move(head(`q-l${i}`, t, l.x, top + i * lh, l.w, lh, size, "@bg", "left", { fontWeight: 700 }), { in: "rise", after: gap(0.5 + i * 0.5) })));
  const by = top + total + 50;
  const initials = f.source.name.split(/\s+/).map((p) => p[0] || "").join("").slice(0, 2).toUpperCase();
  w.push(move(shape("q-ph", "@action", l.x, by, 100, 100, "ellipse"), { in: "pop", after: 2.6 }));
  w.push(move(head("q-in", initials, l.x, by + 24, 100, 60, 46, "@on-action", "center"), { in: "pop", after: 2.6 }));
  const role = [f.source.role, f.source.publication].filter(Boolean).join(", ");
  w.push(move(para("q-name", f.source.name, l.x + 130, by + 10, l.w - 130, 44, 38, "@bg", "left", { fontWeight: 700 }), { in: "fade", after: 2.8 }));
  const src = [role, f.source.date].filter(Boolean).join(" · ");
  if (src) w.push(move(para("q-src", src, l.x + 130, by + 58, l.w - 130, 40, 28, "@border"), { in: "fade", after: 3.2 }));
  w.push(...footer("q", l, c.business, 1, 1, false).map((x) => ({ ...x, style: { base: { ...(x.style?.base as Record<string, unknown>), color: "@border" } } })));
  return [{ title: "The quote", background: "@text", motion: { seconds: 7 }, widgets: w }, endPage(c, 2.5, "dissolve", { line: addr || c.end.line || undefined })];
}

/* ── T6 comparison / checklist ───────────────────────────────────────────── */

function comparePages(c: Ctx, f: CompareFields): TldrPage[] {
  const { l } = c;
  const addr = displayUrl(c.end.site);
  if (f.layout === "checklist") {
    const items = f.items || [];
    const t = block("cl-t", f.title, l, l.top + 20, 280, 84, 44, "@on-action");
    const y0 = l.top + 20 + t.h + 50;
    const pitch = Math.min(150, Math.floor((l.bottom - 100 - y0) / items.length));
    const w: WidgetNode[] = [move(t.w, { in: "rise", after: 0.3 })];
    items.forEach((it, i) => {
      const at = gap(0.8 + i * 0.6);
      const y = y0 + i * pitch;
      w.push(move(shape(`cl-b${i}`, "@on-action", l.x, y, 80, 80, "rect", 18), { in: "pop", after: gap(at + 0.2) }));
      w.push(move(iconOf(`cl-i${i}`, "check", "@action", l.x + 14, y + 14, 52), { in: "pop", after: gap(at + 0.2) }));
      w.push(move(lines(`cl-t${i}`, it, l, y + 4, pitch - 20, 46, 30, "@on-action", "left", l.w - 120, l.x + 120, { fontWeight: 600 }).w, { in: "pan", after: at }));
    });
    w.push(...footer("cl", l, c.business, 1, 1, true));
    return [{ title: "The list", background: "@action", motion: { seconds: 7.5 }, widgets: w }, endPage(c, 2.5, "circle-wipe", { line: addr || c.end.line || undefined })];
  }
  const rows = f.rows || [];
  const t = block("cp-t", f.title, l, l.top + 70, 200, 80, 44, "@text");
  const colW = Math.floor((l.w - 220) / 2);
  const hx = [l.x + 220, l.x + 220 + colW];
  const hy = l.top + 70 + t.h + 30;
  const pitch = Math.min(170, Math.floor((l.bottom - 150 - (hy + 80)) / rows.length));
  const w: WidgetNode[] = [
    ...eyebrow("cp", "Compare", l.top, l, false),
    move(t.w, { in: "rise", after: 0.2 }),
    move(para("cp-h0", f.columns![0], hx[0], hy, colW - 10, 50, 30, "@muted", "center", { fontWeight: 800, textTransform: "uppercase", letterSpacing: 2 }), { in: "fade", after: 0.6 }),
    move(shape("cp-hb", "@action", hx[1], hy - 6, colW - 10, 62, "rect", 14), { in: "wipe", after: 0.7 }),
    move(para("cp-h1", f.columns![1], hx[1], hy, colW - 10, 50, 30, "@on-action", "center", { fontWeight: 800, textTransform: "uppercase", letterSpacing: 2 }), { in: "wipe", after: 0.7 }),
  ];
  rows.forEach((r, i) => {
    const y = hy + 90 + i * pitch;
    const at = gap(1.0 + i * 0.5);
    w.push(move(shape(`cp-rb${i}`, "@surface", l.x, y, l.w, pitch - 16, "rect", 16), { in: "pan", after: at }));
    w.push(move(para(`cp-n${i}`, r.name, l.x + 20, y + Math.round((pitch - 16) / 2) - 18, 190, 70, 28, "@text", "left", { fontWeight: 800 }), { in: "pan", after: at }));
    w.push(move(lines(`cp-l${i}`, r.left, l, y + 12, pitch - 40, 32, 24, "@muted", "center", colW - 20, hx[0] + 5).w, { in: "pan", after: at }));
    w.push(move(lines(`cp-r${i}`, r.right, l, y + 12, pitch - 40, 32, 24, "@text", "center", colW - 20, hx[1] + 5, { fontWeight: 700 }).w, { in: "pan", after: at }));
    if (r.tick) w.push(move(iconOf(`cp-k${i}`, "check", "@action", hx[1] + colW - 64, y + Math.round((pitch - 16) / 2) - 24, 48), { in: "pop", after: gap(at + 0.3) }));
  });
  if (f.footer) w.push(move(para("cp-f", f.footer, l.x, l.bottom - 100, l.w, 50, 32, "@text", "center", { fontWeight: 700 }), { in: "fade", after: 3.4 }));
  w.push(...footer("cp", l, c.business, 1, 1, false));
  return [{ title: "The comparison", background: "@bg", motion: { seconds: 7.5 }, widgets: w }, endPage(c, 2.5, "dissolve", { line: addr || c.end.line || undefined })];
}

/* ── The generator ───────────────────────────────────────────────────────── */

function dress(id: TldrId | InfoId, pages: TldrPage[], format: TldrFormat, business: string, suffix = ""): DesignDoc[] {
  const theme = { ...DEFAULT_THEME, preset: "classic" as const };
  const size: PageSize = { ...FORMAT_SIZE[format], unit: "px" };
  const slug = id.replace(/^ia-/, "") + suffix;
  const name = isInfoId(id) ? INFO_NAMES[id] : TLDR_NAMES[id];
  return pages.map((p, i) => {
    const pid = i === 0 ? slug : `${slug}-${i + 1}`;
    return {
      schema: "ia-design", version: 1, mode: "designhub", id: pid, title: i === 0 ? name : p.title, size, theme,
      ext: { motion: { ...p.motion } },
      sections: [{ id: `${pid}-canvas`, style: { base: { background: p.background } }, columns: [{ id: `${pid}-canvas-c1`, widgets: p.widgets.map((w) => ({ ...w, id: `${pid}-${w.id}` })) }] }],
    } as DesignDoc;
  }) as DesignDoc[];
  void business;
}

/**
 * One template laid out from its fields at a format: the pages (with their moves and lengths) and which page is
 * the still. Fields are cleaned first (word limits); null when what the template needs is missing. PURE.
 */
export function tldrDeck(id: TldrId | InfoId, raw: unknown, opts: TldrOptions): TldrDeck | null {
  if (isInfoId(id)) return infoDeck(id, raw, opts);
  const { fields } = cleanFields(id, raw);
  if (!fields) return null;
  const l = layOf(opts.format);
  const c: Ctx = { l, id, business: String(opts.business || "").trim().slice(0, 60), end: opts.end || {}, story: opts.format === "story", frames: opts.variant === "story" && opts.format === "story" };
  let pages: TldrPage[];
  let still = 0;
  let slides: number[] = [];
  switch (id) {
    case "ia-tldr-stat": pages = statPages(c, fields as StatFields); still = 1; break;
    case "ia-tldr-carousel": pages = carouselPages(c, fields as CarouselFields); slides = pages.map((_, i) => i); break;
    case "ia-tldr-before-after": pages = beforeAfterPages(c, fields as BeforeAfterFields); break;
    case "ia-tldr-howto": {
      const f = fields as HowtoFields;
      pages = howtoPages(c, f);
      // The still shows every step: the steps page (feed), the first step screen on a story.
      still = c.story ? 1 : 1;
      break;
    }
    case "ia-tldr-quote": pages = quotePages(c, fields as QuoteFields); break;
    case "ia-tldr-compare": pages = comparePages(c, fields as CompareFields); break;
    case "ia-tldr-take": pages = takePages(c, fields as TakeFields); break;
  }
  const docs = dress(id, pages, opts.format, c.business);
  const seconds = Math.round(pages.reduce((a, p) => a + (p.motion.seconds || 3), 0) * 10) / 10;
  return { id, format: opts.format, pages: docs, still, slides, seconds };
}

/**
 * The infographic family (7 Dec 2026): one frame, a background picture or a real chart, one or two short sentences,
 * about 8 seconds. Null when the look's fields are missing (a chart with no number or no source is never drawn). PURE.
 */
function infoDeck(id: InfoId, raw: unknown, opts: TldrOptions): TldrDeck | null {
  const { fields } = cleanInfoFields(id, raw);
  if (!fields) return null;
  const business = String(opts.business || "").trim().slice(0, 60);
  const c: InfoCtx = { l: layOf(opts.format), business, widthOf: opts.widthOf || estimateWidth, logo: opts.logo !== false, logoAspect: typeof opts.logoAspect === "number" && opts.logoAspect > 0 ? opts.logoAspect : null };
  let pages: TldrPage[];
  let stillPage: TldrPage | null = null;
  switch (id) {
    case "ia-info-photo-swap": { const made = photoSwapPages(c, fields as PhotoSwapFields); pages = made.pages; stillPage = made.still; break; }
    case "ia-info-photo-marker": pages = photoMarkerPages(c, fields as PhotoMarkerFields); break;
    case "ia-info-chart-ring": pages = chartRingPages(c, fields as ChartRingFields); break;
    case "ia-info-chart-bars": pages = chartBarsPages(c, fields as ChartBarsFields); break;
    case "ia-info-design": pages = designPages(c, fields as DesignCardFields); break;
  }
  const docs = dress(id, pages, opts.format, business);
  const seconds = Math.round(pages.reduce((a, p) => a + (p.motion.seconds || 3), 0) * 10) / 10;
  return { id, format: opts.format, pages: docs, still: docs.length - 1, slides: [], seconds, ...(stillPage ? { stillDoc: dress(id, [stillPage], opts.format, business, "-still")[0] } : {}) };
}

/** Placeholder words for the infographic looks in Canvas Studio's picker (the owner types over them and chooses a picture). */
export const INFO_PLACEHOLDERS: Record<InfoId, unknown> = {
  "ia-info-photo-swap": { tag: "Your topic", first: "A short first sentence.", second: "Then the answer, just as short.", mark: "answer" },
  "ia-info-photo-marker": { tag: "Your topic", line: "One short line. One key word.", mark: "key" },
  "ia-info-chart-ring": { tag: "One number", value: "58", caption: "of what you counted, in a few words", headline: "What the number means.", mark: "means", source: "Where the number came from" },
  "ia-info-chart-bars": { tag: "A comparison", headline: "What the bars show", mark: "show", rows: [{ label: "The first thing", value: "58" }, { label: "The second thing", value: "42" }], suffix: "%", source: "Where the numbers came from" },
  "ia-info-design": { design: "editorial", tag: "Your topic", headline: "One clear headline with one key word.", mark: "key", points: ["First point", "Second point", "Third point"] },
};

const INFO_WHAT: Record<InfoId, { useCase: string; bestFor: string }> = {
  "ia-info-photo-swap": { useCase: "Your picture behind two short sentences: the first slides out and the second slides in. About 8 seconds, made to loop; save it as a video or a picture.", bestFor: "A claim and its answer. Choose your own picture under This design, Background." },
  "ia-info-photo-marker": { useCase: "Your picture behind one short line, with a marker that swipes under the key word. About 8 seconds, made to loop.", bestFor: "One thought people can read in a second." },
  "ia-info-chart-ring": { useCase: "A ring that fills while its number counts up, what it counts, one line under it, and where the number came from.", bestFor: "One true share out of 100, always with its source." },
  "ia-info-chart-bars": { useCase: "A headline over two to four bars that grow with their numbers, and where the numbers came from.", bestFor: "A real comparison, always with its source." },
  "ia-info-design": { useCase: "One idea in one of five whole designs: dark tech grid, light editorial, bold poster, full photo under a dark fade, or light numbered tiles. With your picture, your three points drawn as a diagram, or words only. About 8 seconds, made to loop.", bestFor: "One idea and the three things to know about it, in the look that fits the post." },
};

/** Canvas Studio's infographic looks: the same generator over placeholder words, 4:5, under the Infographics chip. */
export const INFO_TEMPLATES: IaTemplate[] = INFO_IDS.map((id) => ({
  id, name: INFO_NAMES[id], categories: ["Infographics", "Posts"],
  ...INFO_WHAT[id],
  site: (b: string): DesignSite => {
    const deck = tldrDeck(id, INFO_PLACEHOLDERS[id], { format: "portrait", business: b, end: {} })!;
    const theme = { ...DEFAULT_THEME, preset: "classic" as const };
    return { schema: "ia-design-site", version: 1, id: `design-${id}`, name: b || "Your Business", theme, header: [], footer: [], pages: deck.pages };
  },
}));

/* ── The templates in Canvas Studio's picker (placeholders the owner types over) ─────────────── */

export const PLACEHOLDERS: Record<TldrId, unknown> = {
  "ia-tldr-stat": { eyebrow: "One number", hook: "How many jobs did we finish?", value: "1,250", suffix: "", meaning: "jobs finished this year", compare: [{ label: "Last year", value: "980" }], source: "Our own job records, 2026" },
  "ia-tldr-carousel": {
    hook: "Five things to know about your topic", sub: "A quick read", url: "yourbusiness.com/blog",
    points: [{ headline: "The first point", line: "One short line that explains it." }, { headline: "The second point", line: "One short line that explains it." }, { headline: "The third point", line: "One short line that explains it." }],
    takeaway: "Your one takeaway, in one sentence.",
  },
  "ia-tldr-before-after": { eyebrow: "The change", title: "Before and after", before: ["The old way", "A slow step", "Paper and phone calls"], after: ["The new way", "One quick step", "All in one place"], result: "Less work, more time" },
  "ia-tldr-howto": { title: "How to do the thing", url: "yourbusiness.com/how-to", steps: [{ title: "Open the page", path: "Menu > Section > Page" }, { title: "Choose what you need", path: "Menu > Section > Page" }, { title: "Save it", path: "Menu > Section > Page" }] },
  "ia-tldr-quote": { words: "Type the owner's own words here, or a named public source's words.", source: { kind: "owner", name: "Your name", role: "Owner" } },
  "ia-tldr-compare": { layout: "compare", title: "The old way against the new way", columns: ["Old way", "New way"], rows: [{ name: "Time", left: "Hours", right: "Minutes", tick: true }, { name: "Cost", left: "A lot", right: "Less", tick: true }, { name: "Stress", left: "High", right: "Low", tick: true }], footer: "Your one line to finish" },
  "ia-tldr-take": { title: "The title of your blog post", owner: "Owner", date: "This week", pull: "One line from your own words, if you want it on the card.", url: "yourbusiness.com/blog" },
};

const WHAT: Record<TldrId, { useCase: string; bestFor: string }> = {
  "ia-tldr-stat": { useCase: "One number that counts up, what it means, a small bar to compare, and where it came from. A 10 second reel, or the number card as a picture.", bestFor: "A true number from your own records or a public source. Always with its source." },
  "ia-tldr-carousel": { useCase: "A cover, one point a slide, and a takeaway: a swipeable post that also plays as a reel. Type over the placeholders; save it as pictures, a PDF or an MP4.", bestFor: "A tip list, an insight, the short version of a blog post." },
  "ia-tldr-before-after": { useCase: "The old way, then a wipe to the new way, then the result. Put in your own words or two real photos.", bestFor: "A change you made: a step removed, a job made easier, a clean-up that shows." },
  "ia-tldr-howto": { useCase: "A short how-to: the steps join up along a line as they arrive, then where to watch the demo. A 10 to 14 second reel, a story, or all steps as a picture.", bestFor: "Showing how to do something in your business or your software." },
  "ia-tldr-quote": { useCase: "One sentence set big, with the sentence's own marker, who said it and where. Only the owner's own words, or a named public source.", bestFor: "A one-sentence insight you stand behind." },
  "ia-tldr-compare": { useCase: "A comparison table (two columns, up to five rows) or a checklist that ticks on one by one.", bestFor: "What is included, tips, the old way against the new way. Never names another company." },
  "ia-tldr-take": { useCase: "A card that promotes your latest Take: your name, the title, one line in your own words, your photo or initials, and where to read it.", bestFor: "The day a Take goes up on your blog." },
};

/** Canvas Studio's TLDR templates: each one is the real generator over placeholder words, story size (the reel), under the TLDR chip. */
export const TLDR_TEMPLATES: IaTemplate[] = TLDR_IDS.map((id) => ({
  id, name: TLDR_NAMES[id], categories: ["TLDR", "Stories"],
  ...WHAT[id],
  site: (b: string): DesignSite => {
    const deck = tldrDeck(id, PLACEHOLDERS[id], { format: "story", business: b, end: {} })!;
    const theme = { ...DEFAULT_THEME, preset: "classic" as const };
    return { schema: "ia-design-site", version: 1, id: `design-${id}`, name: b || "Your Business", theme, header: [], footer: [], pages: deck.pages };
  },
}));

/** Posts under the TLDR chip: the still (portrait 4:5) of each, one page, for a feed post. */
export const TLDR_POST_TEMPLATES: IaTemplate[] = TLDR_IDS.map((id) => ({
  id: `${id}-post`, name: `${TLDR_NAMES[id]} (post)`, categories: ["TLDR", "Posts"],
  ...WHAT[id],
  site: (b: string): DesignSite => {
    const deck = tldrDeck(id, PLACEHOLDERS[id], { format: "portrait", business: b, end: {} })!;
    const theme = { ...DEFAULT_THEME, preset: "classic" as const };
    // A carousel keeps every slide; the others keep the still page, so a post is one picture.
    const pages = deck.slides.length ? deck.pages : [deck.pages[deck.still]];
    return { schema: "ia-design-site", version: 1, id: `design-${id}-post`, name: b || "Your Business", theme, header: [], footer: [], pages };
  },
}));

export { cutWords };
