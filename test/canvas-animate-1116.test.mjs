// test/canvas-animate-1116.test.mjs — Animate in Canvas Studio (approved Canvas
// mockup walks/MOCKUP_CANVAS_STUDIO_2026-11-11.html, piece 14 "Animate and
// video", 16 Nov 2026): widget moves (Advanced > Animation), Page move and
// Page length, frame timing, the MP4 and GIF files (our own muxer and encoder),
// the six starter infographic reels, and the screens that hold them.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  ARRIVE_MOVES, LEAVE_MOVES, PAGE_MOVES, SPEEDS, VIDEO_SIZES, MP4_FPS, GIF_FPS, PAGE_SECONDS,
  anythingMoves, cleanMotion, countUpWords, countUpContent, defaultVideoSize, frameAt, frameTimes, hasNumber, motionOf, motionState,
  pageMotionOf, pageSeconds, setPageMotion, timeline,
} from "../src/design/animate.ts";
import { frameSvg, matchMoveDoc, pagesAtSize, scopeIds } from "../src/design/animateFrames.ts";
import { compileCanvas, CANVAS_TYPES } from "../src/design/canvas.ts";
import { chartMarks, lineUpTo } from "../src/design/chart.ts";
import { muxMp4, readMp4 } from "../src/design/video/mp4.ts";
import { GifWriter, changedRect, lzwEncode, quantize } from "../src/design/video/gif.ts";
import { REEL_TEMPLATES } from "../src/design/samples/reelTemplates.ts";
import { IA_CANVAS_TEMPLATES } from "../src/design/samples/canvasTemplates.ts";
import { CANVAS_CATEGORIES } from "../src/design/studioTemplates.ts";
import { loadTemplateInto } from "../src/design/canvasPage.ts";
import { setFrame } from "../src/design/editOps.ts";
import { toolOn } from "../src/design/tools.ts";
import { MODES } from "../src/design/modes.ts";
import { DEFAULT_THEME } from "../src/design/schema.ts";
import { NEUTRAL_BRAND_KIT } from "../src/lib/brandKit.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const KIT = { ...NEUTRAL_BRAND_KIT, colours: { ...NEUTRAL_BRAND_KIT.colours, primary: "#7A2E8E" } };
const BOX = { width: 1080, height: 1080 };

const page = (id, widgets, ext) => ({
  schema: "ia-design", version: 1, mode: "designhub", id, title: id, size: { width: 1080, height: 1080, unit: "px" }, theme: DEFAULT_THEME,
  ...(ext ? { ext } : {}),
  sections: [{ id: `${id}-canvas`, style: { base: { background: "@bg" } }, columns: [{ id: `${id}-c1`, widgets }] }],
});
const heading = (id, text, frame) => ({ id, type: "heading", content: { text }, style: { base: { fontSize: 60 } }, frame: { x: 100, y: 100, w: 600, h: 120, ...frame } });
const shape = (id, frame) => ({ id, type: "shape", content: {}, options: { kind: "rect", fill: "@action" }, frame: { x: 100, y: 400, w: 200, h: 200, ...frame } });
const site = (pages) => ({ schema: "ia-design-site", version: 1, id: "s", name: "B", theme: DEFAULT_THEME, header: [], footer: [], pages });
const ids = (svg) => [...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);

describe("the mockup's lists, exactly", () => {
  test("When it arrives, When it leaves, Speed and Page move are the approved mockup's words in its order", () => {
    assert.deepEqual(ARRIVE_MOVES.map((m) => m.label), ["Fade", "Rise", "Pan", "Pop", "Wipe", "Breathe", "Tumble"]);
    assert.deepEqual(LEAVE_MOVES.map((m) => m.label), ["Fade", "Drop", "Pan"]);
    assert.deepEqual(SPEEDS.map((m) => m.label), ["Slow", "Normal", "Fast"]);
    assert.deepEqual(PAGE_MOVES.map((m) => m.label), ["Dissolve", "Slide", "Circle wipe", "Match and move"]);
  });
  // 7 Dec 2026: a fourth size, the 4:5 feed post that moves (the infographic posts; test/infographic-templates.test.mjs).
  test("the video sizes: the brief's three and the 4:5 post", () => {
    assert.deepEqual(VIDEO_SIZES.map((v) => [v.id, v.width, v.height]), [["reel", 1080, 1920], ["square", 1080, 1080], ["portrait", 1080, 1350], ["wide", 1920, 1080]]);
    assert.equal(defaultVideoSize({ size: { width: 1080, height: 1920, unit: "px" } }), "reel");
    assert.equal(defaultVideoSize({ size: { width: 1920, height: 1080, unit: "px" } }), "wide");
    assert.equal(defaultVideoSize({ size: { width: 1080, height: 1350, unit: "px" } }), "square");
  });
});

