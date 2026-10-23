// The run page's engine block (Brandon, 22 Oct 2026; LUMEN engineAllocation.js):
// per engine its share this run, searches, leads, "x leads per search", cost per
// lead, the four colors and the score that set them, the ladder's action and the
// notes; the run's own numbers against the bands; where the emails came from;
// the founder's switches; the two new stop reasons in plain words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  lpsLine, lprLine, cplLine, cplPairLine, scoreLine, runLine, shareLine, guardLine, emailSourceLines, searchExtrasLines, qualifiedLine, COLOR_WORDS, ACTION_WORDS, STYLE_WORDS, MODE_WORDS, pct,
} from "../src/lib/leadgenEngines.ts";
import { funnelAddsUp } from "../src/lib/leadgenFunnel.ts";
import { stopReasonWords } from "../src/lib/leadgenStopReason.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const settings = { cpl: { green: 0.1, yellow: 0.17, orange: 0.25 }, lps: { green: 0.5, yellow: 0.25, orange: 0.1 }, run_cpl_ceiling: 0.25, min_share: 0.05 };

test("leads per search reads as 'x leads per search'; cost per lead as '$x a lead'", () => {
  assert.equal(lpsLine(0.385), "0.39 leads per search");
  assert.equal(lpsLine(1), "1 lead per search");
  assert.equal(lpsLine(null), "—");
  assert.equal(cplLine(0.051), "$0.05 a lead");
  assert.equal(cplLine(null), "no lead yet");
  assert.equal(shareLine({ planned_share: 0.329, actual_share: 0.3 }), "32.9% planned · 30% sent");
  assert.equal(pct(0.05), "5%");
});

test("four colors and not enough data, each in words; the ladder's actions in words", () => {
  assert.deepEqual(Object.values(COLOR_WORDS), ["Green", "Yellow", "Orange", "Red", "Not enough data yet"]);
  assert.equal(ACTION_WORDS.cut_25, "Share cut by a quarter (watch)");
  assert.equal(ACTION_WORDS.off, "Switched off until the next quarterly calibration run");
  assert.equal(STYLE_WORDS.default, "Standard search");
});

test("the score and its parts in one line (a part with no data says 'not yet')", () => {
  assert.equal(scoreLine({ score: 79, parts: { cpl: 89.8, quality: 84, lps: 38.5, outcomes: null } }), "Score 79 (cost in all 90, searching and finding prospects not yet, quality 84, leads per search 39, outcomes not yet)");
  assert.equal(scoreLine({ score: null, parts: null }), null);
});

test("the run's own numbers against the bands; the guard's line when it tripped", () => {
  const a = { mode: "normal", settings, engines: [], run: { searches: 331, leads: 14, cost_usd: 1.93, lps: 0.042, cpl: 0.138, lps_color: "red", cpl_color: "yellow" },
    guard: { at_search: 120, spent_usd: 1.2, warm_hot: 2, engines: ["brave_local"] } };
  assert.equal(runLine(a), "This run: 331 searches, 14 warm or hot leads, 0.04 leads per search (goal 1, green from 0.5), — searching and finding prospects, $0.14 in all, a lead (in all: green under $0.10, red over $0.25)");
  assert.equal(guardLine(a, (k) => (k === "brave_local" ? "Brave local results" : k)), "The cost per lead passed $0.25 after 120 searches ($1.20 for 2 leads): the rest went to the green engines only (Brave local results).");
  assert.equal(guardLine({ ...a, guard: null }), null);
});

test("where the emails came from: bounce rate per email source, never on the engine", () => {
  assert.deepEqual(emailSourceLines([
    { source: "hunter", label: "Hunter's email lookup", leads: 40, emailed: 20, bounced: 2, bounce_rate: 0.1, this_run: 3 },
    { source: "website", label: "The business's own website", leads: 1, emailed: 0, bounced: 0, bounce_rate: null, this_run: 0 },
  ]), ["Hunter's email lookup: 40 leads in 90 days, 20 emailed, 10% bounced (3 this run)", "The business's own website: 1 lead in 90 days, 0 emailed, no sends yet"]);
});

test("the funnel's sum counts the phone-only businesses kept in the pool", () => {
  const m = { unique: 5, dropped_before_hunter: { a: 1 }, sent_to_hunter: 2, hunter_found_emails: 2, verified: 1, delivered: 1, not_used: { kept_for_later: 1, let_go: 0 }, phone_only_kept: 1 };
  assert.equal(funnelAddsUp({ models: [m] }), true);
  assert.equal(funnelAddsUp({ models: [{ ...m, phone_only_kept: 0 }] }), false);
});

