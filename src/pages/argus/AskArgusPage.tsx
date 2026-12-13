// AskArgusPage - Ask IDA's full chat page (state C of the approved mockup
// walks/MOCKUP_ASK_IDA_CHAT_2026-11-10.html; Brandon 11 Nov 2026: "the full page
// looks just like the LLM's they are used to seeing. Approved"). Its own entry at
// the top of the left rail (IconRail "ida"); no sub-menu. Three columns on a wide
// screen, stacked in one column under 1000px:
//   Left     + New chat; Projects (plain folders the owner makes) and + New project;
//            "Chats in <project>" for the project open; "Other chats".
//   Middle   the conversation: the orb, its title, its project, Panel (the same chat
//            docked beside the page you came from); the quick asks above the box and
//            "IDA asks before it sends, posts or changes anything." under it.
//   Right    "Where this went" in the dark: IDA, then each product the chat reached,
//            in that product's color, with its status, each line opening the item in
//            its product (lib/idaRouting.ts chatRouting / keptChatRouting). Always open.
// A request for a product the business does not have gets a plain answer and a link
// to that product's plans (lib/idaRouting.ts missingProductFor), nothing bought here.
// The address and the catalog key are unchanged (/app/services/argus_chat?view=).
//
// v2 (MOCKUP_IDA_CHAT_2026-11-16, built 16 Nov 2026 with each question's Recommended answer; Brandon may
// change any): "Open full chat" from the panel lands here. Left: + New chat, Search chats (names and words
// of your own chats, on this device: question 5), Needs you with its count (question 3; ?view=needs opens
// the approvals view in the middle, with Back to the chat), projects and chats. Middle: the conversation,
// with the project strip under the chat's name on every chat in a project (Instructions, Documents,
// Pinned, Edit the project: question 6) and "Looked at: ... Show work" on each answer that read something
// (question 4; a kept answer's Sources list is opened by Show work, its thumbs on the same line). Right:
// "How IDA did this" (question 4): Where this went, What IDA looked at, What this chat used, Rules IDA
// followed (components/ida/IdaWork.tsx, hooks/useIdaWork.ts). Light only (question 7).
// The Strategic Business Plan (approved by Brandon 17 Nov 2026, MOCKUP_STRATEGIC_BUSINESS_PLAN_2026-11-17 question 2 A):
// "Strategic Business Plan" is pinned first on the left list (behind VITE_IDA_MANAGERS, like the managers); ?view=plan
// draws the IDA Business Manager's report (pages/ida/StrategicBusinessPlanPage) across the middle and the right, with
// THIS chat beside the report: the same conversation, its own head ("Your IDA Business Manager") and her starter.
// The right pane is multi-purpose (approved by Brandon 20 Nov 2026, walks/MOCKUP_PLAN_INTERVIEW_IN_CHAT_2026-11-20.html
// decision 6: "Most people don't care about the how she did this so that right pane can be multi-purpose. The left pane
// stays, same with the middle that will also be able to have the buttons and clickable documents."): Documents (default:
// what this chat made, each opening its preview in the pane) | How IDA did this (the column as it was) | Hide
// (components/ida/ChatPane.tsx). Under 1000px the pane is the whole screen while it is open; "Documents (n)" in the
// chat's head opens it and brings it back after Hide.
// Until 11 Nov 2026 this was ARGUS -> AI Projects and Chat; what follows is its history.
//
// AskArgusPage - ARGUS -> AI Projects and Chat (31 Oct 2026,
// SCOPE_ARGUS_NAVIGATION: New chat | Chats | Projects are its three views,
// ?view=new|chats|projects; lib/agentNav.ts). Brandon: "Lets do like AI
// Projects & Chat. Then put the chats in here, maybe add a projects navigation
// section where they can create new ones, remove/archive old ones."
//   New chat  an empty chat, made when the first question is sent
//   Chats     the chats, the newest open (no ?view=: an old ARGUS AI link)
//   Projects  every project: New project, Open, Edit, Archive (Restore), Delete
//
// ARGUS AI (catalog key argus_chat; it was called
// "Ask ARGUS" until 21 Oct 2026, which is now the chat bubble,
// components/argus/ArgusChatbot.tsx): the AI assistant for
// the whole business (scope SCOPE_PLATFORM_AGENTS_2026-10-15 sections 2.6 and
// 2.7; agents phase B). Every rule and every sentence is in lib/askArgus.ts.
//
//   Left     New chat; the person's projects (a folder with its own
//            instructions and pinned things), each with its chats; then the
//            chats in no project. No project is made for anyone.
//   Middle   the chat: what it is about (when a page opened it), the answers
//            with their sources and the links to the work (the post is in
//            Social Content, the campaign in Campaigns: the work never lives
//            in the chat), and "Post it?" before anything is posted or sent.
//   Top      the usage meter: credits left, and this month's credits by agent
//            and role (lib/usagePlan.ts usageByAgent), linked to Settings ->
//            Usage plan. At zero every answer is held and nothing is spent.
//
// Routing, cheapest first (scope 2.7): our own answers (routeLocally: the help
// answers and tours the old floating chat gave, the ticket, yes / no to a
// waiting "Post it?"), else POST /api/v1/argus/research on LUMEN, which picks
// the agent and role, meters every stage, and answers with sources.
//
// Its free step is shared with Ask ARGUS, the chat bubble (hooks/useFreeAnswers.ts,
// components/argus/HelpAnswerParts.tsx): a how-do-I or where-is question asked
// here is answered from the same help index, free.
//
// Every Ask ARGUS is a new chat (9 Nov 2026, SCOPE_ARGUS_RUNS_THE_BUSINESS
// section 2, mockup "Every Ask ARGUS is a new chat"): a chat started in the
// bubble is listed here with every other chat, its line saying "Started in Ask
// ARGUS" (the others "AI Projects and Chat") and when, and the open chat wears
// the lime "Started in Ask ARGUS" chip. The page and the bubble show the same
// chat: both draw one session over the business's chats
// (lib/askArgusSession.ts, hooks/useAskArgusChats.ts), which reads the
// server's copy first (platform-api /me/argus/chats; lib/askArgus.ts firstLoad
// and createChatSaver) and saves every change about a second later, this
// browser's copy kept only for when the server can't be reached.
//
// ARGUS does it (6 Nov 2026, scope SCOPE_ARGUS_DOES_IT_2026-11-06): when GET
// /argus/do/enabled says yes for this business, a new chat (and every chat made
// since) is an ARGUS does it chat (components/argus/do/ArgusDoChat.tsx): ask
// anything, or ask ARGUS to do it, with the owner's allow, each chat its own
// conversation on the server (Chat.do_conversation_id). A chat whose messages
// are kept in the document opens as it was. Otherwise the page is exactly as before.
//
// Phone (mockup "Phone, tablet and computer"): the chat list first; a tap opens
// the chat full width with Back to chats at the top left. A tablet and a
// computer keep the list beside the chat.
//
// Phase C round 2: every question carries the chat's last turns; a work
// answer shows the role's draft with the product's door as its one button and
// the link to where the product keeps it (components/argus/AskArgusDraft.tsx);
// a save that would pass the document's cap drops the oldest chats in no
// project and says so once; a chat that keeps coming back is offered as a
// project once.
import { ContentPlanChatCard } from "../../components/argus/knowledge/ContentPlanChatCard";
import { PlanInterviewInline } from "../../components/ida/PlanInterview";
import { PlanHappening, PlanPaneButtons, PlanWorkHead } from "../../components/ida/PlanWork";
import { HOME_WORDS, adoptPlanThread, getPlanHome, pieceFrom, planChatFor, planChatRef, planThreadId, planWorkRoute, type PlanHome } from "../../lib/planHome";
import { planShowFrom } from "../../lib/reportLayout";
import { defaultPlanYear, refusalWords, type PlanApi } from "../../lib/businessPlan";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertTriangle, Archive, ArchiveRestore, ArrowUp, ExternalLink, Folder, FolderPlus, Pencil, Pin,
  ThumbsDown, ThumbsUp, Trash2, X,
} from "lucide-react";
import { chatViewFrom, chatViewRoute } from "../../lib/agentNav";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useAgentKnowledge } from "../../hooks/useAgentKnowledge";
import { RoleKnowledgeModal } from "../../components/argus/knowledge/RoleKnowledgeModal";
import { knowledgeRoleName } from "../../lib/agentKnowledge";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { useArgusDocumentsApi, type ArgusDocumentsApi } from "../../hooks/useTeam";
import { useProductAccess } from "../../hooks/useProductAccess";
import { featuresOf } from "../../lib/entitlements";
import { AGENT_FEATURE_KEY } from "../../lib/team";
import { useCredits } from "../../hooks/useCredits";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import { TicketForm } from "../../components/argus/TicketForm";
import { AnswerText, DraftAnswer, ProjectOffer } from "../../components/argus/AskArgusDraft";
import { ChatDraftPreview } from "../../components/argus/ChatDraftPreview";
import { chatPreviewKind } from "../../lib/draftPreview";
import { ProjectDocuments } from "../../components/argus/ProjectDocuments";
// 21 Oct 2026 (Brandon: "I don't want it to call Claude or ChatGPT because that costs us money"):
// "how do I / where is" from our own help index, the business's own setup from its own data,
// the same free answerer as Ask ARGUS (the chat bubble).
import { answerData } from "../../lib/askArgusData";
import { HELP_INDEX, useFreeAnswers } from "../../hooks/useFreeAnswers";
import { AI_WORK, aiWorkMessage } from "../../lib/askArgusBubble";
import { HelpAnswerParts } from "../../components/argus/HelpAnswerParts";
// 31 Oct 2026: a chat's tour is a Help topic's Tour, run by the header's runner (walkthroughLaunchBus).
import { launchHelpTopic } from "../../components/walkthroughs/walkthroughLaunchBus";
import { topicForTourId } from "../../help/topics";
import { TONE, textOnColor } from "../../config/productTheme";
import { useArgusDoApi, useArgusDoConversation, useArgusDoEnabled, useIdaBasicOnly } from "../../hooks/useArgusDo";
import { ArgusDoChat } from "../../components/argus/do/ArgusDoChat";
import {
  ASK_IDA_FOOT, ASK_IDA_PLACEHOLDER, ASK_IDA_TITLE, EDIT_PROJECT_LABEL, HIDE_WORK_LABEL, NEEDS_LABEL, NEW_CHAT_LABEL, NEW_PROJECT_LABEL,
  OTHER_CHATS_HEAD, PANEL_LABEL, PROJECTS_HEAD, SEARCH_EMPTY, SEARCH_LABEL, SHOW_WORK_LABEL, SHRINK_TITLE,
  chatSize, chatsInHead, dockOpenChat, pageBeforeChat, searchChats, shortWhen,
} from "../../lib/askIda";
import type { RoutedProduct } from "../../lib/idaRouting";
import { FoldIcon, IDA_ACCENT, IdaHdLogo, IdaOrb, ListHead, ListItem } from "../../components/ida/IdaParts";
import { HowIdaColumn } from "../../components/ida/IdaWork";
import { ChatPaneColumn, ChatPaneProvider, PaneNote, PaneShowButton, usePaneColumns } from "../../components/ida/ChatPane";
import type { StrategyFlowRef } from "../../lib/strategyFlow";
import { NeedsBadge, NeedsPageView, needsCountIsFloor } from "../../components/ida/IdaNeedsYou";
import { IdaDocumentsView } from "../../components/ida/IdaDocuments";
import { DOCS_LABEL } from "../../lib/idaDocuments";
import { DOCS_LIST_KEY } from "../../lib/chatDocuments";
import { useIdaNeedsYou } from "../../hooks/useIdaNeedsYou";
import { useIdaWork } from "../../hooks/useIdaWork";
import { lookedAtOfSources, lookedLine } from "../../lib/idaWork";
import { loadedWords } from "../../lib/argusDoStore";
import { PLAN_SOCIAL_START } from "../../lib/argusDo";
import type { NeedsItem } from "../../lib/idaNeedsYou";
import { useAskArgusChats } from "../../hooks/useAskArgusChats";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { TABBAR_HEIGHT } from "../../components/mobile/MobileTabBar";
import { importSharedConversation, linkedConversationId, openLinkedConversation } from "../../lib/argusDoChats";
import {
  EMPTY_STATE, INSTRUCTIONS_MAX, instructionsCount, MORE_STORAGE_TICKET, NO_ANSWER_WORDS, normalizeDocuments, PRUNED_WORDS, RESEARCH_PATH, STARTED_IN_ASK_ARGUS,
  PLAYBOOK_NOT_NOW_WORDS, PLAYBOOK_OPEN_LABEL, isPlaybookAction, playbookUpdatedWords,
  actionCall, actionDoneWords, activeProjects, answerProjectOffer, archiveChat, archivedChats, archiveProject, archivedProjects, listedChats, ARCHIVED_CHATS_HEAD, ARCHIVED_CHATS_LINE, archivedChatsLink, argusIsOff, offersProject, quickStartsFor, addMessage, chatListLine, chatsIn, chatsShown, CHATS_SHOWN, chatTitle, contextFromState, contextLine, contextQuestion, createProject,
  deleteChat, deleteProject, isDoChat, moveChat, newChat, newId, normalizeAnswer, pinThing, ratingPath, renameChat, researchBody,
  keepDoMessages, researchFailure, routeLocally, setDoConversation, startedInAskArgus, touchChat, unpinThing, updateMessage, updateProject,
  type AskArgusState, type Chat, type ChatMessage, type Draft, type PinnedThing, type Project, type StorageLike,
} from "../../lib/askArgus";
import { StrategicBusinessPlanPage } from "../ida/StrategicBusinessPlanPage";
import { PlanTabsPage } from "../ida/PlanTabsPage";
import { planTabsRoute, withOld } from "../../lib/planTabs";
import { BP_WORDS, isAiStarter } from "../../lib/businessPlan";
import { MANAGERS } from "../../lib/managers";
import { IDA_MANAGERS_ENABLED, SBP_TABS } from "../../config/featureFlags";
import { USAGE_PLAN_ROUTE, USAGE_PLAN_TITLE, usageFullWords, type CreditBalance } from "../../lib/usagePlan";


