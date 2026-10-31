// ArgusAgentPage — ARGUS → Agents → {ARION | SPARK | OLIVER | STELLA | ARGUS}
// (scope SCOPE_PLATFORM_AGENTS_2026-10-15 §2.5-2.6; contract ARGUS employees
// phase 1 §F.2 for the parts it keeps).
//
// One page per agent, the same page for all five (service keys
// argus_agent_arion … argus_agent_argus). It replaced, and deleted, the three
// employee pages (the web person, the marketer, the office administrator):
// their old links redirect here (ServiceRouter OLD_TEAM_PAGES).
//
//   Role cards  one per role (§2.1): On / Off, Ask me first | Automatic, the
//               next run and what it last changed; the gear opens its
//               settings (the drawer, ?job=). A role with no job yet is shown
//               as coming soon, never hidden.
//   Today       What I did (the last 7 days of runs, one line each, by role),
//               What needs you (the count and the first three), and What I
//               changed (each role's latest change, in the server's words)
//   Needs you   the cards, this agent only (each product's own activity
//               endpoint, ?waiting=1; each button calls that product's route)
//   History     every run of this agent's roles, newest first
//   What I know the Business Brief answers its live roles read, set or not
//               set, each linked to its box on Your business; for ARION also
//               what it has learned about your writing
//
// Held roles (verdict M8): while OLIVER is not switched on for the business (or
// the plan can't be read), oliver-api holds Customer Outreach and Scheduling.
// Each held role's card offers no Run it now and says why (agents[].held from
// GET /agents/settings, else /agents/activity's meta.holds); Needs you and
// History say it in one sentence above the list; a Run it now that comes back
// held is said in the warn tone, never as a green "nothing to do".
//
// The switch and the mode write ONE row (PUT /me/team/jobs/:key on
// platform-api) — the same row ARGUS → Workflows writes. OLIVER's follow-ups
// and crew suggestions are doors onto the switches OLIVER already has
// (components/argus/team/doors.ts).
//
// Keys, read tolerantly: platform-api is renaming web → arion, marketer →
// spark, office → oliver, and the old job keys into §2.1's roles. This page
// asks GET /me/team for the key the server knows the agent by, reads the rows
// of every agent that may still hold one of its roles (the Virtual Assistant's
// inquiry replies were SPARK's), and keeps only its own (lib/team.ts).
//
// Agents phase B: a role is a flow on the one engine. Each card opens its flow
// in the one builder ("Open the steps") and carries "What I changed" (the
// role's own changes with Undo, and a lock per setting: RoleChanges; a role
// switched where it lives, OLIVER's Customer Outreach, too). Needs
// you and History also read the engine: the held runs and runs of this agent's
// flows (lib/roleCard.ts isAgentFlow), so an agent's draft waits where the
// journeys' drafts do. ARGUS's Research role is the chat: its card opens
// ARGUS -> Ask ARGUS.
//
// Data: one load on arrival (GET /me/team, the agent's roles, its products'
// runs and settings, and the waiting items together), then each role's latest
// change; What I know's learned voice loads on its first open. No polling
// (convention_data_fetching).
//
// Back sits top left (convention_back_button_top_left) and pops one level: a
// role's drawer closes, otherwise it goes to ARGUS → Agents → Overview. The
// tab and the open role are in the URL, so the browser's Back does the same.
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { AlertTriangle, BookOpen, CalendarDays, CheckCircle2, ChevronLeft, Clock, Lightbulb, MessageSquare, X } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useOliverApi } from "../../hooks/useOliverApi";
import { useIsFounder } from "../../hooks/useIsFounder";
import { useProductAccess } from "../../hooks/useProductAccess";
import { featuresOf } from "../../lib/entitlements";
import { useArionTeam, useTeamApi } from "../../hooks/useTeam";
import { useFlowsApi } from "../../hooks/useFlows";
import { useNeedsYou } from "../../hooks/useNeedsYou";
import { OliverPageWrapper } from "../../components/OliverPageWrapper";
import { AgentRunHistoryPanel } from "../../components/agents/AgentRunHistoryPanel";
import { NameBlockDialog } from "../../builder/NameBlockDialog";
import { JobRow, type DoorView } from "../../components/argus/team/JobRow";
import { JobDrawer } from "../../components/argus/team/JobDrawer";
import { NeedsYouList } from "../../components/argus/team/NeedsYouList";
import { LearnedVoice } from "../../components/argus/team/LearnedVoice";
import { FlowsHistory, FlowsNeedsYou } from "../../components/flows/FlowsActivity";
import { ROLE_NOTE_RUNS, isAgentFlow, noFlowWords, offersSteps, roleFlowId, roleFlowSource, roleNextRunWords, roleRunNote } from "../../lib/roleCard";
import { ARGUS_AI_ROUTE, CHAT_ROLE_KEY } from "../../lib/askArgus";
import { ArionSetupPanel } from "../../components/argus/knowledge/ArionSetupPanel";
import { RoleKnowledgeModal, type KnowledgeTab } from "../../components/argus/knowledge/RoleKnowledgeModal";
import { ContentPlanModal } from "../../components/argus/knowledge/ContentPlanModal";
import { hasKnowledge, knowledgeRoleName } from "../../lib/agentKnowledge";
// The one builder, for a role's steps (loaded when a card opens it).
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
  AGENTS_OVERVIEW_ROUTE, AGENT_FEATURE_KEY, AGENT_JOB_HOMES, AGENT_NAME, AGENT_SOURCES, AGENT_TABS, agentLine, agentTrial,
  NOT_SWITCHED_ON_WORDS, trialWords,
  PLAN_PRICING_ROUTE, RUNS_PATHS, agentLoadWords, agentName, agentOfHold, agentOfJobView, agentOfRow, agentRow, agentStanding,
  holdLine, holdsFromSettings, mergeHolds, roleHold,
  agentTabFrom, belongsTo, briefFieldRoute, comingSoonWords, haltedLine, jobNameMap, knowFields, knownJobKeys,
  lastRunByJob, needCountWords, needsPlanWords, notBoughtWords, notOnTeamWords, productNotOwnedWords, relativeTime,
  roleCards, runNowCall, runNowFailure, runResult, runnerOfJob, sameRole, serverKeyFor, statusOfError, waitingByJob,
  whatIDid,
  type AgentKey, type AgentTab, type JobView, type NeedsSource, type TeamEmployee, type TeamJobChange,
} from "../../lib/team";

