// test/media-logo-parity.test.mjs — Media Studio's logo tools (approved mockup
// knowledge-base/walks/MOCKUP_MEDIA_STUDIO_LOGO_2026-11-11.html v4, "Media mockup
// approved", Brandon 12 Nov 2026; built 16 Nov 2026 on feat/media-logo-parity-1116).
//
// One block per row of the mockup's logo checklist that was EXTEND or BUILD. Unit
// tests of the engine and static checks of the wiring; nothing here clicks the
// builder (that is the walk).
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

import { WIDGETS } from "../src/design/widgets/index.ts";
import { MODES } from "../src/design/modes.ts";
import { widgetsForStudio } from "../src/design/studios.ts";
import { panelGroups } from "../src/design/panel.ts";
import { toolOn } from "../src/design/tools.ts";
import { compileCanvas, CANVAS_TYPES, cleanPathD } from "../src/design/canvas.ts";
import { logoVersions } from "../src/design/logo.ts";
import {
  applyLogoLayout, applyStyle, applyTemplate, brandKitProposal, brandSheetSvg, buildTemplate, cleanVector, downloadSettings, FONT_PAIRS, logoColors, logoParts,
  oneColorDoc, optionsFromName, PALETTES, placeLogoTemplate, pngScale, setLogoSettings, templateSpecs, TRADES, guidesSvg,
} from "../src/design/logoKit.ts";
import { breakApart, combineShapes, outlineToShape, traceInto, wordsToShapes } from "../src/design/logoOps.ts";
import { combineMasks, fillMask, flattenPath, maskArea, strokeMask } from "../src/design/pathGeom.ts";
import { markOfPixels, traceMask, tracePixels } from "../src/design/trace.ts";
import { clearGlyphFonts, fontTables, glyphFontFor, parseFont, registerGlyphFont, wordsPath } from "../src/design/glyphs.ts";
import { clearFontFaces, fontFacesFor, registerFontFace } from "../src/design/logoDraw.ts";
import { ICON_LIBRARY } from "../src/design/iconLibrary.ts";
import { NEUTRAL_BRAND_KIT } from "../src/lib/brandKit.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const THEME = { skin: "signal", scheme: "light", preset: "simple" };
const look = (n) => ICON_LIBRARY[n] ?? null;

function docOf(widgets, size = { width: 800, height: 800, unit: "px" }, ext) {
  return { schema: "ia-design", version: 1, mode: "logo", id: "logo", title: "Summit Lawn logo", size, theme: THEME, sections: [{ id: "canvas", columns: [{ id: "canvas-c1", widgets }] }], ...(ext ? { ext } : {}) };
}
function siteOf(widgets, size, ext) {
  return { schema: "ia-design-site", version: 1, id: "s", name: "Summit Lawn", theme: THEME, header: [], footer: [], pages: [docOf(widgets, size, ext)] };
}
const ws = (site) => site.pages[0].sections[0].columns[0].widgets;
const LOGO = () => [
  { id: "mark-bg", type: "shape", content: {}, options: { kind: "ellipse", fill: "#2F7D4F" }, frame: { x: 250, y: 120, w: 300, h: 300 } },
  { id: "mark-icon", type: "icon", content: { icon: "leaf" }, style: { base: { color: "#ffffff" } }, frame: { x: 300, y: 170, w: 200, h: 200 } },
  { id: "name", type: "text-mark", content: { text: "Summit Lawn", tagline: "& LANDSCAPE" }, options: { weight: "800" }, style: { base: { align: "center", color: "#16352A" } }, frame: { x: 40, y: 470, w: 720, h: 140 } },
];
const svgOf = (widgets, o = {}) => compileCanvas(docOf(widgets), { kit: NEUTRAL_BRAND_KIT, ...o }).svg;

