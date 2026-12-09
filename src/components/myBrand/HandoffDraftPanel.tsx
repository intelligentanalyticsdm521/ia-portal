// HandoffDraftPanel - one draft from a hand-off batch (16 Nov 2026, approved walks/MOCKUP_AI_HANDOFF_BATCHES_2026-11-16.html
// section 4: "A draft: Why, quick fixes, and Rewrite on brand").
//
//   head        "Draft · <its first words>", the origin chip, in "<the batch>"; Close, Skip, Approve (with its time)
//   left        the words per network (tabs), the network's limit, the brand chip "Brand Voice: Social post: Off brand (0.38)
//               · IDA brand check", Why? (the plain reasons; scored by IDA's own brand check from the Brand kit, the approved
//               posts and the person's marks), "Is this on brand? On brand / Off brand"
//   right       Quick fixes (IDA Basic · instant · each has Undo): each with its before / after and Fix or Undo; the ones not
//               needed here say so. Rewrite on brand (IDA Advanced): opens Ask IDA with this draft; the new words go back
//               on this same draft and the original stays in its history; the usage note. Only when pressed.
//   Edit        (Ask IDA pass 5, 8 Dec 2026; Codex goal "edit-clears-hold" and Brandon: "I tried to fix it myself and
//               re-word it and it wouldn't take the fix"): a waiting social draft opens in the same composer Needs you
//               opens an agent's social draft in (SocialComposerModal, draft mode: each network's words, the previews).
//               Save the draft puts the owner's words on this same draft (LUMEN POST /drafts/items/:id/version, by
//               person); IDA's brand check runs again on the saved words, and the draft says what is still flagged or
//               that nothing is left. Approve stays here. The section 4 mockup opens the draft "(Edit in composer)".
import { useCallback, useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { openAskArgus } from "../../lib/askArgusOpen";
import { NETWORK_NAMES, bandWords, composerDraftOf, flagCounts, flaggedReasons, flagsOfNetwork, markWords, quotedWords, whyWords, editSavedWords, editedTexts, firstLine, historyWords, rewriteAsk, rewriteUsageWords, type DraftDetail, type Fix, type Mark } from "../../lib/handoffBatches";
import { SocialComposerModal } from "./SocialComposerModal";
import { useMockupBrand } from "../../hooks/useMockupBrand";
import type { DraftView } from "../../lib/draftPreview";
import { useHandoffDrafts } from "../../hooks/useHandoffDrafts";
import { useCredits } from "../../hooks/useCredits";
import { IDA_ACCENT } from "../ida/IdaParts";
import { textOnColor } from "../../config/productTheme";
import { IDA_DID_EVENT } from "../../lib/argusDoStore";

const BTN = "inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500";
const LIMITS: Record<string, number> = { instagram: 2200, facebook: 63206, linkedin: 3000, tiktok: 2200, x: 280, threads: 500 };
const DOT: Record<string, string> = { on: "#15803D", drift: "#B45309", off: "#B91C1C", none: "#94A3B8" };
const NOT_NEEDED: Array<{ key: string; heading: string; what: string }> = [
  { key: "shorten", heading: "Shorten for a network", what: "Cuts at a sentence and keeps your link, or uses the plan's short line." },
  { key: "dashes", heading: "Dashes to commas", what: "Your house rule: no long dashes." },
];

export function HandoffDraftPanel({ itemId, onClose, onChanged }: { itemId: string; onClose: () => void; onChanged?: () => void }) {
  const api = useHandoffDrafts();
  const credits = useCredits();
  const [d, setD] = useState<DraftDetail | null>(null);
  const [net, setNet] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const [when, setWhen] = useState("");
  const [pct, setPct] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const brand = useMockupBrand();

  const load = useCallback(async () => {
    if (!api.ready) return;
    try {
      const x = await api.item(itemId);
      if (!x) { setError("That draft could not be found."); return; }
      setD(x);
      setNet((n) => (n && x.texts[n] != null ? n : Object.keys(x.texts)[0] || "any"));
    } catch (err) { setError(apiErrorMessage(err) || "The draft could not be read just now."); }
  }, [api, itemId]);
  useEffect(() => { void load(); }, [load]);
  // Put it on the draft (Rewrite on brand) or an Undo in Ask IDA: read this draft again, so its words and brand check are IDA's.
  useEffect(() => {
    const again = () => { void load(); };
    window.addEventListener(IDA_DID_EVENT, again);
    return () => window.removeEventListener(IDA_DID_EVENT, again);
  }, [load]);
  useEffect(() => { credits.balance().then((b) => setPct(typeof b?.used_percent === "number" ? b.used_percent : null)).catch(() => setPct(null)); }, [credits]);

  const run = async (fn: () => Promise<unknown>, after?: (out: unknown) => void) => {
    setBusy(true); setSaid(null);
    try { const out = await fn(); after?.(out); onChanged?.(); } catch (err) { setSaid(apiErrorMessage(err) || "That did not go through. Nothing was changed."); }
    finally { setBusy(false); }
  };
  const fix = (f: Fix, undo: boolean) => run(() => api.fix(itemId, f.key, undo), (out) => { const x = out as DraftDetail | null; if (x) setD((prev) => (prev ? { ...prev, ...x, batchId: prev.batchId, batchTitle: prev.batchTitle, chip: prev.chip, versions: prev.versions, mark: prev.mark } : x)); });
  // Save the draft in the composer: the owner's words on this draft, checked again; a refusal stays in the composer.
  const saveEdit = async (out: { body: string; perPlatform: Partial<Record<string, string>> }) => {
    if (!d) return;
    let saved: Awaited<ReturnType<typeof api.edit>>;
    try { saved = await api.edit(itemId, editedTexts(d.texts, out)); }
    catch (err) { throw new Error(apiErrorMessage(err) || "The draft wasn't saved. Nothing was changed."); }
    setSaid(saved.item ? editSavedWords(saved.item) : saved.words || "Saved your words.");
    onChanged?.();
    await load();
  };
  const mark = (m: Mark) => run(() => api.mark(itemId, m), (out) => { const o = out as { words: string }; setSaid(o.words); setD((prev) => (prev ? { ...prev, mark: m } : prev)); });

  if (error) return <Shell onClose={onClose}><p className="text-sm text-red-700" role="alert">{error}</p></Shell>;
  if (!d) return <Shell onClose={onClose}><p className="inline-flex items-center gap-1 text-xs text-slate-500"><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />Reading the draft...</p></Shell>;
  const text = d.texts[net] ?? Object.values(d.texts)[0] ?? "";
  // The check beside the words it read: this network's flags (and the words they quote, marked), and where the others are.
  const nets = Object.keys(d.texts).filter((n) => n !== "any");
  const flags = flaggedReasons(d.band, d.reasons);
  const counts = flagCounts(flags, nets);
  const netFlags = flagsOfNetwork(flags, net);
  const otherFlagged = nets.filter((n) => n !== net && flagsOfNetwork(flags, n).some((f) => f.network === n));
  const limit = LIMITS[net] || null;
  const fixes = d.fixes[net] || Object.values(d.fixes)[0] || [];
  const doneHere = d.fixesDone;
  const offered = new Set([...fixes.map((f) => f.key), ...doneHere]);
  const shown: Fix[] = [...fixes, ...doneHere.filter((k) => !fixes.some((f) => f.key === k)).map((k) => ({ key: k, heading: k === "avoid" ? "Take out Avoid List words" : k === "hashtags" ? "Hashtags" : k === "emoji" ? "Emoji" : k === "link" ? "Add your link" : k === "shorten" ? "Shorten for a network" : "Dashes to commas", before: "", after: "done", why: k }))];
  // One verdict, said once: the band for the whole draft (its worst network), and every network's reasons behind it.
  const why = whyWords(d.band, d.reasons, { nets: Object.keys(d.texts).length });
  const waiting = d.state === "waiting";
  return (
    <Shell onClose={onClose} head={
      <>
        <div className="min-w-0">
          <b className="text-sm text-slate-900">Draft · {firstLine(text, 40)}</b>{" "}
          <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-800" data-origin-chip>{d.chip.split(" · ")[0]}</span>{" "}
          <span className="text-[11px] text-slate-500">in "{d.batchTitle}"</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" className={BTN} onClick={onClose} data-panel-close>Close</button>
          {waiting && d.home === "social_post" && <button type="button" className={BTN} disabled={busy} onClick={() => { setSaid(null); setEditing(true); }} title="Change the words yourself. IDA checks them again when you save." data-panel-edit data-tour="handoff-edit">Edit</button>}
          {waiting && <button type="button" className={BTN} disabled={busy} onClick={() => void run(() => api.skip([itemId]), (w) => { setSaid(String(w)); void load(); })} data-panel-skip>Skip</button>}
          {waiting && <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} aria-label="When it goes out" className="rounded border border-slate-300 px-1 py-0.5 text-[11px]" data-panel-when />}
          {waiting && <button type="button" disabled={busy} onClick={() => void run(() => api.approve([itemId], when ? new Date(when).toISOString() : null), (w) => { setSaid(String(w)); void load(); })} className="rounded-md px-2.5 py-1 text-xs font-semibold disabled:opacity-50" style={{ background: IDA_ACCENT, color: textOnColor(IDA_ACCENT) }} data-panel-approve>Approve</button>}
        </div>
      </>
    }>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-2">
          {Object.keys(d.texts).length > 1 && (
            <div role="group" aria-label="Network" className="flex gap-1">
              {Object.keys(d.texts).map((n) => <button key={n} type="button" aria-pressed={net === n} onClick={() => setNet(n)} className={`rounded px-2 py-0.5 text-[11px] font-semibold ${net === n ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"}`} data-panel-net={n}>{NETWORK_NAMES[n] || n}{counts[n] ? ` (${counts[n]} flagged)` : ""}</button>)}
            </div>
          )}
          <p className="whitespace-pre-line rounded-md border border-slate-200 bg-white p-2.5 text-sm text-slate-900" data-panel-text>
            {markWords(text, quotedWords(netFlags)).map((part, i) => (part.mark ? <mark key={i} className="rounded bg-amber-200 px-0.5" data-panel-flagged>{part.text}</mark> : <span key={i}>{part.text}</span>))}
          </p>
          <p className="text-[11px] text-slate-700" data-panel-net-check>
            {netFlags.length
              ? <><b>IDA's brand check on the {NETWORK_NAMES[net] || net} words:</b> {netFlags.map((r) => r.words).join(" · ")}</>
              : <><b>IDA's brand check on the {NETWORK_NAMES[net] || net} words:</b> nothing flagged.</>}
            {otherFlagged.length > 0 && <> Flagged on the {otherFlagged.map((n) => NETWORK_NAMES[n] || n).join(" and ")} words: <button type="button" onClick={() => setNet(otherFlagged[0])} className="font-semibold underline" data-panel-show-flagged>show {NETWORK_NAMES[otherFlagged[0]] || otherFlagged[0]}</button>.</>}
          </p>
          <div className="flex justify-between text-[11px] text-slate-500"><span>{limit ? `${NETWORK_NAMES[net] || net} limit ${limit.toLocaleString("en-US")}` : ""}</span><span>{limit ? `${text.length} / ${limit.toLocaleString("en-US")}` : `${text.length} characters`}</span></div>
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs" data-panel-chip>
            <span className="inline-block h-2 w-2 rounded-full" style={{ background: DOT[d.band] }} />
            <b className="text-slate-700">Brand Voice: Social post:</b>
            <span className="text-slate-700">{bandWords(d.band)}{d.score != null ? ` (${d.score.toFixed(2)})` : ""}</span>
            <span className="text-slate-500">· IDA brand check</span>
          </div>
          <div className="rounded-md bg-slate-50 p-2.5 text-[12.5px] text-slate-800" data-panel-why>
            <b>Why?</b> <span data-panel-why-lead>{why.lead}</span>{why.small && <span className="block text-[11.5px] text-slate-600" data-panel-why-small>{why.small}</span>}
            <p className="mt-1 text-[11px] text-slate-500">Scored by IDA's own brand check, from your Brand kit, your approved posts and your marks.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="text-slate-600">Your mark (IDA learns from it):</span>
            <span className="inline-flex overflow-hidden rounded-md border border-slate-300">
              <button type="button" disabled={busy} aria-pressed={d.mark === "on"} onClick={() => void mark(d.mark === "on" ? null : "on")} className={`px-2 py-0.5 font-semibold ${d.mark === "on" ? "bg-emerald-600 text-white" : "bg-white text-slate-700"}`} data-panel-mark-on>On brand</button>
              <button type="button" disabled={busy} aria-pressed={d.mark === "off"} onClick={() => void mark(d.mark === "off" ? null : "off")} className={`border-l border-slate-300 px-2 py-0.5 font-semibold ${d.mark === "off" ? "bg-rose-600 text-white" : "bg-white text-slate-700"}`} data-panel-mark-off>Off brand</button>
            </span>
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-2.5">
          <div><b className="text-[13.5px] text-slate-900">Quick fixes</b> <span className="text-[11px] text-slate-500">IDA Basic · instant · each has Undo</span></div>
          <div className="flex flex-col gap-1.5" data-panel-fixes>
            {d.home !== "social_post" && <p className="text-[12px] text-slate-600">Quick fixes work on social posts. Open this one in its own editor.</p>}
            {shown.map((f) => {
              const done = doneHere.includes(f.key);
              return (
                <div key={f.key} className={`rounded-md border px-2.5 py-1.5 ${done ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-white"}`} data-fix={f.key}>
                  <div className="flex items-center justify-between gap-2"><b className="text-[12.5px] text-slate-900">{f.heading}</b>
                    {done
                      ? <button type="button" className={BTN} disabled={busy} onClick={() => void fix(f, true)} data-fix-undo>Undo</button>
                      : <button type="button" className={BTN} disabled={busy} onClick={() => void fix(f, false)} data-fix-apply>Fix</button>}
                  </div>
                  {f.before && <span className="text-[11px] text-slate-600">{f.before} -&gt; {f.after}</span>}
                </div>
              );
            })}
            {d.home === "social_post" && NOT_NEEDED.filter((x) => !offered.has(x.key)).map((x) => (
              <div key={x.key} className="rounded-md border border-dashed border-slate-200 px-2.5 py-1.5"><div className="flex justify-between"><b className="text-[12.5px] text-slate-700">{x.heading}</b><span className="text-[11px] text-slate-500">not needed here</span></div><span className="text-[11px] text-slate-500">{x.what}</span></div>
            ))}
          </div>
          {d.home === "social_post" && (
            <div className="flex flex-col gap-1.5 rounded-md border border-violet-200 bg-violet-50/40 p-2.5" data-panel-rewrite>
              <div className="flex items-center justify-between"><b className="text-[13.5px] text-slate-900">Rewrite on brand</b><span className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-semibold text-violet-800">IDA Advanced</span></div>
              <span className="text-[11px] text-slate-600">IDA rewrites it in your voice from your Brand kit and your approved posts. Opens Ask IDA with this draft. The new words go back on this same draft; the original stays in its history.</span>
              <span className="text-[11px] font-semibold text-slate-700" data-panel-usage>{rewriteUsageWords(pct)}</span>
              <div><button type="button" disabled={!waiting} onClick={() => openAskArgus({ newChat: true, message: rewriteAsk({ itemId, preview: text }) })} className="rounded-md px-2.5 py-1 text-xs font-semibold disabled:opacity-50" style={{ background: IDA_ACCENT, color: textOnColor(IDA_ACCENT) }} data-panel-rewrite-go data-tour="handoff-rewrite">Rewrite on brand</button></div>
            </div>
          )}
          {d.versions.length > 1 && <p className="text-[11px] text-slate-500" data-panel-history>History: {historyWords(d.versions)}.</p>}
        </div>
      </div>
      {said && <p className="mt-2 text-xs text-slate-800" role="status" data-panel-said>{said}</p>}
      {editing && (() => {
        const open = composerDraftOf(d);
        const view: DraftView = {
          id: itemId, title: null, body: open.body, bodyHtml: null, metaDescription: null, captions: open.captions, channels: open.channels,
          imageUrl: null, imageWidth: null, imageHeight: null, businessName: null, logoUrl: null, previewPath: null, subject: null, preheader: null,
          fromName: null, documentJson: null, editPath: null,
        };
        return (
          <SocialComposerModal
            open
            onClose={() => setEditing(false)}
            draft={{
              body: open.body, captions: open.captions, channels: open.channels, imageUrl: null, view, brand,
              subtitle: "Saves your words on this draft. IDA checks them again; approve it here when it's ready.",
              pictureWords: "The draft's picture stays as it is. Only the words change here.",
              extra: <p className="text-xs text-slate-500">When it goes out is picked beside Approve, on the draft.</p>,
              onSave: (o) => saveEdit({ body: o.body, perPlatform: o.perPlatform }),
            }}
          />
        );
      })()}
    </Shell>
  );
}

function Shell({ children, onClose, head }: { children: React.ReactNode; onClose: () => void; head?: React.ReactNode }) {
  // z-[44]: under Ask IDA docked beside it (z-[45]), so Rewrite on brand opens IDA in front and the draft stays open
  // behind (approved mockup section 4; found clicking it on :5173, 19 Nov 2026: IDA opened behind the draft).
  return (
    <div className="fixed inset-0 z-[44] flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4" role="dialog" aria-modal="true" aria-label="Draft" data-handoff-panel>
      <div className="w-full max-w-4xl rounded-xl bg-white p-4 shadow-xl">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          {head || <span />}
          {!head && <button type="button" onClick={onClose} aria-label="Close" className="rounded p-1 hover:bg-slate-100"><X className="h-4 w-4" aria-hidden /></button>}
        </div>
        {children}
      </div>
    </div>
  );
}

export default HandoffDraftPanel;
