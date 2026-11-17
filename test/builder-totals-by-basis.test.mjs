// test/builder-totals-by-basis.test.mjs — D-SNOW-TEMPLATE-NEVER-TOTALS and
// D-DOC-TEMPLATE-NO-BRANDING (17 Nov 2026, Rolling In It on production).
//
// 1. The shipped "Commercial snow & ice agreement" printed "Priced per event:
//    no single total" forever: its sample lines carry five bases and nothing
//    in the panel could change one. Approved design (SCOPE_PROPOSAL_FLOW
//    _CUSTOMER_TEMPLATE_2026-11-17 §6.2): never add across bases, always total
//    within each basis.
// 2. A Property Maps line lands with its pricing type as the cadence; mixed
//    with a per-push line it must still total, by basis.
// 3. A price line has a "How it is charged" control.
// 4. The shipped templates' title bands carry the business's logo.
//
// MUTATION CHECKS (each made red on purpose, then put back; see the commit):
//   a. `basisGroups` summing across bases (one group for everything) fails 1a.
//   b. `withTotalBeforeSignature` keeping the pricedOnOneBasis guard fails 1b.
//   c. removing the cadence control fails 3.
//   d. putting the empty Image back on the snow cover fails 4.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { makeWidget, walkWidgets } from "../src/builder/model.ts";
import { makeContext, renderDocument } from "../src/builder/render.ts";
import { basisGroups, documentBasisGroups, lineTotals, widgetTotals } from "../src/builder/totals.ts";
import { templateByKey, withTotalBeforeSignature, pricingBasisOf } from "../src/builder/templates.ts";
import { WIDGETS_BY_KIND } from "../src/builder/registry.ts";
import { measuredLineWidget } from "../src/components/propertyMeasure/measuredNodes.ts";

const snow = () => withTotalBeforeSignature(templateByKey("service_agreement").build());

function docOf(widgets) {
  return {
    v: 2, settings: { style: "plain" },
    sections: [{
      id: "s1", label: "", numbered: false, layout: 1, width: "contained", background: "", padding: 0,
      theme: "light", visibility: "customer", columns: [{ id: "c1", widgets }],
    }],
  };
}

const line = (name, quantity, unit_price, cadence) => makeWidget("price_line", { name, quantity, unit_price, cadence });

describe("1. the snow agreement totals, by basis", () => {
  test("1a. its lines give one total per basis, never one sum across them", () => {
    const groups = documentBasisGroups(snow());
    assert.ok(groups, "the snow agreement has lines on more than one basis");
    const byLabel = Object.fromEntries(groups.map((g) => [g.label, g.amount]));
    // per push 12x18 + 12x0, per application 12x14 + 2x22, per visit 2x45, per event 95 + 0
    assert.equal(byLabel["Per storm"], 216 + 168 + 44 + 90 + 95);
    assert.equal(byLabel["Per month"], 200);
    assert.deepEqual(groups.map((g) => g.label), ["Per storm", "Per month"]);
    const all = lineTotals(snow()).reduce((s, l) => s + l.line_total, 0);
    assert.ok(!groups.some((g) => g.amount === all), "no row is the sum across bases");
  });

  test("1b. the shipped agreement carries a Totals above the signature, and it prints the basis rows", () => {
    const doc = snow();
    const totals = walkWidgets(doc).filter(({ widget }) => widget.kind === "totals");
    assert.equal(totals.length, 1, "one Totals widget");
    const html = renderDocument(doc, makeContext(doc, { mode: "view" }));
    assert.match(html, /data-by-basis="1"/);
    assert.match(html, /Per storm<\/span><span>\$613\.00/);
    assert.match(html, /Per month<\/span><span>\$200\.00/);
    assert.doesNotMatch(html, /no single total/i);
    assert.doesNotMatch(html, />Total<\/span>/, "no single Total row across bases");
  });

  test("1c. the stored row still says per_event (the list and the wire are unchanged tonight)", () => {
    assert.equal(pricingBasisOf(snow()), "per_event");
  });

  test("1d. one basis prints exactly as before: Subtotal and Total, no basis rows", () => {
    const doc = withTotalBeforeSignature(docOf([
      line("Mowing", 4, 50, "per visit"), line("Edging", 4, 10, "per visit"),
      makeWidget("signature", {}),
    ]));
    assert.equal(documentBasisGroups(doc), null);
    const html = renderDocument(doc, makeContext(doc, { mode: "view" }));
    assert.doesNotMatch(html, /data-by-basis/);
    assert.match(html, /Total<\/span><span>\$240\.00/);
  });

  test("1e. tax applies within each basis; a flat amount off is not taken across bases", () => {
    const doc = docOf([line("Plow", 1, 100, "per push"), line("Monitor", 1, 50, "per month"),
      makeWidget("totals", { tax_mode: "document", tax_rate: 10, coupon: { code: "FLAT", amountOff: 30 } })]);
    const w = walkWidgets(doc).find(({ widget }) => widget.kind === "totals").widget;
    const t = widgetTotals(doc, w.id, w.props);
    assert.deepEqual(t.groups.map((g) => [g.label, g.amount]), [["Per storm", 110], ["Per month", 55]]);
    assert.equal(t.flatDiscountSkipped, true);
  });

  test("1f. inside a property box, one subtotal line per basis", () => {
    const box = { id: "b1", kind: "container", props: {}, style: { direction: "column" }, children: [
      makeWidget("custom_field", { field: "service_location.address", locationId: "loc1" }),
      line("Plow", 1, 350, "per push"), line("Stakes", 1, 200, "per season"),
      makeWidget("totals", {}),
    ] };
    const doc = docOf([box]);
    const html = renderDocument(doc, makeContext(doc, { mode: "view" }));
    assert.match(html, /Subtotal for this property: Per storm<\/span><span class="bx-strong">\$350\.00/);
    assert.match(html, /Subtotal for this property: Once a season<\/span><span class="bx-strong">\$200\.00/);
    assert.doesNotMatch(html, /\$550\.00/);
  });
});

