// The batched lead search on the run page (LUMEN searchFunnel.js, 21 Oct 2026):
//   · the founder's funnel: rows per engine, the sums, the pool's lines, the cold share
//   · the run's plain notes for the customer (cold included last, not checked, search budget)
//   · Lead quality over time: the cold share against 5-10%
//   · the two new stop reasons
//
// MUTATION CHECKS (each broken on purpose, seen red, restored):
//   · funnelAddsUp ignores not_used               → "the funnel's sums" RED
//   · runNotes drops not_checked_message          → "the run's notes" RED
//   · the job page renders the funnel card for anyone → "the founder only" RED
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { funnelAddsUp, poolLines, coldShareLine, FUNNEL_ROWS, usd, usesOsm } from "../src/lib/leadgenFunnel.ts";
import { runNotes, OSM_ATTRIBUTION } from "../src/lib/leadgenRunNotes.ts";
import { trendWords, barHeight } from "../src/lib/leadgenQuality.ts";
import { stopReasonWords } from "../src/lib/leadgenStopReason.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

const model = (over = {}) => ({
  key: "brave_search", label: "Brave", searches: 10, results: 200, unique: 12, duplicates: 30, already_yours: 2, blocked: 3,
  dropped_before_hunter: { not_a_business: 2, out_of_area: 1, irrelevant: 3, no_emails_on_record: 1, site_or_mail_down: 0 },
  sent_to_hunter: 4, hunter_found_emails: 4, verified: 3, delivered: 2, hot: 1, warm: 1, cold: 0,
  not_used: { kept_for_later: 0, let_go: 1 }, leads_per_search: 0.2, cost_per_1k: 5,
  cost: { searches_usd: 0.05, hunter_usd: 0.1, total_usd: 0.15, per_lead_usd: 0.075 }, ...over,
});
const funnel = (models) => ({
  target: 4, delivered: 3, bands: { hot: 1, warm: 1, cold: 1 }, cold_share: 0.333, models,
  pool: { offered: 2, delivered: 1, fresh: { delivered: 0, cost_usd: 0 }, reverified_same: { delivered: 1, domain_searches: 1, cost_usd: 0.0245 }, refreshed_verified: { delivered: 0, domain_searches: 0, verifier_calls: 0, cost_usd: 0 }, retired: { count: 1, cost_usd: 0.037 }, cost_usd: 0.06 },
  cost: { web_usd: 0.15, pool_usd: 0.06, total_usd: 0.21, per_lead: { pool_fresh_usd: 0, pool_reverified_usd: 0.0245, pool_refreshed_usd: null, new_find_usd: 0.075 } },
  adds_up: true,
});

test("the funnel's sums: unique = dropped before the lookup + sent for a lookup + not used; each step no bigger than the one before", () => {
  assert.equal(funnelAddsUp(funnel([model()])), true);
  assert.equal(funnelAddsUp(funnel([model({ unique: 13 })])), false, "one business unaccounted for");
  assert.equal(funnelAddsUp(funnel([model({ verified: 5 })])), false, "more verified than found");
  assert.equal(funnelAddsUp(null), false);
});

test("the funnel reads in plain words, every row the brief asked for", () => {
  const labels = FUNNEL_ROWS.map((r) => r.label);
  for (const want of ["Searches sent", "Results returned", "New businesses", "Already yours (not added)", "Sent for an email lookup", "Emails found", "Email verified", "Delivered", "Leads per search", "Cost"]) {
    assert.ok(labels.includes(want), want);
  }
  for (const l of labels) assert.doesNotMatch(l, /tenant|hunter|_/i, l);
  assert.deepEqual(poolLines(funnel([model()]).pool), [
    "Reused from our pool, still fresh: 0 (no cost)",
    "Re-verified from our pool (same emails): 1 (cost $0.025)",
    "Refreshed and verified from our pool: 0 (cost $0.000)",
    "Retired from our pool: 1 (cost $0.037)",
  ]);
  assert.equal(coldShareLine(funnel([model()])), "33.3% cold (1 of 3) — target 5-10%, too cold");
  assert.equal(usd(12.5), "$12.50");
  assert.equal(usesOsm(funnel([model({ key: "osm_overpass", unique: 2 })])), true);
});

test("the run's notes: the search budget, the leads that could not be checked, the cold ones included last, OpenStreetMap's credit", () => {
  const notes = runNotes(JSON.stringify({
    cold_included_message: "2 cold leads included because no more warm or hot ones were found in this area.",
    not_checked_message: "Found 40 good leads. 12 more could not be checked, so they were not delivered.",
    search_budget_message: "Stopped at the search budget: 40 of 50 found.",
    osm_credit: true,
    funnel: { secret: 1 },
  }));
  assert.deepEqual(notes, [
    "Stopped at the search budget: 40 of 50 found.",
    "Found 40 good leads. 12 more could not be checked, so they were not delivered.",
    "2 cold leads included because no more warm or hot ones were found in this area.",
    OSM_ATTRIBUTION,
  ]);
  assert.deepEqual(runNotes(null), []);
  assert.deepEqual(runNotes("not json"), []);
});

test("lead quality over time says the last run's cold share against the 5-10% target, and the direction", () => {
  assert.equal(trendWords({ runs: [], trend: { latest: 0.06, average_last3: 0.1, direction: "better", on_target: true }, target: { low: 0.05, high: 0.1 } }),
    "Your last run was 6% cold, inside the 5-10% target: fewer cold leads than before.");
  assert.equal(trendWords({ runs: [], trend: { latest: 0.183, average_last3: 0.18, direction: "worse", on_target: false }, target: { low: 0.05, high: 0.1 } }),
    "Your last run was 18% cold, above the 10% target: more cold leads than before.");
  assert.equal(trendWords(null), "No finished runs yet.");
  assert.equal(barHeight(0.3), 100);
  assert.equal(barHeight(0), 4);
});

test("the two new stop reasons say what happened, in plain words", () => {
  for (const r of ["search_budget", "website_check_not_set_up"]) {
    const w = stopReasonWords(r);
    assert.ok(w.title && w.body);
    assert.doesNotMatch(`${w.title} ${w.body}`, /hunter|google|brave|tenant|api|internal|_/i, r);
  }
  assert.match(stopReasonWords("search_budget").body, /budget/);
});

test("the founder only: the run page shows the funnel card only when the server sent it, and the founder is not moved to the inbox while reading it", () => {
  const page = readFileSync(path.join(ROOT, "src/pages/spark/SparkLeadGenJobPage.tsx"), "utf8");
  assert.match(page, /\{isComplete && status\?\.search_funnel && <LeadSearchFunnelCard funnel=\{status\.search_funnel\} \/>\}/);
  assert.match(page, /if \(focusedLeadId \|\| status\.search_funnel\) return;/);
  assert.match(page, /<LeadQualityTrend \/>/);
  const card = readFileSync(path.join(ROOT, "src/components/spark/LeadSearchFunnelCard.tsx"), "utf8");
  assert.doesNotMatch(card.replace(/\/\/.*$/gm, ""), /tenant/i);
});
