// test/design-builder-editing.test.mjs — the Design Builder edited the way
// Elementor's editor is (Brandon's newsletter walk, 28 Oct 2026, register
// items D-BUILDER-* and D-NL-* 5-16): drag and drop between columns,
// Containers and sections, "+ Add section" with a structure, templates on the
// page, flex containers in page AND email output, per-part styles, the
// Advanced tab (hide on screens, CSS id), the newsletter starter built from
// separate widgets, and merge tags shown as written on the canvas.
//
// These are unit tests of the edit operations and compilers. They are not a
// walk: nothing here clicks the builder.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { normalizeSite, validateDoc } from "../src/design/schema.ts";
import * as ops from "../src/design/editOps.ts";
import { compilePage, stripAnnotations } from "../src/design/compile.ts";
import { compileEmail, stripEmailAnnotations } from "../src/design/email/compileEmail.ts";
import { inboxPreview } from "../src/design/email/inboxPreview.ts";
import { newsletterStarter } from "../src/design/email/samples.ts";
import { emailToWeb, webHtml } from "../src/design/email/webFormat.ts";
import { knownTypes, WIDGETS, elementorMap } from "../src/design/widgets/index.ts";
import { MODES, widgetsForMode } from "../src/design/modes.ts";
import { MAX_BOX_DEPTH } from "../src/design/schema.ts";
import { NEUTRAL_BRAND_KIT } from "../src/lib/brandKit.ts";
import { cleanEditorHtml, mergeTag } from "../src/design/ui/SlotEditors.tsx";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");

const W = (id, type = "heading", extra = {}) => ({ id, type, content: type === "heading" ? { text: id } : {}, ...extra });
const BOX = (id, children = [], options = { direction: "column" }) => ({ id, type: "group", content: {}, options, children });

function site(sections, mode = "website") {
  return normalizeSite({
    schema: "ia-design-site", version: 1, id: "x", name: "X", theme: { skin: "signal", scheme: "light", preset: "simple" }, header: [], footer: [],
    pages: [{ schema: "ia-design", version: 1, mode, id: "p", title: "P", theme: { skin: "signal", scheme: "light", preset: "simple" }, sections }],
  });
}
const two = () => site([
  { id: "s1", columns: [{ id: "s1-c1", widgets: [W("a"), W("b"), W("c")] }, { id: "s1-c2", widgets: [W("d")] }] },
  { id: "s2", columns: [{ id: "s2-c1", widgets: [BOX("box1", [W("e"), BOX("box2", [W("f")])])] }] },
  { id: "s3", columns: [{ id: "s3-c1", widgets: [] }] },
]);
const ids = (list) => list.map((w) => w.id);
const col = (s, sec, c) => s.pages[0].sections.find((x) => x.id === sec).columns.find((x) => x.id === c).widgets;

