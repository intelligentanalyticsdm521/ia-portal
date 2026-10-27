// CompanyLifecycleCard — a company's Lifecycle status (27 Oct 2026).
//
// Brandon: "how do I set the lifecycle status for a company/contact. I would
// think if I set it for a company then everyone in that contact is also set."
// Set here, it moves every person linked to the company (LUMEN
// POST /customers/company/:id/lifecycle-stage, through the same writer the
// contact's own Lifecycle dropdown uses, one history row per person). Each
// person can still be moved on their own record afterwards.
import { useEffect, useState } from "react";
import { Activity as ActivityIcon } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { stageLabel, presetLabel } from "../../lib/lifecycleStages";
import { companyStageResultText } from "../../lib/contactCompany";

export function CompanyLifecycleCard({ accountId, stage, onChanged }: {
  accountId: number;
  /** lumen.account.lifecycle_stage: the status the company was last given. */
  stage: string | null | undefined;
  onChanged?: () => void;
}) {
  const { get, post, ready } = useSparkApi();
  const [preset, setPreset] = useState<{ preset: string; stages: string[] } | null>(null);
  const [picked, setPicked] = useState<string>(stage || "");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => { setPicked(stage || ""); setNote(null); setErr(null); }, [stage, accountId]);
  useEffect(() => {
    if (!ready) return;
    let live = true;
    get<{ data: { preset: string; stages: string[] } }>("/api/v1/lifecycle/preset")
      .then((r) => { if (live) setPreset(r.data); })
      .catch(() => { if (live) setPreset(null); });
    return () => { live = false; };
  }, [get, ready]);

  async function apply() {
    if (!picked) return;
    setBusy(true); setErr(null); setNote(null);
    try {
      const r = await post<{ data: { people: Array<{ changed?: boolean }>; failed: unknown[] } }>(
        `/api/v1/customers/company/${accountId}/lifecycle-stage`, { stage: picked });
      setNote(companyStageResultText(r.data || { people: [], failed: [] }, stageLabel(picked)));
      onChanged?.();
    } catch (e) {
      setErr((e as Error).message || "The status was not set.");
    } finally { setBusy(false); }
  }

  if (!preset) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-center gap-1 text-[13px] font-semibold text-slate-900">
        <ActivityIcon className="h-3.5 w-3.5" /> Lifecycle status
      </div>
      <div className="text-[11px] text-slate-500">
        Setting it here sets it for everyone at this company. You can still change one person on their own record.
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <select
          data-testid="company-lifecycle-select"
          value={picked}
          onChange={(e) => setPicked(e.target.value)}
          disabled={busy}
          className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
        >
          {!picked && <option value="">Not set</option>}
          {preset.stages.map((s) => <option key={s} value={s}>{stageLabel(s)}</option>)}
          {picked && !preset.stages.includes(picked) && <option value={picked}>{stageLabel(picked)}</option>}
        </select>
        <button
          type="button"
          data-testid="company-lifecycle-apply"
          onClick={apply}
          disabled={busy || !picked || picked === (stage || "")}
          className="rounded bg-[#EF6C33] px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-40"
        >
          {busy ? "Setting…" : "Set for everyone here"}
        </button>
        <span className="text-[10px] uppercase tracking-wider text-slate-400">{presetLabel(preset.preset)}</span>
      </div>
      {note && <div className="mt-2 text-[11px] text-emerald-700">{note}</div>}
      {err && <div className="mt-2 text-[11px] text-rose-700">{err}</div>}
    </div>
  );
}

export default CompanyLifecycleCard;
