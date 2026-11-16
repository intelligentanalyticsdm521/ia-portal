// test/canvas-parity-1116-apps.test.mjs — Canvas Studio full parity, part 4:
// Ask IDA to rewrite / Shorter / Friendlier in a text widget, the mockup's
// Apps (Review card, Product card, Countdown, Mockup) and the Drawing widget
// (ledger A1; build of 16 Nov 2026).
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { compileCanvas, CANVAS_TYPES } from "../src/design/canvas.ts";
import { DEFAULT_THEME } from "../src/design/schema.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";
import { widgetsForStudio } from "../src/design/studios.ts";
import { panelGroups } from "../src/design/panel.ts";
import { blankWidget } from "../src/design/widgets/types.ts";
import { countdownParts, starsSvg, wrapChars, MOCKUP_THINGS } from "../src/design/widgets/canvasApps.ts";
import { makeStroke, eraseStrokes, smoothPoints, pointsOf, strokesOf, DRAW_TOOLS } from "../src/design/widgets/drawing.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const docOf = (widgets) => ({
  schema: "ia-design", version: 1, mode: "designhub", id: "d", title: "T",
  size: { width: 1080, height: 1080, unit: "px" }, theme: DEFAULT_THEME,
  sections: [{ id: "s", columns: [{ id: "c", widgets }] }],
});
const svgOf = (w, o) => compileCanvas(docOf([w]), o).svg;
const kit = { colours: { primary: "#2F7D4F", secondary: "#16352A", accent: "#E9B44C", text: "#111418" }, fonts: { heading: "Montserrat", body: "Open Sans" }, logo_url: "https://x.test/logo.png" };

describe("Text: write it for me, Ask IDA to rewrite in a text widget (row E, piece 5)", () => {
  test("a canvas Heading or Text has Ask IDA to rewrite, Shorter and Friendlier, through the same Write words path and plan gate", () => {
    const src = read("src/design/ui/DesignBuilder.tsx");
    assert.match(src, /isCanvas && textSlotOf\(w\.type\) && toolOn\(studioId, "canvas-page"\)/);
    for (const l of ["Ask IDA to rewrite", "Shorter", "Friendlier"]) assert.match(src, new RegExp(`\\["${l}", "`));
    assert.match(src, /const r = await runAsk\(askGates\.write, \(\) => askSource\.write\(prompt, currentWords\(w\)\)\);/);
    assert.match(src, /const r = applyWords\(site, page, w\.id, t, mode, addHere\);/);
    assert.match(src, /data-testid="ds-rewrite-options"/);
  });
});

