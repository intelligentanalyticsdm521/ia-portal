// ArgusAgentPage — one role's page: ARGUS → Agents → <PRODUCT> - <role>
// (SCOPE_ARGUS_NAVIGATION_2026-10-31, approved 31 Oct 2026: "yes, build it").
//
// Brandon, 31 Oct 2026: "Then it should be Agents. That should have like ARION
// - Social, ARION - Blog, etc ... I'd suggest we also bring in the settings and
// allow them to add the process document, or answer a few questions, as well
// as turning on the ask me or automatic or off, similar to what you have now
// but just like a top banner card. Then the plan next month, that can be like
// the schedule ..."
//
// The address names the agent and the role (/app/services/argus_agent_arion
// ?role=arion.social&tab=plan), so Back works; an address with no role (an old
// menu row, an alert, an email) lands on the role it names or the agent's
// first role (lib/agentNav.ts agentPageRedirect, in ServiceRouter).
//
//   Back         Back to Agents, top left (12 Nov 2026: the jobs left the menu; Settings > IDA > Agents opens them)
//   Breadcrumb   Settings > IDA > Agents > ARION - Social (11 Nov 2026; was ARGUS > Agents)
//   Banner card  How it works (Off | Ask me first | Automatic) · How it learns
//                your business (Add your process document | Answer a few
//                questions, and where its Playbook came from) · When it writes
//                (its schedule, next run, what it writes, Schedule, Write now)
//                (components/argus/team/RoleBanner.tsx)
//   Tabs         Needs you (count) | Plan | History | Playbook | Learnings | Settings
//
// It replaced the agent page of 15 Oct (one product's roles as cards, with
// Today | Needs you | History | What I know and the Playbook / Learnings /
// Plan next month windows); each part moved to one place here:
//   the card's switch and mode    -> the banner's How it works
//   Run it now                    -> the banner's Write now / Run it now
//   Set up ARION                  -> the banner's How it learns your business
//   Plan next month               -> the Plan tab (and the Schedule writes it on its day)
//   the drawer (How much, What I  -> the Settings tab (RoleSettingsPanel)
//   read, Notes and activity)
//   the steps, allowed, never     -> the Playbook tab (RoleSteps), under the role's written Playbook
//   What I changed (and Undo)     -> the Learnings tab (RoleChanges), with What I've learned
//   What I did, the runs          -> the History tab
//   Open the steps                -> the Settings tab
//
// Every role's Playbook and Learnings tabs carry the knowledge panel
// (RoleKnowledgePanel: its written Playbook, its suggestions with Approve /
// Not now, its History), not only ARION's Blog and Social (31 Oct 2026); a
// role with no written Playbook shows its job description's steps.
//
// The agent's standing (not owned, not switched on, a trial, coming soon) is
// said once above the banner; a role that is off, not built or held says why
// in the banner (show, don't hide: every role has its row and its page).
//
// Data: one load on arrival (GET /me/team, the agent's roles, its products'
// runs and settings, the waiting items), then the role's latest change, its
// flow's run line and, for a role that reads its Playbook, its Playbook's
// source. No polling (convention_data_fetching).
//
// How it learns your business is offered on every role whose agent reads its
// written Playbook before it works (lib/agentKnowledge.ts PLAYBOOK_READERS;
// Brandon, 31 Oct 2026: "allow them to add the process document, or answer a
// few questions"), not only ARION's Blog and Social.
import { BACK_TO_AGENTS_WORDS, IDA_AGENTS_ROUTE, IDA_SETTINGS_ROUTE } from "../../lib/idaSettings";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, ListTree, X } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useOliverApi } from "../../hooks/useOliverApi";
import { useIsFounder } from "../../hooks/useIsFounder";
import { useProductAccess } from "../../hooks/useProductAccess";
import { featuresOf } from "../../lib/entitlements";
import { useArionTeam, useTeamApi } from "../../hooks/useTeam";
import { useFlowsApi } from "../../hooks/useFlows";
import { useNeedsYou } from "../../hooks/useNeedsYou";
import { useAgentKnowledge } from "../../hooks/useAgentKnowledge";
import { OliverPageWrapper } from "../../components/OliverPageWrapper";
import { AgentRunHistoryPanel } from "../../components/agents/AgentRunHistoryPanel";
import { NameBlockDialog } from "../../builder/NameBlockDialog";
import { DoorControls, type DoorView } from "../../components/argus/team/JobRow";
import { RoleSettingsPanel, RoleSteps } from "../../components/argus/team/RoleSettingsPanel";
import { RoleBanner, StatusLine } from "../../components/argus/team/RoleBanner";
import { MANAGER_WORDS, managerOfRole } from "../../lib/managers";
import { IDA_MANAGERS_ENABLED } from "../../config/featureFlags";
import { RoleScheduleWindow } from "../../components/argus/team/RoleSchedule";
import { RoleChanges } from "../../components/argus/team/RoleChanges";
import { NeedsYouList } from "../../components/argus/team/NeedsYouList";
import { LearnedVoice } from "../../components/argus/team/LearnedVoice";
import { FlowsHistory, FlowsNeedsYou } from "../../components/flows/FlowsActivity";
import { ROLE_NOTE_RUNS, isAgentFlow, noFlowWords, offersSteps, roleFlowId, roleFlowSource, roleRunNote, showsRoleChanges } from "../../lib/roleCard";
import { ArionSetupPanel } from "../../components/argus/knowledge/ArionSetupPanel";
import { RoleKnowledgePanel } from "../../components/argus/knowledge/RoleKnowledgeModal";
import { ContentPlanPanel } from "../../components/argus/knowledge/ContentPlanPanel";
import { hasKnowledge, readsPlaybook, showsKnowledgePanel } from "../../lib/agentKnowledge";
// The one builder, for a role's steps (loaded when Open the steps is pressed).
const FlowBuilderModal = lazy(() => import("../../components/flows/FlowBuilderModal").then((m) => ({ default: m.FlowBuilderModal })));
import {
  doorId, doorLabel, doorRefusalWords, doorRowView, doorState, doorWrite, roleDoors, ruleDoorSource, type DoorSettingFlow,
} from "../../components/argus/team/doors";
import { TONE, productColor } from "../../config/productTheme";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { USAGE_PLAN_ROUTE } from "../../lib/usagePlan";
import type { ArionLearnedVoice } from "../../lib/arionApi";
import type { AgentRunRow, AgentRunsPayload, AgentSettingsResponse } from "../../components/agents/types";
import {
  AGENT_FEATURE_KEY, AGENT_JOB_HOMES, AGENT_SOURCES, agentTrial,
  NOT_SWITCHED_ON_WORDS, trialWords,
  PLAN_PRICING_ROUTE, RUNS_PATHS, agentLoadWords, agentName, agentOfHold, agentOfJobView, agentOfRow, agentRow, agentStanding,
  holdLine, holdsFromSettings, mergeHolds, roleHold, roleDef,
  belongsTo, canRunNow, cardHoldWords, comingSoonWords, haltedLine, jobNameMap, jobRowState, knownJobKeys,
  notBoughtWords, notOnTeamWords, productNotOwnedWords, needsPlanWords,
  briefFieldRoute, runNowCall, runNowFailure, runResult, runnerOfJob, sameRole, serverKeyFor, statusOfError, versionLine, waitingForBriefWords,
  type AgentKey, type JobView, type NeedsSource, type TeamEmployee,
} from "../../lib/team";
import { ARGUS_CHAT_ROUTE, ROLE_TABS, chatViewRoute, roleNavLabel, roleNavOf, roleTabFrom, rolesOf, type RoleTab } from "../../lib/agentNav";
import { BANNER_WORDS, offersSetup, planTabWords, setupLine } from "../../lib/roleBanner";
import { SCHEDULED_ROLES, whenItWrites } from "../../lib/roleSchedule";
import { openAskArgus } from "../../lib/askArgusOpen";
import { PLAN_SOCIAL_START } from "../../lib/argusDo";

