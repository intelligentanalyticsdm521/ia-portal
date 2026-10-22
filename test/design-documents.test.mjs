// test/design-documents.test.mjs — Design Builder phase 2: Documents mode on
// the same engine. Existing proposals open losslessly (so oliver-api prints
// the identical document), money is counted by builder/totals.ts, merge
// fields fill, internal sections never print, and the page is print-sized.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import { deserialise } from "../src/builder/model.ts";
import { documentTotals, money } from "../src/builder/totals.ts";
import { makeContext } from "../src/builder/render.ts";
import { SHIPPED_TEMPLATES } from "../src/builder/templates.ts";
import { fromBuilderDocument, toBuilderDocument, paragraphToHtml, htmlToParagraph } from "../src/design/documents/bridge.ts";
import { compilePage, documentCss } from "../src/design/compile.ts";
import { MODES, widgetsForMode, plannedForMode } from "../src/design/modes.ts";
import { normalizeDoc, validateDoc } from "../src/design/schema.ts";
import { knownTypes } from "../src/design/widgets/index.ts";
import * as ops from "../src/design/editOps.ts";

const FIXTURE = JSON.parse(readFileSync(path.join(process.cwd(), "test", "fixtures", "document-model-cases.json"), "utf8"));

const wordsOf = (html) => html.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

describe("existing proposals open on the engine and save back unchanged", () => {
  for (const c of FIXTURE.cases) {
    test(`round trip: ${c.name}`, () => {
      const bd = deserialise(c.document);
      const dd = fromBuilderDocument(bd, { title: c.name });
      assert.equal(dd.mode, "document");
      // The SAME BYTES as stored: oliver.proposal.document_json is JSON.stringify of it.
      assert.equal(JSON.stringify(toBuilderDocument(dd)), JSON.stringify(bd));
      // …so the printer that reads the BuilderDocument prints the same money.
      const t = documentTotals(toBuilderDocument(dd), c.options);
      assert.equal(t.subtotal, c.expect.subtotal);
      assert.equal(t.tax, c.expect.tax);
      assert.equal(t.total, c.expect.total);
    });
  }

  for (const tpl of SHIPPED_TEMPLATES) {
    test(`round trip and draw: the "${tpl.name ?? tpl.key}" template`, () => {
      const bd = tpl.build();
      const dd = fromBuilderDocument(bd);
      assert.equal(JSON.stringify(toBuilderDocument(dd)), JSON.stringify(bd));
      assert.deepEqual(validateDoc(JSON.parse(JSON.stringify(dd)), knownTypes()), []);
      const page = compilePage(dd, { extras: { proposalCtx: makeContext(bd, { mode: "view" }) } });
      assert.deepEqual(page.unknown, []);
      // Every customer-facing word the proposal renderer prints is on the engine's page.
      const old = wordsOf(require_render(bd));
      const ours = wordsOf(page.html);
      for (const word of old.split(" ").filter((w) => w.length > 3).slice(0, 400)) {
        assert.ok(ours.includes(word), `"${word}" missing from the engine's page for ${tpl.key}`);
      }
    });
  }

  test("an edited heading saves back into the proposal's own widget, keeping its other props", () => {
    const bd = SHIPPED_TEMPLATES[0].build();
    const dd = fromBuilderDocument(bd);
    let hit;
    for (const s of dd.sections) for (const c of s.columns) for (const w of c.widgets) if (!hit && w.type === "heading") hit = w;
    assert.ok(hit, "the template has a heading");
    hit.content = { ...hit.content, text: "A new title" };
    const back = toBuilderDocument(dd);
    let found;
    for (const s of back.sections) for (const c of s.columns) for (const w of c.widgets) if (w.id === hit.id) found = w;
    assert.equal(found.kind, "heading");
    assert.equal(found.props.text, "A new title");
  });

  test("paragraph text and rich text convert both ways", () => {
    const t = "Hello **there**\nnext line\n\nSecond paragraph";
    const html = paragraphToHtml(t);
    assert.equal(html, "<p>Hello <strong>there</strong><br>next line</p><p>Second paragraph</p>");
    assert.equal(htmlToParagraph(html), t);
  });
});

import { renderDocument } from "../src/builder/render.ts";
function require_render(bd) {
  return renderDocument(bd, makeContext(bd, { mode: "view" }));
}

