// ForecastReasonsPanel — SPARK Sales Authority on the Deals page: why deals are
// won and lost (counts and value), the average days in each stage, and where
// open deals stall. LUMEN GET /api/v1/deals/forecast/reasons
// (spark_sales_forecast_reasons). Below Authority it is one line naming the plan.
import { useEffect, useState } from "react";
import {
  AUTHORITY_WORDS, daysWords, reasonLineWords, stallHeadline, type FeatureState, type ForecastReasons,
} from "../../../lib/salesAuthority";

interface Api { get: <T>(path: string) => Promise<T> }

export function ForecastReasonsPanel({ api, pipelineId, state, lockWords, money, refreshKey, onOpenDeal }: {
  api: Api;
  pipelineId: number | null;
  state: FeatureState;
  lockWords: string;
  money: (v: number) => string;
  refreshKey: number;
  onOpenDeal?: (dealId: number) => void;
}) {
  const [data, setData] = useState<ForecastReasons | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const get = api.get; // the hook's function is stable; the {get} object around it is new each render

  useEffect(() => {
    if (state !== "on" || !pipelineId) { setData(null); return; }
    let live = true;
    get<{ data: ForecastReasons }>(`/api/v1/deals/forecast/reasons?pipeline_id=${pipelineId}`)
      .then((r) => { if (live) { setData(r.data); setErr(null); } })
      .catch(() => { if (live) setErr(AUTHORITY_WORDS.unchecked); });
    return () => { live = false; };
  }, [get, pipelineId, state, refreshKey]);

  if (state !== "on") {
    return (
      <div className="spark-mini-card mb-3" data-forecast-reasons="locked">
        <div className="spark-mini-card-header"><span className="spark-mini-card-title">{AUTHORITY_WORDS.forecastTitle}</span></div>
        <p className="text-xs text-slate-500">Win and loss reasons, time in each stage and stalled deals. {lockWords}</p>
      </div>
    );
  }

  return (
    <div className="spark-mini-card mb-3" data-forecast-reasons="on">
      <div className="spark-mini-card-header">
        <span className="spark-mini-card-title">{AUTHORITY_WORDS.forecastTitle}</span>
        {data && <span className="text-xs text-slate-600" data-stall-headline>{stallHeadline(data)}</span>}
      </div>
      {err && <p className="text-xs text-rose-700">{err}</p>}
      {data && (
        <div className="grid gap-3 md:grid-cols-3 text-xs">
          <div data-loss-reasons>
            <div className="mb-1 font-semibold text-rose-700">Lost: {data.lost.deals} · {money(data.lost.value)}</div>
            {data.lost.reasons.length === 0 ? <div className="text-slate-500">{AUTHORITY_WORDS.forecastEmpty}</div> : (
              <ul className="space-y-0.5">
                {data.lost.reasons.map((r) => (
                  <li key={r.reason} className="flex justify-between gap-2" data-loss-reason={r.reason} title={r.examples?.length ? r.examples.join("; ") : undefined}>
                    <span className="text-slate-700">{r.reason}</span><span className="text-slate-500">{reasonLineWords(r, money)}</span>
                  </li>
                ))}
              </ul>
            )}
            {data.lost.without_reason > 0 && <div className="mt-1 text-slate-400">{data.lost.without_reason} lost before reasons were asked</div>}
          </div>
          <div data-win-reasons>
            <div className="mb-1 font-semibold text-emerald-700">Won: {data.won.deals} · {money(data.won.value)}</div>
            {data.won.reasons.length === 0 ? <div className="text-slate-500">No win reasons yet.</div> : (
              <ul className="space-y-0.5">
                {data.won.reasons.map((r) => (
                  <li key={r.reason} className="flex justify-between gap-2" data-win-reason={r.reason}>
                    <span className="text-slate-700">{r.reason}</span><span className="text-slate-500">{reasonLineWords(r, money)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div data-stage-times>
            <div className="mb-1 font-semibold text-slate-700">Days in each stage</div>
            <ul className="space-y-0.5">
              {data.stages.map((s) => (
                <li key={s.stage_id} className="flex justify-between gap-2" data-stage-time={s.name}>
                  <span className="text-slate-700">{s.name}</span>
                  <span className={s.stalled ? "text-amber-700" : "text-slate-500"}>
                    usually {daysWords(s.avg_days)} · {s.open_now} open{s.stalled ? ` · ${s.stalled} stalled` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          {data.stalled.length > 0 && (
            <div className="md:col-span-3" data-stalled-deals>
              <div className="mb-1 font-semibold text-amber-800">Stalled</div>
              <ul className="space-y-0.5">
                {data.stalled.slice(0, 8).map((s) => (
                  <li key={s.deal_id} className="flex justify-between gap-2" data-stalled-deal={s.deal_id}>
                    <button type="button" className="text-left text-slate-800 hover:underline" onClick={() => onOpenDeal?.(s.deal_id)}>{s.title}</button>
                    <span className="text-slate-500">{s.stage}: {daysWords(s.days)} (usually {daysWords(s.usual_days)}){s.owner ? ` · ${s.owner}` : ""} · {money(s.value)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-[11px] text-slate-400">{data.stall_rule}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ForecastReasonsPanel;
