// team.ts — the Portal's side of ARGUS → Agents (scope
// SCOPE_PLATFORM_AGENTS_2026-10-15 §2.1, §2.5-2.6; data from platform-api
// /me/team, contract CONTRACT_ARGUS_EMPLOYEES_PHASE1_2026-10-08 §C.1).
//
// PURE: no React, no MSAL, no import.meta — so test/argus-team-lib imports it
// directly. Everything a screen SAYS about an agent, a role or a waiting item
// is decided here, once: what a role card shows (a switch, a door, or the lock
// words), the mode sentences, the toast, "why it waited", the "Written from
// your business details" line, the per-source failure line in Needs you, and
// the request each button sends. The screens only lay them out.
//
// An agent is a product employee (ARION, SPARK, OLIVER, STELLA, ARGUS); a role
// is one job it does (one core.team_job row). The 15 Oct rename moves the
// server's keys (web -> arion, marketer -> spark, office -> oliver, and the old
// job keys into the roles of §2.1). Until that reaches every server, this file
// reads both: agentKeyOf() and roleKeyOf() turn an old key into the new one,
// and nothing on screen ever shows a key.
//
// Nothing in this file knows any business. The role rows, their names, their
// sentences and their limits come from platform-api (core.team_job, seeded
// generically); the only words written here are the platform's own.
//
// On screen the words are: Agents, ARION, SPARK, OLIVER, STELLA, ARGUS, roles,
// On / Off, Automatic / Ask me first, Needs you, History, Today, What I know.
// Never the word for the account record, never the machine word for a job
// description, never a vendor or model name.

import type { AgentActivityRow, AgentRunRow } from "../components/agents/types";
import { MANAGER_NAMES } from "./managerNames";

// ── the agents ──────────────────────────────────────────────────────────────

export type AgentKey = "arion" | "spark" | "oliver" | "stella" | "argus";
/** Menu order (ARGUS menu, 13 Oct). */
export const AGENT_KEYS: readonly AgentKey[] = Object.freeze(["arion", "spark", "oliver", "stella", "argus"]);

/**
 * The keys the server used before the 15 Oct rename, read as the agent they
 * became. Kept on purpose for the deploy window (a server that has not run
 * platform-api migration 060 still sends web / marketer / office / bookkeeper);
 * delete in phase B once every server answers with the agents' keys.
 */
export const LEGACY_AGENT_KEY: Readonly<Record<string, AgentKey>> = Object.freeze({
  web: "arion",
  marketer: "spark",
  office: "oliver",
  bookkeeper: "stella",
});

/** Any key the server sends for an agent (new or old) → the agent, or null. */
export function agentKeyOf(key: string | null | undefined): AgentKey | null {
  const k = String(key || "").trim().toLowerCase();
  if ((AGENT_KEYS as readonly string[]).includes(k)) return k as AgentKey;
  return LEGACY_AGENT_KEY[k] || null;
}

/** ARGUS → Agents → Overview. */
export const AGENTS_OVERVIEW_KEY = "argus_agents";
export const AGENTS_OVERVIEW_ROUTE = `/app/services/${AGENTS_OVERVIEW_KEY}`;

/** The page each agent lives on (/app/services/<key>). */
export const AGENT_SERVICE_KEY: Readonly<Record<AgentKey, string>> = Object.freeze({
  arion: "argus_agent_arion",
  spark: "argus_agent_spark",
  oliver: "argus_agent_oliver",
  stella: "argus_agent_stella",
  argus: "argus_agent_argus",
});

/**
 * The deleted pages → the agent page that does that work now (old links and
 * bookmarks redirect). Kept on purpose for the deploy window and for saved
 * links; these keys are never shown and never in the feature catalog.
 */
export const OLD_TEAM_PAGES: Readonly<Record<string, string>> = Object.freeze({
  argus_team_web: AGENT_SERVICE_KEY.arion,
  argus_team_marketer: AGENT_SERVICE_KEY.spark,
  argus_team_office: AGENT_SERVICE_KEY.oliver,
  // The per-product Agents pages deleted on 8 Oct land on the same agent.
  arion_agents: AGENT_SERVICE_KEY.arion,
  spark_agents: AGENT_SERVICE_KEY.spark,
  oliver_agents: AGENT_SERVICE_KEY.oliver,
});

export function agentFromServiceKey(serviceKey: string | null | undefined): AgentKey | null {
  for (const k of AGENT_KEYS) if (AGENT_SERVICE_KEY[k] === serviceKey) return k;
  return null;
}

/**
 * An agent's page, for links that name an agent (and maybe a role and a
 * tab). Since 31 Oct 2026 (SCOPE_ARGUS_NAVIGATION) each role has its own page:
 * the address names the role (?role=); an address with none lands on the
 * agent's first role (lib/agentNav.ts agentPageRedirect). The old tab names
 * map onto the role page's tabs (Today -> Needs you, What I know -> Settings).
 */
export function agentRoute(key: AgentKey, tab?: AgentTab | null, roleKey?: string | null, itemId?: string | null): string {
  const base = `/app/services/${AGENT_SERVICE_KEY[key]}`;
  const q = new URLSearchParams();
  if (roleKey) q.set("role", roleKeyOf(roleKey));
  // One item: the role's Needs you opens on that draft alone (ArgusAgentPage ?item=), with Show everything waiting.
  if (itemId && (!tab || tab === "needs-you")) q.set("item", itemId);
  const roleTab = tab === "know" ? "settings" : tab === "today" ? null : tab;
  if (roleTab && roleTab !== "needs-you") q.set("tab", roleTab);
  else if (roleTab === "needs-you" && !roleKey) q.set("tab", roleTab);
  const s = q.toString();
  return s ? `${base}?${s}` : base;
}

/** The name on the page header and in the menu: the product's own name (the server sends the same). */
export const AGENT_NAME: Readonly<Record<AgentKey, string>> = Object.freeze({
  arion: "ARION",
  spark: "SPARK",
  oliver: "OLIVER",
  stella: "STELLA",
  argus: "ARGUS",
});

/** What each agent specializes in: the line under its name when the server sends none. */
export const AGENT_LINE: Readonly<Record<AgentKey, string>> = Object.freeze({
  arion: "Your digital presence: search, social posts, blog posts and review replies.",
  spark: "Your marketing: email and text campaigns, boosted posts, ads and promotions.",
  oliver: "Your office: new inquiries, follow-ups on quotes and invoices, and who takes each job.",
  stella: "Your books and your records.",
  argus: "Research: answers from your own data and the web, with where each answer came from.",
});

/** The product each agent works on (ARGUS is its own product). */
export const AGENT_PRODUCT: Readonly<Record<AgentKey, string>> = Object.freeze({
  arion: "arion", spark: "spark", oliver: "oliver", stella: "stella", argus: "argus",
});

/** Agents not released yet: shown, with their roles, as coming soon (never hidden). */
export const AGENT_COMING_SOON: ReadonlySet<AgentKey> = new Set<AgentKey>(["stella"]);

/** The switch-on each agent is bought with (catalog add-on rows, scope §2.4). */
export const AGENT_FEATURE_KEY: Readonly<Record<AgentKey, string>> = Object.freeze({
  arion: "agent_arion",
  spark: "agent_spark",
  oliver: "agent_oliver",
  stella: "agent_stella",
  argus: "agent_argus",
});

/**
 * The line under an agent's name: the server's, once it files the agent under
 * its new key (its words then describe the agent); before the rename the old
 * employee's line would describe someone who no longer exists, so §2.1's line.
 */
export function agentLine(agent: AgentKey, row: Pick<TeamEmployee, "employee_key" | "job_line"> | null | undefined): string {
  const said = (row?.job_line || "").trim();
  return said && row?.employee_key === agent ? said : AGENT_LINE[agent];
}

/** The agent's name inside a sentence: the product name, always. */
export function agentName(key: AgentKey | null | undefined): string {
  return key ? AGENT_NAME[key] : "your agents";
}

// ── the roles (scope §2.1): one per job; data from the server, names here as the fallback ──

export interface RoleDef { key: string; agent: AgentKey; name: string; line: string; soon?: boolean; manager?: boolean }

/** Every role of §2.1, in the order each agent page shows them. */
export const ROLES: ReadonlyArray<RoleDef> = Object.freeze([
  { key: "arion.seo", agent: "arion", name: "SEO", line: "Reviews your search reports, fixes wording and keywords, and writes seasonal banners." },
  { key: "arion.social", agent: "arion", name: "Social Media", line: "Writes your posts with their pictures, schedules them, and learns what worked." },
  { key: "arion.blog", agent: "arion", name: "Blog Posts", line: "Writes your blog posts with their pictures, and learns what worked." },
  { key: "arion.reviews", agent: "arion", name: "Reviews", line: "Writes a reply to each new review in your voice." },
  // SE Marketing and Social Marketing are ARION (Brandon, 10 Nov 2026: "ARION is all digital presence"; platform migration 166 (built as 136)).
  { key: "arion.paid_social", agent: "arion", name: "Social Marketing", line: "Picks your best posts to boost and runs the boosts, within your budget.", soon: true },
  { key: "arion.sem", agent: "arion", name: "SE Marketing", line: "Runs your Google Ads campaigns, within your budget.", soon: true },
  { key: "spark.bulk", agent: "spark", name: "Bulk Marketing", line: "Writes, sends and adjusts your email and text campaigns." },
  { key: "spark.promotions", agent: "spark", name: "Promotions", line: "A landing page, an email and a post for a season or a campaign.", soon: true },
  { key: "oliver.outreach", agent: "oliver", name: "Customer Outreach", line: "Asks for reviews after a job and follows up on quotes and invoices." },
  { key: "oliver.assistant", agent: "oliver", name: "Virtual Assistant", line: "Answers new inquiries, and drafts quotes and proposals." },
  { key: "oliver.scheduling", agent: "oliver", name: "Scheduling", line: "Suggests who takes each job." },
  { key: "stella.accounting", agent: "stella", name: "Accounting", line: "Keeps your books in order.", soon: true },
  { key: "stella.database", agent: "stella", name: "Database Management", line: "Keeps your records tidy.", soon: true },
  { key: "argus.research", agent: "argus", name: "Research", line: "Answers from your own data and the web, with sources, and drafts other agents can take.", soon: true },
]);

/**
 * IDA as your manager (MOCKUP_IDA_MANAGER_BY_PLAN_2026-11-16 question 3, approved 16 Nov 2026): one manager per
 * product, a role like any other, Business only (its catalog row). Its card is FIRST on its agent's card once
 * the server sends its role (platform-api migration 192); before that it is not drawn, so every card of §2.1 is
 * exactly as before. Its page keeps only its banner; its plan is on the product's Insights page (lib/managers.ts).
 */
export const MANAGER_ROLE_DEFS: ReadonlyArray<RoleDef> = Object.freeze([
  // 17 Nov 2026: the managers are IDA Ultra (Brandon); names and plan titles from the one table, lib/managerNames.ts.
  { key: "arion.manager", agent: "arion", name: MANAGER_NAMES.arion.name, line: `Runs your ${MANAGER_NAMES.arion.plan} every week: social, blog, Google profile, reviews and SEO, with one Approve the week. Comes with IDA Ultra.`, manager: true },
  { key: "spark.manager", agent: "spark", name: MANAGER_NAMES.spark.name, line: `Runs your ${MANAGER_NAMES.spark.plan}'s SPARK lines every week and judges them on your Growth scorecard, with one Approve the week. Comes with IDA Ultra.`, manager: true },
  { key: "oliver.manager", agent: "oliver", name: MANAGER_NAMES.oliver.name, line: `Runs your ${MANAGER_NAMES.oliver.plan} every week: money due, quote follow-ups, inquiries, crews and margins, with one Approve the week. Comes with IDA Ultra.`, manager: true },
  { key: "stella.manager", agent: "stella", name: MANAGER_NAMES.stella.name, line: "Works out what each kind of job really earns per hour of all the work it takes, and a plan you approve step by step. Comes with IDA Ultra.", soon: true, manager: true },
]);

