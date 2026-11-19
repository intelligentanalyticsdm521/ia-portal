// test/document-studio-style-reaches-every-surface.test.mjs
//
// Brandon, 18 Nov 2026, on a Totals widget (a "Proposal part") in Document
// Studio: "I'm in style on that widget and I'm trying to edit like background
// type and everything and none of that changes anything."
//
// THREE CAUSES, one per surface:
//   CANVAS     the Proposal part's wrapper wore `.ds-legacy.bx-doc{background:
//              transparent;color:inherit;font-size:inherit}`: two classes beat
//              the widget's own one-class Style rule (.d-ID), so background,
//              gradient, text color and size never showed.
//   CUSTOMER   builder/style.ts widgetBoxDeclarations emitted a widget's margin,
//              padding and alignment only: background, border, corners, shadow
//              and least height were stored and never drawn. Capitals, Style
//              and Line were not stored at all (design/styleMap.ts).
//   PDF        oliver-api (fix/document-studio-controls) paints the widget's
//              look and type: test/proposal-pdf-widget-style.test.mjs there.
// And what neither the customer's page nor the PDF can carry (hover, glows,
// radial and three-color gradients, shadows, opacity, filters, word spacing,
// text shadow, text gradient, width, transform, position, sticky, motion,
// per-screen Hide on, em/rem/vw sizes) is not offered in Documents
// (StyleControls styleOffer).
//
// Fail-first: on origin/main 29c8ad61 the file does not load (styleOffer is
// new); with only the renderers put back, 7 of 10 are red. MUTATIONS (made
// red, then put back): widgetBoxDeclarations without widgetLookDeclarations
// fails 3 and 5; the two-class `.ds-legacy.bx-doc` rule back fails 1; styleMap
// without the Capitals mapper fails 2, 4 and 8; styleOffer("document")
// offering hover fails 6.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { snowAgreementDocument } from "../src/builder/snowAgreement.ts";
import { withTotalBeforeSignature } from "../src/builder/templates.ts";
import { deserialise, walkWidgets } from "../src/builder/model.ts";
import { makeContext, renderDocument } from "../src/builder/render.ts";
import { widgetStyleClass } from "../src/builder/style.ts";
import { elementFromDesign } from "../src/design/styleMap.ts";
import { fromBuilderDocument, toBuilderDocument } from "../src/design/documents/bridge.ts";
import { compilePage } from "../src/design/compile.ts";
import { styleOffer } from "../src/design/ui/StyleControls.tsx";

const LOOK = {
  base: {
    background: "#FFF4E5", border: { width: 2, color: "#C2367F", style: "dashed" }, radius: 10, minHeight: 120,
    padding: { top: 12, right: 12, bottom: 12, left: 12 },
    fontSize: 20, fontWeight: 700, color: "#C2367F", letterSpacing: 1, lineHeight: 1.4,
    textTransform: "uppercase", fontStyle: "italic", textDecoration: "underline", align: "justify",
  },
};

/** The snow agreement opened in Document Studio, its Totals restyled on the Style tab, saved back. */
function restyledTotals(look = LOOK) {
  // The "Commercial snow & ice agreement" template as Document Studio opens it (with its Totals).
  const bd = deserialise(withTotalBeforeSignature(snowAgreementDocument()));
  const dd = fromBuilderDocument(bd);
  let id = null;
  for (const s of dd.sections) for (const c of s.columns) for (const w of c.widgets) {
    const visit = (n) => { if (n.type === "proposal-block" && n.content?.kind === "totals") { n.style = look; id = n.id; } (n.children ?? []).forEach(visit); };
    visit(w);
  }
  assert.ok(id, "the snow agreement has a Totals");
  return { dd, id, saved: toBuilderDocument(dd) };
}