describe("2. a Property Maps line totals", () => {
  test("a measured per-season line beside a per-push line gives Per storm and Once a season", () => {
    const measured = measuredLineWidget({ name: "Snow stakes", quantity: 40, unit_price: 6, cadence: "per season", unit_label: "a stake", offering_id: "", price_id: null });
    const plow = measuredLineWidget({ name: "Plowing", quantity: 30, unit_price: 10, cadence: "per push", unit_label: "per 1,000 sq ft", offering_id: "", price_id: null });
    const once = measuredLineWidget({ name: "Mulch", quantity: 2, unit_price: 50, cadence: null, unit_label: "", offering_id: "", price_id: null });
    const groups = documentBasisGroups(docOf([plow, measured, once]));
    assert.deepEqual(groups.map((g) => [g.label, g.amount]), [["Per storm", 300], ["Once a season", 240], ["One time", 100]]);
  });

  test("every Property Maps pricing type lands in a basis that totals", () => {
    for (const cadence of [null, "per push", "per inch", "per visit", "per application", "per month", "per season"]) {
      const g = basisGroups([{ cadence, line_total: 1 }, { cadence: cadence === "per month" ? null : "per month", line_total: 2 }]);
      assert.ok(g && g.length === 2, `basis ${cadence} is its own total`);
    }
  });
});

describe("3. How it is charged", () => {
  test("a price line has the basis control, offering the approved bases", () => {
    const c = WIDGETS_BY_KIND.price_line.controls.find((x) => x.key === "cadence");
    assert.ok(c, "price_line has a cadence control");
    assert.equal(c.label, "How it is charged");
    assert.equal(c.type, "select");
    assert.deepEqual(c.options.map((o) => o.label),
      ["One time", "Per push", "Per visit", "Per application", "Per event", "Per month", "Once a season"]);
  });

  test("setting every snow line to per push gives one total again", () => {
    const doc = snow();
    for (const { widget } of walkWidgets(doc)) if (widget.kind === "price_line") widget.props.cadence = "per push";
    assert.equal(documentBasisGroups(doc), null);
    assert.equal(pricingBasisOf(doc), null);
  });
});

describe("4. the shipped templates carry the business's logo", () => {
  test("the snow agreement's cover prints the brand logo on the customer's copy", () => {
    const doc = snow();
    const html = renderDocument(doc, makeContext(doc, { mode: "view", business: { name: "Acme Snow", logoUrl: "https://example.test/logo.png" } }));
    assert.match(html, /<img src="https:\/\/example\.test\/logo\.png"/);
  });

  test("no shipped template's title band is an empty Image any more", () => {
    for (const key of ["service_agreement"]) {
      const empty = walkWidgets(templateByKey(key).build()).filter(({ widget }) => widget.kind === "image" && !widget.props.src);
      assert.equal(empty.length, 0, `${key} has no empty Image`);
    }
  });
});
