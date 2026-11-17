// managers - IDA as your manager, by plan level (approved by Brandon 16 Nov 2026:
// walks/MOCKUP_IDA_MANAGER_BY_PLAN_2026-11-16, all 18 Recommended answers, and his rule:
// "getting a proactive plan where the IDA Consultant reads, analyzes and adjusts is Business+").
//
// Pro: IDA does the jobs the owner switches on (every role page as it is). Business: one manager per
// product. On Agents the manager keeps only its switch, its modes and its day and time (question 3);
// its plan, results, changes and Needs you open on the product's Insights page (question 18):
//   ARION > Insights > <ARION's plan>     arion_ia_insights_presence_plan
//   SPARK > Insights > <SPARK's plan>     spark_ia_insights_growth_plan
//   OLIVER > Insights > <OLIVER's plan>   oliver_ia_insights_office_plan
//   STELLA > Insights > <STELLA's plan>   stella_ia_insights_books_plan (the Financial Strategy on this same page since the
//                                         Strategic Business Plan, approved 17 Nov 2026: its Report holds the Profit
//                                         Analyst's What your jobs earn and One job type; the Team role stays soon)
// The fifth piece, the Strategic Business Plan (the IDA Business Manager), lives on Ask IDA, not here: lib/businessPlan.ts.
// RE-GATED 17 Nov 2026 (Brandon: the managers are IDA Ultra only, the four move together): each page key is a
// catalog row platform-api decides by the IDA level Ultra (lib/idaTier.js IDA_GATED_FEATURES), so the menu's
// lock and PlanWall judge it like any page ("IDA Ultra"): no tier is written here. The names and plan titles
// come from ONE table, src/lib/managerNames.ts. Behind VITE_IDA_MANAGERS (off): off, no menu row and no Home line.
//
// PURE: no React, no MSAL, no import.meta (test/ida-managers.test.mjs imports it directly).

import { MANAGER_NAMES, MANAGER_GATE, MANAGER_GATE_WORDS } from "./managerNames";

export type ManagerKind = "arion" | "spark" | "oliver" | "stella";

export interface ManagerDef {
  kind: ManagerKind;
  role: string;
  agent: ManagerKind;
  feature: string;
  page: string;
  name: string;
  plan: string;
  area: string;
  starter: string;
  /** "Let IDA manage your <area>": the How To's title. */
  howTo: string;
  /** The menu that holds the page (rail group > section). */
  path: [string, string, string];
  state: "live" | "soon";
}

const N = MANAGER_NAMES;
export const MANAGERS: ReadonlyArray<ManagerDef> = Object.freeze([
  { kind: "arion", role: "arion.manager", agent: "arion", feature: "arion_manager", page: "arion_ia_insights_presence_plan", name: N.arion.name, plan: N.arion.plan, area: "digital presence", starter: "Plan my digital presence", howTo: "Let IDA manage your digital presence", path: ["Digital Presence", "Insights", N.arion.plan], state: "live" },
  { kind: "spark", role: "spark.manager", agent: "spark", feature: "spark_manager", page: "spark_ia_insights_growth_plan", name: N.spark.name, plan: N.spark.plan, area: "growth", starter: "Plan my growth", howTo: "Let IDA manage your growth", path: ["CRM & Marketing", "Insights", N.spark.plan], state: "live" },
  { kind: "oliver", role: "oliver.manager", agent: "oliver", feature: "oliver_manager", page: "oliver_ia_insights_office_plan", name: N.oliver.name, plan: N.oliver.plan, area: "office", starter: "Plan my office week", howTo: "Let IDA manage your office", path: ["Invoicing & Administration", "Insights", N.oliver.plan], state: "live" },
  // STELLA's manager is the Finance Manager (Financial Strategy): its page is ManagerPlanPage like the others, its Report
  // also holds the Profit Analyst's ranking (approved 17 Nov 2026); the Team role stays soon (platform 201/205 keep it planned).
  { kind: "stella", role: "stella.manager", agent: "stella", feature: "stella_manager", page: "stella_ia_insights_books_plan", name: N.stella.name, plan: N.stella.plan, area: "profit", starter: "Plan my profit", howTo: "Let IDA manage your profit", path: ["Ledger & Reporting", "Insights", N.stella.plan], state: "soon" },
] as ManagerDef[]);

