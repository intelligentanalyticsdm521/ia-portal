// AskArgusPanel - Ask ARGUS, the chat bubble's panel (Brandon, 21 Oct 2026:
// "ask argus is not a freaking nav menu it's literally on your screen, it's the
// bottom right chat bubble"). It opens in place, over the page, and never
// navigates on its own.
//
//   Answers    free, from our own help index and the business's own data
//              (lib/askArgusBubble.ts routeBubble, hooks/useFreeAnswers.ts):
//              no model call, so every answer says "No AI usage was used".
//              routeBubble has no Research route and this file holds no
//              Research address and no POST (test/ask-argus-bubble.test.mjs).
//   This page  it knows the page on screen: "how does this work" means it.
//   Buttons    Open goes to the page (the panel stays open over it); Show me
//              steps the panel aside and starts that page's tour here; a Help
//              topic's answer offers Tour | Self Guided | How To | Open <page>.
//   Chats      every Ask ARGUS is a new chat (9 Nov 2026, SCOPE_ARGUS_RUNS_THE_BUSINESS
//              section 2): a question asked with no chat open starts one, named
//              from the ask and listed in ARGUS > AI Projects and Chat with
//              "Started in Ask ARGUS" (via: "bubble"). The bubble reopens the
//              chat you were last in, + New chat starts another, and the page
//              and the bubble show the same chat: both draw one session
//              (lib/askArgusSession.ts) over the business's chats on the server
//              (platform-api /me/argus/chats), so a chat started on a phone
//              goes on on a computer.
//
//   Doing it  when GET /argus/do/enabled says yes for this business (scope
//              SCOPE_ARGUS_DOES_IT_2026-11-06, the pilot), a new chat holds
//              ArgusDoPanel instead: ask anything, or ask ARGUS to do it, with the
//              owner's allow (components/argus/do/), each chat its own
//              conversation on the server (Chat.do_conversation_id). A chat
//              whose messages are kept in the document (one from before, or
//              from AI Projects and Chat) opens as below. The old shared
//              conversation becomes one chat, "Ask ARGUS history"
//              (lib/argusDoChats.ts). Asked and not yet answered, or no:
//              everything below, exactly as it was.
//
// Loaded only when the bubble is first opened (ArgusChatbot lazy-loads it), so
// the help index is not in every page's first download.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { AlertTriangle, MessageSquare, Plus, Send, X } from "lucide-react";
import { useAskArgusChats } from "../../hooks/useAskArgusChats";
import { useProductAccess } from "../../hooks/useProductAccess";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import { HELP_INDEX, useFreeAnswers } from "../../hooks/useFreeAnswers";
import { answerData } from "../../lib/askArgusData";
import {
  addMessage, isDoChat, newChat, newId, setDoConversation, touchChat,
  type ChatMessage, type StorageLike,
} from "../../lib/askArgus";
import { importSharedConversation } from "../../lib/argusDoChats";
import { BUBBLE_INTRO, BUBBLE_PLACEHOLDER, BUBBLE_TITLE, assertFree, bubbleStarts, pageEntryFor, routeBubble } from "../../lib/askArgusBubble";
import { launchHelpTopic, launchJourneyStep, type HelpMode, type TopicMode } from "../walkthroughs/walkthroughLaunchBus";
import { topicForTourId } from "../../help/topics";
import { TicketForm } from "./TicketForm";
import { HelpAnswerParts } from "./HelpAnswerParts";
import { TONE, productColor } from "../../config/productTheme";
import { useArgusDoApi, useArgusDoEnabled } from "../../hooks/useArgusDo";
import { ArgusDoPanel } from "./do/ArgusDoPanel";

function browserStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

const nowIso = () => new Date().toISOString();

