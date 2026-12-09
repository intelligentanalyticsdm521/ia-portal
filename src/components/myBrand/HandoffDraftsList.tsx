// HandoffDraftsList - Social Hub > Drafts, a batch's drafts (16 Nov 2026, approved walks/MOCKUP_AI_HANDOFF_BATCHES_2026-11-16.html
// section 3: "The drafts list, opened from the card").
//
//   the bar      the batch: title, origin chip, when, counts per home, the plan line, "Nothing is posted until you approve it."
//   filters      From (All / This batch / Written by IDA / Written by you), Brand fit (All / Off brand or drift / Not marked)
//   rows         checkbox, the first line, origin chip, series chip, networks, the brand chip, On brand / Off brand, Why?, Open,
//                a "3 fixes" chip; Off brand asks why (Too salesy, Not how we talk, Wrong facts, Too long, Words we don't use, Other)
//   footer       "IDA learned from N of your marks", "0 selected", Skip selected, Approve selected (nothing selected at first;
//                Approve asks for a time when the plan gives none)
// Off brand and drift are listed first. A mark never deletes or skips the draft. Open shows the draft (HandoffDraftPanel).
// The rows step by the LIST's width, not the window's (container query on data-handoff-rows): with Ask IDA docked beside
// the page the column is about 380 px on a 1280 window, so a row is one column (text, chips, then the brand chip, the marks,
// Why? and Open on their own line) until the list itself is 560 px wide (N-HANDOFF-LIST-NARROW-WITH-IDA-OPEN, 20 Nov 2026;
// memory feedback_ui_inline_or_column_no_overlap: one row if it fits, else one column).
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import {
  FIT_FILTERS, MARK_REASONS, NETWORK_NAMES, brandChip, cardWhen, whyWords, fixesWords, fromFilters, initialSelection, learnedLine, selectionWords, seriesOf, visibleRows,
  type Batch, type DraftRow, type FitFilter, type FromFilter, type Mark,
} from "../../lib/handoffBatches";
import { useHandoffDrafts } from "../../hooks/useHandoffDrafts";
import { HandoffDraftPanel } from "./HandoffDraftPanel";
import { IDA_ACCENT } from "../ida/IdaParts";
import { textOnColor } from "../../config/productTheme";
import { IDA_DID_EVENT } from "../../lib/argusDoStore";

const BTN = "inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500";
const SEG = (on: boolean) => `rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${on ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-700"}`;
export const BAND_TONE: Record<string, string> = { on: "bg-emerald-50 text-emerald-800 ring-emerald-200", drift: "bg-amber-50 text-amber-900 ring-amber-200", off: "bg-rose-50 text-rose-800 ring-rose-200", none: "bg-slate-50 text-slate-600 ring-slate-200" };

function RowMarks({ row, busy, onMark }: { row: DraftRow; busy: boolean; onMark: (m: Mark, reasons?: string[]) => void }) {
  return (
    <span className="inline-flex overflow-hidden rounded-md border border-slate-300" role="group" aria-label="Is this on brand?">
      <button type="button" disabled={busy} aria-pressed={row.mark === "on"} onClick={() => onMark(row.mark === "on" ? null : "on")} className={`px-2 py-0.5 text-[11px] font-semibold ${row.mark === "on" ? "bg-emerald-600 text-white" : "bg-white text-slate-700"}`} data-mark-on>On brand</button>
      <button type="button" disabled={busy} aria-pressed={row.mark === "off"} onClick={() => onMark(row.mark === "off" ? null : "off")} className={`border-l border-slate-300 px-2 py-0.5 text-[11px] font-semibold ${row.mark === "off" ? "bg-rose-600 text-white" : "bg-white text-slate-700"}`} data-mark-off>Off brand</button>
    </span>
  );
}

