// test/canvas-parity-1116-page.test.mjs — Canvas Studio full parity, part 3:
// the approved Canvas mockup's page settings and arrange tools (ledger A1;
// build of 16 Nov 2026): Tidy up, layer names, Copy the look, Guides, Page
// notes, Document colors, Photo or pattern behind it, Styles, Layouts, Copy
// into other sizes, Download settings, Present, page grid, Fix contrast.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { compileCanvas, canvasPrintHtml } from "../src/design/canvas.ts";
import { DEFAULT_THEME } from "../src/design/schema.ts";
import { NEUTRAL_BRAND_KIT } from "../src/lib/brandKit.ts";
import {
  tidyFrames, layoutPage, applyDesignStyle, DESIGN_STYLES, fixContrast, documentColors, copyToSize, readyGuideLines,
  pagesPicked, cropMarksSvg, withPageExt, guidesOf, notesOf, downloadSettingsOf, marginOf, PAGE_LAYOUTS,
} from "../src/design/canvasPage.ts";
import { OLD_EDITOR_ONLY } from "../src/design/fromScene.ts";
import { toolOn } from "../src/design/tools.ts";
import { CANVAS_SIZES } from "../src/design/canvasSizes.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const docOf = (widgets, extra = {}) => ({
  schema: "ia-design", version: 1, mode: "designhub", id: "d", title: "Spring flyer",
  size: { width: 1000, height: 1000, unit: "px" }, theme: DEFAULT_THEME,
  sections: [{ id: "s", style: { base: { background: "#ffffff" } }, columns: [{ id: "c", widgets }] }], ...extra,
});
const siteOf = (...pages) => ({ schema: "ia-design-site", version: 1, id: "x", name: "Summit Lawn", theme: DEFAULT_THEME, header: [], footer: [], pages });
const W = (id, type, frame, extra = {}) => ({ id, type, content: {}, frame, ...extra });

