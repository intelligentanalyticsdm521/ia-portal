// lib/planTabs.ts - THE STRATEGIC BUSINESS PLAN AS PLAN PILLS + SEVEN TABS (approved by Brandon 7 Dec 2026, all six
// decisions A: scope SCOPE_STRATEGY_PLAN_TABS_2026-12-07; mockup walks/MOCKUP_STRATEGY_PLAN_TABS_2026-12-07, built row
// for row). One screen at Ask IDA > Strategic Business Plan:
//
//   level 1   plan pills: Whole business, Digital Brand, Growth, Operations, Financial (Focus first, Watch dimmed)
//   level 2   the same seven tabs on every plan, in the client document's order:
//             Summary | Where you stand | Strategy | 90 days | Forecast | Budget | Monthly review
//   header    year, Needs you (count, a side panel across every plan), Ask IDA (side panel, a button on a phone), PDF
//
// Everything here is PURE (no React, no fetch, no import.meta): the address, the words, the chart list borrowed from
// Insights, the 90-day status from the plan's own records, the forecast lines, the budget rows and the review table.
// Nothing is made up: a status no record proves is "Scheduled", a number that was not read says so.
import { MANAGER_NAMES, BUSINESS_PLAN_NAMES } from "./managerNames";
import { BUSINESS_PLAN_ROUTE, SERIES_ORDER, type Focus, type Piece, type PlanPart, type PlanDecision, type Strategy } from "./businessPlan";
import type { Happening, HappeningState, DocCheckins, DocMonths } from "./planHome";

/* ── the two levels ──────────────────────────────────────────────────────── */

export type PlanKey = "whole" | Piece;
export type PlanTabKey = "summary" | "stand" | "strategy" | "days" | "forecast" | "budget" | "review";
export type PlanPanel = "needs" | "ida" | "counted" | "interview";

export const SEVEN_TABS: ReadonlyArray<{ key: PlanTabKey; label: string }> = Object.freeze([
  { key: "summary", label: "Summary" },
  { key: "stand", label: "Where you stand" },
  { key: "strategy", label: "Strategy" },
  { key: "days", label: "90 days" },
  { key: "forecast", label: "Forecast" },
  { key: "budget", label: "Budget" },
  { key: "review", label: "Monthly review" },
]);
export const PLAN_SHORT: Readonly<Record<PlanKey, string>> = Object.freeze({ whole: "Whole business", arion: "Digital Brand", spark: "Growth", oliver: "Operations", stella: "Financial" });
/** The question under each plan's title (the approved mockup's words). */
export const PLAN_ASKS: Readonly<Record<PlanKey, string>> = Object.freeze({
  whole: "What should the whole business do next, and is it working?",
  arion: "Is people finding you turning into quote requests?",
  spark: "Are leads turning into paying customers?",
  oliver: "Are jobs running to plan and earning what they should?",
  stella: "Are costs and prices where they should be?",
});
/** The Insights row that opens each plan (kept: it opens this screen with that plan picked). */
export const PLAN_INSIGHTS: Readonly<Record<Piece, { path: string; page: string }>> = Object.freeze({
  arion: { path: `Digital Presence › Insights › ${MANAGER_NAMES.arion.plan}`, page: "arion_ia_insights_presence_plan" },
  spark: { path: `CRM & Marketing › Insights › ${MANAGER_NAMES.spark.plan}`, page: "spark_ia_insights_growth_plan" },
  oliver: { path: `Invoicing & Administration › Insights › ${MANAGER_NAMES.oliver.plan}`, page: "oliver_ia_insights_office_plan" },
  stella: { path: `Ledger & Reporting › Insights › ${MANAGER_NAMES.stella.plan}`, page: "stella_ia_insights_books_plan" },
});
export function planTitle(plan: PlanKey, year: number): string {
  return plan === "whole" ? `${year} ${BUSINESS_PLAN_NAMES.plan}` : MANAGER_NAMES[plan].plan;
}
export function planManager(plan: PlanKey): string {
  return plan === "whole" ? BUSINESS_PLAN_NAMES.name : MANAGER_NAMES[plan].name;
}

export interface PlanPill { key: PlanKey; label: string; focus: Focus | null }
/** The pills: Whole business first, then Focus plans, then Watch (dimmed), then Off; the series' order inside each. PURE. */
export function planPills(strategies: ReadonlyArray<Pick<Strategy, "piece" | "focus">> | null | undefined): PlanPill[] {
  const focusOf = (p: Piece): Focus | null => (strategies || []).find((s) => s.piece === p)?.focus ?? null;
  const rank = (f: Focus | null) => (f === "focus" ? 0 : f === "watch" ? 1 : f === "off" ? 2 : 1);
  const pieces = SERIES_ORDER.map((p, i) => ({ key: p as PlanKey, label: PLAN_SHORT[p], focus: focusOf(p), i }))
    .sort((a, b) => rank(a.focus) - rank(b.focus) || a.i - b.i)
    .map(({ key, label, focus }) => ({ key, label, focus }));
  return [{ key: "whole", label: PLAN_SHORT.whole, focus: null }, ...pieces];
}

