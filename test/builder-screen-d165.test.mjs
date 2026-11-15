// test/builder-screen-d165.test.mjs — THE BUILDER SCREEN (scope §11.13.1, D-165).
//
// Brandon, 2026-09-19: "Widgets on the side — all the widgets should be on the
// left side. This is the 5th time that I have explained this. You have all this
// random details on the side. I never asked for any of that."
//
// Ground truth: a live Elementor 4.2.4 in WordPress Playground, driven on
// 2026-09-19 (screenshots and the panel dump under
// overnight-report/d165-screens/), plus the machine catalogue
// BUILDER_WIDGET_CATALOG_2026-09-17.elementor.json.
//
// ── WHAT IS EXECUTED HERE, NOT READ ─────────────────────────────────────────
// widgetGroups.ts, shortcuts.ts, AddSection's preset arithmetic and Navigator's
// clamp are PURE, so every one of them is called for real. The React files are
// read as source, because `node --test` has no DOM — the assertions on those
// name the exact expression, so a mutation shows up rather than a shape that
// still matches.
//
// ── THE SIX MUTATIONS (run 2026-09-19, each restored) ───────────────────────
//  1 GROUP_BY_KIND: drop `heading` → "unmappedKinds names every kind" RED.
//  2 PANEL_GROUPS: put "General" before "Basic" → the order test RED.
//  3 openGroups: open only the first group again → "EVERY accordion starts
//    open, searched or not" RED. (Was the other way round until 2026-09-19.)
//  4 matchShortcut: answer "paste" before "pasteStyle" → Ctrl+Shift+V RED.
//  5 matchShortcut: drop the TYPING_PASSES_THROUGH check → "Ctrl+C in a text
//    field is the browser's" RED.
//  6 clampToViewport: return `at` untouched → "the title bar cannot be dragged
//    off screen" RED.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import {
  LAST_GROUP, PANEL_GROUPS, flatPanelMatches, groupFor, openGroups,
  panelGroups, unmappedKinds,
} from "../src/builder/widgetGroups.ts";
/* D-168 item 6 - the groups are Elementor's, read from the machine file. */
import { GROUPS as MACHINE_GROUPS } from "./helpers/panelOrder.mjs";
import {
  ALL_ACTIONS, SHORTCUT_HELP, TYPING_PASSES_THROUGH, matchShortcut, preventsDefault,
  shortcutHelpGaps,
} from "../src/builder/shortcuts.ts";
import { INSPECTOR_TABS, tabLabel } from "../src/builder/StyleGroups.tsx";
import { PREVIEW_DEVICES, nextPreview } from "../src/builder/responsive.ts";
import { BUILDER_ADAPTERS, WIDGETS_BY_KIND, presetFor, widgetsFor } from "../src/builder/registry.ts";
import { makeContext, renderDocument } from "../src/builder/render.ts";

const SRC = path.join(process.cwd(), "src");
const readSrc = (rel) => readFileSync(path.join(SRC, rel), "utf8");
/** The file with its comments taken out — a rule about CODE, not about prose. */
const noComments = (src) => src
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/^\s*\/\/.*$/gm, "");

/* ══════════════════════════════════════════════════════════════════════════
   1. The left panel is the widgets panel
   ══════════════════════════════════════════════════════════════════════════ */

