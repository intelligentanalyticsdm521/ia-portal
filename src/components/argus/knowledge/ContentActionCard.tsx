// ContentActionCard - what the owner asked for in plain words, done in the chat (D-IDA-NOT-A-REAL-CHAT, 20 Nov 2026).
//
// Brandon, 20 Nov 2026: "Those chats are supposed to work just fucking like chatgpt and claude chats." He types
// "approve the social ones", "make the Dec 8 post shorter", "move the Take to Dec 10", "drop the SMS one", "show me the
// referral program post"; IDA's model (LUMEN contentChat.js) names the rows and the chat does it HERE, once, with the
// owner's own sign-in, through the same ARION owner routes the buttons use:
//   approve    Needs you's Approve (each goes out on its planned date)
//   change     Tell ARION what to change (the Needs you editor's Rewrite), then the new version shows here
//   move       the plan row's new day (same time of day)
//   remove     a topic leaves the plan; a written draft is skipped
//   write      Write these drafts (pieces that need the owner's words ask their questions here first)
//   answer     answers given in the chat are SAVED into the piece's answers (the same ones its form shows); only the
//              form's Send my notes and answers sends them to ARION for the rewrite (ask-ida-pass2-1208)
//   questions  a piece's questions (its article one tap away), or ONE question asked in the chat (ask-ida-pass2-1208)
//   show       those drafts: each written draft's ARTICLE in the chat (the first open, the others one tap away), with
//              its document card (ask-ida-pass3-1208, Codex 8 Dec 2026: "put the lawn science article in the chat so I
//              can read it" drew only a Preview card)
// Then each draft named shows as its document card (DraftDocs: Preview opens it in the right pane), with the result in words. Done once: a reload shows
// the result again, never does it twice.
//
// D-IDA-WRITE-NEVER-STARTED (7 Dec 2026, IA production): Brandon asked IDA to write his two Take articles; ARION held
// both (Take topics never picked), the card said "Sent to ARION to write: 0 of 2." and nothing moved for 20+ minutes.
// Now a write is sent as the owner's ask (asked: a Take takes its offered topic and is written), the card says how many
// ARION STARTED or "Nothing was started" with why, and reads again while any of its rows waits or is being written
// (also after a reload) until each is a draft, its questions, or a failure in plain words. A piece that needs the
// owner's words shows its first draft and questions right here, answered in the chat.
//
// ask-ida-pass2-1208 (Codex 8 Dec 2026): the piece the owner names is drawn first and any other is one tap away (Read
// it now); after Send my notes and answers the card says ARION is still rewriting and, when it is done, draws the new
// version in full with its notes and answers marked used; the rows' state on the server wins over any words this card
// kept ("Nothing was started" never sits beside a written piece); a new piece names its plan day with Change the date.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, Check, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useAgentKnowledge } from "../../../hooks/useAgentKnowledge";
import { usePreviewSources } from "../../../hooks/usePreviewSources";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { arionRewritePath, tellBody } from "../../../lib/draftPreview";
import { draftNumbers } from "../../../lib/chatPreview";
import {
  CONTENT_CHANGED, putItOnWords, actionDoneWords, actionErrorWords, actionIsFresh, actionLineNow, answerSavedWords, askingOrder, mergeAnswers, movedIso, needsPress, notNowWords,
  plannedAtOf, pressWords, rowStateWords, usedWords, writeResultNow, writeSplit, writingRows, bodyMark, rewriteOutcome, SAME_WORDS_LINE, OFFER_FIX_LABEL, OFFER_FIX_ROUTE, OFFER_FIX_WORDS, offerFixOf,
} from "../../../lib/contentState";
import { OWNER_WORDS, ownerPieceStep, questionWords, rewriteWaitWords } from "../../../lib/ownerWords";
import { writeOrder } from "../../../lib/contentPlanChat";
import { formatInZone, type PlanItem } from "../../../lib/agentKnowledge";
import type { ContentActionKind } from "../../../lib/argusDo";
import { DraftDocs } from "./DraftDocs";
import { docRows } from "../../../lib/chatDocuments";
import { ArticleBody, FoldedArticle, OtherPieces, QuestionsBox, SAME_DRAFT_WORDS, useFirstShow } from "./ContentPlanChatCard";

