/**
 * design/samples/infographicPages.ts — the pages of the infographic family (Brandon 7 Dec 2026: "A simple
 * background picture with like 1-2 sentence that have like a fun design or that switch the sentences. I don't
 * need fancy slides... either a actual graph or a background picture."; approved mockup reviews/ia-infographics).
 *
 *   photo-swap    a background picture that drifts, two short sentences that swap, the logo
 *   photo-marker  a background picture that drifts, one line, a marker that swipes under its key word, the logo
 *   chart-ring    a ring that fills while its number counts up, what it counts, one line, the source, the logo
 *   chart-bars    a headline, two to four bars that grow with their numbers, the source, the logo
 *
 * One frame, about 8 seconds, made to loop. Laid out in hundredths of the page's width (the mockup's units), so
 * the same page draws at 4:5 (the feed), square and 9:16. Words are set a line at a time so one word can take the
 * brand's accent color or sit on a marker: `widthOf` is the browser's own measuring on the render server and in
 * the editor, an estimate elsewhere. Brand tokens only; the shade over a picture is a neutral dark.
 *
 * Pure: no DOM, no clock, no random.
 */
import type { CanvasMotion, WidgetNode } from "../schema";
import {
  INFO_SECONDS, fitSize, linesAt, logoOf, move, para, shape, valueOf,
  type ChartBarsFields, type ChartRingFields, type DesignCardFields, type Lay, type PhotoMarkerFields, type PhotoSwapFields, type TldrPage,
} from "./tldrParts";

/** How wide words are at a size and weight, in page px. */
export type WidthOf = (text: string, size: number, weight: number) => number;
/** The estimate the canvas compiler itself uses when it cannot measure (0.55 em a letter). */
export const estimateWidth: WidthOf = (t, size) => t.length * size * 0.55;

export interface InfoCtx { l: Lay; business: string; widthOf: WidthOf; logo: boolean; logoAspect: number | null }

/** The highlight (the marked word, the marker, the ring, the first bar): the brand's SECOND color, as the approved mockup. */
const ACCENT = "@secondary";
const SHADE = "8,22,30";
const WEIGHT = 800;

interface Word { text: string; marked: boolean; s: number }
interface Box { x: number; y: number; w: number; h: number; s: number }

const letters = (v: string) => v.toLowerCase().replace(/[^a-z0-9%$]+/g, " ").trim();

/** A sentence as words, the marked ones flagged (the first place the marked words stand, word for word). PURE. */
export function wordsOf(sentence: string, mark: string | undefined, s = 0): Word[] {
  const words = sentence.split(/\s+/).filter(Boolean);
  const want = mark ? letters(mark) : "";
  let from = -1, to = -1;
  if (want) {
    outer: for (let i = 0; i < words.length; i++) {
      for (let j = i + 1; j <= Math.min(words.length, i + 4); j++) {
        if (letters(words.slice(i, j).join(" ")) === want) { from = i; to = j; break outer; }
      }
    }
  }
  return words.map((text, i) => ({ text, marked: i >= from && i < to, s }));
}

const said = (ws: Word[]) => ws.map((w) => w.text).join(" ");

function wrap(words: Word[], size: number, maxW: number, widthOf: WidthOf): Word[][] {
  const out: Word[][] = [];
  let cur: Word[] = [];
  for (const w of words) {
    const next = [...cur, w];
    if (cur.length && widthOf(said(next), size, WEIGHT) > maxW) { out.push(cur); cur = [w]; } else cur = next;
  }
  if (cur.length) out.push(cur);
  return out;
}

/** The largest size at which the sentences (each starting its own line) take at most `maxLines` lines. PURE. */
export function fitLines(sentences: Word[][], maxW: number, maxLines: number, max: number, min: number, widthOf: WidthOf): { size: number; lines: Word[][] } {
  const at = (s: number) => sentences.flatMap((x) => wrap(x, s, maxW, widthOf));
  for (let s = Math.round(max); s >= min; s -= 4) {
    const lines = at(s);
    if (lines.length <= maxLines && lines.every((ln) => widthOf(said(ln), s, WEIGHT) <= maxW)) return { size: s, lines };
  }
  return { size: Math.round(min), lines: at(Math.round(min)) };
}

/**
 * Lines of words as heading widgets, one widget a run (plain words, or the marked words in their own color), each
 * exactly where it stands, and the box of every marked run (for the marker). PURE.
 */
export function textRuns(id: string, lines: Word[][], x0: number, y0: number, size: number, color: string, markColor: string | null, widthOf: WidthOf, anim: (s: number) => CanvasMotion | undefined, lh = 1.08, weight = WEIGHT, family?: string): { widgets: WidgetNode[]; marks: Box[]; h: number } {
  const widgets: WidgetNode[] = [];
  const marks: Box[] = [];
  const space = Math.max(size * 0.18, widthOf("a a", size, WEIGHT) - widthOf("aa", size, WEIGHT));
  lines.forEach((ln, i) => {
    const y = Math.round(y0 + i * size * lh);
    let x = x0;
    let k = 0;
    for (let a = 0; a < ln.length;) {
      let b = a + 1;
      while (b < ln.length && ln[b].marked === ln[a].marked) b++;
      const text = said(ln.slice(a, b));
      const w = widthOf(text, size, WEIGHT);
      const marked = ln[a].marked;
      const node: WidgetNode = {
        id: `${id}-l${i}r${k}`, type: "heading", content: { text }, options: { level: "h1" },
        style: { base: { fontSize: size, fontWeight: weight, color: marked && markColor ? markColor : color, align: "left", lineHeight: lh, ...(family ? { fontFamily: family } : {}) } },
        frame: { x: Math.round(x), y, w: Math.ceil(w + size), h: Math.ceil(size * 1.3) },
      };
      const m = anim(ln[a].s);
      widgets.push(m ? move(node, m) : node);
      if (marked) marks.push({ x: Math.round(x - size * 0.08), y: Math.round(y + size * 0.5), w: Math.ceil(w + size * 0.16), h: Math.round(size * 0.46), s: ln[a].s });
      x += w + space;
      a = b; k++;
    }
  });
  return { widgets, marks, h: Math.ceil(lines.length * size * lh) };
}

