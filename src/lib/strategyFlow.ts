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
export interface GoalPath { key: string; title: string; math: string; realistic: boolean; note: string | null; recommended?: boolean }
export interface Goal {
  title: string; metric: string; headline: string; target: { perQuarter: number; source: string } | null;
  suggested: { perQuarter: number; why: string } | null; needsTarget: boolean;
  inputs: Array<{ label: string; detail: string | null; value: string; source: string | null }>;
  rateLine: string; paths: GoalPath[]; supporting: Array<{ label: string; now: string; target: string | null; why: string; source: string }>;
  realisticTimes: number; cantPromise: string; adjustNote: string; notMeasured: string | null;
  status: "open" | "accepted"; acceptedAt: string | null; acceptedBy: string | null;
}
export type PlanColumn = "you" | "ida" | "consultant";
export type PlanCardStatus = "waiting" | "approved" | "changed" | "skipped" | "asked";
export interface PlanCard {
  key: string; seq: number; column: PlanColumn; product: string | null; title: string; detail: string; closes: string | null; knowBy: string | null; effort: string | null;
  /** "draft": IDA wrote the thing itself (`draft` is its text, null until written); "action": a thing to do, in plain words. */
  kind?: "draft" | "action"; draft?: string | null;
  /** What IDA says for this card, and why, in one plain sentence each (no labels). `text`: the approved text. */
  say?: string; why?: string | null; text?: string | null;
  status: PlanCardStatus; change: string | null; reason: string | null; requestRef: string | null; handedTo: string | null;
}
export interface FlowPlan {
  watchOnly: boolean; watchKept: boolean; cards: PlanCard[]; current: PlanCard | null; decided: number; total: number; done: boolean;
  removed: string[]; consultantNote: string; ownConsultant: boolean; consultantName?: string | null; skipReasons: string[]; watchWords: string | null;
}
export interface FlowTrack {
  set: boolean; day: number | null; dayChoices: number[]; suggestedDay: number; rows: Array<{ label: string; start: string; target: string }>;
  monthsNote: string; rule: string; words: string;
  /** Rule 4.6.2: what the owner said beside what the data shows; a change waits where they disagree. */
  compare?: CompareRow[]; compareWords?: string | null;
  happened: { approved: Array<{ title: string; column: PlanColumn; product: string | null; change: string | null }>; skipped: Array<{ title: string; reason: string | null }>; asked: Array<{ title: string }> };
}
export interface CompareChange { was: string; now: string; why: string; status: "waiting" | "approved" | "declined"; decidedBy: string | null; decidedAt: string | null }
export interface CompareRow { key: string; label: string; said: string; data: string; source: FlowSource | null; agree: boolean; change: CompareChange | null }
/** What stops the plan being written, in plain words (Financial: invoices missing from the books). */
export interface WriteBlock { key: string; words: string; action: string; source: FlowSource | null }
/** A document the chat shows as a card and opens in the right pane, its sections as tabs (the brief, Where you are today, the plan). */
export interface FlowDoc { key: string; type?: string; title: string; kicker: string | null; at: string | null; sections: Array<{ heading: string | null; paragraphs: string[]; bullets: string[] }> }
export type FlowStepKey = "discover" | "assess" | "goal" | "plan" | "track";
export interface FlowView {
  enabled: boolean; soon?: boolean; locked?: boolean; lockedWords?: string; message?: string;
  piece: Piece; year: number; name: string; manager?: string; agent?: string; site?: { domain: string | null } | null; focus?: Focus;
  step?: FlowStepKey | "write" | "done";
  steps?: Array<{ key: FlowStepKey; label: string; n: number; state: "done" | "current" | "todo" }>;
  discover?: { total: number; answered: number; withData: number; done: boolean; currentKey: string | null; cards: DiscoverCard[]; retired?: RetiredAnswer[] };
  /** ONLY IDA'S OWN WORDS ARE A BRIEF (D-SBP-BRIEF-SILENT-FALLBACK, 20 Nov 2026). written false = the writing pass did
   *  not write one: `words` says so and canWrite offers Write my brief. An older server answer has only text + source. */
  brief?: { text: string | null; source: string; written?: boolean; canWrite?: boolean; words?: string | null; at?: string | null; sections?: Array<{ heading: string | null; text: string }> } | null;
  /** The chat's documents: the brief IDA wrote, Where you are today, the written plan. */
  documents?: FlowDoc[];
  /** The next strategy to do once this one's plan is written. */
  next?: { piece: Piece; name: string; questions: number; started: boolean; words: string } | null;
  assess?: Assess | null; goal?: Goal | null; plan?: FlowPlan | null; track?: FlowTrack | null;
  writeBlock?: WriteBlock | null;
  written?: { planId: string; version: number; year: number; at: string | null; label: string; keptEarlier?: boolean; path: string } | null;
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
export function decidePlanCard(api: Pick<PlanApi, "post">, piece: Piece, year: number, key: string, body: { action: "approve" | "change" | "skip" | "ask" | "reopen" | "draft" | "redraft"; text?: string; reason?: string }): Promise<FlowView> {
  return api.post<FlowView>(base(piece, year, `/plan/${encodeURIComponent(key)}`), body);
}
export function setCheckIn(api: Pick<PlanApi, "post">, piece: Piece, year: number, day: number): Promise<FlowView> {
  return api.post<FlowView>(base(piece, year, "/track"), { day });
}
/** The owner's yes or no to a check-in change ("You said" against "Your data shows"). Nothing changes without it. */
export function decideCheckInChange(api: Pick<PlanApi, "post">, piece: Piece, year: number, key: string, action: "approve" | "decline" | "reopen"): Promise<FlowView> {
  return api.post<FlowView>(base(piece, year, `/track/changes/${encodeURIComponent(key)}`), { action });
}
/** Write my brief: IDA writes the brief again from the saved answers (the owner's own press). */
export function writeBriefAgain(api: Pick<PlanApi, "post">, piece: Piece, year: number): Promise<FlowView> {
  return api.post<FlowView>(base(piece, year, "/brief"), {});
}
export function writePlanFromFlow(api: Pick<PlanApi, "post">, piece: Piece, year: number): Promise<FlowView> {
  return api.post<FlowView>(base(piece, year, "/write"), {});
}

/* ── words ───────────────────────────────────────────────────────────────── */

/** What the chat types to start: the exact words in the How To and the walk. */
export const FLOW_STARTER = (year: number) => `Let's do my ${year} business plan`;

/* ── THE INTERVIEW HAS ITS OWN CHAT (approved mockup MOCKUP_PLAN_INTERVIEW_IN_CHAT_2026-11-20 decision 1; Brandon,
   20 Nov 2026: "I don't know why it's all contained in this hard to read side panel instead of just creating this all
   in a regular AI style chat"). One chat per strategy and plan year, named for it, in the regular Ask IDA chat. ── */

/** The chat's name: "2027 plan: Digital Brand". PURE. */
export const strategyChatTitle = (year: number, name: string): string => `${year} plan: ${String(name).replace(/ Strategy$/, "")}`;
const STARTER_PIECE: Readonly<Record<string, Piece>> = Object.freeze({ "digital brand": "arion", growth: "spark", operations: "oliver", financial: "stella" });
/**
 * A typed starter ("Let's do my 2027 business plan", "Let's do my Growth Strategy for 2027") -> the strategy chat it
 * belongs in, else null. A strategy whose interview is not open yet begins with Digital Brand, as the server does. PURE.
 */
export function strategyStarterOf(text: string): StrategyFlowRef | null {
  const t = String(text || "").toLowerCase().replace(/[\u2018\u2019]/g, "'").trim();
  let m = /^let'?s do my (20\d\d) business plan\b/.exec(t);
  if (m) return { piece: "arion", year: Number(m[1]) };
  m = /^let'?s do my (digital brand|growth|operations|financial) strategy for (20\d\d)\b/.exec(t);
  if (!m) return null;
  const piece = STARTER_PIECE[m[1]];
  return { piece: CHAT_PIECES.includes(piece) ? piece : "arion", year: Number(m[2]) };
}
/** The chat a strategy's interview lives in: the one marked for it, else an older chat named by its starter. PURE. */
export function findStrategyChat<C extends { id: string; title: string; strategy?: StrategyFlowRef | null }>(chats: ReadonlyArray<C>, ref: StrategyFlowRef, name: string): C | null {
  const marked = chats.find((c) => c.strategy && c.strategy.piece === ref.piece && c.strategy.year === ref.year);
  if (marked) return marked;
  const starter = FLOW_STARTER_FOR(ref.year, { piece: ref.piece, name }).toLowerCase();
  const title = strategyChatTitle(ref.year, name).toLowerCase();
  const norm = (x: string) => String(x || "").toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\u2026$/, "").trim();
  return chats.find((c) => { const n = norm(c.title); return n.length >= 12 && (n === title || starter.startsWith(n) || n.startsWith(starter)); }) || null;
}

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
  writeBrief: "Write my brief", writingBrief: "Writing your brief...",
  briefFailed: "IDA couldn't write your brief just now. Your answers are saved.",
  discoverDone: (n: number) => `All ${n} questions are answered or skipped. You can change any answer; the plan follows.`,
  working: "What's working", gaps: "Gaps", compared: "Compared with others", publicOnly: "public sources only",
  cantControl: "What we can't control", fullReport: (n: number) => `Open the full report: all ${n} checks, every source, and what IDA could not measure`,
  seeGoal: "See my goal", accept: "Accept this goal", adjust: "Adjust", setTarget: "Set my goal",
  targetAsk: "What's your goal: how many website quote requests each quarter?",
  you: "You", ida: "IDA, in your products", consultant: (name: string) => `Consultant: ${name} can do this for you`, consultantOwn: "Consultant: this is you",
  askConsultant: (name: string) => `Ask ${name} about this`, asked: (name: string) => `Asked. ${name} sends a quote first; nothing is billed until you approve it.`,
  sentTo: (name: string) => `sent to ${name}`,
  makeFocus: "Make it a Focus", keepWatch: "Keep it on Watch",
  setCheckIn: "Set my check-in",
  write: (year: number) => `Write my ${year} plan from my answers`,
  writeNote: "IDA reads all four strategies once more and writes the plan. A plan written before this is kept as its own version.",
  keptEarlier: "Your earlier plan is still there as its own version (History, Versions of this plan).", waitsApproval: "The plan waits for your approval.",
  written: (v: number) => `Your plan is written: version ${v}, from your interview.`,
  openPlan: "Open your Strategic Business Plan", openFull: "Open the full view",
  loadFailed: "Your strategy could not be read just now. Nothing was changed.",
});