/**
 * The old job keys each role absorbed (§2.1), read as that role. Kept on
 * purpose for the deploy window (rows filed under an old job key until every
 * server has run migration 060); delete in phase B.
 */
export const LEGACY_JOB_ROLE: Readonly<Record<string, string>> = Object.freeze({
  "arion.seo_fixes": "arion.seo",
  "arion.social_posts": "arion.social",
  "arion.google_posts": "arion.social",
  "arion.blog_posts": "arion.blog",
  "arion.review_replies": "arion.reviews",
  "spark.campaign_from_brief": "spark.bulk",
  "spark.winback": "spark.bulk",
  "spark.lead_digest": "spark.bulk",
  "spark.inquiry_reply": "oliver.assistant",
  "oliver.quote_payment_followups": "oliver.outreach",
  "oliver.review_asks": "oliver.outreach",
  "oliver.crew_suggestions": "oliver.scheduling",
  // Moved to ARION (platform migration 166 (built as 136), 10 Nov 2026): a row still filed under the SPARK key reads as the ARION role.
  "spark.paid_social": "arion.paid_social",
  "spark.sem": "arion.sem",
});

/** Old job keys the rename deleted with no role to live under (platform-api ABSORBED → null): never shown as a role. */
export const DELETED_JOBS: ReadonlySet<string> = new Set(["arion.brand_changes"]);

/** Any job key (new or old) → the role key it is now. An unknown key is its own role. */
export function roleKeyOf(jobKey: string | null | undefined): string {
  const k = String(jobKey || "").trim();
  return LEGACY_JOB_ROLE[k] || k;
}

/** Do two job keys (new or old) name the same role? */
export function sameRole(a: string | null | undefined, b: string | null | undefined): boolean {
  const ka = roleKeyOf(a);
  return !!ka && ka === roleKeyOf(b);
}

export function roleDef(jobKey: string | null | undefined): RoleDef | null {
  const k = roleKeyOf(jobKey);
  return ROLES.find((r) => r.key === k) || MANAGER_ROLE_DEFS.find((r) => r.key === k) || null;
}

/** The agent a job belongs to, from its role (a role's key starts with its agent's). */
export function agentOfJob(jobKey: string | null | undefined): AgentKey | null {
  const def = roleDef(jobKey);
  if (def) return def.agent;
  return agentKeyOf(roleKeyOf(jobKey).split(".")[0]);
}

/** The agent a job row belongs to: its role first, else the agent the server filed it under. */
export function agentOfJobView(job: Pick<JobView, "job_key" | "employee_key">): AgentKey | null {
  return agentOfJob(job.job_key) || agentKeyOf(job.employee_key);
}

/** The role's name: the server's when it sends one, else §2.1's. */
export function roleName(job: Pick<JobView, "job_key" | "display_name"> | null | undefined): string {
  if (!job) return "";
  return (job.display_name || "").trim() || roleDef(job.job_key)?.name || "";
}

/**
 * The agents whose server rows may hold this agent's roles. The Virtual
 * Assistant's inquiry replies were filed under SPARK's employee row before the
 * 15 Oct rename, so OLIVER's page also reads SPARK's rows (and keeps only its
 * own roles from them).
 */
export const AGENT_JOB_HOMES: Readonly<Record<AgentKey, AgentKey[]>> = Object.freeze({
  arion: ["arion"],
  spark: ["spark"],
  oliver: ["oliver", "spark"],
  stella: ["stella"],
  argus: ["argus"],
});

/**
 * The keys to ask GET /me/team/:key with for an agent's roles when the list is
 * not at hand: its own new and old keys, then those of the agents whose rows
 * may hold its roles (AGENT_JOB_HOMES). A server that does not know a key
 * answers 404, and the next one is tried.
 */
export function teamKeysFor(agent: AgentKey): string[] {
  const out: string[] = [];
  for (const home of AGENT_JOB_HOMES[agent]) {
    out.push(home, ...Object.keys(LEGACY_AGENT_KEY).filter((k) => LEGACY_AGENT_KEY[k] === home));
  }
  return out;
}

/** job key → the role's name on screen, also under its role key (a waiting item may name the old job key or the new one). */
export function jobNameMap(jobs: Array<Pick<JobView, "job_key" | "display_name">>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const j of jobs) {
    const name = roleName(j);
    out[j.job_key] = name;
    out[roleKeyOf(j.job_key)] = out[roleKeyOf(j.job_key)] || name;
  }
  return out;
}

/** The key the server knows an agent by, from GET /me/team (new or old), else the new key. */
export function serverKeyFor(agent: AgentKey, list: Array<Pick<TeamEmployee, "employee_key">> | null | undefined): string {
  const row = (list || []).find((e) => agentKeyOf(e.employee_key) === agent);
  return row ? row.employee_key : agent;
}

export interface RoleCardView {
  role: RoleDef | null;
  key: string;
  name: string;
  line: string;
  /** The server's job rows in this role (one after the rename; several while old keys remain). */
  jobs: JobView[];
  /** No job row yet: shown as coming soon, never hidden. */
  soon: boolean;
}

/**
 * The role cards for one agent page: every job the server sent for this agent,
 * grouped by role in §2.1's order, then the roles with no job yet as coming
 * soon. A job in a role §2.1 does not list keeps its own card (the server
 * added a role this build does not know: shown, never dropped).
 */
export function roleCards(agent: AgentKey, jobs: JobView[]): RoleCardView[] {
  const mine = jobs.filter((j) => agentOfJobView(j) === agent && !DELETED_JOBS.has(j.job_key));
  const out: RoleCardView[] = [];
  // The manager first, once the server has its role (a business on any plan sees it; its banner says Business).
  for (const def of MANAGER_ROLE_DEFS.filter((r) => r.agent === agent)) {
    const inRole = mine.filter((j) => roleKeyOf(j.job_key) === def.key);
    if (!inRole.length) continue;
    out.push({ role: def, key: def.key, name: roleName(inRole[0]) || def.name, line: (inRole[0].description_plain || "").trim() || def.line, jobs: inRole, soon: false });
  }
  for (const def of ROLES.filter((r) => r.agent === agent)) {
    const inRole = mine.filter((j) => roleKeyOf(j.job_key) === def.key);
    const only = inRole.length === 1 ? inRole[0] : null;
    out.push({
      role: def,
      key: def.key,
      name: (only && roleName(only)) || def.name,
      line: (only && (only.description_plain || "").trim()) || def.line,
      jobs: inRole,
      soon: inRole.length === 0,
    });
  }
  for (const j of mine) {
    if (ROLES.some((r) => r.key === roleKeyOf(j.job_key)) || MANAGER_ROLE_DEFS.some((r) => r.key === roleKeyOf(j.job_key))) continue;
    out.push({ role: null, key: j.job_key, name: roleName(j) || "A new role", line: (j.description_plain || "").trim(), jobs: [j], soon: false });
  }
  return out;
}

