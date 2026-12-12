// test/plan-tabs.test.mjs - the pure rules of the plan screen (src/lib/planTabs.ts, src/lib/planDocument.ts; approved
// mockup walks/MOCKUP_STRATEGY_PLAN_TABS_2026-12-07): a 90-day status only from a record, never a fake Done; the
// forecast's lines; the review table; the budget only from what is stored; the client document's seven sections.
// Run: node --import ./scripts/test-ts-loader.mjs --test test/plan-tabs.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  FORECAST_MEASURES, STAND_CHARTS, TASK_WORDS, WEBSITE_LEADS, budgetRows, budgetTotals, chartSeries, doItFor, forecastLines, goalFor, idaChips, isWebsiteSource,
  measuredMonths, planTasks, reviewRows, seriesFacts, taskGaps,
} from "../src/lib/planTabs.ts";
import { DOC_SECTIONS, planDocumentHtml } from "../src/lib/planDocument.ts";

const part = {
  piece: "oliver", name: "Operations Strategy", label: "", writtenAt: "", goal: "Keep 68%", rateLine: null, brief: null, oneLine: null, recommended: null, working: [], gaps: [],
  you: [{ title: "Set the planned time on each service", product: null, change: null, knowBy: "Services with a planned time" }, { title: "Have your people log their hours on every job", product: null, change: null, knowBy: null }],
  ida: [{ title: "Remind people who are late paying, starting 7 days after the due date", product: "OLIVER Billing", change: null, knowBy: "Money past due" }, { title: "Flag every Spring Cleanup job that runs past its planned time", product: "OLIVER Insights", change: null, knowBy: null }, { title: "A step nothing names", product: "OLIVER Jobs", change: null, knowBy: null }],
  consultant: [{ title: "Pricing review", status: "asked" }, { title: "Hiring plan", status: "skipped" }], skipped: [], checkInDay: 5, watchOnly: false,
};
const happening = { running: 1, after: null, items: [
  { state: "done", words: "Discover: 8 of 8 answered · Where you are" },
  { state: "waiting", words: "Yours to do: set the planned time on each service" },
  { state: "done", words: "You did: have your people log their hours on every job" },
  { state: "running", words: "OLIVER Billing: remind people who are late paying, starting 7 days after the due date", product: "OLIVER Billing", since: "2026-11-22T00:00:00Z" },
  { state: "held", words: "OLIVER Insights has not started: flag every Spring Cleanup job that runs past its planned time. The Operations Manager is switched off (Settings > IDA > Agents).", product: "OLIVER Insights" },
] };

test("a 90-day status comes only from the plan's own record; a task no record names is Scheduled, never Done", () => {
  const t = planTasks("oliver", part, happening);
  assert.deepEqual(t.map((x) => x.status), ["waiting", "done", "live", "scheduled", "scheduled"]);
  assert.deepEqual(t.map((x) => !!x.proof), [true, true, true, true, false]);
  assert.equal(TASK_WORDS[t[4].status], "Scheduled");
  assert.equal(taskGaps(t).unproven.length, 1);
  // With no records at all, every task is Scheduled.
  assert.ok(planTasks("oliver", part, null).every((x) => x.status === "scheduled" && x.proof === null));
  assert.deepEqual(planTasks("oliver", null, happening), []);
});

test("Do it opens the screen the step names; a step with no screen of its own opens its product's main screen and says so", () => {
  assert.deepEqual(doItFor("oliver", "OLIVER Billing", "x"), { path: "Invoicing & Administration › Billing › Invoices", route: "/app/services/oliver_invoices", exact: true });
  assert.equal(doItFor("arion", null, "Pick 5 recent clients to ask for a Google review").route, "/app/services/arion_business_reviews");
  assert.equal(doItFor("spark", null, "Something with no screen").exact, false);
});

test("the forecast: measured, twelve months of No change (the last three, flat) and With the plan only with a goal", () => {
  const s = measuredMonths(["2026-08", "2026-09", "2026-10", "2026-11", "2026-12"], [10, 20, 30, 40, 5], new Date("2026-12-07T00:00:00Z"));
  assert.deepEqual(s, { months: ["2026-08", "2026-09", "2026-10", "2026-11"], data: [10, 20, 30, 40] }, "the running month is left out");
  const flat = forecastLines(s, null);
  assert.equal(flat.flatValue, 30);
  assert.equal(flat.plan, null);
  assert.equal(flat.labels.length, 16);
  assert.equal(flat.flat[15], 30);
  const plan = forecastLines(s, 60);
  assert.equal(plan.plan[15], 60);
  assert.ok(plan.plan[4] > 30 && plan.plan[4] < 60);
  assert.equal(forecastLines({ months: [], data: [] }, 10).flatValue, null);
});

