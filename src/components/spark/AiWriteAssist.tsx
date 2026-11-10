// AiWriteAssist — "Write with AI" where the words are written (23 Oct 2026,
// Brandon: "the AI pieces for content and other items should just be in their
// pieces"). The AI Writer page and its menu row are gone; this is its writing,
// in place: a campaign's subject, body and text message, Email Studio's subject
// and text blocks, a social post.
//
// The calls are lib/aiWriter (the endpoints the page used, metered the same);
// the plan gate is the page's catalog key (AI_WRITER_KEY), read the way every
// wall reads it (navVisibility.planWallLocks). A plan without it sees the
// action with the plan it needs, never a hidden button (show, don't hide).
// Undecided allows, as PlanWall does: the server refuses on the same key.
import { useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { Lock, Sparkles, X } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useProductAccess } from "../../hooks/useProductAccess";
import { featureContext, planWallLocks, requirementLabel } from "../navVisibility";
import {
  AI_FEATURES_KEY, AI_WRITER_KEY, AI_WRITER_STYLES, SOCIAL_AI_KEY, aiWriterMessage, draftCopy, draftPrompt, improveCopy, socialDraft, suggestSubjects, writeEmail,
} from "../../lib/aiWriter";
import { brandColor } from "../../config/brand";

/** What is being written. */
export type AiWriteKind = "subject" | "email" | "sms" | "social" | "text";

export interface AiWriteAssistProps {
  kind: AiWriteKind;
  /** The words in the field now ("" = nothing yet: the assist writes; otherwise it rewrites). */
  value: string;
  /** subject: the email's body, to write subject lines for. */
  source?: string;
  /** sms / social: the most characters the words may have. */
  limit?: number | null;
  /** Put the AI's words in the field. email: the subject and preview line come along when it wrote the whole email. */
  onApply: (text: string, extra?: { subject?: string | null; preheader?: string | null }) => void;
  /** A tour/test hook on the button. */
  tour?: string;
  /**
   * Which edge the panel lines up with (the button's side of the field), or
   * "inline": the panel opens in the flow under the button, as wide as its
   * column (Email Studio's narrow inspector, where a floating panel was cut
   * off; found clicking it 23 Oct 2026).
   */
  align?: "left" | "right" | "inline";
}

const ACCENT = brandColor("#EF6C33");

const BRIEF_WORDS: Record<AiWriteKind, { label: string; placeholder: string }> = {
  subject: { label: "What is the email about?", placeholder: "Spring clean-up bookings are open, first ten get 10% off" },
  email: { label: "What do you want to say?", placeholder: "Spring clean-up bookings are open, first ten get 10% off" },
  sms: { label: "What should the text say?", placeholder: "We're closed Monday for the holiday" },
  social: { label: "What is the post about?", placeholder: "Our spring clean-up special, booking now" },
  text: { label: "What should it say?", placeholder: "A short welcome for new customers" },
};

