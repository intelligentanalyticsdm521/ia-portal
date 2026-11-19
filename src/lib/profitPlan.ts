// profitPlan - IDA Ultra's Profit Analyst, the Portal's words and arithmetic (approved by Brandon 17 Nov 2026:
// walks/MOCKUP_IDA_ULTRA_PROFIT_ANALYST_2026-11-17, every question on its Recommended answer; scope
// SCOPE_IDA_ULTRA_PROFIT_ANALYST_2026-11-17).
//
//   Ledger & Reporting > Insights > <STELLA's plan>   (catalog key stella_ia_insights_books_plan, the planned "Books plan"
//                                       row; written "Profit plan" on its branch, named from the one table
//                                       src/lib/managerNames.ts since review/1125: Financial Strategy, its manager the Finance Manager)
//   tabs: What your jobs earn (opens first) | One job type | Your plan | How it's counted
//
// Every number comes from oliver-api /profit-plan (the engine computes them; this file only formats and lays
// them out). Only the business's own numbers: no peer benchmarks, no other business's numbers anywhere.
//
// PURE: no React, no fetch, no import.meta (test/profit-plan.test.mjs imports it directly).
import { BUSINESS_PLAN_NAMES, MANAGER_NAMES } from "./managerNames";

export const PROFIT_PLAN_KEY = "stella_ia_insights_books_plan";
export const PROFIT_PLAN_ROUTE = `/app/services/${PROFIT_PLAN_KEY}`;
export const PROFIT_PLAN_PATH = ["Ledger & Reporting", "Insights", MANAGER_NAMES.stella.plan] as const;
/** Account menu > Business settings > Plan & Pricing, the add-ons (the ida_ultra_upgrade row; never a price here). */
export const ULTRA_UPGRADE_ROUTE = "/app/settings/plan-pricing#addons";

export type ProfitTab = "earn" | "type" | "plan" | "counted";
export const PROFIT_TABS: ReadonlyArray<{ key: ProfitTab; label: string }> = Object.freeze([
  { key: "earn", label: "What your jobs earn" },
  { key: "type", label: "One job type" },
  { key: "plan", label: "Your plan" },
  { key: "counted", label: "How it's counted" },
]);
export function profitTabFrom(v: string | null | undefined): ProfitTab {
  return (PROFIT_TABS.find((t) => t.key === v)?.key || "earn") as ProfitTab;
}

// -- API shapes (oliver-api routes/profitPlan, API_CONTRACT 17 Nov 2026) -----------------------------------

