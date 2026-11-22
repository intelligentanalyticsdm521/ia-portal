// lib/planHome.ts - THE PLAN OWNS ITS STRATEGIES (D-SBP-LOST-IN-SEPARATE-CHATS, 22 Nov 2026). The contract of LUMEN's
// GET /il/business-plan/home (services/il/strategyFlow/planHome.js) and the pure words both plan screens share:
//
//   Open the plan          the plan as a BINDER DOCUMENT (components/ida/PlanBinder.tsx)
//   Work on it with IDA    the interview INSIDE the plan (components/ida/PlanWork.tsx): the four strategies with their
//                          status, the five steps, "You're on: ...", and the right pane's What's happening
//
// Brandon, on Intelligent Analytics, 22 Nov 2026: "I don't know if things are running I don't know if I'm done, it
// also started a digital brand chat instead of keeping it inside the business plan." Approved mockup:
// walks/MOCKUP_PLAN_INTERVIEW_IN_CHAT_2026-11-20.html (v6). PURE: no React; the two calls take the api.
import { BP_BASE, type Piece, type PlanApi, type PlanDecision, type Verdict } from "./businessPlan";
import type { PdfBlock } from "./simplePdf";

export type StrategyState = "soon" | "not_started" | "in_progress" | "done";
export interface HomeStep { n: number; label: string; state: "done" | "current" | "todo" }
export interface HomeStrategy {
  piece: Piece; name: string; short: string; agent: string; state: StrategyState;
  /** "not started" · "step 2 of 5" · "done" · "comes next" */
  words: string; stepN: number | null; on: string | null; detail: string | null;
  /** "You're on: Discover · question 4 of 12. Nothing is running." */
  line: string; steps: HomeStep[];
}
export type HappeningState = "waiting" | "running" | "done" | "held";
export interface HappeningItem { state: HappeningState; words: string; product?: string | null; since?: string | null }
export interface Happening { items: HappeningItem[]; after: string | null; running: number }
export interface PlanThread { piece: Piece; year: number; conversationId: string | null; sourceChatId: string | null; title: string | null; movedAt: string | null }

export interface DocFinding { key: string; piece: Piece; title: string; words: string; verdict: Verdict; verdictWords: string | null }
export interface DocSummary {
  key: "summary"; label: string; kind: "summary";
  stand: string[]; standEmpty: string | null;
  goals: Array<{ piece: Piece; big: string | null; label: string; headline: string | null }>; goalsEmpty: string | null;
  priorities: Array<{ piece: Piece | null; name: string; words: string; section: string }>; prioritiesEmpty: string | null;
}
export interface DocStand { key: "stand"; label: string; kind: "stand"; meta: string; summary: string | null; needs: DocFinding[]; well: DocFinding[]; counts: { needs: number; well: number }; empty: string | null }
export interface DocStrategy {
  key: Piece; label: string; kind: "strategy"; piece: Piece; state: StrategyState; stateWords: string; line: string; started: boolean; meta: string;
  goal: string | null; how: string | null; told: string | null; working: string[]; gaps: string[];
  you: Array<{ title: string; change: string | null; text: string | null }>;
  ida: Array<{ title: string; product: string | null; change: string | null; text: string | null }>;
  consultant: string[]; watchOnly: boolean; stepsDone: number; stepsApproved: number; empty: string | null;
}
export interface DocMonths { key: "months"; label: string; kind: "months"; every?: string[]; months: Array<{ month: string; lines: string[] }>; empty: string | null }
export interface DocCheckins {
  key: "checkins"; label: string; kind: "checkins"; rule: string; empty: string | null; decisions: PlanDecision[];
  tracks: Array<{ piece: Piece; short: string; day: number; words: string; rows: Array<{ label: string; start: string | null; goal: string | null }>; changes: Array<{ label: string; was: string; now: string; status: string }>; waiting: number }>;
}
export type DocSection = DocSummary | DocStand | DocStrategy | DocMonths | DocCheckins;
export interface PlanDocument {
  title: string; business: string | null; year: number; status: string; planId: string | null; version: number | null;
  planStatus: "draft" | "approved" | "replaced" | null; canApprove: boolean; sections: DocSection[];
}
export interface PlanHome {
  enabled: boolean; locked?: boolean; lockedWords?: string; message?: string;
  year: number; title: string; status: { state: "not_started" | "in_progress" | "done"; done: number; total: number; words: string }; running: number;
  current: Piece; strategies: HomeStrategy[]; happening: Record<Piece, Happening>; threads: PlanThread[]; document: PlanDocument;
}

export function getPlanHome(api: Pick<PlanApi, "get">, year: number): Promise<PlanHome> {
  return api.get<PlanHome>(`${BP_BASE}/home?year=${encodeURIComponent(String(year))}`);
}
/** Put a strategy's conversation under the plan (the first one stays; LUMEN refuses another business's). */
export function adoptPlanThread(api: Pick<PlanApi, "post">, year: number, piece: Piece, body: { conversationId?: string | null; chatId?: string | null; title?: string | null }): Promise<{ ok: boolean; thread: PlanThread | null }> {
  return api.post<{ ok: boolean; thread: PlanThread | null }>(`${BP_BASE}/threads/${piece}?year=${encodeURIComponent(String(year))}`, body);
}

