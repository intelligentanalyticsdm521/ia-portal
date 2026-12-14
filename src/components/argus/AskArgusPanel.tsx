// AskArgusPanel - Ask IDA's chat beside the page. v2: the bigger panel (MOCKUP_IDA_CHAT_2026-11-16, built
// 16 Nov 2026 with each question's Recommended answer; Brandon may change any). v1 was the approved
// mockup walks/MOCKUP_ASK_IDA_CHAT_2026-11-10.html (Brandon 11 Nov 2026: "Approved"); until 11 Nov 2026
// this was the Ask ARGUS bubble's panel (Brandon, 21 Oct 2026: "it's the bottom right chat bubble").
// It never navigates on its own: "Open full chat", "All chats" and "Open the full list" call onFullPage.
//
//   Panel    the bigger panel, docked on the right, 460 wide (was 420), IN the page's row
//            (components/AppShell.tsx renders the chat after <main>), so the page narrows beside it and
//            nothing is covered. The bubble opens it straight away (question 1). Its dark head: Ask IDA
//            with the open chat's name (and its project), "Open full chat" in Ultraviolet (question 2),
//            Close (back to the bubble). Under it: Recent | Chats | Projects | Needs you (n) | + New chat
//            (question 8: Recent was "This chat"; question 3: Needs you is new), switching what the top
//            of the panel lists: Recent (2 projects, 3 recent chats and All chats), every chat, every
//            project with its chats (+ New chat here, + New project), or everything waiting for your OK.
//            A strong line sets the lists apart from the chat (walk 11 Nov 2026, step 1.3), and "Hide the
//            list" under them gives the chat the full height.
//   Small    the small chat above the bubble (380 x 600: Panel, Open full chat, Close). The parity
//            table's one drop (row 6) needs Brandon's yes, so it stays, behind the person's switch
//            askIda.smallChatFirst (Settings > IDA > How IDA works for you); off, the bubble opens the panel.
//   Phone    the chat is the whole screen. "‹ Chats" opens one list (+ New chat, Search chats, Needs you,
//            projects, chats); Show work opens its own screen with Back (How IDA did this). No floating
//            bubble on a phone: the tab bar's Ask IDA tab opens it, with the count.
//
//   Answers    IDA Basic, free, from our own help index and the business's own data
//              (lib/askArgusBubble.ts routeBubble, hooks/useFreeAnswers.ts): no
//              model call. Answers never say so (16 Nov 2026: usage shows in the usage meter only).
//              routeBubble has no Research route and this file holds no
//              Research address and no POST (test/ask-argus-bubble.test.mjs).
//   This page  it knows the page on screen: "how does this work" means it.
//   Buttons    Open goes to the page (the chat stays open beside it); Show me
//              steps the chat aside and starts that page's tour here; a Help
//              topic's answer offers Tour | Self Guided | How To | Open <page>.
//   Chats      every Ask IDA is a new chat (9 Nov 2026, SCOPE_ARGUS_RUNS_THE_BUSINESS
//              section 2): a question asked with no chat open starts one, named
//              from the ask (via: "bubble"). The chat you were last in reopens,
//              + New chat starts another, and the bubble, the panel and the full
//              page show the same chat: all draw one session (lib/askArgusSession.ts)
//              over the business's chats on the server (platform-api
//              /me/argus/chats), so a chat started on a phone goes on on a computer.
//
//   Doing it  when GET /argus/do/enabled says yes for this business (the pilot),
//              a new chat holds ArgusDoChat instead: ask anything, or ask IDA to
//              do it (IDA Advanced), with the owner's allow (components/argus/do/),
//              each chat its own conversation on the server (Chat.do_conversation_id),
//              each answer saying where IDA routed it (lib/idaRouting.ts). A chat
//              whose messages are kept in the document opens as below. The old
//              shared conversation becomes one chat, "Ask ARGUS history"
//              (lib/argusDoChats.ts).
//
// Loaded only when the bubble is first opened (ArgusChatbot lazy-loads it), so
// the help index is not in every page's first download.
import { recommendationAsked } from "../../lib/homeRecommendWhy";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { AlertTriangle, ArrowUp } from "lucide-react";
import { useAskArgusChats } from "../../hooks/useAskArgusChats";
import { useProductAccess } from "../../hooks/useProductAccess";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import { HELP_INDEX, useFreeAnswers } from "../../hooks/useFreeAnswers";
import { answerData } from "../../lib/askArgusData";
import {
  activeProjects, addMessage, chatTitle, chatsIn, createProject, isDoChat, keepDoMessages, listedChats, newChat, newId, setDoConversation, touchChat,
  type AskArgusState, type Chat, type ChatMessage, type StorageLike,
} from "../../lib/askArgus";
import { importSharedConversation } from "../../lib/argusDoChats";
import { BUBBLE_INTRO, BUBBLE_TITLE, assertFree, bubbleStarts, pageEntryFor, routeBubble, turnsOf } from "../../lib/askArgusBubble";
import { useIdaBasicSemantic } from "../../hooks/useIdaBasicSemantic";
import { semanticMap } from "../../lib/idaBasic/serverCorpus";
import { withLive } from "../../lib/idaBasic/live";
import { useIdaBasicLog } from "../../hooks/useIdaBasicLog";
import { warmIdaBasic } from "../../lib/idaBasic/engine";
import { DIDNT_WORK_LABEL, FIXED_LABEL, type TicketPrefill } from "../../lib/idaBasic/route";
import {
  ALL_CHATS_LABEL, ASK_IDA_PLACEHOLDER, ASK_IDA_REPLY_PLACEHOLDER, CLOSE_LABEL, CLOSE_PANEL_TITLE, CLOSE_SMALL_TITLE, FULL_PAGE_LABEL, FULL_PAGE_TITLE,
  HIDE_LIST_LABEL, NEEDS_LABEL, NEW_CHAT_LABEL, NEW_PROJECT_LABEL, PANEL_LABEL, PANEL_LISTS, PANEL_TITLE, PANEL_WIDTH, PHONE_BACK_LABEL,
  PHONE_CHATS_LABEL, PHONE_CHATS_TITLE, PROJECTS_HEAD, RECENT_HEAD, SEARCH_EMPTY, SEARCH_LABEL, SHOW_LIST_LABEL, THIS_CHAT_PROJECTS, THIS_CHAT_RECENT,
  WORK_TITLE, searchChats, shortWhen, takeDockChat, type ChatSize, type PanelList,
} from "../../lib/askIda";
import { launchHelpTopic, launchJourneyStep, type HelpMode, type TopicMode } from "../walkthroughs/walkthroughLaunchBus";
import { topicForTourId } from "../../help/topics";
import { TicketForm } from "./TicketForm";
import { HelpAnswerParts } from "./HelpAnswerParts";
import { TONE, textOnColor } from "../../config/productTheme";
import { useArgusDoApi, useArgusDoConversation, useArgusDoEnabled, useIdaBasicOnly } from "../../hooks/useArgusDo";
import { ArgusDoChat } from "./do/ArgusDoChat";
import { IDA_ACCENT, IDA_DARK, IdaHdLogo, IdaHead, IdaOrb, ListHead, ListItem, type HeadButton } from "../ida/IdaParts";
import { HowIdaColumn } from "../ida/IdaWork";
import { NeedsBadge, NeedsPanelList, needsCountIsFloor } from "../ida/IdaNeedsYou";
import type { IdaNeeds } from "../../hooks/useIdaNeedsYou";
import { useIdaWork } from "../../hooks/useIdaWork";
import { loadedWords } from "../../lib/argusDoStore";
// A plan chat's starter, asked at once in the new chat it opened (IDA runs your social media; IDA as your manager).
import { takeStarter } from "../../lib/askArgusOpen";
import type { NeedsItem } from "../../lib/idaNeedsYou";
import type { RoutedProduct } from "../../lib/idaRouting";

function browserStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

const nowIso = () => new Date().toISOString();
const byNewest = (a: Chat, b: Chat) => (a.updated_at < b.updated_at ? 1 : -1);

/** The newest time a project's chats were used (for Recent's two projects). */
function projectLastUsed(state: AskArgusState, projectId: string): string {
  return chatsIn(state, projectId).map((c) => c.updated_at).sort().pop() || "";
}

/** The strong line under the panel's lists: IDA Midnight at 60%. */
const LISTS_EDGE = { borderBottomColor: `${IDA_DARK}99` };
const LISTS_BOX = "flex flex-col gap-1 border-b-2 bg-slate-100 px-3 py-2.5 shadow-[0_3px_6px_-3px_rgba(15,22,48,0.25)]";

/** Where the full chat opens: its chats, or its Needs you list. */
export type FullView = "chats" | "needs";

/**
 * The bigger panel's lists: what Recent, Chats, Projects or Needs you shows at the top of the panel.
 * A strong line under the lists sets them apart from the chat (Brandon, walk 11 Nov 2026, step 1.3:
 * "make the border between the projects/chat more prominent").
 */
function PanelLists({ list, state, current, onChat, onProject, onNewProject, onFull, needs, onReview }: {
  list: PanelList;
  state: AskArgusState;
  current: Chat | null;
  onChat: (id: string) => void;
  onProject: (projectId: string) => void;
  onNewProject: () => void;
  onFull: (view: FullView) => void;
  needs: IdaNeeds;
  onReview: (item: NeedsItem) => void;
}) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const projects = activeProjects(state);
  // Archived chats and the chats of an archived project are in no list (D-ASKIDA-ARCHIVED-PROJECT-CHATS-STILL-LISTED).
  const chats = listedChats(state);
  const now = new Date();
  const countWords = (id: string) => { const n = chatsIn(state, id).length; return `${n} ${n === 1 ? "chat" : "chats"}`; };
  const chatRow = (c: Chat) => (
    <ListItem key={c.id} on={c.id === current?.id} label={chatTitle(c)} small={shortWhen(c.updated_at, now)} onClick={() => onChat(c.id)} data={{ "data-chat-row": c.id }} />
  );

  if (list === "recent") {
    const mine = current?.project_id || null;
    const two = [...projects].sort((a, b) => (a.id === mine ? -1 : b.id === mine ? 1 : projectLastUsed(state, a.id) < projectLastUsed(state, b.id) ? 1 : -1)).slice(0, THIS_CHAT_PROJECTS);
    return (
      <div className={LISTS_BOX} style={LISTS_EDGE} data-ida-lists="recent" data-tour="ida-panel-lists">
        {two.length > 0 && <ListHead>{PROJECTS_HEAD}</ListHead>}
        {two.map((p) => <ListItem key={p.id} folder on={p.id === mine} label={p.name} small={countWords(p.id)} onClick={() => onProject(p.id)} data={{ "data-project-row": p.id }} />)}
        {two.length > 0 && <hr className="my-1 border-t" style={{ borderTopColor: `${IDA_DARK}33` }} data-ida-lists-divider />}
        <span className="mt-1 flex items-center justify-between gap-2">
          <ListHead>{RECENT_HEAD}</ListHead>
          <button type="button" onClick={() => onFull("chats")} className="text-[11px] font-semibold underline" style={{ color: IDA_ACCENT }} data-ida-all-chats>{ALL_CHATS_LABEL}</button>
        </span>
        {chats.length === 0 && <p className="px-2 text-xs text-slate-500">No chats yet. Your first question starts one.</p>}
        {chats.slice(0, THIS_CHAT_RECENT).map(chatRow)}
      </div>
    );
  }
  if (list === "chats") {
    return (
      <div className={`${LISTS_BOX} max-h-[40%] overflow-y-auto`} style={LISTS_EDGE} data-ida-lists="chats" data-tour="ida-panel-lists">
        {chats.length === 0 && <p className="px-2 text-xs text-slate-500">No chats yet. Your first question starts one.</p>}
        {chats.map(chatRow)}
      </div>
    );
  }
  if (list === "needs") {
    return (
      <div className={`${LISTS_BOX} max-h-[45%] overflow-y-auto`} style={LISTS_EDGE} data-ida-lists="needs" data-tour="ida-panel-lists">
        <NeedsPanelList needs={needs} currentChatId={current?.id || null} onReview={onReview} onFullList={() => onFull("needs")} />
      </div>
    );
  }
  return (
    <div className={`${LISTS_BOX} max-h-[40%] overflow-y-auto`} style={LISTS_EDGE} data-ida-lists="projects" data-tour="ida-panel-lists">
      {projects.length === 0 && <p className="px-2 text-xs text-slate-500">No projects yet. A project is a folder you make for chats that belong together.</p>}
      {projects.map((p) => (
        <div key={p.id} className="flex flex-col gap-0.5">
          <ListItem folder on={p.id === current?.project_id} label={p.name} small={countWords(p.id)} onClick={() => setOpen((o) => ({ ...o, [p.id]: !o[p.id] }))} data={{ "data-project-row": p.id }} />
          {open[p.id] && (
            <div className="ml-5 flex flex-col gap-0.5" data-project-chats={p.id}>
              {chatsIn(state, p.id).map(chatRow)}
              <ListItem label="+ New chat here" onClick={() => onProject(p.id)} data={{ "data-project-new-chat": p.id }} />
            </div>
          )}
        </div>
      ))}
      <ListItem label={NEW_PROJECT_LABEL} onClick={onNewProject} data={{ "data-new-project": "" }} />
    </div>
  );
}

