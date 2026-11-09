// AccountGrowthPanel — SPARK Sales Growth on the Deals page: Renewal and
// suggested Upsell deals from OLIVER history (spark_sales_account_growth;
// 23 Oct 2026). LUMEN routes/salesGrowth.js /deals/growth answers.
//
// Below Growth: one line saying what it comes with. Without OLIVER: the short
// "needs OLIVER" note. Otherwise: the renewal days setting and "Find them now"
// (the same pass runs on its own every six hours).
import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Sprout, Lock } from "lucide-react";
import { useSalesFeature } from "../../propertyMeasure/useSalesFeature";
import { GROWTH_KEY, GROWTH_WORDS as W } from "../../../lib/salesGrowth";

type Api = {
  get: <T>(p: string) => Promise<T>;
  post: <T>(p: string, b: unknown) => Promise<T>;
  put: <T>(p: string, b: unknown) => Promise<T>;
};
interface GrowthAnswer { settings: { renewal_days_before: number }; oliver: string; needs_oliver: string | null; counts: Array<{ growth_kind: string; status: string; n: number }> }

function errorWords(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  const m = /^[A-Z ]*API (\d{3}): ([\s\S]*)$/.exec(raw);
  if (m) {
    try { const b = JSON.parse(m[2]) as { message?: string; error?: string }; return b.message || b.error || raw; } catch { /* not JSON */ }
  }
  return raw || "That did not work. Try again in a minute.";
}

// onMade gets the plain result: the page shows it, because reloading the board
// remounts this panel (the page shell shows its loading state).
export function AccountGrowthPanel({ api, onMade }: { api: Api; onMade: (message: string) => void }) {
  const { get } = api;
  const feature = useSalesFeature(GROWTH_KEY);
  const [info, setInfo] = useState<GrowthAnswer | null>(null);
  const [days, setDays] = useState<string>("30");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (feature.locked || !feature.ready) return;
    try {
      const r = await get<{ data: GrowthAnswer }>("/api/v1/deals/growth");
      setInfo(r.data);
      setDays(String(r.data.settings.renewal_days_before));
    } catch (err) { setError(errorWords(err)); }
  }, [get, feature.locked, feature.ready]);
  useEffect(() => { void load(); }, [load]);

  if (feature.locked) {
    return (
      <div className="spark-mini-card mb-3 flex items-center gap-2 text-xs text-slate-600" data-growth-panel="locked">
        <Lock className="h-3.5 w-3.5 text-slate-400" />
        <span><span className="font-semibold text-slate-800">{W.growthTitle}</span> from your OLIVER customers. {W.lockedNeeds(feature.needs)}</span>
        <a href="/app/settings/plan-pricing" className="ml-auto font-semibold text-[#EF6C33] hover:underline">{W.seePlans}</a>
      </div>
    );
  }
  if (!info) return error ? <div className="spark-mini-card mb-3 text-xs text-rose-700" data-growth-panel="error">{error}</div> : null;

  async function saveDays() {
    setBusy(true); setError(null); setMessage(null);
    try {
      const r = await api.put<{ data: { renewal_days_before: number } }>("/api/v1/deals/growth/settings", { renewal_days_before: Number(days) });
      setDays(String(r.data.renewal_days_before));
      setMessage(`Saved: Renewal deals ${r.data.renewal_days_before} days ahead.`);
    } catch (err) { setError(errorWords(err)); } finally { setBusy(false); }
  }
  async function findNow() {
    setBusy(true); setError(null); setMessage(null);
    try {
      const r = await api.post<{ data: { renewals: number; upsells: number } }>("/api/v1/deals/growth/run", {});
      const words = W.found(r.data.renewals, r.data.upsells);
      setMessage(words);
      onMade(words);
    } catch (err) { setError(errorWords(err)); } finally { setBusy(false); }
  }

  const open = (k: string) => info.counts.filter((c) => c.growth_kind === k && c.status === "open").reduce((s, c) => s + Number(c.n), 0);
  return (
    <div className="spark-mini-card mb-3" data-growth-panel="open">
      <div className="spark-mini-card-header">
        <span className="spark-mini-card-title"><Sprout className="mr-1 inline h-3.5 w-3.5 text-emerald-600" />{W.growthTitle}</span>
        {info.oliver === "owned" && <span className="text-xs text-slate-500">{open("renewal")} renewal · {open("upsell")} upsell open</span>}
      </div>
      {info.needs_oliver ? (
        <p className="text-xs text-slate-600" data-growth-needs-oliver>{info.needs_oliver}</p>
      ) : (
        <>
          <p className="mb-2 text-xs text-slate-500">{W.growthHelp}</p>
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-xs text-slate-600">
              {W.renewalDays}
              <input type="number" min={1} max={180} value={days} onChange={(e) => setDays(e.target.value)}
                className="ml-2 w-16 rounded border border-slate-200 px-1.5 py-0.5 text-xs" data-growth-days />
            </label>
            <button onClick={() => void saveDays()} disabled={busy} className="spark-btn spark-btn-secondary" data-growth-save-days>{W.saveDays}</button>
            <button onClick={() => void findNow()} disabled={busy} className="spark-btn spark-btn-accent" data-growth-run>
              <RefreshCw className="h-3.5 w-3.5" /> {W.findNow}
            </button>
          </div>
        </>
      )}
      {message && <p className="mt-2 text-xs text-emerald-800" role="status" data-growth-message>{message}</p>}
      {error && <p className="mt-2 text-xs text-rose-700" role="alert" data-growth-error>{error}</p>}
    </div>
  );
}
