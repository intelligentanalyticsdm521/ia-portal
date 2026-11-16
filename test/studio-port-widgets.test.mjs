// test/studio-port-widgets.test.mjs — the port of the older Creative Studio's
// tools into the one Design Studio (11 Nov 2026; Brandon failed Canvas and
// Media Studio for "a super cheap almost useless knockoff"). For each tool:
// it is in the registry and switched on for the studios that should have it
// (and off where the output cannot carry it), its control is in the right
// panel's config, and the compiled output (the canvas SVG and the web page)
// carries it. Presence is asserted, never only absence.
//
// Unit tests of the compilers, the registry and the panel tables: nothing
// here clicks the builder, so none of it is "driven".
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { compileCanvas, canvasPrintHtml, CANVAS_TYPES } from "../src/design/canvas.ts";
import { compilePage } from "../src/design/compile.ts";
import { normalizeDoc } from "../src/design/schema.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";
import { blankWidget, optionShown } from "../src/design/widgets/types.ts";
import { STUDIOS, widgetsForStudio } from "../src/design/studios.ts";
import { TOOLS, toolOn, toolsOf } from "../src/design/tools.ts";
import { SHAPE_KINDS, PATH_SHAPES, shapeD, cropD } from "../src/design/shapes.ts";
import { svgGradient, cssGradient } from "../src/design/gradients.ts";
import { TEXT_EFFECT_CHOICES, effectCss, effectPasses, curvePath } from "../src/design/textEffects.ts";
import { imageLook, adjustFilterSvg, REMOVE_BACKGROUND, pictureAfterRemoval, ratioBox } from "../src/design/imageTools.ts";
import { gridCells } from "../src/design/widgets/design.ts";
import { addCanvasPage, duplicateCanvasPage, deleteCanvasPage, moveCanvasPage, MAX_CANVAS_PAGES } from "../src/design/canvasPages.ts";
import { OLD_EDITOR_ONLY } from "../src/design/fromScene.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");

const THEME = { skin: "signal", scheme: "light", preset: "simple" };
const canvasDoc = (widgets, mode = "designhub", base = {}) => normalizeDoc({
  schema: "ia-design", version: 1, mode, id: "d", title: "D", theme: THEME, size: { width: 1000, height: 1000, unit: "px" },
  sections: [{ id: "canvas", style: { base }, columns: [{ id: "canvas-c1", widgets }] }],
});
const webDoc = (widgets, mode = "website") => normalizeDoc({ schema: "ia-design", version: 1, mode, id: "p", title: "P", theme: THEME, sections: [{ id: "s", columns: [{ id: "c", widgets }] }] });
const W = (type, id, options = {}, content, frame = { x: 0, y: 0, w: 400, h: 200 }, style) => {
  const b = blankWidget(WIDGETS[type], id);
  return { ...b, options: { ...(b.options ?? {}), ...options }, ...(content ? { content: { ...b.content, ...content } } : {}), frame, ...(style ? { style: { base: style } } : {}) };
};
const svgOf = (w, mode, base) => compileCanvas(canvasDoc(Array.isArray(w) ? w : [w], mode, base)).svg;
const web = (w, mode) => { const p = compilePage(webDoc(Array.isArray(w) ? w : [w], mode)); return { html: p.html, css: p.criticalCss + p.css }; };
const PIC = { src: "https://cdn.example.com/a.jpg", alt: "A van", width: 1200, height: 800, assetId: "abc123" };

/** The right panel's option filter, as DesignBuilder draws it (the source test below pins that it is this expression). */
const panelOptions = (studio, w) => {
  const def = WIDGETS[w.type];
  const mode = STUDIOS[studio].mode;
  return Object.entries(def.options ?? {}).filter(([, o]) => (!o.modes || o.modes.includes(mode)) && toolOn(studio, o.tool) && optionShown(w, def, o)).map(([k]) => k);
};
const offered = (studio) => widgetsForStudio(studio).map((d) => d.type);

