// AskArgusPage - ARGUS -> Ask ARGUS (catalog key argus_chat): the one chat for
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
// It replaced the floating chat panel (components/argus/ArgusChatbot.tsx is
// now only the button that opens this page) and its rule-based answers moved
// here as step 1. Chats and projects live on the server, per business
// (platform-api /me/argus/chats; lib/askArgus.ts firstLoad and
// createChatSaver): loaded first, every change saved about a second later,
// this browser's copy kept only for when the server can't be reached.
//
// Phase C round 2: every question carries the chat's last turns; a work
// answer shows the role's draft with the product's door as its one button and
// the link to where the product keeps it (components/argus/AskArgusDraft.tsx);
// a save that would pass the document's cap drops the oldest chats in no
// project and says so once; a chat that keeps coming back is offered as a
// project once.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  AlertTriangle, ChevronDown, ChevronRight, ExternalLink, Folder, FolderPlus, MessageSquare, MousePointerClick, Pencil, Pin, Play,
  Plus, Send, Trash2, X,
} from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useArgusChatsApi } from "../../hooks/useTeam";
import { useProductAccess } from "../../hooks/useProductAccess";
import { featuresOf } from "../../lib/entitlements";
import { AGENT_FEATURE_KEY, WAITING_PATHS, isWaitingItem } from "../../lib/team";
import { useCredits } from "../../hooks/useCredits";
import { useEffectiveTenantId } from "../../lib/tenantContext";
import { OliverPageWrapper } from "../../components/OliverPageWrapper";
import { TicketForm } from "../../components/argus/TicketForm";
import { DraftAnswer, ProjectOffer } from "../../components/argus/AskArgusDraft";
import { matchIntent } from "../../components/argus/argusIntents";
import { searchJourneySteps, ALL_JOURNEYS } from "../../journeys";
// 21 Oct 2026 (Brandon: "I don't want it to call Claude or ChatGPT because that costs us money"):
// "how do I / where is" from our own help index, the business's own setup from its own data.
import HELP_INDEX_JSON from "../../help/helpIndex.json";
import type { HelpIndex } from "../../lib/helpAnswer";
import { answerData, type DataSources } from "../../lib/askArgusData";
import { useFlowsApi } from "../../hooks/useFlows";
import { CHAT_WF } from "../../lib/chatWorkflows";
import { launchJourneyStep } from "../../components/walkthroughs/walkthroughLaunchBus";
import { ALL_TOURS, GuidedTour, type TourDef } from "../../components/GuidedTour";
import { TONE, productColor } from "../../config/productTheme";
import {
  ASK_ARGUS_INTRO, ASK_ARGUS_TITLE, EMPTY_STATE, NO_ANSWER_WORDS, PRUNED_WORDS, RESEARCH_PATH,
  actionCall, actionDoneWords, answerProjectOffer, argusIsOff, offersProject, quickStartsFor, addMessage, chatCache, chatsIn, contextFromState, contextLine, contextQuestion, createChatSaver, createProject,
  deleteChat, deleteProject, firstLoad, moveChat, newChat, newId, normalizeAnswer, notSavedWords, pinThing, renameChat, researchBody,
  researchFailure, routeLocally, unpinThing, updateMessage, updateProject,
  type AskArgusState, type Chat, type ChatMessage, type ChatSaver, type LocalDeps, type PinnedThing, type Project, type StorageLike,
} from "../../lib/askArgus";
import { USAGE_PLAN_ROUTE, USAGE_PLAN_TITLE, daysThisMonth, shareWords, usageByAgent, usageFullWords, usedWords, type CreditBalance, type UsageByAction } from "../../lib/usagePlan";

const HELP_INDEX = HELP_INDEX_JSON as unknown as HelpIndex;
const LOCAL: LocalDeps = { matchIntent, searchSteps: searchJourneySteps };

