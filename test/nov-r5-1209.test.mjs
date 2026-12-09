// Codex rel-nov r4 -> nov r5 (9 Dec 2026). Each test goes red when its fix is taken out.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mapHasMeasurements, mapPill, locationsWithoutMap } from "../src/lib/proposalFlow/mapsModel.ts";
import { deliveryNote, zeroCaption } from "../src/lib/campaignWindow.ts";
import { fileListSummary, qboFileSteps } from "../src/pages/stella/accounting/moveQboWords.ts";

const rd = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("n5-1. a saved map with nothing measured is not 'saved', and Fill asks to run it", () => {
  const empty = { has_map: true, reviewed: true, label: "Map saved 19 Nov", measure_id: "m", paved_lot: 0, walks: 0 };
  const full = { ...empty, paved_lot: 109997, walks: 32334 };
  const oneKind = { ...empty, paved_lot: 0, walks: 500 };
  assert.equal(mapHasMeasurements(empty), false);
  assert.equal(mapHasMeasurements(full), true);
  assert.equal(mapHasMeasurements(oneKind), true);
  assert.equal(mapHasMeasurements({ has_map: true, label: "x" }), true, "an older server that sends no numbers is trusted");
  assert.equal(mapHasMeasurements(undefined), false);
  assert.equal(mapPill(full).state, "saved");
  const p = mapPill(empty);
  assert.equal(p.state, "none");
  assert.equal(p.tone, "warn");
  assert.match(p.label, /Map saved 19 Nov, but nothing is measured on it/);
  const locs = [{ location_id: "A", name: "Capitol", map: full }, { location_id: "B", name: "Science Center", map: empty }];
  assert.deepEqual(locationsWithoutMap(locs, ["a", "b"]).map((l) => l.name), ["Science Center"]);
});

test("n5-2. Document Studio links to Create a proposal, which opens its flow directly", () => {
  const s = rd("src/builder/proposal/ProposalStudio.tsx");
  assert.match(s, /export const CREATE_PROPOSAL_ROUTE = "\/app\/services\/oliver_quotes\?new=proposal"/);
  assert.match(s, /<Link to=\{CREATE_PROPOSAL_ROUTE\} data-create-proposal-link="1"/);
  assert.match(rd("src/pages/oliver/OliverQuotesProposalsPage.tsx"), /useQuickAddParam\(\["quote", "proposal"\], \(what\) => setCreateOpen\(what === "proposal" \? "proposal" : "quote"\)\)/, "?new=proposal opens the flow");
});

test("n5-3. the zeros give one message, not two that disagree", () => {
  const t = { people: 10, sent: 10, delivered: 0, bounced: 0, opened: 0, clicked: 0, unsubscribed: 0, tracked: 10, open_rate: 0, click_rate: 0 };
  const note = deliveryNote(t);
  assert.match(note, /a 0 cannot tell unread from not delivered/);
  assert.doesNotMatch(note, /right with or without/, "no claim that the counts are right without a report");
  assert.match(zeroCaption(t, 0), /cannot tell unread from not delivered/);
});

test("n5-4. the file list is one summary line over an expandable list", () => {
  const steps = qboFileSteps("2026-12-01", "full");
  assert.equal(fileListSummary(steps, new Set()), "7 needed · 2 if you use them");
  assert.equal(fileListSummary(steps, new Set(["accounts", "ten99"])), "7 needed · 2 if you use them · 1 of 7 dropped");
  assert.equal(fileListSummary(qboFileSteps("2026-12-01", "oliver"), new Set()), "3 needed");
  const s = rd("src/pages/stella/accounting/MoveFromQuickBooks.tsx");
  assert.match(s, /<details data-file-list[\s\S]*?data-file-list-summary[\s\S]*?\(show the list\)<\/summary>[\s\S]*?groupFileSteps\(steps\)\.map/);
});
