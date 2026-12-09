// DraftEditor — Edit on an agent's draft opens the builder the draft belongs
// to (scope SCOPE_DRAFT_PREVIEW_AND_BUILDER_EDIT 2026-10-27 §1.4, §2), the same
// builder a person uses, with the draft loaded:
//
//   social  the Social Hub composer in draft mode (a caption per channel,
//           the picture, the channels); Save -> ARION PATCH { body_markdown, captions }
//   blog    the post editor (Website > Posts), with the title and the search
//           description; Save -> ARION PATCH { title, body_html, meta_description }
//   email   Email Studio, from the draft's design, else its HTML read into
//           blocks; Save -> LUMEN PATCH {edit_path} { subject_line, preheader,
//           body_html, body_text, document_json }
//
// Saving never approves: Approve stays on the card. A draft whose product has
// no edit route yet (an older campaign row with no edit_path, or a server
// answering 404) keeps the changes on the card, and they go with Approve.
//
// An ARION social or blog draft also gets "When it goes out" and "Tell ARION
// what to change" (TellArion, Brandon's approved mockup, 31 Oct 2026): Save
// the draft moves a planned post's date (PATCH /arion/content-plan/:item) or
// sets an unplanned social post's time on the card; the two buttons send the
// note (and a new date) to ARION. Once ARION has the note, Save is off and
// closing the window reads Needs you again.
import { useMemo, useState, type ReactNode } from "react";
import { Loader2, Save } from "lucide-react";
import { IadmModal, IadmButton } from "../../IadmModal";
import { SocialComposerModal, type Platform } from "../../myBrand/SocialComposerModal";
import { PostBodyEditor } from "../../../arion/sites/PostBodyEditor";
import { EmailStudio } from "../../../design/ui/EmailStudio";
import { emailDesignFromDraft } from "../../../design/email/fromDraft";
import { useArionTeam } from "../../../hooks/useTeam";
import { useSparkApi } from "../../../hooks/useSparkApi";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { statusOfError, type DecideEdits } from "../../../lib/team";
import {
  arionEditPath, arionKeepPath, arionPlanItemPath, arionRewritePath, answerWords, blogBodyHtml, blogPatchBody,
  canTellArion, emailPatchBody, clearsWords, heldQuotes, plainCaption, recheckOf, recheckSaid, samePickerTime, socialPatchBody, tellBody, whenBoxOf, TELL_WORDS,
  type DraftKind, type DraftView,
} from "../../../lib/draftPreview";
import { formatInZone, isoToZoneInput, zoneInputToIso } from "../../../lib/agentKnowledge";
import { heldSentences, replaceSentenceInHtml } from "../../../lib/heldEdit";
import { localToIso } from "../../../lib/team";
import { TellArion } from "./TellArion";
import { useTextEntry } from "../../../lib/textEntry";
import type { MockupBrand } from "./DraftPreview";

export interface DraftSaved {
  /** The same changes in Approve's own field names, sent with Approve as well. */
  edits: DecideEdits;
  words: string;
  /** False when the product had no edit route: the changes wait on the card for Approve. */
  saved: boolean;
  /** The draft was held and the product's check on the saved words says it still is (Approve stays off, the words are named). */
  stillHeld?: boolean;
  /** False when `words` is a refusal-shaped line (still held): drawn in rose, not green. */
  ok?: boolean;
  /** The words the product's check named when it is still held (a sentence box shows them again). */
  heldWords?: string | null;
  /** The editor stays open (a held sentence was replaced: the result shows beside it). */
  keepOpen?: boolean;
}

export const SAVED_WORDS = "Saved. The preview shows your changes; approve it when it's ready.";
export const KEPT_FOR_APPROVE_WORDS = "Your changes are kept on this card and go with Approve.";

/** True when the edit route is not there (an older server): the changes then go with Approve. */
function noRoute(err: unknown): boolean {
  const s = statusOfError(err);
  return s === 404 || s === 405;
}

/**
 * The hold, said inside the editor (9 Dec 2026, Codex r8 edit-clears-hold: the editor never said why the draft was held):
 * the reason, and the exact words to take out or reword. Saving checks them again and says what it found.
 */
export function HeldNote({ words }: { words: string }) {
  const quotes = heldQuotes(words);
  return (
    <div className="rounded border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950" role="note" data-held-note>
      <p className="font-semibold">This draft is held. Change the words below, then save: IDA checks them again and the hold clears when nothing trips.</p>
      <p className="mt-1">{words}</p>
      {quotes.length > 0 && (
        <>
          {quotes.length > 1 && <p className="mt-1.5 font-semibold" data-held-count>{quotes.length} places to change, all listed here:</p>}
          <ul className="mt-1.5 list-disc space-y-0.5 pl-5" data-held-words>
            {quotes.map((q) => <li key={q}>Find and change: <mark className="rounded bg-amber-200 px-1">{q}</mark></li>)}
          </ul>
        </>
      )}
      {clearsWords(words) && <p className="mt-1.5" data-held-clears>{clearsWords(words)}</p>}
    </div>
  );
}