/* ── words ───────────────────────────────────────────────────────────────── */

export const HOME_WORDS = Object.freeze({
  modePlan: "Your plan",
  modeWork: "Work on it with IDA",
  happening: "What's happening",
  after: "After this",
  nothing: "Nothing is running yet. Things IDA starts after you say Use it show here.",
  loadFailed: "Your plan could not be read just now.",
  approve: "Approve the plan",
  change: "Change something",
  download: "Download PDF",
  approved: "Approved. Each step and each update still waits for its own yes.",
  workHere: "Work on it with IDA",
  backToPlan: "Back to the plan",
  sections: "Plan sections",
  strategies: "Strategies",
  startNote: "Nothing is sent when you open a strategy. IDA asks, you answer, and your answers are saved as you go.",
});
export const TAG_WORDS: Readonly<Record<HappeningState, string>> = Object.freeze({ waiting: "Waiting on you", running: "Running", done: "Done", held: "Not started yet" });

/** "since 21 Nov" for a Running row; "" with no date. PURE. */
export function sinceWords(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `since ${d.toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC" })}`;
}
/** What's happening for one strategy, shortened so the pane never scrolls far: the newest of each kind first. PURE. */
export function happeningRows(h: Happening | null | undefined, max = 6): { rows: HappeningItem[]; more: number } {
  const items = h?.items || [];
  const order: HappeningState[] = ["waiting", "running", "held", "done"];
  const sorted = [...items].sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state));
  return { rows: sorted.slice(0, max), more: Math.max(0, sorted.length - max) };
}

/* ── the plan's own address ──────────────────────────────────────────────── */

const PIECES: ReadonlyArray<Piece> = ["arion", "spark", "oliver", "stella"];
export function pieceFrom(v: string | null | undefined): Piece | null {
  return PIECES.includes(v as Piece) ? (v as Piece) : null;
}
/** The address of the interview inside the plan (the page that used to open a separate chat). PURE. */
export function planWorkRoute(base: string, piece: Piece | null, year?: number | null): string {
  const q = new URLSearchParams();
  q.set("show", "work");
  if (piece) q.set("piece", piece);
  if (year) q.set("year", String(year));
  return `${base}${base.includes("?") ? "&" : "?"}${q.toString()}`;
}

/* ── the chats that used to hold an interview ────────────────────────────── */

const PLAN_CHAT_TITLE = /^\s*(20\d\d) plan:\s*(digital brand|growth|operations|financial)\s*$/i;
const TITLE_PIECE: Readonly<Record<string, Piece>> = Object.freeze({ "digital brand": "arion", growth: "spark", operations: "oliver", financial: "stella" });
type ChatLike = { id: string; title: string; strategy?: { piece: Piece; year: number } | null; do_conversation_id?: string | null };
/** The strategy and year a chat was the interview of: its mark, else its name ("2027 plan: Digital Brand"). PURE. */
export function planChatRef(c: Pick<ChatLike, "title" | "strategy">): { piece: Piece; year: number } | null {
  if (c.strategy && PIECES.includes(c.strategy.piece) && Number.isInteger(c.strategy.year)) return { piece: c.strategy.piece, year: c.strategy.year };
  const m = PLAN_CHAT_TITLE.exec(String(c.title || ""));
  return m ? { piece: TITLE_PIECE[m[2].toLowerCase()], year: Number(m[1]) } : null;
}
/** Is this chat a strategy's interview? Those live inside Strategic Business Plan now, not in the chat list. PURE. */
export const isPlanChat = (c: Pick<ChatLike, "title" | "strategy">): boolean => planChatRef(c) !== null;
/** The chat a strategy's interview was held in, for moving its conversation under the plan. PURE. */
export function planChatFor<C extends ChatLike>(chats: ReadonlyArray<C>, piece: Piece, year: number): C | null {
  const all = chats.filter((c) => { const r = planChatRef(c); return !!r && r.piece === piece && r.year === year; });
  // The one that has a conversation on the server first (a dead chat that never reached it holds nothing).
  return all.find((c) => !!c.do_conversation_id) || all[0] || null;
}
/** The plan thread's chat id: never a chat in the list, so nothing is ever made there. PURE. */
export const planThreadId = (year: number, piece: Piece): string => `plan-${year}-${piece}`;

/* ── the document as a file ──────────────────────────────────────────────── */