export interface NM { n: number; of: number }
export interface LockedWords { badge: string; title: string; body: string; small: string; button: string }
export interface ProfitSettings {
  minutes: { call: number; email: number; visit: number; reminder: number; schedule: number };
  overhead: "hours" | "revenue";
  drive: "estimate" | "leave";
  minJobs: number;
}
export interface JobType {
  key: string; name: string; jobs: number; ranked: boolean; rank: number | null; tooFew: boolean;
  /** Jobs with no service (key "none"): not a kind of job, left out of the ranking (17 Nov 2026, item 7). */
  noService?: boolean;
  revenue: number; avgPrice: number; crewPay: number; costs: number; mileage: number; cardFees: number; leadSpend: number; overhead: number; returnCost: number; profit: number;
  profitPerHour: number; profitPerJob: number; margin: number;
  effortHours: number; effortPerJob: number; crewHours: number; crewPerJob: number; driveHours: number; sellHours: number; officeHours: number; returnHours: number;
  // touchesPerWin, winPct and daysToPaid are null when a kind of job has no won quotes, no quotes decided or no paid date
  // (weekly mowing booked without quotes): the page shows the mockup's dash.
  calls: number; emails: number; visits: number; touchesPerWin: number | null; quotes: number; quotesWon: number; quotesLost: number; winPct: number | null; daysToPaid: number | null;
  hoursLogged: NM; driveRecorded: NM; driveEstimated: number;
  oldMarginPct: number | null;
  // D-PROFIT-ANALYST-NO-HOURS-ZERO-CREW (18 Nov 2026): where the crew hours came from (the Pay estimate's rule),
  // and "estimated" when they are known on fewer than the threshold's share of these jobs or nobody was on most.
  hoursKnown?: NM; hoursFrom?: HoursFrom; nobodyOn?: number; estimated?: boolean;
}
/** Jobs by where their crew hours came from (oliver-api lib/profitAnalyst/sheet.js HOURS_SOURCES). */
export interface HoursFrom { logged: number; office: number; span: number; scheduled: number; none: number }
/** sure.crewHours: the counts, how many are known, and whether IDA may state a profit per hour. */
export interface CrewHoursSure extends HoursFrom { nobody: number; known: number; of: number; knownPct: number; needPct: number; reliable: boolean; middleRate: number | null }
export interface ProfitPayload {
  enabled: boolean; locked?: boolean; undecided?: boolean; message?: string; words?: LockedWords;
  period?: { from: string; to: string; label: string };
  checked?: { on: string | null; next: string | null };
  noJobs?: boolean; noJobsWords?: string;
  settings?: ProfitSettings;
  totals?: { revenue: number; profit: number; profitPct: number; effortHours: number; profitPerHour: number };
  headline?: { sentences: string[]; small: string | null };
  types?: JobType[];
  sure?: { hoursLogged: NM; driveRecorded: NM; driveMode: "estimate" | "leave"; notSet: { n: number }; crewHours?: CrewHoursSure };
  privacyLine?: string;
}
export type StepStatus = "open" | "approved" | "skipped";
export interface PlanStep {
  id: string; rank: number; title: string; why: string; worth: string; worthNote: string | null; effort: string; who: string; planName: string; know: string; typeKey: string | null;
  asksOnceMore: boolean; status: StepStatus; skipReason: string | null;
  handedTo: Array<{ kind: string; name: string; planName: string; on: boolean }>;
  checklist: boolean; doneAt: string | null;
}
export interface PlanPayload {
  enabled: boolean; locked?: boolean; undecided?: boolean; message?: string; words?: LockedWords;
  plan?: { id: string; monthLabel: string; periodLabel?: string; createdAt?: string; approvedCount: number; total: number; intro: string; usageWords: string | null; steps: PlanStep[] } | null;
  lastMonth?: { monthLabel: string; steps: Array<{ title: string; status: "done" | "skipped" | "open"; skipReason: string | null; numberWords: string }> } | null;
  skipReasons?: string[];
}
export interface NeedsYouPayload { enabled: boolean; locked?: boolean; items?: Array<{ stepId: string; who: string; title: string; planName: string; asksOnceMore: boolean }> }
export interface TrendPayload { enabled: boolean; locked?: boolean; rows?: Array<{ name: string; profitPerHour: number; ranked: boolean }> }

/** Which answer the page draws, in the contract's order. PURE. */
export type ProfitState = "off" | "locked" | "undecided" | "nojobs" | "ready";
export function profitState(p: { enabled?: boolean; locked?: boolean; undecided?: boolean; noJobs?: boolean } | null | undefined): ProfitState {
  if (!p || !p.enabled) return "off";
  if (p.locked) return "locked";
  if (p.undecided) return "undecided";
  if (p.noJobs) return "nojobs";
  return "ready";
}
/** An Ultra business: the one GET /profit-plan says is open (Margins and Service profitability show the link). PURE. */
export function isUltraOpen(p: { enabled?: boolean; locked?: boolean } | null | undefined): boolean {
  return !!p && p.enabled === true && p.locked === false;
}

// -- words --------------------------------------------------------------------------------------------------