/** The keyword source, in words — the founder's knob, never a vendor's name. */
const KEYWORD_SOURCES: Array<{ value: string; label: string }> = [
  { value: "auto", label: "Pick for me" },
  { value: "ours", label: "Our keyword data (when the website's rank checks are on)" },
  { value: "se_ranking", label: "The earlier keyword tool (until it is switched off)" },
  { value: "rankmath", label: "The website's own search plugin" },
  { value: "none", label: "No keyword tool" },
];

type SettingsBySource = Partial<Record<NeedsSource, AgentSettingsResponse | null>>;

/** The roles whose writing is Write now (the content roles); the rest Run it now. */
const WRITES = new Set(["arion.blog", "arion.social", "spark.bulk"]);

export function ArgusAgentPage({ agent }: { agent: AgentKey }) {
  const [params, setParams] = useSearchParams();
  const nav = roleNavOf(params.get("role")) || rolesOf(agent)[0] || null;
  const roleKey = nav?.role || "";
  const label = nav ? roleNavLabel(nav) : agentName(agent);
  const tab = roleTabFrom(params.get("tab"));
  const isFounder = useIsFounder();
  const { payload } = useProductAccess(useLocation().pathname);
  const features = featuresOf(payload);
  const sources = AGENT_SOURCES[agent];

  const team = useTeamApi();
  const arion = useArionTeam();
  const spark = useSparkApi();
  const oliver = useOliverApi();
  const knowledgeApi = useAgentKnowledge();
  const needs = useNeedsYou(sources);

  const [employee, setEmployee] = useState<TeamEmployee | null>(null);
  const [listed, setListed] = useState<TeamEmployee[] | null>(null);
  const [jobs, setJobs] = useState<JobView[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [runs, setRuns] = useState<AgentRunRow[] | null>(null);
  const [runsError, setRunsError] = useState<string | null>(null);
  const [settings, setSettings] = useState<SettingsBySource>({});
  const [ruleFlow, setRuleFlow] = useState<DoorSettingFlow | null>(null);
  // The role's own flow on the engine (its view names it, else the flow its setting owns), and its run line.
  const [flowId, setFlowId] = useState<string | null>(null);
  const [runNote, setRunNote] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pageAlert, setPageAlert] = useState<string | null>(null);
  // A Run it now that came back held: the warn tone, never green.
  const [pageHold, setPageHold] = useState<string | null>(null);
  const [doorBusy, setDoorBusy] = useState<string | null>(null);
  const [doorRefusal, setDoorRefusal] = useState<Record<string, string | null>>({});
  const [running, setRunning] = useState(false);
  const [askingBrief, setAskingBrief] = useState(false);
  const [voice, setVoice] = useState<ArionLearnedVoice | null>(null);
  const voiceAsked = useRef(false);
  const [stepsOpen, setStepsOpen] = useState(false);
  const [stepsBusy, setStepsBusy] = useState(false);
  // How it learns: the setup open in the banner, and the Playbook's source line.
  const [setup, setSetup] = useState<"document" | "interview" | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  // The setup belongs to the role it was opened on: another role's page starts closed.
  useEffect(() => { setSetup(null); }, [roleKey]);

  const fns = useRef({ arion, spark, oliver });
  fns.current = { arion, spark, oliver };
  const flowsApi = useFlowsApi();
  const flowsRef = useRef(flowsApi);
  flowsRef.current = flowsApi;
  const ready = team.ready && arion.ready && spark.ready && oliver.ready;

  const setTab = (t: RoleTab) => setParams(t === "needs-you" ? { role: roleKey } : { role: roleKey, tab: t }, { replace: true });

  /** One product's runs, read with its own client. */
  const runsFrom = useCallback(async (s: NeedsSource): Promise<AgentRunRow[]> => {
    const { arion: a, spark: sp, oliver: o } = fns.current;
    let p: AgentRunsPayload | null;
    if (s === "arion") p = await a.runs();
    else if (s === "spark") p = (await sp.get<{ data: AgentRunsPayload }>(RUNS_PATHS.spark)).data;
    else p = await o.get<AgentRunsPayload>(RUNS_PATHS.oliver);
    return p?.rows || [];
  }, []);

  /** The runs of every product this agent's roles run in (OLIVER reads SPARK too, for the Virtual Assistant). */
  const loadRuns = useCallback(async () => {
    setRunsError(null);
    const settled = await Promise.allSettled(sources.map((s) => runsFrom(s)));
    const rows: AgentRunRow[] = [];
    let failed = false;
    settled.forEach((r) => {
      if (r.status === "fulfilled") rows.push(...r.value);
      else if (statusOfError(r.reason) !== 403) failed = true;
    });
    setRuns(rows);
    if (failed) setRunsError(`We couldn't load everything ${agentName(agent)} has done. Try again in a minute.`);
  }, [sources, runsFrom, agent]);

  /** Each product's own settings: the stopped-itself lines, the founder's knobs and OLIVER's doors. */
  const loadSettings = useCallback(async () => {
    const { arion: a, spark: sp, oliver: o } = fns.current;
    const read = async (s: NeedsSource): Promise<AgentSettingsResponse | null> => {
      try {
        if (s === "arion") return await a.settings();
        if (s === "spark") return (await sp.get<{ data: AgentSettingsResponse }>("/api/v1/agents/settings?product=spark")).data;
        return await o.get<AgentSettingsResponse>("/agents/settings");
      } catch {
        // Unknown, not "off": the halted lines and the doors say they could not be read.
        return null;
      }
    };
    const out: SettingsBySource = {};
    await Promise.all(sources.map(async (s) => { out[s] = await read(s); }));
    setSettings(out);
  }, [sources]);

  // The review ask's door: the flow its setting owns, on platform-api (flow phase 3).
  const loadRule = useCallback(async (ruleKey: string) => {
    try {
      setRuleFlow(await flowsRef.current.settingFlow(ruleDoorSource(ruleKey)));
    } catch {
      setRuleFlow(null);
    }
  }, []);

  /** The role's flow (named by the view, else found by its setting) and its newest run line (lib/roleCard.ts roleRunNote). */
  const loadFlow = useCallback(async (job: JobView | null) => {
    if (!job || !offersSteps(job)) { setFlowId(roleFlowId(job)); setRunNote(null); return; }
    try {
      const id = roleFlowId(job) || (await flowsRef.current.settingFlow(roleFlowSource(job.job_key))).flow?.flow_id || null;
      setFlowId(id);
      setRunNote(id ? roleRunNote(await flowsRef.current.runs(id, { limit: ROLE_NOTE_RUNS })) : null);
    } catch {
      setRunNote(null);
    }
  }, []);

  /** A role that reads its Playbook: where the Playbook in use came from (GET /me/team/:role/knowledge). */
  const loadSource = useCallback(async () => {
    if (!readsPlaybook(roleKey)) { setSource(null); return; }
    try {
      const k = await knowledgeApi.knowledge(roleKey);
      const active = k.playbook?.active || null;
      setSource(setupLine(active ? { version: active.version, source: active.source, created_at: active.created_at } : null));
    } catch {
      setSource(null);
    }
  }, [knowledgeApi, roleKey]);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [list] = await Promise.all([
        team.list().then((r) => r.employees).catch((err) => { console.error("[agents] GET /me/team", err); return null; }),
        loadRuns(), loadSettings(),
      ]);
      setListed(list);
      // This agent's rows, and the rows of any agent that may still hold one of its roles.
      const homes = AGENT_JOB_HOMES[agent];
      const settled = await Promise.allSettled(homes.map((h) => team.employee(serverKeyFor(h, list))));
      const own = settled[0];
      if (own.status === "rejected" && statusOfError(own.reason) !== 404) throw own.reason;
      const all: JobView[] = [];
      settled.forEach((r) => { if (r.status === "fulfilled") all.push(...(r.value.jobs || [])); });
      const mine = all.filter((j, i) => agentOfJobView(j) === agent && all.findIndex((x) => x.job_key === j.job_key) === i);
      setEmployee(own.status === "fulfilled" ? own.value.employee : null);
      setJobs(mine);
      const roleJob = mine.find((j) => j.job_key === roleKey) || mine.find((j) => sameRole(j.job_key, roleKey)) || null;
      // The review ask's flow, wherever it hangs: its own row (old keys) or Customer Outreach (roleDoors).
      const ruleDoor = (roleJob ? roleDoors(roleJob) : []).find((d) => d.kind === "oliver_rule");
      await Promise.all([
        ruleDoor?.rule_key ? loadRule(ruleDoor.rule_key) : Promise.resolve(),
        loadFlow(roleJob),
        loadSource(),
      ]);
    } catch (err) {
      setLoadError(agentLoadWords(agent, err));
    } finally {
      setLoading(false);
    }
  }, [team, agent, roleKey, loadRuns, loadSettings, loadRule, loadFlow, loadSource]);

  useEffect(() => {
    if (!ready) return;
    void load();
  }, [ready, load]);

  // Learnings → ARION's learned voice, read the first time the tab opens.
  useEffect(() => {
    if (!ready || tab !== "learnings" || agent !== "arion" || voiceAsked.current) return;
    voiceAsked.current = true;
    fns.current.arion.voice().then(setVoice).catch(() => setVoice(null));
  }, [ready, tab, agent]);

  // This role's job rows (one after the rename; several while old keys remain), its main one first.
  const roleJobs = useMemo(() => jobs.filter((j) => sameRole(j.job_key, roleKey)), [jobs, roleKey]);
  const job = roleJobs.find((j) => j.job_key === roleKey) || roleJobs[0] || null;
  const jobKeys = useMemo(() => (roleJobs.length ? roleJobs.map((j) => j.job_key) : knownJobKeys(agent).filter((k) => sameRole(k, roleKey))), [roleJobs, agent, roleKey]);
  const jobNames = useMemo(() => jobNameMap(jobs), [jobs]);
  const myRows = useMemo(() => needs.rows.filter((r) => agentOfRow(r) === agent && belongsTo(r, jobKeys)), [needs.rows, agent, jobKeys]);
  const myRuns = useMemo(() => (runs || []).filter((r) => belongsTo(r, jobKeys)), [runs, jobKeys]);
  // This role's flow on the engine: the Needs you and History of its steps.
  const onlyMine = useCallback((tags: string[], id?: string) => isAgentFlow(tags, agent) && !!flowId && id === flowId, [agent, flowId]);

  const replaceJob = (next: JobView) => setJobs((list) => list.map((j) => (j.job_key === next.job_key ? next : j)));

  /** The stopped-itself line for the role, from its runner's product settings. */
  const halted = (() => {
    if (!job) return null;
    const runner = runnerOfJob(job.job_key);
    if (!runner) return null;
    const agentSettings = settings[runner.source]?.agents?.find((a) => a.key === runner.agentKey);
    if (!agentSettings?.paused) return null;
    const resume = async () => {
      setPageAlert(null);
      try {
        const { arion: a, spark: sp, oliver: o } = fns.current;
        let next: AgentSettingsResponse | null = null;
        if (runner.source === "arion") next = await a.putSettings({ paused: false });
        else if (runner.source === "spark") {
          next = (await sp.put<{ data: AgentSettingsResponse }>("/api/v1/agents/settings", { [agentSettings.key]: { paused: false } })).data;
        } else {
          const w = doorWrite({ kind: "oliver_agent", section: agentSettings.key as "qtc" | "fieldops" }, { resume: true });
          if (w) next = await o.put<AgentSettingsResponse>(w.path, w.body);
        }
        if (next) setSettings((s) => ({ ...s, [runner.source]: next }));
        setNotice(`Started again: ${job.display_name}.`);
      } catch (err) {
        setPageAlert(apiErrorMessage(err));
      }
    };
    // The Responder's own stop lives on its page; its switch-back-on is there.
    return { words: haltedLine(agentSettings.paused_reason, agentSettings.halted_at), onResume: agentSettings.settings_href ? undefined : resume };
  })();

  // The plan answer about this agent: payload.agents (bought, allowed, needs), else the catalog's agent_<key> entry.
  const switchOn = payload?.agents?.[agent] || features?.[AGENT_FEATURE_KEY[agent]] || null;
  const row = agentRow(agent, listed) || (employee ? { ...employee } : null);
  const standing = agentStanding(agent, listed ? row : null, jobs, switchOn);
  const trial = agentTrial(switchOn);
  const notOwned = standing === "not_owned";

  /** The doors onto the switches OLIVER already has: one per home the role keeps a switch in. */
  const doorsFor = (j: JobView): DoorView[] => {
    const list = roleDoors(j);
    return list.map((door) => doorView(j, door, list.length > 1 ? doorLabel(door) : null));
  };

  /** One door onto the switch OLIVER already has. */
  const doorView = (j: JobView, door: NonNullable<JobView["door"]>, doorName: string | null): DoorView => {
    const id = `${j.job_key}|${doorId(door)}`;
    const part = doorName || j.display_name;
    const state = doorState(door, settings.oliver ?? null, ruleFlow);
    const view = doorRowView(doorName ? { ...j, display_name: doorName } : j, state, notOwned ? productNotOwnedWords(agent) : null);
    const writeDoor = async (change: Parameters<typeof doorWrite>[1], done: string) => {
      const w = doorWrite(door, change);
      if (!w) return;
      setDoorBusy(id);
      setDoorRefusal((r) => ({ ...r, [id]: null }));
      try {
        if (w.method === "PUT") {
          const next = await fns.current.oliver.put<AgentSettingsResponse>(w.path, w.body);
          setSettings((s) => ({ ...s, oliver: next }));
          const said = typeof next?.notice === "string" ? next.notice.trim() : "";
          if (said) { setNotice(`${done} ${said}`); return; }
        } else {
          await flowsRef.current.switchSetting(w.body as { source_ref: string; template_key: string; on: boolean });
          if (door.rule_key) await loadRule(door.rule_key);
        }
        setNotice(done);
      } catch (err) {
        setDoorRefusal((r) => ({ ...r, [id]: doorRefusalWords(err, j) }));
      } finally {
        setDoorBusy(null);
      }
    };
    return {
      label: doorName,
      state,
      row: view,
      busy: doorBusy === id,
      refusal: doorRefusal[id] || null,
      note: door.section === "qtc" && typeof settings.oliver?.notice === "string" && settings.oliver.notice.trim() ? settings.oliver.notice.trim() : null,
      onToggle: (enabled) => void writeDoor({ enabled }, enabled ? `Switched on: ${part}.` : `Switched off: ${part}.`),
      onKnob: (field, value) => void writeDoor({ knob: { field, value } }, `Saved: ${part}.`),
    };
  };

  const runNow = async (brief?: string) => {
    if (!job) return;
    const call = runNowCall(job.job_key, brief);
    if (!call) return;
    if (call.asksBrief && !brief) { setAskingBrief(true); return; }
    setAskingBrief(false);
    setRunning(true);
    setNotice(null);
    setPageAlert(null);
    setPageHold(null);
    try {
      const { arion: a, spark: sp, oliver: o } = fns.current;
      const out = call.source === "arion" ? await a.post(call.path, call.body)
        : call.source === "spark" ? await sp.post<unknown>(call.path, call.body)
          : await o.post<unknown>(call.path, call.body);
      // A run that was stopped, blocked, off or failed is said in rose, never
      // green; a held run (its agent not switched on) in the warn tone.
      const result = runResult(out);
      if (result.ok) setNotice(result.words);
      else if (result.tone === "warn") setPageHold(result.words);
      else setPageAlert(result.words);
      await Promise.all([needs.reload(), loadRuns(), result.tone === "warn" ? loadSettings() : Promise.resolve()]);
    } catch (err) {
      setPageAlert(runNowFailure(err));
    } finally {
      setRunning(false);
    }
  };

  const saveFounderKnob = async (patch: Record<string, unknown>) => {
    setPageAlert(null);
    try {
      const next = await fns.current.arion.putSettings(patch);
      setSettings((s) => ({ ...s, arion: next }));
      setNotice("Saved.");
    } catch (err) {
      setPageAlert(apiErrorMessage(err));
    }
  };

  /** "Open the steps": the role's flow in the one builder. */
  const openSteps = async () => {
    if (!job) return;
    setPageAlert(null);
    setPageHold(null);
    let id = flowId || roleFlowId(job);
    if (!id) {
      setStepsBusy(true);
      try {
        id = (await flowsRef.current.settingFlow(roleFlowSource(job.job_key))).flow?.flow_id || null;
      } catch (err) {
        setPageAlert(`We couldn't open its steps just now. ${apiErrorMessage(err)}`);
        return;
      } finally {
        setStepsBusy(false);
      }
    }
    if (id) { setFlowId(id); setStepsOpen(true); }
    else setPageHold(`${job.display_name}: ${noFlowWords(job)}`);
  };

  // This role's held state: GET /agents/settings (agents[].held) and /agents/activity's meta.holds.
  const myHolds = mergeHolds(holdsFromSettings(settings.oliver?.agents), needs.holds).filter((h) => agentOfHold(h) === agent);
  const held = job ? roleHold(job.job_key, settings.oliver?.agents, myHolds) : null;
  const heldLine = holdLine(myHolds.filter((h) => !h.role || sameRole(h.role, roleKey)));
  const holdWords = job ? cardHoldWords(job, held || null) : null;
  const contentAgent = settings.arion?.agents?.find((a) => a.key === "content");
  const accent = productColor(agent);
  const isChat = roleKey === "argus.research";
  const runsPayload: AgentRunsPayload | null = runs === null ? null : {
    rows: myRuns,
    meta: {
      total: myRuns.length, limit: 50,
      failed: myRuns.filter((r) => r.outcome === "failed").length,
      held: myRuns.filter((r) => r.outcome === "escalated").length,
      halted: myRuns.filter((r) => r.outcome === "halted").length,
      last_run_at: myRuns[0]?.started_at || null,
      degraded: [],
    },
  };

  // When it writes, and what the banner offers.
  const when = whenItWrites(job, roleKey);
  const st = job ? jobRowState(job) : null;
  const doorList = job && st?.control === "door" ? doorsFor(job) : [];
  const isOn = st?.control === "door" ? doorList.some((d) => d.state.enabled === true) : job?.enabled === true;
  const call = job ? runNowCall(job.job_key) : null;
  const canRun = !!job && canRunNow({ hasRunRoute: !!call, isOn, paused: !!st?.paused, halted: !!halted, problem: job.problem, held: held || null });
  const canSchedule = !!job && SCHEDULED_ROLES.has(job.job_key) && job.state === "live" && st?.control === "switch";
  const plannedRole = hasKnowledge(roleKey);
  // Every role with its row has the Playbook and Learnings panel (SCOPE_ARGUS_NAVIGATION: every role page).
  const knowledgePanel = showsKnowledgePanel(roleKey, !!job);
  const soon = !job && !isChat;
  // IDA as your manager (question 3): a manager's page here keeps only its banner (switch, modes, day and time);
  // its plan, results, changes and Needs you are on the product's Insights page (question 18).
  const manager = managerOfRole(roleKey);
  const tabsShown = !manager;

  const doorControls = doorList.length === 1
    ? <DoorControls job={job!} door={doorList[0]} />
    : doorList.length > 1 ? (
      <div className="space-y-2" data-role-parts>
        {doorList.map((part) => (
          <div key={part.label || ""} className="space-y-1" data-role-part={part.label || ""}>
            <span className="text-xs font-semibold text-slate-800">{part.label}</span>
            <DoorControls job={job!} door={part} />
          </div>
        ))}
      </div>
    ) : null;

  const statusLines = (
    <>
      {holdWords && <StatusLine tone="warn" data="hold">{holdWords}</StatusLine>}
      {halted && (
        <div className="flex items-start gap-2 rounded border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-900" data-role-status="halted">
          <AlertTriangle className="mt-0.5 h-3 w-3 flex-shrink-0" />
          <span className="flex-1">{halted.words}</span>
          {halted.onResume && (
            <button type="button" onClick={halted.onResume} className="flex-shrink-0 rounded border border-amber-300 bg-white px-2 py-0.5 font-medium text-amber-800">Start it again</button>
          )}
        </div>
      )}
      {runNote && <StatusLine tone="warn" data="run-note">{runNote}</StatusLine>}
      {(job?.waiting_for_brief || []).map((w) => (
        <p key={w.field} className="text-[11px] text-amber-900"><Link to={briefFieldRoute(w.field)} className="underline">{waitingForBriefWords(w)}</Link></p>
      ))}
    </>
  );

  return (
    <OliverPageWrapper title={label} loading={false} error={null}>
      {/* 12 Nov 2026 (approved simple Settings > IDA): the jobs left the menu, so a job's page says the way back top left. */}
      <Link to={IDA_AGENTS_ROUTE} className="mb-2 inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50" data-back-to-agents>
        <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
        {BACK_TO_AGENTS_WORDS}
      </Link>
      <nav className="mb-3 flex items-center gap-1 text-xs text-slate-600" aria-label="Breadcrumb" data-breadcrumb>
        {/* 11 Nov 2026 (approved Settings > IDA): the agents' setup is Settings > IDA > Agents. */}
        <Link to="/app/settings" className="hover:underline">Settings</Link>
        <ChevronRight className="h-3 w-3" />
        <Link to={IDA_SETTINGS_ROUTE} className="hover:underline">IDA</Link>
        <ChevronRight className="h-3 w-3" />
        <Link to={IDA_AGENTS_ROUTE} className="font-semibold text-slate-700 hover:underline">Agents</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="font-semibold text-slate-900" aria-current="page">{label}</span>
      </nav>

      <header className="mb-4 border-l-4 pl-3" style={{ borderColor: accent }}>
        <h1 className="text-xl font-bold text-slate-900">{label}</h1>
        <p className="mt-0.5 text-sm text-slate-600">{(job?.description_plain || "").trim() || roleDef(roleKey)?.line || ""}</p>
      </header>

      {/* The agent's standing, said once. */}
      {standing === "coming_soon" && (
        <div className="mb-3 rounded-lg bg-slate-50 px-4 py-2.5 text-xs text-slate-700 ring-1 ring-slate-200" data-agent-standing="coming_soon">{comingSoonWords(agent)}</div>
      )}
      {notOwned && (
        <div className="mb-3 rounded-lg bg-violet-50 px-4 py-2.5 text-xs text-slate-800 ring-1 ring-violet-200" data-agent-standing="not_owned">
          {productNotOwnedWords(agent)}{" "}
          <Link to={PLAN_PRICING_ROUTE} className="font-semibold underline">Plan &amp; Pricing</Link>
        </div>
      )}
      {standing === "trial" && trial && (
        <div className="mb-3 rounded-lg bg-violet-50 px-4 py-2.5 text-xs text-slate-800 ring-1 ring-violet-200" data-agent-standing="trial">
          {trialWords(agent, trial.endsAt)}{" "}
          <Link to={USAGE_PLAN_ROUTE} className="font-semibold underline">AI and agent usage</Link>
        </div>
      )}
      {standing === "not_bought" && (
        <div className="mb-3 rounded-lg bg-violet-50 px-4 py-2.5 text-xs text-slate-800 ring-1 ring-violet-200" data-agent-standing="not_bought">
          <p className="font-semibold">{NOT_SWITCHED_ON_WORDS}</p>
          <p className="mt-0.5">
            {notBoughtWords(agent, switchOn?.needs, trial?.state === "ended" ? trial.endsAt : null)}{" "}
            <Link to={USAGE_PLAN_ROUTE} className="font-semibold underline">AI and agent usage</Link>
          </p>
        </div>
      )}
      {standing === "needs_plan" && (
        <div className="mb-3 rounded-lg bg-amber-50 px-4 py-2.5 text-xs text-amber-900 ring-1 ring-amber-200" data-agent-standing="needs_plan">
          {needsPlanWords(agent, switchOn?.needs)}{" "}
          <Link to={PLAN_PRICING_ROUTE} className="font-semibold underline">Plan &amp; Pricing</Link>
        </div>
      )}
      {standing === "not_on_team" && (
        <div className="mb-3 rounded-lg bg-slate-50 px-4 py-2.5 text-xs text-slate-700 ring-1 ring-slate-200" data-agent-standing="not_on_team">{notOnTeamWords(agent)}</div>
      )}

      {notice && (
        <div className="mb-3 flex items-start gap-2 rounded-lg bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900 ring-1 ring-emerald-200" role="status">
          <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0" />
          <div className="flex-1">{notice}</div>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="text-emerald-700"><X className="h-3.5 w-3.5" /></button>
        </div>
      )}
      {pageHold && (
        <div className={`mb-3 flex items-start gap-2 rounded-lg px-4 py-2.5 text-xs ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} role="alert" data-run-held>
          <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
          <div className="flex-1">{pageHold}</div>
          <button type="button" onClick={() => setPageHold(null)} aria-label="Dismiss" className={TONE.warn.strong}><X className="h-3.5 w-3.5" /></button>
        </div>
      )}
      {pageAlert && (
        <div className="mb-3 flex items-start gap-2 rounded-lg bg-rose-50 px-4 py-2.5 text-xs text-rose-800 ring-1 ring-rose-200" role="alert">
          <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
          <div className="flex-1">{pageAlert}</div>
          <button type="button" onClick={() => setPageAlert(null)} aria-label="Dismiss" className="text-rose-700"><X className="h-3.5 w-3.5" /></button>
        </div>
      )}

      {loading && <div className="p-6 text-sm text-slate-500">Loading…</div>}
      {!loading && loadError && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg bg-rose-50 p-4 text-sm text-rose-800 ring-1 ring-rose-200" role="alert">
          <span className="flex-1">{loadError}</span>
          <button type="button" onClick={() => void load()} className="rounded border border-rose-300 px-2 py-0.5 text-xs font-semibold">Try again</button>
        </div>
      )}

      {!loading && !loadError && (
        <RoleBanner
          roleName={label}
          job={job}
          onChanged={replaceJob}
          onNotice={setNotice}
          doors={doorControls}
          doorSaysMode={doorList.length === 1 && !doorList[0].label && !!job?.lock_words}
          status={statusLines}
          onSetup={offersSetup(roleKey, standing) ? (way) => setSetup(way) : null}
          // IDA runs your social media (question 1): Social Media's plan can be talked through in Ask IDA.
          onTalkWithIda={roleKey === "arion.social" && offersSetup(roleKey, standing) ? () => openAskArgus({ newChat: true, message: PLAN_SOCIAL_START }) : null}
          setupLine={source || (versionLine(job?.playbook) ? `Playbook: ${versionLine(job?.playbook)}` : null)}
          isChat={isChat}
          chatRoute={chatViewRoute("chats")}
          when={when}
          onSchedule={canSchedule ? () => setScheduleOpen(true) : null}
          onRunNow={canRun ? () => void runNow() : null}
          runLabel={WRITES.has(roleKey) ? BANNER_WORDS.writeNow : BANNER_WORDS.runNow}
          running={running}
        />
      )}
      {soon && !loading && !loadError && (
        <p className="-mt-2 mb-4 text-xs text-slate-600" data-role-soon={roleKey}>This role is coming soon. Its page is here so you can see what it will do.</p>
      )}

      {/* How it learns: the setup, from the owner's process document or a few questions (scope SCOPE_AGENT_KNOWLEDGE_AND_LEARNING §3.3);
          ARION's reader for Blog and Social, the owner's own words as the Playbook for every other role that reads one. */}
      {setup && (
        <ArionSetupPanel start={setup} onClose={() => setSetup(null)} onSaved={() => void load()} onNotice={setNotice} role={roleKey} roleName={label} />
      )}

      {manager && !loading && (
        <section className="mb-4 rounded-xl bg-white p-4 text-[13px] text-slate-700 ring-1 ring-slate-200" data-manager-card={manager.kind} data-tour="agent-manager-card">
          <p className="m-0">{MANAGER_WORDS.agentsCard(manager)}</p>
          {IDA_MANAGERS_ENABLED && manager.state === "live"
            ? <a href={`/app/services/${manager.page}`} className="mt-2 inline-block rounded-lg border border-slate-900 bg-slate-900 px-3 py-1.5 text-[12.5px] font-semibold text-white" data-manager-plan-link>{MANAGER_WORDS.agentsOpen(manager)}</a>
            : <p className="mt-2 text-xs text-slate-500">{MANAGER_WORDS.soon(manager)}</p>}
        </section>
      )}

      {tabsShown && <div className="mb-4 flex flex-wrap gap-2" role="tablist">
        {ROLE_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            data-tour={`agent-tab-${t.key}`}
            onClick={() => setTab(t.key)}
            className={`rounded-lg border px-3.5 py-1.5 text-[13px] font-semibold ${tab === t.key
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-300 bg-white text-slate-700"}`}
            data-role-tab={t.key}
          >
            {t.key === "needs-you" ? `Needs you (${myRows.length})` : t.label}
          </button>
        ))}
      </div>}

      {!loading && tabsShown && tab === "needs-you" && (
        <>
          {flowId && (
            <FlowsNeedsYou only={onlyMine} words={{ title: `From ${label}'s steps`, empty: `Nothing from ${label}'s steps needs you right now.` }} />
          )}
          <NeedsYouList
            rows={myRows}
            failures={needs.failures}
            loading={needs.loading}
            jobNames={jobNames}
            onDecide={needs.decide}
            onRetry={() => void needs.reload()}
            holds={myHolds}
            onlyId={params.get("item")}
            openEditor={params.get("edit") === "1"}
            onShowAll={() => setParams({ role: roleKey }, { replace: true })}
            onPickItem={(id) => setParams({ role: roleKey, item: id }, { replace: true })}
          />
        </>
      )}

      {!loading && tabsShown && tab === "plan" && (
        plannedRole ? (
          <ContentPlanPanel role={roleKey}
            roleName={label} onOpenNeedsYou={() => { setTab("needs-you"); void needs.reload(); }}
            // The plan refused for no Playbook: Set up ARION opens the setup questions above and scrolls to them.
            onSetup={offersSetup(roleKey, standing) ? () => { setSetup("interview"); window.setTimeout(() => document.querySelector("[data-arion-setup]")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); } : null}
          />
        ) : (
          <section className="rounded-xl bg-white p-4 text-xs text-slate-700 ring-1 ring-slate-200" data-plan-none>
            <p>{planTabWords(label, when, isChat)}</p>
          </section>
        )
      )}

      {!loading && tabsShown && tab === "history" && (
        <div className="space-y-2">
          {heldLine && (
            <div className={`flex items-start gap-2 rounded-lg px-3 py-2 text-xs ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} role="status" data-history-hold>
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
              <span className="flex-1">{heldLine}</span>
            </div>
          )}
          {runsError && !notOwned && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-rose-700" role="alert">
              <span>{runsError}</span>
              <button type="button" onClick={() => void loadRuns()} className="rounded border border-rose-300 px-2 py-0.5 font-semibold">Try again</button>
            </div>
          )}
          {flowId && <FlowsHistory only={onlyMine} words={{ title: `${label}'s steps`, empty: `${label}'s steps haven't run yet.` }} />}
          <AgentRunHistoryPanel
            runs={runsPayload}
            loading={runs === null}
            defaultOpen
            emptyBody={notOwned ? productNotOwnedWords(agent) : `${label} hasn't done anything yet. Switch it on in the card above.`}
          />
        </div>
      )}

      {!loading && !loadError && tabsShown && tab === "playbook" && (
        <div className="space-y-4">
          {knowledgePanel && <RoleKnowledgePanel role={roleKey} roleName={label} tab="playbook" onNotice={setNotice} />}
          {job ? <RoleSteps job={job} /> : <p className="text-xs text-slate-600">{isChat ? BANNER_WORDS.researchIsChat : "This role is coming soon."}</p>}
        </div>
      )}

      {!loading && !loadError && tabsShown && tab === "learnings" && (
        <div className="space-y-4">
          {knowledgePanel && <RoleKnowledgePanel role={roleKey} roleName={label} tab="learnings" onNotice={setNotice} />}
          {agent === "arion" && plannedRole && <LearnedVoice voice={voice} />}
          {job && job.state === "live" && showsRoleChanges(st?.control || "none") && (
            <section className="rounded-xl bg-white p-4 ring-1 ring-slate-200" data-what-i-changed>
              <h2 className="text-sm font-bold text-slate-900">What it changed</h2>
              <p className="mt-0.5 text-xs text-slate-600">Each change it made to its own settings from its results, and why. Undo puts it back; a locked setting never changes by itself.</p>
              <RoleChanges job={job} onChanged={replaceJob} onNotice={setNotice} />
            </section>
          )}
          {!knowledgePanel && <p className="text-xs text-slate-600">Nothing learned yet.</p>}
        </div>
      )}

      {!loading && !loadError && tabsShown && tab === "settings" && (
        job ? (
          <RoleSettingsPanel
            job={job}
            onChanged={replaceJob}
            onNotice={setNotice}
            doors={doorList.length ? doorList : null}
            loadChanges={team.changes}
            extra={(
              <>
                {offersSteps(job) && (
                  <button type="button" onClick={() => void openSteps()} disabled={stepsBusy} className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40" data-open-steps={job.job_key}>
                    <ListTree className="h-3 w-3" />Open the steps
                  </button>
                )}
                {agent === "arion" && plannedRole && isFounder && contentAgent && (
                  <section className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-300" data-founder-knobs>
                    <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">For you only (founder)</h3>
                    <div className="mt-2 grid gap-3 sm:grid-cols-2">
                      <label className="block text-xs">
                        <span className="font-medium text-slate-800">What this business pays for it</span>
                        <span className="mt-0.5 block text-[11px] text-slate-500">Dollars a month. Left blank, we cannot tell you whether it is earning its keep.</span>
                        <input
                          type="text"
                          defaultValue={contentAgent.settings.price_usd_monthly == null ? "" : String(contentAgent.settings.price_usd_monthly)}
                          placeholder="e.g. 199"
                          onBlur={(e) => void saveFounderKnob({ price_usd_monthly: e.target.value.trim() === "" ? null : e.target.value.trim() })}
                          className="mt-1 w-32 rounded border border-slate-300 px-2 py-1 text-xs"
                        />
                      </label>
                      <label className="block text-xs">
                        <span className="font-medium text-slate-800">Where its keywords come from</span>
                        <select
                          defaultValue={String(contentAgent.settings.keyword_provider || "auto")}
                          onChange={(e) => void saveFounderKnob({ keyword_provider: e.target.value })}
                          className="mt-1 block rounded border border-slate-300 px-2 py-1 text-xs"
                        >
                          {KEYWORD_SOURCES.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
                        </select>
                      </label>
                    </div>
                    {contentAgent.margin && <p className="mt-2 text-[11px] text-slate-600">{contentAgent.margin.message}</p>}
                  </section>
                )}
              </>
            )}
          />
        ) : (
          <p className="text-xs text-slate-600">{isChat ? <>Research has no settings of its own. <Link to={ARGUS_CHAT_ROUTE} className="font-semibold underline">Open Ask IDA</Link></> : "This role is coming soon."}</p>
        )
      )}

      {stepsOpen && flowId && (
        <Suspense fallback={null}>
          <FlowBuilderModal open flowId={flowId} eyebrow={`ARGUS · ${label}`} product="argus" noun="workflow" onClose={() => setStepsOpen(false)} />
        </Suspense>
      )}

      {scheduleOpen && job && (
        <RoleScheduleWindow
          job={job}
          roleName={label}
          zone={job.schedule?.zone || null}
          onClose={() => setScheduleOpen(false)}
          onSaved={(next, words) => { replaceJob(next); setNotice(words); setScheduleOpen(false); }}
        />
      )}

      {askingBrief && job && (
        <NameBlockDialog
          title="What should it be about?"
          intro="One line is enough. It writes the draft from it and leaves it in Needs you for you to read: nothing is sent."
          nameLabel="In one line"
          namePlaceholder="Spring clean-ups, booking from the first week of April"
          askNote={false}
          confirmLabel="Write the draft"
          onSave={(brief) => void runNow(brief)}
          onClose={() => setAskingBrief(false)}
        />
      )}
    </OliverPageWrapper>
  );
}

export default ArgusAgentPage;
