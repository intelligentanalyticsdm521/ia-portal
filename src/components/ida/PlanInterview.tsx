// PlanInterview - the 2027 plan interview as a NORMAL Ask IDA conversation (approved by Brandon 20 Nov 2026, mockup
// walks/MOCKUP_PLAN_INTERVIEW_IN_CHAT_2026-11-20.html: "This definitely looks better and more like what I approved
// previously." / "The left pane stays, same with the middle that will also be able to have the buttons and clickable
// documents." / "yes approved. then you always need to make sure that things are built easy to use designs.").
//
//   usePlanInterview   the flow for one strategy and year (LUMEN's FlowView, the same one the strategy page reads), the
//                      ONE thing on screen now (lib/planInterview.ts stageOf), and reply(text): a typed message that is
//                      the owner's answer is saved to the question / goal / plan card on screen; a question for IDA
//                      ("why do you ask?") is left to the chat.
//   InterviewHistory   what has been said so far, as chat bubbles: IDA's question with its ONE "Right now: ..." line,
//                      the owner's answer (Change reopens it), the brief as a document card, where you stand, the goal,
//                      each decided plan card with the text IDA wrote.
//   InterviewCurrent   the one thing waiting: the question with its chips (a tap fills the box; Skip is a chip), Write
//                      my brief (the owner's own press), the goal with Use it / Show me the math, one plan card with
//                      the text itself and Use it / Change it / Skip, the check-in day, Write my plan.
//   FlowDocReader      a document in the right pane: its sections as tabs, Download.
//   PlanInterviewInline   both halves in one place, with its own small reply box (a chat with no shared box).
// The answers live on the server (il.strategy_flow), so an interview begun on the old cards carries over as it is.
// No model is called by a question, the goal or a card's buttons. The brief, a card's text and the plan are written
// by IDA once each, on the owner's press or as the next step of what they just decided; never on a page load.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Download, Loader2 } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { textOnColor } from "../../config/productTheme";
import { BUSINESS_PLAN_ROUTE, refusalWords, setPieceFocus, type Piece, type PlanApi } from "../../lib/businessPlan";
import {
  FLOW_PIECES, FLOW_WORDS as W, consultantNameOf, decideCard, decideCheckInChange, decideGoal, decidePlanCard, getFlow, setCheckIn, writeBriefAgain, writePlanFromFlow,
  type DiscoverCard, type FlowDoc, type FlowView, type PlanCard, type StrategyFlowRef,
} from "../../lib/strategyFlow";
import {
  CARD_CHANGE_STARTER, SKIP_CHIP, answeredWithAQuestion, cardButtons, cardReplyWords, checkOf, checkReplyWords, chipsOf, docFileName, docHtml, docsToCome, flowChatDoc, goalLine, goalOffer, hintOf, isLive,
  progressNote, replyKind, sectionLabel, shortName, smallLine, stageOf, targetFromReply, type Stage,
} from "../../lib/planInterview";
import { PANE_WORDS } from "../../lib/chatDocuments";
import { DocCard, useChatDocs, useChatPane } from "./ChatPane";
import { IDA_ACCENT, IdaOrb } from "./IdaParts";

type Api = PlanApi & { ready: boolean };

export interface PlanInterviewState {
  ref: StrategyFlowRef | null;
  view: FlowView | null;
  stage: Stage;
  busy: boolean;
  error: string | null;
  said: string | null;
  note: string;
  hint: string;
  /** A typed message: true = it was the owner's answer and is being saved; false = leave it to the chat. */
  reply: (text: string) => boolean;
  /** Put words in the chat's box (a chip, Change it). null: this chat has no shared box. */
  fill: ((text: string) => void) | null;
  docs: ReturnType<typeof useChatDocs>;
  docKey: (key: string) => string;
  math: boolean;
  setMath: (v: boolean) => void;
  act: (run: (api: Api) => Promise<FlowView>) => Promise<boolean>;
  skipBrief: () => void;
  /** "Looks right" on the brief. */
  markRead: () => void;
  makeFocus: () => void;
  /** Open another strategy's interview (the next one, once this plan is written). */
  onStrategy?: ((ref: StrategyFlowRef) => void) | null;
}

const Ctx = createContext<PlanInterviewState | null>(null);
export const PlanInterviewContext = Ctx.Provider;
export const usePlanInterviewContext = (): PlanInterviewState | null => useContext(Ctx);

