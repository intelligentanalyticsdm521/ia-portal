// test/insights-three-clicks.test.mjs — the IA Insights redesign's promise
// (SCOPE_INSIGHTS_DASHBOARD_REDESIGN_2026-10-23, Brandon's decisions of 23 Oct
// 2026; the prototype PROTOTYPE_INSIGHTS_BI_2026-10-09.html):
//
//   "3 clicks at most from Insights to any report (Insights -> area -> report
//    tab), and 2 via the section cards."
//
// Counted from a product's Insights home, as the prototype counts them: open
// the area (1), its section tab (2), the report tab (3); or the area (1) and
// the report's button on its section card (2).
//
// The walk is over analytics/insightsNav.linksAt, the lists InsightsPage draws
// its links from; block 4 renders the page and checks the links on screen are
// those lists, so the walk is the page's own.
//
//   1. every report each product has is reachable in 3 clicks or fewer, and
//      in 2 through the section cards; no report sits outside an area;
//   2. every address round-trips, and the open tab is in the address;
//   3. the old addresses land on the matching place (the redirect map);
//   4. the rendered home, area Summary, section and catalogue draw exactly
//      those links;
//   5. the menu: one "Insights" row, second under Dashboard (STELLA; ARGUS
//      its own section). ARION, SPARK and OLIVER have the Insights dropdown,
//      last, since 1 Nov 2026: test/insights-bi.test.mjs.
//
// Fixtures: test/fixtures/arion-insights-metrics.json is the dev arion-api's
// answer for the Summit Lawn fixture site (source "demo", synthetic, captured
// 23 Oct 2026); stella-insights-detail.json is oliver-api's (D-177). SPARK,
// OLIVER use their seeded demo series, as their dev pages do; ARGUS reads those as
// the business's real payloads (it never seeds its own since round 3, 11 Nov 2026).
//
// MUTATIONS RUN (edit -> this test -> restore):
//   M1 insightsNav.summaryLinks: drop the per-report "chip" links   -> 1 "2 via the section cards" RED
//   M2 insightsNav.linksAt: drop sectionTabs for an open section    -> 1 "3 clicks" RED
//   M3 insightsNav.insightsHref: drop the tab parameter              -> 2 RED
//   M4 InsightsPage AreaSummary: render only the first 3 chips       -> 4 "Summary" RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

import {
  INSIGHTS_KEYS, INSIGHTS_PRODUCTS, linksAt, parseInsightsHref, parseInsightsAddress, insightsHref,
  insightsRedirect, reportEntries, orphanReports, allAreas, homeHref, reportsHref, areaHref,
  summaryLinks, sectionTabs, areaTabs, sideLinks, homeCards,
} from "../src/analytics/insightsNav.ts";
import { arionData, sparkData, oliverData, stellaData, argusData } from "../src/analytics/insightsData.ts";
import { buildIntelligenceMirror, ARION_MIRROR, SPARK_MIRROR, OLIVER_MIRROR, ARGUS_MIRROR } from "../src/analytics/intelligenceMirror.ts";
import { demoSparkMetrics } from "../src/analytics/sparkDashboards.ts";
import { demoSparkDetail } from "../src/analytics/sparkDetail.ts";
import { demoOliverMetrics } from "../src/analytics/oliverDashboards.ts";
import { demoOliverDetail } from "../src/analytics/oliverDetail.ts";
import { argusMetricsFrom } from "../src/analytics/argusDashboards.ts";
import { argusDetailFrom } from "../src/analytics/argusDetail.ts";
import { readMenus } from "../scripts/gen-help-index.mjs";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const ARION = JSON.parse(read("test/fixtures/arion-insights-metrics.json"));
const STELLA = JSON.parse(read("test/fixtures/stella-insights-detail.json"));
const SEED = "three-clicks";

