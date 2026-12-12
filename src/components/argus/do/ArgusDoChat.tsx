// ArgusDoChat - one chat's conversation when IDA can do work (scope
// SCOPE_ARGUS_DOES_IT_2026-11-06; mockup tabs 1 to 5). The Ask ARGUS bubble
// (AskArgusPanel: the small chat and the side panel) and AI Projects and Chat (AskArgusPage)
// both draw it for the chat that is open, from that chat's own conversation
// (lib/argusDoStore.ts; 9 Nov 2026: every Ask ARGUS is a new chat), only when
// GET /argus/do/enabled said yes.
//
//   The chat     `chat.id` is the chat's id (an empty new chat's is the session's
//                draft id); onAsked makes the chat in the list with its first
//                question (and moves it to the top after); onConversation keeps
//                the conversation id the server gives its first question.
//
//   Free first   a how-do-I, where-is, this page or I'm stuck question is answered
//                from the help index, as the bubble always has, with no AI usage
//                (lib/argusDo.ts doRoute); everything else goes to /argus/do.
//   While a permission card waits, a plain yes or no typed in the box answers it (lib/argusDo.ts
//                typedCardAnswer); anything else is a new question and the card keeps waiting
//                (series video 13 Nov 2026: a new ask was sent as a change and declined the card).
//   Busy         Send and the cards' buttons wait; "ARGUS is working on it..." is read out.
//   Failures     one plain sentence (lib/argusDo.ts doFailure), never the raw answer.
//
// Ask IDA (approved mockup walks/MOCKUP_ASK_IDA_CHAT_2026-11-10.html, 11 Nov 2026): the same
// conversation in three sizes. variant small = the bubble's small chat (state A), panel = the
// docked side panel (state B, "Reply to IDA"), page = the full chat page (state C: the quick
// asks above the box and "IDA asks before it sends, posts or changes anything." under it).
// Your words sit on the right in the action color; IDA's answers beside its orb.
// Ask IDA v2 (MOCKUP_IDA_CHAT_2026-11-16, 16 Nov 2026): the empty chat shows the HD IDA AI logo and its
// starts name the page you are on (lib/argusDo.ts doEmptyStarts); each answer that read something carries
// "Looked at: ... Show work" (components/ida/IdaWork.tsx); in the panel Show work adds the chat's IDA
// Advanced use so far and "See it all in the full chat" (onSeeAll); on a phone it opens its own screen
// (onShowWork).
//   Not owned    a request whose words are only for products the business does not have
//                (lib/idaRouting.ts missingProductFor) is answered here, plainly, with a link
//                to that product's plans: nothing is sent, nothing is used, nothing is bought.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { AlertTriangle, ArrowUp, Loader2 } from "lucide-react";
import { TONE, textOnColor } from "../../../config/productTheme";
import { planPagePath } from "../../../lib/productAccess";
import { missingProductFor, notOwnedMessage, type RoutedProduct } from "../../../lib/idaRouting";
import { ASK_IDA_FOOT, ASK_IDA_PLACEHOLDER, ASK_IDA_REPLY_PLACEHOLDER, IDA_NAME } from "../../../lib/askIda";
import { IDA_ACCENT, IdaHdLogo } from "../../ida/IdaParts";
import { HELP_INDEX } from "../../../hooks/useFreeAnswers";
import { useArgusDoConversation } from "../../../hooks/useArgusDo";
import { answerData, type DataSources } from "../../../lib/askArgusData";
import { pageEntryFor, type BubbleDeps } from "../../../lib/askArgusBubble";
import { withLive } from "../../../lib/idaBasic/live";
import { useIdaBasicLog } from "../../../hooks/useIdaBasicLog";
import { useIdaBasicSemantic } from "../../../hooks/useIdaBasicSemantic";
import { semanticMap } from "../../../lib/idaBasic/serverCorpus";
import { DIDNT_WORK_LABEL, FIXED_LABEL, type TicketPrefill } from "../../../lib/idaBasic/route";
import { warmIdaBasic, type Turn } from "../../../lib/idaBasic/engine";
import type { ChatMessage } from "../../../lib/askArgus";
import { helpExcerptsFor, helpQueryOf, onScreenExcerpt, pageTextOf, withOnScreen } from "../../../lib/idaHelpContext";
import {
  DO_BUSY_WORDS, DO_SLOW_MS, DO_STILL_WORKING, DO_TRY_AGAIN, DO_CHANGE_PLACEHOLDER, basicTurnsSince, collapseRepeatedShows, DO_INTRO, DO_PAGE_STARTS, PLAN_SOCIAL_START, doEmptyStarts, doRoute, typedCardAnswer,
  type ArgusDoApi, type PermissionChoice, type SchedulePicked,
} from "../../../lib/argusDo";
import { launchHelpTopic, launchJourneyStep, type HelpMode, type TopicMode } from "../../walkthroughs/walkthroughLaunchBus";
import { topicForTourId } from "../../../help/topics";
import { HelpAnswerParts } from "../HelpAnswerParts";
import { TicketForm } from "../TicketForm";
import { ArgusDoParts } from "./ArgusDoParts";
import { useIdaWebsitePublisher } from "../../../arion/sites/useIdaWebsitePublisher";
import { isAiStarter } from "../../../lib/businessPlan";
import { MANAGERS } from "../../../lib/managers";
// Consultant mode ("Your IDA, working in a client's business", approved 17 Nov 2026).
import { useIdaWorkingIn } from "../../../hooks/useArgusDo";
import { WorkingInStrip } from "../../ida/InClientCards";
import { useAgentKnowledge } from "../../../hooks/useAgentKnowledge";
import { contentStateOf, earlierOf, monthsToSend, shownMonth } from "../../../lib/contentState";
import { useChatPane, useComposerFill } from "../../ida/ChatPane";
import { documentsState } from "../../../lib/chatDocuments";
import { InterviewCurrent, InterviewHistory, PlanInterviewContext, usePlanInterview } from "../../ida/PlanInterview";
import { DraftClaims } from "../knowledge/ContentPlanChatCard";
import { strategyStarterOf, type StrategyFlowRef } from "../../../lib/strategyFlow";

