// stellaDashboards.ts — STELLA (bookkeeping) dashboards, D-177.
//
// The spec (overnight-report/INSIGHTS_STELLA_AND_NEW_DATA.md, Part 1) names
// STELLA's five Trends dashboards — Profitability, Cash Flow, Unit Economics,
// Expenses, Revenue Quality — and says to wire its Insights "exactly like the
// other four platforms". The Reports catalog is the first piece of that wiring:
// it groups reports by the SECTION they carry (reportGroups.ts), bucketed by
// these dashboards, so every STELLA report id's section must exist here.
//
// Where the reports file (scope STELLA_REPORTS_CATALOG_SCOPE_2026-09-22 §4.2):
//   profitability.statements   Income by account · Expenses by account · Net profit
//   cash_flow.position         Cash flow · Balance sheet
//   revenue_quality.receivables  AR aging
//   revenue_quality.payables     AP aging
//   books.tax                  Sales tax · 1099 vendors
//   books.ledger               Trial balance · General ledger
//
// "books" is the sixth dashboard the scope adds for the plain records an
// accountant asks for. Expenses carries no catalog report yet (its reports
// arrive with STELLA Trends); it is declared so the order of the nav is the
// order of the catalog when they do. Unit Economics' first section (17 Nov 2026)
// holds the Profit Analyst's profit per hour of work by kind of job (Ultra only).
//
// Metrics (7 Dec 2026, Brandon on Ledger & Reporting > Insights: "this should be
// exactly like the other insights. We've talked about this several times"):
// STELLA is scored by the SAME engine as ARION, SPARK and OLIVER (catalog.ts
// buildDashboards over scoring.ts), so it has its STELLA score, Score by area,
// Trends and Intelligence like them. Its metrics are the monthly series its own
// statements already carry (oliver-api GET /ledger/insights-detail: the Profit &
// Loss's Income, Expenses and Net profit, the cash flow statement's Net change in
// cash and Operating), read into a metrics payload by stellaMetricsFrom below:
// every metric has a producer, none is invented (feedback_no_fabricated_catalog).
// A section whose statements carry no monthly series (aging, tax, the ledger, the
// Profit Analyst's job types) declares none and stays a statement section: its
// reports and what they say are shown as before, and it is not scored.
import { met, buildDashboards, type DashboardDef } from "./catalog";
import type { MetricsPayload } from "./arionDashboards";
import type { DetailPayload } from "./detail";
import type { DashboardScore } from "./scoring";

export const STELLA_DASHBOARDS: DashboardDef[] = [
  {
    key: "profitability", label: "Profitability",
    question: "Am I making money?",
    sections: [
      { key: "statements", label: "Profit & Loss", weight: 1, metrics: [
        met("stella_income", "Income", "currency", "line", true, 0.3, "Money earned in the month, from your Profit & Loss."),
        met("stella_expenses", "Expenses", "currency", "line", false, 0.2, "Money spent running the business in the month, from your Profit & Loss."),
        met("stella_net_profit_amount", "Net profit", "currency", "line", true, 0.5, "Income less expenses: what the business made, or lost, in the month."),
      ] },
    ],
  },
  {
    key: "cash_flow", label: "Cash Flow",
    question: "Where did the cash go, and what do I own and owe?",
    sections: [
      { key: "position", label: "Cash flow & balance sheet", weight: 1, metrics: [
        met("stella_cash_change", "Change in cash", "currency", "line", true, 0.5, "How much your bank accounts went up or down in the month."),
        met("stella_cash_operating", "Cash from operations", "currency", "line", true, 0.5, "Cash the day-to-day work brought in, less what it paid out."),
      ] },
    ],
  },
  {
    // Its first section (IDA Ultra's Profit Analyst, approved 17 Nov 2026, MOCKUP_IDA_ULTRA_PROFIT_ANALYST_2026-11-17):
    // profit per hour of work by kind of job. Its producer is oliver-api GET /profit-plan/trend, the same numbers as
    // Insights > Profit plan; the Portal reads it into one report, stella_profit_per_hour (lib/profitPlan trendReport),
    // for an Ultra business only. The section carries no metric: the trend endpoint has no monthly series.
    key: "unit_economics", label: "Unit Economics",
    question: "What does each job really earn?",
    sections: [
      { key: "job_types", label: "Profit per hour of work by kind of job", weight: 1, metrics: [] },
    ],
  },
  {
    key: "expenses", label: "Expenses",
    question: "Where is the money going?",
    sections: [],
  },
  {
    key: "revenue_quality", label: "Revenue Quality",
    question: "Who owes me, and who do I owe?",
    sections: [
      { key: "receivables", label: "What you're owed", weight: 0.5, metrics: [] },
      { key: "payables", label: "What you owe", weight: 0.5, metrics: [] },
    ],
  },
  {
    key: "books", label: "The books",
    question: "What does my accountant need?",
    sections: [
      { key: "tax", label: "Tax", weight: 0.5, metrics: [] },
      { key: "ledger", label: "Trial balance & general ledger", weight: 0.5, metrics: [] },
    ],
  },
];

