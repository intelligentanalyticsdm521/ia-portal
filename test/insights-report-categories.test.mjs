// insights-report-categories.test.mjs - every report on a product's Insights > Reports page has a
// category, and the category filter (chips, one or more, All by default, with counts) narrows the list
// to the UNION of the chips picked (Brandon, 16 Nov 2026: "add a dynamic filter option where you can
// select one or more places"). Fixtures are the ones test/insights-bi.test.mjs uses (the same pages as
// production draws them: ARION's dev fixture, SPARK and OLIVER seeded series, STELLA's detail, ARGUS
// from all of them).
//
// MUTATIONS RUN (edit -> this test -> restore), each turned this file RED:
//   M1 reportCategories BY_SECTION: delete  "books.tax": "Tax reports"      -> 1 RED
//   M2 reportCategories.passesCategories: return true always                 -> 3 (union), 5 (rendered filter) RED
//   M3 reportCategories.passesCategories: the intersection (every)            -> 3 (union) RED
//   M4 InsightsBI: drop the chips block                                       -> 4, 5 RED
//   M5 reportCategories EXTRAS: delete  seo_report                            -> 2 (More reports) RED
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

import {
  REPORT_CATEGORIES, OTHER_CATEGORY, categoryOf, extraCategoryOf, knownExtraIds, categoryChips,
  passesCategories, toggleCategory, loadSelectedCategories, saveSelectedCategories,
} from "../src/analytics/reportCategories.ts";
import { reportEntries, INSIGHTS_KEYS } from "../src/analytics/insightsNav.ts";
import { arionData, sparkData, oliverData, stellaData, argusData } from "../src/analytics/insightsData.ts";
import { parseBIAddress, withReportDataPoints } from "../src/analytics/insightsBI.ts";
import { ARION_MIRROR, SPARK_MIRROR, OLIVER_MIRROR, ARGUS_MIRROR } from "../src/analytics/intelligenceMirror.ts";
import { demoSparkMetrics, SPARK_DASHBOARDS } from "../src/analytics/sparkDashboards.ts";
import { demoSparkDetail } from "../src/analytics/sparkDetail.ts";
import { demoOliverMetrics, OLIVER_DASHBOARDS } from "../src/analytics/oliverDashboards.ts";
import { demoOliverDetail } from "../src/analytics/oliverDetail.ts";
import { ARION_DASHBOARDS } from "../src/analytics/arionDashboards.ts";
import { STELLA_DASHBOARDS } from "../src/analytics/stellaDashboards.ts";
import { ARGUS_DASHBOARDS } from "../src/analytics/argusDashboards.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const ARION = JSON.parse(read("test/fixtures/arion-insights-metrics.json"));
const STELLA = JSON.parse(read("test/fixtures/stella-insights-detail.json"));
const SEED = "insights-bi";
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
  DATA.argus = argusData({ seed: SEED, arionPayload: ARION, sparkPayload: SPARK_REAL, oliverPayload: OLIVER_REAL, others: [DATA.arion.model, DATA.spark.model, DATA.oliver.model, DATA.stella.model] });
}
const PRODUCTS = ["stella", "arion", "spark", "oliver", "argus"];

