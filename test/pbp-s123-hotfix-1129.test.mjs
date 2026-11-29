// Page-by-page pre-walk, stages 1-3 (29 Nov 2026), the production hotfix half (Portal): numbers that disagreed and a
// control that opened the wrong page. The rest of stages 1-3 rides the release (test/pbp-s123-fixes-1129.test.mjs).
//   D-PBP-S2-HOME-UI              the Dashboard's Do today counts service requests with the count, not the preview list
//   D-PBP-S1-INSIGHTS-INTEL-UI    Intelligence's forecast says it looks ahead; Overview and Trends say they look back
//   D-PBP-S3-BANK-UI              a connected bank is never called "not connected" (Dashboard) or "not switched on" (Bank page)
//   D-PBP-S1-SERVREQ-IDA          "where do i see new service requests" on Service Requests: you're on it, not the Dashboard
// Run: node --import ./scripts/test-ts-loader.mjs --test test/pbp-s123-hotfix-1129.test.mjs
//
// MUTATION CHECKS (run by hand when this was written, each went red):
//   - OliverDashboardPage openRequests back to ops?.open_requests?.length first   -> "Do today counts with the count"
//   - modelMove forecast words back to "(52% in 3 months)"                         -> "a forecast says it looks ahead"
//   - StellaGlanceCards without the leftOut sentence                               -> "connected accounts are never 'not connected'"
//   - the whereis on-this-page rule removed from routeBubble                       -> "you're on it"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { routeBubble, namesPage } from "../src/lib/askArgusBubble.ts";
import { PLAID_SENTENCES } from "../src/lib/plaidConnectError.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const INDEX = JSON.parse(read("src/help/helpIndex.json"));
const deps = () => ({ matchIntent: () => ({ intent: null, score: 0 }), searchSteps: () => [], help: { index: INDEX, features: null, flowNames: [] } });

test("D-PBP-S2-HOME-UI: Do today counts with the count (13), never the preview list's length (5)", () => {
  const src = read("src/pages/oliver/OliverDashboardPage.tsx");
  assert.match(src, /openRequests: today\?\.open_requests \?\? ops\?\.open_requests\?\.length \?\? 0,/);
  assert.doesNotMatch(src, /openRequests: ops\?\.open_requests\?\.length \?\? today/);
});

test("D-PBP-S1-INSIGHTS-INTEL-UI: a forecast says it looks ahead; the look-back pages say they look back", () => {
  const bi = read("src/analytics/insightsBI.ts");
  assert.match(bi, /heading the right way \(forecast \$\{size\} better over the next 3 months\)/);
  assert.match(bi, /heading the wrong way \(forecast \$\{size\} worse over the next 3 months\)/);
  assert.match(bi, /forecast: "over the next 3 months"/);
  assert.doesNotMatch(bi, /\(\$\{size\} in 3 months\)/);
  const ui = read("src/components/insights/InsightsBI.tsx");
  assert.match(ui, /Where your numbers are heading over the next 3 months, read from your last 12 months \(Overview and Trends look back\)/);
  assert.match(ui, /\(looking back; Intelligence forecasts ahead\)/);
});

test("D-PBP-S3-BANK-UI: connected accounts are never 'not connected' or 'not switched on'", () => {
  const glance = read("src/pages/stella/StellaGlanceCards.tsx");
  assert.match(glance, /account\$\{cash\.leftOut === 1 \? " is" : "s are"\} connected, and none is counted as cash/);
  assert.match(glance, /: "No business bank account is connected\."/);
  assert.match(glance, /See your bank and card accounts →/);
  const bank = read("src/pages/stella/StellaBankPage.tsx");
  assert.match(bank, /items\.length > 0 \? PLAID_SENTENCES\.notSwitchedOnHasAccounts : PLAID_SENTENCES\.notSwitchedOn/);
  assert.match(PLAID_SENTENCES.notSwitchedOnHasAccounts, /^Your accounts below are connected\./);
  assert.doesNotMatch(PLAID_SENTENCES.notSwitchedOnHasAccounts, /plaid|sandbox/i);
});

test("D-PBP-S1-SERVREQ-IDA: asked on Service Requests, 'where do i see new service requests' is: you're on it", () => {
  const r = routeBubble("where do i see new service requests", "/app/services/oliver_service_requests", deps());
  assert.equal(r.kind, "answer");
  assert.match(r.message.text, /^You're on it: Service Requests/);
  assert.equal(r.message.pages?.[0]?.route, "/app/services/oliver_service_requests");
  // On another page the question is answered as before (never "you're on it").
  const elsewhere = routeBubble("where do i see new service requests", "/app/services/oliver_dashboard", deps());
  assert.ok(!(elsewhere.kind === "answer" && /^You're on it/.test(elsewhere.message.text)));
  assert.equal(namesPage("where do i see new service requests", "Service Requests"), true);
  assert.equal(namesPage("where is my invoice", "Invoices"), false, "one word is not a page name");
});
