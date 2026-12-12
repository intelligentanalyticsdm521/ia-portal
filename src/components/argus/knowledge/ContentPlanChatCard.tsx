// ContentPlanChatCard - the month plan IN Ask IDA's chat (D-IDA-CONTENT-PLAN-NOT-IN-CHAT, 20 Nov 2026).
//
// Brandon, 20 Nov 2026: "I should just be able to tell IDA in the chat to do my posts ... It's literally
// supposed to work just like me working with you or chatgpt or gemini and not have me jump to 100 different
// screens." After his yes on "Plan January?", the turn carries a content_plan part and this card does the
// whole job in the chat, from ARION's own plan API (the Plan tab's calls; the Plan tab stays the full view):
//   1. Progress, never idle: "Planning January 2027: Blog Posts... done, 15 posts. Social Media... planning now".
//   2. The topics: "Topics for January 2027: nothing is written yet", each row with Keep, View (every detail,
//      read-only), Edit and Remove (the Plan tab's PlanRow), and how it follows his direction.
//   3. His Take series: ARION offers 3 to 5 topics (once), he picks 2 or 3 (his rule).
//   4. Write these drafts: the pieces that need his words go first; for each, one at a time, right here: the first
//      draft in full, his notes on it, then its questions (ask-ida-owner-words-1208, 8 Dec 2026: "one article > notes
//      > questions"); his notes and answers are sent and ARION rewrites it, a Take ending with its Take section.
//   5. Every finished draft is a DOCUMENT (approved mockup MOCKUP_PLAN_INTERVIEW_IN_CHAT_2026-11-20 decisions 3 and 6;
//      Brandon 20 Nov 2026: "I just need the article to be like this is done preview it and it pulls up a preview
//      this is unreadable"): one line on top ("12 written, 3 approved, 9 waiting"), then a small card per draft with
//      Preview (opens in the right pane; the whole screen on a phone) and Approve. No draft is drawn in the chat.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, ExternalLink, Loader2, X } from "lucide-react";
import { useAgentKnowledge } from "../../../hooks/useAgentKnowledge";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { formatInZone, keptItems, roleIsBlog, type PlanItem } from "../../../lib/agentKnowledge";
import {
  CHAT_POLL_GIVE_UP_MS, CHAT_POLL_MS, askingRows, draftExcerpt, draftedRows, keptByDefault, ownerPieces, planHeading, pollsNow,
  progressHead, progressLines, roleName, roleTab, takePickWords, takeRows, writeOrder, type PlanRunStatus, type TakeTopics,
} from "../../../lib/contentPlanChat";
import { PlanRow } from "./ContentPlanPanel";
import { DraftDocs } from "./DraftDocs";
import { draftDocKey, monthSummary } from "../../../lib/chatDocuments";
import { useChatPane } from "../../ida/ChatPane";
import { useArionTeam } from "../../../hooks/useTeam";
import { useMockupBrand } from "../../../hooks/useMockupBrand";
import { approvableOf, draftNumbers, weeksToRead, type WaitingLike } from "../../../lib/chatPreview";
import { OWNER_WORDS, articleStart, ownerDraftHtml, ownerSendWords, questionWords, takeEnding } from "../../../lib/ownerWords";
import type { WeekDraft } from "../../../lib/socialHub";
import { CONTENT_CHANGED } from "../../../lib/contentState";

const BTN = "rounded bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40";
const PLAIN = "inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-0.5 text-[11px] text-slate-700 disabled:opacity-40";

/** The first draft as a readable article in the chat (ownerDraftHtml: every word escaped; the owner's places marked). */
const ARTICLE = "max-h-[60vh] overflow-y-auto rounded-lg bg-white px-3 py-2 text-[13px] leading-relaxed text-slate-800 ring-1 ring-slate-200"
  + " [&_h1]:mb-2 [&_h1]:text-[16px] [&_h1]:font-bold [&_h1]:text-slate-900 [&_h2]:mb-1 [&_h2]:mt-3 [&_h2]:text-[14px] [&_h2]:font-bold [&_h2]:text-slate-900"
  + " [&_h3]:mt-2 [&_h3]:font-semibold [&_p]:my-1.5 [&_ul]:my-1.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-1.5 [&_ol]:list-decimal [&_ol]:pl-5"
  + " [&_a]:text-sky-700 [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-slate-300 [&_blockquote]:pl-2 [&_blockquote]:italic"
  + " [&_mark]:my-1 [&_mark]:block [&_mark]:rounded [&_mark]:bg-amber-100 [&_mark]:px-2 [&_mark]:py-1.5 [&_mark]:text-amber-950 [&_mark]:ring-1 [&_mark]:ring-amber-300";