/** "Next run: every Monday morning" — the server's next run when it sends one, else when the role works. */
export function nextRunWords(
  job: Pick<JobView, "state" | "trigger_words" | "enabled"> & { next_run_at?: string | null },
  now: number = Date.now(),
): string | null {
  if (job.state !== "live") return null;
  if (job.enabled === false) return "Off: it does nothing until you switch it on.";
  const at = job.next_run_at ? Date.parse(job.next_run_at) : NaN;
  if (Number.isFinite(at) && at > now) {
    const d = new Date(at);
    return `Next run: ${d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}, ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
  }
  const t = (job.trigger_words || "").trim();
  return t ? `Next run: ${t.charAt(0).toLowerCase()}${t.slice(1)}` : null;
}

// ── wire shapes (platform-api routes/me/team.js, §C.1) ──────────────────────

export type JobMode = "automatic" | "review";
export type JobState = "live" | "planned" | "locked";
export type SettingHome = "team" | "door" | "none";
export type ModeRule = "either" | "always_asks" | "none";

export interface TeamLink { label: string; to: string }

export interface TeamEmployee {
  /** The agent's key as the server sends it (arion, or web before the rename). */
  employee_key: string;
  display_name: string;
  job_line: string;
  product: string;
  product_owned?: boolean | null;
  on_team?: { yes: boolean; source: "agency" | "founder" | "carried_over" | null };
}

export interface VarDef {
  label: string;
  type: "int" | "list" | "choice" | "stars" | "time";
  min?: number;
  max?: number;
  max_items?: number;
  max_len?: number;
  options?: string[];
}

export interface JobDoor {
  kind: "oliver_agent" | "oliver_rule";
  section?: "qtc" | "fieldops";
  rule_key?: string;
  /** The part's name, when platform-api's view lists several doors ("Review asks after a job"). */
  name?: string;
  place?: string;
}

export interface JobPlaybookView {
  version: number;
  source: "starter" | "fixture" | "owner";
  steps: Array<{ words: string }>;
  allowed: string[];
  never: string[];
  reads: Array<{ field: string; label: string; set: boolean }>;
}

export interface JobGate { ok: boolean; decided: boolean; words?: string; link?: TeamLink }

export interface JobView {
  job_key: string;
  /** The agent the server files it under (new or old key). */
  employee_key: string;
  display_name: string;
  description_plain: string;
  state: JobState;
  runner_kind: "agent" | "automation";
  setting_home: SettingHome;
  trigger_words: string;
  mode_rule: ModeRule;
  lock_words: string | null;
  hire_required: boolean;
  sends_to_customer: boolean;
  enabled: boolean | null;
  mode: JobMode | null;
  mode_set_by: string | null;
  mode_set_at: string | null;
  vars: Record<string, unknown>;
  var_defs: Record<string, VarDef>;
  available: JobGate;
  automatic: JobGate;
  on_team: boolean;
  door: JobDoor | null;
  /** Every door of a role that keeps its switches in more than one home, when the server lists them (doors.ts roleDoors reads both). */
  doors?: JobDoor[] | null;
  playbook: JobPlaybookView | null;
  waiting_for_brief: Array<{ field: string; label: string }>;
  /**
   * Why a job that is On does nothing (platform-api lib/team/view.js): its
   * pinned job description can't be read, so the runners drop it. The
   * server's own sentence; null when there is nothing wrong.
   */
  problem?: string | null;
  /** When the role runs next, when the server says (the role's flow, phase B). */
  next_run_at?: string | null;
  /** A scheduled role's schedule (platform-api lib/team/roleSchedule.js; lib/roleSchedule.ts); null for a role on an event. */
  schedule?: import("./roleSchedule").ServerSchedule | null;
}

export interface TeamJobChange { at: string; words: string; actor?: string | null }

export const TEAM_PATHS = Object.freeze({
  list: "/me/team",
  employee: (k: string) => `/me/team/${encodeURIComponent(k)}`,
  jobs: "/me/team/jobs",
  jobsOn: "/me/team/jobs?enabled=1",
  job: (jobKey: string) => `/me/team/jobs/${encodeURIComponent(jobKey)}`,
  changes: (jobKey: string) => `/me/team/jobs/${encodeURIComponent(jobKey)}/changes`,
});

// ── the old agent page's tabs (?tab=), as links still name them ─────────────

/**
 * The tab names links used before each role had its own page (31 Oct 2026).
 * agentRoute maps them onto the role page's tabs (lib/agentNav.ts RoleTab):
 * Today -> Needs you, What I know -> Settings.
 */
export type AgentTab = "today" | "needs-you" | "history" | "know";

// ── dates, in the owner's words ─────────────────────────────────────────────

/** "8 Oct" — never a UTC time. Null when the value is not a date. */
export function dayMonth(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function relativeTime(iso: string | null | undefined, now: number = Date.now()): string | null {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return null;
  const mins = Math.floor((now - t) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return days === 1 ? "yesterday" : `${days} days ago`;
  return dayMonth(new Date(t).toISOString());
}

// ── one job row: a switch, a door, or the words ─────────────────────────────

export const NOT_BUILT_WORDS = "Not built yet";

export interface JobRowState {
  /** switch = the team On switch · door = the switch where it lives · none = words only */
  control: "switch" | "door" | "none";
  /** True when the switch is shown but cannot be switched on (the reason is `gateLine`). */
  switchLocked: boolean;
  /** The words in place of a switch, or under it. */
  lockLine: string | null;
  /** Automatic / Ask me first — only for a job whose mode rule is "either". */
  modeControl: boolean;
  /** The sentence under the mode (or in its place): "This job always asks you first", the review-reply line. */
  modeLine: string | null;
  /** Automatic cannot be chosen yet: why, and where to fix it. */
  automaticLine: { words: string; link?: TeamLink } | null;
  /** Can't be switched on, or switched on and paused: the plan sentence with its link. */
  gateLine: { words: string; link?: TeamLink } | null;
  /** On, but its requirement stopped holding (a downgrade): "Paused: …". */
  paused: boolean;
  /** On, but it does nothing: the server's sentence (JobView.problem), shown in rose. */
  problemLine: string | null;
}

/**
 * What one job row shows. Decided here so the Jobs tab, ARGUS → Workflows and
 * the doors on the Responder and Reviews pages can never disagree.
 *
 * Guards fail closed: a job that is planned, locked, has no switch of its own,
 * or belongs to an agent that is not on the team, gets no switch at all. The
 * mode control is offered ONLY for a job whose rule is "either": an
 * always-asks job never shows Automatic (mutation M19).
 */
export function jobRowState(job: Pick<JobView,
  "state" | "setting_home" | "mode_rule" | "lock_words" | "on_team" | "enabled" | "available" | "automatic" | "problem">,
  /** The plan answer's roles[role].automatic_allowed for this job (planAutomaticFor); null/absent = it doesn't say. */
  planAutomatic: boolean | null = null): JobRowState {
  const words = (job.lock_words || "").trim() || null;
  const base: JobRowState = {
    control: "none", switchLocked: false, lockLine: null, modeControl: false,
    modeLine: null, automaticLine: null, gateLine: null, paused: false, problemLine: null,
  };
  const problemLine = jobProblem(job);
  if (job.state === "planned") return { ...base, lockLine: words || NOT_BUILT_WORDS };
  if (job.state === "locked") return { ...base, lockLine: words };
  if (job.setting_home === "none") return { ...base, lockLine: words };
  if (job.setting_home === "door") return { ...base, control: "door", modeLine: words, problemLine };
  if (job.setting_home !== "team") return { ...base, lockLine: words };
  // From here: a live job whose switch is the team row.
  if (!job.on_team) return { ...base, lockLine: null };
  const on = job.enabled === true;
  const gate = job.available || { ok: false, decided: false };
  const refused = gate.decided === true && gate.ok === false;
  const auto = job.automatic || { ok: false, decided: false };
  const modeControl = job.mode_rule === "either";
  return {
    ...base,
    control: "switch",
    switchLocked: !on && refused,
    gateLine: refused ? { words: (gate.words || "").trim() || "This job can't be switched on yet.", link: gate.link } : null,
    paused: on && refused,
    problemLine,
    modeControl,
    modeLine: words,
    // The plan answer is the rule (scope §2.3: Automatic needs Business on the
    // agent's product; on Pro every role waits for a human); the job's own
    // gate words come second.
    automaticLine: !modeControl ? null
      : planAutomatic === false ? { words: AUTOMATIC_NEEDS_BUSINESS_WORDS, link: { label: "Plan & Pricing", to: PLAN_PRICING_ROUTE } }
        : auto.decided === true && auto.ok === false
          ? { words: (auto.words || "").trim() || "Automatic isn't available for this job yet.", link: auto.link }
          : null,
  };
}

export const AUTOMATIC_NEEDS_BUSINESS_WORDS = "Automatic needs the Business plan.";
/** The words on the Automatic choice itself when the plan answer says no (roles[role].automatic_allowed false). */
export const NEEDS_BUSINESS_WORDS = "Needs the Business plan";

/** The plan answer's agents (payload.agents), as much of it as the role cards read. */
export type AgentsAnswerLike = Record<string, { roles?: Record<string, { automatic_allowed?: boolean | null }> } | null | undefined>;

/**
 * May this job's role go out by itself, by the plan answer?
 * payload.agents[agent].roles[role].automatic_allowed (platform-api
 * lib/agents.js), read under the role a job key (new or old) is now. true /
 * false as the answer says; null when it says nothing (an older server, an
 * undecided answer), so the screen never refuses on "we don't know".
 */
export function planAutomaticFor(agents: AgentsAnswerLike | null | undefined, jobKey: string | null | undefined): boolean | null {
  const role = roleKeyOf(jobKey);
  const agent = agentOfJob(role);
  if (!agent) return null;
  const v = agents?.[agent]?.roles?.[role]?.automatic_allowed;
  return typeof v === "boolean" ? v : null;
}

/** The server's sentence for a job that is on but does nothing, or null. */
export function jobProblem(job: Pick<JobView, "problem">): string | null {
  return typeof job.problem === "string" && job.problem.trim() ? job.problem.trim() : null;
}

/** "Paused: <the plan sentence>" for a job that is on but can no longer run. */
export function pausedWords(gateWords: string): string {
  return `Paused: ${gateWords}`;
}

/** The mode the row shows. A job that always asks reads Ask me first, whatever is stored. */
export function shownMode(job: Pick<JobView, "mode" | "mode_rule">): JobMode {
  return job.mode_rule === "either" && job.mode === "automatic" ? "automatic" : "review";
}

/**
 * The green notice after the mode changes (§F.2 "Mode toast"). A job that is
 * Off does nothing whatever its mode, so the sentence says "once it's on"
 * rather than promising something will go out.
 */
export function modeToast(
  name: string, mode: JobMode, by: string | null | undefined, atIso: string | null | undefined,
  enabled: boolean | null = true,
): string {
  const later = enabled === true ? "" : " once it's on";
  if (mode !== "automatic") return `${name} will wait for you again${later}.`;
  const who = (by || "").trim() || "you";
  const on = dayMonth(atIso);
  return `${name} will go out without waiting for you${later}. Approved in advance by ${who}${on ? ` on ${on}` : ""}.`;
}

export const NOTHING_CHANGED_SAVED_WORDS = "Nothing changed.";

/**
 * The green notice after a job write, built from the JobView the SERVER
 * answered with — never from what was asked. A mode the server kept, or an
 * answer that says nothing changed, is said as such.
 */
export function jobWriteWords(
  name: string,
  patch: { enabled?: boolean; mode?: JobMode; vars?: Record<string, unknown> },
  next: Pick<JobView, "enabled" | "mode" | "mode_set_by" | "mode_set_at" | "mode_rule"> & { changed?: boolean },
): string {
  if (next.changed === false) return NOTHING_CHANGED_SAVED_WORDS;
  if (patch.mode !== undefined) return modeToast(name, shownMode(next), next.mode_set_by, next.mode_set_at, next.enabled);
  if (patch.enabled !== undefined) return enabledToast(name, next.enabled === true);
  return `Saved: ${name}.`;
}

/** ARION → Reviews' line about the review-reply job: true only while it is on. */
export function reviewRepliesIntro(enabled: boolean | null | undefined): string {
  if (enabled === true) return "ARION writes a reply to each new review in your voice.";
  if (enabled === false) return "Switch this on and ARION writes a reply to each new review in your voice.";
  return "ARION can write a reply to each new review in your voice.";
}

export function enabledToast(name: string, enabled: boolean): string {
  return enabled
    ? `Switched on: ${name}.`
    : `Switched off: ${name}. It does nothing until you switch it back on.`;
}

export function needCountWords(n: number): string | null {
  return n > 0 ? `${n} need${n === 1 ? "s" : ""} you` : null;
}

export function lastDidWords(iso: string | null | undefined, now: number = Date.now()): string | null {
  const r = relativeTime(iso, now);
  return r ? `Last did ${r}` : null;
}

/** The halted line: "Stopped itself on 8 Oct: <reason>." The button beside it says Start it again. */
export function haltedLine(reason: string | null | undefined, atIso?: string | null): string {
  const why = (reason || "").trim().replace(/\.$/, "") || "it hit one of its own limits";
  const on = dayMonth(atIso || null);
  return on ? `Stopped itself on ${on}: ${why}.` : `Stopped itself: ${why}.`;
}

/**
 * The plan answer about one agent: payload.agents[<agent>] (bought, allowed,
 * needs; platform-api lib/agents.js), or, from a server without it, the
 * catalog's features[agent_<key>] entry (allowed and needs only).
 */
export interface AgentAnswerLike {
  bought?: boolean | null;
  allowed: boolean | null;
  needs?: string | null;
  /**
   * The two-week trial of one agent on Pro (scope §0, Brandon 15 Oct): when
   * it ends (ISO). Absent or null = no trial. platform-api does not send it
   * yet; the page shows it the day it does.
   */
  trial_ends_at?: string | null;
}

/** The trial, read from the plan answer: on until its end date, then ended. null = no trial (or a date that isn't one). */
export function agentTrial(answer: AgentAnswerLike | null | undefined, now: number = Date.now()): { state: "on" | "ended"; endsAt: string } | null {
  const iso = answer?.trial_ends_at;
  if (!iso) return null;
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return null;
  return { state: t > now ? "on" : "ended", endsAt: iso };
}

/** "ARION is on a two-week trial until 29 Oct." */
export function trialWords(key: AgentKey, endsAt: string): string {
  const on = dayMonth(endsAt);
  return on ? `${AGENT_NAME[key]} is on a two-week trial until ${on}.` : `${AGENT_NAME[key]} is on a two-week trial.`;
}

/** "ARION's two-week trial ended on 29 Oct." */
export function trialEndedWords(key: AgentKey, endsAt: string): string {
  const on = dayMonth(endsAt);
  return on ? `${AGENT_NAME[key]}'s two-week trial ended on ${on}.` : `${AGENT_NAME[key]}'s two-week trial has ended.`;
}

/** The heading over an agent whose switch-on is not bought (the Overview and Usage plan say the same). */
export const NOT_SWITCHED_ON_WORDS = "Not switched on";

/**
 * Where an agent is switched on (SCOPE_USAGE_POOL_AGENTS_SALES_ADDON_2026-10-21
 * section 1): bought on Settings -> AI and agent usage ($10 a month for the
 * first, $5 for each after, Stripe's prices), or included with that
 * platform's Business plan.
 */
export const SWITCH_ON_CONTACT_WORDS = "Switch it on under Settings -> AI and agent usage. A platform's Business plan includes its own agent.";

/**
 * Where this agent stands for this business:
 *   coming_soon  not released yet (STELLA): its roles show as coming soon
 *   not_owned    the business doesn't have the product: say so, with Plan & Pricing
 *   trial        on its two-week trial (the plan answer's trial_ends_at is still ahead)
 *   not_bought   it has the product, but the agent's switch-on (agent_<key>, scope §2.4) is not bought
 *                (a trial that ended without a switch-on lands here too)
 *   needs_plan   switched on, but the product's plan is below what the agent needs (Pro)
 *   not_on_team  the older hire record says it was never added (a server without the agents answer)
 *   unknown      nothing could be read: say nothing either way (never deny on "we don't know")
 *   ok           switched on
 * product_owned and on_team come from GET /me/team (GET /me/team/:key carries
 * neither); the switch-on comes from the plan answer.
 */
export type AgentStanding = "coming_soon" | "not_owned" | "trial" | "not_bought" | "needs_plan" | "not_on_team" | "unknown" | "ok";
export function agentStanding(
  agent: AgentKey,
  row: Pick<TeamEmployee, "product_owned" | "on_team"> | null | undefined,
  jobs: Array<Pick<JobView, "hire_required" | "on_team">> = [],
  answer?: AgentAnswerLike | null,
  now: number = Date.now(),
): AgentStanding {
  if (AGENT_COMING_SOON.has(agent)) return "coming_soon";
  if (row && row.product_owned === false) return "not_owned";
  if (agentTrial(answer, now)?.state === "on") return "trial";
  if (answer) {
    // A features entry carries no `bought`: its refusal reads as not bought.
    const bought = answer.bought !== undefined ? answer.bought : answer.allowed === false ? false : null;
    if (bought === false) return "not_bought";
    if (bought === true) return answer.allowed === false ? "needs_plan" : "ok";
  }
  if (!row || row.product_owned !== true) return "unknown";
  if (row.on_team && row.on_team.yes === false && jobs.some((j) => j.hire_required && !j.on_team)) return "not_on_team";
  return "ok";
}

/** Switched on, but the plan is below what the agent needs: its roles wait. */
export function needsPlanWords(key: AgentKey, needs?: string | null): string {
  const n = (needs || "").trim() || `${AGENT_NAME[key]} Pro`;
  return `${agentName(key)} is switched on, but it needs ${n} to run. Its roles wait until then.`;
}

/** The agent's row on GET /me/team (filed under its new or old key), or null. */
export function agentRow(agent: AgentKey, list: TeamEmployee[] | null | undefined): TeamEmployee | null {
  return (list || []).find((e) => agentKeyOf(e.employee_key) === agent) || null;
}

export function notOnTeamWords(key: AgentKey): string {
  return `${agentName(key)} isn't switched on for your business yet. Ask your account contact to add it.`;
}

export function productNotOwnedWords(key: AgentKey): string {
  const p = AGENT_NAME[key];
  return `${p} works inside ${p}. Add ${p} to your plan, then switch the agent on.`;
}

/**
 * The line under "Not switched on": the trial that ended (when there was
 * one), the plan it can be switched on from, and where it is switched on.
 */
export function notBoughtWords(key: AgentKey, needs?: string | null, trialEndedAt?: string | null): string {
  const n = (needs || "").trim();
  const parts: string[] = [];
  if (trialEndedAt) parts.push(trialEndedWords(key, trialEndedAt));
  if (n) parts.push(`${agentName(key)} can be switched on from ${n}.`);
  parts.push(SWITCH_ON_CONTACT_WORDS);
  return parts.join(" ");
}

export function comingSoonWords(key: AgentKey): string {
  return `${agentName(key)} is coming soon. Its roles are listed so you can see what it will do.`;
}

export const PLAN_PRICING_ROUTE = "/app/settings/plan-pricing";
export const YOUR_BUSINESS_ROUTE = "/app/settings/your-business";

/**
 * The drawer's "When I do it". A job that never acts (locked, or with no
 * switch of its own) says so; "When you ask" is only for a live job whose
 * trigger is a person pressing Run it now.
 */
export function whenWords(job: Pick<JobView, "state" | "setting_home" | "trigger_words" | "lock_words">): string {
  const trigger = (job.trigger_words || "").trim();
  if (job.state === "planned") return NOT_BUILT_WORDS;
  if (job.state === "locked") return (job.lock_words || "").trim() || NEVER_WORDS;
  if (trigger) return trigger;
  if (job.setting_home === "none") return (job.lock_words || "").trim() || NEVER_WORDS;
  return "When you ask";
}
export const NEVER_WORDS = "Never: it's always yours.";

/** A choice var's option in words (the job description stores codes). */
const CHOICE_WORDS: Readonly<Record<string, Record<string, string>>> = Object.freeze({
  winback_cohort_source: {
    auto: "Pick for me",
    job: "Anyone you've done a job for",
    invoice: "Anyone who has paid an invoice",
  },
});
export function choiceLabel(varKey: string, option: string): string {
  const w = CHOICE_WORDS[varKey]?.[option];
  if (w) return w;
  if (option === "auto") return "Pick for me";
  const t = String(option).replace(/[_-]+/g, " ").trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : String(option);
}

/** "Version 3, the standard set" / "Version 4, set up for your business". */
export function versionLine(pb: Pick<JobPlaybookView, "version" | "source"> | null | undefined): string | null {
  if (!pb || !Number.isFinite(pb.version)) return null;
  return pb.source === "starter"
    ? `Version ${pb.version}, the standard set`
    : `Version ${pb.version}, set up for your business`;
}

// ── the Business Brief, in the owner's words ────────────────────────────────

/** Each Brief answer a job can read, as it reads inside a sentence. */
export const BRIEF_PHRASES: Readonly<Record<string, string>> = Object.freeze({
  businessName: "your business name",
  description: "what you do",
  services: "what you sell",
  servicesSummary: "what you sell, in a sentence",
  serviceArea: "where you work",
  brandVoice: "how you talk",
  doNotSay: "things never to say",
  noGoList: "work you won't take",
  idealCustomer: "your ideal customer",
  differentiators: "why customers pick you",
  responsePromiseText: "how fast you answer",
  offersAllowed: "offers you allow",
  proofAllowed: "proof you allow",
  namesNeverMention: "names never to mention",
  namesYouMayMention: "names you may mention",
  competitors: "competitors",
  customerWords: "words your customers use",
});

export function briefPhrase(field: string, serverLabel?: string | null): string {
  if (BRIEF_PHRASES[field]) return BRIEF_PHRASES[field];
  const l = (serverLabel || "").trim();
  return l ? l.charAt(0).toLowerCase() + l.slice(1) : field;
}

/** Where to change one Brief answer: the field's own anchor on Your business. The name lives on Business Profile. */
export function briefFieldRoute(field: string): string {
  if (field === "businessName") return "/app/settings/business-profile";
  return `${YOUR_BUSINESS_ROUTE}#${encodeURIComponent(field)}`;
}

/** "I'm waiting for you to tell me what you sell (Settings → Your business)." — the line under a job whose required answer is not saved. */
export function waitingForBriefWords(item: { field: string; label?: string | null }): string {
  return `I'm waiting for you to tell me ${briefPhrase(item.field, item.label)} (Settings → Your business).`;
}

export interface BriefCited { version: number; saved_at: string | null; used: string[] }

/**
 * The line under a draft (§E.4): which saved version it was written from and
 * which answers it used. Version 0 means there was nothing saved, and says so.
 */
export function briefCitedLine(c: BriefCited | null | undefined): { words: string; link: boolean } | null {
  if (!c || typeof c.version !== "number") return null;
  if (c.version <= 0) {
    return { words: "Written without your business details. Fill them in on Your business.", link: true };
  }
  const saved = dayMonth(c.saved_at);
  const used = collapseRepeats((c.used || []).map((f) => briefPhrase(f)));
  const head = `Written from your business details (version ${c.version}${saved ? `, saved ${saved}` : ""})`;
  return { words: used.length ? `${head}: ${used.join(", ")}.` : `${head}.`, link: false };
}

/**
 * A line said once: the same words twice go to one, and a phrase another one already says ("what you sell, in a sentence" beside
 * "what you sell") goes too (agent output r4, 9 Dec 2026, Codex r10: the source line repeated "what you sell"). PURE.
 */
export function collapseRepeats(list: readonly string[]): string[] {
  const seen: string[] = [];
  for (const raw of list) {
    const w = String(raw || "").trim();
    if (!w || seen.includes(w)) continue;
    seen.push(w);
  }
  const head = (w: string) => w.split(",")[0].trim();
  return seen.filter((w) => !(w.includes(",") && seen.some((o) => o !== w && o === head(w))));
}

/**
 * What "version 21" means, in plain words: the number of times the business details had been saved when the draft was written,
 * and whether they have been saved since (agent output r4: "version 21 business details" alone read as a code). null when the
 * draft names no version. PURE.
 */
export function briefVersionWords(c: BriefCited | null | undefined, currentVersion: number | null | undefined): string | null {
  if (!c || typeof c.version !== "number" || c.version <= 0) return null;
  const times = (n: number) => (n === 1 ? "once" : `${n} times`);
  const since = typeof currentVersion === "number" && currentVersion > c.version ? currentVersion - c.version : 0;
  const head = `Version ${c.version} means your business details had been saved ${times(c.version)} when this was written`;
  return since > 0
    ? `${head}. You have saved them ${times(since)} since (now version ${currentVersion}), so check the offers and services below against today's.`
    : `${head}, and nothing has changed since.`;
}

/** Everything an agent's live roles read, once each, with whether it is saved. */
export function knowFields(jobs: Array<Pick<JobView, "state" | "playbook">>): Array<{ field: string; label: string; set: boolean }> {
  const seen = new Map<string, { field: string; label: string; set: boolean }>();
  for (const j of jobs) {
    if (j.state !== "live" || !j.playbook) continue;
    for (const r of j.playbook.reads || []) {
      if (!r || !r.field || seen.has(r.field)) continue;
      seen.set(r.field, { field: r.field, label: (r.label || "").trim() || briefPhrase(r.field), set: !!r.set });
    }
  }
  return [...seen.values()];
}

// ── the waiting items (each product's /agents/activity?waiting=1, §F.1) ─────

export type NeedsSource = "arion" | "spark" | "oliver";
/** The agent a source's rows belong to when the row names no job. */
export const SOURCE_AGENT: Readonly<Record<NeedsSource, AgentKey>> = Object.freeze({
  arion: "arion",
  spark: "spark",
  oliver: "oliver",
});
/**
 * The products each agent page reads its runs and waiting items from. OLIVER's
 * Virtual Assistant still answers inquiries through SPARK's Responder, so its
 * page reads SPARK too and keeps only its own roles' rows. STELLA and ARGUS
 * have no runs yet.
 */
export const AGENT_SOURCES: Readonly<Record<AgentKey, NeedsSource[]>> = Object.freeze({
  arion: ["arion"],
  spark: ["spark"],
  oliver: ["oliver", "spark"],
  stella: [],
  argus: [],
});
/** The product names, for a source's failure line. */
const SOURCE_NAME: Readonly<Record<NeedsSource, string>> = Object.freeze({ arion: "ARION", spark: "SPARK", oliver: "OLIVER" });

/** The activity endpoint, per source, asking only for what a person can act on. */
export const WAITING_PATHS: Readonly<Record<NeedsSource, string>> = Object.freeze({
  arion: "/arion/agents/activity?waiting=1",
  spark: "/api/v1/agents/activity?waiting=1",
  oliver: "/agents/activity?waiting=1",
});

/** The run history endpoint, per source. */
export const RUNS_PATHS: Readonly<Record<NeedsSource, string>> = Object.freeze({
  arion: "/arion/agents/runs?limit=50",
  spark: "/api/v1/agents/runs?limit=50",
  oliver: "/agents/runs?limit=50",
});

export interface DecideApprove {
  path: string;
  label: string;
  edits: Array<"title" | "subject" | "body">;
  edits_required?: true;
  /** Held for wording only: the owner may approve it as written (ARION's approve_anyway). */
  approve_anyway?: true;
  when?: "schedule";
}
export interface DecideSkip { path: string; reason: "optional" | "required" }
export interface DecidePublish { path: string; label: string }
export interface Decide { approve?: DecideApprove; skip?: DecideSkip; publish?: DecidePublish }

/** One waiting item: the shared activity row plus what phase 1 adds (§F.1). */
export type NeedsYouRow = AgentActivityRow & { source: NeedsSource };

/**
 * Which agent left this item: its job's role first (the Responder's replies are
 * OLIVER's Virtual Assistant's, though SPARK sends them), else the agent the
 * row names, else the product agent's jobs, else the source it came from.
 */
export function agentOfRow(row: Pick<AgentActivityRow, "employee_key"> & { job_key?: string | null; agent?: string | null; source?: NeedsSource }): AgentKey | null {
  const byJob = row.job_key ? agentOfJob(row.job_key) : null;
  if (byJob) return byJob;
  const named = agentKeyOf(row.employee_key);
  if (named) return named;
  const viaAgent = (AGENT_JOBS[row.agent || ""] || [])[0];
  if (viaAgent) return agentOfJob(viaAgent);
  return row.source ? SOURCE_AGENT[row.source] : null;
}

/** The failure line for one source: never a silent empty list (§F.4). */
export function sourceFailedWords(source: NeedsSource): string {
  return `We couldn't load what's waiting from ${SOURCE_NAME[source]}. Try again.`;
}

/** The HTTP status inside whatever an api client threw, or null when it is not one. */
export function statusOfError(err: unknown): number | null {
  if (err && typeof err === "object") {
    const e = err as { status?: unknown; type?: unknown; message?: unknown };
    if (e.type === "tier_gate") return 403;
    if (typeof e.status === "number" && e.status > 0) return e.status;
    if (typeof e.message === "string") {
      const m = /^(?:SPARK|OLIVER|ARION|LUMEN|PLATFORM) API (\d{3}):/.exec(e.message);
      if (m) return Number(m[1]);
    }
  }
  return null;
}

export interface SourceResult { source: NeedsSource; rows: NeedsYouRow[]; failed: boolean; notOwned: boolean }

/**
 * One settled source → its rows, or why there are none. A 403 is a product
 * this business does not have: nothing from it, and nothing to say. Any other
 * failure is said, one line per source.
 */
/**
 * Is this row something a person can act on, from one of the team's jobs?
 * Each endpoint's ?waiting=1 already asks for exactly that; this holds the line
 * when a product answers with its whole activity list (a note, a stood-down
 * suggestion, the oversight layer's checks): those are nobody's job and nothing
 * to decide, so they are not shown as waiting.
 */
export function isWaitingItem(row: Pick<AgentActivityRow, "agent" | "kind" | "status" | "job_key" | "decide" | "can_publish">): boolean {
  if (row.decide && (row.decide.approve || row.decide.skip || row.decide.publish)) return true;
  const ours = !!row.job_key || !!AGENT_JOBS[row.agent || ""];
  if (!ours) return false;
  if (row.can_publish) return true;
  return row.kind === "proposal" && row.status === "proposed";
}

export function sourceResult(source: NeedsSource, settled: PromiseSettledResult<AgentActivityRow[] | null | undefined>): SourceResult {
  if (settled.status === "fulfilled") {
    const rows = (Array.isArray(settled.value) ? settled.value : []).filter(isWaitingItem);
    return { source, rows: rows.map((r) => ({ ...r, source })), failed: false, notOwned: false };
  }
  if (statusOfError(settled.reason) === 403) return { source, rows: [], failed: false, notOwned: true };
  return { source, rows: [], failed: true, notOwned: false };
}

/** Every source's rows in one list, newest first, and one failure line per source that failed (mutation M20). */
export function mergeNeedsYou(results: SourceResult[]): { rows: NeedsYouRow[]; failures: Array<{ source: NeedsSource; words: string }> } {
  const rows: NeedsYouRow[] = [];
  const failures: Array<{ source: NeedsSource; words: string }> = [];
  for (const r of results) {
    if (r.failed) failures.push({ source: r.source, words: sourceFailedWords(r.source) });
    rows.push(...r.rows);
  }
  rows.sort((a, b) => (Date.parse(b.proposed_at || "") || 0) - (Date.parse(a.proposed_at || "") || 0));
  return { rows, failures };
}

/** "from ARION · Blog Posts" */
export function fromJobLine(row: Pick<AgentActivityRow, "employee_key" | "job_key" | "agent_label"> & { agent?: string | null; source?: NeedsSource }, jobName?: string | null): string {
  const who = agentName(agentOfRow(row));
  const what = (jobName || "").trim() || (row.agent_label || "").trim();
  return what ? `from ${who} · ${what}` : `from ${who}`;
}

/**
 * ONE instruction per flag (Codex 9 Dec 2026 r2: a hold said "remove the named institution" and "add proof" together).
 * A hold stored before the change still ends with the old advice (general advice that names no institution): it is said
 * as the one line every claim without a source gets now. PURE.
 */
export function oneInstruction(words: string): string {
  return words.replace(/\s*Write it as general advice that names no institution and makes no claim about what the business did\.?/g, " Remove the claim, or name your source.");
}

/** Why it waited: the server's sentence, else the older hold note, else the plain default. */
export function heldWordsOf(row: Pick<AgentActivityRow, "held_words" | "hold_note">): string {
  return oneInstruction((row.held_words || "").trim() || (row.hold_note || "").trim() || "It's waiting for you to look.");
}

export function skipPrompt(reason: "optional" | "required" | undefined): string {
  return reason === "required" ? "Why? (needed)" : "Why? (optional: it helps your agents learn)";
}

/**
 * Is this waiting item HELD: stopped by a check it failed, so the owner reads what was found and fixes it? The product says so
 * (`held`); a server before that field still marks a draft a rule escalated with `edits_required` on its button. One answer
 * for the Held chip, its count, the row's state and the card (agent output r4, 9 Dec 2026: "Held 0" beside a draft that said it
 * failed its own quality check). PURE.
 */
export function isHeldRow(row: { held?: boolean | null; decide?: Decide }): boolean {
  if (typeof row.held === "boolean" && row.held) return true;
  return !!row.decide?.approve?.edits_required;
}

/**
 * What the approve button says on a draft HELD by its own quality check (agent output r5, 9 Dec 2026, Codex r11: "275 words,
 * fails the 300-word check" beside a plain, enabled Approve). Approving it as it is stays possible (short may suit), so the button
 * says what you are doing, in the "anyway" words IDA uses for overrides: "Approve anyway (275 of 300 words)". A hold that needs
 * changed words (edits_required: an invented fact, an offer that is not allowed) keeps its own label and stays off until the words
 * change. A draft that is not held keeps its label. PURE.
 */
export function approveLabelFor(
  row: { held?: boolean | null; held_words?: string | null; hold_note?: string | null; decide?: Decide },
  approve: { label: string; edits_required?: true } | undefined,
): string {
  const label = approve?.label || "Approve";
  if (!approve || approve.edits_required || !isHeldRow(row)) return label;
  if (/anyway/i.test(label)) return label;
  const m = /\bIt is (\d+) words?, and a post under (\d+)/i.exec(String(row.held_words || row.hold_note || ""));
  const count = m ? ` (${m[1]} of ${m[2]} words)` : "";
  const base = /^approve\b/i.test(label) ? label.replace(/^approve\b/i, "Approve anyway") : `${label} anyway`;
  return `${base}${count}`;
}

/** What saving an edit does on a held draft, said beside Edit everywhere a held draft shows it. */
export const HELD_EDIT_WORDS = "Saving checks it again, and the hold clears when nothing trips.";

/** Approve is pressable: an "edits required" item only once a word has changed. */
export function approveAllowed(approve: Pick<DecideApprove, "edits_required"> | undefined, changed: boolean): boolean {
  if (!approve) return false;
  return approve.edits_required ? changed : true;
}

/**
 * The paths the server hands us must belong to the source they came from.
 * A row cannot send a decision to some other service.
 */
export function decidePathOk(source: NeedsSource, path: string | null | undefined): boolean {
  if (!path || typeof path !== "string") return false;
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("..") || /[\s:\\]/.test(path)) return false;
  // A percent-encoded dot ("%2e") becomes a real dot segment in the browser's
  // URL parser, so "/arion/%2e%2e/admin" would be sent to "/admin".
  if (/%2e|%2f|%5c/i.test(path)) return false;
  let pathname: string;
  try { pathname = new URL(path, "http://x").pathname; } catch { return false; }
  const asked = path.split(/[?#]/)[0];
  if (pathname !== asked) return false;
  if (source === "arion") return pathname.startsWith("/arion/");
  if (source === "spark") return pathname.startsWith("/api/v1/");
  return !pathname.startsWith("/arion/") && !pathname.startsWith("/api/v1/");
}

export interface DecideEdits {
  title?: string; subject?: string; body?: string;
  /** From the builders (scope SCOPE_DRAFT_PREVIEW_AND_BUILDER_EDIT): a blog post's HTML, a social post's caption per channel. */
  body_html?: string; captions?: Record<string, string>;
}

/**
 * The body an Approve sends, in each route's own field names (§F.1 table):
 * only the fields the row says may be edited, and only when the person edited.
 */
export function approveBody(
  source: NeedsSource, path: string, approve: Pick<DecideApprove, "edits" | "when">,
  edits: DecideEdits | null, scheduledFor?: string | null, approveAnyway?: boolean,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (approveAnyway && source === "arion" && path.startsWith("/arion/content-agent/")) out.approve_anyway = true;
  const allowed = new Set(approve.edits || []);
  if (edits) {
    if (source === "arion" && path.startsWith("/arion/content-agent/")) {
      if (allowed.has("title") && edits.title !== undefined) out.title = edits.title;
      if (allowed.has("body") && edits.body !== undefined) out.body_markdown = edits.body;
      // The post editor's HTML and the composer's captions (ARION's approve takes both).
      if (allowed.has("body") && edits.body_html !== undefined) out.body_html = edits.body_html;
      if (allowed.has("body") && edits.captions !== undefined) out.captions = edits.captions;
    } else if (source === "arion") {
      if (allowed.has("body") && edits.body !== undefined) out.body = edits.body;
    } else if (source === "spark" && path.startsWith("/api/v1/campaign-agent/")) {
      if (allowed.has("subject") && edits.subject !== undefined) out.subject_line = edits.subject;
      if (allowed.has("body") && edits.body !== undefined) out.body_html = edits.body;
    } else if (source === "spark") {
      if (allowed.has("subject") && edits.subject !== undefined) out.subject = edits.subject;
      if (allowed.has("body") && edits.body !== undefined) out.body = edits.body;
    } else if (source === "oliver" && path.startsWith("/qtc-agent/")) {
      if (allowed.has("subject") && edits.subject !== undefined) out.subject_line = edits.subject;
      if (allowed.has("body") && edits.body !== undefined) out.message_body = edits.body;
    }
  }
  if (approve.when === "schedule" && scheduledFor) out.scheduled_for = scheduledFor;
  return out;
}

export const SCHEDULE_FAILED_WORDS = "It's approved, but it couldn't be handed to your social scheduler, so it isn't scheduled yet. Press Try again on it.";

/**
 * What a decision's 2xx answer actually says (§F.3). A social post approved
 * but not handed to the scheduler answers 200 with scheduled:false; that, and
 * any explicit ok:false / failed:true, is a failure said in rose, never green.
 */
export function decisionResult(which: "approve" | "skip" | "publish", out: unknown): { ok: boolean; words: string } {
  const o = (out && typeof out === "object" ? out : {}) as Record<string, unknown>;
  const d = (o.data && typeof o.data === "object" ? o.data : o) as Record<string, unknown>;
  const said = runnerSentence(d.words) || runnerSentence(o.words);
  const failed = d.scheduled === false || d.ok === false || o.ok === false || d.failed === true || o.failed === true;
  if (failed) return { ok: false, words: said || (d.scheduled === false ? SCHEDULE_FAILED_WORDS : NOTHING_CHANGED_WORDS) };
  const fallback = which === "skip" ? "Skipped. It won't come back." : which === "publish" ? "Sent to your website." : "Done.";
  return { ok: true, words: said || fallback };
}

/** Which buttons a Needs-you card has, from the row's own `decide` (a row without one gets none, never a guessed route). */
export type CardKind = "approve" | "publish" | "skip" | "none";
export function cardKind(decide: Decide | null | undefined): CardKind {
  const d = decide || {};
  if (d.approve) return "approve";
  if (d.publish) return "publish";
  if (d.skip) return "skip";
  return "none";
}

/**
 * The row a Needs-you card draws: why it waited and which job it came from in
 * the owner's words, and NO attribution. The products stamp a line naming the
 * platform's own company and the word "Agent" on every row; on this screen the
 * job line says who made it, so that line never reaches an owner.
 */
export function cardRow<R extends AgentActivityRow & { source?: NeedsSource }>(row: R, jobName?: string | null): R {
  return { ...row, attribution: "", hold_note: heldWordsOf(row), agent_label: fromJobLine(row, jobName) };
}

/** The value for a date-and-time picker: tomorrow at 10:00 in this browser's time zone. */
export function tomorrowAtTen(now: Date = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 10, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** A picker value ("2026-10-09T10:00", local) → ISO, or null when it is not a time. */
export function localToIso(value: string | null | undefined): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

// ── Run it now (§F.2) ───────────────────────────────────────────────────────

export interface RunCall { source: NeedsSource; path: string; body: Record<string, unknown>; asksBrief: boolean }

/**
 * The route each role's Run it now calls — the runners' own, never a second
 * start path. Read by role, so an old job key and its new role key run the
 * same way; the job key sent is the one the server named the row with.
 * The old win-back job keeps its own route; Bulk Marketing writes a campaign
 * from one line.
 */
export function runNowCall(jobKey: string, brief?: string | null): RunCall | null {
  if (jobKey === "spark.winback") {
    return { source: "spark", path: "/api/v1/campaign-agent/run-winback", body: {}, asksBrief: false };
  }
  switch (roleKeyOf(jobKey)) {
    case "arion.blog":
    case "arion.social":
      // The posts runner reads the job key it is given; the Google profile posts it absorbed have no runner yet.
      if (jobKey === "arion.google_posts") return null;
      return { source: "arion", path: "/arion/agents/run", body: { job_key: jobKey }, asksBrief: false };
    case "arion.reviews":
      return { source: "arion", path: "/arion/review-replies/run", body: {}, asksBrief: false };
    case "spark.bulk":
      if (jobKey === "spark.lead_digest") return null;
      return { source: "spark", path: "/api/v1/campaign-agent/draft", body: { brief: (brief || "").trim() }, asksBrief: true };
    case "oliver.outreach":
      if (jobKey === "oliver.review_asks") return null;
      return { source: "oliver", path: "/qtc-agent/run", body: {}, asksBrief: false };
    case "oliver.scheduling":
      return { source: "oliver", path: "/fieldops-agent/run", body: {}, asksBrief: false };
    default:
      return null;
  }
}

export const RUN_UNKNOWN_WORDS = "It has had a look. Anything it wrote is in Needs you.";
export const RUN_NOTHING_WORDS = "It has had a look and there was nothing to do.";
export const RUN_SPEND_LIMIT_WORDS = "Nothing ran: it has reached its spending limit, so nothing was written and nothing was spent.";
export const RUN_HALTED_WORDS = "Nothing ran: it has stopped itself. Press Start it again on its row first.";
export const RUN_OFF_WORDS = "Nothing ran: that job is off. Switch it on first.";
export const RUN_FAILED_WORDS = "It couldn't finish this time, so nothing new is waiting for you. Try again in a minute.";
export const RUN_PAUSED_WORDS = "Nothing ran: your agents' writing is paused for everyone just now. Try again later.";
export const RUN_NOT_OWNED_WORDS = "Nothing ran: your plan doesn't include this job.";
export const RUN_PART_FAILED_WORDS = "Part of it didn't work this time (it couldn't read or answer some of your reviews). Try again in a minute.";
export const RUN_NO_CREDITS_WORDS = "It stopped before it finished because this month's AI and agent usage ran out.";
export const RUN_SERVER_FAULT_WORDS = "Something went wrong on our side, so it didn't run. Try again in a minute.";
export const RUN_NO_ANSWER_WORDS = "We didn't hear back, so we can't say whether it ran. Anything it wrote will be in Needs you; look there before trying again.";

/** A sentence a runner wrote, when it is one an owner can read. */
function runnerSentence(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  if (!t || !/\s/.test(t) || /tenant|\bjson\b|playbook|[{}]/i.test(t)) return null;
  return t;
}

const num = (v: unknown): number | null => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));

// -- a held role: its agent is not switched on, or the plan could not be read --
//
// oliver-api lib/team/agentGate.js (verdict M6/M8): OLIVER's Customer Outreach
// and Scheduling do nothing while OLIVER is not switched on for the business,
// and do nothing while the plan answer can't be read. Its answers:
//   a run       { status: "held", outcome: "agent_not_switched_on" | "plan_unconfirmed", drafted|suggestions: 0, hold }
//   the lists   meta.hold (GET /qtc-agent/queue, /qtc-agent/runs, /fieldops-agent/suggestions, /fieldops-agent/runs)
//               meta.holds (GET /agents/activity), agents[].held (GET /agents/settings)
//   each hold   { role, reason: "agent_not_bought" | "plan_unconfirmed", words, retry }
// A held run is NEVER a success: it is said in the warn tone, ok false, and
// never as the green "nothing to do" (never catch-swallow-report-success).

/** A role that is held, in the shape every screen reads. */
export interface RoleHold {
  /** The role it holds ("oliver.outreach"), or null when the answer didn't say. */
  role: string | null;
  /** The runner's own sentence ("OLIVER is not switched on for this business."). */
  words: string;
  /** Not switched on (a switch-on to ask for), as opposed to "we couldn't confirm just now" (it asks again by itself). */
  notBought: boolean;
}

/** The reasons and outcomes oliver-api's gate answers for "not switched on". */
const HOLD_NOT_BOUGHT = /^(agent_not_bought|agent_not_switched_on)$/;
/** The outcomes a held run answers with (lib/team/agentGate.js heldCycle). */
const HELD_OUTCOMES = /^(agent_not_switched_on|plan_unconfirmed)$/;

export const HOLD_NOT_BOUGHT_WORDS = "Nothing ran: this agent is not switched on for your business.";
export const HOLD_UNCONFIRMED_WORDS = "Nothing ran: we couldn't confirm this agent is switched on just now. It will ask again on the next run.";

/**
 * One hold as the server sent it ({ role, reason, words, retry }), or null
 * when there is none. A hold whose sentence can't be shown still holds, with
 * the plain sentence for its reason.
 */
export function holdOf(v: unknown, role?: string | null): RoleHold | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const h = v as { role?: unknown; reason?: unknown; words?: unknown; retry?: unknown };
  const reason = String(h.reason ?? "");
  const notBought = HOLD_NOT_BOUGHT.test(reason) || (reason === "" && h.retry === false);
  const words = runnerSentence(h.words) || (notBought ? HOLD_NOT_BOUGHT_WORDS : HOLD_UNCONFIRMED_WORDS);
  const r = typeof h.role === "string" && h.role.trim() ? h.role.trim() : (role || null);
  return { role: r, words, notBought };
}

