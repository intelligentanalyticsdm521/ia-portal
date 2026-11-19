// test/proposal-cover-band.test.mjs — the snow agreement's cover, as the
// customer's page draws it (17 Nov 2026).
//
// Brandon on PROP-00001 (Rolling In It): "The logo on the left is super small,
// the header is crammed." The cover was one row of THREE equal cells — logo,
// title, business — so the logo drew at 52 px tall, the title wrapped to four
// lines in a third of the page, and "Prepared for" printed the one name a
// customer without a company has three times (Name / Company / Contact).
//
// What this pins:
//   · the logo is drawn in a 180 x 72 box that only ever shrinks it;
//   · the shipped cover is a top row (logo | business, right-aligned) and the
//     title on its own full-width line under it;
//   · D-PROPOSAL-COMPANY-SHOWS-PERSON: a customer with no company has no
//     Company line, and a field repeating an earlier sibling's words is left
//     off the paper (but kept on the author's canvas);
//   · a price line charged "per push" does not print a lone "push" under it;
//   · the column has air between its widgets.
//
// MUTATION CHECKS, run 2026-11-17 (each went red, then restored):
//   · LOGO_IMG_STYLE back to "max-height:52px"           -> "readable logo" red
//   · `withoutRepeats` returns the list unchanged          -> "prints once" red
//   · company read as company_name || legal_name again    -> "Company field on its own" red
//   · cover() row back to [logo, title box]               -> "top row" red
//   · `unitSaidByCadence` returns false                   -> "lone push" red
import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { deserialise } from "../src/builder/model.ts";
import { makeContext, renderDocument, DOCUMENT_CSS } from "../src/builder/render.ts";
import { snowAgreementDocument } from "../src/builder/snowAgreement.ts";
import * as priceLine from "../src/builder/widgets/priceLine.ts";

const LOGO = "https://stfixture.blob.core.windows.net/branding/t/logo.png?sig=x";

const cf = (id, field, showLabel = true) => ({
  id, kind: "custom_field", props: { field, show_label: showLabel, overrides: {}, on_empty: "hide", locationId: "" },
});

/** PROP-00001's cover as it is stored (the shape the walk saw). */
const stored = () => deserialise(JSON.stringify({
  v: 2,
  sections: [{
    id: "s1", label: "Cover", numbered: false, layout: 1, visibility: "customer", columns: [{ id: "c1", widgets: [
      { id: "row", kind: "container", props: {}, style: { gap: 16, direction: "row", alignItems: "center" }, children: [
        cf("w-logo", "business_info.logo", false),
        { id: "biz", kind: "container", props: {}, style: { direction: "column", gap: 2 }, children: [
          cf("w-bn", "business_info.name", false),
        ] },
      ] },
      { id: "prep", kind: "container", props: {}, style: { direction: "column", gap: 6 }, children: [
        { id: "pf", kind: "heading", props: { text: "Prepared for", level: 3 } },
        cf("w-cn", "customer.name"), cf("w-cc", "customer.company"), cf("w-ct", "customer.contact"),
      ] },
    ] }],
  }],
}));

/** The render context the customer's page builds from oliver-api's render_context. */
const ctxFor = (doc, merge, mode = "view") => makeContext(doc, {
  mode,
  merge,
  business: { name: "Rolling In It", logoUrl: LOGO, contactLine: "rii@example.com" },
});

/** A customer with no company, as oliver-api sends it: legal_name falls back to the person. */
const NO_COMPANY = {
  "customer.name": "Customer 1", "customer.legal_name": "Customer 1", "customer.contact_name": "Customer 1",
  "business.name": "Rolling In It",
};

const fieldsDrawn = (html) => [...html.matchAll(/data-field="(customer\.[a-z_]+)"/g)].map((m) => m[1]);