/**
 * One piece that needs the owner's words, in his order (ask-ida-owner-words-1208, 8 Dec 2026: "one article > notes >
 * questions"): the first draft to read, his notes on it, then its questions; one Send for both. The next piece shows
 * only after this one is sent.
 */
/** The first draft as an article, open or one tap away (ask-ida-pass2-1208: "the article stays one tap away"). */
export function FoldedArticle({ md, open: startOpen = false }: { md: string | null | undefined; open?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const html = useMemo(() => ownerDraftHtml(md), [md]);
  if (!md) return <p className="text-[11px] text-slate-600">{OWNER_WORDS.noDraft}</p>;
  return (
    <div data-plan-article-fold={open ? "open" : "closed"}>
      <button type="button" className={PLAIN} onClick={() => setOpen((o) => !o)} aria-expanded={open} data-plan-read-article>{open ? OWNER_WORDS.hideArticle : OWNER_WORDS.readArticle}</button>
      {open && <div className={`mt-1 ${ARTICLE}`} data-plan-first-draft-body dangerouslySetInnerHTML={{ __html: html }} />}
    </div>
  );
}

/**
 * Which card in the chat shows which article (Codex r13 notes-then-answers: the same draft card sat twice in one chat). The
 * chat gives each of its content cards this map; the first card to show an article keeps it open, a later card for the same
 * piece shows it collapsed with "Same draft as above". No map (the bubble, a card on its own): every card shows its own.
 */
export const DraftClaims = createContext<Map<string, string> | null>(null);
export const SAME_DRAFT_WORDS = "Same draft as above.";
export function useFirstShow(itemId: string, cardId: string | undefined, kind: string): boolean {
  const claims = useContext(DraftClaims);
  if (!claims || !cardId) return true;
  const key = `${kind}:${itemId}`;
  const owner = claims.get(key);
  if (owner === undefined) { claims.set(key, cardId); return true; }
  return owner === cardId;
}

/**
 * The first draft IN the chat, whole (Codex r13 take-drafts-readable and ask-again-for-the-article: "Display the complete
 * article text inline", the start with a button to the rest read as a cut-off excerpt when the owner had asked for the
 * article). The same rendering as the card's folded article, open, with Write your notes under it. In a chat that has a
 * Documents panel the article also opens there, for reading beside the chat. Folded (a later piece) it stays one tap away.
 */
export function ArticleStart({ item, open, onNotes, cardId }: { item: PlanItem; open: boolean; onNotes?: () => void; cardId?: string }) {
  const pane = useChatPane();
  const first = useFirstShow(item.item_id, cardId, "first");
  const key = draftDocKey(item);
  const inPane = !!pane && pane.docs.some((d) => d.key === key);
  const html = useMemo(() => ownerDraftHtml(item.first_draft), [item.first_draft]);
  if (item.first_draft && open && !first) {
    return (
      <div data-plan-same-draft>
        <p className="mb-1 text-[11px] text-slate-700">{SAME_DRAFT_WORDS}</p>
        <FoldedArticle md={item.first_draft} open={false} />
        {onNotes && <button type="button" className={`${BTN} mt-1`} onClick={onNotes} data-plan-write-notes>{OWNER_WORDS.writeNotes}</button>}
      </div>
    );
  }
  if (!item.first_draft || !open) return <><FoldedArticle md={item.first_draft} open={open} />{onNotes && <button type="button" className={`${BTN} mt-1`} onClick={onNotes} data-plan-write-notes>{OWNER_WORDS.writeNotes}</button>}</>;
  return (
    <div data-plan-article-start data-plan-article-whole>
      <div className={`${ARTICLE} max-h-none overflow-y-visible`} data-plan-first-draft-body dangerouslySetInnerHTML={{ __html: html }} />
      <div className="mt-1 flex flex-wrap items-center gap-2">
        {onNotes && <button type="button" className={BTN} onClick={onNotes} data-plan-write-notes>{OWNER_WORDS.writeNotes}</button>}
        {pane && inPane && <button type="button" className={PLAIN} onClick={() => pane.open(key)} data-plan-read-whole>{OWNER_WORDS.openInDocuments}</button>}
      </div>
    </div>
  );
}

/** A finished article in the chat (the rewrite with the owner's notes and answers, ask-ida-pass2-1208 item 4). */
export function ArticleBody({ md }: { md: string | null | undefined }) {
  const html = useMemo(() => ownerDraftHtml(md), [md]);
  return md ? <div className={ARTICLE} data-plan-rewrite-body dangerouslySetInnerHTML={{ __html: html }} /> : null;
}

/**
 * The answers the server holds, kept in step with the form: a field the owner has not typed in follows the server
 * (an answer IDA saved from the chat one question at a time shows here too); a field they typed in stays theirs.
 */
function useServerAnswers(qs: ReadonlyArray<{ a: string | null }>) {
  const [answers, setAnswers] = useState<string[]>(() => qs.map((q) => q.a || ""));
  const typed = useRef<Set<number>>(new Set());
  const serverKey = qs.map((q) => q.a || "").join("\u0001");
  useEffect(() => {
    setAnswers((cur) => qs.map((q, i) => (typed.current.has(i) ? cur[i] || "" : q.a || "")));
  }, [serverKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const type = (i: number, v: string) => { typed.current.add(i); setAnswers((a) => qs.map((_, j) => (j === i ? v : a[j] || ""))); };
  return { answers, type };
}

/**
 * The other pieces waiting for the owner's words, each one tap away (ask-ida-pass2-1208 item 3: one at a time is the
 * default order, never a lock; "it shows here after you send the piece below" is gone).
 */
export function OtherPieces({ items, tz, onRead }: { items: PlanItem[]; tz: string | null; onRead: (id: string) => void }) {
  if (!items.length) return null;
  return (
    <ul className="space-y-1" data-plan-other-pieces>
      {items.map((i) => (
        <li key={i.item_id} className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-[12px] ring-1 ring-slate-200" data-content-row="questions">
          <span><b>{i.label ? `${i.label}: ` : ""}{i.topic}</b> · {formatInZone(i.planned_at, tz)} · first draft written, its questions wait for you</span>
          <button type="button" className={PLAIN} onClick={() => onRead(i.item_id)} data-plan-read-now={i.item_id}>{OWNER_WORDS.readNow}</button>
        </li>
      ))}
    </ul>
  );
}

export function QuestionsBox({ item, step, total, tz, busy, onSend, folded = false, cardId }: { item: PlanItem; step: number; total: number; tz: string | null; busy: boolean; onSend: (answers: Array<string | null>, notes: string | null) => void; folded?: boolean; cardId?: string }) {
  const qs = item.questions || [];
  const { answers, type } = useServerAnswers(qs);
  const [notes, setNotes] = useState(() => item.notes || "");
  const filled = answers.filter((a) => a.trim()).length;
  const send = ownerSendWords(filled, qs.length, !!notes.trim());
  // The three parts as tabs, the draft first (Ask IDA pass 5, Codex r6: the article, the notes box and six question boxes
  // made one long scroll; Brandon 20 Nov 2026: no long scrolls, buttons or tabs switch panes). Every part stays in the
  // page (hidden, not removed), so what is typed in one is kept when another is open; Send is always under them.
  // Two tabs, not three (Codex r11 notes-then-answers: the notes and the questions were two steps): the draft, then your notes
  // and answers on one view.
  const [tab, setTab] = useState<"draft" | "words">(folded ? "words" : "draft");
  const tabBtn = (key: "draft" | "words", label: string) => (
    <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
      className={`rounded-md px-2 py-1 text-[11px] font-semibold ${tab === key ? "bg-white text-slate-900 shadow-sm ring-1 ring-amber-300" : "text-slate-700 hover:bg-amber-100"}`} data-plan-tab={key}>{label}</button>
  );
  return (
    <div className="space-y-2 rounded-lg bg-amber-50 p-3 ring-1 ring-amber-200" data-plan-questions={item.item_id}>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-900">Your words, piece {step} of {total}</p>
      <p className="text-xs font-semibold text-slate-900">{item.label ? `${item.label}: ` : ""}{item.topic}</p>
      <p className="text-[11px] text-slate-700">Goes out {formatInZone(item.planned_at, tz)}. Read ARION's first draft, add your notes, then answer what you can (leave any blank). ARION rewrites it with your notes and answers, in your style{takeEnding(item.label)}.</p>
      <div role="tablist" aria-label="Your words" className="flex flex-wrap gap-1" data-plan-tabs>
        {tabBtn("draft", `1. ${OWNER_WORDS.draftHead}`)}
        {tabBtn("words", `2. ${OWNER_WORDS.wordsHead} (${filled} of ${qs.length} answered${notes.trim() ? ", notes written" : ""})`)}
      </div>
      <section aria-label={OWNER_WORDS.draftHead} hidden={tab !== "draft"} data-plan-first-draft>
        <p className="mb-1 text-[11px] font-semibold text-slate-900">1. {OWNER_WORDS.draftHead}</p>
        {/* Write your notes sits under the article's start: one press from the article to the notes and answers (Codex r12). */}
        <ArticleStart item={item} open={!folded} onNotes={() => setTab("words")} cardId={cardId} />
      </section>
      <div hidden={tab !== "words"} className="space-y-2" data-plan-words>
      <label className="block" data-plan-notes>
        <span className="block text-[11px] font-semibold text-slate-900">2. {OWNER_WORDS.notesHead}</span>
        <span className="block text-[11px] text-slate-600">{OWNER_WORDS.notesHint}</span>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs" data-plan-notes-box />
      </label>
      <div data-plan-question-list>
        <p className="text-[11px] font-semibold text-slate-900">{OWNER_WORDS.questionsHead}</p>
        <div className="mt-1 space-y-2">
          {qs.map((q, i) => (
            <label key={i} className="block text-xs text-slate-900" data-plan-question={i}>
              <span className="font-medium">{i + 1}. {questionWords(q.q)}</span>
              <textarea value={answers[i] || ""} onChange={(e) => type(i, e.target.value)} rows={2} className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs" data-plan-answer={i} />
            </label>
          ))}
        </div>
      </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={BTN} disabled={busy || !send.ready} onClick={() => onSend(answers.map((a) => a.trim() || null), notes.trim() || null)} data-plan-send-answers>{busy ? OWNER_WORDS.sending : OWNER_WORDS.send}</button>
        <span className="text-[11px] text-slate-600" data-plan-send-count>{send.count}</span>
      </div>
    </div>
  );
}

export function ContentPlanChatCard({ month, roles }: { month: string; roles: string[] }) {
  const api = useAgentKnowledge();
  const [items, setItems] = useState<Record<string, PlanItem[] | null>>({});
  const [tz, setTz] = useState<string | null>(null);
  const [status, setStatus] = useState<PlanRunStatus | null>(null);
  const [earlyNote, setEarlyNote] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [kept, setKept] = useState<Record<string, boolean>>({});
  const [takes, setTakes] = useState<TakeTopics | null>(null);
  const [picks, setPicks] = useState<number[]>([]);
  const [offering, setOffering] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [gaveUp, setGaveUp] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);
  const alive = useRef(true);
  const offered = useRef(false);
  // The previews' extra reads (D-IDA-NOT-A-REAL-CHAT): Needs you's rows and Social Hub's weeks, by draft id.
  const team = useArionTeam();
  const brand = useMockupBrand();
  const [waitingRows, setWaitingRows] = useState<Record<string, WaitingLike>>({});
  const [weekDrafts, setWeekDrafts] = useState<Record<string, WeekDraft>>({});
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const all = useMemo(() => roles.flatMap((r) => items[r] || []), [roles, items]);
  const blogItems = items["arion.blog"] || [];
  // Take topics not switched on (no table yet): nothing waits for a pick, as the server holds nothing then.
  const takesPicked = takes?.ready === false || !!takes?.picked?.length || takeRows(blogItems).length === 0;

  const read = useCallback(async () => {
    const out = await Promise.all(roles.map((r) => api.plan(r, month, { withDrafts: true })));
    if (!alive.current) return;
    const next: Record<string, PlanItem[]> = {};
    roles.forEach((r, i) => { next[r] = out[i].items; });
    setItems(next);
    setStatus(out.find((o) => o.planning)?.planning || null);
    setEarlyNote(out.find((o) => o.earlyNote)?.earlyNote || null);
    const zone = out.find((o) => o.timeZone)?.timeZone || null;
    if (zone) setTz((t) => t || zone);
    setLoadError(null);
  }, [api, roles, month]);

  // Read once, then every few seconds while something moves (planning, writing, rewriting).
  useEffect(() => {
    if (!api.ready) return;
    read().catch((err) => setLoadError(`I couldn't read the plan just now. ${apiErrorMessage(err)}`));
  }, [api.ready, read]);
  // Another card in this chat changed a row (an answer saved from the chat one question at a time): read again.
  useEffect(() => {
    if (!api.ready) return undefined;
    const again = () => { void read().catch(() => undefined); };
    window.addEventListener(CONTENT_CHANGED, again);
    return () => window.removeEventListener(CONTENT_CHANGED, again);
  }, [api.ready, read]);
  const moving = pollsNow(status, all);
  useEffect(() => {
    if (!moving) return;
    const started = Date.now();
    const id = setInterval(() => {
      if (Date.now() - started > CHAT_POLL_GIVE_UP_MS) { clearInterval(id); setGaveUp(true); return; }
      read().catch(() => undefined);
    }, CHAT_POLL_MS);
    const tick = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => { clearInterval(id); clearInterval(tick); };
  }, [moving, read]);

  // New rows start kept (Take rows wait for their topic).
  useEffect(() => {
    setKept((k) => {
      const next = { ...k };
      for (const id of keptByDefault(all, takesPicked)) if (!(id in next)) next[id] = true;
      return next;
    });
  }, [all, takesPicked]);

  // His Take series: read the kept offer; ask ARION for 3 to 5 topics once the blog plan has Take rows.
  const takeSlots = takeRows(blogItems).length;
  useEffect(() => {
    if (!api.ready || !roles.includes("arion.blog") || status?.running || takeSlots === 0 || offered.current) return;
    offered.current = true;
    void (async () => {
      try {
        let t = await api.takeTopics(month);
        if (t.ready && !t.options.length) { setOffering(true); t = await api.offerTakeTopics(month); }
        if (alive.current) { setTakes(t); setPicks(t.picked || []); }
      } catch (err) {
        if (alive.current) setError(`ARION couldn't suggest your Take topics just now. ${apiErrorMessage(err)}`);
      } finally { if (alive.current) setOffering(false); }
    })();
  }, [api, roles, month, status?.running, takeSlots]);

  const sent = all.filter((i) => i.status !== "proposed").map((i) => i.item_id);
  const started = sent.length > 0;

  const write = async (ids: string[]) => {
    if (!ids.length) return;
    setBusy("write"); setError(null); setNote(null);
    try {
      const out = await api.write(writeOrder(ids, all));
      setNote([out.started ? `ARION is writing ${out.started} ${out.started === 1 ? "draft" : "drafts"} now, the ones that need your words first. Their questions show here.` : "", ...out.held].filter(Boolean).join(" "));
      await read();
    } catch (err) {
      setError(`Nothing was written. ${apiErrorMessage(err)}`);
    } finally { setBusy(null); }
  };

  const patch = async (item: PlanItem, change: { topic?: string; keyword?: string; planned_at?: string; remove?: boolean }) => {
    setBusy(item.item_id); setError(null);
    try { await api.patchItem(item.item_id, change); await read(); return true; } catch (err) { setError(apiErrorMessage(err)); return false; } finally { setBusy(null); }
  };

  const pick = async () => {
    setBusy("takes"); setError(null);
    try {
      const out = await api.pickTakeTopics(month, picks);
      setTakes((t) => (t ? { ...t, picked: picks } : t));
      await read();
      // He already said Write these drafts: his Take pieces start now, with their questions here.
      if (started) {
        const ids = takeRows(out.items).map((i) => i.item_id);
        if (ids.length) await write(ids);
      }
    } catch (err) { setError(apiErrorMessage(err)); } finally { setBusy(null); }
  };

  const answer = async (item: PlanItem, answers: Array<string | null>, notes: string | null) => {
    setBusy(item.item_id); setError(null);
    try {
      await api.answer(item.item_id, answers, notes);
      setNote(`Thanks. ARION is rewriting it with your ${notes ? "notes and answers" : "answers"} now; it shows here when it's done.`);
      window.dispatchEvent(new CustomEvent(CONTENT_CHANGED, { detail: item.item_id }));
      await read();
    } catch (err) { setError(apiErrorMessage(err)); } finally { setBusy(null); }
  };

  const approve = async (item: PlanItem) => {
    if (!item.output_id) return;
    setBusy(item.item_id); setError(null);
    try { await api.approveDraft(item.output_id); await read(); } catch (err) { setError(`It wasn't approved. ${apiErrorMessage(err)}`); } finally { setBusy(null); }
  };

  const loaded = roles.every((r) => items[r]);
  // Before the first read: "reading", never "nothing planned yet" (20 Nov re-click: ARION was restarting, 20 s).
  const lines = loaded || loadError
    ? progressLines(roles, status, items)
    : roles.map((r) => ({ roleKey: r, name: roleName(r), state: "waiting" as const, text: `${roleName(r)}... reading the plan` }));
  const toWrite = all.filter((i) => kept[i.item_id] && keptByDefault(all, takesPicked).includes(i.item_id)).map((i) => i.item_id);
  const asking = askingRows(all);
  const pieces = ownerPieces(all, sent);
  const ordered = asking.length ? writeOrder(asking.map((i) => i.item_id), all).map((id) => all.find((i) => i.item_id === id)!) : [];
  // The owner may read any waiting piece first (Read it now); the writing order is only the default.
  const current = ordered.find((i) => i.item_id === focus) || ordered[0] || null;
  const drafts = draftedRows(all);
  const pickWords = takePickWords(picks.length);
  const numbered = draftNumbers(drafts);
  const waitingYes = approvableOf(drafts);
  // Read the previews' rows again when a draft is written, changed or decided (not on every poll).
  const draftsKey = drafts.map((d) => `${d.output_id}:${d.draft_status}`).join(",");
  useEffect(() => {
    if (!drafts.length) return;
    let live = true;
    if (team.ready) {
      void team.waiting().then((rows) => {
        if (!live) return;
        const next: Record<string, WaitingLike> = {};
        for (const r of rows as WaitingLike[]) if (r && r.id != null) next[String(r.id).toLowerCase()] = r;
        setWaitingRows(next);
      }).catch(() => undefined);
    }
    if (api.ready) {
      const weeks = weeksToRead(month, drafts);
      void Promise.all(weeks.map((w) => api.socialWeek(w).catch(() => null))).then((ws) => {
        if (!live) return;
        const next: Record<string, WeekDraft> = {};
        for (const w of ws) for (const d of w?.drafts || []) if (d.outputId) next[d.outputId.toLowerCase()] = d;
        setWeekDrafts(next);
      });
    }
    return () => { live = false; };
  }, [draftsKey, team.ready, api.ready, month]); // eslint-disable-line react-hooks/exhaustive-deps

  const approveAll = async () => {
    setBusy("approve-all"); setError(null); setNote(null);
    let ok = 0; const failed: string[] = [];
    for (const d of waitingYes) {
      try { await api.approveDraft(d.output_id!); ok += 1; } catch (err) { failed.push(`${d.draft_title || d.topic}: ${apiErrorMessage(err)}`); }
    }
    setNote(`Approved ${ok} of ${waitingYes.length}. Each goes out on its planned date.${failed.length ? ` Not approved: ${failed.join("; ")}` : ""}`);
    try { await read(); } catch { /* the next poll reads it */ } finally { setBusy(null); }
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white px-3 py-3 text-[13px] text-slate-800" data-do-part="content_plan" data-tour="ida-content-plan-card">
      <div role="status" aria-live="polite" data-plan-progress-lines>
        <p className="text-[13px] font-bold text-slate-900">{progressHead(month, lines)}{moving && status?.running ? ` (${seconds} s)` : ""}</p>
        <ul className="mt-1 space-y-0.5 text-[12px]">
          {lines.map((l) => (
            <li key={l.roleKey} className="flex items-start gap-1.5" data-plan-line={l.state}>
              {(l.state === "planning" || l.state === "waiting") && <Loader2 className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 animate-spin text-sky-700" aria-hidden />}
              {l.state === "done" && <Check className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-emerald-700" aria-hidden />}
              {(l.state === "failed" || l.state === "none") && <X className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-rose-700" aria-hidden />}
              <span>{l.text}</span>
            </li>
          ))}
        </ul>
        {status?.running && <p className="mt-1 text-[11px] text-slate-600">A month takes a minute or two for each. You can keep chatting; the plan shows here when it lands.</p>}
        {lines.some((l) => l.state === "none") && !status?.running && loaded && <p className="mt-1 text-[11px] text-slate-600">Ask me again to plan it and I'll start it here.</p>}
      </div>

      {loadError && <p className="rounded bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-rose-200" role="alert">{loadError}</p>}
      {error && <p className="rounded bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-rose-200" role="alert">{error}</p>}

      {/* His Take series: 3 to 5 topics, he picks 2 or 3. */}
      {takeSlots > 0 && (offering || (takes && takes.options.length > 0 && !takes.picked)) && (
        <div className="space-y-2 rounded-lg bg-sky-50 p-3 ring-1 ring-sky-200" data-plan-take-topics>
          <p className="text-xs font-semibold text-slate-900">{takes?.label || takeRows(blogItems)[0]?.label || "Your Take"}: pick 2 or 3 topics</p>
          {offering ? (
            <p className="flex items-center gap-1.5 text-[11px] text-slate-700"><Loader2 className="h-3.5 w-3.5 animate-spin" />ARION is choosing 3 to 5 topics for you...</p>
          ) : (
            <>
              <ul className="space-y-1.5">
                {takes!.options.map((o, i) => (
                  <li key={i}>
                    <label className="flex items-start gap-2 text-xs">
                      <input type="checkbox" checked={picks.includes(i)} onChange={(e) => setPicks((p) => (e.target.checked ? [...p, i] : p.filter((x) => x !== i)))} className="mt-0.5 h-3.5 w-3.5" data-plan-take-option={i} />
                      <span><b className="text-slate-900">{o.title}</b>{o.angle && <span className="block text-[11px] text-slate-700">{o.angle}</span>}</span>
                    </label>
                  </li>
                ))}
              </ul>
              <button type="button" className={BTN} disabled={!pickWords.ok || busy !== null} onClick={() => void pick()} data-plan-take-use>{busy === "takes" ? "Saving..." : pickWords.words}</button>
            </>
          )}
        </div>
      )}

      {/* The topics: nothing is written yet. */}
      {loaded && all.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-900" data-plan-heading>{planHeading(month, all)}</p>
          {earlyNote && <p className="rounded bg-sky-50 px-2 py-1.5 text-[12px] font-semibold text-sky-900 ring-1 ring-sky-200" data-plan-early-note>{earlyNote}</p>}
          {roles.map((r) => {
            // A written piece is a document card below, not a topic row here too (one thing, once).
            const list = keptItems(items[r] || []).filter((i) => i.status !== "drafted");
            const writtenHere = keptItems(items[r] || []).length - list.length;
            if (!list.length && !writtenHere) return null;
            return (
              <div key={r}>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{roleName(r)} · {list.length ? `${list.length} ${list.length === 1 ? "topic" : "topics"} still to write` : `all ${writtenHere} written`} · <Link to={roleTab(r, "plan")} className="normal-case text-sky-700 underline">Open the full plan</Link></p>
                <ul className={list.length ? "divide-y divide-slate-100 rounded-lg bg-white px-2 ring-1 ring-slate-200" : "hidden"}>
                  {list.map((i) => {
                    const waitsForTopic = i.status === "proposed" && !takesPicked && takeRows([i]).length > 0;
                    return (
                      <PlanRow
                        key={i.item_id}
                        item={i}
                        tz={tz}
                        blog={roleIsBlog(r)}
                        editable={i.status === "proposed"}
                        busy={busy !== null}
                        onSave={(p) => patch(i, p)}
                        onRemove={() => void patch(i, { remove: true })}
                        kept={i.status === "proposed" ? !!kept[i.item_id] && !waitsForTopic : undefined}
                        onKeep={i.status === "proposed" && !waitsForTopic ? (v) => setKept((k) => ({ ...k, [i.item_id]: v })) : undefined}
                        note={waitsForTopic ? "Its topic is yours to pick above; it is written once you pick." : null}
                      />
                    );
                  })}
                </ul>
              </div>
            );
          })}
          {toWrite.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={BTN} disabled={busy !== null || !!status?.running} onClick={() => void write(toWrite)} data-plan-chat-write>
                {busy === "write" ? "Sending..." : `Write these drafts (${toWrite.length})`}
              </button>
              <span className="text-[11px] text-slate-600">Untick Keep on any you don't want written now. Pieces that need your words come first, and their questions show here.</span>
            </div>
          )}
        </div>
      )}

      {note && <p className="rounded bg-sky-50 px-3 py-2 text-xs text-slate-800 ring-1 ring-sky-200" role="status" data-plan-note-line>{note}</p>}

      {/* The pieces that need his words: one at a time, asked here. */}
      {current && (
        <QuestionsBox key={current.item_id} item={current} step={Math.max(1, pieces.findIndex((p) => p.item_id === current.item_id) + 1)} total={Math.max(pieces.length, asking.length)} tz={tz} busy={busy !== null} onSend={(a, n) => void answer(current, a, n)} />
      )}
      {current && <OtherPieces items={ordered.filter((i) => i.item_id !== current.item_id)} tz={tz} onRead={setFocus} />}
      {!current && pieces.some((p) => p.status === "approved" || p.status === "drafting") && (
        <p className="flex items-center gap-1.5 text-[12px] text-slate-700" role="status" data-plan-owner-working>
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />{(() => {
            // A piece whose answers were sent is being REWRITTEN, not asked (ask-ida-pass2-1208 item 4).
            const p = pieces.find((x) => x.status === "drafting") || pieces.find((x) => x.status === "approved");
            return p && (p.questions || []).some((q) => q.a) ? `ARION is rewriting ${p.topic} with your notes and answers. It shows here when it's done.` : `ARION is drafting ${p?.topic || "the next piece"} and writing your questions. They show here in a minute or two.`;
          })()}
        </p>
      )}
      {all.some((i) => i.status === "drafting" && !i.owner_input) && (
        <p className="text-[11px] text-slate-600" role="status">Writing: {all.filter((i) => i.status === "drafting" && !i.owner_input).map((i) => i.topic).join(", ")}</p>
      )}

      {/* Every finished draft, for his yes. */}
      {drafts.length > 0 && (
        <div className="space-y-2" data-plan-written>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-bold text-slate-900" data-plan-month-summary>{monthSummary(drafts)}</p>
            {waitingYes.length > 1 && (
              <button type="button" className="rounded bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-40" disabled={busy !== null} onClick={() => void approveAll()} data-plan-approve-all>
                {busy === "approve-all" ? "Approving..." : `Approve all ${waitingYes.length}`}
              </button>
            )}
          </div>
          <DraftDocs
            drafts={numbered} tz={tz}
            waitingOf={(d) => (d.output_id ? waitingRows[d.output_id.toLowerCase()] || null : null)}
            weekOf={(d) => (d.output_id ? weekDrafts[d.output_id.toLowerCase()] || null : null)}
            brand={brand} busy={busy !== null} onApprove={(d) => void approve(d)}
            loadPreview={team.ready ? (path) => team.post(path, {}) : undefined}
            changeHref={(d) => roleTab(d.role_key || "arion.blog", "needs")}
          />
        </div>
      )}
      {all.filter((i) => i.status === "failed").map((i) => (
        <p key={i.item_id} className="text-[11px] text-rose-700" role="alert">{i.topic}: couldn't write it. {i.error || ""}</p>
      ))}
      {gaveUp && <p className="text-[11px] text-slate-600">This is taking longer than usual. Everything still lands here and on the Plan tab as it is done.</p>}
    </div>
  );
}

export default ContentPlanChatCard;