/** The phone's one list ("‹ Chats"): + New chat, Search chats, Needs you, projects and chats (mockup P3). */
function PhoneChatList({ state, current, needsCount, needsFloor = false, onChat, onProject, onNewChat, onNeeds, onFull, businessId }: {
  state: AskArgusState;
  current: Chat | null;
  needsCount: number;
  needsFloor?: boolean;
  onChat: (id: string) => void;
  onProject: (projectId: string) => void;
  onNewChat: () => void;
  onNeeds: () => void;
  onFull: () => void;
  businessId: string | null;
}) {
  const [q, setQ] = useState("");
  const now = new Date();
  // Never an archived chat or a chat of an archived project (D-ASKIDA-ARCHIVED-PROJECT-CHATS-STILL-LISTED), on the phone too.
  const chats = searchChats(listedChats(state), q, (id) => loadedWords(businessId, id));
  const projects = activeProjects(state);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto bg-white px-3 py-3" data-ida-phone="list">
      <button type="button" onClick={onNewChat} className="inline-flex w-full items-center justify-center rounded-[10px] px-3.5 py-2 text-[13px] font-semibold" style={{ background: IDA_ACCENT, color: textOnColor(IDA_ACCENT) }} data-ask-argus-new>
        {NEW_CHAT_LABEL}
      </button>
      <label className="mt-1 block">
        <span className="sr-only">{SEARCH_LABEL}</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={SEARCH_LABEL} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm" data-ida-search />
      </label>
      <button type="button" onClick={onNeeds} className="flex min-h-[40px] items-center justify-between rounded-lg px-2 text-left text-[13px] font-semibold text-slate-900 hover:bg-slate-100" data-ida-needs-head>
        <span>{NEEDS_LABEL}</span><NeedsBadge n={needsCount} floor={needsFloor} />
      </button>
      {!q && projects.length > 0 && <ListHead>{PROJECTS_HEAD}</ListHead>}
      {!q && projects.map((p) => {
        const n = chatsIn(state, p.id).length;
        return <ListItem key={p.id} folder on={p.id === current?.project_id} label={p.name} small={String(n)} onClick={() => onProject(p.id)} data={{ "data-project-row": p.id }} />;
      })}
      <ListHead>{RECENT_HEAD}</ListHead>
      {q && chats.length === 0 && <p className="px-2 text-xs text-slate-500" data-ida-search-empty>{SEARCH_EMPTY}</p>}
      {!q && chats.length === 0 && <p className="px-2 text-xs text-slate-500">No chats yet. Your first question starts one.</p>}
      {chats.map((c) => <ListItem key={c.id} on={c.id === current?.id} label={chatTitle(c)} small={shortWhen(c.updated_at, now)} onClick={() => onChat(c.id)} data={{ "data-chat-row": c.id }} />)}
      <button type="button" onClick={onFull} className="mt-2 self-start px-2 text-[12px] font-semibold underline" style={{ color: IDA_ACCENT }} data-ida-size="page">{FULL_PAGE_LABEL}</button>
    </div>
  );
}