/** The walkthroughs offered when no page matched: each product's tour from its first page, and every tutorial. */
const WALKTHROUGHS = ALL_JOURNEYS.filter((j) => j.steps.length > 0 && ["spark", "argus", "oliver", "arion", "stella"].includes(j.product))
  .map((j) => ({ stepId: j.steps[0].id, label: `${j.productLabel} tour` }));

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

function ProjectEditor({ project, onSave, onDelete, onUnpin, onClose }: {
  project: Project | null;
  onSave: (name: string, instructions: string) => void;
  onDelete?: () => void;
  onUnpin?: (p: PinnedThing) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(project?.name || "");
  const [instructions, setInstructions] = useState(project?.instructions || "");
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-xl bg-white p-5" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={project ? "Edit the project" : "New project"}>
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">{project ? "Edit the project" : "New project"}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-slate-500"><X className="h-4 w-4" /></button>
        </div>
        <p className="mt-1 text-xs text-slate-600">A folder for chats that belong together. Its instructions go with every question asked in it. Any chat can still reach every agent.</p>
        <label className="mt-3 block text-xs">
          <span className="font-semibold text-slate-800">Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Spring promotion" className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs" />
        </label>
        <label className="mt-3 block text-xs">
          <span className="font-semibold text-slate-800">Instructions</span>
          <textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} rows={4} placeholder="Keep it friendly. Mention the 10% off until April 30." className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs" />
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
        <div className="mt-4 flex items-center justify-between gap-2">
          {onDelete ? (
            <button type="button" onClick={onDelete} className={`inline-flex items-center gap-1 text-xs font-semibold ${TONE.bad.text}`}><Trash2 className="h-3 w-3" />Delete the project</button>
          ) : <span />}
          <button type="button" disabled={!name.trim()} onClick={() => onSave(name, instructions)} className="rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40">Save</button>
        </div>
        {onDelete && <p className="mt-2 text-[11px] text-slate-500">Deleting a project keeps its chats; they move to Chats.</p>}
      </div>
    </div>
  );
}