/* ── Page furniture ──────────────────────────────────────────────────────── */

const unit = (c: InfoCtx) => c.l.W / 100;
/** A story keeps clear of the app's own bars (top 14%, bottom 20%). */
const topOf = (c: InfoCtx) => (c.l.story ? Math.round(c.l.H * 0.14) : 0);
const bottomOf = (c: InfoCtx) => (c.l.story ? Math.round(c.l.H * 0.2) : 0);

/** The background picture (drifting when `drift` is given) under a shade that keeps white words readable. */
function photoLayer(c: InfoCtx, photo: string | undefined, drift: [number, number] | null): WidgetNode[] {
  const { W, H } = c.l;
  const out: WidgetNode[] = [];
  if (photo) out.push({ id: "bg", type: "image", content: { image: { src: photo, alt: "" } }, options: { fit: "cover" }, frame: { x: 0, y: 0, w: W, h: H, ...(drift ? { anim: { drift } } : {}) } });
  const topH = Math.round(H * 0.72);
  out.push({ id: "shade", type: "shape", content: {}, options: { kind: "rect", fillType: "linear", fill: `rgba(${SHADE},0.8)`, fill2: `rgba(${SHADE},0)`, fillAngle: 180 }, frame: { x: 0, y: 0, w: W, h: topH } });
  const by = Math.round(H * 0.76);
  out.push({ id: "shade-b", type: "shape", content: {}, options: { kind: "rect", fillType: "linear", fill: `rgba(${SHADE},0)`, fill2: `rgba(${SHADE},0.5)`, fillAngle: 180 }, frame: { x: 0, y: by, w: W, h: H - by } });
  return out;
}

/** The small capitals line at the top (the post's kind, the plan's own word for it) and its short bar. */
function tagOf(c: InfoCtx, text: string | undefined, color: string): WidgetNode[] {
  if (!text) return [];
  const u = unit(c), y = topOf(c) + Math.round(7 * u);
  return [
    para("tag", text, Math.round(7 * u), y, Math.round(86 * u), Math.round(4.6 * u), Math.round(3.2 * u), color, "left", { fontWeight: 600, textTransform: "uppercase", letterSpacing: Math.round(3.2 * u * 0.14) }),
    shape("tag-bar", ACCENT, Math.round(7 * u), y + Math.round(5.2 * u), Math.round(9 * u), Math.max(4, Math.round(0.9 * u)), "rect", Math.round(0.5 * u)),
  ];
}

/** The small logo, bottom left (all white over a picture); the business's name when it has no logo. */
function brandOf(c: InfoCtx, onPhoto: boolean): WidgetNode[] {
  const u = unit(c);
  const base = c.l.H - bottomOf(c) - Math.round(6 * u);
  if (c.logo) {
    // The box is the logo's own shape when it is known (a square mark stays small at the left edge; a wide wordmark
    // takes the width), so the logo never floats in the middle of a wider box.
    const maxW = Math.round((onPhoto ? 42 : 38) * u), maxH = Math.round(10 * u);
    const a = c.logoAspect && c.logoAspect > 0 ? c.logoAspect : null;
    const w = a ? Math.round(Math.min(maxW, maxH * a)) : maxW;
    const h = a ? Math.round(Math.min(maxH, w / a)) : maxH;
    const lg = logoOf("logo", Math.round(7 * u), base - h, w, h);
    return [{ ...lg, options: { anchor: "left" }, ...(onPhoto ? { ext: { oneColor: "#ffffff" } } : {}) }];
  }
  if (!c.business) return [];
  return [para("brand", c.business, Math.round(7 * u), base - Math.round(4.4 * u), Math.round(86 * u), Math.round(4.6 * u), Math.round(3.2 * u), onPhoto ? "@white" : "@action", "left", { fontWeight: 800, textTransform: "uppercase", letterSpacing: 3 })];
}

const textTop = (c: InfoCtx, tag: string | undefined) => topOf(c) + Math.round((tag ? 20 : 11) * unit(c));

/* ── 1: a picture, two sentences that swap ───────────────────────────────── */

export function photoSwapPages(c: InfoCtx, f: PhotoSwapFields): { pages: TldrPage[]; still: TldrPage } {
  const u = unit(c), x = Math.round(7 * u), w = Math.round(86 * u), y = textTop(c, f.tag);
  const half = INFO_SECONDS / 2;
  const a = fitLines([wordsOf(f.first, undefined)], w, 4, 9.6 * u, 6 * u, c.widthOf);
  const b = fitLines([wordsOf(f.second, f.mark)], w, 4, 9.6 * u, 6 * u, c.widthOf);
  const ra = textRuns("a", a.lines, x, y, a.size, "@white", null, c.widthOf, () => ({ in: "rise", after: 0.3, out: "fade" }));
  const rb = textRuns("b", b.lines, x, y, b.size, "@white", ACCENT, c.widthOf, () => ({ in: "rise", after: 0.45, out: "fade", speed: "fast" }));
  const pages: TldrPage[] = [
    { title: "The first sentence", background: "@action", motion: { seconds: half }, widgets: [...photoLayer(c, f.photo, [1.04, 1.08]), ...tagOf(c, f.tag, "@white"), ...ra.widgets, ...brandOf(c, true)] },
    { title: "The second sentence", background: "@action", motion: { seconds: half, move: "dissolve" }, widgets: [...photoLayer(c, f.photo, [1.08, 1.12]), ...tagOf(c, f.tag, "@white"), ...rb.widgets, ...brandOf(c, true)] },
  ];
  // The still picture: both sentences, the first smaller over the second.
  const sa = fitLines([wordsOf(f.first, undefined)], w, 3, 6.4 * u, 4.4 * u, c.widthOf);
  const s1 = textRuns("a", sa.lines, x, y, sa.size, "@white", null, c.widthOf, () => undefined, 1.12);
  const sb = fitLines([wordsOf(f.second, f.mark)], w, 4, 9.6 * u, 6 * u, c.widthOf);
  const s2 = textRuns("b", sb.lines, x, y + s1.h + Math.round(3 * u), sb.size, "@white", ACCENT, c.widthOf, () => undefined);
  const still: TldrPage = { title: "The picture", background: "@action", motion: { seconds: INFO_SECONDS }, widgets: [...photoLayer(c, f.photo, null), ...tagOf(c, f.tag, "@white"), ...s1.widgets, ...s2.widgets, ...brandOf(c, true)] };
  return { pages, still };
}

