// test/stella-insights-menu.test.mjs - D-STELLA-INSIGHTS-OLD-TOP (16 Nov 2026).
//
// Brandon, 16 Nov 2026, on production: "the stella insights did not get pushed
// properly in the release, I still see the old insights at the top, that needs
// to be fixed".
//
// Cause: Insights round 2 (a0c31b24, 11 Nov 2026) moved STELLA's Insights PAGE
// onto the BI v2 design, but left STELLA's MENU on the 23 Oct 2026 shape: one
// "Insights" row at the top, under Dashboard (c0a3f6ae). ARION, SPARK and OLIVER
// have had the approved shape since 1 Nov 2026 (504eaf85, MOCKUP_*_INSIGHTS_BI_
// 2026-11-01, "those become the pattern for STELLA"): Dashboard first, Insights a
// dropdown and the LAST group. test/insights-bi.test.mjs block 6 only covered the
// first three, and the 23 Oct menu tests still pinned STELLA's top row.
//
// Each block goes red when that comes apart:
//   1. STELLA's last group is the Insights dropdown, the same shape as ARION's,
//      SPARK's and OLIVER's, holding Overview (its BI page), with Intelligence and
//      Reports merged and lighting Overview;
//   2. the old row at the top is gone: the top group shows Dashboard alone and no
//      STELLA Insights key sits in any other group;
//   3. a STELLA Insights address opens that group (the menu's auto-expand);
//   4. the page under Overview is the BI v2 page, drawn first: the router opens
//      StellaIAInsights, which draws InsightsBIView (slicers, key numbers, Doing well
//      and Focus, the charts), never the 23 Oct InsightsView / InsightsFrame with its
//      side list of areas;
//   5. Help says where it is now: the help index and the How To paths read
//      Ledger & Reporting > Insights > Overview.
//
// MUTATIONS RUN (edit -> this test -> restore), all RED:
//   M1 SubNav: put the 23 Oct row back under Dashboard and drop the last group  -> 1, 2 RED
//   M2 SubNav: the STELLA group's visible row label "Insights" (not "Overview")  -> 1 RED
//   M3 SubNav getDefaultSection: stella Insights paths return null again          -> 3 RED
//   M4 ProductInsightsPages: StellaIAInsights draws <InsightsView> (the old page) -> 4 RED
//   M5 SubNav: Reports (stella_ledger_reports) not merged                         -> 1 RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

import { readMenus } from "../scripts/gen-help-index.mjs";
import { INSIGHTS_KEYS } from "../src/analytics/insightsNav.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");

const MENUS = readMenus();
const K = INSIGHTS_KEYS.stella;
const STELLA_KEYS = [K.home, K.trends, K.reports, "stella_ia_insights_intelligence"];
const shown = (g) => g.items.filter((i) => !i.merged);
const last = (p) => MENUS[p].groups[MENUS[p].groups.length - 1];

describe("1. STELLA's Insights is the dropdown, the last group of the menu, like ARION, SPARK and OLIVER", () => {
  test("the last group is Insights, collapsible, with its own section id", () => {
    const g = last("stella");
    assert.equal(g.label, "Insights");
    assert.equal(g.collapsible, true);
    assert.equal(g.sectionId, "stella_insights");
  });
  test("the same shape as the other three (label, icon, collapsible)", () => {
    for (const p of ["arion", "spark", "oliver"]) {
      const g = last(p);
      assert.equal(g.label, last("stella").label, p);
      assert.equal(String(g.icon), String(last("stella").icon), `${p} icon`);
      assert.equal(g.collapsible, last("stella").collapsible, p);
    }
  });
  // 16 Nov 2026 (Brandon, after this went live: "Insights only has overview for STELLA where are the
  // trending and reporting?"): Overview, Trends and Reports; Intelligence stays a merged row.
  // 7 Dec 2026 (Brandon: "this should be exactly like the other insights"): Intelligence is a row of its own.
  test("Overview, Trends, Intelligence and Reports, like the other products", () => {
    const g = last("stella");
    assert.deepEqual(shown(g).map((i) => [i.label, i.key, i.route]), [
      ["Overview", K.home, `/app/services/${K.home}`],
      ["Trends", K.home, `/app/services/${K.home}?g=trends`],
      ["Intelligence", "stella_ia_insights_intelligence", "/app/services/stella_ia_insights_intelligence"],
      // 17 Nov 2026: IDA Ultra's Profit Analyst, on the planned Books plan key (MOCKUP_IDA_ULTRA_PROFIT_ANALYST_2026-11-17).
      ["Financial Strategy", "stella_ia_insights_books_plan", "/app/services/stella_ia_insights_books_plan"],
      ["Reports", K.reports, `/app/services/${K.reports}`],
    ]);
    const intel = g.items.find((i) => i.key === "stella_ia_insights_intelligence");
    assert.notEqual(intel.merged, true);
    assert.equal(K.intelligence, "stella_ia_insights_intelligence");
  });
});

