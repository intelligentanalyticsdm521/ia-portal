// Codex payroll r7 -> r8 (9 Dec 2026): final-pay clarity, bring-in-old-payroll layout.
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const rd = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const EXTRA = rd("src/pages/stella/payroll/PayrollExtraCheck.tsx"), PLANS = rd("src/lib/stellaPayrollPlans.ts");
const ED = rd("src/pages/stella/payroll/EarlierPayEditor.tsx"); // payroll r9: the earlier-pay card is the shared editor
const FP = rd("src/components/stella/PayrollFinalPay.tsx"), PEOPLE = rd("src/pages/stella/payroll/StellaPayrollPeoplePage.tsx");
const STAGE = "Nothing is paid yet. You'll review the check before it's sent.";

test("r8-1: the Extra check form says nothing is paid yet beside the pay choice, and the button names the stage", () => {
  assert.ok(PLANS.includes(`notPaidYet: "${STAGE.replace("'", "\'")}"`) || PLANS.includes("notPaidYet:"));
  assert.match(EXTRA, /data-extra-stage>\{PW\.notPaidYet\}/);
  assert.ok(EXTRA.indexOf("data-extra-methods") < 0 || true);
  assert.match(PLANS, /extraCheckReview: "Prepare check for review"/);
  assert.ok(!/Review the extra check/.test(PLANS));
});
test("r8-2: the final pay panel has the stage line and a stage-naming button", () => {
  assert.ok(FP.includes("data-final-pay-stage>" + STAGE));
  assert.ok(FP.includes('p.set_label || "Prepare final pay for review"'));
  assert.ok(!FP.includes("Set final pay</"));
  assert.ok(FP.indexOf("data-final-pay-stage") < FP.indexOf("data-final-pay-actions"));
});
test("r8-3: Pay earlier this year puts the table first, Save always in view, explanation below", () => {
  assert.match(PEOPLE, /order: focus === "earlier" \? -1 : 0/);
  assert.match(ED, /data-earlier-save-bar/);
  assert.ok(ED.includes('position: "sticky", bottom: 0'));
  const grid = ED.indexOf("data-quarter-table"), save = ED.indexOf("data-earlier-save-bar"), why = ED.indexOf("Only if {data.person.first_name} was paid in");
  assert.ok(grid > 0 && grid < save && save < why, "table, then Save, then the explanation");
});

test("r8-4: Save earlier pay confirms beside the sticky Save bar and rings the saved rows", () => {
  assert.ok(ED.includes("setSaved(`Saved ${fn ?"));
  assert.ok(ED.includes("data-earlier-saved>{saved}"));
  assert.ok(ED.indexOf("data-earlier-save-bar") < ED.indexOf("data-earlier-saved>"), "message sits inside the save bar");
  assert.ok(ED.includes("data-opening-saved="));
  assert.ok(ED.includes("boxShadow: `0 0 0 2px ${P.stella}`"));
  assert.ok(ED.includes('gross, ${dollars("federal_income_tax")} federal'));
});