/* ── 2: a picture, one line, a marker under its key word ─────────────────── */

export function photoMarkerPages(c: InfoCtx, f: PhotoMarkerFields): TldrPage[] {
  const u = unit(c), x = Math.round(7 * u), w = Math.round(86 * u), y = textTop(c, f.tag);
  // Each sentence starts its own line (two at most; anything more stays with the second).
  const parts = f.line.split(/(?<=[.!?])\s+/).filter(Boolean);
  const two = parts.length > 1 ? [parts[0], parts.slice(1).join(" ")] : parts;
  // The marked words; with none named, the line's last word.
  const mark = f.mark || f.line.split(/\s+/).filter(Boolean).pop() || "";
  let found = false;
  const sentences = two.map((s, i) => { const ws = wordsOf(s, found ? undefined : mark, i); if (ws.some((x) => x.marked)) found = true; return ws; });
  if (!found && sentences.length) { const last = sentences[sentences.length - 1]; if (last.length) last[last.length - 1].marked = true; }
  const fit = fitLines(sentences, w, 4, 9.6 * u, 6 * u, c.widthOf);
  const second = sentences.length > 1;
  const runs = textRuns("t", fit.lines, x, y, fit.size, "@white", null, c.widthOf, (s) => ({ in: "fade", after: s === 0 ? 0.3 : 1.7, out: "fade" }));
  const markers = runs.marks.map((m, i) => move(shape(`mk${i}`, ACCENT, m.x, m.y, m.w, m.h, "rect", Math.round(fit.size * 0.1)), { in: "wipe", speed: "slow", after: second ? 2.7 + i * 0.2 : 1.5 + i * 0.2, out: "fade" }));
  return [{ title: "The line", background: "@action", motion: { seconds: INFO_SECONDS }, widgets: [...photoLayer(c, f.photo, [1.04, 1.12]), ...tagOf(c, f.tag, "@white"), ...markers, ...runs.widgets, ...brandOf(c, true)] }];
}

/* ── Charts on the brand's paper ─────────────────────────────────────────── */

function sourceOf(c: InfoCtx, source: string): { w: WidgetNode; y: number } {
  const u = unit(c), size = Math.round(2.7 * u), w = Math.round(86 * u);
  const text = `Source: ${source}`;
  const h = Math.ceil(linesAt(text, w, size) * size * 1.3) + 6;
  const y = c.l.H - bottomOf(c) - Math.round(18.5 * u) - h;
  return { w: move(para("src", text, Math.round(7 * u), y, w, h, size, "@muted", "left", { lineHeight: 1.3 }), { in: "fade", after: 2.6 }), y };
}

/* ── 3: a ring that fills, its number counting up ────────────────────────── */

export function chartRingPages(c: InfoCtx, f: ChartRingFields): TldrPage[] {
  const u = unit(c), t = topOf(c);
  const n = Math.max(0, Math.min(100, valueOf(f.value)));
  const shown = `${f.value}%`;
  const ring = Math.round(52 * u), rx = Math.round(7 * u), ry = t + Math.round(22 * u);
  const nx = Math.round(63 * u), nw = Math.round(32 * u);
  const numSize = Math.min(Math.round(15 * u), Math.floor(nw / (shown.length * 0.62)));
  const capY = ry + Math.round(8 * u) + Math.round(numSize * 1.2);
  const capH = ry + ring - capY;
  const capSize = fitSize(f.caption, nw, capH, Math.round(4.1 * u), Math.round(2.8 * u), 1.25);
  const src = sourceOf(c, f.source);
  const hy = ry + ring + Math.round(8 * u);
  const widgets: WidgetNode[] = [
    ...tagOf(c, f.tag, "@action"),
    move({ id: "ring", type: "chart", content: { rows: [{ label: "", value: String(n), color: ACCENT }] }, options: { kind: "progress", bare: true }, frame: { x: rx, y: ry, w: ring, h: ring } }, { in: "grow", speed: "slow", after: 0.5 }),
    move({ id: "num", type: "heading", content: { text: shown }, options: { level: "h1" }, style: { base: { fontSize: numSize, fontWeight: WEIGHT, color: ACCENT, align: "left", lineHeight: 1 } }, frame: { x: nx, y: ry + Math.round(8 * u), w: nw + Math.round(4 * u), h: Math.round(numSize * 1.2) } }, { in: "count", speed: "slow", after: 0.5 }),
    move(para("cap", f.caption, nx, capY, nw, capH, capSize, "@action", "left", { fontWeight: 600 }), { in: "fade", after: 1.2 }),
  ];
  if (f.headline) {
    const fit = fitLines([wordsOf(f.headline, f.mark)], Math.round(86 * u), 2, 8.4 * u, 5.2 * u, c.widthOf);
    widgets.push(...textRuns("hl", fit.lines, rx, Math.min(hy, src.y - Math.ceil(fit.lines.length * fit.size * 1.12) - Math.round(2 * u)), fit.size, "@action", ACCENT, c.widthOf, () => ({ in: "fade", after: 2.2 }), 1.12).widgets);
  }
  widgets.push(src.w, ...brandOf(c, false));
  return [{ title: "The number", background: "@bg", motion: { seconds: INFO_SECONDS }, widgets }];
}

