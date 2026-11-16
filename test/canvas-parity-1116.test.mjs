// test/canvas-parity-1116.test.mjs — Canvas Studio full parity (the approved
// mockup walks/MOCKUP_CANVAS_STUDIO_2026-11-11.html, ledger row A1; build of
// 16 Nov 2026). Each describe names the checklist row it builds.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { compileCanvas } from "../src/design/canvas.ts";
import { caseOf, listed, wavePath, TEXT_SHAPE_CHOICES } from "../src/design/canvasText.ts";
import { DEFAULT_THEME } from "../src/design/schema.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";
import { SHAPE_KINDS, shapeChoices } from "../src/design/shapes.ts";
import { imageLook, presetFilterParts, FILTER_CHOICES } from "../src/design/imageTools.ts";
import { patternSvg, patternOptionsFromScene } from "../src/design/patterns.ts";
import { sceneToSite, OLD_EDITOR_ONLY } from "../src/design/fromScene.ts";
import { toolOn } from "../src/design/tools.ts";
import { nextCase, nextList } from "../src/design/ui/StyleControls.tsx";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

export const docOf = (widgets, extra = {}) => ({
  schema: "ia-design", version: 1, mode: "designhub", id: "d", title: "T",
  size: { width: 1080, height: 1080, unit: "px" }, theme: DEFAULT_THEME,
  sections: [{ id: "s", columns: [{ id: "c", widgets }] }], ...extra,
});
const svgOf = (w) => compileCanvas(docOf([w])).svg;
const heading = (style = {}, options = {}, text = "Spring Clean-Up Special") => ({ id: "h", type: "heading", content: { text }, options, style: { base: style }, frame: { x: 10, y: 10, w: 600, h: 200 } });

describe("Text: bold, italic, underline, strike, case, lists, alignment, line and letter spacing (row E, piece 3)", () => {
  test("italic draws the words in italic", () => {
    assert.match(svgOf(heading({ fontStyle: "italic" })), /<text [^>]*font-style="italic"/);
    assert.doesNotMatch(svgOf(heading({})), /font-style/);
  });
  test("underline and strike draw a line under or through each line of words, in their color", () => {
    const u = svgOf(heading({ textDecoration: "underline", color: "#ff0000" }));
    const s = svgOf(heading({ textDecoration: "line-through", color: "#ff0000" }));
    const plain = svgOf(heading({ color: "#ff0000" }));
    assert.match(u, /<rect x="[\d.]+" y="[\d.]+" width="[\d.]+" height="[\d.]+" fill="#ff0000"\/>/);
    assert.match(s, /<rect [^>]*fill="#ff0000"\/>/);
    assert.doesNotMatch(plain, /<rect x="[\d.]+" y="[\d.]+" width="[\d.]+" height="[\d.]+" fill="#ff0000"\/>/);
    // The underline sits below the strike line.
    const y = (svg) => Number(/<rect x="[\d.]+" y="([\d.]+)"[^>]*fill="#ff0000"/.exec(svg)[1]);
    assert.ok(y(u) > y(s));
  });
  test("capitals: ALL CAPS, lowercase and Title Case", () => {
    assert.equal(caseOf("spring clean-up", "uppercase"), "SPRING CLEAN-UP");
    assert.equal(caseOf("Spring Clean-Up", "lowercase"), "spring clean-up");
    assert.equal(caseOf("spring clean-up special", "capitalize"), "Spring Clean-Up Special");
    assert.match(svgOf(heading({ textTransform: "lowercase" }, {}, "SPRING")), />spring</);
    assert.match(svgOf(heading({ textTransform: "capitalize" }, {}, "spring sale")), />Spring Sale</);
  });
  test("lists: a bullet or the line's number in front of each line", () => {
    assert.equal(listed("Free estimate\nInsured crews", "bullet"), "• Free estimate\n• Insured crews");
    assert.equal(listed("Free estimate\n\nInsured crews", "number"), "1. Free estimate\n\n2. Insured crews");
    assert.equal(listed("as it is", undefined), "as it is");
  });
  test("the type buttons step through the capitals and the lists", () => {
    assert.deepEqual([nextCase(undefined), nextCase("uppercase"), nextCase("lowercase"), nextCase("capitalize")], ["uppercase", "lowercase", "capitalize", undefined]);
    assert.deepEqual([nextList(undefined), nextList("bullet"), nextList("number")], ["bullet", "number", undefined]);
  });
  test("the canvas's Typography has B, I, U, S, aA and List, and its Style and Line selects", () => {
    const src = read("src/design/ui/StyleControls.tsx");
    assert.match(src, /\{canvas && <CanvasTypeButtons st=\{st\} set=\{set\} \/>\}/);
    for (const id of ["bold", "italic", "underline", "strike", "case", "list"]) assert.match(src, new RegExp(`data-testid="ds-type-${id}"`));
    assert.doesNotMatch(src, /!canvas && <Choice label="Style"/);
    assert.doesNotMatch(src, /!canvas && <Choice label="Line"/);
  });
});

