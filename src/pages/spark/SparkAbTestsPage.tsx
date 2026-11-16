// SparkAbTestsPage — A/B test campaigns
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useSparkApi } from "../../hooks/useSparkApi";
import { loadAllCampaigns } from "../../lib/campaignListRow";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
import { Plus, Trophy, Beaker, Sparkles } from "lucide-react";
import {
  AB_AUTO_FINISH_OFF, abCanSendAgain, abFinishStatus, abSplitChoices, abSplitLabel,
  type AbAutoFinishConfig,
} from "../../lib/abAutoFinish";

interface ABTest {
  id: number;
  name: string;
  variant_a_campaign_id: number;
  variant_b_campaign_id: number;
  split_pct: number;
  winner_metric: string;
  status: "draft" | "running" | "completed";
  winner_variant: "A" | "B" | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  /** Finish by itself (migration 319; absent while the server's switch is off). */
  auto_finish?: boolean | number | null;
  decision_hours?: number | null;
  finish_state?: string | null;
  finish_note?: string | null;
  auto_picked?: boolean | number | null;
}

interface Campaign { id: number; name: string; status: string; }

/**
 * split_pct is the TEST GROUP's share of the list (LUMEN abTestPct, 5-100),
 * not an A-versus-B ratio. The page offers the composer's two choices only;
 * the old free 10-90 slider made tests the clamp no longer matched.
 */
type AbSplit = number;
function splitLabel(pct: number, finishesItself = false): string {
  if (finishesItself) return abSplitLabel(pct);
  if (Number(pct) >= 100) return "Everyone, half and half";
  return `Test group of ${pct}%, then the winner goes to the rest`;
}

interface VariantResults {
  campaign_id: number;
  delivered: number;
  opened: number;
  clicked: number;
  open_rate: number;
  click_rate: number;
}

