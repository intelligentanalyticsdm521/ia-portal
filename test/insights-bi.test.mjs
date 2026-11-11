// test/insights-bi.test.mjs — the IA Insights BI pages for ARION, SPARK and
// OLIVER (mockups MOCKUP_{SPARK,ARION,OLIVER}_INSIGHTS_BI_2026-11-01.html and
// MOCKUP_PLATFORM_PALETTES_2026-11-01.html, approved by Brandon 1 Nov 2026).
//
//   1. the chart palette: eight colors per platform, the agreed order, the
//      v2.1 primaries in productTheme;
//   2. the score-band dot follows insightsParts.band() exactly;
//   3. deriveInsights read as Doing well / Focus on / Major focus, its own text;
//   4. the areas ordered by need;
//   5. the windows (range, compare) read only what the series holds;
//   6. the menu: Insights is the last group, a dropdown of Overview, Trends,
//      Intelligence, for the three products; Dashboard first;
//   7. the old addresses open the matching new page;
//   8. EVERY report the old catalogue held is reachable in the new tree
//      (Brandon: "we don't want to lose the existing data");
//   9. the rendered pages draw those links, the tour hooks and the phone dropdown.
//
// Fixtures as test/insights-three-clicks.test.mjs: ARION is the dev arion-api's
// answer for the Summit Lawn fixture site (synthetic); SPARK and OLIVER use
// their seeded demo series, as their dev pages do.
//
// MUTATIONS RUN (edit -> this test -> restore), each turned this file RED:
//   M1 insightsBI.biLinksAt: drop the "report" cards of an area          -> 8 "every report" RED
//   M2 chartPalette: swap positions 2 and 3 of ARION                      -> 1 "order rule" RED
//   M3 insightsBI.orderByNeed: sort by score only                         -> 4 RED
//   M4 insightsBI.groupInsights: mark every area's top drop Major         -> 3 "at most three" RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

import { CHART_PALETTES, chartPalette, DELTA_COLORS, INSIGHT_COLORS, IA_CORE_BLUE_80, BAND_DOT_COLORS } from "../src/config/chartPalette.ts";
import { PRODUCT_COLORS, IA_ACCENT } from "../src/config/productTheme.ts";
import { deriveInsights, changeWords } from "../src/analytics/insightGen.ts";
import { arionData, sparkData, oliverData } from "../src/analytics/insightsData.ts";
import { reportEntries, orphanReports, allAreas, insightsRedirect, INSIGHTS_KEYS } from "../src/analytics/insightsNav.ts";
import {
  BI_PRODUCTS, parseBIAddress, parseBIHref, biHref, biLinksAt, groupInsights, landingInsights, insightsFor,
  areaStatus, orderByNeed, windowRead, compareFits, areaDimensions, activeFilters, reportRows, areaAddress,
  reportAddress, MAJOR_AREAS, areaTiles,
} from "../src/analytics/insightsBI.ts";
import { buildIntelligenceMirror, ARION_MIRROR, SPARK_MIRROR, OLIVER_MIRROR } from "../src/analytics/intelligenceMirror.ts";
import { demoSparkMetrics } from "../src/analytics/sparkDashboards.ts";
import { demoSparkDetail } from "../src/analytics/sparkDetail.ts";
import { demoOliverMetrics } from "../src/analytics/oliverDashboards.ts";
import { demoOliverDetail } from "../src/analytics/oliverDetail.ts";
import { readMenus } from "../scripts/gen-help-index.mjs";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const ARION = JSON.parse(read("test/fixtures/arion-insights-metrics.json"));
const SEED = "insights-bi";

