// components/ida/planTabs/PlanCharts.tsx - THE PLAN'S CHARTS ARE BORROWED FROM INSIGHTS (decided by Brandon 7 Dec
// 2026: "Charts are borrowed from the matching Insights view, chosen by the plan's goals, so the plan and the app
// always show the same number. Each chart names its source and opens it.").
//
//   InsightSeries   one product's Insights payload, read by the SAME hook its Insights pages use
//                   (useArionInsightsPayload / useProductInsightsPayload): no second query, no second definition
//   MonthBars       one monthly series as columns (components/insights/biCharts Columns, the Insights chart itself)
//   ForecastChart   Measured, No change and With the plan as lines (biCharts LineChart, split at today)
//   SourceLine      "From <menu path> · Open in <page>"
//
// A series Insights has not measured draws nothing and says so. Nothing is guessed.
import { type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useArionInsightsPayload } from "../../../hooks/useArionInsightsPayload";
import { useProductInsightsPayload } from "../../../hooks/useProductInsightsPayload";
import { stellaMetricsFrom } from "../../../analytics/stellaDashboards";
import { monthsEnding } from "../../../analytics/argusDashboards";
import { Columns, LineChart, Measured } from "../../insights/biCharts";
import { BI_DATA_COLORS, BI_COMPARE_GRAY } from "../../../config/chartPalette";
import type { Piece } from "../../../lib/businessPlan";
import { PT_WORDS, fmtValue, forecastLines, monthLabel, pageRoute, type ChartDef, type ForecastLines, type MonthSeries, type SeriesLike } from "../../../lib/planTabs";

const MUTED = "#5A6478";
const LINE = "#E2E6F0";
const INK = "#0B1020";
const UVT = "#7A36E0";
const PLAN_LINE = "#E8743B";

export type SeriesState = SeriesLike;
const NONE: SeriesState = { status: "loading", months: [], metrics: {} };

function ArionSeries({ children }: { children: (s: SeriesState) => ReactNode }) {
  const p = useArionInsightsPayload();
  return <>{children(p ? { status: Object.keys(p.metrics || {}).length ? "ready" : "empty", months: p.months || [], metrics: p.metrics || {} } : NONE)}</>;
}
function ProductSeries({ product, children }: { product: "spark" | "oliver" | "stella"; children: (s: SeriesState) => ReactNode }) {
  const st = useProductInsightsPayload(product);
  if (st.status !== "ready") return <>{children({ status: st.status, months: [], metrics: {} })}</>;
  if (product === "stella") {
    const m = stellaMetricsFrom(st.payload.detail);
    const months = st.payload.period?.month_list?.length ? st.payload.period.month_list : m?.months || [];
    return <>{children(m ? { status: "ready", months, metrics: m.metrics } : { status: "empty", months: [], metrics: {} })}</>;
  }
  // The SPARK and OLIVER series end at this month (the Insights pages read them the same way: analytics/argusDashboards).
  const metrics = st.payload.metrics || {};
  const len = Math.max(0, ...Object.values(metrics).map((a) => (Array.isArray(a) ? a.length : 0)));
  const months = Array.isArray(st.payload.months) && st.payload.months.length ? st.payload.months : monthsEnding(len, new Date());
  return <>{children({ status: "ready", months, metrics, detail: st.payload.detail as SeriesLike["detail"] })}</>;
}
/** One product's Insights numbers, from the hook its own Insights pages use. */
export function InsightSeries({ piece, children }: { piece: Piece; children: (s: SeriesState) => ReactNode }) {
  return piece === "arion" ? <ArionSeries>{children}</ArionSeries> : <ProductSeries product={piece}>{children}</ProductSeries>;
}

/** "From Digital Presence › Insights › Trends · Open in Insights › Trends ›" */
export function SourceLine({ chart }: { chart: Pick<ChartDef, "from" | "page"> }) {
  return (
    <div className="text-[11.5px]" style={{ color: MUTED }} data-chart-source={chart.page}>
      {PT_WORDS.from(chart.from)} · <Link to={pageRoute(chart.page)} className="font-semibold hover:underline" style={{ color: UVT }} data-chart-open={chart.page}>{PT_WORDS.openIn(chart.from)} ›</Link>
    </div>
  );
}

export function ChartNote({ state }: { state: SeriesState["status"] }) {
  if (state === "ready") return null;
  return <p className="m-0 text-[12.5px]" style={{ color: MUTED }} role={state === "error" ? "alert" : "status"} data-chart-note={state}>{state === "loading" ? "Reading Insights..." : state === "error" ? PT_WORDS.chartsFailed : PT_WORDS.noCharts}</p>;
}

