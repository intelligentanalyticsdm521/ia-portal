// test/canvas-studio-click-defects-1111.test.mjs — three defects found clicking
// Canvas Studio on the review host (5173, review/1111; register entry
// "Found clicking the ported tools on 5173", items 1-3):
//   1. every new item from the left list landed on the same middle spot,
//      exactly on the one before;
//   2. on page 2 the top bar read "Canvas Studio · Page 2", not the design's name;
//   3. after Image > Choose picture > Use this picture the whole canvas went
//      blank for about a second (the stage loaded a new page for every change).
//
// Unit tests of the placement math, the bar's name and the stage's redraw;
// nothing here clicks the builder, so none of it is "driven".
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { newCanvasFrame, cascadeStep } from "../src/design/canvasTools.ts";
import { canvasPainter, compileCanvas } from "../src/design/canvas.ts";
import { barName } from "../src/design/accountStore.ts";
import { addCanvasPage } from "../src/design/canvasPages.ts";
import { blankCanvasSite } from "../src/design/canvasSizes.ts";
import { normalizeDoc } from "../src/design/schema.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const PAGE = { width: 1080, height: 1080 };
const inside = (f, page = PAGE) => f.x >= 0 && f.y >= 0 && f.x + f.w <= page.width && f.y + f.h <= page.height;

describe("1. a new item steps down and to the right of the one before", () => {
  test("the first still sits in the middle of the page, sized for its kind", () => {
    assert.deepEqual(newCanvasFrame(PAGE, "shape"), { x: 216, y: 432, w: 648, h: 216 });
    assert.deepEqual(newCanvasFrame(PAGE, "heading", []), { x: 216, y: 475, w: 648, h: 130 });
    assert.deepEqual(newCanvasFrame(PAGE, "qr-code"), { x: 405, y: 405, w: 270, h: 270 });
    assert.deepEqual(newCanvasFrame(PAGE, "chart"), { x: 270, y: 378, w: 540, h: 324 });
  });

  test("Shape, Heading, Chart, Image: each one cascades from the last one placed, never on top of it", () => {
    const step = cascadeStep(PAGE);
    assert.equal(step, 32);
    const taken = [];
    for (const type of ["shape", "heading", "chart", "image"]) taken.push(newCanvasFrame(PAGE, type, taken));
    const mid = (f) => ({ x: f.x + f.w / 2, y: f.y + f.h / 2 });
    for (let i = 1; i < taken.length; i++) {
      assert.deepEqual({ dx: mid(taken[i]).x - mid(taken[i - 1]).x, dy: mid(taken[i]).y - mid(taken[i - 1]).y }, { dx: step, dy: step }, `item ${i + 1}`);
    }
    for (const f of taken) assert.ok(inside(f), JSON.stringify(f));
  });

  test("the same kind twice: the second is offset, not on the same spot", () => {
    const a = newCanvasFrame(PAGE, "shape");
    const b = newCanvasFrame(PAGE, "shape", [a]);
    assert.deepEqual([b.x - a.x, b.y - a.y], [32, 32]);
  });

  test("the first spot freed (the item moved away): the next one goes back to the middle", () => {
    const a = { ...newCanvasFrame(PAGE, "shape"), x: 0, y: 0 };
    assert.deepEqual(newCanvasFrame(PAGE, "shape", [a]), newCanvasFrame(PAGE, "shape"));
  });

  test("many new items stay inside the page and every one has its own spot", () => {
    for (const page of [PAGE, { width: 1050, height: 600 }, { width: 400, height: 1200 }]) {
      const taken = [];
      for (let i = 0; i < 60; i++) taken.push(newCanvasFrame(page, i % 2 ? "text" : "icon", taken));
      for (const f of taken) assert.ok(inside(f, page), `${JSON.stringify(f)} in ${page.width}x${page.height}`);
      const spots = new Set(taken.map((f) => `${f.x + f.w / 2},${f.y + f.h / 2}`));
      assert.equal(spots.size, taken.length, "no two share a spot");
    }
  });

  test("the left list's add uses it with what is already on the page", () => {
    const b = read("src/design/ui/DesignBuilder.tsx");
    assert.match(b, /return newCanvasFrame\(box, type, doc \? canvasWidgets\(doc\)\.flatMap\(\(w\) => \(w\.frame \? \[w\.frame\] : \[\]\)\) : \[\]\);/);
    assert.match(b, /const f = isCanvas \? newFrame\(d, type\) : undefined;/);
  });
});

describe("2. the top bar keeps the design's name on every page", () => {
  test("page 2 of a canvas: the design's name, not \"Page 2\"", () => {
    const one = blankCanvasSite("designhub", { width: 1080, height: 1080, unit: "px" }, "Spring flyer", "Cold Start Test Co");
    const two = addCanvasPage(one, 0).site;
    assert.equal(two.pages[1].title, "Page 2");
    assert.equal(barName(two, 0, true), "Spring flyer");
    assert.equal(barName(two, 1, true), "Spring flyer");
  });

  test("a website page still shows its own name", () => {
    const site = { pages: [{ title: "Home" }, { title: "About us" }] };
    assert.equal(barName(site, 1, false), "About us");
  });

  test("the bar uses it; the strip says Page 2 of 2", () => {
    assert.match(read("src/design/ui/DesignBuilder.tsx"), /studioTitle\(\{ mode, studioName: props\.studioName, studio: props\.studio \? studio\.name : undefined, name: barName\(site, page, isCanvas\) \}\)/);
    assert.match(read("src/design/ui/CanvasParts.tsx"), /Page \{current \+ 1\} of \{titles\.length\}/);
  });
});

