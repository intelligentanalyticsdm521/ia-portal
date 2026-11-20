// businessPlan - the Strategic Business Plan and the IDA Business Manager (approved by Brandon 17 Nov 2026 with all
// 14 Recommended answers: walks/MOCKUP_STRATEGIC_BUSINESS_PLAN_2026-11-17; scope SCOPE_STRATEGIC_BUSINESS_PLAN_2026-11-17;
// API contract projects/BUILD_SBP_CONTRACT_2026-11-18). Every API call the Portal makes for it is in this one file,
// typed exactly as the contract, on LUMEN (/api/v1, the same client the managers' pages use: hooks/useSparkApi).
//
//   Ask IDA > Strategic Business Plan   (/app/services/argus_chat?view=plan, pinned first on Ask IDA's left list,
//                                        her chat beside the report; question 2 A)
//   each product's strategy page        Report | Strategy | Adjustments | Needs you (question 6 A); the Report reads
//                                        GET /il/managers/:kind/report, the same run and the same verdicts as the plan
//
// No stubbed data anywhere: when LUMEN does not answer, the page shows its real error or empty state.
// PURE: no React, no fetch of its own, no import.meta (test/strategic-business-plan.test.mjs imports it directly).
import { BUSINESS_PLAN_NAMES, MANAGER_GATE, MANAGER_GATE_WORDS, MANAGER_NAMES } from "./managerNames";

// -- the contract's types, exactly ----------------------------------------------------------------------------

export type Piece = "arion" | "spark" | "oliver" | "stella";
export type Verdict = "doing_well" | "watch" | "focus";
export type Focus = "focus" | "watch" | "off";
export interface Finding {
  key: string; piece: Piece; metric: string; value: number | null; unit: "usd" | "pct" | "hours" | "count" | "usd_per_hour"; period: string;
  movement: "up" | "down" | "flat" | null; verdict: Verdict; downstreamNote: string | null; fromPieces: Piece[]; words: string; evidence: string | null;
}
export interface Strategy {
  piece: Piece; strategyName: string; managerName: string; focus: Focus; status: "on_track" | "watch" | "focus" | "not_started";
  goal: string | null; version: number | null; quarter: string; path: string; /* Portal route to the product strategy page */
}
export interface PlanStep {
  id: string; rank: number; title: string; why: string; worthLow: number | null; worthHigh: number | null; who: Piece | "ida"; howWeKnow: string;
  status: "waiting" | "approved" | "skipped" | "done"; asksOnceMore: boolean; reason: string | null; decidedAt: string | null;
}
export interface PlatformUpdate {
  id: string; piece: Piece; was: string; now: string; why: string; status: "waiting" | "approved" | "declined"; note: string | null;
  /** Contract addition (18 Nov 2026): the "now" changes a price, a discount or ad spend, so approving it still asks once
   *  more when the change happens. A missing field is false. Cards from her chat (review_label "Business Manager chat")
   *  are the same shape. */
  asksOnceMore?: boolean;
}
export interface PlanDecision { at: string; piece: Piece | "ida"; words: string; kind: "approved" | "declined" | "skipped" }
export interface BusinessPlanPage {
  gate: { ultra: boolean; lockedWords: string | null };
  plan: { id: string; year: number; version: number; status: "draft" | "approved" | "replaced"; summary: string | null; runId: string | null; runAt: string | null; writtenFrom?: "data_only" | "interview" | null; label?: string | null } | null;
  /** The four strategies to start (the consultant flow, decision 2 A): progress per interview. No AI. */
  start?: StartRow[];
  /** Every written version of the year's plan, newest first; one written before the interview is kept and labeled (decision 8 A). */
  versions?: PlanVersion[];
  /** Each strategy's part of the plan, written from its interview. */
  parts?: Partial<Record<Piece, PlanPart>> | null;
  writeFromDataOnly?: string;
  strategies: Strategy[]; // always 4, in order arion, spark, oliver, stella
  findings: Finding[];
  steps: PlanStep[]; // 3 to 5 ranked
  updates: PlatformUpdate[];
  decisions: PlanDecision[]; // last 10
  howCounted: { minutesPerTouch: number; overheadShare: string; tooFewJobs: number; period: string; privacy: string } | null;
  notRead: string[]; // sources not read this run, plain words
  /** The Financial Strategy's small-account rule and its plain list (17 Nov 2026); null when the run has none. */
  smallAccounts?: SmallAccounts | null;
}
/**
 * THE SMALL-ACCOUNT RULE (Brandon, 17 Nov 2026, approvals item 4): an expense account gets a finding only when it is
 * 5% or more of the quarter's spending. The accounts under that are listed with their numbers and NOTHING else: no
 * verdict, no praise, no recommendation. `rule` is the one plain line the page says.
 */