describe("Arrange: tidy up and equal gaps in one click (row B, piece 7)", () => {
  test("Equal gaps spreads them along the way they run, keeping the first and the last", () => {
    const items = [{ id: "a", frame: { x: 0, y: 0, w: 100, h: 50 } }, { id: "b", frame: { x: 130, y: 0, w: 100, h: 50 } }, { id: "c", frame: { x: 500, y: 0, w: 100, h: 50 } }];
    assert.deepEqual(tidyFrames(items, "gaps"), { b: { x: 250 } });
    const down = [{ id: "a", frame: { x: 0, y: 0, w: 50, h: 100 } }, { id: "b", frame: { x: 0, y: 400, w: 50, h: 100 } }, { id: "c", frame: { x: 0, y: 150, w: 50, h: 100 } }];
    assert.deepEqual(tidyFrames(down, "gaps"), { c: { y: 200 } });
  });
  test("Match widths and heights take the first one's, keeping each one's middle", () => {
    const items = [{ id: "a", frame: { x: 0, y: 0, w: 200, h: 80 } }, { id: "b", frame: { x: 300, y: 0, w: 100, h: 40 } }];
    assert.deepEqual(tidyFrames(items, "widths"), { b: { w: 200, x: 250 } });
    assert.deepEqual(tidyFrames(items, "heights"), { b: { h: 80, y: -20 } });
    assert.deepEqual(tidyFrames(items.slice(0, 1), "gaps"), {});
  });
  test("the Shift-click panel has Tidy up on Canvas Studio", () => {
    const parts = read("src/design/ui/CanvasParts.tsx");
    for (const id of ["ds-tidy-gaps", "ds-tidy-widths", "ds-tidy-heights"]) assert.match(parts, new RegExp(`"${id}"`));
    assert.match(read("src/design/ui/DesignBuilder.tsx"), /onTidy=\{isCanvas && toolOn\(studioId, "canvas-page"\) && doc \? \(how\) => \{[^}]*tidyFrames\(items, how\)/);
  });
});

describe("Arrange: layers rename; copy the look, paste the look (rows E, piece 7)", () => {
  test("a layer is renamed with a double-click; the Advanced tab has This widget > Name and Copy the look", () => {
    const parts = read("src/design/ui/CanvasParts.tsx");
    assert.match(parts, /onDoubleClick=\{\(\) => onRename && setNaming/);
    assert.match(parts, /data-testid="ds-layer-name"/);
    const b = read("src/design/ui/DesignBuilder.tsx");
    assert.match(b, /onRename=\{\(id, name\) => commit\(renameWidget\(site, page, id, name\)\)\}/);
    assert.match(b, /data-testid="ds-copy-look-copy" onClick=\{\(\) => doCopy\(w\.id\)\}>Copy the look</);
    assert.match(b, /data-testid="ds-copy-look-paste" disabled=\{!clipKind\} onClick=\{\(\) => doPasteStyle\(w\.id\)\}>Paste the look</);
    assert.match(b, /data-testid="ds-widget-name-input"/);
  });
});

describe("Arrange: rulers, preset guides; margins, bleed and the cut-off zone (rows B and E, piece 7)", () => {
  test("ready guides: 3 columns, 12 columns, 3 by 3", () => {
    assert.deepEqual(readyGuideLines("3-columns", 900, 600), { x: [300, 600], y: [] });
    assert.equal(readyGuideLines("12-columns", 1200, 600).x.length, 11);
    assert.deepEqual(readyGuideLines("3x3", 900, 600), { x: [300, 600], y: [200, 400] });
    assert.deepEqual(readyGuideLines("", 900, 600), { x: [], y: [] });
  });
  test("margins: the print size's own, else 5% of the short side", () => {
    assert.equal(marginOf(docOf([])), 50);
    assert.equal(marginOf(docOf([], { size: { width: 8.5, height: 11, unit: "in", bleed: 0.125, margin: 0.75 } })), 72);
  });
  test("the guides are kept on the page and drawn on the stage only (never in a download)", () => {
    const s = withPageExt(siteOf(docOf([])), 0, "guides", { rulers: true, ready: "3x3" });
    assert.deepEqual(guidesOf(s.pages[0]), { rulers: true, ready: "3x3" });
    assert.doesNotMatch(compileCanvas(s.pages[0]).svg, /EC4899|guide/i);
    const parts = read("src/design/ui/CanvasParts.tsx");
    for (const id of ["ds-guide-margins", "ds-guide-bleed", "ds-guide-line", "ds-guide-rulers"]) assert.match(parts, new RegExp(id));
    assert.equal(guidesOf(withPageExt(s, 0, "guides", {}).pages[0]).rulers, undefined);
  });
});

describe("Pages: page notes; all pages in a grid (rows E, pieces 7 and 8)", () => {
  test("notes are kept on the page", () => {
    const s = withPageExt(siteOf(docOf([])), 0, "notes", "Use the matte stock");
    assert.equal(notesOf(s.pages[0]), "Use the matte stock");
    assert.equal(withPageExt(s, 0, "notes", "").pages[0].ext, undefined);
  });
  test("the page strip has Grid, which opens every page; Present full screen shows them in turn", () => {
    const parts = read("src/design/ui/CanvasParts.tsx");
    assert.match(parts, /data-testid="ds-canvas-page-grid" onClick=\{onGrid\}>Grid</);
    assert.match(parts, /export function CanvasPageGrid/);
    assert.match(parts, /export function CanvasPresent/);
    assert.match(parts, /requestFullscreen/);
    assert.match(read("src/design/ui/CanvasPagePanel.tsx"), /data-testid="ds-present-open" onClick=\{onPresent\}>Present full screen</);
  });
});

describe("Color: document colors; page background photo or pattern (rows E, piece 6)", () => {
  test("the colors the design already uses, most used first", () => {
    const s = siteOf(docOf([W("a", "shape", { x: 0, y: 0, w: 10, h: 10 }, { options: { fill: "#ff0000" } }), W("b", "heading", { x: 0, y: 0, w: 10, h: 10 }, { style: { base: { color: "#ff0000" } } }), W("c", "line", { x: 0, y: 0, w: 10, h: 10 }, { options: { color: "#00ff00" } })]));
    assert.deepEqual(documentColors(s), ["#FF0000", "#FFFFFF", "#00FF00"]);
    const sc = read("src/design/ui/StyleControls.tsx");
    assert.match(sc, /This design's colors/);
    assert.match(read("src/design/ui/DesignBuilder.tsx"), /<DocumentColors\.Provider value=\{docColors\}>/);
  });
  test("a photo behind the page covers it; a pattern lies over the page's color", () => {
    const photo = compileCanvas(docOf([], { sections: [{ id: "s", style: { base: { background: "#ffffff", backgroundImage: { src: "https://x.test/bg.jpg", alt: "" } } }, columns: [{ id: "c", widgets: [] }] }] }));
    assert.match(photo.svg, /<rect x="0" y="0" width="1000" height="1000" fill="#ffffff"\/><image href="https:\/\/x\.test\/bg\.jpg" x="0" y="0" width="1000" height="1000" preserveAspectRatio="xMidYMid slice"\/>/);
    assert.deepEqual(photo.images, ["https://x.test/bg.jpg"]);
    const pat = compileCanvas(docOf([], { sections: [{ id: "s", style: { base: { background: "#000000", bgPattern: { kind: "dots", color: "#ffffff", size: 20 } } }, columns: [{ id: "c", widgets: [] }] }] }));
    assert.match(pat.svg, /<pattern id="page-pt" patternUnits="userSpaceOnUse" width="20" height="20"><circle cx="10" cy="10" r="5" fill="#ffffff"\/><\/pattern><\/defs><rect x="0" y="0" width="1000" height="1000" fill="url\(#page-pt\)"\/>/);
    assert.doesNotMatch(compileCanvas(docOf([])).svg, /page-pt|<image/);
    assert.match(read("src/design/ui/CanvasPagePanel.tsx"), /Photo or pattern behind it/);
  });
});

describe("Templates: Styles, a palette and a font pair for the whole design, shuffle (row B, piece 6)", () => {
  test("the mockup's four styles", () => {
    assert.deepEqual(DESIGN_STYLES.map((s) => s.label), ["Your brand", "Warm", "Bold serif and clean", "Rounded and friendly"]);
  });
  test("a style colors the page, the words and the shapes on every page; clicking again shuffles", () => {
    const s = siteOf(docOf([W("h", "heading", { x: 0, y: 0, w: 10, h: 10 }), W("t", "text", { x: 0, y: 0, w: 10, h: 10 }), W("a", "shape", { x: 0, y: 0, w: 10, h: 10 }), W("b", "shape", { x: 0, y: 0, w: 10, h: 10 })]), docOf([W("h2", "heading", { x: 0, y: 0, w: 10, h: 10 })]));
    const once = applyDesignStyle(s, "serif");
    const ws = once.pages[0].sections[0].columns[0].widgets;
    assert.equal(once.pages[0].sections[0].style.base.background, "#F6F1E4");
    assert.equal(ws[0].style.base.fontFamily, "Georgia, 'Times New Roman', serif");
    assert.equal(ws[1].style.base.fontFamily, "Arial, Helvetica, sans-serif");
    assert.deepEqual([ws[2].options.fill, ws[3].options.fill], ["#2F7D4F", "#E9B44C"]);
    assert.equal(once.pages[1].sections[0].columns[0].widgets[0].style.base.color, "#16352A");
    const twice = applyDesignStyle(s, "serif", 1).pages[0].sections[0].columns[0].widgets;
    assert.deepEqual([twice[2].options.fill, twice[3].options.fill], ["#E9B44C", "#2F7D4F"]);
    assert.equal(applyDesignStyle(s, "brand").pages[0].sections[0].columns[0].widgets[0].style.base.fontFamily, "heading");
  });
});

describe("Templates: layouts for the current page (row B, piece 11)", () => {
  const page = () => docOf([
    W("ph", "image", { x: 100, y: 500, w: 600, h: 300 }), W("small", "image", { x: 0, y: 0, w: 50, h: 50 }),
    W("h", "heading", { x: 50, y: 50, w: 800, h: 120 }), W("t", "text", { x: 50, y: 200, w: 700, h: 100 }), W("q", "qr-code", { x: 800, y: 850, w: 120, h: 120 }),
  ]);
  test("the mockup's three layouts", () => assert.deepEqual(PAGE_LAYOUTS.map((l) => l.label), ["Photo top", "Photo left", "Full photo"]));
  test("Photo top: the biggest picture across the top half, the words stacked under it in reading order", () => {
    const r = layoutPage(page(), "photo-top");
    assert.equal(r.photo, "ph");
    assert.deepEqual(r.patches.ph, { x: 0, y: 0, w: 1000, h: 500, rotate: undefined });
    assert.ok(r.patches.h.y < r.patches.t.y && r.patches.t.y < r.patches.q.y);
    assert.ok(r.patches.h.y >= 500);
    assert.equal(r.patches.small, undefined, "a small picture stays where it is");
  });
  test("Photo left and Full photo", () => {
    assert.deepEqual(layoutPage(page(), "photo-left").patches.ph, { x: 0, y: 0, w: 500, h: 1000, rotate: undefined });
    assert.ok(layoutPage(page(), "photo-left").patches.h.x >= 500);
    assert.deepEqual(layoutPage(page(), "full-photo").patches.ph, { x: 0, y: 0, w: 1000, h: 1000, rotate: undefined });
  });
  test("no picture: nothing to arrange", () => assert.equal(layoutPage(docOf([W("h", "heading", { x: 0, y: 0, w: 1, h: 1 })]), "photo-top"), null));
});

describe("Resize: copy into several sizes at once, with smart refit (row E, piece 13); Smart Resize, Brand Sync, Fix contrast (OLD_EDITOR_ONLY)", () => {
  test("every page refit to the new size, named for it", () => {
    const s = siteOf(docOf([W("h", "heading", { x: 0, y: 0, w: 1000, h: 100 }, { style: { base: { fontSize: 40 } } })]), docOf([]));
    const story = CANVAS_SIZES.find((x) => x.id === "story");
    const c = copyToSize(s, story.size, story.label);
    assert.equal(c.pages[0].title, "Spring flyer (Story)");
    assert.deepEqual([c.pages[0].size.width, c.pages[0].size.height, c.pages[1].size.height], [1080, 1920, 1920]);
    const h = c.pages[0].sections[0].columns[0].widgets[0];
    assert.deepEqual([h.frame.w, h.style.base.fontSize], [1080, 43]);
    assert.equal(s.pages[0].size.width, 1000, "the design itself is unchanged");
    const panel = read("src/design/ui/CanvasPagePanel.tsx");
    assert.match(panel, /await saveCopy\(copyToSize\(site, s\.size, s\.label\)\)/);
    assert.match(read("src/design/ui/DesignBuilder.tsx"), /saveCopy=\{\(s\) => saveDesign\(lumen, null, s\)\}/);
  });
  test("Fix contrast makes faint words dark or light, whichever reads on the page", () => {
    const d = docOf([W("h", "heading", { x: 0, y: 0, w: 10, h: 10 }, { style: { base: { color: "#eeeeee" } } }), W("t", "text", { x: 0, y: 0, w: 10, h: 10 }, { style: { base: { color: "#000000" } } })]);
    const fx = fixContrast(d, NEUTRAL_BRAND_KIT);
    assert.equal(fx.count, 1);
    const ws = fx.site(siteOf(d), 0).pages[0].sections[0].columns[0].widgets;
    assert.deepEqual([ws[0].style.base.color, ws[1].style.base.color], ["#111418", "#000000"]);
    assert.match(read("src/design/ui/DesignBuilder.tsx"), /data-testid="ds-fix-contrast-go"/);
  });
  test("the not-yet list is empty: Smart Resize (Copy into other sizes), Brand Sync (Styles > Your brand) and Fix contrast are built", () => {
    assert.deepEqual(OLD_EDITOR_ONLY, []);
  });
});

describe("Export: see-through PNG, size, JPG quality; print PDF with bleed and crop marks, pages to pick (rows E, piece 15)", () => {
  test("settings are kept with the design's first page", () => {
    const s = withPageExt(siteOf(docOf([])), 0, "download", { transparent: true, scale: 3, quality: 70, cropMarks: true, pages: "1, 3-4" });
    assert.deepEqual(downloadSettingsOf(s.pages[0]), { transparent: true, scale: 3, quality: 70, cropMarks: true, pages: "1, 3-4" });
  });
  test("pages to pick: all, this one, or the numbers typed", () => {
    assert.deepEqual(pagesPicked(undefined, 4, 2), [0, 1, 2, 3]);
    assert.deepEqual(pagesPicked("this", 4, 2), [2]);
    assert.deepEqual(pagesPicked("1, 3-4", 4, 0), [0, 2, 3]);
    assert.deepEqual(pagesPicked("9", 4, 1), [1]);
  });
  test("crop marks sit in the bleed at each corner; the print page without bleed is the trim size", () => {
    const m = cropMarksSvg(816, 1056, 12);
    assert.match(m, /^<path d="M12 0l0 9\.6M0 12l9\.6 0/);
    const d = docOf([], { size: { width: 8.5, height: 11, unit: "in", bleed: 0.125 } });
    assert.match(canvasPrintHtml(compileCanvas(d), d), /@page\{size:8\.75in 11\.25in/);
    assert.match(canvasPrintHtml(compileCanvas(d, { withBleed: false }), d, { bleed: false }), /@page\{size:8\.5in 11in/);
  });
  test("the exports read the settings: see-through PNG, the scale, the JPG quality, the PDF's pages, bleed and crop marks", () => {
    const parts = read("src/design/ui/CanvasParts.tsx");
    // review/1117: Media Studio's Download settings (the settings argument) win where they are given; else this design's.
    assert.match(parts, /transparent: kind === "png" && \(settings \? !!settings\.clear : !!dl\.transparent\)/);
    assert.match(parts, /const scale = print \? 300 \/ 96 : settings \? \(settings\.width \? settings\.width \/ Math\.max\(1, c\.width\) : settings\.scale\) : dl\.scale \?\? 2;/);
    assert.match(parts, /\(dl\.quality \?\? 92\) \/ 100/);
    assert.match(parts, /pagesPicked\(dl\.pages, every\.length/);
    assert.match(parts, /dl\.cropMarks && c\.box\.bleed > 0/);
    assert.match(read("src/design/ui/exporters.ts"), /type, Math\.max\(0\.1, Math\.min\(1, quality\)\)\)\)/);
  });
});

describe("the page settings are Canvas Studio's", () => {
  test("the canvas-page tool is on in Canvas Studio only; the panel is drawn in the mockup's order", () => {
    assert.ok(toolOn("canvas", "canvas-page"));
    for (const s of ["media", "website", "email", "document"]) assert.ok(!toolOn(s, "canvas-page"), s);
    const panel = read("src/design/ui/CanvasPagePanel.tsx");
    const order = ["Photo or pattern behind it", "Copy into other sizes", "Layouts for this page", ">Styles<", ">Guides<", ">Page notes<", ">Download settings<", ">Share and present<"].map((t) => panel.indexOf(t));
    assert.ok(order.every((v) => v > 0), JSON.stringify(order));
    assert.deepEqual([...order].sort((a, b) => a - b), order);
  });
});