const CONTENT_ROLES = ["arion.blog", "arion.social"] as const;

export interface FreeHelp {
  localDeps: BubbleDeps;
  sources: () => DataSources;
  /** The business's name (the support ticket's prefill). */
  business?: string | null;
}

/** The chat (hooks/useArgusDo.ts DoChatRef): its id, conversation id, and since 19 Nov 2026 its kept free answers. */
export type DoChatRef = import("../../../hooks/useArgusDo").DoChatRef;

export interface ArgusDoChatProps {
  /** small: the bubble's chat (A); panel: the side panel (B); page: the full chat page (C). */
  variant: "small" | "panel" | "page";
  businessId: string | null;
  chat: DoChatRef;
  /** A question was asked (typed, a start button, a change): the chat is made with it, or moved to the top. */
  onAsked?: (text: string) => void;
  api: ArgusDoApi & { ready?: boolean };
  free: FreeHelp;
  /** The bubble steps aside before a tour starts, so the spotlight can reach the page. */
  onStepAside?: () => void;
  /** true: the business does not have this product (decided); false or null: it does, or no one knows yet. */
  locked?: (product: RoutedProduct) => boolean | null;
  /** The full page's line under the box (the usage line). */
  foot?: ReactNode;
  /** The panel: Show work's "See it all in the full chat". */
  onSeeAll?: (() => void) | null;
  /** The phone: Show work opens its own screen. */
  onShowWork?: (() => void) | null;
  /** A first message to send once, as the owner's own (n goes up each time a screen asks; 16 Nov 2026). */
  autoAsk?: { n: number; text: string } | null;
  /** This chat is a strategy's interview ("2027 plan: Digital Brand"): the interview is drawn in it, with no message sent. */
  strategy?: StrategyFlowRef | null;
  /** A typed starter ("Let's do my 2027 business plan") opens that strategy's own chat instead of being sent. */
  onStrategy?: ((ref: StrategyFlowRef) => void) | null;
  /** The interview moved on (an answer saved, a step decided): the plan's header reads its progress again. */
  onInterviewView?: (() => void) | null;
  /** Words put in the box once, for the owner to finish and send (the plan's Change something). Never sent by itself. */
  fillOnce?: { n: number; text: string } | null;
}

