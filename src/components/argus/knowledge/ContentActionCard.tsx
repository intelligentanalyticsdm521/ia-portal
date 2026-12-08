// ContentActionCard - what the owner asked for in plain words, done in the chat (D-IDA-NOT-A-REAL-CHAT, 20 Nov 2026).
//
// Brandon, 20 Nov 2026: "Those chats are supposed to work just fucking like chatgpt and claude chats." He types
// "approve the social ones", "make the Dec 8 post shorter", "move the Take to Dec 10", "drop the SMS one", "show me the
// referral program post"; IDA's model (LUMEN contentChat.js) names the rows and the chat does it HERE, once, with the
// owner's own sign-in, through the same ARION owner routes the buttons use:
//   approve  Needs you's Approve (each goes out on its planned date)
//   change   Tell ARION what to change (the Needs you editor's Rewrite), then the new version shows here
//   move     the plan row's new day (same time of day)
//   remove   a topic leaves the plan; a written draft is skipped
//   write    Write these drafts (pieces that need the owner's words ask their questions here first)
//   answer   the owner's answers to one piece's questions; ARION rewrites it in their style
//   show     the previews of those drafts
// Then each draft named shows as its document card (DraftDocs: Preview opens it in the right pane), with the result in words. Done once: a reload shows
// the result again, never does it twice.
//
// D-IDA-WRITE-NEVER-STARTED (7 Dec 2026, IA production): Brandon asked IDA to write his two Take articles; ARION held
// both (Take topics never picked), the card said "Sent to ARION to write: 0 of 2." and nothing moved for 20+ minutes.
// Now a write is sent as the owner's ask (asked: a Take takes its offered topic and is written), the card says how many
// ARION STARTED or "Nothing was started" with why, and reads again while any of its rows waits or is being written
// (also after a reload) until each is a draft, its questions, or a failure in plain words. A piece that needs the
// owner's words shows its first draft and questions right here, answered in the chat.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, Check, Loader2 } from "lucide-react";
import { useAgentKnowledge } from "../../../hooks/useAgentKnowledge";
import { usePreviewSources } from "../../../hooks/usePreviewSources";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { arionRewritePath, tellBody } from "../../../lib/draftPreview";
import { draftNumbers } from "../../../lib/chatPreview";
import { actionDoneWords, actionErrorWords, actionIsFresh, movedIso, needsPress, pressWords, rowStateWords, writeResultNow, writeSplit, writingRows } from "../../../lib/contentState";
import { ownerPieceStep } from "../../../lib/ownerWords";
import { writeOrder } from "../../../lib/contentPlanChat";
import type { PlanItem } from "../../../lib/agentKnowledge";
import type { ContentActionKind } from "../../../lib/argusDo";
import { DraftDocs } from "./DraftDocs";
import { QuestionsBox } from "./ContentPlanChatCard";

const DONE_KEY = (id: string) => `ida.contentAction.${id}`;
const readDone = (id: string): string | null => { try { return window.localStorage.getItem(DONE_KEY(id)); } catch { return null; } };
const saveDone = (id: string, words: string) => { try { window.localStorage.setItem(DONE_KEY(id), words); } catch { /* the result still shows */ } };
const POLL_MS = 5_000;
const POLL_GIVE_UP_MS = 4 * 60_000;
/** A write: each piece is researched and written one at a time (a Take's first draft and questions take minutes). */
const WRITE_POLL_GIVE_UP_MS = 30 * 60_000;

export interface ContentActionProps {
  id: string; month: string; roles: string[]; action: ContentActionKind; items: string[]; refs: string[];
  change: string | null; date: string | null; answers: string[] | null; words: string;
  /** When IDA made this card (ISO); a card drawn after ACTION_FRESH_MS only shows its rows. */
  at?: string | null;
  /** action draft: ONE new blog piece on this topic (POST /arion/content-plan/piece), never another planned row. */
  topic?: string | null;
  ownerInput?: boolean;
}

const PIECE_KEY = (id: string) => `ida.contentPiece.${id}`;
const readPiece = (id: string): string | null => { try { return window.localStorage.getItem(PIECE_KEY(id)); } catch { return null; } };
const savePiece = (id: string, itemId: string) => { try { window.localStorage.setItem(PIECE_KEY(id), itemId); } catch { /* the card still shows it now */ } };