/* ── 4: bars that grow ───────────────────────────────────────────────────── */

export function chartBarsPages(c: InfoCtx, f: ChartBarsFields): TldrPage[] {
  const u = unit(c), t = topOf(c), x = Math.round(7 * u), w = Math.round(86 * u);
  const n = f.rows.length;
  const [fontU, trackU, gapU] = n <= 2 ? [4.8, 12, 6] : n === 3 ? [4.2, 8, 4] : [3.6, 5.5, 3];
  const nums = f.rows.map((r) => valueOf(r.value));
  const max = Math.max(...nums, 1);
  // A share out of 100 is drawn as that share of the track; anything else against the largest bar.
  const pct = f.suffix === "%" && nums.every((v) => v <= 100);
  const fit = fitLines([wordsOf(f.headline, f.mark)], w, 2, 10 * u, 5.6 * u, c.widthOf);
  const head = textRuns("hl", fit.lines, x, textTop(c, f.tag), fit.size, "@action", ACCENT, c.widthOf, () => ({ in: "fade", after: 0.3 }), 1.1);
  const widgets: WidgetNode[] = [...tagOf(c, f.tag, "@action"), ...head.widgets];
  const font = Math.round(fontU * u), track = Math.round(trackU * u);
  let y = Math.max(t + Math.round((n <= 2 ? 47 : 44) * u), textTop(c, f.tag) + head.h + Math.round(4 * u));
  f.rows.forEach((r, i) => {
    const at = Math.round((0.7 + i * 0.3) * 10) / 10;
    const share = Math.max(0.02, Math.min(1, pct ? nums[i] / 100 : nums[i] / max));
    widgets.push(move(para(`b${i}-l`, r.label, x, y, Math.round(w * 0.74), Math.round(font * 1.25), font, "@action", "left", { fontWeight: 600, lineHeight: 1.1 }), { in: "fade", after: at - 0.2 }));
    widgets.push(move(para(`b${i}-v`, `${f.prefix || ""}${r.value}${f.suffix || ""}`, x + Math.round(w * 0.7), y, w - Math.round(w * 0.7), Math.round(font * 1.25), font, "@action", "right", { fontWeight: 700, lineHeight: 1.1 }), { in: "count", speed: "slow", after: at }));
    const ty = y + Math.round(font * 1.15) + Math.round(2.4 * u * (trackU / 12));
    widgets.push(shape(`b${i}-t`, "@border", x, ty, w, track, "rect", Math.round(2 * u)));
    widgets.push(move(shape(`b${i}-f`, i === 0 ? ACCENT : "@action", x, ty, Math.round(w * share), track, "rect", Math.round(2 * u)), { in: "wipe", speed: "slow", after: at }));
    y = ty + track + Math.round(gapU * u);
  });
  widgets.push(sourceOf(c, f.source).w, ...brandOf(c, false));
  return [{ title: "The bars", background: "@bg", motion: { seconds: INFO_SECONDS }, widgets }];
}

/* ── 5: a framed picture, a headline, three points as a small diagram (10 Dec 2026) ──────────────────────── */
/*
 * Brandon, 10 Dec 2026: "for the visual pieces we want sleek modern designs, infographic style": a clean designed
 * frame, a clear headline, one strong visual idea, diagram elements where they fit, generous white space; never a
 * full-bleed photo with words on it. The picture sits inset in a rounded frame on the brand's paper, with white space
 * on every side; its points are joined by a line as numbered stops. With no picture it is the headline and a larger
 * diagram on the brand colour.
 */
/* ── ia-info-design: five whole designs, and the plain frame the picture types are compared in ──────────────────
 *
 * IDA voice phase 2 (10 Dec 2026). Brandon on drawn looks: "They look very cheap and clip arty"; then "for the visual
 * pieces we want sleek modern designs, infographic style"; then, after IA's own visual round: "The styles didn't
 * really change between the 5 slides ... I don't really want to get pigeon holed into a style". So each design here
 * is a different layout family, light or dark, colour use and mood, never one frame with a different picture:
 *
 *   tech       DARK: a fine grid, one sharp accent, numbered rows and a framed picture; technical and calm
 *   editorial  LIGHT: warm paper, a thin rule, quiet type, the picture square-cornered with a caption; airy
 *   poster     BRAND COLOUR edge to edge: huge type, a big circle (the picture cut round, or plain); loud
 *   overlay    the PICTURE edge to edge under a dark fade, words and chips at the foot; cinematic
 *   stats      LIGHT: a header, the picture as a wide tile, the points as numbered tiles; organised
 *
 * `visual` is the picture type's part: "photo" (a picture), "diagram" (the points drawn as numbered stops) or "type"
 * (words only, set larger). The editorial design is the plain frame the picture types are compared in. Brand tokens
 * for the brand's colours; the dark and paper grounds are neutral literals.
 */

const DARK = "#0B1220";
const PAPER = "#FAF8F4";
const INK = "#16181D";
const QUIET = "#5B6170";

type Visual = "photo" | "diagram" | "type";
const visualOf = (f: DesignCardFields): Visual => (f.visual === "type" ? "type" : f.visual === "diagram" ? "diagram" : f.photo ? "photo" : "diagram");

function pic(id: string, src: string, x: number, y: number, w: number, h: number, radius: number, anim: CanvasMotion): WidgetNode {
  return move({ id, type: "image", content: { image: { src, alt: "" } }, options: { fit: "cover" }, style: { base: { radius } }, frame: { x, y, w, h, anim: { drift: [1.0, 1.05] } } }, anim);
}