const arion = arionData(ARION, { seed: SEED, sparkPayload: null, oliverPayload: null });
const spark = sparkData(null, { demo: true, seed: SEED, arionPayload: null, oliverPayload: null });
const oliver = oliverData(null, { demo: true, seed: SEED, arionPayload: null, sparkPayload: null });
const stella = stellaData(STELLA.detail, { month: "2026-08", basis: "cash" });
// ARGUS reads only the products' real payloads (Insights round 3, 11 Nov 2026): SPARK's
// and OLIVER's series stand in for LUMEN's answer as the hook keeps it (no month names).
const NOW = new Date(Date.UTC(2026, 9, 15));
const asServed = (p) => ({ source: "prod", metrics: p.metrics, detail: p.detail });
const ARGUS_SRC = {
  arion: ARION,
  spark: asServed({ ...demoSparkMetrics(SEED), detail: demoSparkDetail(SEED) }),
  oliver: asServed({ ...demoOliverMetrics(SEED), detail: demoOliverDetail(SEED) }),
};
const argus = argusData({ seed: SEED, arionPayload: ARION, sparkPayload: ARGUS_SRC.spark, oliverPayload: ARGUS_SRC.oliver, others: [arion.model, spark.model, oliver.model, stella.model], now: NOW });
const MODELS = { arion: arion.model, spark: spark.model, oliver: oliver.model, stella: stella.model, argus: argus.model };

/** Every report payload the product's pages hold, trend and modelled. */
const DETAILS = {
  arion: [ARION.detail, buildIntelligenceMirror(ARION, ARION_MIRROR).detail],
  spark: [demoSparkDetail(SEED), buildIntelligenceMirror({ ...demoSparkMetrics(SEED), detail: demoSparkDetail(SEED) }, SPARK_MIRROR).detail],
  oliver: [demoOliverDetail(SEED), buildIntelligenceMirror({ ...demoOliverMetrics(SEED), detail: demoOliverDetail(SEED) }, OLIVER_MIRROR).detail],
  stella: [STELLA.detail],
  argus: (() => {
    const metrics = argusMetricsFrom(ARGUS_SRC, NOW);
    const detail = argusDetailFrom(ARGUS_SRC, metrics.months, NOW);
    return [detail, buildIntelligenceMirror({ ...metrics, detail }, ARGUS_MIRROR).detail];
  })(),
};

const keyOf = (a) => [a.product, a.view, a.group || "", a.area || "", a.tab || "", a.report || "", a.q || ""].join("|");

/** Breadth-first from the product's home over the links each view shows: clicks to every address. */
function walk(model) {
  const start = parseInsightsHref(homeHref(model));
  const depth = new Map([[keyOf(start), 0]]);
  const reports = new Map(); // report id -> fewest clicks
  const queue = [start];
  while (queue.length) {
    const a = queue.shift();
    const d = depth.get(keyOf(a));
    if (d >= 3) continue;
    for (const l of linksAt(model, a)) {
      const b = parseInsightsHref(l.href);
      assert.ok(b, `${l.href} is not an Insights address`);
      if (b.product !== model.product) continue; // ARGUS's cards into the products are walked from their own homes
      if (depth.has(keyOf(b))) continue;
      depth.set(keyOf(b), d + 1);
      if (b.view === "area" && b.report) reports.set(b.report, Math.min(reports.get(b.report) ?? 9, d + 1));
      queue.push(b);
    }
  }
  return reports;
}

