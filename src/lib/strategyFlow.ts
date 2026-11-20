// lib/strategyFlow.ts - THE STRATEGY CONSULTANT FLOW (A-SBP-CONSULTANT-FLOW; approved by Brandon 20 Nov 2026:
// walks/MOCKUP_STRATEGY_CONSULTANT_FLOW_2026-11-20, all 10 decisions as recommended, chat first). The contract with
// LUMEN (services/il/strategyFlow/flow.js flowView; routes /il/business-plan/flow/:piece) and the pure words both
// screens share: the Ask IDA chat's strategy_flow card (the whole job, one card at a time) and the strategy page's
// tabs (the full view). PURE except the API functions.
//
// Brandon, 20 Nov 2026: "I would expect first for me to have to answer questions ... in like an interview or to save
// usage like it has like the cards with an approve change, skip. I need to see actual details of it though and then
// I'd want an initial analysis Here's where you are, here's what we recommend with like a realistic goal".
import { BP_BASE, type Focus, type Piece, type PlanApi } from "./businessPlan";

export interface FlowSource { label: string; path: string }
export interface FlowDataLine { text: string; source: FlowSource | null; measured: boolean }
/** An answer saved to a question that is no longer asked: kept in the history under the words it was asked in. */
export interface RetiredAnswer { key: string; question: string; status: string; answer: string | null; decidedBy: string | null; decidedAt: string | null }
export type CardStatus = "waiting" | "approved" | "changed" | "skipped";
export interface DiscoverCard {
  key: string; seq: number; question: string; why: string; feeds: string; data: FlowDataLine[]; draft: string | null;
  /** Generic starting points shown as chips under the question (the same for every business); a tap fills the answer box. */
  examples?: string[];
  status: CardStatus; answer: string | null; decidedBy: string | null; decidedAt: string | null;
}
export interface AssessRow { key: string; title: string; verdict: "doing_well" | "watch" | "focus"; verdictWords: string; detail: string; sources: FlowSource[] }
export interface AssessTile { key: string; label: string; value: string; sub: string | null; move: "up" | "down" | null; measured: boolean }
export interface Assess {
  stamp: string; tiles: AssessTile[]; oneLine: string;
  working: { total: number; top: AssessRow[]; all: AssessRow[] };
  gaps: { total: number; top: AssessRow[]; all: AssessRow[] };
  compared: { rows: Array<{ site: string; you: boolean; avgPosition: string; onPageOne: string; from: string }>; privacy: string };
  cantControl: string[];
  report: { rows: Array<{ check: string; found: string; source: FlowSource | null; measured: boolean; flag: string | null }>; measured: number; total: number };
}
/** One of the goal's own tiles (Growth: new revenue, customers, people who need to ask, budget), with its source. */
export interface GoalTile { key: string; label: string; value: string; source: string | null; note?: string | null }
export interface GoalPath { key: string; title: string; math: string; realistic: boolean; note: string | null; recommended?: boolean }
export interface Goal {
  title: string; metric: string; headline: string;
  /** The goal the owner set. Digital Brand: leads a quarter (perQuarter). Growth: revenue for the year (goalCents). */
  target: { perQuarter?: number; goalCents?: number; source: string } | null;
  suggested: { perQuarter?: number; value?: number; words?: string; why: string } | null; needsTarget: boolean;
  /** EACH STRATEGY CARRIES ITS OWN GOAL WORDS (A-SBP-GROWTH-FLOW, 20 Nov 2026): how the screen asks for the goal, the
   *  box it is typed in, and the row that shows it. Every owner-set number is a GOAL, never a target or a number. */
  ask?: string; entry?: { value: number | null; prefix: string | null; min: number };
  targetRow?: { label: string; value: string; source: string } | null; tiles?: GoalTile[];
  inputs: Array<{ label: string; detail: string | null; value: string; source: string | null }>;
  rateLine: string; paths: GoalPath[]; supporting: Array<{ label: string; now: string; target: string | null; why: string; source: string }>;
  realisticTimes: number; cantPromise: string; adjustNote: string; notMeasured: string | null;
  status: "open" | "accepted"; acceptedAt: string | null; acceptedBy: string | null;
}
export type PlanColumn = "you" | "ida" | "consultant";
export type PlanCardStatus = "waiting" | "approved" | "changed" | "skipped" | "asked";
export interface PlanCard {
  key: string; seq: number; column: PlanColumn; product: string | null; title: string; detail: string; closes: string | null; knowBy: string | null; effort: string | null;
  status: PlanCardStatus; change: string | null; reason: string | null; requestRef: string | null; handedTo: string | null;
}
export interface FlowPlan {
  watchOnly: boolean; watchKept: boolean; cards: PlanCard[]; current: PlanCard | null; decided: number; total: number; done: boolean;
  removed: string[]; consultantNote: string; ownConsultant: boolean; skipReasons: string[]; watchWords: string | null;
}
/** The check-in's comparison (rule 4.6.2): what the owner said beside what the data shows, and a change card where
 *  they disagree. Nothing changes without the owner's yes. */