describe("a widget's moves", () => {
  test("cleaned: unknown moves dropped, nothing kept when there is nothing to keep", () => {
    assert.equal(motionOf({ anim: { in: "spin" } }), null);
    assert.equal(cleanMotion({ speed: "fast" }), undefined);
    assert.deepEqual(cleanMotion({ in: "rise", speed: "normal", after: 0 }), { in: "rise" });
    assert.deepEqual(cleanMotion({ out: "drop", speed: "slow", after: 99 }), { out: "drop", speed: "slow", after: 30 });
    const s = setFrame(site([page("p", [shape("a")])]), 0, "a", { anim: cleanMotion({ in: "fade" }) });
    assert.deepEqual(s.pages[0].sections[0].columns[0].widgets[0].frame.anim, { in: "fade" });
    const off = setFrame(s, 0, "a", { anim: undefined });
    assert.ok(!("anim" in off.pages[0].sections[0].columns[0].widgets[0].frame), "None leaves no key behind");
  });
  test("arrival timing: not there before its start, part way during, still after (normal 0.6 s, slow 1 s, fast 0.35 s)", () => {
    assert.equal(motionState({ in: "fade" }, 0, 3, BOX).opacity, 0);
    const mid = motionState({ in: "fade" }, 0.3, 3, BOX).opacity;
    assert.ok(mid > 0.5 && mid < 1, `${mid}`);
    assert.deepEqual(motionState({ in: "fade" }, 0.6, 3, BOX), { opacity: 1, dx: 0, dy: 0, scale: 1, rotate: 0, wipe: 1, progress: 1 });
    assert.ok(motionState({ in: "fade", speed: "slow" }, 0.6, 3, BOX).opacity < 1);
    assert.equal(motionState({ in: "fade", speed: "fast" }, 0.35, 3, BOX).opacity, 1);
    assert.equal(motionState({ in: "fade", after: 1 }, 0.9, 3, BOX).opacity, 0, "Start after waits");
    assert.ok(motionState({ in: "rise" }, 0.1, 3, BOX).dy > 0, "rise comes up from below");
    assert.ok(motionState({ in: "pan" }, 0.1, 3, BOX).dx < 0, "pan comes in from the left");
    assert.ok(motionState({ in: "pop" }, 0.1, 3, BOX).scale < 1);
    assert.ok(motionState({ in: "wipe" }, 0.3, 3, BOX).wipe < 1);
    assert.ok(motionState({ in: "breathe" }, 0.1, 3, BOX).scale > 1);
    assert.ok(motionState({ in: "tumble" }, 0.1, 3, BOX).rotate < 0);
    const c = motionState({ in: "count" }, 0, 3, BOX);
    assert.equal(c.opacity, 1, "counting words show from the start, at nothing");
    assert.equal(c.progress, 0);
    assert.equal(motionState({ in: "count" }, 1.2, 3, BOX).progress, 1, "counting takes twice the speed");
  });
  test("leaving ends with the page", () => {
    assert.equal(motionState({ out: "fade" }, 2.39, 3, BOX).opacity, 1);
    assert.ok(motionState({ out: "fade" }, 2.7, 3, BOX).opacity < 1);
    assert.equal(motionState({ out: "fade" }, 3, 3, BOX).opacity, 0);
    assert.ok(motionState({ out: "drop" }, 2.8, 3, BOX).dy > 0);
    assert.ok(motionState({ out: "pan" }, 2.8, 3, BOX).dx > 0);
  });
});

describe("the canvas at a moment", () => {
  const moving = page("p", [heading("h", "Hello", { anim: { in: "rise" } }), shape("s", { anim: { in: "wipe", after: 0.5 } }), heading("n", "1,250 homes", { y: 700, anim: { in: "count" } })]);
  const still = page("p", [heading("h", "Hello"), shape("s"), heading("n", "1,250 homes", { y: 700 })]);
  test("the still downloads never change: a design with moves draws exactly as without them", () => {
    assert.equal(compileCanvas(moving, { kit: KIT }).svg, compileCanvas(still, { kit: KIT }).svg);
  });
  test("once everything has arrived, the moment is the still, byte for byte", () => {
    assert.equal(compileCanvas(moving, { kit: KIT, motion: { t: 2.5, length: 3 } }).svg, compileCanvas(still, { kit: KIT }).svg);
  });
  test("at 0 s the widgets that arrive are not drawn; counting words show 0", () => {
    const svg = compileCanvas(moving, { kit: KIT, motion: { t: 0, length: 3 } }).svg;
    assert.doesNotMatch(svg, />Hello</);
    assert.doesNotMatch(svg, /fill="#7A2E8E"/i, "the wiped shape is not there yet");
    assert.match(svg, />0 homes</);
  });
  test("part way: rise moves it down, wipe clips it from the left, count is part way", () => {
    const svg = compileCanvas(moving, { kit: KIT, motion: { t: 0.8, length: 3 } }).svg;
    assert.match(svg, /<clipPath id="mw-s"><rect x="-200" y="-200" width="(\d+(\.\d+)?)"/);
    const shown = Number(/<clipPath id="mw-s"><rect x="-200" y="-200" width="([\d.]+)"/.exec(svg)[1]);
    assert.ok(shown > 200 && shown < 400, `${shown}`);
    const n = Number(/>([\d,]+) homes</.exec(svg)[1].replace(/,/g, ""));
    assert.ok(n > 0 && n < 1250, `${n}`);
  });
  test("count up keeps the way a number is written, and never touches markup", () => {
    assert.equal(countUpWords("1,250 homes", 0.5), "625 homes");
    assert.equal(countUpWords("12,000 and 4.5 stars", 0.5), "6,000 and 2.3 stars");
    assert.equal(countUpWords('<p style="font-size:40px">99%</p> &#8217;', 0), '<p style="font-size:40px">0%</p> &#8217;');
    assert.equal(countUpWords("Since 2019", 1), "Since 2019");
    assert.deepEqual(countUpContent({ text: "10", src: "a/20.png" }, 0.5), { text: "5", src: "a/20.png" });
    assert.equal(hasNumber("<p>No numbers</p>"), false);
    assert.equal(hasNumber("<p>12 years</p>"), true);
  });
});