const DATA = {
  arion: arionData(ARION, { seed: SEED, sparkPayload: null, oliverPayload: null }),
  spark: sparkData(null, { demo: true, seed: SEED, arionPayload: null, oliverPayload: null }),
  oliver: oliverData(null, { seed: SEED, arionPayload: null, sparkPayload: null }),
};
const DETAILS = {
  arion: [ARION.detail, buildIntelligenceMirror(ARION, ARION_MIRROR).detail],
  spark: [demoSparkDetail(SEED), buildIntelligenceMirror({ ...demoSparkMetrics(SEED), detail: demoSparkDetail(SEED) }, SPARK_MIRROR).detail],
  oliver: [demoOliverDetail(SEED), buildIntelligenceMirror({ ...demoOliverMetrics(SEED), detail: demoOliverDetail(SEED) }, OLIVER_MIRROR).detail],
};
const at = (product, key, search = "") => parseBIAddress(INSIGHTS_KEYS[product][key], search);

// ── 1 ──────────────────────────────────────────────────────────────────────
describe("1. the chart palette and the brand primaries", () => {
  // Copied from MOCKUP_PLATFORM_PALETTES_2026-11-01.html's script data; STELLA's from the
  // IDA brand page (Raspberry locked 10 Nov 2026: Raspberry, then Rose as the second series).
  const PAGE = {
    arion: ["#2D9CDB", "#EF6C33", "#3D6E80", "#8CC9EB", "#F6AE8F", "#A8CDD8", "#206D99", "#A74C24"],
    spark: ["#E64A28", "#3D6E80", "#EF6C33", "#F19B89", "#A8CDD8", "#F6AE8F", "#A1341C", "#A74C24"],
    oliver: ["#FEC82C", "#3D6E80", "#EF6C33", "#FEE18B", "#A8CDD8", "#F6AE8F", "#B28C1F", "#A74C24"],
    stella: ["#C2367F", "#E0457B", "#3D6E80", "#882659", "#A8CDD8", "#EFA2BD", "#EF6C33", "#A74C24"],
    forge: ["#27AE7A", "#3D6E80", "#EF6C33", "#88D2B6", "#A8CDD8", "#F6AE8F", "#1B7A55", "#A74C24"],
    argus: ["#97CC04", "#3D6E80", "#EF6C33", "#C6E375", "#A8CDD8", "#F6AE8F", "#6A8F03", "#A74C24"],
  };
  for (const [p, cols] of Object.entries(PAGE)) {
    test(`${p}: eight colors, exactly the palette page's`, () => {
      const got = chartPalette(p);
      assert.equal(got.length, 8);
      assert.equal(new Set(got).size, 8, "a color repeats");
      assert.deepEqual(got, cols);
    });
  }
  test("order rule: own color first; Action Orange before Core Blue for ARION, Core Blue first for the rest; STELLA's Rose second", () => {
    for (const p of Object.keys(CHART_PALETTES)) {
      const c = chartPalette(p);
      assert.equal(c[0], PRODUCT_COLORS[p], `${p}'s first color is not its own`);
      const want = p === "stella" ? ["#E0457B", IA_CORE_BLUE_80] : p === "arion" ? [IA_ACCENT, IA_CORE_BLUE_80] : [IA_CORE_BLUE_80, IA_ACCENT];
      assert.deepEqual(c.slice(1, 3), want, `${p} positions 2 and 3`);
      for (const other of Object.keys(CHART_PALETTES)) if (other !== p) assert.ok(!c.includes(PRODUCT_COLORS[other]), `${p} borrows ${other}'s color`);
    }
  });
  test("productTheme is IA Brand Standards v2.1 (STELLA Raspberry since 10 Nov 2026); consulting and IA Action Orange stay", () => {
    assert.deepEqual(PRODUCT_COLORS, { arion: "#2D9CDB", oliver: "#FEC82C", spark: "#E64A28", stella: "#C2367F", forge: "#27AE7A", argus: "#97CC04", consulting: "#0C4A60" });
    assert.equal(IA_ACCENT, "#EF6C33");
    assert.notEqual(PRODUCT_COLORS.spark, IA_ACCENT, "SPARK is Coral Red, not IA Action Orange");
  });
  test("deltas and insight colors", () => {
    assert.deepEqual({ ...DELTA_COLORS }, { up: "#1D9E75", down: "#D85A30" });
    // Focus on and Major focus are warnings: the warning amber on both brands (Brandon, 10 Nov 2026, T4),
    // no longer IA orange #EF6C33 / darker orange #B8461A.
    assert.deepEqual({ ...INSIGHT_COLORS }, { well: "#1A7DB5", focus: "#9A5B00", major: "#7A4500" });
  });
  test("the new Insights pages draw with the helper, not their own hexes", () => {
    const src = read("src/components/insights/InsightsBI.tsx");
    assert.match(src, /import \{ chartPalette, DELTA_COLORS, INSIGHT_COLORS \} from "\.\.\/\.\.\/config\/chartPalette"/);
    for (const old of ["#38BDF8", "#7C3AED", "#0F766E", "#84CC16"]) assert.doesNotMatch(src, new RegExp(old, "i"));
  });
});