export interface CompareRow {
  key: string; label: string; said: string; data: string; source: FlowSource | null; agree: boolean;
  change: { was: string; now: string; why: string; status: "waiting" | "approved" | "declined"; decidedBy: string | null; decidedAt: string | null } | null;
}
export interface FlowNext { piece: Piece; name: string; agent: string; questions: number; started: boolean; words: string }
export interface FlowTrack {
  compare?: CompareRow[]; compareWords?: string | null;
  set: boolean; day: number | null; dayChoices: number[]; suggestedDay: number; rows: Array<{ label: string; start: string; target: string }>;
  monthsNote: string; rule: string; words: string;
  happened: { approved: Array<{ title: string; column: PlanColumn; product: string | null; change: string | null }>; skipped: Array<{ title: string; reason: string | null }>; asked: Array<{ title: string }> };
}
export type FlowStepKey = "discover" | "assess" | "goal" | "plan" | "track";
export interface FlowView {
  enabled: boolean; soon?: boolean; locked?: boolean; lockedWords?: string; message?: string;
  piece: Piece; year: number; name: string; manager?: string; agent?: string; site?: { domain: string | null } | null; focus?: Focus;
  step?: FlowStepKey | "write" | "done";
  steps?: Array<{ key: FlowStepKey; label: string; n: number; state: "done" | "current" | "todo" }>;
  discover?: { total: number; answered: number; withData: number; done: boolean; currentKey: string | null; cards: DiscoverCard[]; retired?: RetiredAnswer[] };
  brief?: { text: string; source: string } | null;
  assess?: Assess | null; goal?: Goal | null; plan?: FlowPlan | null; track?: FlowTrack | null;
  written?: { planId: string; version: number; year: number; at: string | null; label: string; keptEarlier?: boolean; path: string } | null;
  /** The next strategy to do once this one's plan is written (the chat card offers it). */
  next?: FlowNext | null;
  usage?: Record<string, string>; readAt?: string; notRead?: string[]; privacy?: string; path?: string; aiCalls?: number;
}

/** The chat's card part and the Research answer's field: which strategy, which year. */
export interface StrategyFlowRef { piece: Piece; year: number }
/** A strategy_flow reference, checked (one of the four strategies and a plan year). PURE. */
export function strategyFlowOf(v: unknown): StrategyFlowRef | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const o = v as Record<string, unknown>;
  const piece = typeof o.piece === "string" ? o.piece : "";
  const year = Number(o.year);
  if (!["arion", "spark", "oliver", "stella"].includes(piece) || !Number.isInteger(year) || year < 2020 || year > 2100) return null;
  return { piece: piece as Piece, year };
}

/* ── the API ─────────────────────────────────────────────────────────────── */