const DONE_KEY = (id: string) => `ida.contentAction.${id}`;
const readDone = (id: string): string | null => { try { return window.localStorage.getItem(DONE_KEY(id)); } catch { return null; } };
const saveDone = (id: string, words: string) => { try { window.localStorage.setItem(DONE_KEY(id), words); } catch { /* the result still shows */ } };
// The rows whose notes and answers THIS card sent: their rewrite is drawn here in full when ARION is done (and after a reload).
const SENT_KEY = (id: string) => `ida.contentSent.${id}`;
const readSent = (id: string): string[] => { try { return (window.localStorage.getItem(SENT_KEY(id)) || "").split(",").filter(Boolean); } catch { return []; } };
const saveSent = (id: string, ids: string[]) => { try { window.localStorage.setItem(SENT_KEY(id), ids.join(",")); } catch { /* shown while this tab is open */ } };
// The words each sent row had when Send was pressed (bodyMark): a rewrite is only called one when the words changed.
const MARK_KEY = (id: string) => `ida.contentSentMark.${id}`;
const readMarks = (id: string): Record<string, string> => { try { return JSON.parse(window.localStorage.getItem(MARK_KEY(id)) || "{}") || {}; } catch { return {}; } };
const saveMarks = (id: string, m: Record<string, string>) => { try { window.localStorage.setItem(MARK_KEY(id), JSON.stringify(m)); } catch { /* shown while this tab is open */ } };
const POLL_MS = 5_000;
const POLL_GIVE_UP_MS = 4 * 60_000;
/** A write: each piece is researched and written one at a time (a Take's first draft and questions take minutes). */
const WRITE_POLL_GIVE_UP_MS = 30 * 60_000;
const PLAIN = "inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-0.5 text-[11px] text-slate-700 disabled:opacity-40";
const changed = (itemId: string) => { try { window.dispatchEvent(new CustomEvent(CONTENT_CHANGED, { detail: itemId })); } catch { /* the next read shows it */ } };

export interface ContentActionProps {
  id: string; month: string; roles: string[]; action: ContentActionKind; items: string[]; refs: string[];
  change: string | null; date: string | null; answers: string[] | null; words: string;
  /** When IDA made this card (ISO); a card drawn after ACTION_FRESH_MS only shows its rows. */
  at?: string | null;
  /** action draft: ONE new blog piece on this topic (POST /arion/content-plan/piece), never another planned row. */
  topic?: string | null;
  ownerInput?: boolean;
  /** action draft: NOT put on the plan (J4, 9 Dec 2026, "Leave it off, ask"); date = the day its Put it on button offers. */
  unplaced?: boolean;
  /** action draft: ONE social post, not a blog piece (J4 social, 9 Dec 2026), on the networks the owner named. */
  role?: "arion.social"; channels?: string[];
  /** action questions: the ONE question IDA asks in the chat (1-based); action answer: the question it answers. */
  question?: number | null;
  /** action answer: saved, never sent (LUMEN sends it; an answer card from the chat is always kept either way). */
  keep?: boolean;
  /** action answer: the owner's notes, saved into the piece's notes box with keep, never sent (ask-ida-pass4-1208). */
  notes?: string | null;
  /** action show: the pieces as small document cards only (Ask IDA pass 5: the waiting list, this month's posts). */
  list?: boolean;
}

const PIECE_KEY = (id: string) => `ida.contentPiece.${id}`;
const readPiece = (id: string): string | null => { try { return window.localStorage.getItem(PIECE_KEY(id)); } catch { return null; } };
const savePiece = (id: string, itemId: string) => { try { window.localStorage.setItem(PIECE_KEY(id), itemId); } catch { /* the card still shows it now */ } };