/** Is this run answer (or one tick entry) a held run? */
export function isHeldRun(e: Record<string, unknown> | null | undefined): boolean {
  if (!e) return false;
  return String(e.status ?? "") === "held" || HELD_OUTCOMES.test(String(e.outcome ?? ""));
}

/** A held run's sentence: the hold's own words, else the plain one for its outcome. */
function heldRunWords(e: Record<string, unknown>): string {
  const h = holdOf(e.hold);
  if (h) return h.words;
  return String(e.outcome ?? "") === "agent_not_switched_on" ? HOLD_NOT_BOUGHT_WORDS : HOLD_UNCONFIRMED_WORDS;
}

/** Every hold a list's meta carries: meta.hold (one) and meta.holds (several), each once. */
export function holdsFromMeta(meta: unknown): RoleHold[] {
  if (!meta || typeof meta !== "object") return [];
  const m = meta as { hold?: unknown; holds?: unknown };
  const raw = [m.hold, ...(Array.isArray(m.holds) ? m.holds : [])];
  return mergeHolds(raw.map((v) => holdOf(v)).filter((h): h is RoleHold => !!h));
}

/** Holds from several answers, each role (and each sentence) once. */
export function mergeHolds(...lists: Array<ReadonlyArray<RoleHold | null | undefined> | null | undefined>): RoleHold[] {
  const out: RoleHold[] = [];
  const seen = new Set<string>();
  for (const list of lists) {
    for (const h of list || []) {
      if (!h) continue;
      const id = `${h.role ? roleKeyOf(h.role) : ""}|${h.words}`;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push(h);
    }
  }
  return out;
}