describe("drag and drop (D-BUILDER-DRAG-BETWEEN, D-BUILDER-DRAG-FROM-PANEL)", () => {
  test("a widget moves to another column, in another section, at the drop point", () => {
    const s = ops.moveWidgetTo(two(), 0, "b", { ownerId: "s3-c1", index: 0 });
    assert.deepEqual(ids(col(s, "s1", "s1-c1")), ["a", "c"]);
    assert.deepEqual(ids(col(s, "s3", "s3-c1")), ["b"]);
    const t = ops.moveWidgetTo(two(), 0, "a", { ownerId: "s1-c2", index: 1 });
    assert.deepEqual(ids(col(t, "s1", "s1-c2")), ["d", "a"]);
  });

  test("reordering in its own list: the index is where the line was drawn, before the move", () => {
    assert.deepEqual(ids(col(ops.moveWidgetTo(two(), 0, "a", { ownerId: "s1-c1", index: 3 }), "s1", "s1-c1")), ["b", "c", "a"]);
    assert.deepEqual(ids(col(ops.moveWidgetTo(two(), 0, "a", { ownerId: "s1-c1", index: 2 }), "s1", "s1-c1")), ["b", "a", "c"]);
    assert.deepEqual(ids(col(ops.moveWidgetTo(two(), 0, "c", { ownerId: "s1-c1", index: 0 }), "s1", "s1-c1")), ["c", "a", "b"]);
    const same = two();
    assert.equal(ops.moveWidgetTo(same, 0, "b", { ownerId: "s1-c1", index: 1 }), same, "dropping where it is changes nothing");
    assert.equal(ops.moveWidgetTo(same, 0, "b", { ownerId: "s1-c1", index: 2 }), same);
  });

  test("into and out of a Container (nested)", () => {
    const s = ops.moveWidgetTo(two(), 0, "a", { ownerId: "box2", index: 0 });
    const box1 = col(s, "s2", "s2-c1")[0];
    assert.deepEqual(ids(box1.children[1].children), ["a", "f"]);
    const out = ops.moveWidgetTo(two(), 0, "f", { ownerId: "s1-c2", index: 0 });
    assert.deepEqual(ids(col(out, "s1", "s1-c2")), ["f", "d"]);
    assert.deepEqual(col(out, "s2", "s2-c1")[0].children[1].children, []);
  });

  test("a Container never goes into itself or into a Container inside it", () => {
    const s = two();
    assert.equal(ops.canDrop(s, 0, "box1", "box1"), false);
    assert.equal(ops.canDrop(s, 0, "box1", "box2"), false);
    assert.equal(ops.moveWidgetTo(s, 0, "box1", { ownerId: "box2", index: 0 }), s);
    assert.equal(ops.canDrop(s, 0, "box2", "s1-c1"), true);
    assert.equal(ops.canDrop(s, 0, "a", "b"), false, "a heading is not a list");
  });

  test("nesting stops at MAX_BOX_DEPTH", () => {
    let deep = W("leaf");
    for (let i = MAX_BOX_DEPTH - 1; i >= 0; i--) deep = BOX(`n${i}`, [deep]);
    const s = site([{ id: "s1", columns: [{ id: "c1", widgets: [deep] }] }, { id: "s2", columns: [{ id: "c2", widgets: [BOX("tall", [BOX("tall2", [W("z")])])] }] }]);
    const last = `n${MAX_BOX_DEPTH - 1}`;
    assert.equal(ops.canDrop(s, 0, null, last), false, "nothing new goes into a Container at the deepest level");
    assert.equal(ops.canDrop(s, 0, "tall", `n${MAX_BOX_DEPTH - 3}`), false, "a two-level Container does not fit near the bottom");
    assert.equal(ops.canDrop(s, 0, "tall", "c1"), true);
  });

  test("a tile dropped from the panel lands at the drop point, in a column or a Container", () => {
    const r = ops.insertWidgetAt(two(), 0, "button", { ownerId: "s1-c1", index: 1 });
    assert.ok(r.id);
    assert.deepEqual(ids(col(r.site, "s1", "s1-c1")), ["a", r.id, "b", "c"]);
    const inBox = ops.insertWidgetAt(two(), 0, "text", { ownerId: "box2", index: 1 });
    assert.deepEqual(ids(col(inBox.site, "s2", "s2-c1")[0].children[1].children), ["f", inBox.id]);
    const box = ops.insertWidgetAt(two(), 0, "group", { ownerId: "s3-c1", index: 0 });
    assert.deepEqual(col(box.site, "s3", "s3-c1")[0].children, [], "a new Container starts empty and holds widgets");
    assert.equal(ops.insertWidgetAt(two(), 0, "button", { ownerId: "a", index: 0 }).id, "", "a widget is not a drop target");
  });

  test("sections reorder by their handle", () => {
    const order = (s) => s.pages[0].sections.map((x) => x.id);
    assert.deepEqual(order(ops.moveSectionTo(two(), 0, "s3", 0)), ["s3", "s1", "s2"]);
    assert.deepEqual(order(ops.moveSectionTo(two(), 0, "s1", 3)), ["s2", "s3", "s1"]);
    assert.deepEqual(order(ops.moveSectionTo(two(), 0, "s1", 2)), ["s2", "s1", "s3"]);
    const s = two();
    assert.equal(ops.moveSectionTo(s, 0, "s2", 1), s);
    assert.equal(ops.moveSectionTo(s, 0, "s2", 2), s);
  });

  test("every move keeps the document valid (unique ids, nothing lost)", () => {
    let s = two();
    s = ops.moveWidgetTo(s, 0, "e", { ownerId: "s1-c1", index: 0 });
    s = ops.moveWidgetTo(s, 0, "box2", { ownerId: "s3-c1", index: 0 });
    s = ops.moveSectionTo(s, 0, "s3", 0);
    assert.deepEqual(validateDoc(JSON.parse(JSON.stringify(s.pages[0])), knownTypes()), []);
    const all = JSON.stringify(s).match(/"id":"[a-f]"/g).sort();
    assert.deepEqual(all, ['"id":"a"', '"id":"b"', '"id":"c"', '"id":"d"', '"id":"e"', '"id":"f"']);
  });
});