describe("Apps: review card, product card, countdown, mockup (rows E and B, piece 16)", () => {
  test("Canvas Studio offers them in the mockup's groups: Review card and Product card under General, Mockup under Design", () => {
    for (const t of ["review-card", "product-card", "countdown", "mockup"]) {
      assert.ok(CANVAS_TYPES.has(t), t);
      assert.ok(widgetsForStudio("canvas").some((d) => d.type === t), t);
    }
    const groups = Object.fromEntries(panelGroups(widgetsForStudio("canvas")).map((g) => [g.group, g.tiles.map((d) => d.type)]));
    assert.deepEqual(groups.General, ["icon-list", "review-card", "product-card", "countdown"]);
    assert.ok(groups.Design.indexOf("mockup") > groups.Design.indexOf("qr-code"));
    assert.ok(!widgetsForStudio("website").some((d) => ["review-card", "product-card", "mockup"].includes(d.type)));
  });
  test("a review card draws its stars, the words and the name", () => {
    const svg = svgOf({ id: "r", type: "review-card", content: { quote: "Great crew", name: "Dana R.", stars: 4 }, options: { starColor: "#ff0000" }, frame: { x: 0, y: 0, w: 400, h: 280 } });
    assert.equal((svg.match(/fill="#ff0000"\/>/g) ?? []).length, 4);
    assert.match(svg, /font-style="italic"[^>]*>“Great crew”<\/text>/);
    assert.match(svg, />Dana R\.<\/text>/);
    assert.equal((starsSvg(9, 0, 0, 10, "#a", "#b").match(/#a/g) ?? []).length, 5);
    assert.deepEqual(wrapChars("one two three four five", 9, 2), ["one two", "three fo…"]);
  });
  test("a product card draws its picture, name, price and order button", () => {
    const c = compileCanvas(docOf([{ id: "p", type: "product-card", content: { image: { src: "https://x.test/mulch.jpg", alt: "" }, name: "Black mulch", price: "$45", button: "Order now" }, options: { priceColor: "#00aa00" }, frame: { x: 0, y: 0, w: 300, h: 400 } }]));
    assert.match(c.svg, /<image href="https:\/\/x\.test\/mulch\.jpg"[^>]*clip-path="url\(#pc-p\)"/);
    assert.match(c.svg, /fill="#00aa00">\$45<\/text>/);
    assert.match(c.svg, />Order now<\/text>/);
    assert.deepEqual(c.images, ["https://x.test/mulch.jpg"]);
    assert.doesNotMatch(svgOf({ id: "p", type: "product-card", content: {}, options: { btn: false }, frame: { x: 0, y: 0, w: 300, h: 400 } }), /Order now/);
  });
  test("a countdown shows days, hours and minutes left when it is drawn; without a clock, dashes (the same file every time)", () => {
    assert.deepEqual(countdownParts("2027-04-15 17:00", Date.parse("2027-04-13T15:30:00")), { days: 2, hours: 1, minutes: 30 });
    assert.equal(countdownParts("not a date", 0), null);
    const w = { id: "cd", type: "countdown", content: { until: "2027-04-15 17:00" }, frame: { x: 0, y: 0, w: 600, h: 180 } };
    assert.match(svgOf(w, { now: Date.parse("2027-04-13T15:30:00") }), />2<\/text>[\s\S]*>days<\/text>[\s\S]*>1<\/text>[\s\S]*>hours<\/text>[\s\S]*>30<\/text>/);
    assert.equal((svgOf(w).match(/>–<\/text>/g) ?? []).length, 3);
    // The page's own background, then one box: Days only.
    assert.equal((svgOf({ ...w, options: { shows: "days" } }).match(/<rect /g) ?? []).length, 2);
    assert.deepEqual(WIDGETS.countdown.options.shows.modes, ["designhub", "social"]);
    assert.ok(!("shows" in (blankWidget(WIDGETS.countdown, "c").options ?? {})), "a new web countdown keeps its bytes");
    assert.match(read("src/design/ui/CanvasParts.tsx"), /annotate: true, measure: browserMeasure\(\), now: Date\.now\(\)/);
  });
  test("a mockup puts your Brand kit logo (or a picture) on a van, a shirt, a yard sign, a business card or a phone", () => {
    assert.deepEqual(MOCKUP_THINGS.map((t) => t.label), ["Van", "Shirt", "Yard sign", "Business card", "Phone"]);
    const c = compileCanvas(docOf([{ id: "m", type: "mockup", content: {}, options: { thing: "shirt", color: "#123456" }, frame: { x: 0, y: 0, w: 400, h: 280 } }]), { kit });
    assert.match(c.svg, /fill="#123456"/);
    assert.match(c.svg, /<image href="https:\/\/x\.test\/logo\.png"/);
    const own = compileCanvas(docOf([{ id: "m", type: "mockup", content: { image: { src: "https://x.test/pic.png", alt: "" } }, options: { thing: "sign" }, frame: { x: 0, y: 0, w: 400, h: 280 } }]), { kit });
    assert.match(own.svg, /<image href="https:\/\/x\.test\/pic\.png"/);
  });
});

describe("Draw: pen, marker, highlighter, eraser, color, thickness, see-through (row B, piece 10)", () => {
  test("the Drawing widget's tools are in its right panel", () => {
    const o = WIDGETS.drawing.options;
    assert.deepEqual(DRAW_TOOLS.map((t) => t.label), ["Pen", "Marker", "Highlighter", "Eraser"]);
    for (const k of ["tool", "color", "width", "see", "smooth"]) assert.ok(o[k], k);
    assert.equal(o.see.label, "See-through (%)");
    assert.equal(o.smooth.label, "Smooth my lines");
    assert.ok(widgetsForStudio("canvas").some((d) => d.type === "drawing"));
  });
  test("a stroke is kept as shares of the box, smoothed when asked; the canvas draws it stretched to the box", () => {
    const s = makeStroke([[0, 0], [500, 1000], [1000, 0]], { tool: "pen", color: "#ff0000", width: 4, see: 0, smooth: false });
    assert.equal(s.pts, "0 0 500 1000 1000 0");
    assert.ok(pointsOf(makeStroke([[0, 0], [500, 1000], [1000, 0]], { tool: "pen", color: "#f00", width: 4, see: 0, smooth: true }).pts).length > 3);
    assert.deepEqual(smoothPoints([[0, 0], [10, 10]]), [[0, 0], [10, 10]]);
    const svg = svgOf({ id: "d", type: "drawing", content: { strokes: [s] }, frame: { x: 0, y: 0, w: 200, h: 100 } });
    assert.match(svg, /<path d="M0 0L100 100L200 0" fill="none" stroke="#ff0000" stroke-width="4" stroke-linecap="round"/);
  });
  test("a marker is thicker; a highlighter is see-through; See-through lightens any line", () => {
    const hl = makeStroke([[0, 0], [1000, 0]], { tool: "highlighter", color: "#ffff00", width: 4, see: 0, smooth: false });
    assert.match(svgOf({ id: "d", type: "drawing", content: { strokes: [hl] }, frame: { x: 0, y: 0, w: 100, h: 100 } }), /stroke-width="10" stroke-linecap="square" stroke-linejoin="round" stroke-opacity="0\.5"/);
    const seen = makeStroke([[0, 0], [1000, 0]], { tool: "pen", color: "#000", width: 4, see: 50, smooth: false });
    assert.match(svgOf({ id: "d", type: "drawing", content: { strokes: [seen] }, frame: { x: 0, y: 0, w: 100, h: 100 } }), /stroke-opacity="0\.5"/);
  });
  test("the eraser takes away the lines it touches", () => {
    const a = makeStroke([[0, 0], [100, 0]], { tool: "pen", color: "#000", width: 4, see: 0, smooth: false });
    const b = makeStroke([[0, 900], [100, 900]], { tool: "pen", color: "#000", width: 4, see: 0, smooth: false });
    assert.deepEqual(eraseStrokes([a, b], [[50, 905]], 20), [a]);
    assert.deepEqual(strokesOf({ content: { strokes: [a, { pts: "" }, null] } }), [a]);
  });
  test("the stage draws while a Drawing is selected and Draw is on; Shift makes a straight line", () => {
    const parts = read("src/design/ui/CanvasParts.tsx");
    assert.match(parts, /data-testid="ds-draw-layer"/);
    assert.match(parts, /setPts\(e\.shiftKey \? \[pts\[0\], p\] : \[\.\.\.pts, p\]\)/);
    const b = read("src/design/ui/DesignBuilder.tsx");
    assert.match(b, /if \(!dw \|\| dw\.type !== "drawing" \|\| !drawOn \|\| !dw\.frame\) return null;/);
    for (const id of ["ds-drawing-draw", "ds-drawing-move", "ds-drawing-clear"]) assert.match(b, new RegExp(id));
  });
});

describe("Photo: pull the subject out (row B, piece 5, one of its four)", () => {
  test("Image > Change it with AI > Pull the subject out: the background removal, the cut-out as its own Image over the first", () => {
    const b = read("src/design/ui/DesignBuilder.tsx");
    assert.match(b, /<Group title="Change it with AI" testId="ds-change-with-ai">\s*<RemoveBackgroundField subject /);
    assert.match(b, /const r = duplicateNode\(site, page, w\.id\);\s*let s2 = setSlot\(r\.site, page, r\.id, "image", img as unknown as SlotValue\);/);
    const t = read("src/design/ui/ImageTools.tsx");
    assert.match(t, /data-testid=\{subject \? "ds-subject-out-run" : "ds-remove-bg-run"\}/);
    assert.match(t, /The subject becomes its own Image over this one/);
  });
});
