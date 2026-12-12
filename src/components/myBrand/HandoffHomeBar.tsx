// HandoffHomeBar - a hand-off batch's drafts in their OTHER homes (16 Nov 2026, approved
// walks/MOCKUP_AI_HANDOFF_BATCHES_2026-11-16.html: "1 blog post in Website Studio > Posts", "1 email in SPARK >
// Campaigns"). The Needs you card's line opens Website Studio > Posts ?batch=<id> or SPARK > Campaigns ?batch=<id>;
// this bar, above that page's own list, is the batch filter: the batch's drafts that landed here, each with its
// origin chip ("From ChatGPT"), IDA's brand check and Open (the page's own editor). The list below is unchanged.
// Nothing here approves, posts or sends.
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { HANDOFF_ROUTE, batchHref, brandChip, type Batch, type DraftRow, type Home } from "../../lib/handoffBatches";
import { useHandoffDrafts } from "../../hooks/useHandoffDrafts";
import { BAND_TONE } from "./HandoffDraftsList";

const GUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The batch's drafts that landed in this home, still waiting. PURE. */
export function rowsForHome(rows: readonly DraftRow[], home: Home): DraftRow[] {
  return rows.filter((r) => r.home === home && (r.state === "waiting" || r.state === "needs_site"));
}

export function HandoffHomeBar({ home, onOpen }: { home: Exclude<Home, "social_post">; onOpen: (refId: string) => void }) {
  const api = useHandoffDrafts();
  const [params, setParams] = useSearchParams();
  const batchId = params.get("batch");
  const [batch, setBatch] = useState<Batch | null>(null);
  const [rows, setRows] = useState<DraftRow[] | null>(null);
  useEffect(() => {
    if (!api.ready || !batchId || !GUID_RE.test(batchId)) return;
    let live = true;
    Promise.all([api.batches(false, batchId), api.items(batchId)])
      .then(([bs, it]) => { if (live) { setBatch(bs[0] || null); setRows(rowsForHome(it.rows, home)); } })
      .catch(() => { if (live) setRows([]); });
    return () => { live = false; };
  }, [api, batchId, home]);
  if (!batchId || !GUID_RE.test(batchId) || rows == null) return null;
  const clear = () => { const p = new URLSearchParams(params); p.delete("batch"); setParams(p, { replace: true }); };
  const where = home === "blog_post" ? "Website Studio > Posts" : "SPARK > Campaigns";
  return (
    <div className="mb-3 rounded-xl border border-violet-200 bg-violet-50/40 p-3 text-[13px] text-slate-800" data-handoff-home-bar={home}>
      <div className="flex flex-wrap items-center gap-2">
        <b className="text-slate-900">{batch?.title || "Drafts from your AI app"}</b>
        {batch && <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${batch.referenceOnly ? "bg-slate-100 text-slate-700" : "bg-violet-50 text-violet-800"}`} data-origin-chip>{batch.chip}</span>}
        <span className="flex-1" />
        <Link to={batchHref(batchId)} className="text-[12px] font-semibold underline">The whole batch in Social Hub</Link>
        <button type="button" onClick={clear} className="text-[12px] font-semibold underline" data-handoff-home-clear>Show every {home === "blog_post" ? "post" : "campaign"}</button>
      </div>
      {rows.length === 0 && <p className="mt-1 text-[12px] text-slate-600">None of this batch's drafts are waiting in {where} now.</p>}
      {rows.map((r) => (
        <div key={r.itemId || r.refId || r.preview} className="mt-2 flex flex-wrap items-center gap-2 border-t border-violet-100 pt-2" data-handoff-home-row={r.refId || ""}>
          <span className="min-w-0 flex-1 truncate">{home === "blog_post" ? "Blog post" : "Email"}: {r.title || r.preview}</span>
          <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-800" data-origin-chip>{r.chip.split(" · ")[0]}</span>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${BAND_TONE[r.band]}`}>{brandChip(r.score, r.band)}</span>
          {r.state === "needs_site"
            ? <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">Which website?</span>
            : r.refId && <button type="button" onClick={() => onOpen(r.refId!)} className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50" data-handoff-home-open>Open</button>}
        </div>
      ))}
      <p className="mt-2 text-[11px] text-slate-500">Drafts only: nothing is published or sent until you do it here. Approve or skip them with the rest of the batch in <Link to={batchId ? batchHref(batchId) : HANDOFF_ROUTE} className="underline">Social Hub &gt; Drafts</Link>.</p>
    </div>
  );
}

export default HandoffHomeBar;