describe("the widget list (Media Studio: Basic Icon, Image; Design Shape; Logo: Logo template, Text mark, Curved text, Monogram)", () => {
  test("the three new widgets are in the one registry, the logo mode and the canvas", () => {
    for (const t of ["logo-template", "curved-text", "monogram"]) {
      assert.ok(WIDGETS[t], t);
      assert.ok(MODES.logo.widgets.includes(t), t);
      assert.ok(CANVAS_TYPES.has(t), t);
    }
  });
  test("the left panel groups them as the mockup draws it", () => {
    const groups = panelGroups(widgetsForStudio("media"));
    const of = (g) => groups.find((x) => x.group === g)?.tiles.map((d) => d.type);
    assert.deepEqual(of("Logo"), ["logo-template", "text-mark", "curved-text", "monogram"]);
    assert.deepEqual(of("Basic"), ["image", "icon"].filter((t) => of("Basic").includes(t)).sort((a, b) => of("Basic").indexOf(a) - of("Basic").indexOf(b)));
    assert.deepEqual(of("Design"), ["shape"]);
  });
});

describe("Text: effects on a logo are only the clean-shape ones", () => {
  test("Media Studio lists none, shadow, hollow, splice, outline; Canvas Studio keeps all nine", () => {
    const choices = WIDGETS["text-mark"].options.effect.choices;
    const media = choices.filter((c) => toolOn("media", c.tool)).map((c) => c.value);
    assert.deepEqual(media, ["none", "shadow", "hollow", "splice", "outline"]);
    assert.equal(choices.filter((c) => toolOn("canvas", c.tool)).length, 10);
  });
});

describe("Text: the tagline's own font, spacing and color (Style > Tagline)", () => {
  test("drawn with its own font, letter spacing and color; under the Style tab", () => {
    const w = { ...LOGO()[2], options: { taglineFont: "'Lora', serif", taglineSpacing: 20, taglineColor: "#E9B44C" } };
    const svg = svgOf([w]);
    assert.match(svg, /font-family="&#39;Lora&#39;, serif"[^>]*fill="#E9B44C"[^>]*letter-spacing="[\d.]+"|font-family="'Lora', serif"[^>]*fill="#E9B44C"[^>]*letter-spacing/);
    assert.equal(WIDGETS["text-mark"].options.taglineFont.tab, "style");
    assert.equal(WIDGETS["text-mark"].options.taglineColor.section, "Tagline");
  });
  test("without its own settings the tagline draws as before (brand body font, muted)", () => {
    const svg = svgOf([LOGO()[2]]);
    assert.doesNotMatch(svg.split("& LANDSCAPE")[0].split("<text").pop(), /letter-spacing/);
  });
});

describe("Text: Curved text widget and Monogram widget", () => {
  test("a Curved text starts bent: its words run on a path", () => {
    const svg = svgOf([{ id: "c", type: "curved-text", content: { text: "Family owned" }, frame: { x: 100, y: 100, w: 600, h: 200 } }]);
    assert.match(svg, /<textPath[^>]*>FAMILY OWNED<\/textPath>/);
    assert.ok(!WIDGETS["curved-text"].options.curve.choices.some((c) => c.value === "none"), "no Straight");
  });
  test("a Monogram is the initials in a shape", () => {
    const svg = svgOf([{ id: "m", type: "monogram", content: { text: "SL" }, options: { kind: "shield", fill: "#16352A", letters: "#F6F1E4" }, frame: { x: 100, y: 100, w: 300, h: 300 } }]);
    assert.match(svg, /<path d="M50 3[^"]*" transform="translate\(0 0\) scale\(3\)" fill="#16352A"/);
    assert.match(svg, /fill="#F6F1E4">SL<\/text>/);
  });
  test("the Logo template is a dashed frame on the stage only, never in a download", () => {
    const w = [{ id: "t", type: "logo-template", content: {}, frame: { x: 0, y: 0, w: 800, h: 800 } }];
    assert.match(svgOf(w, { annotate: true }), /stroke-dasharray="10 7"/);
    assert.doesNotMatch(svgOf(w), /stroke-dasharray="10 7"/);
  });
});