/** Server report ids and sections that no fixture carries (rv-arion lib/arionMetrics.js + arionDetail.js, rv-lumen productMetrics.js, read 16 Nov 2026). */
const SERVER = {
  arion: [
    ["keyword_movement", "search_visibility.keyword_rankings"], ["striking_distance", "search_visibility.keyword_rankings"], ["share_of_voice", "search_visibility.keyword_rankings"],
    ["query_performance", "search_visibility.search_traffic"], ["page_search_performance", "search_visibility.search_traffic"], ["search_device_split", "search_visibility.search_traffic"],
    ["search_by_country", "search_visibility.search_traffic"], ["page_query_pairs", "search_visibility.search_traffic"], ["search_appearance", "search_visibility.search_traffic"],
    ["ctr_by_query", "search_visibility.click_through"], ["ctr_opportunity", "visibility_trajectory.ranking_opportunities"], ["trend_breaks", "visibility_trajectory.search_anomalies"],
    ["competitor_rankings", "search_visibility.competitive_position"], ["referring_domains", "search_visibility.domain_authority"], ["backlink_quality", "search_visibility.domain_authority"], ["anchor_text_profile", "search_visibility.domain_authority"],
    ["channel_breakdown", "audience_conversion.traffic_volume"], ["referral_sources", "audience_conversion.traffic_volume"], ["traffic_by_hour", "audience_conversion.traffic_volume"], ["traffic_by_medium", "audience_conversion.traffic_volume"], ["campaign_performance", "audience_conversion.traffic_volume"],
    ["device_breakdown", "audience_conversion.audience_mix"], ["geography", "audience_conversion.audience_mix"], ["audience_by_country", "audience_conversion.audience_mix"], ["browser_experience", "audience_conversion.audience_mix"], ["device_os_split", "audience_conversion.audience_mix"], ["new_vs_returning", "audience_conversion.audience_mix"],
    ["engagement_by_channel", "audience_conversion.engagement_quality"], ["engagement_by_page", "audience_conversion.engagement_quality"], ["conversion_by_source", "audience_conversion.conversions"],
    ["top_pages", "content.page_performance"], ["page_titles_read", "content.page_performance"], ["content_age", "content.content_freshness"], ["word_count_dist", "content.content_quality"], ["content_gap_keywords", "content.content_gaps"],
    ["content_library", "content.content_quality"], ["page_reachability", "content.content_quality"], ["media_library", "content.content_quality"],
    ["core_web_vitals", "technical.speed_cwv"], ["pagespeed_scores", "technical.speed_cwv"], ["pagespeed_field_data", "technical.speed_cwv"], ["pagespeed_opportunities", "technical.speed_cwv"], ["pagespeed_performance_audits", "technical.speed_cwv"],
    ["pagespeed_accessibility_audits", "technical.health_seo"], ["pagespeed_seo_audits", "technical.health_seo"], ["pagespeed_best_practice_audits", "technical.security"], ["pagespeed_history", "technical.speed_cwv"],
    ["audit_issues", "technical.health_seo"], ["vulnerabilities", "technical.security"], ["broken_links", "technical.crawl"], ["hosting_health", "technical.hosting"], ["component_upkeep", "technical.upkeep"],
    ["gbp_search_keywords", "local_presence.discovery"], ["gbp_visibility_split", "local_presence.discovery"], ["gbp_discovery_split", "local_presence.discovery"],
    ["gbp_actions", "local_presence.customer_actions"], ["gbp_action_breakdown", "local_presence.customer_actions"], ["review_feed", "local_presence.reputation"], ["post_feed", "local_presence.profile_activity"],
  ],
  spark: [
    ["spark_list_health", "contact_health.hygiene"], ["spark_segments", "contact_health.growth"], ["spark_tag_usage", "contact_health.hygiene"], ["spark_email_events", "deliverability.delivery"],
    ["spark_automation_coverage", "automation_retention.automation"], ["spark_forms", "lead_pipeline.inflow"], ["spark_contact_scoring", "contact_health.growth"], ["spark_accounts", "automation_retention.retention"],
    ["spark_lifecycle_stages", "contact_health.growth"], ["spark_send_times", "campaign_roi.campaign_opportunities"],
  ],
  oliver: [
    ["oliver_service_catalog", "sales_pipeline.quoting"], ["oliver_coupons", "revenue_cash.revenue"], ["oliver_job_reliability", "jobs_operations.reliability"], ["oliver_automation_runs", "jobs_operations.throughput"],
    ["oliver_proposal_funnel", "sales_pipeline.winning"], ["oliver_projects", "jobs_operations.throughput"], ["oliver_crew_roster", "crew_capacity.capacity"], ["oliver_overdue_invoices", "revenue_cash.collections"],
    ["oliver_job_status", "jobs_operations.throughput"], ["oliver_subscription_health", "customer_retention.recurring"], ["oliver_win_drivers", "pipeline_revenue.pipeline_opportunities"],
  ],
};

/** Every report this app can list for a product: the fixtures' reports and the server ids. */
function allReports(product) {
  const out = new Map();
  for (const e of reportEntries(DATA[product].model)) out.set(e.report.id, { id: e.report.id, section: e.report.section });
  for (const [id, section] of SERVER[product] || []) out.set(id, { id, section });
  return [...out.values()];
}