describe("+ Add section | Add template (D-BUILDER-ADD-SECTION-ON-CANVAS)", () => {
  test("a structure is a section with one column per share, at the position", () => {
    const r = ops.addSectionAt(two(), 0, [1, 2], 1);
    const s = r.site.pages[0].sections;
    assert.equal(s[1].id, r.id);
    assert.deepEqual(s[1].columns.map((c) => c.span), [1, 2]);
    const even = ops.addSectionAt(two(), 0, [1, 1, 1], 3);
    assert.deepEqual(even.site.pages[0].sections[3].columns.map((c) => c.span), [undefined, undefined, undefined], "equal shares carry no span (the grid's default)");
  });

  test("changing a section's structure keeps every widget", () => {
    const fewer = ops.setStructure(two(), 0, "s1", [1]);
    assert.deepEqual(ids(col(fewer, "s1", "s1-c1")), ["a", "b", "c", "d"]);
    const more = ops.setStructure(two(), 0, "s1", [1, 1, 2]);
    const cols = more.pages[0].sections[0].columns;
    assert.equal(cols.length, 3);
    assert.deepEqual(cols.map((c) => c.span), [1, 1, 2]);
    assert.deepEqual(ids(cols[1].widgets), ["d"]);
  });

  test("a template's sections arrive with fresh ids", () => {
    const tpl = newsletterStarter("Summit", 2).pages[0].sections.filter((x) => x.id === "lead" || x.id === "more");
    const target = newsletterStarter("Summit", 3);
    const r = ops.insertSections(target, 0, tpl, 2);
    assert.equal(r.ids.length, 2);
    assert.deepEqual(validateDoc(JSON.parse(JSON.stringify(r.site.pages[0])), knownTypes()), [], "no id is used twice");
    assert.equal(r.site.pages[0].sections[2].id, r.ids[0]);
  });
});

