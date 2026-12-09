// test/insights-bi.test.mjs — the IA Insights BI pages for ARION, SPARK and
// OLIVER, v2 (knowledge-base/walks/MOCKUP_INSIGHTS_BI_v2_2026-11-11.html,
// approved by Brandon 11 Nov 2026 with five changes: mobile friendly; a big
// Doing well / Focus section, 3 to 5 each; "What this means" on every item;
// "Try a small change" / "Revisit your strategy" on Focus items; "What is
// this?" and a product note on every chart and report).
//
//   1. the colors: product families for data, gray for the comparison, Doing
//      well green, Focus the warning amber family; the chrome follows the brand;
//   2. the score-band dot follows insightsParts.band() exactly;
//   3. deriveInsights read as Doing well / Focus / Major focus, its own text,
//      and the IDA says section: up to five of each, one per data point;
//   4. "What this means": every metric the three products score has a guide
//      entry (what it is, a small change, a strategy), RECS is the small change;
//   5. the windows (range, compare) read only what the series holds;
//   6. the menu: Insights is the last group, Overview, Trends, Intelligence;
//   7. the old addresses open the matching new page (three levels);
//   8. EVERY report the old catalogue held is reachable in the new tree
//      (Brandon: "we don't want to lose the existing data");
//   9. the rendered pages: level 1, 2 and 3 draw what the mockup's rows draw,
//      the IDA says section, What this means, What is this and a note on every
//      visual, the full table with search, sort and export, the tour hooks;
//  10. the words on screen: no em dash, never "tenant" or "credits".
//  Round 2, Brandon's walk 11 Nov 2026 (Part 2):
//  11. every link at every address of every product lands somewhere else, and
//      keeps siteId, month and basis (2.2b: See the numbers was a dead link);
//  12. one comparison everywhere: a Doing well or Focus item's change is the
//      KPI card's, the popup's and Biggest changes', both comparisons (2.2c);
//  13. a click on a card opens its trend (2.2d);
//  14. STELLA and ARGUS on the BI pages (2.8, 2.9); the chart tints (2.7b) are in 1;
//  15. the site picker names a site, never its id.
//
// Fixtures as test/insights-three-clicks.test.mjs: ARION is the dev arion-api's
// answer for the Summit Lawn fixture site (synthetic); SPARK and OLIVER use
// their seeded demo series, as their dev pages do.
//
// MUTATIONS RUN (edit -> this test -> restore), each turned this file RED:
//   M1 insightsBI.reportListLinks: drop the last report of each area        -> 8 "each area's full-table list" RED (3)
//   M1b insightsBI.reportListLinks: the reports key lists only three         -> 8 "the reports key holds every report" RED (3)
//   M2 insightsBI.panelInsights: cap at 2                                   -> 3 "three to five" RED (7)
//   M3 metricGuide: delete the cwv_pass entry                               -> 4 "every metric" RED (2)
//   M4 InsightsBI VisualFrame: drop the NoteLine                            -> 9 "a note on every chart" RED (6)
//   M5 insightsBI.sectionReport: return the section's first report          -> 8 "Keyword Rankings opens Keyword rankings" + arion, oliver section rows RED (3)
//   M6 insightsBI.insightTarget: link to the area even on its own page      -> 11 "See the numbers ..." + stella rendered hrefs RED (2)
//   M7 insightsBI.biHref: drop the kept page parameters (siteId)            -> 11 every product, both walks RED (8+)
//   M8 insightsBI.insightHeadline: the engine baseline, not the picked one  -> 12 arion, spark, oliver, argus RED (4)
//   M9 insightsBI.groupInsights: never move an item between the columns     -> 12 arion, spark, oliver RED (3)
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

import { BAND_DOT_COLORS, BI_DATA_COLORS, BI_COMPARE_GRAY, DELTA_COLORS, INSIGHT_COLORS } from "../src/config/chartPalette.ts";
import { WARNING_COLORS } from "../src/config/brand.ts";
import { deriveInsights, changeWords, RECS } from "../src/analytics/insightGen.ts";
import { METRIC_GUIDE, CHART_HELP, plainWords, productNote } from "../src/analytics/metricGuide.ts";
import { arionData, sparkData, oliverData, stellaData, argusData } from "../src/analytics/insightsData.ts";
import { REPORT_NOTES } from "../src/analytics/reportNotes.ts";
import { reportEntries, orphanReports, allAreas, insightsRedirect, INSIGHTS_KEYS } from "../src/analytics/insightsNav.ts";
import {
  BI_PRODUCTS, parseBIAddress, parseBIHref, biHref, biLinksAt, groupInsights, panelInsights, insightMeaning,
  areaStatus, orderByNeed, windowRead, compareFits, areaDimensions, reportRows, areaAddress, reportAddress,
  MAJOR_AREAS, PANEL_MAX, areaKpis, levelOf, overviewVisuals, areaVisuals, groupVisuals, moveWords,
  sectionReport, SECTION_REPORT, reportName,
  withReportDataPoints, insightHeadline, insightTarget, insightReport, kpiChange, kpiOf, insightKpi, findBIArea, tabLinks,
  overviewKpiKeys, findDataPoint, fmtValue, catalogueAddress, productScores, sharesHomeKey, OVERVIEW, isOpenArea, FACT_GUIDE,
} from "../src/analytics/insightsBI.ts";
import { siteLabels, siteLabel } from "../src/arion/siteLabel.ts";
import { demoArgusDetail, argusDetailFrom } from "../src/analytics/argusDetail.ts";
import { demoArgusMetrics, argusMetricsFrom, buildArgusDashboards } from "../src/analytics/argusDashboards.ts";
import { buildIntelligenceMirror, ARION_MIRROR, SPARK_MIRROR, OLIVER_MIRROR, ARGUS_MIRROR } from "../src/analytics/intelligenceMirror.ts";
import { demoSparkMetrics } from "../src/analytics/sparkDashboards.ts";
import { demoSparkDetail } from "../src/analytics/sparkDetail.ts";
import { demoOliverMetrics } from "../src/analytics/oliverDashboards.ts";
import { demoOliverDetail } from "../src/analytics/oliverDetail.ts";
import { readMenus } from "../scripts/gen-help-index.mjs";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const ARION = JSON.parse(read("test/fixtures/arion-insights-metrics.json"));
const SEED = "insights-bi";

// STELLA is oliver-api's answer in test/fixtures/stella-insights-detail.json (D-177, synthetic, August 2026),
// as its page reads it (withReportDataPoints). ARGUS is built as its page builds it, every product beside it.
const STELLA = JSON.parse(read("test/fixtures/stella-insights-detail.json"));
// ARGUS reads the products' REAL payloads only (round 3). A business with all three
// products: ARION's fixture, and SPARK's and OLIVER's series standing in for
// LUMEN's answer, as the hook keeps it (series and detail, no month names, which
// end in the month of NOW, as LUMEN's window does).
const NOW = new Date(Date.UTC(2026, 9, 15));
const asServed = (p) => ({ source: "prod", metrics: p.metrics, detail: p.detail });
const SPARK_REAL = asServed({ ...demoSparkMetrics(SEED), detail: demoSparkDetail(SEED) });
const OLIVER_REAL = asServed({ ...demoOliverMetrics(SEED), detail: demoOliverDetail(SEED) });
const DATA = {
  arion: arionData(ARION, { seed: SEED, sparkPayload: null, oliverPayload: null }),
  spark: sparkData(null, { demo: true, seed: SEED, arionPayload: null, oliverPayload: null }),
  oliver: oliverData(null, { demo: true, seed: SEED, arionPayload: null, sparkPayload: null }),
};
{
  const st = stellaData(STELLA.detail);
  DATA.stella = { ...st, model: withReportDataPoints(st.model) };
  DATA.argus = argusData({ seed: SEED, arionPayload: ARION, sparkPayload: SPARK_REAL, oliverPayload: OLIVER_REAL, others: [DATA.arion.model, DATA.spark.model, DATA.oliver.model, st.model], now: NOW });
}
const DETAILS = {
  arion: [ARION.detail, buildIntelligenceMirror(ARION, ARION_MIRROR).detail],
  spark: [demoSparkDetail(SEED), buildIntelligenceMirror({ ...demoSparkMetrics(SEED), detail: demoSparkDetail(SEED) }, SPARK_MIRROR).detail],
  oliver: [demoOliverDetail(SEED), buildIntelligenceMirror({ ...demoOliverMetrics(SEED), detail: demoOliverDetail(SEED) }, OLIVER_MIRROR).detail],
  stella: [STELLA.detail],
  argus: (() => {
    const src = { arion: ARION, spark: SPARK_REAL, oliver: OLIVER_REAL };
    const metrics = argusMetricsFrom(src, NOW);
    const detail = argusDetailFrom(src, metrics.months, NOW);
    return [detail, buildIntelligenceMirror({ ...metrics, detail }, ARGUS_MIRROR).detail];
  })(),
};
/** The products the engine scores (STELLA has reports and its statements' numbers, no score yet). */
const SCORED = ["arion", "spark", "oliver", "argus"];
/** The first three on the BI pages (their menus are the Insights dropdown; the guide covers every metric they score). */
const FIRST3 = ["arion", "spark", "oliver"];
/** The levels each product has: STELLA's Overview and Trends are one key, and it has no Intelligence. */
const GROUPS = (p) => (p === "stella" ? [] : ["trends", "intelligence"]);
const at = (product, key, search = "") => parseBIAddress(INSIGHTS_KEYS[product][key], search);
const EM = String.fromCharCode(0x2014);