describe("2. the old Insights row at the top is gone", () => {
  test("the top group shows Dashboard alone", () => {
    const top = MENUS.stella.groups[0];
    assert.equal(top.label, "");
    assert.deepEqual(top.items.map((i) => i.key), ["stella_dashboard"]);
  });
  test("no STELLA Insights key sits in any group but the last", () => {
    const groups = MENUS.stella.groups;
    for (const g of groups.slice(0, -1)) {
      for (const i of g.items) assert.ok(!STELLA_KEYS.includes(i.key), `${i.key} is still in "${g.label || "(top)"}"`);
    }
    assert.equal(groups.filter((g) => g.items.some((i) => i.key === K.home)).length, 1);
  });
});

describe("3. a STELLA Insights address opens the Insights group", () => {
  const nav = strip(read("src/components/SubNav.tsx"));
  const fn = nav.slice(nav.indexOf("function getDefaultSection"));
  test("Insights and Reports open stella_insights, checked before the Ledger prefix", () => {
    const line = /if \(path\.includes\("\/stella_ledger_reports"\) \|\| path\.includes\("\/stella_ia_insights_"\)\) return "([a-z_]+)";/.exec(fn);
    assert.ok(line, "no auto-expand line for STELLA Insights");
    assert.equal(line[1], "stella_insights");
    assert.ok(fn.indexOf(line[0]) < fn.indexOf('path.includes("/stella_ledger_")) return "stella_ledger"'), "the Ledger group would open instead");
  });
});