const base = (piece: Piece, year: number, tail = "") => `${BP_BASE}/flow/${piece}${tail}?year=${encodeURIComponent(String(year))}`;
export function getFlow(api: Pick<PlanApi, "get">, piece: Piece, year: number, refresh = false): Promise<FlowView> {
  return api.get<FlowView>(`${base(piece, year)}${refresh ? "&refresh=1" : ""}`);
}
export function decideCard(api: Pick<PlanApi, "post">, piece: Piece, year: number, key: string, body: { action: "approve" | "change" | "skip" | "reopen"; answer?: string }): Promise<FlowView> {
  return api.post<FlowView>(base(piece, year, `/cards/${encodeURIComponent(key)}`), body);
}
export function decideGoal(api: Pick<PlanApi, "post">, piece: Piece, year: number, body: { action: "accept" | "adjust"; target?: number }): Promise<FlowView> {
  return api.post<FlowView>(base(piece, year, "/goal"), body);
}
export function decidePlanCard(api: Pick<PlanApi, "post">, piece: Piece, year: number, key: string, body: { action: "approve" | "change" | "skip" | "ask" | "reopen"; text?: string; reason?: string }): Promise<FlowView> {
  return api.post<FlowView>(base(piece, year, `/plan/${encodeURIComponent(key)}`), body);
}
export function setCheckIn(api: Pick<PlanApi, "post">, piece: Piece, year: number, day: number): Promise<FlowView> {
  return api.post<FlowView>(base(piece, year, "/track"), { day });
}
export function decideCheckIn(api: Pick<PlanApi, "post">, piece: Piece, year: number, key: string, action: "approve" | "decline" | "reopen"): Promise<FlowView> {
  return api.post<FlowView>(base(piece, year, `/track/changes/${encodeURIComponent(key)}`), { action });
}
export function writePlanFromFlow(api: Pick<PlanApi, "post">, piece: Piece, year: number): Promise<FlowView> {
  return api.post<FlowView>(base(piece, year, "/write"), {});
}

/* ── words ───────────────────────────────────────────────────────────────── */

/** What the chat types to start: the exact words in the How To and the walk. */
export const FLOW_STARTER = (year: number) => `Let's do my ${year} business plan`;

/** The words a Start button sends to the chat for one strategy's row. */
export const FLOW_STARTER_FOR = (year: number, row?: { piece: Piece; name: string } | null): string => (row && row.piece !== "arion" ? `Let's do my ${row.name} for ${year}` : FLOW_STARTER(year));

export const FLOW_WORDS = Object.freeze({
  approve: "Approve", change: "Change", skip: "Skip", save: "Save my answer", back: "Never mind",
  why: "Why IDA asks", has: "What IDA already has", draft: "IDA's draft answer", noDraft: "IDA has no draft for this one. Type your answer, or skip it.",
  notMeasured: "Not measured yet",
  retiredTitle: "Asked earlier, no longer asked. Your answer is kept.",
  forExample: "For example", exampleHint: "Tap one to start, then make it yours.",
  skipNote: "Skip means it is never asked again this year.",
  allQuestions: (n: number) => `All ${n} questions`,
  discoverDone: (n: number) => `All ${n} questions are answered or skipped. You can change any answer; the plan follows.`,
  working: "What's working", gaps: "Gaps", compared: "Compared with others", publicOnly: "public sources only",
  cantControl: "What we can't control", fullReport: (n: number) => `Open the full report: all ${n} checks, every source, and what IDA could not measure`,
  seeGoal: "See my goal", accept: "Accept this goal", adjust: "Adjust", setTarget: "Set my goal",
  targetAsk: "What's your goal: how many website quote requests each quarter?",
  you: "You", ida: "IDA, in your products", consultant: "Consultant: IA can do this for you", consultantOwn: "Consultant: this is you",
  askIa: "Ask IA about this", asked: "Asked. IA sends a quote first; nothing is billed until you approve it.",
  makeFocus: "Make it a Focus", keepWatch: "Keep it on Watch",
  setCheckIn: "Set my check-in",
  compareTitle: "What you said, and what your data shows", youSaid: "You said", dataShows: "Your data shows", agree: "They agree",
  approveChange: "Approve the change", declineChange: "Keep what I said",
  changeApproved: "Approved: your plan follows your data here. What you said is kept in your answers.", changeDeclined: "Kept as you said.",
  startNext: (n: { name: string; started: boolean }) => `${n.started ? "Continue" : "Start"} the ${n.name.replace(/ Strategy$/, "")} interview`,
  write: (year: number) => `Write my ${year} plan from my answers`,
  writeNote: "IDA reads all four strategies once more and writes the plan. A plan written before this is kept as its own version.",
  keptEarlier: "Your earlier plan is still there as its own version (History, Versions of this plan).", waitsApproval: "The plan waits for your approval.",
  written: (v: number) => `Your plan is written: version ${v}, from your interview.`,
  openPlan: "Open your Strategic Business Plan", openFull: "Open the full view",
  loadFailed: "Your strategy could not be read just now. Nothing was changed.",
});