export function DraftEditor({ kind, view, brand, onClose, onSaved, row = null, scheduleWhen = "", onScheduleWhen, onAsked, held = null }: {
  kind: DraftKind;
  view: DraftView;
  brand: MockupBrand;
  onClose: () => void;
  onSaved: (s: DraftSaved) => void;
  /** The Needs you row (its plan, its buttons): an ARION draft gets the TellArion boxes. */
  row?: unknown;
  /** An unplanned social post's time on the card ("YYYY-MM-DDTHH:mm", this browser's clock), and its setter. */
  scheduleWhen?: string;
  onScheduleWhen?: (v: string) => void;
  /** ARION took the note: Needs you is read again when this window closes. */
  onAsked?: () => void;
  /** Why the draft is held (the server's words), or null when it is not held. */
  held?: string | null;
}) {
  const arion = useArionTeam();
  const spark = useSparkApi();
  // How the words of the agent email draft arrived (typed or pasted), sent with its save (lib/textEntry.ts).
  const emailEntry = useTextEntry();

  // "When it goes out": a planned post on the business's clock, an unplanned social post on the card's.
  const box = useMemo(() => (row && canTellArion(row, kind) ? whenBoxOf(row, kind) : null), [row, kind]);
  const tell = !!row && canTellArion(row, kind);
  const oldInput = box?.mode === "planned" ? isoToZoneInput(box.plannedAt, box.timeZone) : scheduleWhen;
  const [when, setWhen] = useState(oldInput);
  const changed = !!box && !!when && !samePickerTime(when, oldInput);
  const oldWords = box?.mode === "planned"
    ? formatInZone(box.plannedAt, box.timeZone)
    : oldInput ? formatInZone(localToIso(oldInput), null) : null;
  const movedTo = box?.mode === "planned" && changed ? zoneInputToIso(when, box.timeZone) : null;
  const [done, setDone] = useState<string | null>(null);

  const close = () => { onClose(); if (done) onAsked?.(); };

  /** Save the draft also moves the date: the plan row's, or the card's time for Approve and schedule. */
  const moveDate = async () => {
    if (box?.mode === "planned" && movedTo) await arion.patch(arionPlanItemPath(box.itemId), { planned_at: movedTo });
    if (box?.mode === "schedule" && changed) onScheduleWhen?.(when);
  };
  const ask = async (path: string, note: string): Promise<string> => {
    const out = await arion.post(path, tellBody(note, movedTo));
    if (box?.mode === "schedule" && changed) onScheduleWhen?.(when);
    const words = answerWords(out, TELL_WORDS.line);
    setDone(words);
    return words;
  };
  const heldNote = held ? <HeldNote words={held} /> : null;
  const tellBox: ReactNode = tell ? (
    <TellArion
      box={box}
      when={when}
      onWhen={setWhen}
      oldWords={oldWords}
      changed={changed}
      done={done}
      onRewrite={(note) => ask(arionRewritePath(view.id), note)}
      onKeep={(note) => {
        if (!movedTo) return Promise.reject(new Error(TELL_WORDS.keepNeedsDate));
        return ask(arionKeepPath(view.id), note);
      }}
    />
  ) : null;
  const extra: ReactNode = heldNote || tellBox ? <>{heldNote}{tellBox}</> : null;

  /** One save: the product's PATCH, or, with no route, the changes kept for Approve. */
  const save = async (run: (() => Promise<unknown>) | null, edits: DecideEdits, opts: { keepOpen?: boolean } = {}): Promise<DraftSaved | null> => {
    if (!run) { const s = { edits, words: KEPT_FOR_APPROVE_WORDS, saved: false }; onSaved(s); return s; }
    try {
      await moveDate();
    } catch (err) {
      throw new Error(`The date wasn't moved, so nothing was saved. ${apiErrorMessage(err)}`);
    }
    try {
      const out = await run();
      // A held draft is checked again on the saved words: say what that found (Codex r8 edit-clears-hold).
      const r = recheckOf(out);
      const said = recheckSaid(r, !!held);
      const s: DraftSaved = { edits, words: said ? said.words : SAVED_WORDS, saved: true, ok: said ? said.ok : true, stillHeld: !!held && !!r && r.held, heldWords: r?.held ? r.words : null, ...(opts.keepOpen ? { keepOpen: true } : {}) };
      onSaved(s);
      return s;
    } catch (err) {
      if (noRoute(err)) { const s = { edits, words: KEPT_FOR_APPROVE_WORDS, saved: false }; onSaved(s); return s; }
      throw new Error(`It wasn't saved. ${apiErrorMessage(err)}`);
    }
  };

  if (kind === "social") {
    return (
      <SocialComposerModal
        open
        onClose={close}
        draft={{
          extra: heldNote ? <>{heldNote}{tell ? tellBox : <p className="text-xs text-slate-500">When it goes out is set on the card in Needs you, when you approve it.</p>}</> : extra,
          locked: !!done,
          body: plainCaption(view.body),
          captions: view.captions ? Object.fromEntries(Object.entries(view.captions).map(([k, v]) => [k, plainCaption(v)])) : null,
          channels: view.channels,
          imageUrl: view.imageUrl,
          view,
          brand,
          onSave: async ({ body, perPlatform, channels, textEntry }) => {
            const list = channels.length ? channels : (view.channels as Platform[]);
            const patch = socialPatchBody({ body, perPlatform, channels: list });
            // A channel the composer has no tab for (a Google profile post) keeps its own caption.
            const captions = { ...(view.captions || {}), ...patch.captions };
            // text_entry: how the owner's words arrived (typed or pasted), noted on the draft's origin row.
            const body2 = { body_markdown: patch.body_markdown, captions, ...(textEntry ? { text_entry: textEntry } : {}) };
            await save(() => arion.patch(arionEditPath(view.id), body2), { body: patch.body_markdown, captions });
          },
        }}
      />
    );
  }
  if (kind === "blog") return <BlogDraftEditor view={view} onClose={close} top={heldNote} held={held} extra={tellBox} locked={!!done} onSave={(b, o) => save(() => arion.patch(arionEditPath(view.id), b), { title: b.title, body_html: b.body_html }, o)} />;
  if (kind === "email") {
    return (
      <div className="contents" {...emailEntry.capture}>
      <EmailStudio
        kind="email"
        initial={emailDesignFromDraft(view, brand.name, heldQuotes(held))}
        heldWords={heldQuotes(held)}
        subject={view.subject || ""}
        draftKey={`agent-draft-${view.id}`}
        applyLabel="Save the draft"
        notice={held ? `This draft is held. ${held} Change those words, then save: IDA checks them again.` : null}
        onClose={onClose}
        onUse={async (f) => {
          const typedOrPasted = emailEntry.read();
          const body = { ...emailPatchBody(f), ...(typedOrPasted ? { text_entry: typedOrPasted } : {}) };
          // EmailStudio says a refusal in its own notice line.
          await save(view.editPath ? () => spark.patch(view.editPath!, body) : null, { subject: f.subject, body: f.html });
          onClose();
        }}
      />
      </div>
    );
  }
  return null;
}

