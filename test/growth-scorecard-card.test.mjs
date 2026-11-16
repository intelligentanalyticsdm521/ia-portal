// SPARK > Insights > Overview > Growth scorecard (PLAN_IDA_WORK 6.2, 16 Nov 2026;
// walks/MOCKUP_GROWTH_SCORECARD_2026-11-10.html). The card's words never invent a
// number, it is drawn only when the API's switch is on, and it sits on SPARK's
// Insights Overview after the score band. Tests named "MUTATION guard" go red when
// the guard they name is removed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dollars, emptyLine, listWords, rowCells, scorecardKpis, scorecardShown } from "../src/lib/growthScorecard.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

const row = (o) => ({ channel: "Google Ads", customers: 4, revenue: 2900, spend: 420, cost_per_customer: 105, plan_customers: 3, plan_cost_per_customer: 120, customers_vs_plan: "ahead", cost_vs_plan: "under", ...o });

test("the mockup's three rows read as drawn", () => {
  assert.deepEqual(rowCells(row({})), {
    plan: { text: "3 (ahead)", tone: "good" }, spend: { text: "$420", tone: "plain" },
    cost: { text: "$105", tone: "plain" }, planCost: { text: "$120 (under)", tone: "good" },
  });
  const referral = rowCells(row({ channel: "Referral", customers: 3, revenue: 2700, spend: null, cost_per_customer: null, plan_customers: null, plan_cost_per_customer: null, customers_vs_plan: null, cost_vs_plan: null }));
  assert.deepEqual(referral, {
    plan: { text: "No plan yet", tone: "none" }, spend: { text: "Not tracked", tone: "none" },
    cost: { text: "Not worked out", tone: "none" }, planCost: { text: "No plan yet", tone: "none" },
  });
  const fb = rowCells(row({ channel: "Facebook", customers: 2, plan_customers: 4, customers_vs_plan: "behind", cost_per_customer: 60, plan_cost_per_customer: 80 }));
  assert.deepEqual(fb.plan, { text: "4 (behind)", tone: "bad" });
  assert.deepEqual(rowCells(row({ cost_vs_plan: "over", plan_cost_per_customer: 90 })).planCost, { text: "$90 (over)", tone: "bad" });
});

test("MUTATION guard (no invented cost): the four numbers say Not worked out without spend, and name the priced channels with it", () => {
  const none = scorecardKpis({ enabled: true, rows: [row({ spend: null, cost_per_customer: null })], totals: { customers: 9, revenue: 6420, spend: null, cost_per_customer: null } });
  assert.deepEqual(none.map((k) => [k.label, k.value]), [["New customers", "9"], ["Their revenue", "$6,420"], ["Ad spend we can see", "Not connected yet"], ["Cost per new customer", "Not worked out"]]);
  const some = scorecardKpis({ enabled: true, rows: [row({}), row({ channel: "Referral", spend: null }), row({ channel: "Facebook", spend: 120 })], totals: { customers: 9, revenue: 6420, spend: 540, cost_per_customer: 90 } });
  assert.equal(some[2].value, "$540");
  assert.deepEqual([some[3].value, some[3].note], ["$90", "(Google Ads and Facebook only)"]);
});

test("MUTATION guard (switch): the card is drawn only for an answer that is on and is a scorecard", () => {
  assert.equal(scorecardShown(null), false);
  assert.equal(scorecardShown({ enabled: false }), false, "the API's switch is off");
  assert.equal(scorecardShown({ enabled: false, rows: [], totals: { customers: 0, revenue: 0, spend: null, cost_per_customer: null } }), false, "off wins even with numbers in the answer");
  assert.equal(scorecardShown({ enabled: true }), false, "on, but no scorecard in the answer");
  assert.equal(scorecardShown({ enabled: true, rows: [], totals: { customers: 0, revenue: 0, spend: null, cost_per_customer: null } }), true);
});

test("words: dollars, lists, the empty line", () => {
  assert.equal(dollars(6420), "$6,420");
  assert.equal(dollars(60.5), "$60.50");
  assert.equal(listWords(["Google Ads"]), "Google Ads");
  assert.equal(listWords(["A", "B", "C"]), "A, B and C");
  assert.match(emptyLine("October 2026"), /^No new paying customer was recorded in October 2026\./);
});

test("the card sits on SPARK's Insights Overview after the score band, asks for last month, and says IDA (the brand's short name) recommends", () => {
  const page = read("src/pages/insights/ProductInsightsPages.tsx");
  const spark = page.slice(page.indexOf("export function SparkIAInsights"), page.indexOf("// ── OLIVER"));
  assert.match(spark, /overviewExtra=\{\(compact\) => <GrowthScorecardCard compact=\{compact\} \/>\}/);
  assert.equal((page.match(/<GrowthScorecardCard/g) || []).length, 1, "one home: SPARK's Overview only");
  const bi = read("src/components/insights/InsightsBI.tsx");
  const band = bi.indexOf("<KpiBand tiles={tiles}");
  const extra = bi.indexOf('level === 1 && a.view === "overview" && overviewExtra');
  assert.ok(band > 0 && extra > band, "after the score band");
  assert.ok(extra < bi.indexOf("<IdaSays ins={ins}"), "before the panel and the visuals");
  const card = read("src/components/insights/GrowthScorecardCard.tsx");
  assert.match(card, /growth-scorecard\?month=last/);
  assert.match(card, /\{WHO\} recommends/);
  assert.match(card, /if \(!scorecardShown\(card\)\) return null;/, "MUTATION guard: off or failed draws nothing");
  assert.doesNotMatch(card, /[–—]/, "no long dashes on screen");
});