export const PP_WORDS = Object.freeze({
  title: MANAGER_NAMES.stella.plan,
  rankingTitle: "Which jobs pay best for the work they take",
  rankingSub: "Ranked by profit per hour of work",
  headlineEyebrow: "What IDA found",
  formula: "Profit = money collected minus crew pay, materials and job costs, mileage, card fees, return visits, lead spend and a share of overhead. Hours of work = crew hours + drive time + selling time (calls, emails, quote visits, on quotes you won and lost) + office time (reminders, scheduling) + return visits.",
  howCounted: "How it's counted",
  sureTitle: "How sure IDA is",
  estimated: "estimated",
  estimatedNote: "Marked estimated: on most of these jobs the crew hours or the crew pay are a guess. How sure IDA is says why and what to do.",
  pickOne: "pick one for each",
  moneyTitle: "Where the money goes",
  hoursTitle: "Where the hours go",
  madeOfTitle: "What the numbers are made of",
  kindOfJob: "Kind of job",
  approve: "Approve",
  skip: "Skip",
  change: "Change",
  undo: "Undo",
  skipIt: "Skip it",
  cancel: "Cancel",
  whySkip: "Why skip?",
  whySkipNote: "IDA learns from it.",
  asksOnceMore: "The price change itself asks you once more before it changes.",
  lastMonth: "Last month's plan",
  minutesTitle: "How long things take you",
  minutesNote: "Asked once. These turn your calls, emails, quote visits and reminders into hours of work. Change any number and the ranking updates.",
  overheadTitle: "Sharing overhead (truck, insurance, phone, software, your time)",
  driveTitle: "Drive time when the crew did not tap On my way",
  tooFewTitle: "Too few to judge",
  tooFewLabel: "A kind of job needs at least",
  tooFewUnit: "finished jobs to be ranked",
  whoseTitle: "Whose numbers",
  whose: "IDA never uses another business's prices, promotions or results to tell you anything, and never uses yours to tell anyone else. A competitor's price is only ever from a public source, with the source and the date.",
  onlyYours: "Only your business's numbers.",
  privacyRest: "Never another IDA customer's.",
  marginsLine: "Counts costs marked for a job and overhead. Crew pay counts only when payroll is marked for the job.",
  serviceLine: "Counts crew pay at the hourly rate only.",
  // Scope row 21 (the Strategic Business Plan, approved 17 Nov 2026): the full picture is the whole business's plan.
  fullPicture: `See the full picture in your ${BUSINESS_PLAN_NAMES.plan}`,
  needsYouTitle: "Needs you",
  needsYouSub: "from your approved plan steps",
  // The plan's steps moved to Ask IDA > Strategic Business Plan > Your actionable plan (question 5 A).
  needsYouEmpty: `Nothing approved yet. Approve a step on Ask IDA > ${BUSINESS_PLAN_NAMES.plan} > Your actionable plan and it shows here.`,
  noTypes: "No finished jobs in the last 12 months yet.",
  noPlan: "IDA has no plan for this month yet.",
  saved: "Saved. The ranking is worked out again with your numbers.",
  failed: "That did not go through. Nothing was changed.",
  readFailed: `Your ${MANAGER_NAMES.stella.plan} could not be read just now.`,
});

export const MINUTE_FIELDS: ReadonlyArray<{ key: keyof ProfitSettings["minutes"]; label: string }> = Object.freeze([
  { key: "call", label: "A sales call" },
  { key: "email", label: "A sales email" },
  { key: "visit", label: "A quote visit" },
  { key: "reminder", label: "A payment reminder" },
  { key: "schedule", label: "Scheduling one job" },
]);
export const OVERHEAD_CHOICES = Object.freeze([
  { v: "hours" as const, b: "By hours of work", rest: " (recommended): a job that takes more of your time carries more of the overhead." },
  { v: "revenue" as const, b: "By money collected", rest: ": what Unit Economics > Allocations does today." },
]);
export const DRIVE_CHOICES = Object.freeze([
  { v: "estimate" as const, b: "Estimate it", rest: " from the distance between that day's jobs, marked \"estimated\" (recommended)." },
  { v: "leave" as const, b: "Leave it out", rest: " and say how many jobs have no drive time." },
]);
export const DEFAULT_SKIP_REASONS = ["Not for us", "Not now, ask me next month", "The numbers look wrong", "Something else"] as const;

// -- formatting ---------------------------------------------------------------------------------------------

