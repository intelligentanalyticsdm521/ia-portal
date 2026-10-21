// test/leadgen-one-time-leads.test.mjs — leads are hard-capped, never charged
// per search, and one-time ("extra") leads last 12 months (Brandon, 21 Oct 2026).
// The New B2B Lead Search page stops a search past what is left and offers
// "Upgrade to <next package> (<N> a month)" and "Buy one-time leads at $<price>
// each", both an OLIVER checkout; the consulting card adds 12-month leads.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  hasIncludedLeads, hasLeadsPackage, leadsBucketLines, splitRun, overCapSentence, upgradeLabel, oneTimeLabel, suggestedOneTime, dateWords,
} from "../src/lib/leadgenBilling.ts";

const RII = {
  package: "override", package_source: "override", included: 300, remaining: 300, base_included: 50, base_remaining: 50,
  refills_at: "2026-11-01T00:00:00.000Z", one_time_leads: 250, one_time_remaining: 250, one_time_used: 0,
  one_time_grants: [{ leads: 250, remaining: 250, reason: "One-time lead generation", expires_at: "2027-10-20T00:00:00.000Z", added_at: "2026-10-20T10:00:00.000Z" }],
  delivered_this_period: 0, reserved_in_flight: 0, period_start: null, period_end: null,
};
const OFFERS = { upgrade: { package: "growth", name: "SPARK Leads Growth", monthly_leads: 100 }, one_time: { price_cents: 125, min: 10, max: 5000 } };
const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("the buckets read like the strip's hover: monthly used / total with its reset, each grant with its end", () => {
  assert.deepEqual(leadsBucketLines(RII), ["0/50 monthly leads · resets November 1", "0/250 extra leads · expires October 20, 2027"]);
  assert.equal(dateWords("2027-10-01T00:00:00.000Z", true), "October 1, 2027");
});

test("a search takes the month's own leads first, then extra leads; past both it is short, never metered", () => {
  assert.deepEqual(splitRun(RII, 120), { fromCredits: 120, fromMonthly: 50, fromOneTime: 70, short: 0 });
  assert.deepEqual(splitRun(RII, 320), { fromCredits: 300, fromMonthly: 50, fromOneTime: 250, short: 20 });
  const onlyGrant = { ...RII, package: "none", package_source: "none", included: 40, remaining: 40, base_included: 0, base_remaining: 0, one_time_remaining: 40 };
  assert.equal(hasLeadsPackage(onlyGrant), false);
  assert.equal(hasIncludedLeads(onlyGrant), true);
});

test("the stop names both ways out with real numbers, and never an upgrade past the top package", () => {
  assert.equal(overCapSentence(RII, 320, OFFERS),
    "This search asks for 320 leads and you have 300 left. To run it, upgrade to SPARK Leads Growth (100 a month), or buy one-time leads at $1.25 each. Or lower the max to 300.");
  assert.equal(overCapSentence(RII, 100, OFFERS), null, "within what is left: no stop");
  assert.equal(upgradeLabel({ ...OFFERS, upgrade: null }), null);
  assert.equal(oneTimeLabel({ ...OFFERS, one_time: null }), null, "no price, no button: never a guess");
  assert.doesNotMatch(overCapSentence(RII, 320, { upgrade: null, one_time: OFFERS.one_time }), /upgrade/i);
  assert.equal(suggestedOneTime(23, OFFERS), 30, "what the search is short by, in steps of 10");
  assert.equal(suggestedOneTime(2, OFFERS), 10, "at least the minimum");
});

test("the page: Start is off past the cap, the panel offers the two OLIVER checkouts, and nothing on it says card, rate or invoice", () => {
  const page = read("src/pages/spark/SparkLeadGenNewPage.tsx");
  assert.match(page, /const overCap = !!credits && split\.short > 0;/);
  assert.match(page, /form\.maxLeads >= minLeads &&\n\s*!overCap &&\n\s*!submitting;/);
  assert.match(page, /<LeadsBalancePanel[\s\S]*?offers=\{offers\}[\s\S]*?short=\{split\.short\}/);
  assert.match(page, /getLeadsOffers\(\{ token: t\.accessToken, tenantId: activeTenantId \}\)/);
  assert.doesNotMatch(page, /card_on_file|rate_cents|Add a card in Billing|Est\. cost|invoice/i);
  assert.match(page, /\{credits && !packageHolder && \(\n\s*<p[^>]*>\n\s*<CalendarClock/, "scheduled searches stay a package feature");
  const panel = read("src/components/spark/LeadsBalancePanel.tsx");
  assert.match(panel, /upgradeLeadsPackage\(\{ token, tenantId, pkg: offers!\.upgrade!\.package \}\)/);
  assert.match(panel, /buyOneTimeLeads\(\{ token, tenantId, leads: qty \}\)/);
  assert.match(panel, /if \(r\?\.url\) \{ leaveForCheckout\(r\.url\); return; \}/);
  assert.match(panel, /const canBuy = viewer === "admin";/, "the founder viewing a client is never offered a checkout");
});

test("the consulting card adds 12-month leads (no month to pick) and lists each with its end", () => {
  const ws = read("src/pages/consulting/ConsultingTenantWorkspacePage.tsx");
  assert.match(ws, /<OneTimeLeadsCard tenantId=\{tenantId\} businessName=\{tenant\.business_name\} \/>/);
  const card = read("src/components/consulting/OneTimeLeadsCard.tsx");
  assert.match(card, /one-time-leads\?tenant_id=\$\{encodeURIComponent\(tenantId\)\}/);
  assert.match(card, /\{ tenant_id: tenantId, leads: Number\(leads\), reason \}/);
  assert.doesNotMatch(card, /Next month|This month<\/option>/);
  assert.match(card, /expires \{dateWords\(g\.expires_at, true\)\}/);
  assert.doesNotMatch(card, /\btenant\b(?!_id|Id)/i, "no 'tenant' on the screen");
});
