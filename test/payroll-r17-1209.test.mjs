// Payroll r17 (9 Dec 2026, Codex r16: 6 clicks vs par 5, long page): top-level menu row, More totals names visible, summary + next action first, tax history and found totals collapsed.
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { payrollBringInTopShown } from "../src/hooks/useStellaPayroll.ts";
const rd = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
test("r17-1: Bring in your old payroll is a top-level menu row until it is saved, then lives in the Payroll group", () => {
  const auth = { addon: { status: "on", switch_saved: false }, plan: { key: "authority" } };
  assert.equal(payrollBringInTopShown(auth), true);
  assert.equal(payrollBringInTopShown({ addon: { status: "on", switch_saved: true }, plan: { key: "authority" } }), false);
  assert.equal(payrollBringInTopShown({ addon: { status: "on" }, plan: { key: "growth" } }), false);
  const n = rd("src/components/SubNav.tsx");
  assert.ok(n.includes('id: "stella_bring_in_top"') && n.includes('bringInTop: "top"') && n.includes('bringInTop: "group"'));
  assert.ok(n.indexOf('id: "stella_bring_in_top"') < n.indexOf('label: "Payroll", icon: Wallet'), "top row is above the Payroll group");
  assert.ok(n.includes('(it.bringInTop === "top" ? bringInTopOn : !bringInTopOn)'));
});
test("r17-2: the totals sheet shows More totals open (field names visible) when it has the room", () => {
  assert.ok(rd("src/pages/stella/payroll/EarlierPayEditor.tsx").includes("<details data-more-totals open={wide || undefined}>"));
});
test("r17-3: the page opens with the summary line and next Enter totals; found totals and tax history are collapsed below", () => {
  const S = rd("src/pages/stella/payroll/PayrollSwitchPage.tsx");
  assert.ok(S.includes("data-switch-summary-line") && S.includes("data-switch-next-totals"));
  assert.ok(S.indexOf("data-switch-summary") < S.indexOf('data-tour="payroll-switch-drop"') && S.indexOf("data-switch-summary") < S.indexOf("data-switch-found-fold"));
  assert.ok(S.includes("<details style={card} data-tour=\"payroll-switch-found\"") && S.includes("<details style={card} data-tour=\"payroll-switch-tax-history\""));
});