/** Is this IDA's own brief? Only then is it shown as one (an older server answer: by its source). PURE. */
export const briefWritten = (b: NonNullable<FlowView["brief"]>): boolean => (b.written ?? b.source === "ida") && !!b.text;
/** May the owner ask IDA to write it (again)? PURE. */
export const briefCanWrite = (b: NonNullable<FlowView["brief"]>): boolean => !briefWritten(b) && (b.canWrite ?? b.source !== "ida");

export const SOURCE_TAG: Readonly<Record<string, string>> = Object.freeze({ your_data: "Your data", you_said: "You said", playbook: "Playbook" });
/** The platform's own name on a consultant card, for a business no agency is linked to. */
export const PLATFORM_CONSULTANT_NAME = "IDA";
/**
 * Who the Consultant card names (Brandon, 7 Dec 2026: "it should be from ida or the agency they are linked to if they
 * are linked to an agency"): the name the server read for this business (LUMEN strategyFlow consultantNameOf: the
 * linked agency's name from data), IDA when there is none. Never a name written here. PURE.
 */
export function consultantNameOf(plan: { consultantName?: string | null } | null | undefined): string {
  return String(plan?.consultantName ?? "").trim() || PLATFORM_CONSULTANT_NAME;
}
export const COLUMN_LABEL = (c: PlanColumn, own = false, consultantName: string = PLATFORM_CONSULTANT_NAME): string => (c === "you" ? FLOW_WORDS.you : c === "ida" ? FLOW_WORDS.ida : own ? FLOW_WORDS.consultantOwn : FLOW_WORDS.consultant(consultantName));

/** "Approved", "Your answer", "Skipped" under an answered card. PURE. */
export function cardStatusWords(s: CardStatus | PlanCardStatus): string {
  return s === "approved" ? "Approved" : s === "changed" ? "Your answer" : s === "skipped" ? "Skipped" : s === "asked" ? "Asked" : "Waits for you";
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
/**
 * The strategies whose interview is open IN THE CHAT (LUMEN strategyFlow/registry.js LIVE): all four. Digital Brand and
 * Growth since 20 Nov 2026 (Brandon approved the interview-in-chat design); Operations and Financial since 22 Nov 2026
 * on that same chat (their questions and rules approved 20 Nov, scope 4.5 and 4.6). A business LUMEN answers "soon"
 * for (Operations on OLIVER Front Desk) reads its words in the chat.
 */
export const CHAT_PIECES: ReadonlyArray<Piece> = Object.freeze(["arion", "spark", "oliver", "stella"] as Piece[]);
/** The pieces whose strategy PAGE runs the five steps as tabs (Digital Brand). The other three pages keep their own tabs (Gate D). */
export const FLOW_PIECES: ReadonlyArray<Piece> = Object.freeze(["arion"] as Piece[]);