/* ── the address ─────────────────────────────────────────────────────────── */

const PLAN_KEYS: ReadonlyArray<PlanKey> = ["whole", "arion", "spark", "oliver", "stella"];
export function planKeyFrom(v: string | null | undefined): PlanKey {
  return PLAN_KEYS.includes(v as PlanKey) ? (v as PlanKey) : "whole";
}
export function sevenTabFrom(v: string | null | undefined): PlanTabKey {
  return (SEVEN_TABS.find((t) => t.key === v)?.key || "summary") as PlanTabKey;
}
export function planPanelFrom(v: string | null | undefined): PlanPanel | null {
  return v === "needs" || v === "ida" || v === "counted" || v === "interview" ? v : null;
}
export interface PlanPlace { plan: PlanKey; tab: PlanTabKey; sub: string | null; panel: PlanPanel | null }
/**
 * Where an address opens. Old links keep working (Gate D): the old plan page's ?tab=counted / ?tab=history / ?show=doc /
 * ?show=full / ?type= and a product strategy page's ?tab=report|strategy|adjustments|needs-you (and the five steps)
 * land where that part went. PURE.
 */
export function planPlaceFrom(q: { get: (k: string) => string | null }): PlanPlace {
  const plan = planKeyFrom(q.get("plan") || q.get("piece"));
  const raw = q.get("tab");
  const panel = planPanelFrom(q.get("panel"));
  const sub = q.get("sub");
  if (SEVEN_TABS.some((t) => t.key === raw)) return { plan, tab: raw as PlanTabKey, sub, panel };
  if (raw === "counted") return { plan, tab: "summary", sub, panel: "counted" };
  if (raw === "history") return { plan, tab: "strategy", sub: "history", panel };
  if (raw === "report" || raw === "assess" || raw === "results") return { plan, tab: "stand", sub, panel };
  if (raw === "goal" || raw === "plan" || raw === "discover") return { plan, tab: "strategy", sub, panel: raw === "discover" ? "interview" : panel };
  if (raw === "adjustments") return { plan, tab: "strategy", sub: "changes", panel };
  if (raw === "track") return { plan, tab: "review", sub, panel };
  if (raw === "needs-you") return { plan, tab: "summary", sub, panel: "needs" };
  if (q.get("type")) return { plan: "stella", tab: "stand", sub: "jobs", panel };
  const show = q.get("show");
  if (show === "full") return { plan, tab: "stand", sub: q.get("f") ? "wl" : sub, panel };
  return { plan, tab: "summary", sub, panel };
}
/** This screen's address with a plan (and a tab) picked. PURE. */
export function planTabsRoute(plan: PlanKey, tab: PlanTabKey = "summary", extra: Record<string, string | null | undefined> = {}): string {
  const q = new URLSearchParams();
  if (plan !== "whole") q.set("plan", plan);
  if (tab !== "summary") q.set("tab", tab);
  for (const [k, v] of Object.entries(extra)) if (v) q.set(k, v);
  const s = q.toString();
  return `${BUSINESS_PLAN_ROUTE}${s ? `&${s}` : ""}`;
}
/** The old screens stay reachable until Brandon has walked both (Gate D). */
export const OLD_PLAN_ROUTE = `${BUSINESS_PLAN_ROUTE}&old=1`;
export const oldStrategyRoute = (piece: Piece): string => `/app/services/${PLAN_INSIGHTS[piece].page}?old=1`;
/**
 * While Brandon walks the OLD screens (opened from the new screen's More menu, ?old=1), their links to each other keep
 * ?old=1, so walking the old plan page never drops him into the new tabs halfway (8 Dec 2026, Gate D: he walks both).
 * `on` is "this old screen was opened with ?old=1". PURE.
 */
export function withOld(route: string, on: boolean): string {
  if (!on || /[?&]old=1(&|$)/.test(route)) return route;
  return `${route}${route.includes("?") ? "&" : "?"}old=1`;
}

/* ── the words ───────────────────────────────────────────────────────────── */

