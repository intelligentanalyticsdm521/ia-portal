// test/review-1117-studio-merge.test.mjs — the integration line review/1117 (16 Nov 2026) merged
// feat/media-logo-parity-1116 (Media Studio's logo tools) and feat/canvas-parity-1116 (Canvas Studio
// parity) through the same Studio files. These pin that BOTH features survive, and that each shared
// thing exists ONCE: one icon library, one widget registry entry per type, one drawing of the
// options a widget puts under Style.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { compileCanvas, CANVAS_TYPES } from "../src/design/canvas.ts";
import { DEFAULT_THEME } from "../src/design/schema.ts";
import { WIDGETS, FILE_OF_TYPE } from "../src/design/widgets/index.ts";
import { toolOn } from "../src/design/tools.ts";
import { ICON_LIBRARY } from "../src/design/iconLibrary.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const docOf = (widgets) => ({
  schema: "ia-design", version: 1, mode: "designhub", id: "d", title: "T",
  size: { width: 1080, height: 1080, unit: "px" }, theme: DEFAULT_THEME,
  sections: [{ id: "s", columns: [{ id: "c", widgets }] }],
});
const svgOf = (w, o) => compileCanvas(docOf([w]), o).svg;

describe("both studios' widgets are registered once each", () => {
  test("Media Studio's and Canvas Studio's new widget types each have one file and draw on a canvas", () => {
    const media = ["logo-template", "curved-text", "monogram"];
    const canvas = ["line", "graphic", "table", "text-combo", "review-card", "product-card", "countdown", "mockup", "drawing", "template", "your-designs"];
    for (const t of [...media, ...canvas]) {
      assert.ok(WIDGETS[t], `${t} is registered`);
      assert.ok(CANVAS_TYPES.has(t), `${t} draws on a canvas`);
    }
    for (const t of media) assert.equal(FILE_OF_TYPE[t], "logo", t);
    assert.equal(FILE_OF_TYPE.mockup, "canvasApps", "one Mockup widget (Canvas Studio's)");
  });
  test("both tool sets are listed: Media's logo tools and Trace, Canvas's page settings and pattern fills", () => {
    assert.ok(toolOn("media", "logo-tools") && toolOn("media", "trace") && toolOn("media", "image-ai-change"));
    assert.ok(toolOn("canvas", "canvas-page") && toolOn("canvas", "pattern-fill") && toolOn("canvas", "text-shapes"));
  });
});

describe("one icon library", () => {
  test("the generator has one More icons block, and its words rule is kept (no credit or tenant icon names)", () => {
    const gen = read("scripts/design/gen-icon-library.mjs");
    assert.equal(gen.match(/cats\["More icons"\]/g)?.length, 1);
    assert.match(gen, /const SKIP = \/credit\|tenant\/;/);
    const keys = Object.keys(ICON_LIBRARY);
    assert.equal(keys.length, 1694);
    assert.ok(!keys.some((k) => /credit|tenant/.test(k)));
  });
});

describe("options under Style are drawn once", () => {
  test("Content leaves tabbed options out; TabOptions draws Style and Advanced; no second Style drawing", () => {
    const src = read("src/design/ui/DesignBuilder.tsx");
    assert.equal(src.match(/<TabOptions [^>]*tab="style"/g)?.length, 1);
    assert.equal(src.match(/<TabOptions [^>]*tab="advanced"/g)?.length, 1);
    assert.doesNotMatch(src, /\.filter\(\(\[, o\]\) => o\.tab === "style"\)/);
    assert.equal(read("src/design/widgets/types.ts").match(/^\s*tab\?:/gm)?.length, 1, "OptionSpec.tab declared once");
  });
});

describe("the shared compiler keeps both features", () => {
  const heading = (style = {}, options = {}) => ({ id: "h", type: "heading", content: { text: "Big Sale" }, options, style: { base: style }, frame: { x: 0, y: 0, w: 600, h: 200 } });
  test("Canvas's underline and italic, with Media's font noted for the carried font files", () => {
    const svg = svgOf(heading({ textDecoration: "underline", fontStyle: "italic", color: "#111111" }));
    assert.match(svg, /font-style="italic"/);
    assert.match(svg, /<rect x="[\d.]+" y="[\d.]+" width="[\d.]+" height="[\d.]+" fill="#111111"\/>/);
  });
  test("Canvas's vertical words still draw in the Text mark (Media's textMarkSvg)", () => {
    const mark = { id: "m", type: "text-mark", content: { text: "ABC" }, options: { textShape: "vertical" }, style: { base: {} }, frame: { x: 0, y: 0, w: 200, h: 400 } };
    assert.match(svgOf(mark), /<tspan x="100" dy="[\d.]+">A<\/tspan><tspan x="100" dy="[\d.]+">B<\/tspan>/);
  });
  test("Media's Curved text still bends; Media's combined shape and Canvas's pattern both draw", () => {
    const curved = { id: "c", type: "curved-text", content: { text: "Est 2010" }, options: {}, style: { base: {} }, frame: { x: 0, y: 0, w: 300, h: 300 } };
    assert.match(svgOf(curved), /<textPath href="#cv-c"/);
    const custom = { id: "s", type: "shape", content: {}, options: { kind: "custom", fill: "#123456", pattern: "dots" }, ext: { path: "M0 0L100 0L100 100Z" }, frame: { x: 0, y: 0, w: 200, h: 100 } };
    const svg = svgOf(custom);
    assert.match(svg, /<path d="M0 0L100 0L100 100Z" transform="scale\(2 1\)"/);
    assert.match(svg, /fill="url\(#pt-s\)"/);
  });
  test("the exports take Media's settings and Canvas's page together", () => {
    const parts = read("src/design/ui/CanvasParts.tsx");
    assert.match(parts, /allPages\?: DesignDoc\[\], settings\?: CanvasDownloadSettings \| null, page = 0\)/);
    assert.match(read("src/design/ui/DesignBuilder.tsx"), /useCanvasExports\([^;]*allCanvasPages, dlSettings, page\);/);
  });
});
