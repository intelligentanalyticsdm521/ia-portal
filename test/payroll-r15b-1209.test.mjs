// Payroll r15 follow-up (9 Dec 2026): Ask IDA's bubble never covers a Payroll card pill; the shell already clears the page's end.
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const rd = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
test("r15b-1: the Payroll card's pills wrap before the bubble's footprint", () => {
  const c = rd("src/components/stella/StellaPayrollDashboardCard.tsx");
  assert.ok(c.includes("export const ASK_BUBBLE_CLEAR = 160;") && c.includes("paddingRight: ASK_BUBBLE_CLEAR") && c.includes("data-ask-clear"));
});
test("r15b-2: the shell pads the page's end clear of the bubble (72px, more above a phone tab bar)", () => {
  const a = rd("src/components/AppShell.tsx");
  // D-ASK-IDA-FAB-OVER-ACTIONS (10 Dec 2026): the padding is the --iadm-main-pad variable (72px, less while the scroller ends above the bubble).
  assert.ok(a.includes('["--iadm-main-pad" as string]: isPhoneNav ? "calc(var(--iadm-tabbar-h) + 16px + 64px)" : "var(--iadm-main-pb, 72px)", paddingBottom: "var(--iadm-main-pad)"'));
});
test("r15b-3: at 1280px or wider the totals sheet widens and More totals is three columns", () => {
  const e = rd("src/pages/stella/payroll/EarlierPayEditor.tsx"), d = rd("src/pages/stella/payroll/EarlierPayDrawer.tsx");
  assert.ok(e.includes("export const WIDE_SHEET_MIN = 1280;") && e.includes("repeat(${wide ? 3 : 2},minmax(0,1fr))"));
  assert.ok(d.includes('wide ? "min(820px,100vw)" : "min(560px,100vw)"'));
});