test("1. every report of every product has a category in that product's list (no Other, none dropped)", () => {
  for (const p of PRODUCTS) {
    const reports = allReports(p);
    assert.ok(reports.length >= 3, `${p} has reports`);
    for (const r of reports) {
      const c = categoryOf(p, r);
      assert.notEqual(c, OTHER_CATEGORY, `${p} ${r.id} (${r.section}) has no category`);
      assert.ok(REPORT_CATEGORIES[p].includes(c), `${p} ${r.id}: "${c}" is not one of ${p}'s categories`);
    }
  }
  // The statements Brandon named: tax reports hold Sales tax and 1099, as the fixture files them.
  const stella = new Map(allReports("stella").map((r) => [r.id, r]));
  for (const id of ["stella_sales_tax", "stella_1099"]) assert.equal(categoryOf("stella", stella.get(id)), "Tax reports", id);
  assert.equal(categoryOf("stella", stella.get("stella_balance_sheet")), "Financial statements");
  assert.equal(categoryOf("stella", stella.get("stella_ar_aging")), "Money owed");
  assert.equal(categoryOf("arion", { id: "keyword_movement", section: "search_visibility.keyword_rankings" }), "SEO");
});

test("1b. every section of every dashboard (trend and modeled) files in a category", () => {
  const sets = { arion: [ARION_DASHBOARDS, ARION_MIRROR], spark: [SPARK_DASHBOARDS, SPARK_MIRROR], oliver: [OLIVER_DASHBOARDS, OLIVER_MIRROR], stella: [STELLA_DASHBOARDS, null], argus: [ARGUS_DASHBOARDS, ARGUS_MIRROR] };
  for (const [p, [dash, mirror]] of Object.entries(sets)) {
    const keys = [];
    for (const d of dash) for (const s of d.sections) keys.push(`${d.key}.${s.key}`);
    for (const d of mirror?.dashboards || []) for (const s of d.sections) keys.push(`${d.key}.${s.key}`);
    for (const section of keys) assert.notEqual(categoryOf(p, { id: "x", section }), OTHER_CATEGORY, `${p} section ${section}`);
  }
});

test("2. every More-reports page has a category, and every page the products list is known", () => {
  const src = read("src/pages/insights/ProductInsightsPages.tsx");
  const listed = { arion: ["seo_report", "social_report"], spark: ["lead_pool", "contact_scoring", "score_distribution", "activity_stream", "alerts"], stella: ["accountant_pack", "budget_vs_actual", "custom_reports"], oliver: [] };
  for (const [p, ids] of Object.entries(listed)) {
    for (const id of ids) {
      assert.match(src, new RegExp(`id: "${id}"`), `${p} lists ${id}`);
      assert.ok(knownExtraIds(p).includes(id), `${p} ${id} known`);
      assert.ok(REPORT_CATEGORIES[p].includes(extraCategoryOf(p, id)), `${p} ${id} category`);
    }
  }
  assert.equal(extraCategoryOf("stella", "budget_vs_actual"), "Budgets");
  assert.equal(extraCategoryOf("arion", "social_report"), "Social");
});

test("3. the filter shows the union of the categories picked; none picked is All; counts add up", () => {
  for (const p of PRODUCTS) {
    const cats = reportEntries(DATA[p].model).map((e) => categoryOf(p, e.report));
    const chips = categoryChips(p, cats);
    assert.equal(chips.reduce((n, c) => n + c.count, 0), cats.length, `${p}: chip counts add up to every report`);
    assert.equal(cats.filter((c) => passesCategories(c, new Set())).length, cats.length, `${p}: none picked = All`);
    if (chips.length >= 2) {
      const [a, b] = chips;
      const one = cats.filter((c) => passesCategories(c, new Set([a.name])));
      const two = cats.filter((c) => passesCategories(c, new Set([a.name, b.name])));
      assert.equal(one.length, a.count);
      assert.equal(two.length, a.count + b.count, `${p}: two chips = the union`);
      assert.ok(two.every((c) => c === a.name || c === b.name));
    }
  }
  const s = toggleCategory(new Set(), "SEO");
  assert.deepEqual([...toggleCategory(s, "Website")].sort(), ["SEO", "Website"]);
  assert.deepEqual([...toggleCategory(s, "SEO")], [], "picking a chip again clears it");
  assert.deepEqual([...s], ["SEO"], "toggle never mutates");
  assert.ok(categoryChips("arion", ["SEO", "Mystery"]).some((c) => c.name === "Mystery"), "a row in an unlisted category still gets a chip");
});

