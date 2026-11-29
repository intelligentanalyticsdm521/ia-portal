// test/open-findings-1129-hotfix.test.mjs - production defects found 29 Nov 2026:
// D-INVOICE-NATIVE-CONFIRM (Invoices send / void / refund / write-off used the browser's confirm()),
// D-OLIVER-DASH-TREND-SCORE-NOT-YET (the Dashboard read LUMEN's empty prior-scores beside Home's and Insights' 66),
// D-PAY-ESTIMATE-RECORD-PHONE-SIDEWAYS (Record who was paid scrolled sideways at 390).
// MUTATION-TESTED: restoring a confirm(), the prior-scores read, or the phone branch each turns a test red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { oliverTrendScore, demoBusinessPulse } from "../src/analytics/healthSummary.ts";
import { demoOliverMetrics } from "../src/analytics/oliverDashboards.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

test("Invoices: no browser confirm(); each question is the shared ConfirmDialog and the action runs only from onConfirm", () => {
  const src = read("../src/pages/oliver/OliverInvoicesPage.tsx");
  assert.doesNotMatch(src, /\bconfirm\(/);
  for (const [title, label, run] of [
    ['"Void this invoice?"', "Yes, void it", "runVoid"],
    ["`Refund ${fmtMoney(inv!.amount_paid)}?`", "Yes, refund it", "runFullRefund"],
    ['"Mark this invoice uncollectible?"', "Yes, write it off", "runUncollectible"],
  ]) {
    const at = src.indexOf(`title: ${title}`);
    assert.ok(at > 0, title);
    const ask = src.slice(at, at + 400);
    assert.ok(ask.includes(`confirmLabel: "${label}"`), label);
    assert.ok(ask.includes(`onConfirm: () => void ${run}()`), run);
    assert.doesNotMatch(ask, /cancelLabel/, "the no button stays Not now");
  }
  assert.match(src, /title: `Send \$\{draftIds\.length\} draft invoice/);
  assert.equal((src.match(/<ConfirmDialog /g) || []).length, 2, "one for the list, one for the open invoice (lifted over the drawer)");
  assert.match(src, /z=\{60\}/);
  // the runners are reached only from their onConfirm (one definition, one call), never from a button
  for (const run of ["runVoid", "runFullRefund", "runUncollectible", "runBulkSendDrafts"]) assert.equal((src.match(new RegExp(run + "[(]", "g")) || []).length, 2, run);
});

test("Dashboard Trend score is the roll-up Home and Insights show", () => {
  const payload = demoOliverMetrics("summit");
  const n = oliverTrendScore(payload);
  assert.equal(typeof n, "number");
  assert.equal(n, demoBusinessPulse("other", { oliverPayload: payload }).components.oliver);
  assert.equal(oliverTrendScore(null), null);
  const page = read("../src/pages/oliver/OliverDashboardPage.tsx");
  assert.match(page, /oliverTrendScore\(trendPayload\)/);
  assert.ok(!page.includes("ia-insights/prior-scores"));
});

test("Record who was paid: a card per person on a phone, the table above it", () => {
  const src = read("../src/pages/oliver/OliverPayEstimatePage.tsx");
  const modal = src.slice(src.indexOf("function RecordPaidModal"), src.indexOf("function SettingsModal"));
  assert.match(modal, /const \{ isPhone \} = useBreakpoint\(\)/);
  assert.match(modal, /isPhone \? \(/);
  assert.match(modal, /data-record-cards/);
  assert.match(modal, /minWidth: 760/);
  for (const f of ["What you paid", "Day you paid", "How you paid"]) assert.equal((modal.match(new RegExp(f, "g")) || []).length, 2, f);
});