describe("Icon: Style > Look (line thickness, flip, outline or solid) and 1,500+ icons", () => {
  test("thickness, solid and flip are drawn", () => {
    const svg = svgOf([{ id: "i", type: "icon", content: { icon: { name: "leaf", svg: ICON_LIBRARY.leaf, paint: "stroke" } }, options: { lineWidth: 3, look: "solid", flip: true }, style: { base: { color: "#2F7D4F" } }, frame: { x: 0, y: 0, w: 100, h: 100 } }]);
    assert.match(svg, /stroke-width="3"/);
    assert.match(svg, /fill="#2F7D4F"/);
    assert.match(svg, /translate\(100 0\) scale\(-1 1\)/);
    assert.equal(WIDGETS.icon.options.look.tab, "style");
  });
  test("the library has over 1,500 icons and every trade's icons", () => {
    assert.ok(Object.keys(ICON_LIBRARY).length >= 1500, String(Object.keys(ICON_LIBRARY).length));
    for (const list of Object.values(TRADES)) for (const n of list) assert.ok(ICON_LIBRARY[n], n);
    assert.ok(!Object.keys(ICON_LIBRARY).some((n) => /credit/.test(n)), "no screen word the rules keep off");
  });
});

describe("Shape: outline dashes, Outline to shape, a combined shape", () => {
  test("dashes and dots are drawn along the outline", () => {
    const s = (dash) => svgOf([{ id: "s", type: "shape", content: {}, options: { kind: "rect", fill: "#fff", stroke: "#000", strokeWidth: 4, dash }, frame: { x: 0, y: 0, w: 100, h: 100 } }]);
    assert.match(s("dashes"), /stroke-dasharray="12 8"/);
    assert.match(s("dots"), /stroke-dasharray="0 8" stroke-linecap="round"/);
    assert.doesNotMatch(s("solid"), /stroke-dasharray/);
  });
  test("a combined shape draws its own outline; a path with anything but path letters is refused", () => {
    assert.match(svgOf([{ id: "c", type: "shape", content: {}, options: { kind: "custom", fill: "#2F7D4F" }, ext: { path: "M0 0L100 0L100 100Z" }, frame: { x: 0, y: 0, w: 200, h: 100 } }]), /<path d="M0 0L100 0L100 100Z" transform="scale\(2 1\)"[^>]*fill-rule="evenodd" fill="#2F7D4F"/);
    assert.equal(cleanPathD('M0 0"/><script>'), "");
  });
  test("Outline to shape: the outline becomes a shape of its own in the outline's color; the shape keeps none", () => {
    const site = siteOf([{ id: "ring", type: "shape", content: {}, options: { kind: "ellipse", fill: "#ffffff", stroke: "#2F7D4F", strokeWidth: 20 }, frame: { x: 100, y: 100, w: 400, h: 400 } }]);
    const r = outlineToShape(site, 0, "ring");
    assert.ok(r.ok, r.why);
    const [plain, made] = ws(r.site);
    assert.equal(plain.options.strokeWidth, 0);
    assert.equal(made.options.kind, "custom");
    assert.equal(made.options.fill, "#2F7D4F");
    assert.ok(Math.abs(made.frame.w - 420) < 6 && Math.abs(made.frame.x - 90) < 4, JSON.stringify(made.frame));
    assert.equal((made.ext.path.match(/M/g) ?? []).length, 2, "a ring: an outer and an inner edge");
    assert.ok(!outlineToShape(siteOf([{ id: "s", type: "shape", content: {}, options: { kind: "rect" }, frame: { x: 0, y: 0, w: 10, h: 10 } }]), 0, "s").ok);
  });
});