/** The phone's screens: the chat, the one list, Needs you, and Show work. */
type PhoneScreen = "chat" | "list" | "needs" | "work";

export function AskArgusPanel({ size, onSize, onFullPage, newChatAsk = 0, needs }: {
  /** panel: the bigger panel; small: the small chat (the person's switch); closed: hidden (kept mounted, so a chat survives moving between pages). */
  size: ChatSize;
  onSize: (next: ChatSize) => void;
  /** Open full chat: the full chat page, with this chat open (or its Needs you list). */
  onFullPage: (view?: FullView) => void;
  /** Goes up each time something opens the bubble on a new chat (lib/askArgusOpen.ts: a phone stop's "Or ask IDA to change it"). */
  newChatAsk?: number;
  /** Everything waiting for the owner's OK (the bubble's count reads the same list). */
  needs: IdaNeeds;
}) {
  const open = size !== "closed";
  const docked = size === "panel";
  const { pathname } = useLocation();
  const { payload, isLockedOnRail } = useProductAccess(pathname);
  const { isPhone } = useBreakpoint();
  const free = useFreeAnswers(payload);
  const logBasic = useIdaBasicLog();
  const meaningOf = useIdaBasicSemantic();
  const businessId = useEffectiveTenantId();
  const storage = useMemo(browserStorage, []);
  // The business's chats, shared with the full page: the chat open there is the chat open here.
  const { session, snap } = useAskArgusChats(businessId);
  const { state, loaded, notSaved } = snap;
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [ticketOpen, setTicketOpen] = useState(false);
  const [list, setList] = useState<PanelList>("recent");
  // "Hide the list": the chat takes the full height of the panel.
  const [listHidden, setListHidden] = useState(false);
  // Docked from the full page's Panel: the open chat shows, its list folded (Show the list unfolds it).
  useEffect(() => { if (size === "panel" && takeDockChat()) setListHidden(true); }, [size]);
  const [phone, setPhone] = useState<PhoneScreen>("chat");
  // IDA Basic's ticket, filled in (16 Nov 2026): the question, the business, the area, what was tried.
  const [ticketPrefill, setTicketPrefill] = useState<TicketPrefill | null>(null);
  const openTicket = (m?: ChatMessage) => { setTicketPrefill(m?.basic?.ticket ?? null); setTicketOpen(true); };
  // A new chat started from a project ("+ New chat here"): its first question makes it in that project.
  const [draftProject, setDraftProject] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  // IDA does it: only a yes from the server swaps the chat's insides; null (asking) and no keep the free help.
  const doApi = useArgusDoApi();
  const doOn = useArgusDoEnabled(businessId) === true;
  // IDA Basic (19 Nov 2026, IDA does work by level): a request for work gets IDA Basic's answer and the upgrade sentence.
  const idaBasicOnly = useIdaBasicOnly(businessId);
  const locked = useCallback((p: RoutedProduct) => isLockedOnRail(p), [isLockedOnRail]);

  // IDA Basic's How To documents and meaning space, built at an idle moment once the chat is open (not on the first question).
  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => warmIdaBasic(), 400);
    return () => window.clearTimeout(id);
  }, [open]);

  // The old shared conversation becomes one chat in the list, once (nothing is lost).
  useEffect(() => {
    if (!doOn || doApi.ready === false) return;
    void importSharedConversation({ businessId, api: doApi, session, storage });
  }, [doOn, doApi, businessId, session, storage]);

  // Opened on a new chat from elsewhere (a phone stop's "Or ask IDA to change it").
  const sendRef = useRef<((raw?: string) => Promise<void>) | null>(null);
  const [autoAsk, setAutoAsk] = useState<{ n: number; text: string } | null>(null);
  const askSeen = useRef(0);
  useEffect(() => {
    if (newChatAsk === askSeen.current) return;
    askSeen.current = newChatAsk;
    session.newDraft();
    setDraftProject(null);
    setTicketOpen(false);
    setPhone("chat");
    // A plan chat's starter ("Plan my social media", "Talk it through with IDA"; lib/askArgusOpen.ts takeStarter)
    // is asked at once, as the owner's own words. With IDA's doing chat on it goes to IDA's chat (where the plan
    // tools are); otherwise the free chat answers it.
    const starter = takeStarter();
    if (starter) {
      // Home's "Ask IDA why" is answered from the recommendation's own reason in the free chat, on every plan (UAT click
      // 13 Dec 2026: on Cedar Lane IDA's chat said "AI features come with a Pro plan" and never said why).
      if (doOn && !recommendationAsked(starter)) setAutoAsk({ n: newChatAsk, text: starter });
      else setFreeAsk(starter);
    }
  }, [newChatAsk, session]); // eslint-disable-line react-hooks/exhaustive-deps
  // The free chat's starter is asked once the new chat has drawn (UAT click 13 Dec 2026, Fox & Finch: asked in the same
  // tick as newDraft(), send() still held the previous chat, so the question and its answer went into an old chat while
  // the panel showed an empty new one).
  const [freeAsk, setFreeAsk] = useState<string | null>(null);
  useEffect(() => {
    if (!freeAsk) return;
    const text = freeAsk;
    setFreeAsk(null);
    void sendRef.current?.(text);
  }, [freeAsk]);

  // Opening the panel reads Needs you again when the last read is a minute old.
  useEffect(() => { if (open) needs.refresh(); }, [open, needs.refresh]); // eslint-disable-line react-hooks/exhaustive-deps

  // The chat you were last in (here or on the full page); none: an empty new chat.
  const chat = snap.currentId ? state.chats.find((c) => c.id === snap.currentId) || null : null;
  const project = chat?.project_id ? state.projects.find((p) => p.id === chat.project_id) || null : null;
  const entry = useMemo(() => pageEntryFor(pathname, HELP_INDEX), [pathname]);

  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [chat?.messages.length, ticketOpen, open]);

  // A question with no chat open: the new chat, started in Ask IDA (in the project it was started from); its first question names it.
  const startChat = () => session.claimDraft((s, id) => newChat(s, { id, now: nowIso(), via: "bubble", projectId: draftProject }));
  const newChatHere = (projectId: string | null = null) => { session.newDraft(); setDraftProject(projectId); setTicketOpen(false); setPhone("chat"); };
  const openChat = (id: string) => { session.setCurrent(id); setDraftProject(null); setTicketOpen(false); setPhone("chat"); };
  const openProject = (projectId: string) => {
    const newest = [...chatsIn(state, projectId)].sort(byNewest)[0];
    if (newest && list !== "projects") openChat(newest.id); else newChatHere(projectId);
  };
  const newProject = () => {
    const name = window.prompt("Name the project (a folder for chats that belong together)", "");
    if (!name || !name.trim()) return;
    session.update((s) => createProject(s, { id: newId("proj"), now: nowIso(), name }));
    setList("projects");
  };
  // Review on a chat's waiting card: open its chat here; a card from a chat not in the list opens the full list.
  const reviewNeed = (item: NeedsItem) => {
    if (item.action.kind === "permission" && item.action.chatId && state.chats.some((c) => c.id === (item.action as { chatId: string }).chatId)) {
      openChat(item.action.chatId);
      return;
    }
    onFullPage("needs");
  };

  const say = (chatId: string, msg: Omit<ChatMessage, "id" | "at" | "from">) => {
    session.update((s) => addMessage(s, chatId, { id: newId("m"), at: nowIso(), from: "argus", ...msg }));
  };

  // IDA does it: the open chat (or the empty new one, by the draft id) and its own conversation.
  const doChatId = chat?.id || snap.draftId;
  const onConversation = useCallback((cid: string) => session.update((s) => setDoConversation(s, doChatId, cid)), [session, doChatId]);
  // IDA Basic's free answers in this chat are kept with it (N-IDA-BASIC-BUBBLE-CHAT-EMPTY-AFTER-RELOAD, 19 Nov 2026:
  // they are never sent to the server, so without this a reload showed the chat empty).
  const onKept = useCallback((msgs: ChatMessage[]) => session.update((s) => keepDoMessages(s, doChatId, msgs)), [session, doChatId]);
  const doChatRef = useMemo(
    () => ({ id: doChatId, conversationId: chat?.do_conversation_id ?? null, onConversation, kept: chat?.messages ?? null, onKept, project: project ? { name: project.name, instructions: project.instructions || null } : null }),
    [doChatId, chat?.do_conversation_id, onConversation, chat?.messages, onKept, project],
  );
  const onDoAsked = (text: string) => {
    // A starter asked is spent (production audit 8 Dec 2026: one "Plan my social media" ran in two chats).
    setAutoAsk(null);
    if (chat) { session.update((s) => touchChat(s, chat.id, nowIso(), text)); return; }
    session.claimDraft((s, id) => newChat(s, { id, now: nowIso(), via: "bubble", doer: true, title: text, projectId: draftProject }));
  };

  const send = async (raw?: string) => {
    const text = (raw ?? input).trim();
    if (!text || busy) return;
    setInput("");
    const chatId = chat?.id || startChat();
    session.update((s) => addMessage(s, chatId, { id: newId("m"), at: nowIso(), from: "you", text }));
    // THE NO-MODEL GUARD: the bubble's routing has no Research route, and anything else is refused here.
    // IDA Basic reads the conversation so far, so "how do I disconnect it" knows what "it" is.
    const turns = turnsOf(chat?.messages || []);
    // IDA Basic's meaning model on LUMEN (free, our own server): the sections nearest the question in meaning, or null
    // (off, slow past SEMANTIC_WAIT_MS, or an error) and IDA Basic answers from the words alone.
    setBusy(true);
    let near = null;
    try { near = await meaningOf(text, turns); } finally { setBusy(false); }
    const route = routeBubble(text, pathname, { ...free.localDeps, turns, business: free.business, idaBasicOnly, meaning: semanticMap(near) });
    assertFree(route);
    // How a troubleshooting step went goes on IDA Basic's learning log (anonymized, no business, no person).
    const lastTrouble = [...turns].reverse().find((x) => x.from === "ida")?.basic?.trouble;
    if (lastTrouble && (text === FIXED_LABEL || text === DIDNT_WORK_LABEL)) logBasic({ event: text === FIXED_LABEL ? "fixed" : "not_fixed", question: text, intent: "feedback", sections: [], confidence: 1 }, lastTrouble.area);
    if (route.kind === "ticket") {
      say(chatId, { text: "Tell us what's wrong and we'll get back to you at your account email.", ticket: true });
      openTicket();
      return;
    }
    if (route.kind === "answer") {
      logBasic(route.log, route.message.basic?.trouble?.area);
      // The business's live state in front ("LinkedIn is connected for ... as ..."), when the answer asks for it.
      const shown = route.message.basic?.state ? await withLive(route.message, { ...free.sources(), business: free.business, index: HELP_INDEX }) : route.message;
      say(chatId, shown);
      return;
    }
    setBusy(true);
    try {
      const a = await answerData(route.intent, route.asked || text, free.sources(), HELP_INDEX, route.flowName, route.limit ?? null);
      // What the answer was about rides on it, so "is there a limit on these" knows what "these" is.
      say(chatId, { text: a.text, pages: a.pages, suggestions: a.suggestions, note: a.note, tone: a.tone, ...(a.basic ? { basic: a.basic } : {}) });
    } finally {
      setBusy(false);
    }
  };
  sendRef.current = send;

  // Show me: the chat steps aside so the tour's spotlight can reach the page, then the tour starts here.
  const close = () => onSize("closed");
  const showMe = (stepId: string, mode: HelpMode) => {
    close();
    window.setTimeout(() => launchJourneyStep(stepId, mode), 250);
  };
  // A Help topic's Tour or Self Guided: the same, the chat steps aside first.
  const runTopic = (topicId: string, mode: TopicMode) => {
    close();
    window.setTimeout(() => launchHelpTopic(topicId, mode), 250);
  };

  // Where IDA does work (IDA Advanced, Ultra), a chat that started on the free path (before IDA's work chats, or asked
  // while the level was still being read) is a work chat too from its next message on, as on Ask IDA's full page
  // (AskArgusPage, D-IDA-ROUTERS-BEFORE-MODEL 20 Nov 2026). D-ASK-IDA-OWED-ANSWERS-HOWTO (14 Dec 2026, UAT, Prairie Edge,
  // Ultra): such a chat kept every question on IDA Basic's in-browser answers, so "who owes me money" never reached IDA.
  // Its earlier messages stay on screen and go with its first turn. A chat opened about one thing (context) keeps its flow.
  const doChat = doOn && (!chat || isDoChat(chat) || !chat.context);
  // The phone's Show work screen: the same How IDA did this as the full chat's right column.
  const { state: doState } = useArgusDoConversation(businessId, doChatRef, doApi);
  const work = useIdaWork({ doChat, doState, kept: chat?.messages || [], api: doApi, show: isPhone && phone === "work" });

  // The head's sub line: the open chat's name and its project (mockup: "Open snow season · Winter snow routes").
  const sub = chat ? [chatTitle(chat), project?.name].filter(Boolean).join(" · ") : "New chat";
  const fullButton: HeadButton = { label: FULL_PAGE_LABEL, title: FULL_PAGE_TITLE, onClick: () => onFullPage("chats"), data: "page", accent: true, tour: "ida-full-chat" };
  const closeButton: HeadButton = { label: CLOSE_LABEL, title: docked ? CLOSE_PANEL_TITLE : CLOSE_SMALL_TITLE, onClick: close, data: "close" };
  // The head's buttons: the panel (Open full chat, Close); the small chat (Panel, Open full chat, Close); a phone (‹ Chats ... Close).
  const buttons: HeadButton[] = isPhone
    ? [closeButton]
    : docked
      ? [fullButton, closeButton]
      : [{ label: PANEL_LABEL, title: PANEL_TITLE, onClick: () => onSize("panel"), data: "panel", tour: "ida-panel-button" }, fullButton, closeButton];
  const phoneLead: HeadButton | null = !isPhone ? null
    : phone === "chat" ? { label: PHONE_CHATS_LABEL, title: PHONE_CHATS_TITLE, onClick: () => setPhone("list"), data: "chats", tour: "ida-phone-chats" }
      : { label: PHONE_BACK_LABEL, title: PHONE_BACK_LABEL, onClick: () => setPhone(phone === "needs" ? "list" : "chat"), data: "back" };
  const headTitle = !isPhone || phone === "chat" ? BUBBLE_TITLE : phone === "work" ? WORK_TITLE : phone === "needs" ? NEEDS_LABEL : BUBBLE_TITLE;
  const headSub = !isPhone || phone === "chat" || phone === "work" ? sub : phone === "list" ? PHONE_CHATS_TITLE : null;

  // The panel: in the page's row, the page narrows beside it. The small chat: above the bubble. A phone: the whole screen.
  const frame = isPhone
    ? "fixed inset-0 z-[9000] flex flex-col overflow-hidden bg-white"
    : docked
      ? "relative z-[45] flex h-full flex-none flex-col overflow-hidden border-l border-slate-200 bg-white"
      : "fixed right-5 z-[9000] flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl";
  const frameStyle: React.CSSProperties = isPhone
    ? { paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)", display: open ? undefined : "none" }
    : docked
      ? { width: PANEL_WIDTH, display: open ? undefined : "none" }
      // Above the bubble, which stays under it (ArgusChatbot): 1.25rem + the bubble's 46px + a 12px gap.
      : { bottom: "calc(1.25rem + var(--iadm-tabbar-h, 0px) + 58px)", width: 380, height: 600, maxHeight: "calc(100vh - 140px)", maxWidth: "calc(100vw - 32px)", display: open ? undefined : "none" };

  const chatBody = doChat ? (
    <ArgusDoChat
      autoAsk={autoAsk}
      variant={docked ? "panel" : "small"}
      businessId={businessId}
      chat={doChatRef}
      onAsked={onDoAsked}
      api={doApi}
      free={free}
      onStepAside={close}
      locked={locked}
      onSeeAll={isPhone ? null : () => onFullPage("chats")}
      onShowWork={isPhone ? () => setPhone("work") : null}
    />
  ) : (
    <>
      <div ref={scroller} className="flex-1 space-y-2.5 overflow-y-auto bg-slate-50 px-3 py-3">
        {!loaded && <p className="text-xs text-slate-500" role="status">Loading your chats...</p>}
        {notSaved && <p className={`rounded px-2 py-1 text-[11px] ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} role="status">{notSaved}</p>}
        {loaded && (!chat || chat.messages.length === 0) && (
          <div className="py-3 text-center">
            <IdaHdLogo size={docked || isPhone ? 96 : 72} />
            <p className="mt-2 text-sm font-semibold text-slate-800">What can I help you find?</p>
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
              <div className="max-w-[88%] whitespace-pre-line rounded-[14px_14px_4px_14px] px-3 py-2 text-[13px]" style={{ background: IDA_ACCENT, color: textOnColor(IDA_ACCENT) }}>{m.text}</div>
            </div>
          ) : (
            <div key={m.id} className="flex items-start gap-2" data-chat-answer>
              <span className="pt-1"><IdaOrb /></span>
              <div
                className={`min-w-0 flex-1 rounded-[14px_14px_14px_4px] px-3 py-2 text-[13px] leading-snug ${m.tone === "warn" ? `${TONE.warn.box} ring-1 ${TONE.warn.ring}` : m.tone === "bad" ? `${TONE.bad.box} ring-1 ${TONE.bad.ring}` : "border border-slate-200 bg-white text-slate-800"}`}
                role={m.tone ? (m.tone === "bad" ? "alert" : "status") : undefined}
              >
                {m.tone && <AlertTriangle className="mb-1 inline h-3.5 w-3.5" />} <span className="whitespace-pre-line">{m.text}</span>
                <HelpAnswerParts
                  m={m}
                  onAsk={(q) => void send(q)}
                  onTour={(id) => { const t = topicForTourId(id); if (t) runTopic(t.id, "tour"); }}
                  onTicket={openTicket}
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
            key={ticketPrefill?.subject || "ticket"}
            prefill={ticketPrefill}
            extraContext={ticketPrefill ? { source: "IDA Basic", area: ticketPrefill.area, tried: ticketPrefill.tried } : null}
            onClose={() => { setTicketOpen(false); setTicketPrefill(null); }}
            onSubmitted={(ref) => {
              if (ticketPrefill) logBasic({ event: "ticket_sent", question: ticketPrefill.subject, intent: "troubleshoot", sections: [], confidence: 1 }, ticketPrefill.area);
              if (chat) say(chat.id, { text: ref ? `Your ticket #${ref} is in. We'll reply at your account email; keep that number if you follow up.` : "Your ticket is in. We'll reply at your account email." });
            }}
          />
        )}
      </div>

      <div className="border-t border-slate-200 bg-white px-3 py-2.5">
        <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="flex items-end gap-2 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 focus-within:ring-2 focus-within:ring-sky-500">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }}
            rows={1}
            placeholder={docked && chat?.messages.length ? ASK_IDA_REPLY_PLACEHOLDER : ASK_IDA_PLACEHOLDER}
            className="min-w-0 flex-1 resize-none border-0 bg-transparent px-1 py-1 text-sm focus:outline-none"
            aria-label="Message Ask IDA"
          />
          <button type="submit" disabled={busy || !input.trim()} aria-label="Send" title="Send" className="grid h-[30px] w-[30px] flex-none place-items-center rounded-lg disabled:opacity-40" style={{ background: IDA_ACCENT, color: textOnColor(IDA_ACCENT) }}>
            <ArrowUp className="h-4 w-4" aria-hidden />
          </button>
        </form>
      </div>
    </>
  );

  return (
    <div
      data-app-chrome
      data-ask-argus-panel
      data-ask-ida={size}
      {...(isPhone ? { "data-ida-phone-screen": phone } : {})}
      {...(doChat ? { "data-ask-argus-does-it": "" } : {})}
      data-tour="ask-argus-panel"
      data-keeps-ask-ida
      role={docked && !isPhone ? "complementary" : "dialog"}
      aria-label={BUBBLE_TITLE}
      hidden={!open}
      className={frame}
      style={frameStyle}
    >
      <IdaHead title={headTitle} sub={headSub} buttons={buttons} lead={phoneLead} />

      {docked && !isPhone && (
        <>
          <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 px-3 py-2.5" role="group" aria-label="What the panel lists" data-ida-seg>
            {PANEL_LISTS.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => { setList(s.key); setListHidden(false); if (s.key === "needs") needs.refresh(0); }}
                aria-pressed={list === s.key}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${list === s.key ? "text-white" : "border-slate-300 text-slate-900 hover:bg-slate-50"}`}
                style={list === s.key ? { background: IDA_DARK, borderColor: IDA_DARK } : undefined}
                data-ida-list={s.key}
                {...(s.key === "needs" ? { "data-tour": "ida-panel-needs" } : {})}
              >
                {s.label}{s.key === "needs" && <NeedsBadge n={needs.state.counts.all} floor={needsCountIsFloor(needs.state)} />}
              </button>
            ))}
            <button type="button" onClick={() => newChatHere()} className="ml-auto rounded-full border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-900 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500" data-ask-argus-new data-tour="argus-do-new">
              {NEW_CHAT_LABEL}
            </button>
          </div>
          {!listHidden && (
            <PanelLists list={list} state={state} current={chat} onChat={openChat} onProject={openProject} onNewProject={newProject} onFull={onFullPage} needs={needs} onReview={reviewNeed} />
          )}
          <div className="flex justify-center border-b border-slate-200 bg-white py-1" data-ida-hidebar>
            <button type="button" onClick={() => setListHidden((h) => !h)} aria-expanded={!listHidden} className="text-[11px] font-semibold text-slate-600 underline focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500" data-ida-hide-list>
              {listHidden ? SHOW_LIST_LABEL : HIDE_LIST_LABEL}
            </button>
          </div>
        </>
      )}

      {isPhone && phone === "list" && (
        <PhoneChatList
          state={state}
          current={chat}
          needsCount={needs.state.counts.all}
          needsFloor={needsCountIsFloor(needs.state)}
          onChat={openChat}
          onProject={(id) => { const newest = [...chatsIn(state, id)].sort(byNewest)[0]; if (newest) openChat(newest.id); else newChatHere(id); }}
          onNewChat={() => newChatHere()}
          onNeeds={() => setPhone("needs")}
          onFull={() => onFullPage("chats")}
          businessId={businessId}
        />
      )}
      {isPhone && phone === "needs" && (
        <div className="min-h-0 flex-1 overflow-y-auto bg-white px-3 py-3" data-ida-phone="needs">
          <NeedsPanelList needs={needs} currentChatId={chat?.id || null} onReview={reviewNeed} onFullList={() => onFullPage("needs")} />
        </div>
      )}
      {isPhone && phone === "work" && (
        <div className="min-h-0 flex-1 overflow-y-auto" data-ida-phone="work">
          <HowIdaColumn routing={work.routing} looked={work.looked} web={work.web} rules={work.rules} answers={work.answers} screen />
        </div>
      )}
      {/* The chat stays mounted on a phone while another screen shows, so a reply in progress is kept. */}
      <div className={`flex min-h-0 flex-1 flex-col ${isPhone && phone !== "chat" ? "hidden" : ""}`} data-ida-chat-area>
        {chatBody}
      </div>
    </div>
  );
}

export default AskArgusPanel;
