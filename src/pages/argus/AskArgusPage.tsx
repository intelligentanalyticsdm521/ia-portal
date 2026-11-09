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
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertTriangle, Archive, ArchiveRestore, ChevronDown, ChevronLeft, ChevronRight, ExternalLink, Folder, FolderPlus, MessageSquare, Pencil, Pin,
  Plus, Send, ThumbsDown, ThumbsUp, Trash2, X,
} from "lucide-react";
import { AI_PROJECTS_AND_CHAT, chatViewFrom, chatViewRoute } from "../../lib/agentNav";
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
import { OliverPageWrapper } from "../../components/OliverPageWrapper";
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
import { HelpAnswerParts } from "../../components/argus/HelpAnswerParts";
// 31 Oct 2026: a chat's tour is a Help topic's Tour, run by the header's runner (walkthroughLaunchBus).
import { launchHelpTopic } from "../../components/walkthroughs/walkthroughLaunchBus";
import { topicForTourId } from "../../help/topics";
import { ARGUS_INK, ARGUS_SOFT, TONE, productColor } from "../../config/productTheme";
import { useArgusDoApi, useArgusDoEnabled } from "../../hooks/useArgusDo";
import { ArgusDoChat } from "../../components/argus/do/ArgusDoChat";
import { DO_SUBTITLE } from "../../lib/argusDo";
import { useAskArgusChats } from "../../hooks/useAskArgusChats";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { importSharedConversation } from "../../lib/argusDoChats";
import {
  ARGUS_AI_BUBBLE_LINE, ARGUS_AI_BUBBLE_LINE_DO, ARGUS_AI_INTRO, BACK_TO_CHATS, EMPTY_STATE, MORE_STORAGE_TICKET, NO_ANSWER_WORDS, PRUNED_WORDS, RESEARCH_PATH, STARTED_IN_ASK_ARGUS,
  PLAYBOOK_NOT_NOW_WORDS, PLAYBOOK_OPEN_LABEL, isPlaybookAction, playbookUpdatedWords,
  actionCall, actionDoneWords, activeProjects, answerProjectOffer, archiveProject, archivedProjects, argusIsOff, offersProject, quickStartsFor, addMessage, chatListLine, chatsIn, contextFromState, contextLine, contextQuestion, createProject,
  deleteChat, deleteProject, isDoChat, moveChat, newChat, newId, normalizeAnswer, pinThing, ratingPath, renameChat, researchBody,
  researchFailure, routeLocally, setDoConversation, startedInAskArgus, touchChat, unpinThing, updateMessage, updateProject,
  type AskArgusState, type Chat, type ChatMessage, type Draft, type PinnedThing, type Project, type StorageLike,
} from "../../lib/askArgus";
import { USAGE_PLAN_ROUTE, USAGE_PLAN_TITLE, daysThisMonth, shareWords, usageByAgent, usageFullWords, usedWords, type CreditBalance, type UsageByAction } from "../../lib/usagePlan";


/** This browser's storage, or none (a private window may refuse it). */
function browserStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

const nowIso = () => new Date().toISOString();