/** The post editor (the same TipTap editor as Website > Posts) in a modal, with the title and the search description. */
function BlogDraftEditor({ view, onClose, onSave, extra = null, top = null, locked = false, held = null }: {
  view: DraftView;
  onClose: () => void;
  onSave: (b: { title: string; body_html: string; meta_description: string; text_entry?: import("../../../lib/textEntry").TextEntry }, o?: { keepOpen?: boolean }) => Promise<DraftSaved | null | void>;
  /** Why the draft is held (the server's words): each sentence it names gets its own small box. */
  held?: string | null;
  /** "When it goes out" and "Tell ARION what to change", under the post. */
  extra?: ReactNode;
  /** The hold, said above the title when the draft is held. */
  top?: ReactNode;
  /** Save is off: ARION has the note and this draft is being written again. */
  locked?: boolean;
}) {
  const [title, setTitle] = useState(view.title || "");
  const [html, setHtml] = useState(() => blogBodyHtml(view));
  const [meta, setMeta] = useState(view.metaDescription || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The held sentences, each in its own box (Codex new-builds r3: typing in the whole-post editor replaced the post).
  const [heldNow, setHeldNow] = useState<string | null>(held);
  const [fixes, setFixes] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ ok: boolean; words: string } | null>(null);
  const [editorKey, setEditorKey] = useState(0);
  const boxes = useMemo(() => (heldNow ? heldSentences(html, heldNow) : []), [html, heldNow]);
  // How the words arrived (typed or pasted), sent with the save (lib/textEntry.ts; Terms "IDA Learning").
  const textEntry = useTextEntry();
  /** Replace one held sentence in the body, save, and say what the re-check found right here. */
  const replaceSentence = async (sentence: string) => {
    const next = replaceSentenceInHtml(html, sentence, fixes[sentence] ?? sentence);
    if (next === null) { setResult({ ok: false, words: "That sentence could not be found in the post below. Change it in the full editor instead." }); return; }
    setBusy(true);
    setError(null);
    try {
      const out = await onSave({ ...blogPatchBody({ title, bodyHtml: next, metaDescription: meta }) }, { keepOpen: true });
      setHtml(next);
      setEditorKey((k) => k + 1);
      const s = out || null;
      const cleared = !!s && s.saved && !s.stillHeld;
      setResult(cleared ? { ok: true, words: "Hold cleared" } : { ok: false, words: s && s.stillHeld ? `Still held: ${(s.heldWords || "Something in it still trips one of your rules.").trim()}` : (s?.words || "Saved.") });
      if (s?.stillHeld && s.heldWords) setHeldNow(s.heldWords);
      if (cleared) setHeldNow(null);
    } catch (err) {
      setError((err as Error)?.message || "It wasn't saved. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const go = async () => {
    setBusy(true);
    setError(null);
    try {
      const typedOrPasted = textEntry.read();
      await onSave({ ...blogPatchBody({ title, bodyHtml: html, metaDescription: meta }), ...(typedOrPasted ? { text_entry: typedOrPasted } : {}) });
      onClose();
    } catch (err) {
      setError((err as Error)?.message || "It wasn't saved. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <IadmModal
      open
      onClose={onClose}
      product="arion"
      eyebrow="BLOG POSTS · DRAFT"
      title="Edit the draft"
      subtitle="Saves the draft in Needs you. Approve it there when it's ready."
      size="info"
      footer={
        <>
          <IadmButton variant="ghost" onClick={onClose}>Cancel</IadmButton>
          <IadmButton variant="accent" product="arion" onClick={() => void go()} disabled={busy || locked || !title.trim() || !html.trim()}
            icon={busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
            title="Saves your changes to the draft. It is not approved or published.">
            {busy ? "Saving…" : "Save the draft"}
          </IadmButton>
        </>
      }
    >
      <div className="space-y-4 p-5" data-blog-draft-editor {...textEntry.capture}>
        {top}
        {error && <p className="rounded border border-red-200 bg-red-50 p-2.5 text-xs text-red-700" role="alert">{error}</p>}
        {(boxes.length > 0 || result) && (
          <div className="space-y-2" data-held-sentences>
            {boxes.map(({ quote, sentence }) => (
              <div key={sentence} className="rounded border border-amber-300 bg-white p-2.5" data-held-sentence>
                <label className="block text-xs font-semibold text-slate-700">The sentence that is held
                  <textarea value={fixes[sentence] ?? sentence} onChange={(e) => setFixes((f) => ({ ...f, [sentence]: e.target.value }))} rows={2}
                    className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm font-normal" data-held-sentence-box />
                </label>
                <p className="mt-1 text-[11px] text-slate-600">Held for <mark className="rounded bg-amber-200 px-1">{quote}</mark>. Change it here (or leave it empty to take the sentence out), then press the button: it goes back into the post, is saved and is checked again.</p>
                <div className="mt-1.5">
                  <IadmButton variant="accent" product="arion" onClick={() => void replaceSentence(sentence)} disabled={busy || locked}
                    title="Puts your words in place of this one sentence and saves the draft. It is not approved.">
                    <span data-replace-sentence>Replace this sentence</span>
                  </IadmButton>
                </div>
              </div>
            ))}
            {result && <p className={`text-xs font-semibold ${result.ok ? "text-emerald-800" : "text-rose-700"}`} role={result.ok ? "status" : "alert"} data-hold-result>{result.words}</p>}
          </div>
        )}
        <label className="block text-xs font-semibold text-slate-700">Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm font-normal" />
        </label>
        <label className="block text-xs font-semibold text-slate-700">Search description
          <textarea value={meta} onChange={(e) => setMeta(e.target.value)} rows={2} maxLength={300}
            placeholder="One or two sentences Google can show under the title."
            className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm font-normal" />
          <span className={`mt-0.5 block text-[11px] font-normal ${meta.length > 160 ? "text-amber-700" : "text-slate-500"}`}>
            {meta.length} of about 160 characters Google shows
          </span>
        </label>
        <div>
          <div className="mb-1 text-xs font-semibold text-slate-700">The post</div>
          <PostBodyEditor key={editorKey} value={html} mediaBase="" onChange={setHtml} />
        </div>
        {extra}
      </div>
    </IadmModal>
  );
}

export default DraftEditor;