/**
 * Where each STELLA metric's monthly series comes from: a statement in the
 * /ledger/insights-detail payload and the row of it that carries the series.
 * The ONE list: the scored metrics above and the BI page's data points
 * (insightsBI REPORT_DATA_POINTS) are the same five numbers.
 */
export const STELLA_METRIC_SOURCES: ReadonlyArray<{ key: string; report: string; item: string }> = Object.freeze([
  { key: "stella_income", report: "stella_net_profit", item: "Income" },
  { key: "stella_expenses", report: "stella_net_profit", item: "Expenses" },
  { key: "stella_net_profit_amount", report: "stella_net_profit", item: "Net profit" },
  { key: "stella_cash_change", report: "stella_cash_flow", item: "Net change in cash" },
  { key: "stella_cash_operating", report: "stella_cash_flow", item: "Operating" },
]);

/**
 * STELLA's metrics payload, read from its statements' own monthly series (no
 * second read, no second definition: the Profit & Loss's Income IS the Income
 * metric). null when the statements carry no series yet (new books), so the
 * page says what the statements say and scores nothing. PURE.
 */
export function stellaMetricsFrom(detail: DetailPayload | undefined | null): MetricsPayload | null {
  if (!detail) return null;
  const metrics: Record<string, Array<number | null>> = {};
  let months: string[] = [];
  for (const src of STELLA_METRIC_SOURCES) {
    const report = detail[src.report];
    const series = report?.items?.find((it) => it.name === src.item)?.series;
    if (!Array.isArray(series) || series.filter((v) => v != null).length < 2) continue;
    metrics[src.key] = series.map((v) => (v == null ? null : Number(v)));
    if (!months.length && Array.isArray(report?.monthLabels)) months = report!.monthLabels!;
  }
  if (!Object.keys(metrics).length) return null;
  return { source: "prod", months, metrics, detail };
}

function unmeasuredForStella(): { reason: string; kind: "connect" | "plan" | "data" } {
  return { reason: "Record income and expenses in your books to fill STELLA Insights.", kind: "data" };
}

/** STELLA's scored Trends areas, by the engine every product uses. */
export function buildStellaDashboards(payload: MetricsPayload): DashboardScore[] {
  return buildDashboards(STELLA_DASHBOARDS, payload, unmeasuredForStella);
}

/** dashboard key → the feature name an owner recognises (catalog headings). */
export const STELLA_FEATURE_LABEL: Record<string, string> = {
  profitability: "Profit & Loss",
  cash_flow: "Cash & balance",
  unit_economics: "Unit economics",
  expenses: "Expenses",
  revenue_quality: "What you're owed and owe",
  books: "The books",
};

/** What each report answers, in the owner's words (the SPARK page's pattern). */
export const STELLA_ANSWERS: Record<string, string> = {
  stella_income_by_account: "Where is my income coming from?",
  stella_expenses_by_account: "Where is the money going?",
  stella_net_profit: "Am I making money?",
  stella_cash_flow: "Where did the cash go?",
  stella_balance_sheet: "What do I own and owe, and do the books balance?",
  stella_ar_aging: "Who owes me?",
  stella_ap_aging: "Who do I owe?",
  stella_sales_tax: "How much sales tax do I file?",
  stella_1099: "Who needs a 1099?",
  stella_trial_balance: "Do my debits equal my credits?",
  stella_general_ledger: "What hit the books this month?",
};

/** The eleven STELLA report ids, in catalog order. */
export const STELLA_REPORT_IDS = Object.keys(STELLA_ANSWERS);