export const PT_WORDS = Object.freeze({
  needs: "Needs you",
  needsSub: "Every plan, every tab, one list",
  needsEmpty: "Nothing waits for you.",
  ida: "Ask IDA",
  idaReading: (plan: string, tab: string) => `Reading: ${plan} › ${tab}`,
  idaHint: "Ask about anything on this tab. IDA answers from this plan and your Insights.",
  pdf: "PDF",
  pdfTitle: "Downloads the client document: the same seven tabs",
  more: "More",
  runAgain: "Run again",
  counted: "How it's counted",
  oldPage: "Open the old plan page",
  oldStrategy: "Open the old strategy page",
  close: "Close",
  openWhere: "Open where",
  notNow: "Not now",
  doIt: "Do it",
  seeInitiative: "See initiative",
  seeTasks: "See its tasks",
  closes: (gap: string) => `It closes: ${gap}`,
  changeWithIda: "Change it with IDA",
  talk: "Talk it through with IDA",
  setFocus: "Set to Focus",
  from: (path: string) => `From ${path}`,
  openIn: (path: string) => `Open in ${path.split(" › ").slice(-2).join(" › ")}`,
  thePlan: (version: number | null) => (version ? `The plan, version ${version}` : "The plan"),
  changes: "Changes",
  history: "History",
  topMoves: "Top 3 moves for the next 90 days",
  watchLine: (name: string, manager: string) => `This plan is on Watch. The ${manager} reads it every month and only raises a flag on the Whole business summary if something moves. Switch it to Focus to get the full ${name} worked every week.`,
  offLine: "This plan is Off: it is not read. Off is only for a product you do not have.",
  everyTask: "every task goes live in your products",
  monthEnd: "Checked at month end, from the app",
  noTasks: "No tasks yet. They come from your strategy's steps: work on it with IDA and each step you approve lands here.",
  noCharts: "Nothing to chart yet: Insights has not measured this for your business.",
  chartsFailed: "Insights could not be read just now, so no chart is drawn.",
  forecastNote: "\"No change\" holds the last three months flat. \"With the plan\" is a straight line from there to your goal. Each month the review puts the real number next to both.",
  forecastNoGoal: "No goal is set for this measure yet, so only Measured and No change are drawn.",
  budgetNone: "No spend is planned in this plan yet.",
  budgetToPrice: "to price",
  reviewForecast: "Forecast is \"No change\": the average of the three months before.",
  reviewNext: (day: number | null) => (day ? `The next review is on day ${day} of the month. IDA fills the actuals from Insights; changes go to Strategy › Changes.` : "Pick a check-in day in the interview and IDA reviews this plan every month."),
  notWritten: "This strategy is not written yet.",
  sameRun: "Same run as your plan",
  openPlan: "Open the plan",
  wholeTasks: "Every plan's tasks for the month on one list.",
  statusNote: "Status comes from your plan's own records. Scheduled means no record proves more yet.",
});

/** The Ask IDA panel's starter chips, by tab. The words tell IDA the plan and the tab that are open. PURE. */
export function idaChips(plan: PlanKey, tab: PlanTabKey, year: number): string[] {
  const name = plan === "whole" ? `${year} ${BUSINESS_PLAN_NAMES.plan}` : MANAGER_NAMES[plan].plan;
  const t = SEVEN_TABS.find((x) => x.key === tab)?.label || "Summary";
  const about = `On my ${name}, ${t}:`;
  const by: Record<PlanTabKey, string[]> = {
    summary: ["what do I do this week?", "what is the one thing to fix first?"],
    stand: ["why did this number move?", "what is working and what is not?"],
    strategy: ["what should change in this strategy?", "why this goal?"],
    days: ["what do I do this week?", "which task is waiting on me?"],
    forecast: ["is the goal realistic?", "what moves this number fastest?"],
    budget: ["what will this cost me a month?", "what is still to price?"],
    review: ["walk me through this month's review", "what changed since last month?"],
  };
  return by[tab].map((q) => `${about} ${q}`);
}

/* ── charts borrowed from Insights ───────────────────────────────────────── */

export type ChartFmt = "number" | "currency" | "percent";
export interface ChartDef {
  key: string; pill: string; title: string; metric: string; fmt: ChartFmt;
  /** The menu path of the Insights view the series is read from, and its page. */
  from: string; page: string; lowerIsBetter?: boolean;
  /** A series that is a group of another product's breakdown (website leads = SPARK's lead sources, by where they came from). */
  source?: { piece: Piece; report: string; group: "website" };
}
/** What a chart reads: one product's Insights payload (its monthly metrics and its breakdowns). */
export interface SeriesLike { status: "loading" | "error" | "empty" | "ready"; months: string[]; metrics: Record<string, Array<number | null>>; detail?: Record<string, { items?: Array<{ name: string; series?: Array<number | null> }> } | undefined> }
/**
 * Is a lead source "your website"? The plan's own rule (LUMEN services/il/businessPlan/sheet.js leadGroupOf, the same
 * words): a Google profile or a social source is not; web forms, the website, organic and search are; ads are not. PURE.
 */