function Bubble({ m, project, onConfirm, onDecline, onPin, onTour, onTicket, onAsk }: {
  m: ChatMessage;
  onAsk?: (text: string) => void;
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
        {m.tone && <AlertTriangle className="mb-1 inline h-3.5 w-3.5" />} {!(m.draft && m.draft.text === m.text) && <span className="whitespace-pre-line">{m.text}</span>}
        {a && m.draft && <DraftAnswer draft={m.draft} action={a} waitsAt={(m.links || []).find((l) => /^Needs you/i.test(l.label)) ?? null} onConfirm={() => onConfirm(m)} onDecline={() => onDecline(m)} />}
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
                  <button type="button" onClick={() => onDecline(m)} className="rounded border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700">No</button>
                </div>
              </>
            )}
            {a.state === "sending" && <p>Working on it...</p>}
            {a.state === "done" && <p className={TONE.ok.text}>{a.result || `Done: ${a.words}`}</p>}
            {a.state === "declined" && <p className="text-slate-600">You said no, so nothing was posted or sent.</p>}
            {a.state === "failed" && <p className={TONE.bad.text}>{a.result || "That didn't go through. Nothing was posted or sent."}</p>}
          </div>
        )}
        {m.help && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button type="button" onClick={() => launchJourneyStep(m.help!.stepId, "explain")} className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white"><Play className="h-3 w-3" /> Show me</button>
            {m.help.hasDoIt && (
              <button type="button" onClick={() => launchJourneyStep(m.help!.stepId, "doIt")} className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"><MousePointerClick className="h-3 w-3" /> Walk me through it</button>
            )}
          </div>
        )}
        {m.alsoTry && m.alsoTry.length > 0 && (
          <div className="mt-2 border-t border-slate-100 pt-1.5 text-[11px]">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Or did you mean</div>
            {m.alsoTry.map((alt) => (
              <button key={alt.stepId} type="button" onClick={() => launchJourneyStep(alt.stepId, "explain")} className="block text-left text-slate-600 hover:underline">
                {alt.label} <span className="text-slate-400">· {alt.productLabel}</span>
              </button>
            ))}
          </div>
        )}
        {m.pages && m.pages.length > 0 && (
          <div className="mt-2 space-y-1.5" data-help-pages>
            {m.pages.map((pg) => (
              <div key={`${pg.id}-${pg.route}`} className="rounded-md border border-slate-200 bg-slate-50 p-2 text-xs" data-help-page={pg.id}>
                {pg.path && !m.text.includes(pg.path) && <div className="text-[11px] text-slate-600" data-help-path>{pg.path}</div>}
                {pg.needs && <div className={`mt-0.5 text-[11px] ${TONE.warn.text}`} data-help-needs>Not in your plan yet: it comes with {pg.needs}.</div>}
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <Link to={pg.route} className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white" data-help-open><ExternalLink className="h-3 w-3" /> {pg.name.startsWith("Open ") ? pg.name : `Open ${pg.name}`}</Link>
                  {pg.stepId && (
                    <button type="button" onClick={() => launchJourneyStep(pg.stepId!, "explain")} className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700" data-help-show-me><Play className="h-3 w-3" /> Show me</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        {m.suggestions && m.suggestions.length > 0 && onAsk && (
          <div className="mt-2 flex flex-wrap gap-1.5" data-help-suggestions>
            {m.suggestions.map((q) => (
              <button key={q} type="button" onClick={() => onAsk(q)} className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100">{q}</button>
            ))}
          </div>
        )}
        {m.walkthroughs && (
          <div className="mt-2 border-t border-slate-100 pt-1.5 text-[11px]" data-help-walkthroughs>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Walkthroughs</div>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {WALKTHROUGHS.map((w) => (
                <button key={w.stepId} type="button" onClick={() => launchJourneyStep(w.stepId, "explain")} className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-0.5 font-semibold text-slate-700"><Play className="h-3 w-3" />{w.label}</button>
              ))}
              <Link to="/app/settings/tutorials" className="inline-flex items-center gap-1 px-1 py-0.5 font-semibold underline">All tutorials</Link>
            </div>
          </div>
        )}
        {m.cta && <div className="mt-2"><Link to={m.cta.to} className="inline-flex items-center gap-1 text-xs font-semibold underline"><ExternalLink className="h-3 w-3" />{m.cta.label}</Link></div>}
        {m.tourId && <div className="mt-2"><button type="button" onClick={() => onTour(m.tourId!)} className="inline-flex items-center gap-1 text-xs font-semibold underline"><Play className="h-3 w-3" />Start the tour</button></div>}
        {m.ticket && <div className="mt-2"><button type="button" onClick={onTicket} className="text-xs font-semibold underline" data-help-ask-team>{m.walkthroughs ? "Ask the team" : "Open the ticket form"}</button></div>}
        {m.note && <p className="mt-1.5 text-[11px] text-slate-500" data-chat-note>{m.note}</p>}
        {m.by && (
          <div className="mt-1.5 text-[10px] text-slate-500">{m.by}</div>
        )}
      </div>
    </div>
  );
}

export function AskArgusPage() {
  const location = useLocation();
  // ARGUS's switch-on, from the plan answer (as the agent pages read it): while
  // it is off, the data suggestions hide (the tour and "I'm stuck" stay).
  const { payload } = useProductAccess(location.pathname);
  const argusOff = argusIsOff(payload?.agents?.argus || featuresOf(payload)?.[AGENT_FEATURE_KEY.argus] || null);
  const navigate = useNavigate();
  const spark = useSparkApi();
  const flowsApi = useFlowsApi();
  const usageApi = useCredits();
  const businessId = useEffectiveTenantId();
  const storage = useMemo(browserStorage, []);
  const chatStore = useArgusChatsApi(businessId);
  const [state, setState] = useState<AskArgusState>(EMPTY_STATE);
  const [loaded, setLoaded] = useState(false);
  // The server could not be read: the one-line notice above the chat.
  const [loadNotice, setLoadNotice] = useState<string | null>(null);
  // A save that has not reached the server: the not-saved line (lib/askArgus.ts notSavedWords).
  const [notSaved, setNotSaved] = useState<string | null>(null);
  // Older chats were dropped to make room under the document's cap: the one line, shown once.
  const [prunedLine, setPrunedLine] = useState<string | null>(null);
  const prunedShown = useRef(false);
  const saver = useRef<ChatSaver | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [ticketOpen, setTicketOpen] = useState(false);
  // The business's workflow names, so "what does <workflow> do" is read as that workflow (one read per visit).
  const [flowNames, setFlowNames] = useState<string[]>([]);
  useEffect(() => {
    if (!flowsApi.ready) return;
    let gone = false;
    flowsApi.list().then((rows) => { if (!gone) setFlowNames(rows.map((r) => r.name)); }).catch(() => { /* a name the chat doesn't know is asked as "which one?" */ });
    return () => { gone = true; };
  }, [flowsApi]);
  const features = useMemo(() => featuresOf(payload), [payload]);
  const localDeps = useMemo<LocalDeps>(() => ({ ...LOCAL, help: { index: HELP_INDEX, features, flowNames } }), [features, flowNames]);
  const [tour, setTour] = useState<TourDef | null>(null);
  const [editing, setEditing] = useState<Project | "new" | null>(null);
  const [openProjects, setOpenProjects] = useState<Record<string, boolean>>({});
  const scroller = useRef<HTMLDivElement>(null);
  const handledEntry = useRef<string | null>(null);

  // This business's chats, from the server first (another business: its own).
  // Its first visit imports this browser's chats once; a server that can't be
  // read shows this browser's copy with a notice.
  useEffect(() => {
    if (!businessId || !chatStore.ready) {
      // No business picked yet: an empty chat that nothing can save.
      setLoaded(true);
      return;
    }
    let gone = false;
    setLoaded(false);
    const cache = chatCache(storage, businessId);
    const sayPruned = () => {
      if (prunedShown.current) return;
      prunedShown.current = true;
      setPrunedLine(PRUNED_WORDS);
    };
    void firstLoad(chatStore, cache).then((r) => {
      if (gone) return;
      saver.current = createChatSaver({
        api: chatStore, cache, version: r.version, initial: r.saveNow ? null : r.state,
        onReport: (rep) => {
          if (gone) return;
          if (rep.merged) setState(rep.merged);
          if (rep.pruned) sayPruned();
          setNotSaved(rep.ok ? null : notSavedWords(rep.localKept, rep.sentence));
        },
      });
      setState(r.state);
      setActiveId(r.state.chats[0]?.id || null);
      setLoadNotice(r.notice);
      setNotSaved(r.notSaved ? notSavedWords(true, r.notSaved.sentence) : null);
      if (r.pruned) sayPruned();
      setLoaded(true);
      if (r.saveNow) saver.current.change(r.state);
    });
    return () => {
      gone = true;
      void saver.current?.flushNow();
      saver.current = null;
    };
  }, [businessId, storage, chatStore]);

  // Every change (a new chat, a message, a rename, a move, a pin, a project) is
  // saved to the server about a second after the last one.
  useEffect(() => {
    if (loaded) saver.current?.change(state);
  }, [state, loaded]);

  const chat: Chat | null = state.chats.find((c) => c.id === activeId) || null;
  const project: Project | null = chat?.project_id ? state.projects.find((p) => p.id === chat.project_id) || null : null;

  const startChat = useCallback((opts: { context?: Chat["context"]; projectId?: string | null } = {}) => {
    const id = newId("chat");
    setState((s) => newChat(s, { id, now: nowIso(), context: opts.context || null, projectId: opts.projectId ?? null }));
    setActiveId(id);
    setTicketOpen(false);
    return id;
  }, []);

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

  const confirm = async (chatId: string, m: ChatMessage, question: string | null, projectId: string | null) => {
    if (!m.action || m.action.state !== "asking") return;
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
      setTicketOpen(true);
      return;
    }
    if (route.kind === "answer") { say(chatId, route.message); return; }
    if (route.kind === "data") {
      // The business's own setup, from its own data: GETs on our APIs, never Research, never a model.
      setBusy(true);
      try {
        const sources: DataSources = {
          lumenGet: (path) => spark.get(path),
          flows: flowsApi.ready ? { list: flowsApi.list, get: flowsApi.get, catalog: flowsApi.catalog, approvals: flowsApi.approvals, held: (id) => flowsApi.runs(id, { status: "held" }) } : null,
          // Needs you outside the flows: the chat's items and the SPARK agent's drafts (both on LUMEN).
          needsYou: async () => {
            const [chatItems, agentItems] = await Promise.all([
              spark.get<{ data?: unknown[] }>(CHAT_WF.needsYou).then((r) => (r?.data || []).length).catch(() => 0),
              spark.get<{ data?: { rows?: Parameters<typeof isWaitingItem>[0][] } }>(WAITING_PATHS.spark).then((r) => (r?.data?.rows || []).filter(isWaitingItem).length).catch(() => 0),
            ]);
            return chatItems + agentItems;
          },
          usage: usageApi.ready ? { balance: usageApi.balance } : null,
          features,
          products: (payload?.products as DataSources["products"]) || null,
          usagePlan: payload?.usage_plan || null,
        };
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
          text: answer.text, sources: answer.sources, links: answer.links, by: answer.by, credits: answer.credits, note: answer.note,
          action: answer.action ? { ...answer.action, state: answer.action.done ? "done" : "asking" } : undefined,
          draft: answer.draft && answer.action ? answer.draft : undefined,
        });
      }
    } catch (err) {
      const f = researchFailure(err);
      say(chatId, { text: f.words, tone: f.tone });
    } finally {
      setBusy(false);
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
    setActiveId(state.chats.find((c) => c.id !== chat.id)?.id || null);
  };

  const pendingInChat = !!chat?.messages.some((m) => m.action?.state === "asking");
  const accent = productColor("argus");

  const chatButton = (c: Chat) => (
    <li key={c.id}>
      <button
        type="button"
        onClick={() => { setActiveId(c.id); setTicketOpen(false); }}
        aria-current={c.id === activeId ? "true" : undefined}
        className={`w-full truncate rounded px-2 py-1 text-left text-xs ${c.id === activeId ? "bg-slate-900 font-semibold text-white" : "text-slate-700 hover:bg-slate-100"}`}
        data-chat-row={c.id}
      >
        {c.title}
      </button>
    </li>
  );

  const loose = chatsIn(state, null);

  return (
    <OliverPageWrapper title={ASK_ARGUS_TITLE} loading={!loaded} error={null}>
      <header className="mb-3 border-l-4 pl-3" style={{ borderColor: accent }}>
        <h1 className="text-xl font-bold text-slate-900">{ASK_ARGUS_TITLE}</h1>
        <p className="mt-0.5 text-sm text-slate-600">{ASK_ARGUS_INTRO}</p>
      </header>

      <Meter />
      {loadNotice && <p className={`mb-2 rounded px-3 py-1.5 text-xs ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} role="status" data-chats-load-notice>{loadNotice}</p>}
      {notSaved && <p className={`mb-2 rounded px-3 py-1.5 text-xs ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} role="status" data-chats-not-saved>{notSaved}</p>}
      {prunedLine && (
        <p className="mb-2 flex items-start justify-between gap-2 rounded bg-white px-3 py-1.5 text-xs text-slate-700 ring-1 ring-slate-200" role="status" data-chats-pruned>
          <span>{prunedLine}</span>
          <button type="button" onClick={() => setPrunedLine(null)} aria-label="Close" className="text-slate-500"><X className="h-3.5 w-3.5" /></button>
        </p>
      )}

      <div className="grid gap-3 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="space-y-3 rounded-xl bg-white p-3 ring-1 ring-slate-200" aria-label="Your chats">
          <button type="button" onClick={() => startChat()} className="inline-flex w-full items-center justify-center gap-1 rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white" data-new-chat>
            <Plus className="h-3.5 w-3.5" />New chat
          </button>

          <div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Projects</span>
              <button type="button" onClick={() => setEditing("new")} className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-700 underline" data-new-project>
                <FolderPlus className="h-3 w-3" />New project
              </button>
            </div>
            {state.projects.length === 0 && <p className="mt-1 text-[11px] text-slate-500">None yet. Make one for chats that belong together.</p>}
            <ul className="mt-1 space-y-1">
              {state.projects.map((p) => {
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
                        <button type="button" onClick={() => startChat({ projectId: p.id })} aria-label={`New chat in ${p.name}`} title="New chat here" className="rounded p-0.5 text-slate-500 hover:bg-slate-100"><Plus className="h-3 w-3" /></button>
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

          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Chats</span>
            {loose.length === 0 && <p className="mt-1 text-[11px] text-slate-500">No chats yet.</p>}
            <ul className="mt-1 space-y-0.5">{loose.map(chatButton)}</ul>
          </div>
        </aside>

        <section className="flex min-h-[520px] flex-col rounded-xl bg-white ring-1 ring-slate-200" aria-label="Chat">
          {chat && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2">
              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold text-slate-900">{chat.title}</h2>
                {chat.context && (
                  <p className="text-[11px] text-slate-600" data-chat-context={chat.context.kind}>
                    {contextLine(chat.context)}
                    {chat.context.route && <> · <Link to={chat.context.route} className="underline">Open it</Link></>}
                    {project && (
                      <> · <button type="button" onClick={() => pin({ kind: chat.context!.kind, id: chat.context!.id, title: chat.context!.title, route: chat.context!.route || null })} className="underline">Pin to {project.name}</button></>
                    )}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs">
                <label className="flex items-center gap-1 text-slate-700">
                  <span>Project</span>
                  <select value={chat.project_id || ""} onChange={(e) => setState((s) => moveChat(s, chat.id, e.target.value || null))} className="rounded border border-slate-300 px-1.5 py-0.5 text-xs" aria-label="Project">
                    <option value="">None</option>
                    {state.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </label>
                <button type="button" onClick={rename} aria-label="Rename this chat" title="Rename" className="rounded p-1 text-slate-500 hover:bg-slate-100"><Pencil className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={removeChat} aria-label="Delete this chat" title="Delete" className="rounded p-1 text-slate-500 hover:bg-slate-100"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          )}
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
                onTour={(id) => { const t = ALL_TOURS.find((x) => x.id === id); if (t) setTour(t); }}
                onTicket={() => setTicketOpen(true)}
                onAsk={(q) => void send(q)}
              />
            ))}
            {busy && <p className="text-xs text-slate-500" role="status">ARGUS is working on it...</p>}
            {ticketOpen && (
              <TicketForm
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
              placeholder={pendingInChat ? "Say yes to post it, or no" : "Ask ARGUS anything about your business"}
              className="flex-1 resize-none rounded-md border border-slate-300 px-3 py-2 text-sm"
              aria-label="Message ARGUS"
            />
            <button type="submit" disabled={busy || !input.trim()} className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40">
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
      </div>

      {editing && (
        <ProjectEditor
          project={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSave={(name, instructions) => {
            if (editing === "new") {
              const id = newId("proj");
              setState((s) => createProject(s, { id, now: nowIso(), name, instructions }));
              setOpenProjects((o) => ({ ...o, [id]: true }));
            } else {
              setState((s) => updateProject(s, editing.id, { name, instructions }));
            }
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

      {tour && <GuidedTour tour={tour} open onClose={() => setTour(null)} />}
    </OliverPageWrapper>
  );
}

export default AskArgusPage;
