// test/design-getida-g10-tabs-hold-widgets.test.mjs: G10 (getida.ai design calls, Brandon 12 Nov 2026,
// "Build tabs that hold widgets first"). The approved mockup's Pricing shows one product's plans at a
// time, picked with tabs; builder Tabs panels held rich text only, so Pricing stacked all four products.
//   A Tabs widget holds one Container per tab (Elementor's Nested Tabs): any widget goes in a tab,
//   every Container control works on it, and the tab rows in the list keep their panels when tabs
//   are added, removed, moved or duplicated. New Tabs hold widgets; an older words-only Tabs is
//   unchanged (byte for byte) until "Each tab holds: Widgets" turns its words into Text widgets.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import { normalizeSite, validateDoc } from "../src/design/schema.ts";
import { compilePage, compileSite } from "../src/design/compile.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";
import { addWidget, canDrop, deleteNode, duplicateNode, findInSite, insertWidgetAt, moveNode, moveWidgetTo, setSlot, setTabsHold } from "../src/design/editOps.ts";
import { holdsWidgets, panelFor, syncTabPanels, tabsToWidgets, tabsToWords } from "../src/design/tabPanels.ts";

const OLD_TABS = { id: "tb", type: "tabs", content: { items: [{ title: "ARION", body: "<p>Websites.</p>" }, { title: "SPARK", body: "<p>CRM.</p>" }] } };
const page = (widgets) => ({ schema: "ia-design", version: 1, mode: "website", id: "pricing", title: "Pricing", theme: { skin: "signal", scheme: "light", preset: "simple" }, sections: [{ id: "s", columns: [{ id: "c", widgets }] }] });
const site = (widgets) => normalizeSite({ schema: "ia-design-site", version: 1, id: "s", name: "x", theme: { skin: "signal", scheme: "light", preset: "simple" }, header: [], footer: [], pages: [page(widgets)] });
const tabsOf = (s) => findInSite(s, 0, "tb").widget;
const build = (s) => compilePage(s.pages[0], { site: s });

// A Tabs holding widgets: ARION's panel has a heading and a price table; SPARK's a text.
const NESTED = {
  id: "tb", type: "tabs",
  content: { items: [{ title: "ARION", panel: "p-arion" }, { title: "SPARK", panel: "p-spark" }] },
  children: [
    { id: "p-arion", type: "group", content: {}, children: [
      { id: "h-arion", type: "heading", content: { text: "ARION plans" } },
      { id: "pt-arion", type: "price-table", content: { title: "Free", price: "$0" } },
    ] },
    { id: "p-spark", type: "group", content: {}, children: [{ id: "t-spark", type: "text", content: { body: "<p>SPARK plans</p>" } }] },
  ],
};

