// Payroll r15 (9 Dec 2026, Codex r14): why this provider is picked, a compact two-column More totals, and Enter last year's totals on the Payroll card.
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { payrollDashboardLinks, firstMissingTotals } from "../src/lib/stellaPayroll.ts";
const rd = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
test("r15-1: the pick says why, from the data, and no pick shows no reason", () => {
  const S = rd("src/pages/stella/payroll/PayrollSwitchPage.tsx");
  assert.ok(S.includes("data.provider && data.provider_why") && S.includes("data-switch-provider-why"));
  assert.ok(rd("src/lib/stellaPayrollPlans.ts").includes("provider_why?: string | null"));
});
test("r15-2: More totals is a compact two-column grid, label and box on one line", () => {
  const E = rd("src/pages/stella/payroll/EarlierPayEditor.tsx");
  assert.ok(E.includes('gridTemplateColumns: "repeat(2,minmax(0,1fr))"') && E.includes("data-opening-two-col"));
  assert.ok(E.includes('gridTemplateColumns: "minmax(0,1fr) 92px"'));
});
test("r15-3: Enter last year's totals is on the Payroll card (Authority) and opens the first person missing totals", () => {
  const auth = payrollDashboardLinks({ addon: { status: "on" }, setup: { all_done: true }, plan: { key: "authority" } });
  assert.match(auth.find((l) => l.label === "Enter last year's totals").to, /step=switch&pane=found&totals=first/);
  assert.ok(!payrollDashboardLinks({ addon: { status: "on" }, setup: { all_done: true }, plan: { key: "growth" } }).some((l) => l.label === "Enter last year's totals"));
  const people = [{ worker_id: "a", totals_lines: [{}] }, { worker_id: null, totals_lines: [] }, { worker_id: "c", totals_lines: [] }, { worker_id: "d" }];
  assert.equal(firstMissingTotals(people).worker_id, "c");
  assert.equal(firstMissingTotals([{ worker_id: "a", totals_lines: [{}] }]), null);
  const S = rd("src/pages/stella/payroll/PayrollSwitchPage.tsx");
  assert.ok(S.includes('params.get("totals") === "first"') && S.includes("firstMissingTotals(data.found.people)") && S.includes("setTotalsFor({ id: p.worker_id"));
});
test("r15-4: with nobody missing totals, the page says so instead of doing nothing", () => {
  assert.ok(rd("src/pages/stella/payroll/PayrollSwitchPage.tsx").includes("Everyone matched to People already has totals."));
});
test("r15-5: each More totals box is one line; its explanation is a hover title (and screen-reader text), not tall on-screen text", () => {
  const E = rd("src/pages/stella/payroll/EarlierPayEditor.tsx");
  assert.ok(E.includes("const SR_ONLY") && E.includes("<span style={SR_ONLY} data-opening-term={k}>") && E.includes("title={[OPENING_TERMS[k], help].filter(Boolean).join(\" \")"));
});
