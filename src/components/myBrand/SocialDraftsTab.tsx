// SocialDraftsTab - Social Hub > Drafts (IDA runs your social media, approved by Brandon 16 Nov 2026,
// mockup section 3 "This week's drafts: IDA writes, Canvas Studio draws").
//
//   head      "Week of Mon 23 Nov · 3 reels, 1 post", the week's usage in plain words (question 10),
//             Approve the week (N) (question 7), Change something (a chat with IDA about the week)
//   a card    the reel playing (click to pause; Canvas Studio made it by code; it counts as part of the same IDA job) or the
//             post's picture; the series and Waiting for your OK; the plan's day and time; the screens'
//             words; the caption per network (tabs); Approve / Change something / Open in Canvas Studio / Skip
//   yours     a post the owner writes (Brandon's Take, Founder): IDA's prompt, never words made up for
//             them: Write it / Ask IDA for a different prompt / Skip
//   TikTok    "Post it yourself" with the MP4 to download (question 11), until TikTok connect ships
//
// The same waiting drafts show in Ask IDA > Needs you and on Home (question 8): one list underneath.
//
// AI hand-off batches (approved 16 Nov 2026, walks/MOCKUP_AI_HANDOFF_BATCHES_2026-11-16.html section 3): drafts a
// person's own AI app (Connect your AI), an import or our seeding saved land here too. ?batch=<id> (the Needs you
// card's Open the drafts) shows that batch's list (HandoffDraftsList); ?draft=<itemId> opens one draft. Without
// them, the open batches are listed above the week, each with Open the drafts. The week view is unchanged.
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { HandoffDraftsList } from "./HandoffDraftsList";
import { useHandoffDrafts } from "../../hooks/useHandoffDrafts";
import { brandCounts, cardWhen, type Batch } from "../../lib/handoffBatches";
import { Check, Download, Loader2, MessageSquare, Palette, SkipForward } from "lucide-react";
import { useAgentKnowledge } from "../../hooks/useAgentKnowledge";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { openAskArgus } from "../../lib/askArgusOpen";
import {
  CANVAS_ROUTE, NETWORK_NAMES, TIKTOK_WORDS, approvable, approveWeekLabel, changeDraftAsk, downloadUrl, postItYourself, visualWords, weekHead,
  type SocialWeek, type WeekDraft,
} from "../../lib/socialHub";
import { IDA_ACCENT } from "../ida/IdaParts";
import { textOnColor } from "../../config/productTheme";

const BTN = "inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500";
const STATUS_WORDS: Record<WeekDraft["status"], string> = {
  waiting: "Waiting for your OK", approved: "Approved", scheduled: "Scheduled", skipped: "Skipped", writing: "Being written", failed: "Not written",
};

function ReelPreview({ d }: { d: WeekDraft }) {
  const ref = useRef<HTMLVideoElement>(null);
  if (d.videoUrl) {
    return (
      <video
        ref={ref} src={d.videoUrl} muted autoPlay loop playsInline
        onClick={() => { const v = ref.current; if (v) { if (v.paused) void v.play(); else v.pause(); } }}
        className="aspect-[9/16] w-full max-w-[220px] rounded-lg bg-slate-900 object-cover"
        aria-label={`Reel "${d.title || "untitled"}", 10 seconds, no sound. Click to pause.`}
        data-draft-video
      />
    );
  }
  // No MP4 yet (made by code on our side; or it could not be made): the screens' words, as the reel will show them.
  return (
    <div className="flex aspect-[9/16] w-full max-w-[220px] flex-col justify-center gap-2 rounded-lg bg-slate-800 p-3 text-center text-white" data-draft-screens-preview>
      {d.screens.map((s, i) => <p key={i} className="text-sm font-bold leading-snug">{s}</p>)}
      <p className="mt-2 text-[10px] uppercase tracking-wide text-slate-300">0:10 · No sound</p>
    </div>
  );
}

function CaptionTabs({ d }: { d: WeekDraft }) {
  const chans = (["instagram", "facebook", "linkedin"] as const).filter((c) => d.captions[c]);
  const [on, setOn] = useState<string>(chans[0] || "");
  if (!chans.length) return d.caption ? <p className="whitespace-pre-line text-xs text-slate-800" data-draft-caption>{d.caption}</p> : null;
  return (
    <div data-draft-captions>
      <div role="tablist" aria-label="Caption per network" className="flex gap-1">
        {chans.map((c) => (
          <button key={c} type="button" role="tab" aria-selected={on === c} onClick={() => setOn(c)} className={`rounded px-2 py-0.5 text-[11px] font-semibold ${on === c ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"}`}>{NETWORK_NAMES[c]}</button>
        ))}
      </div>
      <p className="mt-1 whitespace-pre-line text-xs text-slate-800" role="tabpanel">{d.captions[on as "facebook"]}</p>
    </div>
  );
}

