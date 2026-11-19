// test/proposal-flow.test.mjs — the proposal flow, Slice 1 (Portal half).
//
// Brandon approved the flow on 17 Nov 2026: customer > template > locations,
// the proposal fills itself, the review screen is the customer's view with
// What's wrong, and a placeholder customer cannot be sent to until the record
// is filled. The fill and the send gate are the SERVER's (oliver-api
// test/proposal-flow-fill.test.mjs); this file pins the Portal's own rules.
//
// MUTATION CHECKS (each made red on purpose, then put back; in the build report):
//   · sendIsOn trusting can_send without send_blockers === 0   -> the send gate test fails
//   · stepsFor giving an individual the Locations step          -> the step-order test fails
//   · setLocationBlock allowing a second block                  -> "a template has one" fails
//   · seasonEstimate printing without storms                    -> "only when set" fails
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import {
  customerFromRow, customerBadge, customerSubline, stepsFor, nextStep, stepChips, defaultTicked, toggleLocation,
  locationAddress, fillRequest, pickFromEntry, fillsFrom, looksLikePlaceholderName,
} from "../src/lib/proposalFlow/startModel.ts";
import {
  wrongCount, wrongHeading, sendIsOn, sendLine, customerReason, orderedProblems, outlinedBoxes, customerPatch, customerFormRefusal,
} from "../src/lib/proposalFlow/whatsWrong.ts";
import { changedFields, usedByWords, newFieldRefusal } from "../src/lib/proposalFlow/fieldsModel.ts";
import {
  REPEAT_LOCATION, REPEAT_RIBBON, isLocationBlock, locationBlockId, hasLocationBlock, setLocationBlock, businessFieldValues,
} from "../src/builder/repeatLocation.ts";
import { deserialise, serialise, walkNodes } from "../src/builder/model.ts";
import { lineMinimum, lineTotals, basisGroups, seasonEstimate, SEASON_ESTIMATE_NOTE } from "../src/builder/totals.ts";
import { QTY_FROM_OPTIONS, priceLineUnitNote, PRICE_LINE_DEF } from "../src/builder/widgets/priceLine.ts";
import { makeContext, renderDocument } from "../src/builder/render.ts";
import { templateByKey, proposalLibrary } from "../src/builder/templates.ts";
import { snowRemovalStandardDocument, SNOW_REMOVAL_STANDARD } from "../src/builder/starters/snowRemovalStandard.ts";
import { plainLabel } from "../src/builder/proposal/documentDetails.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

