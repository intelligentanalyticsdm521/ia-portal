// test/proposal-flow-s2.test.mjs — the proposal flow, Slice 2 (Portal half).
//
// Brandon approved the flow on 17 Nov 2026. Slice 2 on the Portal: the start
// box's + New customer opens the shared Add contact drawer with the name typed
// in the search as Business name; "Run 4 maps? This uses 4 of your N map runs
// left this month" and the map review step; the review screen's More menu
// (Change locations, Save as template, Download PDF, Update information), the
// customer picker on Preview as, the save choice ("Save template updates |
// Save for this customer only") and Update information. What changed and the
// map runs are the SERVER's (oliver-api test/proposal-flow-s2.test.mjs).
//
// MUTATION CHECKS (each made red on purpose, then put back; in the build report):
//   · newCustomerSeed dropping the typed name                 -> "the name typed" fails
//   · mapsPrompt offering a run of N when fewer than N are left -> "too few" fails
//   · saveChoiceNeeded asking with no template change           -> "never asks" fails
//   · refreshDefaults ticking a location change                 -> "unticked" fails
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { newCustomerSeed, fillsFrom } from "../src/lib/proposalFlow/startModel.ts";
import {
  templateNeedsMaps, locationsWithoutMap, mapsPrompt, useAsOf, applyUseAs, sourceWords, reviewAreas, isAreaShape,
  runSummary, useTheseLabel, HONEST_LIMIT, locationsToReview, mapPill, reviewSummary,
} from "../src/lib/proposalFlow/mapsModel.ts";
import {
  moreMenu, pdfFileName, saveChoiceNeeded, saveChoiceWords, templateUpdatedLine, refreshDefaults, toggleChange, refreshSaveLabel,
  NOTHING_TO_UPDATE,
} from "../src/lib/proposalFlow/reviewModel.ts";
import { initialAddState, ADD_DOORS } from "../src/lib/customers/addCustomerModel.ts";
import { measureGeometry } from "../src/lib/propertyMeasure/geometry.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
import { snowRemovalStandardDocument } from "../src/builder/starters/snowRemovalStandard.ts";
const STARTER = { document: snowRemovalStandardDocument() };

describe("+ New customer in the start box", () => {
  test("the name typed in the search is the new customer's Business name (found clicking the merge, 19 Nov 2026)", () => {
    const seed = newCustomerSeed("  Capitol Grounds Example LLC ");
    assert.deepEqual(seed, { type: "business", businessName: "Capitol Grounds Example LLC" });
    const state = initialAddState(ADD_DOORS["proposal-start"], seed);
    assert.equal(state.businessName, "Capitol Grounds Example LLC");
    assert.equal(state.type, "business");
    assert.equal(newCustomerSeed("   "), undefined, "nothing typed, nothing carried");
  });

  test("the start box hands the seed to the shared drawer, and the drawer keeps Several locations and Paste a list", () => {
    const start = read("../src/components/proposalFlow/ProposalStart.tsx");
    assert.match(start, /<AddCustomerDrawer[\s\S]{0,400}seed=\{newCustomerSeed\(search\)\}/);
    const rows = read("../src/components/customers/LocationRows.tsx");
    assert.match(rows, /Several locations/);
    assert.match(rows, /Paste a list of addresses/);
  });
});

