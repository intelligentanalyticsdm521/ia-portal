// test/canvas-parity-1116-pick.test.mjs — Canvas Studio full parity, part 5:
// the Template widget and the Your designs widget (approved Canvas mockup,
// ledger A1; build of 16 Nov 2026), and the rows already working that the
// checklist marked partly there (replace a photo keeps its place, size and
// crop).
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { compileCanvas } from "../src/design/canvas.ts";
import { DEFAULT_THEME } from "../src/design/schema.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";
import { widgetsForStudio } from "../src/design/studios.ts";
import { loadTemplateInto, addDesignPages } from "../src/design/canvasPage.ts";
import { filterTemplates } from "../src/design/ui/CanvasPickers.tsx";
import { setSlot } from "../src/design/editOps.ts";
import { ICON_LIBRARY, ICON_CATEGORIES } from "../src/design/iconLibrary.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const page = (id, title, widgets, size = { width: 1000, height: 1000, unit: "px" }) => ({
  schema: "ia-design", version: 1, mode: "designhub", id, title, size, theme: DEFAULT_THEME,
  sections: [{ id: `${id}-canvas`, columns: [{ id: `${id}-c1`, widgets }] }],
});
const siteOf = (...pages) => ({ schema: "ia-design-site", version: 1, id: "x", name: "Summit Lawn", theme: DEFAULT_THEME, header: [], footer: [], pages });
const H = (id, x = 0) => ({ id, type: "heading", content: { text: id }, frame: { x, y: 0, w: 500, h: 100 } });
const ids = (s) => s.pages.flatMap((p) => p.sections.flatMap((sec) => [sec.id, ...sec.columns.flatMap((c) => [c.id, ...c.widgets.map((w) => w.id)])]));

describe("Templates: template library with search, kinds and sizes, the Template widget (row E, piece 11)", () => {
  test("the Template and Your designs widgets are Canvas Studio's; on the stage only a dashed box, never in a download", () => {
    for (const t of ["template", "your-designs"]) assert.ok(widgetsForStudio("canvas").some((d) => d.type === t), t);
    const doc = page("p1", "Flyer", [{ id: "t", type: "template", content: {}, frame: { x: 0, y: 0, w: 900, h: 900 } }]);
    assert.match(compileCanvas(doc, { annotate: true }).svg, /Template: pick one on the right/);
    assert.doesNotMatch(compileCanvas(doc).svg, /Template: pick one/);
  });
  test("Replace this page: the template's widgets refit to this page, its name and place kept, the Template box gone", () => {
    const site = siteOf(page("p1", "Flyer", [{ id: "t", type: "template", content: {}, frame: { x: 0, y: 0, w: 900, h: 900 } }, H("old")]), page("p2", "Back", [H("back")]));
    const tpl = siteOf(page("tp", "Spring special", [H("big", 100)], { width: 500, height: 500, unit: "px" }));
    const r = loadTemplateInto(site, 0, tpl, "replace", "t");
    assert.equal(r.page, 0);
    assert.deepEqual([r.site.pages[0].id, r.site.pages[0].title, r.site.pages.length], ["p1", "Flyer", 2]);
    const ws = r.site.pages[0].sections[0].columns[0].widgets;
    assert.deepEqual(ws.map((w) => w.type), ["heading"]);
    assert.deepEqual([ws[0].frame.x, ws[0].frame.w], [200, 1000], "refit from 500 to 1000");
    assert.equal(new Set(ids(r.site)).size, ids(r.site).length, "no id is used twice");
  });
  test("Add as a new page: after this one, and the Template box leaves this page", () => {
    const site = siteOf(page("p1", "Flyer", [{ id: "t", type: "template", content: {}, frame: { x: 0, y: 0, w: 900, h: 900 } }, H("keep")]));
    const r = loadTemplateInto(site, 0, siteOf(page("tp", "Now hiring", [H("hire")])), "add", "t");
    assert.equal(r.page, 1);
    assert.deepEqual(r.site.pages.map((p) => p.title), ["Flyer", "Now hiring"]);
    assert.deepEqual(r.site.pages[0].sections[0].columns[0].widgets.map((w) => w.id), ["keep"]);
    assert.equal(r.site.pages[1].theme, site.theme);
  });
  test("search, kinds and This size", () => {
    const t = (id, name, categories, w, h) => ({ id, name, yours: false, categories, site: () => siteOf(page(id, name, [], { width: w, height: h, unit: "px" })) });
    const list = [t("a", "Holiday hours", ["Posts", "Holidays"], 1080, 1080), t("b", "Now hiring", ["Stories"], 1080, 1920), t("c", "Spring flyer", ["Flyers"], 1000, 1000)];
    assert.deepEqual(filterTemplates(list, { q: "hiring", category: "", thisSize: false }).map((x) => x.id), ["b"]);
    assert.deepEqual(filterTemplates(list, { q: "", category: "Holidays", thisSize: false }).map((x) => x.id), ["a"]);
    assert.deepEqual(filterTemplates(list, { q: "", category: "", thisSize: true, size: { width: 1080, height: 1080, unit: "px" } }).map((x) => x.id), ["a", "c"]);
    const src = read("src/design/ui/CanvasPickers.tsx");
    for (const id of ["ds-tpl-for", "ds-tpl-search", "ds-tpl-how", "ds-tpl-load"]) assert.match(src, new RegExp(id));
    assert.match(src, /<option value="replace">Replace this page<\/option><option value="add">Add as a new page<\/option>/);
  });
});