describe("the tool registry: each tool built once, switched on per studio", () => {
  test("every tool names real studios, and the Media Studio logo subset has its tools on", () => {
    for (const t of Object.values(TOOLS)) for (const s of t.studios) assert.ok(STUDIOS[s], `${t.id}: ${s}`);
    for (const t of ["shapes-full", "gradient", "text-effects", "curve-text", "image-crop", "image-flip", "image-adjust", "remove-background"]) assert.ok(toolOn("media", t), `media: ${t}`);
    for (const t of ["shapes-full", "gradient", "text-effects", "curve-text", "image-crop", "image-flip", "image-adjust", "remove-background", "frame", "photo-grid", "chart", "pages"]) assert.ok(toolOn("canvas", t), `canvas: ${t}`);
    for (const t of ["shapes-full", "gradient", "text-effects", "curve-text", "image-crop", "image-flip", "image-adjust", "remove-background", "frame", "photo-grid", "chart"]) assert.ok(toolOn("website", t), `website: ${t}`);
    for (const t of ["shapes-full", "gradient", "image-crop", "image-flip", "image-adjust", "remove-background", "chart"]) assert.ok(toolOn("document", t), `document: ${t}`);
    // An email client drops SVG, CSS filters and gradients: only Remove background (a new picture) is on there.
    assert.deepEqual(toolsOf("email"), ["remove-background"]);
    assert.equal(toolOn("canvas", "no-such-tool"), false);
    assert.equal(toolOn("canvas", undefined), true);
  });

  test("the left list: Shape, Frame, Grid and Chart where their tools are on, and only there", () => {
    for (const t of ["shape", "frame", "photo-grid", "chart"]) assert.ok(offered("canvas").includes(t), `canvas offers ${t}`);
    for (const t of ["shape", "frame", "photo-grid", "chart"]) assert.ok(offered("website").includes(t), `website offers ${t}`);
    for (const t of ["shape", "frame", "photo-grid", "chart"]) assert.ok(offered("landing").includes(t), `landing offers ${t}`);
    for (const t of ["shape", "chart"]) assert.ok(offered("document").includes(t), `document offers ${t}`);
    for (const t of ["text-mark", "shape", "icon", "image"]) assert.ok(offered("media").includes(t), `media offers ${t}`);
    for (const t of ["frame", "photo-grid", "chart"]) assert.ok(!offered("media").includes(t), `media (the logo subset) does not offer ${t}`);
    for (const t of ["frame", "photo-grid", "chart", "shape"]) assert.ok(!offered("email").includes(t), `email does not offer ${t}`);
    for (const t of ["frame", "photo-grid", "chart"]) assert.ok(CANVAS_TYPES.has(t), `the canvas draws ${t}`);
    for (const t of ["frame", "photo-grid", "chart"]) assert.equal(WIDGETS[t].tool, t);
  });

  test("the panel filters every option by the studio's tools and by its `when` (DesignBuilder)", () => {
    const src = read("src/design/ui/DesignBuilder.tsx");
    // 16 Nov 2026 (Media Studio): an option under Style or Advanced (o.tab) leaves the Content tab; the same guards.
    assert.match(src, /Object\.entries\(def\.options\)\.filter\(\(\[, o\]\) => !o\.tab && \(!o\.modes \|\| o\.modes\.includes\(mode\)\) && toolOn\(studioId, o\.tool\) && optionShown\(w, def, o\)\)/);
    assert.match(src, /const widgets = s\.widgets|widgetsForStudio\(props\.studio\)/);
    assert.match(read("src/design/studios.ts"), /d\.modes\.includes\(s\.mode\) && toolOn\(id, d\.tool\)/);
  });

  test("a tool's controls stay out of a new widget's stored options (its bytes stay as they were)", () => {
    const h = blankWidget(WIDGETS.heading, "h1");
    // Level and Size, plus the Heading's own Highlight options (G5, 12 Nov 2026; Highlight: line, Underline draws in and Words draw in, 15 Nov 2026; not a tool's):
    // no Text effects or Curve.
    assert.deepEqual(Object.keys(h.options).sort(), ["hlAngle", "hlDraw", "hlFrom", "hlLine", "hlLook", "hlTo", "hlVia", "hlWipe", "level", "size"]);
    const img = blankWidget(WIDGETS.image, "i1");
    assert.ok(!("cropShape" in img.options) && !("brightness" in img.options));
    assert.equal(web(W("heading", "h1")).html, web({ id: "h1", type: "heading", content: { text: "Your heading" }, options: { level: "h2", size: "auto" } }).html);
  });
});