export function SparkAbTestsPage() {
  const { get, post, ready } = useSparkApi();
  const [tests, setTests] = useState<ABTest[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selected, setSelected] = useState<ABTest | null>(null);
  const [results, setResults] = useState<{ A?: VariantResults; B?: VariantResults } | null>(null);
  const [creating, setCreating] = useState(false);
  const [aiMode, setAiMode] = useState(false);
  const [aiSource, setAiSource] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [form, setForm] = useState<{ name: string; a: string; b: string; split: AbSplit; metric: string }>({ name: "", a: "", b: "", split: 100, metric: "click_rate" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  // Do tests finish by themselves on this server (the switch)? Off = this page reads as before.
  const [cfg, setCfg] = useState<AbAutoFinishConfig>(AB_AUTO_FINISH_OFF);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    if (!ready) return;
    get<{ data: AbAutoFinishConfig }>("/api/v1/ab-tests/auto-finish")
      .then((r) => {
        const c = r?.data;
        if (!c?.enabled) return;
        setCfg(c);
        setForm((f) => ({ ...f, metric: c.default_metric, split: 20 }));
      })
      .catch(() => { /* old behavior */ });
  }, [ready, get]);

  const fetchTests = useCallback(async () => {
    if (!ready) return;
    setLoading(true);
    setError(null);
    try {
      const [t, c] = await Promise.all([
        get<{ data: ABTest[] }>("/api/v1/ab-tests"),
        // Every page, not LUMEN's first 25 (13 Nov 2026).
        loadAllCampaigns<Campaign>(get),
      ]);
      setTests(t?.data || []);
      setCampaigns(c || []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [get, ready]);

  useEffect(() => { fetchTests(); }, [fetchTests]);

  // The campaigns list's "Results" link lands here with ?test=<id>: open that
  // test's results straight away (13 Oct: the test now lives in the campaign).
  const [searchParams] = useSearchParams();
  const openedFromLink = useRef(false);
  useEffect(() => {
    if (openedFromLink.current || !tests.length) return;
    const wanted = Number(searchParams.get("test"));
    const t = wanted ? tests.find((x) => x.id === wanted) : undefined;
    if (t) { openedFromLink.current = true; viewResults(t); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tests, searchParams]);

  async function viewResults(t: ABTest) {
    setSelected(t);
    setResults(null);
    try {
      const r = await get<{ data: { variants: { A?: VariantResults; B?: VariantResults } } }>(`/api/v1/ab-tests/${t.id}/results`);
      setResults(r?.data?.variants || {});
    } catch { setResults({}); }
  }

  async function createWithAI() {
    if (!aiSource) return;
    setAiBusy(true);
    try {
      const r = await post<{ data: { ab_test: ABTest; variants: { id: number; subject: string }[] } }>("/api/v1/ai-autopilot/subject-ab", {
        campaign_id: Number(aiSource),
        winner_metric: form.metric || "click_rate",
      });
      const v = r?.data?.variants || [];
      const subjects = v.map(x => `"${x.subject}"`).join(" vs ");
      alert(`AI autopilot created the A/B test with subjects: ${subjects}.`);
      setAiMode(false);
      setAiSource("");
      await fetchTests();
    } catch (err) {
      const m = (err as Error).message;
      if (m.includes("ai_writer_not_configured") || m.includes("503")) alert("The AI writer isn't switched on yet. Please try again later.");
      else alert(`Failed: ${m}`);
    } finally { setAiBusy(false); }
  }

  async function createTest() {
    if (!form.name || !form.a || !form.b) return;
    try {
      await post("/api/v1/ab-tests", {
        name: form.name,
        variant_a_campaign_id: Number(form.a),
        variant_b_campaign_id: Number(form.b),
        split_pct: form.split,
        winner_metric: form.metric,
        ...(cfg.enabled ? { auto_finish: form.split < 100, decision_hours: cfg.decision_hours } : {}),
      });
      setCreating(false);
      setForm({ name: "", a: "", b: "", split: cfg.enabled ? 20 : 100, metric: cfg.enabled ? cfg.default_metric : "click_rate" });
      await fetchTests();
    } catch (err) { alert(`Failed: ${(err as Error).message}`); }
  }

  async function sendWinnerAgain(t: ABTest) {
    setRetrying(true);
    try {
      await post(`/api/v1/ab-tests/${t.id}/send-winner-again`, {});
      await fetchTests();
      const r = await get<{ data: ABTest[] }>("/api/v1/ab-tests");
      const fresh = (r?.data || []).find((x) => x.id === t.id);
      if (fresh) setSelected(fresh);
    } catch (err) { setError(err); }
    finally { setRetrying(false); }
  }

  async function declareWinner(testId: number, winner: "A" | "B") {
    if (!confirm(`Declare variant ${winner} the winner?`)) return;
    try {
      await post(`/api/v1/ab-tests/${testId}/declare-winner`, { winner });
      await fetchTests();
      if (selected?.id === testId) await viewResults({ ...selected, status: "completed", winner_variant: winner });
    } catch (err) { alert(`Failed: ${(err as Error).message}`); }
  }

  return (
    <SparkPageShell
      title="A/B Test Results"
      subtitle={`${tests.length} test${tests.length === 1 ? "" : "s"}`}
      help="Pit two campaign variants against each other on the same audience. Pick the winning metric (click rate is the default, because Apple Mail inflates open counts; open rate, conversion) and declare a winner once enough data has come in."
      actions={
        <div className="flex items-center gap-2">
          <button onClick={() => setAiMode(true)}
            className="text-sm px-3 py-1.5 rounded border border-purple-300 text-purple-700 hover:bg-purple-50 flex items-center gap-1">
            <Sparkles className="h-4 w-4" /> AI autopilot
          </button>
          <button onClick={() => setCreating(true)}
            className="text-sm px-3 py-1.5 rounded bg-[#EF6C33] hover:bg-[#d75a25] text-white flex items-center gap-1">
            <Plus className="h-4 w-4" /> New A/B test
          </button>
        </div>
      }
      loading={loading}
      error={error}
    >
      <div className="overflow-x-auto">
        <table className="spark-table">
          <thead><tr><th>Name</th><th>Variants</th><th>Split</th><th>Winning metric</th><th>Status</th><th>Winner</th><th></th></tr></thead>
          <tbody>
            {tests.length === 0 && <tr><td colSpan={7} className="text-center text-sm text-slate-500 py-8">No tests yet. Create one to compare two campaigns head-to-head.</td></tr>}
            {tests.map(t => (
              <tr key={t.id} className="cursor-pointer hover:bg-slate-50" onClick={() => viewResults(t)}>
                <td className="font-medium">{t.name}</td>
                <td className="text-xs text-slate-600">#{t.variant_a_campaign_id} vs #{t.variant_b_campaign_id}</td>
                <td className="text-xs">{splitLabel(t.split_pct, cfg.enabled)}</td>
                <td className="text-xs uppercase">{t.winner_metric.replace("_", " ")}</td>
                <td><span className={`px-2 py-0.5 rounded text-[11px] border ${t.status === "completed" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : t.status === "running" ? "bg-amber-50 text-amber-700 border-amber-200" : "bg-slate-100 text-slate-600 border-slate-200"}`}>{t.status}</span></td>
                <td>{t.winner_variant ? <span className="font-bold text-[#EF6C33]">{t.winner_variant}</span> : <span className="text-slate-400">—</span>}</td>
                <td className="text-xs text-slate-500">{new Date(t.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* AI autopilot modal */}
      {aiMode && (
        <div className="fixed inset-0 bg-slate-900/30 z-50 flex items-center justify-center p-4" onClick={() => setAiMode(false)}>
          <div className="bg-white rounded-xl w-full max-w-md p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-purple-600" />
              <div className="text-base font-semibold">AI subject-line A/B autopilot</div>
            </div>
            <p className="text-xs text-slate-600">
              Pick a source campaign and AI will generate 2 subject variants, clone the campaign with each subject, and create a running A/B test. You can then auto-declare a winner once enough deliveries accumulate.
            </p>
            <div>
              <label className="text-[10px] uppercase text-slate-500 font-semibold">Source campaign</label>
              <select value={aiSource} onChange={(e) => setAiSource(e.target.value)} className="w-full text-sm border border-slate-300 rounded p-1.5">
                <option value="">Pick a campaign…</option>
                {campaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] uppercase text-slate-500 font-semibold">Winner metric</label>
              <select value={form.metric} onChange={(e) => setForm({ ...form, metric: e.target.value })} className="w-full text-sm border border-slate-300 rounded p-1.5">
                <option value="click_rate">Click rate (recommended)</option>
                <option value="open_rate">Open rate (Apple Mail inflates opens)</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setAiMode(false)} className="text-sm px-3 py-1.5 rounded border border-slate-200">Cancel</button>
              <button disabled={!aiSource || aiBusy} onClick={createWithAI}
                className="text-sm px-3 py-1.5 rounded bg-purple-600 text-white disabled:opacity-50 flex items-center gap-1">
                <Sparkles className="h-3 w-3" /> {aiBusy ? "Generating…" : "Generate & launch"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create modal */}
      {creating && (
        <div className="fixed inset-0 bg-slate-900/30 z-50 flex items-center justify-center p-4" onClick={() => setCreating(false)}>
          <div className="bg-white rounded-xl w-full max-w-md p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="text-base font-semibold">New A/B test</div>
            <input placeholder="Test name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full text-sm border border-slate-300 rounded p-2" />
            <div className="grid grid-cols-2 gap-2">
              <select value={form.a} onChange={(e) => setForm({ ...form, a: e.target.value })} className="text-sm border border-slate-300 rounded p-2">
                <option value="">Variant A...</option>
                {campaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select value={form.b} onChange={(e) => setForm({ ...form, b: e.target.value })} className="text-sm border border-slate-300 rounded p-2">
                <option value="">Variant B...</option>
                {campaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-600">Who gets the test</label>
              <select value={form.split} onChange={(e) => setForm({ ...form, split: Number(e.target.value) })} className="w-full text-sm border border-slate-300 rounded p-2">
                {abSplitChoices(cfg.enabled, form.split).map((n) => (
                  <option key={n} value={n}>{cfg.enabled ? abSplitLabel(n) : n >= 100 ? "Everyone, half and half" : `A test group of ${n}%, then the winner goes to the rest`}</option>
                ))}
              </select>
              {cfg.enabled && form.split < 100 && (
                <p className="mt-1 text-[11px] text-slate-500">After {cfg.decision_hours} hours the winner is picked and sent to everyone else. You'll get a note when it is sent, with the numbers.</p>
              )}
            </div>
            <select value={form.metric} onChange={(e) => setForm({ ...form, metric: e.target.value })} className="w-full text-sm border border-slate-300 rounded p-2">
              <option value="click_rate">Click rate (recommended)</option>
              <option value="open_rate">Open rate (Apple Mail inflates opens)</option>
              <option value="conversion">Conversion</option>
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setCreating(false)} className="text-sm px-3 py-1.5 rounded border border-slate-200">Cancel</button>
              <button onClick={createTest} className="text-sm px-3 py-1.5 rounded bg-[#EF6C33] text-white">Create</button>
            </div>
          </div>
        </div>
      )}

      {/* Results panel */}
      {selected && (
        <div className="fixed inset-0 bg-slate-900/30 z-50 flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className="bg-white rounded-xl w-full max-w-2xl p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-baseline justify-between mb-4">
              <div>
                <div className="text-xs uppercase text-slate-500 font-bold">A/B test</div>
                <div className="text-lg font-semibold">{selected.name}</div>
              </div>
              <button onClick={() => setSelected(null)} className="text-xs text-slate-500 hover:text-slate-700">Close</button>
            </div>
            {cfg.enabled && (
              <p className="mb-3 text-sm text-slate-700" data-tour="ab-finish-note">
                {abFinishStatus(selected)}
                {selected.auto_picked ? " (picked by itself)" : ""}
              </p>
            )}
            {cfg.enabled && abCanSendAgain(selected) && (
              <div className="mb-3">
                <button disabled={retrying} onClick={() => sendWinnerAgain(selected)}
                  className="text-sm px-3 py-1.5 rounded border border-[#EF6C33] text-[#EF6C33] disabled:opacity-50">
                  {retrying ? "Sending..." : "Try sending to the rest again"}
                </button>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 mb-4">
              {(["A", "B"] as const).map(v => {
                const r = results?.[v];
                const isWinner = selected.winner_variant === v;
                return (
                  <div key={v} className={`border-2 rounded-lg p-4 ${isWinner ? "border-[#EF6C33] bg-[#FFF6F0]" : "border-slate-200"}`}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="text-2xl font-bold">{v}</div>
                      {isWinner && <Trophy className="h-5 w-5 text-[#EF6C33]" />}
                    </div>
                    <div className="text-xs text-slate-500 mb-3">Campaign #{v === "A" ? selected.variant_a_campaign_id : selected.variant_b_campaign_id}</div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <Metric label="Delivered" value={r?.delivered || 0} />
                      <Metric label="Opened"    value={r?.opened || 0} />
                      <Metric label="Open %"    value={`${r?.open_rate ?? 0}%`} />
                      <Metric label="Click %"   value={`${r?.click_rate ?? 0}%`} />
                    </div>
                  </div>
                );
              })}
            </div>
            {selected.status !== "completed" && results?.A && results?.B && (
              <div className="border-t border-slate-200 pt-3 flex justify-end gap-2">
                <button onClick={() => declareWinner(selected.id, "A")}
                  className="text-sm px-3 py-1.5 rounded border border-[#EF6C33] text-[#EF6C33]">Declare A winner</button>
                <button onClick={() => declareWinner(selected.id, "B")}
                  className="text-sm px-3 py-1.5 rounded border border-[#EF6C33] text-[#EF6C33]">Declare B winner</button>
              </div>
            )}
          </div>
        </div>
      )}
    </SparkPageShell>
  );
}

function Metric({ label, value }: { label: string; value: number | string }) {
  return (
    <div>
      <div className="text-[10px] uppercase text-slate-500 font-semibold">{label}</div>
      <div className="text-base font-bold text-slate-900">{value}</div>
    </div>
  );
}

export default SparkAbTestsPage;