// ── the page, rendered (react-dom/server, as the other page tests do) ──────
const esbuild = createRequire(path.join(ROOT, "package.json"))("esbuild");
const stub = {
  name: "stub-access",
  setup(b) {
    b.onResolve({ filter: /hooks\/useProductAccess$/ }, () => ({ path: "useProductAccess", namespace: "stub" }));
    b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export function useProductAccess(){ return { payload: null }; }", loader: "js" }));
  },
};
const built = await esbuild.build({
  stdin: {
    contents: `
      import { createElement } from "react";
      import { renderToStaticMarkup } from "react-dom/server.browser";
      import { MemoryRouter } from "react-router-dom";
      import { InsightsBIView } from "./src/components/insights/InsightsBI.tsx";
      export { band, bandDotColor } from "./src/components/insights/insightsParts.tsx";
      export const render = (props, at) => renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [at || "/"] }, createElement(InsightsBIView, props)));
    `,
    resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
  },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
  plugins: [stub],
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
});
const ui = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text, "utf8").toString("base64")}`);
const draw = (p, a, extra = {}) => ui.render({ data: DATA[p], address: a, answers: {}, ...extra });
const hrefs = (html) => new Set([...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&")));
const count = (html, re) => (html.match(re) || []).length;

// ── 1 ──────────────────────────────────────────────────────────────────────
describe("1. the colors (decided with Brandon, 11 Nov 2026)", () => {
  test("round 2 (Brandon 11 Nov 2026): softer, brighter product tints for data, Core Blue 80% the contrast series, gray for the comparison", () => {
    assert.deepEqual([...BI_DATA_COLORS.arion.marks], ["#5AB4E6", "#3D6E80", "#A6D6F1"]);
    assert.deepEqual([...BI_DATA_COLORS.spark.marks], ["#F7AE7A", "#3D6E80", "#FBD3B5"]);
    assert.deepEqual([...BI_DATA_COLORS.oliver.marks], ["#F2C230", "#3D6E80", "#F8DD86"]);
    assert.deepEqual([...BI_DATA_COLORS.stella.marks], ["#DE7CB0", "#3D6E80", "#EEB6D3"]);
    assert.deepEqual([...BI_DATA_COLORS.argus.marks], ["#3D6E80", "#B5D84A", "#A8CDD8"]);
    assert.equal(BI_DATA_COLORS.spark.line, "#F39A62", "SPARK's line is a soft apricot, never the Coral Red #E64A28");
    for (const c of ["#F19B89", "#F29B85", "#E64A28", "#A8321A"]) assert.ok(![BI_DATA_COLORS.spark.line, ...BI_DATA_COLORS.spark.marks].includes(c), `SPARK series ${c} reads as red`);
    for (const p of BI_PRODUCTS) assert.ok(![BI_DATA_COLORS[p].line, ...BI_DATA_COLORS[p].marks].map((c) => c.toUpperCase()).includes("#E64A28"), p);
    assert.equal(BI_COMPARE_GRAY, "#B4BBC9");
  });
  test("a plain data series is never a red-looking or a green-looking shade (red and green mean bad and good)", () => {
    const hsl = (hex) => {
      const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
      if (!d) return { h: 0, s: 0, l };
      const sat = d / (1 - Math.abs(2 * l - 1));
      let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h = (h * 60 + 360) % 360;
      return { h, s: sat, l };
    };
    const delta = [DELTA_COLORS.up, DELTA_COLORS.down, INSIGHT_COLORS.well, "#E64A28"].map(hsl);
    for (const p of BI_PRODUCTS) for (const c of [BI_DATA_COLORS[p].line, ...BI_DATA_COLORS[p].marks]) {
      const x = hsl(c);
      const red = (x.h >= 345 || x.h <= 16) && x.s > 0.45 && x.l < 0.62;
      const green = x.h >= 95 && x.h <= 175 && x.s > 0.35;
      assert.ok(!red, `${p} ${c} reads as red`);
      assert.ok(!green, `${p} ${c} reads as green`);
      for (const d of delta) assert.ok(Math.abs(x.h - d.h) > 6 || Math.abs(x.l - d.l) > 0.12, `${p} ${c} is too close to a good/bad color`);
    }
  });
  test("Doing well is green; Focus is the warning amber family; Major focus the strongest amber", () => {
    assert.equal(INSIGHT_COLORS.well, DELTA_COLORS.up);
    assert.equal(INSIGHT_COLORS.focusFill, "#F2A93B");
    assert.equal(INSIGHT_COLORS.focusMark, "#C47A00");
    assert.equal(INSIGHT_COLORS.focus, "#9A5B00");
    assert.equal(INSIGHT_COLORS.major, "#7A4500");
    assert.deepEqual([INSIGHT_COLORS.focusFill, INSIGHT_COLORS.focusMark, INSIGHT_COLORS.focus, INSIGHT_COLORS.major], [WARNING_COLORS.fill, WARNING_COLORS.mark, WARNING_COLORS.text, WARNING_COLORS.strong]);
  });
  test("the pages draw with the shared colors; the chrome goes through brandColor (IA chrome on IA, IDA on IDA)", () => {
    const src = read("src/components/insights/InsightsBI.tsx");
    assert.match(src, /import \{ BI_COMPARE_GRAY, BI_DATA_COLORS, DELTA_COLORS, INSIGHT_COLORS \} from "\.\.\/\.\.\/config\/chartPalette"/);
    assert.match(src, /const ACCENT = brandColor\("#EF6C33"\);/);
    assert.match(src, /const CHROME = brandColor\("#0C4A60"\);/);
    // 20 Nov 2026 (Brandon, production: "why IA says"): the panel is the AI talking, IDA says on every
    // address, as the approved mockup draws it; the chrome colors stay the address's (D-ARION-INSIGHTS-IA-SAYS).
    assert.match(src, /const WHO = IDA_NAME;/, "IDA says on every address");
    for (const amber of ["#F2A93B", "#C47A00", "#9A5B00", "#7A4500"]) assert.doesNotMatch(src + read("src/components/insights/biCharts.tsx"), new RegExp(amber, "i"));
  });
});

// ── 2 ──────────────────────────────────────────────────────────────────────
describe("2. the score-band dot is band()'s bands: 80+ green, 65-79 yellow, 45-64 orange, under 45 red", () => {
  test("every score 0 to 100", () => {
    const want = { Excellent: BAND_DOT_COLORS.green, Good: BAND_DOT_COLORS.yellow, Fair: BAND_DOT_COLORS.orange, "Needs work": BAND_DOT_COLORS.red };
    for (let s = 0; s <= 100; s++) assert.equal(ui.bandDotColor(s), want[ui.band(s).label], `score ${s}`);
    assert.equal(ui.bandDotColor(null), BAND_DOT_COLORS.none);
  });
});

// ── 3 ──────────────────────────────────────────────────────────────────────
describe("3. deriveInsights read as Doing well, Focus and Major focus; the IDA says section", () => {
  for (const p of SCORED) {
    for (const g of ["trends", "intelligence"]) {
      test(`${p} ${g}: drops are Focus, wins are Doing well, the text is the model's own, each with its data point`, () => {
        const areas = DATA[p].model[g];
        const gi = groupInsights(areas);
        let n = 0;
        for (const area of areas) {
          const pairs = area.score == null ? [] : deriveInsights(area.dash, { maxPriorities: 99, max: 99 });
          const byId = new Map(pairs.map((x) => [`${area.group}:${area.key}:${x.id}`, x]));
          const { well, focus } = gi[area.key];
          assert.equal(well.length + focus.length, pairs.length, `${area.key} lost or invented an insight`);
          for (const it of [...well, ...focus]) {
            const x = byId.get(it.id);
            assert.ok(x, it.id);
            assert.equal(it.kind === "well", !x.priority);
            assert.equal(it.text, plainWords(x.insight));
            assert.ok(it.dp, `${it.id} has no data point`);
            n++;
          }
        }
        assert.ok(n > 0, "no insights at all");
      });
      test(`${p} ${g}: at most ${MAJOR_AREAS} Major items, each the biggest drop of its area`, () => {
        const areas = DATA[p].model[g];
        const gi = groupInsights(areas);
        const majors = areas.flatMap((a) => gi[a.key].focus.filter((f) => f.kind === "major"));
        assert.ok(majors.length <= MAJOR_AREAS);
        assert.equal(new Set(majors.map((m) => m.area.key)).size, majors.length, "two Major items in one area");
      });
      test(`${p} ${g}: IDA says shows three to five of each where the data has them, one per data point, Major first`, () => {
        const areas = DATA[p].model[g];
        const gi = groupInsights(areas);
        const ins = panelInsights(areas, gi);
        const all = areas.flatMap((a) => [...gi[a.key].well, ...gi[a.key].focus]);
        const distinct = (list) => new Set(list.map((i) => i.dp.key)).size;
        for (const k of ["well", "focus"]) {
          const avail = distinct(all.filter((i) => (k === "well" ? i.kind === "well" : i.kind !== "well")));
          assert.equal(ins[k].length, Math.min(PANEL_MAX, avail), `${k}: ${ins[k].length} of ${avail}`);
          assert.equal(distinct(ins[k]), ins[k].length, `${k}: a data point twice`);
        }
        const firstNonMajor = ins.focus.findIndex((f) => f.kind !== "major");
        if (firstNonMajor >= 0) assert.ok(ins.focus.slice(firstNonMajor).every((f) => f.kind !== "major"), "Major items come first");
      });
    }
  }
  test("the three products' Overviews each have at least three of each on the fixtures (Brandon: 3 to 5)", () => {
    for (const p of FIRST3) {
      const ins = panelInsights(DATA[p].model.trends, groupInsights(DATA[p].model.trends));
      assert.ok(ins.well.length >= 3 && ins.well.length <= 5, `${p} well ${ins.well.length}`);
      assert.ok(ins.focus.length >= 3 && ins.focus.length <= 5, `${p} focus ${ins.focus.length}`);
    }
  });
  test("an area with no score has no insights, and its section says so", () => {
    const social = DATA.arion.model.trends.find((a) => a.key === "social_presence");
    assert.equal(social.score, null);
    assert.deepEqual(groupInsights(DATA.arion.model.trends).social_presence, { well: [], focus: [] });
    const html = draw("arion", at("arion", "trends", "?area=social_presence"));
    assert.match(html, /This area has no score yet, so there is nothing to call out\./);
  });
  test("a move is said as an owner reads it: points for rates and scores, places for positions, % for the rest", () => {
    assert.equal(moveWords({ current: 82, series: [70, 70, 80, 82], format: "score", higherIsBetter: true }).words, "up 8.7 points");
    assert.equal(moveWords({ current: 120, series: [100, 100, 100, 120], format: "number", higherIsBetter: true }).words, "up 20%");
    assert.equal(moveWords({ current: 8.9, series: [10, 10.4, 10.8, 8.9], format: "position", higherIsBetter: false }).words, "from 10.4 to 8.9");
    assert.equal(moveWords({ current: 0, series: [5, 5, 5, 0], format: "number", higherIsBetter: true }).words, "down to zero");
  });
});

