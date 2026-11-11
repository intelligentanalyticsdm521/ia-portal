// test/design-button-css-needs.test.mjs: DEFECT 11 Nov 2026 (getida.ai build, gap G9).
// A Button group on a page with no single Button widget published as plain underlined links:
// the `.ds-btn` look is the Button widget's CSS, and the compiler wrote type CSS only for the
// types on the page. Every widget whose markup draws `.ds-btn` now declares cssNeeds ["button"],
// and the compiler writes the Button's CSS with it, once, above or below the fold.
import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { normalizeDoc } from "../src/design/schema.ts";
import { compilePage } from "../src/design/compile.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";

const doc = (sections) => normalizeDoc({ schema: "ia-design", version: 1, mode: "website", id: "p", title: "T", theme: { skin: "signal", scheme: "light", preset: "simple" }, sections });
const sec = (id, ...widgets) => ({ id, columns: [{ id: `${id}c`, widgets }] });
const BTN_BASE = ".ds-btn{display:inline-flex";
const count = (s, sub) => s.split(sub).length - 1;
const allCss = (p) => p.criticalCss + p.css;

const GROUP = { id: "g", type: "buttons", content: { items: [{ label: "Start free", variant: "primary" }, { label: "See how it works", variant: "outline" }] } };

describe("a Button group always gets the button look", () => {
  test("above the fold, with no Button widget on the page", () => {
    const p = compilePage(doc([sec("s1", GROUP)]));
    assert.ok(p.html.includes('class="ds-btn"'), "the group draws .ds-btn buttons");
    assert.ok(!p.types.includes("button"), "no Button widget is on this page");
    assert.equal(count(p.criticalCss, BTN_BASE), 1, "the Button's CSS ships with the group above the fold");
    assert.ok(p.criticalCss.includes(".ds-btn:where(.ds-outline)"), "an Outline button in the group keeps its look");
    assert.equal(count(p.css, BTN_BASE), 0, "and is not written twice");
  });

  test("below the fold, with no Button widget on the page", () => {
    const p = compilePage(doc([sec("s1", { id: "h", type: "heading", content: { text: "Hi" } }), sec("s2", GROUP)]), { foldSections: 1 });
    assert.equal(count(p.criticalCss, BTN_BASE), 0);
    assert.equal(count(p.css, BTN_BASE), 1, "the Button's CSS ships in the page's CSS file with the group");
  });

  test("a Button above the fold and a group below: the Button's CSS once", () => {
    const p = compilePage(doc([sec("s1", { id: "b", type: "button", content: { label: "Go" } }), sec("s2", GROUP)]), { foldSections: 1 });
    assert.equal(count(allCss(p), BTN_BASE), 1);
  });

  test("a group above the fold and a Button below: the Button's CSS once, above", () => {
    const p = compilePage(doc([sec("s1", GROUP), sec("s2", { id: "b", type: "button", content: { label: "Go" } })]), { foldSections: 1 });
    assert.equal(count(p.criticalCss, BTN_BASE), 1);
    assert.equal(count(p.css, BTN_BASE), 0);
  });

  test("a page with no button at all carries no button CSS", () => {
    const p = compilePage(doc([sec("s1", { id: "h", type: "heading", content: { text: "Hi" } })]));
    assert.equal(count(allCss(p), BTN_BASE), 0);
  });
});

test("every widget that draws a .ds-btn declares the Button's CSS (Price table, Call to action, Flip box, Form too)", () => {
  for (const t of ["buttons", "price-table", "cta", "flip-box", "form"]) {
    assert.deepEqual(WIDGETS[t].cssNeeds, ["button"], `${t} draws .ds-btn and must declare cssNeeds ["button"]`);
  }
  // Any other widget whose CSS or default markup names .ds-btn must declare it too (a new widget cannot forget).
  for (const [t, def] of Object.entries(WIDGETS)) {
    if (t === "button" || def.cssNeeds?.includes("button")) continue;
    let html = "";
    try { html = compilePage(doc([sec("s1", { id: "x", type: t })])).html; } catch { continue; }
    assert.ok(!/class="ds-btn[ "]/.test(html), `${t} draws a .ds-btn button but does not declare cssNeeds ["button"]`);
  }
});