describe("4. the page under Overview is the BI v2 page, drawn first", () => {
  test("the router opens StellaIAInsights on the Insights key", () => {
    const router = read("src/pages/ServiceRouter.tsx");
    assert.match(router, /case 'stella_ia_insights_trends': stellaPage = <StellaIAInsights \/>; break;/);
    assert.match(router, /const StellaIAInsights = lazyNamed\(\(\) => import\('\.\/insights\/ProductInsightsPages'\), 'StellaIAInsights'\);/);
  });
  test("StellaIAInsights draws InsightsBIView, never the 23 Oct page", () => {
    const src = strip(read("src/pages/insights/ProductInsightsPages.tsx"));
    const body = src.slice(src.indexOf("export function StellaIAInsights"), src.indexOf("// ── ARGUS"));
    assert.match(body, /<InsightsBIView\b/);
    assert.doesNotMatch(body, /<Insights(View|Frame|Home)\b/);
  });

  // The page itself, rendered with oliver-api's STELLA answer (test/fixtures/stella-insights-detail.json).
  const esbuild = createRequire(path.join(ROOT, "package.json"))("esbuild");
  const FIXTURE = read("test/fixtures/stella-insights-detail.json");
  const stub = {
    name: "stub-hooks",
    setup(b) {
      b.onResolve({ filter: /hooks\/(useProductAccess|useProductInsightsPayload|useArionInsightsPayload)$/ }, (a) => ({ path: a.path.split("/").pop(), namespace: "stub" }));
      b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({
        loader: "js",
        contents: a.path === "useProductInsightsPayload"
          ? `const P = ${FIXTURE}; export function useProductInsightsPayload(){ return { status: "ready", payload: P, error: null }; }`
          : a.path === "useArionInsightsPayload" ? "export function useArionInsightsPayload(){ return null; }"
          : "export function useProductAccess(){ return { payload: null }; }",
      }));
    },
  };
  const built = esbuild.build({
    stdin: {
      contents: `
        import { createElement as h } from "react";
        import { renderToStaticMarkup } from "react-dom/server.browser";
        import { MemoryRouter, Routes, Route } from "react-router-dom";
        import { StellaIAInsights } from "./src/pages/insights/ProductInsightsPages.tsx";
        export const render = (at) => renderToStaticMarkup(h(MemoryRouter, { initialEntries: [at] },
          h(Routes, null, h(Route, { path: "/app/services/:serviceKey", element: h(StellaIAInsights) }))));
      `,
      resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    plugins: [stub],
    define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
  }).then((r) => import(`data:text/javascript;base64,${Buffer.from(r.outputFiles[0].text, "utf8").toString("base64")}`));

  test("rendered: the BI page's parts in order at the top, and no side list of areas", async () => {
    const ui = await built;
    const html = ui.render("/app/services/stella_ia_insights_trends?month=2026-08&basis=cash");
    assert.match(html, /data-insights-product="stella"/);
    const order = ['data-tour="insights-slicers"', 'data-tour="stella-report-period"', 'data-tour="insights-kpis"', 'data-tour="insights-ida-says"', 'data-tour="insights-visuals"'];
    const at = order.map((m) => html.indexOf(m));
    for (const [i, n] of at.entries()) assert.ok(n >= 0, `${order[i]} is not drawn`);
    assert.deepEqual([...at].sort((a, b) => a - b), at, "the BI page's parts are out of order");
    // The 23 Oct page: InsightsFrame's side list and chips, InsightsHome's score tiles and area cards.
    for (const old of ["data-insights-side=", "data-insights-chip=", "data-insights-tile=", "data-insights-search"]) {
      assert.equal(html.includes(old), false, `the old Insights page's ${old} is drawn`);
    }
    // Nothing of the page's own is drawn above the BI page's first part (print styles are a <style>).
    const before = html.slice(0, html.indexOf('data-insights-product="stella"')).replace(/<style[\s\S]*?<\/style>/g, "");
    assert.doesNotMatch(before, /data-tour=|data-insights-/, "something is drawn above the BI page");
  });
});

describe("5. Help says where it is now", () => {
  const index = JSON.parse(read("src/help/helpIndex.json"));
  const entry = (id) => index.entries.find((e) => e.id === id);
  test("the help index: Ledger & Reporting > Insights > Overview", () => {
    const e = entry("stella_ia_insights_trends");
    assert.deepEqual(e.path, ["Ledger & Reporting", "Insights", "Overview"]);
    assert.equal(e.section, "Insights");
    assert.equal(e.name, "Insights Overview");
    // 16 Nov 2026 (Brandon: "where are the trending and reporting?"): Reports is a row of its own again.
    assert.deepEqual(entry("stella_ledger_reports").path, ["Ledger & Reporting", "Insights", "Reports"]);
  });
  test("the How To topics name the new path, never the row under Dashboard", () => {
    for (const f of ["reports-close-month", "stella-basics", "insights-basics"]) {
      const s = read(`src/help/howto/${f}.ts`);
      // 17 Nov 2026: Financial Strategy is a row of the Insights group too (SubNav stella_ia_insights_books_plan).
      assert.doesNotMatch(s, /Ledger & Reporting → Insights(?! → (?:Overview|Trends|Reports|Financial Strategy))/, `${f} still says Ledger & Reporting → Insights`);
    }
    assert.match(read("src/help/howto/reports-close-month.ts"), /path: \["Ledger & Reporting", "Insights", "Overview"\]/);
  });
  test("the Tour says Insights is the last group of the STELLA menu", () => {
    assert.match(read("src/journeys/content/stellaPages.ts"), /Insights is the last group of the STELLA menu: Insights, then Overview\./);
  });
});