/** The binder as the blocks of a PDF: every section, in order, in the words on screen. PURE. */
export function documentBlocks(doc: PlanDocument): PdfBlock[] {
  const out: PdfBlock[] = [{ kind: "title", text: doc.title }, { kind: "meta", text: [doc.business, doc.status].filter(Boolean).join(" · ") }];
  const bullets = (items: ReadonlyArray<string>) => items.forEach((text) => out.push({ kind: "bullet", text }));
  for (const s of doc.sections) {
    if (s.kind !== "summary") out.push({ kind: "pagebreak" });
    out.push({ kind: "heading", text: s.kind === "summary" ? "Summary" : s.label });
    if (s.kind === "summary") {
      out.push({ kind: "subheading", text: "Where you stand" });
      if (s.stand.length) s.stand.forEach((text) => out.push({ kind: "para", text })); else out.push({ kind: "para", text: s.standEmpty || "" });
      out.push({ kind: "subheading", text: `Your ${doc.year} goals` });
      if (s.goals.length) bullets(s.goals.map((g) => (g.big ? `${g.big} ${g.label}` : g.label))); else out.push({ kind: "para", text: s.goalsEmpty || "" });
      out.push({ kind: "subheading", text: "Three priorities" });
      if (s.priorities.length) bullets(s.priorities.map((p, i) => `${i + 1}. ${p.name}: ${p.words}`)); else out.push({ kind: "para", text: s.prioritiesEmpty || "" });
    } else if (s.kind === "stand") {
      out.push({ kind: "meta", text: s.meta });
      if (s.empty) out.push({ kind: "para", text: s.empty });
      if (s.summary) out.push({ kind: "para", text: s.summary });
      if (s.needs.length) { out.push({ kind: "subheading", text: "Needs improving" }); bullets(s.needs.map((f) => `${f.title}. ${f.words}`.trim())); }
      if (s.well.length) { out.push({ kind: "subheading", text: "Going well" }); bullets(s.well.map((f) => `${f.title}. ${f.words}`.trim())); }
    } else if (s.kind === "strategy") {
      out.push({ kind: "meta", text: s.meta });
      if (!s.started) { out.push({ kind: "para", text: s.empty || "" }); continue; }
      if (s.goal) { out.push({ kind: "subheading", text: "The goal" }); out.push({ kind: "para", text: s.goal }); }
      if (s.how) { out.push({ kind: "subheading", text: "How" }); out.push({ kind: "para", text: s.how }); }
      if (s.told) { out.push({ kind: "subheading", text: "What you told IDA" }); out.push({ kind: "para", text: s.told }); }
      if (s.you.length) { out.push({ kind: "subheading", text: "You" }); bullets(s.you.map((c) => `${c.title}${c.change ? ` (your change: ${c.change})` : ""}`)); }
      if (s.ida.length) { out.push({ kind: "subheading", text: "IDA, in your products" }); bullets(s.ida.map((c) => `${c.product ? `${c.product}: ` : ""}${c.title}${c.change ? ` (your change: ${c.change})` : ""}`)); }
      if (s.gaps.length) { out.push({ kind: "subheading", text: "Gaps it closes" }); bullets(s.gaps); }
      if (s.working.length) { out.push({ kind: "subheading", text: "What's working" }); bullets(s.working); }
      if (s.consultant.length) { out.push({ kind: "subheading", text: "Consultant work asked for" }); bullets(s.consultant); }
    } else if (s.kind === "months") {
      if (s.empty) out.push({ kind: "para", text: s.empty });
      bullets(s.every || []);
      for (const m of s.months) { out.push({ kind: "subheading", text: m.month }); bullets(m.lines); }
    } else if (s.kind === "checkins") {
      out.push({ kind: "para", text: s.rule });
      if (s.empty) out.push({ kind: "para", text: s.empty });
      for (const t of s.tracks) {
        out.push({ kind: "subheading", text: `${t.short}: day ${t.day} of each month` });
        bullets(t.rows.map(trackLine));
        bullets(t.changes.map(changeWords));
      }
    }
  }
  return out;
}
/** A check-in's number: where it started and the goal ("no goal set yet" when the owner set none). PURE. */
export function trackLine(r: { label: string; start: string | null; goal: string | null }): string {
  const goal = !r.goal || /^your goal$/i.test(r.goal.trim()) ? "no goal set yet" : `goal ${r.goal}`;
  return `${r.label}: ${r.start ?? "not measured yet"} at the start, ${goal}`;
}
/** A check-in change the owner decided: what they said, what it is now, and their answer. PURE. */
export function changeWords(c: { label: string; was: string; now: string; status: string }): string {
  const was = String(c.was || "").trim().replace(/[.]$/, "");
  const now = String(c.now || "").trim().replace(/[.]$/, "");
  return c.status === "approved" ? `${c.label}. ${was}. Changed with your yes: ${now}.` : `${c.label}. ${was}. Kept as you said (IDA suggested: ${now}).`;
}
/** "2027-strategic-business-plan-example-co.pdf". PURE. */
export function documentFileName(doc: Pick<PlanDocument, "title" | "business">): string {
  const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return `${[slug(doc.title), doc.business ? slug(doc.business) : ""].filter(Boolean).join("-")}.pdf`;
}