// ── 2 ──────────────────────────────────────────────────────────────────────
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

describe("2. the score-band dot is band()'s bands: 80+ green, 65-79 yellow, 45-64 orange, under 45 red", () => {
  test("every score 0 to 100", () => {
    const want = { Excellent: BAND_DOT_COLORS.green, Good: BAND_DOT_COLORS.yellow, Fair: BAND_DOT_COLORS.orange, "Needs work": BAND_DOT_COLORS.red };
    for (let s = 0; s <= 100; s++) assert.equal(ui.bandDotColor(s), want[ui.band(s).label], `score ${s}`);
  });
  test("the edges", () => {
    assert.equal(ui.bandDotColor(80), "#16a34a");
    assert.equal(ui.bandDotColor(79), "#eab308");
    assert.equal(ui.bandDotColor(65), "#eab308");
    assert.equal(ui.bandDotColor(64), "#f97316");
    assert.equal(ui.bandDotColor(45), "#f97316");
    assert.equal(ui.bandDotColor(44), "#dc2626");
    assert.equal(ui.bandDotColor(null), BAND_DOT_COLORS.none);
  });
});

// ── 3 ──────────────────────────────────────────────────────────────────────
describe("3. deriveInsights read as Doing well, Focus on and Major focus", () => {
  for (const p of BI_PRODUCTS) {
    for (const g of ["trends", "intelligence"]) {
      test(`${p} ${g}: drops are Focus on, wins are Doing well, the text is the model's own`, () => {
        const areas = DATA[p].model[g];
        const gi = groupInsights(areas);
        let n = 0;
        for (const area of areas) {
          const pairs = area.score == null ? [] : deriveInsights(area.dash, { maxPriorities: 99, max: 99 });
          const byId = new Map(pairs.map((x) => [`${area.group}:${area.key}:${x.id}`, x]));
          const { well, focus } = gi[area.key];
          assert.equal(well.length + focus.length, pairs.length, `${area.key} lost or invented an insight`);
          for (const it of focus) { const x = byId.get(it.id); assert.ok(x && x.priority, it.id); assert.equal(it.text, x.insight); assert.equal(it.rec, x.recommendation); n++; }
          for (const it of well) { const x = byId.get(it.id); assert.ok(x && !x.priority, it.id); assert.equal(it.text, x.insight); assert.equal(it.kind, "well"); n++; }
          if (focus.length) for (const it of focus.slice(1)) assert.notEqual(it.kind, "major", `${area.key}: only an area's biggest drop is Major`);
        }
        assert.ok(n > 0, "no insights at all");
      });
      test(`${p} ${g}: at most ${MAJOR_AREAS} Major items, each the biggest drop of its area, the areas that drag most`, () => {
        const areas = DATA[p].model[g];
        const gi = groupInsights(areas);
        const majors = areas.flatMap((a) => gi[a.key].focus.filter((f) => f.kind === "major"));
        assert.ok(majors.length <= MAJOR_AREAS);
        assert.equal(new Set(majors.map((m) => m.area.key)).size, majors.length, "two Major items in one area");
        const tops = areas.map((a) => gi[a.key].focus[0]).filter(Boolean).sort((x, y) => y.severity - x.severity);
        assert.deepEqual(majors.map((m) => m.id).sort(), tops.slice(0, MAJOR_AREAS).map((t) => t.id).sort());
        const land = landingInsights(areas, gi);
        assert.deepEqual(land.focus.map((x) => x.id).sort(), majors.map((m) => m.id).sort(), "the landing's Focus on is the Major items");
        assert.ok(land.well.length <= 3);
      });
    }
  }
  test("a section shows one to three of each, from its own section", () => {
    const area = DATA.spark.model.trends.find((a) => a.key === "campaign_performance");
    const gi = groupInsights(DATA.spark.model.trends);
    for (const s of area.sections) {
      const ins = insightsFor(gi, area, s.key);
      assert.ok(ins.well.length <= 3 && ins.focus.length <= 3);
      for (const it of [...ins.well, ...ins.focus]) assert.equal(it.section.key, s.key);
    }
  });
  test("an area with no score has no insights and the empty lines show", () => {
    const social = DATA.arion.model.trends.find((a) => a.key === "social_presence");
    assert.equal(social.score, null);
    const gi = groupInsights(DATA.arion.model.trends);
    assert.deepEqual(gi.social_presence, { well: [], focus: [] });
    const html = ui.render({ data: DATA.arion, address: at("arion", "trends", "?area=social_presence"), answers: {} });
    assert.match(html, /Nothing stands out yet\./);
    assert.match(html, /Nothing needs you here\./);
  });
});