describe("1. Shapes: the full set", () => {
  test("the older studio's shapes are all here, each a closed 100 x 100 path, plus a banner and a chevron", () => {
    const want = ["octagon", "bubble", "halfcircle", "quartercircle", "parallelogram", "trapezoid", "slant", "wave", "wave2", "scallop", "diamond", "pentagon", "hexagon", "arrow", "arrowleft", "arrowup", "arrowdown", "banner", "chevron", "seal", "burst", "sparkle", "shield", "heart", "star", "blob1", "blob2", "blob3", "arch", "ring", "flag", "tag", "plus", "xmark"];
    const have = SHAPE_KINDS.map((s) => s.value);
    for (const k of want) assert.ok(have.includes(k), k);
    for (const s of PATH_SHAPES) assert.match(s.d, /^M[\d. ]/, s.value);
    assert.ok(SHAPE_KINDS.length >= 39);
    // The Shape widget's list is that set.
    // Plus Media Studio's Combined shape (Combine shapes and Outline to shape, 16 Nov 2026), listed only where the logo tools are on.
    assert.deepEqual(WIDGETS.shape.options.kind.choices.map((c) => c.value), [...have, "custom"]);
    assert.equal(WIDGETS.shape.options.kind.choices.find((c) => c.value === "custom").tool, "logo-tools");
    for (const m of ["designhub", "logo", "website", "document"]) assert.ok(WIDGETS.shape.modes.includes(m), m);
  });

  test("the panel offers the full set in Canvas, Media, Website and Document; Corner radius only on a rectangle", () => {
    for (const s of ["canvas", "media", "website", "document"]) {
      const opts = panelOptions(s, W("shape", "s1", { kind: "octagon" }));
      assert.ok(opts.includes("kind"), s);
      assert.ok(!opts.includes("radius"), `${s}: no corner radius on an octagon`);
      assert.ok(panelOptions(s, W("shape", "s1", { kind: "rect" })).includes("radius"), `${s}: corner radius on a rectangle`);
    }
  });

  test("the canvas draws each shape's own path, stretched to the frame; the web page draws it too", () => {
    const svg = svgOf(W("shape", "s1", { kind: "octagon", fill: "#ff0000" }));
    assert.ok(svg.includes(`<path d="${shapeD("octagon")}" transform="scale(4 2)" vector-effect="non-scaling-stroke" fill="#ff0000"`));
    assert.ok(svgOf(W("shape", "s2", { kind: "bubble" })).includes(shapeD("bubble")));
    const h = web(W("shape", "s3", { kind: "heart", fill: "#00ff00" })).html;
    assert.ok(h.includes(`<path d="${shapeD("heart")}"`));
    assert.match(h, /style="fill:#00ff00"/);
    // A plain rectangle on a web page keeps its old bytes.
    assert.match(web(W("shape", "s4")).html, /<rect width="100" height="60" rx="0" style="fill:var\(--ds-action\)"\/>/);
  });
});