/** This browser's storage, or none (a private window may refuse it). */
function browserStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

const nowIso = () => new Date().toISOString();

/**
 * Under the chat's box: nothing about the model or usage (Brandon 20 Nov 2026: "we don't have to show the model and the
 * what this chat used. It just uses IDA and they get the model they pay for."). The header's AI usage meter and Settings >
 * AI and agent usage are where usage shows. The one line kept is the notice that this month's usage is used up, because
 * then IDA's work waits and the owner needs to know why.
 */
function UsageOut() {
  const credits = useCredits();
  const [balance, setBalance] = useState<CreditBalance | null>(null);
  useEffect(() => {
    if (!credits.ready) return;
    credits.balance().then(setBalance).catch(() => setBalance(null));
  }, [credits]);
  const out = usageFullWords(balance);
  if (!out) return null;
  return (
    <p className={`text-xs ${TONE.warn.strong}`} role="status" data-chat-usage-out>
      {out} <Link to={USAGE_PLAN_ROUTE} className="font-semibold underline">{USAGE_PLAN_TITLE}</Link>
    </p>
  );
}

function ProjectEditor({ project, docsApi, ensureSaved, onRequestStorage, onSave, onDelete, onUnpin, onClose }: {
  project: Project | null;
  /** The project's documents (27 Oct 2026): a new project shows "Save the project first". */
  docsApi: ArgusDocumentsApi;
  ensureSaved: () => Promise<void>;
  onRequestStorage: () => void;
  onSave: (name: string, instructions: string) => void;
  onDelete?: () => void;
  onUnpin?: (p: PinnedThing) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(project?.name || "");
  const [instructions, setInstructions] = useState(project?.instructions || "");
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-5" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={project ? "Edit the project" : "New project"}>
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">{project ? "Edit the project" : "New project"}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-slate-500"><X className="h-4 w-4" /></button>
        </div>
        <p className="mt-1 text-xs text-slate-600">A folder for chats that belong together. Its instructions and documents go with every question asked in it. Any chat can still reach every agent.</p>
        <label className="mt-3 block text-xs">
          <span className="font-semibold text-slate-800">Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} data-tour="argus-project-name" placeholder="Spring promotion" className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs" />
        </label>
        <label className="mt-3 block text-xs">
          <span className="font-semibold text-slate-800">Instructions</span>
          <textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} maxLength={INSTRUCTIONS_MAX} data-tour="argus-project-instructions" rows={4} placeholder="Keep it friendly. Mention the 10% off until April 30." className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs" />
          <span className="block text-right text-[11px] text-slate-500" data-instructions-count>{instructionsCount(instructions)}</span>
        </label>
        {project && (
          <div className="mt-3 text-xs">
            <p className="font-semibold text-slate-800">Pinned</p>
            {project.pinned.length === 0 && <p className="text-slate-500">Nothing pinned yet. Pin a post, a report or a link from a chat in this project.</p>}
            <ul className="mt-1 space-y-1">
              {project.pinned.map((p) => (
                <li key={`${p.kind}:${p.id}`} className="flex items-center justify-between gap-2">
                  {p.route ? <Link to={p.route} className="text-slate-800 underline">{p.title}</Link> : <span className="text-slate-800">{p.title}</span>}
                  {onUnpin && <button type="button" onClick={() => onUnpin(p)} className="text-[11px] font-semibold text-slate-600 underline">Remove</button>}
                </li>
              ))}
            </ul>
          </div>
        )}
        <ProjectDocuments projectId={project?.id || null} api={docsApi} ensureSaved={ensureSaved} onRequestStorage={onRequestStorage} />
        <div className="mt-4 flex items-center justify-between gap-2">
          {onDelete ? (
            <button type="button" onClick={onDelete} className={`inline-flex items-center gap-1 text-xs font-semibold ${TONE.bad.text}`}><Trash2 className="h-3 w-3" />Delete the project</button>
          ) : <span />}
          <button type="button" data-tour="argus-project-save" disabled={!name.trim()} onClick={() => onSave(name, instructions)} className="rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40">Save</button>
        </div>
        {onDelete && <p className="mt-2 text-[11px] text-slate-500">Deleting a project keeps its chats; they move to Chats.</p>}
      </div>
    </div>
  );
}

/** The chat draft drawn as it will look, with "Open in the builder", when its role's work has a builder. */
function chatPreviewOf(draft: Draft) {
  return chatPreviewKind(draft) ? <ChatDraftPreview draft={draft} /> : null;
}