describe("Text: vertical text, text on a custom path (row B, piece 3)", () => {
  test("More shapes is a Text control of Heading, Text and Text mark, on in the canvas studios only, shown while Curve is Straight", () => {
    for (const t of ["heading", "text", "text-mark"]) {
      const o = WIDGETS[t].options.textShape;
      assert.ok(o, t);
      assert.equal(o.label, "More shapes: vertical, on a path");
      assert.deepEqual(o.when, { key: "curve", is: ["none"] });
    }
    assert.deepEqual(TEXT_SHAPE_CHOICES.map((c) => c.value), ["none", "vertical", "wave"]);
    assert.ok(toolOn("canvas", "text-shapes") && toolOn("media", "text-shapes"));
    assert.ok(!toolOn("website", "text-shapes") && !toolOn("email", "text-shapes"));
  });
  test("vertical puts one letter under another, centered", () => {
    const svg = svgOf(heading({}, { textShape: "vertical" }, "OPEN"));
    assert.equal((svg.match(/<tspan x="300"/g) ?? []).length, 4);
    assert.match(svg, /text-anchor="middle"/);
  });
  test("on a path runs the words along a wave", () => {
    const svg = svgOf(heading({}, { textShape: "wave", pathAmount: 80 }, "Fresh mulch"));
    assert.match(svg, /<path id="wv-h" d="M0 [\d.]+Q[^"]+T[^"]+"/);
    assert.match(svg, /<textPath href="#wv-h"[^>]*>Fresh mulch<\/textPath>/);
    assert.match(wavePath(400, 200, 40, 50), /^M0 100Q50 [\d.]+ 100 100T200 100T300 100T400 100$/);
  });
  test("Curve wins over More shapes", () => {
    const svg = svgOf(heading({}, { textShape: "wave", curve: "up" }, "Arc"));
    assert.match(svg, /id="cv-h"/);
    assert.doesNotMatch(svg, /wv-h/);
  });
});