describe("Run the maps? (mockup screen 5)", () => {
  const usage = (left) => ({ allowance: 50, used_this_month: 50 - left, left_this_month: left });

  test("the template decides: a measured line or measured words need maps", () => {
    assert.equal(templateNeedsMaps(STARTER.document), true);
    assert.equal(templateNeedsMaps({ sections: [{ columns: [{ widgets: [{ kind: "price_line", props: { qty_from: "typed" } }] }] }] }), false);
    assert.match(fillsFrom(STARTER.document), /Property Maps/);
  });

  test("only the ticked locations with no saved map, in the order ticked", () => {
    const locs = [
      { location_id: "A", name: "Capitol", map: { has_map: true, label: "Map saved 19 Nov" } },
      { location_id: "B", name: "Library", map: { has_map: false, label: "No map yet" } },
      { location_id: "C", name: "233 Center St", map: { has_map: false, label: "No map yet" } },
    ];
    assert.deepEqual(locationsWithoutMap(locs, ["c", "a", "b"]).map((l) => l.name), ["233 Center St", "Library"]);
  });

  test("the words: N of your M map runs; too few = Run what is left; none; not on the plan", () => {
    const four = mapsPrompt({ missing: 4, usage: usage(46) });
    assert.equal(four.title, "No Property Maps data for these 4 locations");
    assert.equal(four.line, "Run them now? This uses 4 of your 46 map runs left this month. You review each one before it goes into the proposal.");
    assert.equal(four.runLabel, "Run 4 maps");
    assert.equal(four.run, 4);
    const short = mapsPrompt({ missing: 4, usage: usage(2) });
    assert.equal(short.line, "You have 2 map runs left this month and this needs 4. Run 2 now, or type the sizes.");
    assert.equal(short.run, 2, "never more runs than are left");
    assert.equal(short.runLabel, "Run 2 maps");
    assert.equal(mapsPrompt({ missing: 1, usage: usage(0) }).runLabel, null);
    const locked = mapsPrompt({ missing: 3, usage: null, locked: true, needs: "SPARK Pro" });
    assert.equal(locked.line, "Property Maps is on SPARK Pro. Type the sizes, or see plans.");
    assert.equal(locked.runLabel, null);
    for (const p of [four, short, locked]) assert.equal(p.skipLabel, "Skip, I will type the sizes");
    assert.equal(mapsPrompt({ missing: 1, usage: usage(36) }).title, "No Property Maps data for this location");
  });
});