function Bubble({ m, project, onConfirm, onDecline, onPin, onTour, onTicket, onAsk, onRate, onOpenPlaybook }: {
  m: ChatMessage;
  /** A Playbook change's card: open the role's Playbook (its History shows the new version). */
  onOpenPlaybook?: (role: string) => void;
  onAsk?: (text: string) => void;
  /** The person's thumbs on a model's answer (only an answer with a logged call has them). */
  onRate?: (m: ChatMessage, rating: "up" | "down") => void;
  project: Project | null;
  onConfirm: (m: ChatMessage) => void;
  onDecline: (m: ChatMessage) => void;
  onPin: (thing: PinnedThing) => void;
  onTour: (id: string) => void;
  onTicket: () => void;
}) {
  if (m.from === "you") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[80%] whitespace-pre-line rounded-[14px_14px_4px_14px] px-3 py-2 text-[13px]" style={{ background: IDA_ACCENT, color: textOnColor(IDA_ACCENT) }}>{m.text}</div>
      </div>
    );
  }
  const toneBox = m.tone === "warn" ? `${TONE.warn.box} ring-1 ${TONE.warn.ring}` : m.tone === "bad" ? `${TONE.bad.box} ring-1 ${TONE.bad.ring}` : "bg-white text-slate-800 ring-1 ring-slate-200";
  const a = m.action;
  return (
    <div className="flex items-start gap-2" data-chat-answer>
      <span className="pt-1"><IdaOrb /></span>
      <div className={`min-w-0 max-w-[92%] rounded-[14px_14px_14px_4px] px-3 py-2 text-[13px] leading-snug ${toneBox}`} role={m.tone ? (m.tone === "bad" ? "alert" : "status") : undefined}>
        {m.tone && <AlertTriangle className="mb-1 inline h-3.5 w-3.5" />} {!(m.draft && m.draft.text === m.text) && <AnswerText text={m.text} />}
        {m.contentPlan && <div className="mt-2"><ContentPlanChatCard month={m.contentPlan.month} roles={m.contentPlan.roles} /></div>}
        {m.strategyFlow && <div className="mt-2"><PlanInterviewInline piece={m.strategyFlow.piece} year={m.strategyFlow.year} /></div>}
        {a && m.draft && <DraftAnswer draft={m.draft} action={a} waitsAt={(m.links || []).find((l) => /^Needs you/i.test(l.label)) ?? null} preview={chatPreviewOf(m.draft)} onConfirm={() => onConfirm(m)} onDecline={() => onDecline(m)} />}
        {m.links && m.links.length > 0 && (
          <ul className="mt-2 space-y-1" data-chat-work>
            {m.links.map((l) => (
              <li key={l.to} className="flex flex-wrap items-center gap-2 text-xs">
                {l.to.startsWith("/") ? <Link to={l.to} className="font-semibold underline">{l.label}</Link>
                  : <a href={l.to} target="_blank" rel="noopener noreferrer" className="font-semibold underline">{l.label}</a>}
                {project && l.to.startsWith("/") && (
                  <button type="button" onClick={() => onPin({ kind: "link", id: l.to, title: l.label, route: l.to })} className="inline-flex items-center gap-0.5 text-[11px] text-slate-600 underline">
                    <Pin className="h-3 w-3" />Pin to {project.name}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {m.sources && m.sources.length > 0 && <SourcesWork m={m} rating={onRate && ratingPath(m.callId) ? <Thumbs m={m} onRate={onRate} /> : null} />}
        {a && !m.draft && (
          <div className={`mt-2 rounded border p-2 text-xs ${a.state === "asking" ? `${TONE.warn.border} ${TONE.warn.box}` : "border-slate-200 bg-slate-50"}`} data-post-it={a.state}>
            {a.state === "asking" && (
              <>
                <p className="font-semibold">{a.ask}</p>
                <p className="mt-0.5">{a.words}</p>
                <div className="mt-2 flex gap-2">
                  <button type="button" onClick={() => onConfirm(m)} className="rounded bg-slate-900 px-2.5 py-1 font-semibold text-white">Yes, {a.label.toLowerCase()}</button>
                  <button type="button" onClick={() => onDecline(m)} className="rounded border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700">{isPlaybookAction(a) ? "Not now" : "No"}</button>
                </div>
              </>
            )}
            {a.state === "sending" && <p>Working on it...</p>}
            {a.state === "done" && <p className={TONE.ok.text}>{a.result || `Done: ${a.words}`}</p>}
            {a.state === "done" && isPlaybookAction(a) && onOpenPlaybook && (
              <button type="button" onClick={() => onOpenPlaybook(a.role!)} className="mt-1 font-semibold underline" data-open-playbook>{PLAYBOOK_OPEN_LABEL}</button>
            )}
            {a.state === "declined" && <p className="text-slate-600">{isPlaybookAction(a) ? (a.result || PLAYBOOK_NOT_NOW_WORDS) : "You said no, so nothing was posted or sent."}</p>}
            {a.state === "failed" && <p className={TONE.bad.text}>{a.result || "That didn't go through. Nothing was posted or sent."}</p>}
          </div>
        )}
        <HelpAnswerParts m={m} onAsk={onAsk} onTour={onTour} onTicket={onTicket} />
        {/* Who answered; the thumbs here only when the answer has no Looked at line to sit on (v2: they sit on that line). */}
        {(m.by || (onRate && ratingPath(m.callId) && !(m.sources && m.sources.length))) && (
          <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-slate-500">
            <span>{m.by || ""}</span>
            {onRate && ratingPath(m.callId) && !(m.sources && m.sources.length) && <Thumbs m={m} onRate={onRate} />}
          </div>
        )}
      </div>
    </div>
  );
}

/** "Was this helpful?" and the thumbs on a model's answer (saved on its logged call). */
function Thumbs({ m, onRate }: { m: ChatMessage; onRate: (m: ChatMessage, rating: "up" | "down") => void }) {
  return (
    <span className="inline-flex items-center gap-1 text-[10px] text-slate-500" data-chat-rating={m.rating || "none"}>
      <span>{m.rating ? "Thanks for saying." : "Was this helpful?"}</span>
      <button type="button" aria-label="Helpful" aria-pressed={m.rating === "up"} onClick={() => onRate(m, "up")}
        className={`rounded p-1 hover:bg-slate-100 ${m.rating === "up" ? "text-emerald-700" : "text-slate-500"}`}>
        <ThumbsUp className="h-3.5 w-3.5" />
      </button>
      <button type="button" aria-label="Not helpful" aria-pressed={m.rating === "down"} onClick={() => onRate(m, "down")}
        className={`rounded p-1 hover:bg-slate-100 ${m.rating === "down" ? "text-rose-700" : "text-slate-500"}`}>
        <ThumbsDown className="h-3.5 w-3.5" />
      </button>
    </span>
  );
}

/**
 * A kept answer's sources (v2 question 4): one line "Looked at: ... Show work" with the thumbs on it; Show
 * work opens the Sources list as before, each with its link (a web page in a new tab) and "your data" or "the web".
 */
function SourcesWork({ m, rating }: { m: ChatMessage; rating: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const line = lookedLine(lookedAtOfSources(m.sources));
  return (
    <div className="mt-2 border-t border-slate-100 pt-1.5" data-chat-sources>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500" data-ida-looked>
        <span data-ida-looked-line>{line}</span>
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="font-semibold underline" style={{ color: IDA_ACCENT }} data-ida-show-work>
          {open ? HIDE_WORK_LABEL : SHOW_WORK_LABEL}
        </button>
        {rating && <span className="ml-auto">{rating}</span>}
      </div>
      {open && (
        <ol className="mt-1 list-decimal space-y-0.5 pl-4 text-xs" data-ida-work-inline>
          {(m.sources || []).map((s, i) => (
            <li key={`${s.title}-${i}`}>
              {s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline">{s.title}<ExternalLink className="ml-0.5 inline h-3 w-3" /></a>
                : s.route ? <Link to={s.route} className="underline">{s.title}</Link>
                  : <span>{s.title}</span>}
              <span className="text-slate-500"> · {s.kind === "web" ? "the web" : "your data"}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/**
 * The project strip under a chat's name (v2 question 6): what IDA reads with every question asked in the
 * project, in one line. Editing stays in the project's pop-up (Edit the project).
 */
function ProjectStrip({ project, docsApi, onEdit }: { project: Project; docsApi: ArgusDocumentsApi; onEdit: () => void }) {
  // null: being read; "unread": the documents can't be read here (the count is left out, never a wrong 0).
  const [docs, setDocs] = useState<string[] | null | "unread">(docsApi.ready ? null : "unread");
  useEffect(() => {
    if (!docsApi.ready) { setDocs("unread"); return; }
    let gone = false;
    setDocs(null);
    docsApi.list(project.id).then((b) => { if (!gone) setDocs(normalizeDocuments(b).documents.map((d) => d.filename)); }).catch(() => { if (!gone) setDocs("unread"); });
    return () => { gone = true; };
  }, [docsApi, project.id]);
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 border-b border-slate-100 bg-slate-50 px-4 py-1.5 text-[11px] text-slate-600" data-ida-project-strip>
      <span><b className="font-semibold text-slate-800">Instructions:</b> {project.instructions ? project.instructions : "none yet"}</span>
      {docs !== "unread" && (
        <span data-ida-strip-docs><b className="font-semibold text-slate-800">Documents:</b> {docs === null ? "..." : docs.length ? `${docs.length} (${docs.slice(0, 3).join(", ")}${docs.length > 3 ? ", ..." : ""})` : "0"}</span>
      )}
      <span><b className="font-semibold text-slate-800">Pinned:</b> {project.pinned.length}</span>
      <button type="button" onClick={onEdit} className="font-semibold underline" style={{ color: IDA_ACCENT }} data-ida-edit-project>{EDIT_PROJECT_LABEL}</button>
    </p>
  );
}

/** AI Projects and Chat -> Projects: every project, with Open, Edit, Archive (Restore) and Delete. */
function ProjectsView({ state, onNew, onOpen, onEdit, onArchive, onDelete, onOpenChat, onRestoreChat, onDeleteChat }: {
  state: AskArgusState;
  onNew: () => void;
  onOpen: (p: Project) => void;
  onEdit: (p: Project) => void;
  onArchive: (p: Project, archived: boolean) => void;
  onDelete: (p: Project) => void;
  onOpenChat: (c: Chat) => void;
  onRestoreChat: (c: Chat) => void;
  onDeleteChat: (c: Chat) => void;
}) {
  const active = activeProjects(state);
  const archived = archivedProjects(state);
  const putAwayChats = archivedChats(state);
  const row = (p: Project, isArchived: boolean) => {
    const count = chatsIn(state, p.id).length;
    return (
      <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2" data-project-row={p.id}>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900"><Folder className="h-3.5 w-3.5 flex-shrink-0" /><span className="truncate">{p.name}</span></p>
          <p className="text-[11px] text-slate-500">{count === 1 ? "1 chat" : `${count} chats`}{p.instructions ? ` · ${p.instructions.slice(0, 80)}${p.instructions.length > 80 ? "…" : ""}` : ""}</p>
        </div>
        <span className="flex flex-shrink-0 items-center gap-2 text-xs">
          {!isArchived && <button type="button" onClick={() => onOpen(p)} className="font-semibold text-slate-700 underline" data-project-open={p.id}>Open</button>}
          {!isArchived && <button type="button" onClick={() => onEdit(p)} className="inline-flex items-center gap-0.5 font-semibold text-slate-700 underline"><Pencil className="h-3 w-3" />Edit</button>}
          <button type="button" onClick={() => onArchive(p, !isArchived)} className="inline-flex items-center gap-0.5 font-semibold text-slate-700 underline" data-project-archive={isArchived ? "restore" : "archive"}>
            {isArchived ? <><ArchiveRestore className="h-3 w-3" />Restore</> : <><Archive className="h-3 w-3" />Archive</>}
          </button>
          <button type="button" onClick={() => onDelete(p)} className={`inline-flex items-center gap-0.5 font-semibold ${TONE.bad.text}`} data-project-delete={p.id}><Trash2 className="h-3 w-3" />Delete</button>
        </span>
      </li>
    );
  };
  return (
    <section className="rounded-xl bg-white p-4 ring-1 ring-slate-200" aria-label="Projects" data-projects-view data-tour="argus-projects-view">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Projects</h2>
          <p className="text-xs text-slate-600">A project is a folder for chats that belong together. Its instructions and documents go with every question asked in it.</p>
        </div>
        <button type="button" onClick={onNew} className="inline-flex items-center gap-1 rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white" data-new-project-view data-tour="argus-projects-new">
          <FolderPlus className="h-3.5 w-3.5" />New project
        </button>
      </div>
      {active.length === 0 && <p className="mt-3 text-xs text-slate-500">No projects yet. Make one for chats that belong together.</p>}
      <ul className="mt-2 divide-y divide-slate-100">{active.map((p) => row(p, false))}</ul>
      {archived.length > 0 && (
        <div className="mt-4 border-t border-slate-100 pt-3" data-projects-archived>
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Archived</h3>
          <p className="text-[11px] text-slate-500">Put away: not in your chat list or the Project picker. Their chats and documents are kept. Restore brings one back.</p>
          <ul className="mt-1 divide-y divide-slate-100">{archived.map((p) => row(p, true))}</ul>
        </div>
      )}
      {putAwayChats.length > 0 && (
        <div className="mt-4 border-t border-slate-100 pt-3" id="archived-chats" data-chats-archived data-tour="argus-archived-chats">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">{ARCHIVED_CHATS_HEAD}</h3>
          <p className="text-[11px] text-slate-500">{ARCHIVED_CHATS_LINE}</p>
          <ul className="mt-1 divide-y divide-slate-100">
            {putAwayChats.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2" data-archived-chat-row={c.id}>
                <p className="min-w-0 truncate text-sm font-semibold text-slate-900">{chatTitle(c)}</p>
                <span className="flex flex-shrink-0 items-center gap-2 text-xs">
                  <button type="button" onClick={() => onOpenChat(c)} className="font-semibold text-slate-700 underline" data-archived-chat-open={c.id}>Open</button>
                  <button type="button" onClick={() => onRestoreChat(c)} className="inline-flex items-center gap-0.5 font-semibold text-slate-700 underline" data-archived-chat-restore={c.id}><ArchiveRestore className="h-3 w-3" />Restore</button>
                  <button type="button" onClick={() => onDeleteChat(c)} className={`inline-flex items-center gap-0.5 font-semibold ${TONE.bad.text}`} data-archived-chat-delete={c.id}><Trash2 className="h-3 w-3" />Delete</button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/**
 * The page's columns: your chats | the conversation | the pane (Documents | How IDA did this). The pane's column is
 * wider while a document is open, and gone when it is hidden. Under 1000px one column (the pane opens over it).
 */
function PaneGrid({ planView, wide, listOpen, onList, widePane = false, children }: { planView: boolean; wide: boolean; listOpen: boolean; onList: () => void; widePane?: boolean; children: React.ReactNode }) {
  const pane = usePaneColumns();
  // The page is ONE screen tall whatever sits above it (a notice, the consultant's banner, Explain this page): the
  // space from the page's top edge down to the bottom (the phone's tab bar) is measured, so the chat's box never falls
  // under the fold and the page itself never scrolls.
  const box = useRef<HTMLDivElement>(null);
  const { isPhone } = useBreakpoint();
  const [fit, setFit] = useState<number | null>(null);
  useEffect(() => {
    const measure = () => {
      const el = box.current;
      if (!el) return;
      // From the page's top edge (as if the app's frame is not scrolled) down to the window's edge or the phone's tab bar.
      const host = el.closest("main");
      const top = el.getBoundingClientRect().top + (host ? host.scrollTop : window.scrollY);
      const h = Math.max(wide ? 480 : 360, Math.round(window.innerHeight - (isPhone ? TABBAR_HEIGHT : 0) - top - 18));
      setFit((was) => (was === h ? was : h));
    };
    measure();
    // A notice or banner above can land (or be closed) any time after the first paint (production click, IDA business,
    // 20 Nov: "We've updated how IDA learns" came in late and pushed the box under the fold): whatever sits above the
    // page is watched, and the page is measured again when it changes size.
    window.addEventListener("resize", measure);
    const el = box.current;
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    const watch = () => {
      if (!ro || !el) return;
      ro.disconnect();
      for (let n: HTMLElement | null = el; n && n.tagName !== "MAIN"; n = n.parentElement) {
        for (const sib of Array.from(n.parentElement?.children || [])) if (sib !== n) ro.observe(sib);
      }
    };
    watch();
    const host = el?.closest("main") || null;
    const mo = host && typeof MutationObserver !== "undefined" ? new MutationObserver(() => { watch(); measure(); }) : null;
    if (mo && host) { mo.observe(host, { childList: true }); if (el?.parentElement && el.parentElement !== host) mo.observe(el.parentElement, { childList: true }); }
    return () => { window.removeEventListener("resize", measure); ro?.disconnect(); mo?.disconnect(); };
  }, [wide, isPhone]);
  const cols = planView || pane === "hidden" ? "min-[1000px]:grid-cols-[250px_minmax(0,1fr)]"
    : pane === "reading" ? "min-[1000px]:grid-cols-[230px_minmax(0,1fr)_minmax(380px,42%)]"
      : widePane ? "min-[1000px]:grid-cols-[230px_minmax(0,1fr)_380px]" : "min-[1000px]:grid-cols-[250px_minmax(0,1fr)_340px]";
  return (
    <div
      ref={box}
      style={fit ? { height: fit } : undefined}
      className={`relative grid h-[calc(100dvh-210px)] min-[1000px]:static min-h-[360px] grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 min-[1000px]:h-[calc(100dvh-150px)] min-[1000px]:min-h-[560px] min-[1000px]:grid-rows-1 ${cols}`}
      data-chats-layout={wide ? "three-columns" : "stacked"}
      data-pane-state={pane}
      data-ask-ida-page
    >
      {/* A phone shows one thing at a time (the approved mockup's phone view): the conversation, or your chats. */}
      <div className="flex items-center border-b border-slate-200 bg-white px-3 py-1.5 min-[1000px]:hidden" data-ida-phone-bar>
        <button type="button" onClick={onList} aria-expanded={listOpen} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900" data-ida-phone-chats data-tour="ida-phone-chats">
          {listOpen ? "Back to the chat" : "Your chats"}
        </button>
      </div>
      {children}
    </div>
  );
}

export function AskArgusPage() {
  const location = useLocation();
  const [params] = useSearchParams();
  const view = chatViewFrom(params.get("view"));
  // ARGUS's switch-on, from the plan answer (as the agent pages read it): while
  // it is off, the data suggestions hide (the tour and "I'm stuck" stay).
  const { payload, isLockedOnRail } = useProductAccess(location.pathname);
  const argusOff = argusIsOff(payload?.agents?.argus || featuresOf(payload)?.[AGENT_FEATURE_KEY.argus] || null);
  const navigate = useNavigate();
  const spark = useSparkApi();
  const knowledgeApi = useAgentKnowledge();
  // The role whose Playbook is open (a Playbook change's "Open the Playbook").
  const [playbookOpen, setPlaybookOpen] = useState<string | null>(null);
  const free = useFreeAnswers(payload);
  const businessId = useEffectiveTenantId();
  const storage = useMemo(browserStorage, []);
  const docsApi = useArgusDocumentsApi(businessId);
  // The business's chats and the chat open, shared with the Ask ARGUS bubble (lib/askArgusSession.ts):
  // loaded from the server first, every change saved about a second later. The notices are the session's:
  // loadNotice (the server could not be read), notSaved (a save has not reached it), pruned (older chats
  // were dropped to make room under the document's cap: the one line, shown once).
  const { session, snap } = useAskArgusChats(businessId);
  const { state, loaded, loadNotice, notSaved } = snap;
  const setState = session.update;
  const activeId = snap.currentId;
  const [prunedClosed, setPrunedClosed] = useState(false);
  const prunedLine = snap.pruned && !prunedClosed ? PRUNED_WORDS : null;
  // Under 1000px wide the three columns stack in one (the approved Ask IDA mockup); a phone too.
  const { width } = useBreakpoint();
  const setActiveId = useCallback((id: string | null) => { session.setCurrent(id); }, [session]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [ticketOpen, setTicketOpen] = useState(false);
  // The ticket's words when a button fills them in ("Request more storage"); null: an empty ticket.
  const [ticketPrefill, setTicketPrefill] = useState<{ subject: string; description: string } | null>(null);
  const openTicket = (prefill: { subject: string; description: string } | null = null) => {
    setTicketPrefill(prefill);
    setTicketOpen(true);
  };
  const localDeps = free.localDeps;
  const [editing, setEditing] = useState<Project | "new" | null>(null);
  // The project picked on the left ("Chats in <project>"); none: the open chat's project.
  const [selProject, setSelProject] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const handledEntry = useRef<string | null>(null);
  // ARGUS does it: only a yes from the server shows the shared conversation; null (asking) and no keep today's chat.
  const doApi = useArgusDoApi();
  const doOn = useArgusDoEnabled(businessId) === true;
  // IDA Basic (19 Nov 2026, IDA does work by level): a request for work is answered here with the upgrade sentence.
  const idaBasicOnly = useIdaBasicOnly(businessId);
  // A request whose words are only for products the business does not have: a plain answer and that product's plans.
  const locked = useCallback((p: RoutedProduct) => isLockedOnRail(p), [isLockedOnRail]);

  // The old shared ARGUS does it conversation becomes one chat in the list, once (lib/argusDoChats.ts).
  useEffect(() => {
    if (!doOn || doApi.ready === false) return;
    void importSharedConversation({ businessId, api: doApi, session, storage });
  }, [doOn, doApi, businessId, session, storage]);

  // A link to one conversation (?conversation=<id>: a connected AI app's request waiting for the owner's OK,
  // Connect your AI 16 Nov 2026) opens its chat, "Connected AI (Claude), Nov 16", with the card in it.
  const linkedHandled = useRef<string | null>(null);
  useEffect(() => {
    const cid = linkedConversationId(location.search);
    if (!cid || !doOn || doApi.ready === false || linkedHandled.current === `${location.key}:${cid}`) return;
    linkedHandled.current = `${location.key}:${cid}`;
    void openLinkedConversation({ conversationId: cid, api: doApi, session });
  }, [location.search, location.key, doOn, doApi, session]);

  // New chat (the menu row, each time it is opened): an empty chat; it is made when the first question is sent.
  // Chats (an old ARGUS AI link too): the chat you were last in, else the newest.
  const newArrival = useRef<string | null>(null);
  // The Strategic Business Plan's chat starts empty when the plan is opened, never again while it stays open (its
  // tabs, Year and drill-in change the address, and her chat must not be lost on each).
  const lastView = useRef<string | null>(null);
  useEffect(() => {
    if (!loaded || newArrival.current === location.key) return;
    newArrival.current = location.key;
    const was = lastView.current;
    lastView.current = view;
    if (view === "plan") {
      if (was !== "plan") { session.newDraft(); setTicketOpen(false); }
      return;
    }
    if (view === "new") {
      session.newDraft();
      setTicketOpen(false);
      return;
    }
    // No chat open in this visit: the page opens on a new chat, like the bubble (19 Nov 2026, Brandon: "just like a
    // regular AI it opens to a new screen on every login"). It used to open the newest chat here, so a new sign-in or
    // a new tab landed in yesterday's chat. Earlier chats stay in the list, one click away.
  }, [loaded, view, location.key, session]);

  const chat: Chat | null = state.chats.find((c) => c.id === activeId) || null;
  const project: Project | null = chat?.project_id ? state.projects.find((p) => p.id === chat.project_id) || null : null;

  // A new chat takes the session's draft id (the empty chat on screen, here and in the bubble).
  const startChat = useCallback((opts: { context?: Chat["context"]; projectId?: string | null } = {}) => {
    const id = session.claimDraft((s, nid) => newChat(s, { id: nid, now: nowIso(), context: opts.context || null, projectId: opts.projectId ?? null, ...(doOn && !opts.context ? { doer: true } : {}) }));
    setTicketOpen(false);
    return id;
  }, [session, doOn]);

  // ARGUS does it: the open chat (or the empty new one, by the draft id) and its own conversation.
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
    // An asked starter is spent: a chat opened later never asks it a second time (D-SBP-START-INTERVIEW-SENT-TWICE,
    // found 20 Nov 2026: the plan's side chat and the full chat each sent the starter once).
    setAutoAsk(null);
    if (chat) { session.update((s) => touchChat(s, chat.id, nowIso(), text)); return; }
    session.claimDraft((s, nid) => newChat(s, { id: nid, now: nowIso(), doer: true, title: text }));
  };

  // A page opened the chat with a thing in it ("Ask about this post"): a new
  // chat about it, the first question typed in the box (sent only when the
  // person sends it). The router state is then cleared, so a reload or Back
  // never makes a second chat.
  useEffect(() => {
    const ctx = contextFromState(location.state);
    if (!loaded || !ctx || handledEntry.current === location.key) return;
    handledEntry.current = location.key;
    startChat({ context: ctx });
    setInput(contextQuestion(ctx));
    navigate(location.pathname, { replace: true, state: null });
  }, [loaded, location.state, location.key, location.pathname, navigate, startChat]);

  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [chat?.messages.length, ticketOpen]);

  const say = (chatId: string, msg: Omit<ChatMessage, "id" | "at" | "from">) => {
    setState((s) => addMessage(s, chatId, { id: newId("m"), at: nowIso(), from: "argus", ...msg }));
  };

  // A Playbook change (kind playbook): the yes approves that version on platform-api, Not now rejects it.
  const decidePlaybook = async (chatId: string, m: ChatMessage, which: "approve" | "reject") => {
    const a = m.action!;
    setState((s) => updateMessage(s, chatId, m.id, { action: { ...a, state: "sending" } }));
    try {
      const out = await knowledgeApi.decide(a.role!, a.documentId!, which);
      setState((s) => updateMessage(s, chatId, m.id, {
        action: { ...a, state: which === "approve" ? "done" : "declined", result: which === "approve" ? playbookUpdatedWords(out) : PLAYBOOK_NOT_NOW_WORDS },
      }));
    } catch (err) {
      setState((s) => updateMessage(s, chatId, m.id, { action: { ...a, state: "failed", result: `${apiErrorMessage(err)} The Playbook was not changed.` } }));
    }
  };

  const confirm = async (chatId: string, m: ChatMessage, question: string | null, projectId: string | null) => {
    if (!m.action || m.action.state !== "asking") return;
    if (isPlaybookAction(m.action)) { await decidePlaybook(chatId, m, "approve"); return; }
    // THE GUARD: the call exists only for a yes (lib/askArgus.ts actionCall).
    const call = actionCall(m.action, true, { question, projectId });
    if (!call) return;
    setState((s) => updateMessage(s, chatId, m.id, { action: { ...m.action!, state: "sending" } }));
    try {
      const out = actionDoneWords(await spark.post<unknown>(call.path, call.body), m.action);
      // A draft card keeps the product's sentence and its link on the card; an older card says them in a new line.
      const inCard = !!m.draft;
      setState((s) => updateMessage(s, chatId, m.id, { action: { ...m.action!, state: out.ok ? "done" : "failed", result: out.words, ...(inCard ? { resultLinks: out.links } : {}) } }));
      // A month plan: it comes in right here, part by part (D-IDA-CONTENT-PLAN-NOT-IN-CHAT).
      if (out.contentPlan) say(chatId, { text: "Here is the plan as it comes in.", contentPlan: out.contentPlan });
      else if (!inCard && out.links.length) say(chatId, { text: "Here it is.", links: out.links });
    } catch (err) {
      const f = researchFailure(err);
      setState((s) => updateMessage(s, chatId, m.id, { action: { ...m.action!, state: "failed", result: `${f.words} Nothing was posted or sent.` } }));
    }
  };

  const decline = (chatId: string, m: ChatMessage) => {
    if (!m.action || m.action.state !== "asking") return;
    if (isPlaybookAction(m.action)) { void decidePlaybook(chatId, m, "reject"); return; }
    setState((s) => updateMessage(s, chatId, m.id, { action: { ...m.action!, state: "declined" } }));
  };

  const send = async (raw?: string) => {
    const text = (raw ?? input).trim();
    if (!text || busy) return;
    setInput("");
    const chatId = chat?.id || startChat();
    const current = state.chats.find((c) => c.id === chatId) || null;
    const userMsg: ChatMessage = { id: newId("m"), at: nowIso(), from: "you", text };
    setState((s) => addMessage(s, chatId, userMsg));
    const pending = [...(current?.messages || [])].reverse().find((x) => x.action?.state === "asking") || null;
    const route = !pending && isAiStarter(text, MANAGERS.map((m) => m.starter)) ? ({ kind: "research" } as const) : routeLocally(text, !!pending, localDeps);
    const proj = current?.project_id ? state.projects.find((p) => p.id === current.project_id) || null : null;
    const lastQuestion = [...(current?.messages || [])].reverse().find((x) => x.from === "you")?.text || null;
    if (route.kind === "confirm" && pending) { await confirm(chatId, pending, lastQuestion, proj?.id || null); return; }
    if (route.kind === "decline" && pending) { decline(chatId, pending); return; }
    if (route.kind === "ticket") {
      say(chatId, { text: "Tell us what's wrong and we'll get back to you at your account email.", ticket: true });
      openTicket();
      return;
    }
    if (route.kind === "answer") { say(chatId, route.message); return; }
    if (route.kind === "data") {
      // The business's own setup, from its own data: GETs on our APIs, never Research, never a model.
      setBusy(true);
      try {
        const sources = free.sources();
        const a = await answerData(route.intent, text, sources, HELP_INDEX, route.flowName, route.limit ?? null);
        say(chatId, { text: a.text, pages: a.pages, suggestions: a.suggestions, note: a.note, tone: a.tone, ...(a.basic ? { basic: a.basic } : {}) });
      } finally {
        setBusy(false);
      }
      return;
    }
    // IDA Basic: writing and doing the work is IDA Advanced, so a request for work never goes to the AI here.
    if (idaBasicOnly && AI_WORK.test(text)) { say(chatId, aiWorkMessage(text, HELP_INDEX, localDeps.help?.features ?? null, idaBasicOnly)); return; }
    setBusy(true);
    try {
      const answer = normalizeAnswer(await spark.post<unknown>(RESEARCH_PATH, researchBody(text, current, proj)));
      if (!answer) say(chatId, { text: NO_ANSWER_WORDS, tone: "bad" });
      else if (answer.held) say(chatId, { text: answer.held, tone: "warn" });
      else {
        say(chatId, {
          text: answer.text, sources: answer.sources, links: answer.links, by: answer.by, credits: answer.credits, note: answer.note, callId: answer.callId,
          action: answer.action ? { ...answer.action, state: answer.action.done ? "done" : "asking" } : undefined,
          draft: answer.draft && answer.action ? answer.draft : undefined,
          // "Which one?" and "Ask me your questions": buttons that send their words (D-CHAT-CANT-SEE-DRAFTS).
          suggestions: answer.suggestions.length ? answer.suggestions : undefined,
          // "Let's do my 2027 business plan": the interview runs here, in the chat (A-SBP-CONSULTANT-FLOW).
          strategyFlow: answer.strategyFlow || undefined,
        });
      }
    } catch (err) {
      const f = researchFailure(err);
      say(chatId, { text: f.words, tone: f.tone });
    } finally {
      setBusy(false);
    }
  };

  // The thumbs on a model's answer: saved on its logged call (the model-refinement
  // loop); shown at once, and taken back if the save does not go through.
  const rate = async (chatId: string, m: ChatMessage, rating: "up" | "down") => {
    const path = ratingPath(m.callId);
    if (!path) return;
    const next = m.rating === rating ? null : rating;
    setState((s) => updateMessage(s, chatId, m.id, { rating: next }));
    try {
      await spark.post<unknown>(path, { rating: next });
    } catch {
      setState((s) => updateMessage(s, chatId, m.id, { rating: m.rating ?? null }));
    }
  };

  const pin = (thing: PinnedThing) => {
    if (!project) return;
    setState((s) => pinThing(s, project.id, thing));
  };

  const rename = () => {
    if (!chat) return;
    const t = window.prompt("Name this chat", chatTitle(chat));
    if (t) setState((s) => renameChat(s, chat.id, t));
  };

  const removeChatById = (c: Chat) => {
    if (!window.confirm(`Delete "${chatTitle(c)}"? It is gone for good, on every device.`)) return;
    setState((s) => deleteChat(s, c.id));
    if (c.id === activeId) session.setCurrent(listedChats(state).find((x) => x.id !== c.id)?.id || null);
  };
  const removeChat = () => { if (chat) removeChatById(chat); };

  // Archive (16 Nov 2026): one chat put away, kept, listed under Archived chats; Restore brings it back.
  const archiveOpenChat = () => {
    if (!chat) return;
    if (chat.archived_at) { setState((s) => archiveChat(s, chat.id, false)); return; }
    setState((s) => archiveChat(s, chat.id, true));
    session.setCurrent(listedChats(state).find((c) => c.id !== chat.id)?.id || null);
  };

  const pendingInChat = !!chat?.messages.some((m) => m.action?.state === "asking");

  // IDA does it: the open chat (or the empty new one) is a doer chat; its turns feed the routing column too.
  // An older chat (made before IDA's work chats, or a Research chat) is a work chat too from its next message on, so IDA
  // reads it whole instead of a keyword look-up (D-IDA-ROUTERS-BEFORE-MODEL, 20 Nov 2026: Brandon's "Where would you like
  // to start" in an older chat got "Nothing is waiting for you right now"). Its earlier messages stay on screen and go
  // with its first turn. A chat opened about one thing (context) keeps its own draft flow.
  const doChat = doOn && (!chat || isDoChat(chat) || !chat.context);

  // THE INTERVIEW LIVES INSIDE THE PLAN (22 Nov 2026, D-SBP-LOST-IN-SEPARATE-CHATS; approved mockup v6). Ask IDA >
  // Strategic Business Plan > Work on it with IDA (?view=plan&show=work&piece=) draws the strategy's interview under
  // the plan's own header. Its conversation is the PLAN'S THREAD (LUMEN il.plan_thread), never a chat in the list:
  // opening it makes no chat and sends nothing (D-SBP-PHONE-START-SENDS-STARTER: Start used to send the starter as a
  // message when the doing chat was off, and a failed send left a dead chat that every later Start found again).
  const planViewOn = view === "plan" && IDA_MANAGERS_ENABLED;
  const workView = planViewOn && planShowFrom(params.get("show")) === "work";
  // THE PLAN AS PILLS + SEVEN TABS (approved 7 Dec 2026, pages/ida/PlanTabsPage): the screen Ask IDA > Strategic Business
  // Plan opens. The old page stays reachable (?old=1) until Brandon has walked both (Gate D). On the new screen the
  // interview runs in the Ask IDA panel (?panel=interview): the same plan thread, nothing sent, no chat made.
  // 8 Dec 2026: behind the Portal build setting VITE_SBP_TABS (config/featureFlags.ts SBP_TABS, off in .env.production
  // until Brandon has walked both): while it is off the old page is the only one, exactly as it was.
  const oldPlan = !SBP_TABS || params.get("old") === "1";
  // The old page's own places (Work on it with IDA, Back to the plan) keep ?old=1 while Brandon walks it.
  const planHere = withOld(chatViewRoute("plan"), SBP_TABS && params.get("old") === "1");
  const interviewPanel = planViewOn && !workView && !oldPlan && params.get("panel") === "interview";
  const workOn = workView || interviewPanel;
  const planYear = Number(params.get("year")) || defaultPlanYear();
  const planApi = spark as unknown as PlanApi & { ready: boolean };
  const [home, setHome] = useState<PlanHome | null>(null);
  const [homeError, setHomeError] = useState<string | null>(null);
  const loadHome = useCallback(() => {
    if (!planApi.ready) return;
    getPlanHome(planApi, planYear).then((h) => { setHome(h); setHomeError(null); }).catch((e: unknown) => setHomeError(refusalWords(e, HOME_WORDS.loadFailed)));
  }, [planApi.ready, planYear]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (workOn) loadHome(); }, [workOn, loadHome]);
  const workPiece = pieceFrom(params.get("piece")) || (interviewPanel ? pieceFrom(params.get("plan")) : null) || home?.current || "arion";
  const thread = home?.threads?.find((t) => t.piece === workPiece) || null;
  // An interview begun in its own chat ("2027 plan: Digital Brand") is moved under the plan the first time the plan
  // opens it here: the same conversation, every answer and decision kept (they were always the plan's own rows).
  const oldPlanChat = useMemo(() => planChatFor(state.chats, workPiece, planYear), [state.chats, workPiece, planYear]);
  const threadConversation = thread?.conversationId ?? oldPlanChat?.do_conversation_id ?? null;
  const adopted = useRef<string | null>(null);
  useEffect(() => {
    if (!workOn || !home || !loaded || !planApi.ready || !oldPlanChat || thread?.conversationId) return;
    const key = `${planYear}:${workPiece}:${oldPlanChat.id}:${oldPlanChat.do_conversation_id || ""}`;
    if (adopted.current === key || (thread && !oldPlanChat.do_conversation_id)) return;
    adopted.current = key;
    adoptPlanThread(planApi, planYear, workPiece, { conversationId: oldPlanChat.do_conversation_id ?? null, chatId: oldPlanChat.id, title: oldPlanChat.title }).then(loadHome).catch(() => { /* the plan still opens; it is tried again next time */ });
  }, [workOn, home, loaded, planApi.ready, oldPlanChat, thread, planYear, workPiece, loadHome]); // eslint-disable-line react-hooks/exhaustive-deps
  const onThreadConversation = useCallback((cid: string) => {
    adoptPlanThread(planApi, planYear, workPiece, { conversationId: cid }).then(loadHome).catch(() => { /* kept on this device until the next open */ });
  }, [planApi.ready, planYear, workPiece, loadHome]); // eslint-disable-line react-hooks/exhaustive-deps
  const threadRef = useMemo(
    () => ({ id: planThreadId(planYear, workPiece), conversationId: threadConversation, onConversation: onThreadConversation, kept: null }),
    [planYear, workPiece, threadConversation, onThreadConversation],
  );
  const activeRef = workOn ? threadRef : doChatRef;
  const workStrategy = useMemo(() => ({ piece: workPiece, year: planYear }), [workPiece, planYear]);
  // The plan's Change something: the owner's words start in the box of the interview, for them to finish and send.
  const [planFill, setPlanFill] = useState<{ n: number; text: string } | null>(null);
  // A link or a saved place that still points at an interview's old chat opens the plan instead.
  useEffect(() => {
    if (!IDA_MANAGERS_ENABLED || planViewOn || view === "projects" || view === "needs" || view === "documents" || !chat) return;
    const ref = planChatRef(chat);
    if (!ref) return;
    setActiveId(null);
    navigate(SBP_TABS ? planTabsRoute(ref.piece, "strategy", { panel: "interview", year: ref.year ? String(ref.year) : null }) : planWorkRoute(chatViewRoute("plan"), ref.piece, ref.year), { replace: true });
  }, [chat?.id, planViewOn, view]); // eslint-disable-line react-hooks/exhaustive-deps

  // The same store ArgusDoChat draws (keyed by the chat and its conversation), so the column follows it.
  const { state: doState } = useArgusDoConversation(businessId, activeRef, doApi);
  // How IDA did this (v2 question 4): Where this went, What IDA looked at, What this chat used, Rules IDA followed.
  const work = useIdaWork({ doChat, doState, kept: chat?.messages || [], api: doApi, show: view !== "projects" && view !== "needs" && view !== "documents" });
  // Needs you (v2 question 3): everything waiting for your OK; the bubble and the panel read the same list.
  const chatsNow = useCallback(() => session.get().state.chats, [session]);
  const needs = useIdaNeedsYou(businessId, chatsNow, loaded);
  useEffect(() => { if (view === "needs") needs.refresh(); }, [view]); // eslint-disable-line react-hooks/exhaustive-deps
  // Open the chat a waiting card was asked in (Needs you's Open the chat); a card from no chat in the list stays put.
  const openNeedChat = (item: NeedsItem) => {
    const id = item.action.kind === "permission" ? item.action.chatId : null;
    if (id && state.chats.some((c) => c.id === id)) { setActiveId(id); navigate(chatViewRoute("chats")); }
  };
  // Search chats (v2 question 5): names and words of your own chats, on this device.
  const [query, setQuery] = useState("");
  // The newest chats first; the rest one tap away (Ask IDA pass 5: a very long chat list).
  const [allChats, setAllChats] = useState(false);
  // Under 1000px one thing shows at a time: the conversation, or (Your chats) the list.
  const [listOpen, setListOpen] = useState(false);
  // IDA runs your social media (question 1): "Start: Plan my social media" opens a new chat with it.
  const [autoAsk, setAutoAsk] = useState<{ n: number; text: string } | null>(null);
  const startSocialPlan = () => {
    setSelProject(null);
    if (view === "new") { session.newDraft(); setTicketOpen(false); } else navigate(chatViewRoute("new"));
    setAutoAsk((a) => ({ n: (a?.n || 0) + 1, text: PLAN_SOCIAL_START }));
  };

  // The project the left column opens: the one picked there, else the open chat's.
  const isActiveProject = (id: string | null | undefined): id is string => !!id && state.projects.some((p) => p.id === id && !p.archived_at);
  const openChatProject = chat?.project_id ?? null;
  const focusId = isActiveProject(selProject) ? selProject : isActiveProject(openChatProject) ? openChatProject : null;
  const focus = focusId ? state.projects.find((p) => p.id === focusId) || null : null;
  const now = new Date();
  const byNewest = (a: Chat, b: Chat) => (a.updated_at < b.updated_at ? 1 : -1);
  const found = (cs: Chat[]) => searchChats(cs, query, (id) => loadedWords(businessId, id));
  const inFocus = found(focus ? [...chatsIn(state, focus.id)].sort(byNewest) : []);
  // Every listed chat outside the open project: never an archived chat, never a chat of an archived project
  // (D-ASKIDA-ARCHIVED-PROJECT-CHATS-STILL-LISTED: the Archived line says "not in your chat list").
  const others = found(listedChats(state).filter((c) => !focus || c.project_id !== focus.id));

  // A row: the title and when; the open one in the action color's tint.
  const chatButton = (c: Chat) => (
    <ListItem
      key={c.id}
      on={c.id === activeId}
      label={chatTitle(c)}
      small={shortWhen(c.updated_at, now)}
      onClick={() => { setActiveId(c.id); setTicketOpen(false); if (view !== "chats") navigate(chatViewRoute("chats")); }}
      data={{ "data-chat-row": c.id, "data-chat-started": startedInAskArgus(c) ? "ask-argus" : "page", title: chatListLine(c) }}
    />
  );

  // A project on the left: its chats open under "Chats in <project>"; its newest chat opens (or a new chat in it).
  const pickProject = (p: Project) => {
    setSelProject(p.id);
    const newest = [...chatsIn(state, p.id)].sort(byNewest)[0];
    if (newest) setActiveId(newest.id); else startChat({ projectId: p.id });
    if (view !== "chats") navigate(chatViewRoute("chats"));
  };

  // The project strip (v2 question 6): every chat in a project (a new chat started in one, too).
  const stripProject = chat ? project : focus;
  const projectStrip = stripProject ? <ProjectStrip project={stripProject} docsApi={docsApi} onEdit={() => setEditing(stripProject)} /> : null;

  // The Strategic Business Plan (question 2 A): her chat beside the report is THIS chat (the same conversation, the same
  // send, the same doing chat), with its own head and the Business Manager's starter. Asking from the report (Change
  // something, a step's Change) asks here.
  const planView = planViewOn;
  const askInPlan = (text: string) => {
    if (doChat) setAutoAsk((a) => ({ n: (a?.n || 0) + 1, text }));
    else void send(text);
  };
  // THE INTERVIEW OPENS INSIDE THE PLAN (22 Nov 2026; it used to open its own chat, "2027 plan: Digital Brand", and
  // Brandon found himself in a separate chat with no idea where the plan was). Start, Continue, a typed starter and
  // the next strategy's offer all come here. NOTHING IS SENT and NO CHAT IS MADE: the plan draws the interview from
  // the answers the server already has, whatever this screen's width and whether or not the doing chat is on.
  const openStrategyChat = (ref: StrategyFlowRef) => {
    setTicketOpen(false); setSelProject(null); setListOpen(false);
    navigate(oldPlan || workView ? planWorkRoute(planHere, ref.piece, ref.year) : planTabsRoute(ref.piece, "strategy", { panel: "interview", year: ref.year ? String(ref.year) : null }));
  };
  const openInterview = (row: { piece: StrategyFlowRef["piece"]; name: string }, year: number) => openStrategyChat({ piece: row.piece, year });
  const openWork = (piece: StrategyFlowRef["piece"] | null, fill?: string | null) => {
    if (fill) setPlanFill((f) => ({ n: (f?.n || 0) + 1, text: fill }));
    setTicketOpen(false); setSelProject(null); setListOpen(false);
    navigate(planWorkRoute(planHere, piece, Number(params.get("year")) || null));
  };
  // The interview in the Ask IDA panel of the plan screen: the plan's own thread, drawn as the panel's chat.
  const planInterview = doChat ? (
    <aside className="flex min-h-0 min-w-0 flex-1 flex-col" aria-label="Your interview" data-plan-interview={workPiece}>
      <ArgusDoChat
        key={threadRef.id}
        variant="panel"
        businessId={businessId}
        chat={threadRef}
        api={doApi}
        free={free}
        locked={locked}
        foot={<UsageOut />}
        strategy={workStrategy}
        onStrategy={openStrategyChat}
        onInterviewView={loadHome}
        fillOnce={planFill}
      />
    </aside>
  ) : (
    <aside className="min-h-0 flex-1 overflow-y-auto px-3 py-3" aria-label="Your interview" data-plan-interview={workPiece} data-plan-work-inline>
      <PlanInterviewInline key={threadRef.id} piece={workPiece} year={planYear} />
    </aside>
  );
  const planChat = (
    <aside className="flex min-h-[420px] min-w-0 flex-col overflow-hidden rounded-[14px] border border-slate-200 bg-white min-[1180px]:sticky min-[1180px]:top-0 min-[1180px]:max-h-[calc(100dvh-190px)]" aria-label={BP_WORDS.chatTitle} data-sbp-chat data-tour="sbp-chat">
      <div className="flex items-center gap-2.5 border-b border-slate-200 px-3 py-2.5">
        <IdaOrb />
        <div className="min-w-0"><b className="text-[13.5px] text-slate-900">{BP_WORDS.chatTitle}</b><div className="text-[11.5px] text-slate-500">{BP_WORDS.chatSub}</div></div>
      </div>
      {doChat ? (
        <ArgusDoChat
          variant="panel"
          businessId={businessId}
          chat={doChatRef}
          onAsked={onDoAsked}
          api={doApi}
          free={free}
          locked={locked}
          foot={<UsageOut />}
          autoAsk={autoAsk}
          onStrategy={openStrategyChat}
        />
      ) : (
        <>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
            {chat?.messages.map((m) => (
              <Bubble
                key={m.id}
                m={m}
                project={project}
                onConfirm={(x) => void confirm(chat.id, x, [...chat.messages].reverse().find((y) => y.from === "you")?.text || null, project?.id || null)}
                onDecline={(x) => decline(chat.id, x)}
                onPin={pin}
                onTour={(id) => { const t = topicForTourId(id); if (t) launchHelpTopic(t.id, "tour"); }}
                onTicket={() => openTicket()}
                onAsk={(q) => void send(q)}
                onRate={(x, r) => void rate(chat.id, x, r)}
                onOpenPlaybook={(role) => setPlaybookOpen(role)}
              />
            ))}
            {busy && <p className="text-xs text-slate-500" role="status">IDA is working on it...</p>}
          </div>
          <div className="flex flex-col gap-2 border-t border-slate-200 px-3 py-2.5">
            {(!chat || chat.messages.length === 0) && (
              <div className="flex flex-wrap gap-1.5" data-sbp-starter>
                <button type="button" onClick={() => void send(BP_WORDS.starter)} className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-800 hover:bg-slate-50">{BP_WORDS.starter}</button>
              </div>
            )}
            <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="flex items-end gap-2 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 focus-within:ring-2 focus-within:ring-sky-500">
              <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }} rows={2}
                placeholder={BP_WORDS.chatPlaceholder} className="min-w-0 flex-1 resize-none border-0 bg-transparent px-1 py-1 text-sm focus:outline-none" aria-label="Ask your Business Manager" data-sbp-chat-input />
              <button type="submit" disabled={busy || !input.trim()} aria-label="Send" title="Send" className="grid h-[30px] w-[30px] flex-none place-items-center rounded-lg disabled:opacity-40" style={{ background: IDA_ACCENT, color: textOnColor(IDA_ACCENT) }}>
                <ArrowUp className="h-4 w-4" aria-hidden />
              </button>
            </form>
            <UsageOut />
          </div>
        </>
      )}
      {doChat && !chat && (
        <div className="flex flex-wrap gap-1.5 border-t border-slate-200 px-3 py-2" data-sbp-starter>
          <button type="button" onClick={() => askInPlan(BP_WORDS.starter)} className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-800 hover:bg-slate-50">{BP_WORDS.starter}</button>
        </div>
      )}
    </aside>
  );

  // Panel: the same chat, docked beside the page you were on.
  const shrink = () => { dockOpenChat(); chatSize.set("panel"); navigate(pageBeforeChat()); };

  // The open chat's head (the mockup's): the orb, its title, its project, then Panel. The Project
  // picker, Rename and Delete stay as small controls (a chat moves into a project here).
  const chatHead = (c: Chat | null) => (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 border-b border-slate-200 bg-white px-3 py-2 min-[1000px]:px-4 min-[1000px]:py-3" data-chat-head>
      <IdaOrb />
      <h2 className="min-w-0 flex-1 basis-[7rem] truncate text-base font-bold text-slate-900 min-[1000px]:flex-none min-[1000px]:basis-auto">{c ? chatTitle(c) : "New chat"}</h2>
      <PaneNote />
      {c && project && <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2 py-px text-xs font-semibold text-slate-900" data-chat-project-chip><FoldIcon />{project.name}</span>}
      {!c && focus && <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2 py-px text-xs font-semibold text-slate-900" data-chat-project-chip><FoldIcon />{focus.name}</span>}
      {c?.context && (
        <span className="basis-full text-[11px] text-slate-600" data-chat-context={c.context.kind}>
          {contextLine(c.context)}
          {c.context.route && <> · <Link to={c.context.route} className="underline">Open it</Link></>}
          {project && (
            <> · <button type="button" onClick={() => pin({ kind: c.context!.kind, id: c.context!.id, title: c.context!.title, route: c.context!.route || null })} className="underline">Pin to {project.name}</button></>
          )}
        </span>
      )}
      <span className="hidden flex-1 min-[1000px]:block" />
      {c && (
        <span className="flex items-center gap-1 text-xs">
          <label className="flex items-center gap-1 text-slate-600">
            <span className="sr-only">Project</span>
            <select value={c.project_id || ""} onChange={(e) => setState((s) => moveChat(s, c.id, e.target.value || null))} className="max-w-[9rem] rounded border border-slate-300 px-1.5 py-0.5 text-xs" aria-label="Project" title="Move this chat into a project">
              <option value="">No project</option>
              {state.projects.filter((p) => !p.archived_at || p.id === c.project_id).map((p) => <option key={p.id} value={p.id}>{p.name}{p.archived_at ? " (archived)" : ""}</option>)}
            </select>
          </label>
          <button type="button" onClick={rename} aria-label="Rename this chat" title="Rename" className="rounded p-1 text-slate-500 hover:bg-slate-100"><Pencil className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={archiveOpenChat} aria-label={c.archived_at ? "Restore this chat" : "Archive this chat"} title={c.archived_at ? "Restore" : "Archive"} className="rounded p-1 text-slate-500 hover:bg-slate-100" data-chat-archive={c.archived_at ? "restore" : "archive"} data-tour="argus-chat-archive">{c.archived_at ? <ArchiveRestore className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}</button>
          <button type="button" onClick={removeChat} aria-label="Delete this chat" title="Delete" className="rounded p-1 text-slate-500 hover:bg-slate-100"><Trash2 className="h-3.5 w-3.5" /></button>
        </span>
      )}
      <PaneShowButton />
      <button type="button" onClick={shrink} title={SHRINK_TITLE} className="hidden rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900 hover:bg-slate-50 min-[1000px]:block" data-ida-size="panel" data-tour="ida-shrink">{PANEL_LABEL}</button>
    </div>
  );

  return (
    // The full width of the page, like the chat apps people know (the approved mockup's state C), not the
    // narrower product page frame.
    <div className="px-3 pb-4 md:px-5" data-ask-ida-full-page>
      <h1 className="sr-only">{ASK_IDA_TITLE}</h1>
      {!loaded && <p className="mb-2 text-xs text-slate-500" role="status">Loading your chats...</p>}
      {loadNotice && <p className={`mb-2 rounded px-3 py-1.5 text-xs ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} role="status" data-chats-load-notice>{loadNotice}</p>}
      {notSaved && <p className={`mb-2 rounded px-3 py-1.5 text-xs ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} role="status" data-chats-not-saved>{notSaved}</p>}
      {prunedLine && (
        <p className="mb-2 flex items-start justify-between gap-2 rounded bg-white px-3 py-1.5 text-xs text-slate-700 ring-1 ring-slate-200" role="status" data-chats-pruned>
          <span>{prunedLine}</span>
          <button type="button" onClick={() => setPrunedClosed(true)} aria-label="Close" className="text-slate-500"><X className="h-3.5 w-3.5" /></button>
        </p>
      )}

      {/* The mockup's state C: projects and chats | the conversation | Where this went. Under 1000px wide the three stack. */}
      <ChatPaneProvider chatKey={workOn ? threadRef.id : view === "documents" ? DOCS_LIST_KEY : planView || view === "projects" || view === "needs" ? null : doChatId}>
      <PaneGrid planView={planView && !workView} widePane={workView} wide={width >= 1000} listOpen={listOpen} onList={() => setListOpen((o) => !o)}>
        <nav className={`${listOpen ? "flex" : "hidden"} min-h-0 min-w-0 flex-col gap-1 overflow-y-auto border-b border-slate-200 bg-white px-3 py-3.5 min-[1000px]:flex min-[1000px]:border-b-0 min-[1000px]:border-r`} aria-label="Your chats" onClickCapture={(e) => { if ((e.target as HTMLElement).closest("button, a")) setListOpen(false); }}>
          <button
            type="button"
            onClick={() => { setSelProject(null); if (view === "new") { session.newDraft(); setTicketOpen(false); } else navigate(chatViewRoute("new")); }}
            className="inline-flex w-full items-center justify-center rounded-[10px] px-3.5 py-2 text-[13px] font-semibold"
            style={{ background: IDA_ACCENT, color: textOnColor(IDA_ACCENT) }}
            data-new-chat
            data-tour="argus-new-chat"
          >
            {NEW_CHAT_LABEL}
          </button>
          {IDA_MANAGERS_ENABLED && (
            <button
              type="button"
              onClick={() => navigate(chatViewRoute("plan"))}
              aria-current={view === "plan" ? "page" : undefined}
              className="mt-1 flex min-h-[36px] items-center rounded-lg px-2 text-left text-[13px] font-semibold text-slate-900 hover:bg-slate-100"
              style={view === "plan" ? { background: `${IDA_ACCENT}1A`, boxShadow: `inset 3px 0 0 ${IDA_ACCENT}` } : undefined}
              data-ida-plan-head
              data-tour="ida-business-plan"
            >
              {BP_WORDS.listLabel}
            </button>
          )}
          <label className="mt-1 block">
            <span className="sr-only">{SEARCH_LABEL}</span>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={SEARCH_LABEL} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-[13px]" data-ida-search data-tour="ida-search" />
          </label>
          <button
            type="button"
            onClick={() => navigate(chatViewRoute("needs"))}
            aria-current={view === "needs" ? "page" : undefined}
            className="flex min-h-[36px] items-center justify-between rounded-lg px-2 text-left text-[13px] font-semibold text-slate-900 hover:bg-slate-100"
            style={view === "needs" ? { background: `${IDA_ACCENT}1A`, boxShadow: `inset 3px 0 0 ${IDA_ACCENT}` } : undefined}
            data-ida-needs-head
            data-tour="ida-needs"
          >
            <span>{NEEDS_LABEL}</span><NeedsBadge n={needs.state.counts.all} floor={needsCountIsFloor(needs.state)} />
          </button>
          <button
            type="button"
            onClick={() => navigate(chatViewRoute("documents"))}
            aria-current={view === "documents" ? "page" : undefined}
            className="flex min-h-[36px] items-center rounded-lg px-2 text-left text-[13px] font-semibold text-slate-900 hover:bg-slate-100"
            style={view === "documents" ? { background: `${IDA_ACCENT}1A`, boxShadow: `inset 3px 0 0 ${IDA_ACCENT}` } : undefined}
            data-ida-documents-head
            data-tour="ida-documents"
          >
            {DOCS_LABEL}
          </button>
          {doOn && !locked("arion") && (
            <>
              <ListHead>Start</ListHead>
              <div data-tour="ida-plan-social-start-page">
                <ListItem label={PLAN_SOCIAL_START} onClick={startSocialPlan} data={{ "data-start-social": "" }} />
              </div>
            </>
          )}
          <ListHead>{PROJECTS_HEAD}</ListHead>
          {activeProjects(state).map((p) => (
            <ListItem key={p.id} folder on={p.id === focusId} label={p.name} onClick={() => pickProject(p)} data={{ "data-project": p.id }} />
          ))}
          <div data-tour="argus-new-project">
            <ListItem label={NEW_PROJECT_LABEL} onClick={() => setEditing("new")} data={{ "data-new-project": "" }} />
          </div>
          {(activeProjects(state).length > 0 || archivedProjects(state).length > 0) && (
            <Link to={chatViewRoute("projects")} className="px-2 text-[11px] font-semibold text-slate-600 underline" data-manage-projects>Edit, archive or delete projects</Link>
          )}
          {archivedChats(state).length > 0 && (
            <Link to={chatViewRoute("projects")} className="px-2 text-[11px] font-semibold text-slate-600 underline" data-archived-chats-link>{archivedChatsLink(archivedChats(state).length)}</Link>
          )}
          {focus && (
            <>
              <ListHead>{chatsInHead(focus.name)}</ListHead>
              {inFocus.length === 0 && <p className="px-2 text-[11px] text-slate-500">No chats yet. Your next question starts one here.</p>}
              {inFocus.map(chatButton)}
            </>
          )}
          <div className="flex flex-col gap-1" data-tour="argus-chats">
            <ListHead>{focus ? OTHER_CHATS_HEAD : "Chats"}</ListHead>
            {others.length === 0 && <p className="px-2 text-[11px] text-slate-500" {...(query ? { "data-ida-search-empty": "" } : {})}>{query ? SEARCH_EMPTY : "No chats yet."}</p>}
            {chatsShown(others, { all: allChats, searching: !!query.trim(), activeId }).map(chatButton)}
            {!query.trim() && others.length > CHATS_SHOWN + 1 && (
              <button type="button" className="px-2 py-1 text-left text-[12px] font-semibold text-slate-700 underline" onClick={() => setAllChats((v) => !v)} aria-expanded={allChats} data-chats-more>
                {allChats ? "Show fewer chats" : `Show ${others.length - CHATS_SHOWN} older chats`}
              </button>
            )}
          </div>
        </nav>

        <section className={`${listOpen ? "hidden" : "flex"} min-h-0 min-w-0 flex-col bg-slate-50 min-[1000px]:flex`} aria-label="Chat" {...(doChat && view !== "projects" && view !== "needs" && view !== "documents" ? { "data-argus-do-page": "" } : {})}>
          {workView ? (
            <div className="flex min-h-0 flex-1 flex-col" data-ida-plan-work={workPiece}>
              {home && !home.locked && home.strategies
                ? <PlanWorkHead home={home} piece={workPiece} onPiece={(p) => openWork(p)} onPlan={() => navigate(`${planHere}&show=doc`)} right={<PlanPaneButtons />} />
                : <div className="flex flex-none items-center gap-3 border-b border-slate-200 bg-white px-4 py-2.5 text-[12.5px] text-slate-600" role={homeError ? "alert" : "status"} data-plan-work-loading>
                    <span>{homeError || home?.lockedWords || home?.message || "Loading your plan..."}</span>
                    <button type="button" className="font-semibold underline" onClick={() => navigate(planHere)}>{HOME_WORDS.backToPlan}</button>
                  </div>}
              {!pieceFrom(params.get("piece")) && !home ? (
                <div className="min-h-0 flex-1" data-plan-work-waiting />
              ) : doChat ? (
                <ArgusDoChat
                  key={threadRef.id}
                  variant="page"
                  businessId={businessId}
                  chat={threadRef}
                  api={doApi}
                  free={free}
                  locked={locked}
                  foot={<UsageOut />}
                  strategy={workStrategy}
                  onStrategy={openStrategyChat}
                  onInterviewView={loadHome}
                  fillOnce={planFill}
                />
              ) : (
                // The doing chat is off for this business: the interview is still here, whole, with its own reply box.
                <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4" data-plan-work-inline>
                  <PlanInterviewInline key={threadRef.id} piece={workPiece} year={planYear} />
                </div>
              )}
            </div>
          ) : planView ? (
            <div className="min-h-0 flex-1 overflow-y-auto p-4" data-ida-plan-view>
              {oldPlan
                ? <StrategicBusinessPlanPage chat={planChat} onAsk={askInPlan} onInterview={openInterview} onWork={openWork} />
                : <PlanTabsPage chat={interviewPanel ? planInterview : planChat} onAsk={askInPlan} />}
            </div>
          ) : view === "needs" ? (
            <NeedsPageView needs={needs} onOpenChat={openNeedChat} onBack={() => navigate(chatViewRoute("chats"))} />
          ) : view === "documents" ? (
            <IdaDocumentsView onBack={() => navigate(chatViewRoute("chats"))} />
          ) : view === "projects" ? (
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              <ProjectsView
                state={state}
                onNew={() => setEditing("new")}
                onEdit={(p) => setEditing(p)}
                onOpen={(p) => pickProject(p)}
                onArchive={(p, archived) => setState((s) => archiveProject(s, p.id, archived))}
                onDelete={(p) => {
                  if (!window.confirm(`Delete the project "${p.name}"? Its chats stay, under Chats.`)) return;
                  setState((s) => deleteProject(s, p.id));
                }}
                onOpenChat={(c) => { setActiveId(c.id); setTicketOpen(false); navigate(chatViewRoute("chats")); }}
                onRestoreChat={(c) => setState((s) => archiveChat(s, c.id, false))}
                onDeleteChat={removeChatById}
              />
            </div>
          ) : doChat ? (
            <>
              {chatHead(chat)}
              {projectStrip}
              <ArgusDoChat
                variant="page"
                businessId={businessId}
                chat={doChatRef}
                onAsked={onDoAsked}
                api={doApi}
                free={free}
                locked={locked}
                foot={<UsageOut />}
                autoAsk={autoAsk}
                strategy={chat?.strategy ?? null}
                onStrategy={openStrategyChat}
              />
            </>
          ) : (
            <>
              {chatHead(chat)}
              {projectStrip}

              <div ref={scroller} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
                {(!chat || chat.messages.length === 0) && (
                  <div className="py-6 text-center">
                    <IdaHdLogo size={96} />
                    <p className="mt-2 text-sm font-semibold text-slate-800">What can I do for you?</p>
                    <p className="text-xs text-slate-600">Ask about your business, or have IDA do the work. Nothing is posted or sent until you say yes.</p>
                  </div>
                )}
                {chat?.messages.map((m) => (
                  <Bubble
                    key={m.id}
                    m={m}
                    project={project}
                    onConfirm={(x) => void confirm(chat.id, x, [...chat.messages].reverse().find((y) => y.from === "you")?.text || null, project?.id || null)}
                    onDecline={(x) => decline(chat.id, x)}
                    onPin={pin}
                    onTour={(id) => { const t = topicForTourId(id); if (t) launchHelpTopic(t.id, "tour"); }}
                    onTicket={() => openTicket()}
                    onAsk={(q) => void send(q)}
                    onRate={(x, r) => void rate(chat.id, x, r)}
                    onOpenPlaybook={(role) => setPlaybookOpen(role)}
                  />
                ))}
                {busy && <p className="text-xs text-slate-500" role="status">IDA is working on it...</p>}
                {ticketOpen && (
                  <TicketForm
                    key={ticketPrefill ? "prefilled" : "plain"}
                    prefill={ticketPrefill}
                    onClose={() => setTicketOpen(false)}
                    onSubmitted={(ref) => { if (chat) say(chat.id, { text: ref ? `Your ticket #${ref} is in. We'll reply at your account email; keep that number if you follow up.` : "Your ticket is in. We'll reply at your account email." }); }}
                  />
                )}
              </div>

              <div className="flex flex-col gap-2 border-t border-slate-200 bg-white px-4 py-3" data-ida-foot>
                <div className="flex flex-wrap gap-1.5" data-ida-suggest>
                  {quickStartsFor(argusOff).map((q) => (
                    <button key={q.label} type="button" onClick={() => void send(q.text)} className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-800 hover:bg-slate-50">{q.label}</button>
                  ))}
                </div>
                <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="flex items-end gap-2 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 focus-within:ring-2 focus-within:ring-sky-500">
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }}
                    rows={2}
                    placeholder={pendingInChat ? "Say yes to post it, or no" : ASK_IDA_PLACEHOLDER}
                    className="min-w-0 flex-1 resize-none border-0 bg-transparent px-1 py-1 text-sm focus:outline-none"
                    aria-label="Message IDA"
                    data-tour="argus-message"
                  />
                  <button type="submit" data-tour="argus-send" disabled={busy || !input.trim()} aria-label="Send" title="Send" className="grid h-[30px] w-[30px] flex-none place-items-center rounded-lg disabled:opacity-40" style={{ background: IDA_ACCENT, color: textOnColor(IDA_ACCENT) }}>
                    <ArrowUp className="h-4 w-4" aria-hidden />
                  </button>
                </form>
                <span className="text-xs text-slate-500" data-ida-asks-first>{ASK_IDA_FOOT}</span>
                <UsageOut />
              </div>
              {chat && offersProject(chat) && (
                <ProjectOffer
                  onYes={() => {
                    const id = newId("proj");
                    setState((s) => answerProjectOffer(s, chat.id, true, { id, now: nowIso() }));
                    setSelProject(id);
                  }}
                  onNotNow={() => setState((s) => answerProjectOffer(s, chat.id, false, { id: "", now: nowIso() }))}
                />
              )}
            </>
          )}
        </section>

        {(!planView || workView) && (
          <ChatPaneColumn
            happening={workView && home && !home.locked && home.happening ? <PlanHappening happening={home.happening[workPiece] || null} short={home.strategies.find((x) => x.piece === workPiece)?.short || ""} /> : null}
            how={<HowIdaColumn routing={view === "projects" || view === "needs" || view === "documents" ? null : work.routing} looked={view === "projects" || view === "needs" || view === "documents" ? [] : work.looked} web={work.web} rules={view === "projects" || view === "needs" || view === "documents" ? [] : work.rules} answers={view === "projects" || view === "needs" || view === "documents" ? [] : work.answers} screen />}
          />
        )}
      </PaneGrid>
      </ChatPaneProvider>

      {editing && (
        <ProjectEditor
          project={editing === "new" ? null : editing}
          docsApi={docsApi}
          // The server takes documents only for a project it has: what is waiting is saved first.
          ensureSaved={async () => { await session.flushNow(); }}
          onRequestStorage={() => { setEditing(null); openTicket(MORE_STORAGE_TICKET); }}
          onClose={() => setEditing(null)}
          onSave={(name, instructions) => {
            if (editing === "new") {
              const id = newId("proj");
              const opts = { id, now: nowIso(), name, instructions };
              setState((s) => createProject(s, opts));
              setSelProject(id);
              // A new project stays open once saved, so its documents can be added straight away.
              setEditing(createProject(EMPTY_STATE, opts).projects[0] || null);
              return;
            }
            setState((s) => updateProject(s, editing.id, { name, instructions }));
            setEditing(null);
          }}
          onDelete={editing === "new" ? undefined : () => {
            if (!window.confirm(`Delete the project "${editing.name}"? Its chats stay, under Chats.`)) return;
            setState((s) => deleteProject(s, editing.id));
            setEditing(null);
          }}
          onUnpin={editing === "new" ? undefined : (p) => {
            setState((s) => unpinThing(s, editing.id, p.kind, p.id));
            setEditing((e) => (e && e !== "new" ? { ...e, pinned: e.pinned.filter((x) => !(x.kind === p.kind && x.id === p.id)) } : e));
          }}
        />
      )}

      {playbookOpen && (
        <RoleKnowledgeModal role={playbookOpen} roleName={knowledgeRoleName(playbookOpen)} initialTab="playbook" onClose={() => setPlaybookOpen(null)} />
      )}
    </div>
  );
}

export default AskArgusPage;