/** Numbered rows down the page with a thin rule between them (the dark design's list). */
function numberedRows(id: string, pts: string[], x: number, y: number, w: number, room: number, u: number, c: { num: string; label: string; rule: string }, after = 1.0): WidgetNode[] {
  const out: WidgetNode[] = [];
  const size = Math.round(Math.min(4.4 * u, room * 0.34));
  pts.forEach((t, i) => {
    const ry = y + i * room;
    out.push(move(shape(`${id}${i}r`, c.rule, x, ry, w, 2), { in: "wipe", after: after + i * 0.3 }));
    out.push(move(para(`${id}${i}n`, String(i + 1).padStart(2, "0"), x, ry + Math.round((room - size * 1.3) / 2), Math.round(12 * u), Math.round(size * 1.4), size, c.num, "left", { fontWeight: 800, letterSpacing: 2 }), { in: "fade", after: after + 0.1 + i * 0.3 }));
    out.push(move(para(`${id}${i}t`, t, x + Math.round(14 * u), ry + Math.round((room - size * 1.3) / 2), w - Math.round(14 * u), Math.round(size * 1.4), size, c.label, "left", { fontWeight: 600 }), { in: "fade", after: after + 0.2 + i * 0.3 }));
  });
  return out;
}

function techPage(c: InfoCtx, f: DesignCardFields, v: Visual): TldrPage {
  const u = unit(c), { W, H } = c.l, x = Math.round(7 * u), w = Math.round(86 * u);
  const widgets: WidgetNode[] = [
    { id: "grid", type: "shape", content: {}, options: { kind: "rect", fill: DARK, pattern: "grid", patternColor: "#ffffff12", patternSize: Math.round(6 * u) }, frame: { x: 0, y: 0, w: W, h: H } },
    // One sharp accent: a short bar down the left edge beside the headline.
    move(shape("edge", "@secondary", 0, topOf(c) + Math.round(16 * u), Math.round(1.4 * u), Math.round(16 * u)), { in: "wipe", dir: "down", after: 0.2 }),
  ];
  const top = topOf(c) + Math.round(7 * u);
  if (f.tag) widgets.push(move(para("tag", `[ ${f.tag} ]`, x, top, w, Math.round(4.6 * u), Math.round(3 * u), "@secondary", "left", { fontWeight: 700, textTransform: "uppercase", letterSpacing: Math.round(0.5 * u) }), { in: "fade", after: 0.1 }));
  const y0 = top + Math.round(9 * u);
  const fit = fitLines([wordsOf(f.headline, f.mark)], w, v === "type" ? 5 : 3, (v === "type" ? 10 : 7.4) * u, 5 * u, c.widthOf);
  const head = textRuns("hl", fit.lines, x, y0, fit.size, "#FFFFFF", "@secondary", c.widthOf, () => ({ in: "rise", after: 0.3 }), 1.08);
  widgets.push(...head.widgets);
  let y = y0 + head.h + Math.round(6 * u);
  const bottom = H - bottomOf(c) - Math.round(15 * u);
  const pts = f.points.slice(0, 3);
  if (v === "photo" && f.photo) {
    const ph = Math.max(Math.round(26 * u), Math.min(Math.round(44 * u), bottom - y - Math.round(30 * u)));
    widgets.push(move({ id: "frame", type: "shape", content: {}, options: { kind: "rect", fill: "rgba(255,255,255,0)", stroke: "@secondary", strokeWidth: 3, radius: Math.round(1.2 * u) }, frame: { x: x - 8, y: y - 8, w: w + 16, h: ph + 16 } }, { in: "fade", after: 0.5 }));
    widgets.push(pic("pic", f.photo, x, y, w, ph, Math.round(0.8 * u), { in: "fade", after: 0.6 }));
    widgets.push(move(para("fig", "FIG. 01", x + Math.round(2 * u), y + Math.round(2 * u), Math.round(20 * u), Math.round(4 * u), Math.round(2.4 * u), "#FFFFFF", "left", { fontWeight: 700, letterSpacing: 3 }), { in: "fade", after: 0.9 }));
    y += ph + Math.round(5 * u);
    const room = Math.max(Math.round(7 * u), Math.min(Math.round(9 * u), Math.floor((bottom - y) / Math.max(1, pts.length))));
    widgets.push(...numberedRows("pt", pts, x, y, w, room, u, { num: "@secondary", label: "#E6EAF2", rule: "#ffffff22" }));
  } else {
    if (v === "type") {
      widgets.push(move(head0("big", "01", Math.round(46 * u), bottom - Math.round(30 * u), Math.round(47 * u), Math.round(32 * u), Math.round(30 * u), "#ffffff14"), { in: "fade", after: 0.2 }));
    } else {
      const room = Math.max(Math.round(9 * u), Math.min(Math.round(15 * u), Math.floor((bottom - y) / Math.max(1, pts.length))));
      widgets.push(...numberedRows("pt", pts, x, y, w, room, u, { num: "@secondary", label: "#FFFFFF", rule: "#ffffff22" }));
    }
  }
  widgets.push(...brandOf(c, true));
  return { title: "Dark tech grid", background: DARK, motion: { seconds: INFO_SECONDS }, widgets };
}

const head0 = (id: string, text: string, x: number, y: number, w: number, h: number, size: number, color: string, align: "left" | "center" | "right" = "right"): WidgetNode =>
  ({ id, type: "heading", content: { text }, options: { level: "h1" }, style: { base: { fontSize: size, fontWeight: 800, color, align, lineHeight: 1 } }, frame: { x, y, w, h } });