describe("Photo: Filters (ready looks) and two-color looks (row B, piece 4)", () => {
  test("Filter is a control of the Image, after Adjust, in the canvas studios", () => {
    const keys = Object.keys(WIDGETS.image.options);
    assert.ok(keys.indexOf("filterLook") > keys.indexOf("vignette"));
    assert.equal(WIDGETS.image.options.filterLook.section, "Filters");
    assert.deepEqual(FILTER_CHOICES.map((c) => c.label), ["None", "Warm", "Cool", "Faded", "Dramatic", "Black and white", "Sepia", "Two colors (your brand)"]);
    assert.ok(toolOn("canvas", "image-filters"));
  });
  test("each look is an SVG filter on the picture; two colors maps dark to the first and light to the second", () => {
    for (const p of ["warm", "cool", "faded", "dramatic", "bw", "sepia", "duo"]) assert.ok(presetFilterParts(p, ["#000000", "#ffffff"]).length > 0, p);
    assert.deepEqual(presetFilterParts("", undefined), []);
    const duo = presetFilterParts("duo", ["#ff0000", "#0000ff"]).join("");
    assert.match(duo, /<feFuncR type="table" tableValues="1 0"\/>/);
    assert.match(duo, /<feFuncB type="table" tableValues="0 1"\/>/);
    const look = imageLook({ filterLook: "bw" });
    assert.equal(look.adjust.preset, "bw");
    const svg = svgOf({ id: "p", type: "image", content: { image: { src: "https://x.test/a.jpg", alt: "" } }, options: { filterLook: "sepia" }, frame: { x: 0, y: 0, w: 300, h: 200 } });
    assert.match(svg, /<filter id="fx-p"[^>]*><feColorMatrix type="matrix" values="0.393/);
  });
});

describe("Photo: shadows (drop, glow, outline, curved), corner rounding, border, see-through (rows E, piece 4)", () => {
  const pic = (style) => svgOf({ id: "p", type: "image", content: { image: { src: "https://x.test/a.jpg", alt: "" } }, style: { base: style }, frame: { x: 0, y: 0, w: 300, h: 200 } });
  test("nothing set: the picture as it always was", () => {
    assert.doesNotMatch(pic({}), /psh-|pcv-|stroke=/);
  });
  test("a border follows the rounded corners", () => {
    assert.match(pic({ radius: 20, border: { width: 6, color: "#00ff00" } }), /<rect x="3" y="3" width="294" height="194" rx="17" fill="none" stroke="#00ff00" stroke-width="6"\/>/);
  });
  test("drop, glow and outline are a filter around the picture; curved is a soft curve under it", () => {
    assert.match(pic({ pictureShadow: "drop" }), /<filter id="psh-p"[^>]*><feDropShadow dx="0" dy="[\d.]+"[^>]*flood-opacity="0.35"/);
    assert.match(pic({ pictureShadow: "glow" }), /<feDropShadow dx="0" dy="0"/);
    assert.match(pic({ pictureShadow: "outline" }), /<feMorphology in="SourceAlpha" operator="dilate"/);
    assert.match(pic({ pictureShadow: "curved" }), /<filter id="pcv-p"[^>]*><feGaussianBlur[^>]*\/><\/filter><\/defs><path d="M24 [\d.]+Q150/);
  });
  test("the Image's Style tab has Frame and corners and Shadow on a canvas", () => {
    const src = read("src/design/ui/DesignBuilder.tsx");
    assert.match(src, /isCanvas && w\?\.type === "image" && toolOn\(studioId, "image-style"\)/);
    assert.match(src, /<Group title="Frame and corners" testId="ds-picture-corners">/);
    assert.match(src, /choices=\{\[\["", "None"\], \["drop", "Drop"\], \["glow", "Glow"\], \["outline", "Outline"\], \["curved", "Curved"\]\]\}/);
  });
});

describe("Shapes: the full set, 60+ with more banners, bubbles and blobs (row E, piece 2)", () => {
  test("more than 60 shapes, each with its own name, every path one closed drawing", () => {
    assert.ok(SHAPE_KINDS.length >= 60, String(SHAPE_KINDS.length));
    assert.equal(new Set(SHAPE_KINDS.map((s) => s.value)).size, SHAPE_KINDS.length);
    assert.equal(new Set(SHAPE_KINDS.map((s) => s.label)).size, SHAPE_KINDS.length);
    for (const s of SHAPE_KINDS) if (s.d) assert.match(s.d, /^M[\d. ]/, s.value);
    for (const v of ["ribbon", "curved-banner", "bubble-round", "callout", "thought", "blob4", "blob5", "blob6", "starburst", "cloud"]) assert.ok(SHAPE_KINDS.some((s) => s.value === v), v);
    // review/1117: plus Media Studio's Combined shape, a choice only where its tool (logo-tools) is on.
    assert.equal(WIDGETS.shape.options.kind.choices.filter((c) => !c.tool).length, shapeChoices().length);
  });
  test("a new shape draws on the canvas", () => {
    assert.match(svgOf({ id: "s", type: "shape", content: {}, options: { kind: "cloud", fill: "#123456" }, frame: { x: 0, y: 0, w: 200, h: 100 } }), /<path d="M25 85 C10 85/);
  });
});

describe("Pattern fills (fromScene OLD_EDITOR_ONLY)", () => {
  test("a Shape's Pattern draws its fill, the pattern's ink over it, and keeps its tile size on a stretched path", () => {
    const svg = svgOf({ id: "s", type: "shape", content: {}, options: { kind: "heart", fill: "#111111", pattern: "dots", patternColor: "#ffffff", patternSize: 20 }, frame: { x: 0, y: 0, w: 400, h: 200 } });
    assert.match(svg, /<pattern id="pt-s" patternUnits="userSpaceOnUse" width="20" height="20" patternTransform="scale\(0.25 0.5\)"><circle cx="10" cy="10" r="5" fill="#ffffff"\/><\/pattern>/);
    assert.match(svg, /fill="#111111" stroke="none"\/><path [^>]*fill="url\(#pt-s\)"/);
    assert.match(patternSvg("x", "stripes", "#000", 12, 45), /patternTransform="rotate\(45\)"><rect x="0" y="0" width="6" height="12"/);
    assert.ok(WIDGETS.shape.options.pattern && toolOn("canvas", "pattern-fill"));
  });
  test("an old design's pattern comes across as the Shape's Pattern", () => {
    assert.deepEqual(patternOptionsFromScene({ kind: "stripe", colour: "#abcdef", size: 12, angle: 30 }), { pattern: "stripes", patternColor: "#abcdef", patternSize: 12, patternAngle: 30 });
    assert.equal(patternOptionsFromScene({ kind: "zigzag" }), null);
  });
});

describe("Flipping words and shapes; italic, underline and strike from the old editor (fromScene OLD_EDITOR_ONLY)", () => {
  test("a flipped frame mirrors the drawing inside it", () => {
    const svg = svgOf({ id: "s", type: "shape", content: {}, options: { kind: "arrow" }, frame: { x: 0, y: 0, w: 200, h: 100, flipH: true } });
    assert.match(svg, /<g transform="translate\(200 0\) scale\(-1 1\)">/);
    assert.match(read("src/design/ui/DesignBuilder.tsx"), /flip=\{toolOn\(studioId, "flip-any"\) && w\.type !== "image" && w\.type !== "frame"\}/);
  });
  test("an old design keeps its flipped words and shapes, its italic and underline, and the list says only what is still missing", () => {
    const r = sceneToSite({ version: 1, width: 500, height: 500, layers: [
      { id: "t", kind: "text", content: "Hi", x: 0, y: 0, w: 100, h: 40, italic: true, underline: true, flipH: true },
      { id: "s", kind: "shape", shape: "rect", fill: "#111111", x: 0, y: 0, w: 10, h: 10, flipV: true },
    ] }, { id: "d", title: "D", business: "B" });
    const ws = r.site.pages[0].sections[0].columns[0].widgets;
    assert.equal(ws[0].style.base.fontStyle, "italic");
    assert.equal(ws[0].style.base.textDecoration, "underline");
    assert.equal(ws[0].frame.flipH, true);
    assert.equal(ws[1].frame.flipV, true);
    assert.deepEqual(r.leftOut, []);
    assert.ok(!OLD_EDITOR_ONLY.some((x) => /Italic|Pattern|Flipping/.test(x)));
  });
});
