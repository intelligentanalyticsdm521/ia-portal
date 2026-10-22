/**
 * lib/leadgenEngines.ts — the run page's engine block in plain words (LUMEN
 * services/leadgen/engineAllocation.js, summary_json.funnel.allocation;
 * Brandon, 22 Oct 2026): per engine its share of this run, its searches and
 * warm-or-hot leads, "x leads per search", its cost per lead, its color and
 * the score that set it, what the share ladder did and its notes; the run's
 * own leads per search and cost per lead against the bands; where the emails
 * came from and how many bounced.
 *
 * Pure on purpose, so a test can import it. American spelling; never the word tenant;
 * no vendor names beyond the engines' own.
 */

export type EngineColor = "green" | "yellow" | "orange" | "red" | "not_enough_data";

export interface EngineRow {
  key: string;
  label: string;
  planned_share: number | null;
  actual_share: number;
  starter?: boolean;
  searches: number;
  leads: number;
  cost_usd: number;
  lps: number | null;
  cpl: number | null;
  lps_color?: EngineColor | null;
  cpl_color?: EngineColor | null;
  state: EngineColor;
  score?: number | null;
  parts?: { cpl: number | null; quality: number | null; lps: number | null; outcomes: number | null } | null;
  action?: "full" | "cut_25" | "cut_50" | "floor" | "off" | null;
  window?: { runs: number; searches: number; leads: number; lps: number | null; cpl: number | null } | null;
  query_style?: string;
  notes?: string[];
  review?: boolean;
  switched_off?: boolean;
}

export interface EmailSourceRow {
  source: string;
  label: string;
  leads: number;
  emailed: number;
  bounced: number;
  bounce_rate: number | null;
  this_run: number;
}

export interface EngineAllocation {
  mode: "normal" | "calibration" | "calibration_test";
  settings: {
    cpl: { green: number; yellow: number; orange: number };
    lps: { green: number; yellow: number; orange: number };
    run_cpl_ceiling: number;
    min_share: number;
    score?: { green: number; yellow: number; orange: number };
  };
  engines: EngineRow[];
  run: { searches: number; leads: number; cost_usd: number; lps: number | null; cpl: number | null; lps_color: EngineColor | null; cpl_color: EngineColor | null };
  guard?: { at_search: number; spent_usd: number; warm_hot: number; engines: string[] } | null;
  switched_off?: string[];
  budget_usd?: number | null;
  email_sources?: EmailSourceRow[];
}

export const COLOR_WORDS: Record<EngineColor, string> = {
  green: "Green",
  yellow: "Yellow",
  orange: "Orange",
  red: "Red",
  not_enough_data: "Not enough data yet",
};

/** Tailwind classes per color (a chip). */
export const COLOR_CLASS: Record<EngineColor, string> = {
  green: "bg-emerald-100 text-emerald-800 border-emerald-200",
  yellow: "bg-yellow-100 text-yellow-800 border-yellow-200",
  orange: "bg-orange-100 text-orange-800 border-orange-200",
  red: "bg-rose-100 text-rose-800 border-rose-200",
  not_enough_data: "bg-slate-100 text-slate-600 border-slate-200",
};

export const ACTION_WORDS: Record<string, string> = {
  full: "Full share, by its leads",
  cut_25: "Share cut by a quarter (watch)",
  cut_50: "Share cut in half",
  floor: "Held at the minimum share",
  off: "Switched off until the next quarterly calibration run",
};

export const STYLE_WORDS: Record<string, string> = {
  default: "Standard search",
  self_description: "How local businesses describe themselves",
  find_similar: "Businesses like our best leads",
  structured: "Filters (industry, area, size)",
};

export const MODE_WORDS: Record<string, string> = {
  normal: "Each engine's share follows the leads it found in its recent runs.",
  calibration: "Quarterly calibration run: every place and topic went to every engine, at the same number of results.",
  calibration_test: "Calibration test: one thing changed on purpose; this run does not move any engine's standing.",
};

export function pct(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(Number(n))) return "—";
  return `${Math.round(Number(n) * 1000) / 10}%`;
}

/** "0.38 leads per search" / "1 lead per search" / "—". */
export function lpsLine(lps: number | null | undefined): string {
  if (lps == null || !Number.isFinite(Number(lps))) return "—";
  const v = Math.round(Number(lps) * 100) / 100;
  return `${v} ${v === 1 ? "lead" : "leads"} per search`;
}

/** "$0.05 a lead" / "no lead yet". */
export function cplLine(cpl: number | null | undefined): string {
  if (cpl == null || !Number.isFinite(Number(cpl))) return "no lead yet";
  return `$${Number(cpl).toFixed(2)} a lead`;
}

/** "Score 79 (cost 90, quality 84, leads per search 39, outcomes not yet)". */
export function scoreLine(e: Pick<EngineRow, "score" | "parts">): string | null {
  if (e.score == null) return null;
  const p = e.parts || { cpl: null, quality: null, lps: null, outcomes: null };
  const part = (v: number | null) => (v == null ? "not yet" : String(Math.round(v)));
  return `Score ${Math.round(e.score)} (cost ${part(p.cpl)}, quality ${part(p.quality)}, leads per search ${part(p.lps)}, outcomes ${part(p.outcomes)})`;
}

/** The run's own numbers against the bands, in one line. */
export function runLine(a: EngineAllocation | null | undefined): string | null {
  if (!a || !a.run) return null;
  const r = a.run;
  const s = a.settings;
  return `This run: ${r.searches} searches, ${r.leads} warm or hot ${r.leads === 1 ? "lead" : "leads"}, ${lpsLine(r.lps)} (goal 1, green from ${s.lps.green}), ${cplLine(r.cpl)} (green under $${s.cpl.green.toFixed(2)}, red over $${s.cpl.orange.toFixed(2)})`;
}

/** "Planned 33% · actual 30%". */
export function shareLine(e: Pick<EngineRow, "planned_share" | "actual_share">): string {
  return `${e.planned_share == null ? "—" : pct(e.planned_share)} planned · ${pct(e.actual_share)} sent`;
}

/** The guard's line, when it tripped. */
export function guardLine(a: EngineAllocation | null | undefined, labelOf: (k: string) => string = (k) => k): string | null {
  const g = a && a.guard;
  if (!g) return null;
  const who = g.engines.length ? g.engines.map(labelOf).join(", ") : "none";
  return `The cost per lead passed $${a!.settings.run_cpl_ceiling.toFixed(2)} after ${g.at_search} searches ($${Number(g.spent_usd).toFixed(2)} for ${g.warm_hot} ${g.warm_hot === 1 ? "lead" : "leads"}): the rest went to the green engines only (${who}).`;
}

/** The email-source scorecard as lines: "Hunter's email lookup: 40 leads, 20 emailed, 10% bounced (3 this run)". */
export function emailSourceLines(rows: EmailSourceRow[] | null | undefined): string[] {
  return (rows || []).map((r) => `${r.label}: ${r.leads} ${r.leads === 1 ? "lead" : "leads"} in 90 days, ${r.emailed} emailed, ${r.bounce_rate == null ? "no sends yet" : `${pct(r.bounce_rate)} bounced`}${r.this_run ? ` (${r.this_run} this run)` : ""}`);
}