// ── 4 ──────────────────────────────────────────────────────────────────────
// "credits" is banned as the usage word; a trial balance's "debits ... credits" is the accounting word STELLA's statements must use.
const BANNED = [new RegExp(EM), /\btenant/i, /(?<!debits\b[^|;]{0,60})\bcredits\b/i];
describe("4. What this means: every metric explained, every Focus item says what to do", () => {
  const keys = new Set();
  for (const p of FIRST3) for (const area of allAreas(DATA[p].model)) for (const s of area.dash.sections) for (const dp of s.dataPoints) keys.add(dp.key);
  test(`every metric ARION, SPARK and OLIVER score has a guide entry (${keys.size} metrics)`, () => {
    const missing = [...keys].filter((k) => !METRIC_GUIDE[k]);
    assert.deepEqual(missing, []);
    for (const [k, g] of Object.entries(METRIC_GUIDE)) {
      for (const f of ["why", "small", "strategy"]) {
        assert.ok(g[f] && g[f].length > 20, `${k}.${f}`);
        for (const b of BANNED) assert.doesNotMatch(g[f], b, `${k}.${f}`);
      }
    }
  });
  test("RECS (insightGen) is the guide's small change, so a Focus item's advice and its 'Try a small change' agree", () => {
    for (const [k, g] of Object.entries(METRIC_GUIDE)) assert.equal(RECS[k], g.small);
  });
  test("each item's popup: what it is, what the change means, and for Focus both actions", () => {
    for (const p of BI_PRODUCTS) for (const g of ["trends", "intelligence"]) {
      const areas = DATA[p].model[g];
      for (const a of [undefined, at(p, "home"), at(p, "home", "?cmp=yoy&range=1")]) {
      const gi = groupInsights(areas, a);
      for (const it of areas.flatMap((x) => [...gi[x.key].well, ...gi[x.key].focus])) {
        const m = insightMeaning(it, p.toUpperCase(), a);
        assert.ok(m.why.length > 20, it.id);
        assert.ok(m.change.length >= 2, it.id);
        assert.ok(m.guide.small && m.guide.strategy, it.id);
        for (const t of [m.title, m.what, m.why, ...m.change, m.keep]) for (const b of BANNED) assert.doesNotMatch(t, b, `${it.id}: ${t}`);
      }
      }
    }
  });
  test("Core Web Vitals is explained in plain words (Brandon's example: 'no one knows what that is')", () => {
    assert.match(METRIC_GUIDE.cwv_pass.why, /Google's three checks on real visitors' experience/);
  });
  test("the product note says good or bad, by the metric's own direction", () => {
    assert.equal(productNote({ who: "OLIVER", label: "Outstanding Receivables", changePct: -12, higherIsBetter: false, against: "vs previous period" }).tone, "good");
    assert.equal(productNote({ who: "SPARK", label: "Open Rate", changePct: -4, points: -1.2, format: "percent", higherIsBetter: true, against: "vs previous period" }).text, "SPARK: Open Rate is worth a look, down 1.2 points vs previous period.");
    assert.equal(productNote({ who: "ARION", label: "Average Position", changePct: -8, format: "position", from: 10.4, to: 8.9, higherIsBetter: false, against: "vs previous period" }).tone, "good");
    assert.equal(productNote({ who: "ARION", label: "Search Clicks", changePct: null, higherIsBetter: true, against: "x" }).tone, "none");
  });
});

// ── 5 ──────────────────────────────────────────────────────────────────────
describe("5. windows read only what the series holds", () => {
  const s = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120];
  test("the latest month against the month before; three and six months against the ones before", () => {
    const w = windowRead(s, 1, "prev");
    assert.equal(w.cur, 120); assert.equal(w.prev, 110);
    assert.equal(windowRead(s, 3, "prev").prev, 80);
    const six = windowRead(s, 6, "prev");
    assert.equal(six.cur, 95); assert.equal(six.prev, 35);
  });
  test("a compare the data cannot hold is left blank, not guessed", () => {
    assert.equal(compareFits(12, 12, "prev"), false);
    assert.equal(compareFits(12, 1, "yoy"), false);
    assert.equal(compareFits(13, 1, "yoy"), true);
    const w = windowRead(s, 12, "prev");
    assert.equal(w.prev, null); assert.equal(w.changePct, null);
  });
  test("the KPI tiles leave the change blank when the compare does not fit", () => {
    const area = DATA.spark.model.trends[0];
    const tiles = areaKpis(area, at("spark", "trends", `?area=${area.key}&range=12`));
    assert.ok(tiles.length);
    for (const t of tiles) if (!t.unmeasured) assert.equal(t.changePct, null, t.label);
  });
});