describe("a chart that grows", () => {
  const base = { kind: "bar", rows: [{ label: "A", value: 10 }, { label: "B", value: 20 }], w: 400, h: 300, showValues: true, paint: (w, c) => `${w}="${c}"`, font: "x", esc: (s) => s };
  const heights = (svg) => [...svg.matchAll(/<rect [^>]*height="([\d.]+)"/g)].map((m) => Number(m[1]));
  test("absent or 1: the chart as before", () => {
    assert.equal(chartMarks({ ...base, grow: 1 }), chartMarks(base));
  });
  test("bars rise to their share, the scale stays the whole chart's, the numbers count whole", () => {
    const full = heights(chartMarks(base)), half = heights(chartMarks({ ...base, grow: 0.5 }));
    assert.ok(Math.abs(half[0] - full[0] / 2) < 0.02 && Math.abs(half[1] - full[1] / 2) < 0.02, `${half} vs ${full}`);
    assert.match(chartMarks({ ...base, grow: 0.37 }), />4<\/text>/);
    assert.doesNotMatch(chartMarks({ ...base, grow: 0.37 }), />3\.7</);
  });
  test("a line draws from the left; pie and ring sweep round", () => {
    const line = { ...base, kind: "line", rows: [{ label: "", value: 1 }, { label: "", value: 2 }, { label: "", value: 3 }], showValues: false };
    const pts = (svg) => /<polyline points="([^"]+)"/.exec(svg)[1].split(" ").length;
    assert.equal(pts(chartMarks(line)), 3);
    assert.equal(pts(chartMarks({ ...line, grow: 0.25 })), 2);
    assert.deepEqual(lineUpTo([{ x: 0, y: 0 }, { x: 10, y: 10 }], 5), [{ x: 0, y: 0 }, { x: 5, y: 5 }]);
    const dash = (svg) => [...svg.matchAll(/stroke-dasharray="([\d.]+) /g)].map((m) => Number(m[1])).reduce((a, b) => a + b, 0);
    const pie = { ...base, kind: "pie", showValues: false };
    assert.ok(Math.abs(dash(chartMarks({ ...pie, grow: 0.5 })) - dash(chartMarks(pie)) / 2) < 0.1);
  });
});