describe("the cover on the customer's page", () => {
  test("the logo is drawn readable: inside 180 x 72, never enlarged", () => {
    const html = renderDocument(stored(), ctxFor(stored(), NO_COMPANY));
    const img = /<img src="([^"]+)"[^>]*style="([^"]*)"/.exec(html);
    assert.ok(img, "the logo is on the page");
    assert.ok(img[1].startsWith("https://stfixture.blob.core.windows.net/"));
    assert.match(img[2], /max-height:72px/);
    assert.match(img[2], /max-width:min\(180px,100%\)/);
    assert.ok(!/(^|;)\s*(width|height):\s*\d/.test(img[2]), "no fixed size that could blow a small logo up");
  });

  test("Prepared for prints a customer's one name once, with no Company line (D-PROPOSAL-COMPANY-SHOWS-PERSON)", () => {
    const html = renderDocument(stored(), ctxFor(stored(), NO_COMPANY));
    assert.deepEqual(fieldsDrawn(html), ["customer.name"]);
  });

  test("a Company field on its own prints nothing for a customer with no company", () => {
    // No Name beside it to repeat, so this is the record book's own answer.
    const d = stored();
    d.sections[0].columns[0].widgets[1].children = [cf("w-cc", "customer.company")];
    const html = renderDocument(d, ctxFor(d, NO_COMPANY));
    assert.deepEqual(fieldsDrawn(html), [], "the person's name printed as the Company");
  });

  test("a real company and a different contact still print", () => {
    const merge = {
      "customer.name": "Acme Storage", "customer.legal_name": "Acme Storage", "customer.company_name": "Acme Storage",
      "customer.contact_name": "Pat Lee",
    };
    const html = renderDocument(stored(), ctxFor(stored(), merge));
    // Company is the same words as Name, so it is the repeat; Contact is a person.
    assert.deepEqual(fieldsDrawn(html), ["customer.name", "customer.contact"]);
    assert.ok(html.includes("Pat Lee"));
  });

  test("the author's canvas still draws every field, so each can be selected", () => {
    const html = renderDocument(stored(), ctxFor(stored(), NO_COMPANY, "edit"));
    assert.deepEqual(fieldsDrawn(html), ["customer.name", "customer.company", "customer.contact"]);
  });

  test("a column has air between its widgets, and the author's own margin still wins", () => {
    assert.match(DOCUMENT_CSS, /:where\(\.bx-col > \.bx-w \+ \.bx-w\) \{ margin-top: 8px; \}/);
  });
});

describe("the shipped snow agreement's cover", () => {
  test("a top row of logo | business, then the title on its own full-width line", () => {
    const cover = snowAgreementDocument().sections[0].columns[0].widgets;
    const [row, title] = cover;
    assert.equal(row.kind, "container");
    assert.equal(row.style?.direction, "row");
    assert.deepEqual(row.children.map((k) => k.props?.field ?? k.kind),
      ["business_info.logo", "container"], "the row is the logo and the business, nothing else");
    const biz = row.children[1].children;
    assert.deepEqual(biz.map((k) => k.props.field), ["business_info.name", "business_info.phone", "business_info.email"]);
    assert.ok(biz.every((k) => k.style?.align === "right" && k.props.show_label === false));
    assert.equal(title.kind, "heading");
    assert.equal(title.props.text, "Commercial Snow & Ice Management Agreement");
    assert.equal(cover[2].kind, "paragraph", "the subtitle sits under the title");
  });
});

describe("a price line's unit note", () => {
  const m = (n) => `$${n.toFixed(2)}`;
  test("quantity 1 charged per push does not print a lone 'push'", () => {
    assert.equal(priceLine.priceLineUnitNote({ quantity: 1, unitPrice: 350, unitLabel: "push", cadence: "per push" }, m), "");
    assert.equal(priceLine.priceLineUnitNote({ quantity: 1, unitPrice: 350, unitLabel: "Per push", cadence: "per push" }, m), "");
  });
  test("a unit the cadence does not say still prints, and a count always does", () => {
    assert.equal(priceLine.priceLineUnitNote({ quantity: 1, unitPrice: 5.5, unitLabel: "1,000 sq ft", cadence: "per application" }, m), "1,000 sq ft");
    assert.equal(priceLine.priceLineUnitNote({ quantity: 1, unitPrice: 625, unitLabel: "Per push" }, m), "Per push");
    assert.equal(priceLine.priceLineUnitNote({ quantity: 35, unitPrice: 5.5, unitLabel: "1,000 sq ft", cadence: "per application" }, m),
      "35 × $5.50 · 1,000 sq ft");
  });
});