/** One strategy's start row on the Strategic Business Plan (A-SBP-CONSULTANT-FLOW, approved 20 Nov 2026). */
export interface StartRow { piece: Piece; name: string; agent: string; questions: number; focus: Focus; live: boolean; state: "not_started" | "started" | "written" | "soon"; answered: number; step: number | null; words: string }
export interface PlanVersion { id: string; version: number; status: "draft" | "approved" | "replaced"; writtenFrom: "data_only" | "interview"; label: string | null; createdAt: string | null; summary: string | null }
export interface PlanPart {
  piece: Piece; name: string; label: string; writtenAt: string; goal: string | null; rateLine: string | null; brief: string | null; oneLine: string | null;
  recommended: { title: string; math: string } | null;
  working: Array<{ title: string; detail: string }>; gaps: Array<{ title: string; detail: string; verdict: string }>;
  you: Array<{ title: string; product: string | null; change: string | null; knowBy: string | null }>;
  ida: Array<{ title: string; product: string | null; change: string | null; knowBy: string | null }>;
  consultant: Array<{ title: string; status: string }>; skipped: Array<{ title: string; reason: string | null }>;
  checkInDay: number | null; watchOnly: boolean;
  /** The strategy's own goal tiles (Growth: new revenue, customers, people who need to ask, budget), with their source. */
  tiles?: Array<{ label: string; value: string; source: string | null; note: string | null }> | null;
  /** Changes the owner approved at a check-in ("You said" against "Your data shows"). */
  changes?: Array<{ label: string; was: string; now: string }>;
}
/** The start box's words (the approved mockup, section 1). */
export const START_WORDS = Object.freeze({
  title: (year: number) => `Your ${year} plan is built from four strategies`,
  intro: "Each one starts with a short interview: about 10 to 12 questions, one at a time, in the chat. Approve what IDA already knows, change it, or skip it. Then IDA shows where you are, a realistic goal with the math, and who does what. Your plan is written after that.",
  start: "Start the interview", go: "Continue", again: "Open the interview", soon: "Comes next",
  dataOnly: "Write it from my data only",
  dataOnlyNote: "It writes today's kind of plan without asking you anything, labeled \"Written from your data only, before your interview\".",
  usage: "This page calls no AI. The interview's cards are built by code from your own numbers.",
  versionsTitle: "Versions of this plan", partTitle: (name: string) => `${name}, from your interview`,
});
/** "Draft · version 2 · Written from your interview". PURE. */
export function versionLineOf(v: Pick<PlanVersion, "status" | "version" | "label" | "createdAt">): string {
  const status = v.status === "approved" ? "Approved" : v.status === "replaced" ? "Kept, not the current plan" : "Draft";
  return [`Version ${v.version}`, status, runDay(v.createdAt) ? `written ${runDay(v.createdAt)}` : null, v.label].filter(Boolean).join(" · ");
}

export interface SmallAccount { key: string; code: string | null; name: string; amount: number; before: number; budget: number | null }
export interface SmallAccounts { rule: string; sharePct: number | null; period: string; before: string; accounts: SmallAccount[] }
/**
 * The offer LUMEN answers on PUT /focus when the owner chose Focus for a strategy whose manager is switched off
 * (17 Nov 2026, item 6). Business plans only: LUMEN decides that, the Portal only shows what it is sent.
 */
export interface ManagerOffer { piece: Piece; role: string; managerName: string; strategyName: string; words: string; yes: string; no: string }
// -- seams for the server's phase 2 (contract file, "Contract changes"; not sent yet on 18 Nov 2026) -------------
/**
 * The strategy's "what" on GET /il/managers/:kind/page (scope row 9: il.strategy's Goal, What IDA runs, Seasons, How we
 * judge it), as `plan.strategy`. Until LUMEN sends it, the Strategy tab shows the Playbook's plan as before.
 */
export interface StrategyWhat { version: number | null; quarter?: string | null; status?: string | null; sections: Array<{ heading: string; text: string }> }
/** The fit check on a product-page change (scope 3.5, question 11), as `fit` on an Adjustments card. Never blocks. */
export interface FitCheck { fits: boolean; words: string }
/** The fit check's pill words: the server's, else the mockup's short form. PURE. */
export function fitWords(f: FitCheck | null | undefined): string | null {
  if (!f) return null;
  return f.words || (f.fits ? "Fits your Strategic Business Plan" : "Works against your Strategic Business Plan");
}