describe("1. every report is 3 clicks or fewer from Insights, 2 through the section cards", () => {
  for (const product of INSIGHTS_PRODUCTS) {
    const model = MODELS[product];
    const entries = reportEntries(model);

    test(`${product}: it has reports to walk to, and none sits outside an area`, () => {
      // ARGUS holds only the reports real numbers fill (round 3): Impressions by channel, Leads by source and their three Intelligence reads.
      assert.ok(entries.length >= (product === "stella" ? 11 : product === "argus" ? 5 : 10), `${product} has only ${entries.length} reports`);
      assert.deepEqual(orphanReports(allAreas(model), ...DETAILS[product]).map((r) => `${r.id}@${r.section}`), [],
        "a report whose section is in no area is unreachable");
    });

    test(`${product}: every report in 2 clicks (area, then its button on the section card)`, () => {
      const got = walk(model);
      const far = entries.filter((e) => !(got.get(e.report.id) <= 2)).map((e) => `${e.report.id} (${got.get(e.report.id) ?? "unreachable"})`);
      assert.deepEqual(far, []);
    });

    test(`${product}: every report in 3 clicks through the tabs alone (area, section tab, report tab)`, () => {
      for (const e of entries) {
        const card = linksAt(model, parseInsightsHref(homeHref(model))).find((l) => l.kind === "card" && l.area === e.area);
        assert.ok(card, `${e.area.key} has no card on the home`);
        const tab = linksAt(model, parseInsightsHref(card.href)).find((l) => l.kind === "tab" && l.section === e.section);
        assert.ok(tab, `${e.area.key} has no ${e.section.key} tab`);
        const rep = linksAt(model, parseInsightsHref(tab.href)).find((l) => l.kind === "subtab" && l.report === e.report);
        assert.ok(rep, `${e.section.key} has no ${e.report.id} tab`);
        assert.equal(rep.href, e.href, "the tab and the catalogue open different addresses");
      }
    });

    test(`${product}: the catalogue lists every report, each row opening its tab`, () => {
      const rows = linksAt(model, parseInsightsHref(reportsHref(model))).filter((l) => l.kind === "row");
      assert.deepEqual(rows.map((r) => r.href).sort(), entries.map((e) => e.href).sort());
      const one = entries[0];
      const found = linksAt(model, { product, view: "reports", q: one.report.label.split(" ")[0] }).filter((l) => l.kind === "row");
      assert.ok(found.some((r) => r.report === one.report), "the search does not find a report by its own name");
    });
  }

  test("ARGUS: the home shows every product's areas, each opening that product's area", () => {
    const cards = homeCards(MODELS.argus);
    for (const p of ["arion", "spark", "oliver", "stella", "argus"]) {
      const theirs = cards.filter((c) => c.area.product === p);
      assert.equal(theirs.length, allAreas(MODELS[p]).length, `${p}'s areas are missing from the ARGUS home`);
      for (const c of theirs) assert.equal(parseInsightsHref(c.href).product, p);
    }
    assert.equal(argus.tiles[0].key, "pulse", "Business Pulse comes first");
  });
});

describe("2. one report, one address", () => {
  test("every address round-trips, and the open tab is in the address", () => {
    for (const product of INSIGHTS_PRODUCTS) {
      const model = MODELS[product];
      for (const e of reportEntries(model)) {
        const a = parseInsightsHref(e.href);
        assert.equal(a.view, "area");
        assert.equal(a.area, e.area.key);
        assert.equal(a.tab, e.section.key);
        assert.equal(a.report, e.report.id);
        assert.equal(insightsHref(a), e.href);
      }
    }
    assert.equal(
      insightsHref({ product: "arion", view: "area", group: "trends", area: "search_visibility", tab: "keyword_rankings", report: "keyword_movement" }),
      "/app/services/arion_ia_insights_trends?area=search_visibility&tab=keyword_rankings&report=keyword_movement",
    );
    assert.equal(insightsHref({ product: "spark", view: "area", group: "intelligence", area: "churn_prediction" }), "/app/services/spark_ia_insights_intelligence?area=churn_prediction");
    assert.equal(insightsHref({ product: "argus", view: "reports", q: "lead" }), "/app/services/argus_ia_insights?q=lead");
  });

  test("STELLA's month and basis travel with every link", () => {
    for (const l of [...sideLinks(MODELS.stella), ...homeCards(MODELS.stella)]) {
      assert.match(l.href, /month=2026-08&basis=cash|basis=cash.*month=2026-08|month=2026-08.*basis=cash/, l.href);
    }
  });

  test("a report without a section tab is not an address of its own", () => {
    assert.equal(parseInsightsAddress("arion_ia_insights_trends", "?area=search_visibility&report=keyword_movement").report, undefined);
  });
});