/** The holds of GET /agents/settings, one per agent row that is held (agents[].held). */
export function holdsFromSettings(agents: ReadonlyArray<{ key: string; held?: unknown }> | null | undefined): RoleHold[] {
  const out: RoleHold[] = [];
  for (const a of agents || []) {
    const job = (AGENT_JOBS[a.key] || [])[0];
    const h = holdOf(a.held, job ? roleKeyOf(job) : null);
    if (h) out.push(h);
  }
  return mergeHolds(out);
}

/** The agent a hold belongs to (by its role), or null when it names none. */
export function agentOfHold(h: RoleHold): AgentKey | null {
  return h.role ? agentOfJob(h.role) : null;
}

/**
 * The one sentence above a list while a role is held: each different
 * sentence once (OLIVER's two roles held for the same reason say it once).
 * null when nothing is held.
 */
export function holdLine(holds: ReadonlyArray<RoleHold> | null | undefined): string | null {
  const words = [...new Set((holds || []).map((h) => h.words))];
  return words.length ? words.join(" ") : null;
}

/** This role's hold, from GET /agents/settings (agents[].held) or a list's holds; null while it may run. */
export function roleHold(
  jobKey: string,
  agents: ReadonlyArray<{ key: string; held?: unknown }> | null | undefined,
  holds: ReadonlyArray<RoleHold> = [],
): RoleHold | null {
  const runner = runnerOfJob(jobKey);
  if (runner) {
    const row = (agents || []).find((a) => a.key === runner.agentKey);
    const h = holdOf(row?.held, roleKeyOf(jobKey));
    if (h) return h;
  }
  return holds.find((h) => !!h.role && sameRole(h.role, jobKey)) || null;
}

