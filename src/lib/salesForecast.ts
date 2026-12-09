// salesForecast.ts — the Deals forecast and its full report, shaped for the
// screen (SCOPE_SALES_LEADS_MENU_BUILD_2026-11-02, pieces 2 and 3). PURE.
//
// LUMEN GET /api/v1/deals/forecast answers (lib/salesApi.ts makes the call):
//   totals    open_value, expected, won, lost_count, win_rate, avg_days_to_close
//   by_month  [{ month, deals, open_value, expected, won }]
//   by_source [{ source, deals, open_value, win_rate }]
//   by_rep    [...] from SPARK Sales Growth, else null
//   reasons   { won, lost, stage_days, stalled } from Authority, else null
// The answer before 2 Nov 2026 was { total: { deals, value, weighted }, by_rep };
// normalizeForecast reads both, so the Deals page shows numbers whichever LUMEN
// it meets. test/sales-leads-menu.test.mjs executes all of it.
import type { ForecastReasons } from "./salesAuthority";

export interface ForecastFilters {
  from?: string | null; to?: string | null; pipeline_id?: number | string | null;
  owner_user_id?: string | null; stage_id?: number | string | null; source?: string | null;
}
export interface ForecastTotals { open_value: number; expected: number; won: number; lost_count: number; win_rate: number | null; avg_days_to_close: number | null }
export interface ForecastMonth { month: string; deals: number; open_value: number; expected: number; won: number }
export interface ForecastSource { source: string; deals: number; open_value: number; win_rate: number | null }
export interface ForecastRep { owner: string | null; deals: number; open_value: number; expected: number }
export interface SalesForecast {
  totals: ForecastTotals; by_month: ForecastMonth[]; by_source: ForecastSource[];
  by_rep: ForecastRep[] | null; reasons: ForecastReasons | null;
}

const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const numOrNull = (v: unknown) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));

/** A win rate as a whole percent: LUMEN may send 0.38 or 38. PURE. */
export function percentOf(rate: number | null | undefined): number | null {
  if (rate === null || rate === undefined || !Number.isFinite(Number(rate))) return null;
  const r = Number(rate);
  return Math.round(r > 0 && r <= 1 ? r * 100 : r);
}

/** "2026-11" from "2026-11", "2026-11-01" or a date. PURE. */
export function monthKey(v: unknown): string {
  return String(v || "").slice(0, 7);
}

/** The reasons half, read from `stage_days` (the new name) or `stages`. PURE. */
function normalizeReasons(raw: unknown): ForecastReasons | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, any>;
  const side = (s: any) => ({ deals: num(s?.deals), value: num(s?.value), without_reason: num(s?.without_reason), reasons: Array.isArray(s?.reasons) ? s.reasons : [] });
  const stages = Array.isArray(r.stage_days) ? r.stage_days : Array.isArray(r.stages) ? r.stages : [];
  return {
    won: side(r.won), lost: side(r.lost),
    stages: stages.map((s: any) => ({ ...s, name: s.name ?? s.stage ?? "", avg_days: numOrNull(s.avg_days ?? s.usual_days), open_now: num(s.open_now), stalled: num(s.stalled ?? s.stalled_now) })),
    stalled: Array.isArray(r.stalled) ? r.stalled : [],
    most_stalled_stage: r.most_stalled_stage ?? null,
    stall_rule: String(r.stall_rule || ""),
  };
}

/** One shape for the forecast, whatever LUMEN answered. PURE. */
export function normalizeForecast(raw: unknown): SalesForecast {
  const d = (raw && typeof raw === "object" ? raw : {}) as Record<string, any>;
  const t = d.totals || {};
  const old = d.total || {};
  const totals: ForecastTotals = {
    open_value: num(t.open_value ?? old.value),
    expected: num(t.expected ?? old.weighted),
    won: num(t.won),
    lost_count: num(t.lost_count),
    win_rate: percentOf(numOrNull(t.win_rate)),
    avg_days_to_close: numOrNull(t.avg_days_to_close),
  };
  const by_month: ForecastMonth[] = (Array.isArray(d.by_month) ? d.by_month : [])
    .map((m: any) => ({ month: monthKey(m.month), deals: num(m.deals), open_value: num(m.open_value), expected: num(m.expected), won: num(m.won) }))
    .filter((m: ForecastMonth) => /^\d{4}-\d{2}$/.test(m.month))
    .sort((a: ForecastMonth, b: ForecastMonth) => a.month.localeCompare(b.month));
  const by_source: ForecastSource[] = (Array.isArray(d.by_source) ? d.by_source : [])
    .map((s: any) => ({ source: String(s.source || "No source"), deals: num(s.deals), open_value: num(s.open_value ?? s.value), win_rate: percentOf(numOrNull(s.win_rate)) }));
  const by_rep: ForecastRep[] | null = Array.isArray(d.by_rep)
    ? d.by_rep.map((r: any) => ({ owner: r.owner ?? r.owner_user_id ?? r.rep ?? null, deals: num(r.deals), open_value: num(r.open_value ?? r.value), expected: num(r.expected ?? r.weighted) }))
    : null;
  return { totals, by_month, by_source, by_rep, reasons: normalizeReasons(d.reasons) };
}