describe("3. the old addresses land on the matching place", () => {
  // Every product's Trends / Intelligence with no area are their own summary
  // pages: ARION, SPARK and OLIVER since 1 Nov 2026, STELLA and ARGUS since
  // 11 Nov 2026 (IA Insights BI): test/insights-bi.test.mjs, section 14.
  const OLD_TO_NEW = {
    "stella_ia_insights_intelligence": "/app/services/stella_ia_insights_trends",
    "argus_cross_channel": "/app/services/argus_cross_platform",
    "argus_intelligence": "/app/services/argus_cross_platform",
    "spark_attribution": "/app/services/spark_ia_insights_trends?area=lead_pipeline&tab=attribution",
  };
  for (const [from, to] of Object.entries(OLD_TO_NEW)) {
    test(`${from} -> ${to}`, () => assert.equal(insightsRedirect(from, ""), to));
  }
  test("current addresses do not redirect", () => {
    for (const p of INSIGHTS_PRODUCTS) {
      const k = INSIGHTS_KEYS[p];
      assert.equal(insightsRedirect(k.home, ""), null, `${k.home} redirects`);
      assert.equal(insightsRedirect(k.reports, ""), null, `${k.reports} redirects`);
      assert.equal(insightsRedirect(k.trends, "?area=x"), null, `${k.trends}?area= redirects`);
    }
    assert.equal(insightsRedirect("arion_seo_rankings", ""), null);
  });
  test("an alias keeps its own query", () => {
    assert.equal(insightsRedirect("argus_cross_channel", "?area=revenue_journey"), "/app/services/argus_cross_platform?area=revenue_journey");
  });
  test("the router runs the redirect before it looks the page up", () => {
    const router = read("src/pages/ServiceRouter.tsx");
    assert.match(router, /const insightsMovedTo = insightsRedirect\(serviceKey, search\);\s*if \(insightsMovedTo\) return <Navigate to=\{insightsMovedTo\} replace \/>;/);
    assert.ok(router.indexOf("insightsRedirect(serviceKey, search)") < router.indexOf("if (!service) {"), "the redirect runs after Service not found");
    for (const gone of ["ArionIAInsightsHealthPage", "SparkIAInsightsTrendsPage", "OliverIAInsightsReportsPage", "ArgusHealthPage", "ArgusIAInsightsPage", "TrendDashboardView"]) {
      assert.doesNotMatch(router, new RegExp(gone), `${gone} is still routed`);
    }
  });
});

/* -- 4. the page draws the walked links ---------------------------------------------- */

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
      import { InsightsView } from "./src/components/insights/InsightsPage.tsx";
      export const render = (props, at) => renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [at || "/"] }, createElement(InsightsView, props)));
    `,
    resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
  },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
  plugins: [stub],
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
});
const ui = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text, "utf8").toString("base64")}`);
const hrefs = (html) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&"));
const draw = (product, a) => ui.render({ model: MODELS[product], tiles: product === "argus" ? argus.tiles : [], address: a, answers: {} });