describe("Review the maps (mockup screen 6)", () => {
  const square = { type: "Polygon", coordinates: [[[-93.6, 41.6], [-93.5996, 41.6], [-93.5996, 41.6003], [-93.6, 41.6003], [-93.6, 41.6]]] };
  test("Use as: Paved lot / Walks / Leave out, and the fill's own kinds", () => {
    assert.equal(useAsOf({ kind: "parking", kept: true }), "paved");
    assert.equal(useAsOf({ kind: "driveway", kept: true }), "paved");
    assert.equal(useAsOf({ kind: "sidewalk", kept: true }), "walks");
    assert.equal(useAsOf({ kind: "parking", kept: false }), "out");
    assert.deepEqual(applyUseAs({ kind: "other", kept: true }, "walks"), { kind: "sidewalk", kept: true });
    assert.deepEqual(applyUseAs({ kind: "parking", kept: true }, "out"), { kind: "parking", kept: false });
    assert.equal(sourceWords("county"), "County lot line");
    assert.equal(sourceWords("drawn"), "Drawn by you");
    assert.equal(sourceWords("osm"), "Found on the map");
    assert.match(HONEST_LIMIT, /exact only when drawn/);
  });

  test("a drawn area set to Walks counts (found clicking: it read 'Walks 0 sq ft'); a line is never an area", () => {
    const drawn = { kind: "sidewalk", kept: true, source: "drawn", geometry: square };
    const m = (s) => measureGeometry(s.geometry);
    assert.equal(reviewAreas([drawn]).walks, 0, "without a measure the shape cannot be counted");
    assert.ok(reviewAreas([drawn], m).walks > 0, "measured from its outline, as the server does on save");
    const line = { kind: "driveway", kept: true, geometry: { type: "LineString", coordinates: [[-93.6, 41.6], [-93.599, 41.6]] } };
    assert.equal(isAreaShape(line, m(line)), false);
    assert.equal(isAreaShape(drawn, m(drawn)), true);
    assert.equal(reviewAreas([{ kind: "parcel", kept: true, measure: { kind: "area", sq_ft: 9999 } }]).paved_lot, 0, "the lot line is never priced");
  });

  test("Esc while drawing stops the drawing, never the box around the map (D-PROPERTY-MAPS-ESC-CLOSES-BOX)", () => {
    const map = read("../src/components/propertyMeasure/MeasureMap.tsx");
    assert.match(map, /if \(e\.key === "Escape"\) \{ e\.stopPropagation\(\);/);
    assert.match(map, /window\.addEventListener\("keydown", onKey, true\)/, "heard before the box's own Esc");
  });

  test("the summary and the last button", () => {
    assert.equal(runSummary([{ ok: true }, { ok: true }, { ok: true }]), "3 maps run. Review each one before it goes into the proposal.");
    assert.match(runSummary([{ ok: true }, { ok: false, name: "Library", reason: "Could not find this address on the map." }]), /Library: Could not find this address/);
    assert.equal(useTheseLabel(3, 3), "Use these measurements (3 of 3 reviewed)");
  });
});

describe("A map that was run but never reviewed comes back for review (N-MAPS-REVIEW-SKIPPED-AFTER-CLOSE, found clicking 19 Nov 2026)", () => {
  // Esc on Review the maps (2 of 3) closed the whole box. The maps stayed saved, and the next Create a
  // proposal showed all three as "Map saved 19 Nov" and filled at once: Library and 233 Center St went
  // in without the review the run box promises. Closing the box never makes a map reviewed.
  const locs = [
    { location_id: "A", name: "Capitol", map: { has_map: true, reviewed: true, label: "Map saved 19 Nov", measure_id: "m-a" } },
    { location_id: "B", name: "Library", map: { has_map: true, reviewed: false, label: "Map saved 19 Nov, not reviewed yet", measure_id: "m-b" } },
    { location_id: "C", name: "233 Center St", map: { has_map: true, reviewed: false, label: "Map saved 19 Nov, not reviewed yet", measure_id: "m-c" } },
    { location_id: "D", name: "Depot", map: { has_map: false, label: "No map yet" } },
    { location_id: "E", name: "Old map", map: { has_map: true, label: "Map saved 12 Nov", measure_id: "m-e" } },
  ];

  test("only ticked saved maps the server says were never reviewed, in the order ticked", () => {
    assert.deepEqual(locationsToReview(locs, ["c", "a", "b", "d", "e"]).map((l) => l.name), ["233 Center St", "Library"]);
    assert.deepEqual(locationsToReview(locs, ["a", "e"]), [], "a reviewed map, or one from an older server, is not asked again");
    assert.deepEqual(locationsWithoutMap(locs, ["b", "d"]).map((l) => l.name), ["Depot"], "an unreviewed map is not run again (no map run used)");
  });

  test("the Locations pill says so", () => {
    assert.deepEqual(mapPill(locs[1].map), { state: "unreviewed", tone: "warn", label: "Map saved 19 Nov, not reviewed yet" });
    assert.deepEqual(mapPill(locs[0].map), { state: "saved", tone: "ok", label: "Map saved 19 Nov" });
    assert.deepEqual(mapPill(locs[3].map), { state: "none", tone: "warn", label: "No map yet" });
    assert.deepEqual(mapPill(undefined), { state: "none", tone: "warn", label: "No map yet" });
  });

  test("the review's first line, with nothing to run and after a run", () => {
    assert.equal(reviewSummary(null, 2), "2 saved maps were run but not reviewed yet. Review each one before it goes into the proposal.");
    assert.equal(reviewSummary(null, 1), "This location's saved map was run but not reviewed yet. Review each one before it goes into the proposal.");
    assert.equal(reviewSummary([{ ok: true }], 0), runSummary([{ ok: true }]));
    assert.equal(reviewSummary([{ ok: true }], 2), "1 map run. Review each one before it goes into the proposal. Then 2 saved maps that were run before but not reviewed yet.");
  });

  test("the start box asks for the review before the fill, and the review opens with nothing to run", () => {
    const start = read("../src/components/proposalFlow/ProposalStart.tsx");
    assert.match(start, /const toReview = needsMaps \? locationsToReview\(locations, ids\) : \[\];\s*if \(missing\.length \|\| toReview\.length\) \{[^}]*setMaps\(\{ pick: p, ids, missing, toReview \}\); return; \}/);
    assert.match(start, /toReview=\{maps\.toReview\}/);
    const step = read("../src/components/proposalFlow/MapsStep.tsx");
    assert.match(step, /const ran = \[\.\.\.\(results \|\| \[\]\)\.filter\(\(x\) => x\.ok && x\.measure_id\), \.\.\.waiting\];\s*if \(\(results \|\| !missing\.length\) && ran\.length\)/);
  });

  test("a map is marked reviewed only by its own review's save, and only then does the review move on", () => {
    const step = read("../src/components/proposalFlow/MapsStep.tsx");
    const fn = step.slice(step.indexOf("async function saveAnd"), step.indexOf("const th: React.CSSProperties"));
    assert.match(fn, /const id = await w\.save\(\);\s*if \(!id\) return;/);
    assert.match(fn, /await api\.post\(`\/property-measure\/\$\{id\}\/reviewed`, \{\}\);/);
    assert.ok(fn.indexOf("/reviewed`") < fn.lastIndexOf("onSaved(next)"), "marked before it moves on");
    assert.match(fn, /catch \(e\) \{\s*setMarkErr\([^;]*\);\s*return;/, "not marked = it does not move on");
    assert.doesNotMatch(step.slice(step.indexOf("export function MapsStep"), step.indexOf("function ReviewOne")), /\/reviewed`/, "closing or skipping never marks a map");
  });

  test("Change locations reviews them too before the refill", () => {
    const dlg = read("../src/components/proposalFlow/ReviewDialogs.tsx");
    assert.match(dlg, /const waiting = !reviewedFirst && needsMaps && measureApi && locations \? locationsToReview\(locations, ticked\) : \[\];\s*if \(waiting\.length\) \{ setErr\(""\); setReviewing\(waiting\); return; \}/);
    assert.match(dlg, /<MapsStep api=\{measureApi\}[^>]*missing=\{\[\]\} toReview=\{reviewing\}[^>]*onFill=\{\(\) => \{ setReviewing\(null\); void save\(true\); \}\}/);
    const review = read("../src/components/proposalFlow/ProposalReview.tsx");
    assert.match(review, /needsMaps=\{templateNeedsMaps\(check\.document\)\}/);
  });
});

describe("the review screen's More menu, Preview as, the save choice, Update information", () => {
  test("More: the mockup's order for a draft; a sent proposal keeps only what does not change it", () => {
    assert.deepEqual(moreMenu("draft").map((m) => m.label), [
      "Change locations", "Save as template", "Download PDF (marked Draft)", "Update information", "Open in Document Studio (one-off design)",
    ]);
    assert.deepEqual(moreMenu("sent").map((m) => m.label), ["Save as template", "Download PDF", "Update information"]);
    assert.equal(pdfFileName("PROP-00159", "draft"), "PROP-00159-draft.pdf");
    assert.equal(pdfFileName("PROP-00160", "sent"), "PROP-00160.pdf");
  });

  test("the save choice: asks only with a template change, and only on a draft", () => {
    const edit = { template_name: "RII Snow Removal (standard)", source_kind: "saved", can_update: true, customer_only: false, changes: [{ key: "w:1", what: "changed", text: "Service plan and terms: words changed" }] };
    assert.equal(saveChoiceNeeded({ status: "draft", template_edit: edit }), true);
    assert.equal(saveChoiceNeeded({ status: "draft", template_edit: { ...edit, changes: [] } }), false, "a Numbers edit never asks");
    assert.equal(saveChoiceNeeded({ status: "sent", template_edit: edit }), false);
    assert.equal(saveChoiceNeeded(null), false);
    const w = saveChoiceWords(edit, "Customer 1");
    assert.equal(w.title, "You updated the template RII Snow Removal (standard)");
    assert.equal(w.updateLabel, "Save template updates");
    assert.equal(w.customerLabel, "Save for this customer only");
    assert.equal(w.customerLine, "Only Customer 1's proposal changes. The template stays as it is.");
    const starter = saveChoiceWords({ ...edit, template_name: "Snow removal (standard)", source_kind: "starter", can_update: false }, "Customer 1");
    assert.equal(starter.updateLabel, "Save as your own template");
    assert.match(starter.updateLine, /Snow removal \(standard\) \(your copy\)/);
    assert.match(templateUpdatedLine({ on: "2026-11-18T15:00:00Z", template_name: "RII Snow Removal (standard)" }), /was updated on 18 Nov/);
  });

  test("a sent proposal shows no What's wrong fixes (N-PROPOSAL-SENT-SHOWS-WHATS-WRONG, found clicking on :5173)", () => {
    const review = read("../src/components/proposalFlow/ProposalReview.tsx");
    assert.match(review, /\{check && !check\.ready && check\.status === "draft" && \(\s*<div data-tour="proposal-review-wrong"/);
  });

  test("Save draft waits for the check (found clicking: pressed early it skipped the choice)", () => {
    const review = read("../src/components/proposalFlow/ProposalReview.tsx");
    assert.match(review, /data-review-save disabled=\{!check \|\| !!busy\}/);
    assert.match(review, /function guarded\(action: "save" \| "send"\) \{\s*if \(!check\) return;/);
  });

  test("Update information: what is ticked to begin with, and the save words", () => {
    const plan = {
      changes: [
        { id: "price:a", kind: "price", text: "Snow plowing (4 locations)", default: true },
        { id: "price:hand", kind: "price", text: "Sidewalk clearing at 120 Example Ave", default: false },
      ],
      location_changes: [{ id: "loc-add:x", kind: "location_add", text: "New on the customer", default: false }],
      untouched: [], totals_before: { per_storm: 1, once_a_season: 0 }, totals_after: { per_storm: 2, once_a_season: 0 }, current: false,
    };
    assert.deepEqual(refreshDefaults(plan), ["price:a"], "a hand-set price and a location change start unticked");
    assert.deepEqual(toggleChange(["price:a"], "loc-add:x"), ["price:a", "loc-add:x"]);
    assert.deepEqual(toggleChange(["price:a"], "price:a"), []);
    assert.equal(refreshSaveLabel(1), "Save as a new proposal (1 change)");
    assert.equal(NOTHING_TO_UPDATE, "Everything on this proposal is current.");
  });

  test("the screens ask these rules: the list row, the flow, the picker", () => {
    const list = read("../src/pages/oliver/OliverQuotesProposalsPage.tsx");
    assert.match(list, /data-refresh-proposal=\{r\.id\}/);
    assert.match(list, /r\.kind === "proposal" && r\.status !== "draft"/);
    const flow = read("../src/components/proposalFlow/ProposalFlow.tsx");
    assert.match(flow, /fromReview: true/);
    assert.match(flow, /onOpenProposal=/);
    const dialogs = read("../src/components/proposalFlow/ReviewDialogs.tsx");
    for (const name of ["CustomerPicker", "LocationsDialog", "SaveAsTemplateDialog", "SaveChoiceDialog", "UpdateInformation"]) {
      assert.match(dialogs, new RegExp(`export function ${name}`));
    }
    // The browser saves the PDF; nothing opens it in a new window.
    const review = read("../src/components/proposalFlow/ProposalReview.tsx");
    assert.match(review, /api\.download\(`\/proposals\/\$\{proposalId\}\/pdf`/);
  });
});

test("UI words: plain American English, no em dashes, never 'tenant'", () => {
  for (const f of ["../src/lib/proposalFlow/mapsModel.ts", "../src/lib/proposalFlow/reviewModel.ts", "../src/components/proposalFlow/MapsStep.tsx", "../src/components/proposalFlow/ReviewDialogs.tsx"]) {
    const src = read(f);
    const strings = [...src.matchAll(/"([^"\n]{12,})"|`([^`\n]{12,})`|>([^<>{}\n]{12,})</g)].map((m) => m[1] || m[2] || m[3]);
    for (const s of strings) {
      assert.ok(!s.includes("—"), `${f}: no em dash in "${s}"`);
      assert.ok(!/\btenant\b/i.test(s), `${f}: never "tenant" in "${s}"`);
    }
  }
});
