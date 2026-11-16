// test/canvas-parity-1116-widgets.test.mjs — Canvas Studio full parity, part 2:
// the approved Canvas mockup's new widgets (Line, Graphic, Table, Text
// combination) and the Chart's paste (ledger A1; build of 16 Nov 2026).
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { compileCanvas, CANVAS_TYPES } from "../src/design/canvas.ts";
import { DEFAULT_THEME } from "../src/design/schema.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";
import { lineSvg, linePath, tableCells, tableGrid, tableSpans, pastedTable, TEXT_COMBOS } from "../src/design/widgets/canvasMore.ts";
import { GRAPHICS, findGraphics, graphicSvg, GRAPHIC_CATEGORIES } from "../src/design/graphics.ts";
import { MODES } from "../src/design/modes.ts";
import { widgetsForStudio } from "../src/design/studios.ts";
import { panelGroups } from "../src/design/panel.ts";
import { pastedChartRows, mergeCells } from "../src/design/ui/CanvasWidgetExtras.tsx";
import { newCanvasFrame } from "../src/design/canvasTools.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const docOf = (widgets) => ({
  schema: "ia-design", version: 1, mode: "designhub", id: "d", title: "T",
  size: { width: 1080, height: 1080, unit: "px" }, theme: DEFAULT_THEME,
  sections: [{ id: "s", columns: [{ id: "c", widgets }] }],
});
const svgOf = (w) => compileCanvas(docOf([w])).svg;

describe("the four new widgets are Canvas Studio's, in the mockup's Design group order", () => {
  test("registered once, drawn by the canvas, offered by Canvas Studio and not by Website, Email or Document Studio", () => {
    for (const t of ["line", "graphic", "table", "text-combo"]) {
      assert.ok(WIDGETS[t], t);
      assert.ok(CANVAS_TYPES.has(t), t);
      assert.ok(MODES.designhub.widgets.includes(t), t);
      assert.ok(widgetsForStudio("canvas").some((d) => d.type === t), `canvas offers ${t}`);
      for (const s of ["website", "email", "document"]) assert.ok(!widgetsForStudio(s).some((d) => d.type === t), `${s} does not offer ${t}`);
    }
    const design = panelGroups(widgetsForStudio("canvas")).find((g) => g.group === "Design").tiles.map((d) => d.type);
    assert.deepEqual(design, ["template", "text-combo", "shape", "line", "graphic", "frame", "photo-grid", "chart", "table", "qr-code", "drawing", "mockup", "your-designs"]);
  });
  test("a new Line is long and low; a Table and a Text combination get room", () => {
    const page = { width: 1080, height: 1080 };
    const l = newCanvasFrame(page, "line");
    assert.ok(l.w > l.h * 4);
    const t = newCanvasFrame(page, "table");
    assert.ok(t.w >= 600 && t.h >= 250);
  });
});

