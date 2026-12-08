// test/sales-leads-menu.test.mjs — the Sales & Leads menu, Portal side
// (SCOPE_SALES_LEADS_MENU_BUILD_2026-11-02, approved mockup v4). The pure halves
// (lib/salesApi, salesForecast, salesProposals, salesPlans, salesBookingPage)
// are executed, the API calls with fakes; the pages are source-pinned.
//
//   1. the menu: Leads and Sales sections, Find leads, old routes still open
//   2. Deals: the forecast on top, the old panels gone from the board
//   3. the full forecast report: filters into the one call, every section, plan cards
//   4. the Proposals list: rows, chips, tabs, New proposal = Make a proposal's start
//   5. Follow up and the sales booking page: their calls, the Booking link default
//   6. plan cards: the plan the page needs, what it adds, Stripe's price
//
// MUTATION RUN (each made RED, then put back): normalizeForecast reading only
// `totals` (the old `total` answer shows $0); proposalChip ignoring the approval
// list; forecastPath sending empty filters; AppShell filtering Find leads out.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import {
  forecastPath, getForecast, getFollowUpTemplates, followUpPath, startFollowUp, followUpRunRoute,
  normalizeBookingPage, getSalesBookingPage, saveSalesBookingPage, defaultBookingPageId, getProposalsList,
} from "../src/lib/salesApi.ts";
import {
  normalizeForecast, percentOf, expectedThisMonth, next90, dateRange, monthLabel, shortMoney, chartMonths, rateWords, DATE_RANGES,
} from "../src/lib/salesForecast.ts";
import { proposalChip, proposalRows, rowsInTab, tabsFor, PROPOSALS_WORDS } from "../src/lib/salesProposals.ts";
import { SALES_PLAN_ADDS, tierOfNeeds, planCardTitle, SALES_PAGE_KEYS, FIND_LEADS_WORDS } from "../src/lib/salesPlans.ts";
import { defaultHours, hoursProblem, BOOKING_PAGE_WORDS } from "../src/lib/salesBookingPage.ts";
import { SALES_SETTINGS_HOOKS } from "../src/lib/salesSignals.ts";
import { SERVICE_CATALOG } from "../src/config/serviceCatalog.ts";
import { menuPathForRoute } from "../src/help/helpDocs.ts";
import { unsafeHits } from "../scripts/help-safety.mjs";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

/** A fake `get` that answers by address and records every call. */
function fakeGet(answers) {
  const calls = [];
  const get = async (p) => {
    calls.push(p);
    for (const [prefix, v] of Object.entries(answers)) if (p.startsWith(prefix)) { if (v instanceof Error) throw v; return typeof v === "function" ? v(p) : v; }
    throw new Error(`no answer for ${p}`);
  };
  return { get, calls };
}

const NEW_ANSWER = {
  totals: { open_value: 48500, expected: 21300, won: 7500, lost_count: 3, win_rate: 0.38, avg_days_to_close: 23 },
  by_month: [
    { month: "2026-12-01", deals: 4, open_value: 21600, expected: 8900, won: 0 },
    { month: "2026-11", deals: 3, open_value: 12700, expected: 9100, won: 7500 },
    { month: "bad", deals: 1, open_value: 1, expected: 1, won: 0 },
  ],
  by_source: [{ source: "Website form", deals: 4, open_value: 19300, win_rate: 45 }],
  by_rep: [{ owner: "brandon@example.test", deals: 6, open_value: 31200, expected: 14600 }],
  reasons: {
    won: { deals: 2, value: 7500, without_reason: 0, reasons: [{ reason: "Price", deals: 2, value: 7500 }] },
    lost: { deals: 3, value: 9000, without_reason: 1, reasons: [{ reason: "Price too high", deals: 2, value: 6000 }] },
    stage_days: [{ stage_id: 1, name: "New", avg_days: 3, open_now: 2, stalled: 0 }],
    stalled: [{ deal_id: 9, title: "Elm St", value: 4200, owner: null, stage: "Negotiation", days: 14, usual_days: 6 }],
    stall_rule: "Stalled: twice a stage's usual days.",
  },
};

