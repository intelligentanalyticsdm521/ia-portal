/**
 * lib/leadgenRunLabel.ts — how a lead search run is named to the business.
 * Pure.
 *
 * Brandon, 23 Oct 2026: a run is numbered PER BUSINESS, "Run #1", "Run #2"
 * (how many runs that business has made), never the global job id. LUMEN sends
 * the number as `tenant_run_no` (lumen.search_job.tenant_run_no, migration
 * 214); the job id stays in the links and, labeled "job", in founder views.
 */

/** "Run #3" for a run numbered 3; null when the run has no number. */
export function runLabel(tenantRunNo: number | string | null | undefined): string | null {
  const n = Number(tenantRunNo);
  return Number.isInteger(n) && n > 0 ? `Run #${n}` : null;
}

/** The run's label, or the fallback words when it has no number. Never the job id. */
export function runLabelOr(tenantRunNo: number | string | null | undefined, fallback: string): string {
  return runLabel(tenantRunNo) ?? fallback;
}

/** The founder's extra: "job 9588", labeled, for an internal view only. */
export function founderJobTag(jobId: number | string | null | undefined): string | null {
  const s = jobId == null ? "" : String(jobId).trim();
  return s ? `job ${s}` : null;
}