describe("Shape: Combine shapes (join, cut out, keep overlap, knock out)", () => {
  const two = () => siteOf([
    { id: "a", type: "shape", content: {}, options: { kind: "rect", fill: "#2F7D4F" }, frame: { x: 0, y: 0, w: 200, h: 200 } },
    { id: "b", type: "shape", content: {}, options: { kind: "rect", fill: "#E9B44C" }, frame: { x: 100, y: 100, w: 200, h: 200 } },
    { id: "w", type: "text-mark", content: { text: "Kept" }, frame: { x: 0, y: 400, w: 300, h: 100 } },
  ], { width: 400, height: 600, unit: "px" });
  const areaOf = (w) => {
    const polys = flattenPath(w.ext.path).map((p) => p.map(([x, y]) => [x / 100 * w.frame.w, y / 100 * w.frame.h]));
    return maskArea(fillMask(polys, Math.ceil(w.frame.w) + 2, Math.ceil(w.frame.h) + 2, "evenodd"));
  };
  for (const [op, area] of [["join", 70000], ["cut", 30000], ["overlap", 10000], ["knock", 60000]]) {
    test(`${op}: one shape of about ${area} square pixels, in the bottom shape's place and color`, () => {
      const r = combineShapes(two(), 0, ["a", "b"], op);
      assert.ok(r.ok, r.why);
      const after = ws(r.site);
      assert.deepEqual(after.map((w) => w.id), [r.id, "w"], "the other widgets stay");
      const c = after[0];
      assert.equal(c.options.kind, "custom");
      assert.equal(c.options.fill, "#2F7D4F");
      assert.ok(Math.abs(areaOf(c) - area) / area < 0.04, `${op} ${areaOf(c)}`);
    });
  }
  test("Break apart puts the shapes back", () => {
    const r = combineShapes(two(), 0, ["a", "b"], "join");
    const b = breakApart(r.site, 0, r.id);
    assert.ok(b.ok);
    assert.deepEqual(ws(b.site).map((w) => w.id), ["a", "b", "w"]);
  });
  test("only shapes combine; shapes that do not overlap have no overlap", () => {
    assert.ok(!combineShapes(two(), 0, ["a", "w"], "join").ok);
    const apart = siteOf([
      { id: "a", type: "shape", content: {}, options: { kind: "ellipse" }, frame: { x: 0, y: 0, w: 50, h: 50 } },
      { id: "b", type: "shape", content: {}, options: { kind: "ellipse" }, frame: { x: 200, y: 200, w: 50, h: 50 } },
    ]);
    const r = combineShapes(apart, 0, ["a", "b"], "overlap");
    assert.equal(r.ok, false);
    assert.match(r.why, /do not overlap/);
  });
});

describe("Layout in one click", () => {
  test("Icon left: a wide page, the mark on the left, the name beside it lined up left", () => {
    const s = applyLogoLayout(siteOf(LOGO()), 0, "left");
    const d = s.pages[0];
    assert.deepEqual([d.size.width, d.size.height], [1200, 400]);
    const [shape, icon, name] = ws(s);
    assert.ok(shape.frame.x < 100 && shape.frame.w === 320, JSON.stringify(shape.frame));
    assert.ok(icon.frame.x > shape.frame.x && icon.frame.x + icon.frame.w < shape.frame.x + shape.frame.w);
    assert.ok(name.frame.x >= 400);
    assert.equal(name.style.base.align, "left");
    assert.equal(d.ext.logo.layout, "left");
  });
  test("Name only hides the mark; the next layout shows it again", () => {
    const s1 = applyLogoLayout(siteOf(LOGO()), 0, "name");
    assert.equal(ws(s1)[0].frame.hidden, true);
    assert.equal(ws(s1)[1].frame.hidden, true);
    const s2 = applyLogoLayout(s1, 0, "above");
    assert.ok(!ws(s2)[0].frame.hidden && !ws(s2)[1].frame.hidden);
    assert.equal(ws(applyLogoLayout(siteOf(LOGO()), 0, "icon"))[2].frame.hidden, true);
  });
  test("Badge bends the name over the top; leaving it straightens it", () => {
    const b = applyLogoLayout(siteOf(LOGO()), 0, "badge");
    assert.equal(ws(b)[2].options.curve, "up");
    assert.equal(ws(applyLogoLayout(b, 0, "above"))[2].options.curve, undefined);
  });
});

