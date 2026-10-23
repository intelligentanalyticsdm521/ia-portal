// LeadQualityTrend — Lead quality over time (Brandon, 21 Oct 2026: "we're at
// 18% cold leads and I'd like to keep that at like a 5-10%"). This business's
// own runs, oldest to newest: the share of each run's leads that were cold,
// against the 5-10% target. Self-fetching from LUMEN GET /leadgen/quality-history;
// renders nothing until there is a finished run to show.
import { useEffect, useState } from "react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { type QualityHistory, trendWords, barHeight } from "../../lib/leadgenQuality";
import { runLabelOr } from "../../lib/leadgenRunLabel";

export function LeadQualityTrend() {
  const { get, ready } = useSparkApi();
  const [data, setData] = useState<QualityHistory | null>(null);
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    get<{ data: QualityHistory }>("/api/v1/leadgen/quality-history")
      .then((r) => { if (!cancelled) setData(r?.data ?? null); })
      .catch(() => { /* quiet: this card never blocks the page */ });
    return () => { cancelled = true; };
  }, [get, ready]);
  const runs = (data?.runs || []).filter((r) => r.cold_share != null);
  if (!runs.length) return null;
  const words = trendWords(data);
  return (
    <div className="rounded-xl bg-white border border-slate-200 px-4 py-3" data-testid="lead-quality-trend">
      <div className="flex items-baseline justify-between gap-3">
        <div className="text-sm font-semibold text-slate-900">Lead quality over time</div>
        <div className="text-[11px] text-slate-500">Cold leads per run · target 5-10%</div>
      </div>
      <div className="mt-2 flex items-end gap-1.5 h-16" aria-label={words}>
        {runs.map((r) => (
          <div key={r.job_id} className="flex flex-col items-center justify-end h-full" title={`${runLabelOr(r.tenant_run_no, "A run")}: ${Math.round((r.cold_share || 0) * 100)}% cold (${r.cold} of ${r.delivered})`}>
            <div
              className={`w-4 rounded-t ${r.band === "on_target" ? "bg-emerald-500" : "bg-amber-500"}`}
              style={{ height: `${barHeight(r.cold_share)}%` }}
            />
          </div>
        ))}
      </div>
      <div className="text-[12px] text-slate-700 mt-2">{words}</div>
    </div>
  );
}