test("the two new stop reasons, in plain words", () => {
  assert.match(stopReasonWords("cost_ceiling").title, /costing too much/);
  assert.match(stopReasonWords("search_covered").body, /Widen the area or add topics/);
});

test("the founder only: the engine card renders from search_funnel (sent to the founder only) and its words never say tenant or a setting's name", () => {
  const page = readFileSync(path.join(ROOT, "src/pages/spark/SparkLeadGenJobPage.tsx"), "utf8");
  assert.match(page, /\{isComplete && status\?\.search_funnel\?\.allocation && \(\s*<LeadSearchEnginesCard/);
  const card = readFileSync(path.join(ROOT, "src/components/spark/LeadSearchEnginesCard.tsx"), "utf8");
  const lib = readFileSync(path.join(ROOT, "src/lib/leadgenEngines.ts"), "utf8");
  for (const src of [card, lib]) {
    const strings = [...src.matchAll(/"([^"\n]{3,})"|`([^`\n]{3,})`|>([^<>{}\n]{3,})</g)].map((m) => m[1] || m[2] || m[3]);
    for (const s of strings) {
      assert.doesNotMatch(s, /\btenant\b/i, s);
      assert.doesNotMatch(s, /\bCpL\b|\bLpS\b|\bSpL\b/, `an abbreviation on screen: ${s}`);
    }
  }
  // The SPARK client takes the full path (found clicking on dev, 22 Oct 2026: without /api/v1 both switches answered 404).
  assert.match(card, /post\(`\/api\/v1\/leadgen\/engines\/\$\{encodeURIComponent\(e\.key\)\}\/switch`/);
  assert.match(card, /post\(`\/api\/v1\/leadgen\/engines\/\$\{encodeURIComponent\(e\.key\)\}\/style`/);
});

// 22 Oct 2026 (after production calibration test 19): leads per result beside
// leads per search; the run's list pages, directories, Goggle and PDL mapping.
test("leads per result reads as 'x leads per result (1 in N)'; the run line carries the results when LUMEN sends them", () => {
  assert.equal(lprLine(0.0125), "0.013 leads per result (1 in 80)");
  assert.equal(lprLine(0), "0 leads per result");
  assert.equal(lprLine(null), "—");
  const a = { mode: "calibration_test", compare: "per_record", settings, engines: [], run: { searches: 68, records: 1200, leads: 10, cost_usd: 0.72, lps: 0.147, lpr: 0.0083, cpl: 0.072, lps_color: "orange", cpl_color: "green" } };
  assert.equal(runLine(a), "This run: 68 searches, 10 warm or hot leads, 0.15 leads per search (goal 1, green from 0.5), 1200 results, 0.008 leads per result (1 in 120), — searching and finding prospects, $0.07 in all, a lead (in all: green under $0.10, red over $0.25)");
  assert.match(MODE_WORDS.calibration_test, /compared per result and per lead/);
  assert.equal(scoreLine({ score: 60, parts: { cpl: 80, quality: 70, lps: 10, lpr: 40, outcomes: null } }), "Score 60 (cost in all 80, searching and finding prospects not yet, quality 70, leads per search 10, leads per result 40, outcomes not yet)");
});

test("the run's list pages, member directories, Brave Goggle and People Data Labs mapping in plain words", () => {
  const lines = searchExtrasLines({
    list_pages: { cap: 10, found: 5, read: 3, robots: 1, not_read: 1, over_cap: 0, candidates: 24 },
    directories: { skipped: null, library_used: 1, library_reread: 0, queries: 4, found: 2, read: 2, kept: 2, candidates: 18, from_library: 6 },
    brave_goggle: { on: true, engines: ["brave_search"] },
    pdl_topics: { mapped: 28, unmapped: ["dog groomers"] },
  });
  assert.deepEqual(lines, [
    "List pages (best-of lists, local news, member directories in the results): 3 read of 5 found, 24 businesses named on them became candidates (1 refused by the site's robots.txt, 1 could not be read).",
    "Member directories: 1 directory from our library (0 read again), 4 directory searches, 2 new directories kept, 18 candidates (6 from the library, free).",
    "Brave searched with our Goggle (directories, social sites and marketplaces dropped at Brave).",
    "People Data Labs was not asked about 1 topic with no industry mapping yet: dog groomers.",
  ]);
  assert.deepEqual(searchExtrasLines({ directories: { skipped: "calibration_run", library_used: 0, library_reread: 0, queries: 0, found: 0, read: 0, kept: 0, candidates: 0, from_library: 0 }, brave_goggle: { on: false, brave: true, engines: [] } }),
    ["Member directories: not used in a calibration run (the engines are compared on the same searches).", "Brave searched without our Goggle (it is not set on this server)."]);
  assert.deepEqual(searchExtrasLines({ brave_goggle: { on: false, brave: false, engines: [] } }), [], "no Brave in the run, no Goggle line");
  assert.deepEqual(searchExtrasLines(null), []);
  const card = readFileSync(path.join(ROOT, "src/components/spark/LeadSearchEnginesCard.tsx"), "utf8");
  assert.match(card, /Leads per result/);
  assert.doesNotMatch(card, /pdl_search/, "People Data Labs is gone (23 Oct 2026)");
  const page = readFileSync(path.join(ROOT, "src/pages/spark/SparkLeadGenJobPage.tsx"), "utf8");
  assert.match(page, /searchExtrasLines\(status\.search_funnel\)/);
});

// 23 Oct 2026 (after production calibration tests 19 and 20): the "self_description" style is gone; each
// engine's qualified businesses, new and already yours, both shown.
test("no self_description style on the run page; each engine's qualified businesses, new and already yours, in plain words", () => {
  assert.equal(STYLE_WORDS.self_description, undefined);
  const card = readFileSync(path.join(ROOT, "src/components/spark/LeadSearchEnginesCard.tsx"), "utf8");
  assert.doesNotMatch(card, /self_description/);
  assert.match(card, /data-testid=\{`engine-qualified-\$\{e\.key\}`\}>\{qualifiedLine\(e\)\}/);
  assert.equal(qualifiedLine({ qualified: 3, qualified_new: 2, qualified_already_yours: 1 }), "3 qualified (2 new, 1 already yours)");
  assert.equal(qualifiedLine({}), "—");
  const a = { mode: "calibration_test", compare: "per_record", settings, engines: [], run: { searches: 68, records: 1200, leads: 10, cost_usd: 0.72, lps: 0.147, lpr: 0.0083, cpl: 0.072, lps_color: "orange", cpl_color: "green", qualified: 14, qualified_new: 9, qualified_already_yours: 5 } };
  assert.match(runLine(a), /1200 results, 0\.008 leads per result \(1 in 120\), 14 qualified \(9 new, 5 already yours\), — searching and finding prospects, \$0\.07 in all, a lead/);
});

// 23 Oct 2026 (Brandon): two costs per lead per engine (mCpL: searching and
// finding prospects; tCpL: everything), shown together in plain words on the
// run page (the short names are for the calibration and review output); the
// run line names both bands when LUMEN sends the mCpL ones.
test("both costs per lead read together in plain words, in the table, the window and the run line", () => {
  assert.equal(cplPairLine(0.031, 0.084), "$0.03 searching and finding prospects, $0.08 in all, a lead");
  assert.equal(cplPairLine(null, 0.084), "— searching and finding prospects, $0.08 in all, a lead");
  assert.equal(cplPairLine(null, null), "no lead yet");
  assert.equal(scoreLine({ score: 70, parts: { cpl: 90, mcpl: 80, quality: 70, lps: 10, outcomes: null } }), "Score 70 (cost in all 90, searching and finding prospects 80, quality 70, leads per search 10, outcomes not yet)");
  const a = { mode: "normal", engines: [], settings: { cpl: { green: 0.1, yellow: 0.17, orange: 0.25 }, mcpl: { green: 0.04, yellow: 0.07, orange: 0.12 }, lps: { green: 0.5, yellow: 0.25, orange: 0.1 }, run_cpl_ceiling: 0.25, min_share: 0.05 },
    run: { searches: 10, leads: 4, cost_usd: 0.4, lps: 0.4, cpl: 0.1, mcpl: 0.05, lps_color: "yellow", cpl_color: "yellow" } };
  assert.match(runLine(a), /\$0\.05 searching and finding prospects, \$0\.10 in all, a lead \(in all: green under \$0\.10, red over \$0\.25; searching and finding prospects: green under \$0\.04, red over \$0\.12\)$/);
  const card = readFileSync(path.join(ROOT, "src/components/spark/LeadSearchEnginesCard.tsx"), "utf8");
  assert.match(card, /\{cplPairLine\(e\.mcpl, e\.cpl\)\}/);
  assert.match(card, /\{cplPairLine\(e\.window\.mcpl, e\.window\.cpl\)\}/);
});

// 23 Oct 2026 (Brandon): the lead metrics per engine on the run page, our own
// requests' allocated cost, "too few to judge", and the quarterly review flags.
test("lead metrics: the stages, CpS / CpP / mCpL / tCpL, shares, quality, PLR, new-record rate, exclusive, own requests, equal chances", async () => {
  const { metricsCells, ownRequestsLine } = await import("../src/lib/leadgenEngines.ts");
  const m = { searches: 40, records: 800, new_records: 400, prospects: 50, leads: 20, cps: 0.005, cpp: 0.005, mcpl: 0.0225, tcpl: 0.0725, pps: 1.25, lps: 0.5,
    lead_share: 0.5, weighted_share: 0.7143, avg_lead_score: 65, hot_share: 0.25, plr: 0.4, new_record_rate: 0.5,
    exclusive_records: 120, exclusive_leads: 6, exclusive_quality_leads: 4, known_businesses: 7, out_of_area_share: 0.1,
    own_requests: 900, own_requests_usd: 0.018, too_few_to_judge: false, projected_searches: 20, projected_cost_usd: 0.1, projected_leads: 10 };
  const c = metricsCells(m);
  assert.equal(c.stages, "40 → 800 → 400 → 50 → 20");
  assert.deepEqual([c.cps, c.cpp, c.mcpl, c.tcpl], ["$0.0050", "$0.0050", "$0.0225", "$0.0725"]);
  assert.equal(c.shares, "50% of leads · 71.4% weighted");
  assert.equal(c.quality, "65 average · 25% hot");
  assert.equal(c.exclusive, "120 records · 6 leads (4 warm or hot)");
  assert.equal(c.equal, "$0.10 for 10 leads at 20 searches");
  assert.equal(metricsCells({ ...m, exclusive_records: null }).exclusive, "not counted");
  assert.equal(ownRequestsLine([{ metrics: m }, { metrics: { ...m, own_requests: 100, own_requests_usd: 0.002 } }]), "own requests this run: 1000, allocated $0.0200");
  assert.equal(ownRequestsLine([{ metrics: { ...m, own_requests: null } }]), null);
  const card = readFileSync(path.join(ROOT, "src/components/spark/LeadSearchEnginesCard.tsx"), "utf8");
  assert.match(card, /data-testid="engine-metrics"/);
  assert.match(card, /Too few to judge: kept at its last color and share/);
  assert.match(card, /For the quarterly review, \{e\.label\}: \{f\.words\}\./);
  assert.doesNotMatch(card, /pdl_search/, "People Data Labs is gone");
});

// 23 Oct 2026 (Brandon): plain words on the run page; leads there are every
// delivered lead while the standing counts warm or hot; the new-record rate is
// search records only, list-page finds their own column.
test("the run page: plain words, which leads it counts, and list-page finds apart from the new search records", async () => {
  const { metricsCells } = await import("../src/lib/leadgenEngines.ts");
  const card = readFileSync(path.join(ROOT, "src/components/spark/LeadSearchEnginesCard.tsx"), "utf8");
  const lib = readFileSync(path.join(ROOT, "src/lib/leadgenEngines.ts"), "utf8");
  for (const src of [card, lib]) {
    const strings = [...src.matchAll(/"([^"\n]{3,})"|`([^`\n]{3,})`|>([^<>{}\n]{3,})</g)].map((m) => m[1] || m[2] || m[3]);
    for (const x of strings) assert.doesNotMatch(x, /\b(mCpL|tCpL|CpS|CpP|PpS|PLR)\b/, `a short name on screen: ${x}`);
  }
  assert.match(card, /Leads here are every delivered lead, hot, warm or cold\. The standing above counts warm or hot leads only\./);
  assert.match(card, /"New search records", "Found on list pages \(new\)"/);
  assert.equal(metricsCells({ searches: 5, records: 100, new_records: 150, prospects: 0, leads: 0, cps: 0, cpp: null, mcpl: null, tcpl: null, pps: 0, lps: 0,
    avg_lead_score: null, hot_share: null, plr: null, new_record_rate: 0.3, exclusive_records: 0, exclusive_leads: 0, exclusive_quality_leads: 0,
    known_businesses: 0, out_of_area_share: null, too_few_to_judge: true, list_found: 180, list_new: 120 }).list, "180 (new 120)");
});
