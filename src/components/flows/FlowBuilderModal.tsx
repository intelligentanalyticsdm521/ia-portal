// FlowBuilderModal - the one visual builder for flows on the process-flow
// engine (SCOPE_PROCESS_FLOW_PLATFORM_2026-10-13, phase 1: SPARK journeys).
//
// The look is convention_flow_builder_look (Brandon, 13 Oct 2026): a modal, a
// top-down flow by default with a per-user left-to-right toggle, a Trigger
// card, one card per step with its icon and its product's color, a "+" on
// every arrow and every open outcome, forms (never a JSON box), Check and
// Switch on.
//
// Phase 4 (Brandon, 15 Oct 2026, from his production walk; tests T-FB1, T-FB4,
// T-FB5): the builder is laid out like every other builder (IadmBuilderPanes,
// the 19 Sep standard): LEFT the steps library and nothing else, grouped by
// what a step does (Triggers, Conditions, Messages, People and records,
// Agents, Timing and control; the product is only a tile's color and badge),
// MIDDLE the canvas, RIGHT the options of the selected thing (the Trigger, a
// step's form, or the journey's own settings when nothing is selected). A
// tile is clicked to add it: a trigger goes on the Trigger card and its
// settings open on the right at once; any other step lands at the "+" that
// was clicked last, else after the selected card, else at the end of the
// line. There is no pop-up or right-hand palette any more.
//
// How it works (the legacy journey editor for lumen.automation rows,
// components/spark/journeyFlow/*, was deleted in phase 3; this is the only
// builder):
//   - the flow is ONE definition (lib/flowDefinition.ts) saved whole with
//     PUT /me/flows/:id; changes are made on screen and Save writes them;
//   - the step list is GET /me/flows/catalog (never a list in this file); a
//     step the plan does not include shows "Needs <plan>" and cannot be added;
//   - a split has one lane per named outcome (opened / clicked / did not open),
//     laid out by flows/layout.ts layoutGraph;
//   - Check asks the server (POST validate); Switch on publishes a version and
//     lists the server's refusals when it says no;
//   - History lists each person's run, step by step, with Retry on a failed one;
//   - Enroll people adds the contacts of a list when the flow starts by hand.
//
// The Power Automate model (ARGUS Process Flow rescope, phase 1, 19 Oct 2026;
// Brandon: "send a campaign, then create an if statement off the step above it
// ... and say if opened or engaged branch"): a Condition card draws If yes / If
// no under it, a Switch one way per case and Anything else, each with its own
// +; selecting one opens its editor on the right (FlowConditionEditors.tsx:
// a value from the dynamic content picker, an operator for its type, a typed
// or step value, + Add a rule, Any / All, Decide after). Every text field has
// a Dynamic content button that puts a token ({{trigger.first_name}}) in it,
// shown as chips. A card's hover says what the step produces; History shows
// each step's outputs, the ones still to come marked. The four old split tiles
// are offered as Conditions already filled in (presets).
//
// Phase 3 (2026-10-15): the library lists every connector the catalog sends
// (ARION, STELLA and Custom beside SPARK, OLIVER and ARGUS), each step in its
// product's color, a step the plan does not include saying what it needs.
// The same builder also opens a WEBSITE CHAT workflow (prop `chat`): it reads
// and saves the playbook through LUMEN's as-flow route (lib/chatFlow.ts), its
// steps are the chat connector's, Check is the builder's own check and the
// save's refusal list; the chat's Live switch, links and paths stay on the
// Website chat card, and there is no History, Enroll or Switch on here (the
// chat runs on its own real-time runner).
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SendEmailStudio } from "./SendEmailStudio";
import {
  Plus, ArrowDown, ArrowRight, ShieldCheck, Save, Play, Pause, Trash2, X, History, UserPlus,
  CircleAlert, TriangleAlert, RotateCcw, Lock, Check,
} from "lucide-react";
import { sameDefinition, insertAfter, insertWords, lineEnd, ensureOneEnd, endIdOf, blankGoesToEnd, END_STEP_KEY, libraryGroupOf, LIBRARY_GROUPS, triggerWords, isBackgroundClick, catalogOffers } from "../../lib/flowDefinition";
import {
  CHANNEL_OPTIONS, channelList, fieldChoices, flowChoices, playbookChoices, fieldMin, fieldProblems, definitionFieldProblems,
} from "../../lib/flowDefinition";
import { IadmModal, IadmBuilderPanes, type IadmModalProduct } from "../IadmModal";
import { useFlowsApi } from "../../hooks/useFlows";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useStellaApi } from "../../hooks/useStellaApi";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { PlatformApiError, getBusinessProfile, type AddressTimeZone } from "../../lib/platformApi";
import { flowZoneWords } from "../../lib/businessProfileForm";
import {
  layoutGraph, slotPosition, NODE_W, NODE_H, RANK_GAP, type FlowDirection, type GraphPlaced,
} from "./layout";
import {
  catalogIndex, checkBanner, checkLines, checkSummary, connectorOf, journeyCampaignChoices, endReasonWords, enrollWords, errorsFromBody, fromFormValue,
  insertNode, missingRequired, nodeExits, personKeysFor, removeNode, runStatusWords, runSubjectWords, setExit, setNodeConfig, setStart,
  stepLock, stepStatusWords, stepSummary, tagToOffer, timeWords, toFormValue, toGraph, valueWords, visibleFields, WEEKDAYS,
  defaultConfig,
  type AbPairRow, type CampaignChoiceRow, type CatalogApp, type CatalogConnector, type CatalogStep, type FlowDefinition, type FlowNodeDef, type FlowRun, type FormField, type InsertAt,
} from "../../lib/flowDefinition";
import type { ApprovalPerson, FlowApproval, FlowDetail, FlowSummary } from "../../lib/flowsApi";
import { groupLock, connectionValue, heldAtDecision } from "../../lib/flowDefinition";
import { isClockTrigger } from "../../lib/flowDefinition";
import { approvalPersonWords, runDecisionWords } from "../../lib/flowsApi";
import { CHAT_AS_FLOW, hasOwnOutcomes, isAddable, localCheck, normalizeChatFlow, setNodeOutcomes, sparkErrorBody } from "../../lib/chatFlow";
import { CHAT_WF, type ChatPlaybookRow } from "../../lib/chatWorkflows";
import { nodeSummary, templateNameFor } from "../../lib/flowDefinition";
import { WEEKDAY_BOXES, weekdayList, HOLIDAYS, holidayList } from "../../lib/flowDefinition";
import {
  CONDITION_STEP, SWITCH_STEP, conditionPresets, presetConfig, producesWords, exitWords, dynamicGroups, outputLines, legacyAsCondition, legacyNodeAsCondition,
  sampleOutputs, outputOptionWords, defaultConditionConfig, defaultSwitchConfig, readLastSendInstead,
  type DynamicGroup,
} from "../../lib/flowConditions";
import { ConditionEditor, SwitchEditor, DynamicContent, ValuePicker } from "./FlowConditionEditors";
import { untilGroups } from "../../lib/flowConditions";
import {
  UNTIL_STEP, bodyExitOf, backWords, groupBoxes, innermostContainer, iterationWords, isContainer, STANDARD_RETRY_WORDS, listRefOf, listRefText,
} from "../../lib/flowLoops";
import type { InboundConnection } from "../../lib/webhookConnections";
import { inkOn, stepColor, stepIcon } from "./flowLook";
import { WORKFLOW_CONNECTED_APPS } from "../../config/featureFlags";
import {
  LIBRARY_CHIPS, appGroups, appLogo, catalogForChip, connectionRow, isAppConnector, outputsLine, withoutConnectedApps, type LibraryChip,
} from "../../lib/flowConnectedApps";
import { TONE } from "../../config/productTheme";
import { openBuilder } from "../../builder/builderOpen";
import { PhoneStop } from "../mobile/PhoneStop";
import { useIsPhone } from "../../hooks/useBreakpoint";
import { loadAllCampaigns } from "../../lib/campaignListRow";
import { customReportsPath } from "../../lib/customReportsHome";
import { useConfirmAutomatic } from "../ida/AutomaticWarning";

type Banner = { kind: "error" | "info"; text: string } | null;
/** What the right-hand pane shows. Nothing selected = the journey's own settings. */
type Panel =
  | { kind: "idle" }
  | { kind: "start" }
  | { kind: "step"; id: string }
  | { kind: "history" }
  | { kind: "enroll" };

interface Lookups {
  /** Every campaign row (names for summaries); the picker shows journeyCampaignChoices of these. */
  campaigns: CampaignChoiceRow[];
  abTests: AbPairRow[];
  lists: Array<{ id: number; name: string; contact_count?: number }>;
  tags: Array<{ id: number; name: string }>;
  /** Outbound webhook connections (Integrations -> Webhook connections; SPARK -> Webhooks). */
  webhooks: Array<{ id: number; name: string; is_active?: boolean }>;
  /** Inbound webhook connections (Integrations -> Webhook connections), for the Custom start. */
  connections: InboundConnection[];
  /** STELLA saved reports, for "Run a report and email it". */
  reports: Array<{ saved_report_id: string; name: string }>;
  /** SPARK's email templates (the business's own first, then the system ones), so a "Send an email" card names its template, never its key. */
  templates: Array<{ template_key: string; name: string }>;
  /** The business's own tools a website chat step can run. */
  tools: Array<{ action_id: string; name: string; status?: string }>;
  /** The business's flows (GET /me/flows), for "start another workflow"; the picker lists only switched-on ones, never this one. */
  flows: Array<Pick<FlowSummary, "flow_id" | "name" | "status">>;
  /** The website chat workflows (LUMEN GET /chat/playbooks, the Website chat card's list), for "run a chat playbook". */
  playbooks: Array<Pick<ChatPlaybookRow, "playbook_id" | "name" | "status" | "site_label">>;
  /** The flow open in the builder, so "start another workflow" never offers it. */
  selfFlowId: string | null;
}

const PAD = 40;
const LOOP = 36;
const DIR_KEY = "iadm.flows.builder.direction";
function readDirection(): FlowDirection {
  try { return window.localStorage.getItem(DIR_KEY) === "LR" ? "LR" : "TB"; } catch { return "TB"; }
}
function writeDirection(d: FlowDirection) {
  try { window.localStorage.setItem(DIR_KEY, d); } catch { /* private window: the toggle still works for this visit */ }
}

type Pt = { x: number; y: number };
function cubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
}

/** Where along a card's edge an exit leaves: one exit from the middle, n exits spread evenly. */
function along(slot: number, count: number): number {
  return count <= 1 ? 0.5 : (slot + 1) / (count + 1);
}

function edgeShape(a: Pt, b: Pt, dir: FlowDirection, back: boolean, at: number, nudge: number): { d: string; mid: Pt; label: Pt } {
  let p0: Pt, p1: Pt, p2: Pt, p3: Pt;
  if (back) {
    if (dir === "TB") {
      p0 = { x: a.x + NODE_W, y: a.y + NODE_H / 2 }; p3 = { x: b.x + NODE_W, y: b.y + NODE_H / 2 };
      const out = Math.max(p0.x, p3.x) + LOOP + nudge;
      p1 = { x: out, y: p0.y }; p2 = { x: out, y: p3.y };
    } else {
      p0 = { x: a.x + NODE_W / 2, y: a.y + NODE_H }; p3 = { x: b.x + NODE_W / 2, y: b.y + NODE_H };
      const out = Math.max(p0.y, p3.y) + LOOP + nudge;
      p1 = { x: p0.x, y: out }; p2 = { x: p3.x, y: out };
    }
  } else if (dir === "TB") {
    p0 = { x: a.x + NODE_W * at + nudge, y: a.y + NODE_H }; p3 = { x: b.x + NODE_W / 2, y: b.y };
    const my = (p0.y + p3.y) / 2;
    p1 = { x: p0.x, y: my }; p2 = { x: p3.x, y: my };
  } else {
    p0 = { x: a.x + NODE_W, y: a.y + NODE_H * at + nudge }; p3 = { x: b.x, y: b.y + NODE_H / 2 };
    const mx = (p0.x + p3.x) / 2;
    p1 = { x: mx, y: p0.y }; p2 = { x: mx, y: p3.y };
  }
  return {
    d: `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`,
    mid: cubic(p0, p1, p2, p3, 0.5),
    label: cubic(p0, p1, p2, p3, 0.25),
  };
}

function openExitPoint(n: Pt, dir: FlowDirection, at: number): Pt {
  return dir === "TB"
    ? { x: n.x + NODE_W * at, y: n.y + NODE_H + RANK_GAP / 2 }
    : { x: n.x + NODE_W + RANK_GAP / 2, y: n.y + NODE_H * at };
}

