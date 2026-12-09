// Rest r4 (Codex, 9 Dec 2026): Trends' top cards hold Expenses and Net profit and say "average per month" over a range;
// the month stays when the range changes; a product with no score says why and what makes it score; Home has a jump to
// the product scores; Search splits "Matches all your words" from "Partial matches (only ...)".
// Each test goes red when its fix is taken out.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stellaData } from "../src/analytics/insightsData.ts";
import { groupKpis, kpiAverageNote, parseBIAddress } from "../src/analytics/insightsBI.ts";
import { noScoreNeeds, noScoreWhy } from "../src/lib/noScoreWhy.ts";
import { pageMatch } from "../src/lib/searchMatch.ts";
import { searchWithPeriod, readStellaPeriod, saveStellaPeriod } from "../src/lib/stellaPeriod.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const STELLA = JSON.parse(read("test/fixtures/stella-insights-detail.json"));
const store = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

// -- november-profit-two-ways ----------------------------------------------------------------------------
test("Trends' top cards hold Income, Expenses and Net profit, over 3 months and over 1", () => {
  const st = stellaData(STELLA.detail, { month: "2026-08", basis: "cash" });
  for (const range of [3, 1]) {
    const a = parseBIAddress("stella_ia_insights_trends", `?g=trends&range=${range}`);
    const names = groupKpis(st.model.trends, a, 6).map((k) => k.label.toLowerCase());
    assert.ok(names.some((n) => n.includes("income")), `range ${range}: Income`);
    assert.ok(names.some((n) => n.includes("expenses")), `range ${range}: Expenses`);
    assert.ok(names.some((n) => n.includes("net profit")), `range ${range}: Net profit`);
  }
});

test("a range is labelled 'average per month'", () => {
  const flow = { key: "income", format: "currency", area: { group: "trends" }, unmeasured: false };
  assert.equal(kpiAverageNote(flow, { range: 3 }, null), "Average per month");
  assert.equal(kpiAverageNote(flow, { range: 12 }, null), "Average per month");
});

test("the picked month is kept when the range changes between 1 mo and 3 mo", () => {
  const s = store();
  saveStellaPeriod(s, null, { month: "2026-10", basis: "cash" });
  assert.match(searchWithPeriod("?g=trends&range=1", readStellaPeriod(s, null)), /month=2026-10/);
  assert.match(searchWithPeriod("?g=trends", readStellaPeriod(s, null)), /month=2026-10/);
  assert.match(read("src/components/insights/InsightsBI.tsx"), /onPick=\{\(r\) => navigate\(biHref\(\{ \.\.\.a, range: r \}\)/);
});

// -- product-scores-agree --------------------------------------------------------------------------------
test("a product with no score says why and what makes it score", () => {
  assert.equal(noScoreNeeds("stella"), "Needs a month of bank lines");
  assert.match(noScoreWhy("stella"), /compares this month with the last/);
  assert.match(noScoreWhy("stella"), /bank lines/);
  assert.match(noScoreWhy("stella"), /score appears/);
  assert.notEqual(noScoreNeeds("oliver"), noScoreNeeds("stella"));
  assert.match(noScoreNeeds(undefined), /a month of numbers/);
  const st = stellaData(undefined, { month: "2026-08", basis: "cash" });
  const tile = st.tiles?.find((t) => t.key === "platform");
  if (tile) assert.match(tile.none, /bank lines/);
});

test("Home's score cards and the Insights hero use those words; Home has a jump to the scores", () => {
  const dash = read("src/pages/command/CommandDashboard.tsx");
  assert.match(dash, /No score yet\. \$\{noScoreNeeds\(product\)\}/);
  assert.match(dash, /id="home-product-scores"/);
  const home = read("src/pages/OverviewPage.tsx");
  assert.match(home, /data-home-scores-jump/);
  assert.match(home, /#home-product-scores/);
  const bi = read("src/components/insights/InsightsBI.tsx");
  assert.match(bi, /No score yet\. \$\{t\.hero\.none/);
  assert.match(bi, /none: noScoreNeeds\(m\.product\)/);
});

// -- search-for-grants-help ------------------------------------------------------------------------------
test("a partial match names the words it holds, for the heading", () => {
  const row = { label: "Analytics overview", description: "Traffic", product: "ARION", keywords: "analytics overview arion traffic" };
  const w = pageMatch(row, "grants analytics");
  assert.equal(w?.weak, true);
  assert.deepEqual(w.only, ["analytics"]);
  assert.equal(pageMatch(row, "analytics overview")?.weak, false);
});

test("Search draws 'Matches all your words' and 'Partial matches (only ...)' as separate headed lists", () => {
  const s = read("src/components/GlobalSearch.tsx");
  assert.match(s, />Matches all your words</);
  assert.match(s, /Partial matches \(only \{partialWords/);
  assert.match(s, /data-search-all/);
  assert.match(s, /data-search-partial/);
  assert.doesNotMatch(s, />Other matches</);
});
