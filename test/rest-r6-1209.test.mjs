// Rest r6 (Codex, 9 Dec 2026): every place that shows a product score reads ONE source; Search shows a heading's rows
// whole when there are 8 or fewer; the Month picker is in the first row beside the range buttons.
// Each test goes red when its fix is taken out.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { argusData, stellaData, stellaProductScore } from "../src/analytics/insightsData.ts";
import { productScores, parseBIAddress } from "../src/analytics/insightsBI.ts";
import { visibleRows } from "../src/components/GlobalSearch.tsx";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const STELLA = JSON.parse(read("test/fixtures/stella-insights-detail.json"));

// -- 1. one score source ------------------------------------------------------------------------------------
test("Score by product shows the STELLA score Home and STELLA's own Insights show", () => {
  const st = stellaData(STELLA.detail, { month: "2026-08", basis: "cash" });
  const heroScore = st.tiles.find((t) => t.key === "platform").score;
  assert.equal(typeof heroScore, "number", "the fixture scores");
  const source = stellaProductScore(STELLA.detail);
  assert.equal(source.score, heroScore, "the shared source is the Insights hero's number");
  const argus = argusData({ seed: "r6", arionPayload: null, sparkPayload: null, oliverPayload: null, others: [st.model], stellaScore: source });
  const a = parseBIAddress("argus_health", "");
  const row = productScores(argus.model, a).find((p) => p.product === "stella");
  assert.equal(row.score, heroScore, "Score by product's STELLA row is that number, not 'no score yet'");
  const without = argusData({ seed: "r6", arionPayload: null, sparkPayload: null, oliverPayload: null, others: [st.model] });
  assert.equal(productScores(without.model, a).find((p) => p.product === "stella").score, null, "without the source it has none: the test sees the difference");
});

test("no screen computes a product score of its own: they all import the one source", () => {
  const files = [];
  const walk = (d) => { for (const f of readdirSync(d)) { const p = path.join(d, f); statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(f) && files.push(p); } };
  walk(new URL("../src", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
  const norm = (p) => p.replace(/\\/g, "/").replace(/^.*\/src\//, "src/");
  const readers = files.map((f) => ({ f: norm(f), s: readFileSync(f, "utf8") }));
  // Only the analytics layer rolls scores up; no page or component calls the roll-up or reads a platform tile itself.
  const allowed = new Set(["src/analytics/healthSummary.ts", "src/analytics/insightsData.ts"]);
  for (const { f, s } of readers) {
    if (allowed.has(f)) continue;
    assert.doesNotMatch(s, /\bdemoBusinessPulse\(/, `${f} calls the roll-up itself`);
    assert.doesNotMatch(s, /key === "platform"\)/, `${f} reads a platform tile itself`);
    assert.doesNotMatch(s, /\bplatformHealth\(/, `${f} computes a platform score itself`);
  }
  const need = (f, re) => assert.match(readers.find((r) => r.f === f).s, re, f);
  need("src/pages/command/CommandDashboard.tsx", /businessPulseFor\(/);
  need("src/pages/command/CommandDashboard.tsx", /useStellaScore\(/);
  need("src/pages/insights/ProductInsightsPages.tsx", /useStellaScore\(/);
  need("src/pages/insights/ProductInsightsPages.tsx", /stellaScore: stellaScore\.ready/);
  need("src/hooks/useStellaScore.ts", /stellaProductScore\(/);
});

// -- 2. Search shows 8 or fewer whole --------------------------------------------------------------------------
test("a heading of 15 rows or fewer shows them all (rows are one line, r8); above 15 it shows 12 until Show N more", () => {
  for (const n of [0, 1, 3, 5, 8, 12, 15]) assert.equal(visibleRows(n, false), n, `${n} rows`);
  assert.equal(visibleRows(16, false), 12);
  assert.equal(visibleRows(30, false), 12);
  assert.equal(visibleRows(30, true), 30);
});

// -- 3. the Month picker is in the first row -------------------------------------------------------------------------
test("the Month picker sits inside the slicer row, right after the range buttons, and the row wraps", () => {
  const bi = read("src/components/insights/InsightsBI.tsx").replace(/\r\n/g, "\n");
  const start = bi.indexOf('data-tour="insights-slicers"');
  assert.ok(start > 0, "the slicer row");
  // the row's own closing tag: the first line that closes a 6-space-indented div after it opens
  const close = bi.indexOf("\n      </div>\n", start);
  const row = bi.slice(start, close);
  assert.match(row, /tour="insights-range" \/>\s*\n\s*\{controls && <div className="flex max-w-full flex-shrink-0 items-center" data-bi-controls>/, "the picker is in the first row, straight after the Date range buttons");
  assert.ok(bi.indexOf("{/* KPI band */}") > close, "the row ends above the cards");
  assert.doesNotMatch(bi.slice(close, bi.indexOf("{/* KPI band */}")), /data-bi-controls/, "no separate row below");
  // one row or a column: it wraps, it never scrolls sideways or cuts a control
  const open = bi.slice(bi.lastIndexOf("<div", start), start);
  assert.match(open, /flex-wrap/);
  assert.doesNotMatch(open, /overflow-x-auto|[ `]h-\[42px\]/);
  const stella = read("src/pages/insights/ProductInsightsPages.tsx");
  assert.match(stella, /data-tour="stella-report-period" className="stella-no-print flex w-full flex-shrink-0 flex-wrap items-center/);
});