function dateWords(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

type FlowBuilderModalProps = Parameters<typeof FlowBuilderCanvas>[0];

/**
 * THE PHONE STOP (9 Nov 2026, SCOPE_ARGUS_RUNS_THE_BUSINESS section 5): the
 * canvas is for a tablet or computer. On a phone the workflow list stays (on
 * and off, History) and opening one shows "Open this on a tablet or computer"
 * (lib/phoneStop.ts) instead of the canvas.
 */
export function FlowBuilderModal(props: FlowBuilderModalProps) {
  const isPhone = useIsPhone();
  if (props.open && isPhone) return <PhoneStop title="Workflow Builder" subtitle={props.eyebrow || null} noun="workflow" onBack={props.onClose} />;
  return <FlowBuilderCanvas {...props} />;
}

function FlowBuilderCanvas({ open, flowId, onClose, onChanged, eyebrow = "Workflow", product = "spark", noun = "workflow", chat, notice = null }: {
  open: boolean;
  flowId: string | null;
  /** A website chat workflow to open instead of a flow (read and saved through LUMEN's as-flow route). */
  chat?: { playbookId: string } | null;
  onClose: () => void;
  /** Called with the flow after it is saved, switched on or paused. */
  onChanged?: (flow: FlowDetail) => void;
  /** The small line above the title ("SPARK · Workflow", "ARGUS · Workflow"). */
  eyebrow?: string;
  /** Whose menu opened it: the modal's accent ("oliver" from OLIVER -> Workflows). */
  product?: IadmModalProduct;
  /** What the screen calls it: "workflow" everywhere but website chat. */
  noun?: string;
  /** A line from the screen that opened it, shown over the canvas (an accepted suggestion's left-out steps). */
  notice?: string | null;
}) {
  const flows = useFlowsApi();
  const spark = useSparkApi();
  const stella = useStellaApi();
  const [flow, setFlow] = useState<FlowDetail | null>(null);
  const [def, setDef] = useState<FlowDefinition | null>(null);
  const [name, setName] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [approvalRequired, setApprovalRequired] = useState(false);
  const confirmAutomatic = useConfirmAutomatic();
  const [reentry, setReentry] = useState<"once" | "always">("once");
  const [dirty, setDirty] = useState(false);
  const [catalog, setCatalog] = useState<CatalogConnector[]>([]);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<Banner>(null);
  const [direction, setDirection] = useState<FlowDirection>(readDirection);
  const [panel, setPanel] = useState<Panel>({ kind: "idle" });
  // The "+" clicked last: where the next tile from the library lands. null = after the selected card, else the end of the line.
  const [insertAt, setInsertAt] = useState<InsertAt | null>(null);
  // Brandon, 19 Oct 2026: "I hit the plus button and it does nothing ... this
  // should be asking me what I want to do." 20 Oct: "Two panes aren't needed."
  // A + turns the LEFT pane into "What do you want to do?" (pick mode); the
  // step picked lands at that +, and the left pane goes back to Steps.
  const [picker, setPicker] = useState(false);
  const [check, setCheck] = useState<ReturnType<typeof checkLines> | null>(null);
  const [timeZone, setTimeZone] = useState<string | null>(null);
  const [addressZone, setAddressZone] = useState<AddressTimeZone | null>(null);
  const [lookups, setLookups] = useState<Lookups>({ campaigns: [], abTests: [], lists: [], tags: [], webhooks: [], connections: [], reports: [], templates: [], tools: [], flows: [], playbooks: [], selfFlowId: null });
  const isChat = !!chat;
  const chatId = chat?.playbookId ?? null;
  const [tagOffer, setTagOffer] = useState<string | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const index = useMemo(() => catalogIndex(catalog), [catalog]);

  // The workflow builder owns the screen while it is open: Ask ARGUS (the chat
  // bubble and its panel) steps aside, as it does for the other builders (D-172;
  // found 21 Oct 2026 when the bubble's Open landed on a workflow and stayed over it).
  useEffect(() => (open ? openBuilder() : undefined), [open]);

  // A website chat workflow: the playbook as a flow, with its own step list.
  useEffect(() => {
    if (!open || !chatId || !spark.ready) return;
    let cancelled = false;
    setLoading(true); setBanner(null); setCheck(null); setPanel({ kind: "idle" }); setInsertAt(null); setDirty(false); setTagOffer(null);
    spark.get<unknown>(CHAT_AS_FLOW(chatId))
      .then((body) => {
        if (cancelled) return;
        const c = normalizeChatFlow(body, chatId);
        setFlow(chatAsDetail(c.playbook_id, c.name, c.live, c.definition));
        setDef(c.definition); setName(c.name); setTags([]);
        setCatalog(c.catalog); setCatalogError(null);
      })
      .catch((err) => { if (!cancelled) setBanner({ kind: "error", text: `This chat workflow could not be loaded. ${apiErrorMessage(err)}` }); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [open, chatId, spark]);

  // Load the flow, the step list and the business's time zone together.
  useEffect(() => {
    if (!open || !flowId || isChat || !flows.ready) return;
    let cancelled = false;
    setLoading(true); setBanner(null); setCheck(null); setPanel({ kind: "idle" }); setInsertAt(null); setDirty(false); setTagOffer(null);
    (async () => {
      const [f, c, tz] = await Promise.allSettled([
        flows.get(flowId),
        flows.catalog({ apps: WORKFLOW_CONNECTED_APPS }),
        (async () => { const bp = await getBusinessProfile(await flows.params()); return { saved: bp.profile?.timeZone ?? null, fromAddress: bp.timeZoneFromAddress ?? null }; })(),
      ]);
      if (cancelled) return;
      if (f.status === "fulfilled") {
        // 21 Oct 2026: one End on the canvas, always (a flow saved before has none, or several).
        setFlow(f.value); setDef(ensureOneEnd(f.value.definition)); setName(f.value.name); setTags(f.value.tags);
        setApprovalRequired(f.value.approval_required); setReentry(f.value.reentry);
      } else {
        setBanner({ kind: "error", text: `This workflow could not be loaded. ${apiErrorMessage(f.reason)}` });
      }
      if (c.status === "fulfilled") { setCatalog(WORKFLOW_CONNECTED_APPS ? c.value : withoutConnectedApps(c.value)); setCatalogError(null); }
      else setCatalogError(`The list of steps could not be loaded, so steps cannot be added. ${apiErrorMessage(c.reason)}`);
      setTimeZone(tz.status === "fulfilled" ? tz.value.saved : null);
      setAddressZone(tz.status === "fulfilled" ? tz.value.fromAddress : null);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [open, flowId, isChat, flows]);

  // The lists the forms pick from (SPARK's campaigns, lists and tags). A chat's steps pick none of them.
  useEffect(() => {
    if (!open || !spark.ready || isChat) return;
    // A list that does not load leaves its picker empty and says so (never a silent blank).
    setLookupError(null);
    const failed = (what: string) => (err: unknown) => setLookupError(`${what} could not be loaded, so its picker is empty. ${apiErrorMessage(err)}`);
    // Every page of campaigns, not LUMEN's first 25 (13 Nov 2026): a campaign past the 25th could not be picked.
    loadAllCampaigns<Lookups["campaigns"][number]>(spark.get).then((rows) => setLookups((l) => ({ ...l, campaigns: rows }))).catch(failed("Your campaigns"));
    spark.get<{ data: Lookups["lists"] }>("/api/v1/lists").then((r) => setLookups((l) => ({ ...l, lists: r?.data || [] }))).catch(failed("Your lists"));
    spark.get<{ data: Lookups["tags"] }>("/api/v1/tags").then((r) => setLookups((l) => ({ ...l, tags: r?.data || [] }))).catch(failed("Your tags"));
    // Which campaigns are the B half of an A/B test, so the picker lists only A. Not fatal: without it the "(B)" names still drop.
    spark.get<{ data: Lookups["abTests"] }>("/api/v1/ab-tests").then((r) => setLookups((l) => ({ ...l, abTests: r?.data || [] }))).catch(() => null);
    spark.get<{ data: Lookups["webhooks"] }>("/api/v1/webhook-subscriptions").then((r) => setLookups((l) => ({ ...l, webhooks: r?.data || [] }))).catch(failed("Your webhooks"));
    // Names for the "Send an email" cards (14 Nov 2026). Not fatal: without them a card reads "Sends a saved email template".
    spark.get<{ items?: Lookups["templates"] }>("/api/v1/email-templates?include_inactive=true").then((r) => setLookups((l) => ({ ...l, templates: r?.items || [] }))).catch(() => null);
  }, [open, spark, isChat]);

  // The pickers only some steps need, loaded when the step list has such a field.
  const needsField = useCallback((t: FormField["type"]) => catalog.some((c) => c.steps.some((s) => s.form.some((f) => f.type === t))), [catalog]);
  useEffect(() => {
    if (!open || !flows.ready || !needsField("webhook_in")) return;
    flows.connections().then((rows) => setLookups((l) => ({ ...l, connections: rows })))
      .catch((err) => setLookupError(`Your incoming webhook connections could not be loaded, so their picker is empty. ${apiErrorMessage(err)}`));
  }, [open, flows, needsField]);
  useEffect(() => {
    if (!open || !stella.ready || !needsField("stella_report")) return;
    stella.getFull<{ data: Lookups["reports"] }>("/reporting/saved").then((r) => setLookups((l) => ({ ...l, reports: r?.data || [] })))
      .catch((err) => setLookupError(`Your saved reports could not be loaded, so their picker is empty. ${apiErrorMessage(err)}`));
  }, [open, stella, needsField]);
  useEffect(() => {
    if (!open || !spark.ready || !needsField("tool")) return;
    spark.get<{ data: Lookups["tools"] }>(CHAT_WF.actions).then((r) => setLookups((l) => ({ ...l, tools: r?.data || [] })))
      .catch((err) => setLookupError(`Your tools could not be loaded, so their picker is empty. ${apiErrorMessage(err)}`));
  }, [open, spark, needsField]);
  // Phase 4: "start another workflow" picks from the business's flows; "run a chat playbook" from its website chat workflows.
  useEffect(() => {
    if (!open || !flows.ready || !needsField("flow")) return;
    flows.list().then((rows) => setLookups((l) => ({ ...l, flows: rows })))
      .catch((err) => setLookupError(`Your workflows could not be loaded, so their picker is empty. ${apiErrorMessage(err)}`));
  }, [open, flows, needsField]);
  useEffect(() => {
    if (!open || !spark.ready || !needsField("playbook")) return;
    spark.get<{ data?: Lookups["playbooks"] }>(CHAT_WF.playbooks).then((r) => setLookups((l) => ({ ...l, playbooks: r?.data || [] })))
      .catch((err) => setLookupError(`Your chat playbooks could not be loaded, so their picker is empty. ${apiErrorMessage(err)}`));
  }, [open, spark, needsField]);
  useEffect(() => { setLookups((l) => (l.selfFlowId === (flowId ?? null) ? l : { ...l, selfFlowId: flowId ?? null })); }, [flowId]);

  const layout = useMemo(
    () => (def ? layoutGraph(toGraph(def, index), direction, { entryId: def.entry, rankOffset: 1 }) : null),
    [def, index, direction],
  );
  const placed = useMemo(() => {
    const m = new Map<string, GraphPlaced<string, FlowNodeDef>>();
    if (layout) for (const n of [...layout.nodes, ...layout.orphans]) m.set(n.id, n);
    return m;
  }, [layout]);

  function change(next: FlowDefinition) { setDef(next); setDirty(true); setCheck(null); }
  function chooseDirection(d: FlowDirection) { setDirection(d); writeDirection(d); }

  const isActive = flow?.status === "active";
  // An active journey keeps running its published version; a saved draft that differs is not live until it is applied.
  const draftDiffers = Boolean(isActive && def && flow?.published_definition && !sameDefinition(def, ensureOneEnd(flow.published_definition)));
  const startStep = def ? index.get(def.start.step_key) : undefined;
  const campaignName = useCallback((id: unknown) => lookups.campaigns.find((c) => String(c.id) === String(id))?.name ?? null, [lookups.campaigns]);
  // Names for the card lines: "Adds them to Spring list", "Puts them into "Win back"", "Runs the chat playbook "Book a visit"".
  const summaryNames = useMemo(() => ({
    campaign: campaignName,
    list: (id: unknown) => lookups.lists.find((r) => String(r.id) === String(id))?.name ?? null,
    flow: (id: unknown) => lookups.flows.find((f) => String(f.flow_id).toLowerCase() === String(id).toLowerCase())?.name ?? null,
    playbook: (id: unknown) => lookups.playbooks.find((p) => String(p.playbook_id) === String(id))?.name ?? null,
    template: (key: unknown) => templateNameFor(lookups.templates, key),
  }), [campaignName, lookups.lists, lookups.flows, lookups.playbooks, lookups.templates]);

  async function run(what: string, fn: () => Promise<void>): Promise<boolean> {
    setBusy(true); setBanner(null);
    try { await fn(); return true; }
    catch (err) { setBanner({ kind: "error", text: `${what} did not work. ${apiErrorMessage(err)}` }); return false; }
    finally { setBusy(false); }
  }

  async function saveChat(): Promise<boolean> {
    if (!chatId || !def) return false;
    setBusy(true); setBanner(null);
    try {
      const body = await spark.put<unknown>(CHAT_AS_FLOW(chatId), { definition: def, name: name.trim() || flow?.name });
      const c = normalizeChatFlow(body, chatId);
      setFlow(chatAsDetail(c.playbook_id, c.name, c.live, def));
      setDirty(false);
      setBanner({ kind: "info", text: c.live ? "Saved. Visitors get the new steps from their next message." : "Saved. The chat is off, so visitors see it once it is switched on." });
      return true;
    } catch (err) {
      const refused = errorsFromBody(sparkErrorBody(err));
      if (refused && refused.errors.length) {
        setCheck(checkLines(refused, def, index));
        setBanner({ kind: "error", text: "It was not saved. Fix what the check lists above the canvas, then save again." });
      } else {
        setBanner({ kind: "error", text: `Saving did not work. ${apiErrorMessage(err)}` });
      }
      return false;
    } finally { setBusy(false); }
  }

  async function saveNow(): Promise<boolean> {
    if (isChat) return saveChat();
    if (!flow || !def) return false;
    return run("Saving", async () => {
      const saved = await flows.save(flow.flow_id, { name: name.trim() || flow.name, tags, definition: def, approval_required: approvalRequired, reentry });
      setFlow({ ...saved, definition: def });
      setDirty(false);
      onChanged?.(saved);
      const stillOld = saved.status === "active" && saved.published_definition && !sameDefinition(def, ensureOneEnd(saved.published_definition));
      setBanner({ kind: "info", text: stillOld ? `Saved as a draft. The ${noun} keeps running version ${saved.published_version ?? 1} until you apply the changes.` : "Saved." });
    });
  }

  /**
   * A number out of its limits (0 review stars, 400 days) is listed above the
   * canvas and stops Check and Switch on here: it never reaches the server.
   */
  function stopOnFieldProblems(what: string): boolean {
    if (!def) return false;
    const errors = definitionFieldProblems(def, index);
    if (!errors.length) return false;
    setCheck(checkLines({ errors, warnings: [] }, def, index));
    setBanner({ kind: "error", text: `${what}: fix the numbers the check lists above the canvas first.` });
    return true;
  }

  async function runCheck() {
    if (!flow || !def) return;
    if (stopOnFieldProblems("Not checked")) return;
    if (isChat) {
      // The builder's own check; a save then asks the server for its list too.
      const lines = checkLines(localCheck(def, index), def, index);
      setCheck(lines);
      setBanner(checkBanner(lines.lines));
      return;
    }
    // Check only checks: the unsaved draft goes to the server's validate and nothing is stored (Save is Save's job).
    await run("Checking", async () => {
      const r = await flows.validate(flow.flow_id, def);
      const lines = checkLines(r, def, index);
      setCheck(lines);
      setBanner(checkBanner(lines.lines));
    });
  }

  async function switchOn() {
    if (!flow || !def) return;
    if (stopOnFieldProblems("Not switched on")) return;
    if (dirty && !(await saveNow())) return;
    setBusy(true); setBanner(null);
    try {
      const f = await flows.activate(flow.flow_id);
      setFlow({ ...f, definition: def });
      onChanged?.(f);
      setCheck(null);
      setBanner({ kind: "info", text: `This ${noun} is on (version ${f.published_version ?? 1}). People who enter it start at the first step.` });
    } catch (err) {
      const refused = err instanceof PlatformApiError ? errorsFromBody(err.body) : null;
      if (refused && refused.errors.length) {
        setCheck(checkLines(refused, def, index));
        setBanner({ kind: "error", text: "It was not switched on. Fix what the check lists above the canvas, then try again." });
      } else {
        setBanner({ kind: "error", text: `Switching it on did not work. ${apiErrorMessage(err)}` });
      }
    } finally { setBusy(false); }
  }

  async function pauseIt() {
    if (!flow) return;
    await run("Pausing", async () => {
      const f = await flows.pause(flow.flow_id);
      setFlow({ ...f, definition: def || f.definition });
      onChanged?.(f);
      setBanner({ kind: "info", text: "Paused. Nobody moves on until it is switched back on." });
    });
  }

  /** Where the next tile from the library lands: the "+" clicked last, else after the selected card, else the end of the line. */
  const target: InsertAt | null = def
    ? insertAt ?? (panel.kind === "step" ? insertAfter(def, panel.id, index) : lineEnd(def, index))
    : null;

  /** A tile under Triggers: it goes on the Trigger card and its settings open on the right at once (T-FB1). */
  function pickTrigger(step: CatalogStep) {
    if (!def) return;
    if (stepLock(step).locked) return;
    if (step.step_key !== def.start.step_key) change(setStart(def, step.step_key, defaultConfig(step.form)));
    setPanel({ kind: "start" });
    // An outside app has no Workflows menu of its own, so its step never offers one.
    if (isAppStep(step)) setTagOffer(null); else setTagOffer(isChat ? null : tagToOffer(tags, step));
  }

  /** Any other tile: added where `target` says, then selected so its form is on the right. */
  function addStep(step: CatalogStep) {
    if (!def || !target) return;
    if (stepLock(step).locked) return;
    const r = insertNode(def, target, step);
    // 21 Oct 2026: a new Condition or Switch checks the step directly above it.
    const pre = step.step_key === CONDITION_STEP ? defaultConditionConfig(r.def, r.id, index)
      : step.step_key === SWITCH_STEP ? defaultSwitchConfig(r.def, r.id, index) : null;
    change(pre ? setNodeConfig(r.def, r.id, { ...r.def.nodes.find((n) => n.id === r.id)?.config, ...pre }) : r.def);
    setPanel({ kind: "step", id: r.id });
    setInsertAt(null);
    setPicker(false);
    if (r.detached) setBanner({ kind: "info", text: "An end has nothing after it, so what came after this spot is now under Not connected. Connect it or delete it." });
    // A chat workflow is not a flow in a product's menu, so it never asks to show elsewhere.
    // An outside app has no Workflows menu of its own, so its step never offers one.
    if (isAppStep(step)) setTagOffer(null); else setTagOffer(isChat ? null : tagToOffer(tags, step));
  }

  /** A preset (an old split tile): a Condition already filled in, added where `target` says. */
  function addPreset(legacy: CatalogStep) {
    const cond = index.get(CONDITION_STEP);
    if (!def || !target || !cond || stepLock(cond).locked) return;
    const r = insertNode(def, target, cond);
    change(setNodeConfig(r.def, r.id, { ...presetConfig(legacy.step_key, def, target) }));
    setPanel({ kind: "step", id: r.id });
    setInsertAt(null);
    setPicker(false);
  }

  function selectStep(id: string) { setPanel({ kind: "step", id }); setInsertAt(null); setPicker(false); }
  function selectTrigger() { setPanel({ kind: "start" }); setInsertAt(null); setPicker(false); }
  function closePanel() { setPanel({ kind: "idle" }); setInsertAt(null); setPicker(false); }
  /** A click on the empty canvas (the gray background, never a card, a + or a line) closes the selection so the journey's own settings show again. */
  function onCanvasBackground(e: { target: unknown; currentTarget: unknown }) { if (isBackgroundClick(e)) closePanel(); }

  function deleteStep(id: string) {
    if (!def) return;
    const r = removeNode(def, id, index);
    change(r.def);
    closePanel();
    if (r.detached.length) setBanner({ kind: "info", text: "Deleted. The other outcomes of that split are now under Not connected; connect them or delete them." });
  }

  function wire(at: InsertAt, to: string | null) {
    if (!def) return;
    const r = setExit(def, at, to);
    if (!r.ok) { setBanner({ kind: "error", text: r.error }); return; }
    change(r.def);
  }

  if (!open) return null;

  const header = (
    <span className="inline-flex items-center gap-2">
      <span className="truncate">{name || flow?.name || "Workflow"}</span>
      {flow && (
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${isActive ? TONE.ok.pill : TONE.warn.pill}`} data-flow-state={isActive ? "active" : "paused"}>
          {isChat ? (isActive ? "Live" : "Off") : isActive ? "Active" : "Paused"}
        </span>
      )}
      {dirty && <span className="text-[11px] font-normal text-slate-500">Not saved yet</span>}
      {!dirty && draftDiffers && <span className={`text-[11px] font-normal ${TONE.warn.text}`}>Draft changes not applied</span>}
    </span>
  );

  // Canvas geometry
  const canvasW = (layout?.width || NODE_W) + PAD * 2 + LOOP * 2 + 60;
  const canvasH = (layout?.height || NODE_H) + PAD * 2 + LOOP * 2 + 60;
  const offX = direction === "TB" ? Math.round((canvasW - (layout?.width || NODE_W)) / 2) : PAD + LOOP;
  const offY = direction === "TB" ? PAD + LOOP : Math.round((canvasH - (layout?.height || NODE_H)) / 2);
  const startPos = slotPosition(0, 0, direction);
  const startCard = { x: startPos.x + offX, y: startPos.y + offY };
  const at = (n: GraphPlaced<string, FlowNodeDef>): Pt => ({ x: n.x + offX, y: n.y + offY });
  const firstNode = def?.entry ? placed.get(def.entry) : undefined;

  const pairCount = new Map<string, number>();
  const shaped = (layout?.edges || []).map((e) => {
    const key = `${e.from}>${e.to}`;
    const k = pairCount.get(key) || 0;
    pairCount.set(key, k + 1);
    const a = placed.get(e.from)!, b = placed.get(e.to)!;
    const node = a.data;
    const count = nodeExits(node, index.get(node.step_key)).length;
    return { e, shape: edgeShape(at(a), at(b), direction, e.back, along(e.slot, count), k * 12) };
  });

  const openExits: Array<{ fromId: string; exit: string; p: Pt; label: string | null }> = [];
  if (def && layout) {
    const ids = new Set(def.nodes.map((n) => n.id));
    const hasEnd = !!endIdOf(def);
    const inner = innermostContainer(def);
    for (const n of layout.nodes) {
      const exits = nodeExits(n.data, index.get(n.data.step_key));
      exits.forEach((x, slot) => {
        if (x.to && ids.has(x.to)) return;
        // 21 Oct 2026: drawn as a line into the one End (its own + is on that line).
        if (!x.to && hasEnd && blankGoesToEnd(def, n.data, x.label, inner)) return;
        // Phase 3: a "+" with nothing after it inside a loop or a group says the workflow goes back there.
        const back = x.label === "next" || !(isContainer(n.data.step_key) && x.label === bodyExitOf(n.data.step_key)) ? backWords(def, n.id) : null;
        openExits.push({ fromId: n.id, exit: x.label, p: openExitPoint(at(n), direction, along(slot, exits.length)), label: x.label === "next" ? back : `${exitWords(n.data, x.label) || valueWords(x.label)}${back && x.label !== "next" ? ` (${back.toLowerCase()})` : ""}` });
      });
    }
  }

  const selected = panel.kind === "step" && def ? def.nodes.find((n) => n.id === panel.id) || null : null;
  const zoneWords = flowZoneWords(timeZone, addressZone);

  // A flow has a trigger once its start step is one the catalog knows. With one, a + never offers
  // another trigger; without one, the Triggers group on the left is the way in.
  const hasTrigger = !!startStep;
  /** An outside app's start or step (QuickBooks): it belongs to no product's Workflows menu, so it never offers one. */
  const isAppStep = (step: CatalogStep) => isAppConnector(connectorOf(catalog, step.connector_key));
  /** A step's Connection row, "Check again": the step list is read again, so a connection made in the other tab shows. */
  async function recheckApps() {
    try { setCatalog(await flows.catalog({ apps: WORKFLOW_CONNECTED_APPS })); setCatalogError(null); }
    catch (err) { setCatalogError(`The list of steps could not be loaded again. ${apiErrorMessage(err)}`); }
  }
  /** A + pressed: the left pane asks what goes there. */
  function openPicker(at: InsertAt) { setInsertAt(at); setPicker(true); }
  /** Back to Steps: the pending + is dropped; the right pane stays as it was. */
  function backToSteps() { setPicker(false); setInsertAt(null); }

  // LEFT: one list, two modes. "steps" = the library (every group, adds where the header says);
  // "pick" = "What do you want to do?" for the + pressed, no triggers once the flow has one.
  const library = (
    <StepsLibrary catalog={catalog} busy={busy || loading || !def} currentStart={def?.start.step_key} apps={WORKFLOW_CONNECTED_APPS && !isChat}
      mode={picker && def ? "pick" : "steps"} hideTriggers={picker && hasTrigger} onBack={backToSteps}
      where={def && target ? insertWords(target, def, index) : ""} onPick={addStep} onPickTrigger={pickTrigger} onPreset={addPreset} />
  );

  // RIGHT: the options of the selected thing (the Trigger, a step, History, Enroll), or the journey's own settings.
  const inspector = (
    <div className="flex h-full flex-col" data-flow-panel={panel.kind}>
      {panel.kind === "start" && def && (
        <TriggerPanel def={def} step={startStep} lookups={lookups} zoneWords={zoneWords} onClose={closePanel}
          flowId={flow?.flow_id ?? null} isActive={!!isActive} unsaved={dirty || draftDiffers}
          onChange={(key, config) => change(setStart(def, key, config))} />
      )}
      {panel.kind === "step" && selected && def && (
        <StepPanel key={selected.id} node={selected} def={def} index={index} lookups={lookups} zoneWords={zoneWords} noun={noun}
          app={connectorOf(catalog, index.get(selected.step_key)?.connector_key || "")?.app} onRecheck={recheckApps}
          onClose={closePanel}
          onConfig={(cfg) => change(setNodeConfig(def, selected.id, cfg))}
          onReplace={(next) => change(next)}
          onOutcomes={(labels, renamed) => change(setNodeOutcomes(def, selected.id, labels, renamed))}
          onWire={(exit, to) => wire({ fromId: selected.id, exit }, to)}
          onDelete={() => deleteStep(selected.id)} />
      )}
      {panel.kind === "history" && flow && (
        <HistoryPanel flowId={flow.flow_id} def={def} index={index} approvalRequired={approvalRequired} onClose={closePanel} />
      )}
      {panel.kind === "enroll" && flow && (
        <EnrollPanel flowId={flow.flow_id} lists={lookups.lists} isActive={!!isActive} onClose={closePanel} />
      )}
      {(panel.kind === "idle" || (panel.kind === "step" && !selected)) && def && isChat && (
        <ChatSettingsPanel name={name} onName={(v) => { setName(v); setDirty(true); }} />
      )}
      {(panel.kind === "idle" || (panel.kind === "step" && !selected)) && def && !isChat && (
        <SettingsPanel noun={noun} name={name} onName={(v) => { setName(v); setDirty(true); }}
          reentry={reentry} onReentry={(v) => { setReentry(v); setDirty(true); }}
          approvalRequired={approvalRequired} onApproval={(v) => void (async () => {
            // Unticking "Ask me before each day's emails go out" lets the day's emails go on their own:
            // IDA's warning first (Brandon, 16 Nov 2026; lib/automaticWarning.ts).
            if (approvalRequired && !v && !(await confirmAutomatic({ what: name || "This workflow's emails", kind: "flow_approval", id: flow?.flow_id ?? null, product: "spark" }))) return;
            setApprovalRequired(v); setDirty(true);
          })()}
          def={def} onDef={change} tagNames={lookups.tags.map((t) => t.name)} />
      )}
    </div>
  );

  return (
    <IadmModal open={open} onClose={onClose} product={product} eyebrow={eyebrow} title={header} size="builder">
      <div className="flex h-full min-h-0 flex-col">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2">
          <div className="inline-flex overflow-hidden rounded border border-slate-300" role="group" aria-label="Layout direction">
            <button type="button" title="Steps run down the page" onClick={() => chooseDirection("TB")}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs ${direction === "TB" ? "bg-slate-900 text-white" : "bg-white text-slate-700 hover:bg-slate-100"}`}>
              <ArrowDown className="h-3.5 w-3.5" /> Top to bottom
            </button>
            <button type="button" title="Steps run across the page" onClick={() => chooseDirection("LR")}
              className={`inline-flex items-center gap-1 border-l border-slate-300 px-2.5 py-1 text-xs ${direction === "LR" ? "bg-slate-900 text-white" : "bg-white text-slate-700 hover:bg-slate-100"}`}>
              <ArrowRight className="h-3.5 w-3.5" /> Left to right
            </button>
          </div>
          {!isChat && <div className="flex flex-wrap items-center gap-1" data-flow-tags aria-label="Shows under">
            <span className="text-[11px] text-slate-500">Shows under:</span>
            {tags.map((t, i) => (
              <span key={t} className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-300">
                {connectorOf(catalog, t)?.display_name || valueWords(t)} Workflows
                {i > 0 && (
                  <button type="button" aria-label={`Stop showing this under ${connectorOf(catalog, t)?.display_name || t}`} title="Stop showing it there"
                    onClick={() => { setTags(tags.filter((x) => x !== t)); setDirty(true); }} className="text-slate-400 hover:text-slate-700">
                    <X className="h-3 w-3" />
                  </button>
                )}
              </span>
            ))}
          </div>}
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {!isChat && (
              <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm" disabled={!flow} onClick={() => setPanel({ kind: "history" })} title="Who went through it and what each step did">
                <History className="h-3.5 w-3.5" /> History
              </button>
            )}
            {!isChat && def?.start.step_key.endsWith("start_manual") && (
              <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm" disabled={!flow} onClick={() => setPanel({ kind: "enroll" })} title={`Add the people on a list to this ${noun}`}>
                <UserPlus className="h-3.5 w-3.5" /> Enroll people
              </button>
            )}
            <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm" disabled={busy || loading || !flow} onClick={() => { void runCheck(); }}
              title={isChat ? "Check that every step is connected and has what it needs" : "Check that every step is connected and has what it needs"}>
              <ShieldCheck className="h-3.5 w-3.5" /> Check
            </button>
            <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm" disabled={busy || loading || !flow || !dirty} onClick={() => { void saveNow(); }} title="Save the changes">
              <Save className="h-3.5 w-3.5" /> Save
            </button>
            {!isChat && draftDiffers && !dirty && (
              <button type="button" className="spark-btn spark-btn-accent spark-btn-sm" disabled={busy || loading || !flow} onClick={() => { void switchOn(); }}
                title="Publish the saved changes so people go through the new version" data-flow-apply="true">
                <Play className="h-3.5 w-3.5" /> Apply changes
              </button>
            )}
            {!isChat && (
              <button type="button" className={`spark-btn spark-btn-sm ${isActive ? "spark-btn-secondary" : "spark-btn-accent"}`} disabled={busy || loading || !flow}
                onClick={() => { void (isActive ? pauseIt() : switchOn()); }}
                title={isActive ? "Stop moving people through it" : "Save, check and start moving people through it"}>
                {isActive ? <><Pause className="h-3.5 w-3.5" /> Pause</> : <><Play className="h-3.5 w-3.5" /> Switch on</>}
              </button>
            )}
          </div>
        </div>

        {banner && (
          <div role={banner.kind === "error" ? "alert" : "status"}
            className={`flex items-start gap-2 border-b px-4 py-2 text-sm ${banner.kind === "error" ? `${TONE.bad.box} ${TONE.bad.border}` : `${TONE.ok.box} ${TONE.ok.border}`}`}>
            <span className="flex-1">{banner.text}</span>
            <button type="button" aria-label="Dismiss" title="Dismiss" onClick={() => setBanner(null)} className="text-current opacity-60 hover:opacity-100"><X className="h-4 w-4" /></button>
          </div>
        )}
        {notice && <div role="status" className={`border-b px-4 py-2 text-sm ${TONE.warn.box} ${TONE.warn.border}`} data-flow-notice>{notice}</div>}
        {catalogError && <div role="alert" className={`border-b px-4 py-2 text-sm ${TONE.bad.box} ${TONE.bad.border}`}>{catalogError}</div>}
        {lookupError && <div role="alert" className={`border-b px-4 py-2 text-xs ${TONE.warn.box} ${TONE.warn.border}`} data-flow-lookup-error>{lookupError}</div>}
        {tagOffer && (
          <div className={`flex flex-wrap items-center gap-2 border-b px-4 py-2 text-sm ${TONE.info.box} ${TONE.info.border}`} data-flow-tag-offer={tagOffer}>
            <span className="flex-1">Also show this under {connectorOf(catalog, tagOffer)?.display_name || valueWords(tagOffer)} Workflows?</span>
            <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm" onClick={() => { setTags([...tags, tagOffer]); setDirty(true); setTagOffer(null); }}>Yes, show it there</button>
            <button type="button" className={`text-xs underline ${TONE.info.text}`} onClick={() => setTagOffer(null)}>No</button>
          </div>
        )}
        {check && check.lines.length > 0 && (
          <div className="max-h-32 overflow-y-auto border-b border-slate-200 bg-white px-4 py-2" data-flow-check>
            <div className="mb-1 text-xs font-semibold text-slate-700" data-flow-check-summary>{checkSummary(check.lines)}</div>
            <ul className="space-y-0.5">
              {check.lines.map((l, i) => (
                <li key={i}>
                  <button type="button" disabled={!l.nodeId} onClick={() => l.nodeId && (l.nodeId === "start" ? selectTrigger() : selectStep(l.nodeId))}
                    className={`inline-flex items-start gap-1.5 text-left text-xs ${l.level === "error" ? TONE.bad.text : TONE.warn.strong} ${l.nodeId ? "hover:underline" : ""}`}>
                    {l.level === "error" ? <CircleAlert className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" /> : <TriangleAlert className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />}
                    {l.text}
                  </button>
                  {l.fix?.kind === "use_last_send" && l.nodeId && def && (
                    <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm ml-2" data-flow-fix="use_last_send"
                      onClick={() => { change(readLastSendInstead(def, l.nodeId as string, (l.fix as { node: string }).node)); setBanner({ kind: "info", text: "It reads The last email sent now: whichever email this person got. Save to keep the change." }); }}>
                      Use The last email sent
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="min-h-0 flex-1">
          <IadmBuilderPanes pane={library} inspector={inspector} inspectorWidth={360}>
          {/* MIDDLE: the canvas */}
          <div className="relative h-full min-w-0 overflow-auto bg-slate-50" data-flow-canvas data-direction={direction} onClick={onCanvasBackground}>
            {loading || !def ? (
              <div className="p-10 text-center text-sm text-slate-500">{loading ? (isChat ? "Loading the chat..." : "Loading the workflow...") : ""}</div>
            ) : (
              <div className="flex min-h-full min-w-full" data-flow-background="outer" onClick={onCanvasBackground}>
                <div className={`relative ${direction === "TB" ? "mx-auto" : "my-auto"}`} style={{ width: canvasW, height: canvasH }} data-flow-background="inner" onClick={onCanvasBackground}>
                  {/* Phase 3: a box around the steps inside each Apply to each, Do until and Group */}
                  {def && layout && groupBoxes(def, (id) => { const n = placed.get(id); return n ? at(n) : null; }, { w: NODE_W, h: NODE_H }, index).map((b) => (
                    <div key={`g${b.id}`} className={`pointer-events-none absolute rounded-xl border-2 border-dashed ${b.kind === "scope" ? "border-slate-300 bg-slate-100/60" : "border-slate-400 bg-white/50"}`}
                      style={{ left: b.x, top: b.y, width: b.w, height: b.h }} data-flow-group={b.id} data-flow-group-kind={b.kind}>
                      <span className="absolute left-2 top-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">{b.label}</span>
                    </div>
                  ))}
                  <svg className="pointer-events-none absolute inset-0" width={canvasW} height={canvasH} aria-hidden="true">
                    {firstNode && <path d={edgeShape(startCard, at(firstNode), direction, false, 0.5, 0).d} fill="none" className="stroke-slate-400" strokeWidth={1.5} pointerEvents="stroke" data-flow-line="start" />}
                    {shaped.map(({ e, shape }, i) => (
                      <path key={i} d={shape.d} fill="none" strokeWidth={1.5} strokeDasharray={e.back ? "6 5" : undefined} pointerEvents="stroke" data-flow-line={`${e.from}>${e.to}`}
                        className={e.label === "next" ? "stroke-slate-400" : e.slot === 0 ? TONE.ok.line : TONE.info.line} />
                    ))}
                  </svg>

                  {/* The Trigger card (T-FB1): what starts it, in words; click it for its settings on the right */}
                  <button type="button" onClick={selectTrigger} data-flow-start={def.start.step_key} data-flow-trigger="true"
                    title={`What starts this. Click to change${producesWords(startStep, def.start.config) ? `\n${producesWords(startStep, def.start.config)}` : ""}`}
                    data-flow-produces={producesWords(startStep, def.start.config) || undefined}
                    className={`absolute z-20 flex items-start gap-2 rounded-lg border-2 bg-white px-3 py-2 text-left shadow-sm hover:shadow ${check?.errorIds.has("start") ? TONE.bad.focusBorder : panel.kind === "start" ? "border-slate-900" : "border-dashed border-slate-400"}`}
                    style={{ left: startCard.x, top: startCard.y, width: NODE_W, height: NODE_H }}>
                    {(() => {
                      const Icon = stepIcon(def.start.step_key, "start");
                      const color = stepColor(startStep, catalog);
                      return (
                        <span className={`mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${color ? inkOn(color) : "bg-slate-600 text-white"}`} style={color ? { background: color } : undefined}>
                          <Icon className="h-4 w-4" />
                        </span>
                      );
                    })()}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-1">
                        <span className="block text-sm font-semibold text-slate-900">Trigger</span>
                        <span className="flex-shrink-0 text-[10px] font-semibold text-slate-400">Click to change</span>
                      </span>
                      <span className="line-clamp-2 text-[11px] leading-snug text-slate-600" data-flow-trigger-words>
                        {startStep ? triggerWords(startStep, def.start.config) : "Pick a trigger on the left"}
                      </span>
                    </span>
                  </button>

                  {/* No trigger yet (a new journey): no + after the empty Trigger card; the Triggers group on the left is the way in. */}
                  {/* 21 Oct 2026: the End is always there, so the line from the Trigger gets its + once a trigger is picked. */}
                  {hasTrigger && (
                    <PlusButton p={firstNode ? edgeShape(startCard, at(firstNode), direction, false, 0.5, 0).mid : openExitPoint(startCard, direction, 0.5)}
                      size={firstNode ? "sm" : "md"} active={!!insertAt && insertAt.fromId === null}
                      title={firstNode ? "Insert a step on this line" : "Add the first step"} disabled={busy || !catalog.length}
                      onClick={() => openPicker({ fromId: null, exit: "next" })} />
                  )}

                  {shaped.map(({ e, shape }, i) => (
                    <div key={`l${i}`}>
                      {e.label !== "next" && (
                        <span className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded bg-white px-1 text-[10px] font-bold uppercase text-slate-700" data-flow-line-label
                          style={{ left: shape.label.x, top: shape.label.y }}>{exitWords(placed.get(e.from)?.data, e.label) || valueWords(e.label)}</span>
                      )}
                      {/* Smaller than the plus under a card, so the two are never taken for each other (dev click 14 Oct 21:50Z). */}
                      {/* 21 Oct 2026: a line into the one End is where a path's next step goes, so its + is the full-size one. */}
                      <PlusButton p={shape.mid} size={e.to === endIdOf(def) ? "md" : "sm"} disabled={busy || !catalog.length}
                        title={e.to === endIdOf(def) ? (e.label === "next" ? "Add a step before the End" : `Add a step for "${exitWords(placed.get(e.from)?.data, e.label) || valueWords(e.label)}"`) : "Insert a step on this line"}
                        from={e.from} exit={e.label}
                        active={!!insertAt && insertAt.fromId === e.from && insertAt.exit === e.label}
                        onClick={() => openPicker({ fromId: e.from, exit: e.label })} />
                    </div>
                  ))}

                  {openExits.map((o) => (
                    <PlusButton key={`o${o.fromId}${o.exit}`} p={o.p} disabled={busy || !catalog.length} label={o.label || undefined}
                      title={o.label ? `Add a step for "${o.label}"` : "Add the next step"}
                      active={!!insertAt && insertAt.fromId === o.fromId && insertAt.exit === o.exit}
                      onClick={() => openPicker({ fromId: o.fromId, exit: o.exit })} />
                  ))}

                  {layout && [...layout.nodes, ...layout.orphans].map((n) => (
                    <NodeCard key={n.id} node={n.data} pos={at(n)} step={index.get(n.data.step_key)} catalog={catalog} homeTag={tags[0]}
                      selected={panel.kind === "step" && panel.id === n.id} orphan={!layout.nodes.includes(n)}
                      problem={check?.errorIds.has(n.id) ? "error" : check?.warningIds.has(n.id) ? "warning" : undefined}
                      summary={def ? nodeSummary(n.data, def, index, summaryNames) : stepSummary(index.get(n.data.step_key), n.data.config, summaryNames)}
                      onClick={() => selectStep(n.id)} />
                  ))}
                  {layout && layout.orphans.length > 0 && (() => {
                    const p = at(layout.orphans[0]);
                    return <div className="absolute text-[11px] font-semibold uppercase tracking-wide text-slate-500" style={{ left: p.x, top: p.y - 18 }}>Not connected</div>;
                  })()}
                </div>
              </div>
            )}
          </div>
          </IadmBuilderPanes>
        </div>
      </div>
    </IadmModal>
  );
}

/** "md" = the plus under a card or an open outcome; "sm" = the plus on a line between two cards. */
export const PLUS_SIZES = { md: "h-6 min-w-6 px-1", sm: "h-4 min-w-4 px-0" } as const;

/** A "+" marks where the next tile from the library lands; the one clicked last is filled in. */
function PlusButton({ p, onClick, title, disabled, label, size = "md", active = false, from, exit }: { p: Pt; onClick: () => void; title: string; disabled?: boolean; label?: string; size?: keyof typeof PLUS_SIZES; active?: boolean; from?: string; exit?: string }) {
  return (
    <button type="button" onClick={onClick} title={title} aria-label={title} disabled={disabled} data-flow-plus={size} data-flow-plus-active={active ? "1" : undefined} aria-pressed={active}
      data-flow-plus-from={from} data-flow-plus-exit={exit}
      className={`absolute z-10 inline-flex ${PLUS_SIZES[size]} -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-0.5 whitespace-nowrap rounded-full border shadow-sm transition disabled:opacity-50 ${active ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-600 hover:border-slate-500 hover:text-slate-900"}`}
      style={{ left: p.x, top: p.y }}>
      <Plus className={size === "sm" ? "h-2.5 w-2.5" : "h-3.5 w-3.5"} />
      {label && <span className="pr-0.5 text-[10px] font-semibold uppercase">{label}</span>}
    </button>
  );
}

function NodeCard({ node, pos, step, catalog, homeTag, selected, orphan, problem, summary, onClick }: {
  node: FlowNodeDef; pos: Pt; step: CatalogStep | undefined; catalog: CatalogConnector[]; homeTag: string | undefined;
  selected: boolean; orphan: boolean; problem?: "error" | "warning"; summary: string; onClick: () => void;
}) {
  const Icon = stepIcon(node.step_key, step?.kind);
  const color = stepColor(step, catalog);
  const lock = step ? stepLock(step) : null;
  const ring = problem === "error" ? `ring-2 ${TONE.bad.focus}` : problem === "warning" ? `ring-2 ${TONE.warn.focus}` : "";
  // A step another product owns carries that product's badge (an OLIVER task in a SPARK journey).
  const connector = step ? connectorOf(catalog, step.connector_key) : undefined;
  // An outside app's step (QuickBooks): the app's own lettermark is its mark, so it carries no product badge.
  const logo = connector?.app ? appLogo(connector.app.key) : null;
  const cross = step && !logo && step.connector_key !== homeTag && step.connector_key !== "global" && step.connector_key !== "custom"
    ? connector?.display_name || null : null;
  return (
    <button type="button" onClick={onClick} data-flow-node={node.id} data-step-key={node.step_key}
      className={`absolute z-20 flex items-start gap-2 rounded-lg border-2 border-slate-200 bg-white px-3 py-2 text-left shadow-sm transition hover:shadow ${orphan ? "border-dashed" : ""} ${ring}`}
      style={{ left: pos.x, top: pos.y, width: NODE_W, height: NODE_H, borderColor: selected && color ? color : undefined }}
      title={step ? `${step.display_name}: ${summary}${producesWords(step, node.config) ? `\n${producesWords(step, node.config)}` : ""}` : "This step is not in the list any more"}
      data-flow-produces={producesWords(step, node.config) || undefined}>
      {logo ? <AppLogo logo={logo} size="lg" /> : (
        <span className={`mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${color ? inkOn(color) : "bg-slate-600 text-white"}`} style={color ? { background: color } : undefined}>
          <Icon className="h-4 w-4" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1">
          <span className="block truncate text-sm font-semibold text-slate-900">{step?.display_name || "Unknown step"}</span>
          {cross && (
            <span className="flex-shrink-0 rounded px-1 text-[9px] font-bold uppercase text-slate-800" data-flow-badge={step?.connector_key}
              style={{ boxShadow: `inset 0 0 0 1.5px ${color || "currentColor"}` }}>{cross}</span>
          )}
        </span>
        <span className={`block truncate text-xs ${lock?.locked ? TONE.warn.text : "text-slate-500"}`}>{lock?.locked ? lock.words : summary}</span>
      </span>
    </button>
  );
}

/** An outside app's lettermark (the Integrations hub's logo: "qb" on QuickBooks green). */
function AppLogo({ logo, size = "sm" }: { logo: { text: string; bg: string }; size?: "sm" | "lg" }) {
  return (
    <span aria-hidden="true" data-app-logo={logo.text}
      className={`flex flex-shrink-0 items-center justify-center rounded-md font-bold ${inkOn(logo.bg)} ${size === "lg" ? "mt-0.5 h-8 w-8 text-xs" : "h-6 w-6 text-[10px]"}`}
      style={{ background: logo.bg }}>{logo.text}</span>
  );
}

function PanelHead({ title, onClose }: { title: ReactNode; onClose: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <div className="text-sm font-semibold text-slate-900">{title}</div>
      <button type="button" onClick={onClose} title="Close" aria-label="Close" className="spark-btn spark-btn-icon"><X className="h-4 w-4" /></button>
    </div>
  );
}

/**
 * LEFT: the steps library (T-FB4, T-FB5). Every step the catalog sends, grouped
 * by what it does (LIBRARY_GROUPS), the product only as the tile's color and
 * badge. A trigger tile goes on the Trigger card; any other tile is added
 * where the header says. A locked tile says the plan it needs and cannot be
 * picked; a whole group the plan leaves out says so in its header.
 * mode "pick" (a + was pressed, 20 Oct 2026): the same list headed "What do you
 * want to do?", where the pick lands, and Back to Steps.
 */
function StepsLibrary({ catalog, busy, currentStart, where, onPick, onPickTrigger, onPreset, mode = "steps", onBack, hideTriggers = false, apps = false }: {
  catalog: CatalogConnector[]; busy: boolean; currentStart: string | undefined; where: string;
  onPick: (s: CatalogStep) => void; onPickTrigger: (s: CatalogStep) => void; onPreset?: (s: CatalogStep) => void;
  mode?: "steps" | "pick"; onBack?: () => void; hideTriggers?: boolean;
  /** Connected apps (25 Nov 2026, mockup screen 7): the chip row and the outside apps' groups. Off = the list exactly as it was. */
  apps?: boolean;
}) {
  const picking = mode === "pick";
  const [q, setQ] = useState("");
  const [chip, setChip] = useState<LibraryChip>("all");
  const needle = q.trim().toLowerCase();
  // The grouped tiles are IDA's own steps: the chip narrows them; an outside app's rows are never tiles.
  const ida = (apps ? catalogForChip(catalog, chip) : catalog).filter((c) => !isAppConnector(c));
  const appList = apps && (chip === "all" || chip === "apps") ? appGroups(catalog, q) : [];
  // The catalog's rows, never a list of this file's own; the chat's hidden rule row stays out, and so
  // does a row the catalog says cannot be added now (inactive, coming soon).
  const tiles = ida.flatMap((c) => c.steps.filter((s) => catalogOffers(s) && ((s.kind === "start" && !hideTriggers) || isAddable(s))).map((s) => ({ s, c })));
  // The old split tiles a Condition replaced: offered under Conditions as a Condition already filled in.
  const condition = catalog.flatMap((c) => c.steps).find((s) => s.step_key === CONDITION_STEP);
  const presets = onPreset && condition && catalogOffers(condition)
    ? ida.flatMap((c) => conditionPresets(c.steps).map((s) => ({ s, c }))).filter(({ s, c }) => !needle || `${s.display_name} ${s.description} ${c.display_name}`.toLowerCase().includes(needle))
    : [];
  // The Condition and the Switch lead the Conditions group: every question is one of them now.
  const first = (s: CatalogStep) => (s.step_key === CONDITION_STEP ? 0 : s.step_key === SWITCH_STEP ? 1 : 2);
  const groups = LIBRARY_GROUPS
    .map((g) => ({ g, tiles: tiles.filter(({ s, c }) => libraryGroupOf(s) === g.key && (!needle || `${s.display_name} ${s.description} ${c.display_name}`.toLowerCase().includes(needle))).sort((a, b) => first(a.s) - first(b.s)) }))
    .filter((x) => x.tiles.length > 0 || (x.g.key === "conditions" && presets.length > 0));
  return (
    <div className="p-3" data-flow-library={mode}>
      <div className="mb-2">
        {picking && onBack && (
          <button type="button" onClick={onBack} data-flow-library-back className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:underline">
            &larr; Back to Steps
          </button>
        )}
        <div className="text-sm font-semibold text-slate-900" data-flow-library-title>{picking ? "What do you want to do?" : "Steps"}</div>
        <div className="text-[11px] text-slate-500" data-flow-library-where>{where ? `The next step goes ${where}.` : "Click a step to add it."}</div>
      </div>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search steps" aria-label="Search steps"
        className="mb-3 w-full rounded border border-slate-300 px-2 py-1.5 text-sm focus:border-slate-500 focus:outline-none" />
      {apps && (
        <div className="-mx-1 mb-3 flex gap-1 overflow-x-auto whitespace-nowrap px-1 pb-1" style={{ scrollbarWidth: "none" }} role="tablist" aria-label="Which steps to list" data-library-chips>
          {LIBRARY_CHIPS.map((c) => (
            <button key={c.key} type="button" role="tab" aria-selected={chip === c.key} onClick={() => setChip(c.key)} data-library-chip={c.key} data-on={chip === c.key ? "1" : undefined}
              className={`flex-shrink-0 rounded-full border px-2 py-1 text-[11px] font-semibold ${chip === c.key ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"}`}>
              {c.label}
            </button>
          ))}
        </div>
      )}
      {groups.length === 0 && appList.length === 0 && <div className="text-xs text-slate-500">{catalog.length ? (needle || !apps ? `No step matches "${q}".` : "Nothing here yet.") : "The list of steps has not loaded."}</div>}
      {groups.map(({ g, tiles: rows }) => {
        const groupLocked = groupLock(rows.map((r) => r.s));
        return (
          <div key={g.key} className="mb-3" data-library-group={g.key}>
            <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500" title={g.blurb}>
              {g.label}
              {groupLocked && (
                <span className={`ml-auto inline-flex items-center gap-1 normal-case tracking-normal ${TONE.warn.text}`} data-library-group-lock={g.key}>
                  <Lock className="h-3 w-3" />{groupLocked}
                </span>
              )}
            </div>
            <div className="space-y-1">
              {rows.map(({ s, c }) => {
                const Icon = stepIcon(s.step_key, s.kind);
                const color = stepColor(s, catalog);
                const lock = stepLock(s);
                const isTrigger = s.kind === "start";
                const on = isTrigger && s.step_key === currentStart;
                const badge = c.product_key ? c.display_name : null;
                return (
                  <button key={s.step_key} type="button" disabled={busy || (lock.locked && !on)} onClick={() => (isTrigger ? onPickTrigger(s) : onPick(s))}
                    data-library-step={s.step_key} data-locked={lock.locked ? "1" : undefined} data-current={on ? "1" : undefined} aria-pressed={on || undefined}
                    title={lock.words || (isTrigger ? `${s.description} Click to put it on the Trigger card.` : `${s.description} Click to add it.`)}
                    className={`flex w-full items-start gap-2 rounded border px-2 py-1.5 text-left hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 ${on ? "border-slate-900 bg-slate-50" : "border-slate-200"}`}>
                    <span className={`mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full ${color ? inkOn(color) : "bg-slate-600 text-white"}`} style={color ? { background: color } : undefined}>
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1">
                        <span className="block truncate text-sm font-medium text-slate-900">{s.display_name}</span>
                        {badge && (
                          <span className="flex-shrink-0 rounded px-1 text-[9px] font-bold uppercase text-slate-800" data-library-badge={c.connector_key}
                            style={{ boxShadow: `inset 0 0 0 1.5px ${color || "currentColor"}` }}>{badge}</span>
                        )}
                        {on && <Check className="h-3.5 w-3.5 flex-shrink-0 text-slate-900" aria-label="On the Trigger card" />}
                      </span>
                      <span className="block text-xs text-slate-500">{s.description}</span>
                      {lock.words && (
                        <span className={`mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold ${lock.locked ? TONE.warn.text : "text-slate-500"}`}>
                          {lock.locked && <Lock className="h-3 w-3" />}{lock.words}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
              {g.key === "conditions" && presets.map(({ s, c }) => {
                const Icon = stepIcon(CONDITION_STEP, "split");
                const color = condition ? stepColor(condition, catalog) : null;
                const lock = condition ? stepLock(condition) : { locked: false, words: null };
                return (
                  <button key={`preset-${s.step_key}`} type="button" disabled={busy || lock.locked} onClick={() => onPreset?.(s)}
                    data-library-preset={s.step_key} title={`${s.description} Adds a Condition already filled in, which you can change.`}
                    className="flex w-full items-start gap-2 rounded border border-dashed border-slate-300 px-2 py-1.5 text-left hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60">
                    <span className={`mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full ${color ? inkOn(color) : "bg-slate-600 text-white"}`} style={color ? { background: color } : undefined}>
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1">
                        <span className="block truncate text-sm font-medium text-slate-900">{s.display_name}</span>
                        {c.product_key && <span className="flex-shrink-0 rounded px-1 text-[9px] font-bold uppercase text-slate-800" style={{ boxShadow: `inset 0 0 0 1.5px ${stepColor(s, catalog) || "currentColor"}` }}>{c.display_name}</span>}
                      </span>
                      <span className="block text-xs text-slate-500">A Condition, filled in for you.</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
      {appList.length > 0 && (
        <div className="mb-3" data-library-group="apps">
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500" title="Apps outside IDA that a workflow can start from or act in.">Connected apps</div>
          <div className="space-y-2">
            {appList.map((g) => (
              <div key={g.key} className="overflow-hidden rounded border border-slate-200" data-library-app={g.key}>
                <div className="flex items-center gap-2 bg-slate-50 px-2 py-1.5" title={g.reason || undefined}>
                  <AppLogo logo={g.logo} />
                  <b className="min-w-0 flex-1 truncate text-sm text-slate-900">{g.name}</b>
                  <span className="flex-shrink-0 text-[11px] text-slate-500" data-library-app-state>{g.state}</span>
                </div>
                {g.rows.map((r) => {
                  const lock = stepLock(r.step);
                  const isTrigger = r.tag === "start";
                  const off = busy || !r.pickable || lock.locked || (isTrigger && hideTriggers);
                  return (
                    <button key={r.step.step_key} type="button" disabled={off} onClick={() => (isTrigger ? onPickTrigger(r.step) : onPick(r.step))}
                      data-library-step={r.step.step_key} data-app-row={r.tag} data-locked={lock.locked ? "1" : undefined}
                      title={r.why || lock.words || (isTrigger ? `${r.step.description} Click to put it on the Trigger card.` : `${r.step.description} Click to add it.`)}
                      className="flex w-full items-start justify-between gap-2 border-t border-slate-200 bg-white px-2 py-1.5 text-left hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60">
                      <span className="min-w-0 flex-1">
                        <span className={`block text-sm text-slate-900 ${r.pickable ? "font-medium" : ""}`}>{r.words}</span>
                        {r.why && <span className="block text-[11px] text-slate-500" data-app-row-why>{r.why}</span>}
                        {r.pickable && lock.words && (
                          <span className={`mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold ${lock.locked ? TONE.warn.text : "text-slate-500"}`}>
                            {lock.locked && <Lock className="h-3 w-3" />}{lock.words}
                          </span>
                        )}
                      </span>
                      <span className="flex-shrink-0 text-[10px] font-semibold uppercase tracking-wide text-slate-400" data-app-row-tag>{r.tag}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** RIGHT, with the Trigger card selected: the trigger's settings. A different trigger is picked under Triggers on the left (T-FB5). */
function TriggerPanel({ def, step, lookups, zoneWords, onChange, onClose, flowId = null, isActive = false, unsaved = false }: {
  def: FlowDefinition; step: CatalogStep | undefined; lookups: Lookups; zoneWords: string;
  onChange: (stepKey: string, config: Record<string, unknown>) => void; onClose: () => void;
  /** Run now (20 Oct 2026): the flow, whether it is switched on, and whether the canvas differs from what is switched on. */
  flowId?: string | null; isActive?: boolean; unsaved?: boolean;
}) {
  const Icon = stepIcon(def.start.step_key, "start");
  const lock = step ? stepLock(step) : null;
  const flows = useFlowsApi();
  const [running, setRunning] = useState(false);
  const [ran, setRan] = useState<{ ok: boolean; words: string; notes: string[] } | null>(null);
  const clock = isClockTrigger(def.start.step_key);
  async function runNow() {
    if (!flowId) return;
    setRunning(true); setRan(null);
    try {
      const a = await flows.runNow(flowId);
      setRan({ ok: true, words: a.message || "Run now: done.", notes: a.notes });
    } catch (err) {
      setRan({ ok: false, words: `Run now did not work. ${apiErrorMessage(err)}`, notes: [] });
    } finally { setRunning(false); }
  }
  return (
    <div className="space-y-4 p-4" data-flow-start-panel>
      <PanelHead onClose={onClose} title={<span className="inline-flex items-center gap-2"><Icon className="h-4 w-4 text-slate-600" />Trigger</span>} />
      {step ? (
        <div>
          <div className="text-sm font-medium text-slate-900">{step.display_name}</div>
          {step.description && <p className="text-xs text-slate-500">{step.description}</p>}
          {lock?.words && <p className={`mt-1 text-xs font-semibold ${lock.locked ? TONE.warn.text : "text-slate-500"}`}>{lock.words}</p>}
        </div>
      ) : (
        <p className="text-sm text-slate-600">This trigger is not in the list of steps any more. Pick one under <strong>Triggers</strong> on the left.</p>
      )}
      {step && step.form.length > 0 && (
        <div className="space-y-3 border-t border-slate-200 pt-3">
          <StepForm form={step.form} config={def.start.config} lookups={lookups} connectorKey={step.connector_key} onChange={(cfg) => onChange(step.step_key, cfg)} />
          {step.form.some((f) => f.type === "weekday" || f.type === "time") && <p className="text-[11px] text-slate-500" data-flow-zone>{zoneWords}</p>}
        </div>
      )}
      {step?.step_key.endsWith("start_manual") && (
        <p className="text-xs text-slate-600">Nobody enters on their own. Use <strong>Enroll people</strong> in the toolbar to add the people on a list.</p>
      )}
      {clock && (
        <div className="space-y-1.5 border-t border-slate-200 pt-3" data-flow-run-now>
          <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm" disabled={!flowId || !isActive || running} onClick={() => void runNow()}
            title="Lets in, now, the people Who enters picks, up to the limit you set">
            {running ? "Running..." : "Run now"}
          </button>
          <p className="text-[11px] text-slate-500">
            {!isActive ? "Switch the workflow on first; Run now runs the switched-on version."
              : unsaved ? "Run now runs the switched-on version, not the changes on the canvas."
              : "Lets in, now, the people Who enters picks, up to the limit you set. It does not change when it runs next."}
          </p>
          {ran && <div role={ran.ok ? "status" : "alert"} className={`rounded px-2 py-1.5 text-xs ${ran.ok ? TONE.ok.box : TONE.bad.box}`} data-flow-run-now-result>{ran.words}</div>}
          {ran?.notes.map((n) => <p key={n} className={`text-[11px] ${TONE.warn.text}`}>{n}</p>)}
        </div>
      )}
      <p className="border-t border-slate-200 pt-3 text-xs text-slate-600">To start it a different way, pick another trigger under <strong>Triggers</strong> on the left.</p>
    </div>
  );
}

function StepForm({ form, config, lookups, connectorKey, onChange, dynamic }: {
  form: FormField[]; config: Record<string, unknown>; lookups: Lookups;
  /** The step's product, for a "field" picker's list when the row lists none. */
  connectorKey?: string;
  onChange: (cfg: Record<string, unknown>) => void;
  /** The values this step may put in its words (the Trigger and the steps above), for the Dynamic content button. */
  dynamic?: DynamicSource;
}) {
  const shown = visibleFields(form, config);
  const missing = missingRequired(form, config);
  const problems = fieldProblems(form, config);
  return (
    <div className="space-y-3">
      {shown.map((f) => (
        <FieldInput key={f.key} field={f} value={toFormValue(f, config[f.key])} lookups={lookups} connectorKey={connectorKey} dynamic={dynamic}
          onChange={(s) => onChange({ ...config, [f.key]: fromFormValue(f, s) })} />
      ))}
      {missing.length > 0 && <p className={`text-[11px] ${TONE.warn.text}`}>Still needed: {missing.join(", ")}.</p>}
      {problems.map((m) => <p key={m} className={`text-[11px] ${TONE.warn.text}`} data-flow-field-problem>{m}</p>)}
    </div>
  );
}

function FieldInput({ field, value, lookups, connectorKey, onChange, dynamic }: {
  field: FormField; value: string; lookups: Lookups; connectorKey?: string;
  onChange: (v: string) => void; dynamic?: DynamicSource;
}) {
  const label = <span className="spark-field-label">{field.label}{field.required ? " (needed)" : ""}</span>;
  // Words a person types (a subject, a message, a tag, a task's title, a note) take dynamic content.
  if (dynamic && dynamic.groups.length && (field.type === "text" || field.type === "textarea" || field.type === "tag")) {
    return <WordsInput field={field} value={value} label={label} lookups={lookups} dynamic={dynamic} onChange={onChange} />;
  }
  // Phase 2 of the Power Automate model (19 Oct 2026): "Paste a sample", its fields listed under it.
  if (field.type === "sample_json") return <SampleInput field={field} value={value} label={label} onChange={onChange} />;
  // Phase 3: Apply to each's list, from the trigger or a step above (only lists are offered).
  if (field.type === "list_ref") return <ListRefInput field={field} value={value} label={label} groups={dynamic?.groups || []} onChange={onChange} />;
  // Phase 4 pickers (SCOPE 7.2), each read tolerantly from the catalog's form_json.
  if (field.type === "channels") return <ChannelsInput field={field} value={value} label={label} onChange={onChange} />;
  if (field.type === "field") return <FieldPicker field={field} options={fieldChoices(field, connectorKey)} value={value} label={label} onChange={onChange} />;
  if (field.type === "flow" || field.type === "playbook") {
    const options = field.type === "flow" ? flowChoices(lookups.flows, lookups.selfFlowId) : playbookChoices(lookups.playbooks);
    if (value && !options.some((o) => o.value === value)) {
      options.unshift({ value, label: field.type === "flow" ? "A workflow that is switched off or gone" : "A chat workflow that is gone" });
    }
    return (
      <label className="block" data-flow-field={field.type}>{label}
        <select className="spark-field-select w-full" value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">{field.type === "flow" ? "Pick a workflow" : "Pick a chat playbook"}</option>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <span className="mt-0.5 block text-[11px] text-slate-500">
          {field.type === "flow"
            ? (options.length ? "Only your switched-on workflows are listed, never this one." : "None of your other workflows is switched on yet. Switch one on to pick it here.")
            : "Make or change chat playbooks in SPARK, Sales, Lead sources, Website chat."}
        </span>
      </label>
    );
  }
  if (field.type === "weekday") {
    return (
      <label className="block">{label}
        <select className="spark-field-select w-full" value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">Pick a day</option>
          {WEEKDAYS.map((d, i) => <option key={d} value={String(i)}>{d}</option>)}
        </select>
      </label>
    );
  }
  if (field.type === "weekdays") {
    // 27 Oct 2026: "Every week on these days", Mon..Sun ticked (Tue, Wed, Thu at 9:00).
    const on = weekdayList(value);
    return (
      <div className="space-y-1" data-flow-field="weekdays">
        <div>{label}</div>
        <div className="flex flex-wrap gap-3">
          {WEEKDAY_BOXES.map((b) => (
            <label key={b.value} className="inline-flex items-center gap-1 text-xs text-slate-700">
              <input type="checkbox" checked={on.includes(b.value)} data-weekday={b.value} aria-label={WEEKDAYS[b.value]}
                onChange={(e) => onChange((e.target.checked ? [...on, b.value] : on.filter((d) => d !== b.value)).join(","))} />
              {b.short}
            </label>
          ))}
        </div>
        {on.length === 0 && <span className={`block text-[11px] ${TONE.warn.text}`}>Tick at least one day.</span>}
      </div>
    );
  }
  if (field.type === "holidays") {
    // 28 Oct 2026 (the default cold Lead Journey): the holidays it still sends on.
    // Ticking none is fine (every holiday is skipped), so there is no "tick at least one".
    const on = holidayList(value);
    return (
      <div className="space-y-1" data-flow-field="holidays">
        <div>{label}</div>
        <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
          {HOLIDAYS.map((h) => (
            <label key={h.key} className="inline-flex items-center gap-1 text-xs text-slate-700">
              <input type="checkbox" checked={on.includes(h.key)} data-holiday={h.key}
                onChange={(e) => onChange((e.target.checked ? [...on, h.key] : on.filter((k) => k !== h.key)).join(","))} />
              {h.label}
            </label>
          ))}
        </div>
        {field.help && <span className="block text-[11px] text-slate-500">{field.help}</span>}
      </div>
    );
  }
  if (field.type === "time") {
    return (
      <label className="block">{label}
        <input type="time" className="spark-field-input w-full" value={value} onChange={(e) => onChange(e.target.value)} />
        {value && <span className="mt-0.5 block text-[11px] text-slate-500">{timeWords(value)}</span>}
      </label>
    );
  }
  if (field.type === "number" || field.type === "days") {
    // The catalog's limits (review stars 1 to 5, a record date's days at most 365); 0 at least when it names none.
    return (
      <label className="block" data-flow-field={field.type}>{label}
        <input type="number" min={fieldMin(field) ?? 0} max={field.max} className="spark-field-input w-full" value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    );
  }
  if (field.type === "toggle") {
    // 20 Oct 2026: an on/off switch (Include leads still in the Lead Inbox; Hold the rest until the test is decided).
    return (
      <label className="flex items-start gap-2 text-sm text-slate-800" data-flow-field="toggle" data-flow-toggle={field.key}>
        <input type="checkbox" className="mt-0.5" checked={value === "true"} onChange={(e) => onChange(e.target.checked ? "true" : "")} />
        <span>
          <span className="font-medium">{field.label}</span>
          {field.help && <span className="mt-0.5 block text-[11px] text-slate-500">{field.help}</span>}
        </span>
      </label>
    );
  }
  if (field.type === "select") {
    // 27 Oct 2026: a field that says what empty means (Repeat: Weekly) shows that choice picked, with no empty one.
    const hasDefault = !!field.default && (field.options || []).some((o) => o.value === field.default);
    return (
      <label className="block">{label}
        <select className="spark-field-select w-full" value={value || (hasDefault ? field.default : "")} onChange={(e) => onChange(e.target.value)}>
          {!hasDefault && <option value="">Pick one</option>}
          {(field.options || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </label>
    );
  }
  if (field.type === "campaign" || field.type === "list" || field.type === "webhook") {
    const options = field.type === "campaign"
      ? journeyCampaignChoices(lookups.campaigns, lookups.abTests).map((c) => ({ value: String(c.id), label: c.ab ? `${c.name} (A/B test)` : c.name }))
      : field.type === "webhook"
        ? lookups.webhooks.map((w) => ({ value: String(w.id), label: w.is_active === false ? `${w.name} (switched off)` : w.name }))
        : lookups.lists.map((r) => ({ value: String(r.id), label: r.name }));
    if (value && !options.some((o) => o.value === value)) {
      const known = field.type === "campaign" ? lookups.campaigns.find((c) => String(c.id) === value)?.name : null;
      options.unshift({ value, label: known || `${field.type === "campaign" ? "Campaign" : field.type === "webhook" ? "Webhook" : "List"} ${value}` });
    }
    const pickWords = field.type === "campaign" ? "Pick a campaign" : field.type === "webhook" ? "Pick a webhook" : "Pick a list";
    return (
      <label className="block">{label}
        <select className="spark-field-select w-full" value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">{pickWords}</option>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        {field.type === "campaign" && <span className="mt-0.5 block text-[11px] text-slate-500">Only Ready email campaigns are listed (mark a campaign Ready in Campaigns). If the campaign is an A/B test, each person gets A or B, picked for them.</span>}
        {field.type === "webhook" && <span className="mt-0.5 block text-[11px] text-slate-500">Add or change web addresses in Integrations, Webhook connections.</span>}
      </label>
    );
  }
  if (field.type === "webhook_in" || field.type === "stella_report" || field.type === "tool") {
    const options = field.type === "webhook_in"
      ? lookups.connections.map((c) => ({ value: connectionValue(field.key, c), label: c.is_active ? c.name : `${c.name} (switched off)` }))
      : field.type === "stella_report"
        ? lookups.reports.map((r) => ({ value: r.saved_report_id, label: r.name }))
        : lookups.tools.map((t) => ({ value: t.action_id, label: t.status === "off" ? `${t.name} (switched off)` : t.name }));
    const what = field.type === "webhook_in" ? "Webhook" : field.type === "stella_report" ? "Report" : "Tool";
    if (value && !options.some((o) => o.value === value)) options.unshift({ value, label: `${what} ${value}` });
    return (
      <label className="block">{label}
        <select className="spark-field-select w-full" value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">{field.type === "webhook_in" ? "Pick a webhook" : field.type === "stella_report" ? (field.required ? "Pick a report" : "The report this flow started from") : "Pick a tool"}</option>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <span className="mt-0.5 block text-[11px] text-slate-500">
          {field.type === "webhook_in" ? "Make or change incoming web addresses in Integrations, Webhook connections."
            : field.type === "stella_report" ? `Save a report in ${customReportsPath("Report Builder").join(", ")} to pick it here.`
            : "Add or test your tools in SPARK, Sales, Lead sources, Website chat, Your own tools."}
        </span>
      </label>
    );
  }
  if (field.type === "tag") {
    const listId = `flow-tags-${field.key}`;
    return (
      <label className="block">{label}
        <input className="spark-field-input w-full" list={listId} value={value} placeholder="Pick or type a tag" onChange={(e) => onChange(e.target.value)} />
        <datalist id={listId}>{lookups.tags.map((t) => <option key={t.id} value={t.name} />)}</datalist>
      </label>
    );
  }
  if (field.type === "textarea" || field.key === "body_html") {
    return (
      <label className="block">{label}
        <textarea className="spark-field-textarea w-full" rows={5} value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    );
  }
  return (
    <label className="block">{label}
      <input className="spark-field-input w-full" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

/**
 * "Paste a sample" (Power Automate's "Use sample payload to generate schema"):
 * one call's JSON pasted here; the fields it makes are listed under it, each
 * with its type, and become values the steps below can use.
 */
function SampleInput({ field, value, label, onChange }: { field: FormField; value: string; label: ReactNode; onChange: (v: string) => void }) {
  const derived = sampleOutputs(value, field.sample || {});
  const bad = value.trim() !== "" && !derived.length;
  return (
    <div className="block" data-flow-sample={field.key}>
      <label className="block">{label}
        <textarea className="spark-field-textarea w-full font-mono text-xs" rows={6} value={value} spellCheck={false}
          placeholder={'{ "name": "Dana", "order": { "id": "A-7", "total": 120 } }'} onChange={(e) => onChange(e.target.value)} />
      </label>
      {field.help && <span className="mt-0.5 block text-[11px] text-slate-500">{field.help}</span>}
      {bad && <span className={`mt-1 block text-[11px] ${TONE.warn.text}`} data-flow-sample-bad>{"This is not what one call sends (text that starts with { and ends with }), so no values come from it yet."}</span>}
      {derived.length > 0 && (
        <div className="mt-2 rounded border border-slate-200 bg-slate-50 p-2" data-flow-sample-fields>
          <p className="text-[11px] font-semibold text-slate-700">Values the steps below can use ({derived.length})</p>
          <ul className="mt-1 space-y-0.5">
            {derived.map((o) => <li key={o.key} className="text-[11px] text-slate-600" data-flow-sample-field={o.key}>{outputOptionWords(o)}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

/** The step a History row is about: its own key, else its node's in the flow. */
function stepKeyOf(step: { step_key: string | null; node_id: string | null }, def: FlowDefinition | null): string {
  if (step.step_key) return step.step_key;
  const node = def ? def.nodes.find(function sameNode(n) { return n.id === step.node_id; }) : undefined;
  return node ? node.step_key : "";
}

/** A History step's outputs (19 Oct 2026): each value, the ones still to come marked. */
function RunStepOutputs({ step, def, index }: { step: FlowRun["steps"][number]; def: FlowDefinition | null; index: Map<string, CatalogStep> }) {
  const node = def ? def.nodes.find(function sameNode(n) { return n.id === step.node_id; }) : undefined;
  const lines = outputLines(step.outputs, step.pending, index.get(stepKeyOf(step, def)), node?.config);
  if (!lines.length) return null;
  return (
    <span className="mt-0.5 flex flex-wrap gap-x-2 text-[10px] text-slate-500" data-flow-run-outputs>
      {lines.map((l) => (
        <span key={l.key} className={l.pending ? "italic text-slate-400" : ""} data-flow-output={l.key} data-pending={l.pending ? "1" : undefined}>{l.label}: {l.words}</span>
      ))}
    </span>
  );
}

/** What a step's words may read: the dynamic content groups, and the flow to name them in. */
interface DynamicSource { groups: DynamicGroup[]; def: FlowDefinition; index: Map<string, CatalogStep> }

/** A text, message or tag field with its Dynamic content button and the tokens in it as chips. */
function WordsInput({ field, value, label, lookups, dynamic, onChange }: {
  field: FormField; value: string; label: ReactNode; lookups: Lookups; dynamic: DynamicSource; onChange: (v: string) => void;
}) {
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const long = field.type === "textarea" || field.key === "body_html";
  const listId = field.type === "tag" ? `flow-tags-${field.key}` : undefined;
  return (
    <div className="block" data-flow-words={field.key}>
      <label className="block">{label}
        {long ? (
          <textarea ref={ref} className="spark-field-textarea w-full" rows={5} value={value} onChange={(e) => onChange(e.target.value)} />
        ) : (
          <input ref={ref} className="spark-field-input w-full" list={listId} value={value} placeholder={field.type === "tag" ? "Pick or type a tag" : undefined} onChange={(e) => onChange(e.target.value)} />
        )}
      </label>
      {listId && <datalist id={listId}>{lookups.tags.map((t) => <option key={t.id} value={t.name} />)}</datalist>}
      <DynamicContent value={value} groups={dynamic.groups} def={dynamic.def} index={dynamic.index} onInsert={onChange} inputRef={ref} />
    </div>
  );
}

/** Apply to each: the list it goes through, picked from the dynamic content (lists only). */
function ListRefInput({ field, value, label, groups, onChange }: { field: FormField; value: string; label: ReactNode; groups: DynamicGroup[]; onChange: (v: string) => void }) {
  const ref = listRefOf(value);
  const lists = groups.some((g) => g.outputs.some((o) => o.type === "list"));
  return (
    <div data-flow-field="list_ref">
      <ValuePicker groups={groups} value={ref} label={label} filter={(o) => o.type === "list"} placeholder="Pick a list" testId="list"
        onChange={(r) => onChange(listRefText(r))} />
      <span className="mt-0.5 block text-[11px] text-slate-500">
        {lists ? (field.help || "The steps inside run once for each item, one at a time. Inside, the current item is in Dynamic content.")
          : "Nothing above this step gives a list yet: the person's tags, an invoice's line items, or a list a webhook sends."}
      </span>
    </div>
  );
}

/** "Notify me": email, text and push, ticked. */
function ChannelsInput({ field, value, label, onChange }: { field: FormField; value: string; label: ReactNode; onChange: (v: string) => void }) {
  const options = field.options && field.options.length ? field.options : CHANNEL_OPTIONS;
  const on = channelList(value);
  return (
    <div className="space-y-1" data-flow-field="channels">
      <div>{label}</div>
      <div className="flex flex-wrap gap-3">
        {options.map((o) => (
          <label key={o.value} className="inline-flex items-center gap-1 text-xs text-slate-700">
            <input type="checkbox" checked={on.includes(o.value)} data-channel={o.value}
              onChange={(e) => onChange((e.target.checked ? [...on, o.value] : on.filter((x) => x !== o.value)).join(","))} />
            {o.label}
          </label>
        ))}
      </div>
      {on.length === 0 && <span className={`block text-[11px] ${TONE.warn.text}`}>Tick at least one way to hear about it.</span>}
    </div>
  );
}

/** "Field equals": the fields the product can read (the catalog's list), or a typed field name when it lists none or the owner picks another. */
function FieldPicker({ options, value, label, onChange }: { field: FormField; options: Array<{ value: string; label: string }>; value: string; label: ReactNode; onChange: (v: string) => void }) {
  const [typing, setTyping] = useState(() => !!value && options.length > 0 && !options.some((o) => o.value === value));
  if (!options.length || typing) {
    return (
      <label className="block" data-flow-field="field">{label}
        <input className="spark-field-input w-full" value={value} placeholder="Type the field's name" onChange={(e) => onChange(e.target.value)} />
        {options.length > 0 && (
          <button type="button" className="mt-0.5 text-[11px] text-slate-600 underline" onClick={() => { setTyping(false); onChange(""); }}>Pick from the list instead</button>
        )}
      </label>
    );
  }
  return (
    <label className="block" data-flow-field="field">{label}
      <select className="spark-field-select w-full" value={value}
        onChange={(e) => { if (e.target.value === "__other") { setTyping(true); onChange(""); } else onChange(e.target.value); }}>
        <option value="">Pick a field</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        <option value="__other">Another field (type its name)</option>
      </select>
    </label>
  );
}

function StepPanel({ node, def, index, lookups, zoneWords, noun, onClose, onConfig, onOutcomes, onWire, onDelete, onReplace, app, onRecheck }: {
  node: FlowNodeDef; def: FlowDefinition; index: Map<string, CatalogStep>; lookups: Lookups; zoneWords: string; noun: string;
  /** The outside app this step runs in (QuickBooks), when it is one: the Connection row. */
  app?: CatalogApp; onRecheck?: () => void | Promise<void>;
  onClose: () => void; onConfig: (cfg: Record<string, unknown>) => void; onOutcomes: (labels: string[], renamed?: Record<string, string>) => void;
  onWire: (exit: string, to: string | null) => void; onDelete: () => void; onReplace?: (def: FlowDefinition) => void;
}) {
  const dynamic: DynamicSource = { groups: dynamicGroups(def, node.id, index), def, index };
  const isCondition = node.step_key === CONDITION_STEP;
  const isSwitch = node.step_key === SWITCH_STEP;
  // Phase 3: Do until's rules use the Condition editor; its limits are its form.
  const isUntil = node.step_key === UNTIL_STEP;
  const inside = innermostContainer(def).get(node.id);
  const insideName = inside ? index.get(def.nodes.find((n) => n.id === inside)?.step_key || "")?.display_name : null;
  const [confirm, setConfirm] = useState(false);
  const step = index.get(node.step_key);
  const others = def.nodes.filter((n) => n.id !== node.id);
  // 21 Oct 2026: one End. A blank way means the End (outside the containers), so "End" is the blank choice.
  const endId = endIdOf(def);
  const steps = others.filter((n) => n.step_key !== END_STEP_KEY);
  const isEnd = node.step_key === END_STEP_KEY;
  const exits = nodeExits(node, step);
  const Icon = stepIcon(node.step_key, step?.kind);
  const lock = step ? stepLock(step) : null;
  const conn = step ? connectionRow(app) : null;
  const produces = app ? outputsLine(step) : null;
  const optionLabel = (n: FlowNodeDef) => {
    const s = index.get(n.step_key);
    return `Step ${def.nodes.indexOf(n) + 1}: ${s?.display_name || "Unknown step"}`;
  };
  return (
    <div className="space-y-4 p-4" data-flow-step-panel={node.id}>
      <PanelHead onClose={onClose} title={<span className="inline-flex items-center gap-2">{app ? <AppLogo logo={appLogo(app.key)} /> : <Icon className="h-4 w-4 text-slate-600" />}{step?.display_name || "Unknown step"}</span>} />
      {!step && <p className="text-sm text-slate-600">This step is not in the list of steps any more, so it cannot run. Delete it and add one from the list.</p>}
      {step && <p className="text-xs text-slate-500">{step.description}</p>}
      {lock?.words && <p className={`text-xs font-semibold ${lock.locked ? TONE.warn.text : "text-slate-500"}`}>{lock.locked ? `${lock.words}. Until then a person who reaches this step leaves the ${noun} here.` : lock.words}</p>}
      {step?.available === false && step.unavailable_reason && <p className={`text-xs font-semibold ${TONE.warn.text}`} data-flow-app-unavailable>{step.unavailable_reason}</p>}
      {conn?.kind === "connected" && (
        <div className="flex items-baseline justify-between gap-2 border-t border-slate-200 pt-3 text-xs" data-flow-connection="connected">
          <span className="text-slate-500">{conn.label}</span>
          <b className="text-right text-slate-900">{conn.words} · <a href={conn.to} target="_blank" rel="noreferrer" className="font-semibold text-slate-700 underline" data-flow-connection-change>{conn.change}</a></b>
        </div>
      )}
      {conn?.kind === "connect" && (
        <div className="space-y-1.5 border-t border-slate-200 pt-3" data-flow-connection="none">
          <div className="flex flex-wrap items-center gap-2">
            {conn.disabled
              ? <button type="button" disabled className="spark-btn spark-btn-secondary spark-btn-sm" data-flow-connect>{conn.button}</button>
              : <a href={conn.to} target="_blank" rel="noreferrer" className="spark-btn spark-btn-primary spark-btn-sm" data-flow-connect>{conn.button}</a>}
            {!conn.disabled && onRecheck && <button type="button" onClick={() => void onRecheck()} className="text-xs font-semibold text-slate-600 underline" data-flow-connect-recheck>Check again</button>}
          </div>
          <p className="text-[11px] text-slate-600" data-flow-connect-note>{conn.note}</p>
        </div>
      )}
      {isCondition && <ConditionEditor node={node} def={def} index={index} onConfig={onConfig} />}
      {isSwitch && <SwitchEditor node={node} def={def} index={index} onConfig={onConfig} />}
      {isUntil && <ConditionEditor node={node} def={def} index={index} onConfig={onConfig} groups={untilGroups(def, node.id, index)} until />}
      {step && !isCondition && !isSwitch && step.form.some((f) => !(isUntil && f.type === "condition")) && (
        <div className="border-t border-slate-200 pt-3">
          <StepForm form={(isUntil ? step.form.filter((f) => f.type !== "condition") : step.form).filter((f) => !(node.config?.studio_doc && f.key === "body_html"))} config={node.config} lookups={lookups} connectorKey={step.connector_key} onChange={onConfig} dynamic={dynamic} />
          {/* Email Studio on the step that sends an email it writes (its catalog form has the message, body_html):
              Pro and up, 22 Oct 2026. A designed email hides the raw Message box. */}
          {step.form.some((f) => f.key === "body_html") && <div className="mt-3"><SendEmailStudio config={node.config} nodeId={node.id} onConfig={onConfig} /></div>}
          {step.form.some((f) => f.type === "weekday" || f.type === "time") && <p className="mt-2 text-[11px] text-slate-500">{zoneWords}</p>}
        </div>
      )}
      {produces && <p className="text-[11px] text-slate-500" data-flow-outputs>{produces}</p>}
      {step?.replaced_by === CONDITION_STEP && onReplace && index.get(CONDITION_STEP) && legacyNodeAsCondition(def, node) && (
        <div className={`space-y-1 rounded border p-2 text-xs ${TONE.info.box} ${TONE.info.border}`} data-flow-legacy>
          <p>This is the older way to ask this question. It keeps working, and a Condition can do the same with any step above it.</p>
          <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm" onClick={() => onReplace(legacyAsCondition(def, node.id))} data-flow-legacy-convert>
            Change it to a Condition
          </button>
        </div>
      )}
      {step?.step_key.endsWith("split_engagement") && <p className="text-xs text-slate-600">It looks at the last email this workflow sent the person. Put it after a send step and a wait.</p>}
      {hasOwnOutcomes(step) && <OutcomesEditor labels={exits.map((x) => x.label)} onChange={onOutcomes} />}
      {exits.length > 0 && (
        <div className="space-y-2 border-t border-slate-200 pt-3">
          <div className="text-xs font-semibold text-slate-700">{exits.length > 1 ? "Where each answer goes" : "What comes next"}</div>
          {exits.map((x) => (
            <label key={x.label} className="block">
              <span className="spark-field-label">{x.label === "next" ? "Then go to" : exitWords(node, x.label) ? `${exitWords(node, x.label)}, go to` : `If "${valueWords(x.label)}", go to`}</span>
              {(() => {
                const body = isContainer(node.step_key) && x.label === bodyExitOf(node.step_key);
                const toEnd = !body && !insideName;
                // Outside the containers the End is the blank choice: a way pointing at it reads "End" too.
                const value = toEnd && x.to && x.to === endId ? "" : x.to || "";
                return (
                  <select className="spark-field-select w-full" value={value} data-flow-goto={x.label} onChange={(e) => onWire(x.label, e.target.value || null)}>
                    <option value="">{body ? "Nothing yet (add a step inside it)" : insideName ? `Nothing (back to ${insideName})` : "End"}</option>
                    {!toEnd && !body && endId && <option value={endId}>End (the workflow ends here)</option>}
                    {steps.map((n) => <option key={n.id} value={n.id}>{optionLabel(n)}</option>)}
                  </select>
                );
              })()}
            </label>
          ))}
        </div>
      )}
      {step?.kind === "action" && <p className="border-t border-slate-200 pt-3 text-[11px] text-slate-500" data-flow-retry-words>{STANDARD_RETRY_WORDS}</p>}
      {isEnd && <p className="text-[11px] text-slate-500" data-flow-one-end>Every workflow has one End. Every path that has nothing more added comes here.</p>}
      {insideName && <p className="text-[11px] text-slate-500" data-flow-inside={inside}>This step is inside {insideName}. A path here that stops goes back to {insideName}.</p>}
      {!isEnd && <div className="border-t border-slate-200 pt-3">
        {!confirm ? (
          <button type="button" onClick={() => setConfirm(true)} className={`inline-flex items-center gap-1 rounded border bg-white px-3 py-1.5 text-xs font-semibold ${TONE.bad.strongBorder} ${TONE.bad.text} ${TONE.bad.hover}`}>
            <Trash2 className="h-3.5 w-3.5" /> Delete step
          </button>
        ) : (
          <div className={`space-y-2 rounded border p-2 text-xs ${TONE.bad.box} ${TONE.bad.border}`}>
            <p>Delete this step? What came before it will lead to what came after it. Save to keep the change.</p>
            <div className="flex gap-2">
              <button type="button" onClick={onDelete} className={`rounded px-3 py-1 font-semibold ${TONE.bad.solid}`}>Yes, delete</button>
              <button type="button" onClick={() => setConfirm(false)} className="rounded border border-slate-300 bg-white px-3 py-1 text-slate-700 hover:bg-slate-100">Keep it</button>
            </div>
          </div>
        )}
      </div>}
    </div>
  );
}

function SettingsPanel({ noun, name, onName, reentry, onReentry, approvalRequired, onApproval, def, onDef, tagNames }: {
  noun: string; name: string; onName: (v: string) => void;
  reentry: "once" | "always"; onReentry: (v: "once" | "always") => void;
  approvalRequired: boolean; onApproval: (v: boolean) => void;
  def: FlowDefinition; onDef: (d: FlowDefinition) => void; tagNames: string[];
}) {
  const [newTag, setNewTag] = useState("");
  const addTag = () => {
    const t = newTag.trim();
    if (!t || def.exit_tags.includes(t)) { setNewTag(""); return; }
    onDef({ ...def, exit_tags: [...def.exit_tags, t] });
    setNewTag("");
  };
  return (
    <div className="space-y-4 p-4 text-sm text-slate-700" data-flow-settings>
      <div className="font-semibold text-slate-900">Build the {noun}</div>
      <p className="text-xs text-slate-600">Pick a trigger under <strong>Triggers</strong> on the left; it goes on the Trigger card. Press a <strong>+</strong> on the canvas and the left side asks what you want to do there, or click a step on the left to add it after the selected card. Click a card to change its options here. <strong>Save</strong> keeps your changes; <strong>Switch on</strong> saves, checks and starts it.</p>
      <label className="block">
        <span className="spark-field-label">Name</span>
        <input className="spark-field-input w-full" value={name} onChange={(e) => onName(e.target.value)} />
      </label>
      <label className="block">
        <span className="spark-field-label">Can someone go through it more than once?</span>
        <select className="spark-field-select w-full" value={reentry} onChange={(e) => onReentry(e.target.value === "always" ? "always" : "once")}>
          <option value="once">No, once per person</option>
          <option value="always">Yes, each time they qualify again (never twice at the same time)</option>
        </select>
      </label>
      <label className="flex items-start gap-2 text-xs">
        <input type="checkbox" className="mt-0.5" checked={approvalRequired} onChange={(e) => onApproval(e.target.checked)} />
        <span>Ask me before each day's emails go out. The day's sends wait in History until you approve them.</span>
      </label>
      <div className="space-y-1 border-t border-slate-200 pt-3">
        <div className="text-xs font-semibold text-slate-700">People leave the {noun} when they get one of these tags</div>
        <div className="flex flex-wrap gap-1">
          {def.exit_tags.map((t) => (
            <span key={t} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
              {t}
              <button type="button" aria-label={`Remove ${t}`} onClick={() => onDef({ ...def, exit_tags: def.exit_tags.filter((x) => x !== t) })} className="text-slate-400 hover:text-slate-700"><X className="h-3 w-3" /></button>
            </span>
          ))}
        </div>
        <div className="flex gap-1">
          <input className="spark-field-input flex-1" list="flow-exit-tags" value={newTag} placeholder="Add a tag" onChange={(e) => setNewTag(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }} />
          <datalist id="flow-exit-tags">{tagNames.map((t) => <option key={t} value={t} />)}</datalist>
          <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm" onClick={addTag}>Add</button>
        </div>
      </div>
      <label className="block border-t border-slate-200 pt-3">
        <span className="spark-field-label">They also leave when their lifecycle status becomes</span>
        <input className="spark-field-input w-full" value={def.goal?.equals || ""} placeholder="booked"
          onChange={(e) => onDef({ ...def, goal: e.target.value.trim() ? { field: def.goal?.field || "lifecycle_stage", equals: e.target.value } : null })} />
      </label>
    </div>
  );
}

function HistoryPanel({ flowId, def, index, approvalRequired, onClose }: {
  flowId: string; def: FlowDefinition | null; index: Map<string, CatalogStep>; approvalRequired: boolean; onClose: () => void;
}) {
  const flows = useFlowsApi();
  const [runs, setRuns] = useState<FlowRun[] | null>(null);
  const [approvals, setApprovals] = useState<FlowApproval[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setRuns(await flows.runs(flowId, { status: status || undefined, limit: 50 }));
      if (approvalRequired) setApprovals(await flows.approvals(flowId));
    } catch (err) { setError(`History could not be loaded. ${apiErrorMessage(err)}`); }
  }, [flows, flowId, status, approvalRequired]);
  useEffect(() => { void load(); }, [load]);

  const stepName = (s: { node_id: string | null; step_key: string | null }) => {
    const key = s.step_key || def?.nodes.find((n) => n.id === s.node_id)?.step_key || "";
    return index.get(key)?.display_name || (s.node_id === "start" ? "Trigger" : "A step");
  };

  async function retry(runId: string) {
    setBusy(runId); setNotice(null);
    try { await flows.retry(flowId, runId); setNotice("It will try that step again in a moment."); await load(); }
    catch (err) { setError(`Trying again did not work. ${apiErrorMessage(err)}`); }
    finally { setBusy(null); }
  }
  // A run held at an agent's decision step: the owner's Approve or Skip (lib/flowsApi.ts decideRun).
  async function decideRun(runId: string, d: "approve" | "skip") {
    setBusy(runId); setNotice(null); setError(null);
    try {
      const a = await flows.decideRun(flowId, runId, d);
      if (a.ok) setNotice(runDecisionWords(a, "The workflow")); else setError(runDecisionWords(a, "The workflow"));
      await load();
    } catch (err) { setError(`That did not work. ${apiErrorMessage(err)}`); }
    finally { setBusy(null); }
  }
  async function decide(a: FlowApproval, d: "approve" | "decline") {
    setBusy(a.flow_approval_id); setNotice(null);
    try { await flows.decide(flowId, a.flow_approval_id, d); setNotice(d === "approve" ? "Approved. The day's emails go out now." : "Declined. Nothing goes out for that day."); await load(); }
    catch (err) { setError(`That did not work. ${apiErrorMessage(err)}`); }
    finally { setBusy(null); }
  }
  // "Not this one" (20 Oct 2026): that person comes off the card before Send them.
  async function skipPerson(a: FlowApproval, runId: string, who: string) {
    setBusy(runId); setNotice(null); setError(null);
    try { await flows.skipPerson(flowId, a.flow_approval_id, runId); setNotice(`${who} is off the card; nothing goes to them.`); await load(); }
    catch (err) { setError(`That did not work. ${apiErrorMessage(err)}`); }
    finally { setBusy(null); }
  }

  return (
    <div className="space-y-3 p-4" data-flow-history>
      <PanelHead title="History" onClose={onClose} />
      <label className="block">
        <span className="spark-field-label">Show</span>
        <select className="spark-field-select w-full" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Everyone</option>
          <option value="active">Moving through</option>
          <option value="waiting">Waiting</option>
          <option value="held">Held</option>
          <option value="failed">Stopped on a problem</option>
          <option value="done">Finished</option>
          <option value="exited">Left early</option>
        </select>
      </label>
      {notice && <div role="status" className={`rounded px-2 py-1.5 text-xs ${TONE.ok.box}`}>{notice}</div>}
      {error && <div role="alert" className={`rounded px-2 py-1.5 text-xs ${TONE.bad.box}`}>{error}</div>}
      {approvals.filter((a) => a.status === "pending").map((a) => (
        <div key={a.flow_approval_id} className={`rounded border p-2 text-xs ${TONE.warn.box} ${TONE.warn.border}`}>
          <div className="font-semibold">Emails for {a.send_day} are waiting for you ({a.held_runs} {a.held_runs === 1 ? "person" : "people"})</div>
          <ApprovalPeople people={a.people} busy={busy} onSkip={(runId, who) => void skipPerson(a, runId, who)} />
          <div className="mt-1 flex gap-2">
            <button type="button" disabled={busy === a.flow_approval_id} onClick={() => void decide(a, "approve")} className="spark-btn spark-btn-accent spark-btn-sm">Send them</button>
            <button type="button" disabled={busy === a.flow_approval_id} onClick={() => void decide(a, "decline")} className="spark-btn spark-btn-secondary spark-btn-sm">Don't send</button>
          </div>
        </div>
      ))}
      {runs === null && !error && <p className="text-xs text-slate-500">Loading...</p>}
      {runs && runs.length === 0 && <p className="text-xs text-slate-500">Nobody has gone through it yet.</p>}
      {runs?.map((r) => (
        <div key={r.flow_run_id} className="rounded border border-slate-200 p-2" data-flow-run={r.flow_run_id}>
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-semibold text-slate-900">{runSubjectWords(r) || "Your business"}</span>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${r.status === "failed" ? TONE.bad.pill : r.status === "done" ? TONE.ok.pill : "bg-slate-100 text-slate-700"}`}>{runStatusWords(r.status)}</span>
          </div>
          <div className="text-[11px] text-slate-500">Entered {dateWords(r.entered_at)}{r.ended_at ? `, ended ${dateWords(r.ended_at)}` : ""}</div>
          {endReasonWords(r.end_reason) && <div className="text-[11px] text-slate-600">{endReasonWords(r.end_reason)}</div>}
          <ol className="mt-1 space-y-0.5">
            {r.steps.map((s, i) => (
              <li key={i} className="text-[11px] text-slate-700">
                {iterationWords(s.iteration, def, index) && <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-400" data-flow-iteration={s.iteration || undefined}>{iterationWords(s.iteration, def, index)}</span>}
                <span className="font-semibold">{stepName(s)}</span>: {stepStatusWords(s.status)}{s.outcome ? ` (${(s.status === "ok" && exitWords(def?.nodes.find(function atNode(x) { return x.id === s.node_id; }), s.outcome)) || valueWords(s.outcome)})` : ""}{s.attempt > 1 ? `, try ${s.attempt}` : ""}
                {s.sentence && <span className="block text-slate-500">{s.sentence}</span>}
                {s.outputs && <RunStepOutputs step={s} def={def} index={index} />}
              </li>
            ))}
          </ol>
          {heldAtDecision(r) && (
            <div className="mt-1 flex gap-2">
              <button type="button" disabled={busy === r.flow_run_id} onClick={() => void decideRun(r.flow_run_id, "approve")} className="spark-btn spark-btn-accent spark-btn-sm" data-flow-decide="approve">Approve</button>
              <button type="button" disabled={busy === r.flow_run_id} onClick={() => void decideRun(r.flow_run_id, "skip")} className="spark-btn spark-btn-secondary spark-btn-sm" data-flow-decide="skip">Skip</button>
            </div>
          )}
          {r.status === "failed" && (
            <button type="button" disabled={busy === r.flow_run_id} onClick={() => void retry(r.flow_run_id)} className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-700 underline">
              <RotateCcw className="h-3 w-3" /> Try again
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

/** The people a send-day card would send to, each with "Not this one" (20 Oct 2026). */
export function ApprovalPeople({ people, busy, onSkip }: { people: ApprovalPerson[]; busy: string | null; onSkip: (runId: string, who: string) => void }) {
  if (!people.length) return null;
  return (
    <ul className="mt-1 divide-y divide-slate-200/70 rounded bg-white/70" data-flow-approval-people>
      {people.map((p) => {
        const who = approvalPersonWords(p);
        return (
          <li key={p.flow_run_id} className="flex items-center justify-between gap-2 px-2 py-1 text-xs" data-flow-approval-person={p.flow_run_id}>
            <span className="min-w-0 truncate text-slate-800">{who}</span>
            <button type="button" disabled={busy === p.flow_run_id} onClick={() => onSkip(p.flow_run_id, who)}
              className="flex-shrink-0 text-[11px] font-semibold text-slate-600 underline" data-flow-not-this-one>Not this one</button>
          </li>
        );
      })}
    </ul>
  );
}

function EnrollPanel({ flowId, lists, isActive, onClose }: {
  flowId: string; lists: Lookups["lists"]; isActive: boolean; onClose: () => void;
}) {
  const flows = useFlowsApi();
  const spark = useSparkApi();
  const [listId, setListId] = useState("");
  const [people, setPeople] = useState<Array<{ id: number; label: string }>>([]);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [words, setWords] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!listId) { setPeople([]); setPicked(new Set()); return; }
    let cancelled = false;
    setLoading(true); setWords(null);
    spark.get<{ data: Array<{ id: number; first_name?: string | null; last_name?: string | null; email?: string | null }> }>(`/api/v1/lists/${encodeURIComponent(listId)}/contacts?limit=500`)
      .then((r) => {
        if (cancelled) return;
        const rows = (r?.data || []).map((m) => ({ id: Number(m.id), label: [m.first_name, m.last_name].filter(Boolean).join(" ") || m.email || `Contact ${m.id}` }));
        setPeople(rows);
        setPicked(new Set(rows.map((x) => x.id)));
      })
      .catch((err) => { if (!cancelled) setWords({ ok: false, text: `The people on that list could not be loaded. ${apiErrorMessage(err)}` }); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [listId, spark]);

  async function enroll() {
    const keys = personKeysFor([...picked]);
    if (!keys.length) return;
    setBusy(true); setWords(null);
    try { setWords({ ok: true, text: enrollWords(await flows.enroll(flowId, keys)) }); }
    catch (err) { setWords({ ok: false, text: `Nobody was added. ${apiErrorMessage(err)}` }); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-3 p-4" data-flow-enroll>
      <PanelHead title="Enroll people" onClose={onClose} />
      {!isActive && <p className={`text-xs ${TONE.warn.strong}`}>This workflow is paused. People you add wait at the start until it is switched on.</p>}
      <label className="block">
        <span className="spark-field-label">From the list</span>
        <select className="spark-field-select w-full" value={listId} onChange={(e) => setListId(e.target.value)}>
          <option value="">Pick a list</option>
          {lists.map((l) => <option key={l.id} value={String(l.id)}>{l.name}{l.contact_count != null ? ` (${l.contact_count})` : ""}</option>)}
        </select>
      </label>
      {loading && <p className="text-xs text-slate-500">Loading the people on that list...</p>}
      {people.length > 0 && (
        <div className="max-h-64 space-y-0.5 overflow-y-auto rounded border border-slate-200 p-2">
          {people.map((p) => (
            <label key={p.id} className="flex items-center gap-2 text-xs text-slate-700">
              <input type="checkbox" checked={picked.has(p.id)} onChange={(e) => {
                const next = new Set(picked);
                if (e.target.checked) next.add(p.id); else next.delete(p.id);
                setPicked(next);
              }} />
              {p.label}
            </label>
          ))}
        </div>
      )}
      <button type="button" className="spark-btn spark-btn-accent spark-btn-sm" disabled={busy || picked.size === 0} onClick={() => void enroll()}>
        <UserPlus className="h-3.5 w-3.5" /> Enroll {picked.size} {picked.size === 1 ? "person" : "people"}
      </button>
      {words && <div role={words.ok ? "status" : "alert"} className={`rounded px-2 py-1.5 text-xs ${words.ok ? TONE.ok.box : TONE.bad.box}`}>{words.text}</div>}
      <p className="text-[11px] text-slate-500">Someone already in this workflow is not added twice.</p>
    </div>
  );
}

/** A chat workflow in the shape the toolbar and header read (status "active" = live on the website). */
function chatAsDetail(playbookId: string, name: string, live: boolean, definition: FlowDefinition): FlowDetail {
  return {
    flow_id: playbookId, name, tags: [], status: live ? "active" : "paused", published_version: null, updated_at: null,
    runs_active: 0, runs_done: 0, definition, published_definition: null, approval_required: false, reentry: "always",
  };
}

function ChatSettingsPanel({ name, onName }: { name: string; onName: (v: string) => void }) {
  return (
    <div className="space-y-4 p-4 text-sm text-slate-700" data-flow-chat-settings>
      <div className="font-semibold text-slate-900">Build the chat</div>
      <p className="text-xs text-slate-600">Pick what IDA says or asks next from the list on the left; it lands at the <strong>+</strong> you clicked last, else after the selected step. <strong>Offer buttons</strong> splits the chat: each button goes its own way. Click a step to change its words. <strong>Save</strong> keeps your changes; visitors get them from their next message.</p>
      <label className="block">
        <span className="spark-field-label">Name</span>
        <input className="spark-field-input w-full" value={name} onChange={(e) => onName(e.target.value)} />
      </label>
      <p className="border-t border-slate-200 pt-3 text-xs text-slate-600">The chat&apos;s Live switch, its links and which paths visitors see stay on the Website chat card in SPARK, Sales, Lead sources.</p>
    </div>
  );
}

/** The answers of a split whose answers are its own (a chat's buttons): rename, add, remove. */
function OutcomesEditor({ labels, onChange }: { labels: string[]; onChange: (labels: string[], renamed?: Record<string, string>) => void }) {
  const [adding, setAdding] = useState("");
  const add = () => {
    const t = adding.trim();
    if (!t || labels.includes(t)) { setAdding(""); return; }
    onChange([...labels, t]);
    setAdding("");
  };
  return (
    <div className="space-y-2 border-t border-slate-200 pt-3" data-flow-outcomes>
      <div className="text-xs font-semibold text-slate-700">Buttons</div>
      {labels.length === 0 && <p className={`text-[11px] ${TONE.warn.text}`}>Add at least one button.</p>}
      {labels.map((l, i) => (
        <div key={`${i}-${l}`} className="flex items-center gap-1">
          <input className="spark-field-input flex-1" defaultValue={l} aria-label={`Button ${i + 1}`}
            onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== l && !labels.includes(v)) onChange(labels.map((x, j) => (j === i ? v : x)), { [v]: l }); else e.target.value = l; }} />
          <button type="button" aria-label={`Remove ${l}`} title="Remove this button" onClick={() => onChange(labels.filter((_, j) => j !== i))}
            className="spark-btn spark-btn-icon"><X className="h-3.5 w-3.5" /></button>
        </div>
      ))}
      <div className="flex gap-1">
        <input className="spark-field-input flex-1" value={adding} placeholder="Add a button" onChange={(e) => setAdding(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
        <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm" onClick={add}>Add</button>
      </div>
      <p className="text-[11px] text-slate-500">A renamed button keeps where it goes. Pick where each one goes below.</p>
    </div>
  );
}

export default FlowBuilderModal;