/** "$1,500", "-$101", "$29.45" with cents. PURE. */
export function money(n: number | null | undefined, cents = false): string {
  const v = Number(n);
  if (!Number.isFinite(v)) return "-";
  const s = Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });
  return `${v < 0 ? "-" : ""}$${s}`;
}
/** A number the server could not work out (null) is the mockup's dash. PURE. */
export const DASH = "-";
const known = (v: number | null | undefined): v is number => v != null && Number.isFinite(Number(v));
/** "4.9", or "-" when there is no number. PURE. */
export function numOrDash(v: number | null | undefined): string { return known(v) ? String(v) : DASH; }
/** "72%", or "-". PURE. */
export function pctOrDash(v: number | null | undefined): string { return known(v) ? `${Math.round(Number(v))}%` : DASH; }
/** "9 days", or "-". PURE. */
export function daysOrDash(v: number | null | undefined): string { return known(v) ? `${v} ${Number(v) === 1 ? "day" : "days"}` : DASH; }
/** "29.4 h". PURE. */
export function hrs(n: number | null | undefined): string {
  const v = Number(n);
  return `${(Math.round((Number.isFinite(v) ? v : 0) * 10) / 10).toLocaleString("en-US")} h`;
}
/** "1 Nov" from an ISO day. PURE. */
export function shortDay(iso: string | null | undefined): string {
  const d = new Date(`${String(iso || "").slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getUTCDate()} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()]}`;
}
function pct(n: number, of: number): number { return of > 0 ? Math.round((n / of) * 100) : 0; }

/** The line under the page title. PURE. */
export function subLine(p: Pick<ProfitPayload, "period" | "checked">): string {
  const base = `Your ${MANAGER_NAMES.stella.name}, part of IDA Ultra. Last 12 months, ${p.period?.label || ""}.`;
  const on = p.checked?.on ? shortDay(p.checked.on) : "";
  if (!on) return base;
  const next = p.checked?.next ? shortDay(p.checked.next) : "";
  return `${base} Checked ${on}${next ? `; next check ${next}` : ""}.`;
}

/** Jobs with no service set: the server's flag, or its key (an older answer). PURE. */
export function isNoService(t: Pick<JobType, "key" | "noService">): boolean {
  return t.noService === true || t.key === "none";
}
/**
 * Ranked rows first by profit per hour (highest first), then the too-few rows (the server's order, kept). Jobs with
 * no service are in neither (Brandon, 17 Nov 2026, approvals item 7: "leave them out of the ranking; keep the 'jobs
 * with no service' line under it"): they are not a kind of job. PURE.
 */
export function rankingRows(types: JobType[] | null | undefined): { ranked: JobType[]; tooFew: JobType[] } {
  const all = (types || []).filter((t) => !isNoService(t));
  const ranked = all.filter((t) => t.ranked && !t.tooFew).sort((a, b) => b.profitPerHour - a.profitPerHour);
  const tooFew = all.filter((t) => !t.ranked || t.tooFew);
  return { ranked, tooFew };
}
/** The kind of job that earns least per hour (the headline's "Show the math for"). PURE. */
export function worstType(types: JobType[] | null | undefined): JobType | null {
  const r = rankingRows(types).ranked;
  return r.length ? r[r.length - 1] : null;
}
export function tooFewWords(t: Pick<JobType, "jobs">, minJobs: number): string {
  return `Too few to judge (${t.jobs} ${t.jobs === 1 ? "job" : "jobs"}; needs ${minJobs})`;
}
/** A bar's width, 0 to 80% of the cell, against the best profit per hour on the page. PURE. */
export function barWidth(v: number, max: number): number {
  if (!(max > 0)) return 0;
  const w = Math.min(80, (Math.abs(v) / max) * 80);
  return v < 0 ? Math.max(2, w / 4) : w;
}

/** "Where the money goes", in the mockup's order. PURE. */
export function waterfallRows(t: JobType): Array<{ label: string; value: number }> {
  return [
    { label: "Crew pay (incl. drive time)", value: t.crewPay },
    { label: "Materials and job costs", value: t.costs },
    { label: "Mileage", value: t.mileage },
    { label: "Card fees", value: t.cardFees },
    { label: "Lead spend", value: t.leadSpend },
    { label: "Share of overhead", value: t.overhead },
  ];
}
/** "Where the hours go", in the mockup's order; `color` is the index into the STELLA chart palette. PURE. */
export function hourRows(t: JobType): Array<{ label: string; value: number; color: number }> {
  return [
    { label: "Crew on the job", value: t.crewHours, color: 0 },
    { label: "Driving", value: t.driveHours, color: 2 },
    { label: "Selling (calls, emails, quote visits)", value: t.sellHours, color: 3 },
    { label: "Office (reminders, scheduling)", value: t.officeHours, color: 1 },
    { label: "Return visits", value: t.returnHours, color: 7 },
  ];
}

export function oldMarginLine(t: Pick<JobType, "oldMarginPct">): string | null {
  if (t.oldMarginPct == null) return null;
  return `What Operations > Insights > Service profitability says today for this service: ${Math.round(t.oldMarginPct)}% margin (it counts crew pay at the hourly rate only).`;
}
export function lostQuotesLine(t: Pick<JobType, "quotesLost">, m: ProfitSettings["minutes"]): string {
  return `Selling time counts ${t.quotesLost} lost ${t.quotesLost === 1 ? "quote" : "quotes"} too: the work to win a job includes the ones you did not win. Your minutes: a call ${m.call}, an email ${m.email}, a quote visit ${m.visit}`;
}
export function touchesLine(t: Pick<JobType, "calls" | "emails" | "visits">): string {
  return `${t.calls} calls, ${t.emails} emails${t.visits ? `, ${t.visits} quote visits` : ""}`;
}

/** "What the numbers are made of", one line per source. PURE. */
export function madeOf(t: JobType, s: Pick<ProfitSettings, "drive" | "overhead">): Array<{ k: string; v: string }> {
  return [
    { k: "Money", v: "Paid invoices for these jobs (invoice lines split by service when a job has two)" },
    { k: "Crew", v: crewMadeOf(t) },
    { k: "Driving", v: `"On my way" to start on ${t.driveRecorded.n} of ${t.driveRecorded.of} jobs; the rest ${s.drive === "estimate" ? "estimated from the distance between that day's jobs" : "left out"}. Miles from Mileage & Materials.` },
    { k: "Costs", v: "Mileage & Materials, bank lines, split lines and bills marked for these jobs" },
    { k: "Selling", v: "Calls and emails in CRM and quote visits on the deals and quotes for this service, won and lost" },
    { k: "Leads", v: "Google Ads and Facebook spend, shared by the leads each service got" },
    { k: "Overhead", v: s.overhead === "hours" ? "Shared by hours of work" : "Shared by money collected (as Allocations does today)" },
  ];
}

/** "What the numbers are made of": the Crew line. The same rule as OLIVER > Team > Pay estimate. PURE. */
export function crewMadeOf(t: JobType): string {
  if (!t.hoursKnown || !t.hoursFrom) {
    return `Hours on the Job Board x each worker's pay (hourly, per job, or salary). Hours logged on ${t.hoursLogged.n} of ${t.hoursLogged.of} jobs.`;
  }
  const f = t.hoursFrom;
  const nobody = t.nobodyOn ? ` Nobody was on ${t.nobodyOn} of them on the Job Board, so their pay uses your crew's middle hourly rate.` : "";
  return `Crew hours by the same rule as Pay estimate: logged in the crew app or by the office, else the job's start and finish times, else the schedule (estimated). Known on ${t.hoursKnown.n} of ${t.hoursKnown.of} jobs (${f.logged} logged, ${f.office} by the office, ${f.span} start and finish; ${f.scheduled} from the schedule, ${f.none} with nothing). Times each worker's pay (hourly, per job, or salary).${nobody}`;
}

/** "Crew hours known on ...": where each finished job's crew hours came from, the five counts always shown. PURE. */
export function crewHoursLine(c: CrewHoursSure): string {
  const nobody = c.nobody > 0
    ? ` Nobody was on ${c.nobody} of them on the Job Board, so their crew pay ${c.middleRate ? `uses your crew's middle rate of ${money(c.middleRate, true)} an hour` : "is not counted"}.`
    : "";
  const need = c.reliable ? "" : ` IDA needs crew hours on at least ${c.needPct}% of finished jobs before it says what each kind of job earns for an hour of work: have the crew log their hours in the crew app, or enter them on the job on the Job Board.`;
  return `Crew hours known on ${c.known} of ${c.of} finished jobs (${c.knownPct}%): ${c.logged} logged in the crew app, ${c.office} entered by the office, ${c.span} from the job's start and finish times. ${c.scheduled} only had a schedule (used as an estimate) and ${c.none} had nothing (counted as 0).${nobody}${need}`;
}

/** "How sure IDA is": the sentences before the "pick one for each" link (the link shows when notSet > 0). PURE. */
export function sureLine(s: NonNullable<ProfitPayload["sure"]>): { text: string; notSet: string | null } {
  const h = s.hoursLogged, d = s.driveRecorded;
  const hours = s.crewHours ? crewHoursLine(s.crewHours) : `Hours logged on ${h.n} of ${h.of} finished jobs (${pct(h.n, h.of)}%).`;
  const text = `${hours} Drive time recorded on ${d.n} of ${d.of} (${pct(d.n, d.of)}%); the rest ${s.driveMode === "estimate" ? "estimated from the distance between the day's jobs" : "left out"}.`;
  const n = s.notSet?.n || 0;
  return { text, notSet: n > 0 ? `${n} ${n === 1 ? "job has" : "jobs have"} no service set, so ${n === 1 ? "it is" : "they are"} left out of the ranking:` : null };
}

// -- the plan -----------------------------------------------------------------------------------------------

export function planBoxTitle(monthLabel: string): string { return `Your plan for ${monthLabel}`; }
export function approvedCountWords(approved: number, total: number): string { return `${approved} of ${total} approved`; }
/** The Approved pill: the plan it went to, or the checklist when that manager is not on for the business. PURE. */
export function approvedPill(s: Pick<PlanStep, "planName" | "checklist">): string {
  return s.checklist ? "Approved: on your checklist" : `Approved: on the ${s.planName}`;
}
export function skippedPill(s: Pick<PlanStep, "skipReason">): string { return `Skipped: ${s.skipReason || "Not for us"}`; }
/** Change opens the plan chat (Ask IDA) on that step with this starter. PURE. */
export function changeStarter(s: Pick<PlanStep, "rank" | "title">): string { return `Change step ${s.rank} of my ${MANAGER_NAMES.stella.plan}: ${s.title}`; }
export function lastMonthDone(s: { status: string; skipReason: string | null }): string {
  if (s.status === "done") return "Done";
  if (s.status === "skipped") return `Skipped: ${s.skipReason || "Not for us"}`;
  return "Not done";
}
export function headlineLinks(types: JobType[] | null | undefined, steps: number | null): { math: string | null; mathKey: string | null; plan: string } {
  const w = worstType(types);
  return { math: w ? `Show the math for ${w.name}` : null, mathKey: w?.key || null, plan: steps ? `See the plan (${steps} ${steps === 1 ? "step" : "steps"})` : "See the plan" };
}
export function needsYouLine(i: { who: string; title: string }): string { return `${i.who}: ${i.title}`; }

// -- Trends: the Unit Economics dashboard's first section (STELLA, "What does each job really earn?") --------

export const TREND_REPORT_ID = "stella_profit_per_hour";
export const TREND_SECTION = "unit_economics.job_types";
/**
 * GET /profit-plan/trend as a STELLA Insights report (the BI page's detail shape), so the Unit Economics area
 * opens with it: one row per kind of job, its profit per hour of work. Ultra only (locked or off: none). PURE.
 */
export function trendReport(t: TrendPayload | null | undefined): {
  id: string; section: string; label: string; itemLabel: string; primaryLabel: string; format: "currency"; higherIsBetter: boolean; kind: "feed";
  columns: Array<{ key: string; label: string; format: "currency" | "text" }>; items: Array<{ name: string; series: number[]; extra: Record<string, number | string> }>;
} | null {
  if (!isUltraOpen(t) || !t?.rows?.length) return null;
  const rows = [...t.rows].sort((a, b) => Number(b.ranked) - Number(a.ranked) || b.profitPerHour - a.profitPerHour);
  return {
    id: TREND_REPORT_ID, section: TREND_SECTION,
    label: "Profit per hour of work by kind of job", itemLabel: "Kind of job", primaryLabel: "Profit per hour of work",
    format: "currency", higherIsBetter: true, kind: "feed",
    columns: [{ key: "profit_per_hour", label: "Profit per hour of work", format: "currency" }, { key: "ranked", label: "Ranked", format: "text" }],
    items: rows.map((r) => ({ name: r.name, series: [], extra: { profit_per_hour: r.profitPerHour, ranked: r.ranked ? "Ranked" : "Too few to judge" } })),
  };
}

// -- IDA Basic's data reader (Gate B+, 17 Nov 2026): "what's my profit per hour on weekly mowing" ------------------
//
// Answered from the business's OWN numbers (GET /profit-plan), never a model and never another business's numbers.
// lib/idaBasic/live.ts reads the Profit plan when IDA Basic's answer is the Profit plan's "See what each kind of job
// really earns"; this writes the sentence that goes in front of the How To. null: say nothing new (off, a failed read,
// or a plan that could not be read), and the How To answers as before.

export const PROFIT_DATA_SECTION = "profit-plan#see-what-each-kind-of-job-really-earns";
const PROFIT_PLAN_WHERE = `See Ledger & Reporting > Insights > ${MANAGER_NAMES.stella.plan}.`;
const NAME_STOP = new Set(["and", "the", "with", "per", "for", "job", "jobs", "work", "small", "one", "time"]);

function words(s: string): string[] {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" ").filter(Boolean);
}
const stem = (w: string) => w.replace(/(ing|es|s)$/, "");

