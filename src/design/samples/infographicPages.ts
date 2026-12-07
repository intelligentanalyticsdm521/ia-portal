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
  type ChartBarsFields, type ChartRingFields, type Lay, type PhotoMarkerFields, type PhotoSwapFields, type TldrPage,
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
export function textRuns(id: string, lines: Word[][], x0: number, y0: number, size: number, color: string, markColor: string | null, widthOf: WidthOf, anim: (s: number) => CanvasMotion | undefined, lh = 1.08): { widgets: WidgetNode[]; marks: Box[]; h: number } {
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
        style: { base: { fontSize: size, fontWeight: WEIGHT, color: marked && markColor ? markColor : color, align: "left", lineHeight: lh } },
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