describe("2. Gradients: linear and radial, for shapes, words and the page", () => {
  test("the gradient math: CSS angles, both kinds, theme variables as style on a web page", () => {
    assert.equal(svgGradient("g", { kind: "linear", from: "a", to: "b", angle: 90 }, (v) => v), '<linearGradient id="g" x1="0" y1="0.5" x2="1" y2="0.5"><stop offset="0" stop-color="a"/><stop offset="1" stop-color="b"/></linearGradient>');
    assert.match(svgGradient("g", { kind: "radial", from: "a", to: "b" }, (v) => v), /^<radialGradient id="g"/);
    assert.match(svgGradient("g", { kind: "linear", from: "a", to: "b" }, (v) => v, true), /style="stop-color:a"/);
    assert.equal(cssGradient({ kind: "radial", from: "a", to: "b" }, (v) => v), "radial-gradient(circle,a,b)");
  });

  test("a shape's fill: the panel shows the gradient controls where the tool is on, and both outputs carry it", () => {
    const w = W("shape", "s1", { kind: "star", fillType: "linear", fill: "#ff0000", fill2: "#0000ff", fillAngle: 90 });
    for (const s of ["canvas", "media", "website", "document"]) assert.ok(["fillType", "fill2", "fillAngle"].every((k) => panelOptions(s, w).includes(k)), s);
    assert.ok(!panelOptions("canvas", W("shape", "s1", { fillType: "radial" })).includes("fillAngle"), "no angle on a radial gradient");
    const svg = svgOf(w);
    assert.match(svg, /<linearGradient id="sg-s1"[^>]*><stop offset="0" stop-color="#ff0000"\/><stop offset="1" stop-color="#0000ff"\/><\/linearGradient>/);
    assert.match(svg, /fill="url\(#sg-s1\)"/);
    assert.match(svgOf(W("shape", "s2", { fillType: "radial", fill: "#111111", fill2: "#eeeeee" })), /<radialGradient id="sg-s2"/);
    const h = web(w).html;
    assert.match(h, /<linearGradient id="sg-s1"/);
    assert.match(h, /style="stop-color:#ff0000"/);
  });

  test("the words: a text gradient on the canvas and on a web page", () => {
    const st = { textGradient: { from: "#ff0000", to: "#0000ff", angle: 90 } };
    const svg = svgOf(W("heading", "h1", {}, { text: "Hello" }, undefined, st));
    assert.match(svg, /<linearGradient id="tg-h1"/);
    assert.match(svg, /fill="url\(#tg-h1\)"/);
    const p = compilePage(webDoc([{ ...W("heading", "h2", {}, { text: "Hi" }), style: { base: { textGradient: { from: "#ff0000", to: "#0000ff", kind: "radial" } } } }]));
    const css = p.criticalCss + p.css;
    assert.match(css, /background-image:radial-gradient\(circle,#ff0000,#0000ff\);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent/);
  });

  test("the page background: a canvas's gradient (This design > Background) and a web section's radial one", () => {
    const svg = svgOf([], "designhub", { background: "#ffffff", gradient: { from: "#000000", to: "#ffffff", kind: "radial" } });
    assert.match(svg, /<radialGradient id="page-bg"/);
    assert.match(svg, /<rect x="0" y="0" width="1000" height="1000" fill="url\(#page-bg\)"\/>/);
    const p = compilePage(normalizeDoc({ schema: "ia-design", version: 1, mode: "website", id: "p", title: "P", theme: THEME, sections: [{ id: "s", style: { base: { gradient: { from: "#000000", to: "#ffffff", kind: "radial" } } }, columns: [{ id: "c", widgets: [] }] }] }));
    assert.match(p.criticalCss + p.css, /background-image:radial-gradient\(circle,#000000,#ffffff\)/);
  });

  test("the controls: Text gradient in Style > Colors, Linear and Radial in the background, This design > Background", () => {
    const sc = read("src/design/ui/StyleControls.tsx");
    assert.match(sc, /export function TextGradientFields/);
    assert.match(sc, /\["radial", "Radial gradient"\]/);
    const src = read("src/design/ui/DesignBuilder.tsx");
    assert.match(src, /TEXT_GRADIENT_TYPES\.has\(w\.type\) && toolOn\(studioId, "gradient"\) && <TextGradientFields st=\{st\} set=\{set\} \/>/);
    assert.match(src, /toolOn\(studioId, "gradient"\)\s*\? <BackgroundFields st=\{doc!\.sections\[0\]\?\.style\?\.base \?\? \{\}\}/);
  });
});

describe("3. Text effects and Curve", () => {
  test("the effects: the older studio's seven, plus Glitch and Background; each one does something", () => {
    assert.deepEqual(TEXT_EFFECT_CHOICES.map((c) => c.value), ["none", "shadow", "lift", "hollow", "splice", "outline", "echo", "glitch", "neon", "background"]);
    for (const e of TEXT_EFFECT_CHOICES.map((c) => c.value).filter((v) => v !== "none")) assert.ok(effectCss(e, "").length > 0, e);
    // The older studio's numbers, kept: Echo is two copies at 0.13 and 0.065 of the size.
    assert.deepEqual(effectPasses("echo", 100, "#000").map((p) => [p.dx, p.opacity]), [[13, 0.25], [6.5, 0.45]]);
  });

  test("the controls sit under Text in the right panel, for Heading, Text and Text mark, in Canvas, Media and Website", () => {
    for (const t of ["heading", "text", "text-mark"]) for (const k of ["effect", "effectColor", "curve", "curveAmount"]) assert.equal(WIDGETS[t].options[k].section, "Text", `${t}.${k}`);
    for (const [s, t] of [["canvas", "heading"], ["canvas", "text"], ["media", "text-mark"], ["website", "heading"], ["website", "text"]]) {
      const opts = panelOptions(s, W(t, "x", { effect: "neon", curve: "up" }));
      for (const k of ["effect", "effectColor", "curve", "curveAmount"]) assert.ok(opts.includes(k), `${s} ${t} ${k}`);
    }
    assert.ok(!panelOptions("document", W("heading", "x")).includes("effect"), "not in Document Studio (its print does not carry them)");
    assert.ok(!panelOptions("canvas", W("heading", "x", { effect: "shadow" })).includes("effectColor"), "Shadow has no second color");
  });

  test("the canvas paints each effect", () => {
    const one = (effect, extra = {}) => svgOf(W("heading", "h1", { effect, ...extra }, { text: "Sale" }, { x: 0, y: 0, w: 600, h: 120 }, { fontSize: 100, color: "#111111" }));
    assert.match(one("shadow"), /<g transform="translate\(5 5\)" opacity="0\.35"><text [^>]*fill="#000000"/);
    assert.match(one("lift"), /<feGaussianBlur stdDeviation="6"\/>/);
    assert.match(one("hollow"), /fill="none" stroke="#111111" stroke-width="5"/);
    assert.match(one("splice"), /fill="none" stroke="#111111"/);
    assert.match(one("outline", { effectColor: "#ff0000" }), /fill="#111111" stroke="#ff0000" stroke-width="8"[^>]*paint-order="stroke"/);
    assert.match(one("echo"), /<g transform="translate\(13 13\)" opacity="0\.25">[\s\S]*<g transform="translate\(6\.5 6\.5\)" opacity="0\.45">/);
    assert.match(one("glitch"), /fill="#00E5FF"[\s\S]*fill="#FF2E88"/);
    assert.match(one("neon", { effectColor: "#00ffff" }), /<feGaussianBlur stdDeviation="34"\/>[\s\S]*fill="#00ffff"/);
    assert.match(one("background", { effectColor: "#fde047" }), /<rect [^>]*fill="#fde047"\/>/);
    // No effect: the words draw as they always did.
    assert.match(one("none"), /<g transform="translate\(0 0\)"><text [^>]*fill="#111111" text-anchor="start"><tspan x="0" dy="90">Sale<\/tspan><\/text><\/g>/);
    assert.doesNotMatch(one("none"), /<defs>|opacity=/);
  });

  test("a web page writes each effect as CSS on the widget's own rule", () => {
    const c = web(W("heading", "h1", { effect: "neon", effectColor: "#00ffff" }, { text: "Open" })).css;
    assert.match(c, /\.d-h1\{text-shadow:0 0 \.14em #00ffff,0 0 \.34em color-mix\(in srgb,#00ffff 55%,transparent\)\}/);
    assert.match(web(W("text", "t1", { effect: "hollow" })).css, /\.d-t1\{-webkit-text-fill-color:transparent;-webkit-text-stroke:\.05em currentColor\}/);
  });

  test("Curve: arc up, arc down and a full circle, on the canvas and on a web page; Text mark lettering in Media Studio", () => {
    assert.match(curvePath("up", 400, 200, 50, 40), /^M0 140A250 250 0 0 1 400 140$/);
    assert.match(curvePath("down", 400, 200, 50, 40), /^M0 40A250 250 0 0 0 400 40$/);
    assert.match(curvePath("circle", 400, 400, 50, 40), /^M200 360A160 160 0 1 1 200 40A160 160 0 1 1 200 360$/);
    const svg = svgOf(W("text-mark", "m1", { curve: "circle" }, { text: "Blue Heron" }, { x: 0, y: 0, w: 400, h: 400 }), "logo");
    assert.match(svg, /<path id="cv-m1" d="M200 /);
    assert.match(svg, /<textPath href="#cv-m1" xlink:href="#cv-m1" startOffset="50%">Blue Heron<\/textPath>/);
    const h = web(W("heading", "h1", { curve: "up", curveAmount: 60 }, { text: "Fresh Bread" }));
    assert.match(h.html, /<h2 class="ds-h[^"]*"><svg class="ds-curve" viewBox="0 0 1000 \d+" role="img" aria-label="Fresh Bread">/);
    assert.match(h.html, /<textPath href="#cv-h1" startOffset="50%">Fresh Bread<\/textPath>/);
    assert.match(h.css, /\.ds-curve\{display:block/);
  });
});

describe("4. Image tools: crop, straighten, flip, adjust, remove background", () => {
  const img = (options, frame = { x: 0, y: 0, w: 400, h: 300 }) => W("image", "i1", options, { image: PIC }, frame);

  test("the controls sit under Crop, Flip and Adjust in Canvas, Media, Website and Document; not in Email", () => {
    const want = { Crop: ["cropShape", "zoom", "panX", "panY", "straighten"], Flip: ["flipH", "flipV"], Adjust: ["brightness", "contrast", "saturation", "warmth", "tint", "tintAmount", "blur", "clarity", "vignette"] };
    for (const [sec, keys] of Object.entries(want)) for (const k of keys) assert.equal(WIDGETS.image.options[k].section, sec, k);
    for (const s of ["canvas", "media", "website", "document"]) {
      const opts = panelOptions(s, img({}));
      for (const k of Object.values(want).flat()) assert.ok(opts.includes(k), `${s}: ${k}`);
    }
    const mail = panelOptions("email", img({}));
    assert.ok(!mail.includes("cropShape") && !mail.includes("brightness"));
  });

  test("the canvas carries the crop to a shape, the free crop, the ratio, straighten, flips and every adjustment", () => {
    const svg = svgOf(img({ cropShape: "hexagon", zoom: 150, panX: 50, straighten: 10, flipH: true, brightness: 20, contrast: 10, saturation: -50, warmth: 40, tint: "#ff0000", tintAmount: 50, blur: 2, clarity: 60, vignette: 70 }));
    assert.match(svg, /<clipPath id="clip-i1"><path d="M25 7 H75/);
    assert.match(svg, /<g clip-path="url\(#clip-i1\)">/);
    assert.match(svg, /rotate\(10\)/);
    assert.match(svg, /scale\(-[\d.]+ [\d.]+\)/, "flipped left to right");
    assert.match(svg, /<feComponentTransfer><feFuncR type="linear" slope="1\.32" intercept="-0\.05"\/>/);
    assert.match(svg, /<feColorMatrix type="saturate" values="0\.5"\/>/);
    assert.match(svg, /<feColorMatrix type="matrix" values="1\.06 0 0 0 0 0 1 0 0 0 0 0 0\.94 0 0 0 0 0 1 0"\/>/);
    assert.match(svg, /<feConvolveMatrix order="3"/);
    assert.match(svg, /<feGaussianBlur stdDeviation="2"\/>/);
    assert.match(svg, /fill="#ff0000" opacity="0\.3" style="mix-blend-mode:color"/);
    assert.match(svg, /<radialGradient id="vg-i1"/);
    assert.match(svg, /filter="url\(#fx-i1\)"/);
    assert.match(svgOf(img({ flipV: true })), /scale\(1 -1\)/);
    const ratio = svgOf(img({ ratio: "1/1" }));
    assert.match(ratio, /<rect x="50" y="0" width="300" height="300"/, "a 1:1 crop of a 400 x 300 frame");
    assert.deepEqual(ratioBox(400, 300, "16/9"), { x: 0, y: 37.5, w: 400, h: 225 });
    // A picture with none of these draws as it always did.
    assert.equal(svgOf(img({})).includes("<clipPath"), false);
    assert.equal(adjustFilterSvg("x", imageLook({}).adjust), "");
  });

  test("a web page carries the same clip and filter, referenced from CSS", () => {
    const p = web(img({ cropShape: "heart", flipH: true, warmth: 30, vignette: 50, tint: "#00ff00", tintAmount: 40 }));
    assert.match(p.html, /<span class="ds-fx"><img /);
    assert.match(p.html, /<clipPath id="clip-i1" clipPathUnits="objectBoundingBox"><path transform="scale\(0\.01\)" d="M50 88/);
    assert.match(p.html, /<filter id="fx-i1"/);
    assert.match(p.css, /\.d-i1\{[^}]*--ds-fx-clip:url\(#clip-i1\);--ds-fx-t:scale\(-1,1\);--ds-fx-f:url\(#fx-i1\);--ds-fx-tint:#00ff00;--ds-fx-tinta:0\.24;--ds-fx-vig:0\.425/);
    assert.match(p.css, /\.ds-img \.ds-fx img\{transform:var\(--ds-fx-t,none\);filter:var\(--ds-fx-f,none\)\}/);
    assert.doesNotMatch(web(img({})).html, /ds-fx/);
  });

  test("Remove background: the older studio's call, behind its plan key, in the right panel under Image (and Frame)", () => {
    assert.equal(REMOVE_BACKGROUND.feature, "my_brand_bg_remove");
    assert.equal(REMOVE_BACKGROUND.path("abc123"), "/api/v1/my-brand/image-studio/abc123/edit");
    assert.deepEqual(REMOVE_BACKGROUND.body, { edits: { bg_remove: true } });
    const old = read("src/builder/adapters/mybrand/StudioBuilder.tsx");
    assert.match(old, /`\/api\/v1\/my-brand\/image-studio\/\$\{layer\.asset_id\}\/edit`, \{ edits: \{ bg_remove: true \} \}/, "the same endpoint the older studio called");
    const next = pictureAfterRemoval({ ...PIC, sizes: [{ w: 400, src: "x" }] }, { data: { assetId: "NEW9", url: "https://cdn.example.com/b.png" } });
    assert.deepEqual(next, { src: "https://cdn.example.com/b.png", alt: "A van", width: 1200, height: 800, assetId: "new9" });
    assert.equal(pictureAfterRemoval(PIC, {}), null);
    const src = read("src/design/ui/DesignBuilder.tsx");
    assert.match(src, /\(w\.type === "image" \|\| w\.type === "frame"\) && toolOn\(studioId, "remove-background"\) && \(\s*<Group title="Remove background" testId="ds-options-remove-background">/);
    assert.match(src, /allowed=\{gate\.allows\(REMOVE_BACKGROUND\.feature, "spend"\)\}/);
    const ui = read("src/design/ui/ImageTools.tsx");
    // 16 Nov 2026 (Canvas parity): the same field also says Pull the subject out, so the words take the button's name.
    assert.match(ui, /Pick the picture from your Media Library to use \$\{name\}\./);
    assert.match(ui, /const name = subject \? "Pull the subject out" : "Remove background";/);
    for (const s of ["website", "wordpress", "landing", "document", "email", "newsletter", "canvas", "media"]) assert.ok(toolOn(s, "remove-background"), s);
  });
});

describe("5. Frame and Grid", () => {
  test("Frame: a photo clipped to a shape, a border along the shape, a colored well when empty; canvas and web", () => {
    const f = W("frame", "f1", { shape: "arch", border: "#ff0000", borderWidth: 4 }, { image: PIC }, { x: 0, y: 0, w: 300, h: 300 });
    const svg = svgOf(f);
    assert.match(svg, /<clipPath id="clip-f1"><path d="M10 100 V50/);
    assert.match(svg, /<image href="https:\/\/cdn\.example\.com\/a\.jpg"/);
    assert.match(svg, /stroke="#ff0000" stroke-width="4"/);
    assert.match(svgOf(W("frame", "f2", {}, undefined, { x: 0, y: 0, w: 300, h: 300 })), new RegExp(`<path d="${cropD("circle").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}" transform="scale\\(3 3\\)" fill=`));
    const h = web(f).html;
    assert.match(h, /<figure class="ds-frame[^"]*"><svg viewBox="0 0 100 100" role="img" aria-label="A van"><defs><clipPath id="fr-f1">/);
    assert.ok(WIDGETS.frame.options.shape.choices.some((c) => c.value === "heart"));
  });

  test("Grid: the cells and the spacing, the same numbers on the canvas; CSS grid on a web page", () => {
    assert.deepEqual(gridCells("2x2", 100, 100, 10), [{ x: 0, y: 0, w: 45, h: 45 }, { x: 55, y: 0, w: 45, h: 45 }, { x: 0, y: 55, w: 45, h: 45 }, { x: 55, y: 55, w: 45, h: 45 }]);
    assert.equal(gridCells("3x3", 300, 300, 0).length, 9);
    assert.equal(gridCells("1+2", 300, 200, 0)[0].h, 200);
    const g = W("photo-grid", "g1", { layout: "2", gap: 12, radius: 8 }, { photos: [{ image: PIC }, {}] }, { x: 0, y: 0, w: 412, h: 200 });
    const svg = svgOf(g);
    assert.match(svg, /<clipPath id="pg-g1-0"><rect x="0" y="0" width="200" height="200" rx="8"\/><\/clipPath>/);
    assert.match(svg, /<rect x="212" y="0" width="200" height="200" rx="8" fill=/, "the empty cell is a well");
    const p = web(g);
    assert.match(p.html, /<div class="ds-pgrid ds-l2 d-g1"><span><img src="https:\/\/cdn\.example\.com\/a\.jpg"/);
    assert.match(p.css, /\.d-g1\{--ds-pg-gap:12px;--ds-pg-r:8px;/);
  });
});

describe("6. More than one page (the bottom page strip)", () => {
  const site = () => ({ schema: "ia-design-site", version: 1, id: "s", name: "B", theme: THEME, header: [], footer: [], pages: [canvasDoc([W("heading", "h1", {}, { text: "Front" })], "designhub", { background: "#123456" })] });

  test("add (same size and background), duplicate (fresh ids), move either way, delete (never the last)", () => {
    const a = addCanvasPage(site(), 0);
    assert.equal(a.site.pages.length, 2);
    assert.equal(a.index, 1);
    assert.equal(a.site.pages[1].title, "Page 2");
    assert.deepEqual(a.site.pages[1].size, a.site.pages[0].size);
    assert.equal(a.site.pages[1].sections[0].style.base.background, "#123456");
    assert.deepEqual(a.site.pages[1].sections[0].columns[0].widgets, []);
    const d = duplicateCanvasPage(a.site, 0);
    assert.equal(d.site.pages.length, 3);
    assert.equal(d.index, 1);
    assert.equal(d.site.pages[1].sections[0].columns[0].widgets[0].content.text, "Front");
    assert.notEqual(d.site.pages[1].sections[0].columns[0].widgets[0].id, "h1");
    assert.equal(d.site.pages[1].meta, undefined, "a canvas page has no address");
    const m = moveCanvasPage(d.site, 0, 1);
    assert.equal(m.pages[1].id, d.site.pages[0].id, "the first page moves too");
    assert.equal(moveCanvasPage(d.site, 0, -1), d.site);
    assert.equal(deleteCanvasPage(d.site, 1).pages.length, 2);
    assert.equal(deleteCanvasPage(site(), 0).pages.length, 1);
    let big = site();
    for (let i = 0; i < 30; i++) big = addCanvasPage(big, 0).site;
    assert.equal(big.pages.length, MAX_CANVAS_PAGES);
  });

  test("the strip sits below the stage in Canvas Studio (not Media, not a post's picture); the PDF prints every page", () => {
    const src = read("src/design/ui/DesignBuilder.tsx");
    assert.match(src, /const strip = toolOn\(studioId, "pages"\) && !props\.onApply;/);
    assert.match(src, /<div style=\{\{ position: "absolute", left: 0, right: 0, top: 0, bottom: strip \? 48 : 0 \}\}>/);
    assert.match(src, /<CanvasPageStrip titles=/);
    assert.ok(toolOn("canvas", "pages") && !toolOn("media", "pages") && !toolOn("website", "pages"));
    // DEFECT 11 Nov 2026: the website's page list (+ New page: address, search words, menu) showed on a canvas.
    assert.match(src, /\{!isEmail && !isCanvas && !props\.part && !props\.post && !studio\.onePage && <select aria-label="Page"/);
    const parts = read("src/design/ui/CanvasParts.tsx");
    for (const w of ["+ Add page", "Duplicate", "Move left", "Move right", "Delete page"]) assert.ok(parts.includes(w), w);
    const s2 = addCanvasPage(site(), 0).site;
    const html = canvasPrintHtml(s2.pages.map((d) => compileCanvas(d)), s2.pages[0]);
    assert.equal((html.match(/<svg /g) || []).length, 2);
    assert.match(html, /svg\{break-after:page\}/);
  });
});

describe("7. Chart", () => {
  test("bar, line, pie, ring and progress from the data table, on the canvas and on a web page", () => {
    const rows = [{ label: "Jan", value: "10" }, { label: "Feb", value: "30" }];
    const c = (kind, extra = {}) => svgOf(W("chart", "c1", { kind, ...extra }, { rows }, { x: 0, y: 0, w: 600, h: 400 }));
    assert.equal((c("bar").match(/<rect /g) || []).length - 1, 2, "two bars (and the page)");
    assert.match(c("bar", { showValues: true, prefix: "$" }), />\$30</);
    assert.match(c("line"), /<polyline points=/);
    assert.equal((c("pie").match(/stroke-dasharray/g) || []).length, 2);
    assert.match(c("ring", { showValues: true }), /stroke-width="69\.92"[\s\S]*>10</);
    assert.match(c("progress"), />10%</);
    const h = web(W("chart", "c2", { kind: "bar" }, { rows }));
    assert.match(h.html, /<figure class="ds-chart[^"]*"><svg viewBox="0 0 600 360" role="img" aria-label="Chart"><rect [^>]*style="fill:var\(--ds-cat-1\)"/);
  });
});

describe("the not-yet list on Canvas Studio (Digital Presence > Creative Studio > Canvas Studio)", () => {
  test("every ported tool is off the list; what is still missing stays", () => {
    for (const gone of [/chart/i, /curved/i, /effect/i, /mask/i, /frame/i, /adjust/i, /remove background/i, /gradient/i, /more than one page/i]) assert.ok(!OLD_EDITOR_ONLY.some((x) => gone.test(x)), String(gone));
    // 16 Nov 2026 (Canvas parity): italic, underline and strike and pattern fills are built too.
    // Smart Resize, Brand Sync and Fix contrast are built as well (Copy into other sizes, Styles, Brand checks): the list is empty.
    for (const built of [/Italic, underline and strike/, /Pattern fills/, /Smart Resize/]) assert.ok(!OLD_EDITOR_ONLY.some((x) => built.test(x)), String(built));
  });
});

describe("the words on screen", () => {
  test("no em dashes, no Canva, no 'credits', no 'tenant' in anything the port puts on screen", () => {
    const words = [];
    for (const def of Object.values(WIDGETS)) {
      for (const o of Object.values(def.options ?? {})) if (o.tool || ["frame", "photo-grid", "chart", "shape"].includes(def.type)) { words.push(o.label); for (const c of o.choices ?? []) words.push(c.label); }
      if (["frame", "photo-grid", "chart", "shape"].includes(def.type)) words.push(def.label, def.hint ?? "");
    }
    for (const t of Object.values(TOOLS)) words.push(t.label);
    words.push(...OLD_EDITOR_ONLY);
    for (const f of ["src/design/ui/ImageTools.tsx"]) words.push(...[...read(f).matchAll(/"([A-Z][^"]{6,})"/g)].map((m) => m[1]));
    const strip = read("src/design/ui/CanvasParts.tsx");
    words.push(strip.slice(strip.indexOf("export function CanvasPageStrip"), strip.indexOf("export function LogoVersionsPanel")));
    for (const w of words) {
      assert.doesNotMatch(w, /—/, w);
      assert.doesNotMatch(w, /\bCanva\b/, w);
      assert.doesNotMatch(w, /\bcredits?\b/i, w);
      assert.doesNotMatch(w, /\btenant/i, w);
      assert.doesNotMatch(w, /colour|centre/i, w);
    }
  });
});