describe("Elements: lines, arrows and connectors with end caps, dashes, elbow and curve (row B, piece 2)", () => {
  test("Kind, Dashes and Ends in Content; Color and Thickness under Style (the mockup's Look)", () => {
    const o = WIDGETS.line.options;
    assert.deepEqual(o.kind.choices.map((c) => c.label), ["Straight", "Arrow", "Two-way", "Elbow", "Curve"]);
    assert.deepEqual(o.dash.choices.map((c) => c.label), ["Solid", "Dashes", "Dots"]);
    assert.deepEqual(o.ends.choices.map((c) => c.label), ["None", "Arrow", "Dot", "Bar"]);
    assert.equal(o.color.tab, "style");
    assert.equal(o.width.tab, "style");
  });
  test("an arrow has its point at the end; two-way at both ends; straight none; elbow and curve are their paths", () => {
    const n = (s) => (s.match(/<path d="M[\d.]+ [\d.]+L[\d.]+ [\d.]+L[\d.]+ [\d.]+Z"/g) ?? []).length;
    assert.equal(n(lineSvg({ kind: "arrow" }, 400, 40, "#000")), 1);
    assert.equal(n(lineSvg({ kind: "two-way" }, 400, 40, "#000")), 2);
    assert.equal(n(lineSvg({ kind: "straight" }, 400, 40, "#000")), 0);
    assert.match(lineSvg({ kind: "arrow", ends: "dot" }, 400, 40, "#000"), /<circle cx="400" cy="20"/);
    assert.match(lineSvg({ kind: "arrow", ends: "bar" }, 400, 40, "#000"), /stroke-linecap="round"\/>$/);
    assert.equal(linePath("elbow", 200, 100).d, "M0 0H100V100H200");
    assert.equal(linePath("curve", 200, 100).d, "M0 100C100 100 100 0 200 0");
    assert.match(lineSvg({ kind: "straight", dash: "dashes", width: 2 }, 100, 10, "#000"), /stroke-dasharray="8 5"/);
    assert.match(lineSvg({ kind: "straight", dash: "dots", width: 2 }, 100, 10, "#000"), /stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0 4"/);
  });
  test("the canvas draws it in its color", () => {
    assert.match(svgOf({ id: "l", type: "line", content: {}, options: { kind: "arrow", color: "#ff0000", width: 6 }, frame: { x: 0, y: 0, w: 300, h: 40 } }), /<path d="M0 20H300" fill="none" stroke="#ff0000" stroke-width="6"/);
  });
});

describe("Elements: graphics and illustrations library, searchable; stickers (rows B, piece 2)", () => {
  test("a library of our own drawings in four kinds, every one with a name, searchable", () => {
    assert.ok(GRAPHICS.length >= 40, String(GRAPHICS.length));
    assert.deepEqual(GRAPHIC_CATEGORIES.map((c) => c.label), ["Illustrations", "Hand-drawn", "Seasonal", "Stickers"]);
    for (const c of GRAPHIC_CATEGORIES) assert.ok(GRAPHICS.filter((g) => g.category === c.value).length >= 8, c.value);
    assert.equal(new Set(GRAPHICS.map((g) => g.id)).size, GRAPHICS.length);
    assert.ok(findGraphics("leaf").some((g) => g.id === "leaves"));
    assert.ok(findGraphics("snow", "seasonal").some((g) => g.id === "snowflake"));
    assert.deepEqual(findGraphics("snow", "stickers"), []);
    assert.ok(findGraphics("", "stickers").every((g) => g.category === "stickers"));
  });
  test("a graphic draws in its two colors, square in its box; a sticker's words are in the second color", () => {
    const s = graphicSvg("sale", 200, 100, "#ff0000", "#00ff00");
    assert.match(s, /^<g transform="translate\(50 0\) scale\(1\)" fill="#ff0000">/);
    assert.match(s, /<text [^>]*fill="#00ff00">SALE<\/text>/);
    assert.match(graphicSvg("scribble", 100, 100, "#123456", "#fff"), /fill="none" stroke="#123456" stroke-width="5"/);
    assert.doesNotMatch(GRAPHICS.map((g) => g.svg).join(""), /<script|href=|on\w+=/i);
  });
  test("its picker (search, Show, a picture of each) is in Content; its colors under Style", () => {
    const src = read("src/design/ui/CanvasWidgetExtras.tsx");
    assert.match(src, /data-testid="ds-graphic-search"/);
    assert.match(src, /data-testid="ds-graphic-category"/);
    assert.equal(WIDGETS.graphic.options.color.tab, "style");
    assert.equal(WIDGETS.graphic.options.graphic.showIf(() => ""), false);
  });
});

describe("Elements: tables, rows, columns, merge, cell colors (row B, piece 9)", () => {
  test("cells come from typed words (| between) or a spreadsheet's paste (tabs)", () => {
    assert.deepEqual(tableCells("a | b\nc | d\n"), [["a", "b"], ["c", "d"]]);
    assert.deepEqual(tableCells("a\tb\tc\n1\t2\t3"), [["a", "b", "c"], ["1", "2", "3"]]);
    assert.deepEqual(pastedTable("Day\tOpen\nMon\t8-5\nTue\t8-5"), { data: "Day | Open\nMon | 8-5\nTue | 8-5", rows: 3, cols: 2 });
    assert.equal(pastedTable("  \n"), null);
    assert.deepEqual(tableGrid("a | b | c", 2, 2), [["a", "b"], ["", ""]]);
  });
  test("merge: a cell holding < joins the one on its left; Merge cells writes them", () => {
    assert.deepEqual(tableSpans([["Hours", "<", "<"], ["Mon", "8", "5"]])[0], [{ text: "Hours", col: 0, span: 3 }]);
    assert.equal(mergeCells("a | b | c\nd | e | f", 2, 3, 1, 1, 3), "a | < | <\nd | e | f");
  });
  test("the canvas draws the header band, the cells, the lines and the words; merged cells as one", () => {
    const svg = svgOf({ id: "t", type: "table", content: { data: "Service | Price\nMowing | $35" }, options: { rows: 2, cols: 2, headerColor: "#000000", cellColor: "#ffffff", lineColor: "#cccccc", textColor: "#111111" }, frame: { x: 0, y: 0, w: 400, h: 100 } });
    assert.match(svg, /<rect width="400" height="50" fill="#000000"\/>/);
    assert.match(svg, /font-weight="700" fill="#ffffff">Service<\/text>/);
    assert.match(svg, /font-weight="400" fill="#111111">\$35<\/text>/);
    const merged = svgOf({ id: "t", type: "table", content: { data: "Hours | <\nMon | 8-5" }, options: { rows: 2, cols: 2 }, frame: { x: 0, y: 0, w: 400, h: 100 } });
    assert.match(merged, /<rect x="0" y="0" width="400" height="50" fill="none"/);
  });
  test("Rows, Columns, Header row in Content; Header, Cell, Line and Words colors under Style; Paste and Merge cells buttons", () => {
    const o = WIDGETS.table.options;
    assert.deepEqual(["rows", "cols", "header"].map((k) => o[k].tab), [undefined, undefined, undefined]);
    assert.deepEqual(["headerColor", "cellColor", "lineColor", "textColor"].map((k) => o[k].tab), ["style", "style", "style", "style"]);
    const src = read("src/design/ui/CanvasWidgetExtras.tsx");
    assert.match(src, /testId="ds-table-paste"/);
    assert.match(src, /data-testid="ds-table-merge-go"/);
  });
});

describe("Elements: charts, paste from a spreadsheet (row E, piece 9)", () => {
  test("pasted label and number columns become the data table; a heading row is skipped", () => {
    assert.deepEqual(pastedChartRows("Month\tJobs\nMar\t12\nApr\t28\n"), [{ label: "Mar", value: "12" }, { label: "Apr", value: "28" }]);
    assert.deepEqual(pastedChartRows("Spring\t$1200"), [{ label: "Spring", value: "1200" }]);
    assert.deepEqual(pastedChartRows("no numbers here"), []);
    assert.match(read("src/design/ui/CanvasWidgetExtras.tsx"), /testId="ds-chart-paste"/);
  });
});

describe("Text: font combinations, the Text combination widget (row B, piece 3)", () => {
  test("the mockup's combinations and more, each two editable lines", () => {
    for (const label of ["Big sale", "Thank you", "Now open", "20% off"]) assert.ok(TEXT_COMBOS.some((c) => c.label === label), label);
    assert.deepEqual(Object.keys(WIDGETS["text-combo"].slots), ["top", "bottom"]);
  });
  test("the canvas draws both lines, the accent line in the accent color, fitted to the box", () => {
    const svg = svgOf({ id: "c", type: "text-combo", content: { top: "Big", bottom: "Sale" }, options: { combo: "big-sale", accentColor: "#ff0000" }, style: { base: { color: "#111111" } }, frame: { x: 0, y: 0, w: 600, h: 300 } });
    assert.match(svg, /fill="#111111" text-anchor="middle">BIG<\/text>/);
    assert.match(svg, /font-weight="900" fill="#ff0000" text-anchor="middle">SALE<\/text>/);
    assert.match(read("src/design/ui/CanvasWidgetExtras.tsx"), /onClick=\{\(\) => setContent\(\{ \.\.\.w\.content, top: c\.top, bottom: c\.bottom \}, \{ combo: c\.id \}\)\}/);
  });
});

describe("options under Style (OptionSpec.tab)", () => {
  test("the panel draws them under Style, never under Content", () => {
    const src = read("src/design/ui/DesignBuilder.tsx");
    // review/1117: one implementation with Media Studio's. Content leaves out every tabbed option, and TabOptions
    // (LogoPanels.tsx) draws the Style ones, and the Advanced ones, once.
    assert.match(src, /filter\(\(\[, o\]\) => !o\.tab && \(!o\.modes/);
    assert.match(src, /<TabOptions w=\{w\} def=\{def\} mode=\{mode\} studio=\{studioId\} tab="style"/);
    assert.match(read("src/design/ui/LogoPanels.tsx"), /filter\(\(\[, o\]\) => o\.tab === tab &&/);
  });
});