// ── 4 ──────────────────────────────────────────────────────────────────────
describe("4. Every area, what needs you first", () => {
  const fake = (key, score, focus = [], well = []) => ({ key, score, group: "trends", sections: [], dash: { sections: [] }, focus, well });
  test("Major, then Needs attention, then Doing well, then no score; lowest score first within each", () => {
    const areas = [fake("w80", 80), fake("w60", 60), fake("f70", 70), fake("m75", 75), fake("none", null), fake("m50", 50), fake("f40", 40)];
    const gi = {
      w80: { well: [{}], focus: [] }, w60: { well: [{}, {}], focus: [{ kind: "focus" }] },
      f70: { well: [], focus: [{ kind: "focus" }] }, f40: { well: [{}], focus: [{ kind: "focus" }, { kind: "focus" }] },
      m75: { well: [{}, {}], focus: [{ kind: "major" }] }, m50: { well: [], focus: [{ kind: "major" }] },
      none: { well: [], focus: [] },
    };
    assert.deepEqual(orderByNeed(areas, gi).map((a) => a.key), ["m50", "m75", "f40", "f70", "w60", "w80", "none"]);
    assert.equal(areaStatus(areas[4], gi), "none");
  });
  for (const p of BI_PRODUCTS) {
    test(`${p}: the real areas come out in need order`, () => {
      for (const g of ["trends", "intelligence"]) {
        const areas = DATA[p].model[g];
        const gi = groupInsights(areas);
        const rank = { major: 0, focus: 1, well: 2, none: 3 };
        const got = orderByNeed(areas, gi).map((a) => [rank[areaStatus(a, gi)], a.score ?? 101]);
        for (let i = 1; i < got.length; i++) assert.ok(got[i - 1][0] < got[i][0] || (got[i - 1][0] === got[i][0] && got[i - 1][1] <= got[i][1]), `${p} ${g} at ${i}`);
      }
    });
  }
});