describe("Document Studio's Style tab reaches every surface", () => {
  test("1. CANVAS: the Proposal part's own Style rule is not beaten by the wrapper", () => {
    const { dd, id } = restyledTotals();
    const page = compilePage({ ...dd, mode: "document" });
    const css = page.criticalCss + page.css;
    assert.ok(new RegExp(`class="[^"]*\\bd-${id}\\b`).test(page.html), "the Totals root wears its own class");
    assert.ok(!/\.ds-legacy\.bx-doc\{/.test(css), "a two-class wrapper rule outranks the widget's one-class Style rule");
    const own = css.indexOf(`.d-${id}{`);
    assert.ok(own > 0, "the widget's Style rule is written");
    assert.ok(css.indexOf(".ds-legacy{") < own, "the wrapper's reset comes before the widget's own rule");
    const rule = css.slice(own, css.indexOf("}", own));
    for (const d of ["background", "font-size:20px", "text-transform:uppercase", "border-radius:10px"]) assert.ok(rule.includes(d), `canvas rule lacks ${d}`);
  });

  test("2. SAVED: the look is written onto the stored Totals (the document the customer and the PDF get)", () => {
    const { id, saved } = restyledTotals();
    const w = walkWidgets(saved).find((x) => x.widget.id === id).widget;
    assert.deepEqual(w.style.background, { color: "#FFF4E5" });
    assert.deepEqual(w.style.border, { width: 2, color: "#C2367F", style: "dashed" });
    assert.equal(w.style.radius, 10);
    assert.equal(w.style.minHeight, 120);
    assert.equal(w.style.align, "justify");
    assert.deepEqual(w.style.typography, { size: 20, weight: 700, lineHeight: 1.4, letterSpacing: 1, color: "#C2367F", transform: "uppercase", style: "italic", decoration: "underline" });
  });

  test("3. CUSTOMER PAGE: background, border, corners and least height are drawn on the widget", () => {
    const { id, saved } = restyledTotals();
    const html = renderDocument(saved, makeContext(saved, { mode: "view" }));
    const sel = `.${widgetStyleClass(id)}{`;
    const at = html.indexOf(sel);
    assert.ok(at > 0, "the Totals has a style rule on the customer's page");
    const rule = html.slice(at, html.indexOf("}", at));
    for (const d of ["background-color:#FFF4E5", "border:2px dashed #C2367F", "border-radius:10px", "min-height:120px", "padding:12px 12px 12px 12px", "text-align:justify"]) {
      assert.ok(rule.includes(d), `customer page rule lacks ${d}: ${rule}`);
    }
  });

  test("4. CUSTOMER PAGE: Typography (size, weight, color, spacing, Capitals, italics, underline)", () => {
    const { id, saved } = restyledTotals();
    const html = renderDocument(saved, makeContext(saved, { mode: "view" }));
    const sel = `.${widgetStyleClass(id)},.${widgetStyleClass(id)}>*{`;
    const at = html.indexOf(sel);
    assert.ok(at > 0, "no typography rule for the Totals");
    const rule = html.slice(at, html.indexOf("}", at));
    for (const d of ["font-size:20px", "font-weight:700", "color:#C2367F", "letter-spacing:1px", "text-transform:uppercase", "font-style:italic", "text-decoration:underline"]) {
      assert.ok(rule.includes(d), `customer page typography lacks ${d}`);
    }
  });

  test("5. a gradient background is stored and drawn as one", () => {
    const { id, saved } = restyledTotals({ base: { gradient: { from: "#FF0000", to: "#0000FF", angle: 90 } } });
    const w = walkWidgets(saved).find((x) => x.widget.id === id).widget;
    assert.deepEqual(w.style.background, { type: "gradient", gradient: "linear", color: "#FF0000", colorB: "#0000FF", angle: 90 });
    const html = renderDocument(saved, makeContext(saved, { mode: "view" }));
    assert.ok(html.includes("background-image:linear-gradient(90deg, #FF0000 0%, #0000FF 100%)"));
  });

  test("6. Documents offer only what the customer's page and the PDF can carry", () => {
    const doc = styleOffer("document");
    for (const k of ["hover", "wordSpacing", "textShadow", "textGradient", "glows", "radial", "gradientVia", "boxShadow", "shadowPreset", "effects", "width", "transform", "position", "sticky", "motion", "hideOn", "boxAlign"]) {
      assert.equal(doc[k], false, `Documents still offers ${k}, which reaches neither the customer's page nor the PDF`);
    }
    assert.deepEqual(doc.sizeUnits, ["px"], "em / rem / vw would be stored as px");
    const web = styleOffer("website");
    assert.ok(web.hover && web.glows && web.motion, "a web page keeps every control");
    assert.deepEqual(web.sizeUnits, ["px", "em", "rem", "vw"]);
  });

  test("7. the builder draws the Style tab from the offer", () => {
    const src = readFileSync(new URL("../src/design/ui/DesignBuilder.tsx", import.meta.url), "utf8");
    for (const flag of ["offer.hover", "offer.textGradient", "offer.boxShadow", "offer.shadowPreset", "offer.effects", "offer.width", "offer.transform", "offer.position", "offer.sticky", "offer.motion", "offer.hideOn", "offer.boxAlign"]) {
      assert.ok(src.includes(flag), `DesignBuilder does not consult ${flag}`);
    }
    assert.match(src, /<Typography [^>]*offer=\{offer\}/);
    assert.match(src, /<BackgroundFields st=\{st\} set=\{set\} glows=\{offer\.glows\} radialOk=\{offer\.radial\} viaOk=\{offer\.gradientVia\} \/>/);
  });

  test("8. styleMap: Capitals, Style, Line and Justified are stored (they changed the canvas only)", () => {
    const es = elementFromDesign({ base: { textTransform: "capitalize", fontStyle: "italic", textDecoration: "line-through", align: "justify" } }, undefined);
    assert.deepEqual(es, { align: "justify", typography: { transform: "capitalize", style: "italic", decoration: "line-through" } });
  });

  test("9. an untouched snow agreement saves byte for byte (no style appears)", () => {
    const bd = deserialise(withTotalBeforeSignature(snowAgreementDocument()));
    assert.equal(JSON.stringify(toBuilderDocument(fromBuilderDocument(bd))), JSON.stringify(bd));
  });

  test("10. the Totals grand rows follow the widget's size (relative, not a fixed 15px)", () => {
    const src = readFileSync(new URL("../src/builder/render.ts", import.meta.url), "utf8");
    assert.match(src, /\.bx-total-grand \{[^}]*font-size: 1\.154em;/);
  });
});
