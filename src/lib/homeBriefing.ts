// lib/homeBriefing.ts - what Home > Overview's briefing cards say (Home redesign, behind HOME_TEAM; mockup approved by
// Brandon 12 Dec 2026). Rewritten by Claude 12 Dec 2026 (Brandon: "only you should be writing and modifying code" for IDA).
//
// Every line comes from a real source: Needs your OK (useIdaNeedsYou), the team's roles (platform-api GET /me/team/jobs)
// and today's calendar (oliver-api GET /calendar/unified). IDA's recommendations and each manager's week wait on the
// weekly briefing endpoint, so those cards say so in plain words: never sample rows.
// PURE: no React, no import.meta (test/home-briefing.test.mjs imports it).
import { AGENT_KEYS, agentKeyOf, type AgentKey, type JobView } from "./team";
import { nextRunWords, whenItWrites } from "./roleSchedule";

export const NEEDS_OK_EMPTY = "Nothing needs your OK right now.";
export const RECOMMENDATIONS_EMPTY = "IDA's recommendations will appear here once the weekly briefing is connected.";
export const TEAM_BRIEFING_EMPTY = "Your team's roles will appear here once they are set up.";
export const TEAM_BRIEFING_LOADING = "Loading your team's roles…";
export const CALENDAR_EMPTY = "Nothing on your calendar today.";
export const STANDING_WORK_EMPTY = "Nothing is switched on yet.";

/** A local calendar day as YYYY-MM-DD (the owner's own day, not UTC's). */
export function localYmd(d: Date): string {
  const pad = (n: number) => (n < 10 ? `0${n}` : String(n));
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The first `max` of today's events, earliest first, and how many more there are. */
export function todayEvents<T extends { start: string }>(events: readonly T[], now: Date, max: number): { shown: T[]; more: number } {
  const today = localYmd(now);
  const timed: Array<{ event: T; at: number }> = [];
  for (const event of events) {
    const at = new Date(event.start).getTime();
    if (Number.isNaN(at) || localYmd(new Date(at)) !== today) continue;
    timed.push({ event, at });
  }
  timed.sort((a, b) => a.at - b.at);
  const keep = Math.max(0, Math.floor(max));
  return { shown: timed.slice(0, keep).map((t) => t.event), more: Math.max(0, timed.length - keep) };
}

const CLOCK = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });

/** "9:00 AM"; empty for a time that cannot be read. */
export function clockOf(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : CLOCK.format(d);
}

export type ManagerStatus = "Working" | "Check" | "Off";

/** One manager's row on the Team briefing card. */
export interface ManagerLine {
  agent: AgentKey;
  total: number;
  enabled: number;
  status: ManagerStatus;
  line: string;
}

/** When a role runs next: the schedule's time (with its zone), else the server's next_run_at. */
function nextRunOf(job: JobView): { iso: string; zone: string | null; at: number } | null {
  const iso = job.schedule?.next_run_at || job.next_run_at || null;
  if (!iso) return null;
  const at = Date.parse(iso);
  return Number.isNaN(at) ? null : { iso, zone: job.schedule?.zone || null, at };
}

const rolesWord = (n: number) => (n === 1 ? "role" : "roles");

/**
 * The Team briefing: one row per manager that has roles on the team, in the managers' own order. A manager with a
 * switched-on role that reports a problem says the problem and "Check"; with roles on, how many and when it runs next,
 * "Working"; with none on, "Off". Roles off the team or filed under an unknown agent are left out.
 */
export function managerLines(jobs: readonly JobView[]): ManagerLine[] {
  const byAgent = new Map<AgentKey, JobView[]>();
  for (const job of jobs) {
    const agent = job.on_team ? agentKeyOf(job.employee_key) : null;
    if (!agent) continue;
    byAgent.set(agent, [...(byAgent.get(agent) || []), job]);
  }
  const out: ManagerLine[] = [];
  for (const agent of AGENT_KEYS) {
    const roles = byAgent.get(agent);
    if (!roles) continue;
    const on = roles.filter((j) => j.enabled === true);
    const problem = on.map((j) => (j.problem || "").trim()).find(Boolean) || null;
    let soonest: { iso: string; zone: string | null; at: number } | null = null;
    for (const j of on) {
      const run = nextRunOf(j);
      if (run && (!soonest || run.at < soonest.at)) soonest = run;
    }
    const counted = `${on.length} of ${roles.length} ${rolesWord(roles.length)} switched on`;
    const next = soonest ? nextRunWords(soonest.iso, soonest.zone) : null;
    out.push({
      agent,
      total: roles.length,
      enabled: on.length,
      status: on.length === 0 ? "Off" : problem ? "Check" : "Working",
      line: problem || (next ? `${counted} · Next run ${next}` : counted),
    });
  }
  return out;
}

/** One card on "IDA is doing for you". */
export interface StandingWorkLine {
  job: JobView;
  agent: AgentKey;
  schedule: string;
  next: string | null;
}

/** The switched-on, built roles, soonest scheduled run first, then by name (roles with no run date last). */
export function standingWork(jobs: readonly JobView[]): StandingWorkLine[] {
  const rows: Array<StandingWorkLine & { at: number }> = [];
  for (const job of jobs) {
    if (job.enabled !== true || job.state !== "live") continue;
    const agent = agentKeyOf(job.employee_key);
    if (!agent) continue;
    const when = whenItWrites(job, job.job_key);
    const at = job.schedule?.next_run_at ? Date.parse(job.schedule.next_run_at) : NaN;
    rows.push({ job, agent, schedule: when.schedule, next: when.next, at: Number.isNaN(at) ? Infinity : at });
  }
  rows.sort((a, b) => (a.at === b.at ? a.job.display_name.localeCompare(b.job.display_name) : a.at - b.at));
  return rows.map(({ at: _at, ...row }) => row);
}