/** GET /il/managers/:kind/report: that piece's findings from the SAME run as the plan (never a fresher solo run). */
export interface ManagerReport { runId: string | null; runAt: string | null; findings: Finding[]; notRead: string[]; smallAccounts?: SmallAccounts | null }

export type StepAction = "approve" | "skip" | "undo" | "done";
export interface StepDecideBody { action: StepAction; reason?: string; secondYes?: boolean }
export interface UpdateDecideBody { action: "approve" | "decline"; note?: string }

/** The LUMEN client the managers' pages use (hooks/useSparkApi): get, post and put on /api/v1. */
export interface PlanApi {
  get: <T>(path: string) => Promise<T>;
  post: <T>(path: string, body?: unknown) => Promise<T>;
  put: <T>(path: string, body: unknown) => Promise<T>;
}

// -- the API, one function per route --------------------------------------------------------------------------

export const BP_BASE = "/api/v1/il/business-plan";

export function getBusinessPlan(api: Pick<PlanApi, "get">, year?: number | null): Promise<BusinessPlanPage> {
  return api.get<BusinessPlanPage>(`${BP_BASE}${year ? `?year=${encodeURIComponent(String(year))}` : ""}`);
}
export function runBusinessPlan(api: Pick<PlanApi, "post">): Promise<{ runId: string; runAt: string }> {
  return api.post<{ runId: string; runAt: string }>(`${BP_BASE}/run`, {});
}
export function setPieceFocus(api: Pick<PlanApi, "put">, piece: Piece, focus: Focus): Promise<{ focus: Record<Piece, Focus>; managerOffer?: ManagerOffer | null }> {
  return api.put<{ focus: Record<Piece, Focus>; managerOffer?: ManagerOffer | null }>(`${BP_BASE}/focus`, { piece, focus });
}
export function approveBusinessPlan(api: Pick<PlanApi, "post">, planId: string): Promise<BusinessPlanPage> {
  return api.post<BusinessPlanPage>(`${BP_BASE}/approve`, { planId });
}
export function decideStep(api: Pick<PlanApi, "post">, stepId: string, body: StepDecideBody): Promise<PlanStep> {
  return api.post<PlanStep>(`${BP_BASE}/steps/${encodeURIComponent(stepId)}/decide`, body);
}
export function decideUpdate(api: Pick<PlanApi, "post">, updateId: string, body: UpdateDecideBody): Promise<PlatformUpdate> {
  return api.post<PlatformUpdate>(`${BP_BASE}/updates/${encodeURIComponent(updateId)}/decide`, body);
}
export function getManagerReport(api: Pick<PlanApi, "get">, kind: Piece, opts: { year?: string | number | null; quarter?: string | number | null } = {}): Promise<ManagerReport> {
  const q = new URLSearchParams();
  if (opts.year) q.set("year", String(opts.year));
  if (opts.quarter) q.set("quarter", String(opts.quarter));
  return api.get<ManagerReport>(`/api/v1/il/managers/${kind}/report${q.toString() ? `?${q}` : ""}`);
}

/** The server's refusal words (409 on Off, on a done without the second yes), else ours. PURE. */
export function refusalWords(e: unknown, fallback = "That did not go through. Nothing was changed."): string {
  const x = e as { body?: { message?: string; error?: string }; message?: string } | null;
  return x?.body?.message || x?.body?.error || fallback;
}

// -- where it lives --------------------------------------------------------------------------------------------

/** Ask IDA > Strategic Business Plan (lib/agentNav.ts chatViewRoute("plan")). */
export const BUSINESS_PLAN_ROUTE = "/app/services/argus_chat?view=plan";
export const BUSINESS_PLAN_PATH = ["Ask IDA", BUSINESS_PLAN_NAMES.plan] as const;
export const SERIES_ORDER: ReadonlyArray<Piece> = Object.freeze(["arion", "spark", "oliver", "stella"] as Piece[]);
export const PIECE_LABEL: Readonly<Record<Piece | "ida", string>> = Object.freeze({ arion: "ARION", spark: "SPARK", oliver: "OLIVER", stella: "STELLA", ida: "IDA" });
/** The product's color (config/chartPalette primaries, the platform palette v2.1). */
export const PIECE_COLOR: Readonly<Record<Piece | "ida", string>> = Object.freeze({ arion: "#2D9CDB", spark: "#E64A28", oliver: "#FEC82C", stella: "#C2367F", ida: "#8B3DFF" });
/** The manager who does a step, from the one table (src/lib/managerNames.ts). PURE. */
export function whoName(who: Piece | "ida"): string {
  return who === "ida" ? BUSINESS_PLAN_NAMES.name : MANAGER_NAMES[who].name;
}