export function isWebsiteSource(source: string): boolean {
  const s = String(source || "").toLowerCase();
  if (/google_business|gbp|google profile|maps/.test(s)) return false;
  if (/facebook|instagram|meta|tiktok|nextdoor|social/.test(s)) return false;
  return /web_form|website|web form|organic|seo|search/.test(s) && !/ads|leadform/.test(s);
}
/** A chart's months and numbers, from the Insights payload it names. PURE. */
export function chartSeries(chart: ChartDef, piece: Piece, all: Record<Piece, SeriesLike>): { status: SeriesLike["status"]; months: string[]; data: Array<number | null> } {
  if (!chart.source) { const st = all[piece]; return { status: st.status, months: st.months, data: st.metrics[chart.metric] || [] }; }
  const st = all[chart.source.piece];
  if (st.status !== "ready") return { status: st.status, months: [], data: [] };
  const items = (st.detail?.[chart.source.report]?.items || []).filter((i) => isWebsiteSource(i.name) && Array.isArray(i.series));
  const data = st.months.map((_, i) => { const vs = items.map((it) => (it.series as Array<number | null>)[i]).filter((v): v is number => v !== null && v !== undefined); return vs.length ? vs.reduce((x, y) => x + y, 0) : null; });
  return { status: "ready", months: st.months, data };
}
const TRENDS = (group: string, page: string) => ({ from: `${group} › Insights › Trends`, page });
const OVERVIEW = (group: string, page: string) => ({ from: `${group} › Insights › Overview`, page });
/** Each plan's charts on Where you stand: the SAME monthly series its Insights pages draw (never a second query). */
export const STAND_CHARTS: Readonly<Record<Piece, ReadonlyArray<ChartDef>>> = Object.freeze({
  arion: [
    { key: "web", pill: "Website", title: "Website visits by month", metric: "ga_sessions", fmt: "number", ...TRENDS("Digital Presence", "arion_ia_insights_trends") },
    { key: "search", pill: "Google search", title: "Google search clicks by month", metric: "gsc_clicks", fmt: "number", ...TRENDS("Digital Presence", "arion_ia_insights_trends") },
    { key: "gbp", pill: "Google profile", title: "Google profile views by month", metric: "gbp_impressions", fmt: "number", ...TRENDS("Digital Presence", "arion_ia_insights_trends") },
    { key: "social", pill: "Social", title: "Social posts by month", metric: "social_posts", fmt: "number", ...TRENDS("Digital Presence", "arion_ia_insights_trends") },
    { key: "reviews", pill: "Reviews", title: "New Google reviews by month", metric: "gbp_review_velocity", fmt: "number", ...TRENDS("Digital Presence", "arion_ia_insights_trends") },
  ],
  spark: [
    { key: "leads", pill: "Leads", title: "New leads by month", metric: "leads_new", fmt: "number", ...OVERVIEW("CRM & Marketing", "spark_ia_insights_health") },
    { key: "qualified", pill: "Qualified", title: "Qualified leads by month", metric: "leads_qualified", fmt: "number", ...OVERVIEW("CRM & Marketing", "spark_ia_insights_health") },
    { key: "contacts", pill: "Contacts", title: "New contacts by month", metric: "contacts_new", fmt: "number", ...OVERVIEW("CRM & Marketing", "spark_ia_insights_health") },
    { key: "emails", pill: "Emails", title: "Emails sent by month", metric: "emails_sent", fmt: "number", ...OVERVIEW("CRM & Marketing", "spark_ia_insights_health") },
  ],
  oliver: [
    { key: "collected", pill: "Money in", title: "Money collected by month", metric: "revenue_collected", fmt: "currency", ...OVERVIEW("Invoicing & Administration", "oliver_ia_insights_health") },
    { key: "jobs", pill: "Jobs", title: "Finished jobs by month", metric: "jobs_completed", fmt: "number", ...OVERVIEW("Invoicing & Administration", "oliver_ia_insights_health") },
    { key: "owed", pill: "Unpaid", title: "Unpaid invoices at month end", metric: "outstanding_ar", fmt: "currency", lowerIsBetter: true, ...OVERVIEW("Invoicing & Administration", "oliver_ia_insights_health") },
    { key: "quotes", pill: "Quotes", title: "Quotes sent by month", metric: "quotes_sent", fmt: "number", ...OVERVIEW("Invoicing & Administration", "oliver_ia_insights_health") },
  ],
  stella: [
    { key: "income", pill: "Income", title: "Income by month", metric: "stella_income", fmt: "currency", ...OVERVIEW("Ledger & Reporting", "stella_ia_insights_trends") },
    { key: "expenses", pill: "Expenses", title: "Expenses by month", metric: "stella_expenses", fmt: "currency", lowerIsBetter: true, ...OVERVIEW("Ledger & Reporting", "stella_ia_insights_trends") },
    { key: "profit", pill: "Net profit", title: "Net profit by month", metric: "stella_net_profit_amount", fmt: "currency", ...OVERVIEW("Ledger & Reporting", "stella_ia_insights_trends") },
  ],
});
/** The Whole business tab's one chart from each product: each plan's first chart. */
export const WHOLE_CHARTS: ReadonlyArray<{ piece: Piece; chart: ChartDef }> = Object.freeze(SERIES_ORDER.map((p) => ({ piece: p, chart: STAND_CHARTS[p][0] })));
export const pageRoute = (page: string): string => `/app/services/${page}`;

export function fmtValue(v: number | null | undefined, fmt: ChartFmt): string {
  if (v === null || v === undefined || !Number.isFinite(Number(v))) return "Not read";
  const n = Number(v);
  if (fmt === "currency") return `${n < 0 ? "-" : ""}$${Math.round(Math.abs(n)).toLocaleString("en-US")}`;
  if (fmt === "percent") return `${Math.round(n * 10) / 10}%`;
  return (Math.round(n * 10) / 10).toLocaleString("en-US");
}
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-11" -> "Nov"; with year: "Nov 2026". PURE. */
export function monthLabel(m: string, withYear = false): string {
  const [y, mo] = String(m).split("-").map(Number);
  if (!y || !mo) return String(m);
  return withYear ? `${MON[mo - 1]} ${y}` : MON[mo - 1];
}
export interface MonthSeries { months: string[]; data: Array<number | null> }
/**
 * The measured months of a series: full months only (the newest month is dropped while it is still running, and a
 * trailing month Insights has not read), the newest `keep` of them. PURE.
 */
