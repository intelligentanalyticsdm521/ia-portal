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
//   History    kept per person on the server with ARGUS AI's chats
//              (platform-api /me/argus/chats, lib/askArgus.ts firstLoad and
//              createChatSaver); the bubble's chats carry via: "bubble" and
//              Research does not list them.
//
//   Doing it  when GET /argus/do/enabled says yes for this business (scope
//              SCOPE_ARGUS_DOES_IT_2026-11-06, the pilot), the window holds
//              ArgusDoPanel instead: ask anything, or ask ARGUS to do it, with the
//              owner's allow (components/argus/do/). Asked and not yet answered,
//              or no: everything below, exactly as it was.
//
// Loaded only when the bubble is first opened (ArgusChatbot lazy-loads it), so
// the help index is not in every page's first download.
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { AlertTriangle, MessageSquare, Plus, Send, X } from "lucide-react";
import { useArgusChatsApi } from "../../hooks/useTeam";
import { useProductAccess } from "../../hooks/useProductAccess";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import { HELP_INDEX, useFreeAnswers } from "../../hooks/useFreeAnswers";
import { answerData } from "../../lib/askArgusData";
import {
  EMPTY_STATE, addMessage, bubbleChats, chatCache, createChatSaver, firstLoad, newChat, newId, notSavedWords,
  type AskArgusState, type ChatMessage, type ChatSaver, type StorageLike,
} from "../../lib/askArgus";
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

export function AskArgusPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { pathname } = useLocation();
  const { payload } = useProductAccess(pathname);
  const free = useFreeAnswers(payload);
  const businessId = useEffectiveTenantId();
  const chatStore = useArgusChatsApi(businessId);
  const storage = useMemo(browserStorage, []);
  const [state, setState] = useState<AskArgusState>(EMPTY_STATE);
  const [loaded, setLoaded] = useState(false);
  const [notSaved, setNotSaved] = useState<string | null>(null);
  const saver = useRef<ChatSaver | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [ticketOpen, setTicketOpen] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  // ARGUS does it: only a yes from the server swaps the window's insides; null (asking) and no keep today's.
  const doApi = useArgusDoApi();
  const doOn = useArgusDoEnabled(businessId) === true;

  // This person's chats for this business, from the server first (the same document as ARGUS AI's).
  useEffect(() => {
    if (!businessId || !chatStore.ready) { setLoaded(true); return; }
    let gone = false;
    setLoaded(false);
    const cache = chatCache(storage, businessId);
    void firstLoad(chatStore, cache).then((r) => {
      if (gone) return;
      saver.current = createChatSaver({
        api: chatStore, cache, version: r.version, initial: r.saveNow ? null : r.state,
        onReport: (rep) => {
          if (gone) return;
          if (rep.merged) setState(rep.merged);
          setNotSaved(rep.ok ? null : notSavedWords(rep.localKept, rep.sentence));
        },
      });
      setState(r.state);
      setActiveId(bubbleChats(r.state)[0]?.id || null);
      setNotSaved(r.notSaved ? notSavedWords(true, r.notSaved.sentence) : null);
      setLoaded(true);
      if (r.saveNow) saver.current.change(r.state);
    });
    return () => {
      gone = true;
      void saver.current?.flushNow();
      saver.current = null;
    };
  }, [businessId, storage, chatStore]);

  useEffect(() => {
    if (loaded) saver.current?.change(state);
  }, [state, loaded]);

  const chat = bubbleChats(state).find((c) => c.id === activeId) || null;
  const entry = useMemo(() => pageEntryFor(pathname, HELP_INDEX), [pathname]);

  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [chat?.messages.length, ticketOpen, open]);

  const startChat = () => {
    const id = newId("chat");
    setState((s) => newChat(s, { id, now: nowIso(), via: "bubble" }));
    setActiveId(id);
    setTicketOpen(false);
    return id;
  };

  const say = (chatId: string, msg: Omit<ChatMessage, "id" | "at" | "from">) => {
    setState((s) => addMessage(s, chatId, { id: newId("m"), at: nowIso(), from: "argus", ...msg }));
  };

  const send = async (raw?: string) => {
    const text = (raw ?? input).trim();
    if (!text || busy) return;
    setInput("");
    const chatId = chat?.id || startChat();
    setState((s) => addMessage(s, chatId, { id: newId("m"), at: nowIso(), from: "you", text }));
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

  if (doOn) {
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
        <ArgusDoPanel businessId={businessId} api={doApi} free={free} onClose={onClose} />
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
            <div className="text-[11px] text-white/70" data-ask-argus-page>{entry ? `On this page: ${entry.name}` : "Free help: no AI usage"}</div>
          </div>
          <div className="flex flex-shrink-0 items-center gap-1">
            <button type="button" onClick={() => startChat()} className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold hover:bg-white/10" data-ask-argus-new>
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
