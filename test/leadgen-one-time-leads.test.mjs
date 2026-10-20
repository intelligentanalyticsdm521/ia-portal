// test/leadgen-one-time-leads.test.mjs — the leads page and the consulting
// card say one-time leads in the owner's words, and a business whose only
// leads are one-time ones runs from them (LUMEN migration 202; 20 Oct 2026,
// GATING_ROOT_CAUSE_2026-10-20 section 3).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hasIncludedLeads, hasLeadsPackage, oneTimeLeadsLine, splitRun } from "../src/lib/leadgenBilling.ts";

const base = {
  package: "override", package_source: "override", included: 300, remaining: 300, delivered_this_period: 0,
  reserved_in_flight: 0, rate_cents: 150, rate_source: "stripe", one_off_min: 10, card_on_file: false,
  card_brand: null, card_last4: null, stripe_customer: true, period_start: null, period_end: null,
  base_included: 50, one_time_leads: 250, one_time_remaining: 250, one_time_ends_at: "2026-11-01T00:00:00.000Z",
  one_time_grants: [{ leads: 250, reason: "One-time lead generation", ends_at: "2026-11-01T00:00:00.000Z", added_at: "2026-10-20T10:00:00.000Z" }],
};

test("the balance line names the one-time leads, why, the last day, and the plan's own number", () => {
  assert.equal(oneTimeLeadsLine(base), "Includes 250 one-time leads (One-time lead generation), usable until Oct 31. Your plan gives 50 a month.");
  assert.equal(oneTimeLeadsLine({ ...base, one_time_leads: 0 }), null);
  assert.equal(oneTimeLeadsLine(null), null);
  const two = { ...base, one_time_grants: [base.one_time_grants[0], { ...base.one_time_grants[0], reason: "Bonus" }] };
  assert.doesNotMatch(oneTimeLeadsLine(two), /\(/, "two reasons: none named");
  assert.doesNotMatch(oneTimeLeadsLine({ ...base, base_included: 0 }), /Your plan/);
});

test("one-time leads alone count as included leads, not pay-per-lead", () => {
  const onlyGrant = { ...base, package: "none", package_source: "none", included: 40, remaining: 40, base_included: 0, one_time_leads: 40, one_time_remaining: 40 };
  assert.equal(hasLeadsPackage(onlyGrant), false);
  assert.equal(hasIncludedLeads(onlyGrant), true);
  assert.deepEqual(splitRun(onlyGrant, 25), { fromCredits: 25, metered: 0, meteredCents: 0 });
  assert.equal(hasIncludedLeads({ ...onlyGrant, one_time_remaining: 0 }), false);
});

test("the leads page shows the line; scheduled searches stay a package feature", () => {
  const page = readFileSync(new URL("../src/pages/spark/SparkLeadGenNewPage.tsx", import.meta.url), "utf8");
  assert.match(page, /const subscriber = hasIncludedLeads\(credits\);/);
  assert.match(page, /\{credits && !packageHolder && \(\n\s*<p[^>]*>\n\s*<CalendarClock/);
  assert.match(page, /data-testid="one-time-leads-note">\{oneTimeNote\}/);
});

test("the consulting card sits on the client's workspace and names the client in every call", () => {
  const ws = readFileSync(new URL("../src/pages/consulting/ConsultingTenantWorkspacePage.tsx", import.meta.url), "utf8");
  assert.match(ws, /<OneTimeLeadsCard tenantId=\{tenantId\} businessName=\{tenant\.business_name\} \/>/);
  const card = readFileSync(new URL("../src/components/consulting/OneTimeLeadsCard.tsx", import.meta.url), "utf8");
  assert.match(card, /one-time-leads\?tenant_id=\$\{encodeURIComponent\(tenantId\)\}/);
  assert.match(card, /\{ tenant_id: tenantId, leads: Number\(leads\), reason, month \}/);
  assert.doesNotMatch(card, /\btenant\b(?!_id|Id)/i, "no 'tenant' on the screen");
});