// ── 6 ──────────────────────────────────────────────────────────────────────
describe("6. the menu: Insights is the last group, a dropdown of Overview, Trends and Intelligence", () => {
  const MENUS = readMenus();
  for (const p of FIRST3) {
    test(p, () => {
      const groups = MENUS[p].groups;
      const last = groups[groups.length - 1];
      assert.equal(last.label, "Insights");
      assert.equal(last.collapsible, true);
      // 16 Nov 2026 (IDA as your manager, question 18): each product's plan page is the row after Intelligence.
      // 17 Nov 2026: the plan titles are src/lib/managerNames.ts's (Digital Brand Strategy, Growth Strategy, Operations Strategy).
      const PLAN = { arion: ["Digital Brand Strategy", "arion_ia_insights_presence_plan"], spark: ["Growth Strategy", "spark_ia_insights_growth_plan"], oliver: ["Operations Strategy", "oliver_ia_insights_office_plan"] }[p];
      const shown = last.items.filter((i) => !i.merged);
      assert.deepEqual(shown.map((i) => i.label), ["Overview", "Trends", "Intelligence", ...(PLAN ? [PLAN[0]] : [])]);
      assert.deepEqual(shown.map((i) => i.key), [INSIGHTS_KEYS[p].home, INSIGHTS_KEYS[p].trends, INSIGHTS_KEYS[p].intelligence, ...(PLAN ? [PLAN[1]] : [])]);
      const reports = last.items.find((i) => i.key === INSIGHTS_KEYS[p].reports);
      assert.ok(reports && reports.merged, "the catalogue keeps its address as a merged row");
    });
  }
});

// ── 7 ──────────────────────────────────────────────────────────────────────
describe("7. three levels, and the old addresses open the matching page", () => {
  for (const p of BI_PRODUCTS) {
    test(`${p}: Overview, Trends and Intelligence are level 1; an area level 2; a report level 3`, () => {
      assert.equal(insightsRedirect(INSIGHTS_KEYS[p].trends, ""), null);
      assert.equal(levelOf(at(p, "home")), 1);
      assert.equal(levelOf(at(p, "trends")), 1);
      if (INSIGHTS_KEYS[p].intelligence) assert.equal(levelOf(at(p, "intelligence")), 1);
      const area = DATA[p].model.trends[0];
      assert.equal(levelOf(at(p, "trends", `?area=${area.key}`)), 2);
      const r = area.sections.flatMap((s) => s.reports)[0];
      if (r) assert.equal(levelOf(at(p, "trends", `?area=${area.key}&report=${r.id}`)), 3);
      assert.equal(levelOf(at(p, "reports")), 3, "the reports key is the full table with every area's reports");
    });
    test(`${p}: every old report address (?area=&tab=&report=) opens that report as a full table`, () => {
      for (const e of reportEntries(DATA[p].model)) {
        const a = parseBIHref(e.href);
        assert.equal(levelOf(a), 3);
        assert.equal(a.area, e.area.key); assert.equal(a.report, e.report.id); assert.equal(a.group, e.area.group);
        assert.equal(biHref(parseBIHref(biHref(reportAddress(a, e.area, e.report)))), biHref(reportAddress(a, e.area, e.report)));
      }
    });
  }
  test("SPARK Attribution still opens Lead Pipeline", () => {
    const a = parseBIHref(insightsRedirect("spark_attribution", ""));
    assert.deepEqual([a.product, a.group, a.area], ["spark", "trends", "lead_pipeline"]);
  });
  test("the range, compare, filters, metric and row are in the address and round-trip; defaults are left out", () => {
    for (const href of [
      "/app/services/spark_ia_insights_trends?area=lead_pipeline&report=spark_lead_sources&item=Referral&range=12&cmp=yoy&fa=Referral",
      "/app/services/arion_ia_insights_trends?area=search_visibility&m=gsc_clicks&range=6",
      "/app/services/arion_ia_insights_health?sel=content",
      "/app/services/oliver_ia_insights_reports?report=oliver_invoice_aging&g=trends",
    ]) assert.equal(biHref(parseBIHref(href)), href);
    assert.equal(biHref(parseBIHref("/app/services/spark_ia_insights_trends?range=3&cmp=prev")), "/app/services/spark_ia_insights_trends");
  });
});

// ── 8 ──────────────────────────────────────────────────────────────────────
function walk(model, product) {
  const start = parseBIAddress(INSIGHTS_KEYS[product].home, "");
  const seen = new Set([biHref(start)]);
  const reports = new Set();
  const depth = new Map([[biHref(start), 0]]);
  const queue = [start];
  while (queue.length) {
    const a = queue.shift();
    for (const l of biLinksAt(model, a)) {
      const b = parseBIHref(l.href);
      assert.ok(b, `${l.href} is not an Insights address`);
      if (b.product !== product) continue; // ARGUS opens each product's own Insights
      if (b.report) reports.add(`${b.report}`);
      const k = biHref(b);
      if (b.item || seen.has(k)) continue;
      seen.add(k);
      depth.set(k, depth.get(biHref(a)) + 1);
      queue.push(b);
    }
  }
  return { reports, depth };
}

const REACHED = {};
describe("8. every report the old catalogue held is reachable in the new tree", () => {
  for (const p of BI_PRODUCTS) {
    test(`${p}: every report id, from the Overview through an area to its full-table list`, () => {
      const model = DATA[p].model;
      const old = new Set(reportEntries(model).map((e) => e.report.id));
      // ARGUS holds only the reports real numbers fill (round 3): Impressions by channel, Leads by source and their three Intelligence reads.
      assert.ok(old.size >= (FIRST3.includes(p) ? 20 : p === "argus" ? 5 : 10), `${p} has only ${old.size} reports`);
      assert.deepEqual(orphanReports(allAreas(model), ...DETAILS[p]).map((r) => r.id), [], "a report is in no area");
      const { reports } = walk(model, p);
      assert.deepEqual([...old].filter((id) => !reports.has(id)), [], `${p}: reports the new pages cannot reach`);
      REACHED[p] = { old: old.size, now: [...reports].filter((id) => old.has(id)).length };
    });
    test(`${p}: each area's full-table list holds every report of the area; the reports key holds every report`, () => {
      const model = DATA[p].model;
      for (const area of allAreas(model)) {
        const r = area.sections.flatMap((s) => s.reports)[0];
        if (!r) continue;
        const a = reportAddress(parseBIAddress(INSIGHTS_KEYS[p].home, ""), area, r);
        // The open report is drawn as text (not a link to itself); every other report of the area is a link.
        const listed = biLinksAt(model, a).filter((l) => l.kind === "list" && l.report && l.area === area).map((l) => l.report.id);
        assert.deepEqual([...listed, r.id].sort(), area.sections.flatMap((s) => s.reports.map((x) => x.id)).sort(), area.key);
      }
      const all = biLinksAt(model, at(p, "reports")).filter((l) => l.kind === "list" && l.report);
      assert.equal(all.length, reportEntries(model).length - 1, "every report but the open one");
    });
  }
  // Defect found clicking the IDA release candidate on dev: the Keyword Rankings
  // row under Reports in this area opened Competitive Share of Voice (the
  // section's first report by label), not the report its name says.
  test("a section row in Reports in this area opens the report its name says (Keyword Rankings opens Keyword rankings)", () => {
    const model = DATA.arion.model;
    const a = at("arion", "trends", "?area=search_visibility");
    const row = biLinksAt(model, a).find((l) => l.kind === "report" && l.label === "Keyword Rankings");
    assert.ok(row, "the Keyword Rankings row");
    assert.equal(row.report.id, "keyword_movement");
    const opened = parseBIHref(row.href);
    assert.equal(opened.report, "keyword_movement");
    assert.equal(levelOf(opened), 3);
    // The rendered row links there, and the level 3 view it opens is Keyword rankings, selected in the Keyword Rankings section.
    const html2 = draw("arion", a);
    const tag = (html2.match(/<a[^>]*data-bi-section="keyword_rankings"[^>]*>/) || [])[0];
    assert.ok(tag, "the rendered Keyword Rankings row");
    assert.equal(tag.match(/href="([^"]+)"/)[1].replace(/&amp;/g, "&"), row.href);
    const html3 = draw("arion", opened, {});
    assert.match(html3, /<h1[^>]*>Keyword rankings<em[^>]*>Trends, Search Visibility, Keyword Rankings<\/em>/);
    assert.match(html3, /data-bi-list="keyword_movement" aria-current="page"/);
    assert.doesNotMatch(html3, /data-bi-list="share_of_voice" aria-current="page"/);
  });
  for (const p of BI_PRODUCTS) {
    test(`${p}: every section row opens a report of that section; a section of several reports opens its name match or its chosen report`, () => {
      const model = DATA[p].model;
      const words = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      const home = parseBIAddress(INSIGHTS_KEYS[p].home, "");
      for (const area of allAreas(model)) {
        const rows = biLinksAt(model, areaAddress(home, area)).filter((l) => l.kind === "report");
        for (const s of area.sections.filter((x) => x.reports.length)) {
          const key = `${area.key}.${s.key}`;
          const row = rows.find((l) => l.label === s.label);
          assert.ok(row, `${key}: no row`);
          assert.ok(s.reports.some((r) => r.id === row.report.id), `${key} opens ${row.report.id}, not one of its reports`);
          assert.equal(parseBIHref(row.href).report, row.report.id);
          assert.equal(row.report.id, sectionReport(area, s).id);
          const nameMatch = s.reports.find((r) => words(reportName(r)) === words(s.label));
          if (nameMatch) assert.equal(row.report.id, nameMatch.id, `${key}: a report named as the section opens`);
          else if (s.reports.length > 1) {
            assert.ok(SECTION_REPORT[key], `${key} holds ${s.reports.length} reports and has no chosen report (add it to SECTION_REPORT)`);
            assert.equal(row.report.id, SECTION_REPORT[key], `${key}: the chosen report opens`);
          }
        }
      }
    });
  }
  test("every SECTION_REPORT entry names a section that exists and a report the payloads carry (the fixtures, or REPORT_NOTES for live-only reports)", () => {
    const sections = new Set();
    const where = new Map();
    for (const p of BI_PRODUCTS) for (const area of allAreas(DATA[p].model)) for (const s of area.sections) {
      sections.add(`${area.key}.${s.key}`);
      for (const r of s.reports) where.set(r.id, `${area.key}.${s.key}`);
    }
    for (const [key, id] of Object.entries(SECTION_REPORT)) {
      assert.ok(sections.has(key), `${key}: no such section`);
      assert.ok(where.has(id) || REPORT_NOTES[id], `${key}: ${id} is no report`);
      if (where.has(id)) assert.equal(where.get(id), key, `${id} is filed under ${where.get(id)}, not ${key}`);
    }
  });
  test("a section opens its chosen report when the live payload adds reports that sort first (OLIVER Revenue on dev: Discount Codes sorted above Revenue by Service Line)", () => {
    const area = DATA.oliver.model.trends.find((x) => x.key === "revenue_cash");
    const sec = area.sections.find((s) => s.key === "revenue");
    const coupons = { ...sec.reports[0], id: "oliver_coupons", label: "Discount Codes and What They Are Costing" };
    const live = { ...sec, reports: [coupons, ...sec.reports] };
    assert.equal(sectionReport(area, live).id, "oliver_revenue_by_service");
    const growth = DATA.spark.model.trends.find((x) => x.key === "contact_health");
    const g = growth.sections.find((s) => s.key === "growth");
    const scoring = { ...g.reports[0], id: "spark_contact_scoring", label: "Contacts by Engagement Score" };
    assert.equal(sectionReport(growth, { ...g, reports: [scoring, ...g.reports] }).id, "spark_contact_sources");
  });
  test("the counts, old catalogue vs new tree (equal)", () => {
    for (const p of BI_PRODUCTS) assert.ok(REACHED[p] && REACHED[p].now === REACHED[p].old, `${p}: ${JSON.stringify(REACHED[p])}`);
    console.log(`# reports reachable (old catalogue -> new tree): ${BI_PRODUCTS.map((p) => `${p} ${REACHED[p].old} -> ${REACHED[p].now}`).join(", ")}`);
  });
});

