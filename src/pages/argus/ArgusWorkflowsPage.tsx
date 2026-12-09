// ArgusWorkflowsPage — ARGUS → Workflows.
//
// Contract CONTRACT_ARGUS_CHAT_PLAYBOOKS_2026-10-07 §F.2. Replaces (and the
// replace means the old file is DELETED) ArgusWorkflowAutomationsPage.
//
// Every process that runs for the business in one list: what starts it,
// whether it runs on its own or waits for the owner, and what it did. Today the
// only kind is the website chat (trigger "Chat message"); the list is built
// from GET /argus/workflows so a new kind is a new row, not a new page.
//
//   All       — one row per workflow: mode (Automatic / Ask me first), on/off,
//               last ran, runs this month. "Open in the builder" opens the
//               chat's steps in the one flow builder (process-flow phase 3,
//               2026-10-15: the read-only tree, ChatWorkflowTree.tsx, is
//               DELETED); paths are switched on or off in SPARK → Lead
//               sources, where the chat is set up.
//   Needs you — held steps (Send it now / Don't send) and chat messages ARGUS
//               could not place (Reply now opens the lead's Conversation tab
//               right here; Save for when you edit the chat; Ignore). The tree
//               only learns from what the owner approves.
//   History   — what each step did, with the report link when there is one.
//   Automations — every per-feature knob across the products with a link to
//               each (lib/automationKnobs.ts; phase 3, scope 0.1 "ARGUS ->
//               Automations lists the per-feature knobs").
//   Set-up runs — the founder's onboarding observe view (moved unchanged).
//
// ARGUS → Agents (scope SCOPE_PLATFORM_AGENTS_2026-10-15 §2.5; contract ARGUS
// employees phase 1 §F.4) widened two tabs:
//   All       also one row per switched-on role (GET /me/team/jobs?enabled=1):
//             its name, when it runs, "Made by: ARION, Social Media", the same
//             mode control and On switch as the agent page (both write PUT
//             /me/team/jobs/:key — one row, no second copy), and Open.
//   Needs you also every waiting item from ARION, SPARK and OLIVER (each
//             product's own ?waiting=1, Promise.allSettled), with a chip per
//             agent. A source that failed says so in its own line.
// A business without SPARK reads "The website chat comes with SPARK." where the
// chat would be — it no longer hides the jobs or the other Needs-you sources.
//
// Data: one load on mount (workflows + needs-you + the switched-on jobs
// together); History and Set-up runs load on their first open. No
// polling (convention_data_fetching).
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { IDA_AGENTS_ROUTE } from "../../lib/idaSettings";
import { AlertTriangle, CheckCircle2, MessageSquare, PencilRuler, X } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useIsFounder } from "../../hooks/useIsFounder";
import { useTeamApi } from "../../hooks/useTeam";
import { useNeedsYou } from "../../hooks/useNeedsYou";
import { JobControls } from "../../components/argus/team/JobRow";
import { NeedsYouList } from "../../components/argus/team/NeedsYouList";
import { HandoffBatchCards } from "../../components/myBrand/HandoffBatchCards";
import {
  agentKeyOf, agentOfJobView, agentRoute, jobNameMap, madeByWords, roleName, teamLoadWords,
  type AgentKey, type JobView,
} from "../../lib/team";
import { OliverPageWrapper } from "../../components/OliverPageWrapper";
import { SparkLeadModal } from "../../components/spark/SparkLeadModal";
import { OnboardingObservePanel } from "../../components/argus/OnboardingObservePanel";
// Process-flow phase 1 (2026-10-14): every flow on the one engine, any tag.
// Phase 2: Start from a template on All; Needs you and History read every flow.
import { FlowsList } from "../../components/flows/FlowsList";
import { PlanWall } from "../../components/PlanWall";
import { FlowsHistory, FlowsNeedsYou } from "../../components/flows/FlowsActivity";
import { useConfirmAutomatic } from "../../components/ida/AutomaticWarning";
import { modeGoesAutomatic } from "../../lib/automaticWarning";
import { PageHeader } from "../../components/oliver/ui/PageHeader";
import { AUTOMATIONS_EYEBROW } from "../argus/automationsHeader";
// The one builder, for a chat workflow's steps (loaded when a row opens it).
const FlowBuilderModal = lazy(() => import("../../components/flows/FlowBuilderModal").then((m) => ({ default: m.FlowBuilderModal })));
import {
  ADD_TO_CHAT_LABEL, ADD_TO_CHAT_WORDS, CHAT_WF, LEAD_SOURCES_ROUTE, NO_SPARK_WORDS,
  enabledChangedWords, heldSentence, historyCursor, historyLine, intentLine,
  isPackageRefusal, loadFailedWords, mergeHistory, modeChangedWords, openResultWords, refusalSentences,
  relativeTime, workflowGate, workflowsTabFrom, workflowsTabMoved, workflowsProductFrom, WORKFLOW_PRODUCT_FILTERS,
  type ArgusWorkflowRow, type ChatWorkflowMode, type NeedsYouItem,
  type WorkflowHistoryRow, type WorkflowsTab as Tab,
} from "../../lib/chatWorkflows";

