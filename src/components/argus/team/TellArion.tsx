// TellArion — the two boxes in the Needs you post editor (Brandon's approved
// mockup, 31 Oct 2026, SCOPE_ARION_EDITOR_TELL_AGENT_AND_DATE_2026-10-31):
//
//   When it goes out            the date and time (a planned post: on the
//                               business's clock), and once changed
//                               "Was <old slot>. Same channels."
//   Tell ARION what to change   a note, "Rewrite this post" and "Keep this post,
//                               write a new one for this slot", and the line
//                               "ARION writes it again with your note. It comes
//                               back here for your approval."
//
// The date itself is kept by the editor (DraftEditor): Save the draft moves it,
// and the two buttons send it with the note. The buttons call ARION's routes
// (routes/arion/contentPlan.js); its answer is said here in its own words.
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { TELL_WORDS, canKeepAndWrite, wasLine, type WhenBox } from "../../../lib/draftPreview";

export interface TellArionProps {
  box: WhenBox | null;
  /** The picker's value ("YYYY-MM-DDTHH:mm"). */
  when: string;
  onWhen: (v: string) => void;
  /** The old slot in words, for "Was ...". */
  oldWords: string | null;
  changed: boolean;
  /** Each button's call; resolves to ARION's sentence. */
  onRewrite: (note: string) => Promise<string>;
  onKeep: (note: string) => Promise<string>;
  /** After ARION took the note: the draft here is set aside or written again. */
  done: string | null;
}

export function TellArion({ box, when, onWhen, oldWords, changed, onRewrite, onKeep, done }: TellArionProps) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"rewrite" | "keep" | null>(null);
  const [said, setSaid] = useState<{ ok: boolean; words: string } | null>(null);
  const keepable = canKeepAndWrite(box);
  const was = wasLine(oldWords, changed);

  const go = async (which: "rewrite" | "keep") => {
    if (!note.trim()) { setSaid({ ok: false, words: TELL_WORDS.noNote }); return; }
    if (which === "keep" && !changed) { setSaid({ ok: false, words: TELL_WORDS.keepNeedsDate }); return; }
    setBusy(which);
    setSaid(null);
    try {
      await (which === "rewrite" ? onRewrite(note) : onKeep(note));
    } catch (err) {
      setSaid({ ok: false, words: apiErrorMessage(err) });
    } finally {
      setBusy(null);
    }
  };

  const box2 = "rounded-md border-2 border-violet-300 p-3";
  return (
    <div className="space-y-3" data-tell-arion>
      {box && (
        <section className={box2} data-when-it-goes-out>
          <p className="mb-1.5 text-[13px] font-semibold text-slate-900">{TELL_WORDS.whenTitle}</p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="datetime-local"
              value={when}
              onChange={(e) => onWhen(e.target.value)}
              disabled={!!done}
              className="w-56 rounded border border-slate-300 px-2 py-1 text-sm"
              aria-label={TELL_WORDS.whenTitle}
            />
            {was && <span className="text-xs text-slate-600" data-was-line>{was}</span>}
          </div>
        </section>
      )}
      <section className={box2} data-tell-arion-note>
        <p className="mb-1.5 text-[13px] font-semibold text-slate-900">{TELL_WORDS.tellTitle}</p>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          maxLength={2000}
          disabled={!!done || !!busy}
          placeholder={TELL_WORDS.placeholder}
          aria-label={TELL_WORDS.tellTitle}
          className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
        />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void go("rewrite")}
            disabled={!!done || !!busy || !note.trim()}
            className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40"
            data-rewrite-post
          >
            {busy === "rewrite" && <Loader2 className="h-3 w-3 animate-spin" />}{TELL_WORDS.rewrite}
          </button>
          {keepable && (
            <button
              type="button"
              onClick={() => void go("keep")}
              disabled={!!done || !!busy || !note.trim()}
              className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40"
              data-keep-and-write
            >
              {busy === "keep" && <Loader2 className="h-3 w-3 animate-spin" />}{TELL_WORDS.keep}
            </button>
          )}
        </div>
        <p className="mt-1.5 text-xs text-slate-600">{TELL_WORDS.line}</p>
        {busy && <p className="mt-1 text-xs text-slate-600" role="status">{box?.mode === "planned" || busy === "keep" ? TELL_WORDS.working : TELL_WORDS.rewritingNow}</p>}
        {done && (
          <p className="mt-1 text-xs text-emerald-800" role="status" data-tell-done>{done} {TELL_WORDS.closeToSee}</p>
        )}
        {said && !done && (
          <p className={`mt-1 text-xs ${said.ok ? "text-emerald-800" : "text-rose-700"}`} role={said.ok ? "status" : "alert"}>{said.words}</p>
        )}
      </section>
    </div>
  );
}

export default TellArion;