describe("G10: the compiler draws each tab's widgets", () => {
  test("each panel is its Container with its widgets; only the first is shown", () => {
    const p = build(site([NESTED]));
    const html = p.html;
    assert.match(html, /<div role="tabpanel" id="tb-p0" aria-labelledby="tb-t0" class="ds-t"><div class="ds-box">[^]*ARION plans[^]*<\/div><\/div><div role="tabpanel" id="tb-p1"/);
    assert.match(html, /<div role="tabpanel" id="tb-p1" aria-labelledby="tb-t1" class="ds-t" hidden><div class="ds-box"><div class="ds-t"><p>SPARK plans<\/p>/);
    assert.ok(p.types.includes("price-table") && p.types.includes("group"), "the widgets inside bring their own CSS");
    assert.ok(p.js.includes('querySelectorAll(".ds-tabs")'), "the tabs script ships");
  });

  test("a row's panel is found by name, whatever the order of the Containers", () => {
    const swapped = { ...NESTED, children: [NESTED.children[1], NESTED.children[0]] };
    assert.equal(panelFor(swapped, 0).id, "p-arion");
    const html = build(site([swapped])).html;
    assert.ok(html.indexOf("ARION plans") < html.indexOf("SPARK plans"));
  });

  test("an older words-only Tabs compiles byte for byte as before", () => {
    const p = build(site([OLD_TABS]));
    assert.ok(p.html.includes('<div role="tabpanel" id="tb-p0" aria-labelledby="tb-t0" class="ds-t"><p>Websites.</p></div><div role="tabpanel" id="tb-p1" aria-labelledby="tb-t1" class="ds-t" hidden><p>CRM.</p></div>'));
    assert.equal(holdsWidgets(OLD_TABS), false);
  });

  test("the schema accepts a Tabs widget's Containers, and only Containers", () => {
    const ok = normalizeSite(site([NESTED])).pages[0];
    assert.deepEqual(validateDoc(ok).filter((x) => x.path.includes("children")), []);
    const bad = { ...ok, sections: [{ id: "s", columns: [{ id: "c", widgets: [{ ...NESTED, children: [{ id: "x", type: "text", content: {} }] }] }] }] };
    assert.ok(validateDoc(bad).some((x) => x.message.includes("panels are Containers")));
    const notTabs = { ...ok, sections: [{ id: "s", columns: [{ id: "c", widgets: [{ id: "b", type: "button", content: {}, children: [] }] }] }] };
    assert.ok(validateDoc(notTabs).some((x) => x.path.endsWith("children")), "a Button still holds nothing");
  });

  test("the published site carries it", () => {
    const out = compileSite(site([NESTED]));
    assert.ok(out.files["index.html"].includes("ARION plans") && out.files["index.html"].includes("SPARK plans"));
  });
});