describe("pages: length, Page move, timing", () => {
  const p1 = page("a", [heading("h", "Hi")]);
  const p2 = page("b", [heading("h2", "There")], { motion: { move: "slide", seconds: 4 } });
  const p3 = page("c", [heading("h3", "Bye")], { motion: { move: "dissolve" } });
  test("Page length: 3 s unless set, kept between 1 and 30, nothing stored for the default", () => {
    assert.equal(pageSeconds(p1), PAGE_SECONDS);
    assert.equal(pageSeconds(p2), 4);
    let s = setPageMotion(site([p1]), 0, { seconds: 99 });
    assert.equal(pageMotionOf(s.pages[0]).seconds, 30);
    s = setPageMotion(s, 0, { seconds: 3 });
    assert.ok(!s.pages[0].ext, "the default leaves nothing behind");
    s = setPageMotion(site([p1]), 0, { move: "circle-wipe" });
    assert.deepEqual(s.pages[0].ext, { motion: { move: "circle-wipe" } });
    s = setPageMotion(s, 0, { move: undefined });
    assert.ok(!s.pages[0].ext);
  });
  test("the timeline: 3 + 4 + 3 = 10 s; which page shows when; the page move plays for its first 0.6 s", () => {
    const tl = timeline([p1, p2, p3]);
    assert.deepEqual(tl, { total: 10, starts: [0, 3, 7], lengths: [3, 4, 3] });
    assert.deepEqual(frameAt([p1, p2, p3], 1), { page: 0, local: 1, move: null });
    const f = frameAt([p1, p2, p3], 3.3);
    assert.equal(f.page, 1);
    assert.ok(Math.abs(f.local - 0.3) < 1e-9);
    assert.equal(f.move.kind, "slide");
    assert.equal(f.move.from, 0);
    assert.equal(frameAt([p1, p2, p3], 3.7).move, null);
    assert.equal(frameAt([p1, p2, p3], 10).page, 2, "the end is the last page");
  });
  test("frame times: 30 a second for MP4 and 10 for GIF, every frame inside the video", () => {
    assert.equal(MP4_FPS, 30);
    assert.equal(GIF_FPS, 10);
    const t = frameTimes(10, 30);
    assert.equal(t.length, 300);
    assert.equal(t[0], 0);
    assert.ok(t[299] < 10 && Math.abs(t[299] - 299 / 30) < 1e-12);
    assert.equal(frameTimes(10, 10).length, 100);
    assert.equal(frameTimes(2.5, 30).length, 75);
  });
  test("a frame during a page move holds both pages, every id unique", () => {
    for (const move of ["dissolve", "slide", "circle-wipe", "match-move"]) {
      const b = page("b", [heading("title", "Same words", { x: 300, y: 600 }), shape("s2", { anim: { in: "fade" } })], { motion: { move } });
      const a = page("a", [heading("title", "Same words"), { id: "g", type: "shape", content: {}, options: { kind: "rect", fill: "@action", gradient: { type: "linear", from: "@action", to: "@bg" } }, frame: { x: 0, y: 0, w: 50, h: 50 } }]);
      const f = frameSvg([a, b], 3.2, { kit: KIT });
      assert.equal(f.page, 1, move);
      const all = ids(f.svg);
      assert.equal(new Set(all).size, all.length, `${move}: ids are unique (${all.join(",")})`);
      assert.match(f.svg, /^<svg [^>]*width="1080" height="1080"/);
    }
  });
  test("Match and move: the same piece glides from where it was to where it is", () => {
    const a = page("a", [heading("title", "Same words", { x: 100, y: 100 }), shape("gone")]);
    const b = page("b", [heading("t2", "Same words", { x: 300, y: 500, anim: { in: "fade" } }), { ...shape("new", { x: 800 }), options: { kind: "ellipse", fill: "@action" } }]);
    const d = matchMoveDoc(a, b, 0.5);
    const ws = d.sections[0].columns[0].widgets;
    const t = ws.find((w) => w.id === "t2");
    assert.equal(t.frame.x, 200);
    assert.equal(t.frame.y, 300);
    assert.ok(!t.frame.anim, "a matched piece does not play its own arrival");
    assert.equal(ws.find((w) => w.id === "was-gone").frame.opacity, 0.5);
    assert.equal(ws.find((w) => w.id === "new").frame.opacity, 0.5);
  });
  test("scopeIds renames ids and every use of them", () => {
    assert.equal(scopeIds('<g id="a"><rect fill="url(#a)"/><use href="#a"/></g>', "x-"), '<g id="x-a"><rect fill="url(#x-a)"/><use href="#x-a"/></g>');
  });
  test("pages are fit to the video's size (centered), a page already that size is kept", () => {
    const [kept] = pagesAtSize([p1], 1080, 1080);
    assert.equal(kept, p1);
    const [fit] = pagesAtSize([p1], 1080, 1920);
    assert.deepEqual([fit.size.width, fit.size.height], [1080, 1920]);
    assert.equal(fit.sections[0].columns[0].widgets[0].frame.y, 100 + 420);
    assert.match(frameSvg([fit], 0).svg, /width="1080" height="1920"/);
  });
  test("anythingMoves: a widget's move, or a page move after the first page", () => {
    assert.equal(anythingMoves([p1]), false);
    assert.equal(anythingMoves([p1, p2]), true);
    assert.equal(anythingMoves([page("x", [shape("s", { anim: { out: "fade" } })])]), true);
  });
});

/* ── The files ───────────────────────────────────────────────────────── */