describe("the start box: customer > template > locations", () => {
  const business4 = customerFromRow({ contact_id: "c1", company_name: "Customer 1", customer_type: "business", is_placeholder: true, location_count: 4 });
  const person = customerFromRow({ contact_id: "c2", first_name: "Dale", last_name: "Morgan", email: "dale@example.com", location_count: 1 });

  test("a customer card says who they are: Placeholder, Business with its locations, what is missing", () => {
    assert.equal(business4.placeholder, true);
    assert.equal(customerBadge(business4), "Business · 4 locations");
    assert.equal(customerSubline(business4), "no contact name · no email");
    assert.equal(customerBadge(person), "Individual");
    assert.equal(person.placeholder, false);
    assert.equal(customerBadge(customerFromRow({ company_name: "Example LLC", location_count: 1 })), "Business · 1 location");
  });

  test("production's own shape (First 'Customer', Last '1') is a placeholder, and its name is not a contact name", () => {
    const c = customerFromRow({ contact_id: "c3", first_name: "Customer", last_name: "1" });
    assert.equal(c.placeholder, true);
    assert.equal(c.contact_name, "");
    assert.equal(looksLikePlaceholderName("Customer Service Co"), false);
  });

  test("the step order: several locations get the Locations step; an individual and a one-location business do not", () => {
    assert.deepEqual(stepsFor(business4, 4), ["customer", "template", "locations"]);
    assert.deepEqual(stepsFor(person, 1), ["customer", "template"]);
    assert.deepEqual(stepsFor(person, 3), ["customer", "template"], "an individual has one address, picked for them");
    assert.deepEqual(stepsFor(customerFromRow({ company_name: "Example LLC" }), 1), ["customer", "template"]);
    assert.equal(nextStep(stepsFor(business4, 4), "template"), "locations");
    assert.equal(nextStep(stepsFor(person, 1), "template"), null, "the next thing is the fill");
  });

  test("the chips across the top name what has been answered", () => {
    const chips = stepChips(stepsFor(business4, 4), "locations", { customer: "Customer 1", template: "Snow removal (standard)" });
    assert.deepEqual(chips.map((c) => [c.label, c.state]), [["1 Customer 1", "done"], ["2 Snow removal (standard)", "done"], ["3 Locations", "on"]]);
    assert.deepEqual(stepChips(["customer", "template"], "customer", {}).map((c) => c.label), ["1 Customer", "2 Template", "3 Locations"]);
  });

  test("every location is ticked to begin with, and the order ticked is the customer's own order", () => {
    const locs = ["a", "b", "c"].map((id) => ({ location_id: id.toUpperCase(), name: id }));
    assert.deepEqual(defaultTicked(locs), ["a", "b", "c"]);
    const without = toggleLocation(locs, ["a", "b", "c"], "B");
    assert.deepEqual(without, ["a", "c"]);
    assert.deepEqual(toggleLocation(locs, without, "b"), ["a", "b", "c"], "ticked again, it goes back to its own place");
    assert.equal(locationAddress({ location_id: "x", name: "100 Example Ave", address_line1: "100 Example Ave", city: "Springfield", state: "IA", postal_code: "50000" }), "Springfield IA 50000");
    assert.equal(locationAddress({ location_id: "x", name: "North lot", address_line1: "9 Mill Rd", city: "Springfield", state: "IA", postal_code: "50000" }), "9 Mill Rd, Springfield IA 50000");
  });

  test("the fill request: your own template by id, a server-held starter by key, any other shipped one as its document", () => {
    assert.deepEqual(fillRequest("c1", pickFromEntry("saved:abc", "Mine", () => ({})), ["l1"]), { contact_id: "c1", location_ids: ["l1"], template_id: "abc" });
    let built = 0;
    const starter = pickFromEntry("snow_removal_standard", "Snow removal (standard)", () => { built += 1; return {}; });
    assert.deepEqual(fillRequest("c1", starter, []), { contact_id: "c1", location_ids: [], starter_key: "snow_removal_standard" });
    assert.equal(built, 0, "the Portal does not send its own copy of a starter the server holds");
    const other = fillRequest("c1", pickFromEntry("simple_proposal", "Simple proposal", () => ({ v: 2, sections: [] })), []);
    assert.deepEqual(other.document, { v: 2, sections: [] });
    assert.equal(other.template_name, "Simple proposal");
  });

  test("Fills from: is read off the template itself", () => {
    assert.equal(fillsFrom(snowRemovalStandardDocument()), "Fills from: customer, 1 block per location, Property Maps, your prices, 7 business fields");
    assert.equal(fillsFrom({ sections: [] }), "Fills from: customer");
  });
});

