// DealsForecastCard — the forecast at the top of CRM & Marketing > Sales >
// Deals (SCOPE_SALES_LEADS_MENU_BUILD_2026-11-02, piece 2; SPARK Sales
// Essentials). Four numbers and one chart, high level, for the pipeline picked
// on the board:
//   Open value             every open deal's value
//   Expected this month    value times win chance, closing this month
//   Expected next 90 days  the same, closing between today and 90 days out
//   Win rate               won out of everything closed
// and won and expected value by close month. Full report opens the version you
// can slice (SparkForecastReportPage). Two forecast calls, both through
// lib/salesApi.ts: the pipeline's, and the pipeline's next 90 days.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { getForecast } from "../../../lib/salesApi";
import { chartMonths, expectedThisMonth, FORECAST_WORDS as W, next90, rateWords, type SalesForecast } from "../../../lib/salesForecast";
import { money, openDealsLine } from "../../../lib/salesBoard";
import type { SalesDeal } from "../../../lib/salesBoard";
import { ForecastChart } from "./ForecastChart";

export const FORECAST_REPORT_ROUTE = "/app/services/spark_sales_forecast";

/** The report's address, opened on this pipeline. */
export function reportRoute(pipelineId: number | null): string {
  return pipelineId ? `${FORECAST_REPORT_ROUTE}?pipeline_id=${pipelineId}` : FORECAST_REPORT_ROUTE;
}

export function DealsForecastCard({ get, pipelineId, refreshKey, deals }: {
  get: <T>(path: string) => Promise<T>; pipelineId: number | null; refreshKey: number; deals?: SalesDeal[];
}) {
  const [all, setAll] = useState<SalesForecast | null>(null);
  const [soon, setSoon] = useState<SalesForecast | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!pipelineId) return;
    let live = true;
    setFailed(false);
    Promise.all([getForecast(get, { pipeline_id: pipelineId }), getForecast(get, { pipeline_id: pipelineId, ...next90() })])
      .then(([a, b]) => { if (live) { setAll(a); setSoon(b); } })
      .catch(() => { if (live) { setAll(null); setSoon(null); setFailed(true); } });
    return () => { live = false; };
  }, [get, pipelineId, refreshKey]);

  const cards = [
    { key: "open", label: W.openValue, value: all ? money(all.totals.open_value) : "-" },
    { key: "month", label: W.thisMonth, value: all ? money(expectedThisMonth(all)) : "-" },
    { key: "next90", label: W.next90, value: soon ? money(soon.totals.expected) : "-" },
    { key: "win", label: W.winRate, value: all ? rateWords(all.totals.win_rate) : "-" },
  ];

  return (
    <div className="spark-mini-card mb-3" data-forecast data-tour="deals-numbers">
      <div className="spark-mini-card-header">
        <span className="spark-mini-card-title">{W.title}</span>
        <Link to={reportRoute(pipelineId)} className="spark-btn spark-btn-secondary" data-forecast-full-report>
          {W.fullReport} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4" data-forecast-cards>
        {cards.map((c) => (
          <div key={c.key} className="rounded-md border border-slate-200 bg-white px-3 py-2" data-forecast-card={c.key}>
            <div className="text-[11px] text-slate-500">{c.label}</div>
            <div className="text-lg font-semibold text-slate-900">{c.value}</div>
          </div>
        ))}
      </div>
      {deals && <p className="mt-2 text-xs text-slate-600" data-forecast-open-line>{openDealsLine(deals)}</p>}
      <div className="mt-3">
        {failed ? <p className="text-xs text-slate-500">The forecast could not be read just now. Reload the page in a minute.</p> : <ForecastChart months={chartMonths(all)} />}
      </div>
    </div>
  );
}

export default DealsForecastCard;