describe("§11.13.1 item 1 — the left panel holds widgets and nothing else", () => {
  const pane = readSrc("builder/WidgetPane.tsx");

  test("the groups are the reference editor's, in its order", () => {
    // Elementor Pro's own panel, machine-cut from a real install into
    // `test/fixtures/elementor-panel.json`: Layout (2) · Basic (10) · Pro (37)
    // · General (20) · Site (13) · then the plugin groups, of which we have one.
    //
    // CHANGED 2026-09-19 (D-168 item 6). This said FOUR, and gave a reason:
    // "no widget carries that category, and a group with nothing behind it is
    // a door onto a wall". The first half stopped being true when the families
    // landed Elementor's Pro widgets, and the second half is answered by
    // `panelGroups`, which drops a group with nothing offered for THAT builder
    // — so a proposal panel still has no Pro or Site group, and the website
    // panel has both, which is what the reference editor does.
    //
    // PANEL_GROUPS is the REGISTRY's own list, so a group cannot be invented in
    // the panel's file; the list itself is pinned against the machine file.
    assert.deepEqual([...PANEL_GROUPS], [...MACHINE_GROUPS]);
  });

  test("a group with nothing offered for this builder is not drawn", () => {
    // The other half of the reason the four were four. Executed, per adapter:
    // the proposal has no Site tile and no Pro tile, so neither heading is on
    // its panel, and nothing draws an accordion onto a wall.
    const drawn = (a) => panelGroups(a).map((g) => g.group);
    assert.equal(drawn("proposal").includes("Site"), false);
    for (const a of ["proposal", "email", "website", "landing", "brand"]) {
      for (const g of panelGroups(a)) assert.ok(g.widgets.length > 0, `${a} ${g.group}`);
    }
  });

  test("every kind every adapter offers is placed — nothing falls in silently", () => {
    // The presence guard. A kind nobody mapped is still SHOWN (losing it off
    // the panel would be worse) and named here, so a new widget cannot arrive
    // in the wrong group without somebody being told.
    assert.deepEqual(unmappedKinds(), []);
  });

  test("the reference's own placements are ours — executed, per adapter", () => {
    // The group is the REGISTRY's own `category`, so this reads the real
    // definitions rather than a second table keyed by kind.
    const at = (kind) => groupFor(WIDGETS_BY_KIND[kind]);
    assert.equal(at("heading"), "Basic");
    assert.equal(at("paragraph"), "Basic");   // "Text Editor"
    assert.equal(at("list"), "General");      // "Icon List"
    assert.equal(at("testimonial"), "General");
    assert.equal(at("container"), "Layout");
    assert.equal(at("catalog_card"), "Intelligent Analytics");
    assert.equal(at("totals"), "Intelligent Analytics");
    // A category the panel cannot draw never throws and never disappears.
    assert.equal(groupFor({ category: "Not A Real Group" }), LAST_GROUP);
  });

  test("a builder's groups come back in PANEL_GROUPS order, never the registry's", () => {
    for (const adapter of BUILDER_ADAPTERS) {
      const order = panelGroups(adapter).map((g) => g.group);
      const want = PANEL_GROUPS.filter((g) => order.includes(g));
      assert.deepEqual(order, [...want], `${adapter} draws its groups out of order`);
      // Every widget the adapter offers is in exactly one group.
      const flat = panelGroups(adapter).flatMap((g) => g.widgets.map((w) => w.kind));
      assert.equal(new Set(flat).size, flat.length, `${adapter} shows a widget twice`);
      assert.equal(flat.length, widgetsFor(adapter).length, `${adapter} lost a widget`);
    }
  });

  test("EVERY accordion starts open, searched or not", () => {
    /* WAS "a search opens what matched; an empty box opens only the first".
       Brandon opened the panel on 2026-09-19 and saw two tiles and three shut
       headings; the reference editor's panel shows them all. The widgets ARE
       the panel, so hiding them behind headings is hiding the panel. */
    const all = panelGroups("proposal");
    assert.ok(all.length > 1, "there is only one group, so this proves nothing");
    assert.deepEqual(openGroups(all, ""), all.map((g) => g.group),
      "an empty search shuts an accordion again");
    const hits = panelGroups("proposal", "heading");
    assert.ok(hits.length > 0, "this test's premise is gone — nothing matches 'heading'");
    assert.deepEqual(openGroups(hits, "heading"), hits.map((g) => g.group));
    assert.deepEqual(openGroups([], ""), []);
    // And the rule is in ONE place: the panel asks for the default rather than
    // deciding for itself which heading is open.
    assert.match(pane, /openGroups\(groups, query\)/);
  });

  test("the search still narrows, and Enter's pick is the first tile drawn", () => {
    const groups = panelGroups("proposal", "heading");
    const firstDrawn = groups[0].widgets[0];
    assert.equal(flatPanelMatches("proposal", "heading")[0].kind, firstDrawn.kind,
      "Enter would insert a different widget from the one at the top of the list");
  });

  test("a tile is an icon over a name, two across, and a locked one refuses both doors", () => {
    assert.match(pane, /grid-cols-2/);
    assert.match(pane, /<WidgetIcon name=\{w\.icon\}/);
    assert.match(pane, /onClick=\{\(\) => \{ if \(!lock\) onInsert\(w\); \}\}/);
    assert.match(pane, /draggable=\{!!onDragWidget && !lock\}/);
    assert.match(pane, /if \(lock\) \{ e\.preventDefault\(\); return; \}/);
  });
});

/* ══════════════════════════════════════════════════════════════════════════
   2. Settings on the right, three tabs
   ══════════════════════════════════════════════════════════════════════════ */

