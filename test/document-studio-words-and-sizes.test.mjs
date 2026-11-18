// test/document-studio-words-and-sizes.test.mjs
//
// Brandon, 18 Nov 2026, in Document Studio on a real client proposal:
//   "there is a totals widget which looks like it's doing the totals right,
//    but the verbiage is confusing. The stakes is once a season and it's
//    bringing that in, but the wording says per storm and stakes and I don't
//    know how to change this ... I can't edit the words here, the heading
//    widget I can't edit the font size I can only pick small through extra
//    large."
//
// Causes: (1) a Totals' row names ("Per storm", "Once a season", "Subtotal",
// "Total", the note) were fixed words; (2) a Proposal part's words are `text`
// controls typed ON THE PAGE in the proposal builder, and Document Studio
// draws a Proposal part as the customer sees it, so they had no box anywhere;
// (3) the Heading's Small to Extra large was a canvas-only setting a saved
// proposal never kept, with no number beside it; (4) the same was true of a
// heading's link and highlight, an image's link and crop, a button's icon and
// look, a divider's look, and the part's own "Kind" was shown as a text box.
//
// Fail-first: red on origin/main 29c8ad61 (TOTALS_WORDS, wordsInPanel,
// documentDef and SizeWithPresets are new). MUTATIONS (made red, then put
// back): renderTotals printing g.label instead of basisWord fails 1; the
// wordsInPanel branch removed from DefinitionControls fails 4; documentDef
// returning def unchanged fails 5.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { deserialise } from "../src/builder/model.ts";
import { makeContext, renderDocument } from "../src/builder/render.ts";
import { TOTALS_DEF, TOTALS_WORDS, basisWord, totalsWord } from "../src/builder/widgets/totals.ts";
import { DOCUMENT_UNSTORED, documentDef } from "../src/design/documents/bridge.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";
import { SIZE_PRESETS } from "../src/design/ui/StyleControls.tsx";

const line = (id, name, unit_price, cadence) => ({ id, kind: "price_line", props: { name, quantity: 1, unit_price, cadence } });
const doc = (totalsProps) => deserialise({
  v: 2, settings: { style: "plain" },
  sections: [{ id: "s1", label: "", numbered: false, layout: 1, width: "contained", background: "", padding: 24, theme: "light", visibility: "customer", columns: [{ id: "c1", widgets: [
    line("w1", "Snow plowing", 350, "per push"),
    line("w2", "Stakes", 120, "once a season"),
    { id: "t1", kind: "totals", props: { heading: "What you are agreeing to", ...totalsProps } },
  ] }] }],
});
const page = (d) => renderDocument(d, makeContext(d, { mode: "view" }));

describe("every word a Totals prints is the author's", () => {
  test("1. the row names are the author's words (the snow agreement's Per storm / Once a season)", () => {
    const html = page(doc({ label_per_storm: "Each storm (plowing)", label_per_season: "Once a season (stakes)", label_prefix: "Total: " }));
    assert.ok(html.includes("Total: Each storm (plowing)"), "the per-storm row is not the author's words");
    assert.ok(html.includes("Total: Once a season (stakes)"), "the once-a-season row is not the author's words");
    assert.ok(!html.includes(">Per storm<"), "the fixed word still printed");
  });

  test("2. left empty, each row prints exactly what it always did", () => {
    const html = page(doc({}));
    assert.ok(html.includes(">Per storm<") && html.includes(">Once a season<"));
    assert.equal(totalsWord({}, "label_total"), "Total");
    assert.equal(basisWord({}, { key: "per_storm", label: "Per visit or event" }), "Per visit or event");
    assert.equal(basisWord({ label_per_visit_event: "Each visit" }, { key: "per_storm", label: "Per visit or event" }), "Each visit");
  });

  test("3. one basis: Subtotal and Total are the author's words too", () => {
    const d = deserialise({ v: 2, settings: { style: "plain" }, sections: [{ id: "s1", label: "", numbered: false, layout: 1, width: "contained", background: "", padding: 24, theme: "light", visibility: "customer", columns: [{ id: "c1", widgets: [
      line("w1", "Mowing", 50, "per visit"), { id: "t1", kind: "totals", props: { label_subtotal: "Before tax", label_total: "Amount due" } },
    ] }] }] });
    const html = page(d);
    assert.ok(html.includes(">Before tax<") && html.includes(">Amount due<"));
  });

  test("4. Document Studio draws every word control in the panel, with the printed word as the placeholder", () => {
    const keys = TOTALS_DEF.controls.filter((c) => c.section === "Words").map((c) => c.key);
    assert.deepEqual(keys, TOTALS_WORDS.map((w) => w.key));
    const per = TOTALS_DEF.controls.find((c) => c.key === "label_per_storm");
    assert.equal(per.type, "text");
    assert.equal(per.placeholder, "Per storm");
    const dc = readFileSync(new URL("../src/builder/definitionControls.tsx", import.meta.url), "utf8");
    assert.match(dc, /isDrawnInPanel\(c\) \|\| \(!!p\.wordsInPanel && isWords\(c\)\)/, "the panel does not draw a part's words");
    assert.match(dc, /\(c\.panel === true \|\| p\.wordsInPanel\) && c\.type === "text"/);
    const ps = readFileSync(new URL("../src/builder/proposal/ProposalStudio.tsx", import.meta.url), "utf8");
    assert.match(ps, /<DefinitionControls def=\{def\} tab="content" wordsInPanel /, "Document Studio's Proposal part panel does not ask for its words");
  });
});

describe("Document Studio offers only what a saved proposal keeps", () => {
  test("5. a Heading: no link, highlight or canvas-only Size select; levels H1 to H3", () => {
    const h = documentDef(WIDGETS.heading);
    assert.deepEqual(Object.keys(h.slots), ["text"]);
    assert.ok(!("size" in h.options) && !("hlLook" in h.options));
    assert.deepEqual(h.options.level.choices.map((c) => c.value), ["h1", "h2", "h3"]);
    assert.equal(h.parts, undefined);
    assert.ok("size" in WIDGETS.heading.options, "a web page keeps its Size presets");
  });

  test("6. the other engine widgets lose only what the stored proposal drops", () => {
    assert.deepEqual(Object.keys(documentDef(WIDGETS.button).slots), ["label", "link"]);
    assert.deepEqual(Object.keys(documentDef(WIDGETS.image).slots), ["image", "caption"]);
    assert.deepEqual(Object.keys(documentDef(WIDGETS.divider).options ?? {}), []);
    for (const t of Object.keys(DOCUMENT_UNSTORED)) assert.ok(WIDGETS[t], `${t} is a real widget`);
  });

  test("7. the Heading's size is a number with Small to Extra large beside it, writing Style > Size", () => {
    assert.deepEqual(SIZE_PRESETS.map(([, px]) => px), [16, 20, 26, 34]);
    const src = readFileSync(new URL("../src/design/ui/DesignBuilder.tsx", import.meta.url), "utf8");
    assert.match(src, /mode === "document" && w\.type === "heading" && \(\s*<SizeWithPresets value=\{w\.style\?\.base\?\.fontSize\} onChange=\{\(v\) => commit\(setStyle\(site, page, w\.id, "base", \{ fontSize: v, fontSizeUnit: undefined \}\)\)\} \/>/);
    assert.match(src, /mode === "document" && WIDGETS\[w\.type\] \? documentDef\(WIDGETS\[w\.type\]\)/);
    assert.match(src, /!\(w\.type === "proposal-block" && k === "kind"\)/, "a Proposal part's Kind is not a text box");
  });
});
