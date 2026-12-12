// LooksLikeBusinessPanel — "These look like businesses" (scope section 4, approved
// Question 4, 17 Nov 2026). Reached from OLIVER > Customers > Find duplicates and from
// SPARK > Contacts > Companies.
//
// Some people records are really businesses: the first name is the company name, there
// is no person name at all (Stripe and QuickBooks businesses), the name is a stand-in
// ("Stripe Customer", "New Inquiry", "Customer 1"), or a company is typed with no
// company record. This list shows them with what will happen to each. NOTHING CHANGES
// until the owner ticks rows and presses "Make these businesses"; nothing is ticked for
// them; nothing is deleted; the record keeps its id, so every job, quote, proposal,
// invoice, payment, list, tag and note stays where it is. Each one made can be undone.
//
// Reads and writes LUMEN (GET /customers/looks-like-business is the dry run and writes
// nothing; POST /customers/make-business changes only the ids sent).
import { useCallback, useEffect, useState } from "react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { SIGNAL_WORDS, madeSentence, madeLabels, type LooksLikeRow, type MadeRow } from "../../lib/customers/looksLikeBusiness";

export function LooksLikeBusinessPanel({ oliver, accent, onChanged }: {
  /** true = opened from OLIVER (customers only); false = SPARK (every contact). */
  oliver: boolean;
  accent: string;
  onChanged: () => void;
}) {
  const { get, post, ready } = useSparkApi();
  const [rows, setRows] = useState<LooksLikeRow[] | null>(null);
  const [ticked, setTicked] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [made, setMade] = useState<MadeRow[]>([]);
  const [names, setNames] = useState<Record<number, { name: string; filedUnder: string | null }>>({});

  const load = useCallback(async () => {
    setErr(null);
    try {
      const r = await get<{ data: { rows: LooksLikeRow[] } }>(`/api/v1/customers/looks-like-business${oliver ? "?oliver=1" : ""}`);
      setRows(r?.data?.rows || []);
    } catch (e) { setErr(apiErrorMessage(e)); setRows([]); }
  }, [get, oliver]);

  useEffect(() => { if (ready) void load(); }, [ready, load]);

  const toggle = (id: number) => setTicked((cur) => { const next = new Set(cur); if (next.has(id)) next.delete(id); else next.add(id); return next; });

  async function make() {
    if (!ticked.size) return;
    setBusy(true); setErr(null);
    try {
      const ids = [...ticked];
      const keep: Record<number, { name: string; filedUnder: string | null }> = { ...names };
      for (const r of rows || []) if (ticked.has(r.contact_id)) keep[r.contact_id] = madeLabels(r);
      const r = await post<{ data: { made: MadeRow[]; skipped?: { contact_id: number; reason: string }[] } }>("/api/v1/customers/make-business", { contact_ids: ids });
      setNames(keep);
      setMade((cur) => [...(r?.data?.made || []), ...cur]);
      const skipped = r?.data?.skipped || [];
      if (skipped.length) setErr(`${skipped.length} could not be made a business (${skipped.map((x) => x.reason.replace(/_/g, " ")).join(", ")}). Nothing about them changed.`);
      setTicked(new Set());
      await load();
      onChanged();
    } catch (e) { setErr(apiErrorMessage(e)); } finally { setBusy(false); }
  }

  async function undo(m: MadeRow) {
    setBusy(true); setErr(null);
    try {
      await post("/api/v1/customers/make-business/undo", { contact_id: m.contact_id });
      setMade((cur) => cur.filter((x) => x.contact_id !== m.contact_id));
      await load();
      onChanged();
    } catch (e) { setErr(apiErrorMessage(e)); } finally { setBusy(false); }
  }

  return (
    <div className="flex flex-col gap-3" data-testid="looks-like-business">
      <p className="m-0 text-[12.5px] text-slate-600">
        These records are filed as people and look like businesses. Tick the right ones and press Make these businesses.
        Nothing changes until you do, nothing is deleted, and every job, quote, invoice, list and note stays on the same record.
      </p>
      {err && <div role="alert" className="rounded border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">{err}</div>}
      {made.length > 0 && (
        <div className="flex flex-col gap-1.5 rounded-[10px] bg-emerald-50 p-2.5 text-[13px] text-emerald-900" data-testid="looks-like-made">
          {made.map((m) => (
            <div key={m.contact_id} className="flex flex-wrap items-center justify-between gap-2">
              <span>{madeSentence(names[m.contact_id]?.name || "This record", m, names[m.contact_id]?.filedUnder)}</span>
              <button type="button" disabled={busy} className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[12px] font-semibold text-slate-800 disabled:opacity-50"
                data-testid={`looks-like-undo-${m.contact_id}`} onClick={() => undo(m)}>Undo</button>
            </div>
          ))}
        </div>
      )}
      {rows === null && <p className="m-0 text-[13px] text-slate-600">Looking…</p>}
      {rows?.length === 0 && <p className="m-0 text-[13px] text-slate-600" data-testid="looks-like-none">No records look like businesses.</p>}
      {rows && rows.length > 0 && (
        <>
          <div className="text-[12px] font-semibold text-slate-500" data-testid="looks-like-count">
            {rows.length === 1 ? "1 record looks like a business." : `${rows.length} records look like businesses.`} Nothing is ticked for you.
          </div>
          <div className="flex flex-col divide-y divide-slate-100 rounded-[10px] border border-slate-200 bg-white">
            {rows.map((r) => {
              const can = r.can_make !== false;
              return (
                <label key={r.contact_id} className={`flex items-start gap-2.5 p-2.5 text-[13px] ${can ? "cursor-pointer" : "opacity-70"}`} data-testid={`looks-like-row-${r.contact_id}`}>
                  <input type="checkbox" className="mt-1" disabled={!can || busy} checked={ticked.has(r.contact_id)} onChange={() => toggle(r.contact_id)} />
                  <span className="min-w-0 flex-1">
                    <b className="text-slate-900">{r.name || r.company || r.email || "(no name)"}</b>
                    {r.company && r.company !== r.name && <span className="text-slate-500"> · company typed: {r.company}</span>}
                    {r.email && <span className="text-slate-500"> · {r.email}</span>}
                    <br />
                    <span className="text-[12px] text-slate-500">{SIGNAL_WORDS[r.signal] || "Looks like a business."}</span>
                    <br />
                    <span className="text-[12px] text-slate-800">{r.says}</span>
                  </span>
                </label>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <span className="mr-auto text-[12px] text-slate-500">{ticked.size} ticked</span>
            <button type="button" data-testid="make-these-businesses" disabled={busy || ticked.size === 0}
              className="rounded-md px-3 py-1.5 text-[13px] font-semibold text-white disabled:opacity-50" style={{ background: accent }} onClick={make}>
              {busy ? "Working…" : "Make these businesses"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default LooksLikeBusinessPanel;
