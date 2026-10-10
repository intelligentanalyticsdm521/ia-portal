// HESTIA: what a value reads as on a record, a list and a file.
// Found clicking 10 Oct 2026: a donation's Gift kind read "in_kind" (the stored
// code) and an in-kind gift said "Deductible $300" - for property the donor
// determines the value, and the organisation states no deductible figure.
import { test } from "node:test";
import assert from "node:assert/strict";

const { humanizeValue, lookupCell, statesNoDeductible } = await import("../src/pages/forge/forgeValues.ts");

test("a stored code reads as words; a word someone typed is left exactly as typed", () => {
  assert.equal(humanizeValue("in_kind"), "In kind");
  assert.equal(humanizeValue("ach"), "ACH");
  assert.equal(humanizeValue("Rent assistance"), "Rent assistance");
  assert.equal(humanizeValue("Pending Approval"), "Pending Approval");
  assert.equal(lookupCell("in_kind"), "In kind");
  assert.equal(lookupCell(""), "—");
  assert.equal(lookupCell(null), "—");
});

test("an in-kind gift states no deductible figure; any other gift shows its amount", () => {
  assert.equal(statesNoDeductible({ gift_kind: "in_kind", deductible_amount: 300 }), true);
  assert.equal(statesNoDeductible({ gift_kind: "cash", deductible_amount: 25 }), false);
  assert.equal(statesNoDeductible({ gift_kind: null, deductible_amount: 5 }), false);
});

test("the list, the record and the CSV all honour a field's blankWhen", async () => {
  const fs = await import("node:fs");
  const cfg = fs.readFileSync(new URL("../src/pages/forge/forgeConfig.ts", import.meta.url), "utf8");
  const page = fs.readFileSync(new URL("../src/pages/forge/ForgeEntityPage.tsx", import.meta.url), "utf8");
  assert.match(cfg, /f\('deductible_amount', 'Deductible', 'money', \{[^}]*blankWhen: statesNoDeductible/);
  assert.match(cfg, /if \(field\.blankWhen\?\.\(row\)\) return '—';/, "cellValue (list and record) honours it");
  assert.match(page, /f\.blankWhen\?\.\(row\) \? '—'/, "the CSV export honours it");
});