function editorialPage(c: InfoCtx, f: DesignCardFields, v: Visual): TldrPage {
  const u = unit(c), { H } = c.l, x = Math.round(8 * u), w = Math.round(84 * u);
  const widgets: WidgetNode[] = [];
  const top = topOf(c) + Math.round(7 * u);
  widgets.push(move(shape("rule", INK, x, top, w, 3), { in: "wipe", after: 0.1 }));
  if (f.tag) widgets.push(move(para("tag", f.tag, x, top + Math.round(2.4 * u), w, Math.round(4.4 * u), Math.round(2.8 * u), QUIET, "left", { fontWeight: 600, textTransform: "uppercase", letterSpacing: Math.round(0.45 * u) }), { in: "fade", after: 0.2 }));
  const y0 = top + Math.round(11 * u);
  const bottom = H - bottomOf(c) - Math.round(15 * u);
  const pts = f.points.slice(0, 3);
  const colsH = Math.round(14 * u);
  // Words only: the headline IS the picture, set large in the slot the picture would take.
  const fit = v === "type"
    ? fitLines([wordsOf(f.headline, f.mark)], w, 6, 12.5 * u, 6 * u, c.widthOf)
    : fitLines([wordsOf(f.headline, f.mark)], w, 3, 6.6 * u, 4.6 * u, c.widthOf);
  const head = textRuns("hl", fit.lines, x, y0, fit.size, INK, "@action", c.widthOf, () => ({ in: "rise", after: 0.3 }), 1.12, 600, "heading");
  widgets.push(...head.widgets);
  let y = y0 + head.h + Math.round(6 * u);
  // The slot every picture type fills the same way, so the five compare fairly.
  const slotH = Math.max(Math.round(26 * u), Math.min(Math.round(52 * u), bottom - y - colsH - Math.round(4 * u)));
  if (v === "photo" && f.photo) {
    widgets.push(pic("pic", f.photo, x, y, w, slotH, 0, { in: "fade", after: 0.6 }));
    y += slotH + Math.round(5 * u);
  } else if (v === "diagram") {
    // The points drawn in the slot: a quiet panel, three numbered stops down it joined by a line.
    widgets.push(move(shape("panel", "#EFEBE3", x, y, w, slotH), { in: "fade", after: 0.4 }));
    const n = Math.max(1, pts.length), room = Math.floor((slotH - Math.round(8 * u)) / n), dot = Math.round(Math.min(11 * u, room * 0.62)), size = Math.round(4.4 * u);
    const lx = x + Math.round(8 * u);
    widgets.push(move(shape("dline", "#16181D33", lx + Math.round(dot / 2) - 2, y + Math.round(4 * u) + Math.round(room / 2), 4, room * (n - 1), "rect", 2), { in: "wipe", dir: "down", speed: "slow", after: 0.8 }));
    pts.forEach((t, i) => {
      const py = y + Math.round(4 * u) + i * room + Math.round((room - dot) / 2);
      widgets.push(move(shape(`d${i}`, i === 0 ? "@action" : INK, lx, py, dot, dot, "ellipse"), { in: "pop", after: 1.0 + i * 0.35 }));
      widgets.push(move(para(`d${i}n`, String(i + 1), lx, py + Math.round(dot * 0.2), dot, dot, Math.round(dot * 0.5), "#FFFFFF", "center", { fontWeight: 800 }), { in: "pop", after: 1.0 + i * 0.35 }));
      widgets.push(move(para(`d${i}t`, t, lx + dot + Math.round(5 * u), py + Math.round((dot - size * 1.25) / 2), w - dot - Math.round(21 * u), Math.round(size * 1.4), size, INK, "left", { fontWeight: 600 }), { in: "fade", after: 1.2 + i * 0.35 }));
    });
    widgets.push(...brandOf(c, false));
    return { title: "Light editorial", background: PAPER, motion: { seconds: INFO_SECONDS }, widgets };
  } else {
    widgets.push(move(shape("acc", "@action", x, y, Math.round(14 * u), Math.max(4, Math.round(0.8 * u))), { in: "wipe", after: 0.9 }));
    y = Math.max(y + Math.round(6 * u), bottom - colsH);
  }
  // The points in three quiet columns, a hairline between them.
  const n = pts.length, cw = Math.floor(w / Math.max(1, n));
  pts.forEach((t, i) => {
    const cx = x + i * cw;
    if (i) widgets.push(move(shape(`pt${i}v`, "#16181D33", cx - Math.round(1.5 * u), y, 2, Math.round(10 * u)), { in: "fade", after: 1.1 + i * 0.2 }));
    widgets.push(move(para(`pt${i}n`, String(i + 1).padStart(2, "0"), cx, y, cw - Math.round(3 * u), Math.round(3.6 * u), Math.round(2.6 * u), "@action", "left", { fontWeight: 700, letterSpacing: 2 }), { in: "fade", after: 1.2 + i * 0.3 }));
    widgets.push(move(para(`pt${i}t`, t, cx, y + Math.round(4 * u), cw - Math.round(4 * u), Math.round(9 * u), Math.round(3.2 * u), INK, "left", { lineHeight: 1.25 }), { in: "fade", after: 1.3 + i * 0.3 }));
  });
  widgets.push(...brandOf(c, false));
  return { title: "Light editorial", background: PAPER, motion: { seconds: INFO_SECONDS }, widgets };
}

