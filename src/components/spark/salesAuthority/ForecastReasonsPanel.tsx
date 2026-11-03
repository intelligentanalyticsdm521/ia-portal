// ForecastReasonsView — SPARK Sales Authority: why deals are won and lost
// (counts and value), the usual days in each stage, and where open deals stall
// (spark_sales_forecast_reasons).
//
// Until 2 Nov 2026 this was a panel above the Deals board that fetched LUMEN
// GET /api/v1/deals/forecast/reasons itself. The Sales & Leads menu moved it
// into the full forecast report (SparkForecastReportPage), where it is one
// section of the forecast answer (`reasons`) and follows the report's filters,
// so it only draws what it is handed now. Below Authority the report shows the
// plan card instead (SalesSectionPlanCard).
import {
  AUTHORITY_WORDS, daysWords, reasonLineWords, stallHeadline, type ForecastReasons, type ReasonLine,
} from "../../../lib/salesAuthority";
import { FORECAST_WORDS } from "../../../lib/salesForecast";

function ReasonBars({ lines, money, tone, hook }: { lines: ReasonLine[]; money: (v: number) => string; tone: string; hook: string }) {
  const max = Math.max(1, ...lines.map((l) => l.deals));
  return (
    <ul className="space-y-1">
      {lines.map((r) => (
        <li key={r.reason} className="text-xs" {...{ [hook]: r.reason }} title={r.examples?.length ? r.examples.join("; ") : undefined}>
          <div className="flex justify-between gap-2"><span className="text-slate-700">{r.reason}</span><span className="text-slate-500">{reasonLineWords(r, money)}</span></div>
          <div className="mt-0.5 h-1.5 rounded-full bg-slate-100"><div className="h-1.5 rounded-full" style={{ width: `${Math.round((r.deals / max) * 100)}%`, background: tone }} /></div>
        </li>
      ))}
    </ul>
  );
}

export function ForecastReasonsView({ data, money, onOpenDeal, lostColor, wonColor }: {
  data: ForecastReasons;
  money: (v: number) => string;
  onOpenDeal?: (dealId: number) => void;
  lostColor: string;
  wonColor: string;
}) {
  return (
    <div data-forecast-reasons="on">
      <p className="mb-2 text-xs text-slate-600" data-stall-headline>{stallHeadline(data)}</p>
      <div className="grid gap-3 text-xs md:grid-cols-2">
        <div data-loss-reasons>
          <div className="mb-1 font-semibold text-slate-800">Lost: {data.lost.deals} · {money(data.lost.value)}</div>
          {data.lost.reasons.length === 0 ? <div className="text-slate-500">{AUTHORITY_WORDS.forecastEmpty}</div> : <ReasonBars lines={data.lost.reasons} money={money} tone={lostColor} hook="data-loss-reason" />}
          {data.lost.without_reason > 0 && <div className="mt-1 text-slate-400">{data.lost.without_reason} lost before reasons were asked</div>}
        </div>
        <div data-win-reasons>
          <div className="mb-1 font-semibold text-slate-800">Won: {data.won.deals} · {money(data.won.value)}</div>
          {data.won.reasons.length === 0 ? <div className="text-slate-500">No win reasons yet.</div> : <ReasonBars lines={data.won.reasons} money={money} tone={wonColor} hook="data-win-reason" />}
        </div>
      </div>
      {data.stages.length > 0 && (
        <table className="mt-3 w-full text-xs" data-stage-times>
          <thead><tr className="text-left text-slate-500">{FORECAST_WORDS.stageHead.map((h) => <th key={h} className="py-1 pr-3 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {data.stages.map((s) => (
              <tr key={s.stage_id ?? s.name} className="border-t border-slate-100" data-stage-time={s.name}>
                <td className="py-1 pr-3 text-slate-800">{s.name}</td>
                <td className="py-1 pr-3 text-slate-600">{daysWords(s.avg_days)}</td>
                <td className={`py-1 pr-3 ${s.stalled ? "text-amber-700" : "text-slate-600"}`}>{s.stalled || 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {data.stalled.length > 0 && (
        <div className="mt-3 text-xs" data-stalled-deals>
          <div className="mb-1 font-semibold text-amber-800">Stalled</div>
          <ul className="space-y-0.5">
            {data.stalled.slice(0, 12).map((s) => (
              <li key={s.deal_id} className="flex justify-between gap-2" data-stalled-deal={s.deal_id}>
                <button type="button" className="text-left text-slate-800 hover:underline" onClick={() => onOpenDeal?.(s.deal_id)}>{s.title}</button>
                <span className="text-slate-500">{s.stage}: {daysWords(s.days)} (usually {daysWords(s.usual_days)}){s.owner ? ` · ${s.owner}` : ""} · {money(s.value)}</span>
              </li>
            ))}
          </ul>
          {data.stall_rule && <p className="mt-1 text-[11px] text-slate-400">{data.stall_rule}</p>}
        </div>
      )}
    </div>
  );
}

export default ForecastReasonsView;