describe("MP4 (our muxer around the browser's H.264 frames)", () => {
  const avcC = new Uint8Array([1, 0x64, 0, 0x28, 0xff, 0xe1, 0, 4, 0x67, 0x64, 0, 0x28, 1, 0, 4, 0x68, 0xee, 0x3c, 0x80]);
  const samples = Array.from({ length: 300 }, (_, i) => ({ data: new Uint8Array([0, 0, 0, 2, i & 255, 7]), key: i % 60 === 0 }));
  const file = muxMp4({ width: 1080, height: 1920, fps: 30, avcC, samples });
  test("the size, the length (frames / fps), the key frames, and no sound", () => {
    const info = readMp4(file);
    assert.deepEqual(info.top, ["ftyp", "moov", "mdat"], "moov first, so it plays while it arrives");
    assert.equal(info.width, 1080);
    assert.equal(info.height, 1920);
    assert.equal(info.frames, 300);
    assert.equal(info.duration, 10);
    assert.equal(info.keyFrames, 5);
    assert.equal(info.hasSound, false, "silent: no sound track");
  });
  test("the chunk offset points at the first frame's bytes, and the frames follow in order", () => {
    const at = Buffer.from(file).indexOf(Buffer.from("stco"));
    const off = new DataView(file.buffer).getUint32(at + 12);
    assert.deepEqual([...file.slice(off, off + 6)], [0, 0, 0, 2, 0, 7]);
    assert.deepEqual([...file.slice(off + 6 * 299, off + 6 * 300)], [0, 0, 0, 2, 299 & 255, 7]);
    assert.equal(off + 6 * 300, file.length);
    assert.ok(Buffer.from(file).includes(Buffer.from(avcC)), "the avcC record is in the sample description");
  });
  test("other sizes and lengths", () => {
    const sq = readMp4(muxMp4({ width: 1080, height: 1080, fps: 30, avcC, samples: samples.slice(0, 75) }));
    assert.deepEqual([sq.width, sq.height, sq.duration, sq.frames], [1080, 1080, 2.5, 75]);
    const wide = readMp4(muxMp4({ width: 1920, height: 1080, fps: 30, avcC, samples }));
    assert.deepEqual([wide.width, wide.height], [1920, 1080]);
    assert.throws(() => muxMp4({ width: 2, height: 2, fps: 30, avcC, samples: [] }), /No frames/);
  });
});

/** A small GIF reader (the test's own): the frames as RGBA, each frame drawn over the last. */
function readGif(bytes) {
  let p = 0;
  const u16 = () => { const v = bytes[p] | (bytes[p + 1] << 8); p += 2; return v; };
  assert.equal(String.fromCharCode(...bytes.slice(0, 6)), "GIF89a");
  p = 6;
  const W = u16(), H = u16();
  const flags = bytes[p]; p += 3;
  assert.equal(flags & 0x80, 0, "no global table");
  const canvas = new Uint8Array(W * H * 4);
  const frames = [];
  let delay = 0, loops = false;
  while (p < bytes.length) {
    const b = bytes[p++];
    if (b === 0x3b) break;
    if (b === 0x21) {
      const label = bytes[p++];
      if (label === 0xf9) { delay = bytes[p + 2] | (bytes[p + 3] << 8); }
      if (label === 0xff && String.fromCharCode(...bytes.slice(p + 1, p + 12)) === "NETSCAPE2.0") loops = true;
      while (bytes[p] !== 0) p += bytes[p] + 1;
      p++;
      continue;
    }
    assert.equal(b, 0x2c);
    const x = u16(), y = u16(), w = u16(), h = u16();
    const f = bytes[p++];
    const size = 1 << ((f & 7) + 1);
    const table = bytes.slice(p, p + size * 3); p += size * 3;
    const min = bytes[p++];
    const data = [];
    while (bytes[p] !== 0) { data.push(...bytes.slice(p + 1, p + 1 + bytes[p])); p += bytes[p] + 1; }
    p++;
    // LZW decode.
    const clear = 1 << min, end = clear + 1;
    let codeSize = min + 1, dict = [], prev = null, bit = 0;
    const out = [];
    const reset = () => { dict = []; for (let i = 0; i < clear; i++) dict[i] = [i]; dict[clear] = []; dict[end] = null; codeSize = min + 1; prev = null; };
    reset();
    for (;;) {
      let code = 0;
      for (let i = 0; i < codeSize; i++) { code |= ((data[(bit >> 3)] >> (bit & 7)) & 1) << i; bit++; }
      if (code === clear) { reset(); continue; }
      if (code === end) break;
      let entry;
      if (code < dict.length && dict[code]) entry = dict[code];
      else entry = [...prev, prev[0]];
      out.push(...entry);
      if (prev) dict.push([...prev, entry[0]]);
      prev = entry;
      if (dict.length === (1 << codeSize) && codeSize < 12) codeSize++;
    }
    for (let i = 0; i < w * h; i++) {
      const o = ((y + Math.floor(i / w)) * W + x + (i % w)) * 4, c = out[i] * 3;
      canvas[o] = table[c]; canvas[o + 1] = table[c + 1]; canvas[o + 2] = table[c + 2]; canvas[o + 3] = 255;
    }
    frames.push({ rgba: canvas.slice(), delay, rect: { x, y, w, h } });
  }
  return { W, H, frames, loops };
}