export function measuredMonths(months: ReadonlyArray<string>, data: ReadonlyArray<number | null> | null | undefined, now: Date = new Date(), keep = 12): MonthSeries {
  const cur = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const rows = months.map((m, i) => ({ m, v: data && data[i] !== undefined ? data[i] : null })).filter((r) => r.m < cur);
  while (rows.length && rows[rows.length - 1].v === null) rows.pop();
  while (rows.length && rows[0].v === null) rows.shift();
  const cut = rows.slice(-keep);
  return { months: cut.map((r) => r.m), data: cut.map((r) => r.v) };
}
/** The fact rows beside a chart, worked out from the series on screen (never typed in). PURE. */
export function seriesFacts(s: MonthSeries, fmt: ChartFmt, lowerIsBetter = false): Array<{ label: string; value: string }> {
  const vals = s.data.filter((v): v is number => v !== null);
  if (!vals.length) return [];
  const last = s.data[s.data.length - 1];
  const prior = s.data.slice(-4, -1).filter((v): v is number => v !== null);
  const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  const out: Array<{ label: string; value: string }> = [];
  const span = `${monthLabel(s.months[0])} to ${monthLabel(s.months[s.months.length - 1])}`;
  if (fmt !== "percent" && !lowerIsBetter) out.push({ label: span, value: `${fmtValue(vals.reduce((x, y) => x + y, 0), fmt)} in all` });
  out.push({ label: "A month, on average", value: fmtValue(avg(vals), fmt) });
  out.push({ label: monthLabel(s.months[s.months.length - 1], true), value: fmtValue(last, fmt) });
  if (last !== null && prior.length) {
    const base = avg(prior);
    const words = base === 0 ? (last === 0 ? "level" : "up from 0") : `${last >= base ? "up" : "down"} ${Math.abs(Math.round(((last - base) / Math.abs(base)) * 100))}%`;
    out.push({ label: "Against the three months before", value: words });
  }
  const best = Math.max(...vals);
  out.push({ label: lowerIsBetter ? "Highest month" : "Best month", value: `${fmtValue(best, fmt)} (${monthLabel(s.months[s.data.indexOf(best)])})` });
  return out;
}

/* ── the forecast ────────────────────────────────────────────────────────── */

export interface ForecastLines {
  labels: string[]; measured: Array<number | null>; flat: Array<number | null>; plan: Array<number | null> | null;
  /** The index where the forecast starts (the first month after the measured ones). */
  split: number; flatValue: number | null; goal: number | null;
}
/**
 * Measured, then twelve months of "No change" (the last three measured months, flat) and, when the plan has a goal for
 * this measure, "With the plan" (a straight line from there to the goal in month twelve). PURE.
 */
export function forecastLines(s: MonthSeries, goalMonthly: number | null, ahead = 12): ForecastLines {
  const n = s.months.length;
  const tail = s.data.slice(-3).filter((v): v is number => v !== null);
  const flatValue = tail.length ? tail.reduce((x, y) => x + y, 0) / tail.length : null;
  const labels = s.months.map((m) => monthLabel(m));
  const lastM = n ? s.months[n - 1] : null;
  const next: string[] = [];
  if (lastM) {
    let [y, mo] = lastM.split("-").map(Number);
    for (let i = 0; i < ahead; i += 1) { mo += 1; if (mo > 12) { mo = 1; y += 1; } next.push(`${y}-${String(mo).padStart(2, "0")}`); }
  }
  const pad = (k: number) => Array<number | null>(k).fill(null);
  const all = [...labels, ...next.map((m) => monthLabel(m))];
  const measured = [...s.data, ...pad(next.length)];
  const flat = flatValue === null ? pad(all.length) : [...pad(Math.max(0, n - 1)), ...(n ? [s.data[n - 1] ?? flatValue] : []), ...next.map(() => Math.round(flatValue * 10) / 10)];
  const plan = flatValue === null || goalMonthly === null ? null
    : [...pad(Math.max(0, n - 1)), ...(n ? [s.data[n - 1] ?? flatValue] : []), ...next.map((_, i) => Math.round((flatValue + ((goalMonthly - flatValue) * (i + 1)) / next.length) * 10) / 10)];
  return { labels: all, measured, flat, plan, split: n, flatValue, goal: goalMonthly };
}
export const WEBSITE_LEADS = "lead_source:website";
/**
 * The goal a plan has for a measure, as a monthly number: only where the plan's own target is the same thing the series
 * counts. Digital Brand's goal is website quote requests a quarter: the form leads from your website in SPARK's lead sources.
 * Anything else has no "With the plan" line (never a made-up one). PURE.
 */
