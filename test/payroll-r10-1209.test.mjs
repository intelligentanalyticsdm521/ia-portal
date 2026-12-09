// Codex payroll r9 -> r10 (9 Dec 2026): bring-in-old-payroll layout 3 (tabs everywhere), effort 3 (name the folded boxes), saved-year-total label.
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { ALSO_ASKS, QUARTER_FIELDS } from "../src/pages/stella/payroll/EarlierPayEditor.tsx";
import { OPENING_GROUPS } from "../src/lib/stellaPayroll.ts";
const ED = readFileSync(new URL("../src/pages/stella/payroll/EarlierPayEditor.tsx", import.meta.url), "utf8");

test("r10-1: Q1 / Q2 / Q3 / Q4 / All year tabs on every screen, four labelled boxes in one column with the running Year total beside", () => {
  assert.ok(!ED.includes("useNarrow") && !ED.includes("<table"), "no desktop 4x4 table and no phone-only switch");
  assert.match(ED, /data-quarter-tabs/); assert.ok(ED.includes('["all", "All year"]'));
  assert.deepEqual(QUARTER_FIELDS.map((f) => f[1]), ["Gross pay", "Federal tax withheld", "Social Security", "Medicare"]);
  assert.ok(ED.includes("data-year-total={f}") && ED.includes("Year total so far"));
  assert.ok(ED.includes('gridTemplateColumns: "minmax(0,1fr) 120px minmax(0,0.9fr)"'));
});
test("r10-2: the fold names the boxes it holds on its summary line, and stays collapsible", () => {
  assert.match(ED, /<details data-more-totals( open=\{wide \|\| undefined\})?>/); assert.ok(ED.includes("data-also-asks>{ALSO_ASKS}"));
  assert.match(ALSO_ASKS, /^Also asks for: Iowa tax withheld/);
  for (const w of ["FUTA", "W-2 box 1", "box 16", "401(k)", "FUTA-exempt"]) assert.ok(ALSO_ASKS.includes(w), w);
  // every folded box is named: the line covers each of the nine non-quarter fields
  assert.equal(OPENING_GROUPS.flatMap((g) => g.fields).length - QUARTER_FIELDS.length, 9);
});
test("r10-3: quarters are not stored, so a reopened form lands on All year with 'Saved year total' and says so", () => {
  assert.ok(ED.includes('const tab = qtab ?? (hasSaved ? "all" : "q1");'));
  assert.ok(ED.includes("data-saved-year-total>Saved year total:"));
  assert.ok(ED.includes("Quarters aren't kept; the year total is what payroll uses."));
});