describe("4. the page draws exactly the walked links", () => {
  // STELLA and ARGUS still draw InsightsView; ARION, SPARK and OLIVER draw the
  // BI pages since 1 Nov 2026 (test/insights-bi.test.mjs walks those).
  for (const product of ["stella", "argus"]) {
    const model = MODELS[product];
    test(`${product}: home`, () => {
      const a = parseInsightsHref(homeHref(model));
      const on = new Set(hrefs(draw(product, a)));
      for (const l of linksAt(model, a)) assert.ok(on.has(l.href), `the home does not draw ${l.label} (${l.href})`);
    });
    test(`${product}: an area's Summary draws every section card, every report button and the tabs`, () => {
      const area = allAreas(model).find((x) => x.sections.some((s) => s.reports.length > 3)) || allAreas(model)[0];
      const a = parseInsightsHref(areaHref(model, area));
      const html = draw(product, a);
      const on = new Set(hrefs(html));
      for (const l of [...areaTabs(model, area), ...summaryLinks(model, area)]) assert.ok(on.has(l.href), `the Summary does not draw ${l.kind} ${l.label}`);
      assert.match(html, /data-insights-pinned/, "the area header and tabs are not pinned");
      assert.doesNotMatch(html, /back to /i, "a 'back to' link is back");
    });
    test(`${product}: an open section draws its report tabs; an open report draws it`, () => {
      const area = allAreas(model).find((x) => x.sections.some((s) => s.reports.length));
      const section = area.sections.find((s) => s.reports.length);
      const html = draw(product, parseInsightsHref(areaHref(model, area, section.key)));
      const on = new Set(hrefs(html));
      for (const l of sectionTabs(model, area, section)) assert.ok(on.has(l.href), `no ${l.label} tab`);
      const rep = section.reports[0];
      const open = draw(product, parseInsightsHref(areaHref(model, area, section.key, rep.id)));
      assert.ok(open.includes(`data-insights-report="${rep.id}"`), "the report tab does not draw the report");
      assert.match(open, /aria-selected="true"[^>]*data-insights-subtab="[^"]+"|data-insights-subtab="[^"]+"[^>]*aria-selected="true"/);
    });
    test(`${product}: the catalogue draws a row per report and the search box`, () => {
      const html = draw(product, parseInsightsHref(reportsHref(model)));
      const on = new Set(hrefs(html));
      for (const e of reportEntries(model)) assert.ok(on.has(e.href), `no row for ${e.report.id}`);
      assert.match(html, /data-insights-search/);
    });
  }
  test("on a phone the side list is a row of buttons: both are drawn, each shown at its width", () => {
    const html = draw("argus", parseInsightsHref(homeHref(MODELS.argus)));
    assert.match(html, /<nav[^>]*class="[^"]*hidden[^"]*xl:block/);
    assert.match(html, /<nav[^>]*class="[^"]*xl:hidden/);
    assert.equal((html.match(/data-insights-chip=/g) || []).length, sideLinks(MODELS.argus).length);
  });
});

describe("5. the menu: ARGUS's one Insights row, its own section", () => {
  const MENUS = readMenus();
  // ARION, SPARK and OLIVER: the Insights dropdown, last (1 Nov 2026), test/insights-bi.test.mjs.
  // STELLA: the same dropdown, last (16 Nov 2026), test/stella-insights-menu.test.mjs; its
  // 23 Oct row under Dashboard is gone (D-STELLA-INSIGHTS-OLD-TOP).
  const want = { argus: "argus_health" };
  for (const [product, key] of Object.entries(want)) {
    test(product, () => {
      // ARGUS (31 Oct 2026, SCOPE_ARGUS_NAVIGATION, approved): Insights is its own
      // section after Workflows, its one row the same Insights row as before.
      const argus = product === "argus";
      const top = argus ? MENUS.argus.groups.find((g) => g.sectionId === "argus_insights") : MENUS[product].groups[0];
      const shown = top.items.filter((i) => !i.merged);
      const at = argus ? 0 : 1;
      assert.equal(shown[at]?.label, "Insights", `${product}'s Insights row is ${shown[at]?.label}`);
      shown[1] = shown[at];
      assert.equal(shown[1].key, key);
      assert.equal(shown[1].route, `/app/services/${key}`);
      assert.equal(MENUS[product].groups.some((g) => /IA Insights/.test(g.label || "")), false, `${product} still has an IA Insights group`);
      const others = Object.values(INSIGHTS_KEYS[product]).filter((k) => typeof k === "string" && k.includes("_") && k !== key);
      for (const k of others) {
        const row = top.items.find((i) => i.key === k);
        if (row) assert.ok(row.merged, `${k} shows a row of its own`);
        assert.ok(shown[1].activeRoutes.includes(`/app/services/${k}`), `Insights is not lit on ${k}`);
      }
    });
  }
});
