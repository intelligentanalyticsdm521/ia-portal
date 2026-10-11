// HESTIA Phase 3, stream R — the record modal's repairs (2026-10-10).
//
//   event date     notes carried over from the old volunteer system keep the
//                  date of the event in custom_json; the modal showed neither
//   the split      the editor that puts a gift into funds was deleted in
//                  2773087 and is back as the gift's Funds tab; Save is
//                  allowed only when this arithmetic says the split is whole
//
// MUTATION-TESTED:
//   · noteEventDate accepting any string          -> "a legacy volunteer note gives back its event date, and nothing else does"
//   · summarizeSplit ignoring a fund listed twice -> "a split saves only when it adds up, once per fund, every line above zero"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { noteEventDate } from "../src/pages/forge/forgeNotes.ts";
import { nextUnusedFund, summarizeSplit, toDesignationPayload } from "../src/pages/forge/forgeDesignations.ts";

test("a legacy volunteer note gives back its event date, and nothing else does", () => {
  const legacy = { custom_json: JSON.stringify({ campaign_title: "Spring 5K", volunteer_shift: "Morning", date_of_event: "2023-04-15" }) };
  assert.equal(noteEventDate(legacy), "2023-04-15");
  for (const n of [{}, { custom_json: null }, { custom_json: "" }, { custom_json: "not json" },
    { custom_json: JSON.stringify({ date_of_event: null }) }, { custom_json: JSON.stringify({ date_of_event: "April 15" }) },
    { custom_json: JSON.stringify({ date_of_event: "2023-02-30" }) }, { custom_json: "null" }]) {
    assert.equal(noteEventDate(n), null, JSON.stringify(n));
  }
});

test("a split saves only when it adds up, once per fund, every line above zero", () => {
  const ok = summarizeSplit([{ fund_id: 1, amount: "700" }, { fund_id: 2, amount: 500 }], 1200);
  assert.equal(ok.reconciles, true);
  assert.equal(ok.message, "Designated $1,200.00 of $1,200.00 — balanced.");

  const short = summarizeSplit([{ fund_id: 1, amount: "700.10" }], "1200");
  assert.equal(short.reconciles, false);
  assert.equal(short.difference, 499.9);
  assert.equal(short.message, "Designated $700.10 of $1,200.00 — $499.90 still to place.");

  assert.match(summarizeSplit([{ fund_id: 1, amount: 1300 }], 1200).message, /over by \$100\.00\.$/);
  assert.equal(summarizeSplit([], 50).reconciles, false);
  assert.equal(summarizeSplit([], 50).message, "This gift is not in any fund yet. Add a fund to place it.");
  const twice = summarizeSplit([{ fund_id: 1, amount: 600 }, { fund_id: 1, amount: 600 }], 1200);
  assert.equal(twice.reconciles, false);
  assert.match(twice.message, /same fund is listed twice/);
  const zero = summarizeSplit([{ fund_id: 1, amount: 1200 }, { fund_id: 2, amount: 0 }], 1200);
  assert.equal(zero.reconciles, false);
  assert.match(zero.message, /every line needs an amount above zero/);
  // Float dust does not block a real balance: 0.1 + 0.2 is 0.30.
  assert.equal(summarizeSplit([{ fund_id: 1, amount: 0.1 }, { fund_id: 2, amount: 0.2 }], 0.3).reconciles, true);
});

test("the next fund offered is one not already on the split; the payload is numbers", () => {
  const funds = [{ fund_id: "1", name: "General" }, { fund_id: "2", name: "Wellness" }];
  assert.equal(nextUnusedFund(funds, [{ fund_id: 1, amount: 5 }])?.name, "Wellness");
  assert.equal(nextUnusedFund(funds, [{ fund_id: 1, amount: 5 }, { fund_id: 2, amount: 5 }]), null);
  assert.deepEqual(toDesignationPayload([{ fund_id: "2", amount: "12.50" }]), [{ fund_id: 2, amount: 12.5 }]);
});


test("a gift's Funds tab offers nothing to press to someone who can only look", async () => {
  /* Fixer, 2026-10-10: board and read-only members were offered Add fund,
     Remove and Save on a gift's Funds tab (the API refused them). Wiring, read
     from source: these React files cannot load in this runner. */
  const { readFileSync } = await import("node:fs");
  const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
  const modal = read("src/pages/forge/ForgeRecordModal.tsx");
  assert.match(modal, /<ForgeDesignationsTab[\s\S]{0,400}canWrite=\{canWrite\}[\s\S]{0,40}\/>/, "the record tells the tab");
  assert.match(modal, /const canWrite = writeAllowed\(access\);/);
  const tab = read("src/pages/forge/ForgeDesignationsTab.tsx");
  assert.match(tab, /\{canWrite && unused && \(\s*<Button[\s\S]{0,200}?Add fund/);
  assert.match(tab, /\{canWrite && \(\s*<Button variant="primary" onClick=\{save\}/);
  assert.match(tab, /\{canWrite && \(\s*<Button variant="danger"[\s\S]{0,140}Remove/);
  assert.match(tab, /disabled=\{!canWrite\}/);
  assert.match(tab, /readOnly=\{!canWrite\}/);
});

test("the record's header buttons appear only once it has loaded, so Archive never lands where Edit was", () => {
  const modal = readFileSync(path.join(process.cwd(), "src/pages/forge/ForgeRecordModal.tsx"), "utf8");
  assert.match(modal, /headerActions=\{canWrite && row \? \(/);
  assert.doesNotMatch(modal, /\(!row \|\| !canEditRow \|\| canEditRow\(row\)\)/, "Edit is not offered before the record is there");
});

test("a tab whose feature was switched off since the page loaded is left out; the record still loads (11 Oct)", async () => {
  const { relatedTabSwitchedOff, visibleRelated } = await import("../src/pages/forge/forgeRelated.ts");
  const { ForgeApiError } = await import("../src/lib/forgeApi.ts");
  assert.equal(relatedTabSwitchedOff(new ForgeApiError(409, "feature_off", { code: "feature_off", userMessage: "Payments on assistance are turned off ..." })), true);
  for (const err of [new ForgeApiError(500, "boom"), new ForgeApiError(403, "not_permitted", { code: "not_permitted" }),
    new ForgeApiError(409, "feature_off"), new Error("feature_off"), null]) {
    assert.equal(relatedTabSwitchedOff(err), false, String(err?.message ?? err));
  }
  const defs = [{ entity: "services" }, { entity: "assistance_payments" }, { entity: "outcomes" }];
  assert.deepEqual(visibleRelated(defs, new Set(["assistance_payments"])).map((d) => d.entity), ["services", "outcomes"]);
  assert.deepEqual(visibleRelated(defs, new Set()), defs);
  /* The modal asks each tab separately and draws the tabs from what is left. */
  const src = readFileSync(path.resolve("src/pages/forge/ForgeRecordModal.tsx"), "utf8");
  assert.match(src, /\.catch\(\(err\) => \{\s*if \(relatedTabSwitchedOff\(err\)\) return \{ data: \[\] as Row\[\], off: true \};\s*throw err;/);
  assert.match(src, /\.\.\.shownRelated\.map\(\(d\) => \(\{ key: d\.entity/);
  assert.match(src, /\{shownRelated\.map\(\(def\) => \{/);
});