/** Every screen-made first message already sent, by the ask itself (a chat drawn again never sends it twice). */
export const AUTO_ASKS_SENT = new WeakSet<object>();

export function ArgusDoChat({ variant, businessId, chat, onAsked, api, free, onStepAside, locked, foot, onSeeAll, onShowWork, autoAsk = null, strategy = null, onStrategy = null, onInterviewView = null, fillOnce = null }: ArgusDoChatProps) {
  const { pathname } = useLocation();
  const { store, state } = useArgusDoConversation(businessId, chat, api);
  const [input, setInput] = useState("");
  const [freeBusy, setFreeBusy] = useState(false);
  const [ticketOpen, setTicketOpen] = useState(false);
  const logBasic = useIdaBasicLog();
  const meaningOf = useIdaBasicSemantic();
  // IDA Basic's ticket, filled in (16 Nov 2026).
  const [ticketPrefill, setTicketPrefill] = useState<TicketPrefill | null>(null);
  const openTicket = (m?: ChatMessage) => { setTicketPrefill(m?.basic?.ticket ?? null); setTicketOpen(true); };
  const scroller = useRef<HTMLDivElement>(null);
  // Which content card shows which article: a later card for the same piece says "Same draft as above" (Codex r13).
  const draftClaims = useMemo(() => new Map<string, string>(), [state.entries]);
  // A document's Change it and a question's suggestion chips put their words in the box; the owner finishes and sends.
  const box = useRef<HTMLTextAreaElement>(null);
  const fillBox = (text: string) => {
    setInput(text);
    window.setTimeout(() => { const el = box.current; if (el) { el.focus(); el.setSelectionRange(text.length, text.length); } }, 0);
  };
  useComposerFill(fillBox);
  // THE PLAN INTERVIEW IS THIS CONVERSATION (approved mockup MOCKUP_PLAN_INTERVIEW_IN_CHAT_2026-11-20): a chat marked for
  // a strategy, or one whose turns carry the strategy_flow part, draws the interview as chat bubbles; a typed reply
  // that is the owner's answer is saved to the question on screen (components/ida/PlanInterview.tsx).
  const strategyRef = useMemo<StrategyFlowRef | null>(() => {
    if (strategy) return strategy;
    for (let i = state.entries.length - 1; i >= 0; i -= 1) {
      const e = state.entries[i];
      const part = e.from === "argus" ? e.parts.find((x) => x.type === "strategy_flow") : null;
      if (part && part.type === "strategy_flow") return { piece: part.piece, year: part.year };
    }
    return null;
  }, [strategy?.piece, strategy?.year, state.entries]); // eslint-disable-line react-hooks/exhaustive-deps
  const interview = usePlanInterview(strategyRef, { fill: fillBox, onStrategy });
  // The plan's header follows the interview: told each time the view the server answered changes.
  const interviewAt = useRef<unknown>(null);
  useEffect(() => {
    if (!interview.view || interviewAt.current === interview.view) return;
    const first = interviewAt.current === null;
    interviewAt.current = interview.view;
    if (!first) onInterviewView?.();
  }, [interview.view]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (fillOnce && fillOnce.text) fillBox(fillOnce.text); }, [fillOnce?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  const entry = useMemo(() => pageEntryFor(pathname, HELP_INDEX), [pathname]);
  const pending = store.pendingRequestId();
  const busy = state.busy || freeBusy;
  // A send that hears nothing for 20 s says so (Codex r13 what-needs-me-content: 30 s of a screen with no word on it).
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!busy) { setSlow(false); return; }
    const id = window.setTimeout(() => setSlow(true), DO_SLOW_MS);
    return () => window.clearTimeout(id);
  }, [busy]);
  // Consultant mode: this is the consultant's own IDA, working in the client business that is open (null otherwise).
  const working = useIdaWorkingIn(businessId);
  // Something sent to the client's owner still waits: the chat looks for the owner's answer while it is open.
  const waitingOnOwner = !!working && state.entries.some((e) => e.from === "argus" && e.parts.some((p) => p.type === "sent_for_approval" && !state.answered[p.actionId]));
  useEffect(() => {
    if (!waitingOnOwner) return;
    const look = () => { void store.refreshOwnerAnswers(api); };
    const id = window.setInterval(look, 30_000);
    window.addEventListener("focus", look);
    return () => { window.clearInterval(id); window.removeEventListener("focus", look); };
  }, [waitingOnOwner, store, api]);
  // 7.6: an approved website change is published by this chat, with the Portal's own compile.
  useIdaWebsitePublisher();

  // IDA Basic's How To documents and meaning space, built at an idle moment (not on the first question).
  useEffect(() => {
    const id = window.setTimeout(() => warmIdaBasic(), 400);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const box = scroller.current;
    if (!box) return;
    box.scrollTop = box.scrollHeight;
    // An answer taller than the window opens at its first line, so its words are read before the card under them
    // (Codex r12 write-this-months-posts: only the card's heading showed; the list above it was out of view).
    const answers = box.querySelectorAll<HTMLElement>("[data-do-answer]");
    const mine = answers.length ? answers[answers.length - 1] : null;
    // A card that waits for a press (Allow, No) keeps the buttons in view: the bottom.
    if (mine && !mine.querySelector("[data-do-permission]") && mine.offsetHeight > box.clientHeight * 0.85 && state.entries[state.entries.length - 1]?.from === "argus") {
      // The question it answers stays above it (Codex r13: scrolled to the answer's first line, the question was out of view).
      const asked = mine.previousElementSibling as HTMLElement | null;
      const from = asked && asked.hasAttribute("data-do-you") ? asked : mine;
      box.scrollTop = from.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 4;
    }
  }, [state.entries.length, busy, ticketOpen, interview.view, interview.busy, interview.math, interview.stage]);

  // The help that fits the question goes with it, so IDA's AI answers a how-to from the real screens (16 Nov 2026).
  // The month plan's state goes with each message (lib/contentState.ts): IDA's model reads it on IDA Advanced/Ultra
  // (LUMEN drops it for IDA Basic), and an older chat's earlier messages go with its first turn (D-IDA-NOT-A-REAL-CHAT).
  const knowledge = useAgentKnowledge();
  const arionOn = locked?.("arion") !== true;
  // The Documents pane rides along (titles and status only), so IDA can hide what is approved or sent when asked.
  const docsPane = useChatPane();
  const docsFor = () => (docsPane ? { documents: documentsState(docsPane.docs, docsPane.hideDone), docsHidden: docsPane.hideDone } : {});
  const contentFor = async () => {
    const extra = docsFor();
    if (!arionOn || !knowledge.ready) return extra.documents ? { shown: null, months: [], ...extra } : null;
    const shown = shownMonth(state.entries as Parameters<typeof shownMonth>[0]);
    let tz: string | null = null;
    const months = await Promise.all(monthsToSend(shown).map(async (month) => {
      const out = await Promise.all(CONTENT_ROLES.map((r) => knowledge.plan(r, month, { withDrafts: true }).catch(() => null)));
      tz = tz || out.find((o) => o?.timeZone)?.timeZone || null;
      return { month, roles: [...CONTENT_ROLES], items: out.flatMap((o) => o?.items || []) };
    }));
    return { ...contentStateOf(months, tz, shown), ...extra };
  };
  // meaning: the meaning model's near sections already fetched for IDA Basic, so the help leads with IDA Basic's own
  // sections (D-ASK-IDA-PANEL-MISSES-QUESTIONS-THE-BANK-PASSES, 27 Nov 2026).
  const ask = (text: string, meaning: ReturnType<typeof semanticMap> = null) => {
    // The page the chat is open on leads the help too (pathname, D-PBP-S5-INSIGHTS-ANSWER).
    const page = { path: pathname, ...(entry?.name ? { title: entry.name } : {}) };
    // What the owner sees on the page (its numbers, names, empty states) leads the help, with what the page is for and
    // its Open, so the answer uses the page and never says it can't see it (Insights 29 Nov; every page D-S4-IDA-CANT-SEE).
    const screen = onScreenExcerpt(pathname, entry?.name ?? null, typeof document !== "undefined" ? pageTextOf(document.querySelector("main") as HTMLElement | null) : null, entry?.answer ?? null);
    // A correction or short follow-up is searched with the question before it (ask-ida-pass3-1208, test bank x01#2).
    const lastAsked = [...(state.entries as Array<{ from: string; text?: string }>)].reverse().find((e) => e.from === "you" && e.text && e.text !== text)?.text || null;
    const help = withOnScreen(helpExcerptsFor(helpQueryOf(text, lastAsked), HELP_INDEX, meaning, pathname), screen);
    setFreeBusy(true);
    void contentFor().catch(() => null).then((content) => {
      setFreeBusy(false);
      // earlier: the kept chat's messages, and the turns IDA Basic answered here since the last answer (every turn, test bank B12).
      void store.ask(api, text, page, help, { content, earlier: [...earlierOf(chat.kept), ...basicTurnsSince(state.entries as Parameters<typeof basicTurnsSince>[0])], project: chat.project ?? null });
    });
  };
  const choose = (requestId: string, choice: PermissionChoice, change?: string, pick?: SchedulePicked) => void store.answer(api, requestId, choice, change, pick);

  const send = async (raw?: string) => {
    const text = (raw ?? input).trim();
    if (!text || busy) return;
    // A typed starter opens that strategy's own chat (one per strategy and year); nothing is sent, so it can never be
    // sent twice (D-SBP-START-INTERVIEW-SENT-TWICE).
    const starter = onStrategy ? strategyStarterOf(text) : null;
    if (starter) { setInput(""); onStrategy!(starter); return; }
    // The owner's answer to the question, goal or plan card on screen is saved there; a question for IDA goes on below.
    if (strategyRef && interview.reply(text)) { setInput(""); return; }
    setInput("");
    onAsked?.(text);
    // A permission card is waiting: only a plain yes or no answers it; anything else is asked as new.
    if (pending && raw === undefined) {
      const answer = typedCardAnswer(text);
      if (answer) { choose(pending, answer); return; }
    }
    // IDA Basic follows the conversation ("how do I disconnect it" after LinkedIn): the free answers so far, and what was asked.
    const turns: Turn[] = state.entries.slice(-12).flatMap((e): Turn[] => (e.from === "you" ? [{ from: "you", text: e.text }] : e.from === "help" ? [{ from: "ida", text: e.message.text, basic: e.message.basic ?? null }] : []));
    const lastTrouble = [...turns].reverse().find((x) => x.from === "ida")?.basic?.trouble;
    if (lastTrouble && (text === FIXED_LABEL || text === DIDNT_WORK_LABEL)) logBasic({ event: text === FIXED_LABEL ? "fixed" : "not_fixed", question: text, intent: "feedback", sections: [], confidence: 1 }, lastTrouble.area);
    // The managers' and the Business Manager's starters always go to IDA's AI (walk 18 Nov 2026: "Talk through my
    // Strategic Business Plan" got IDA Basic's trouble answer on an Ultra business).
    if (isAiStarter(text, MANAGERS.map((m) => m.starter))) { ask(text); return; }
    // Consultant mode: everything goes to the consultant's own IDA. The free answers and the "not in your plan"
    // line are about the business you own; here IDA says herself which piece the client's plan is missing.
    if (working) { ask(text); return; }
    // IDA Basic's meaning model on LUMEN (free, our own server): the sections nearest the question in meaning, or null
    // (off, slow past SEMANTIC_WAIT_MS, or an error) and IDA Basic answers from the words alone.
    setFreeBusy(true);
    let near = null;
    try { near = await meaningOf(text, turns); } finally { setFreeBusy(false); }
    const r = doRoute(text, pathname, { ...free.localDeps, turns, business: free.business ?? null, meaning: semanticMap(near), inContent: !!shownMonth(state.entries as Parameters<typeof shownMonth>[0]) });
    if (r.kind === "do") {
      // Only for products the business does not have: said plainly, with that product's plans (no AI usage).
      const missing = locked ? missingProductFor(text, locked) : null;
      if (missing) {
        store.addLocal([{ from: "you", text }, { from: "help", message: notOwnedMessage(missing, planPagePath(missing)) }]);
        return;
      }
      ask(text, semanticMap(near));
      return;
    }
    const route = r.route;
    if (route.kind === "ticket") {
      store.addLocal([{ from: "you", text }, { from: "help", message: { text: "Tell us what's wrong and we'll get back to you at your account email.", ticket: true } }]);
      openTicket();
      return;
    }
    if (route.kind === "answer") {
      logBasic(route.log, route.message.basic?.trouble?.area);
      if (!route.message.basic?.state) { store.addLocal([{ from: "you", text }, { from: "help", message: route.message }]); return; }
      store.addLocal([{ from: "you", text }]);
      setFreeBusy(true);
      try {
        const shown = await withLive(route.message, { ...free.sources(), business: free.business ?? null, index: HELP_INDEX });
        store.addLocal([{ from: "help", message: shown }]);
      } finally {
        setFreeBusy(false);
      }
      return;
    }
    store.addLocal([{ from: "you", text }]);
    setFreeBusy(true);
    try {
      const a = await answerData(route.intent, route.asked || text, free.sources(), HELP_INDEX, route.flowName, route.limit ?? null);
      store.addLocal([{ from: "help", message: { text: a.text, pages: a.pages, suggestions: a.suggestions, note: a.note, tone: a.tone, ...(a.basic ? { basic: a.basic } : {}) } }]);
    } finally {
      setFreeBusy(false);
    }
  };

  // A screen asked for this chat with its first message ("Plan my social media"): sent once, when the chat is ready.
  // Once per ask, also when this chat is drawn again (the small chat and the side panel are two of it; production
  // audit 8 Dec 2026: one "Plan my social media" ran twice, two chats, 28 credits): AUTO_ASKS_SENT keeps the ask.
  const autoSeen = useRef(0);
  useEffect(() => {
    if (!autoAsk || autoAsk.n === autoSeen.current || AUTO_ASKS_SENT.has(autoAsk) || state.loading || busy) return;
    autoSeen.current = autoAsk.n;
    AUTO_ASKS_SENT.add(autoAsk);
    void send(autoAsk.text);
  }, [autoAsk, state.loading, busy]); // eslint-disable-line react-hooks/exhaustive-deps

  const stepAside = (go: () => void) => {
    if (!onStepAside) { go(); return; }
    onStepAside();
    window.setTimeout(go, 250);
  };
  const showMe = (stepId: string, mode: HelpMode) => stepAside(() => launchJourneyStep(stepId, mode));
  const runTopic = (topicId: string, mode: TopicMode) => stepAside(() => launchHelpTopic(topicId, mode));

  const wide = variant === "page";
  // The last question the owner asked here: Try again sends it again (a note for a failed send).
  const lastQuestion = [...(state.entries as Array<{ from: string; text?: string }>)].reverse().find((x) => x.from === "you" && x.text)?.text || null;
  const placeholder = pending ? DO_CHANGE_PLACEHOLDER : strategyRef ? interview.hint : working ? working.placeholder : variant === "panel" && state.entries.length > 0 ? ASK_IDA_REPLY_PLACEHOLDER : ASK_IDA_PLACEHOLDER;
  // Where the interview's history sits: at the turn that began it, or first in a chat opened for the strategy.
  const flowEntryId = strategyRef ? state.entries.find((e) => e.from === "argus" && e.parts.some((x) => x.type === "strategy_flow"))?.id ?? null : null;

  return (
    <PlanInterviewContext value={interview}>
    <DraftClaims.Provider value={draftClaims}>
    <div className="flex min-h-0 flex-1 flex-col" data-argus-do data-tour="argus-do-chat" {...(strategyRef ? { "data-plan-interview": strategyRef.piece } : {})}>
      {working && <WorkingInStrip working={working} />}
      <div
        ref={scroller}
        role="log"
        aria-live="polite"
        aria-label={`Conversation with ${IDA_NAME}`}
        className={`relative min-h-0 flex-1 space-y-2.5 overflow-y-auto bg-slate-50 ${wide ? "px-4 py-3" : "px-3 py-3"}`}
      >
        {state.loading && <p className="text-xs text-slate-500" role="status">Loading your conversation...</p>}
        {strategyRef && !flowEntryId && !state.loading && <InterviewHistory />}
        {!state.loading && state.entries.length === 0 && !strategyRef && (
          <div className="py-3 text-center" data-do-empty>
            <IdaHdLogo size={variant === "small" ? 72 : 96} />
            <p className="mt-2 text-sm font-semibold text-slate-800">What can I do for you?</p>
            <p className="mx-auto mt-0.5 max-w-md text-xs text-slate-600">{DO_INTRO}</p>
            {/* IDA runs your social media (question 1): the plan chat's starter, for a business with ARION. */}
            {locked?.("arion") !== true && (
              <div className="mt-3 flex justify-center" data-do-start-social>
                <button type="button" onClick={() => void send(PLAN_SOCIAL_START)} className="rounded-full px-3 py-1 text-[11px] font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500" style={{ background: IDA_ACCENT, color: textOnColor(IDA_ACCENT) }} data-tour="ida-plan-social-start">{PLAN_SOCIAL_START}</button>
              </div>
            )}
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {doEmptyStarts(entry?.name || null).filter((q) => !(q.text === DO_PAGE_STARTS[1] && locked?.("arion") === true)).map((q) => (
                <button key={q.label} type="button" onClick={() => (q.fill ? fillBox(q.fill) : void send(q.text))} className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500" data-do-start={q.fill ? "fill" : "send"}>{q.label}</button>
              ))}
            </div>
          </div>
        )}
        {collapseRepeatedShows(state.entries).map((e) => {
          if (e.from === "you") {
            return (
              <div key={e.id} className="flex justify-end" data-do-you>
                <div className="max-w-[88%] whitespace-pre-line rounded-[14px_14px_4px_14px] px-3 py-2 text-[13px]" style={{ background: IDA_ACCENT, color: textOnColor(IDA_ACCENT) }}>
                  <span className="sr-only">You: </span>{e.text}
                </div>
              </div>
            );
          }
          if (e.from === "argus") {
            // The interview's turn: its words stay, and the interview is drawn as conversation right under them.
            const rest = e.id === flowEntryId ? e.parts.filter((x) => x.type !== "strategy_flow") : e.parts;
            if (e.id === flowEntryId && rest.length === 0) return <InterviewHistory key={e.id} />;
            return (
              <div key={e.id} className="space-y-2.5" data-do-answer>
              <ArgusDoParts
                parts={rest}
                answered={state.answered}
                undone={state.undone}
                busy={busy}
                // A suggestion's Do it sends its ask straight to ARGUS (the server wrote it).
                onAsk={(text) => { if (!busy) { onAsked?.(text); ask(text); } }}
                onChoose={choose}
                onUndo={(actionId) => void store.undo(api, actionId)}
                // A playbook card (the proposal job): its answer is the owner's next turn.
                cards={state.cards}
                onCard={(cardId, a, words) => { if (!busy) void store.answerCard(api, cardId, a, words); }}
                onSeeAll={onSeeAll}
                onShowWork={onShowWork}
                loadPreview={api.websiteChange}
              />
              {e.id === flowEntryId && <InterviewHistory />}
              </div>
            );
          }
          if (e.from === "note") {
            return (
              <p key={e.id} className={`rounded-lg px-3 py-2 text-[12px] ring-1 ${e.tone === "bad" ? `${TONE.bad.box} ${TONE.bad.ring}` : `${TONE.warn.box} ${TONE.warn.ring}`}`} role={e.tone === "bad" ? "alert" : "status"} data-do-note={e.tone}>
                <AlertTriangle className="mr-1 inline h-3.5 w-3.5" aria-hidden />{e.words}
                {e.tone === "bad" && lastQuestion && !busy && (
                  <button type="button" onClick={() => void send(lastQuestion)} className="ml-2 font-semibold underline" data-do-try-again>{DO_TRY_AGAIN}</button>
                )}
              </p>
            );
          }
          const m = e.message;
          return (
            <div key={e.id} className="flex justify-start" data-do-help>
              <div className={`max-w-[92%] rounded-[14px_14px_14px_4px] px-3 py-2 text-[13px] leading-snug ${m.tone === "warn" ? `${TONE.warn.box} ring-1 ${TONE.warn.ring}` : m.tone === "bad" ? `${TONE.bad.box} ring-1 ${TONE.bad.ring}` : "bg-white text-slate-800 ring-1 ring-slate-200"}`}>
                <span className="whitespace-pre-line">{m.text}</span>
                <HelpAnswerParts
                  m={{ ...m, id: e.id, at: "", from: "argus" }}
                  onAsk={(q) => void send(q)}
                  onTour={(id) => { const t = topicForTourId(id); if (t) runTopic(t.id, "tour"); }}
                  onTicket={openTicket}
                  onShowMe={showMe}
                  onTopic={runTopic}
                />
              </div>
            </div>
          );
        })}
        {strategyRef && !state.loading && <InterviewCurrent />}
        {busy && (
          <p className="inline-flex items-center gap-1.5 text-xs text-slate-600" role="status" data-do-busy {...(slow ? { "data-do-slow": "" } : {})}>
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />{slow ? DO_STILL_WORKING : DO_BUSY_WORDS}
          </p>
        )}
        {ticketOpen && (
          <TicketForm
            key={ticketPrefill?.subject || "ticket"}
            prefill={ticketPrefill}
            extraContext={ticketPrefill ? { source: "IDA Basic", area: ticketPrefill.area, tried: ticketPrefill.tried } : null}
            onClose={() => { setTicketOpen(false); setTicketPrefill(null); }}
            onSubmitted={(ref) => {
              if (ticketPrefill) logBasic({ event: "ticket_sent", question: ticketPrefill.subject, intent: "troubleshoot", sections: [], confidence: 1 }, ticketPrefill.area);
              store.addLocal([{ from: "help", message: { text: ref ? `Your ticket #${ref} is in. We'll reply at your account email; keep that number if you follow up.` : "Your ticket is in. We'll reply at your account email." } }]);
            }}
          />
        )}
      </div>

      <div className={`flex flex-col gap-2 border-t border-slate-200 bg-white ${wide ? "px-4 py-3" : "px-3 py-2.5"}`} data-ida-foot>
        {wide && !strategyRef && (
          <div className={`flex-wrap gap-1.5 ${state.entries.length ? "hidden min-[1000px]:flex" : "flex"}`} data-ida-suggest>
            {DO_PAGE_STARTS.map((q) => (
              <button key={q} type="button" onClick={() => void send(q)} disabled={busy} className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-800 hover:bg-slate-50 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500">{q}</button>
            ))}
          </div>
        )}
        <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="flex items-end gap-2 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 focus-within:ring-2 focus-within:ring-sky-500">
          <textarea
            ref={box}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }}
            rows={wide ? 2 : 1}
            placeholder={placeholder}
            className="min-w-0 flex-1 resize-none border-0 bg-transparent px-1 py-1 text-sm focus:outline-none"
            aria-label={pending ? `Answer yes or no, or message ${IDA_NAME}` : `Message ${IDA_NAME}`}
            data-tour="argus-do-message"
            data-do-input
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            aria-busy={busy || undefined}
            aria-label="Send"
            title="Send"
            className="grid h-[30px] w-[30px] flex-none place-items-center rounded-lg disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            style={{ background: IDA_ACCENT, color: textOnColor(IDA_ACCENT) }}
            data-tour="argus-do-send"
            data-do-send
          >
            <ArrowUp className="h-4 w-4" aria-hidden />
          </button>
        </form>
        {wide && <span className={`text-xs text-slate-500 ${state.entries.length ? "hidden min-[1000px]:inline" : ""}`} data-ida-asks-first>{ASK_IDA_FOOT}</span>}
        {foot}
      </div>
    </div>
    </DraftClaims.Provider>
    </PlanInterviewContext>
  );
}

export default ArgusDoChat;