/** The kind of job the question names ("weekly mowing"), by its name's words; null when none is named. PURE. */
export function typeNamedIn(question: string, types: JobType[] | null | undefined): JobType | null {
  const q = new Set(words(question).map(stem));
  let best: { t: JobType; score: number } | null = null;
  for (const t of types || []) {
    const ws = words(t.name).filter((w) => w.length >= 3 && !NAME_STOP.has(w)).map(stem);
    if (!ws.length) continue;
    const hit = ws.filter((w) => q.has(w)).length;
    if (!hit) continue;
    const score = hit / ws.length + hit * 0.01;
    if (!best || score > best.score || (score === best.score && t.ranked && !best.t.ranked)) best = { t, score };
  }
  return best ? best.t : null;
}

/** One kind of job's line: its profit for every hour of work, its jobs and the period; or Too few to judge. PURE. */
export function typeLine(t: JobType, p: Pick<ProfitPayload, "period" | "settings">): string {
  const period = p.period?.label ? `, ${p.period.label}` : "";
  if (!t.ranked || t.tooFew) return `${t.name} has too few finished jobs to judge (${t.jobs} ${t.jobs === 1 ? "job" : "jobs"}${period}; needs ${p.settings?.minJobs ?? 8}).`;
  const verb = t.profitPerHour < 0 ? `loses ${money(-t.profitPerHour, true)}` : `earns ${money(t.profitPerHour, true)}`;
  return `${t.name} ${verb} for every hour of work it takes (${t.jobs} ${t.jobs === 1 ? "job" : "jobs"}${period}).`;
}

