// HandoffBatchCards - the AI hand-off batches still waiting, one card per batch (16 Nov 2026, approved
// walks/MOCKUP_AI_HANDOFF_BATCHES_2026-11-16.html section 2), for the Needs you lists outside Ask IDA
// (Automations & Integrations > Workflows > Needs you). Ask IDA's own Needs you draws the same batches (lib/idaNeedsYou.ts batchItems).
//
//   the card   the batch's title and origin chip ("From ChatGPT"), when and who connected the app, where the drafts
//              landed (each a link to its filtered list), the plan line, the brand counts, Open the drafts, Not now
// No approve-all on the card: the drafts are approved in Social Hub > Drafts, one or a few at a time.
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { brandCounts, cardWhen, type Batch } from "../../lib/handoffBatches";
import { useHandoffDrafts } from "../../hooks/useHandoffDrafts";
import { IDA_ACCENT } from "../ida/IdaParts";
import { textOnColor } from "../../config/productTheme";
import { BAND_TONE } from "./HandoffDraftsList";

const PLAIN = "inline-flex items-center rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50";

export function HandoffBatchCards({ onCount }: { onCount?: (n: number) => void }) {
  const api = useHandoffDrafts();
  const [batches, setBatches] = useState<Batch[]>([]);
  const [said, setSaid] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const load = useCallback(async () => {
    if (!api.ready) return;
    try { const b = await api.batches(true); setBatches(b); onCount?.(b.length); } catch { setBatches([]); onCount?.(0); }
  }, [api]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void load(); }, [load]);
  if (!batches.length) return null;
  const notNow = async (b: Batch) => {
    setBusy(b.batchId);
    try { const w = await api.notNow(b.batchId); setSaid((s) => ({ ...s, [b.batchId]: w })); await load(); }
    catch (err) { setSaid((s) => ({ ...s, [b.batchId]: apiErrorMessage(err) || "That did not go through. Nothing was changed." })); }
    finally { setBusy(null); }
  };
  return (
    <div className="space-y-2" data-handoff-batch-cards>
      {batches.map((b) => (
        <div key={b.batchId} className="flex flex-col gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-800" style={{ borderLeft: `4px solid ${IDA_ACCENT}` }} data-handoff-batch-card={b.batchId}>
          <div className="flex flex-wrap items-center gap-2">
            <b className="text-slate-900">{b.title}</b>
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${b.referenceOnly ? "bg-slate-100 text-slate-700" : "bg-violet-50 text-violet-800"}`} data-origin-chip>{b.chip}</span>
          </div>
          <span className="text-[11px] text-slate-500">{cardWhen(b)}</span>
          <ul className="space-y-0.5 text-[12px]">{b.homes.map((h) => <li key={h.home}><Link to={h.href} className="underline">{h.words}</Link></li>)}</ul>
          {b.planLine && <span className="text-[12px] text-slate-700">{b.planLine}</span>}
          {b.notLoaded.length > 0 && <span className="text-[11px] text-slate-500">Not loaded: {b.notLoaded.join(", ")}</span>}
          {brandCounts(b.brand).length > 0 && (
            <div className="flex flex-wrap gap-1">{brandCounts(b.brand).map((c) => <span key={c.band} className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${BAND_TONE[c.band]}`}>{c.words}</span>)}</div>
          )}
          <div className="flex flex-wrap gap-1.5">
            <Link to={b.href} className="inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold" style={{ background: IDA_ACCENT, color: textOnColor(IDA_ACCENT) }} data-handoff-card-open>Open the drafts</Link>
            <button type="button" disabled={busy === b.batchId} onClick={() => void notNow(b)} className={PLAIN} data-handoff-card-not-now>Not now</button>
          </div>
          {said[b.batchId] && <p className="text-[11px] font-semibold text-slate-700" role="status">{said[b.batchId]}</p>}
        </div>
      ))}
      <p className="text-[11px] text-slate-500">One card per batch. It leaves Needs you when every draft in it is approved, skipped or deleted.</p>
    </div>
  );
}

export default HandoffBatchCards;