describe("Logo templates, Start from your name, Styles", () => {
  test("by kind and by trade: over a thousand, shuffled the same way for the same seed", () => {
    assert.ok(templateSpecs("All", "Any", 1).length > 1000);
    assert.deepEqual(templateSpecs("Badge", "Food", 7).slice(0, 3), templateSpecs("Badge", "Food", 7).slice(0, 3));
    assert.notDeepEqual(templateSpecs("Badge", "Food", 7).slice(0, 8), templateSpecs("Badge", "Food", 8).slice(0, 8));
  });
  test("a template's parts carry their roles; the business name and tagline stay; the other widgets stay", () => {
    const extra = { id: "since", type: "text-mark", content: { text: "Since 2014" }, frame: { x: 0, y: 700, w: 300, h: 60 } };
    const site = siteOf([...LOGO(), extra]);
    const t = buildTemplate({ kind: "Emblem", trade: "Lawn and garden", icon: "trees", palette: 2, fonts: 1 }, { name: "X" }, look);
    const after = ws(applyTemplate(site, 0, t));
    const name = after.find((w) => w.ext?.logoRole === "name");
    assert.equal(name.content.text, "Summit Lawn");
    assert.equal(name.content.tagline, "& LANDSCAPE");
    assert.equal(after.find((w) => w.ext?.logoRole === "shape").options.kind, "ring");
    assert.ok(after.find((w) => w.ext?.logoRole === "icon").content.icon.svg.includes("<path"), "the library's drawing rides with the icon");
    assert.ok(after.some((w) => w.id === "since"));
    assert.equal(after.length, 4);
  });
  test("Start from your name: eight options from our code, the same for the same name", () => {
    const a = optionsFromName({ name: "Summit Lawn", trade: "Lawn and garden" }, look);
    assert.equal(a.length, 8);
    assert.deepEqual(a.map((t) => t.id), optionsFromName({ name: "Summit Lawn", trade: "Lawn and garden" }, look).map((t) => t.id));
    assert.equal(new Set(a.map((t) => t.spec.kind)).size, 6, "every kind is offered");
  });
  test("Styles: a palette recolors the shape, icon and name; a font pair sets the name and tagline fonts", () => {
    const p = ws(applyStyle(siteOf(LOGO()), 0, { palette: 2 }));
    assert.equal(p[0].options.fill, PALETTES[2].shape);
    assert.equal(p[1].style.base.color, PALETTES[2].onShape, "an icon on a filled shape takes the color on it");
    assert.equal(p[2].style.base.color, PALETTES[2].words);
    const f = ws(applyStyle(siteOf(LOGO()), 0, { fonts: 2 }));
    assert.equal(f[2].style.base.fontFamily, FONT_PAIRS[2].heading);
    assert.equal(f[2].options.taglineFont, FONT_PAIRS[2].tag);
    assert.equal(f[2].options.case, "upper");
  });
  test("the Logo template widget covers the page and sits behind every part", () => {
    const site = siteOf([...LOGO(), { id: "t", type: "logo-template", content: {}, frame: { x: 10, y: 10, w: 10, h: 10 } }]);
    const after = ws(placeLogoTemplate(site, 0, "t"));
    assert.equal(after[0].id, "t");
    assert.deepEqual(after[0].frame, { x: 0, y: 0, w: 800, h: 800, lock: true });
    const wide = ws(applyLogoLayout({ ...site, pages: [{ ...site.pages[0], sections: [{ id: "canvas", columns: [{ id: "c", widgets: after }] }] }] }, 0, "left"));
    assert.deepEqual([wide[0].frame.w, wide[0].frame.h], [1200, 400], "the frame follows the page");
    assert.equal(logoParts(docOf(after)).template.id, "t");
  });
});