describe("GIF (our encoder)", () => {
  const W = 40, H = 30;
  const solid = (r, g, b, paint) => {
    const a = new Uint8ClampedArray(W * H * 4);
    for (let i = 0; i < W * H; i++) { a[i * 4] = r; a[i * 4 + 1] = g; a[i * 4 + 2] = b; a[i * 4 + 3] = 255; }
    if (paint) for (let y = paint.y; y < paint.y + paint.h; y++) for (let x = paint.x; x < paint.x + paint.w; x++) { const o = (y * W + x) * 4; a[o] = paint.c[0]; a[o + 1] = paint.c[1]; a[o + 2] = paint.c[2]; }
    return a;
  };
  test("frames come back exactly; only the changed part is written again; a frame that did not change adds its time to the one before; it loops", () => {
    const g = new GifWriter(W, H);
    const f1 = solid(122, 46, 142);
    const f2 = solid(122, 46, 142, { x: 5, y: 6, w: 10, h: 4, c: [255, 255, 255] });
    g.addFrame(f1, 10);
    g.addFrame(f2, 10);
    g.addFrame(f2, 10);
    const gif = readGif(g.finish());
    assert.equal(gif.loops, true);
    assert.deepEqual([gif.W, gif.H], [W, H]);
    assert.equal(gif.frames.length, 2);
    assert.deepEqual(gif.frames.map((f) => f.delay), [10, 20], "the same frame twice: one frame, twice as long");
    assert.deepEqual(gif.frames[1].rect, { x: 5, y: 6, w: 10, h: 4 });
    assert.deepEqual([...gif.frames[0].rgba], [...f1]);
    assert.deepEqual([...gif.frames[1].rgba], [...f2]);
  });
  test("a picture with many colors gets 256 of them, close to the real ones", () => {
    const a = new Uint8ClampedArray(64 * 64 * 4);
    for (let i = 0; i < 64 * 64; i++) { a[i * 4] = (i * 7) & 255; a[i * 4 + 1] = (i * 13) & 255; a[i * 4 + 2] = (i >> 4) & 255; a[i * 4 + 3] = 255; }
    const q = quantize(a, 64, { x: 0, y: 0, w: 64, h: 64 });
    assert.ok(q.palette.length / 3 <= 256);
    let err = 0;
    for (let i = 0; i < 64 * 64; i++) { const k = q.indices[i] * 3; err += Math.abs(q.palette[k] - a[i * 4]) + Math.abs(q.palette[k + 1] - a[i * 4 + 1]) + Math.abs(q.palette[k + 2] - a[i * 4 + 2]); }
    assert.ok(err / (64 * 64) < 60, `mean error ${err / 4096}`);
    const g = new GifWriter(64, 64);
    g.addFrame(a, 10);
    assert.equal(readGif(g.finish()).frames.length, 1);
  });
  test("LZW past a full table (4096 codes) still reads back", () => {
    const idx = new Uint8Array(20000).map((_, i) => (i * 31 + (i >> 5)) & 15);
    const g = new GifWriter(200, 100);
    const a = new Uint8ClampedArray(200 * 100 * 4);
    for (let i = 0; i < idx.length; i++) { a[i * 4] = idx[i] * 16; a[i * 4 + 1] = 0; a[i * 4 + 2] = 255 - idx[i] * 16; a[i * 4 + 3] = 255; }
    g.addFrame(a, 10);
    assert.deepEqual([...readGif(g.finish()).frames[0].rgba], [...a]);
    assert.ok(lzwEncode(idx, 4).length < idx.length);
  });
  test("changedRect", () => {
    const a = new Uint32Array(12), b = a.slice();
    assert.equal(changedRect(a, b, 4, 3), null);
    b[6] = 1;
    assert.deepEqual(changedRect(a, b, 4, 3), { x: 2, y: 1, w: 1, h: 1 });
  });
});

/* ── The six starter reels ───────────────────────────────────────────── */