// ── 9 ──────────────────────────────────────────────────────────────────────
describe("9. the pages draw the mockup's rows and Brandon's five changes", () => {
  for (const p of BI_PRODUCTS) {
    const model = DATA[p].model;
    test(`${p} Overview (level 1): row A, slicers, KPI band, IDA says (Doing well and Focus), six visuals, each with What is this and a note`, () => {
      const a = at(p, "home");
      const html = draw(p, a);
      const order = [...(p === "stella" ? [] : ['data-tour="insights-tabs"']), 'data-tour="insights-slicers"', 'data-tour="insights-kpis"', 'data-tour="insights-ida-says"', 'data-tour="insights-visuals"'];
      const idx = order.map((x) => html.indexOf(x));
      for (let i = 0; i < idx.length; i++) assert.ok(idx[i] >= 0, `${order[i]} missing`);
      for (let i = 1; i < idx.length; i++) assert.ok(idx[i - 1] < idx[i], `${order[i - 1]} is not before ${order[i]}`);
      // 7 Dec 2026 (Brandon: STELLA Insights "should be exactly like the other insights"): every product is scored.
      assert.equal(count(html, /data-bi-kpi="/g), 6, "the KPI band: the score and five numbers, on every product");
      assert.match(html, /data-bi-kpi="score"/);
      const ins = panelInsights(model.trends, groupInsights(model.trends, a));
      assert.equal(count(html, /data-bi-insight="well"/g), ins.well.length);
      assert.equal(count(html, /data-bi-insight="(focus|major)"/g), ins.focus.length);
      assert.equal(count(html, />What this means</g), ins.well.length + ins.focus.length, "change 3: every item opens What this means");
      assert.equal(count(html, />What to do</g), ins.focus.length, "change 4: Focus items, and only they, say what to do");
      const v = overviewVisuals(model, a);
      assert.equal(v.length, 6, `${p}: ${v.map((x) => x.title).join(", ")}`);
      assert.equal(count(html, /data-bi-visual="/g), 6);
      assert.equal(count(html, /data-bi-whatis/g), 6, "change 5: What is this on every chart");
      assert.equal(count(html, /data-bi-note="/g), 6, "change 5: a product note on every chart");
      assert.match(html, new RegExp(`${model.name}: `), "the note is the product's");
      assert.match(html, /says<\/h2>/);
      const on = hrefs(html);
      for (const l of biLinksAt(model, a).filter((x) => x.kind === "tab" || x.kind === "list")) assert.ok(on.has(l.href), `${l.label} not drawn`);
    });
    for (const g of GROUPS(p)) {
      test(`${p} ${g} (level 1): a small chart per area that opens it, IDA says for the group`, () => {
        const a = at(p, g);
        const html = draw(p, a);
        const areas = model[g];
        const v = groupVisuals(areas, a, g);
        assert.ok(v.length >= Math.min(6, areas.length));
        assert.match(html, /data-tour="insights-ida-says"/);
        assert.equal(count(html, /data-bi-visual="/g), Math.min(6, v.length));
      });
    }
    test(`${p} area (level 2): area switch, KPIs, IDA says for the area, up to six visuals, its reports by section`, () => {
      const area = model.trends.find((x) => areaDimensions(x).length >= 1 && (x.score != null || p === "stella"));
      const a = at(p, "trends", `?area=${area.key}`);
      const html = draw(p, a);
      assert.match(html, /<select[^>]*aria-label="Area"/);
      assert.match(html, /data-bi-back/, "Back at the top left");
      const v = areaVisuals(area, undefined, model, a).visuals;
      assert.ok(v.length >= 4 && v.length <= 6, `${area.key}: ${v.length}`);
      assert.equal(count(html, /data-bi-visual="/g), v.length);
      assert.equal(count(html, /data-bi-note="/g), v.length);
      const on = hrefs(html);
      for (const l of biLinksAt(model, a).filter((x) => x.kind === "report")) assert.ok(on.has(l.href), `section ${l.label} not drawn`);
      assert.match(html, /data-bi-pick=/, "a bar or slice filters the page");
    });
    test(`${p} a filter (level 2): its chip, the clicked chart narrows, the note says the rest is the whole area`, () => {
      const area = model.trends.find((x) => areaDimensions(x).length >= 1);
      const d = areaDimensions(area)[0];
      const v = d.values[0];
      const html = draw(p, at(p, "trends", `?area=${area.key}&fa=${encodeURIComponent(v)}`));
      assert.match(html, /data-bi-chip/);
      assert.match(html, /data-bi-filter-note/);
      assert.deepEqual(reportRows(d.primary, at(p, "trends", `?area=${area.key}`), [{ dim: d, value: v }]).map((r) => r.name), [v]);
    });
    test(`${p} a report (level 3): the full table with search, filter, sort and export, every report of the area on the left`, () => {
      const e = reportEntries(model).find((x) => x.report.items.length >= 2 && x.report.kind !== "feed");
      const a = parseBIHref(e.href);
      const html = draw(p, a);
      assert.match(html, new RegExp(`data-bi-table="${e.report.id}"`));
      assert.match(html, /data-bi-table-search/);
      assert.match(html, /data-bi-export/);
      assert.match(html, /aria-sort=/);
      assert.match(html, /data-bi-whatis/, "change 5: What is this on every report");
      assert.match(html, /data-bi-note="/, "change 5: a product note on every report");
      assert.equal(count(html, /data-bi-row="/g), e.report.items.length);
      for (const r of e.area.sections.flatMap((s) => s.reports)) assert.match(html, new RegExp(`data-bi-list="${r.id}"`));
      const detail = draw(p, { ...a, item: e.report.items[0].name });
      assert.match(detail, /data-bi-popup="Row detail"/);
      assert.match(detail, /data-bi-show-only|data-bi-show-only-off/);
    });
  }
  test("the reports key lists every report of every area, and More reports (SPARK's merged pages)", () => {
    const html = draw("spark", at("spark", "reports"), { extraReports: [{ id: "alerts", label: "Alerts: when something moves sharply", href: "/app/services/spark_anomaly_alerts" }] });
    for (const e of reportEntries(DATA.spark.model)) assert.match(html, new RegExp(`data-bi-list="${e.report.id}"`));
    assert.match(html, /data-bi-more="alerts"/);
    assert.ok(hrefs(html).has("/app/services/spark_anomaly_alerts"));
  });
  test("Keyword Movement reads 'Keyword rankings' (the mockup's name) and its top list sorts by places climbed", () => {
    const area = DATA.arion.model.trends.find((x) => x.key === "search_visibility");
    const html = draw("arion", at("arion", "trends", "?area=search_visibility"));
    assert.match(html, /Top keyword moves/);
    const l3 = draw("arion", at("arion", "trends", "?area=search_visibility&report=keyword_movement"));
    assert.match(l3, /Keyword rankings/);
    assert.ok(area);
  });
  test("every chart kind the pages draw has its What is this text", () => {
    for (const k of ["trend", "multi", "forecast", "anomaly", "bars", "donut", "funnel", "columns", "movers", "bullet", "scores", "toplist", "reports", "mini"]) assert.ok(CHART_HELP[k]?.length > 40, k);
  });
  test("the sample pill shows when the numbers are sample data", () => {
    assert.match(draw("oliver", at("oliver", "home"), { sample: true }), /Sample data, not your numbers/);
    assert.doesNotMatch(draw("oliver", at("oliver", "home")), /Sample data, not your numbers/);
  });
  test("the tour hooks the journeys point at are on the pages", () => {
    // SPARK's Overview also draws the Growth scorecard card (16 Nov 2026, overviewExtra).
    const src = read("src/components/insights/InsightsBI.tsx") + read("src/components/insights/GrowthScorecardCard.tsx");
    const journeys = ["arion", "spark", "oliver", "stella", "argus"].map((p) => read(`src/journeys/content/${p}Pages.ts`)).join("\n");
    const used = new Set([...journeys.matchAll(/data-tour=\\"(insights-[a-z-]+)\\"/g)].map((m) => m[1]));
    assert.ok(used.size >= 8, `only ${used.size} Insights hooks in the journeys`);
    for (const h of used) assert.ok(src.includes(`data-tour="${h}"`) || src.includes(`"${h}"`), `the journeys point at ${h}, which the page does not draw`);
  });
  // PBP-44 (28 Nov 2026): the band no longer swipes on a phone (the third tile was cut at the edge);
  // the tiles sit two to a row, the slicers wrap and a visual's footer wraps to two lines.
  test("phone: the KPI band is two to a row, the visuals stack and the page may scroll; desktop never scrolls", () => {
    const src = read("src/components/insights/InsightsBI.tsx");
    assert.doesNotMatch(src, /snap-x snap-mandatory gap-2 overflow-x-auto/);
    assert.match(src, /className=\{mode === "phone" \? "grid grid-cols-2 gap-2" : /);
    assert.match(src, /\$\{mode === "phone" \? "flex-wrap py-1\.5" : "h-\[42px\] overflow-x-auto \[scrollbar-width:none\]"\}/);
    assert.match(src, /mode === "phone" \? "\[&>span:last-child\]:line-clamp-2 \[&>span:last-child\]:whitespace-normal"/);
    assert.match(src, /mode === "phone" \? 1/);
    assert.match(src, /mode === "desk" && height \? \{ height, overflow: "hidden" \}/);
  });
});

// ── 10 ─────────────────────────────────────────────────────────────────────
describe("10. the words on screen: no em dash, never tenant or credits", () => {
  test("every level of every product", () => {
    for (const p of BI_PRODUCTS) {
      const m = DATA[p].model;
      const area = m.trends.find((x) => x.score != null) || m.trends[0];
      const e = reportEntries(m)[0];
      const pages = [draw(p, at(p, "home")), draw(p, at(p, "trends")), ...(INSIGHTS_KEYS[p].intelligence ? [draw(p, at(p, "intelligence"))] : []), draw(p, at(p, "trends", `?area=${area.key}`)), draw(p, parseBIHref(e.href)), draw(p, at(p, "reports"))];
      for (const html of pages) {
        const words = html.replace(/<[^>]+>/g, " | ").replace(/&#x27;/g, "'");
        for (const b of BANNED) assert.doesNotMatch(words, b);
      }
    }
  });
});

// ── 11 ─────────────────────────────────────────────────────────────────────
// Brandon's walk, 11 Nov 2026 (Part 2, 2.2): "when I click see the numbers it
// goes nowhere, dead link ... We need to check all the links to make sure they
// are going to the correct path". Every address of every product, every level:
// no link is the page it is drawn on, and none drops siteId (or any other page
// parameter). Walked twice: the links biLinksAt lists, and every href the
// rendered page draws.
const SITE = "559358DB-0EAE-4F28-B612-7A9FB98BCA4C";
const KEEP = `siteId=${SITE}&month=2026-10&basis=accrual`;
/** Every address of a product: Overview, Trends, Intelligence, every area (both groups), every report, the reports key, both comparisons. */
function everyAddress(p) {
  const m = DATA[p].model;
  const out = [];
  for (const cmp of ["", "&cmp=yoy&range=1"]) {
    const q = `?${KEEP}${cmp}`;
    out.push(at(p, "home", q), at(p, "trends", q), at(p, "reports", q));
    if (INSIGHTS_KEYS[p].intelligence) out.push(at(p, "intelligence", q));
    for (const area of allAreas(m)) {
      const key = area.group === "intelligence" ? "intelligence" : "trends";
      out.push(at(p, key, `${q}&area=${area.key}`));
      for (const r of area.sections.flatMap((s) => s.reports)) out.push(at(p, key, `${q}&area=${area.key}&report=${r.id}`));
    }
    const first = reportEntries(m)[1];
    if (first) out.push(catalogueAddress(at(p, "reports", q), first.area, first.report));
  }
  return out;
}

describe("11. every link lands somewhere else, and keeps siteId and every page parameter (2.2: See the numbers went nowhere)", () => {
  for (const p of BI_PRODUCTS) {
    test(`${p}: biLinksAt at every address: no link is the page itself; every Insights link keeps siteId, month and basis`, () => {
      const m = DATA[p].model;
      let n = 0;
      for (const a of everyAddress(p)) {
        assert.equal(a.keep?.siteId, SITE, "the address reads siteId as a kept parameter");
        const here = biHref(a);
        assert.match(here, new RegExp(`siteId=${SITE}`), `${here} dropped siteId`);
        for (const l of biLinksAt(m, a)) {
          n++;
          if (l.kind !== "menu") assert.notEqual(l.href, here, `${l.kind} "${l.label}" at ${here} is the page itself`);
          const b = parseBIHref(l.href);
          assert.ok(b, `${l.href} is not an Insights address`);
          assert.match(l.href, new RegExp(`siteId=${SITE}`), `${l.kind} "${l.label}" at ${here} dropped siteId`);
          assert.match(l.href, /month=2026-10/, `${l.kind} "${l.label}" dropped month`);
          assert.match(l.href, /basis=accrual/, `${l.kind} "${l.label}" dropped basis`);
          assert.equal(b.compare, a.compare, `${l.label} lost the comparison`);
        }
      }
      assert.ok(n > 100, `${p}: only ${n} links walked`);
    });
    test(`${p}: every href the rendered pages draw: none is the page itself; every Insights one keeps the page parameters`, () => {
      const m = DATA[p].model;
      const addrs = everyAddress(p);
      // Each level once per comparison: Overview, the group pages, two areas, two reports, the reports key.
      const pick = addrs.filter((a, i) => levelOf(a) === 1 || i % 7 === 0);
      for (const a of pick) {
        const here = biHref(a);
        const html = draw(p, a, { extraReports: [] });
        for (const h of hrefs(html)) {
          assert.notEqual(h, here, `${here} draws a link to itself`);
          const b = parseBIHref(h);
          if (!b) continue; // a product page (the records), not an Insights address
          assert.match(h, new RegExp(`siteId=${SITE}`), `${h} (drawn at ${here}) dropped siteId`);
          assert.match(h, /month=2026-10&basis=accrual|basis=accrual/, `${h} dropped the period`);
        }
      }
    });
  }
  test("See the numbers: from a summary it opens the item's area; on the area itself it is the trend popup, not a link to the same page", () => {
    for (const p of SCORED) {
      const m = DATA[p].model;
      const home = at(p, "home", `?${KEEP}`);
      const gi = groupInsights(m.trends, home);
      const items = panelInsights(m.trends, gi);
      for (const it of [...items.well, ...items.focus]) {
        const to = insightTarget(home, it);
        assert.ok(to, it.id);
        const b = parseBIHref(to);
        assert.equal(levelOf(b), 2);
        assert.equal(b.area, it.area.key);
        if (it.dp) assert.equal(b.metric, it.dp.key, "the area opens with the number on its main chart");
        const own = parseBIHref(to);
        assert.ok(isOpenArea(own, it.area));
        assert.equal(insightTarget(own, it), null, `${it.id}: on its own area See the numbers must not link to the page itself`);
      }
      // The rendered area page: Doing well and Focus items open their trend (a button), never a See it link to this page.
      const area = m.trends.find((x) => x.score != null && groupInsights([x], home)[x.key].well.length + groupInsights([x], home)[x.key].focus.length > 0);
      const a = at(p, "trends", `?${KEEP}&area=${area.key}`);
      const html = draw(p, a);
      assert.doesNotMatch(html, /data-bi-see="area"/, `${p} ${area.key}: a See it link on the area's own page`);
      assert.match(html, /data-bi-see="trend"/, `${p} ${area.key}: the item opens its trend`);
    }
  });
  test("the open tab, the open area and the open report are drawn as text, not links to themselves", () => {
    const home = at("spark", "home");
    const html = draw("spark", home);
    assert.match(html, /<span role="tab" aria-selected="true"[^>]*>Overview/);
    const tabs = tabLinks(DATA.spark.model, home);
    assert.deepEqual(tabs.map((t) => [t.label, t.current]), [["Overview", true], ["Trends", false], ["Intelligence", false]]);
    const r = at("spark", "trends", "?area=lead_pipeline&report=spark_lead_sources");
    assert.match(draw("spark", r), /<span data-bi-list="spark_lead_sources" aria-current="page"/);
  });
  test("an area's Back and its funnel never point at the area itself", () => {
    const a = at("arion", "trends", "?area=audience_conversion&m=ga_conversions");
    const html = draw("arion", a);
    assert.ok(!hrefs(html).has(biHref(a)));
  });
});

// ── 12 ─────────────────────────────────────────────────────────────────────
// 2.2c: "it says profile views up 21% but the card ... says 24% so those
// numbers don't align". Doing well and Focus used the engine's baseline (the
// latest month against the three before); the cards, charts and Biggest
// changes the picked comparison. Now every number shown is the picked one.
describe("12. one comparison everywhere: the same metric shows one change at a given address, both comparisons", () => {
  const ADDR = (p) => [at(p, "home"), at(p, "home", "?cmp=yoy&range=1"), at(p, "home", "?range=6"), at(p, "trends"), at(p, "home", "?cmp=yoy&range=3")];
  for (const p of BI_PRODUCTS) {
    test(`${p}: a Doing well or Focus item's change is the KPI card's, the trend popup's and Biggest changes'`, () => {
      const m = DATA[p].model;
      let checked = 0;
      for (const a of ADDR(p)) {
        const gi = groupInsights(m.trends, a);
        const ins = panelInsights(m.trends, gi);
        for (const it of [...ins.well, ...ins.focus]) {
          if (!it.dp) continue;
          const k = insightKpi(it, a);
          const ch = kpiChange(k);
          const head = insightHeadline(it, a);
          assert.ok(head.endsWith(ch.words), `${head} vs ${ch.words}`);
          // The KPI card for the same data point (Overview band) reads the same number.
          const card = findDataPoint(m.trends, it.dp.key);
          if (card) assert.equal(kpiChange(kpiOf(card.area, card.section, card.dp, a)).short, ch.short);
          // An item under Doing well never shows a drop, under Focus never a rise (the picked comparison decides the column).
          if (k.good === true) assert.equal(it.kind, "well", `${head} sits under Focus`);
          if (k.good === false) assert.notEqual(it.kind, "well", `${head} sits under Doing well`);
          // The popup's sentences carry the same change.
          const mean = insightMeaning(it, m.name, a);
          if (ch.short) assert.ok(mean.change.some((c) => c.includes(ch.words)), `${it.id}: the popup says ${mean.change.join(" ")}`);
          checked++;
        }
      }
      if (p !== "stella") assert.ok(checked > 10, `${p}: only ${checked} items checked`);
    });
    test(`${p}: the pages never say "against your 3-month average" (the second baseline is gone)`, () => {
      for (const a of [at(p, "home"), at(p, "trends"), at(p, "trends", `?area=${DATA[p].model.trends[0].key}`)]) {
        const html = draw(p, a);
        assert.doesNotMatch(html, /3-month average/);
        assert.doesNotMatch(html, /three months before/);
      }
    });
  }
  test("the rendered Overview shows the item's number as the card does (Profile Views on ARION, both comparisons)", () => {
    for (const q of ["", "?cmp=yoy&range=1"]) {
      const a = at("arion", "home", q);
      const html = draw("arion", a);
      const m = DATA.arion.model;
      const ins = panelInsights(m.trends, groupInsights(m.trends, a));
      for (const it of [...ins.well, ...ins.focus].filter((x) => x.dp)) {
        const k = insightKpi(it, a);
        assert.ok(html.includes(insightHeadline(it, a).replace(/&/g, "&amp;").replace(/'/g, "&#x27;")), `the headline ${insightHeadline(it, a)} is drawn`);
        if (k.value != null) assert.match(html, new RegExp(`data-bi-insight-value="${it.dp.key}"[^>]*>${fmtEsc(k)}<`), `${it.dp.key} shows its window value`);
      }
    }
  });
  test("the engine's baseline and the picked comparison can differ (the 21% / 24% case), and the page shows the picked one", () => {
    let differ = 0;
    for (const p of SCORED) {
      const a = at(p, "home");
      for (const area of DATA[p].model.trends) for (const s of area.dash.sections) for (const dp of s.dataPoints) {
        if (dp.unmeasured || dp.format === "position") continue;
        const k = kpiOf(area, null, dp, a);
        if (!kpiChange(k).short) continue;
        if (moveWords(dp).words !== kpiChange(k).words) differ++;
      }
    }
    assert.ok(differ > 5, "the fixtures hold numbers whose two readings differ, so the test above means something");
  });
});
function fmtEsc(k) {
  return fmtValueEsc(k.value, k.format);
}
function fmtValueEsc(v, f) {
  return fmtValue(v, f).replace(/[$.*+?^{}()|[\]\\]/g, "\\$&");
}

// ── 13 ─────────────────────────────────────────────────────────────────────
describe("13. click a card for its trend (Brandon: 'click the card and then like the modal comes up with the actual ... trends over time')", () => {
  for (const p of BI_PRODUCTS) {
    test(`${p}: every KPI card on every level is a button that opens its trend, never a link away`, () => {
      const m = DATA[p].model;
      const area = m.trends.find((x) => areaKpis(x, at(p, "trends")).some((k) => !k.unmeasured));
      for (const a of [at(p, "home"), at(p, "trends", `?area=${area.key}`), ...(p === "stella" ? [] : [at(p, "trends")])]) {
        const html = draw(p, a);
        const cards = [...html.matchAll(/<(a|button|div)\b[^>]*data-bi-kpi="([^"]+)"[^>]*>/g)];
        assert.ok(cards.length >= 2, `${p}: ${cards.length} cards`);
        const unmeasured = new Set(allAreas(m).flatMap((x) => x.dash.sections.flatMap((sec) => sec.dataPoints.filter((d) => d.unmeasured).map((d) => d.key))));
        for (const [tag, el, key] of cards) {
          if (key === "score" || unmeasured.has(key)) continue; // a number not connected yet has no trend to open
          assert.equal(el, "button", `${p} card ${key} is a <${el}>`);
          assert.match(tag, /aria-haspopup="dialog"/);
        }
      }
    });
  }
  test("a Doing well or Focus item's number opens its trend", () => {
    const html = draw("arion", at("arion", "home"));
    assert.ok(count(html, /<button[^>]*data-bi-insight-value="/g) >= 3);
  });
  test("the trend popup reuses the chart components, shows the three numbers, the comparison and the plain-words line, and fits a phone", () => {
    const src = read("src/components/insights/InsightsBI.tsx");
    const pop = src.slice(src.indexOf("function TrendPopup("), src.indexOf("// ── small parts"));
    assert.match(pop, /<LineChart /, "the existing line chart");
    assert.match(pop, /projectionOf\(/, "the existing projection for Intelligence numbers");
    assert.match(pop, /BI_COMPARE_GRAY/, "the comparison period in gray");
    assert.match(pop, /windowSentence\(k, a\)/, "the plain-words line");
    assert.match(pop, /data-bi-trend-numbers/);
    assert.match(pop, /grid-cols-3/);
    assert.match(src, /items-end justify-center[^"]*sm:items-center/, "a bottom sheet on a phone");
    assert.match(src, /\{trend && <TrendPopup /);
  });
});

// ── 14 ─────────────────────────────────────────────────────────────────────
describe("14. STELLA and ARGUS on the BI pages (2.8, 2.9)", () => {
  test("their pages draw InsightsBIView with their existing data sources", () => {
    const src = read("src/pages/insights/ProductInsightsPages.tsx");
    const st = src.slice(src.indexOf("export function StellaIAInsights"), src.indexOf("// ── ARGUS"));
    const ar = src.slice(src.indexOf("export function ArgusIAInsights"));
    assert.match(st, /<InsightsBIView/);
    assert.match(st, /useProductInsightsPayload\("stella", \{ month, basis \}\)/, "the statements from /ledger/insights-detail, by month and basis");
    assert.match(st, /StellaReportActions/, "Export and Print stay on every statement");
    assert.match(ar, /<InsightsBIView/);
    assert.match(ar, /argusData\(/);
    assert.doesNotMatch(src, /<InsightsView\b/);
  });
  test("STELLA: its statements' numbers, Raspberry, its score card like the others (7 Dec 2026), month and basis kept, its statements' facts as Doing well and Focus", () => {
    const m = DATA.stella.model;
    assert.deepEqual(overviewKpiKeys("stella").filter((k) => findDataPoint(m.trends, k)), overviewKpiKeys("stella"));
    const a = at("stella", "home", "?month=2026-10&basis=accrual");
    assert.deepEqual(a.keep, { month: "2026-10", basis: "accrual" });
    const html = draw("stella", a);
    assert.match(html, /data-bi-kpi="score"/);
    assert.match(html, /STELLA score/);
    assert.match(html, /data-insights-product="stella"/);
    const ins = panelInsights(m.trends, groupInsights(m.trends, a));
    assert.ok(ins.well.length >= 1 && ins.focus.length >= 1, "the facts fill both columns");
    assert.ok([...ins.well, ...ins.focus].filter((i) => i.report).every((i) => i.kind !== "major"), "a statement's warning is Focus, never Major (Major is the engine's scored drop)");
    assert.match(html, /You are owed \$12,307\.93/);
    // An area is the same key with ?area= (STELLA's Overview and Trends are one key).
    assert.ok(sharesHomeKey("stella"));
    const area = parseBIHref(`/app/services/stella_ia_insights_trends?area=revenue_quality&${"month=2026-10"}`);
    assert.equal(levelOf(area), 2);
    const l3 = draw("stella", at("stella", "trends", "?area=cash_flow&report=stella_balance_sheet"), { reportActions: () => "ACTIONS-HERE" });
    assert.match(l3, /data-bi-facts/, "the statement's own words lead the table");
    assert.match(l3, /Balanced: YES/);
    assert.match(l3, /ACTIONS-HERE/, "the report's actions (PDF, print) sit beside Export CSV");
    // The picked month names the chart months.
    assert.match(draw("stella", at("stella", "home")), />Aug</);
    // Every Focus statement says what to do in its own words.
    for (const it of ins.focus) assert.ok(FACT_GUIDE[it.report.id], it.report.id);
  });
  test("ARGUS: business health across products, the Business Pulse first, each product's score opening that product's Insights", () => {
    const m = DATA.argus.model;
    const a = at("argus", "home", `?${KEEP}`);
    const html = draw("argus", a);
    assert.match(html, /Business Pulse/);
    assert.match(html, /data-bi-visual="Score by product"/);
    const ps = productScores(m, a);
    // 8 Dec 2026 (Brandon, Q2): an ARGUS row, the ARGUS score Home shows, sits after the three products.
    assert.deepEqual(ps.map((x) => x.product), ["arion", "spark", "oliver", "argus", "stella"]);
    for (const x of ps) {
      assert.equal(parseBIHref(x.href).product, x.product);
      assert.match(x.href, new RegExp(`siteId=${SITE}`));
    }
    assert.match(html, /STELLA: no score yet/);
    // Cross-Platform Performance shows each product's score and each product's areas, opening on that product.
    const cross = at("argus", "trends", "?area=cross_platform");
    const v = areaVisuals(findBIArea(m, "trends", "cross_platform"), undefined, m, cross).visuals;
    assert.equal(v[0].kind, "products");
    assert.ok(v.some((x) => x.kind === "scores" && x.title === "ARION areas"));
    const area = DATA.arion.model.trends[0];
    const to = parseBIHref(biHref(areaAddress(cross, area)));
    assert.equal(to.product, "arion", "another product's area opens on its own Insights");
    // Trends and Cross-Platform with no area are their own pages now (they used to send you to the home).
    assert.equal(insightsRedirect("argus_trends", ""), null);
    assert.equal(insightsRedirect("argus_cross_platform", ""), null);
    assert.equal(insightsRedirect("argus_intelligence", ""), "/app/services/argus_cross_platform");
  });
  test("ARGUS and STELLA Overviews draw six visuals from real data", () => {
    for (const p of ["stella", "argus"]) {
      const v = overviewVisuals(DATA[p].model, at(p, "home"));
      assert.equal(v.length, 6, `${p}: ${v.map((x) => x.title).join(", ")}`);
      assert.equal(OVERVIEW[p].kpis.length, 5);
    }
  });
});

// ── 15 ─────────────────────────────────────────────────────────────────────
describe("15. the site picker names a site, never its id (559358DB-...)", () => {
  test("a domain, else the WordPress host, else Untitled site; several untitled sites by the day each was created", () => {
    const sites = [
      { siteId: "559358DB-0EAE-4F28-B612-7A9FB98BCA4C", primaryDomain: null, wpUrl: null, createdAt: "2026-11-03T10:00:00Z" },
      { siteId: "AD674D70-ED45-4D2B-B99D-EEF4B92B5FEE", primaryDomain: "summitlawnclick.com", wpUrl: null, createdAt: "2026-11-01T10:00:00Z" },
      { siteId: "E68A46AE-B5EE-441D-A71C-2AFECA12A658", primaryDomain: null, wpUrl: "http://localhost:8084/wp-admin/", createdAt: "2026-10-01T10:00:00Z" },
      { siteId: "191F7BE3-6DED-41AB-B1E2-116E999F1AEE", primaryDomain: null, wpUrl: null, createdAt: "2026-11-05T10:00:00Z" },
    ];
    const labels = siteLabels(sites);
    assert.deepEqual(labels, ["Untitled site, created Nov 3, 2026", "summitlawnclick.com", "localhost:8084", "Untitled site, created Nov 5, 2026"]);
    for (const [i, l] of labels.entries()) assert.ok(!l.includes(sites[i].siteId) && !/[0-9A-F]{8}-[0-9A-F]{4}/i.test(l), l);
    assert.equal(siteLabel(sites[0]), "Untitled site");
    assert.deepEqual(siteLabels([sites[0]]), ["Untitled site"]);
  });
  test("every site picker uses it (no picker falls back to the id)", () => {
    // RR-a4.1 (28 Nov 2026): ArionServiceLayout's second "Active site" picker went (the site bar's is the one picker).
    assert.doesNotMatch(read("src/pages/arion/ArionServiceLayout.tsx"), /<select/, "no second picker on Dashboard, My Business, Website Analytics");
    for (const f of ["src/arion/components/ArionPageHeader.tsx", "src/pages/arion/ArionPluginProvisioningPage.tsx"]) {
      const src = read(f);
      assert.match(src, /siteLabels\(|pickerOptions\(/, f); // pickerOptions (arion/siteLabel.ts) is siteLabels plus the newest first and the search
      assert.doesNotMatch(src, /primaryDomain \|\| s(ite)?\.siteId/, f);
    }
  });
});

describe("a move on a tiny base is said in plain words, never as a giant percentage (dev 9 Nov 2026)", () => {
  test("changeWords", () => {
    assert.equal(changeWords({ movementPct: 22, higherIsBetter: true, current: 50 }), "rose 22%");
    assert.equal(changeWords({ movementPct: 688250, higherIsBetter: true, current: 6883 }), "rose sharply from a very low level");
    assert.equal(changeWords({ movementPct: -100, higherIsBetter: true, current: 0 }), "fell to zero");
  });
});