export function DraftCard({ d, busy, onApprove, onSkip }: { d: WeekDraft; busy: boolean; onApprove: (d: WeekDraft) => void; onSkip: (d: WeekDraft) => void }) {
  if (d.yours) {
    return (
      <article className="rounded-xl border border-dashed border-slate-300 bg-white p-3" data-draft-yours>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{d.series || "A post you write"} · Yours to write</p>
        <p className="mt-1 text-xs text-slate-600">{d.whenWords ? `${d.whenWords} · ` : ""}IDA's prompt (no words written for you)</p>
        {d.prompt && <p className="mt-1 text-sm text-slate-900">{d.prompt}</p>}
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Link to="/app/services/my_brand_compose" className={BTN} data-draft-write>Write it</Link>
          <button type="button" className={BTN} onClick={() => openAskArgus({ newChat: true, message: `Give me a different prompt for ${d.series || "the post I write"}${d.whenWords ? ` on ${d.whenWords}` : ""}.` })} data-draft-other-prompt>Ask IDA for a different prompt</button>
          {d.outputId && <button type="button" className={BTN} disabled={busy} onClick={() => onSkip(d)}>Skip</button>}
        </div>
      </article>
    );
  }
  const waiting = d.status === "waiting" && !!d.outputId;
  const tiktok = postItYourself(d);
  return (
    // The picture beside the words only when the card itself is 520 px wide (container query), not the window: with Ask IDA
    // docked the card is about 380 px, and a 220 px picture left the words a sliver (N-HANDOFF-LIST-NARROW-WITH-IDA-OPEN sweep).
    <article className="rounded-xl border border-slate-200 bg-white p-3 [container-type:inline-size]" data-draft={d.outputId || d.itemId || ""} data-draft-kind={d.kind}>
      <div className="grid gap-3 [@container(min-width:520px)]:grid-cols-[220px_1fr]">
      <div>{d.kind === "reel" ? <ReelPreview d={d} /> : d.imageUrl ? <img src={d.imageUrl} alt={d.title || "Post picture"} className="w-full max-w-[220px] rounded-lg" /> : <div className="grid aspect-square w-full max-w-[220px] place-items-center rounded-lg bg-slate-100 p-3 text-center text-xs text-slate-600">{d.title}</div>}</div>
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{d.series || (d.kind === "reel" ? "Reel" : "Post")}</span>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${waiting ? "bg-amber-100 text-amber-900" : "bg-slate-100 text-slate-700"}`} data-draft-status={d.status}>{STATUS_WORDS[d.status]}</span>
        </div>
        <p className="text-sm font-semibold text-slate-900">{d.whenWords ? `${d.whenWords} · ` : ""}"{d.title}"</p>
        {d.kind === "reel" && d.screens.length > 0 && (
          <ol className="list-decimal space-y-0.5 pl-5 text-xs text-slate-800" data-draft-screens>
            {d.screens.map((s, i) => <li key={i}>{s}</li>)}
            <li className="text-slate-500">End screen</li>
          </ol>
        )}
        <CaptionTabs d={d} />
        {d.channels.length > 0 && <p className="text-[11px] text-slate-600">Goes to: {d.channels.map((c) => NETWORK_NAMES[c] || c).join(", ")}</p>}
        {tiktok && (
          <p className="rounded bg-slate-50 px-2 py-1 text-[11px] text-slate-700" data-draft-tiktok>
            {TIKTOK_WORDS}{" "}
            {downloadUrl(d.videoUrl) && <a href={downloadUrl(d.videoUrl)!} className="inline-flex items-center gap-0.5 font-semibold text-sky-700 underline" data-draft-download><Download className="h-3 w-3" aria-hidden />Download the MP4</a>}
          </p>
        )}
        {visualWords(d) && <p className="text-[11px] text-slate-500" data-draft-visual>{visualWords(d)}</p>}
        {d.handoffError && <p className="text-[11px] text-red-700" role="alert">{d.handoffError}</p>}
        <div className="flex flex-wrap gap-1.5">
          {waiting && <button type="button" disabled={busy} onClick={() => onApprove(d)} className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold disabled:opacity-50" style={{ background: IDA_ACCENT, color: textOnColor(IDA_ACCENT) }} data-draft-approve><Check className="h-3.5 w-3.5" aria-hidden />Approve</button>}
          {waiting && <button type="button" className={BTN} onClick={() => openAskArgus({ newChat: true, message: changeDraftAsk(d) })} data-draft-change><MessageSquare className="h-3.5 w-3.5" aria-hidden />Change something</button>}
          {waiting && <Link to={CANVAS_ROUTE} className={BTN} data-draft-canvas><Palette className="h-3.5 w-3.5" aria-hidden />Open in Canvas Studio</Link>}
          {waiting && <button type="button" className={BTN} disabled={busy} onClick={() => onSkip(d)} data-draft-skip><SkipForward className="h-3.5 w-3.5" aria-hidden />Skip</button>}
        </div>
      </div>
      </div>
    </article>
  );
}

/** The open hand-off batches above the week: one line each with Open the drafts (mockup section 2's card, in place). */
function OpenBatches() {
  const api = useHandoffDrafts();
  const [batches, setBatches] = useState<Batch[]>([]);
  // Every batch with a draft still waiting, a snoozed one too: Not now only quiets its Needs you card; the drafts stay here
  // (found clicking on :5173, 19 Nov 2026: after Not now the batch was gone from Social Hub as well).
  useEffect(() => { if (api.ready) api.batches(false).then((b) => setBatches(b.filter((x) => x.waiting > 0))).catch(() => setBatches([])); }, [api]);
  if (!batches.length) return null;
  return (
    <section className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-3" data-handoff-open-batches data-tour="handoff-open-batches">
      <h3 className="text-sm font-bold text-slate-900">From your AI apps and imports</h3>
      {batches.map((b) => (
        <div key={b.batchId} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-1.5 first:border-t-0 first:pt-0" data-handoff-open-batch={b.batchId}>
          <span className="min-w-0 text-[12.5px] text-slate-800"><b>{b.title}</b> <span className="text-slate-500">{b.chip} · {cardWhen(b)}</span><br /><span className="text-[11px] text-slate-600">{b.homes.map((h) => h.short).join(" · ")}{brandCounts(b.brand).length ? ` · ${brandCounts(b.brand).map((c) => c.words).join(", ")}` : ""}</span></span>
          <Link to={b.href} className={BTN} data-handoff-open-drafts>Open the drafts</Link>
        </div>
      ))}
    </section>
  );
}

export function SocialDraftsTab({ onCount }: { onCount?: (n: number) => void }) {
  const [params] = useSearchParams();
  const batchId = params.get("batch");
  const draftId = params.get("draft");
  if (batchId || draftId) {
    return (
      <div className="space-y-2">
        <Link to="/app/services/my_brand_calendar?tab=drafts" className="text-[12px] font-semibold text-sky-700 underline" data-handoff-back>Back to next week's drafts</Link>
        <HandoffDraftsList batchId={batchId} />
      </div>
    );
  }
  return <WeekDrafts onCount={onCount} />;
}

function WeekDrafts({ onCount }: { onCount?: (n: number) => void }) {
  const api = useAgentKnowledge();
  const [week, setWeek] = useState<SocialWeek | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!api.ready) return;
    setError(null);
    try {
      const w = await api.socialWeek();
      setWeek(w);
      onCount?.(approvable(w).length);
    } catch (err) { setError(apiErrorMessage(err) || "Next week's drafts could not be read just now."); }
  }, [api]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void load(); }, [load]);

  const act = async (run: () => Promise<unknown>) => {
    setBusy(true); setSaid(null);
    try {
      const out = await run() as { data?: { words?: string } } | null;
      setSaid(out?.data?.words || "Done.");
    } catch (err) { setSaid(apiErrorMessage(err) || "That did not go through. Nothing was changed."); }
    finally { setBusy(false); void load(); }
  };

  // A business whose week can't be read (no ARION Social Media) still sees its hand-off batches.
  if (error) return <div className="space-y-3"><OpenBatches /><p className="rounded border border-red-200 bg-red-50 p-2.5 text-xs text-red-700" role="alert">{error}</p></div>;
  if (!week) return <p className="inline-flex items-center gap-1 text-xs text-slate-500" role="status"><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />Reading next week's drafts...</p>;
  const n = approvable(week).length;
  return (
    <div className="space-y-3" data-social-drafts data-tour="social-drafts-tab">
      <OpenBatches />
      <header className="rounded-xl border border-slate-200 bg-white p-3">
        <h2 className="text-base font-bold text-slate-900" data-drafts-head>{weekHead(week)}</h2>
        <p className="text-xs text-slate-600" data-drafts-usage>{week.usageWords}</p>
        {week.overAskAbove && week.askAbove != null && <p className="mt-1 text-xs font-semibold text-amber-800" role="status">This week would use more than the {week.askAbove}% your plan asks about, so nothing is approved without you.</p>}
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button type="button" disabled={busy || n === 0} onClick={() => void act(() => api.approveWeek(week.start))} className="inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold disabled:opacity-50" style={{ background: IDA_ACCENT, color: textOnColor(IDA_ACCENT) }} data-drafts-approve-week data-tour="social-approve-week">
            <Check className="h-3.5 w-3.5" aria-hidden />{approveWeekLabel(week)}
          </button>
          <button type="button" className={BTN} onClick={() => openAskArgus({ newChat: true, message: `About my social drafts for the ${week.label.toLowerCase()}: ` })} data-drafts-change-week><MessageSquare className="h-3.5 w-3.5" aria-hidden />Change something</button>
        </div>
        {said && <p className="mt-2 text-xs text-slate-800" role="status" data-drafts-said>{said}</p>}
      </header>
      {week.drafts.length === 0 && (
        <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600" data-drafts-empty>
          Nothing is drafted for this week yet. With Social Media on, IDA writes next week's drafts on the day you picked, from your Social plan; Write now on ARION - Social writes them now.
        </p>
      )}
      {week.drafts.map((d) => (
        <DraftCard key={d.outputId || d.itemId || d.title || ""} d={d} busy={busy}
          onApprove={(x) => void act(() => api.approveWeek(week.start, [x.outputId!]))}
          onSkip={(x) => void act(() => api.skipDraft(x.outputId!))}
        />
      ))}
    </div>
  );
}

export default SocialDraftsTab;
