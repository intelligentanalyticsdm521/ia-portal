// homeWork - Home > Work > Scheduled's rows from GET /me/team/jobs (build step 3, HOME_TEAM): every live role on the
// team, switched-on first, with its schedule, next run and mode in words. PURE (test/home-work.test.mjs).
import { agentKeyOf, type AgentKey, type JobView } from "./team";
import { whenItWrites } from "./roleSchedule";

export interface ScheduledRow {
  job: JobView;
  agent: AgentKey;
  schedule: string;
  next: string | null;
  modeWords: "Does it on its own" | "Asks you first";
  enabled: boolean;
}

export function scheduledRows(jobs: readonly JobView[]): ScheduledRow[] {
  return jobs
    .filter(job => job.on_team && job.state === "live")
    .map(job => {
      const agent = agentKeyOf(job.employee_key);
      if (!agent) return null;
      const timing = whenItWrites(job, job.job_key);
      return {
        job,
        agent,
        schedule: timing.schedule,
        next: job.enabled === true ? timing.next : null,
        modeWords: job.mode === "automatic" ? "Does it on its own" : "Asks you first",
        enabled: job.enabled === true,
      };
    })
    .filter((row): row is ScheduledRow => row !== null)
    .sort((a, b) => Number(b.enabled) - Number(a.enabled) || a.job.display_name.localeCompare(b.job.display_name));
}