/** The problem line platform-api's view gives a role whose agent is not switched on. */
const NOT_SWITCHED_ON_PROBLEM = /\bis not switched on for this business\b/i;

/**
 * What a held role's card says, in the warn tone: why (the hold's sentence)
 * and, when the agent is not switched on, the contact line. A role whose
 * problem line already says "not switched on" gets the contact line under it.
 * null when the role is not held.
 */
export function cardHoldWords(job: Pick<JobView, "problem">, held: RoleHold | null | undefined): string | null {
  if (held) return held.notBought ? `${held.words} ${SWITCH_ON_CONTACT_WORDS}` : held.words;
  const p = jobProblem(job);
  if (p && NOT_SWITCHED_ON_PROBLEM.test(p)) return SWITCH_ON_CONTACT_WORDS;
  return null;
}

/** One run (or one business's entry in a tick's summary) that did not do its work: why, in words. */
function runFailure(e: Record<string, unknown>): string | null {
  const status = String(e.status ?? "");
  const outcome = String(e.outcome ?? "");
  const said = runnerSentence(e.words);
  // Held (its agent is not switched on, or the plan couldn't be read): never a success.
  if (isHeldRun(e)) return heldRunWords(e);
  if (outcome === "suite_cost_ceiling" || outcome === "cost_ceiling") return RUN_SPEND_LIMIT_WORDS;
  if (status === "skipped_halted" || status === "halted_sticky" || outcome === "sticky_halt") return RUN_HALTED_WORDS;
  if (status === "halted") return said || RUN_SPEND_LIMIT_WORDS;
  if (outcome === "not_enabled" || outcome === "job_off") return said || RUN_OFF_WORDS;
  if (outcome === "blocked") return said || RUN_FAILED_WORDS;
  if (status === "tick_error" || status === "failed" || outcome === "failed") return said || RUN_FAILED_WORDS;
  if (status === "skipped") return said || RUN_FAILED_WORDS;
  return null;
}