/* ── each strategy's own goal words (an older server answer falls back to Digital Brand's) ── */

/** How the screen asks for the goal. PURE. */
export const goalAsk = (g: Pick<Goal, "ask">): string => g.ask || FLOW_WORDS.targetAsk;
/** What the goal box starts with: the goal, else IDA's suggestion, else empty. PURE. */
export function goalEntryValue(g: Pick<Goal, "entry" | "target" | "suggested">): string {
  if (g.entry) return g.entry.value === null || g.entry.value === undefined ? "" : String(g.entry.value);
  return g.target?.perQuarter ? String(g.target.perQuarter) : g.suggested?.perQuarter ? String(g.suggested.perQuarter) : "";
}
/** The row that shows the goal the owner set. PURE. */
export function goalTargetRow(g: Pick<Goal, "targetRow" | "target">): { label: string; value: string; source: string } | null {
  if (g.targetRow) return g.targetRow;
  return g.target?.perQuarter ? { label: "Your goal, a quarter", value: `${g.target.perQuarter} leads`, source: g.target.source } : null;
}
/** IDA's suggestion in words ("$228,000", "3"). PURE. */
export const goalSuggestedWords = (g: Pick<Goal, "suggested">): string => (g.suggested ? g.suggested.words || String(g.suggested.value ?? g.suggested.perQuarter ?? "") : "");

export const SOURCE_TAG: Readonly<Record<string, string>> = Object.freeze({ your_data: "Your data", you_said: "You said", playbook: "Playbook" });
export const COLUMN_LABEL = (c: PlanColumn, own = false): string => (c === "you" ? FLOW_WORDS.you : c === "ida" ? FLOW_WORDS.ida : own ? FLOW_WORDS.consultantOwn : FLOW_WORDS.consultant);

/** "Approved", "Your answer", "Skipped" under an answered card. PURE. */
export function cardStatusWords(s: CardStatus | PlanCardStatus): string {
  return s === "approved" ? "Approved" : s === "changed" ? "Your answer" : s === "skipped" ? "Skipped" : s === "asked" ? "Asked IA" : "Waits for you";
}

/** The strategy page's tabs (decision 1 A): the five steps, then Needs you. The old tab each one holds (Gate D). */
export type FlowTab = FlowStepKey | "needs-you";
export const FLOW_TABS: ReadonlyArray<{ key: FlowTab; label: string; holds: string }> = Object.freeze([
  { key: "discover", label: "Discover", holds: "the interview (the plan chat's questions, as cards)" },
  { key: "assess", label: "Where you are", holds: "Report" },
  { key: "goal", label: "Your goal", holds: "Strategy: Goal, How we judge it" },
  { key: "plan", label: "Who does what", holds: "Strategy: the rest, version history, the Playbook link" },
  { key: "track", label: "Track", holds: "Adjustments, Weeks of the quarter" },
  { key: "needs-you", label: "Needs you", holds: "Needs you" },
]);
/** The tab a link asks for; the old names still open their new home (report -> Where you are ...). PURE. */
export function flowTabFrom(v: string | null | undefined): FlowTab {
  if (v === "report" || v === "results") return "assess";
  if (v === "strategy" || v === "plan-doc") return "plan";
  if (v === "adjustments") return "track";
  return (FLOW_TABS.find((t) => t.key === v)?.key || "discover") as FlowTab;
}
/** The pieces whose strategy page runs the five steps today: Digital Brand, and Growth since 20 Nov 2026
 *  (LUMEN strategyFlow/registry.js LIVE; Operations and Financial come next). */
export const FLOW_PIECES: ReadonlyArray<Piece> = Object.freeze(["arion", "spark"] as Piece[]);