test("3b. the remembered choice survives a reload and never throws", () => {
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  try {
    saveSelectedCategories("stella", new Set(["Tax reports", "Money owed"]));
    assert.deepEqual([...loadSelectedCategories("stella")].sort(), ["Money owed", "Tax reports"]);
    assert.equal(loadSelectedCategories("arion").size, 0, "per product");
    saveSelectedCategories("stella", new Set());
    assert.equal(loadSelectedCategories("stella").size, 0);
    store.set("ida.reportCategories.spark", "{not json");
    assert.equal(loadSelectedCategories("spark").size, 0, "bad stored text is ignored");
    globalThis.localStorage = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); }, removeItem() { throw new Error("blocked"); } };
    assert.equal(loadSelectedCategories("stella").size, 0);
    assert.doesNotThrow(() => saveSelectedCategories("stella", new Set(["x"])));
  } finally { delete globalThis.localStorage; }
});

// ── the page, rendered (react-dom/server, as test/insights-bi.test.mjs does) ──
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
      export const render = (props, at) => renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [at || "/"] }, createElement(InsightsBIView, props)));
    `,
    resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
  },
  bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
  plugins: [stub],
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
});
const ui = await import(`data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text, "utf8").toString("base64")}`);
const reportsPage = (p, extra = {}) => ui.render({ data: DATA[p], address: parseBIAddress(INSIGHTS_KEYS[p].reports, ""), answers: {}, ...extra });
const EXTRAS = {
  stella: [{ id: "budget_vs_actual", label: "Budget vs actual", href: "/app/services/stella_budgets" }],
  arion: [{ id: "seo_report", label: "Your SEO report", href: "/x" }, { id: "social_report", label: "Social report", href: "/y" }],
};
const esc = (s) => s.replace(/&/g, "&amp;");
const pressed = (html, name) => new RegExp(`data-bi-category="${esc(name)}"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*data-bi-category="${esc(name)}"`).test(html);

test("4. each Reports page draws an All chip and one chip per category, with counts", () => {
  for (const p of PRODUCTS) {
    const html = reportsPage(p, { extraReports: EXTRAS[p] || [] });
    const cats = [...reportEntries(DATA[p].model).map((e) => categoryOf(p, e.report)), ...(EXTRAS[p] || []).map((x) => extraCategoryOf(p, x.id))];
    const chips = categoryChips(p, cats);
    if (chips.length < 2) { assert.ok(!html.includes("data-bi-categories"), `${p}: one category, no filter`); continue; }
    assert.ok(html.includes("data-bi-categories"), `${p} has the filter`);
    assert.ok(html.includes(`>All <span style="opacity:.7">${cats.length}</span>`) || html.includes(`>All <span style="opacity:0.7">${cats.length}</span>`), `${p}: All shows ${cats.length}`);
    for (const c of chips) assert.ok(html.includes(`data-bi-category="${esc(c.name)}"`), `${p}: chip ${c.name}`);
    assert.ok(pressed(html, "All"), `${p}: All is on by default`);
  }
});

test("5. a remembered pick narrows the rendered list to the union of the chips", () => {
  const p = "stella";
  const rows = reportEntries(DATA[p].model).map((e) => ({ id: e.report.id, c: categoryOf(p, e.report) }));
  const chips = categoryChips(p, rows.map((x) => x.c));
  assert.ok(chips.length >= 3, "stella fixture has three categories");
  const pick = [chips[0].name, chips[1].name];
  const store = new Map([[`ida.reportCategories.${p}`, JSON.stringify(pick)]]);
  globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem() {}, removeItem() {} };
  try {
    const html = reportsPage(p, { extraReports: [] });
    const shown = new Set([...html.matchAll(/data-bi-list="([^"]+)"/g)].map((m) => m[1]));
    const want = rows.filter((x) => pick.includes(x.c)).map((x) => x.id);
    const hidden = rows.filter((x) => !pick.includes(x.c)).map((x) => x.id);
    assert.ok(want.length > 0 && hidden.length > 0);
    for (const id of want) assert.ok(shown.has(id), `${id} shown`);
    for (const id of hidden) assert.ok(!shown.has(id), `${id} hidden`);
    for (const name of pick) assert.ok(pressed(html, name), `${name} is on`);
    assert.ok(!pressed(html, "All"), "All is off when chips are picked");
  } finally { delete globalThis.localStorage; }
});