export function goalFor(piece: Piece, metric: string, part: (PlanPart & { target?: Record<string, unknown> | null }) | null | undefined): { monthly: number; words: string } | null {
  const t = part?.target || null;
  if (!t) return null;
  if (piece === "arion" && metric === WEBSITE_LEADS && Number.isFinite(Number(t.perQuarter))) {
    const q = Number(t.perQuarter);
    return { monthly: Math.round((q / 3) * 10) / 10, words: `Your goal: ${q} a quarter (${Math.round((q / 3) * 10) / 10} a month)` };
  }
  return null;
}
/** The measures on the Forecast tab: the plan's own goal measure first (Digital Brand: form leads from your website,
 *  the leads in SPARK's Lead Inbox by where they came from, exactly what the plan's goal counts), then its charts. */
export const FORECAST_MEASURES: Readonly<Record<Piece, ReadonlyArray<ChartDef>>> = Object.freeze({
  arion: [{ key: "quotes", pill: "Website quote requests", title: "Form leads from your website by month", metric: WEBSITE_LEADS, fmt: "number", source: { piece: "spark", report: "spark_lead_sources", group: "website" }, ...OVERVIEW("CRM & Marketing", "spark_ia_insights_health") }, ...STAND_CHARTS.arion.slice(0, 3)],
  spark: STAND_CHARTS.spark.slice(0, 3),
  oliver: STAND_CHARTS.oliver.slice(0, 3),
  stella: STAND_CHARTS.stella,
});

/* ── 90 days: tasks and their status, from the plan's own records ─────────── */

export type TaskStatus = "waiting" | "scheduled" | "live" | "done";
export const TASK_WORDS: Readonly<Record<TaskStatus, string>> = Object.freeze({ waiting: "Waiting on you", scheduled: "Scheduled", live: "Live", done: "Done" });
export const TASK_TONE: Readonly<Record<TaskStatus, "warn" | "gray" | "uv" | "ok">> = Object.freeze({ waiting: "warn", scheduled: "gray", live: "uv", done: "ok" });
const STATE_STATUS: Readonly<Record<HappeningState, TaskStatus>> = Object.freeze({ waiting: "waiting", running: "live", done: "done", held: "scheduled" });

export interface DoIt { path: string; route: string; exact: boolean }
/** Where a task is done: the product screen its step names. `exact` false = the product's main screen (a listed gap). */
const DO_IT: Readonly<Record<string, DoIt>> = Object.freeze({
  "OLIVER Billing": { path: "Invoicing & Administration › Billing › Invoices", route: pageRoute("oliver_invoices"), exact: true },
  "OLIVER Insights": { path: "Invoicing & Administration › Insights › Overview", route: pageRoute("oliver_ia_insights_health"), exact: true },
  "OLIVER Schedule": { path: "Invoicing & Administration › Jobs › Schedule", route: pageRoute("oliver_schedule"), exact: true },
  "OLIVER Jobs": { path: "Invoicing & Administration › Jobs › Schedule", route: pageRoute("oliver_schedule"), exact: true },
  "ARION Website": { path: "Digital Presence › Website › Pages", route: pageRoute("arion_website_pages"), exact: true },
  "ARION Blog": { path: "Digital Presence › Website › Posts", route: pageRoute("arion_website_posts"), exact: true },
  "ARION Social": { path: "Digital Presence › Creative Studio › Social Hub", route: pageRoute("my_brand_calendar"), exact: true },
  "ARION SEO": { path: "Digital Presence › SEO › Overview", route: pageRoute("arion_seo_overview"), exact: true },
  "SPARK Campaigns": { path: "CRM & Marketing › Outreach › Campaigns", route: pageRoute("spark_campaigns"), exact: true },
  "SPARK CRM": { path: "CRM & Marketing › Leads › Lead Inbox", route: pageRoute("spark_lead_inbox"), exact: true },
  "SPARK": { path: "CRM & Marketing › Leads › Lead Inbox", route: pageRoute("spark_lead_inbox"), exact: false },
  "SPARK Insights": { path: "CRM & Marketing › Insights › Overview", route: pageRoute("spark_ia_insights_health"), exact: true },
  "STELLA Books": { path: "Ledger & Reporting › Ledger › Overview", route: pageRoute("stella_ledger_overview"), exact: true },
  "STELLA Budgets": { path: "Ledger & Reporting › Bills, Assets & Budgets › Budgets", route: pageRoute("stella_budgets"), exact: true },
  "STELLA Margins": { path: "This plan › Where you stand › Job earnings", route: planTabsRoute("stella", "stand", { sub: "jobs" }), exact: true },
});
const YOUR_OWN: ReadonlyArray<{ test: RegExp; to: DoIt }> = Object.freeze([
  { test: /google review|reviews?\b/i, to: { path: "Digital Presence › Business Profile › Reviews", route: pageRoute("arion_business_reviews"), exact: true } },
  { test: /planned time|each service|price of the service/i, to: { path: "Invoicing & Administration › Products & Services › Products & Services", route: pageRoute("oliver_catalog"), exact: true } },
  { test: /past due|late paying|invoice/i, to: { path: "Invoicing & Administration › Billing › Invoices", route: pageRoute("oliver_invoices"), exact: true } },
  { test: /budget/i, to: { path: "Ledger & Reporting › Bills, Assets & Budgets › Budgets", route: pageRoute("stella_budgets"), exact: true } },
]);
const PIECE_HOME: Readonly<Record<Piece, DoIt>> = Object.freeze({
  arion: { path: "Digital Presence › Business Profile › Overview", route: pageRoute("arion_business_overview"), exact: false },
  spark: { path: "CRM & Marketing › Leads › Lead Inbox", route: pageRoute("spark_lead_inbox"), exact: false },
  oliver: { path: "Invoicing & Administration › Jobs › Schedule", route: pageRoute("oliver_schedule"), exact: false },
  stella: { path: "Ledger & Reporting › Ledger › Overview", route: pageRoute("stella_ledger_overview"), exact: false },
});
export function doItFor(piece: Piece, product: string | null, title: string): DoIt {
  if (product && DO_IT[product]) return DO_IT[product];
  return YOUR_OWN.find((y) => y.test.test(title))?.to || PIECE_HOME[piece];
}

