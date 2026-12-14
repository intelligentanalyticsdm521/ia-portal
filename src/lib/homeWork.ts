// homeWork - Home > Work > Scheduled's rows from GET /me/team/jobs (build step 3, HOME_TEAM): every live role on the
// team, switched-on first, with its schedule, next run and mode in words. PURE (test/home-work.test.mjs).
import { agentKeyOf, agentName, agentOfRow, type AgentKey, type JobView, type NeedsSource } from "./team";
import type { AgentActivityRow, AgentLink } from "../components/agents/types";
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

// ── Done: the team's work history (UAT job walk 14 Dec 2026, D-HOME-DONE-NOT-WORK-HISTORY) ─────────────────────────
// The mockup Brandon approved makes Done "Work history: past drafts, approved work, campaigns, decisions and results",
// searchable. Each product's /agents/activity WITHOUT ?waiting=1 returns its recent rows, decided ones included: a row
// you approved or said no to is Done. Ask IDA's chat documents stay below it (IdaDocumentsView).

/** The recent activity, decided rows included, per product (the same endpoints Needs your OK reads with ?waiting=1). */
export const DONE_PATHS: Readonly<Record<NeedsSource, string>> = Object.freeze({
  arion: "/arion/agents/activity?limit=50",
  spark: "/api/v1/agents/activity?limit=50",
  oliver: "/agents/activity?limit=50",
});

export interface DoneWorkRow {
  key: string;
  source: NeedsSource;
  agent: AgentKey | null;
  title: string;
  subject: string | null;
  status: "approved" | "declined";
  statusWords: string;
  /** When it was decided, else when it was written. */
  at: string | null;
  link: AgentLink | null;
}

export interface DoneSourceRead {
  source: NeedsSource;
  rows: readonly AgentActivityRow[] | null;
  failed: boolean;
}

const DONE_SOURCE_NAME: Readonly<Record<NeedsSource, string>> = Object.freeze({ arion: "ARION", spark: "SPARK", oliver: "OLIVER" });

/** A proposal somebody decided: approved (or edited and approved) or said no to. A note or a waiting draft is not Done. */
export function isDoneWork(row: Pick<AgentActivityRow, "kind" | "status">): boolean {
  return row.kind === "proposal" && (row.status === "approved" || row.status === "declined");
}

/** Every source's decided rows in one list, newest decision first, and one line per source that could not be read. */
export function doneWorkRows(reads: readonly DoneSourceRead[]): { rows: DoneWorkRow[]; failures: string[] } {
  const rows: DoneWorkRow[] = [];
  const seen = new Set<string>();
  const failures: string[] = [];
  for (const read of reads) {
    if (read.failed) { failures.push(`We couldn't load ${DONE_SOURCE_NAME[read.source]}'s past work. Try again.`); continue; }
    for (const row of read.rows || []) {
      if (!isDoneWork(row)) continue;
      const key = `${read.source}:${row.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const subject = (row.detail?.subject || "").trim();
      rows.push({
        key,
        source: read.source,
        agent: agentOfRow({ ...row, source: read.source }),
        title: (row.summary || "").trim() || "A draft",
        subject: subject || null,
        status: row.status as "approved" | "declined",
        statusWords: (row.status_label || "").trim() || (row.status === "approved" ? "Approved" : "You said no"),
        at: row.decided_at || row.proposed_at || null,
        link: (row.links || []).find((l) => l && l.href && l.label) || null,
      });
    }
  }
  rows.sort((a, b) => (Date.parse(b.at || "") || 0) - (Date.parse(a.at || "") || 0));
  return { rows, failures };
}

/** Search past work: every word typed is in its title, subject, status or manager's name. Empty matches all. */
export function doneWorkMatches(row: DoneWorkRow, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const hay = [row.title, row.subject || "", row.statusWords, row.agent ? agentName(row.agent) : DONE_SOURCE_NAME[row.source]].join(" ").toLowerCase();
  return words.every((w) => hay.includes(w));
}

/** "Mon 14 Dec" (the business's day as the browser shows it); null when unknown. */
export function doneWhen(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");
}