/** YYYY-MM-DD in the business's own day (the browser's calendar). PURE. */
export function isoDay(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Expected value in this calendar month, from by_month. PURE. */
export function expectedThisMonth(f: SalesForecast | null, now: Date = new Date()): number {
  const key = isoDay(now).slice(0, 7);
  return f?.by_month.find((m) => m.month === key)?.expected ?? 0;
}

/** The window the "Expected next 90 days" card asks for: today to today + 90. PURE. */
export function next90(now: Date = new Date()): { from: string; to: string } {
  const to = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 90);
  return { from: isoDay(now), to: isoDay(to) };
}

/** The report's date choices, each a from/to pair (null = open). PURE. */
export const DATE_RANGES: ReadonlyArray<{ key: string; label: string }> = Object.freeze([
  { key: "next90", label: "Next 90 days" },
  { key: "next30", label: "Next 30 days" },
  { key: "month", label: "This month" },
  { key: "quarter", label: "This quarter" },
  // Ask IDA's "projected sales next quarter" opens the report here (?dates=nextquarter, Ask IDA pass 5).
  { key: "nextquarter", label: "Next quarter" },
  { key: "year", label: "This year" },
  { key: "last90", label: "Last 90 days" },
  { key: "all", label: "All dates" },
]);

/** The Dates choice an address asks for (?dates=nextquarter, ?dates=all), else Next 90 days. PURE. */
export function datesFromSearch(search: string): string {
  const v = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search).get("dates") || "";
  return DATE_RANGES.some((d) => d.key === v) ? v : "next90";
}

export function dateRange(key: string, now: Date = new Date()): { from: string | null; to: string | null } {
  const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
  const day = (yy: number, mm: number, dd: number) => isoDay(new Date(yy, mm, dd));
  switch (key) {
    case "next30": return { from: day(y, m, d), to: day(y, m, d + 30) };
    case "next90": return { from: day(y, m, d), to: day(y, m, d + 90) };
    case "month": return { from: day(y, m, 1), to: day(y, m + 1, 0) };
    case "quarter": { const q = Math.floor(m / 3) * 3; return { from: day(y, q, 1), to: day(y, q + 3, 0) }; }
    case "nextquarter": { const q = Math.floor(m / 3) * 3 + 3; return { from: day(y, q, 1), to: day(y, q + 3, 0) }; }
    case "year": return { from: day(y, 0, 1), to: day(y, 11, 31) };
    case "last90": return { from: day(y, m, d - 90), to: day(y, m, d) };
    default: return { from: null, to: null };
  }
}

/** "Nov" for a month key; "Nov 2027" when it is not this year. PURE. */
export function monthLabel(key: string, now: Date = new Date(), long = false): string {
  const [yy, mm] = key.split("-").map(Number);
  if (!yy || !mm) return key;
  const d = new Date(yy, mm - 1, 15);
  const name = d.toLocaleDateString("en-US", { month: long ? "long" : "short" });
  return yy === now.getFullYear() ? name : `${name} ${yy}`;
}

/** "$9.1k" for a bar's label; whole dollars under $1,000. PURE. */
export function shortMoney(v: number): string {
  const n = Math.round(Number(v) || 0);
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
  if (Math.abs(n) >= 1000) return `$${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return `$${n}`;
}

/** The chart's months: the last 12 that have anything in them. PURE. */
export function chartMonths(f: SalesForecast | null): ForecastMonth[] {
  return (f?.by_month || []).filter((m) => m.won > 0 || m.expected > 0).slice(-12);
}

/** "38%" or a dash. PURE. */
export function rateWords(rate: number | null | undefined): string {
  return rate === null || rate === undefined ? "-" : `${rate}%`;
}

export const FORECAST_WORDS = Object.freeze({
  title: "Forecast",
  fullReport: "Full report",
  openValue: "Open value",
  thisMonth: "Expected this month",
  next90: "Expected next 90 days",
  winRate: "Win rate",
  chartLabel: "Won and expected value by close month",
  won: "Won",
  expected: "Expected",
  noMonths: "No deal closes in these dates. A deal with a close date shows here by its close month.",
  reportTitle: "Sales forecast",
  reportSubtitle: "The full report behind the Deals forecast. Pick what to look at; every number follows what you pick.",
  backToDeals: "Back to Deals",
  allPipelines: "All pipelines",
  allReps: "All reps",
  allStages: "All stages",
  allSources: "All lead sources",
  avgDays: "Average days to close",
  byMonth: "By close month",
  bySource: "By lead source",
  byRep: "By rep",
  reasons: "Why deals are won and lost",
  byRepAdds: "SPARK Business splits the forecast by rep.",
  reasonsAdds: "SPARK Business asks why on every won and lost deal, counts the reasons, and shows how long deals sit in each stage and which have stalled.",
  noRows: "Nothing in this view yet.",
  stageHead: ["Stage", "Usual days here", "Stalled now"],
});