export interface PlanTask {
  key: string; piece: Piece; title: string; text: string | null; who: string; yours: boolean; product: string | null; knowBy: string | null;
  /** The gap it closes (the initiative's Why) and the time or AI usage it takes, from the card the owner approved; null on a plan written before 8 Dec 2026. */
  why: string | null; effort: string | null;
  status: TaskStatus; since: string | null;
  /** The record that proves the status ("your plan's step", or null: nothing proves more than Scheduled). */
  proof: string | null; doIt: DoIt;
}
const norm = (s: string) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/**
 * One plan's tasks: the steps the owner approved in its strategy (yours and IDA's, in your products), each with the
 * status its own record proves. The record is the plan's step (LUMEN's What's happening reads il.business_plan_step
 * and whether that product's manager is switched on): Yours to do = Waiting on you; running in a product = Live;
 * finished = Done; anything else, and any task no record names, is Scheduled. Never a Done no record says. PURE.
 */
export function planTasks(piece: Piece, part: PlanPart | null | undefined, happening: Happening | null | undefined): PlanTask[] {
  if (!part) return [];
  const items = (happening?.items || []).map((i) => ({ ...i, n: norm(i.words) }));
  const one = (c: { title: string; product: string | null; knowBy: string | null; text?: string | null; detail?: string | null; closes?: string | null; effort?: string | null }, yours: boolean, i: number): PlanTask => {
    const head = norm(c.title).slice(0, 60);
    const hit = head ? items.find((x) => x.n.includes(head)) : undefined;
    const status: TaskStatus = hit ? STATE_STATUS[hit.state] : "scheduled";
    return {
      key: `${piece}:${yours ? "you" : "ida"}:${i}`, piece, title: c.title, text: c.detail || c.text || null, yours, product: c.product || null, knowBy: c.knowBy || null,
      why: c.closes ? PT_WORDS.closes(c.closes) : null, effort: c.effort || null,
      who: yours ? "You" : c.product ? `IDA, in ${c.product}` : "IDA",
      status, since: hit?.since || null, proof: hit ? "your plan's step" : null, doIt: doItFor(piece, c.product || null, c.title),
    };
  };
  return [...(part.you || []).map((c, i) => one(c, true, i)), ...(part.ida || []).map((c, i) => one(c, false, i))];
}
/** The tasks no record could prove (shown Scheduled) and the tasks whose Do it is not an exact screen: the gap list. PURE. */
export function taskGaps(tasks: ReadonlyArray<PlanTask>): { unproven: PlanTask[]; inexact: PlanTask[] } {
  return { unproven: tasks.filter((t) => !t.proof), inexact: tasks.filter((t) => !t.doIt.exact) };
}
export function waitingTasks(tasks: ReadonlyArray<PlanTask>): number {
  return tasks.filter((t) => t.status === "waiting").length;
}
/** The 90 days are the plan year's first three months; the rest of the year is a picker. PURE. */
export function planMonths(year: number): { first: string[]; rest: string[] } {
  const all = MON.map((m) => `${m} ${year}`);
  return { first: all.slice(0, 3), rest: all.slice(3) };
}
/** A month's lines from the plan's Month by month (start lines are the tasks themselves, so they are left out). PURE. */
export function monthNotes(months: DocMonths | null | undefined, month: string): string[] {
  const m = (months?.months || []).find((x) => x.month === month);
  return (m?.lines || []).filter((l) => !/^Start: |^And \d+ more/.test(l));
}
/** The month-end checks: the numbers this plan's check-in tracks. PURE. */
export function monthChecks(checkins: DocCheckins | null | undefined, piece: Piece | null): string[] {
  return (checkins?.tracks || []).filter((t) => !piece || t.piece === piece).flatMap((t) => t.rows.map((r) => r.label));
}