export const MANAGER_ROLES: ReadonlySet<string> = new Set(MANAGERS.map((m) => m.role));
export const MANAGER_PAGES: ReadonlySet<string> = new Set(MANAGERS.map((m) => m.page));

export function managerOfRole(roleKey: string | null | undefined): ManagerDef | null {
  return MANAGERS.find((m) => m.role === String(roleKey || "")) || null;
}
export function managerOfPage(serviceKey: string | null | undefined): ManagerDef | null {
  return MANAGERS.find((m) => m.page === String(serviceKey || "")) || null;
}
export function managerOfKind(kind: string | null | undefined): ManagerDef | null {
  return MANAGERS.find((m) => m.kind === String(kind || "")) || null;
}

/** The switch (VITE_IDA_MANAGERS): "1", "true", "on" or "yes" is on; anything else, off. PURE. */
export function idaManagersFlag(env: Record<string, unknown> | undefined | null): boolean {
  const v = String(env?.VITE_IDA_MANAGERS ?? "").trim().toLowerCase();
  return v === "1" || v === "true" || v === "on" || v === "yes";
}

/**
 * The four buttons across the top: Report | Strategy | Adjustments | Needs you, Report first (the Strategic Business Plan,
 * approved 17 Nov 2026, question 6 A: four buttons, nothing dropped). Report holds the run's findings and everything
 * Results showed; Strategy is the old Plan. An old link (?tab=plan, ?tab=results) lands where its part went.
 */
export type PlanTab = "report" | "strategy" | "adjustments" | "needs-you";
export const PLAN_TABS: ReadonlyArray<{ key: PlanTab; label: string }> = Object.freeze([
  { key: "report", label: "Report" },
  { key: "strategy", label: "Strategy" },
  { key: "adjustments", label: "Adjustments" },
  { key: "needs-you", label: "Needs you" },
]);
export function planTabFrom(v: string | null | undefined): PlanTab {
  if (v === "plan") return "strategy";
  if (v === "results") return "report";
  return (PLAN_TABS.find((t) => t.key === v)?.key || "report") as PlanTab;
}

/** The page's question under its title (the Strategic Business Plan mockup's words, scope row 1). */
export const PLAN_QUESTION = "Is the strategy working, and what comes next?";

/** The words a page's parts say (no dashes, no vendor names, IDA). */
export const MANAGER_WORDS = Object.freeze({
  talk: "Talk it through with IDA",
  approveWeek: "Approve the week",
  approve: "Approve",
  change: "Change something",
  skip: "Skip",
  decline: "Decline",
  notNow: "Not now",
  approvePlan: "Approve the plan",
  filterNote: "Needs you is always now: the Year and Quarter do not apply here.",
  // D-MANAGER-PAGE-WORDS (17 Nov 2026): Not now leaves the draft as it is and says where it waits.
  notNowNote: "Not now: the draft stays as it is and waits for your OK here and on Needs you. Nothing was changed.",
  decideNow: "Decide now",
  // Ask IDA > Needs you does not list a manager's week yet, so the page names only Home (built).
  alsoOnHome: "Home shows a line for this list under IDA, this morning.",
  agentsCard: (m: ManagerDef) => `The ${m.plan}, its report, its changes and what needs you are on ${m.path.join(" > ")}.`,
  agentsOpen: (m: ManagerDef) => `Open the ${m.plan}`,
  // 17 Nov 2026: the managers are IDA Ultra (platform-api's IDA level gate); the same words as LUMEN's refusal.
  proLine: (m: ManagerDef) => `The ${m.name} comes with ${MANAGER_GATE}: ${MANAGER_GATE_WORDS}. Without it, IDA does the jobs you switch on.`,
  soon: (m: ManagerDef) => `The ${m.name} is coming soon.`,
  usage: (pct: number) => `This week used about ${pct}% of this month's IDA usage.`,
  usageEstimate: (pct: number) => `This week should use about ${pct}% of this month's IDA usage.`,
  // The Strategic Business Plan (approved 17 Nov 2026): the Report's stamp, Run again, and where the Strategy's "how" lives.
  openPlan: "Open the plan",
  runAgain: "Run again runs all five",
  // The Report's two columns, in the verdict words of 17 Nov 2026 (lib/businessPlan.ts VERDICT_WORDS; pinned by test).
  doingWell: "On track",
  focusHere: "Needs attention, or keep an eye on",
  reportEmpty: "No findings for this quarter yet. They are written at the next run of your Strategic Business Plan.",
  howWorks: (m: ManagerDef) => `How the manager works (voice, rules, never-list, approvals, rhythm) stays in its Playbook: Settings > IDA > Agents > ${m.name} > Playbook.`,
  weeksOf: (label: string) => `Weeks of ${label}`,
});