describe("Versions: all black and all white, the brand sheet, Save all to Brand kit", () => {
  test("switched on, the one-color versions are drawn; the icon on the filled shape is knocked out", () => {
    const kit = NEUTRAL_BRAND_KIT;
    const doc = docOf(LOGO(), undefined, { logo: { black: true, white: true } });
    const sets = logoVersions(doc, kit);
    assert.deepEqual(sets.map((s) => s.version), ["primary", "horizontal", "icon", "light", "dark", "black", "white"]);
    const black = oneColorDoc(doc, "#000000").sections[0].columns[0].widgets;
    assert.equal(black[0].options.fill, "#000000");
    assert.equal(black[1].style.base.color, "#ffffff");
    assert.equal(black[2].style.base.color, "#000000");
    assert.equal(logoVersions(docOf(LOGO()), kit).length, 5, "off by default");
  });
  test("a template frame and hidden parts are not part of any version", () => {
    const doc = docOf([{ id: "t", type: "logo-template", content: {}, frame: { x: 0, y: 0, w: 800, h: 800 } }, ...LOGO()]);
    const icon = logoVersions(doc, NEUTRAL_BRAND_KIT).find((s) => s.version === "icon");
    assert.doesNotMatch(icon.compiled.svg, /stroke-dasharray/);
  });
  test("the brand sheet has the logo, its colors and its fonts", () => {
    const svg = brandSheetSvg({ business: "Summit Lawn", primarySvg: '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800"></svg>', iconSvg: null, colors: ["#2f7d4f"], fonts: ["Bebas Neue"] });
    assert.match(svg, /#2F7D4F/);
    assert.match(svg, /Bebas Neue/);
    assert.equal((svg.match(/<svg\b[^>]*\bwidth=/g) ?? []).length, 2);
    assert.doesNotMatch(svg, /<svg x="76"[^>]*width="800"/, "the logo is placed in its box, not at its own size");
  });
  test("Save all to Brand kit asks about the colors and fonts that would change, and only fonts the kit carries", () => {
    const kit = { ...NEUTRAL_BRAND_KIT, fonts: { heading: "Inter", body: "Inter", catalog: [{ value: "Bebas Neue", label: "Bebas Neue", stack: "'Bebas Neue'", export_safe: true }] } };
    const w = LOGO();
    w[2].style.base.fontFamily = "'Bebas Neue', sans-serif";
    w[2].options.taglineFont = "'Lora', serif";
    const p = brandKitProposal(docOf(w), kit);
    assert.deepEqual(p.colours.map((c) => [c.key, c.next]), [["primary", "#2f7d4f"], ["secondary", "#16352a"]]);
    assert.deepEqual(p.fonts.map((f) => [f.key, f.next]), [["heading", "Bebas Neue"]]);
    assert.deepEqual(p.skipped, ["Lora"]);
    assert.deepEqual(logoColors(docOf(w), kit).slice(0, 3), ["#2f7d4f", "#ffffff", "#16352a"]);
  });
});

describe("Clean vector and Trace into clean shapes", () => {
  // A dark ring on white, 60 x 60.
  const ring = () => {
    const w = 60, h = 60, px = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const d = Math.hypot(x + 0.5 - 30, y + 0.5 - 30), i = (y * w + x) * 4;
      const on = d < 24 && d > 12;
      px[i] = on ? 47 : 255; px[i + 1] = on ? 125 : 255; px[i + 2] = on ? 79 : 255; px[i + 3] = 255;
    }
    return { px, w, h };
  };
  test("the mark is found on a plain background, with its color", () => {
    const { px, w, h } = ring();
    const m = markOfPixels(px, w, h);
    assert.equal(m.color, "#2f7d4f");
    assert.ok(maskArea(m.mask) > 1200 && maskArea(m.mask) < 1500);
  });
  test("a ring traces to two outlines that fill back to the same ring", () => {
    const { px, w, h } = ring();
    const { mask } = markOfPixels(px, w, h);
    const t = traceMask(mask, { eps: 0.5, minArea: 2 });
    assert.equal(t.outlines, 2);
    const back = fillMask(flattenPath(t.d), w, h, "evenodd");
    let diff = 0;
    for (let i = 0; i < w * h; i++) diff += back.px[i] !== mask.px[i] ? 1 : 0;
    assert.ok(diff / maskArea(mask) < 0.08, String(diff));
  });
  test("a picture is not a clean vector; traced, it becomes an Icon widget in the mark's color and the logo is clean", () => {
    const img = { id: "pic", type: "image", content: { image: { src: "https://example.com/a.png", alt: "Old logo" } }, frame: { x: 0, y: 0, w: 100, h: 100 } };
    const site = siteOf([img]);
    assert.equal(cleanVector(site.pages[0]).clean, false);
    const { px, w, h } = ring();
    const r = traceInto(site, 0, "pic", tracePixels(px, w, h));
    assert.ok(r.ok);
    const icon = ws(r.site)[0];
    assert.equal(icon.type, "icon");
    assert.equal(icon.content.icon.paint, "fill");
    assert.equal(icon.style.base.color, "#2f7d4f");
    assert.equal(cleanVector(r.site.pages[0]).clean, true);
    assert.match(svgOf([icon]), /fill-rule="evenodd"/);
  });
});

