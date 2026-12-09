// Payroll r16 (9 Dec 2026, Codex r15 effort 4): "Your year so far" rows, each with Enter totals, sit on the Bring in your old payroll page itself.
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const S = readFileSync(new URL("../src/pages/stella/payroll/PayrollSwitchPage.tsx", import.meta.url), "utf8");
test("r16: the import page lists each person with Enter totals, before the See what IDA found step", () => {
  assert.ok(S.includes("data-switch-year-so-far") && S.includes("data-year-so-far-enter") && S.includes("data.year_so_far.people.map"));
  assert.ok(S.indexOf("data-switch-year-so-far") < S.indexOf('data-tour="payroll-switch-see-found"'), "rows come before the See what IDA found button");
  assert.ok(S.indexOf("data-tour=\"payroll-switch-drop\"") < S.indexOf("data-switch-year-so-far"), "the import options stay above");
  assert.ok(/data-year-so-far-row=\{p\.worker_id\}/.test(S) && S.includes("setTotalsFor({ id: p.worker_id, name: p.name })"));
});