describe("Documents mode", () => {
  test("is built, with page-sized layouts and its own widgets", () => {
    assert.equal(MODES.document.status, "built");
    assert.deepEqual(plannedForMode("document"), []);
    const types = widgetsForMode("document").map((d) => d.type);
    for (const t of ["line-items", "totals", "signature", "data-field", "page-break", "price-table"]) assert.ok(types.includes(t), t);
    assert.ok(MODES.document.sizes.some((s) => s.name === "letter"));
  });

  const doc = (widgets, extra = {}) => normalizeDoc({
    schema: "ia-design", version: 1, mode: "document", id: "q", title: "Quote", theme: { skin: "signal", scheme: "light", preset: "simple" },
    size: { name: "letter", width: 8.5, height: 11, unit: "in", margin: 0.75 },
    sections: [{ id: "s1", columns: [{ id: "c1", widgets }] }], ...extra,
  });

  test("line items and totals: the proposal money rules (tax on the subtotal, then the discount)", () => {
    const d = doc([
      { id: "li", type: "line-items", content: { items: [{ name: "Seasonal Plow Contract", quantity: 1, unit_price: 4200 }, { name: "Salt", quantity: 3, unit_price: 95.5 }] } },
      { id: "tt", type: "totals", content: {}, options: { taxRatePercent: 7, discountPercent: 10 } },
    ]);
    const bd = toBuilderDocument(d);
    const want = documentTotals(bd);
    assert.equal(want.subtotal, 4486.5);
    const html = compilePage(d).html;
    assert.ok(html.includes(money(4486.5)), "subtotal");
    assert.ok(html.includes("$286.50"), "a line's amount");
    assert.match(html, /Tax \(7%\)/);
    assert.match(html, /Discount/);
  });

  test("merge fields fill; an unfilled one prints as a blank line, never as a token", () => {
    const d = doc([
      { id: "f1", type: "data-field", content: { label: "Customer", text: "{{customer.name}}" } },
      { id: "f2", type: "text", content: { body: "<p>Trigger: {{snow_trigger}}</p>" } },
    ]);
    const html = compilePage(d, { data: { "customer.name": "Hope Ministries" } }).html;
    assert.match(html, /Hope Ministries/);
    assert.doesNotMatch(html, /\{\{/);
    assert.match(html, /Trigger: _+/);
  });

  test("an internal section is drawn for the author and never in the customer's copy", () => {
    const d = normalizeDoc({ ...doc([]), sections: [
      { id: "a", columns: [{ id: "a1", widgets: [{ id: "h", type: "heading", content: { text: "For the customer" } }] }] },
      { id: "b", audience: "internal", columns: [{ id: "b1", widgets: [{ id: "n", type: "text", content: { body: "<p>Crew note: gate code 1234</p>" } }] }] },
    ] });
    assert.doesNotMatch(compilePage(d).html, /gate code/);
    assert.match(compilePage(d, { annotate: true }).html, /gate code/);
  });

  test("print-sized: @page with the size and margins, page breaks, a sheet on screen", () => {
    const d = doc([{ id: "h", type: "heading", content: { text: "x" } }, { id: "pb", type: "page-break", content: {} }]);
    const p = compilePage(d);
    assert.match(p.criticalCss, /@page\{size:8\.5in 11in;margin:0\.75in\}/);
    assert.match(p.criticalCss + p.css, /break-after:page/);
    assert.match(documentCss({ ...d, size: { width: 210, height: 297, unit: "mm" } }), /size:210mm 297mm/);
  });

  test("a theme switch restyles a document and keeps its words", () => {
    const bd = SHIPPED_TEMPLATES[1].build();
    const site = { schema: "ia-design-site", version: 1, id: "d", name: "Docs", theme: { skin: "signal", scheme: "light", preset: "simple" }, header: [], footer: [], pages: [fromBuilderDocument(bd)] };
    const next = ops.setTheme(site, { skin: "editorial", scheme: "light", preset: "classic" });
    assert.equal(ops.contentOf(next), ops.contentOf(site));
    assert.equal(JSON.stringify(toBuilderDocument(next.pages[0])), JSON.stringify(bd), "the proposal it saves back is unchanged");
  });
});
