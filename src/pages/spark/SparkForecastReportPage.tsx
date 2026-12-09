// SparkForecastReportPage — the full sales forecast, opened from CRM &
// Marketing > Sales > Deals > Full report (SCOPE_SALES_LEADS_MENU_BUILD
// _2026-11-02, piece 3). Not a menu row; Back to Deals sits top left.
//
// Filters: date range, pipeline, rep (SPARK Sales Growth), stage and lead
// source. Every number on the page is the one forecast answer for those
// filters (LUMEN GET /api/v1/deals/forecast, lib/salesApi.ts), so nothing here
// adds up on its own. Sections: the five numbers and the chart, by close month,
// by lead source, by rep (Growth, else its plan card), and why deals are won
// and lost with the days in each stage and the stalled deals (Authority, else
// its plan card). This is where the forecast by rep and the won and lost panel
// that sat above the Deals board went.
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
import { ForecastChart } from "../../components/spark/sales/ForecastChart";
import { SalesSectionPlanCard } from "../../components/spark/sales/SalesPlanCard";
import { ForecastReasonsView } from "../../components/spark/salesAuthority/ForecastReasonsPanel";
import { useSalesFeature } from "../../components/propertyMeasure/useSalesFeature";
import { PLATFORM_BLUE_80, PRODUCT_COLORS } from "../../config/productTheme";
import { getForecast } from "../../lib/salesApi";
import { money, openStages, type SalesStage } from "../../lib/salesBoard";
import {
  DATE_RANGES, FORECAST_WORDS as W, chartMonths, dateRange, datesFromSearch, monthLabel, rateWords, type ForecastFilters, type SalesForecast,
} from "../../lib/salesForecast";
import { AUTHORITY_KEYS } from "../../lib/salesAuthority";

const BY_REP_KEY = "spark_sales_forecast_by_rep";
const DEALS = "/app/services/spark_deals";

interface Pipeline { id: number; name: string; is_default: boolean }