describe("Projects: your other designs and folders, bring one in, the Your designs widget (row B, piece 12)", () => {
  test("Add its pages to this design: after the last page, refit, fresh ids, the box gone, at most 20 pages", () => {
    const site = siteOf(page("p1", "Flyer", [{ id: "y", type: "your-designs", content: {}, frame: { x: 0, y: 0, w: 9, h: 9 } }, H("keep")]));
    const other = siteOf(page("p1", "Mulch sale", [H("keep")], { width: 500, height: 500, unit: "px" }), page("p2", "Back", []));
    const r = addDesignPages(site, other, "y", 0);
    assert.equal(r.added, 2);
    assert.deepEqual(r.site.pages.map((p) => p.title), ["Flyer", "Mulch sale", "Back"]);
    assert.deepEqual(r.site.pages[0].sections[0].columns[0].widgets.map((w) => w.id), ["keep"]);
    assert.equal(new Set(ids(r.site)).size, ids(r.site).length, "no id is used twice");
    assert.equal(new Set(r.site.pages.map((p) => p.id)).size, 3);
    assert.equal(r.site.pages[1].size.width, 1000);
    const full = siteOf(...Array.from({ length: 20 }, (_, i) => page(`q${i}`, `P${i}`, [])));
    assert.equal(addDesignPages(full, other, null, 0).added, 0);
  });
  test("the panel lists your other canvas designs from the account, with a picture of each", () => {
    const src = read("src/design/ui/CanvasPickers.tsx");
    assert.match(src, /api\.get<AccountRow\[\]>\("\/api\/v1\/my-brand\/designs\?limit=50"\)/);
    assert.match(src, /x\.id !== currentId && \["designhub", "social"\]\.includes/);
    assert.match(src, /data-testid="ds-design-add".*>Add its pages to this design</);
  });
});

describe("Photo: replace a photo and keep its place, size and crop (row E, piece 4)", () => {
  test("a new picture in an Image keeps its frame and every crop, flip and adjust setting", () => {
    const img = { id: "i", type: "image", content: { image: { src: "a.jpg", alt: "" } }, options: { cropShape: "circle", zoom: 150, panX: 20, flipH: true, brightness: 10 }, frame: { x: 10, y: 20, w: 300, h: 200 } };
    const s = setSlot(siteOf(page("p1", "F", [img])), 0, "i", "image", { src: "b.jpg", alt: "" });
    const w = s.pages[0].sections[0].columns[0].widgets[0];
    assert.equal(w.content.image.src, "b.jpg");
    assert.deepEqual(w.frame, img.frame);
    assert.deepEqual(w.options, img.options);
    assert.ok(WIDGETS.image.options.cropShape);
  });
});

describe("Elements: icons, 1,500+, upload SVG (row E, piece 2)", () => {
  test("more than 1,500 icons, each drawn once, every category's names in the library, and no brand names", () => {
    const names = Object.keys(ICON_LIBRARY);
    assert.ok(names.length >= 1500, String(names.length));
    assert.equal(new Set(Object.values(ICON_LIBRARY)).size, names.length, "the package's other names for one drawing are skipped");
    assert.ok(ICON_CATEGORIES["More icons"].length > 1000);
    for (const list of Object.values(ICON_CATEGORIES)) for (const n of list) assert.ok(ICON_LIBRARY[n], n);
    assert.ok(!names.some((n) => /credit|tenant|chrome|github|figma|facebook|instagram|youtube|twitter|linkedin|slack/.test(n)));
    assert.match(read("scripts/design/gen-icon-library.mjs"), /cats\["More icons"\] = more;/);
  });
  test("Upload SVG is in the icon library window", () => {
    assert.match(read("src/design/ui/IconPicker.tsx"), /data-testid="ds-icon-upload"/);
  });
});