describe("flex containers (D-BUILDER-FLEX-CONTAINERS)", () => {
  test("flex settings are set and taken off cleanly", () => {
    let s = ops.setFlex(two(), 0, "s1", { direction: "row", justify: "between", gap: 24 });
    assert.deepEqual(s.pages[0].sections[0].flex, { direction: "row", justify: "between", gap: 24 });
    s = ops.setFlex(s, 0, "s1", { justify: undefined });
    assert.deepEqual(s.pages[0].sections[0].flex, { direction: "row", gap: 24 });
    s = ops.setFlex(s, 0, "s1", null);
    assert.equal("flex" in s.pages[0].sections[0], false);
    const c = ops.setFlex(two(), 0, "s1-c1", { direction: "row", reverse: true, wrap: false });
    assert.deepEqual(c.pages[0].sections[0].columns[0].flex, { direction: "row", reverse: true, wrap: false });
  });

  test("page: a section's columns become a flex row; a column's widgets flex with direction, reverse, wrap", () => {
    let s = ops.setFlex(two(), 0, "s1", { direction: "row", justify: "center", align: "center", gap: 20 });
    s = ops.setFlex(s, 0, "s1-c1", { direction: "row", reverse: true, wrap: false, justify: "evenly" });
    const out = compilePage({ ...s.pages[0], theme: s.theme }, { kit: NEUTRAL_BRAND_KIT });
    const css = out.criticalCss + out.css;
    assert.match(css, /\.d-s1>\.ds-in\{display:flex;flex-direction:row;justify-content:center;align-items:center;gap:20px\}/);
    assert.match(css, /\.d-s1-c1\{flex-direction:row-reverse;flex-wrap:nowrap;justify-content:space-evenly\}/);
    assert.match(out.html, /class="ds-col ds-row d-s1-c1"/);
    assert.doesNotMatch(css, /\.d-s1>\.ds-in\{grid-template-columns/, "a flex section has no grid template");
  });

  test("page: a Container reverses and stops wrapping", () => {
    const s = site([{ id: "s1", columns: [{ id: "c1", widgets: [BOX("bx", [W("a"), W("b")], { direction: "row", reverse: true, wrap: false, justify: "around" })] }] }]);
    const out = compilePage({ ...s.pages[0], theme: s.theme }, { kit: NEUTRAL_BRAND_KIT });
    assert.match(out.criticalCss, /\.d-bx\{justify-content:space-around;flex-direction:row-reverse;flex-wrap:nowrap\}/);
  });

  test("email: a row Container is a table row whose cells stack on a phone; a column Container is its widgets in order", () => {
    const s = site([{ id: "s1", columns: [{ id: "c1", widgets: [BOX("bx", [W("a"), W("b")], { direction: "row", gap: 16 }), BOX("by", [W("c"), W("d")], { direction: "column" })] }] }], "email");
    const out = compileEmail({ ...s.pages[0], theme: s.theme }, { kit: NEUTRAL_BRAND_KIT });
    assert.match(out.html, /<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="margin:0 0 16px"><tr><td class="ecol" width="276" valign="top" style="width:276px;padding-right:16px"><h2[^>]*>a<\/h2><\/td><td class="ecol" width="260" valign="top" style="width:260px"><h2[^>]*>b<\/h2><\/td><\/tr><\/table>/);
    assert.match(out.html, /<div><h2[^>]*>c<\/h2><h2[^>]*>d<\/h2><\/div>/);
    assert.ok(out.multiColumn);
    assert.match(out.html, /@media \(max-width:620px\)\{\.ecol\{display:block!important/);
    assert.deepEqual(out.dropped, [], "a Container is an email widget now");
  });

  test("email: reverse puts the cells right to left; a column set to a row lays its widgets side by side; a section set to a column stacks its columns", () => {
    const s = site([
      { id: "s1", columns: [{ id: "c1", widgets: [BOX("bx", [W("a"), W("b")], { direction: "row", reverse: true })] }] },
      { id: "s2", columns: [{ id: "c2", flex: { direction: "row" }, widgets: [W("x"), W("y")] }] },
      { id: "s3", flex: { direction: "column" }, columns: [{ id: "c3", widgets: [W("p")] }, { id: "c4", widgets: [W("q")] }] },
    ], "email");
    const html = compileEmail({ ...s.pages[0], theme: s.theme }, { kit: NEUTRAL_BRAND_KIT }).html;
    assert.ok(html.indexOf(">b</h2>") < html.indexOf(">a</h2>"));
    assert.match(html, /<td class="ecol"[^>]*><h2[^>]*>x<\/h2><\/td><td class="ecol"[^>]*><h2[^>]*>y<\/h2><\/td>/);
    assert.match(html, /<div><h2[^>]*>p<\/h2><\/div><div><h2[^>]*>q<\/h2><\/div>/);
  });

  test("older designs compile byte for byte: no flex, no parts, no hide flags means no new CSS or markup", () => {
    const s = two();
    const before = compilePage({ ...s.pages[0], theme: s.theme }, { kit: NEUTRAL_BRAND_KIT });
    const touched = ops.setFlex(ops.setFlex(s, 0, "s1", { gap: 4 }), 0, "s1", null);
    const after = compilePage({ ...touched.pages[0], theme: touched.theme }, { kit: NEUTRAL_BRAND_KIT });
    assert.equal(after.html, before.html);
    assert.equal(after.criticalCss + after.css, before.criticalCss + before.css);
  });
});

describe("Style and Advanced tabs (D-BUILDER-PANEL-TABS, D-BUILDER-COMPOUND-PARTS-STYLE)", () => {
  const card = () => site([{ id: "s1", columns: [{ id: "c1", widgets: [{ id: "ib", type: "image-box", content: { title: "T", body: "<p>B</p>", link: { href: "https://x.example/" } } }] }] }]);
  const card2 = () => site([{ id: "s1", columns: [{ id: "c1", widgets: [{ id: "ib", type: "image-box", content: { title: "T", body: "<p>B</p>", link: { href: "https://x.example/" } } }] }] }], "email");

  test("each part of a compound widget is styled on its own; content is never touched", () => {
    let s = ops.setPartStyle(card(), 0, "ib", "title", { color: "#123456", fontSize: 28 });
    s = ops.setPartStyle(s, 0, "ib", "link", { textDecoration: "underline" });
    const w = col(s, "s1", "c1")[0];
    assert.deepEqual(w.style.parts, { title: { color: "#123456", fontSize: 28 }, link: { textDecoration: "underline" } });
    assert.equal(ops.contentOf(s), ops.contentOf(card()));
    const out = compilePage({ ...s.pages[0], theme: s.theme }, { kit: NEUTRAL_BRAND_KIT });
    assert.match(out.criticalCss, /\.d-ib h3\{color:#123456;font-size:28px\}/);
    assert.match(out.criticalCss, /\.d-ib \.ds-more\{text-decoration:underline\}/);
    assert.match(out.html, /<article class="ds-card d-ib"/, "the widget carries the class its part rules hang on");
    const off = ops.setPartStyle(ops.setPartStyle(s, 0, "ib", "title", { color: undefined, fontSize: undefined }), 0, "ib", "link", { textDecoration: undefined });
    assert.equal(col(off, "s1", "c1")[0].style, undefined, "an emptied part leaves no style behind");
  });

  test("email: parts are inline on their own element", () => {
    const s = ops.setPartStyle(ops.setPartStyle(card2(), 0, "ib", "title", { color: "#123456" }), 0, "ib", "text", { fontSize: 18 });
    const html = compileEmail({ ...s.pages[0], theme: s.theme }, { kit: NEUTRAL_BRAND_KIT }).html;
    assert.match(html, /<h3 style="[^"]*;color:#123456">/);
    assert.match(html, /<p style="margin:0 0 16px;font-size:18px">B<\/p>/);
  });

  test("every compound widget names its parts, and every part has a selector", () => {
    for (const t of ["image-box", "icon-box", "testimonial", "price-table", "counter", "cta", "progress-bar", "alert"]) {
      const parts = WIDGETS[t].parts;
      assert.ok(parts && Object.keys(parts).length >= 2, t);
      for (const p of Object.values(parts)) assert.ok(p.selector && p.label, `${t} part`);
    }
  });

  test("hide on desktop / tablet / phone are separate bands; the CSS id lands on the element", () => {
    let s = ops.setStyleMeta(two(), 0, "a", { hideOn: { desktop: true, phone: true }, cssId: "lead-in", className: "big" });
    const w = col(s, "s1", "s1-c1")[0];
    assert.deepEqual(w.style, { hideOn: { desktop: true, phone: true }, cssId: "lead-in", className: "big" });
    const out = compilePage({ ...s.pages[0], theme: s.theme }, { kit: NEUTRAL_BRAND_KIT });
    const css = out.criticalCss + out.css;
    assert.match(css, /@media \(min-width:1025px\)\{\.d-a\{display:none!important\}\}/);
    assert.match(css, /@media \(max-width:767px\)\{\.d-a\{display:none!important\}\}/);
    assert.doesNotMatch(css, /min-width:768px\) and \(max-width:1024px\)\{\.d-a/, "tablet stays shown");
    assert.match(out.html, /<h2 class="ds-h d-a big" id="lead-in">/);
    s = ops.setStyleMeta(s, 0, "a", { hideOn: null, cssId: "", className: "" });
    assert.equal(col(s, "s1", "s1-c1")[0].style, undefined);
  });

  test("email: hide on phone is a class the head's media query reads", () => {
    const s = ops.setStyleMeta(site([{ id: "s1", columns: [{ id: "c1", widgets: [W("a")] }] }], "email"), 0, "a", { hideOn: { phone: true } });
    const html = compileEmail({ ...s.pages[0], theme: s.theme }, { kit: NEUTRAL_BRAND_KIT }).html;
    assert.match(html, /<div class="ehp"><h2/);
    assert.match(html, /\.ehp\{display:none!important/);
  });

  test("the new Advanced props compile: width, position, offset, z-index, italic, underline", () => {
    const s = ops.setStyle(two(), 0, "a", "base", { width: 300, position: "absolute", offset: { top: 10, left: 5 }, zIndex: 3, fontStyle: "italic", textDecoration: "underline" });
    const css = compilePage({ ...s.pages[0], theme: s.theme }, { kit: NEUTRAL_BRAND_KIT }).criticalCss;
    assert.match(css, /\.d-a\{font-style:italic;text-decoration:underline;width:300px;max-width:100%;position:absolute;top:10px;left:5px;z-index:3\}/);
  });
});

describe("text and merge tags (D-BUILDER-TEXT-EDITOR, D-BUILDER-DYNAMIC-TAGS, D-NL-TAGS-NOT-SAMPLES, D-BUILDER-SELECTION-OUTLINE)", () => {
  test("a dynamic tag is written with its fallback", () => {
    assert.equal(mergeTag("first name", "reader"), "{{first name|reader}}");
    assert.equal(mergeTag("my business name", ""), "{{my business name}}");
    assert.equal(mergeTag("first name", "a|b}"), "{{first name|ab}}", "a fallback cannot break the tag");
  });

  test("the visual editor stores paragraphs, not the browser's divs", () => {
    assert.equal(cleanEditorHtml("<div>One</div><div><b>Two</b></div>"), "<p>One</p><p><strong>Two</strong></p>");
    assert.equal(cleanEditorHtml("Plain"), "<p>Plain</p>");
    assert.equal(cleanEditorHtml('<p style="color:red">A</p><p><br></p>'), "<p>A</p>");
  });

  test("the canvas shows tags as written unless Sample names is on", () => {
    const c = compileEmail({ ...newsletterStarter("Summit", 2).pages[0], theme: newsletterStarter("Summit", 2).theme }, { kit: NEUTRAL_BRAND_KIT });
    assert.match(inboxPreview(c.html, "apple", { fill: false }).html, /Hi \{\{first name\|reader\}\},/);
    assert.match(inboxPreview(c.html, "apple", { fill: true }).html, /Hi Alex,/);
    const builder = read("src/design/ui/DesignBuilder.tsx");
    assert.match(builder, /const \[sampleNames, setSampleNames\] = useState\(false\);/);
    assert.match(builder, /inboxPreview\(email\.html, inbox, \{ dark: darkPreview, sample: props\.previewSample, fill: sampleNames \}\)/);
  });

  test("email preview: EVERY paragraph of a text widget carries its id, so the selection covers all of it; the sent bytes are unchanged", () => {
    const s = site([{ id: "s1", columns: [{ id: "c1", widgets: [{ id: "t1", type: "text", content: { body: "<p>One</p><ul><li>a</li></ul><p>Two</p>" } }] }] }], "email");
    const doc = { ...s.pages[0], theme: s.theme };
    const a = compileEmail(doc, { kit: NEUTRAL_BRAND_KIT, annotate: true }).html;
    assert.equal((a.match(/data-ds-id="t1"/g) || []).length, 3);
    assert.doesNotMatch(a, /<li[^>]*data-ds-id/, "only top-level blocks");
    assert.equal(stripEmailAnnotations(a), compileEmail(doc, { kit: NEUTRAL_BRAND_KIT }).html);
  });
});

describe("the newsletter starter (D-NL-STARTER-SEPARATE-WIDGETS)", () => {
  test("stories are Containers of Image, Heading, Text and Button; the greeting is {{first name|reader}}", () => {
    const s = newsletterStarter("Summit", 4, "Oct 22, 2026");
    const secs = s.pages[0].sections;
    const stories = [secs.find((x) => x.id === "lead").columns[0].widgets[0], ...secs.find((x) => x.id === "more").columns.map((c) => c.widgets[0])];
    for (const st of stories) {
      assert.equal(st.type, "group");
      assert.deepEqual(st.children.map((w) => w.type), ["image", "heading", "text", "button"]);
    }
    assert.ok(!JSON.stringify(s).includes('"image-box"'), "no Image box anywhere");
    assert.match(secs.find((x) => x.id === "intro").columns[0].widgets[0].content.body, /Hi \{\{first name\|reader\}\},/);
    assert.deepEqual(validateDoc(JSON.parse(JSON.stringify(s.pages[0])), knownTypes()), []);
  });

  test("it compiles for inboxes with nothing dropped, and re-formats for the web story by story", () => {
    const s = newsletterStarter("Summit", 4);
    const out = compileEmail({ ...s.pages[0], theme: s.theme }, { kit: NEUTRAL_BRAND_KIT });
    assert.deepEqual(out.dropped, []);
    const web = webHtml(emailToWeb({ ...s.pages[0], theme: s.theme }));
    assert.match(web, /<h3>Story 2<\/h3>/);
  });
});

describe("the widget set (Elementor audit, 28 Oct 2026)", () => {
  test("the added Elementor widgets exist, map their Elementor slugs and compile", () => {
    const map = elementorMap();
    for (const [slug, type] of [["progress", "progress-bar"], ["alert", "alert"], ["call-to-action", "cta"], ["countdown", "countdown"], ["code-highlight", "code"], ["soundcloud", "audio"]]) assert.equal(map[slug], type, slug);
    for (const t of ["progress-bar", "alert", "cta", "countdown", "code", "audio"]) assert.ok(MODES.website.widgets.includes(t), t);
    const s = site([{ id: "s1", columns: [{ id: "c1", widgets: ["progress-bar", "alert", "cta", "countdown", "code", "audio"].map((t, i) => ({ id: `w${i}`, type: t, content: t === "audio" ? { url: "https://soundcloud.com/x/y" } : {} })) }] }]);
    const out = compilePage({ ...s.pages[0], theme: s.theme }, { kit: NEUTRAL_BRAND_KIT });
    assert.deepEqual(out.unknown, []);
    assert.match(out.html, /role="progressbar"/);
    assert.match(out.js, /data-until/, "the countdown ships its own small script");
  });

  test("email offers the Container and the email-safe new widgets, and draws each without dropping it", () => {
    const offered = widgetsForMode("email").map((d) => d.type);
    for (const t of ["group", "icon-list", "counter", "rating", "progress-bar", "alert", "cta"]) assert.ok(offered.includes(t), t);
    const s = site([{ id: "s1", columns: [{ id: "c1", widgets: ["icon-list", "counter", "rating", "progress-bar", "alert", "cta"].map((t, i) => ({ id: `w${i}`, type: t, content: {} })) }] }], "email");
    const out = compileEmail({ ...s.pages[0], theme: s.theme }, { kit: NEUTRAL_BRAND_KIT });
    assert.deepEqual(out.dropped, []);
    assert.match(out.html, /&#10003;/);
    assert.match(out.html, /<td width="70%" bgcolor=/);
  });
});

describe("the builder screen (source checks; the clicks are Brandon's walk)", () => {
  const builder = read("src/design/ui/DesignBuilder.tsx");
  const chrome = read("src/design/ui/CanvasChrome.ts");
  test("Content | Style | Advanced for every widget, column and section; the old Look panel is gone", () => {
    assert.match(builder, /<PanelTabs tab=\{tab\} setTab=\{setTab\} \/>/);
    assert.doesNotMatch(builder, />Look</);
    assert.match(read("src/design/ui/StyleControls.tsx"), /\[\["content", first\], \["style", "Style"\], \["advanced", "Advanced"\]\]/);
  });
  test("the canvas layer: section handle (add, select/drag, duplicate, delete), one-click widget selection, drop line, Add section | Add template", () => {
    for (const act of ["add-above", "grab", "dup", "del", "wgrab", "pick", "template", "structure"]) assert.ok(chrome.includes(`data-ds-act="${act}"`), act);
    assert.match(chrome, /One click on a widget selects the widget/);
    assert.match(chrome, /if \(api\.payload\(\) \|\| e\.buttons\) return;/, "no repaint while a drag may be starting from a handle");
    assert.match(builder, /payloadRef\.current = \{ kind: "new", type \};/, "panel tiles drag onto the page (the WidgetPanel hands the type up)");
  });
});
