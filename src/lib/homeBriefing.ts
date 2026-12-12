// homeBriefing - the new Home's Overview briefing (build step 2, Codex-written; mockup approved by Brandon 12 Dec 2026).
// Every line comes from a real source: Needs you (useIdaNeedsYou), the team's roles (platform-api GET /me/team/jobs),
// today's calendar (oliver-api GET /calendar/unified). Weekly results, money in, new leads and IDA's recommendations
// wait on GET home/briefing (build plan section 5), so their cards say so plainly; never sample data.
// PURE: no React, no import.meta (test/home-briefing.test.mjs imports it).
import { AGENT_KEYS, AGENT_NAME, agentKeyOf, type AgentKey, type JobView } from "./team";
import { nextRunWords, whenItWrites } from "./roleSchedule";

export const NEEDS_OK_EMPTY = "Nothing needs your OK right now.";
export const RECOMMENDATIONS_EMPTY = "IDA's recommendations will appear here once the weekly briefing is connected.";
export const TEAM_BRIEFING_EMPTY = "Your team's roles will appear here once they are set up.";
export const TEAM_BRIEFING_LOADING = "Loading your team's roles…";
export const CALENDAR_EMPTY = "Nothing on your calendar today.";
export const STANDING_WORK_EMPTY = "Nothing is switched on yet.";

export interface TodayEventsResult<T> {
  shown: T[];
  more: number;
}

export interface ManagerLine {
  agent: AgentKey;
  total: number;
  enabled: number;
  status: "Working" | "Check" | "Off";
  line: string;
}

export interface StandingWorkLine {
  job: JobView;
  agent: AgentKey;
  schedule: string;
  next: string | null;
}

export function todayYmd(now: Date): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function todayEvents<T extends { start: string }>(
  events: readonly T[],
  now: Date,
  max: number,
): TodayEventsResult<T> {
  const day = todayYmd(now);
  const matches = events
    .filter(event => {
      const date = new Date(event.start);
      return Number.isFinite(date.getTime()) && todayYmd(date) === day;
    })
    .slice()
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));

  const limit = Math.max(0, Math.floor(max));
  return { shown: matches.slice(0, limit), more: Math.max(0, matches.length - limit) };
}

export function clockOf(iso: string): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function managerLines(jobs: readonly JobView[]): ManagerLine[] {
  const byAgent = new Map<AgentKey, JobView[]>();

  for (const job of jobs) {
    if (!job.on_team) continue;
    const agent = agentKeyOf(job.employee_key);
    if (!agent) continue;
    const rows = byAgent.get(agent) ?? [];
    rows.push(job);
    byAgent.set(agent, rows);
  }

  return AGENT_KEYS
    .filter(agent => byAgent.has(agent))
    .map(agent => {
      const rows = byAgent.get(agent)!;
      const on = rows.filter(job => job.enabled === true);
      const problem = on.find(job => job.problem?.trim())?.problem?.trim() ?? null;
      const soonest = on
        .map(job => ({ value: job.schedule?.next_run_at ?? job.next_run_at ?? null, zone: job.schedule?.zone ?? null }))
        .filter((item): item is { value: string; zone: string | null } => Boolean(item.value))
        .map(item => ({ ...item, time: Date.parse(item.value) }))
        .filter(item => Number.isFinite(item.time))
        .sort((a, b) => a.time - b.time)[0];
      const next = soonest ? nextRunWords(soonest.value, soonest.zone) : null;

      let status: ManagerLine["status"] = "Off";
      if (on.length) status = problem ? "Check" : "Working";

      const line = problem
        ? problem
        : next
          ? ` ${on.length} of ${rows.length} ${rows.length === 1 ? "role" : "roles"} switched on · Next run ${next}`
          : ` ${on.length} of ${rows.length} ${rows.length === 1 ? "role" : "roles"} switched on`;

      return {
        agent,
        total: rows.length,
        enabled: on.length,
        status,
        line: line.trim(),
      };
    });
}

export function standingWork(jobs: readonly JobView[]): StandingWorkLine[] {
  return jobs
    .filter(job => job.enabled === true && job.state === "live")
    .map(job => {
      const agent = agentKeyOf(job.employee_key);
      if (!agent) return null;
      const timing = whenItWrites(job, job.job_key);
      const nextTime = job.schedule?.next_run_at ? Date.parse(job.schedule.next_run_at) : NaN;
      return {
        job,
        agent,
        schedule: timing.schedule,
        next: timing.next,
        nextTime: Number.isFinite(nextTime) ? nextTime : Number.POSITIVE_INFINITY,
      };
    })
    .filter((row): row is StandingWorkLine & { nextTime: number } => row !== null)
    .sort((a, b) => a.nextTime - b.nextTime || a.job.display_name.localeCompare(b.job.display_name))
    .map(({ nextTime: _nextTime, ...row }) => row);
}

export function managerName(agent: AgentKey): string {
  return AGENT_NAME[agent];
}