function posterPage(c: InfoCtx, f: DesignCardFields, v: Visual): TldrPage {
  const u = unit(c), { W, H } = c.l, x = Math.round(7 * u), w = Math.round(86 * u);
  const widgets: WidgetNode[] = [];
  const square = H <= W;
  const d = Math.round((square ? 50 : 64) * u);
  const cx = W - Math.round(d * 0.78), cy = topOf(c) - Math.round(d * 0.12);
  widgets.push(move(shape("disc", "@secondary", cx - 14, cy - 14, d + 28, d + 28, "ellipse"), { in: "pop", after: 0.1 }));
  if (v === "photo" && f.photo) widgets.push(move({ id: "pic", type: "image", content: { image: { src: f.photo, alt: "" } }, options: { fit: "cover" }, style: { base: { radius: d } }, frame: { x: cx, y: cy, w: d, h: d, anim: { drift: [1.0, 1.06] } } }, { in: "fade", after: 0.4 }));
  else if (v === "diagram") widgets.push(move(head0("num", String(f.points.length), cx, cy + Math.round(d * 0.22), d, Math.round(d * 0.6), Math.round(d * 0.55), "@action", "center"), { in: "pop", after: 0.4 }));
  if (f.tag) widgets.push(move(para("tag", f.tag, x, topOf(c) + Math.round(7 * u), Math.round(50 * u), Math.round(5 * u), Math.round(3.2 * u), "@white", "left", { fontWeight: 800, textTransform: "uppercase", letterSpacing: Math.round(0.5 * u) }), { in: "fade", after: 0.2 }));
  const bottom = H - bottomOf(c) - Math.round(15 * u);
  const pts = f.points.slice(0, 3);
  // One point a line under the bar, the room for all of them kept (click test 10 Dec 2026: three points on one line
  // wrapped to two and ran into the business name).
  const rowH = Math.round(4.6 * u);
  const ptsH = Math.round(6 * u) + pts.length * rowH;
  // The headline takes the room between the picture and the points: the largest size whose lines fit it.
  const room = bottom - ptsH - Math.round(3 * u) - (cy + d + Math.round(3 * u));
  let fit = fitLines([wordsOf(f.headline, f.mark)], w, 5, (square ? 9.5 : 12) * u, 6.5 * u, c.widthOf);
  for (let top = (square ? 9.5 : 12) * u; fit.lines.length * fit.size > room && top > 4.5 * u; top -= 0.5 * u) {
    fit = fitLines([wordsOf(f.headline, f.mark)], w, 5, top, Math.min(top, 4.5 * u), c.widthOf);
  }
  const hh = Math.ceil(fit.lines.length * fit.size * 1.0);
  const y0 = Math.max(cy + d + Math.round(3 * u), bottom - ptsH - hh - Math.round(3 * u));
  const head = textRuns("hl", fit.lines, x, y0, fit.size, "@white", "@secondary", c.widthOf, () => ({ in: "rise", after: 0.5 }), 1.0, 900);
  widgets.push(...head.widgets);
  const py = y0 + head.h + Math.round(3 * u);
  widgets.push(move(shape("bar", "@secondary", x, py, Math.round(16 * u), Math.max(6, Math.round(1.1 * u))), { in: "wipe", after: 1.0 }));
  pts.forEach((t, k) => widgets.push(move(para(`pt${k}`, t, x, py + Math.round(4 * u) + k * rowH, w, rowH, Math.round(3.2 * u), "@white", "left", { fontWeight: 700, textTransform: "uppercase", letterSpacing: Math.round(0.25 * u) }), { in: "fade", after: 1.2 + k * 0.15 })));
  widgets.push(...brandOf(c, true));
  return { title: "Bold poster", background: "@action", motion: { seconds: INFO_SECONDS }, widgets };
}

function overlayPage(c: InfoCtx, f: DesignCardFields, v: Visual): TldrPage {
  const u = unit(c), { W, H } = c.l, x = Math.round(7 * u), w = Math.round(86 * u);
  const widgets: WidgetNode[] = [];
  if (v === "photo" && f.photo) {
    widgets.push({ id: "bg", type: "image", content: { image: { src: f.photo, alt: "" } }, options: { fit: "cover" }, frame: { x: 0, y: 0, w: W, h: H, anim: { drift: [1.0, 1.08] } } });
  } else {
    widgets.push({ id: "bg", type: "shape", content: {}, options: { kind: "rect", fillType: "linear", fill: "@action", fill2: DARK, fillAngle: 160 }, frame: { x: 0, y: 0, w: W, h: H } });
  }
  const fadeY = Math.round(H * 0.3);
  widgets.push({ id: "fade", type: "shape", content: {}, options: { kind: "rect", fillType: "linear", fill: `rgba(${SHADE},0)`, fill2: `rgba(${SHADE},0.9)`, fillAngle: 180 }, frame: { x: 0, y: fadeY, w: W, h: H - fadeY } });
  if (f.tag) {
    const tw = Math.round(Math.min(60 * u, c.widthOf(f.tag.toUpperCase(), Math.round(2.8 * u), 700) + 8 * u));
    // A dark pill, so the tag reads on a bright sky as well as a dark scene (click test 10 Dec 2026: white on white).
    widgets.push(move(shape("pill", `rgba(${SHADE},0.62)`, x, topOf(c) + Math.round(7 * u), tw, Math.round(6.4 * u), "rect", Math.round(3.2 * u)), { in: "pop", after: 0.2 }));
    widgets.push(move(para("tag", f.tag, x, topOf(c) + Math.round(8.4 * u), tw, Math.round(4.2 * u), Math.round(2.8 * u), "#FFFFFF", "center", { fontWeight: 700, textTransform: "uppercase", letterSpacing: Math.round(0.35 * u) }), { in: "pop", after: 0.2 }));
  }
  if (v === "diagram") widgets.push(move(head0("big", String(f.points.length).padStart(2, "0"), Math.round(40 * u), topOf(c) + Math.round(14 * u), Math.round(54 * u), Math.round(40 * u), Math.round(36 * u), "#ffffff22"), { in: "fade", after: 0.2 }));
  const bottom = H - bottomOf(c) - Math.round(15 * u);
  const pts = f.points.slice(0, 3);
  const chipH = Math.round(6.4 * u);
  const fit = fitLines([wordsOf(f.headline, f.mark)], w, 4, (v === "type" ? 10 : 8.4) * u, 5.4 * u, c.widthOf);
  const hh = Math.ceil(fit.lines.length * fit.size * 1.06);
  // The chips flow in rows: one that does not fit what is left of a row starts the next, never squeezed (click test
  // 10 Dec 2026: a third chip wrapped to three lines past the card's edge).
  const size = Math.round(2.7 * u), gap = Math.round(2 * u);
  const placed: { t: string; x: number; row: number; w: number }[] = [];
  let cx = x, row = 0;
  pts.forEach((t) => {
    const cw = Math.round(Math.min(w, c.widthOf(t, size, 600) + 6 * u));
    if (cx > x && cx + cw > x + w) { row += 1; cx = x; }
    placed.push({ t, x: cx, row, w: cw });
    cx += cw + gap;
  });
  const rows = row + 1;
  const chipsY = bottom - rows * chipH - (rows - 1) * gap;
  const y0 = chipsY - Math.round(4 * u) - hh;
  const head = textRuns("hl", fit.lines, x, y0, fit.size, "#FFFFFF", "@secondary", c.widthOf, () => ({ in: "rise", after: 0.4 }), 1.06);
  widgets.push(...head.widgets);
  placed.forEach((p, i) => {
    const y = chipsY + p.row * (chipH + gap);
    widgets.push(move(shape(`c${i}`, "rgba(255,255,255,0.16)", p.x, y, p.w, chipH, "rect", Math.round(chipH / 2)), { in: "pop", after: 1.0 + i * 0.25 }));
    widgets.push(move(para(`c${i}t`, p.t, p.x, y + Math.round((chipH - size * 1.3) / 2), p.w, Math.round(size * 1.4), size, "#FFFFFF", "center", { fontWeight: 600 }), { in: "pop", after: 1.0 + i * 0.25 }));
  });
  widgets.push(...brandOf(c, true));
  return { title: "Full photo, overlay", background: DARK, motion: { seconds: INFO_SECONDS }, widgets };
}