/** The keyword source, in words — the founder's knob, never a vendor's name. */
const KEYWORD_SOURCES: Array<{ value: string; label: string }> = [
  { value: "auto", label: "Pick for me" },
  { value: "ours", label: "Our keyword data (when the website's rank checks are on)" },
  { value: "se_ranking", label: "The earlier keyword tool (until it is switched off)" },
  { value: "rankmath", label: "The website's own search plugin" },
  { value: "none", label: "No keyword tool" },
];

type SettingsBySource = Partial<Record<NeedsSource, AgentSettingsResponse | null>>;

export function ArgusAgentPage({ agent }: { agent: AgentKey }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = agentTabFrom(params.get("tab"));
  const openJobKey = params.get("job");
  const isFounder = useIsFounder();
  const { payload } = useProductAccess(useLocation().pathname);
  const features = featuresOf(payload);
  const sources = AGENT_SOURCES[agent];

  const team = useTeamApi();
  const arion = useArionTeam();
  const spark = useSparkApi();
  const oliver = useOliverApi();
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
  const [changes, setChanges] = useState<Record<string, TeamJobChange | null | false>>({});
  // Each live role's run line (a skipped weekly start, today's share used), by job key.
  const [runNotes, setRunNotes] = useState<Record<string, string | null>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [pageAlert, setPageAlert] = useState<string | null>(null);
  // A Run it now that came back held: the warn tone, never green.
  const [pageHold, setPageHold] = useState<string | null>(null);
  const [doorBusy, setDoorBusy] = useState<string | null>(null);
  const [doorRefusal, setDoorRefusal] = useState<Record<string, string | null>>({});
  const [running, setRunning] = useState<string | null>(null);
  const [askingBrief, setAskingBrief] = useState<string | null>(null);
  const [voice, setVoice] = useState<ArionLearnedVoice | null>(null);
  const voiceAsked = useRef(false);
  // The role flow open in the builder ("Open the steps"), by its flow id.
  const [stepsFlow, setStepsFlow] = useState<string | null>(null);
  const [stepsBusy, setStepsBusy] = useState<string | null>(null);
  // ARION's Blog Posts and Social Media: the Playbook / Learnings panel and the month plan, by role key.
  const [knowledgeOpen, setKnowledgeOpen] = useState<{ role: string; tab: KnowledgeTab } | null>(null);
  const [planOpen, setPlanOpen] = useState<string | null>(null);
  // This agent's flows on the engine (Needs you, History): stable, so the lists read once.
  const onlyMine = useCallback((tags: string[]) => isAgentFlow(tags, agent), [agent]);

  const fns = useRef({ arion, spark, oliver });
  fns.current = { arion, spark, oliver };
  const flowsApi = useFlowsApi();
  const flowsRef = useRef(flowsApi);
  flowsRef.current = flowsApi;
  const ready = team.ready && arion.ready && spark.ready && oliver.ready;

  const setTab = (t: AgentTab) => setParams(t === "today" ? {} : { tab: t }, { replace: true });
  const openJob = (k: string) => setParams(tab === "today" ? { job: k } : { tab, job: k });
  const closeJob = () => setParams(tab === "today" ? {} : { tab });
  const back = () => (openJobKey ? closeJob() : navigate(AGENTS_OVERVIEW_ROUTE));

  /** One product's runs, read with its own client. */
  const runsFrom = useCallback(async (s: NeedsSource): Promise<AgentRunRow[]> => {
    const { arion: a, spark: sp, oliver: o } = fns.current;
    let payload: AgentRunsPayload | null;
    if (s === "arion") payload = await a.runs();
    else if (s === "spark") payload = (await sp.get<{ data: AgentRunsPayload }>(RUNS_PATHS.spark)).data;
    else payload = await o.get<AgentRunsPayload>(RUNS_PATHS.oliver);
    return payload?.rows || [];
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
      // Unknown, not "off".
      setRuleFlow(null);
    }
  }, []);

  /** Each role's latest change, in the server's words: read once its roles are known. */
  const loadChanges = useCallback(async (list: JobView[]) => {
    const live = list.filter((j) => j.state === "live");
    const settled = await Promise.allSettled(live.map((j) => team.changes(j.job_key)));
    const out: Record<string, TeamJobChange | null | false> = {};
    live.forEach((j, i) => {
      const r = settled[i];
      out[j.job_key] = r.status === "fulfilled" ? (r.value[0] || null) : false;
    });
    setChanges(out);
  }, [team]);

  /**
   * Each live role's run line, from its flow's newest History row (lib/roleCard.ts
   * roleRunNote). The page reads no engine runs of its own otherwise, so this is
   * the one added read: the role's flow (named by the view, else found by its
   * setting) and its last few runs.
   */
  const loadRunNotes = useCallback(async (list: JobView[]) => {
    const live = list.filter((j) => offersSteps(j));
    const settled = await Promise.allSettled(live.map(async (j) => {
      const id = roleFlowId(j) || (await flowsRef.current.settingFlow(roleFlowSource(j.job_key))).flow?.flow_id || null;
      return id ? roleRunNote(await flowsRef.current.runs(id, { limit: ROLE_NOTE_RUNS })) : null;
    }));
    const out: Record<string, string | null> = {};
    live.forEach((j, i) => {
      const r = settled[i];
      out[j.job_key] = r.status === "fulfilled" ? r.value : null;
    });
    setRunNotes(out);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      // GET /me/team says which key the server files the agent under, whether
      // the business has the product, and whether the agent is on the team. A
      // list that can't be read leaves those unknown (nothing is said either way).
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
      // The review ask's flow, wherever it hangs: its own row (old keys) or Customer Outreach (roleDoors).
      const ruleDoor = mine.flatMap((j) => roleDoors(j)).find((d) => d.kind === "oliver_rule");
      await Promise.all([
        ruleDoor?.rule_key ? loadRule(ruleDoor.rule_key) : Promise.resolve(),
        loadChanges(mine),
        loadRunNotes(mine),
      ]);
    } catch (err) {
      setLoadError(agentLoadWords(agent, err));
    } finally {
      setLoading(false);
    }
  }, [team, agent, loadRuns, loadSettings, loadRule, loadChanges, loadRunNotes]);

  useEffect(() => {
    if (!ready) return;
    void load();
  }, [ready, load]);

  // What I know → ARION's learned voice, read the first time the tab opens.
  useEffect(() => {
    if (!ready || tab !== "know" || agent !== "arion" || voiceAsked.current) return;
    voiceAsked.current = true;
    fns.current.arion.voice().then(setVoice).catch(() => setVoice(null));
  }, [ready, tab, agent]);

  // When the role list could not be read, the runs and waiting items still show, by the jobs this agent's roles run.
  const jobKeys = useMemo(() => (jobs.length ? jobs.map((j) => j.job_key) : knownJobKeys(agent)), [jobs, agent]);
  const jobNames = useMemo(() => jobNameMap(jobs), [jobs]);
  const myRows = useMemo(() => needs.rows.filter((r) => agentOfRow(r) === agent), [needs.rows, agent]);
  const myRuns = useMemo(() => (runs || []).filter((r) => belongsTo(r, jobKeys)), [runs, jobKeys]);
  const lastRun = useMemo(() => lastRunByJob(myRuns, jobKeys), [myRuns, jobKeys]);
  const waitingCount = useMemo(() => waitingByJob(myRows, jobKeys), [myRows, jobKeys]);
  const cards = useMemo(() => roleCards(agent, jobs), [agent, jobs]);

  const replaceJob = (next: JobView) => {
    setJobs((list) => list.map((j) => (j.job_key === next.job_key ? next : j)));
    // The switch or the mode was just written, so the role's newest change is new too:
    // read it again, or the card's "What it changed" line and the "What I changed" list
    // keep the old row until the page is reloaded (dev click, 15 Oct 2026).
    void team.changes(next.job_key)
      .then((rows) => setChanges((c) => ({ ...c, [next.job_key]: rows[0] || null })))
      .catch(() => undefined);
  };

  /** The stopped-itself line for a role, from its runner's product settings. */
  const haltedFor = (job: JobView) => {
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
  };

  // The plan answer about this agent: payload.agents (bought, allowed, needs), else the catalog's agent_<key> entry.
  const switchOn = payload?.agents?.[agent] || features?.[AGENT_FEATURE_KEY[agent]] || null;
  const row = agentRow(agent, listed) || (employee ? { ...employee } : null);
  const standing = agentStanding(agent, listed ? row : null, jobs, switchOn);
  // The two-week trial (scope §0): on until its date, then "Not switched on" with the contact line.
  const trial = agentTrial(switchOn);
  const notOwned = standing === "not_owned";

  /**
   * The doors onto the switches OLIVER already has: one per home the role
   * keeps a switch in (Customer Outreach: the quote and invoice follow-ups and
   * the review asks, each with its own switch and its own name).
   */
  const doorsFor = (job: JobView): DoorView[] => {
    const list = roleDoors(job);
    return list.map((door) => doorView(job, door, list.length > 1 ? doorLabel(door) : null));
  };

  /** One door onto the switch OLIVER already has. */
  const doorView = (job: JobView, door: NonNullable<JobView["door"]>, label: string | null): DoorView => {
    const id = `${job.job_key}|${doorId(door)}`;
    const part = label || job.display_name;
    const state = doorState(door, settings.oliver ?? null, ruleFlow);
    // A business without the product is told so, not that its switch "couldn't be read".
    const view = doorRowView(label ? { ...job, display_name: label } : job, state, notOwned ? productNotOwnedWords(agent) : null);
    const writeDoor = async (change: Parameters<typeof doorWrite>[1], done: string) => {
      const w = doorWrite(door, change);
      if (!w) return;
      setDoorBusy(id);
      setDoorRefusal((r) => ({ ...r, [id]: null }));
      try {
        if (w.method === "PUT") {
          const next = await fns.current.oliver.put<AgentSettingsResponse>(w.path, w.body);
          setSettings((s) => ({ ...s, oliver: next }));
          // OLIVER kept fewer reminder days than were typed: its sentence says which.
          const said = typeof next?.notice === "string" ? next.notice.trim() : "";
          if (said) { setNotice(`${done} ${said}`); return; }
        } else {
          await flowsRef.current.switchSetting(w.body as { source_ref: string; template_key: string; on: boolean });
          if (door.rule_key) await loadRule(door.rule_key);
        }
        setNotice(done);
      } catch (err) {
        setDoorRefusal((r) => ({ ...r, [id]: doorRefusalWords(err, job) }));
      } finally {
        setDoorBusy(null);
      }
    };
    return {
      label,
      state,
      row: view,
      busy: doorBusy === id,
      refusal: doorRefusal[id] || null,
      // OLIVER trims reminder days saved before the three-day cap on read too (fix round 5); its sentence shows on load, not only after a save.
      note: door.section === "qtc" && typeof settings.oliver?.notice === "string" && settings.oliver.notice.trim() ? settings.oliver.notice.trim() : null,
      onToggle: (enabled) => void writeDoor({ enabled }, enabled ? `Switched on: ${part}.` : `Switched off: ${part}.`),
      onKnob: (field, value) => void writeDoor({ knob: { field, value } }, `Saved: ${part}.`),
    };
  };

  const runNow = async (job: JobView, brief?: string) => {
    const call = runNowCall(job.job_key, brief);
    if (!call) return;
    if (call.asksBrief && !brief) { setAskingBrief(job.job_key); return; }
    setAskingBrief(null);
    setRunning(job.job_key);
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
      // A held run means the holds changed: read them again with the lists.
      await Promise.all([needs.reload(), loadRuns(), result.tone === "warn" ? loadSettings() : Promise.resolve()]);
    } catch (err) {
      // The runner's own refusal sentence; a fault (5xx) or a body that is not
      // the runner's words is one plain sentence, never the body.
      setPageAlert(runNowFailure(err));
    } finally {
      setRunning(null);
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

  /** "Open the steps": the role's flow, named by its view, else the flow its setting owns (GET /me/flows/by-source). */
  const openSteps = async (job: JobView) => {
    setPageAlert(null);
    setPageHold(null);
    let id = roleFlowId(job);
    if (!id) {
      setStepsBusy(job.job_key);
      try {
        id = (await flowsRef.current.settingFlow(roleFlowSource(job.job_key))).flow?.flow_id || null;
      } catch (err) {
        setPageAlert(`We couldn't open its steps just now. ${apiErrorMessage(err)}`);
        return;
      } finally {
        setStepsBusy(null);
      }
    }
    if (id) setStepsFlow(id);
    else setPageHold(`${job.display_name}: ${noFlowWords(job)}`);
  };

  // The display name is the product's name (scope §2.1), whatever an un-renamed server still calls the row.
  const name = AGENT_NAME[agent];
  const line = agentLine(agent, employee);
  const need = needCountWords(myRows.length);
  const openJobView = openJobKey ? jobs.find((j) => sameRole(j.job_key, openJobKey)) || null : null;
  const contentAgent = settings.arion?.agents?.find((a) => a.key === "content");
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
  // This agent's held roles: GET /agents/settings (agents[].held) and /agents/activity's meta.holds.
  const myHolds = mergeHolds(holdsFromSettings(settings.oliver?.agents), needs.holds).filter((h) => agentOfHold(h) === agent);
  const heldLine = holdLine(myHolds);
  const did = whatIDid(myRuns, Date.now(), jobNames);
  const know = knowFields(jobs);
  const changed = jobs
    .map((j) => ({ job: j, change: changes[j.job_key] }))
    .filter((c): c is { job: JobView; change: TeamJobChange } => !!c.change)
    .sort((a, b) => Date.parse(b.change.at) - Date.parse(a.change.at));
  const accent = productColor(agent);

  /** Playbook, Learnings and Plan next month (scope SCOPE_AGENT_KNOWLEDGE_AND_LEARNING §3.3). */
  const knowledgeButtons = (job: JobView) => {
    const btn = "inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50";
    return (
      <>
        <button type="button" onClick={() => setKnowledgeOpen({ role: job.job_key, tab: "playbook" })} className={btn} data-open-playbook={job.job_key} data-tour="role-playbook">
          <BookOpen className="h-3 w-3" />Playbook
        </button>
        <button type="button" onClick={() => setKnowledgeOpen({ role: job.job_key, tab: "learnings" })} className={btn} data-open-learnings={job.job_key} data-tour="role-learnings">
          <Lightbulb className="h-3 w-3" />What I&rsquo;ve learned
        </button>
        <button type="button" onClick={() => setPlanOpen(job.job_key)} className={btn} data-open-plan={job.job_key} data-tour="role-plan-next-month">
          <CalendarDays className="h-3 w-3" />Plan next month
        </button>
      </>
    );
  };

  const roleRow = (job: JobView) => {
    const call = runNowCall(job.job_key);
    const ch = changes[job.job_key];
    return (
      <JobRow
        key={job.job_key}
        job={job}
        onChanged={replaceJob}
        onNotice={setNotice}
        onOpen={() => openJob(job.job_key)}
        lastDidIso={lastRun[job.job_key] || null}
        needCount={waitingCount[job.job_key] || 0}
        halted={haltedFor(job)}
        onRunNow={call ? () => void runNow(job) : null}
        running={running === job.job_key}
        doors={doorsFor(job)}
        nextRun={roleNextRunWords(job)}
        changed={ch === false ? "we couldn't read it just now." : ch ? ch.words : null}
        held={roleHold(job.job_key, settings.oliver?.agents, myHolds)}
        onOpenSteps={offersSteps(job) && stepsBusy !== job.job_key ? () => void openSteps(job) : null}
        showChanges={job.state === "live"}
        runNote={runNotes[job.job_key] || null}
        extra={agent === "arion" && hasKnowledge(job.job_key) ? knowledgeButtons(job) : null}
      />
    );
  };

  return (
    <OliverPageWrapper title={name} loading={false} error={null}>
      <div className="mb-3">
        <button type="button" onClick={back} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900">
          <ChevronLeft className="h-3.5 w-3.5" />Back
        </button>
      </div>

      <header className="mb-4 border-l-4 pl-3" style={{ borderColor: accent }}>
        <h1 className="text-xl font-bold text-slate-900">{name}</h1>
        <p className="mt-0.5 text-sm text-slate-600">{line}</p>
        {need && (
          <button type="button" onClick={() => setTab("needs-you")} className="mt-1 text-xs font-semibold text-amber-800 underline">{need}</button>
        )}
      </header>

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

      {/* Set up ARION: from the owner's process document or a few questions (scope §3.3). */}
      {agent === "arion" && !loading && !loadError && !notOwned && standing !== "coming_soon" && (
        <ArionSetupPanel onSaved={() => void load()} onNotice={setNotice} />
      )}

      {/* The role cards: what each role is, whether it is on, and how it runs. */}
      {!loading && !loadError && (
        <section className="mb-5" aria-label="Roles" data-tour="agent-roles">
          <h2 className="mb-2 text-sm font-bold text-slate-900">Roles</h2>
          <div className="grid gap-3 lg:grid-cols-2">
            {cards.map((c) => {
              if (c.soon && c.key === CHAT_ROLE_KEY) {
                // Research is the chat (scope 2.6): its card opens it, it is never "coming soon".
                return (
                  <div key={c.key} className="rounded-xl bg-white p-4 ring-1 ring-slate-200" data-role-card={c.key}>
                    <span className="text-[15px] font-bold text-slate-900">{c.name}</span>
                    <p className="mt-0.5 text-xs text-slate-600">{c.line}</p>
                    <Link to={ARGUS_AI_ROUTE} className="mt-2 inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50" data-open-chat>
                      <MessageSquare className="h-3 w-3" />Open ARGUS AI
                    </Link>
                  </div>
                );
              }
              if (c.soon) {
                return (
                  <div key={c.key} className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200" data-role-soon={c.key}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[15px] font-bold text-slate-700">{c.name}</span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200">
                        <Clock className="h-3 w-3" />Coming soon
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">{c.line}</p>
                  </div>
                );
              }
              if (c.jobs.length === 1) return roleRow(c.jobs[0]);
              return (
                <div key={c.key} className="space-y-2 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200 lg:col-span-2">
                  <div className="px-1">
                    <span className="text-[15px] font-bold text-slate-900">{c.name}</span>
                    <p className="text-xs text-slate-600">{c.line}</p>
                  </div>
                  {c.jobs.map((j) => roleRow(j))}
                </div>
              );
            })}
          </div>

          {agent === "arion" && isFounder && contentAgent && (
            <section className="mt-3 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-300">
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
        </section>
      )}

      <div className="mb-4 flex flex-wrap gap-2" role="tablist">
        {AGENT_TABS.map((t) => (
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
          >
            {t.key === "needs-you" ? `Needs you (${myRows.length})` : t.label}
          </button>
        ))}
      </div>

      {!loading && tab === "today" && (
        <div className="grid gap-4 md:grid-cols-2">
          <section className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
            <h2 className="text-sm font-bold text-slate-900">What I did</h2>
            {runsError && !notOwned && <p className="mt-1 text-xs text-rose-700" role="alert">{runsError}</p>}
            {(!runsError || notOwned) && did.length === 0 && <p className="mt-1 text-xs text-slate-600">Nothing in the last 7 days.</p>}
            <ul className="mt-2 space-y-1.5">
              {did.map((d) => (
                <li key={d.id} className="flex justify-between gap-2 text-xs">
                  <span className="text-slate-800">{d.words}</span>
                  <span className="flex-shrink-0 text-[11px] text-slate-500">{relativeTime(d.at)}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
            <h2 className="text-sm font-bold text-slate-900">What needs you</h2>
            {needs.failures.map((f) => <p key={f.source} className="mt-1 text-xs text-rose-700" role="alert">{f.words}</p>)}
            <p className="mt-1 text-xs text-slate-600">
              {myRows.length === 0 ? "Nothing needs you right now." : `${myRows.length} waiting for you.`}
            </p>
            <ul className="mt-2 space-y-1.5">
              {myRows.slice(0, 3).map((r) => (
                <li key={`${r.agent}:${r.id}`}>
                  <button type="button" onClick={() => setTab("needs-you")} className="text-left text-xs font-semibold text-slate-800 underline">
                    {r.summary}
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-xl bg-white p-4 ring-1 ring-slate-200 md:col-span-2" data-what-i-changed>
            <h2 className="text-sm font-bold text-slate-900">What I changed</h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Each change to a role&rsquo;s settings, and who made it. Your rules on Your business never change by themselves.
            </p>
            {changed.length === 0 && <p className="mt-2 text-xs text-slate-600">Nothing has changed yet.</p>}
            <ul className="mt-2 space-y-1.5">
              {changed.map(({ job, change }) => (
                <li key={job.job_key} className="flex justify-between gap-2 text-xs">
                  <button type="button" onClick={() => openJob(job.job_key)} className="text-left text-slate-800">
                    <span className="font-semibold">{jobNames[job.job_key]}:</span> {change.words}
                  </button>
                  <span className="flex-shrink-0 text-[11px] text-slate-500">{relativeTime(change.at)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {!loading && tab === "needs-you" && (
        <FlowsNeedsYou
          only={onlyMine}
          words={{ title: `From ${name}'s steps`, empty: `Nothing from ${name}'s steps needs you right now.` }}
        />
      )}
      {!loading && tab === "needs-you" && (
        <NeedsYouList
          rows={myRows}
          failures={needs.failures}
          loading={needs.loading}
          jobNames={jobNames}
          onDecide={needs.decide}
          onRetry={() => void needs.reload()}
          holds={myHolds}
        />
      )}

      {!loading && tab === "history" && (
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
          <FlowsHistory only={onlyMine} words={{ title: `${name}'s steps`, empty: `${name}'s steps haven't run yet.` }} />
          <AgentRunHistoryPanel
            runs={runsPayload}
            loading={runs === null}
            defaultOpen
            emptyBody={notOwned
              ? productNotOwnedWords(agent)
              : `${agentName(agent)} hasn't done anything yet. Switch a role on, then press Run it now on its card.`}
          />
        </div>
      )}

      {!loading && !loadError && tab === "know" && (
        <div className="space-y-4">
          <section className="rounded-xl bg-white p-4 ring-1 ring-slate-200">
            <h2 className="text-sm font-bold text-slate-900">What I know about your business</h2>
            <p className="mt-0.5 text-xs text-slate-600">
              I only use what you saved on Your business. Anything we filled in for you is a suggestion until you press Save there.
              Your hard rules there (what never to say, names that stay private, work you won&rsquo;t take) never change by themselves.
            </p>
            {know.length === 0 && <p className="mt-2 text-xs text-slate-600">None of my roles read your business details yet.</p>}
            <ul className="mt-2 divide-y divide-slate-100">
              {know.map((f) => (
                <li key={f.field} className="flex items-center justify-between gap-2 py-1.5 text-xs">
                  <span className="text-slate-800">{f.label}</span>
                  <span className="flex items-center gap-3">
                    <span className={f.set ? "text-emerald-700" : "text-amber-800"}>{f.set ? "Set" : "Not set"}</span>
                    <Link to={briefFieldRoute(f.field)} className="font-semibold underline">Change it</Link>
                  </span>
                </li>
              ))}
            </ul>
          </section>
          {agent === "arion" && <LearnedVoice voice={voice} />}
        </div>
      )}

      {openJobView && (
        <JobDrawer
          job={openJobView}
          onClose={closeJob}
          onChanged={replaceJob}
          onNotice={setNotice}
          runs={myRuns.filter((r) => belongsTo(r, [openJobView.job_key]))}
          doors={doorsFor(openJobView)}
          loadChanges={team.changes}
        />
      )}

      {stepsFlow && (
        <Suspense fallback={null}>
          <FlowBuilderModal open flowId={stepsFlow} eyebrow={`ARGUS · ${name}`} product="argus" noun="workflow" onClose={() => setStepsFlow(null)} />
        </Suspense>
      )}

      {knowledgeOpen && (
        <RoleKnowledgeModal
          role={knowledgeOpen.role}
          roleName={jobNames[knowledgeOpen.role] || knowledgeRoleName(knowledgeOpen.role)}
          initialTab={knowledgeOpen.tab}
          onClose={() => setKnowledgeOpen(null)}
          onNotice={setNotice}
        />
      )}

      {planOpen && (
        <ContentPlanModal
          role={planOpen}
          roleName={jobNames[planOpen] || knowledgeRoleName(planOpen)}
          onClose={() => setPlanOpen(null)}
          onOpenNeedsYou={() => { setPlanOpen(null); setTab("needs-you"); void needs.reload(); }}
        />
      )}

      {askingBrief && (
        <NameBlockDialog
          title="What should it be about?"
          intro="One line is enough. It writes the draft from it and leaves it in Needs you for you to read — nothing is sent."
          nameLabel="In one line"
          namePlaceholder="Spring clean-ups, booking from the first week of April"
          askNote={false}
          confirmLabel="Write the draft"
          onSave={(brief) => {
            const job = jobs.find((j) => j.job_key === askingBrief);
            if (job) void runNow(job, brief);
          }}
          onClose={() => setAskingBrief(null)}
        />
      )}
    </OliverPageWrapper>
  );
}

export default ArgusAgentPage;