describe("the six infographic reels in Ours", () => {
  test("six, in Templates and the Template widget's Ours, named Reel:", () => {
    assert.equal(REEL_TEMPLATES.length, 6);
    assert.deepEqual(REEL_TEMPLATES.map((t) => t.name), ["Reel: one big number", "Reel: before and after", "Reel: 3 steps", "Reel: checklist", "Reel: quote card", "Reel: chart that grows"]);
    for (const t of REEL_TEMPLATES) assert.ok(IA_CANVAS_TEMPLATES.includes(t), t.id);
    assert.equal(new Set(IA_CANVAS_TEMPLATES.map((t) => t.id)).size, IA_CANVAS_TEMPLATES.length);
    for (const t of REEL_TEMPLATES) for (const c of t.categories) assert.ok(CANVAS_CATEGORIES.includes(c), c);
  });
  for (const t of REEL_TEMPLATES) {
    test(`${t.name}: 3 pages at reel size, 10 seconds, every page moves, only widgets the canvas draws, in the brand's colors`, () => {
      const s = t.site("Briarwood");
      assert.equal(s.pages.length, 3);
      for (const p of s.pages) assert.deepEqual([p.size.width, p.size.height, p.size.unit], [1080, 1920, "px"]);
      assert.equal(timeline(s.pages).total, 10);
      for (const [i, p] of s.pages.entries()) {
        const ws = p.sections[0].columns[0].widgets;
        assert.ok(ws.some((w) => motionOf(w.frame)) || (i > 0 && pageMotionOf(p).move), `page ${i + 1} moves`);
        for (const w of ws) assert.ok(CANVAS_TYPES.has(w.type), w.type);
        if (i > 0) assert.ok(pageMotionOf(p).move, `page ${i + 1} has a page move`);
      }
      // Brand tokens only: no color typed in.
      assert.doesNotMatch(JSON.stringify(s), /"#[0-9a-fA-F]{3,8}"/);
      // Drawn in the business's primary color, and the end of each page is the still.
      const svg = compileCanvas({ ...s.pages[2], theme: s.theme }, { kit: KIT }).svg;
      assert.match(svg.toUpperCase(), /#7A2E8E/);
      for (const p of s.pages) {
        const d = { ...p, theme: s.theme };
        const end = compileCanvas(d, { kit: KIT, motion: { t: pageSeconds(d) * 0.75, length: pageSeconds(d) } }).svg;
        assert.equal(end, compileCanvas(d, { kit: KIT }).svg, `${p.title}: everything has arrived by three quarters of the page`);
      }
      assert.match(t.useCase, /10 second reel/);
      assert.doesNotMatch(`${t.name} ${t.useCase} ${t.bestFor} ${JSON.stringify(s)}`, /[–—]|\bcredits?\b|\btenant/i);
    });
  }
  test("the big number counts up and the chart grows", () => {
    const n = REEL_TEMPLATES[0].site("B").pages[1];
    assert.match(compileCanvas(n, { kit: KIT, motion: { t: 0.2, length: 4 } }).svg, />0</);
    const c = REEL_TEMPLATES[5].site("B").pages[1];
    const h = (svg) => Math.max(...[...svg.matchAll(/<rect x="[\d.]+" y="[\d.]+" width="[\d.]+" height="([\d.]+)" rx/g)].map((m) => Number(m[1])));
    assert.ok(h(compileCanvas(c, { kit: KIT, motion: { t: 1, length: 4.5 } }).svg) < h(compileCanvas(c, { kit: KIT }).svg));
  });
  test("the Template widget loads every page of a reel, with its page moves (replace and add)", () => {
    const tpl = REEL_TEMPLATES[2].site("B");
    const mine = site([{ ...page("p1", [heading("h", "Mine")], { notes: "keep me" }), size: { name: "story", width: 1080, height: 1920, unit: "px" } }]);
    const r = loadTemplateInto(mine, 0, tpl, "replace", null);
    assert.equal(r.site.pages.length, 3);
    assert.equal(r.site.pages[0].id, "p1");
    assert.equal(r.site.pages[0].ext.notes, "keep me", "the page's own notes stay");
    assert.deepEqual(r.site.pages.map((p) => pageMotionOf(p).move ?? null), [null, "slide", "dissolve"]);
    assert.equal(timeline(r.site.pages).total, 10);
    const a = loadTemplateInto(mine, 0, tpl, "add", null);
    assert.equal(a.site.pages.length, 4);
    assert.equal(a.page, 1);
    const allIds = a.site.pages.flatMap((p) => p.sections[0].columns[0].widgets.map((w) => w.id));
    assert.equal(new Set(allIds).size, allIds.length, "fresh ids");
    // A one-page template still loads one page.
    const one = loadTemplateInto(mine, 0, IA_CANVAS_TEMPLATES[0].site("B"), "add", null);
    assert.equal(one.site.pages.length, 2);
    // The page limit holds.
    assert.equal(loadTemplateInto(mine, 0, tpl, "add", null, 2).site.pages.length, 2);
  });
});

/* ── The screens ─────────────────────────────────────────────────────── */

describe("where it lives on the screen (the approved mockup's places)", () => {
  const builder = read("src/design/ui/DesignBuilder.tsx");
  const pagePanel = read("src/design/ui/CanvasPagePanel.tsx");
  test("Animate is Canvas Studio's tool (its off switch), and the canvas mode exports MP4 and GIF", () => {
    assert.equal(toolOn("canvas", "animate"), true);
    for (const s of ["media", "website", "email", "document"]) assert.equal(toolOn(s, "animate"), false, s);
    assert.deepEqual(MODES.designhub.exports, ["png", "jpg", "pdf", "mp4", "gif"]);
  });
  test("Advanced > Animation is the first group of the Advanced tab: When it arrives, When it leaves, Speed, and the mockup's note", () => {
    const at = builder.indexOf('<Group title="Animation" testId="ds-animation">');
    assert.ok(at > 0 && at < builder.indexOf('<Group title="Copy the look" testId="ds-copy-look">'));
    for (const w of [">When it arrives", ">When it leaves", ">Speed", "Plays when the page is shown as slides or saved as MP4 or GIF."]) assert.ok(builder.includes(w), w);
    assert.match(builder, /isCanvas && w && w\.frame && toolOn\(studioId, "animate"\)/);
  });
  test("MP4 and GIF sit in the top bar after SVG, behind the Animate switch", () => {
    const svg = builder.indexOf("onClick={exportsFor.svg}>SVG</button>");
    const mp4 = builder.indexOf('data-testid="ds-video-mp4"');
    const gif = builder.indexOf('data-testid="ds-video-gif"');
    assert.ok(svg > 0 && mp4 > svg && gif > mp4);
    assert.match(builder.slice(svg, mp4), /toolOn\(studioId, "animate"\)/);
  });
  test("This design > Page move (the mockup's words), Page length, and the MP4 and GIF size in Download settings", () => {
    assert.ok(pagePanel.includes(">Page move</h4>"));
    assert.ok(pagePanel.includes("When this page is shown as slides or video"));
    assert.ok(pagePanel.indexOf(">Page notes</h4>") < pagePanel.indexOf(">Page move</h4>") && pagePanel.indexOf(">Page move</h4>") < pagePanel.indexOf(">Download settings</h4>"));
    assert.ok(pagePanel.includes("Page length (seconds)"));
    assert.ok(pagePanel.includes("MP4 and GIF size"));
    assert.ok(pagePanel.includes("MP4 and GIF are silent"));
  });
  test("Present plays the moves (arrivals, page moves) and holds at the end of each page", () => {
    const parts = read("src/design/ui/CanvasParts.tsx");
    assert.match(parts, /export function presentPages/);
    assert.match(parts, /frameSvg\(shown, tl\.starts\[i\] \+ local/);
  });
  test("no vendor, dash or forbidden words on the new screens' text", () => {
    for (const f of ["src/design/animate.ts", "src/design/ui/videoExport.ts", "src/design/samples/reelTemplates.ts"]) {
      const words = [...read(f).matchAll(/(?:label|useCase|bestFor|title|name): "([^"]+)"/g)].map((m) => m[1]).join(" ");
      assert.doesNotMatch(words, /[–—]|\bcredits?\b|\btenant|\bCanva\b|WebCodecs|OpenAI|Anthropic/i, f);
    }
    assert.doesNotMatch(read("src/design/ui/videoExport.ts").match(/new Error\("[^"]+"\)/g).join(" "), /WebCodecs|H\.264|[–—]/);
  });
});

/* ── Gate B: Tour, Self Guided, How To ───────────────────────────────── */

describe("the tutorials teach Animate", async () => {
  const { ARION_PAGES } = await import("../src/journeys/content/arionPages.ts");
  const { TOPIC } = await import("../src/help/howto/creative-studio-posts.ts");
  const t = ARION_PAGES.my_brand_templates;
  test("Tour: Canvas Studio's intro names Animation, Page move, MP4 and GIF and the reels", () => {
    for (const w of ["Animation", "Page move", "Page length", "MP4 and GIF", "10 second reels"]) assert.ok(`${t.body} ${t.more ?? ""}`.includes(w), w); // 28 Nov 2026 (PBP-40): the Tour's card is short; the rest is the How To's (more)
  });
  test("Self Guided: a pointing step at the MP4 button, before Ask IDA, that saves nothing", () => {
    const steps = t.doIt ?? [];
    const i = steps.findIndex((s) => s.targetSelector === '[data-tour="ds-video-mp4"]');
    assert.ok(i > 0 && i < steps.findIndex((s) => s.targetSelector === '[data-tour="ds-ask-argus"]'));
    assert.equal(steps[i].advance, "next");
    for (const w of ["When it arrives", "Count up", "Grow", "Page move", "Match and move", "silent"]) assert.ok(steps[i].body.includes(w), w);
    assert.match(read("src/design/ui/DesignBuilder.tsx"), /data-tour="ds-video-mp4"/);
  });
  test("How To: one section walks Animate by its words on the screen", () => {
    const sec = TOPIC.sections.find((s) => /save it as a video \(MP4 or GIF\)/.test(s.heading));
    assert.ok(sec);
    const all = sec.steps.join(" ");
    for (const w of ["Reel: one big number", "Reel: chart that grows", "When it arrives", "Fade, Rise, Pan, Pop, Wipe, Breathe or Tumble", "Count up (the numbers)", "Grow (bars, line and rings)", "When it leaves", "Speed", "Start after (s)", "Page move", "When this page is shown as slides or video", "Dissolve, Slide, Circle wipe or Match and move", "Page length (seconds)", "Present full screen", "MP4 and GIF size", "Reel or story 1080 x 1920", "Square 1080 x 1080", "Wide 1920 x 1080", "silent"]) assert.ok(all.includes(w), w);
    assert.doesNotMatch(all, /[–—]|\bCanva\b|credits|tenant/);
  });
  test("the help index was rebuilt from the code", () => {
    const idx = read("src/help/helpIndex.json"); for (const w of ["animation", "reel", "mp4", "gif"]) assert.ok(idx.includes(`"${w}"`), w);
  });
});