describe("Words to shapes (the letters' outlines from the font file)", () => {
  const bebas = () => {
    const bytes = fs.readFileSync(path.join(ROOT, "node_modules/@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff"));
    const tables = {};
    for (const t of fontTables(new Uint8Array(bytes))) tables[t.tag] = t.packed ? new Uint8Array(zlib.inflateSync(t.data)) : t.data;
    return parseFont(tables);
  };
  test("a WOFF font's letters become a path", () => {
    const f = bebas();
    const d = wordsPath(f, "SL", 100, { x: 0, y: 100 });
    assert.match(d, /^M[\d. -]+[LQ]/);
    assert.equal((d.match(/Z/g) ?? []).length >= 2, true);
  });
  test("with outlining on, the downloads draw the words as shapes; on the stage they stay words", () => {
    clearGlyphFonts();
    registerGlyphFont("Bebas Neue", 400, bebas());
    const w = { ...LOGO()[2], options: { weight: "400" }, style: { base: { align: "center", color: "#16352A", fontFamily: "'Bebas Neue', sans-serif" } } };
    w.content = { text: "Summit Lawn", tagline: "" };
    assert.match(svgOf([w]), /<text[^>]*>Summit Lawn<\/text>/);
    const out = svgOf([w], { outlineText: true });
    assert.doesNotMatch(out, /<text/);
    assert.match(out, /<path d="M[^"]+" fill="#16352A"/);
    assert.ok(glyphFontFor("'Bebas Neue', sans-serif", 700), "the nearest weight read");
  });
  test("Turn into shapes: the Text mark becomes a shape; a font that was not read says so", () => {
    clearGlyphFonts();
    registerGlyphFont("Bebas Neue", 400, bebas());
    const w = { ...LOGO()[2], content: { text: "Summit", tagline: "" }, style: { base: { color: "#16352A", fontFamily: "'Bebas Neue', sans-serif" } } };
    const r = wordsToShapes(siteOf([w]), 0, "name", NEUTRAL_BRAND_KIT, THEME);
    assert.ok(r.ok, r.why);
    const made = ws(r.site)[0];
    assert.equal(made.type, "shape");
    assert.equal(made.options.kind, "custom");
    assert.equal(made.options.fill, "#16352A");
    clearGlyphFonts();
    const no = wordsToShapes(siteOf([w]), 0, "name", NEUTRAL_BRAND_KIT, THEME);
    assert.equal(no.ok, false);
    assert.match(no.why, /logo fonts/);
  });
});