export function AiWriteAssist({ kind, value, source, limit, onApply, tour, align = "right" }: AiWriteAssistProps) {
  const { post } = useSparkApi();
  const { pathname } = useLocation();
  const { payload } = useProductAccess(pathname);
  const ctx = useMemo(() => featureContext(payload), [payload]);
  // A social post is Creative Studio's (Social Studio's key, its own LUMEN
  // door); everything else is SPARK's AI Writer (23 Oct 2026).
  // And every AI action needs the business's AI usage (ai_features, from Pro,
  // 21 Oct 2026): without it the button said "Write with AI" and the server
  // answered "AI features come with a Pro plan" (clicked 23 Oct 2026, Bluebird
  // Dental). The lock names whichever plan is missing.
  const featureKey = kind === "social" ? SOCIAL_AI_KEY : AI_WRITER_KEY;
  const gateKey = [featureKey, AI_FEATURES_KEY].find((k) => planWallLocks(k, ctx, false)) ?? featureKey;
  const locked = planWallLocks(gateKey, ctx, false);

  const [open, setOpen] = useState(false);
  const [brief, setBrief] = useState("");
  const [style, setStyle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lines, setLines] = useState<string[] | null>(null);
  // What the box held before the AI replaced it, so it can be put back.
  const [prev, setPrev] = useState<string | null>(null);

  // Write new or rewrite mine, when the box already has words. A line or two
  // (under 12 words) is usually a placeholder ("Write something your customers
  // want to read."), so it starts on Write new: rewriting it made the AI answer
  // "I don't see an email body to edit" INTO the email (clicked 23 Oct 2026).
  const [mode, setMode] = useState<"write" | "rewrite" | null>(null);
  const has = value.trim().length > 10;
  const words = value.replace(/<[^>]+>/g, " ").trim().split(/\s+/).filter(Boolean).length;
  // A subject is written from the body when there is one; otherwise from a brief.
  const fromSource = kind === "subject" && (source || "").trim().length > 10;
  const rewrite = kind !== "subject" && has && (mode ?? (words >= 12 ? "rewrite" : "write")) === "rewrite";

  if (locked) {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-500"
        title={`Write with AI comes with ${requirementLabel(gateKey, ctx)}.`} data-ai-write={kind} data-ai-write-locked data-tour={tour}>
        <Lock className="h-3 w-3" /> Write with AI · {requirementLabel(gateKey, ctx)}
      </span>
    );
  }

  async function run() {
    setBusy(true); setError(null); setLines(null);
    try {
      if (kind === "subject") {
        if (fromSource) {
          const r = await suggestSubjects(post, { body: source || "" });
          setLines(r.lines);
        } else {
          const r = await writeEmail(post, { brief });
          setLines(r.subject ? [r.subject] : []);
        }
        return;
      }
      if (kind === "social") {
        const r = await socialDraft(post, rewrite ? { body: value, style, limit } : { prompt: brief, limit });
        if (has) setPrev(value);
        onApply(r.text);
      } else if (rewrite) {
        const r = await improveCopy(post, { body: value, style });
        setPrev(value);
        onApply(r.text);
      } else if (kind === "email") {
        const r = await writeEmail(post, { brief });
        if (has) setPrev(value);
        onApply(r.body, { subject: r.subject, preheader: r.preheader });
      } else {
        const r = await draftCopy(post, draftPrompt(kind, brief, limit));
        if (has) setPrev(value);
        onApply(r.text);
      }
      setOpen(false); setBrief("");
    } catch (err) {
      setError(aiWriterMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const canRun = !busy && (kind === "subject" ? (fromSource || brief.trim().length > 3) : rewrite || brief.trim().length > 3);
  const action = kind === "subject" ? "Suggest subject lines" : rewrite ? "Rewrite it" : "Write it";

  return (
    <span className={align === "inline" ? "relative block" : "relative inline-block"} data-ai-write={kind}>
      <button type="button" onClick={() => { setOpen((o) => !o); setError(null); setLines(null); }} data-tour={tour}
        className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#EF6C33] hover:text-[#EF6C33]">
        <Sparkles className="h-3 w-3" style={{ color: ACCENT }} /> Write with AI
      </button>
      {prev !== null && !open && (
        <button type="button" onClick={() => { onApply(prev); setPrev(null); }} data-ai-write-undo
          className="ml-1 text-[11px] font-semibold text-slate-500 underline hover:text-slate-800">
          Put mine back
        </button>
      )}
      {open && (
        <div className={`${align === "inline" ? "relative w-full" : `absolute ${align === "left" ? "left-0" : "right-0"} z-50 w-80`} mt-1 rounded-lg border border-slate-200 bg-white p-3 text-left shadow-lg`} role="dialog" aria-label="Write with AI">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-900">{action}</span>
            <button type="button" aria-label="Close" onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-700"><X className="h-3.5 w-3.5" /></button>
          </div>
          {kind !== "subject" && has && (
            <div className="mb-2 flex gap-1" role="group" aria-label="Write new or rewrite">
              {([["rewrite", "Rewrite mine"], ["write", "Write new"]] as const).map(([m, l]) => (
                <button key={m} type="button" onClick={() => setMode(m)} data-ai-write-mode={m}
                  className={`rounded-full border px-2 py-0.5 text-[11px] ${(rewrite ? "rewrite" : "write") === m ? "border-[#EF6C33] bg-[#FFF6F0] text-[#B84817]" : "border-slate-300 bg-white text-slate-600"}`}>
                  {l}
                </button>
              ))}
            </div>
          )}
          {kind === "subject" && fromSource && (
            <p className="text-[11px] text-slate-600">Five subject lines for the email you wrote, in different styles. Pick one to use it.</p>
          )}
          {((kind === "subject" && !fromSource) || (kind !== "subject" && !rewrite)) && (
            <label className="block">
              <span className="block text-[11px] font-semibold text-slate-700">{BRIEF_WORDS[kind].label}</span>
              <textarea value={brief} onChange={(e) => setBrief(e.target.value)} rows={3} placeholder={BRIEF_WORDS[kind].placeholder}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs focus:border-[#EF6C33] focus:outline-none" />
            </label>
          )}
          {rewrite && (
            <div>
              <span className="block text-[11px] font-semibold text-slate-700">How should it change?</span>
              <div className="mt-1 flex flex-wrap gap-1">
                {AI_WRITER_STYLES.map((s) => (
                  <button key={s.id} type="button" onClick={() => setStyle(s.id)}
                    className={`rounded-full border px-2 py-0.5 text-[11px] ${style === s.id ? "border-[#EF6C33] bg-[#FFF6F0] text-[#B84817]" : "border-slate-300 bg-white text-slate-600"}`}>
                    {s.label}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-[11px] text-slate-500">It replaces what is in the box; Put mine back undoes it.</p>
            </div>
          )}
          <div className="mt-2 flex items-center gap-2">
            <button type="button" onClick={run} disabled={!canRun}
              className="rounded bg-[#EF6C33] px-3 py-1 text-xs font-semibold text-white disabled:opacity-50">
              {busy ? "Writing…" : action}
            </button>
            <span className="text-[11px] text-slate-500">Uses your AI and agent usage.</span>
          </div>
          {error && <div className="mt-2 rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] text-red-800">{error}</div>}
          {lines && (
            lines.length === 0
              ? <p className="mt-2 text-[11px] text-slate-500">Nothing came back. Try again in a moment.</p>
              : (
                <ul className="mt-2 space-y-1">
                  {lines.map((l, i) => (
                    <li key={`${i}-${l}`}>
                      <button type="button" onClick={() => { onApply(l); setOpen(false); setLines(null); }}
                        className="w-full rounded border border-slate-200 px-2 py-1 text-left text-xs text-slate-800 hover:border-[#EF6C33]">
                        {l}
                      </button>
                    </li>
                  ))}
                </ul>
              )
          )}
          <p className="mt-2 text-[10px] uppercase tracking-wide text-slate-400">A draft: read it before you send it</p>
        </div>
      )}
    </span>
  );
}

export default AiWriteAssist;