describe("G10: building with it", () => {
  test("a new Tabs holds widgets: each default tab's words in a Text widget in its own Container", () => {
    const r = addWidget(site([]), 0, "tabs", null);
    const w = findInSite(r.site, 0, r.id).widget;
    assert.ok(holdsWidgets(w));
    assert.equal(w.children.length, 2);
    assert.deepEqual(w.content.items.map((x) => x.panel), w.children.map((c) => c.id));
    assert.equal(w.children[0].children[0].type, "text");
    assert.equal(w.children[0].children[0].content.body, WIDGETS.tabs.slots.items.default[0].body);
    assert.ok(!("body" in w.content.items[0]), "the words moved into the Text widget");
    const ids = new Set();
    const walk = (x) => { assert.ok(!ids.has(x.id), `id ${x.id} once`); ids.add(x.id); (x.children ?? []).forEach(walk); };
    walk(w);
    const dropped = insertWidgetAt(site([]), 0, "tabs", { ownerId: "c", index: 0 });
    assert.ok(holdsWidgets(findInSite(dropped.site, 0, dropped.id).widget), "dragged from the left too");
  });

  test("a widget dropped into a tab's Container lands there; a panel cannot be dragged out", () => {
    const s = site([NESTED, { id: "loose", type: "button", content: { label: "Go" } }]);
    assert.ok(canDrop(s, 0, "loose", "p-spark"));
    const moved = moveWidgetTo(s, 0, "loose", { ownerId: "p-spark", index: 1 });
    assert.deepEqual(findInSite(moved, 0, "p-spark").widget.children.map((c) => c.id), ["t-spark", "loose"]);
    assert.equal(canDrop(s, 0, "p-arion", "c"), false, "the panel stays in its tab");
    assert.equal(moveWidgetTo(s, 0, "p-arion", { ownerId: "c", index: 0 }), s);
    assert.equal(canDrop(s, 0, "loose", "tb"), false, "nothing goes straight into the Tabs widget, only into a tab");
    const added = addWidget(s, 0, "heading", "p-spark");
    assert.equal(findInSite(added.site, 0, added.id).ownerId, "p-spark", "selected tab + click a widget on the left: it goes in the tab");
  });

  test("the tab list keeps each panel with its tab: add, move, remove", () => {
    const s = site([NESTED]);
    const rows = tabsOf(s).content.items;
    // Add (the list's + Add makes an empty row): a new empty Container.
    const add = setSlot(s, 0, "tb", "items", [...rows, {}]);
    const t1 = tabsOf(add);
    assert.equal(t1.children.length, 3);
    assert.equal(t1.content.items[2].panel, t1.children[2].id);
    assert.deepEqual(t1.children[2].children, []);
    // Move SPARK up: its panel goes with it.
    const mv = setSlot(s, 0, "tb", "items", [rows[1], rows[0]]);
    assert.deepEqual(tabsOf(mv).children.map((c) => c.id), ["p-spark", "p-arion"]);
    assert.ok(build(mv).html.indexOf("SPARK plans") < build(mv).html.indexOf("ARION plans"));
    // Remove ARION: its panel and widgets go.
    const rm = setSlot(s, 0, "tb", "items", [rows[1]]);
    assert.deepEqual(tabsOf(rm).children.map((c) => c.id), ["p-spark"]);
    assert.equal(findInSite(rm, 0, "h-arion"), null);
    // Rename keeps everything.
    const rn = setSlot(s, 0, "tb", "items", [{ ...rows[0], title: "Websites" }, rows[1]]);
    assert.deepEqual(tabsOf(rn).children, tabsOf(s).children);
  });

  test("a duplicated row gets its own empty panel, never a shared one", () => {
    const s = site([NESTED]);
    const rows = tabsOf(s).content.items;
    const d = tabsOf(setSlot(s, 0, "tb", "items", [rows[0], { ...rows[0] }, rows[1]]));
    assert.equal(new Set(d.content.items.map((x) => x.panel)).size, 3);
    assert.equal(d.content.items[0].panel, "p-arion");
  });

  test("on the page: delete, duplicate and move a tab's Container act on its tab", () => {
    const s = site([NESTED]);
    const del = deleteNode(s, 0, "p-arion");
    assert.deepEqual(tabsOf(del.site).content.items.map((x) => x.title), ["SPARK"]);
    assert.equal(deleteNode(del.site, 0, "p-spark").site, del.site, "the last tab stays");
    const dup = duplicateNode(s, 0, "p-arion");
    const t = tabsOf(dup.site);
    assert.deepEqual(t.content.items.map((x) => x.title), ["ARION", "ARION", "SPARK"]);
    assert.equal(t.content.items[1].panel, dup.id);
    assert.equal(findInSite(dup.site, 0, dup.id).widget.children.length, 2, "with its widgets");
    const up = moveNode(s, 0, "p-spark", -1);
    assert.deepEqual(tabsOf(up).content.items.map((x) => x.title), ["SPARK", "ARION"]);
  });

  test("duplicating the whole Tabs: the copy's rows name the copy's panels", () => {
    const s = site([NESTED]);
    const r = duplicateNode(s, 0, "tb");
    const copy = findInSite(r.site, 0, r.id).widget;
    assert.deepEqual(copy.content.items.map((x) => x.panel), copy.children.map((c) => c.id));
    assert.ok(!copy.children.some((c) => c.id === "p-arion"));
  });
});

describe("G10: Each tab holds Widgets or Words only (nothing lost)", () => {
  test("words to widgets: each tab's words become a Text widget", () => {
    const s = site([OLD_TABS]);
    const r = setTabsHold(s, 0, "tb", "widgets");
    const w = tabsOf(r.site);
    assert.ok(holdsWidgets(w));
    assert.deepEqual(w.children.map((c) => c.children[0].content.body), ["<p>Websites.</p>", "<p>CRM.</p>"]);
    assert.ok(build(r.site).html.includes("<p>Websites.</p>"));
  });

  test("widgets to words: Text widgets become words; other widgets are counted (Undo brings them back)", () => {
    const { widget, lost } = tabsToWords(NESTED);
    assert.equal(lost, 2, "the heading and the price table");
    assert.equal(widget.children, undefined);
    assert.deepEqual(widget.content.items, [{ title: "ARION", body: "" }, { title: "SPARK", body: "<p>SPARK plans</p>" }]);
    const back = tabsToWidgets(widget, ((n) => (p) => `${p}-${++n}`)(0));
    assert.equal(panelFor(back, 1).children[0].content.body, "<p>SPARK plans</p>");
  });

  test("syncTabPanels leaves a words-only Tabs alone", () => {
    assert.equal(syncTabPanels(OLD_TABS, () => "x"), OLD_TABS);
  });
});