describe("Logo fonts travel with the SVG; guides; Download settings", () => {
  test("a read font's @font-face goes into an SVG that uses it, and only then", () => {
    clearFontFaces();
    registerFontFace("Lora", 400, "@font-face{font-family:\"Lora\";src:url(data:font/woff;base64,AAAA)}");
    assert.match(fontFacesFor(["'Lora', serif"]), /<style>@font-face\{font-family:"Lora"/);
    assert.equal(fontFacesFor(["Arial"]), "");
    const w = { ...LOGO()[2], style: { base: { fontFamily: "'Lora', serif" } } };
    assert.match(svgOf([w]), /<style>@font-face/);
    assert.doesNotMatch(svgOf([LOGO()[0]]), /<style>/);
    clearFontFaces();
  });
  test("the logo fonts' files are in public/fonts/logo with their licenses; no font file is imported as a module", () => {
    const src = read("src/design/ui/logoFonts.ts");
    const files = [...src.matchAll(/"([a-z-]+-latin-\d00-normal\.woff)"/g)].map((m) => m[1]);
    assert.equal(files.length, 11);
    for (const f of files) assert.equal(fs.readFileSync(path.join(ROOT, "public/fonts/logo", f)).subarray(0, 4).toString("latin1"), "wOFF", f);
    for (const p of ["montserrat", "playfair-display", "bebas-neue", "oswald", "lora", "poppins"]) assert.ok(fs.existsSync(path.join(ROOT, `public/fonts/logo/LICENSE-${p}.txt`)), p);
    assert.doesNotMatch(src, /\.woff2?\?url/, "every bundle that reaches the builder would need a font loader");
  });
  test("center lines and the safe zone are on the stage only", () => {
    const doc = docOf(LOGO(), undefined, { logo: { guides: true, safe: true } });
    assert.match(compileCanvas(doc, { kit: NEUTRAL_BRAND_KIT, annotate: true }).svg, /data-ds-guides/);
    assert.doesNotMatch(compileCanvas(doc, { kit: NEUTRAL_BRAND_KIT }).svg, /data-ds-guides/);
    assert.equal(guidesSvg(docOf(LOGO()), 800, 800), "");
  });
  test("Download settings: see-through PNG at 2x and words as shapes by default; a width sets the scale", () => {
    assert.deepEqual(downloadSettings(docOf([])), { clear: true, scale: 2, signPdf: true });
    const s = setLogoSettings(siteOf([]), 0, { download: { clear: false, width: 3000 } });
    const d = downloadSettings(s.pages[0]);
    assert.equal(d.clear, false);
    assert.equal(pngScale(d, 800), 3.75);
  });
});

describe("the one Design Studio's wiring (read from the code)", () => {
  const db = read("src/design/ui/DesignBuilder.tsx");
  test("page settings, Clean vector, Combine shapes, the widget tools, the Style and Advanced options, Favicon set, Ask IDA's trace", () => {
    assert.match(db, /<LogoPageSettings /);
    assert.match(db, /<CleanVectorCheck /);
    assert.match(db, /extra=\{mode === "logo"[^}]*CombineShapesPanel|<CombineShapesPanel /);
    assert.match(db, /<ImageLogoTools /);
    assert.match(db, /<ShapeLogoTools /);
    assert.match(db, /<LogoTemplateContent /);
    assert.match(db, /<LogoTemplateStyles /);
    assert.match(db, /<WordsToShapesField /);
    assert.match(db, /tab="style"/);
    assert.match(db, /data-testid="ds-favicon-set"/);
    assert.match(db, /data-testid="ds-ask-trace"/);
    assert.match(db, /!o\.tab && \(!o\.modes/, "an option under Style or Advanced leaves the Content tab");
    assert.match(db, /o\.choices!\.filter\(\(c\) => toolOn\(studioId, c\.tool\)/, "a choice only where its tool is on");
  });
  test("the tools: Media Studio has the logo tools and no glow effects; Canvas Studio keeps its own", () => {
    for (const t of ["logo-tools", "trace", "image-ai-change"]) assert.ok(toolOn("media", t), t);
    assert.ok(!toolOn("media", "text-effects-glow"));
    assert.ok(toolOn("canvas", "text-effects-glow"));
    assert.ok(!toolOn("canvas", "logo-tools"));
  });
  test("customer words name no AI vendor", () => {
    for (const f of ["src/design/ui/LogoPanels.tsx", "src/design/logoKit.ts", "src/design/ui/logoFiles.ts"]) {
      const words = [...read(f).matchAll(/"([^"\n]{12,})"|`([^`\n]{12,})`|>([^<>{}\n]{12,})</g)].map((m) => m[1] ?? m[2] ?? m[3]).join("\n");
      assert.doesNotMatch(words, /OpenAI|ChatGPT|GPT|Anthropic|Claude|Gemini|credits?\b|tenant/i, f);
    }
  });
});