// ── 5 ──────────────────────────────────────────────────────────────────────
describe("5. windows read only what the series holds", () => {
  const s = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120];
  test("the latest month against the month before", () => {
    const w = windowRead(s, 1, "prev");
    assert.equal(w.cur, 120); assert.equal(w.prev, 110);
    assert.equal(Math.round(w.changePct * 10) / 10, 9.1);
  });
  test("three months, a month on average, against the three before", () => {
    const w = windowRead(s, 3, "prev");
    assert.equal(w.cur, 110); assert.equal(w.prev, 80);
    assert.deepEqual(w.prevSeries, [70, 80, 90]);
  });
  test("a compare the data cannot hold is left blank, not guessed", () => {
    assert.equal(compareFits(12, 12, "prev"), false);
    assert.equal(compareFits(12, 1, "yoy"), false);
    assert.equal(compareFits(13, 1, "yoy"), true);
    const w = windowRead(s, 12, "prev");
    assert.equal(w.prev, null); assert.equal(w.changePct, null); assert.equal(w.prevSeries, null);
    assert.equal(windowRead(s, 3, "yoy").changePct, null);
  });
  test("the KPI tiles leave the change blank when the compare does not fit", () => {
    const area = DATA.spark.model.trends[0];
    const tiles = areaTiles(area, undefined, at("spark", "trends", `?area=${area.key}&range=12`));
    assert.ok(tiles.length);
    for (const t of tiles) if (!t.unmeasured) assert.equal(t.changePct, null, t.label);
  });
});

// ── 6 ──────────────────────────────────────────────────────────────────────
describe("6. the menu: Insights is the last group, a dropdown of Overview, Trends and Intelligence", () => {
  const MENUS = readMenus();
  for (const p of BI_PRODUCTS) {
    test(p, () => {
      const groups = MENUS[p].groups;
      const last = groups[groups.length - 1];
      assert.equal(last.label, "Insights");
      assert.equal(last.collapsible, true, "Insights is not a dropdown");
      assert.equal(last.sectionId, `${p}_insights`);
      const shown = last.items.filter((i) => !i.merged);
      assert.deepEqual(shown.map((i) => i.label), ["Overview", "Trends", "Intelligence"]);
      assert.deepEqual(shown.map((i) => i.key), [INSIGHTS_KEYS[p].home, INSIGHTS_KEYS[p].trends, INSIGHTS_KEYS[p].intelligence]);
      for (const i of shown) assert.equal(i.route, `/app/services/${i.key}`);
      assert.deepEqual(groups[0].items.filter((i) => !i.merged).map((i) => i.label), ["Dashboard"], "Dashboard is not first");
      const reports = last.items.find((i) => i.key === INSIGHTS_KEYS[p].reports);
      assert.ok(reports && reports.merged, "the catalogue keeps its address as a merged row");
      for (const g of groups.slice(0, -1)) for (const i of g.items) assert.ok(!Object.values(INSIGHTS_KEYS[p]).includes(i.key), `${i.key} is still in ${g.label || "the top group"}`);
    });
  }
  test("an Insights page opens the Insights group", () => {
    const src = read("src/components/SubNav.tsx");
    assert.match(src, /if \(path\.includes\("\/oliver_ia_insights"\)\) return "oliver_insights";/);
    assert.match(src, /if \(path\.includes\("\/spark_ia_insights_"\) \|\| path\.includes\("\/spark_anomaly_alerts"\)\) return "spark_insights";/);
  });
});