function Table({ head, rows }: { head: string[]; rows: Array<Array<string | number>> }) {
  if (!rows.length) return <p className="text-xs text-slate-500">{W.noRows}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead><tr className="text-left text-slate-500">{head.map((h) => <th key={h} className="py-1 pr-3 font-medium">{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-slate-100">
              {r.map((c, j) => <td key={j} className={`py-1.5 pr-3 ${j === 0 ? "text-slate-900" : "text-slate-600"}`}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One part of the report; its data-* hook (a Tour stop's target) is passed straight through. */
function Section({ title, children, ...hook }: { title: string; children: React.ReactNode } & Record<`data-${string}`, string | boolean>) {
  return (
    <div className="spark-mini-card mb-3" {...hook}>
      <div className="spark-mini-card-header"><span className="spark-mini-card-title">{title}</span></div>
      {children}
    </div>
  );
}

const selectCls = "rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800";

export function SparkForecastReportPage() {
  const { get, ready } = useSparkApi();
  const navigate = useNavigate();
  const byRepFeature = useSalesFeature(BY_REP_KEY);
  const reasonsFeature = useSalesFeature(AUTHORITY_KEYS.reasons);

  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [stages, setStages] = useState<SalesStage[]>([]);
  const [range, setRange] = useState(() => (typeof window === "undefined" ? "next90" : datesFromSearch(window.location.search)));
  const [pipelineId, setPipelineId] = useState<string>(() => (typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("pipeline_id") || ""));
  const [rep, setRep] = useState("");
  const [stageId, setStageId] = useState("");
  const [source, setSource] = useState("");
  // The rep and lead source lists come from the forecast before those two are picked, so a pick never empties its own list.
  const [options, setOptions] = useState<SalesForecast | null>(null);
  const [data, setData] = useState<SalesForecast | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready) return;
    get<{ data: Pipeline[] }>("/api/v1/pipelines").then((r) => setPipelines(r.data || [])).catch(() => setPipelines([]));
  }, [get, ready]);

  useEffect(() => {
    if (!ready || !pipelineId) { setStages([]); setStageId(""); return; }
    get<{ data: SalesStage[] }>(`/api/v1/pipelines/${pipelineId}/stages`).then((r) => setStages(openStages(r.data || []))).catch(() => setStages([]));
  }, [get, ready, pipelineId]);

  const base: ForecastFilters = useMemo(() => ({ ...dateRange(range), pipeline_id: pipelineId || null }), [range, pipelineId]);
  const filters: ForecastFilters = useMemo(() => ({ ...base, owner_user_id: rep || null, stage_id: stageId || null, source: source || null }), [base, rep, stageId, source]);

  const load = useCallback(async () => {
    if (!ready) return;
    setLoading(true); setError(null);
    try {
      const [opts, cut] = await Promise.all([
        getForecast(get, base),
        rep || stageId || source ? getForecast(get, filters) : Promise.resolve(null),
      ]);
      setOptions(opts);
      setData(cut || opts);
    } catch (err) { setError(err); } finally { setLoading(false); }
  }, [get, ready, base, filters, rep, stageId, source]);
  useEffect(() => { void load(); }, [load]);

  const byRepOpen = !byRepFeature.locked && !!data?.by_rep;
  const reasonsOpen = !reasonsFeature.locked && !!data?.reasons;
  const reps = (options?.by_rep || []).map((r) => r.owner).filter((o): o is string => !!o);
  const sources = (options?.by_source || []).map((s) => s.source);
  const t = data?.totals;

  return (
    <SparkPageShell
      title={W.reportTitle}
      subtitle={W.reportSubtitle}
      leading={
        <button type="button" onClick={() => navigate(DEALS)} className="spark-btn spark-btn-secondary" data-back-to-deals>
          <ArrowLeft className="h-3.5 w-3.5" /> {W.backToDeals}
        </button>
      }
      filters={
        <div className="flex flex-wrap items-center gap-1.5" data-forecast-filters>
          <select aria-label="Dates" className={selectCls} value={range} onChange={(e) => setRange(e.target.value)} data-filter="dates">
            {DATE_RANGES.map((d) => <option key={d.key} value={d.key}>{d.label}</option>)}
          </select>
          <select aria-label="Pipeline" className={selectCls} value={pipelineId} onChange={(e) => { setPipelineId(e.target.value); setStageId(""); }} data-filter="pipeline">
            <option value="">{W.allPipelines}</option>
            {pipelines.map((p) => <option key={p.id} value={String(p.id)}>{p.name}</option>)}
          </select>
          {byRepOpen && (
            <select aria-label="Rep" className={selectCls} value={rep} onChange={(e) => setRep(e.target.value)} data-filter="rep">
              <option value="">{W.allReps}</option>
              {reps.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          )}
          <select aria-label="Stage" className={selectCls} value={stageId} onChange={(e) => setStageId(e.target.value)} disabled={!pipelineId} title={pipelineId ? undefined : "Pick a pipeline to pick one of its stages"} data-filter="stage">
            <option value="">{W.allStages}</option>
            {stages.map((s) => <option key={s.id} value={String(s.id)}>{s.name}</option>)}
          </select>
          <select aria-label="Lead source" className={selectCls} value={source} onChange={(e) => setSource(e.target.value)} data-filter="source">
            <option value="">{W.allSources}</option>
            {sources.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      }
      loading={loading}
      error={error}
    >
      {data && t && (
        <>
          <div className="spark-mini-card mb-3" data-report-totals>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
              {[
                ["open", W.openValue, money(t.open_value)],
                ["expected", W.expected, money(t.expected)],
                ["won", W.won, money(t.won)],
                ["win", W.winRate, rateWords(t.win_rate)],
                ["days", W.avgDays, t.avg_days_to_close === null ? "-" : String(Math.round(t.avg_days_to_close))],
              ].map(([k, label, value]) => (
                <div key={k} className="rounded-md border border-slate-200 bg-white px-3 py-2" data-report-total={k}>
                  <div className="text-[11px] text-slate-500">{label}</div>
                  <div className="text-lg font-semibold text-slate-900">{value}</div>
                </div>
              ))}
            </div>
            <div className="mt-3"><ForecastChart months={chartMonths(data)} /></div>
          </div>

          <Section title={W.byMonth} data-report-by-month>
            <Table head={["Month", "Deals", W.openValue, W.expected, W.won]}
              rows={data.by_month.map((m) => [monthLabel(m.month, new Date(), true), m.deals, money(m.open_value), money(m.expected), m.won ? money(m.won) : "-"])} />
          </Section>

          <Section title={W.bySource} data-report-by-source>
            <Table head={["Source", "Deals", W.openValue, W.winRate]}
              rows={data.by_source.map((s) => [s.source, s.deals, money(s.open_value), rateWords(s.win_rate)])} />
          </Section>

          <Section title={W.byRep} data-report-by-rep>
            {byRepOpen ? (
              <Table head={["Rep", "Deals", W.openValue, W.expected]}
                rows={(data.by_rep || []).map((r) => [r.owner || "No owner", r.deals, money(r.open_value), money(r.expected)])} />
            ) : (
              <SalesSectionPlanCard tier="business" title="See it by rep" body={W.byRepAdds} dataKey="by-rep" />
            )}
          </Section>

          <Section title={W.reasons} data-report-reasons>
            {reasonsOpen && data.reasons ? (
              <ForecastReasonsView data={data.reasons} money={money} wonColor={PRODUCT_COLORS.spark} lostColor={PLATFORM_BLUE_80}
                onOpenDeal={(id) => navigate(`${DEALS}?deal=${id}`)} />
            ) : (
              <SalesSectionPlanCard tier="business" title="Know why you win and lose" body={W.reasonsAdds} dataKey="reasons" />
            )}
          </Section>
        </>
      )}
    </SparkPageShell>
  );
}

export default SparkForecastReportPage;
