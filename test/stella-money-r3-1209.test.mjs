// Codex money-loop r3 (9 Dec 2026): enter-a-bill, categorize-bank-lines, see-profit, close-the-month.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { searchAccounts } from "../src/pages/stella/coaSearch.ts";
import { monthEndStartStep } from "../src/pages/stella/accounting/monthEndWords.ts";
const rd = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("m3-1. the category picker narrows as you type (veh -> Vehicle & Fuel) and says so", () => {
  const a = [{ coa_account_id: "1", code: "6050", name: "Vehicle & Fuel", type: "expense" }, { coa_account_id: "2", code: "5100", name: "Materials & Supplies", type: "expense" }];
  assert.deepEqual(searchAccounts(a, "veh", "expense").matches.map((x) => x.name), ["Vehicle & Fuel"]);
  const s = rd("src/pages/stella/CoaPicker.tsx");
  assert.match(s, /data-coa-hint/); assert.match(s, /Type to narrow the list \(try veh, fuel, rent\)/);
});
test("m3-2. Bills: the new bill is marked Just added, tinted, and look-alikes show when they were added", () => {
  const s = rd("src/pages/stella/StellaBillsPage.tsx");
  assert.match(s, /data-bill-just-added/); assert.match(s, /Just added/);
  assert.ok(s.includes("rowClassName={(r) => (isJustAdded(r.bill_id, justAdded)"));
  assert.match(s, /data-bill-added/); assert.match(s, /return `Added \$\{/);
  assert.match(s, /onSaved\(`Bill recorded[^`]*`, r\.bill_id\)/);
});
test("m3-3. the Ledger dashboard has Profit & Loss and Bills links above the glance cards", () => {
  const q = rd("src/components/stella/StellaDashboardQuickLinks.tsx");
  assert.match(q, /stella_ledger_reports\?report=stella_net_profit/); assert.match(q, /stella_bills/);
  const p = rd("src/pages/stella/StellaDashboardPage.tsx");
  assert.ok(p.indexOf("<StellaDashboardQuickLinks") > 0 && p.indexOf("<StellaDashboardQuickLinks") < p.indexOf("<StellaGlanceCards"));
});
test("m3-4. the open report is the main view; the report picker folds on a narrow screen", () => {
  const s = rd("src/components/insights/InsightsBI.tsx");
  assert.match(s, /data-bi-report-picker/); assert.match(s, /Change report \(\$\{?\{?reportName\(report\)|Change report \(\{reportName\(report\)\}\)/);
});
test("m3-5. Month end opens on Close when the earlier steps are done", () => {
  assert.equal(monthEndStartStep(null, { unreviewed: 0, to_reconcile: 0 }), "close");
  assert.equal(monthEndStartStep(null, { unreviewed: 2, to_reconcile: 0 }), "review");
  assert.equal(monthEndStartStep(null, { unreviewed: 0, to_reconcile: 1 }), "review");
  assert.equal(monthEndStartStep(null, null), "review");
  assert.equal(monthEndStartStep("reconcile", { unreviewed: 0, to_reconcile: 0 }), "reconcile");
  assert.match(rd("src/pages/stella/accounting/MonthEndPage.tsx"), /monthEndStartStep\(params\.get\("step"\), data\)/);
});
test("m3-6. an Inbox row STELLA only thinks matches opens the line instead of matching on its own", () => {
  const s = rd("src/pages/stella/StellaLedgerInboxPage.tsx");
  assert.match(s, /match_hint\?\.sure === false\) \{ setDetail\(r\); return; \}/);
  assert.match(s, /Review the match/);
});
test("m3-7. How To and Tour carry the new words", () => {
  assert.match(rd("src/help/howto/stella-basics.ts"), /Just added/);
  assert.match(rd("src/help/howto/stella-basics.ts"), /press Bills at the top of the Ledger & Reporting Dashboard/);
  assert.match(rd("src/help/howto/bank-inbox.ts"), /it wins over any learned guess/);
  assert.match(rd("src/help/howto/reports-close-month.ts"), /opens straight on 3 Close/);
  assert.match(rd("src/help/howto/reports-close-month.ts"), /Change report/);
  assert.match(rd("src/journeys/content/stellaPages.ts"), /stella-dashboard-quick-links/);
});

test("m3-8. the Month end heading lands without a pinned step, so it opens on Close when the earlier steps are done", () => {
  const nav = readFileSync(new URL("../src/components/SubNav.tsx", import.meta.url), "utf8");
  assert.match(nav, /landingRoute: "\/app\/services\/stella_ledger_accounting\?view=month_end",/);
  assert.ok(!nav.includes('landingRoute: "/app/services/stella_ledger_accounting?view=month_end&step=review"'));
});

test("m3-9. the new bill is found in the list whatever the letter case of its id (found on the click walk: the pill never showed)", async () => {
  const { isJustAdded } = await import("../src/pages/stella/StellaBillsPage.tsx");
  assert.equal(isJustAdded("ABC-123", "abc-123"), true);
  assert.equal(isJustAdded("ABC-123", "abc-124"), false);
  assert.equal(isJustAdded("ABC-123", null), false);
});
