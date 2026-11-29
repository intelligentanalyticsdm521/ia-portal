// test/open-findings-1129.test.mjs - the five open findings of 29 Nov 2026 (fix/open-findings-1129).
// 1 D-LEAD-INBOX-COUNT-248-OF-250   2 D-PAY-ESTIMATE-SG-STEP2-CARD-COVERS-BOXES
// 3 D-OLIVER-DASH-TREND-SCORE-NOT-YET   4 D-PAY-ESTIMATE-RECORD-PHONE-SIDEWAYS   5 (Invoices ask, lives in invoice-ask-not-confirm)
// MUTATION-TESTED: see the commit message.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { oliverTrendScore, demoBusinessPulse } from "../src/analytics/healthSummary.ts";
import { demoOliverMetrics } from "../src/analytics/oliverDashboards.ts";
import { OLIVER_PAGES } from "../src/journeys/content/oliverPages.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

test("3: the Dashboard's Trend score is the roll-up Home and Insights show, not LUMEN's empty table", () => {
  const payload = demoOliverMetrics("summit");
  const n = oliverTrendScore(payload);
  assert.equal(typeof n, "number");
  assert.equal(n, demoBusinessPulse("anything-else", { oliverPayload: payload }).components.oliver, "Home's call with the same numbers gives the same score");
  assert.equal(oliverTrendScore(null), null, "no numbers, no score: 'not yet'");
  const page = read("../src/pages/oliver/OliverDashboardPage.tsx");
  assert.match(page, /oliverTrendScore\(trendPayload\)/);
  assert.ok(!page.includes("ia-insights/prior-scores"), "the chip no longer reads LUMEN's prior-scores");
});

test("2: Self Guided step 2 lights the whole row of hours boxes and the card keeps clear of it", () => {
  const steps = OLIVER_PAGES.oliver_pay_estimate.doIt;
  const step = steps.find((s) => s.title === "Hours on each job");
  assert.equal(step.targetSelector, '[data-tour="pay-estimate-hours"]');
  assert.equal(step.keepClear, '[data-tour="pay-estimate-hours"]');
  assert.match(read("../src/pages/oliver/OliverPayEstimatePage.tsx"), /<div style=\{rowf\} data-tour="pay-estimate-hours">/);
});

test("4: Record who was paid is a card per person on a phone, the table only above it", () => {
  const src = read("../src/pages/oliver/OliverPayEstimatePage.tsx");
  const modal = src.slice(src.indexOf("function RecordPaidModal"), src.indexOf("function SettingsModal"));
  assert.match(modal, /const \{ isPhone \} = useBreakpoint\(\)/);
  assert.match(modal, /isPhone \? \(/);
  assert.match(modal, /data-record-cards/);
  assert.match(modal, /gridTemplateColumns: "minmax\(0, 1fr\)"/);
  assert.match(modal, /minWidth: 760/, "the desktop table is unchanged");
  // every field the table has is on the card
  for (const f of ["What you paid", "Day you paid", "How you paid"]) assert.equal((modal.match(new RegExp(f, "g")) || []).length, 2, `${f}: table and card`);
});

test("1: the Lead Inbox line names the returning inquiries the list shows but the room count leaves out", () => {
  const view = read("../src/lib/leadInboxView.ts");
  assert.match(view, /plus \$\{back\} already in your contacts/);
  assert.match(read("../src/pages/spark/SparkLeadInboxPage.tsx"), /returning_listed: capacity\.returning_listed/);
});