/**
 * A plan card's title by the quarter it is for (D-MANAGER-PAGE-WORDS, 17 Nov 2026): every draft was titled
 * "Next quarter's plan", also a first draft for this quarter. `when` is LUMEN's (services/il/managers/page.js:
 * this / last / next / other). PURE.
 */
export function planCardTitle(p: { when?: string | null; quarterLabel?: string | null }): string {
  if (p.when === "next") return "Next quarter's plan";
  if (p.when === "last") return "Last quarter's plan";
  if (p.when === "this") return "This quarter's plan";
  return p.quarterLabel ? `The plan for ${p.quarterLabel}` : "The plan";
}

/** "Q4 2026 · this quarter · Mon 5 Oct to Sun 3 Jan · week 9 of 13 · version 1" (the mockup's). PURE. */
export function quarterLine(q: { label: string; when: string; start: string; end: string; weeks: number }, opts: { weekOf?: number | null; version?: number | null } = {}): string {
  const when = q.when === "this" ? "this quarter" : q.when === "last" ? "last quarter" : q.when === "next" ? "next quarter" : null;
  const parts = [q.label, when, `${dayLabel(q.start)} to ${dayLabel(q.end)}`];
  if (opts.weekOf) parts.push(`week ${opts.weekOf} of ${q.weeks}`);
  if (opts.version) parts.push(`version ${opts.version}`);
  return parts.filter(Boolean).join(" · ");
}

/** "Mon 5 Oct" from an ISO date (UTC). PURE. */
export function dayLabel(iso: string): string {
  const d = new Date(`${String(iso).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return "";
  return `${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getUTCDay()]} ${d.getUTCDate()} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()]}`;
}

/** "$1,200" from cents, or "not set". PURE. */
export function dollars(cents: number | null | undefined): string {
  if (cents === null || cents === undefined || !Number.isFinite(Number(cents))) return "not set";
  return `$${Math.round(Number(cents) / 100).toLocaleString("en-US")}`;
}

/** A number's source tag (the Growth plan's rule since HH1: every number says where it came from). PURE. */
export function sourceTag(source: string | null | undefined): string | null {
  return source === "your_data" ? "Your data" : source === "you_said" ? "You said" : source === "playbook" ? "Playbook" : null;
}

/** How many lines still need the owner on a week card. PURE. */
export function waitingCount(items: Array<{ answerable?: boolean; answer?: string | null }> | null | undefined): number {
  return (items || []).filter((x) => x.answerable && !x.answer).length;
}

/** Split a plan document into its headings and words (## Heading lines). PURE. */
export function planSections(md: string | null | undefined): Array<{ heading: string; text: string }> {
  const out: Array<{ heading: string; text: string }> = [];
  let cur: { heading: string; text: string } | null = null;
  for (const line of String(md || "").split(/\r?\n/)) {
    const h = /^#{1,3}\s+(.+)$/.exec(line);
    if (h) { if (cur) out.push(cur); cur = { heading: h[1].trim(), text: "" }; continue; }
    if (!cur) cur = { heading: "", text: "" };
    cur.text = cur.text ? `${cur.text}\n${line}` : line;
  }
  if (cur) out.push(cur);
  return out.map((s) => ({ heading: s.heading, text: s.text.trim() })).filter((s) => s.heading || s.text);
}