export function ContentActionCard(p: ContentActionProps) {
  const api = useAgentKnowledge();
  const [rows, setRows] = useState<PlanItem[] | null>(null);
  const [tz, setTz] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(() => readDone(p.id));
  const [working, setWorking] = useState(false);
  const [waitingFor, setWaitingFor] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [nothingStarted, setNothingStarted] = useState(false);
  const [gaveUp, setGaveUp] = useState(false);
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

  // Do it once (a reload reads the result kept for this card). Approve and Take out wait for the owner's press
  // (test bank B8/B9, 8 Dec 2026: an approve ran by itself as the card was drawn; "clear them off my list" took out
  // two unapproved posts with no confirm).
  useEffect(() => {
    if (!api.ready || ran.current) return;
    ran.current = true;
    void (async () => {
      let all: PlanItem[] = [];
      try { all = await read(); } catch (err) { setResult(`I couldn't read the plan just now. ${apiErrorMessage(err)}`); return; }
      if (readDone(p.id) || p.action === "show") return;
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
        const out = await api.piece(p.topic || "", p.ownerInput !== false, false);
        if (out.itemId) { const month = out.month || p.month; savePiece(p.id, `${out.itemId}|${month}`); if (alive.current) setPiece({ id: out.itemId, month }); }
        const words = out.itemId ? `Added to your blog plan: ${p.topic}. Nothing is written yet; say write it when you want it.` : ["Not added.", ...(out.held.length ? out.held : ["ARION couldn't add it just now."]).map((f) => `Not done: ${f}`)].join(" ");
        saveDone(p.id, words);
        if (alive.current) { setResult(words); setWorking(false); setNothingStarted(!out.itemId); }
        return;
      }
      if (p.action === "draft") {
        // ONE piece on the owner's topic: its own row, written now (its first draft and questions show here).
        const out = await api.piece(p.topic || "", p.ownerInput !== false);
        if (out.itemId) { const month = out.month || p.month; savePiece(p.id, `${out.itemId}|${month}`); if (alive.current) setPiece({ id: out.itemId, month }); }
        ok = out.started; failed.push(...out.held);
        if (!out.itemId && !failed.length) failed.push("ARION couldn't make it just now.");
        const words = ok > 0 ? `ARION started your blog post: ${p.topic}.${p.ownerInput !== false ? " Its first draft and your questions show here in a minute or two." : ""}` : ["Nothing was started.", ...failed.map((f) => `Not done: ${f}`)].join(" ");
        saveDone(p.id, words);
        if (alive.current) { setResult(words); setWorking(false); setNothingStarted(ok === 0); }
        return;
      }
      if (p.action === "write") {
        // Only rows still to write go to ARION; a piece at its first draft is ready here (ask-ida-owner-words-1208).
        const split = writeSplit(mine);
        already.ready = split.ready.length; already.moving = split.moving.length;
        if (split.send.length) {
          // The owner asked in words: a Take row takes its offered topic and is written (never held silently).
          const out = await api.write(writeOrder(split.send.map((i) => i.item_id), all), { asked: true });
          ok = out.started; failed.push(...out.held);
        }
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
            } else if (p.action === "answer") {
              await api.answer(i.item_id, (p.answers || []).map((a) => (a && a.trim() ? a.trim() : null)));
              wait[i.item_id] = "answers";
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
  const notNow = () => { const w = "Not done: you said not now."; saveDone(p.id, w); setConfirming(false); setResult(w); };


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

  const [answering, setAnswering] = useState(false);
  const sendAnswers = async (i: PlanItem, answers: Array<string | null>, notes: string | null) => {
    setAnswering(true);
    try { await api.answer(i.item_id, answers, notes); setWaitingFor((w) => ({ ...w, [i.item_id]: "answers" })); await read(); }
    catch (err) { setResult(`Your answers weren't sent. ${actionErrorWords(apiErrorMessage(err))}`); }
    finally { setAnswering(false); }
  };

  const shown = mineRows;
  const asking = writeOrder(shown.filter((i) => i.status === "questions" && (i.questions || []).length > 0).map((i) => i.item_id), shown)
    .map((id) => shown.find((i) => i.item_id === id)!);
  const numbers = new Map(draftNumbers((rows || []).filter((i) => i.status === "drafted")).map((x) => [x.item.item_id, x.n]));
  const approve = async (i: PlanItem) => {
    if (!i.output_id) return;
    setBusy(true);
    try { await api.approveDraft(i.output_id); await read(); } catch (err) { setResult(`It wasn't approved. ${apiErrorMessage(err)}`); } finally { setBusy(false); }
  };

  // The line as the rows stand now (a first draft that is here is never "Nothing was started").
  const said = rows === null ? result : writeResultNow(p.action, result, mineRows);
  const saidNothing = said !== result ? false : nothingStarted || (said || "").startsWith("Nothing was started");

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-white px-3 py-3 text-[13px] text-slate-800" data-do-part="content_action" data-content-action={p.action}>
      <p className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-900" role="status">
        {working || pending || (stillWriting && !gaveUp) ? <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-700" aria-hidden />
          : saidNothing ? <AlertCircle className="h-3.5 w-3.5 text-red-700" aria-hidden />
          : <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden />}
        {confirming ? "Waiting for your press" : working ? `${p.words}...` : pending ? (p.action === "answer" ? "ARION is rewriting it with your answers..." : "ARION is writing the new version...") : said || (actionIsFresh(p.at) || p.action === "show" ? p.words : "Asked earlier in this chat. Where each piece is now:")}
      </p>
      {confirming && (
        <div className="flex flex-wrap items-center gap-2" data-content-confirm={p.action}>
          <span className="text-[12px] text-slate-800">{pressWords(p.action, p.items.length).ask}</span>
          <button type="button" className="rounded bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40" disabled={working} onClick={() => { setConfirming(false); void runAsk(rows || []); }} data-content-confirm-yes>{pressWords(p.action, p.items.length).yes}</button>
          <button type="button" className="rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800" onClick={notNow} data-content-confirm-no>Not now</button>
        </div>
      )}
      {stillWriting && gaveUp && <p className="text-[11px] text-amber-800" data-content-still-writing>ARION is still on it. This card shows each piece when it's done; Needs you has it too.</p>}
      {p.change && <p className="text-[11px] text-slate-600">Your words: "{p.change}"</p>}
      {rows === null && <p className="text-[11px] text-slate-500">Reading the plan...</p>}
      {/* Each written draft named: a document card, opening in the right pane (never drawn in the chat). */}
      <DraftDocs
        drafts={shown.filter((i) => i.status === "drafted").map((i) => ({ n: numbers.get(i.item_id) || 0, item: i }))}
        tz={tz} waitingOf={sources.waitingOf} weekOf={sources.weekOf} brand={sources.brand} busy={busy}
        onApprove={(i) => void approve(i)} loadPreview={sources.loadPreview}
      />
      {/* A piece at its first draft is drawn in full below (the QuestionsBox), not as a second line here. */}
      {shown.filter((i) => i.status !== "drafted" && !(asking[0] && i.item_id === asking[0].item_id)).map((i) => (
        <p key={i.item_id} className={`rounded-lg px-3 py-2 text-[12px] ring-1 ${i.status === "failed" ? "bg-red-50 text-red-900 ring-red-200" : "bg-slate-50 ring-slate-200"}`} data-content-row={i.status}>
          {(i.status === "approved" || i.status === "drafting") && <Loader2 className="mr-1 inline h-3 w-3 animate-spin text-sky-700" aria-hidden />}
          <b>{i.label ? `${i.label}: ` : ""}{i.topic}</b> · {i.status === "questions" ? "first draft written: it shows here after you send the piece below" : rowStateWords(i.status, i.error)}
        </p>
      ))}
      {/* A piece that needs the owner's words: its first draft and questions, answered here (one at a time). */}
      {asking[0] && (
        <QuestionsBox key={asking[0].item_id} item={asking[0]} {...ownerPieceStep(mineRows, asking[0].item_id)} tz={tz} busy={answering} onSend={(a, n) => void sendAnswers(asking[0], a, n)} />
      )}
      {rows !== null && p.action === "remove" && p.items.filter((id) => !shown.some((i) => i.item_id === id)).length > 0 && (
        <p className="text-[11px] text-slate-600">{p.items.filter((id) => !shown.some((i) => i.item_id === id)).length === 1 ? "It is" : "They are"} no longer in the plan.</p>
      )}
    </div>
  );
}

export default ContentActionCard;