describe("What's wrong and the send gate on the review screen", () => {
  const placeholder = {
    status: "draft", can_send: false, ready: false, send_blockers: 4,
    customer: { name: "Customer 1", email: "", placeholder: true },
    problems: [
      { kind: "measure", blocks: false, text: "100 Example Ave has no measurement for Walks.", location_id: "l1", what: "Walks" },
      { kind: "customer", blocks: true, text: "Before this can be sent", facts: [{ key: "business_name", text: "x" }, { key: "contact_name", text: "y" }, { key: "email", text: "z" }] },
      { kind: "field", blocks: true, token: "severe_event_threshold", label: "Severe-event threshold", text: "Severe-event threshold is not set for Dev Snow Co." },
    ],
  };
  const ready = { status: "draft", can_send: true, ready: true, send_blockers: 0, customer: { name: "Example LLC", email: "pat@example.com" }, problems: [] };

  test("the card counts each missing fact; what blocks a send is listed first", () => {
    assert.equal(wrongCount(placeholder), 5);
    assert.equal(wrongHeading(placeholder), "What's wrong (5)");
    assert.deepEqual(orderedProblems(placeholder).map((p) => p.kind), ["field", "customer", "measure"]);
    assert.equal(wrongCount(ready), 0);
  });

  test("SEND IS OFF for a placeholder, and says why; it is on only when the server says nothing blocks it", () => {
    assert.equal(sendIsOn(placeholder), false);
    assert.equal(sendLine(placeholder), "Send is off: 4 things are missing.");
    assert.equal(customerReason(placeholder), "3 things are missing on the customer record.");
    assert.equal(sendIsOn(ready), true);
    assert.equal(sendLine(ready), "Send is on. It goes to pat@example.com.");
    // Nothing heard back yet, or two answers that disagree: OFF.
    assert.equal(sendIsOn(null), false);
    assert.equal(sendIsOn({ ...ready, send_blockers: 1 }), false);
    assert.equal(sendIsOn({ ...ready, can_send: false }), false);
    assert.equal(sendLine({ ...placeholder, send_blockers: 1 }), "Send is off: 1 thing is missing.");
    // A proposal that is no longer one that can be sent.
    assert.equal(sendIsOn({ ...ready, status: "accepted" }), false);
    assert.equal(sendLine({ ...ready, status: "accepted" }), "Send is off: this proposal is accepted.");
  });

  test("a missing map is listed and does not turn Send off", () => {
    const onlyMap = { ...ready, ready: false, problems: [placeholder.problems[0]] };
    assert.equal(sendIsOn(onlyMap), true);
    assert.equal(wrongCount(onlyMap), 1);
  });

  test("the customer drawer outlines the boxes the send is waiting for, and saves the tag both ways", () => {
    assert.deepEqual(outlinedBoxes(placeholder), { business: true, contact: true, email: true });
    assert.deepEqual(outlinedBoxes(ready), { business: false, contact: false, email: false });
    const patch = customerPatch({ business: " Example Property Group LLC ", first: "Pat", last: "Example", email: "pat@example.com", phone: "", placeholder: false, type: "business" });
    assert.deepEqual(patch, { company_name: "Example Property Group LLC", first_name: "Pat", last_name: "Example", email: "pat@example.com", phone: null, is_placeholder: false, customer_type: "business" });
    assert.equal(customerPatch({ business: "x", first: "", last: "", email: "", phone: "", placeholder: true, type: "business" }).is_placeholder, true);
    assert.equal("company_name" in customerPatch({ business: "x", first: "A", last: "B", email: "", phone: "", placeholder: false, type: "individual" }), false);
    assert.equal(customerFormRefusal({ business: "", first: "", last: "", email: "", type: "business" }), "A business needs its business name.");
    assert.equal(customerFormRefusal({ business: "", first: "Pat", last: "", email: "", type: "individual" }), "A person needs a first and a last name.");
    assert.equal(customerFormRefusal({ business: "Example", first: "", last: "", email: "nope", type: "business" }), "That email address does not look right.");
    assert.equal(customerFormRefusal({ business: "Example", first: "", last: "", email: "", type: "business" }), "");
  });

  test("the screens ask these rules: Send is disabled off sendIsOn, and Create a proposal opens the flow", () => {
    const review = read("../src/components/proposalFlow/ProposalReview.tsx");
    assert.match(review, /const canSend = sendIsOn\(check\);/);
    assert.match(review, /data-review-send disabled=\{!canSend \|\| !!busy\}/);
    assert.match(review, /Fix it on the customer record/);
    assert.match(review, /`\/proposal-flow\/proposals\/\$\{proposalId\}\/check`/, "the page and the context are the server's");
    const page = read("../src/pages/oliver/OliverQuotesProposalsPage.tsx");
    assert.match(page, /createOpen === "proposal" && \(\s*<ProposalFlow /, "Create a proposal starts with the customer");
    assert.match(read("../src/components/oliver/customer/CustomerModal.tsx"), /<ProposalFlow customerId=\{customerId\}/, "+ New proposal on the customer card skips step 1");
  });
});

describe("Proposal fields (Settings > Your business)", () => {
  const fields = [
    { field_key: "snow_trigger", label: "Trigger depth", help: "", value: "2 inches", used_by: ["A", "B"] },
    { field_key: "severe_event_threshold", label: "Severe-event threshold", help: "", value: "", used_by: ["A"] },
  ];
  test("only what changed is saved, and clearing a value is a change", () => {
    assert.deepEqual(changedFields(fields, { snow_trigger: "2 inches", severe_event_threshold: " 8 inches " }).map((f) => [f.field_key, f.value]), [["severe_event_threshold", "8 inches"]]);
    assert.deepEqual(changedFields(fields, { snow_trigger: "", severe_event_threshold: "" }).map((f) => [f.field_key, f.value]), [["snow_trigger", ""]]);
  });
  test("Used by, and a new field needs a name nobody has used", () => {
    assert.equal(usedByWords(["A"]), "A");
    assert.equal(usedByWords(["A", "B"]), "2 templates");
    assert.equal(usedByWords([]), "-");
    assert.equal(newFieldRefusal("", fields), "Give the field a name first.");
    assert.equal(newFieldRefusal("trigger depth", fields), "You already have a field called trigger depth.");
    assert.equal(newFieldRefusal("Fuel surcharge", fields), "");
  });
  test("a blank field is left out of the merge so the page still shows it as unfilled; the label is never the raw token", () => {
    assert.deepEqual(businessFieldValues([{ field_key: "snow_trigger", value: "2 inches" }, { field_key: "severe_event_threshold", value: " " }]), { snow_trigger: "2 inches" });
    assert.equal(plainLabel("storms_to_plan_for"), "Storms to plan for");
    assert.equal(plainLabel("location.paved_lot"), "Paved lot (measured)");
    const studio = read("../src/builder/proposal/ProposalStudio.tsx");
    assert.match(studio, /\{ \.\.\.businessFields, \.\.\.mergeValues\(doc\), \.\.\.autoMerge \}/, "typed on the proposal > the customer > the business field");
  });
});

describe("the location block in Document Studio", () => {
  const doc = () => snowRemovalStandardDocument();
  const boxes = (d) => { const out = []; walkNodes(d, (h) => { if (h.node.kind === "container") out.push(h.node); }); return out; };

  test("the mark is the one the server reads, and it survives a save and a reopen", () => {
    assert.equal(REPEAT_LOCATION, "location");
    assert.equal(REPEAT_RIBBON, "Repeats for each location");
    const d = doc();
    const id = locationBlockId(d);
    assert.ok(id, "the starter has its block");
    const reopened = deserialise(JSON.parse(JSON.stringify(serialise(d))));
    assert.equal(locationBlockId(reopened), id, "a box's own props are carried (they were dropped on open)");
  });

  test("a template has one block: a second box is refused, and turning it off puts the box back as it was", () => {
    const d = doc();
    const id = locationBlockId(d);
    const other = boxes(d).find((b) => b.id !== id);
    assert.equal(setLocationBlock(d, other.id, true), d, "refused: the same document");
    const off = setLocationBlock(d, id, false);
    assert.equal(hasLocationBlock(off), false);
    const moved = setLocationBlock(off, other.id, true);
    assert.equal(locationBlockId(moved), other.id);
    assert.equal(isLocationBlock(boxes(moved).find((b) => b.id === id)), false);
    assert.equal(JSON.stringify(serialise(off)).includes("\"repeat\""), false, "no trace of the mark is stored");
    // Not a box, or not there at all: refused.
    const line = (() => { let w = null; walkNodes(d, (h) => { if (!w && h.node.kind === "price_line") w = h.node; }); return w; })();
    assert.equal(setLocationBlock(off, line.id, true), off);
    assert.equal(setLocationBlock(off, "nope", true), off);
  });

  test("Document Studio offers the control on a box, with the ribbon and the three line settings", () => {
    const studio = read("../src/builder/proposal/ProposalStudio.tsx");
    assert.match(studio, /Repeat for each location/);
    assert.match(studio, /setLocationBlock\(d, n\.id, e\.target\.checked\)/);
    const labels = PRICE_LINE_DEF.controls.map((c) => c.label);
    for (const l of ["How many comes from", "How it is charged", "Minimum for this line"]) assert.ok(labels.includes(l), l);
    assert.deepEqual(QTY_FROM_OPTIONS.map((o) => o.value), ["typed", "paved_lot_1000", "walks_1000", "count"], "the values oliver-api QTY_FROM reads");
  });
});

describe("a line's minimum, and the season estimate", () => {
  test("850 sq ft of walks at $60 per 1,000 is $85.00, not $51.00; an unmeasured line is nothing", () => {
    assert.deepEqual(lineMinimum({ quantity: 0.85, unit_price: 60, minimum: 85 }), { applies: true, minimum: 85, amount: 85 });
    assert.equal(lineMinimum({ quantity: 1.5, unit_price: 60, minimum: 85 }).amount, 90);
    assert.equal(lineMinimum({ quantity: 0, unit_price: 60, minimum: 85 }).amount, 0);
    assert.equal(lineMinimum({ quantity: 0.85, unit_price: 60 }).amount, 51);
    const d = deserialise({ v: 2, settings: { style: "plain" }, sections: [{ id: "s", layout: 1, visibility: "customer", columns: [{ id: "c", widgets: [
      { id: "w", kind: "price_line", props: { name: "Sidewalk clearing", quantity: 0.85, unit_price: 60, minimum: 85, cadence: "per visit", unit_label: "Per 1,000 sq ft" } }] }] }] });
    const [line] = lineTotals(d);
    assert.equal(line.description, "Sidewalk clearing (minimum) (per visit)");
    assert.equal(line.line_total, 85);
    assert.equal(line.quantity * line.unit_price, 85);
    const html = renderDocument(d, makeContext(d, { mode: "view" }));
    assert.ok(html.includes("$85.00"), "the page prints the minimum");
    assert.ok(!html.includes("$51.00 <"), "and not the sum it replaced as the amount");
    assert.equal(priceLineUnitNote({ quantity: 0.85, unitPrice: 60, unitLabel: "Per 1,000 sq ft", minimum: 85 }, (n) => `$${n.toFixed(2)}`), "0.85 × $60.00 · Per 1,000 sq ft · minimum $85.00");
  });

  const lines = [
    { description: "plow", quantity: 1, unit_price: 2918, line_total: 2918, recommended: false, cadence: "per push" },
    { description: "stakes", quantity: 1, unit_price: 840, line_total: 840, recommended: false, cadence: "per season" },
  ];
  test("the season estimate: per storm x storms + once a season, on the totals' own basis groups", () => {
    const est = seasonEstimate(basisGroups(lines), "13");
    assert.equal(est.amount, 38774);
    assert.equal(est.label, `Season estimate: 13 storms + once a season. ${SEASON_ESTIMATE_NOTE}`);
  });
  test("it is printed only when Storms to plan for is set, and only beside a Per storm total", () => {
    assert.equal(seasonEstimate(basisGroups(lines), ""), null);
    assert.equal(seasonEstimate(basisGroups(lines), undefined), null);
    assert.equal(seasonEstimate(basisGroups(lines), "0"), null);
    assert.equal(seasonEstimate(null, "13"), null);
    assert.equal(seasonEstimate([{ key: "per_month", label: "Per month", amount: 200 }], "13"), null);
    const d = deserialise({ v: 2, settings: { style: "plain" }, sections: [{ id: "s", layout: 1, visibility: "customer", columns: [{ id: "c", widgets: [
      { id: "a", kind: "price_line", props: { name: "Plowing", quantity: 1, unit_price: 2918, cadence: "per push" } },
      { id: "b", kind: "price_line", props: { name: "Stakes", quantity: 1, unit_price: 840, cadence: "per season" } },
      { id: "t", kind: "totals", props: { heading: "Totals", tax_mode: "none" } }] }] }] });
    const without = renderDocument(d, makeContext(d, { mode: "view", merge: {} }));
    assert.ok(!without.includes("Season estimate"));
    const withStorms = renderDocument(d, makeContext(d, { mode: "view", merge: { storms_to_plan_for: "13" } }));
    assert.ok(withStorms.includes("Season estimate: 13 storms + once a season. A planning figure, not a price."));
    assert.ok(withStorms.includes("$38,774.00"));
    assert.ok(withStorms.includes("$2,918.00") && withStorms.includes("$840.00"), "beside the two basis totals, never instead of them");
  });
});

describe("the generic starter", () => {
  test("it is on the shelf, is ONE file with oliver-api, and carries no business's words or prices", () => {
    const t = templateByKey("snow_removal_standard");
    assert.equal(t.name, "Snow removal (standard)");
    assert.equal(SNOW_REMOVAL_STANDARD.name, "Snow removal (standard)");
    assert.ok(proposalLibrary({}).some((e) => e.id === "snow_removal_standard"));
    const bytes = readFileSync(new URL("../src/builder/starters/snow-removal-standard.json", import.meta.url));
    assert.equal(createHash("sha256").update(bytes).digest("hex"), "dc2f4313914adb0e416ab8efa1736d5a10c27ea454b3154e3da85621e97d264c",
      "changed? regenerate BOTH copies (this file and oliver-api lib/starterTemplates) and update the hash in both tests");
    const text = bytes.toString("utf8");
    assert.ok(!/rolling in it|\bRII\b|johnston/i.test(text), "nothing of one business goes into the starter");
    for (const { widget } of (() => { const out = []; walkNodes(t.build(), (h) => out.push({ widget: h.node })); return out; })()) {
      if (widget.kind === "price_line") assert.equal(Number(widget.props.unit_price), 0, "prices come from the business's own list");
    }
  });
  test("its logo is the business's own, bound and not copied", () => {
    const html = renderDocument(t(), makeContext(t(), { mode: "view", merge: {}, business: { name: "Dev Snow Co", logoUrl: "https://example.com/logo.png" }, accent: "#123456" }));
    assert.ok(html.includes("https://example.com/logo.png"), "the kit's logo is on the page");
    function t() { return templateByKey("snow_removal_standard").build(); }
  });
});

// D-PROPOSAL-START-FALSE-EMPTY (18 Nov 2026, walk on :5173): the start box said
// "No customers yet. Add the first one below." for about a second to a business
// with 87 customers, because the empty list before the first answer looked the
// same as an empty answer.
test("the customer step says it is loading, never 'No customers yet', before the first answer", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/components/proposalFlow/ProposalStart.tsx", import.meta.url), "utf8");
  assert.match(src, /Loading your customers/);
  const emptyLine = src.split("\n").find((l) => l.includes("No customers yet. Add the first one below.") && !l.trim().startsWith("//"));
  assert.ok(emptyLine && /listLoaded &&/.test(emptyLine), "the empty-list line waits for the first answer");
  assert.equal((src.match(/setListLoaded\(true\)/g) || []).length, 2, "both the answer and a failure end the loading line");
});