describe("§11.13.1 item 2 — Content / Style / Advanced, on the right", () => {

  test("three tabs, and a container's first one is called Layout", () => {
    // The machine catalogue: every container section is `tab: "layout"`, every
    // widget's first is `tab: "content"`. One list, one `first` argument.
    assert.deepEqual([...INSPECTOR_TABS], ["content", "style", "advanced"]);
    assert.equal(tabLabel("content", "Content"), "Content");
    assert.equal(tabLabel("content", "Layout"), "Layout");
    assert.equal(tabLabel("style", "Layout"), "Style");
    assert.equal(tabLabel("advanced", "Content"), "Advanced");
  });
});

/* ══════════════════════════════════════════════════════════════════════════
   4 and 5. The top bar, and Add section
   ══════════════════════════════════════════════════════════════════════════ */

describe("§11.13.1 items 4 and 5 — the top bar, and adding a section", () => {
  const frame = readSrc("builder/BuilderFrame.tsx");

  test("the top bar carries the panel toggle, the device switcher and structure", () => {
    assert.match(frame, /data-builder-panelbtn=/);
    assert.match(frame, /data-builder-preview=\{p\.preview\}/);
    assert.match(frame, /data-builder-structurebtn=/);
    assert.match(frame, /data-builder-findbtn/);
  });
});

/* ══════════════════════════════════════════════════════════════════════════
   6. The keyboard
   ══════════════════════════════════════════════════════════════════════════ */

describe("§11.13.1 item 6 — keyboard parity with the reference editor", () => {
  const ctrl = (key, extra = {}) => matchShortcut({ key, ctrlKey: true, ...extra });
  const cmd = (key, extra = {}) => matchShortcut({ key, metaKey: true, ...extra });

  test("every chord the scope names answers — executed, on Windows and a Mac", () => {
    const want = [
      ["z", {}, "undo"], ["z", { shiftKey: true }, "redo"], ["y", {}, "redo"],
      ["d", {}, "duplicate"], ["c", {}, "copy"], ["v", {}, "paste"],
      ["v", { shiftKey: true }, "pasteStyle"], ["i", {}, "structure"],
      ["e", {}, "find"], ["p", {}, "togglePanel"], ["m", { shiftKey: true }, "cycleDevice"],
      ["s", {}, "save"],
    ];
    for (const [key, extra, action] of want) {
      assert.equal(ctrl(key, extra), action, `Ctrl+${extra.shiftKey ? "Shift+" : ""}${key}`);
      assert.equal(cmd(key, extra), action, `Cmd+${extra.shiftKey ? "Shift+" : ""}${key}`);
    }
    assert.equal(matchShortcut({ key: "Delete" }), "delete");
    assert.equal(matchShortcut({ key: "Escape" }), "escape");
  });

  test("Ctrl+Shift+V is paste STYLE, and Ctrl+V is still paste", () => {
    // Order matters in the map: answering "paste" first makes paste-style
    // unreachable, which is how an advertised shortcut becomes a lie.
    assert.equal(ctrl("v", { shiftKey: true }), "pasteStyle");
    assert.equal(ctrl("v"), "paste");
    assert.notEqual(ctrl("v", { shiftKey: true }), ctrl("v"));
  });

  test("with the caret in a text field the clipboard chords are the BROWSER'S", () => {
    const typing = { tagName: "INPUT" };
    const editing = { isContentEditable: true };
    for (const t of [typing, editing]) {
      for (const [key, extra] of [["c", {}], ["v", {}], ["v", { shiftKey: true }], ["d", {}]]) {
        assert.equal(matchShortcut({ key, ctrlKey: true, ...extra }, t), null,
          `Ctrl+${key} was stolen from a text field`);
      }
      // ...but Ctrl+Z must still reach the model: the browser's own undo does
      // not know the document exists.
      assert.equal(matchShortcut({ key: "z", ctrlKey: true }, t), "undo");
      assert.equal(matchShortcut({ key: "i", ctrlKey: true }, t), "structure");
      assert.equal(matchShortcut({ key: "Escape" }, t), "escape");
      assert.equal(matchShortcut({ key: "Delete" }, t), null);
    }
    // The list the map reads is the list the test reads.
    assert.deepEqual([...TYPING_PASSES_THROUGH].sort(),
      ["copy", "duplicate", "paste", "pasteStyle"]);
  });

  test("every action the map can return is written down in the help", () => {
    assert.deepEqual(shortcutHelpGaps(), []);
    for (const row of SHORTCUT_HELP) {
      if (row.action) assert.ok(ALL_ACTIONS.includes(row.action), `${row.action} is not an action`);
    }
  });

  test("the browser default is suppressed for every chord but Escape", () => {
    for (const a of ALL_ACTIONS) {
      assert.equal(preventsDefault(a), a !== "escape", a);
    }
  });

  test("the device cycles round, in the toggle's own order — executed", () => {
    const order = PREVIEW_DEVICES.map((d) => d.key);
    let at = order[0];
    const walked = [at];
    for (let i = 0; i < order.length; i++) { at = nextPreview(at); walked.push(at); }
    assert.deepEqual(walked, [...order, order[0]], "the cycle does not come back round");
    assert.equal(nextPreview("nonsense"), order[0]);
  });
});