/** One monthly series as columns: the Insights chart, at the size of its box. */
export function MonthBars({ piece, chart, series, height = 170 }: { piece: Piece; chart: ChartDef; series: MonthSeries; height?: number }) {
  const has = series.data.some((v) => v !== null);
  if (!has) return <p className="m-0 text-[12.5px]" style={{ color: MUTED }} data-chart-empty={chart.key}>{PT_WORDS.noCharts}</p>;
  const labels = series.months.map((m) => monthLabel(m));
  const max = Math.max(0, ...series.data.map((v) => v ?? 0));
  return (
    <div role="img" aria-label={`${chart.title}: ${series.months.map((m, i) => `${monthLabel(m, true)} ${fmtValue(series.data[i], chart.fmt)}`).join(", ")}`} data-plan-chart={chart.key} data-chart-metric={chart.metric}>
      {max > 0
        ? <Measured className={`w-full ${height <= 120 ? "h-[120px]" : "h-[120px] min-[641px]:h-[170px]"}`} fallback={{ w: 420, h: height }}>{(w, h) => <Columns W={w} H={h} labels={labels} long={series.months.map((m) => monthLabel(m, true))} stacks={[{ name: chart.title, color: BI_DATA_COLORS[piece].line, data: series.data }]} fmt={chart.fmt} />}</Measured>
        : <p className="m-0 rounded-lg border border-dashed px-3 py-6 text-center text-[12.5px]" style={{ borderColor: LINE, color: MUTED }} data-chart-zero>Every month reads {fmtValue(0, chart.fmt)}.</p>}
    </div>
  );
}

export const FORECAST_KEY: ReadonlyArray<{ name: string; color: string; dash?: boolean }> = [
  { name: "Measured", color: "#1B6FA0" }, { name: "No change", color: BI_COMPARE_GRAY, dash: true }, { name: "With the plan", color: PLAN_LINE },
];
/** Measured, then twelve months of No change and (with a goal) With the plan. */
export function ForecastChart({ chart, series, goalMonthly, height = 200 }: { chart: ChartDef; series: MonthSeries; goalMonthly: number | null; height?: number }) {
  const f: ForecastLines = forecastLines(series, goalMonthly);
  if (f.flatValue === null) return <p className="m-0 text-[12.5px]" style={{ color: MUTED }} data-chart-empty={chart.key}>{PT_WORDS.noCharts}</p>;
  const lines = [
    { name: "Measured", color: "#1B6FA0", data: f.measured },
    { name: "No change", color: BI_COMPARE_GRAY, data: f.flat, dash: true, noDot: true },
    ...(f.plan ? [{ name: "With the plan", color: PLAN_LINE, data: f.plan, noDot: true }] : []),
  ];
  return (
    <div className="flex flex-col gap-1.5" data-forecast-chart={chart.key} data-forecast-plan={f.plan ? "yes" : "no"}>
      <div className="flex flex-wrap gap-3 text-[11.5px]" style={{ color: MUTED }} data-forecast-key>
        {FORECAST_KEY.filter((k) => k.name !== "With the plan" || f.plan).map((k) => <span key={k.name}><i className="mr-1.5 inline-block h-[3px] w-4 rounded align-middle" style={{ background: k.color }} />{k.name}</span>)}
      </div>
      <div role="img" aria-label={`${chart.title}: measured ${fmtValue(series.data[series.data.length - 1], chart.fmt)} last month; no change ${fmtValue(f.flatValue, chart.fmt)} a month${f.goal !== null ? `; with the plan ${fmtValue(f.goal, chart.fmt)} a month in twelve months` : ""}`}>
        <Measured className="h-[130px] w-full min-[641px]:h-[200px]" fallback={{ w: 640, h: height }}>{(w, h) => <LineChart W={w} H={h} labels={f.labels} series={lines} fmt={chart.fmt} split={f.split} />}</Measured>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[12px]" style={{ color: INK }} data-forecast-facts>
        <span>Last month: <b>{fmtValue(series.data[series.data.length - 1], chart.fmt)}</b></span>
        <span>No change: <b>{fmtValue(Math.round(f.flatValue * 10) / 10, chart.fmt)}</b> a month</span>
        {f.goal !== null && <span>With the plan: <b>{fmtValue(f.goal, chart.fmt)}</b> a month in twelve months</span>}
      </div>
    </div>
  );
}