// ── 7 ──────────────────────────────────────────────────────────────────────
describe("7. the old addresses open the matching new page", () => {
  for (const p of BI_PRODUCTS) {
    test(`${p}: Insights home = Overview; Trends and Intelligence = their Overview landing`, () => {
      assert.equal(insightsRedirect(INSIGHTS_KEYS[p].trends, ""), null, "Trends still redirects to the home");
      assert.equal(insightsRedirect(INSIGHTS_KEYS[p].intelligence, ""), null);
      assert.equal(insightsRedirect(INSIGHTS_KEYS[p].home, ""), null);
      assert.equal(at(p, "home").view, "overview");
      const t = at(p, "trends");
      assert.equal(t.view, "group"); assert.equal(t.group, "trends"); assert.equal(t.area, undefined);
      assert.equal(at(p, "intelligence").group, "intelligence");
      const r = at(p, "reports", "?q=lead");
      assert.equal(r.view, "catalogue"); assert.equal(r.q, "lead");
    });
    test(`${p}: every old report address (?area=&tab=&report=) opens that report, and is its new address`, () => {
      for (const e of reportEntries(DATA[p].model)) {
        const a = parseBIHref(e.href);
        assert.equal(a.view, "group"); assert.equal(a.group, e.area.group);
        assert.equal(a.area, e.area.key); assert.equal(a.section, e.section.key); assert.equal(a.report, e.report.id);
        assert.equal(biHref(a), e.href, "the old address is not the new one");
        assert.equal(biHref(reportAddress(a, e.area, e.report)), e.href);
      }
    });
    test(`${p}: an old area address opens the area, an old section tab opens its chip`, () => {
      const area = DATA[p].model.trends[0];
      const s = area.sections[0];
      const a = parseBIHref(`/app/services/${INSIGHTS_KEYS[p].trends}?area=${area.key}&tab=${s.key}`);
      assert.equal(a.area, area.key); assert.equal(a.section, s.key); assert.equal(a.report, undefined);
    });
  }
  test("SPARK Attribution still opens Lead Pipeline, its section", () => {
    const a = parseBIHref(insightsRedirect("spark_attribution", ""));
    assert.deepEqual([a.product, a.group, a.area, a.section], ["spark", "trends", "lead_pipeline", "attribution"]);
  });
  test("the range, compare and filters are in the address and round-trip", () => {
    const href = "/app/services/spark_ia_insights_trends?area=lead_pipeline&tab=inflow&report=spark_lead_sources&item=Referral&range=12&cmp=yoy&fa=Referral";
    assert.equal(biHref(parseBIHref(href)), href);
    assert.equal(biHref(parseBIHref("/app/services/spark_ia_insights_trends?range=3&cmp=prev")), "/app/services/spark_ia_insights_trends");
  });
});

// ── 8 ──────────────────────────────────────────────────────────────────────
function walk(model, product) {
  const start = parseBIAddress(INSIGHTS_KEYS[product].home, "");
  const key = (a) => biHref(a);
  const seen = new Set([key(start)]);
  const reports = new Set();
  const queue = [start];
  while (queue.length) {
    const a = queue.shift();
    for (const l of biLinksAt(model, a)) {
      const b = parseBIHref(l.href);
      assert.ok(b, `${l.href} is not an Insights address`);
      if (b.report) reports.add(b.report);
      // Rows open a row's detail: the report is reached; do not walk every row.
      if (b.item || seen.has(key(b))) continue;
      seen.add(key(b));
      queue.push(b);
    }
  }
  return reports;
}

const REACHED = {};
describe("8. every report the old catalogue held is reachable in the new tree", () => {
  for (const p of BI_PRODUCTS) {
    test(`${p}: every report id, from the menu's Overview, through areas, sections and report cards`, () => {
      const model = DATA[p].model;
      const old = new Set(reportEntries(model).map((e) => e.report.id));
      assert.ok(old.size >= 20, `${p} has only ${old.size} reports`);
      assert.deepEqual(orphanReports(allAreas(model), ...DETAILS[p]).map((r) => r.id), [], "a report is in no area");
      const got = walk(model, p);
      assert.deepEqual([...old].filter((id) => !got.has(id)), [], `${p}: reports the new pages cannot reach`);
      REACHED[p] = { old: old.size, now: [...got].filter((id) => old.has(id)).length };
    });
    test(`${p}: each area's dashboard lists every report of the area, grouped by section`, () => {
      const model = DATA[p].model;
      for (const area of allAreas(model)) {
        const a = { ...areaAddress(parseBIAddress(INSIGHTS_KEYS[p].home, ""), area) };
        const cards = biLinksAt(model, a).filter((l) => l.kind === "report").map((l) => l.report.id).sort();
        assert.deepEqual(cards, area.sections.flatMap((s) => s.reports.map((r) => r.id)).sort(), area.key);
      }
    });
  }
  test("the counts, old catalogue vs new tree (equal or more)", () => {
    for (const p of BI_PRODUCTS) assert.ok(REACHED[p] && REACHED[p].now >= REACHED[p].old, `${p}: ${JSON.stringify(REACHED[p])}`);
    console.log(`# reports reachable (old catalogue -> new tree): ${BI_PRODUCTS.map((p) => `${p} ${REACHED[p].old} -> ${REACHED[p].now}`).join(", ")}`);
  });
});