function statsPage(c: InfoCtx, f: DesignCardFields, v: Visual): TldrPage {
  const u = unit(c), { H } = c.l, x = Math.round(7 * u), w = Math.round(86 * u);
  const widgets: WidgetNode[] = [];
  const top = topOf(c) + Math.round(7 * u);
  if (f.tag) {
    widgets.push(move(shape("dot", "@action", x, top + Math.round(0.9 * u), Math.round(2.4 * u), Math.round(2.4 * u), "ellipse"), { in: "pop", after: 0.1 }));
    widgets.push(move(para("tag", f.tag, x + Math.round(4 * u), top, w, Math.round(4.4 * u), Math.round(2.8 * u), QUIET, "left", { fontWeight: 700, textTransform: "uppercase", letterSpacing: Math.round(0.35 * u) }), { in: "fade", after: 0.1 }));
  }
  const y0 = top + Math.round(7 * u);
  const fit = fitLines([wordsOf(f.headline, f.mark)], w, v === "type" ? 4 : 3, (v === "type" ? 8.4 : 6.4) * u, 4.6 * u, c.widthOf);
  const head = textRuns("hl", fit.lines, x, y0, fit.size, INK, "@action", c.widthOf, () => ({ in: "rise", after: 0.3 }), 1.1);
  widgets.push(...head.widgets);
  let y = y0 + head.h + Math.round(5 * u);
  const bottom = H - bottomOf(c) - Math.round(15 * u);
  const pts = f.points.slice(0, 3);
  const n = Math.max(1, pts.length), gap = Math.round(3 * u), tw = Math.floor((w - gap * (n - 1)) / n);
  // With a picture the tiles sit under it; without one they take the room (and the numbers grow with them).
  const tileH = v === "photo" && f.photo ? Math.round(24 * u) : Math.max(Math.round(26 * u), Math.min(Math.round(46 * u), bottom - y));
  if (v === "photo" && f.photo) {
    const ph = Math.max(Math.round(18 * u), Math.min(Math.round(40 * u), bottom - y - tileH - gap));
    widgets.push(pic("pic", f.photo, x, y, w, ph, Math.round(3 * u), { in: "fade", after: 0.6 }));
    y += ph + gap;
  }
  const ty = Math.min(y, bottom - tileH);
  pts.forEach((t, i) => {
    const tx = x + i * (tw + gap);
    widgets.push(move({ id: `t${i}`, type: "shape", content: {}, options: { kind: "rect", fill: "#FFFFFF", stroke: "#16181D1A", strokeWidth: 2, radius: Math.round(2.6 * u) }, frame: { x: tx, y: ty, w: tw, h: tileH } }, { in: "rise", after: 0.9 + i * 0.25 }));
    widgets.push(move(shape(`t${i}a`, "@action", tx, ty, tw, Math.max(6, Math.round(0.9 * u)), "rect", 2), { in: "wipe", after: 1.0 + i * 0.25 }));
    widgets.push(move(head0(`t${i}n`, String(i + 1).padStart(2, "0"), tx + Math.round(3 * u), ty + Math.round(3.4 * u), tw - Math.round(6 * u), Math.round(10 * u), Math.round(8 * u), "@action", "left"), { in: "count", after: 1.1 + i * 0.25 }));
    widgets.push(move(para(`t${i}t`, t, tx + Math.round(3 * u), ty + Math.round(13.5 * u), tw - Math.round(6 * u), tileH - Math.round(15 * u), Math.round(3.1 * u), INK, "left", { fontWeight: 600, lineHeight: 1.22 }), { in: "fade", after: 1.2 + i * 0.25 }));
  });
  if (v === "diagram") pts.slice(1).forEach((_, i) => widgets.push(move(shape(`ar${i}`, "@action", x + (i + 1) * (tw + gap) - Math.round(gap * 0.75), ty + Math.round(tileH / 2) - 3, Math.round(gap * 0.5), 6, "rect", 3), { in: "wipe", after: 1.6 + i * 0.3 })));
  widgets.push(...brandOf(c, false));
  return { title: "Light infographic", background: "#F3F5F8", motion: { seconds: INFO_SECONDS }, widgets };
}

/** The design card: one of five whole designs, its picture part a photo, a diagram or words only. */
export function designPages(c: InfoCtx, f: DesignCardFields): TldrPage[] {
  const v = visualOf(f);
  switch (f.design) {
    case "tech": return [techPage(c, f, v)];
    case "poster": return [posterPage(c, f, v)];
    case "overlay": return [overlayPage(c, f, v)];
    case "stats": return [statsPage(c, f, v)];
    default: return [editorialPage(c, f, v)];
  }
}