test("With the plan is drawn only where the plan's goal counts the same thing as the series", () => {
  assert.deepEqual(goalFor("arion", WEBSITE_LEADS, { target: { perQuarter: 72 } }), { monthly: 24, words: "Your goal: 72 a quarter (24 a month)" });
  assert.equal(goalFor("arion", "ga_sessions", { target: { perQuarter: 72 } }), null);
  assert.equal(goalFor("oliver", "revenue_collected", { target: { marginPct: 68 } }), null);
  assert.equal(FORECAST_MEASURES.arion[0].metric, WEBSITE_LEADS);
  assert.ok(isWebsiteSource("website_form") && isWebsiteSource("arion_web_form") && !isWebsiteSource("google_ads_leadform") && !isWebsiteSource("Facebook") && !isWebsiteSource("Referral"));
  const all = { arion: { status: "ready", months: [], metrics: {} }, oliver: { status: "ready", months: [], metrics: {} }, stella: { status: "ready", months: [], metrics: {} },
    spark: { status: "ready", months: ["2026-10", "2026-11"], metrics: {}, detail: { spark_lead_sources: { items: [{ name: "website_form", series: [24, 0] }, { name: "Facebook", series: [3, 1] }, { name: "organic", series: [null, 2] }] } } } };
  assert.deepEqual(chartSeries(FORECAST_MEASURES.arion[0], "arion", all).data, [24, 2]);
});

test("the review table puts No change (the three months before) beside the month's actual", () => {
  const rows = reviewRows(STAND_CHARTS.oliver, ["2026-08", "2026-09", "2026-10", "2026-11"], { revenue_collected: [100, 200, 300, 400], jobs_completed: [4, 4, 4, 2], outstanding_ar: [10, 10, 10, 40], quotes_sent: [0, 0, 0, 0] }, "2026-11");
  assert.deepEqual(rows.map((r) => r.words), ["Yes", "Under", "Over", "Still zero"]);
  assert.equal(rows[0].forecast, "$200");
  assert.equal(rows[0].actual, "$400");
  assert.deepEqual(reviewRows(STAND_CHARTS.oliver, ["2026-11"], {}, "2026-10"), []);
});

test("the facts beside a chart are worked out from the series", () => {
  const f = seriesFacts({ months: ["2026-08", "2026-09", "2026-10", "2026-11"], data: [10, 10, 10, 20] }, "number");
  assert.deepEqual(f.map((x) => x.value), ["50 in all", "12.5", "20", "up 100%", "20 (Nov)"]);
});

test("the budget holds only what is stored: the Growth budget and consultant work still to price", () => {
  assert.deepEqual(budgetRows("oliver", part, null).map((r) => [r.item, r.note]), [["Pricing review", "to price"]]);
  const growth = { quarter: { label: "Q1 2027" }, approved: { channels: [{ channel: "paid_search", home: "spark", monthlyCents: 40000, kpi: "customers" }], lines: [{ id: "l1", title: "Win-back", budgetCents: 15000, weeks: "1-4" }] } };
  const rows = budgetRows("spark", null, growth);
  assert.deepEqual(rows.map((r) => [r.item, r.monthly, r.total]), [["paid search", 400, 1200], ["Win-back", null, 150]]);
  assert.deepEqual(budgetTotals([...rows, ...budgetRows("oliver", part, null)]), { monthly: 400, total: 1350, toPrice: 1 });
  assert.deepEqual(budgetRows("spark", null, { empty: true }), []);
});

test("Ask IDA's starters tell it the plan and the tab that are open", () => {
  assert.ok(idaChips("arion", "days", 2027).every((q) => q.startsWith("On my Digital Brand Strategy, 90 days:")));
  assert.ok(idaChips("whole", "summary", 2027)[0].startsWith("On my 2027 Strategic Business Plan, Summary:"));
});

test("the PDF is the client document: a cover with the logo, then the same seven tabs in order", () => {
  assert.deepEqual([...DOC_SECTIONS], ["Summary", "Where you stand", "Strategy", "90 days", "Forecast", "Budget", "Monthly review"]);
  const html = planDocumentHtml({
    logo: "/logo.svg", brand: "Agency <One>", business: "Example Co", year: 2027, title: "Digital Brand Strategy", question: "Q?", status: "Version 1", run: "Sun 22 Nov 2026", manager: "Digital Brand Manager",
    summary: { verdict: ["Verdict."], tiles: [{ label: "Leads", big: "24", sub: "up" }], moves: ["Ask for reviews"] },
    stand: { charts: [{ title: "Visits by month", from: "Digital Presence › Insights › Trends", labels: ["Oct", "Nov"], data: [10, null], values: ["10", ""] }], working: ["A"], notWorking: [], notRead: "nothing was left out" },
    strategy: { goal: "72 a quarter", how: null, initiatives: [{ title: "Reviews", what: "Ask", who: "You", expected: "5", status: "Scheduled" }], gaps: [], working: [], consultant: [], changes: [] },
    days: { month: "Jan 2027", tasks: [{ title: "Ask", who: "You", status: "Scheduled", where: "Reviews" }], notes: [], checks: ["Reviews"] },
    forecast: [{ title: "Leads a month", last: "0", flat: "12", plan: "24", goal: "Your goal", from: "CRM" }],
    budget: { rows: [], monthly: "$0", total: "$0", toPrice: 0, empty: "No spend is planned in this plan yet." },
    review: { month: "Nov 2026", rows: [{ measure: "Visits", forecast: "9", actual: "10", words: "Yes" }], happened: [], changed: [], next: [], checkin: "Day 5." },
  });
  assert.deepEqual([...html.matchAll(/data-doc="(\w+)"/g)].map((m) => m[1]), ["summary", "stand", "strategy", "days", "forecast", "budget", "review"]);
  assert.ok(html.includes('<img src="/logo.svg" alt="Agency &lt;One&gt;">'), "the agency's logo, its name escaped");
  assert.ok(html.includes("From Digital Presence › Insights › Trends") && html.includes("No spend is planned in this plan yet."));
});