test("G10: the right panel and the canvas", () => {
  const b = fs.readFileSync(new URL("../src/design/ui/DesignBuilder.tsx", import.meta.url), "utf8");
  // 26 Nov 2026: the same switch serves a Carousel's slides (Each slide holds), so the words are "Each {one} holds" with one = tab | slide, and the op is setPanelsHold.
  for (const s of ['const one = tabs ? "tab" : "slide";', "Each {one} holds", '"Widgets"', '"Words only"', "setPanelsHold(site, page, w.id, v)", "click a tab's title on the page to show it"]) assert.ok(b.includes(s), s);
  assert.match(b, /showCanvasTab\(t, i\)/, "a click on a tab title shows that tab on the canvas");
  assert.match(b, /closest\("\[role=tabpanel\]\[hidden\]"\)/, "picking something in a hidden tab shows it");
  assert.match(b, /f !== "body"/, "a tab that holds widgets has no words box");
  assert.match(b, /panelFor\(sel, tabShown\.current\[sel\.id\] \?\? 0\)/, "Tabs selected + a widget clicked on the left: it goes into the tab shown");
});

test("G10: Tabs inside a tab: each Tabs script works only its own titles and panels", () => {
  const inner = { id: "in", type: "tabs", content: { items: [{ title: "Monthly", panel: "pm" }, { title: "Yearly", panel: "py" }] }, children: [{ id: "pm", type: "group", content: {}, children: [] }, { id: "py", type: "group", content: {}, children: [] }] };
  const outer = { ...NESTED, children: [{ ...NESTED.children[0], children: [inner] }, NESTED.children[1]] };
  const p = build(site([outer]));
  assert.ok(p.js.includes('return x.closest(".ds-tabs")===t;'), "titles and panels of a Tabs inside are left to their own Tabs");
  assert.ok(p.html.includes('id="in-p1"') && p.html.includes('id="tb-p1"'));
  assert.doesNotThrow(() => new Function(p.js), "the script still parses");
});

test("G10: a link to something inside a tab (/pricing/#seo) opens that tab", () => {
  // The script run against a small stand-in page: two tabs, an anchor inside the second.
  const p = build(site([{ ...NESTED, children: [NESTED.children[0], { ...NESTED.children[1], style: { cssId: "spark" } }] }]));
  assert.ok(p.html.includes('<div class="ds-box" id="spark">'), "the tab's Container carries its CSS id as an anchor");
  const mk = (attrs = {}) => ({ attrs, hidden: false, listeners: {}, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(e, f) { (this.listeners[e] ??= []).push(f); }, click() { (this.listeners.click ?? []).forEach((f) => f()); }, scrollIntoView() { this.scrolled = true; } });
  const anchor = mk();
  const tabs = [mk(), mk()];
  const panels = [mk(), Object.assign(mk(), { hidden: true })];
  panels[0].contains = () => false; panels[1].contains = (x) => x === anchor;
  const root = { classList: { add() {} }, querySelectorAll: (s) => (s === "[role=tab]" ? tabs : panels) };
  for (const x of [...tabs, ...panels]) x.closest = () => root;
  const win = { listeners: {}, addEventListener(e, f) { (this.listeners[e] ??= []).push(f); } };
  const doc = { querySelectorAll: () => [root], getElementById: (id) => (id === "spark" ? anchor : null) };
  new Function("document", "location", "window", p.js)(doc, { hash: "#spark" }, win);
  assert.equal(panels[1].hidden, false, "the tab holding #spark is shown");
  assert.equal(panels[0].hidden, true);
  assert.equal(tabs[1].attrs["aria-selected"], "true");
  assert.ok(anchor.scrolled, "and the page goes to it");
  assert.equal(win.listeners.hashchange.length, 1, "a later link on the same page works too");
});