/** "posted 1 by itself, and wrote 2 things for you. They're in Needs you." */
/** "It couldn't finish 1 of the 2 it tried. Try again in a minute." */
export function partNotFinishedWords(failed: number, attempted: number): string {
  const tried = Math.max(attempted, failed);
  return `It couldn't finish ${failed} of the ${tried} it tried. Try again in a minute.`;
}

function didWords(posted: number, waiting: number): string {
  if (posted <= 0 && waiting <= 0) return RUN_NOTHING_WORDS;
  const bits: string[] = [];
  if (posted > 0) bits.push(`posted ${posted} by itself`);
  if (waiting > 0) bits.push(`wrote ${waiting} ${waiting === 1 ? "thing" : "things"} for you`);
  const tail = waiting > 0 ? ` ${waiting === 1 ? "It's" : "They're"} in Needs you.` : "";
  return `It has had a look and ${bits.join(", and ")}.${tail}`;
}

/**
 * What came of a Run it now (§F.2), as { ok, words }. ok:false goes in the rose
 * alert: a run that was stopped by its spending limit, blocked by a missing
 * answer, switched off, halted or failed is NEVER said in green
 * (never catch-swallow-report-success). Reads each runner's committed shape:
 *   · one run   (OLIVER Quote-to-Cash / Field Ops, SPARK's runs):
 *               { status, outcome, drafted | suggestions, words? }
 *   · a tick    (ARION's posts):           { disabled?, jobStateUnreadable?, productOff, results: [...] }
 *   · a tick    (review replies):           { drafted, held, posted, failed, errors: [...], runs: [...] }
 * A count it did not send is unknown, never 0.
 */
export function runResult(out: unknown): { ok: boolean; words: string; tone?: "warn" } {
  const o = (out && typeof out === "object" ? out : {}) as Record<string, unknown>;
  const d = (o.data && typeof o.data === "object" ? o.data : o) as Record<string, unknown>;

  if (d.disabled === true) return { ok: false, words: RUN_PAUSED_WORDS };
  // The business doesn't have the product: arion's Run it now answer carries
  // productOff: true at the top (routes/arion/agents.js ownRunSummary).
  if (d.productOff === true) return { ok: false, words: RUN_NOT_OWNED_WORDS };
  if (d.jobStateUnreadable === true) return { ok: false, words: runnerSentence(d.words) || RUN_FAILED_WORDS };
  const off = (d.productOff as { skipped?: unknown[] } | undefined)?.skipped;
  const isTick = Array.isArray(d.results) || Array.isArray(d.runs);

  if (isTick) {
    const entries = ((Array.isArray(d.results) ? d.results : d.runs) as unknown[])
      .filter((e): e is Record<string, unknown> => !!e && typeof e === "object");
    const failures = entries.map(runFailure).filter((w): w is string => !!w);
    let posted = 0;
    let waiting = 0;
    let known = false;
    if (Array.isArray(d.results)) {
      // ARION's posts: drafted includes the ones that went out by themselves.
      for (const e of entries) {
        if (runFailure(e)) continue;
        const dr = num(e.drafted);
        if (dr === null) continue;
        known = true;
        const inAdvance = num(e.approvedInAdvance) || 0;
        posted += inAdvance;
        waiting += Math.max(0, dr - inAdvance);
        // A run that wrote some pieces and couldn't finish others says both,
        // never only the green part (arion sends attempted and failed per business).
        const f = num(e.failed) || 0;
        if (f > 0) failures.push(runnerSentence(e.words) || partNotFinishedWords(f, num(e.attempted) || dr + f));
      }
    } else {
      // Review replies: the summary's own totals.
      const p = num(d.posted);
      const h = num(d.held);
      if (p !== null || h !== null) { known = true; posted = p || 0; waiting = h || 0; }
    }
    if (Array.isArray(d.errors) && d.errors.length) failures.push(RUN_PART_FAILED_WORDS);
    if ((num(d.skippedInsufficientCredits) || 0) > 0) failures.push(RUN_NO_CREDITS_WORDS);
    if ((num(d.failed) || 0) > 0 && !Array.isArray(d.results)) {
      const f = num(d.failed) as number;
      failures.push(`${f} ${f === 1 ? "reply" : "replies"} didn't go to Google. ${f === 1 ? "It's" : "They're"} in Needs you to try again.`);
    }
    if (!entries.length && Array.isArray(off) && off.length) return { ok: false, words: RUN_NOT_OWNED_WORDS };
    if (failures.length) {
      const did = known && (posted > 0 || waiting > 0) ? ` ${didWords(posted, waiting)}` : "";
      const words = `${[...new Set(failures)].join(" ")}${did}`;
      // Every business it tried was held: a hold, in the warn tone (still ok false).
      const allHeld = entries.length > 0 && entries.every((e) => isHeldRun(e)) && failures.length === entries.length;
      return allHeld ? { ok: false, words, tone: "warn" } : { ok: false, words };
    }
    if (!entries.length) return { ok: false, words: RUN_FAILED_WORDS };
    return { ok: true, words: known ? didWords(posted, waiting) : RUN_UNKNOWN_WORDS };
  }

  // A held run: the hold's sentence in the warn tone, ok false, never "nothing to do".
  if (isHeldRun(d)) return { ok: false, words: heldRunWords(d), tone: "warn" };
  const failed = runFailure(d);
  if (failed) return { ok: false, words: failed };
  const said = runnerSentence(d.words);
  if (said) return { ok: true, words: said };
  const n = num(d.drafted) ?? num(d.suggestions);
  if (n === null) return { ok: true, words: RUN_UNKNOWN_WORDS };
  return { ok: true, words: didWords(0, n) };
}

/**
 * A Run it now that was refused or broke, as one sentence for the rose alert.
 * A refusal (4xx) carries the runner's own sentence in its own shape:
 * { error: { message } } from arion, { words } or { message } from the others.
 * A fault (5xx) carries whatever the server tripped over (arion sends
 * err.message, the others a raw body), so it is NEVER shown: one plain
 * sentence instead. So is a 4xx whose body is not the server's words.
 */
export function runNowFailure(err: unknown): string {
  const status = statusOfError(err);
  let body: unknown = err && typeof err === "object" ? (err as { body?: unknown }).body : null;
  if (!body && err instanceof Error) {
    // SPARK and OLIVER throw "<PRODUCT> API <status>: <body>".
    const m = /^(?:SPARK|OLIVER|ARION|LUMEN|PLATFORM) API \d{3}: (.*)$/s.exec(err.message);
    if (m) { try { body = JSON.parse(m[1]); } catch { body = null; } }
  }
  // arion's kill switch answers 503 AGENT_DISABLED: the writing is paused for
  // everyone, which is not a fault to retry. Read by its code, never its text.
  if (errorCodeOf(body) === "AGENT_DISABLED") return RUN_PAUSED_WORDS;
  if (status !== null && status >= 500) return RUN_SERVER_FAULT_WORDS;
  if (body && typeof body === "object") {
    const b = body as { words?: unknown; message?: unknown; error?: unknown };
    const inner = b.error && typeof b.error === "object" ? (b.error as { message?: unknown }).message : b.error;
    const said = runnerSentence(b.words) || runnerSentence(b.message) || runnerSentence(inner);
    if (said) return said;
  }
  if (status === null || status === 0) return RUN_NO_ANSWER_WORDS;
  return RUN_FAILED_WORDS;
}

/** The error code a server put on its answer ({error:{code}} or {code}), or null. A code is read, never shown. */
function errorCodeOf(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const b = body as { code?: unknown; error?: unknown };
  const inner = b.error && typeof b.error === "object" ? (b.error as { code?: unknown }).code : null;
  const code = typeof inner === "string" ? inner : typeof b.code === "string" ? b.code : null;
  return code ? code.trim().toUpperCase() : null;
}

/**
 * Run it now is offered only for a job that is on, not paused by its plan,
 * not stopped by itself, not held (its agent is not switched on, or the plan
 * couldn't be read: roleHold), and not on with a job description it can't
 * read (fails closed: unknown "on" is not on). The runners refuse an off job
 * too, but OLIVER's answers 200 "not enabled" (and 200 "held"), so this is
 * the line that keeps the button off.
 */
export function canRunNow(p: {
  hasRunRoute: boolean; isOn: boolean | null | undefined; paused: boolean; halted: boolean; problem?: string | null;
  held?: RoleHold | boolean | null;
}): boolean {
  // Held: the runner would answer "held" and do nothing, so it is never offered.
  if (p.held) return false;
  // A job that is on but can't read its job description is dropped by the
  // runners (arion answers 409 "That job is off"), and a role whose agent is
  // not switched on carries that as its problem line: never offered.
  if (typeof p.problem === "string" && p.problem.trim()) return false;
  return p.hasRunRoute === true && p.isOn === true && !p.paused && !p.halted;
}

