/**
 * lib/leadgenQuality.ts — the words and bar heights for "Lead quality over
 * time" (LUMEN leadQuality.js: the cold share per run against 5-10%). Pure.
 */

export interface QualityRun {
  job_id: number;
  /** The business's own run number ("Run #3"); job_id is for keys and links only. */
  tenant_run_no?: number | null;
  completed_at: string | null;
  delivered: number;
  hot: number;
  warm: number;
  cold: number;
  cold_share: number | null;
  band: "on_target" | "too_cold" | null;
}
export interface QualityHistory {
  runs: QualityRun[];
  trend: { latest: number | null; average_last3: number | null; direction: "better" | "worse" | "steady" | null; on_target: boolean | null };
  target: { low: number; high: number };
}

const pct = (n: number | null | undefined) => `${Math.round((Number(n) || 0) * 100)}%`;

/** PURE. One plain sentence about the latest run and the direction. */
export function trendWords(h: QualityHistory | null | undefined): string {
  if (!h || !h.trend || h.trend.latest == null) return "No finished runs yet.";
  const t = h.trend;
  const dir = t.direction === "better" ? "fewer cold leads than before" : t.direction === "worse" ? "more cold leads than before" : t.direction === "steady" ? "about the same as before" : null;
  return `Your last run was ${pct(t.latest)} cold${t.on_target ? ", inside the 5-10% target" : ", above the 10% target"}${dir ? `: ${dir}` : ""}.`;
}

/** PURE. A bar's height in percent: 30% cold or more fills it. */
export function barHeight(share: number | null | undefined): number {
  const s = Math.max(0, Number(share) || 0);
  return Math.max(4, Math.min(100, Math.round((s / 0.3) * 100)));
}