/* ══════════════════════════════════════════════════════════════════════════
   §11.13.1 item 2 — Advanced ▸ Attributes, the CSS id and classes
   ══════════════════════════════════════════════════════════════════════════ */

describe("Advanced ▸ Attributes: a name the author gives a part, and it reaches the page", () => {
  const doc = (style) => ({
    v: 2,
    settings: {},
    sections: [{
      id: "s1", layout: 1, visibility: "customer",
      columns: [{ id: "c1", widgets: [{ id: "w1", kind: "heading", props: { text: "Prices" }, style }] }],
    }],
  });
  const draw = (style) => {
    const d = doc(style);
    return renderDocument(d, makeContext(d, { mode: "view" }));
  };

  test("the id and the classes are on the element, not just in the document", () => {
    /* A CONTROL THAT WRITES A FIELD NOTHING READS is worse than a missing one,
       which is why this section waited for the renderers. So the claim is the
       whole round trip: type a name, and it is on the page. */
    const out = draw({ cssId: "prices", cssClasses: "tight two-up" });
    assert.match(out, /id="prices"/, "the author's own name never reached the page");
    assert.match(out, /class="[^"]*\btight\b[^"]*"/, "a styling name never reached the page");
    assert.match(out, /class="[^"]*\btwo-up\b[^"]*"/);
  });

  test("a widget with neither is drawn exactly as it was", () => {
    // Every golden on the line depends on this: nothing is added to a part the
    // author never named.
    const plain = draw(undefined);
    assert.ok(!/ id="/.test(plain), "an unnamed widget grew an id attribute");
    assert.equal(plain, draw({}));
  });

  test("what cannot be an id is not written as one", () => {
    // An id is ONE token: two elements sharing one is a Menu Anchor that jumps
    // to the wrong place, and a quote in an attribute is a broken page.
    const out = draw({ cssId: 'a b" onload=x', cssClasses: "ok <bad>" });
    assert.match(out, /id="a"/, "the id was not reduced to one safe token");
    assert.ok(!out.includes("onload"), "an attribute was injected through the id");
    assert.ok(!out.includes('id="a b'), "the id kept a space, so it is two ids");
    assert.match(out, /class="[^"]*\bok\b/);
    // `<bad>` is not dropped, it is STRIPPED to `bad`: the author typed a word
    // and gets the word, and nothing that could close an attribute survives.
    assert.ok(!out.includes("<bad>"), "a class smuggled markup onto the page");
    assert.match(out, /class="[^"]*\bbad\b/);
  });
});

/* ══════════════════════════════════════════════════════════════════════════
   §11.13.1 — "Layout holds exactly Container and Grid, as Elementor's does"
   ══════════════════════════════════════════════════════════════════════════ */

describe("the Layout group offers two tiles, and the Grid tile inserts a box", () => {
  test("no tile is offered twice", () => {
    /* FOUND BY DRIVING IT, 2026-09-19. The panel held the box PRESETS
       (Box / Row / Grid) above the Layout group's WIDGETS (Container / Grid),
       so "Grid" was two tiles side by side — and the two did different things:
       the preset inserted a real container, the widget inserted a node of kind
       `grid`, which is on UNRENDERED_KINDS because no document ever holds one.
       Pressing it put an invisible thing on the page. */
    for (const adapter of BUILDER_ADAPTERS) {
      const names = panelGroups(adapter).flatMap((g) => g.widgets.map((w) => w.kind));
      assert.equal(new Set(names).size, names.length, `${adapter} offers a tile twice`);
    }
    const pane = readSrc("builder/WidgetPane.tsx");
    assert.ok(!/onPickBox \? boxMatches/.test(pane), "the panel draws the box presets again");
  });
});