/**
 * IDA Basic's answer from the business's own Profit plan. { text, locked } or null (say nothing new). PURE.
 *   a kind of job named      its line (ranked or Too few to judge)
 *   "least", "lose", "worst"  the kind of job that earns least
 *   otherwise                the top ranked kind of job
 */
export function profitAnswer(p: ProfitPayload | null | undefined, question: string): { text: string; locked: boolean } | null {
  const st = profitState(p);
  if (!p || st === "off" || st === "undecided") return null;
  if (st === "locked") {
    const w = p.words;
    return w ? { text: `${w.badge}. ${w.body} ${w.small}`, locked: true } : null;
  }
  if (st === "nojobs" || !(p.types || []).length) return p.noJobsWords ? { text: p.noJobsWords, locked: false } : null;
  const named = typeNamedIn(question, p.types);
  if (named) return { text: `${typeLine(named, p)} ${PROFIT_PLAN_WHERE}`, locked: false };
  const { ranked } = rankingRows(p.types);
  if (!ranked.length) {
    const t = (p.types || [])[0];
    return { text: `${typeLine(t, p)} ${PROFIT_PLAN_WHERE}`, locked: false };
  }
  if (/\b(least|lose|loses|losing|lost|worst|lowest)\b/i.test(question)) {
    const w = ranked[ranked.length - 1];
    return { text: `The kind of job that earns least for the work it takes: ${typeLine(w, p)} ${PROFIT_PLAN_WHERE}`, locked: false };
  }
  return { text: `Your most profitable kind of job for the work it takes: ${typeLine(ranked[0], p)} ${PROFIT_PLAN_WHERE}`, locked: false };
}