export function ContentActionCard(p: ContentActionProps) {
  const api = useAgentKnowledge();
  const act = String(p.action);
  const asks = act === "questions";
  const [rows, setRows] = useState<PlanItem[] | null>(null);
  const [tz, setTz] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(() => readDone(p.id));
  const [working, setWorking] = useState(false);
  const [waitingFor, setWaitingFor] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [nothingStarted, setNothingStarted] = useState(false);
  const [gaveUp, setGaveUp] = useState(false);
  const [sent, setSent] = useState<string[]>(() => readSent(p.id));
  const [marks, setMarks] = useState<Record<string, string>>(() => readMarks(p.id));
  const [focus, setFocus] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  // The rows this card sent to ARION to be written: the Documents panel calls those new from this request, the rest were already there.
  const [startedIds, setStartedIds] = useState<string[]>([]);
  // action draft: the row ARION made for this card's topic (kept so a reload shows the same row).
  const [piece, setPiece] = useState<{ id: string; month: string } | null>(() => {
    const kept = p.action === "draft" || p.action === "add" ? readPiece(p.id) : null;
    const [id, month] = (kept || "").split("|");
    return id ? { id, month: month || p.month } : null;
  });
  const ownRow = p.action === "draft" || p.action === "add";
  const itemIds = useMemo(() => (ownRow ? (piece ? [piece.id] : []) : p.items), [ownRow, p.items, piece]);
  const planMonth = ownRow && piece ? piece.month : p.month;
  const ran = useRef(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const read = useCallback(async () => {
    const out = await Promise.all(p.roles.map((r) => api.plan(r, planMonth, { withDrafts: true })));
    const all = out.flatMap((o) => o.items);
    const zone = out.find((o) => o.timeZone)?.timeZone || null;
    if (alive.current) { setRows(all); if (zone) setTz(zone); }
    return all;
  }, [api, p.roles, planMonth]);
  // action draft: read its own row (in its own month) as soon as ARION has made it, and after a reload.
  useEffect(() => { if (piece && api.ready) void read().catch(() => undefined); }, [piece?.id, read]); // eslint-disable-line react-hooks/exhaustive-deps
  // Another card in this chat changed a row (an answer saved from the chat): read again, so every card agrees.
  useEffect(() => {
    if (!api.ready) return undefined;
    const again = () => { void read().catch(() => undefined); };
    window.addEventListener(CONTENT_CHANGED, again);
    return () => window.removeEventListener(CONTENT_CHANGED, again);
  }, [api.ready, read]);

  // Do it once (a reload reads the result kept for this card). Approve and Take out wait for the owner's press
  // (test bank B8/B9, 8 Dec 2026: an approve ran by itself as the card was drawn; "clear them off my list" took out
  // two unapproved posts with no confirm).
  useEffect(() => {
    if (!api.ready || ran.current) return;
    ran.current = true;
    void (async () => {
      let all: PlanItem[] = [];
      try { all = await read(); } catch (err) { setResult(`I couldn't read the plan just now. ${apiErrorMessage(err)}`); return; }
      if (readDone(p.id) || p.action === "show" || asks) return;
      // Drawn later (another browser, another day): the rows show as they are; the ask is never done twice.
      if (!actionIsFresh(p.at)) return;
      if (needsPress(p.action)) { if (alive.current) setConfirming(true); return; }
      await runAsk(all);
    })();
  }, [api.ready]); // eslint-disable-line react-hooks/exhaustive-deps

  // The rewrite door (Needs you's "Tell ARION what to change"), through ARION's owner route.
  const sources = usePreviewSources(p.month, useMemo(() => (rows || []).filter((i) => itemIds.includes(i.item_id) && i.status === "drafted"), [rows, itemIds]));
  const postRewrite = async (outputId: string, note: string) => sources.team.post(arionRewritePath(outputId), tellBody(note, null));

  // The ask itself, once: at once for most, after the owner's press for approve and take out.
  const runAsk = async (all: PlanItem[]) => {
    setWorking(true);
    const mine = p.items.map((id) => all.find((i) => i.item_id === id)).filter((i): i is PlanItem => !!i);
    let ok = 0; const failed: string[] = []; const wait: Record<string, string> = {};
    const already = { ready: 0, moving: 0 };
    const name = (i: PlanItem) => i.draft_title || i.topic;
    try {
      if (p.action === "add") {
        // The owner's chosen topic onto the plan (test bank B15): its own row, by its title; nothing written yet.
        const out = await api.piece(p.topic || "", p.ownerInput !== false, false, plannedAtOf(p.date));
        if (out.itemId) { const month = out.month || p.month; savePiece(p.id, `${out.itemId}|${month}`); if (alive.current) setPiece({ id: out.itemId, month }); }
        const words = out.itemId ? `Added to your blog plan: ${p.topic}. Nothing is written yet; say write it when you want it.` : ["Not added.", ...(out.held.length ? out.held : ["ARION couldn't add it just now."]).map((f) => `Not done: ${f}`)].join(" ");
        saveDone(p.id, words);
        if (alive.current) { setResult(words); setWorking(false); setNothingStarted(!out.itemId); }
        return;
      }
      if (p.action === "draft") {
        // ONE piece on the owner's topic: its own row, written now (its first draft and questions show here), on the
        // plan day IDA named in the chat (ask-ida-pass2-1208 item 8).
        const out = await api.piece(p.topic || "", p.ownerInput !== false, true, plannedAtOf(p.date), p.unplaced !== true, p.role === "arion.social" ? { role: "arion.social", channels: p.channels || [] } : undefined);
        if (out.itemId) { const month = out.month || p.month; savePiece(p.id, `${out.itemId}|${month}`); if (alive.current) setPiece({ id: out.itemId, month }); }
        ok = out.started; failed.push(...out.held);
        if (!out.itemId && !failed.length) failed.push("ARION couldn't make it just now.");
        const words = ok > 0 ? `ARION started your ${p.role === "arion.social" ? "social post" : "blog post"}: ${p.topic}.${p.ownerInput !== false ? " Its first draft and your questions show here in a minute or two." : ""}` : ["Nothing was started.", ...failed.map((f) => `Not done: ${f}`)].join(" ");
        saveDone(p.id, words);
        if (alive.current) { setResult(words); setWorking(false); setNothingStarted(ok === 0); }
        return;
      }
      if (p.action === "write") {
        // Only rows still to write go to ARION; a piece at its first draft is ready here (ask-ida-owner-words-1208).
        const split = writeSplit(mine);
        already.ready = split.ready.length; already.moving = split.moving.length;
        if (split.send.length) {
          setStartedIds(split.send.map((i) => i.item_id));
          // The owner asked in words: a Take row takes its offered topic and is written (never held silently).
          const out = await api.write(writeOrder(split.send.map((i) => i.item_id), all), { asked: true });
          ok = out.started; failed.push(...out.held);
        }
      } else if (p.action === "answer") {
        // Answers given in the chat are SAVED into the piece's answers, never sent (ask-ida-pass2-1208 items 1 and 2):
        // a plain chat message is never a card answer, and only the form's Send my notes and answers sends them.
        const i = mine[0];
        if (!i || i.status !== "questions") failed.push(i ? `${name(i)}: it isn't waiting for your answers any more.` : "That piece isn't on your plan any more.");
        else {
          try {
            // ask-ida-pass4-1208 (bank c05#2): the owner's notes ride along into the piece's notes box (null keeps the saved ones).
            await api.answer(i.item_id, mergeAnswers(i.questions || [], p.answers || []), p.notes || null, true);
            ok = 1;
            changed(i.item_id);
          } catch (err) { failed.push(`${name(i)}: ${actionErrorWords(apiErrorMessage(err))}`); }
        }
        const n = (p.answers || []).filter((a) => a && a.trim()).length;
        const words = ok ? `Saved ${answerSavedWords(p.question || null, n, !!p.notes)}. Nothing is sent until you press Send my notes and answers.` : failed.map((f) => `Not saved: ${f}`).join(" ");
        saveDone(p.id, words);
        if (alive.current) { setResult(words); setWorking(false); setNothingStarted(!ok); }
        try { await read(); } catch { /* shown on the next read */ }
        return;
      } else {
        for (const i of mine) {
          try {
            if (p.action === "approve") {
              if (i.draft_status !== "pending" || !i.output_id) { failed.push(`${name(i)}: it isn't waiting for your yes.`); continue; }
              await api.approveDraft(i.output_id);
            } else if (p.action === "change") {
              if (!i.output_id || !p.change) { failed.push(`${name(i)}: it isn't written yet.`); continue; }
              await postRewrite(i.output_id, p.change);
              wait[i.item_id] = i.output_id;
            } else if (p.action === "move") {
              const at = p.date ? movedIso(i.planned_at, p.date) : null;
              if (!at) { failed.push(`${name(i)}: no new date.`); continue; }
              await api.patchItem(i.item_id, { planned_at: at });
            } else if (p.action === "remove") {
              if (i.output_id && i.status === "drafted") await api.skipDraft(i.output_id);
              else await api.patchItem(i.item_id, { remove: true });
            }
            ok += 1;
          } catch (err) { failed.push(`${name(i)}: ${actionErrorWords(apiErrorMessage(err))}`); }
        }
      }
    } catch (err) { failed.push(actionErrorWords(apiErrorMessage(err))); }
    const words = actionDoneWords(p.action, ok, failed, mine.length || p.items.length, already);
    saveDone(p.id, words);
    if (alive.current) { setResult(words); setWaitingFor(wait); setWorking(false); setNothingStarted(ok === 0 && failed.length > 0 && already.ready === 0); }
    try { await read(); } catch { /* shown on the next read */ }
  };
  const [confirming, setConfirming] = useState(false);
  const notNow = () => { const w = notNowWords(p.action); saveDone(p.id, w); setConfirming(false); setResult(w); };


  // A change or answers: read again until the new version is written.
  const pending = Object.keys(waitingFor).length > 0 && (rows || []).some((i) => waitingFor[i.item_id] && (i.status !== "drafted" || (waitingFor[i.item_id] !== "answers" && i.output_id === waitingFor[i.item_id] && i.draft_status === "rejected")));
  useEffect(() => {
    if (!Object.keys(waitingFor).length) return;
    const started = Date.now();
    const t = setInterval(() => {
      if (Date.now() - started > POLL_GIVE_UP_MS) { clearInterval(t); setWaitingFor({}); return; }
      void read().then((all) => {
        const still = Object.entries(waitingFor).filter(([id]) => { const r = all.find((x) => x.item_id === id); return !r || r.status !== "drafted"; });
        if (!still.length) { clearInterval(t); setWaitingFor({}); }
      }).catch(() => undefined);
    }, POLL_MS);
    return () => clearInterval(t);
  }, [waitingFor, read]);

  // A write (or answers): read again while any of this card's rows waits its turn or is being written, also after a
  // reload, until each is a draft, its questions, or a failure. Never silent: past 30 minutes it says so.
  const mineRows = useMemo(() => (rows || []).filter((i) => itemIds.includes(i.item_id)), [rows, itemIds]);
  const stillWriting = writingRows(mineRows).length > 0;
  useEffect(() => {
    if (!stillWriting || gaveUp) return;
    const started = Date.now();
    const t = setInterval(() => {
      if (Date.now() - started > WRITE_POLL_GIVE_UP_MS) { clearInterval(t); setGaveUp(true); return; }
      void read().catch(() => undefined);
    }, POLL_MS);
    return () => clearInterval(t);
  }, [stillWriting, gaveUp, read]);

  // The rewrite this card asked for (Send my notes and answers): "still writing" with the seconds while ARION runs.
  const rewriting = mineRows.filter((i) => sent.includes(i.item_id) && (i.status === "approved" || i.status === "drafting"));
  useEffect(() => {
    if (!rewriting.length) { setSeconds(0); return undefined; }
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [rewriting.length]);

  const [answering, setAnswering] = useState(false);
  const sendAnswers = async (i: PlanItem, answers: Array<string | null>, notes: string | null) => {
    setAnswering(true);
    try {
      const markNow = bodyMark(i.draft_body);
      await api.answer(i.item_id, answers, notes);
      const next = [...new Set([...sent, i.item_id])];
      saveSent(p.id, next); setSent(next);
      const nextMarks = { ...marks, [i.item_id]: markNow };
      saveMarks(p.id, nextMarks); setMarks(nextMarks);
      setWaitingFor((w) => ({ ...w, [i.item_id]: "answers" }));
      changed(i.item_id);
      await read();
    }
    catch (err) { setResult(`Your answers weren't sent. ${actionErrorWords(apiErrorMessage(err))}`); }
    finally { setAnswering(false); }
  };

  const shown = mineRows;
  const originOf = useCallback((i: PlanItem): "new" | "earlier" | undefined => (
    act === "draft" ? "new"
      : act === "show" || act === "questions" ? "earlier"
        : act === "write" && startedIds.length ? (startedIds.includes(i.item_id) ? "new" : "earlier") : undefined
  ), [act, startedIds]);
  const waitingIds = shown.filter((i) => i.status === "questions" && (i.questions || []).length > 0).map((i) => i.item_id);
  const orderedIds = askingOrder(act, p.items, waitingIds, writeOrder(waitingIds, shown));
  const asking = (focus && orderedIds.includes(focus) ? [focus, ...orderedIds.filter((id) => id !== focus)] : orderedIds)
    .map((id) => shown.find((i) => i.item_id === id)!);
  const numbers = new Map(draftNumbers((rows || []).filter((i) => i.status === "drafted")).map((x) => [x.item.item_id, x.n]));
  const approve = async (i: PlanItem) => {
    if (!i.output_id) return;
    setBusy(true);
    try { await api.approveDraft(i.output_id); await read(); } catch (err) { setResult(`It wasn't approved. ${apiErrorMessage(err)}`); } finally { setBusy(false); }
  };

  // The date of a new piece, and Change the date under it (ask-ida-pass2-1208 item 8).
  const [newDay, setNewDay] = useState("");
  const [dating, setDating] = useState(false);
  const ownItem = ownRow ? mineRows[0] || null : null;
  // "Put it on Thu Dec 17": the one press that puts a piece left off the plan on the day IDA offered (PATCH planned_at).
  const putItOn = async () => {
    if (!ownItem || !p.date) return;
    const at = movedIso(ownItem.planned_at, p.date);
    if (!at) return;
    setDating(true);
    try {
      await api.patchItem(ownItem.item_id, { planned_at: at });
      const month = p.date.slice(0, 7);
      if (month !== planMonth) { savePiece(p.id, `${ownItem.item_id}|${month}`); setPiece({ id: ownItem.item_id, month }); }
      changed(ownItem.item_id);
      await read();
    } catch (err) { setResult(`It wasn't put on the plan. ${actionErrorWords(apiErrorMessage(err))}`); } finally { setDating(false); }
  };
  const moveDay = async () => {
    if (!ownItem || !newDay) return;
    const at = movedIso(ownItem.planned_at, newDay);
    if (!at) return;
    setDating(true);
    try {
      await api.patchItem(ownItem.item_id, { planned_at: at });
      const month = newDay.slice(0, 7);
      if (month !== planMonth) { savePiece(p.id, `${ownItem.item_id}|${month}`); setPiece({ id: ownItem.item_id, month }); }
      setNewDay("");
      changed(ownItem.item_id);
      await read();
    } catch (err) { setResult(`The date wasn't changed. ${actionErrorWords(apiErrorMessage(err))}`); } finally { setDating(false); }
  };

  // The line as the rows stand now: the server's row state wins over words this card kept (ask-ida-pass2-1208 item 5;
  // a first draft that is here is never "Nothing was started", a written piece never "Not done").
  const kept = result === "Not done: you said not now." ? notNowWords(p.action) : result;
  const said = rows === null ? kept : actionLineNow(p.action, writeResultNow(p.action, kept, mineRows), mineRows);
  const saidNothing = said !== kept ? false : nothingStarted || (said || "").startsWith("Nothing was started") || (said || "").startsWith("Not saved");

  // action questions: the piece, and the one question IDA asks in the chat (or all of them with their boxes).
  const qItem = asks ? shown.find((i) => i.item_id === p.items[0]) || null : null;
  const qNumber = asks && p.question && qItem ? Math.min(Math.max(1, p.question), (qItem.questions || []).length || 1) : null;
  // action answer: once every question has an answer saved, the piece's form (with Send) is here too.
  const answerItem = act === "answer" ? shown.find((i) => i.item_id === p.items[0] && i.status === "questions") || null : null;
  const allAnswered = !!answerItem && (answerItem.questions || []).every((q) => q.a && q.a.trim());
  const rewritten = shown.filter((i) => sent.includes(i.item_id) && i.status === "drafted");
  // A list card (the waiting list, this month's posts; Ask IDA pass 5): one small document card per piece, Preview opens it in
  // the right pane; no article or questions drawn in the chat (Brandon 20 Nov 2026: one small card per draft).
  const listOnly = p.list === true;

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-white px-3 py-3 text-[13px] text-slate-800" data-do-part="content_action" data-content-action={p.action}>
      <p className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-900" role="status">
        {working || pending || (stillWriting && !gaveUp) ? <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-700" aria-hidden />
          : saidNothing ? <AlertCircle className="h-3.5 w-3.5 text-red-700" aria-hidden />
          : <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden />}
        {confirming ? "Waiting for your press" : working ? `${p.words}...` : pending ? (waitingFor[Object.keys(waitingFor)[0]] === "answers" ? "ARION is rewriting it with your notes and answers..." : "ARION is writing the new version...") : said || (actionIsFresh(p.at) || p.action === "show" || asks ? p.words : "Asked earlier in this chat. Where each piece is now:")}
      </p>
      {confirming && (
        <div className="flex flex-wrap items-center gap-2" data-content-confirm={p.action}>
          <span className="text-[12px] text-slate-800">{pressWords(p.action, p.items.length).ask}</span>
          <button type="button" className="rounded bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40" disabled={working} onClick={() => { setConfirming(false); void runAsk(rows || []); }} data-content-confirm-yes>{pressWords(p.action, p.items.length).yes}</button>
          <button type="button" className="rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800" onClick={notNow} data-content-confirm-no>Not now</button>
        </div>
      )}
      {stillWriting && gaveUp && <p className="text-[11px] text-amber-800" data-content-still-writing>ARION is still on it. This card shows each piece when it's done; Needs you has it too.</p>}
      {rewriting.length > 0 && !gaveUp && (
        <p className="flex items-center gap-1.5 text-[12px] text-slate-700" role="status" data-content-rewriting>
          <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-700" aria-hidden />{OWNER_WORDS.rewriting} {rewriteWaitWords(seconds)}
        </p>
      )}
      {p.change && <p className="text-[11px] text-slate-600">Your words: "{p.change}"</p>}
      {rows === null && <p className="text-[11px] text-slate-500">Reading the plan...</p>}
      {/* A piece asked for in the chat and left off the plan (J4, 9 Dec 2026): its own words and one button. */}
      {p.unplaced === true && ownItem && !ownItem.planned_at && p.date && (
        <div className="flex flex-wrap items-center gap-2 text-[12px]" data-content-not-on-plan>
          <span className="font-semibold text-amber-900">Not on your plan yet.</span>
          <button type="button" className={PLAIN} disabled={dating} onClick={() => void putItOn()} data-content-put-on>{dating ? "Saving..." : putItOnWords(p.date)}</button>
        </div>
      )}
      {/* A new piece's plan day, with Change the date under it (ask-ida-pass2-1208 item 8). */}
      {ownItem && ownItem.planned_at && (
        <div className="flex flex-wrap items-center gap-2 text-[12px]" data-content-plan-day>
          <span>On your plan for <b>{formatInZone(ownItem.planned_at, tz)}</b>.</span>
          <label className="flex items-center gap-1 text-[11px] text-slate-700">Change the date
            <input type="date" value={newDay} onChange={(e) => setNewDay(e.target.value)} className="rounded border border-slate-300 px-1 py-0.5 text-[11px]" data-content-new-day />
          </label>
          <button type="button" className={PLAIN} disabled={!newDay || dating} onClick={() => void moveDay()} data-content-move-day>{dating ? "Saving..." : "Save the date"}</button>
        </div>
      )}
      {/* The rewrite this card asked for, in full, with what it used (ask-ida-pass2-1208 item 4). */}
      {rewritten.map((i) => (
        <section key={`re-${i.item_id}`} className="space-y-1" aria-label={OWNER_WORDS.newVersion} data-content-rewrite={i.item_id}>
          <p className="text-[11px] font-semibold text-slate-900">{rewriteOutcome(marks[i.item_id], i.draft_body) === "same" ? "Unchanged" : OWNER_WORDS.newVersion}: {i.draft_title || i.topic}</p>
          {rewriteOutcome(marks[i.item_id], i.draft_body) === "same"
            ? <p className="text-[11px] text-amber-800" data-content-same-words>{i.error ? `${i.error} ` : ""}{SAME_WORDS_LINE}</p>
            : <p className="text-[11px] text-emerald-800" data-content-used>{usedWords(i)}</p>}
          {/* A note left out because it was an offer that is not an allowed one: where to allow it (Codex r11 notes-then-answers). */}
          {rewriteOutcome(marks[i.item_id], i.draft_body) !== "same" && offerFixOf(i.draft_left_out) && (
            <p className="text-[11px] text-slate-700" data-content-offer-fix>{OFFER_FIX_WORDS} <Link to={OFFER_FIX_ROUTE} className="font-semibold text-sky-700 underline" data-content-offer-fix-link>{OFFER_FIX_LABEL}</Link></p>
          )}
          <ArticleBody md={i.draft_body} />
        </section>
      ))}
      {/* Each written draft named: a document card, opening in the right pane. */}
      <DraftDocs
        drafts={(listOnly ? docRows(shown) : shown.filter((i) => i.status === "drafted")).map((i) => ({ n: numbers.get(i.item_id) || 0, item: i }))}
        paneOnly={listOnly ? [] : docRows(shown).filter((i) => i.status === "questions").map((i) => ({ n: 0, item: i }))}
        tz={tz} waitingOf={sources.waitingOf} weekOf={sources.weekOf} brand={sources.brand} busy={busy}
        onApprove={(i) => void approve(i)} loadPreview={sources.loadPreview} originOf={originOf}
      />
      {/* show: each written draft's article in the chat, the first open and the others one tap away (ask-ida-pass3-1208). */}
      {act === "show" && !listOnly && shown.filter((i) => i.status === "drafted").map((i, n) => (
        <ShownDraft key={`read-${i.item_id}`} item={i} open={n === 0} cardId={p.id} />
      ))}
      {/* A question card: ONE question asked in the chat, or all of them with their boxes; the article one tap away. */}
      {asks && qItem && qItem.status === "questions" && qNumber && (
        <div className="space-y-1.5 rounded-lg bg-amber-50 p-3 ring-1 ring-amber-200" data-content-question={qNumber}>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-900">{qItem.label ? `${qItem.label}: ` : ""}{qItem.topic} · question {qNumber} of {(qItem.questions || []).length}</p>
          <p className="text-xs font-medium text-slate-900">{questionWords((qItem.questions || [])[qNumber - 1]?.q)}</p>
          <p className="text-[11px] text-slate-700">{OWNER_WORDS.answerInChat}</p>
          <FoldedArticle md={qItem.first_draft} />
        </div>
      )}
      {asks && qItem && qItem.status === "questions" && !qNumber && (
        <QuestionsBox key={`q-${qItem.item_id}`} item={qItem} step={1} total={1} tz={tz} busy={answering} folded onSend={(a, n) => void sendAnswers(qItem, a, n)} />
      )}
      {asks && qItem && qItem.status !== "questions" && <p className="text-[12px] text-slate-700" data-content-row={qItem.status}>{qItem.topic} · {rowStateWords(qItem.status, qItem.error)}</p>}
      {/* An answer saved from the chat: the article one tap away; with every answer in, the piece's form to send. */}
      {/* Notes saved from the chat (ask-ida-pass4-1208): the piece's form with the notes in its box and Send, right here. */}
      {answerItem && !allAnswered && !p.notes && <FoldedArticle md={answerItem.first_draft} />}
      {answerItem && (allAnswered || !!p.notes) && (
        <QuestionsBox key={`a-${answerItem.item_id}-${(answerItem.notes || "").length}`} item={answerItem} step={1} total={1} tz={tz} busy={answering} folded onSend={(a, n) => void sendAnswers(answerItem, a, n)} />
      )}
      {/* The rest of the card's rows (a piece waiting for words is drawn below, or one tap away). */}
      {!asks && act !== "answer" && shown.filter((i) => i.status !== "drafted" && i.status !== "questions").map((i) => (
        <p key={i.item_id} className={`rounded-lg px-3 py-2 text-[12px] ring-1 ${i.status === "failed" ? "bg-red-50 text-red-900 ring-red-200" : "bg-slate-50 ring-slate-200"}`} data-content-row={i.status}>
          {(i.status === "approved" || i.status === "drafting") && <Loader2 className="mr-1 inline h-3 w-3 animate-spin text-sky-700" aria-hidden />}
          <b>{i.label ? `${i.label}: ` : ""}{i.topic}</b> · {sent.includes(i.item_id) && (i.status === "approved" || i.status === "drafting") ? "ARION is rewriting it with your notes and answers" : rowStateWords(i.status, i.error)}
        </p>
      ))}
      {/* A piece that needs the owner's words: its first draft and questions, answered here; any other one tap away. */}
      {!asks && act !== "answer" && !listOnly && asking[0] && (
        <QuestionsBox key={asking[0].item_id} item={asking[0]} cardId={p.id} {...ownerPieceStep(mineRows, asking[0].item_id)} tz={tz} busy={answering} onSend={(a, n) => void sendAnswers(asking[0], a, n)} />
      )}
      {!asks && act !== "answer" && !listOnly && asking[0] && <OtherPieces items={asking.slice(1)} tz={tz} onRead={setFocus} />}
      {rows !== null && p.action === "remove" && p.items.filter((id) => !shown.some((i) => i.item_id === id)).length > 0 && (
        <p className="text-[11px] text-slate-600">{p.items.filter((id) => !shown.some((i) => i.item_id === id)).length === 1 ? "It is" : "They are"} no longer in the plan.</p>
      )}
    </div>
  );
}

/** One written draft's article in a show card: open when it is the first and no earlier card shows it; else "Same draft as above". */
function ShownDraft({ item, open, cardId }: { item: PlanItem; open: boolean; cardId: string }) {
  const first = useFirstShow(item.item_id, cardId, "body");
  return (
    <section className="space-y-1" aria-label={item.draft_title || item.topic} data-content-read={item.item_id} {...(first ? {} : { "data-plan-same-draft": "" })}>
      <p className="text-[11px] font-semibold text-slate-900">{item.draft_title || item.topic}</p>
      {!first && <p className="text-[11px] text-slate-700">{SAME_DRAFT_WORDS}</p>}
      <FoldedArticle md={item.draft_body} open={open && first} />
    </section>
  );
}

export default ContentActionCard;