/** The plan's year by default: next year from November, else this year (the contract's rule). PURE. */
export function defaultPlanYear(now: Date = new Date()): number {
  return now.getMonth() >= 10 ? now.getFullYear() + 1 : now.getFullYear();
}
/** The Year filter: last year and the plan's year (the mockup's 2026 | 2027 in November). PURE. */
export function planYears(now: Date = new Date()): number[] {
  const y = defaultPlanYear(now);
  return [y - 1, y];
}

// -- the words (the approved mockup's, row for row) -------------------------------------------------------------

export const BP_WORDS = Object.freeze({
  crumb: BUSINESS_PLAN_NAMES.plan,
  title: (year: number) => `${year} ${BUSINESS_PLAN_NAMES.plan}`,
  question: "What do we do next year, and why?",
  listLabel: BUSINESS_PLAN_NAMES.plan,
  approvePlan: "Approve the plan",
  change: "Change something",
  notNow: "Not now",
  approveNote: "Approving the plan approves its direction. Each step and each update below still waits for its own yes.",
  notNowNote: "Not now: the plan stays as it is and waits for your OK here. Nothing was changed.",
  decideNow: "Decide now",
  standsEyebrow: "Where the business stands",
  earnTitle: "What each kind of job really earns",
  earnSub: "From all four products: ad spend and touches (ARION, SPARK), hours (OLIVER), costs (STELLA)",
  earnOpen: "Open a row for one job type: money from revenue to profit, hours by kind, quotes won, what is missing.",
  stepsTitle: "Your actionable plan",
  stepsSub: "Ranked by what it is worth to you. Each step goes to the manager who does it.",
  approve: "Approve",
  skip: "Skip, with a reason",
  skipIt: "Skip it",
  cancel: "Cancel",
  whySkip: "Why skip it?",
  stepChange: "Change",
  undo: "Undo",
  markDone: "Mark it done",
  secondYesAsk: "This step changes a price, a discount or spend. It is done only with your own yes.",
  secondYes: "Yes, it is done",
  notYet: "Not yet",
  asksOnceMore: "Asks you once more before any price, discount or spend changes",
  lastMonth: "Last month's steps",
  strategiesTitle: "The four strategies",
  openStrategy: "Open the strategy",
  findingsTitle: "What IDA found, one verdict each",
  findingsSub: "Movement is a fact any page may say. The verdict is set once, after IDA reads all four, and every page shows that one.",
  updatesTitle: "Updates to the platforms, waiting for your yes",
  updatesNote: "Approve one and it lands in that strategy's Adjustments as \"Approved from your Strategic Business Plan\", as a new version.",
  updateApprove: "Approve",
  updateChange: "Change something",
  updateDecline: "Decline",
  notePlaceholder: "Your note (optional)",
  focusTitle: "Your focus",
  focusSetBy: "Set by you. IDA never picks it.",
  focusNote: "Focus: the full strategy, the manager's weekly work, and changes proposed. Watch: the report only. Off: only offered when you do not have that product.",
  focusFoot: "The IDA Business Manager always reads all four, so a cost rise in a Watch piece can still change a Focus piece's verdict.",
  focusChange: "Change",
  focusNone: "Nothing on Focus yet",
  runAgain: "Run again",
  runAgainNote: "Run again writes all five reports again, from one set of numbers.",
  runFirst: "Run it now",
  noPlan: (year: number) => `IDA has not written your ${year} ${BUSINESS_PLAN_NAMES.plan} yet. Run it and she reads all four strategies and writes one plan for you to approve.`,
  notRead: "Not read this run",
  decisionsTitle: "Your decisions",
  decisionsEmpty: "No decisions yet. Each step you approve or skip, and each update you approve or decline, is kept here with your reason.",
  versionLine: (p: { version: number; status: string }) => `This plan: version ${p.version}, ${p.status === "approved" ? "approved" : p.status === "replaced" ? "replaced" : "draft"}.`,
  countedTitle: "How it's counted",
  countedSub: "One place, read by every report: the Strategic Business Plan and all four strategies.",
  chatTitle: `Your ${BUSINESS_PLAN_NAMES.name}`,
  chatSub: "Talk it through here. She can propose updates to any strategy.",
  chatPlaceholder: "Ask about your plan",
  // The Business Manager chat's starter (LUMEN feat/sbp-chat-1125 matches it).
  starter: "Talk through my Strategic Business Plan",
  updateAsksOnceMore: "Asks you once more when it happens: it changes a price, a discount or ad spend.",
  readFailed: `Your ${BUSINESS_PLAN_NAMES.plan} could not be read just now.`,
  failed: "That did not go through. Nothing was changed.",
  saved: "Saved.",
  lockedWhat: `The ${BUSINESS_PLAN_NAMES.plan} reads your whole business, decides what each finding means once all four products are read, and turns it into one plan you approve, step by step. It is run by your ${BUSINESS_PLAN_NAMES.name}.`,
  lockedLine: `The ${BUSINESS_PLAN_NAMES.name} comes with ${MANAGER_GATE}: ${MANAGER_GATE_WORDS}.`,
  lockedButton: "See IDA Ultra",
  privacyFallback: "Only your business's numbers. Never another IDA customer's.",
  // Settings > IDA > Agents: the IDA Business Manager's own card (scope row 14).
  agentsLine: `Reads all four strategies, gives each finding one verdict for the whole business, and turns it into one plan you approve, step by step. Comes with ${MANAGER_GATE}.`,
  agentsCard: `The ${BUSINESS_PLAN_NAMES.plan}, its report, its updates and what needs you are on Ask IDA > ${BUSINESS_PLAN_NAMES.plan}.`,
  agentsOpen: `Open the ${BUSINESS_PLAN_NAMES.plan}`,
});