/* ── budget ──────────────────────────────────────────────────────────────── */

export interface BudgetRow { key: string; piece: Piece; item: string; forWhat: string; when: string; monthly: number | null; total: number | null; note: string | null }
const cents = (v: unknown): number | null => (v === null || v === undefined || !Number.isFinite(Number(v)) ? null : Math.round(Number(v)) / 100);
/**
 * One plan's budget rows, only from what is stored: the Growth Strategy's budget, channels and lines (LUMEN
 * il.growth_plan, read by the strategy page), and the consultant work the owner asked for (priced by a quote, so it
 * says "to price"). No row is invented; a plan with none says so. PURE.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function budgetRows(piece: Piece, part: PlanPart | null | undefined, growth: any | null | undefined): BudgetRow[] {
  const out: BudgetRow[] = [];
  const g = growth && !growth.empty ? growth.approved || growth.draft || null : null;
  if (piece === "spark" && g) {
    const q = growth?.quarter?.label || "this quarter";
    for (const c of g.channels || []) {
      const m = cents(c.monthlyCents);
      out.push({ key: `ch:${c.channel}`, piece, item: String(c.channel).replace(/_/g, " "), forWhat: c.kpi || "not set", when: q, monthly: m, total: m === null ? null : m * 3, note: String(c.home || "").toUpperCase() || null });
    }
    for (const l of g.lines || []) {
      const t = cents(l.budgetCents);
      if (t) out.push({ key: `ln:${l.id}`, piece, item: l.title, forWhat: l.target?.name || "plan line", when: l.weeks ? `weeks ${l.weeks}` : q, monthly: null, total: t, note: null });
    }
    if (!out.length && cents(g.budget?.monthlyCents?.value)) {
      const m = cents(g.budget.monthlyCents.value) as number;
      out.push({ key: "budget", piece, item: "Growth budget", forWhat: "all channels", when: q, monthly: m, total: m * 3, note: null });
    }
  }
  for (const c of (part?.consultant || []).filter((x) => x.status === "asked")) {
    out.push({ key: `co:${c.title}`, piece, item: c.title, forWhat: "consultant work you asked for", when: "after your yes to a quote", monthly: null, total: null, note: PT_WORDS.budgetToPrice });
  }
  return out;
}
export function budgetTotals(rows: ReadonlyArray<BudgetRow>): { monthly: number; total: number; toPrice: number } {
  return {
    monthly: rows.reduce((s, r) => s + (r.monthly || 0), 0),
    total: rows.reduce((s, r) => s + (r.total || 0), 0),
    toPrice: rows.filter((r) => r.monthly === null && r.total === null).length,
  };
}

/* ── monthly review ──────────────────────────────────────────────────────── */

export interface ReviewRow { key: string; measure: string; forecast: string; actual: string; onTrack: "yes" | "under" | "zero" | "unread"; words: string }
/**
 * One month's review table for a plan: each measure's forecast ("No change": the average of the three months before)
 * beside what Insights measured that month. PURE.
 */
export function reviewRows(charts: ReadonlyArray<ChartDef>, months: ReadonlyArray<string>, metrics: Record<string, Array<number | null>>, month: string): ReviewRow[] {
  const i = months.indexOf(month);
  if (i < 0) return [];
  return charts.map((c) => {
    const d = metrics[c.metric] || [];
    const actual = d[i] ?? null;
    const before = d.slice(Math.max(0, i - 3), i).filter((v): v is number => v !== null && v !== undefined);
    const fc = before.length ? before.reduce((x, y) => x + y, 0) / before.length : null;
    let onTrack: ReviewRow["onTrack"] = "unread";
    if (actual !== null && fc !== null) {
      const good = c.lowerIsBetter ? actual <= fc : actual >= fc;
      onTrack = good ? (actual === 0 && fc === 0 ? "zero" : "yes") : "under";
    }
    const words = onTrack === "yes" ? "Yes" : onTrack === "zero" ? "Still zero" : onTrack === "under" ? (c.lowerIsBetter ? "Over" : "Under") : "Not read";
    return { key: c.key, measure: c.title.replace(/ by month$| at month end$| a month$/, ""), forecast: fmtValue(fc === null ? null : Math.round(fc * 10) / 10, c.fmt), actual: fmtValue(actual, c.fmt), onTrack, words };
  });
}
/** The decisions of one calendar month, for "What we changed". PURE. */
export function decisionsIn(ds: ReadonlyArray<PlanDecision> | null | undefined, month: string, piece: Piece | null): PlanDecision[] {
  return (ds || []).filter((d) => String(d.at || "").slice(0, 7) === month && (!piece || d.piece === piece));
}

/* ── Needs you, across every plan ────────────────────────────────────────── */

export interface NeedItem { key: string; plan: PlanKey; title: string; from: string; kind: "plan" | "step" | "update" | "week" | "task" | "ask" | "change"; where: { plan: PlanKey; tab: PlanTabKey; sub?: string } | null; route: string | null; id?: string }
export function needsCount(items: ReadonlyArray<NeedItem>): number {
  return items.length;
}