// ── which agent of each product belongs to which job (rows with no job_key) ─

/** The product's own agent key → the job keys it runs (old keys; read through roleKeyOf). A row that names its job_key wins. */
export const AGENT_JOBS: Readonly<Record<string, string[]>> = Object.freeze({
  content: ["arion.blog_posts", "arion.social_posts"],
  review_replies: ["arion.review_replies"],
  campaign: ["spark.winback", "spark.campaign_from_brief"],
  responder: ["spark.inquiry_reply"],
  qtc: ["oliver.quote_payment_followups"],
  fieldops: ["oliver.crew_suggestions"],
});

/** The job keys on this page that name the same role as one of these keys. */
function matchingKeys(keys: string[], jobKeys: string[]): string[] {
  return jobKeys.filter((j) => keys.some((k) => sameRole(k, j)));
}

/**
 * Is this run (or row) one of these roles'? Matched by role, so a run stamped
 * with an old job key belongs to the role that absorbed it. The founder's
 * oversight runs are nobody's job.
 */
export function belongsTo(row: { job_key?: string | null; agent?: string | null; employee_key?: string | null }, jobKeys: string[]): boolean {
  if (row.job_key) return matchingKeys([row.job_key], jobKeys).length > 0;
  return matchingKeys(AGENT_JOBS[row.agent || ""] || [], jobKeys).length > 0;
}

/** The latest run per job on this page: "Last did …" only when a run exists. */
export function lastRunByJob(runs: Array<Pick<AgentRunRow, "started_at" | "agent"> & { job_key?: string | null }>, jobKeys: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const r of runs) {
    if (!r.started_at) continue;
    const keys = matchingKeys(r.job_key ? [r.job_key] : (AGENT_JOBS[r.agent || ""] || []), jobKeys);
    for (const k of keys) {
      if (!out[k] || Date.parse(r.started_at) > Date.parse(out[k])) out[k] = r.started_at;
    }
  }
  return out;
}

/** Waiting items per job on this page, for "{n} need you" on each role card. */
export function waitingByJob(rows: Array<{ job_key?: string | null; agent?: string | null }>, jobKeys: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of rows) {
    const keys = matchingKeys(r.job_key ? [r.job_key] : (AGENT_JOBS[r.agent || ""] || []).slice(0, 1), jobKeys).slice(0, 1);
    for (const k of keys) out[k] = (out[k] || 0) + 1;
  }
  return out;
}

/**
 * Today → "What I did": the last 7 days of runs, one plain line each, newest
 * first. Given the page's role names (jobNameMap), each line starts with the
 * role that ran: "Blog Posts: wrote 2 drafts for you".
 */
export function whatIDid(
  runs: Array<Pick<AgentRunRow, "run_id" | "started_at" | "outcome_label" | "agent_label"> & { agent?: string | null; job_key?: string | null }>,
  now: number = Date.now(),
  names: Record<string, string> = {},
): Array<{ id: string; at: string; words: string }> {
  const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
  const roleOf = (r: { agent?: string | null; job_key?: string | null }): string | null => {
    const key = r.job_key || (AGENT_JOBS[r.agent || ""] || [])[0];
    return key ? names[key] || names[roleKeyOf(key)] || null : null;
  };
  return runs
    .filter((r) => r.started_at && Date.parse(r.started_at) >= weekAgo)
    .sort((a, b) => Date.parse(b.started_at || "") - Date.parse(a.started_at || ""))
    .map((r) => {
      const said = (r.outcome_label || "").trim() || "Had a look.";
      const role = roleOf(r);
      return { id: r.run_id, at: r.started_at as string, words: role ? `${role}: ${said.charAt(0).toLowerCase()}${said.slice(1)}` : said };
    });
}

/** Which product's runner does a job's work, and its agent key there (the halted line and Run it now read that product). */
export const RUNNER_SOURCE: Readonly<Record<string, NeedsSource>> = Object.freeze({
  content: "arion",
  review_replies: "arion",
  campaign: "spark",
  responder: "spark",
  qtc: "oliver",
  fieldops: "oliver",
});
export function runnerOfJob(jobKey: string): { agentKey: string; source: NeedsSource } | null {
  for (const [agentKey, keys] of Object.entries(AGENT_JOBS)) {
    if (keys.some((k) => sameRole(k, jobKey)) && RUNNER_SOURCE[agentKey]) return { agentKey, source: RUNNER_SOURCE[agentKey] };
  }
  return null;
}

// ── job settings ("How much") ───────────────────────────────────────────────

/**
 * The owner's limits for one job, checked the way the server will check them,
 * so a mistake is said beside the box before anything is sent.
 * Returns the values to send, or the sentences that stop the save.
 */
export function varsPayload(defs: Record<string, VarDef>, draft: Record<string, string>): { ok: true; vars: Record<string, unknown> } | { ok: false; errors: string[] } {
  const vars: Record<string, unknown> = {};
  const errors: string[] = [];
  for (const [key, raw] of Object.entries(draft)) {
    const def = defs[key];
    if (!def) { errors.push("This job has no setting called that."); continue; }
    const v = (raw ?? "").trim();
    if (def.type === "int" || def.type === "stars") {
      const n = Number(v);
      const min = def.type === "stars" ? Math.max(4, def.min ?? 4) : def.min;
      const max = def.type === "stars" ? Math.min(5, def.max ?? 5) : def.max;
      if (!v || !Number.isInteger(n) || (min !== undefined && n < min) || (max !== undefined && n > max)) {
        errors.push(min !== undefined && max !== undefined
          ? `${def.label} must be between ${min} and ${max}.`
          : `${def.label} must be a whole number.`);
        continue;
      }
      vars[key] = n;
    } else if (def.type === "list") {
      // One per line, as the box says: an item can carry a comma
      // ("Mulch, edging and spring clean-ups" is one topic), the same rule as
      // Your business (businessProfileForm parseLines).
      const items = v.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      if (def.max_items !== undefined && items.length > def.max_items) {
        errors.push(`${def.label}: ${def.max_items} at most.`);
        continue;
      }
      if (def.max_len !== undefined && items.some((s) => s.length > (def.max_len as number))) {
        errors.push(`${def.label}: each one ${def.max_len} letters at most.`);
        continue;
      }
      vars[key] = items;
    } else if (def.type === "choice") {
      if (def.options && !def.options.includes(v)) { errors.push(`${def.label}: pick one of the choices.`); continue; }
      vars[key] = v;
    } else if (def.type === "time") {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) { errors.push(`${def.label} must be a time like 10:00.`); continue; }
      vars[key] = v;
    } else {
      errors.push("This job has no setting called that.");
    }
  }
  return errors.length ? { ok: false, errors } : { ok: true, vars };
}

/** A stored var as the text its box holds. */
export function varText(value: unknown): string {
  if (Array.isArray(value)) return value.map(String).join("\n");
  if (value === null || value === undefined) return "";
  return String(value);
}

/** The limits under a var's box, in words. */
export function varLimitWords(def: VarDef): string | null {
  if ((def.type === "int" || def.type === "stars") && def.min !== undefined && def.max !== undefined) return `From ${def.min} to ${def.max}.`;
  if (def.type === "list" && def.max_items !== undefined) return `One per line, ${def.max_items} at most.`;
  if (def.type === "time") return "A time like 10:00, in your business's time zone.";
  return null;
}

// ── refusals from platform-api, said as the sentence they are ───────────────

export const UNREACHABLE_WORDS = "We couldn't reach the server, so nothing changed. Check your connection and try again.";
export const UNDECIDED_WORDS = "We couldn't check just now, so nothing changed. Try again in a minute.";
export const NOT_ADMIN_WORDS = "Only the business owner or an admin can change what your agents do.";
export const NOTHING_CHANGED_WORDS = "That didn't go through, so nothing changed. Try again in a minute.";

/**
 * The sentence a refused team request carries. The server writes each refusal
 * as a sentence; when it sends none (a dropped connection, a fault), the
 * fallback says what happened and that nothing changed. A machine code and the
 * account record's internal name never reach the screen.
 */
export function teamRefusal(err: unknown): string {
  const status = statusOfError(err);
  const body = (err && typeof err === "object" ? (err as { body?: unknown }).body : null) as
    | { words?: unknown; message?: unknown; error?: unknown; errors?: unknown }
    | null;
  const clean = (s: unknown): string | null => {
    if (typeof s !== "string") return null;
    const t = s.trim();
    if (!t || !/\s/.test(t) || /tenant|\bjson\b|playbook/i.test(t)) return null;
    return t;
  };
  if (body && typeof body === "object") {
    const w = clean(body.words) || clean(body.message);
    if (w) return w;
    if (Array.isArray(body.errors)) {
      const lines = body.errors.map((e) => clean(typeof e === "string" ? e : (e as { words?: string })?.words)).filter(Boolean);
      if (lines.length) return lines.join(" ");
    }
    if (status !== null && status >= 400 && status < 500 && status !== 401 && status !== 403) {
      const e = clean(body.error);
      if (e) return e;
    }
  }
  if (status === null || status === 0) return UNREACHABLE_WORDS;
  if (status === 403) return NOT_ADMIN_WORDS;
  if (status === 503) return UNDECIDED_WORDS;
  return NOTHING_CHANGED_WORDS;
}

// ── ARGUS → Workflows: a job row ────────────────────────────────────────────

/** "Made by: ARION, Social Media" — the agent, and the role when there is one. */
export function madeByWords(job: Pick<JobView, "job_key" | "employee_key" | "display_name">): string {
  const agent = agentOfJobView(job);
  const role = roleName(job);
  return role ? `Made by: ${agentName(agent)}, ${role}` : `Made by: ${agentName(agent)}`;
}

/**
 * A READ that failed (the agent's roles, the switched-on roles). Unlike a
 * refused write it changed nothing, so it never says "nothing changed": the
 * server's sentence when it sent one, else what happened and what to do.
 */
export function teamLoadWords(err: unknown): string {
  const status = statusOfError(err);
  if (status === null || status === 0) return "We couldn't reach the server. Check your connection and try again.";
  const body = (err && typeof err === "object" ? (err as { body?: unknown }).body : null) as { words?: unknown; message?: unknown } | null;
  for (const v of [body?.words, body?.message]) {
    if (typeof v === "string" && /\s/.test(v.trim()) && !/tenant|\bjson\b|playbook/i.test(v)) return v.trim();
  }
  if (status === 403) return "Only people on this business's account can see its agents.";
  return "Try again in a minute.";
}

/**
 * The page's line when the agent's roles could not be read: the server's own
 * sentence when it sent one (it already says what happened), otherwise what
 * could not be loaded and what to do. Never the two run together.
 */
export function agentLoadWords(key: AgentKey, err: unknown): string {
  const w = teamLoadWords(err);
  const generic = w === "Try again in a minute." || w.startsWith("We couldn't reach the server");
  return generic ? `We couldn't load ${agentName(key)}'s roles. ${w}` : w;
}

/** The jobs each agent's roles run today, for reading its runs and waiting items when its role list could not be read. */
export function knownJobKeys(key: AgentKey): string[] {
  return [...new Set(Object.values(AGENT_JOBS).flat())].filter((k) => agentOfJob(k) === key);
}