/** A refusal, in its own colour, right where it happened — never the green notice. */
function Refusal({ lines }: { lines: string[] | undefined }) {
  if (!lines || !lines.length) return null;
  return (
    <div className="mt-2 flex items-start gap-1.5 rounded bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-800 ring-1 ring-rose-200" role="alert">
      <AlertTriangle className="mt-0.5 h-3 w-3 flex-shrink-0" />
      <span>{lines.join(" ")}</span>
    </div>
  );
}

const itemKey = (i: NeedsYouItem) => (i.kind === "held" ? `held:${i.run_id}` : `unmatched:${i.unmatched_id}`);

export type WorkflowsShow = "all" | "agents" | "workflows";
/** ?show= on Workflows > All. PURE. */
export function workflowsShowFrom(v: string | null): WorkflowsShow {
  return v === "agents" || v === "workflows" ? v : "all";
}

export function ArgusWorkflowsPage() {
  const { get, post, put, ready } = useSparkApi();
  const team = useTeamApi();
  const needs = useNeedsYou(["arion", "spark", "oliver"]);
  const isFounder = useIsFounder();
  const [params, setParams] = useSearchParams();
  const tab = workflowsTabFrom(params.get("tab"), isFounder);
  // ?tag=stella / arion / oliver: that product's workflows (its Dashboard's
  // Workflows link, and its old Workflows address), in this one builder, walled
  // on the product's own key (WORKFLOW_PRODUCT_FILTERS gate).
  const productFilter = workflowsProductFrom(params.get("tag"));
  // ?tab=automations (an old link) opens ARGUS → Automations, its own page now.
  const navigate = useNavigate();
  const moved = workflowsTabMoved(params.get("tab"));
  useEffect(() => { if (moved) navigate(moved, { replace: true }); }, [moved, navigate]);
  const setTab = (t: Tab) => setParams(t === "all" ? {} : { tab: t }, { replace: true });
  // Needs you → the agent chip, kept in the URL (?from=arion; an old ?from=web still works).
  const picked: AgentKey | null = agentKeyOf(params.get("from"));
  const pick = (k: AgentKey | null) => setParams(k ? { tab: "needs-you", from: k } : { tab: "needs-you" }, { replace: true });

  // All: Everything, Agents (the roles) or Workflows, kept in the address (?show=agents). Agent output r3 (9 Dec 2026): the
  // agents sat below a long run of workflows; "Agents" is one press.
  const show = workflowsShowFrom(params.get("show"));
  const setShow = (v: WorkflowsShow) => setParams(v === "all" ? {} : { show: v }, { replace: true });

  // The switched-on roles (ARGUS → Agents), one row each on All.
  const [jobs, setJobs] = useState<JobView[]>([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState<string | null>(null);

  const [workflows, setWorkflows] = useState<ArgusWorkflowRow[]>([]);
  const [needsYou, setNeedsYou] = useState<NeedsYouItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [noSpark, setNoSpark] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  // notice = what a click did, said in green. Refusals never go here: they
  // sit on their own row in rose (rowError, rowWords) or in pageAlert.
  const [notice, setNotice] = useState<string | null>(null);
  const [pageAlert, setPageAlert] = useState<string | null>(null);
  const [rowError, setRowError] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const confirmAutomatic = useConfirmAutomatic();
  const [rowWords, setRowWords] = useState<Record<string, { ok: boolean; lines: string[] }>>({});

  // The chat workflow open in the builder (its id), or none.
  const [builderFor, setBuilderFor] = useState<string | null>(null);

  // History, loaded the first time its tab opens
  const [history, setHistory] = useState<WorkflowHistoryRow[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [historyMore, setHistoryMore] = useState(false);
  const historyAsked = useRef(false);
  const historyRows = useRef<WorkflowHistoryRow[]>([]);
  // The server's own cursor for "Show older", when it sends one.
  const historyNext = useRef<string | null>(null);

  // Reply now → the lead's own modal, on its Conversation tab, on this page
  const [replyLead, setReplyLead] = useState<number | null>(null);

  const loadNeedsYou = useCallback(async () => {
    const r = await get<{ data: NeedsYouItem[] }>(CHAT_WF.needsYou);
    setNeedsYou(r.data || []);
  }, [get]);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setLoadError(null);
      setNoSpark(false);
      try {
        const [wf, ny] = await Promise.all([
          get<{ data: ArgusWorkflowRow[]; meta?: { needs_you_total?: number } }>(CHAT_WF.workflows),
          get<{ data: NeedsYouItem[] }>(CHAT_WF.needsYou),
        ]);
        if (cancelled) return;
        setWorkflows(wf.data || []);
        setNeedsYou(ny.data || []);
      } catch (err) {
        if (cancelled) return;
        if (isPackageRefusal(err)) setNoSpark(true);
        else setLoadError(refusalSentences(err).join(" "));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [ready, get]);

  const loadJobs = useCallback(async () => {
    setJobsLoading(true);
    setJobsError(null);
    try {
      const r = await team.jobsOn();
      setJobs(r.jobs || []);
    } catch (err) {
      setJobsError(`We couldn't load your agents' roles. ${teamLoadWords(err)}`);
    } finally {
      setJobsLoading(false);
    }
  }, [team]);

  useEffect(() => {
    if (!team.ready) return;
    void loadJobs();
  }, [team.ready, loadJobs]);

  const replaceJob = (next: JobView) => setJobs((list) => list.map((j) => (j.job_key === next.job_key ? next : j)));

  const loadHistory = useCallback(async (older: boolean) => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const before = older ? historyCursor(historyRows.current, historyNext.current) : null;
      const r = await get<{ data: WorkflowHistoryRow[]; meta?: { next?: string | null } }>(CHAT_WF.history(before));
      const rows = r.data || [];
      historyNext.current = r.meta?.next ?? null;
      const merged = mergeHistory(older ? historyRows.current : [], rows);
      historyRows.current = merged.rows;
      setHistory(merged.rows);
      // A full page that added nothing new means there is nothing older to show.
      setHistoryMore(rows.length >= 50 && merged.added > 0);
    } catch (err) {
      setHistoryError(refusalSentences(err).join(" "));
      // The first load failed: opening the tab again (or Try again) asks again.
      if (!older) historyAsked.current = false;
    } finally {
      setHistoryLoading(false);
    }
  }, [get]);

  useEffect(() => {
    if (!ready || tab !== "history" || historyAsked.current) return;
    historyAsked.current = true;
    void loadHistory(false);
  }, [ready, tab, loadHistory]);

  async function setMode(w: ArgusWorkflowRow, mode: ChatWorkflowMode) {
    // Ask me first -> Automatic: IDA's warning first (Brandon, 16 Nov 2026; lib/automaticWarning.ts).
    if (modeGoesAutomatic(w.mode, mode) && !(await confirmAutomatic({ what: w.name, kind: "workflow", id: w.workflow_id, product: "argus" }))) return;
    setBusy(`mode:${w.workflow_id}`);
    setRowError((e) => ({ ...e, [w.workflow_id]: [] }));
    try {
      await put(CHAT_WF.workflow(w.workflow_id), { mode });
      setWorkflows((list) => list.map((x) => (x.workflow_id === w.workflow_id ? { ...x, mode } : x)));
      setNotice(modeChangedWords(w.name, mode));
    } catch (err) {
      setRowError((e) => ({ ...e, [w.workflow_id]: refusalSentences(err) }));
    } finally {
      setBusy(null);
    }
  }

  async function setEnabled(w: ArgusWorkflowRow, enabled: boolean) {
    setBusy(`on:${w.workflow_id}`);
    setRowError((e) => ({ ...e, [w.workflow_id]: [] }));
    try {
      await put(CHAT_WF.workflow(w.workflow_id), { enabled });
      setWorkflows((list) => list.map((x) => (x.workflow_id === w.workflow_id ? { ...x, enabled } : x)));
      setNotice(enabledChangedWords(w.name, enabled));
    } catch (err) {
      setRowError((e) => ({ ...e, [w.workflow_id]: refusalSentences(err) }));
    } finally {
      setBusy(null);
    }
  }

  /** One Needs-you button. On success the row leaves the list with its sentence shown in the notice. */
  async function decide(item: NeedsYouItem, path: string, done: string) {
    const key = itemKey(item);
    setBusy(key);
    setRowWords((w) => ({ ...w, [key]: { ok: true, lines: [] } }));
    try {
      const r = await post<{ ok?: boolean; words?: string; plain?: string }>(path, {});
      const words = r?.words || r?.plain || done;
      setNeedsYou((list) => list.filter((x) => itemKey(x) !== key));
      setNotice(words);
    } catch (err) {
      setRowWords((w) => ({ ...w, [key]: { ok: false, lines: refusalSentences(err) } }));
    } finally {
      setBusy(null);
    }
  }

  // The tab count is the sum: the chat's items, every agent's and the flows'.
  const [flowNeeds, setFlowNeeds] = useState(0);
  // AI hand-off batches: one card per batch still waiting, counted in the tab like everything else (19 Nov 2026).
  const [batchNeeds, setBatchNeeds] = useState(0);
  const needsCount = needsYou.length + needs.rows.length + flowNeeds + batchNeeds;
  const tabs: Array<{ key: Tab; label: string }> = [
    { key: "all", label: "All" },
    { key: "needs-you", label: `Needs you (${needsCount})` },
    { key: "history", label: "History" },
    ...(isFounder ? [{ key: "setup" as Tab, label: "Set-up runs" }] : []),
  ];

  return (
    <OliverPageWrapper
      title="Workflows"
      subtitle="What runs for your business, whether it runs on its own or waits for you, and what it did."
      loading={false}
      error={null}
    >
      {/* D-PBP-S6-AUTOMATIONS (29 Nov 2026): Workflows, Automations and Webhook connections had no title. */}
      <PageHeader
        title="Workflows"
        subtitle="What runs for your business, whether it runs on its own or waits for you, and what it did."
        eyebrow={AUTOMATIONS_EYEBROW}
        actions={<Link to="/app/services/argus_health" data-automations-insights-link className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[13px] font-semibold text-slate-700">See Insights</Link>}
      />
      <div className="mb-4 flex flex-wrap gap-2" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-lg border px-3.5 py-1.5 text-[13px] font-semibold ${tab === t.key
              ? "border-[#1A3A4A] bg-[#1A3A4A] text-white"
              : "border-slate-300 bg-white text-slate-700"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {notice && (
        <div className="mb-3 flex items-start gap-2 rounded-lg bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900 ring-1 ring-emerald-200" role="status">
          <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0" />
          <div className="flex-1">{notice}</div>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="text-emerald-700"><X className="h-3.5 w-3.5" /></button>
        </div>
      )}
      {pageAlert && (
        <div className="mb-3 flex items-start gap-2 rounded-lg bg-rose-50 px-4 py-2.5 text-xs text-rose-800 ring-1 ring-rose-200" role="alert">
          <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
          <div className="flex-1">{pageAlert}</div>
          <button type="button" onClick={() => setPageAlert(null)} aria-label="Dismiss" className="text-rose-700"><X className="h-3.5 w-3.5" /></button>
        </div>
      )}

      {tab === "setup" && isFounder && <OnboardingObservePanel />}

      {tab !== "setup" && loading && <div className="p-6 text-sm text-slate-500">Loading…</div>}
      {tab !== "setup" && !loading && noSpark && !(tab === "all" && productFilter) && (
        <div className="mb-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-700 ring-1 ring-slate-200">{NO_SPARK_WORDS}</div>
      )}
      {tab !== "setup" && !loading && loadError && (
        <div className="mb-3 rounded-lg bg-rose-50 p-4 text-sm text-rose-800 ring-1 ring-rose-200">
          {loadFailedWords([loadError])}
        </div>
      )}

      {tab === "all" && !productFilter && !loading && !noSpark && jobs.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="What to list" data-workflows-show>
          {([["all", "Everything"], ["agents", `Agents ${jobs.length}`], ["workflows", "Workflows"]] as Array<[WorkflowsShow, string]>).map(([k, label]) => (
            <button key={k} type="button" aria-pressed={show === k} onClick={() => setShow(k)} data-workflows-show-chip={k}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold ring-1 ${show === k ? "bg-slate-900 text-white ring-slate-900" : "bg-white text-slate-700 ring-slate-300"}`}>
              {label}
            </button>
          ))}
        </div>
      )}

      {tab === "all" && productFilter && (
        <div className="mb-2 flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 px-4 py-2.5 text-xs text-slate-700 ring-1 ring-slate-200" data-workflows-filter={productFilter}>
          <span className="flex-1">
            Showing {WORKFLOW_PRODUCT_FILTERS[productFilter].name}&apos;s workflows: steps that run on their own when something happens in {WORKFLOW_PRODUCT_FILTERS[productFilter].words}.
          </span>
          <button type="button" className="font-medium text-slate-900 underline" onClick={() => setParams({}, { replace: true })} data-workflows-show-all>
            Show every workflow
          </button>
        </div>
      )}
      {tab === "all" && (productFilter ? (
        <PlanWall serviceKey={WORKFLOW_PRODUCT_FILTERS[productFilter].gate}>
        <FlowsList key={productFilter} title={`${WORKFLOW_PRODUCT_FILTERS[productFilter].name} workflows`} tag={productFilter} newTags={[productFilter]}
          newLabel="New workflow" noun="workflow" eyebrow={`${WORKFLOW_PRODUCT_FILTERS[productFilter].name} · Workflow`} product={productFilter} templates
          namePlaceholder={WORKFLOW_PRODUCT_FILTERS[productFilter].placeholder}
          emptyWords={`No ${WORKFLOW_PRODUCT_FILTERS[productFilter].name} workflows yet. Start one with New workflow, or from a template. A workflow made elsewhere with a ${WORKFLOW_PRODUCT_FILTERS[productFilter].name} step shows here too.`} />
        </PlanWall>
      ) : show === "agents" ? null : (
        <FlowsList title="Workflows" noun="workflow" eyebrow="ARGUS · Workflow" product="argus" templates
          emptyWords="No workflows yet. Start one from a template; a workflow made in SPARK on the Journeys page shows here too." />
      ))}

      {!loading && tab === "all" && !productFilter && show !== "workflows" && (
        <div className="mb-3 space-y-3" data-workflows-agents>
          <p className="text-xs text-slate-600">
            Each agent&apos;s roles are below. <Link to={IDA_AGENTS_ROUTE} className="font-semibold text-slate-800 underline" data-workflows-agents-link>Open all agents</Link> (Settings &gt; IDA &gt; Agents).
          </p>
          {jobsError && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg bg-rose-50 px-4 py-2.5 text-xs text-rose-800 ring-1 ring-rose-200" role="alert">
              <span className="flex-1">{jobsError}</span>
              <button type="button" onClick={() => void loadJobs()} className="rounded border border-rose-300 px-2 py-0.5 font-semibold">Try again</button>
            </div>
          )}
          {jobs.map((j) => (
            <div key={j.job_key} className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="block truncate text-[15px] font-bold text-slate-900">{roleName(j)}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 font-semibold text-sky-800 ring-1 ring-sky-200">
                      {j.trigger_words}
                    </span>
                    <span>· {madeByWords(j)}</span>
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <JobControls job={j} onChanged={replaceJob} onNotice={setNotice} />
                  {agentOfJobView(j) && (
                    <Link to={agentRoute(agentOfJobView(j) as AgentKey, null, j.job_key)} className="text-xs font-semibold text-slate-700 underline">Open</Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && !noSpark && !loadError && tab === "all" && !productFilter && show !== "agents" && (
        <div className="space-y-3">
          {workflows.length === 0 && jobs.length === 0 && !jobsLoading && (
            <div className="rounded-lg bg-slate-50 p-4 text-sm text-slate-700 ring-1 ring-slate-200">
              No workflows yet. A website chat workflow appears here once it is set up for your website, and a role appears here once you switch it on in Settings → IDA → Agents.
            </div>
          )}
          {workflows.map((w) => {
            const ran = relativeTime(w.last_ran_at);
            const gate = workflowGate(w);
            return (
              <div key={w.workflow_id} className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2 text-left">
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-bold text-slate-900">{w.name}</span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 font-semibold text-sky-800 ring-1 ring-sky-200">
                          <MessageSquare className="h-3 w-3" />{w.trigger?.label || "Chat message"}
                        </span>
                        {w.site_label && <span>on {w.site_label}</span>}
                        <span>· {ran ? `Last ran ${ran}` : "Hasn't run yet"}</span>
                        <span>· {w.runs_this_month} this month</span>
                        {w.needs_you_count > 0 && <span className="font-semibold text-amber-800">· {w.needs_you_count} need you</span>}
                      </span>
                    </span>
                  </div>
                  {!gate.controls ? (
                    <p className="max-w-xs text-xs text-slate-600">{gate.words}</p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex items-center gap-1.5 text-xs text-slate-700">
                        <span className="font-semibold">Runs</span>
                        <select
                          value={w.mode}
                          disabled={busy === `mode:${w.workflow_id}`}
                          onChange={(e) => void setMode(w, e.target.value as ChatWorkflowMode)}
                          className="rounded border border-slate-300 px-2 py-1 text-xs"
                          aria-label={`How ${w.name} runs`}
                        >
                          <option value="automatic">Automatic</option>
                          <option value="review">Ask me first</option>
                        </select>
                      </label>
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          role="switch"
                          checked={w.enabled}
                          disabled={busy === `on:${w.workflow_id}`}
                          onChange={(e) => void setEnabled(w, e.target.checked)}
                          className="h-4 w-4 rounded border-slate-300"
                          aria-label={`${w.name} on`}
                        />
                        {w.enabled ? "On" : "Off"}
                      </label>
                    </div>
                  )}
                </div>
                <Refusal lines={rowError[w.workflow_id]} />
                {gate.controls && (
                  <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3">
                    <button type="button" onClick={() => setBuilderFor(w.workflow_id)} className="spark-btn spark-btn-secondary spark-btn-sm" data-chat-open-builder={w.workflow_id}>
                      <PencilRuler className="h-3.5 w-3.5" /> Open in the builder
                    </button>
                    <Link to={LEAD_SOURCES_ROUTE} className="text-xs font-semibold text-slate-700 underline">
                      Switch paths on or off in SPARK → Lead sources
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {builderFor && (
        <Suspense fallback={null}>
          <FlowBuilderModal open flowId={null} chat={{ playbookId: builderFor }} eyebrow="ARGUS · Website chat" product="argus" noun="chat"
            onClose={() => setBuilderFor(null)} />
        </Suspense>
      )}

      {/* Mounted on every tab so the Needs you count includes the flows' items. */}
      <div hidden={tab !== "needs-you"}>
        <FlowsNeedsYou onCount={setFlowNeeds} />
      </div>

      {/* AI hand-off batches (16 Nov 2026): one card per batch of drafts from your AI apps; mounted on every tab for the count. */}
      <div hidden={tab !== "needs-you" || !!picked || loading} className="mb-3">
        <HandoffBatchCards onCount={setBatchNeeds} />
      </div>

      {!loading && tab === "needs-you" && (
        <div className="mb-3">
          <NeedsYouList
            rows={needs.rows}
            failures={needs.failures}
            loading={needs.loading}
            onDecide={needs.decide}
            onRetry={() => void needs.reload()}
            jobNames={jobNameMap(jobs)}
            chips={{ picked, onPick: pick }}
            holds={needs.holds}
            emptyWords={picked
              ? "Nothing from them needs you right now."
              : needsYou.length > 0 ? "Nothing from your agents needs you right now." : "Nothing needs you right now."}
          />
        </div>
      )}

      {!loading && !noSpark && !loadError && tab === "needs-you" && !picked && (
        <div className="space-y-3">
          {needsYou.map((item) => {
            const key = itemKey(item);
            const words = rowWords[key];
            const rowBusy = busy === key;
            if (item.kind === "held") {
              const since = relativeTime(item.waiting_since);
              return (
                <div key={key} className="rounded-xl bg-white p-4 ring-1 ring-amber-200">
                  <div className="text-sm font-semibold text-slate-900">{heldSentence(item)}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {item.workflow_name}{since ? ` · waiting since ${since}` : ""}
                  </div>
                  {item.summary_plain && <p className="mt-1 text-xs text-slate-700">{item.summary_plain}</p>}
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={rowBusy}
                      onClick={() => void decide(item, CHAT_WF.approve(item.run_id), "Sent on its way. You'll see what it did under History.")}
                      className="rounded bg-[#EF6C33] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                    >
                      Send it now
                    </button>
                    <button
                      type="button"
                      disabled={rowBusy}
                      onClick={() => void decide(item, CHAT_WF.skip(item.run_id), "Not sent. The visitor's details stay on the lead.")}
                      className="rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40"
                    >
                      Don&rsquo;t send
                    </button>
                  </div>
                  {words && words.lines.length > 0 && (
                    <p className={`mt-2 text-xs ${words.ok ? "text-emerald-800" : "text-rose-700"}`} role="alert">{words.lines.join(" ")}</p>
                  )}
                </div>
              );
            }
            const looks = intentLine(item.intent_words, item.sure);
            const at = relativeTime(item.at);
            return (
              <div key={key} className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
                <div className="text-sm text-slate-900">&ldquo;{item.text}&rdquo;</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                  {looks && <span>{looks}</span>}
                  {at && <span>· {at}</span>}
                  {item.reason === "hold" && (
                    <span className="rounded-full bg-rose-50 px-2 py-0.5 font-semibold text-rose-800 ring-1 ring-rose-200">
                      Complaint, refund or legal: answer it yourself
                    </span>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {item.lead_id != null && (
                    <button
                      type="button"
                      onClick={() => setReplyLead(item.lead_id)}
                      className="rounded bg-[#EF6C33] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Reply now
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={rowBusy}
                    onClick={() => void decide(item, CHAT_WF.addToChat(item.unmatched_id), ADD_TO_CHAT_WORDS)}
                    className="rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40"
                  >
                    {ADD_TO_CHAT_LABEL}
                  </button>
                  <button
                    type="button"
                    disabled={rowBusy}
                    onClick={() => void decide(item, CHAT_WF.ignore(item.unmatched_id), "Ignored. It won't show here again.")}
                    className="text-xs font-semibold text-slate-500 underline disabled:opacity-40"
                  >
                    Ignore
                  </button>
                </div>
                {item.lead_id == null && (
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    They haven&rsquo;t left an email or number yet, so there&rsquo;s no one to reply to. IDA asks for one in the chat.
                  </p>
                )}
                {words && words.lines.length > 0 && (
                  <p className={`mt-2 text-xs ${words.ok ? "text-emerald-800" : "text-rose-700"}`} role="alert">{words.lines.join(" ")}</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === "history" && <FlowsHistory />}

      {!loading && !noSpark && !loadError && tab === "history" && (
        <div className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
          <h2 className="mb-2 text-sm font-semibold text-slate-900">Website chat</h2>
          {historyError && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-rose-700" role="alert">
              <span>We couldn&rsquo;t load the history: {historyError}</span>
              <button
                type="button"
                disabled={historyLoading}
                onClick={() => { historyAsked.current = true; void loadHistory(history.length > 0); }}
                className="rounded border border-rose-300 px-2 py-0.5 font-semibold text-rose-800 disabled:opacity-40"
              >
                Try again
              </button>
            </div>
          )}
          {!historyError && historyLoading && history.length === 0 && <p className="text-sm text-slate-500">Loading…</p>}
          {!historyError && !historyLoading && history.length === 0 && (
            <p className="text-sm text-slate-600">Nothing has run yet.</p>
          )}
          {history.length > 0 && (
            <ul className="divide-y divide-slate-100">
              {history.map((h) => (
                <li key={h.run_id} className="flex flex-wrap items-baseline justify-between gap-2 py-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900">{historyLine(h)}</div>
                    <div className="text-[11px] text-slate-500">
                      {h.workflow_name}{h.visitor_name ? ` · ${h.visitor_name}` : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500">
                    {h.file_url && (
                      <a href={h.file_url} target="_blank" rel="noopener" className="font-semibold text-sky-700 underline">{openResultWords(h.result_label)}</a>
                    )}
                    <span>{h.at ? new Date(h.at).toLocaleString() : ""}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {historyMore && (
            <button
              type="button"
              disabled={historyLoading}
              onClick={() => void loadHistory(true)}
              className="mt-3 rounded border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 disabled:opacity-40"
            >
              {historyLoading ? "Loading…" : "Show older"}
            </button>
          )}
        </div>
      )}

      <SparkLeadModal
        leadId={replyLead}
        open={replyLead != null}
        initialTab="conversation"
        onClose={() => {
          setReplyLead(null);
          // The server marks the message replied when the owner answers (§C.11);
          // one read of the list shows it gone.
          void loadNeedsYou().catch((err) => setPageAlert(`We couldn't refresh Needs you: ${refusalSentences(err).join(" ")}`));
        }}
      />
    </OliverPageWrapper>
  );
}

export default ArgusWorkflowsPage;