function Row({ row, selected, busy, onSelect, onMark, onOpen }: {
  row: DraftRow; selected: boolean; busy: boolean;
  onSelect: (on: boolean) => void; onMark: (m: Mark, reasons?: string[]) => void; onOpen: () => void;
}) {
  const [why, setWhy] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const fx = fixesWords(row.fixCount);
  const id = row.itemId || row.refId || "";
  return (
    <div className="grid grid-cols-[auto_1fr] gap-2 border-b border-slate-100 px-3 py-2.5 last:border-b-0 [@container(min-width:560px)]:grid-cols-[auto_1fr_auto]" data-handoff-row={id} data-band={row.band}>
      <input type="checkbox" aria-label="Select" checked={selected} disabled={!row.itemId || row.state !== "waiting"} onChange={(e) => onSelect(e.target.checked)} className="mt-1" data-handoff-select />
      <div className="min-w-0">
        <p className="truncate text-sm text-slate-900">{row.home === "blog_post" ? `Blog post: ${row.title || row.preview}` : row.home === "email_campaign" ? `Email: ${row.title || row.preview}` : row.preview}</p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className={`rounded-full px-2 py-0.5 font-semibold ${row.referenceOnly ? "bg-slate-100 text-slate-700" : "bg-violet-50 text-violet-800"}`} data-origin-chip>{row.chip.split(" · ")[0]}</span>
          {row.series && <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-700" data-series-chip>{row.series}</span>}
          {row.networks.map((n) => <span key={n} className="rounded bg-slate-50 px-1.5 py-0.5 font-semibold text-slate-600 ring-1 ring-slate-200" title={NETWORK_NAMES[n] || n}>{NETWORK_NAMES[n] || n}</span>)}
          {row.state === "needs_site" && <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">Which website?</span>}
          {fx && <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-700" data-fixes-chip>{fx}</span>}
        </div>
        {why && (
          <div className="mt-2 rounded-md bg-slate-50 p-2 text-[12px] text-slate-800" data-handoff-why>
            {(() => { const w = whyWords(row.band, row.reasonDetail ?? row.reasons.map((words) => ({ words })), { nets: row.networks.length }); return (<><p><b>{brandChip(null, row.band).split(" · ")[0]}</b> because: <span data-handoff-why-lead>{w.lead}</span></p>{w.small && <p className="text-[11px] text-slate-600" data-handoff-why-small>{w.small}</p>}</>); })()}
            {row.mark === "off" && (
              <div className="mt-1.5">
                <p className="text-[11px] text-slate-600">Why is it off brand? (optional)</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {MARK_REASONS.map((r) => (
                    <button key={r} type="button" aria-pressed={picked.includes(r)} onClick={() => { const next = picked.includes(r) ? picked.filter((x) => x !== r) : [...picked, r]; setPicked(next); onMark("off", next); }} className={SEG(picked.includes(r))} data-mark-reason>{r}</button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      <div className="col-span-2 flex flex-wrap items-center gap-1.5 [@container(min-width:560px)]:col-span-1 [@container(min-width:560px)]:flex-col [@container(min-width:560px)]:items-end">
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${BAND_TONE[row.band]}`} data-brand-chip>{brandChip(row.score, row.band)}</span>
        <RowMarks row={row} busy={busy} onMark={(m) => { onMark(m, picked); if (m === "off") setWhy(true); }} />
        <span className="flex gap-2 text-[11px] font-semibold">
          <button type="button" className="underline" onClick={() => setWhy(!why)} data-handoff-why-toggle>Why?</button>
          {row.itemId && <button type="button" className="underline" onClick={onOpen} data-handoff-open>Open</button>}
        </span>
      </div>
    </div>
  );
}

export function HandoffDraftsList({ batchId, onCount }: { batchId: string | null; onCount?: (n: number) => void }) {
  const api = useHandoffDrafts();
  const [params, setParams] = useSearchParams();
  const [batch, setBatch] = useState<Batch | null>(null);
  const [rows, setRows] = useState<DraftRow[]>([]);
  const [others, setOthers] = useState<DraftRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [from, setFrom] = useState<FromFilter>("all");
  const [fit, setFit] = useState<FitFilter>("all");
  const [series, setSeries] = useState<string | null>(null);
  const [sel, setSel] = useState<Set<string>>(initialSelection());
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const [nMarks, setNMarks] = useState<number | null>(null);
  const [when, setWhen] = useState("");
  const open = params.get("draft");

  const load = useCallback(async () => {
    if (!api.ready) return;
    setError(null);
    try {
      const [bs, it] = await Promise.all([batchId ? api.batches(false, batchId) : Promise.resolve([] as Batch[]), api.items(batchId)]);
      setBatch(bs[0] || null);
      setRows(it.rows);
      setOthers(it.others);
      onCount?.(it.rows.filter((r) => r.state === "waiting" || r.state === "needs_site").length);
      if (nMarks == null) api.learned().then((l) => setNMarks(l?.marks ?? 0)).catch(() => setNMarks(0));
    } catch (err) { setError(apiErrorMessage(err) || "The drafts could not be read just now."); }
    finally { setLoaded(true); }
  }, [api, batchId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void load(); }, [load]);
  // IDA did something approved in Ask IDA (Put it on the draft, an Undo): the list reads its rows and brand checks again.
  useEffect(() => {
    const again = () => { void load(); };
    window.addEventListener(IDA_DID_EVENT, again);
    return () => window.removeEventListener(IDA_DID_EVENT, again);
  }, [load]);

  const list = useMemo(() => visibleRows(rows, others, from === "batch" ? "all" : from, fit, series), [rows, others, from, fit, series]);
  const allSeries = useMemo(() => seriesOf(rows), [rows]);
  const s = selectionWords(sel);

  const act = async (run: () => Promise<string>) => {
    setBusy(true); setSaid(null);
    try { setSaid(await run()); setSel(initialSelection()); } catch (err) { setSaid(apiErrorMessage(err) || "That did not go through. Nothing was changed."); }
    finally { setBusy(false); void load(); }
  };
  const mark = async (row: DraftRow, m: Mark, reasons: string[] = []) => {
    setBusy(true);
    try {
      const out = row.itemId ? await api.mark(row.itemId, m, reasons) : row.refId ? await api.markPost(row.refId, m, reasons) : null;
      if (out) { setNMarks(out.nMarks); setSaid(out.words); }
      const patch = (xs: DraftRow[]) => xs.map((x) => (x === row ? { ...x, mark: m } : x));
      setRows(patch); setOthers(patch);
    } catch (err) { setSaid(apiErrorMessage(err) || "The mark was not kept. Try again."); }
    finally { setBusy(false); }
  };

  if (error) return <p className="rounded border border-red-200 bg-red-50 p-2.5 text-xs text-red-700" role="alert">{error}</p>;
  if (!loaded) return <p className="inline-flex items-center gap-1 text-xs text-slate-500" role="status"><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />Reading the drafts...</p>;
  const ids = [...sel];
  return (
    <div className="space-y-3" data-handoff-list data-tour="handoff-drafts-list">
      {batch && (
        <header className="rounded-xl border border-slate-200 bg-white p-3" data-handoff-bar>
          <div className="flex flex-wrap items-center gap-2">
            <b className="text-sm text-slate-900">{batch.title}</b>
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${batch.referenceOnly ? "bg-slate-100 text-slate-700" : "bg-violet-50 text-violet-800"}`} data-origin-chip>{batch.chip}</span>
            <span className="text-[11px] text-slate-500">{cardWhen(batch)}</span>
          </div>
          <p className="mt-1 text-[12px] text-slate-700">{batch.homes.map((h, i) => <span key={h.home}>{i ? " · " : ""}{h.home === "social_post" ? `${h.n} ${h.n === 1 ? "social post" : "social posts"} here` : <Link to={h.href} className="underline">{h.words}</Link>}</span>)}{batch.notLoaded.length ? ` · ${batch.notLoaded.join(", ")} not loaded` : ""}</p>
          {batch.planLine && <p className="text-[12px] text-slate-700" data-handoff-plan>{batch.planLine}</p>}
          <p className="text-[12px] font-semibold text-slate-900">Nothing is posted until you approve it.</p>
        </header>
      )}
      <div className="flex flex-wrap gap-3 text-[11px]" data-handoff-filters>
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="From">
          <span className="font-semibold text-slate-600">From</span>
          {fromFilters(batch).map((f) => <button key={f.key} type="button" aria-pressed={from === f.key} onClick={() => setFrom(f.key)} className={SEG(from === f.key)} data-filter-from={f.key}>{f.label}</button>)}
        </div>
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Brand fit">
          <span className="font-semibold text-slate-600">Brand fit</span>
          {FIT_FILTERS.map((f) => <button key={f.key} type="button" aria-pressed={fit === f.key} onClick={() => setFit(f.key)} className={SEG(fit === f.key)} data-filter-fit={f.key}>{f.label}</button>)}
        </div>
        {allSeries.length > 0 && (
          <label className="flex items-center gap-1"><span className="font-semibold text-slate-600">Series</span>
            <select value={series || ""} onChange={(e) => setSeries(e.target.value || null)} className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px]" data-filter-series>
              <option value="">All</option>
              {allSeries.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </label>
        )}
      </div>
      <div className="rounded-xl border border-slate-200 bg-white [container-type:inline-size]" data-handoff-rows>
        {list.length === 0 && <p className="px-3 py-3 text-xs text-slate-600">{from === "ida" || from === "you" ? "No drafts from there in this list." : "Nothing matches."}</p>}
        {list.map((r) => (
          <Row key={r.itemId || r.refId || r.preview} row={r} busy={busy} selected={!!r.itemId && sel.has(r.itemId)}
            onSelect={(on) => setSel((prev) => { const n = new Set(prev); if (r.itemId) { if (on) n.add(r.itemId); else n.delete(r.itemId); } return n; })}
            onMark={(m, reasons) => void mark(r, m, reasons)}
            onOpen={() => { if (r.itemId) { const p = new URLSearchParams(params); p.set("draft", r.itemId); setParams(p); } }}
          />
        ))}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-3 py-2" data-handoff-footer>
          <span className="text-[11px] text-slate-600" data-handoff-learned>{learnedLine(nMarks ?? 0, !!batch?.referenceOnly)}</span>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-600" data-handoff-selcount>{s.words}</span>
            <label className="flex items-center gap-1 text-[11px] text-slate-600">When
              <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="rounded border border-slate-300 px-1 py-0.5 text-[11px]" aria-label="When it goes out" data-handoff-when />
            </label>
            <button type="button" className={BTN} disabled={!s.can || busy} onClick={() => void act(() => api.skip(ids))} data-handoff-skip>Skip selected</button>
            <button type="button" disabled={!s.can || busy} onClick={() => void act(() => api.approve(ids, when ? new Date(when).toISOString() : null))} className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold disabled:opacity-50" style={{ background: IDA_ACCENT, color: textOnColor(IDA_ACCENT) }} data-handoff-approve data-tour="handoff-approve-selected">Approve selected</button>
          </div>
        </div>
      </div>
      {said && <p className="text-xs text-slate-800" role="status" data-handoff-said>{said}</p>}
      <p className="text-[11px] text-slate-500">Off brand and drift are listed first. Nothing is selected at first. Approve asks for a time (pick it under When); social posts go to your connected accounts for their networks.</p>
      {open && <HandoffDraftPanel itemId={open} onClose={() => { const p = new URLSearchParams(params); p.delete("draft"); setParams(p); void load(); }} onChanged={() => void load()} />}
    </div>
  );
}

export default HandoffDraftsList;