// ── 9 ──────────────────────────────────────────────────────────────────────
const hrefs = (html) => new Set([...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&")));
const draw = (p, a) => ui.render({ data: DATA[p], address: a, answers: {} });

describe("9. the pages draw the walked links", () => {
  for (const p of BI_PRODUCTS) {
    const model = DATA[p].model;
    test(`${p}: Overview: three scores, the 12-month line, a card per area`, () => {
      const a = at(p, "home");
      const html = draw(p, a);
      const on = hrefs(html);
      for (const l of biLinksAt(model, a).filter((x) => x.kind === "card")) assert.ok(on.has(l.href), `no card for ${l.label}`);
      for (const k of ["platform", "trend", "intelligence"]) assert.match(html, new RegExp(`data-insights-tile="${k}"`));
      assert.match(html, /Platform score, last 12 months/);
      assert.ok((DATA[p].history || []).length >= 6, "no platform history");
      assert.match(html, /data-tour="insights-scores"/);
    });
    for (const g of ["trends", "intelligence"]) {
      test(`${p} ${g}: the Overview landing: area list, What the data says, every area by need`, () => {
        const a = at(p, g);
        const html = draw(p, a);
        const on = hrefs(html);
        for (const l of biLinksAt(model, a)) if (l.kind !== "menu") assert.ok(on.has(l.href), `${l.kind} ${l.label} not drawn`);
        assert.match(html, /What the data says/);
        assert.match(html, /Every area, what needs you first/);
        assert.match(html, /data-tour="insights-area-list"/);
        assert.match(html, /<select[^>]*data-insights-area-select/, "no phone dropdown");
        assert.match(html, /class="[^"]*min-\[900px\]:hidden[^"]*"[^>]*data-tour="insights-area-list-phone"/);
        assert.match(html, /<aside[^>]*class="[^"]*hidden[^"]*min-\[900px\]:grid/);
      });
    }
    test(`${p}: an area draws, in order, section chips, filters, active filters, Insights, tiles, charts, every report`, () => {
      const area = model.trends.find((x) => areaDimensions(x).length >= 1);
      const a = { ...at(p, "trends", `?area=${area.key}`) };
      const html = draw(p, a);
      const on = hrefs(html);
      for (const l of biLinksAt(model, a)) if (l.kind !== "menu") assert.ok(on.has(l.href), `${l.kind} ${l.label} not drawn`);
      const order = ['data-tour="insights-section-chips"', 'data-tour="insights-filters"', "Tip: click any bar", 'data-tour="insights-box"', 'data-tour="insights-kpis"', "data-insights-bars", 'data-tour="insights-report-catalog"'];
      const idx = order.map((x) => html.indexOf(x));
      for (let i = 0; i < idx.length; i++) assert.ok(idx[i] >= 0, `${order[i]} missing`);
      for (let i = 1; i < idx.length; i++) assert.ok(idx[i - 1] < idx[i], `${order[i - 1]} is not before ${order[i]}`);
      assert.match(html, new RegExp(`Every report in ${area.label.replace(/[&]/g, "&amp;")} \\(\\d+\\)`));
    });
    test(`${p}: a filter shows its chip, narrows the bars, and says the tiles are the whole area`, () => {
      const area = model.trends.find((x) => areaDimensions(x).length >= 1);
      const d = areaDimensions(area)[0];
      const v = d.values[0];
      const a = at(p, "trends", `?area=${area.key}&fa=${encodeURIComponent(v)}`);
      assert.equal(activeFilters(areaDimensions(area), a).length, 1);
      const html = draw(p, a);
      assert.match(html, /data-insights-active-filters/);
      assert.match(html, /data-insights-tiles-note/);
      const rows = reportRows(d.primary, a, activeFilters(areaDimensions(area), a));
      assert.deepEqual(rows.map((r) => r.name), [v]);
    });
    test(`${p}: a report draws its table, every row opening its own detail; a row's detail says where the records are`, () => {
      const e = reportEntries(model).find((x) => x.report.items.length >= 2 && x.report.kind !== "feed");
      const a = parseBIHref(e.href);
      const html = draw(p, a);
      const on = hrefs(html);
      for (const l of biLinksAt(model, a).filter((x) => x.kind === "row")) assert.ok(on.has(l.href), `row ${l.label} not drawn`);
      assert.match(html, /Your filters came with you\./);
      assert.match(html, /Over time, top 4/);
      assert.match(html, /data-tour="insights-report-table"/);
      const item = e.report.items[0].name;
      const detail = draw(p, { ...a, item });
      assert.match(detail, /The records behind it/);
      assert.match(detail, /data-insights-records-note/);
      assert.match(detail, /data-insights-show-only|data-insights-show-only-off/);
    });
  }
  test("the words on screen: no em dash in a sentence (a lone one stands for a missing number), never the word tenant", () => {
    const src = read("src/components/insights/InsightsBI.tsx").replace(/^\s*\/\/.*$/gm, "");
    const text = [...src.matchAll(/>([^<>{}]+)</g)].map((m) => m[1]).join(" | ") + [...src.matchAll(/"([^"]*)"/g)].map((m) => m[1]).join(" | ");
    assert.doesNotMatch(text, /[A-Za-z,.]\s*—\s*[A-Za-z]/);
    assert.doesNotMatch(text, /\btenant/i);
    for (const p of BI_PRODUCTS) {
      const html = draw(p, at(p, "trends", `?area=${DATA[p].model.trends[0].key}`)) + draw(p, at(p, "home"));
      const words = html.replace(/<[^>]+>/g, " | ");
      assert.doesNotMatch(words, /\btenant/i);
      assert.doesNotMatch(words, /[A-Za-z,.]\s*—\s*[A-Za-z]/, "an em dash in a sentence");
    }
  });
});


describe("a move on a tiny base is said in plain words, never as a giant percentage (dev 9 Nov 2026: 'Recurring Revenue rose 688250%')", () => {
  test("ordinary moves keep their percentage", () => {
    assert.equal(changeWords({ movementPct: 22, higherIsBetter: true, current: 50 }), "rose 22%");
    assert.equal(changeWords({ movementPct: -33, higherIsBetter: true, current: 4 }), "fell 33%");
    assert.equal(changeWords({ movementPct: 5.5, higherIsBetter: true, current: 4 }), "rose 5.5%");
  });
  test("three times or more: 'about N times its recent level'; past 10x: 'sharply from a very low level'", () => {
    assert.equal(changeWords({ movementPct: 300, higherIsBetter: true, current: 8 }), "rose to about 4 times its recent level");
    assert.equal(changeWords({ movementPct: 688250, higherIsBetter: true, current: 6883 }), "rose sharply from a very low level");
  });
  test("a fall to zero says so", () => {
    assert.equal(changeWords({ movementPct: -100, higherIsBetter: true, current: 0 }), "fell to zero");
  });
  test("the sentences use it and carry no em dash", () => {
    const lines = read("src/analytics/insightGen.ts").split("\n").filter((l) => /insight: `/.test(l));
    assert.ok(lines.length >= 2);
    for (const l of lines) {
      assert.match(l, /changeWords\(c\.dp\)/);
      assert.equal(l.includes("—"), false, "no em dash on screen");
    }
  });
});