function Meter() {
  const credits = useCredits();
  const [balance, setBalance] = useState<CreditBalance | null>(null);
  const [usage, setUsage] = useState<UsageByAction[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!credits.ready) return;
    credits.balance().then(setBalance).catch(() => setFailed(true));
    credits.usage(daysThisMonth()).then(setUsage).catch(() => setUsage(null));
  }, [credits]);
  const summary = useMemo(() => usageByAgent(usage), [usage]);
  // Customers never see credits (scope 21 Oct 2026): a percentage, and each agent's share of the pool.
  const out = usageFullWords(balance);
  const pool = balance && Number.isFinite(balance.remaining) ? (balance.used_month ?? summary.total) + balance.remaining : null;
  return (
    <div className="mb-3 rounded-lg bg-white px-3 py-2 text-xs ring-1 ring-slate-200" data-chat-meter>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-semibold text-slate-900">{failed ? "We couldn't read your usage just now." : `AI and agent usage: ${usedWords(balance)}`}</span>
        {summary.agents.length > 0 && (
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="inline-flex items-center gap-1 text-slate-700 underline">
            {open ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}This month by agent and role
          </button>
        )}
        <Link to={USAGE_PLAN_ROUTE} className="font-semibold text-slate-700 underline">{USAGE_PLAN_TITLE}</Link>
      </div>
      {out && <p className={`mt-1 ${TONE.warn.strong}`} role="status">{out}</p>}
      {open && (
        <ul className="mt-2 grid gap-1 sm:grid-cols-2" data-chat-meter-agents>
          {summary.agents.map((a) => (
            <li key={a.agent}>
              <span className="font-semibold text-slate-800">{a.name}: {shareWords(a.credits, pool) || "a little"}</span>
              <span className="block text-slate-500">{a.roles.map((r) => `${r.name} ${shareWords(r.credits, pool) || ""}`.trim()).join(" · ")}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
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
          <textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} data-tour="argus-project-instructions" rows={4} placeholder="Keep it friendly. Mention the 10% off until April 30." className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs" />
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
        <div className="max-w-[80%] whitespace-pre-line rounded-lg bg-slate-900 px-3 py-2 text-[13px] text-white">{m.text}</div>
      </div>
    );
  }
  const toneBox = m.tone === "warn" ? `${TONE.warn.box} ring-1 ${TONE.warn.ring}` : m.tone === "bad" ? `${TONE.bad.box} ring-1 ${TONE.bad.ring}` : "bg-white text-slate-800 ring-1 ring-slate-200";
  const a = m.action;
  return (
    <div className="flex justify-start" data-chat-answer>
      <div className={`max-w-[85%] rounded-lg px-3 py-2 text-[13px] leading-snug ${toneBox}`} role={m.tone ? (m.tone === "bad" ? "alert" : "status") : undefined}>
        {m.tone && <AlertTriangle className="mb-1 inline h-3.5 w-3.5" />} {!(m.draft && m.draft.text === m.text) && <AnswerText text={m.text} />}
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
        {m.sources && m.sources.length > 0 && (
          <div className="mt-2 border-t border-slate-100 pt-1.5" data-chat-sources>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Sources</div>
            <ol className="mt-0.5 list-decimal space-y-0.5 pl-4 text-xs">
              {m.sources.map((s, i) => (
                <li key={`${s.title}-${i}`}>
                  {s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline">{s.title}<ExternalLink className="ml-0.5 inline h-3 w-3" /></a>
                    : s.route ? <Link to={s.route} className="underline">{s.title}</Link>
                      : <span>{s.title}</span>}
                  <span className="text-slate-500"> · {s.kind === "web" ? "the web" : "your data"}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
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
        {(m.by || (onRate && ratingPath(m.callId))) && (
          <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-slate-500">
            <span>{m.by || ""}</span>
            {onRate && ratingPath(m.callId) && (
              <span className="inline-flex items-center gap-1" data-chat-rating={m.rating || "none"}>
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
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** AI Projects and Chat -> Projects: every project, with Open, Edit, Archive (Restore) and Delete. */
function ProjectsView({ state, onNew, onOpen, onEdit, onArchive, onDelete }: {
  state: AskArgusState;
  onNew: () => void;
  onOpen: (p: Project) => void;
  onEdit: (p: Project) => void;
  onArchive: (p: Project, archived: boolean) => void;
  onDelete: (p: Project) => void;
}) {
  const active = activeProjects(state);
  const archived = archivedProjects(state);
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
    </section>
  );
}

/** The mockup's lime: the open row in the list and the "Started in Ask ARGUS" chip (config/productTheme.ts). */
const LIME_SOFT = ARGUS_SOFT;
const LIME_INK = ARGUS_INK;

/** "Started in Ask ARGUS" on an open chat that began in the bubble. */
function StartedChip() {
  return (
    <span className="inline-flex self-start rounded-full px-2.5 py-0.5 text-[11px] font-bold" style={{ background: LIME_SOFT, color: LIME_INK }} data-chat-started-chip>
      {STARTED_IN_ASK_ARGUS}
    </span>
  );
}

/**
 * An ARGUS does it chat (or the empty new chat while ARGUS does it is on): its
 * own conversation, the same one the bubble draws when the chat is open there.
 */
function DoSection({ businessId, api, free, chatId, conversationId, head, onAsked, onConversation }: {
  businessId: string | null;
  api: ReturnType<typeof useArgusDoApi>;
  free: ReturnType<typeof useFreeAnswers>;
  chatId: string;
  conversationId: string | null;
  head: React.ReactNode;
  onAsked: (text: string) => void;
  onConversation: (id: string) => void;
}) {
  return (
    <section className="flex min-h-[520px] flex-col overflow-hidden rounded-xl bg-white ring-1 ring-slate-200" aria-label="Chat" data-argus-do-page>
      {head}
      <ArgusDoChat variant="page" businessId={businessId} chat={{ id: chatId, conversationId, onConversation }} onAsked={onAsked} api={api} free={free} />
    </section>
  );
}

export function AskArgusPage() {
  const location = useLocation();
  const [params] = useSearchParams();
  const view = chatViewFrom(params.get("view"));
  // ARGUS's switch-on, from the plan answer (as the agent pages read it): while
  // it is off, the data suggestions hide (the tour and "I'm stuck" stay).
  const { payload } = useProductAccess(location.pathname);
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
  // A phone shows the list or the open chat, never both (list first).
  const { isPhone } = useBreakpoint();
  const [phonePane, setPhonePane] = useState<"list" | "chat">("list");
  const setActiveId = useCallback((id: string | null) => { session.setCurrent(id); if (id) setPhonePane("chat"); }, [session]);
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
  const [openProjects, setOpenProjects] = useState<Record<string, boolean>>({});
  const scroller = useRef<HTMLDivElement>(null);
  const handledEntry = useRef<string | null>(null);
  // ARGUS does it: only a yes from the server shows the shared conversation; null (asking) and no keep today's chat.
  const doApi = useArgusDoApi();
  const doOn = useArgusDoEnabled(businessId) === true;

  // The old shared ARGUS does it conversation becomes one chat in the list, once (lib/argusDoChats.ts).
  useEffect(() => {
    if (!doOn || doApi.ready === false) return;
    void importSharedConversation({ businessId, api: doApi, session, storage });
  }, [doOn, doApi, businessId, session, storage]);

  // New chat (the menu row, each time it is opened): an empty chat; it is made when the first question is sent.
  // Chats (an old ARGUS AI link too): the chat you were last in, else the newest.
  const newArrival = useRef<string | null>(null);
  useEffect(() => {
    if (!loaded || newArrival.current === location.key) return;
    newArrival.current = location.key;
    if (view === "new") {
      session.newDraft();
      setPhonePane("chat");
      setTicketOpen(false);
      return;
    }
    if (view !== "projects" && !session.get().currentId) {
      const newest = [...session.get().state.chats].sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1))[0];
      if (newest) session.setCurrent(newest.id);
    }
  }, [loaded, view, location.key, session]);

  const chat: Chat | null = state.chats.find((c) => c.id === activeId) || null;
  const project: Project | null = chat?.project_id ? state.projects.find((p) => p.id === chat.project_id) || null : null;

  // A new chat takes the session's draft id (the empty chat on screen, here and in the bubble).
  const startChat = useCallback((opts: { context?: Chat["context"]; projectId?: string | null } = {}) => {
    const id = session.claimDraft((s, nid) => newChat(s, { id: nid, now: nowIso(), context: opts.context || null, projectId: opts.projectId ?? null, ...(doOn && !opts.context ? { doer: true } : {}) }));
    setPhonePane("chat");
    setTicketOpen(false);
    return id;
  }, [session, doOn]);

  // ARGUS does it: the open chat (or the empty new one, by the draft id) and its own conversation.
  const doChatId = chat?.id || snap.draftId;
  const onConversation = useCallback((cid: string) => session.update((s) => setDoConversation(s, doChatId, cid)), [session, doChatId]);
  const onDoAsked = (text: string) => {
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
      if (!inCard && out.links.length) say(chatId, { text: "Here it is.", links: out.links });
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
    const route = routeLocally(text, !!pending, localDeps);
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
        const a = await answerData(route.intent, text, sources, HELP_INDEX, route.flowName);
        say(chatId, { text: a.text, pages: a.pages, suggestions: a.suggestions, note: a.note, tone: a.tone });
      } finally {
        setBusy(false);
      }
      return;
    }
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
    const t = window.prompt("Name this chat", chat.title);
    if (t) setState((s) => renameChat(s, chat.id, t));
  };

  const removeChat = () => {
    if (!chat || !window.confirm(`Delete "${chat.title}"? It is gone for good, on every device.`)) return;
    setState((s) => deleteChat(s, chat.id));
    session.setCurrent(chatsIn(state, null).concat(state.chats).find((c) => c.id !== chat.id)?.id || null);
  };

  const pendingInChat = !!chat?.messages.some((m) => m.action?.state === "asking");
  const accent = productColor("argus");

  // A row: the title, and where it started and when ("Started in Ask ARGUS · just now"); the open one in lime.
  const chatButton = (c: Chat) => (
    <li key={c.id}>
      <button
        type="button"
        onClick={() => { setActiveId(c.id); setTicketOpen(false); if (view !== "chats") navigate(chatViewRoute("chats")); }}
        aria-current={c.id === activeId ? "true" : undefined}
        className={`block min-h-[44px] w-full rounded px-2 py-1.5 text-left md:min-h-0 ${c.id === activeId ? "" : "hover:bg-slate-100"}`}
        style={c.id === activeId ? { background: LIME_SOFT } : undefined}
        data-chat-row={c.id}
        data-chat-started={startedInAskArgus(c) ? "ask-argus" : "page"}
      >
        <span className="block truncate text-xs font-semibold text-slate-900">{c.title}</span>
        <span className="block truncate text-[10px] text-slate-500" data-chat-line>{chatListLine(c)}</span>
      </button>
    </li>
  );

  // The open chat's head: the chip when it began in the bubble, its title, what it is about, Project, Rename, Delete.
  const chatHead = (c: Chat | null) => (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2" data-chat-head>
      <div className="flex min-w-0 flex-col gap-1">
        {c && startedInAskArgus(c) && <StartedChip />}
        <h2 className="truncate text-sm font-bold text-slate-900">{c ? c.title : "New chat"}</h2>
        {!c && doOn && <p className="text-[11px] text-slate-600">{DO_SUBTITLE}</p>}
        {c?.context && (
          <p className="text-[11px] text-slate-600" data-chat-context={c.context.kind}>
            {contextLine(c.context)}
            {c.context.route && <> · <Link to={c.context.route} className="underline">Open it</Link></>}
            {project && (
              <> · <button type="button" onClick={() => pin({ kind: c.context!.kind, id: c.context!.id, title: c.context!.title, route: c.context!.route || null })} className="underline">Pin to {project.name}</button></>
            )}
          </p>
        )}
      </div>
      {c && (
        <div className="flex items-center gap-2 text-xs">
          <label className="flex items-center gap-1 text-slate-700">
            <span>Project</span>
            <select value={c.project_id || ""} onChange={(e) => setState((s) => moveChat(s, c.id, e.target.value || null))} className="rounded border border-slate-300 px-1.5 py-0.5 text-xs" aria-label="Project">
              <option value="">None</option>
              {state.projects.filter((p) => !p.archived_at || p.id === c.project_id).map((p) => <option key={p.id} value={p.id}>{p.name}{p.archived_at ? " (archived)" : ""}</option>)}
            </select>
          </label>
          <button type="button" onClick={rename} aria-label="Rename this chat" title="Rename" className="rounded p-1 text-slate-500 hover:bg-slate-100"><Pencil className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={removeChat} aria-label="Delete this chat" title="Delete" className="rounded p-1 text-slate-500 hover:bg-slate-100"><Trash2 className="h-3.5 w-3.5" /></button>
        </div>
      )}
    </div>
  );

  // Phone: Back to chats, top left, above the open chat.
  const backToChats = isPhone ? (
    <button type="button" onClick={() => setPhonePane("list")} className="mb-2 inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-slate-700" data-back-to-chats>
      <ChevronLeft className="h-4 w-4" aria-hidden />{BACK_TO_CHATS}
    </button>
  ) : null;
  const showList = !isPhone || (phonePane === "list" && view !== "projects");
  const showMain = !isPhone || phonePane === "chat" || view === "projects";

  const loose = chatsIn(state, null);

  return (
    <OliverPageWrapper title={AI_PROJECTS_AND_CHAT} loading={!loaded} error={null}>
      {/* The page is the menu's section, AI Projects and Chat (Brandon, 31 Oct 2026: "Lets do like AI Projects & Chat"); its assistant is ARGUS AI. */}
      <header className="mb-3 border-l-4 pl-3" style={{ borderColor: accent }}>
        <h1 className="text-xl font-bold text-slate-900">{AI_PROJECTS_AND_CHAT}</h1>
        <p className="mt-0.5 text-sm text-slate-600">{ARGUS_AI_INTRO}</p>
        <p className="mt-0.5 text-sm text-slate-600" data-research-bubble-line>{doOn ? ARGUS_AI_BUBBLE_LINE_DO : ARGUS_AI_BUBBLE_LINE}</p>
      </header>

      <Meter />
      {loadNotice && <p className={`mb-2 rounded px-3 py-1.5 text-xs ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} role="status" data-chats-load-notice>{loadNotice}</p>}
      {notSaved && <p className={`mb-2 rounded px-3 py-1.5 text-xs ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} role="status" data-chats-not-saved>{notSaved}</p>}
      {prunedLine && (
        <p className="mb-2 flex items-start justify-between gap-2 rounded bg-white px-3 py-1.5 text-xs text-slate-700 ring-1 ring-slate-200" role="status" data-chats-pruned>
          <span>{prunedLine}</span>
          <button type="button" onClick={() => setPrunedClosed(true)} aria-label="Close" className="text-slate-500"><X className="h-3.5 w-3.5" /></button>
        </p>
      )}

      <div className="grid gap-3 md:grid-cols-[240px_minmax(0,1fr)]" data-chats-layout={isPhone ? `phone-${view === "projects" ? "projects" : phonePane}` : "side-by-side"}>
        {showList && (
        <aside className="space-y-3 rounded-xl bg-white p-3 ring-1 ring-slate-200" aria-label="Your chats">
          <button type="button" onClick={() => { if (view === "new") { session.newDraft(); setPhonePane("chat"); setTicketOpen(false); } else navigate(chatViewRoute("new")); }} className="inline-flex w-full items-center justify-center gap-1 rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white" data-new-chat data-tour="argus-new-chat">
            <Plus className="h-3.5 w-3.5" />New chat
          </button>

          <div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Projects</span>
              <button type="button" onClick={() => setEditing("new")} className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-700 underline" data-new-project data-tour="argus-new-project">
                <FolderPlus className="h-3 w-3" />New project
              </button>
            </div>
            {activeProjects(state).length === 0 && <p className="mt-1 text-[11px] text-slate-500">None yet. Make one for chats that belong together.</p>}
            <ul className="mt-1 space-y-1">
              {activeProjects(state).map((p) => {
                const isOpen = openProjects[p.id] !== false;
                const inside = chatsIn(state, p.id);
                return (
                  <li key={p.id} data-project={p.id}>
                    <div className="flex items-center justify-between gap-1">
                      <button type="button" onClick={() => setOpenProjects((o) => ({ ...o, [p.id]: !isOpen }))} aria-expanded={isOpen} className="flex min-w-0 items-center gap-1 text-xs font-semibold text-slate-800">
                        {isOpen ? <ChevronDown className="h-3 w-3 flex-shrink-0" /> : <ChevronRight className="h-3 w-3 flex-shrink-0" />}
                        <Folder className="h-3 w-3 flex-shrink-0" /><span className="truncate">{p.name}</span>
                      </button>
                      <span className="flex flex-shrink-0 items-center gap-1">
                        <button type="button" onClick={() => { startChat({ projectId: p.id }); if (view === "projects") navigate(chatViewRoute("chats")); }} aria-label={`New chat in ${p.name}`} title="New chat here" className="rounded p-0.5 text-slate-500 hover:bg-slate-100"><Plus className="h-3 w-3" /></button>
                        <button type="button" onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`} title="Edit" className="rounded p-0.5 text-slate-500 hover:bg-slate-100"><Pencil className="h-3 w-3" /></button>
                      </span>
                    </div>
                    {isOpen && (
                      <ul className="ml-4 mt-0.5 space-y-0.5">
                        {inside.length === 0 && <li className="text-[11px] text-slate-500">No chats yet.</li>}
                        {inside.map(chatButton)}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          <div data-tour="argus-chats">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Chats</span>
            {loose.length === 0 && <p className="mt-1 text-[11px] text-slate-500">No chats yet.</p>}
            <ul className="mt-1 space-y-0.5">{loose.map(chatButton)}</ul>
          </div>
        </aside>
        )}

        {showMain && <div className="min-w-0">
        {view !== "projects" && backToChats}
        {view === "projects" ? (
          <ProjectsView
            state={state}
            onNew={() => setEditing("new")}
            onEdit={(p) => setEditing(p)}
            onOpen={(p) => {
              // Its newest chat, or a new one in it.
              const first = chatsIn(state, p.id)[0];
              if (first) setActiveId(first.id); else startChat({ projectId: p.id });
              setPhonePane("chat");
              setOpenProjects((o) => ({ ...o, [p.id]: true }));
              navigate(chatViewRoute("chats"));
            }}
            onArchive={(p, archived) => setState((s) => archiveProject(s, p.id, archived))}
            onDelete={(p) => {
              if (!window.confirm(`Delete the project "${p.name}"? Its chats stay, under Chats.`)) return;
              setState((s) => deleteProject(s, p.id));
            }}
          />
        ) : doOn && (!chat || isDoChat(chat)) ? (
          <DoSection
            businessId={businessId} api={doApi} free={free}
            chatId={doChatId} conversationId={chat?.do_conversation_id ?? null}
            head={chatHead(chat)} onAsked={onDoAsked} onConversation={onConversation}
          />
        ) : (
        <section className="flex min-h-[520px] flex-col rounded-xl bg-white ring-1 ring-slate-200" aria-label="Chat">
          {chat && chatHead(chat)}
          {project?.instructions && (
            <p className="border-b border-slate-100 bg-slate-50 px-4 py-1.5 text-[11px] text-slate-600">{project.name}&rsquo;s instructions go with every question: {project.instructions}</p>
          )}

          <div ref={scroller} className="flex-1 space-y-2 overflow-y-auto bg-slate-50 px-4 py-3">
            {(!chat || chat.messages.length === 0) && (
              <div className="py-6 text-center">
                <MessageSquare className="mx-auto h-6 w-6 text-slate-400" />
                <p className="mt-2 text-sm font-semibold text-slate-800">What can I do for you?</p>
                <p className="text-xs text-slate-600">Ask about your business, or have an agent do the work. Nothing is posted or sent until you say yes.</p>
                <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                  {quickStartsFor(argusOff).map((q) => (
                    <button key={q.label} type="button" onClick={() => void send(q.text)} className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100">{q.label}</button>
                  ))}
                </div>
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
            {busy && <p className="text-xs text-slate-500" role="status">ARGUS is working on it...</p>}
            {ticketOpen && (
              <TicketForm
                key={ticketPrefill ? "prefilled" : "plain"}
                prefill={ticketPrefill}
                onClose={() => setTicketOpen(false)}
                onSubmitted={(ref) => { if (chat) say(chat.id, { text: ref ? `Your ticket #${ref} is in. We'll reply at your account email; keep that number if you follow up.` : "Your ticket is in. We'll reply at your account email." }); }}
              />
            )}
          </div>

          <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="flex items-end gap-2 border-t border-slate-200 p-3">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }}
              rows={2}
              placeholder={pendingInChat ? "Say yes to post it, or no" : "Ask ARGUS AI anything about your business"}
              className="flex-1 resize-none rounded-md border border-slate-300 px-3 py-2 text-sm"
              aria-label="Message ARGUS"
              data-tour="argus-message"
            />
            <button type="submit" data-tour="argus-send" disabled={busy || !input.trim()} className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40">
              <Send className="h-3.5 w-3.5" />Send
            </button>
          </form>
          {chat && offersProject(chat) && (
            <ProjectOffer
              onYes={() => {
                const id = newId("proj");
                setState((s) => answerProjectOffer(s, chat.id, true, { id, now: nowIso() }));
                setOpenProjects((o) => ({ ...o, [id]: true }));
              }}
              onNotNow={() => setState((s) => answerProjectOffer(s, chat.id, false, { id: "", now: nowIso() }))}
            />
          )}
        </section>
        )}
        </div>}
      </div>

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
              setOpenProjects((o) => ({ ...o, [id]: true }));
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
    </OliverPageWrapper>
  );
}

export default AskArgusPage;