export function AskArgusPanel({ open, onClose, newChatAsk = 0 }: {
  open: boolean;
  onClose: () => void;
  /** Goes up each time something opens the bubble on a new chat (lib/askArgusOpen.ts: a phone stop's "Or ask ARGUS to change it"). */
  newChatAsk?: number;
}) {
  const { pathname } = useLocation();
  const { payload } = useProductAccess(pathname);
  const free = useFreeAnswers(payload);
  const businessId = useEffectiveTenantId();
  const storage = useMemo(browserStorage, []);
  // The business's chats, shared with AI Projects and Chat: the chat open there is the chat open here.
  const { session, snap } = useAskArgusChats(businessId);
  const { state, loaded, notSaved } = snap;
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [ticketOpen, setTicketOpen] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  // ARGUS does it: only a yes from the server swaps the window's insides; null (asking) and no keep today's.
  const doApi = useArgusDoApi();
  const doOn = useArgusDoEnabled(businessId) === true;

  // The old shared ARGUS does it conversation becomes one chat in the list, once (nothing is lost).
  useEffect(() => {
    if (!doOn || doApi.ready === false) return;
    void importSharedConversation({ businessId, api: doApi, session, storage });
  }, [doOn, doApi, businessId, session, storage]);

  // Opened on a new chat from elsewhere (a phone stop's "Or ask ARGUS to change it").
  const askSeen = useRef(0);
  useEffect(() => {
    if (newChatAsk === askSeen.current) return;
    askSeen.current = newChatAsk;
    session.newDraft();
    setTicketOpen(false);
  }, [newChatAsk, session]);

  // The chat you were last in (here or on AI Projects and Chat); none: an empty new chat.
  const chat = snap.currentId ? state.chats.find((c) => c.id === snap.currentId) || null : null;
  const entry = useMemo(() => pageEntryFor(pathname, HELP_INDEX), [pathname]);

  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [chat?.messages.length, ticketOpen, open]);

  // A question with no chat open: the new chat, started in Ask ARGUS; its first question names it.
  const startChat = () => session.claimDraft((s, id) => newChat(s, { id, now: nowIso(), via: "bubble" }));
  const newChatHere = () => { session.newDraft(); setTicketOpen(false); };

  const say = (chatId: string, msg: Omit<ChatMessage, "id" | "at" | "from">) => {
    session.update((s) => addMessage(s, chatId, { id: newId("m"), at: nowIso(), from: "argus", ...msg }));
  };

  // ARGUS does it: the open chat (or the empty new one, by the draft id) and its own conversation.
  const doChatId = chat?.id || snap.draftId;
  const onConversation = useCallback((cid: string) => session.update((s) => setDoConversation(s, doChatId, cid)), [session, doChatId]);
  const onDoAsked = (text: string) => {
    if (chat) { session.update((s) => touchChat(s, chat.id, nowIso(), text)); return; }
    session.claimDraft((s, id) => newChat(s, { id, now: nowIso(), via: "bubble", doer: true, title: text }));
  };

  const send = async (raw?: string) => {
    const text = (raw ?? input).trim();
    if (!text || busy) return;
    setInput("");
    const chatId = chat?.id || startChat();
    session.update((s) => addMessage(s, chatId, { id: newId("m"), at: nowIso(), from: "you", text }));
    // THE NO-MODEL GUARD: the bubble's routing has no Research route, and anything else is refused here.
    const route = routeBubble(text, pathname, free.localDeps);
    assertFree(route);
    if (route.kind === "ticket") {
      say(chatId, { text: "Tell us what's wrong and we'll get back to you at your account email.", ticket: true });
      setTicketOpen(true);
      return;
    }
    if (route.kind === "answer") { say(chatId, route.message); return; }
    setBusy(true);
    try {
      const a = await answerData(route.intent, text, free.sources(), HELP_INDEX, route.flowName);
      say(chatId, { text: a.text, pages: a.pages, suggestions: a.suggestions, note: a.note, tone: a.tone });
    } finally {
      setBusy(false);
    }
  };

  // Show me: the panel steps aside so the tour's spotlight can reach the page, then the tour starts here.
  const showMe = (stepId: string, mode: HelpMode) => {
    onClose();
    window.setTimeout(() => launchJourneyStep(stepId, mode), 250);
  };
  // A Help topic's Tour or Self Guided: the same, the panel steps aside first.
  const runTopic = (topicId: string, mode: TopicMode) => {
    onClose();
    window.setTimeout(() => launchHelpTopic(topicId, mode), 250);
  };

  const accent = productColor("argus");

  if (doOn && (!chat || isDoChat(chat))) {
    return (
      <div
        data-app-chrome
        data-ask-argus-panel
        data-ask-argus-does-it
        data-tour="ask-argus-panel"
        role="dialog"
        aria-label={BUBBLE_TITLE}
        hidden={!open}
        className="fixed bottom-5 right-5 z-[9000] flex flex-col overflow-hidden rounded-xl border-2 bg-white shadow-2xl"
        style={{ width: 380, height: 600, maxHeight: "calc(100vh - 40px)", maxWidth: "calc(100vw - 32px)", borderColor: accent, display: open ? undefined : "none" }}
      >
        <ArgusDoPanel
          businessId={businessId}
          chat={{ id: doChatId, conversationId: chat?.do_conversation_id ?? null, onConversation }}
          title={chat?.title || null}
          onAsked={onDoAsked}
          onNewChat={newChatHere}
          api={doApi}
          free={free}
          onClose={onClose}
        />
      </div>
    );
  }

  return (
    <>
      <div
        data-app-chrome
        data-ask-argus-panel
        data-tour="ask-argus-panel"
        role="dialog"
        aria-label={BUBBLE_TITLE}
        hidden={!open}
        className="fixed bottom-5 right-5 z-[9000] flex flex-col overflow-hidden rounded-xl border-2 bg-white shadow-2xl"
        style={{ width: 380, height: 600, maxHeight: "calc(100vh - 40px)", maxWidth: "calc(100vw - 32px)", borderColor: accent, display: open ? undefined : "none" }}
      >
        <div className="flex items-start justify-between gap-2 bg-slate-900 px-4 py-3 text-white">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm font-bold"><MessageSquare className="h-4 w-4" />{BUBBLE_TITLE}</div>
            <div className="truncate text-[11px] text-white/70" data-ask-argus-page>{chat ? chat.title : entry ? `On this page: ${entry.name}` : "Free help: no AI usage"}</div>
          </div>
          <div className="flex flex-shrink-0 items-center gap-1">
            <button type="button" onClick={newChatHere} className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold hover:bg-white/10" data-ask-argus-new>
              <Plus className="h-3 w-3" />New chat
            </button>
            <button type="button" onClick={onClose} className="rounded p-1 hover:bg-white/10" aria-label="Close Ask ARGUS"><X className="h-4 w-4" /></button>
          </div>
        </div>

        <div ref={scroller} className="flex-1 space-y-2 overflow-y-auto bg-slate-50 px-3 py-3">
          {!loaded && <p className="text-xs text-slate-500" role="status">Loading your chats...</p>}
          {notSaved && <p className={`rounded px-2 py-1 text-[11px] ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} role="status">{notSaved}</p>}
          {loaded && (!chat || chat.messages.length === 0) && (
            <div className="py-3 text-center">
              <p className="text-sm font-semibold text-slate-800">What can I help you find?</p>
              <p className="mt-0.5 text-xs text-slate-600">{BUBBLE_INTRO}</p>
              <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                {bubbleStarts(entry).map((q) => (
                  <button key={q.label} type="button" onClick={() => void send(q.text)} className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100">{q.label}</button>
                ))}
              </div>
            </div>
          )}
          {chat?.messages.map((m) => (
            m.from === "you" ? (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[85%] whitespace-pre-line rounded-lg bg-slate-900 px-3 py-2 text-[13px] text-white">{m.text}</div>
              </div>
            ) : (
              <div key={m.id} className="flex justify-start" data-chat-answer>
                <div
                  className={`max-w-[92%] rounded-lg px-3 py-2 text-[13px] leading-snug ${m.tone === "warn" ? `${TONE.warn.box} ring-1 ${TONE.warn.ring}` : m.tone === "bad" ? `${TONE.bad.box} ring-1 ${TONE.bad.ring}` : "bg-white text-slate-800 ring-1 ring-slate-200"}`}
                  role={m.tone ? (m.tone === "bad" ? "alert" : "status") : undefined}
                >
                  {m.tone && <AlertTriangle className="mb-1 inline h-3.5 w-3.5" />} <span className="whitespace-pre-line">{m.text}</span>
                  <HelpAnswerParts
                    m={m}
                    onAsk={(q) => void send(q)}
                    onTour={(id) => { const t = topicForTourId(id); if (t) runTopic(t.id, "tour"); }}
                    onTicket={() => setTicketOpen(true)}
                    onShowMe={showMe}
                    onTopic={runTopic}
                  />
                </div>
              </div>
            )
          ))}
          {busy && <p className="text-xs text-slate-500" role="status">Looking that up...</p>}
          {ticketOpen && (
            <TicketForm
              onClose={() => setTicketOpen(false)}
              onSubmitted={(ref) => { if (chat) say(chat.id, { text: ref ? `Your ticket #${ref} is in. We'll reply at your account email; keep that number if you follow up.` : "Your ticket is in. We'll reply at your account email." }); }}
            />
          )}
        </div>

        <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="flex items-end gap-2 border-t border-slate-200 bg-white p-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }}
            rows={1}
            placeholder={BUBBLE_PLACEHOLDER}
            className="flex-1 resize-none rounded-md border border-slate-300 px-3 py-1.5 text-sm"
            aria-label="Message Ask ARGUS"
          />
          <button type="submit" disabled={busy || !input.trim()} className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-40">
            <Send className="h-3.5 w-3.5" />Send
          </button>
        </form>
      </div>
    </>
  );
}

export default AskArgusPanel;