/** The interview for one strategy and year, or an idle state when the chat is not one. */
export function usePlanInterview(ref: StrategyFlowRef | null, opts: { fill?: ((text: string) => void) | null; onStrategy?: ((ref: StrategyFlowRef) => void) | null } = {}): PlanInterviewState {
  const api = useSparkApi() as unknown as Api;
  const pane = useChatPane();
  const piece = ref?.piece ?? null;
  const year = ref?.year ?? null;
  const [view, setView] = useState<FlowView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [math, setMath] = useState(false);
  const [briefSkipped, setBriefSkipped] = useState(false);
  // The owner decided something in this visit: the next card's text may be written as the next step of that decision.
  // On a plain open of the chat nothing is ever written by itself.
  const [acted, setActed] = useState(false);

  useEffect(() => {
    setView(null); setError(null); setSaid(null); setMath(false); setBriefSkipped(false); setActed(false);
    if (!piece || !year || !api.ready) return;
    let live = true;
    getFlow(api, piece, year).then((v) => { if (live) setView(v); }).catch((e: unknown) => { if (live) setError(refusalWords(e, W.loadFailed)); });
    return () => { live = false; };
  }, [api.ready, piece, year]); // eslint-disable-line react-hooks/exhaustive-deps

  const act = useCallback(async (run: (a: Api) => Promise<FlowView>) => {
    setBusy(true); setSaid(null); setError(null);
    try { const v = await run(api); setView(v); setActed(true); if (v.message) setSaid(v.message); return true; }
    catch (e) { setError(refusalWords(e)); return false; }
    finally { setBusy(false); }
  }, [api]);

  // "Looks right" on the brief: remembered on this device for THIS brief (a brief written again is read again).
  const readKey = piece && year && view?.brief?.written ? `ida.plan.briefRead:${piece}:${year}:${view.brief.at || ""}` : null;
  const [readNow, setReadNow] = useState<string | null>(null);
  const briefRead = !readKey || readNow === readKey || (() => { try { return window.localStorage.getItem(readKey) === "1"; } catch { return false; } })();
  const markRead = useCallback(() => { if (!readKey) return; try { window.localStorage.setItem(readKey, "1"); } catch { /* remembered for this visit */ } setReadNow(readKey); }, [readKey]);
  const stage = stageOf(view, briefSkipped, briefRead);
  const live: FlowView | null = view && isLive(view) ? view : null;

  // The next plan card's text: written once, as the next step of what the owner just decided.
  const current = live && stage === "card" ? live.plan!.current : null;
  const needsText = !!current && current.kind === "draft" && !current.draft && current.status === "waiting";
  useEffect(() => {
    if (!needsText || !acted || busy || error || !piece || !year || !current) return;
    void act((a) => decidePlanCard(a, piece, year, current.key, { action: "draft" }));
  }, [needsText, acted, current?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  const reply = useCallback((text: string): boolean => {
    if (!live || busy || !piece || !year) return false;
    const t = text.trim();
    if (stage === "question") {
      const c = live.discover!.cards.find((x) => x.key === live.discover!.currentKey);
      if (!c || replyKind(t, answeredWithAQuestion(c)) === "ask") return false;
      void act((a) => decideCard(a, piece, year, c.key, t.toLowerCase() === SKIP_CHIP.toLowerCase() ? { action: "skip" } : { action: "change", answer: t }));
      return true;
    }
    if (stage === "goal") {
      const n = replyKind(t) === "ask" ? null : targetFromReply(t);
      if (!n) return false;
      void act((a) => decideGoal(a, piece, year, { action: "adjust", target: n }));
      return true;
    }
    if (stage === "card") {
      const c = live.plan!.current;
      if (!c || replyKind(t) === "ask") return false;
      const words = t.replace(/^change it:\s*/i, "").trim();
      if (!words) return false;
      if (c.kind === "draft") void act((a) => decidePlanCard(a, piece, year, c.key, c.draft ? { action: "redraft", text: words } : { action: "draft" }));
      else void act((a) => decidePlanCard(a, piece, year, c.key, { action: "change", text: words }));
      return true;
    }
    if (stage === "check") {
      // A typed yes or no answers the change on screen; anything else is a question for IDA.
      const r = checkOf(live);
      const yes = /^(yes|yep|yeah|ok|okay|sure|change it|do it)/i.test(t);
      const no = /^(no|nope|keep|leave it|don'?t)/i.test(t);
      if (!r || (!yes && !no)) return false;
      void act((a) => decideCheckInChange(a, piece, year, r.key, yes ? "approve" : "decline"));
      return true;
    }
    return false;
  }, [live, busy, piece, year, stage, act]);

  const docKey = useCallback((key: string) => `flow:${piece}:${year}:${key}`, [piece, year]);
  const chatDocs = useMemo(() => (live ? (live.documents || []).map((d) => flowChatDoc(live.piece, live.year, d)) : []), [live]);
  const docs = useChatDocs(chatDocs);
  const note = progressNote(view, stage);
  const hint = hintOf(stage);
  const toCome = useMemo(() => docsToCome(view), [view]);
  useEffect(() => { if (pane && ref) { pane.setNote(note); pane.setToCome(toCome); } }, [pane?.setNote, note, toCome.join("|"), !!ref]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (pane) { pane.setNote(""); pane.setToCome([]); } }, [pane?.setNote]); // eslint-disable-line react-hooks/exhaustive-deps

  const makeFocus = useCallback(() => {
    if (!piece || !year) return;
    void act(async (a) => { await setPieceFocus(a, piece, "focus"); return getFlow(a, piece, year); });
  }, [act, piece, year]);

  return {
    ref, view, stage, busy, error, said, note, hint, reply, fill: opts.fill ?? docs.fill ?? null, docs, docKey, math, setMath, act,
    skipBrief: () => setBriefSkipped(true), markRead, makeFocus, onStrategy: opts.onStrategy ?? null,
  };
}

/* ── bubbles ─────────────────────────────────────────────────────────────── */

function Ida({ children, data }: { children: ReactNode; data?: Record<string, string> }) {
  return (
    <div className="flex items-start gap-2" data-interview-ida {...data}>
      <span className="pt-1"><IdaOrb /></span>
      <div className="min-w-0 flex-1 space-y-2 rounded-[14px_14px_14px_4px] border border-slate-200 bg-white px-3 py-2 text-[13px] leading-snug text-slate-800">
        <span className="sr-only">IDA: </span>{children}
      </div>
    </div>
  );
}
function You({ children, onChange, busy }: { children: ReactNode; onChange?: (() => void) | null; busy?: boolean }) {
  return (
    <div className="flex flex-col items-end gap-0.5" data-interview-you>
      <div className="max-w-[88%] whitespace-pre-line rounded-[14px_14px_4px_14px] px-3 py-2 text-[13px]" style={{ background: IDA_ACCENT, color: textOnColor(IDA_ACCENT) }}>
        <span className="sr-only">You: </span>{children}
      </div>
      {onChange && <button type="button" onClick={onChange} disabled={busy} className="text-[11px] text-slate-500 underline disabled:opacity-50" data-interview-change>Change</button>}
    </div>
  );
}
const BTN = "rounded-lg border border-slate-900 bg-slate-900 px-3 py-1.5 text-[12.5px] font-semibold text-white disabled:opacity-50";
const PLAIN = "rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-slate-800 disabled:opacity-50";
const CHIP = "rounded-full border border-slate-300 bg-white px-2.5 py-1 text-left text-[12.5px] text-slate-800 hover:bg-slate-50 disabled:opacity-50";
const SMALL = "m-0 text-[12.5px] text-slate-500";

function Question({ card }: { card: DiscoverCard }) {
  return (
    <>
      <p className="m-0 font-semibold text-slate-900" data-interview-question={card.key}>{card.seq}. {card.question}</p>
      <p className={SMALL} data-interview-right-now>{smallLine(card)}</p>
    </>
  );
}

function Quote({ children }: { children: ReactNode }) {
  return <blockquote className="m-0 whitespace-pre-line border-l-[3px] py-1 pl-3 text-[13px] text-slate-900" style={{ borderColor: IDA_ACCENT }} data-interview-text>{children}</blockquote>;
}

/** Where you stand, in the conversation: one line, a few numbers, and the report as a link. */
function WhereBlock({ s }: { s: PlanInterviewState }) {
  const v = s.view!;
  const a = v.assess!;
  const tiles = (a.tiles || []).filter((t) => t.measured).slice(0, 4);
  const where = (v.documents || []).find((d) => d.key === "where");
  return (
    <>
      <p className="m-0">Here's where you stand. {a.oneLine}</p>
      {tiles.length > 0 && (
        <div className="flex flex-wrap gap-x-5 gap-y-2" data-interview-numbers>
          {tiles.map((t) => <div key={t.key} className="text-[12.5px] text-slate-500"><b className="block text-[18px] tabular-nums text-slate-900">{t.value}</b>{t.label}</div>)}
        </div>
      )}
      {where && <p className={SMALL}><button type="button" className="underline" onClick={() => s.docs.open(s.docKey("where"))} data-interview-see-checks>See all {a.report?.total ?? a.report?.rows.length ?? ""} checks</button></p>}
    </>
  );
}

/* ── what has been said so far ───────────────────────────────────────────── */

export function InterviewHistory() {
  const s = usePlanInterviewContext();
  if (!s || !s.ref) return null;
  const v = s.view;
  if (!v || !isLive(v)) return null;
  const { piece, year } = s.ref;
  const d = v.discover!;
  const done = d.cards.filter((c) => c.status !== "waiting");
  const doc = (key: string): FlowDoc | null => (v.documents || []).find((x) => x.key === key) || null;
  const chatDoc = (x: FlowDoc) => flowChatDoc(piece, year, x);
  const brief = doc("brief");
  const plan = doc("plan");
  const goalDone = v.goal?.status === "accepted";
  const decided = (v.plan?.cards || []).filter((c) => c.status !== "waiting");
  const offer = goalDone ? goalOffer(v) : null;
  return (
    <div className="space-y-2.5" data-interview-history data-flow-piece={piece}>
      <Ida data={{ "data-interview-intro": "" }}>
        <p className="m-0">Let's start with your {shortName(v.name)}. I'll ask {d.total} short questions, one at a time. Answer however you like.</p>
      </Ida>
      {done.map((c) => (
        <div key={c.key} className="space-y-2.5" data-interview-answered={c.key}>
          <Ida><Question card={c} /></Ida>
          <You busy={s.busy} onChange={() => void s.act((a) => decideCard(a, piece, year, c.key, { action: "reopen" }))}>{c.status === "skipped" ? SKIP_CHIP : c.answer}</You>
        </div>
      ))}
      {d.done && brief && s.stage !== "read" && (
        <Ida data={{ "data-interview-brief": "written" }}>
          <p className="m-0">That's all {d.total}. Here's your brief, written from what you told me. Have a look, then we'll see where you stand today.</p>
          <DocCard doc={chatDoc(brief)} lit={s.docs.litKey === s.docKey("brief")} onPreview={() => s.docs.open(s.docKey("brief"))} previewLabel="Open" />
        </Ida>
      )}
      {d.done && brief && s.stage !== "read" && s.stage !== "brief" && <You>Looks right</You>}
      {goalDone && v.assess && (
        <>
          <Ida data={{ "data-interview-where": "" }}>
            <WhereBlock s={s} />
            <p className="m-0">{goalLine(year, v.goal!.headline).lead}<b>{v.goal!.headline}</b></p>
          </Ida>
          <You>{offer ? offer.label : "Use it"}</You>
        </>
      )}
      {decided.map((c, i) => (
        <div key={c.key} className="space-y-2.5" data-interview-card-done={c.key}>
          <Ida>
            <p className="m-0">{i === 0 ? "Now the plan, one step at a time. " : ""}{c.say || c.title}</p>
            {(c.text || c.draft) && <Quote>{c.text || c.draft}</Quote>}
          </Ida>
          <You busy={s.busy} onChange={c.status === "asked" ? null : () => void s.act((a) => decidePlanCard(a, piece, year, c.key, { action: "reopen" }))}>{cardReplyWords(c, consultantNameOf(v.plan))}</You>
        </div>
      ))}
      {v.track?.set && (
        <>
          <Ida><p className="m-0">Which day of the month should I check in with you?</p></Ida>
          <You>Day {v.track.day}</You>
        </>
      )}
      {(v.track?.compare || []).filter((r) => r.change && r.change.status !== "waiting").map((r) => (
        <div key={r.key} className="space-y-2.5" data-interview-check-done={r.key}>
          <Ida><p className="m-0">You said: "{r.said}". Your data shows: {r.data}. {r.change!.now}?</p></Ida>
          <You busy={s.busy} onChange={() => void s.act((a) => decideCheckInChange(a, piece, year, r.key, "reopen"))}>{checkReplyWords(r.change!.status)}</You>
        </div>
      ))}
      {v.written && plan && (
        <Ida data={{ "data-interview-plan": "written" }}>
          <p className="m-0">Your plan is written from your answers. It waits for your approval.</p>
          <DocCard doc={chatDoc(plan)} lit={s.docs.litKey === s.docKey("plan")} onPreview={() => s.docs.open(s.docKey("plan"))} previewLabel="Open" />
        </Ida>
      )}
    </div>
  );
}

/* ── the one thing waiting ───────────────────────────────────────────────── */

export function InterviewCurrent() {
  const s = usePlanInterviewContext();
  if (!s || !s.ref) return null;
  const { piece, year } = s.ref;
  const v = s.view;
  const open = s.docs.openKey ? (v?.documents || []).find((x) => s.docKey(x.key) === s.docs.openKey) || null : null;
  const reader = open ? s.docs.preview(<FlowDocReader key={open.key} doc={open} />) : null;
  const status = (
    <>
      {s.error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-800 ring-1 ring-rose-200" data-interview-error>{s.error}</p>}
      {s.said && <p role="status" className="rounded-lg bg-slate-50 px-3 py-2 text-[12.5px] text-slate-700 ring-1 ring-slate-200" data-interview-said>{s.said}</p>}
      {s.busy && <p className="inline-flex items-center gap-1.5 text-xs text-slate-600" role="status" data-interview-busy><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />IDA is working on it...</p>}
    </>
  );
  if (!v) return <div className="space-y-2.5" data-interview-current="loading">{!s.error && <p className="inline-flex items-center gap-1.5 text-xs text-slate-600" role="status"><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />Reading your plan...</p>}{status}</div>;
  if (!isLive(v)) {
    return <div className="space-y-2.5" data-interview-current="off"><Ida><p className="m-0">{v.lockedWords || v.message || "This is not switched on yet."}</p></Ida></div>;
  }
  const d = v.discover!;
  const fill = s.fill;
  let body: ReactNode = null;

  if (s.stage === "question") {
    const c = d.cards.find((x) => x.key === d.currentKey)!;
    body = (
      <Ida data={{ "data-interview-stage": "question" }}>
        {d.answered > 0 && <p className="m-0">Got it.</p>}
        <Question card={c} />
        {c.draft && (
          <p className="m-0 text-[12.5px] text-slate-700" data-interview-suggested>
            From your numbers I would say: "{c.draft}" <button type="button" className="font-semibold underline disabled:opacity-50" disabled={s.busy} onClick={() => void s.act((a) => decideCard(a, piece, year, c.key, { action: "approve" }))} data-action="use-suggested">Use that</button>
          </p>
        )}
        <div className="flex flex-wrap gap-1.5" data-interview-chips>
          {chipsOf(c).map((e) => (e === SKIP_CHIP
            ? <button key={e} type="button" className={CHIP} disabled={s.busy} onClick={() => void s.act((a) => decideCard(a, piece, year, c.key, { action: "skip" }))} data-action="skip-question">{e}</button>
            : <button key={e} type="button" className={CHIP} disabled={s.busy || !fill} onClick={() => fill?.(e)} data-action="fill-chip">{e}</button>))}
        </div>
      </Ida>
    );
  } else if (s.stage === "brief") {
    body = (
      <Ida data={{ "data-interview-stage": "brief" }}>
        <p className="m-0">That's all {d.total}. Your answers are saved. Press Write my brief and I'll write it from what you told me.</p>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className={BTN} disabled={s.busy} onClick={() => void s.act((a) => writeBriefAgain(a, piece, year))} data-action="write-brief">{s.busy ? W.writingBrief : W.writeBrief}</button>
          <button type="button" className={PLAIN} disabled={s.busy} onClick={s.skipBrief} data-action="skip-brief">Go on without it</button>
        </div>
      </Ida>
    );
  } else if (s.stage === "read") {
    const brief = (v.documents || []).find((x) => x.key === "brief") || null;
    body = (
      <Ida data={{ "data-interview-stage": "read", "data-interview-brief": "written" }}>
        <p className="m-0">That's all {d.total}. Here's your brief, written from what you told me. Have a look, then we'll see where you stand today.</p>
        {brief && <DocCard doc={flowChatDoc(piece, year, brief)} lit={s.docs.litKey === s.docKey("brief")} onPreview={() => s.docs.open(s.docKey("brief"))} previewLabel="Open" />}
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className={BTN} disabled={s.busy} onClick={s.markRead} data-action="brief-looks-right">Looks right</button>
          <button type="button" className={PLAIN} disabled={s.busy} onClick={() => void s.act((a) => writeBriefAgain(a, piece, year))} data-action="write-brief-again">{s.busy ? W.writingBrief : "Write it again"}</button>
        </div>
      </Ida>
    );
  } else if (s.stage === "goal" && v.assess && v.goal) {
    const g = v.goal;
    const offer = goalOffer(v);
    // What the owner said about the goal: the first answered question that feeds it (Financial asks about the books first).
    const first = d.cards.find((x) => !!x.answer && /goal/i.test(x.feeds || "")) || d.cards[0];
    const useIt = () => void s.act(async (a) => {
      if (offer && !offer.set) await decideGoal(a, piece, year, { action: "adjust", target: offer.value });
      return decideGoal(a, piece, year, { action: "accept" });
    });
    body = (
      <>
        <Ida data={{ "data-interview-stage": "goal" }}>
          <WhereBlock s={s} />
          {offer ? (
            <p className="m-0" data-interview-goal>
              {first?.answer ? <>You said: "{first.answer.length > 90 ? `${first.answer.slice(0, 90)}…` : first.answer}". </> : null}
              {offer.set ? <>{goalLine(year, offer.words).lead}<b>{offer.words}</b>.</> : <>A realistic {year} goal is <b>{offer.words}</b>.</>}
              {offer.why ? ` ${offer.why}` : ""} Want to use that?
            </p>
          ) : <p className="m-0" data-interview-goal>{(g as { ask?: string }).ask || W.targetAsk} Type the number.</p>}
          <div className="flex flex-wrap gap-1.5">
            {offer && <button type="button" className={BTN} disabled={s.busy} onClick={useIt} data-action="use-goal">{offer.label}</button>}
            <button type="button" className={PLAIN} onClick={() => s.setMath(!s.math)} aria-expanded={s.math} data-action="show-math">{s.math ? "Hide the math" : "Show me the math"}</button>
          </div>
        </Ida>
        {s.math && (
          <Ida data={{ "data-interview-math": "" }}>
            <p className="m-0 font-semibold text-slate-900">{g.headline}</p>
            {g.inputs.length > 0 && <ul className="m-0 list-disc space-y-0.5 pl-5">{g.inputs.map((i) => <li key={i.label}>{i.label}: <b>{i.value}</b>{i.detail ? ` (${i.detail})` : ""}</li>)}</ul>}
            {g.rateLine && <p className="m-0">{g.rateLine}</p>}
            {g.paths.map((p) => <p key={p.key} className="m-0"><b>{p.title.replace(/^[A-C]\.\s*/, "")}:</b> {p.math}{p.note ? ` ${p.note}` : ""}</p>)}
            {g.notMeasured && <p className="m-0 text-amber-800">{g.notMeasured}</p>}
            <p className={SMALL}>{g.cantPromise}</p>
          </Ida>
        )}
      </>
    );
  } else if (s.stage === "watch" && v.plan) {
    body = (
      <Ida data={{ "data-interview-stage": "watch" }}>
        <p className="m-0">{v.plan.watchWords}</p>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className={BTN} disabled={s.busy} onClick={s.makeFocus} data-action="make-focus">{W.makeFocus}</button>
          <button type="button" className={PLAIN} disabled={s.busy} onClick={() => void s.act((a) => decidePlanCard(a, piece, year, "__watch", { action: "skip" }))} data-action="keep-watch">{W.keepWatch}</button>
        </div>
      </Ida>
    );
  } else if (s.stage === "card" && v.plan?.current) {
    const c: PlanCard = v.plan.current;
    const first = v.plan.decided === 0;
    const press = (action: string) => {
      if (action === "approve") void s.act((a) => decidePlanCard(a, piece, year, c.key, { action: "approve" }));
      else if (action === "ask") void s.act((a) => decidePlanCard(a, piece, year, c.key, { action: "ask" }));
      else if (action === "write") void s.act((a) => decidePlanCard(a, piece, year, c.key, { action: "draft" }));
      else if (action === "skip") void s.act((a) => decidePlanCard(a, piece, year, c.key, { action: "skip" }));
      else if (action === "change") fill?.(CARD_CHANGE_STARTER);
    };
    body = (
      <Ida data={{ "data-interview-stage": "card", "data-interview-card": c.key }}>
        <p className="m-0">{first ? "Now the plan, one step at a time. " : ""}{c.say || `${c.title}. ${c.detail}`}</p>
        {c.kind === "draft" && c.draft && <Quote>{c.draft}</Quote>}
        {c.kind === "draft" && !c.draft && s.busy && <p className={SMALL}>Writing it from your answers...</p>}
        {c.kind !== "draft" && c.detail && <p className="m-0 text-[12.5px] text-slate-700">{c.detail}</p>}
        {c.why && <p className={SMALL} data-interview-why>{c.why}</p>}
        <div className="flex flex-wrap gap-1.5">
          {cardButtons(c, v.plan.ownConsultant, consultantNameOf(v.plan)).filter((b) => b.action !== "change" || !!fill).map((b) => (
            <button key={b.action} type="button" className={b.primary ? BTN : PLAIN} disabled={s.busy} onClick={() => press(b.action)} data-action={`card-${b.action}`}>{b.label}</button>
          ))}
        </div>
      </Ida>
    );
  } else if (s.stage === "track" && v.track) {
    const t = v.track;
    body = (
      <Ida data={{ "data-interview-stage": "track" }}>
        <p className="m-0">Last thing. Once a month I'll show you how the goal is going and what changed. Which day of the month should I check in with you?</p>
        <div className="flex flex-wrap gap-1.5" data-interview-days>
          {t.dayChoices.map((day) => <button key={day} type="button" className={day === t.suggestedDay ? BTN : CHIP} disabled={s.busy} onClick={() => void s.act((a) => setCheckIn(a, piece, year, day))} data-action="set-day">Day {day}</button>)}
        </div>
      </Ida>
    );
  } else if (s.stage === "check" && checkOf(v)) {
    const r = checkOf(v)!;
    const c = r.change!;
    body = (
      <Ida data={{ "data-interview-stage": "check", "data-interview-check": r.key }}>
        <p className="m-0">One thing from your numbers. Your answers are where we start, so I check them against your data.</p>
        <div className="space-y-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13px]" data-interview-compare>
          <p className="m-0"><b>You said:</b> "{r.said}"</p>
          <p className="m-0"><b>Your data shows:</b> {r.data}</p>
        </div>
        <p className="m-0">{c.why} Want me to change the plan to this: <b>{c.now}</b>?</p>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className={BTN} disabled={s.busy} onClick={() => void s.act((a) => decideCheckInChange(a, piece, year, r.key, "approve"))} data-action="check-approve">Yes, change it</button>
          <button type="button" className={PLAIN} disabled={s.busy} onClick={() => void s.act((a) => decideCheckInChange(a, piece, year, r.key, "decline"))} data-action="check-decline">Keep what I said</button>
        </div>
        <p className={SMALL}>I never change your plan without your yes.</p>
      </Ida>
    );
  } else if (s.stage === "blocked" && v.writeBlock) {
    const b = v.writeBlock;
    body = (
      <Ida data={{ "data-interview-stage": "blocked" }}>
        <p className="m-0" data-interview-block>{b.words}</p>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className={BTN} disabled={s.busy} onClick={() => void s.act((a) => getFlow(a, piece, year, true))} data-action="read-again">{s.busy ? "Reading your books..." : b.action}</button>
          {b.source && <Link to={b.source.path} className={PLAIN} data-action="open-books">Open {b.source.label}</Link>}
        </div>
        <p className={SMALL}>Your answers, your goal and your plan steps are saved.</p>
      </Ida>
    );
  } else if (s.stage === "write") {
    body = (
      <Ida data={{ "data-interview-stage": "write" }}>
        <p className="m-0">That's everything I need. Ready for me to write your {year} plan from your answers?</p>
        <div><button type="button" className={BTN} disabled={s.busy} onClick={() => void s.act((a) => writePlanFromFlow(a, piece, year))} data-action="write-plan">{s.busy ? "Writing your plan..." : `Write my ${year} plan`}</button></div>
        <p className={SMALL}>A plan written before this is kept as its own version.</p>
      </Ida>
    );
  } else if (s.stage === "done" && v.written) {
    body = (
      <Ida data={{ "data-interview-stage": "done" }}>
        <p className="m-0">Next: read your plan and approve it. Nothing starts until you do.</p>
        <div className="flex flex-wrap gap-1.5">
          <Link to={`${BUSINESS_PLAN_ROUTE}&show=doc`} className={BTN} data-action="open-plan">{W.openPlan}</Link>
          {v.next && s.onStrategy && <button type="button" className={PLAIN} onClick={() => s.onStrategy!({ piece: v.next!.piece, year })} data-action="next-strategy">Start your {shortName(v.next.name)}</button>}
        </div>
        {v.next && <p className={SMALL}>{v.next.words}</p>}
      </Ida>
    );
  }
  return (
    <div className="space-y-2.5" data-interview-current={s.stage} data-tour="ida-plan-interview">
      {body}
      {status}
      {v.path && FLOW_PIECES.includes(piece) && <p className="m-0 pl-8 text-[11.5px] text-slate-500"><Link to={`${v.path}?tab=${s.stage === "question" || s.stage === "brief" ? "discover" : s.stage === "goal" ? "goal" : s.stage === "card" || s.stage === "watch" ? "plan" : "track"}`} className="underline" data-action="open-full-view">{W.openFull}</Link></p>}
      {reader}
    </div>
  );
}

/* ── a document in the pane ──────────────────────────────────────────────── */

export function FlowDocReader({ doc }: { doc: FlowDoc }) {
  const [at, setAt] = useState(0);
  const sec = doc.sections[Math.min(at, doc.sections.length - 1)];
  const download = () => {
    const url = URL.createObjectURL(new Blob([docHtml(doc)], { type: "text/html" }));
    const a = document.createElement("a");
    a.href = url; a.download = docFileName(doc);
    document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  return (
    <article className="flex min-h-0 flex-1 flex-col" data-flow-doc={doc.key}>
      <header className="flex flex-none items-start gap-2 px-4 pb-2 pt-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-bold leading-snug text-slate-900" data-reader-title>{doc.title}</h3>
          {doc.kicker && <p className="text-[12px] text-slate-500">{doc.kicker}</p>}
        </div>
        <button type="button" onClick={download} className="inline-flex flex-none items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[12px] font-semibold text-slate-900 hover:bg-slate-50" data-reader-download><Download className="h-3.5 w-3.5" aria-hidden />{PANE_WORDS.download}</button>
      </header>
      {doc.sections.length > 1 && (
        <div className="flex flex-none flex-wrap gap-1 border-b border-slate-200 px-4 pb-2" role="tablist" aria-label="Sections" data-reader-sections>
          {doc.sections.map((x, i) => (
            <button key={i} type="button" role="tab" aria-selected={i === at} onClick={() => setAt(i)}
              className={`rounded-full border px-2.5 py-0.5 text-[12px] ${i === at ? "font-semibold text-slate-900" : "border-slate-200 text-slate-600"}`}
              style={i === at ? { borderColor: IDA_ACCENT, background: `${IDA_ACCENT}14` } : undefined} data-reader-section={i}>{sectionLabel(x, i)}</button>
          ))}
        </div>
      )}
      {sec && (
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 text-[13.5px] leading-relaxed text-slate-800" data-reader="section">
          <h4 className="mb-1 text-[16px] font-bold text-slate-900">{sectionLabel(sec, at)}</h4>
          {sec.paragraphs.map((p, i) => <p key={i} className="mb-2">{p}</p>)}
          {sec.bullets.length > 0 && <ul className="list-disc space-y-1 pl-5">{sec.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul>}
        </div>
      )}
    </article>
  );
}

/* ── both halves in one place (a chat with no shared box) ────────────────── */

export function PlanInterviewInline({ piece, year }: { piece: Piece; year: number }) {
  const ref = useMemo(() => ({ piece, year }), [piece, year]);
  const [text, setText] = useState("");
  const s = usePlanInterview(ref, { fill: setText });
  const send = () => { const t = text.trim(); if (t && s.reply(t)) setText(""); };
  const takes = s.stage === "question" || s.stage === "goal" || s.stage === "card";
  return (
    <PlanInterviewContext value={s}>
      <div className="space-y-2.5" data-do-part="strategy_flow" data-flow-piece={piece}>
        <InterviewHistory />
        <InterviewCurrent />
        {takes && (
          <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-end gap-2 pl-8" data-interview-inline-reply>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder={s.hint} aria-label="Reply to IDA" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-[13px]" />
            <button type="submit" className={BTN} disabled={s.busy || !text.trim()}>Send</button>
          </form>
        )}
      </div>
    </PlanInterviewContext>
  );
}