describe("3. the canvas keeps the last drawing until a new picture has loaded", () => {
  const THEME = { skin: "signal", scheme: "light", preset: "simple" };
  const doc = (widgets) => normalizeDoc({
    schema: "ia-design", version: 1, mode: "designhub", id: "d", title: "D", theme: THEME, size: { width: 1000, height: 1000, unit: "px" },
    sections: [{ id: "canvas", style: { base: { background: "#123456" } }, columns: [{ id: "canvas-c1", widgets }] }],
  });
  const shape = { id: "s1", type: "shape", content: {}, options: { kind: "rect", fill: "#ff0000" }, frame: { x: 0, y: 0, w: 100, h: 100 } };
  const image = (src) => ({ id: "i1", type: "image", content: { image: { src, alt: "" } }, options: {}, frame: { x: 200, y: 200, w: 300, h: 300 } });
  const manual = () => {
    const waits = new Map();
    return { waits, load: (src) => new Promise((resolve, reject) => waits.set(src, { resolve, reject })) };
  };

  test("Use this picture: the design on screen stays until the picture loads, then the new one is drawn", async () => {
    const drawn = [];
    const m = manual();
    const show = canvasPainter({ draw: (svg) => drawn.push(svg), load: m.load });
    const before = compileCanvas(doc([shape]), { annotate: true });
    await show(before);
    assert.equal(drawn.length, 1, "the first drawing at once");
    const after = compileCanvas(doc([shape, image("https://example.test/a.jpg")]), { annotate: true });
    assert.deepEqual(after.images, ["https://example.test/a.jpg"]);
    const p = show(after);
    await Promise.resolve();
    assert.equal(drawn.length, 1, "nothing cleared or redrawn while the picture loads");
    assert.equal(drawn.at(-1), before.svg, "the shape and the background are still on screen");
    m.waits.get("https://example.test/a.jpg").resolve();
    assert.equal(await p, true);
    assert.equal(drawn.at(-1), after.svg, "drawn when the picture is ready");
    assert.match(drawn.at(-1), /fill="#123456"/);
  });

  test("a picture already loaded draws at once (moving it, resizing it)", async () => {
    const drawn = [];
    const m = manual();
    const show = canvasPainter({ draw: (svg) => drawn.push(svg), load: m.load });
    await show(compileCanvas(doc([shape])));
    const p = show(compileCanvas(doc([shape, image("u1")])));
    m.waits.get("u1").resolve();
    await p;
    const moved = compileCanvas(doc([shape, { ...image("u1"), frame: { x: 10, y: 10, w: 300, h: 300 } }]));
    const q = show(moved);
    assert.equal(drawn.at(-1), moved.svg, "drawn in the same turn, no wait");
    assert.equal(await q, true);
    assert.equal(m.waits.size, 1, "not loaded a second time");
  });

  test("a picture that fails still lets the drawing through; the same drawing is not drawn again", async () => {
    const drawn = [];
    const m = manual();
    const show = canvasPainter({ draw: (svg) => drawn.push(svg), load: m.load });
    await show(compileCanvas(doc([shape])));
    const c = compileCanvas(doc([shape, image("bad")]));
    const p = show(c);
    m.waits.get("bad").reject(new Error("404"));
    assert.equal(await p, true);
    assert.equal(drawn.at(-1), c.svg);
    assert.equal(await show(c), false);
    assert.equal(drawn.length, 2);
  });

  test("a newer change wins over one still waiting for its picture", async () => {
    const drawn = [];
    const m = manual();
    const show = canvasPainter({ draw: (svg) => drawn.push(svg), load: m.load });
    await show(compileCanvas(doc([shape])));
    const waiting = show(compileCanvas(doc([shape, image("slow")])));
    const newer = compileCanvas(doc([{ ...shape, options: { ...shape.options, fill: "#00ff00" } }]));
    await show(newer);
    m.waits.get("slow").resolve();
    assert.equal(await waiting, false, "the older one is never drawn over the newer");
    assert.equal(drawn.at(-1), newer.svg);
  });

  test("the first drawing never waits (nothing to keep on screen yet)", async () => {
    const drawn = [];
    const m = manual();
    const show = canvasPainter({ draw: (svg) => drawn.push(svg), load: m.load });
    const c = compileCanvas(doc([shape, image("first")]));
    await show(c);
    assert.equal(drawn[0], c.svg);
    assert.equal(m.waits.size, 0);
  });

  test("the stage keeps one page and draws each change into it; every listener reads the latest callbacks", () => {
    const src = read("src/design/ui/CanvasParts.tsx");
    assert.match(src, /srcDoc=\{STAGE_HTML\}/, "one page, loaded once");
    assert.doesNotMatch(src, /<body>\$\{compiled\.svg\}<\/body>/, "never a new page per change");
    assert.match(src, /painter\.current = canvasPainter\(\{\n\s*draw: \(svg\) => \{ d\.body\.innerHTML = svg; paintNow\.current\(\); \},\n\s*load: stageImage,/);
    assert.match(src, /useEffect\(\(\) => \{ void painter\.current\?\.\(compiled\); \}, \[compiled\.svg\]\)/);
    assert.match(src, /img\.onload = \(\) => \{ void img\.decode\(\)/);
    assert.match(src, /d\.addEventListener\("keydown", \(e\) => live\.current\.onKey\?\.\(e\)\)/);
    assert.match(src, /const \{ onText \} = live\.current;/);
    assert.match(src, /const \{ onContext, onSelect \} = live\.current;/);
    assert.match(src, /const \{ onSelect, onSelectMore, onSelectMany \} = L;/);
    assert.match(src, /const \{ onSelect, onSelectMany \} = L;/);
  });
});