describe("1. the menu", () => {
  const nav = read("src/components/SubNav.tsx");
  test("Find leads is one row on the lead search's key, with its own id; Proposals on proposal tracking's key", () => {
    assert.match(nav, /\{ key: "spark_leadgen_new", id: "spark_find_leads", label: "Find leads", route: "\/app\/services\/spark_leadgen_new" \}/);
    assert.match(nav, /\{ key: "spark_sales_quote_tracking", label: "Proposals", route: "\/app\/services\/spark_sales_quote_tracking" \}/);
    assert.match(nav, /\{ key: "spark_deals", label: "Deals", route: "\/app\/services\/spark_deals", activeRoutes: \["\/app\/services\/spark_sales_forecast"\] \}/, "Deals stays lit on its Full report");
    const keys = JSON.parse(read("test/fixtures/feature-keys.json")).keys;
    for (const k of ["spark_leadgen_new", "spark_sales_quote_tracking", "spark_sales_forecast"]) assert.ok(keys.includes(k), `${k} is a catalog key`);
  });
  test("the menu keeps Find leads when the search allow-list says no; the page says why", () => {
    const shell = read("src/components/AppShell.tsx");
    assert.match(shell, /\(leadgenAllowed \|\| !LEADGEN_LOCKED_KEYS\.includes\(i\.key\) \|\| i\.id === FIND_LEADS_ROW\)/);
    assert.match(shell, /const FIND_LEADS_ROW = "spark_find_leads";/);
    const page = read("src/pages/spark/SparkFindLeadsPage.tsx");
    assert.match(page, /access\.reason === "package_required"\s*\? <LeadsPlanCard message=\{access\.message\} \/>/);
    assert.match(page, /<SparkLeadGenNewPage embedded \/>/);
    assert.match(page, /<SparkSearchProfilesPage embedded \/>/);
  });
  test("old routes keep resolving: Search Profiles opens its tab, the search's own address is untouched", () => {
    const router = read("src/pages/ServiceRouter.tsx");
    assert.match(router, /if \(serviceKey === 'spark_search_profiles'\) \{\s*return <Navigate to="\/app\/services\/spark_leadgen_new\?tab=profiles" replace \/>;/);
    assert.match(router, /LEADGEN_LOCKED_KEYS\.includes\(serviceKey\) && serviceKey !== 'spark_leadgen_new'/);
    assert.match(router, /case 'spark_leadgen_new': sparkPage = <SparkFindLeadsPage \/>; break;/);
    assert.match(router, /case 'spark_sales_quote_tracking': sparkPage = <SparkProposalsPage \/>; break;/);
    assert.match(router, /case 'spark_sales_forecast': sparkPage = <SparkForecastReportPage \/>; break;/);
    assert.match(read("src/App.tsx"), /<Route path="b2b_new" element=/, "/app/spark/leadgen/b2b_new still opens the search");
    for (const k of ["spark_leadgen_new", "spark_sales_quote_tracking", "spark_sales_forecast"]) assert.ok(SERVICE_CATALOG.find((s) => s.key === k), `${k} catalog row`);
  });
  test("each page's menu path: Leads, Sales, and the report under Deals", () => {
    assert.deepEqual(menuPathForRoute("/app/services/spark_leadgen_new"), ["CRM & Marketing", "Leads", "Find leads"]);
    assert.deepEqual(menuPathForRoute("/app/services/spark_sales_quote_tracking"), ["CRM & Marketing", "Sales", "Proposals"]);
    assert.deepEqual(menuPathForRoute("/app/services/spark_sales_forecast"), ["CRM & Marketing", "Sales", "Deals"]);
    assert.deepEqual(menuPathForRoute("/app/services/spark_call_list"), ["CRM & Marketing", "Outreach", "Call list"]);
  });
  test("a locked Sales page shows the plan card (PlanWall), Find leads the Leads price", () => {
    const wall = read("src/components/PlanWall.tsx");
    assert.match(wall, /spark_leadgen_new: \(\) => <LeadsPlanCard inline \/>/);
    assert.match(wall, /SALES_PAGE_KEYS\.map\(\(k\) => \[k, \(needs: string\) => <SalesPlanAdds needs=\{needs\} \/>\]\)/);
    assert.deepEqual([...SALES_PAGE_KEYS].sort(), ["spark_deals", "spark_pipelines", "spark_sales_forecast", "spark_sales_quote_tracking"]);
  });
});

describe("2. Deals: the forecast on top", () => {
  const page = read("src/pages/spark/SparkDealsPage.tsx");
  // Wave 5 (28 Nov 2026, RR-k2.1): the card opens from the Forecast button in the line above the board.
  test("the forecast card sits above the board; the old strip, forecast and reasons panels are gone", () => {
    assert.match(page, /\{panel === "forecast" && pipelines\.length > 0 && <DealsForecastCard get=\{get\} pipelineId=\{pipelineId\} refreshKey=\{boardTick\} deals=\{deals\} \/>\}/);
    assert.ok(page.indexOf("<DealsForecastCard") < page.indexOf("data-sales-board"), "on top of the board");
    for (const gone of ["SparkStatStrip", "ForecastReasonsPanel", "data-forecast-by-rep", "forecastWords("]) assert.ok(!page.includes(gone), gone);
  });
  test("the card: four numbers, the chart, and Full report to the report on this pipeline", () => {
    const card = read("src/components/spark/sales/DealsForecastCard.tsx");
    for (const k of ["W.openValue", "W.thisMonth", "W.next90", "W.winRate"]) assert.ok(card.includes(k), k);
    assert.match(card, /getForecast\(get, \{ pipeline_id: pipelineId \}\), getForecast\(get, \{ pipeline_id: pipelineId, \.\.\.next90\(\) \}\)/);
    assert.match(card, /<ForecastChart months=\{chartMonths\(all\)\} \/>/);
    assert.match(card, /data-forecast-full-report/);
  });
  test("the chart's colors are the SPARK chart order: Coral, then IA Core Blue 80%", () => {
    const chart = read("src/components/spark/sales/ForecastChart.tsx");
    assert.match(chart, /export const WON_COLOR = PRODUCT_COLORS\.spark;/);
    // Brand by host, part 2: IA Core Blue 80% on the IA address (PLATFORM_BLUE_80 is
    // exactly IA_CORE_BLUE_80 there), its IDA equivalent on portal.getida.ai.
    assert.match(chart, /export const EXPECTED_COLOR = PLATFORM_BLUE_80;/);
    assert.match(read("src/config/productTheme.ts"), /export const PLATFORM_BLUE_80 = brandColor\(IA_CORE_BLUE_80\);/);
    assert.match(read("src/config/productTheme.ts"), /spark: "#E64A28"/);
    assert.match(chart, /data-forecast-legend/, "a legend for the two series");
  });
});

describe("3. the forecast: one call, any answer", () => {
  test("forecastPath sends only the filters that are set", () => {
    assert.equal(forecastPath(), "/api/v1/deals/forecast");
    assert.equal(forecastPath({ pipeline_id: 3, owner_user_id: "", stage_id: null, source: "Website form", from: "2026-11-01", to: "2027-01-30" }),
      "/api/v1/deals/forecast?from=2026-11-01&to=2027-01-30&pipeline_id=3&source=Website+form");
  });
  test("the new answer: totals, months sorted and cleaned, sources, reps, reasons from stage_days", () => {
    const f = normalizeForecast(NEW_ANSWER);
    assert.equal(f.totals.open_value, 48500);
    assert.equal(f.totals.win_rate, 38, "0.38 reads as 38%");
    assert.deepEqual(f.by_month.map((m) => m.month), ["2026-11", "2026-12"]);
    assert.equal(f.by_source[0].win_rate, 45);
    assert.equal(f.by_rep[0].owner, "brandon@example.test");
    assert.equal(f.reasons.stages[0].name, "New");
    assert.equal(f.reasons.lost.reasons[0].reason, "Price too high");
  });
  test("the answer before 2 Nov (total, weighted) still shows its numbers; no Growth, no Authority = null", () => {
    const f = normalizeForecast({ total: { deals: 3, value: 3400, weighted: 1400 }, by_rep: null });
    assert.equal(f.totals.open_value, 3400);
    assert.equal(f.totals.expected, 1400);
    assert.equal(f.by_rep, null);
    assert.equal(f.reasons, null);
    assert.equal(f.totals.win_rate, null);
    assert.equal(rateWords(f.totals.win_rate), "-");
  });
  test("getForecast unwraps { data } and asks the address once", async () => {
    const { get, calls } = fakeGet({ "/api/v1/deals/forecast": { data: NEW_ANSWER } });
    const f = await getForecast(get, { pipeline_id: 2 });
    assert.equal(f.totals.expected, 21300);
    assert.deepEqual(calls, ["/api/v1/deals/forecast?pipeline_id=2"]);
  });
  test("the cards' dates: this month from by_month, the next 90 days as a window", () => {
    const now = new Date(2026, 10, 2);
    assert.equal(expectedThisMonth(normalizeForecast(NEW_ANSWER), now), 9100);
    assert.deepEqual(next90(now), { from: "2026-11-02", to: "2027-01-31" });
    assert.deepEqual(dateRange("month", now), { from: "2026-11-01", to: "2026-11-30" });
    assert.deepEqual(dateRange("quarter", now), { from: "2026-10-01", to: "2026-12-31" });
    assert.deepEqual(dateRange("all", now), { from: null, to: null });
    assert.equal(DATE_RANGES[0].label, "Next 90 days", "the report opens on the next 90 days");
    assert.equal(monthLabel("2026-11", now), "Nov");
    assert.equal(monthLabel("2027-01", now), "Jan 2027");
    assert.equal(shortMoney(9100), "$9.1k");
    assert.equal(percentOf(38), 38);
    assert.deepEqual(chartMonths(normalizeForecast({ by_month: [{ month: "2026-10", won: 0, expected: 0 }, { month: "2026-11", won: 1, expected: 0 }] })).map((m) => m.month), ["2026-11"]);
  });
  test("the report page: Back to Deals top left, the five filters into the one call, every section, plan cards below the plan", () => {
    const p = read("src/pages/spark/SparkForecastReportPage.tsx");
    assert.match(p, /leading=\{\s*<button type="button" onClick=\{\(\) => navigate\(DEALS\)\}[^>]*data-back-to-deals>/);
    for (const f of ["dates", "pipeline", "rep", "stage", "source"]) assert.match(p, new RegExp(`data-filter="${f}"`), f);
    assert.match(p, /owner_user_id: rep \|\| null, stage_id: stageId \|\| null, source: source \|\| null/);
    assert.match(p, /\{byRepOpen && \(\s*<select aria-label="Rep"/, "the rep filter is Growth's");
    for (const s of ["data-report-by-month", "data-report-by-source", "data-report-by-rep", "data-report-reasons"]) assert.ok(p.includes(s), s);
    // 3 Nov 2026: by rep and the reasons are SPARK Business.
    assert.equal((p.match(/<SalesSectionPlanCard tier="business"/g) || []).length, 2);
    assert.match(p, /<ForecastReasonsView data=\{data\.reasons\}/);
  });
});

describe("4. Proposals", () => {
  const P = (o) => ({ proposal_id: "P1", title: "Snow season", status: "sent", total: 2500, sent_at: "2026-10-30T12:00:00Z", customer_company: "Bob Burgers", ...o });
  test("each chip, in the order that matters", () => {
    assert.equal(proposalChip(P({ status: "accepted" }), null, true).key, "accepted", "accepted beats waiting");
    assert.equal(proposalChip(P({ status: "declined" }), null, false).label, "Declined");
    assert.equal(proposalChip(P({ status: "draft" }), null, true).label, "Needs approval");
    assert.equal(proposalChip(P({ status: "draft" }), null, false).label, "Draft");
    assert.equal(proposalChip(P({ changes_requested_at: "2026-10-29" }), null, false).label, "Asked for edits");
    assert.equal(proposalChip(P(), { state: "gone_quiet", quiet_days: 6 }, false).label, "Gone quiet, 6 days");
    assert.equal(proposalChip(P(), { state: "viewed_again", view_count: 2 }, false).label, "Viewed again, 2x");
    assert.equal(proposalChip(P({ status: "viewed", viewed_count: 1 }), null, false).label, "Opened");
    assert.equal(proposalChip(P(), null, false).label, "Sent");
  });
  test("rows: the deal that holds each, its tracking chip, per-event totals, newest first; tabs count", () => {
    const rows = proposalRows({
      proposals: [P(), P({ proposal_id: "P2", status: "draft", sent_at: null, created_at: "2026-11-01", customer_company: null, customer_name: "Ada Lane" }), P({ proposal_id: "p3", pricing_basis: "per_event", total: null, sent_at: "2026-10-01" })],
      deals: [{ id: 7, title: "Deal for Bob Burgers", proposal_id: "p1" }],
      signals: { data: { 7: { quote: { state: "gone_quiet", quiet_days: 6 } } } },
      approvals: [{ proposal_id: "P2" }],
    });
    assert.deepEqual(rows.map((r) => r.id), ["P2", "P1", "p3"]);
    assert.equal(rows[1].dealTitle, "Deal for Bob Burgers");
    assert.equal(rows[1].chip.key, "gone_quiet");
    assert.equal(rows[0].customer, "Ada Lane");
    assert.equal(rows[0].chip.key, "needs_approval");
    assert.equal(rows[2].perEvent, true);
    assert.equal(rows[2].total, null);
    assert.equal(rowsInTab(rows, "quiet").length, 1);
    assert.equal(rowsInTab(rows, "approval").length, 1);
    assert.deepEqual(tabsFor(false).map((t) => t.label), ["All", "Gone quiet", "Accepted", "Drafts"]);
    assert.deepEqual(tabsFor(true).map((t) => t.label), ["All", "Needs my approval", "Gone quiet", "Accepted", "Drafts"]);
    assert.deepEqual([...PROPOSALS_WORDS.head], ["Customer", "Proposal", "Deal", "Total", "Status", "Sent"]);
  });
  test("getProposalsList: OLIVER's list, the deals that hold one, one signals call, approvals only with Authority; extras fail soft", async () => {
    const spark = fakeGet({ "/api/v1/deals?": { data: [{ id: 7, title: "D", proposal_id: "P1" }, { id: 8, title: "E", proposal_id: null }] }, "/api/v1/deals/signals": { data: {} } });
    const oliver = fakeGet({ "/proposals/approvals": { waiting: [{ proposal_id: "P1" }] }, "/proposals": { proposals: [P()] } });
    const a = await getProposalsList(spark, oliver, true);
    assert.equal(a.proposals.length, 1);
    assert.deepEqual(a.deals.map((d) => d.id), [7]);
    assert.deepEqual(spark.calls, ["/api/v1/deals?limit=200", "/api/v1/deals/signals?ids=7"]);
    assert.ok(oliver.calls.includes("/proposals/approvals"));
    const o2 = fakeGet({ "/proposals": { proposals: [P()] } });
    const s2 = fakeGet({ "/api/v1/deals?": new Error("SPARK API 403") });
    const b = await getProposalsList(s2, o2, false);
    assert.deepEqual(b.deals, []);
    assert.deepEqual(o2.calls, ["/proposals"], "no approvals call below Authority");
  });
  test("the page: + New proposal opens the builder's start (no deal), a row opens that proposal", () => {
    const p = read("src/pages/spark/SparkProposalsPage.tsx");
    assert.match(p, /onClick=\{\(\) => setOpen\(""\)\}[^>]*data-new-proposal/);
    assert.match(p, /onClick=\{\(\) => setOpen\(r\.id\)\} data-proposal-row/);
    assert.match(p, /<ProposalStudio\s+api=\{\{ get: oliver\.get, post: oliver\.post, patch: oliver\.patch \}\}\s+proposalId=\{open \|\| null\}/);
    assert.doesNotMatch(p, /deal=\{/, "a new proposal starts with no deal, as the builder's own start");
    assert.doesNotMatch(p, /\/quotes/, "quotes stay in OLIVER");
  });
});

describe("5. Follow up and the sales booking page", () => {
  test("Follow up: templates, the deal's and the contact's start, and where the run shows", async () => {
    const { get } = fakeGet({ "/api/v1/deals/follow-up-templates": { data: [{ key: "after_proposal", name: "Follow up after a proposal", description: "x", locked: false, needs: null }, { key: "quiet", name: "Wake a quiet deal", locked: true, needs: "SPARK Sales Growth" }] } });
    const list = await getFollowUpTemplates(get);
    assert.equal(list[1].locked, true);
    assert.equal(list[1].needs, "SPARK Sales Growth");
    assert.equal(followUpPath({ kind: "deal", id: 4 }), "/api/v1/deals/4/follow-up");
    assert.equal(followUpPath({ kind: "contact", id: 9 }), "/api/v1/deals/people/9/follow-up");
    const posts = [];
    const run = await startFollowUp(async (p, b) => { posts.push([p, b]); return { data: { flow_id: 12, run_id: 30 } }; }, { kind: "deal", id: 4 }, "after_proposal");
    assert.deepEqual(posts, [["/api/v1/deals/4/follow-up", { template_key: "after_proposal" }]]);
    assert.equal(followUpRunRoute(run), "/app/services/spark_journey_builder?flow=12");
    assert.equal(followUpRunRoute({ flow_id: null, run_id: null }), "/app/services/spark_journey_builder");
  });
  test("the sales booking page: read, saved, windows from JSON text, the deal card's default", async () => {
    assert.equal(normalizeBookingPage(null), null);
    const p = normalizeBookingPage({ booking_page_id: "B1", title: "Book a visit", url: "https://book.example.test/x", duration_minutes: 45, availability: '[{"day_of_week":1,"start_time":"09:00","end_time":"17:00"}]', is_active: 1 });
    assert.equal(p.availability.length, 1);
    assert.equal(p.is_active, true);
    const { get } = fakeGet({ "/api/v1/deals/sales-booking-page": { data: { page: null } } });
    assert.equal(await getSalesBookingPage(get), null);
    const puts = [];
    await saveSalesBookingPage(async (path, body) => { puts.push([path, body]); return { data: { page: { ...body, booking_page_id: "B1" } } }; },
      { title: "Book a visit", duration_minutes: 30, availability: defaultHours(), is_active: true, intro: "Hi" });
    assert.equal(puts[0][0], "/api/v1/deals/sales-booking-page");
    assert.deepEqual(Object.keys(puts[0][1]).sort(), ["availability", "duration_minutes", "intro", "is_active", "title"]);
    assert.equal(defaultBookingPageId([{ booking_page_id: "O1", kind: "oliver" }, { booking_page_id: "S1", kind: "sales" }]), "S1");
    assert.equal(defaultBookingPageId([{ booking_page_id: "O1" }]), "O1");
    assert.equal(defaultBookingPageId([]), "");
  });
  test("weekly hours: Monday to Friday to start, and what stops a save", () => {
    assert.deepEqual(defaultHours().map((h) => h.day_of_week), [1, 2, 3, 4, 5]);
    assert.match(hoursProblem("", defaultHours()), /title/);
    assert.match(hoursProblem("Book", []), /at least one day/);
    assert.match(hoursProblem("Book", [{ day_of_week: 2, start_time: "17:00", end_time: "09:00" }]), /^Tuesday: the end time/);
    assert.equal(hoursProblem("Book", defaultHours()), null);
  });
  test("the card is in Sales settings, a tour stop inside it opens Sales settings, and Booking link starts on it", () => {
    const deals = read("src/pages/spark/SparkDealsPage.tsx");
    assert.match(deals, /\{showSettings && <SalesBookingPageCard api=\{\{ get, put \}\} errorWords=\{errorWords\} \/>\}/);
    assert.ok(SALES_SETTINGS_HOOKS.includes("[data-sales-booking-page]"));
    assert.match(read("src/components/spark/sales/BookingLinkDrawer.tsx"), /setPageId\(defaultBookingPageId\(r\.data\?\.pages \|\| \[\]\)\)/);
    const card = read("src/components/spark/sales/SalesBookingPageCard.tsx");
    for (const h of ["data-booking-page-title", "data-booking-page-length", "data-booking-page-hours", "data-booking-page-intro", "data-booking-page-on", "data-booking-page-copy", "data-booking-page-save"]) assert.ok(card.includes(h), h);
  });
});

describe("6. plan cards and plain words", () => {
  test("the plan a page needs, read from the catalog's needs; what each adds (the mockup's lines)", () => {
    // Brandon, 3 Nov 2026: the Sales add-on is retired; the cards name SPARK Pro or SPARK Business.
    assert.equal(tierOfNeeds("SPARK Business"), "business");
    assert.equal(tierOfNeeds("SPARK Pro"), "pro");
    assert.equal(tierOfNeeds(null), "pro");
    assert.equal(planCardTitle("Proposals", "pro"), "Proposals comes with SPARK Pro");
    assert.ok(SALES_PLAN_ADDS.pro.some((l) => /Your own sales booking page/.test(l)));
    assert.ok(SALES_PLAN_ADDS.pro.some((l) => /Follow-up journeys/.test(l)));
    assert.ok(!SALES_PLAN_ADDS.pro.some((l) => /sequence/i.test(l)));
    assert.ok(SALES_PLAN_ADDS.business.some((l) => /round robin/.test(l)));
  });
  test("no price is written in the cards; Sales has no add-on price to read, Leads reads Stripe's", () => {
    const card = read("src/components/spark/sales/SalesPlanCard.tsx");
    assert.doesNotMatch(card, /offerOf\(offers, "sales"/, "the retired Sales add-on's price is never read");
    assert.match(card, /getLeadsOffers\(\{ token: t\.accessToken, tenantId: activeTenantId \}\)/);
    const words = read("src/lib/salesPlans.ts") + card;
    assert.doesNotMatch(words, /\$\d/, "no dollar figure is written");
  });
  test("plain words on every new screen: no em dash, no 'tenant', American spelling", () => {
    const strings = [
      ...Object.values(FIND_LEADS_WORDS), ...Object.values(BOOKING_PAGE_WORDS), ...Object.values(PROPOSALS_WORDS),
      ...SALES_PLAN_ADDS.pro, ...SALES_PLAN_ADDS.business,
    ].filter((s) => typeof s === "string");
    const bad = [];
    for (const s of strings) {
      if (s.includes("—")) bad.push(`em dash: ${s}`);
      for (const h of unsafeHits(s)) bad.push(`${h.why}: ${s}`);
    }
    assert.deepEqual(bad, []);
    for (const f of ["src/pages/spark/SparkForecastReportPage.tsx", "src/pages/spark/SparkProposalsPage.tsx", "src/pages/spark/SparkFindLeadsPage.tsx", "src/lib/salesForecast.ts", "src/components/spark/sales/SalesBookingPageCard.tsx", "src/components/spark/sales/DealsForecastCard.tsx"]) {
      const code = read(f).split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
      assert.doesNotMatch(code, /\btenant/i, f);
      assert.doesNotMatch(code, /—/, `${f}: no em dash on screen`);
      assert.doesNotMatch(code, /\b(colour|organis|centre|cancelled)/i, f);
    }
  });
});