export const BP_TABS: ReadonlyArray<{ key: BpTab; label: string }> = Object.freeze([
  { key: "plan", label: "The plan" },
  { key: "counted", label: "How it's counted" },
  { key: "history", label: "History" },
] as Array<{ key: BpTab; label: string }>);
export type BpTab = "plan" | "counted" | "history";
export function bpTabFrom(v: string | null | undefined): BpTab {
  return (BP_TABS.find((t) => t.key === v)?.key || "plan") as BpTab;
}

/** The skip reasons the Profit plan offered (lib/profitPlan.ts DEFAULT_SKIP_REASONS, kept as they were). */
export const STEP_SKIP_REASONS = ["Not for us", "Not now, ask me next month", "The numbers look wrong", "Something else"] as const;

// -- small formatters, PURE -------------------------------------------------------------------------------------

function dollars(n: number): string {
  return `$${Math.round(Math.abs(n)).toLocaleString("en-US")}`;
}
/** A finding's number in its unit: $1,840 / 38% / 4.5 hours / 1,840 / $8.51 an hour. PURE. */
export function findingValue(f: Pick<Finding, "value" | "unit">): string | null {
  const v = f.value;
  if (v === null || v === undefined || !Number.isFinite(Number(v))) return null;
  const n = Number(v);
  if (f.unit === "usd") return `${n < 0 ? "-" : ""}${dollars(n)}`;
  if (f.unit === "pct") return `${Math.round(n * 10) / 10}%`;
  if (f.unit === "hours") return `${(Math.round(n * 10) / 10).toLocaleString("en-US")} hours`;
  if (f.unit === "usd_per_hour") return `${n < 0 ? "-" : ""}$${Math.abs(n).toFixed(2)} an hour`;
  return Math.round(n).toLocaleString("en-US");
}
/** "Worth $9,000 to $14,000 a year"; one end only; null when the step claims no money. PURE. */
export function worthWords(s: Pick<PlanStep, "worthLow" | "worthHigh">): string | null {
  const lo = s.worthLow, hi = s.worthHigh;
  if ((lo === null || lo === undefined) && (hi === null || hi === undefined)) return null;
  if (lo !== null && lo !== undefined && hi !== null && hi !== undefined && lo !== hi) return `${dollars(lo)} to ${dollars(hi)} a year`;
  return `${dollars((lo ?? hi) as number)} a year`;
}
/** "Mon 30 Nov 2026" from an ISO time (UTC). PURE. */
export function runDay(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(String(iso));
  if (Number.isNaN(d.getTime())) return "";
  return `${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getUTCDay()]} ${d.getUTCDate()} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

// -- verdicts and notes (the never-conflict rule, question 7) --------------------------------------------------

/**
 * The chat starters that always go to IDA's AI (the manager plan chats and the Business Manager), never to IDA
 * Basic's local answers. Walk 18 Nov 2026: "Talk through my Strategic Business Plan" got IDA Basic's trouble answer
 * ("The page says it comes with IDA Ultra ...") on an Ultra business. PURE.
 */
export function isAiStarter(text: string, managerStarters: readonly string[] = []): boolean {
  const t = String(text || "").trim().toLowerCase();
  if (!t) return false;
  return [BP_WORDS.starter, ...managerStarters].some((s) => String(s || "").trim().toLowerCase() === t);
}

/** "Not read this run" lines as one paragraph: each line a sentence, joined by spaces (walk 18 Nov 2026: they were
 *  joined with "; " and a closing ".", so the screen read "gross profit.; Your 2026 budget" and "(2 billed of 3).."). PURE. */
export function notReadWords(lines: readonly string[] | null | undefined): string {
  return (lines || []).map((s) => String(s || "").trim()).filter(Boolean)
    .map((s) => (/[.!?]$/.test(s) ? s : `${s}.`)).join(" ");
}

/**
 * A verdict in the owner's words (Brandon, 17 Nov 2026, approvals item 5): On track / Keep an eye on / Needs
 * attention. Watch and Focus are the FOCUS SETTING (FOCUS_WORDS), so a verdict never uses those words.
 */
export const VERDICT_WORDS: Readonly<Record<Verdict, string>> = Object.freeze({ doing_well: "On track", watch: "Keep an eye on", focus: "Needs attention" });
/** The verdict pill: the shared verdict; ", set by IDA" when her downstream note changed the product's own reading. PURE. */
export function verdictPill(f: Pick<Finding, "verdict" | "downstreamNote">): string {
  return `${VERDICT_WORDS[f.verdict] || f.verdict}${f.downstreamNote ? ", set by IDA" : ""}`;
}
export function verdictTone(v: Verdict): "ok" | "warn" | "bad" {
  return v === "doing_well" ? "ok" : v === "watch" ? "warn" : "bad";
}
/** "IDA Business Manager, downstream note · after SPARK and STELLA". PURE. */
export function noteWho(f: Pick<Finding, "fromPieces">): string {
  const from = (f.fromPieces || []).map((p) => PIECE_LABEL[p] || String(p).toUpperCase());
  const after = from.length === 0 ? "" : from.length === 1 ? from[0] : `${from.slice(0, -1).join(", ")} and ${from[from.length - 1]}`;
  return `${BUSINESS_PLAN_NAMES.name}, downstream note${after ? ` · after ${after}` : ""}`;
}
/** Movement is a fact: "Movement: up. That is a fact. ..." (only shown under a finding IDA's note changed). PURE. */
export function movementLine(f: Pick<Finding, "movement">): string | null {
  if (!f.movement) return null;
  return `Movement: ${f.movement}. That is a fact. Whether it is good for the business is the shared verdict.`;
}
/** A product report's two columns: On track, and the rest with Needs attention ahead of Keep an eye on. PURE. */
export function splitFindings(fs: Finding[] | null | undefined): { well: Finding[]; focus: Finding[] } {
  const list = fs || [];
  const rest = list.filter((f) => f.verdict !== "doing_well");
  return { well: list.filter((f) => f.verdict === "doing_well"), focus: [...rest.filter((f) => f.verdict === "focus"), ...rest.filter((f) => f.verdict !== "focus")] };
}

// -- the small accounts (plain numbers, nothing said about them) and the manager offer -------------------------

export const SMALL_WORDS = Object.freeze({
  open: (n: number) => `Detailed report: ${n} small ${n === 1 ? "account" : "accounts"}, numbers only`,
  account: "Account",
  budget: "Budget for the quarter",
  noBudget: "No budget",
  onReport: "Smaller accounts are listed with their numbers and no comment on your Financial Strategy's Report.",
});
/** The detailed report's rows: the account, this quarter, the quarter before, its budget. Numbers only. PURE. */
export function smallAccountRows(s: SmallAccounts | null | undefined): Array<{ key: string; name: string; amount: string; before: string; budget: string }> {
  const usd = (n: number) => `${n < 0 ? "-" : ""}${dollars(n)}`;
  return (s?.accounts || []).map((a) => ({
    key: a.key, name: `${a.name}${a.code ? ` (${a.code})` : ""}`, amount: usd(Number(a.amount) || 0), before: usd(Number(a.before) || 0),
    budget: a.budget === null || a.budget === undefined ? SMALL_WORDS.noBudget : usd(Number(a.budget) || 0),
  }));
}
/** The plan page's line: the rule's first sentence, and where the list is (the list itself is on the Report). PURE. */
export function smallRuleShort(s: Pick<SmallAccounts, "rule" | "accounts">): string {
  const first = String(s.rule || "").split(/(?<=\.)\s+/)[0] || "";
  return `${first}${(s.accounts || []).length > 0 ? ` ${SMALL_WORDS.onReport}` : ""}`.trim();
}
export const OFFER_WORDS = Object.freeze({
  openAgents: (managerName: string) => `Open the ${managerName} on Agents`,
  switched: (managerName: string) => `Switched on: ${managerName}, on Ask me first. Its day and time are on Settings > IDA > Agents.`,
  kept: (managerName: string) => `The ${managerName} stays off. Your focus is saved.`,
});
/** What the offer's yes writes on the manager's own role: on, at Ask me first. Never Automatic. PURE. */
export function offerPatch(): { enabled: true; mode: "review" } {
  return { enabled: true, mode: "review" };
}
/** The cards across a report's top: each finding with a number, at most five. PURE. */
export function findingCards(fs: Finding[] | null | undefined, max = 5): Array<{ key: string; label: string; big: string; sub: string; movement: Finding["movement"] }> {
  return (fs || [])
    .map((f) => ({ f, big: findingValue(f) }))
    .filter((x) => x.big !== null)
    .slice(0, max)
    .map(({ f, big }) => ({ key: f.key, label: f.metric, big: big as string, sub: [f.movement ? `${f.movement === "up" ? "up" : f.movement === "down" ? "down" : "flat"}` : null, f.period].filter(Boolean).join(", "), movement: f.movement }));
}
/** "Same run as your Strategic Business Plan" + the run's day, or null when the run has no date yet. PURE. */
export function sameRunLine(runAt: string | null | undefined): string | null {
  const d = runDay(runAt);
  return d ? `Same run as your ${BUSINESS_PLAN_NAMES.plan}, ${d}` : null;
}
/** An Adjustments card's origin (il.strategy_change.proposed_from): this page, or the Strategic Business Plan. PURE. */
export function fromWords(c: { proposedFrom?: string | null; proposed_from?: string | null; from?: string | null } | null | undefined): string {
  // LUMEN's managers page sends `from` on Adjustments (walk 18 Nov 2026: an approved card from the plan said "From: this page").
  const from = c?.proposedFrom ?? c?.proposed_from ?? c?.from ?? null;
  return from === "business_plan" ? `From: your ${BUSINESS_PLAN_NAMES.plan}` : "From: this page";
}

// -- strategies and focus -------------------------------------------------------------------------------------

export const STATUS_WORDS: Readonly<Record<Strategy["status"], string>> = Object.freeze({ on_track: VERDICT_WORDS.doing_well, watch: VERDICT_WORDS.watch, focus: VERDICT_WORDS.focus, not_started: "Not started" });
export function statusTone(s: Strategy["status"]): "ok" | "warn" | "bad" | "gray" {
  return s === "on_track" ? "ok" : s === "watch" ? "warn" : s === "focus" ? "bad" : "gray";
}
export const FOCUS_WORDS: Readonly<Record<Focus, string>> = Object.freeze({ focus: "Focus", watch: "Watch", off: "Off" });
export const FOCUS_CHOICES: ReadonlyArray<Focus> = Object.freeze(["focus", "watch", "off"] as Focus[]);
/** "What that means this quarter", one line per strategy and focus (the mockup's words). PURE. */
export function focusMeaning(piece: Piece, focus: Focus): string {
  if (focus === "off") return "Not read. Only for a product you do not have.";
  if (focus === "watch") {
    if (piece === "arion") return "Report only. Posts you already switched on keep running.";
    if (piece === "stella") return "Report only. Rising costs still reach your plan.";
    return "Report only. Numbers read and verdicts shown; no weekly work and no changes proposed.";
  }
  if (piece === "arion") return "Weekly posts, blog, Google profile, reviews and SEO from the Digital Brand Manager.";
  if (piece === "spark") return "Weekly campaigns, win-back and call list from the Growth Manager.";
  if (piece === "oliver") return "Weekly office work, plus the job-hours and forecast checks.";
  return "Weekly books work, plus the cost-trend and budget checks.";
}
/** "Growth, Operations": the strategies on Focus, short. PURE. */
export function focusSummary(ss: Strategy[] | null | undefined): string {
  const on = (ss || []).filter((s) => s.focus === "focus").map((s) => s.strategyName.replace(/ Strategy$/, ""));
  return on.length ? on.join(", ") : BP_WORDS.focusNone;
}
/** The strategy card's line: its most pressing finding's words, else its goal. PURE. */
export function strategyLine(s: Strategy, fs: Finding[] | null | undefined): string | null {
  const rank: Record<Verdict, number> = { focus: 0, watch: 1, doing_well: 2 };
  const mine = (fs || []).filter((f) => f.piece === s.piece).sort((a, b) => rank[a.verdict] - rank[b.verdict]);
  return mine[0]?.words || s.goal || null;
}
/** "Digital Brand Manager · Watch · Q1 2027 · version 2". PURE. */
export function strategyMeta(s: Strategy): string {
  return [s.managerName, FOCUS_WORDS[s.focus] || s.focus, s.quarter, s.version ? `version ${s.version}` : null].filter(Boolean).join(" · ");
}

// -- the plan's head and Home's line ---------------------------------------------------------------------------

/** "Draft · version 1 · written Mon 30 Nov 2026 · Dec 2025 to Nov 2026". PURE. */
export function planStamp(page: Pick<BusinessPlanPage, "plan" | "howCounted">): string | null {
  const p = page.plan;
  if (!p) return null;
  const status = p.status === "approved" ? "Approved" : p.status === "replaced" ? "Replaced" : "Draft";
  const day = runDay(p.runAt);
  return [status, `version ${p.version}`, day ? `written ${day}` : null, page.howCounted?.period || null, p.label || null].filter(Boolean).join(" · ");
}
export function waitingUpdates(page: Pick<BusinessPlanPage, "updates"> | null | undefined): number {
  return (page?.updates || []).filter((u) => u.status === "waiting").length;
}
export function waitingSteps(page: Pick<BusinessPlanPage, "steps"> | null | undefined): number {
  return (page?.steps || []).filter((s) => s.status === "waiting").length;
}
/**
 * Home > IDA, this morning: the IDA Business Manager's one line (scope row 15), from the page's own data:
 * "Strategic Business Plan: 2 updates wait for your yes". Null when there is no plan or no IDA Ultra (no line). PURE.
 */
export function homeLine(page: BusinessPlanPage | null | undefined, now: Date = new Date()): string | null {
  if (!page || !page.gate?.ultra) return null;
  // No plan yet (D-SBP-NOT-VISIBLE-1120, Brandon 20 Nov 2026, A: Home's "IDA, this morning" links to the plan): still a
  // line, so Open the plan is there before the first run.
  if (!page.plan) return `${BUSINESS_PLAN_NAMES.plan}: your ${defaultPlanYear(now)} plan is not written yet`;
  const u = waitingUpdates(page), s = waitingSteps(page);
  const parts: string[] = [];
  if (u) parts.push(`${u} ${u === 1 ? "update" : "updates"}`);
  if (s) parts.push(`${s} ${s === 1 ? "step" : "steps"}`);
  const head = `${BUSINESS_PLAN_NAMES.plan}: `;
  if (!parts.length) return page.plan.status === "draft" ? `${head}your ${page.plan.year} plan waits for your OK` : `${head}nothing waits for you`;
  return `${head}${parts.join(" and ")} ${u + s === 1 ? "waits" : "wait"} for your yes`;
}

// -- the actionable plan's steps (ported from the Profit plan's Your plan, every button kept) ------------------

/** Which buttons a step shows, by its status (Approve / Skip with a reason / Change; Undo; Mark it done with a second yes). PURE. */
export function stepButtons(s: Pick<PlanStep, "status" | "asksOnceMore">): Array<"approve" | "skip" | "change" | "undo" | "done"> {
  if (s.status === "waiting") return ["approve", "skip", "change"];
  if (s.status === "approved") return ["done", "undo"];
  if (s.status === "skipped") return ["undo"];
  return [];
}
export function stepPill(s: Pick<PlanStep, "status" | "reason" | "who">): string | null {
  if (s.status === "approved") return `Approved: with the ${whoName(s.who)}`;
  if (s.status === "skipped") return `Skipped: ${s.reason || STEP_SKIP_REASONS[0]}`;
  if (s.status === "done") return "Done";
  return null;
}
/** The Change button's starter in the chat beside the report. PURE. */
export function stepChangeStarter(s: Pick<PlanStep, "rank" | "title">): string {
  return `Change step ${s.rank} of my ${BUSINESS_PLAN_NAMES.plan}: ${s.title}`;
}
export function updateChangeStarter(u: Pick<PlatformUpdate, "piece" | "now">): string {
  return `Change this update to my ${MANAGER_NAMES[u.piece].plan}: ${u.now}`;
}
/** The steps the run carried over from last month: the decided ones of an earlier plan (decisions kind skipped/approved). PURE. */
export function decisionLine(d: PlanDecision): string {
  const who = d.piece === "ida" ? BUSINESS_PLAN_NAMES.plan : MANAGER_NAMES[d.piece].plan;
  const kind = d.kind === "approved" ? "Approved" : d.kind === "declined" ? "Declined" : "Skipped";
  const day = runDay(d.at);
  return `${day ? `${day} · ` : ""}${who}: ${kind}. ${d.words}`;
}
