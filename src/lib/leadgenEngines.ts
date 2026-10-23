/**
 * lib/leadgenEngines.ts — the run page's engine block in plain words (LUMEN
 * services/leadgen/engineAllocation.js, summary_json.funnel.allocation;
 * Brandon, 22 Oct 2026): per engine its share of this run, its searches and
 * warm-or-hot leads, "x leads per search", its cost per lead, its color and
 * the score that set it, what the share ladder did and its notes; the run's
 * own leads per search and cost per lead against the bands; where the emails
 * came from and how many bounced. Since 22 Oct 2026 also "x leads per record"
 * beside leads per search (a calibration run compares the engines per record
 * and per lead; a daily run keeps leads per search), and the run's list pages,
 * member directories, Brave Goggle and People Data Labs mapping in words.
 * Since 23 Oct 2026 also each engine's QUALIFIED businesses (passed every check
 * before the email lookup), new and already yours (a calibration run checks a
 * business already in the inbox or contacts and credits the engine; it is
 * never delivered), both numbers shown.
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
  /** The records (results) the engine returned, and warm-or-hot leads per record (22 Oct 2026). */
  records?: number;
  lpr?: number | null;
  /** 23 Oct 2026: qualified businesses, new and already yours, and qualified per record. */
  qualified?: number;
  qualified_new?: number;
  qualified_already_yours?: number;
  qualified_per_record?: number | null;
  /** tCpL: everything its leads cost, over its warm-or-hot leads. */
  cpl: number | null;
  /** mCpL (23 Oct 2026): its searches and finding the prospects, over the same leads. */
  mcpl?: number | null;
  /** The lead metrics (LUMEN engineMetrics.js, 23 Oct 2026). */
  metrics?: EngineMetrics | null;
  /** Under 5 leads OR 100 new records: not judged; held at its previous color and share when it had one. */
  too_few_to_judge?: boolean;
  held?: boolean;
  review_flags?: Array<{ code: string; words: string }>;
  lps_color?: EngineColor | null;
  /** The worse of the tCpL and mCpL colors. */
  cpl_color?: EngineColor | null;
  tcpl_color?: EngineColor | null;
  mcpl_color?: EngineColor | null;
  state: EngineColor;
  score?: number | null;
  parts?: { cpl: number | null; mcpl?: number | null; quality: number | null; lps: number | null; lpr?: number | null; outcomes: number | null } | null;
  action?: "full" | "cut_25" | "cut_50" | "floor" | "off" | null;
  window?: { runs: number; searches: number; leads: number; lps: number | null; cpl: number | null; mcpl?: number | null } | null;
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
    mcpl?: { green: number; yellow: number; orange: number };
    lps: { green: number; yellow: number; orange: number };
    run_cpl_ceiling: number;
    min_share: number;
    score?: { green: number; yellow: number; orange: number };
    lpr_goal?: number;
  };
  /** "per_record" in a calibration run (the engines compared per record and per lead), "per_search" in a daily one. */
  compare?: "per_search" | "per_record";
  engines: EngineRow[];
  run: { searches: number; records?: number; leads: number; cost_usd: number; lps: number | null; lpr?: number | null; cpl: number | null; mcpl?: number | null; lps_color: EngineColor | null; cpl_color: EngineColor | null;
    qualified?: number; qualified_new?: number; qualified_already_yours?: number; qualified_per_record?: number | null };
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
  find_similar: "Businesses like our best leads",
  structured: "Filters (industry, area, size)",
};

export const MODE_WORDS: Record<string, string> = {
  normal: "Each engine's share follows the leads it found in its recent runs.",
  calibration: "Quarterly calibration run: every engine got the same places and topics, asked its own best way, at about the same number of results; they are compared per result and per lead.",
  calibration_test: "Calibration test: one thing changed on purpose; this run does not move any engine's standing. The engines are compared per result and per lead.",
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

/** "0.012 leads per result (1 in 83)" / "—": warm-or-hot leads per record the engine returned. */
export function lprLine(lpr: number | null | undefined): string {
  if (lpr == null || !Number.isFinite(Number(lpr))) return "—";
  const v = Number(lpr);
  if (v <= 0) return "0 leads per result";
  return `${Math.round(v * 1000) / 1000} leads per result (1 in ${Math.round(1 / v)})`;
}

/** "3 qualified (2 new, 1 already yours)" / "—": the businesses that passed every check (23 Oct 2026). */
export function qualifiedLine(e: Pick<EngineRow, "qualified" | "qualified_new" | "qualified_already_yours"> | null | undefined): string {
  if (!e || e.qualified == null) return "—";
  const yours = Number(e.qualified_already_yours || 0);
  return `${e.qualified} qualified (${Number(e.qualified_new || 0)} new, ${yours} already yours)`;
}

/** "$0.05 a lead" / "no lead yet". */
export function cplLine(cpl: number | null | undefined): string {
  if (cpl == null || !Number.isFinite(Number(cpl))) return "no lead yet";
  return `$${Number(cpl).toFixed(2)} a lead`;
}

/**
 * Both costs per lead (Brandon, 23 Oct 2026), in plain words on the run page
 * (the short names mCpL / tCpL are for the calibration and review output only):
 * "$0.03 searching and finding prospects, $0.08 in all, a lead".
 * The first is the engine's searches and finding its prospects; the second everything (searches, email lookups,
 * checks, page reads). The gap is what processing its finds cost.
 */
export function cplPairLine(mcpl: number | null | undefined, cpl: number | null | undefined): string {
  const usd = (v: number | null | undefined) => (v == null || !Number.isFinite(Number(v)) ? "—" : `$${Number(v).toFixed(2)}`);
  if (cpl == null && mcpl == null) return "no lead yet";
  return `${usd(mcpl)} searching and finding prospects, ${usd(cpl)} in all, a lead`;
}

/** "Score 79 (cost 90, quality 84, leads per search 39, outcomes not yet)". */
export function scoreLine(e: Pick<EngineRow, "score" | "parts">): string | null {
  if (e.score == null) return null;
  const p = e.parts || { cpl: null, quality: null, lps: null, outcomes: null };
  const part = (v: number | null | undefined) => (v == null ? "not yet" : String(Math.round(v)));
  const lpr = p.lpr != null ? `, leads per result ${part(p.lpr)}` : "";
  return `Score ${Math.round(e.score)} (cost in all ${part(p.cpl)}, searching and finding prospects ${part(p.mcpl)}, quality ${part(p.quality)}, leads per search ${part(p.lps)}${lpr}, outcomes ${part(p.outcomes)})`;
}

/** The run's own numbers against the bands, in one line. */
export function runLine(a: EngineAllocation | null | undefined): string | null {
  if (!a || !a.run) return null;
  const r = a.run;
  const s = a.settings;
  const records = r.records != null ? `, ${r.records} results, ${lprLine(r.lpr)}` : "";
  const qualified = r.qualified != null ? `, ${qualifiedLine(r)}` : "";
  return `This run: ${r.searches} searches, ${r.leads} warm or hot ${r.leads === 1 ? "lead" : "leads"}, ${lpsLine(r.lps)} (goal 1, green from ${s.lps.green})${records}${qualified}, ${cplPairLine(r.mcpl, r.cpl)} (in all: green under $${s.cpl.green.toFixed(2)}, red over $${s.cpl.orange.toFixed(2)}${s.mcpl ? `; searching and finding prospects: green under $${s.mcpl.green.toFixed(2)}, red over $${s.mcpl.orange.toFixed(2)}` : ""})`;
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

/** The run's list pages, member directories, Brave Goggle and People Data Labs mapping (LUMEN funnel, 22 Oct 2026). */
export interface SearchExtras {
  list_pages?: { cap: number; found: number; read: number; robots?: number; blocked_site?: number; not_read?: number; over_cap?: number; candidates: number } | null;
  directories?: { skipped?: string | null; library_used: number; library_reread: number; queries: number; found: number; read: number; kept: number; candidates: number; from_library: number; robots?: number; not_read?: number } | null;
  brave_goggle?: { on: boolean; brave?: boolean; engines: string[] } | null;
  pdl_topics?: { mapped: number; unmapped: string[] } | null;
}

const DIRECTORY_SKIPPED: Record<string, string> = {
  calibration_run: "not used in a calibration run (the engines are compared on the same searches)",
  switched_off: "switched off",
};

/** The lines in plain words; nothing for a part the run did not have. */
export function searchExtrasLines(f: SearchExtras | null | undefined): string[] {
  if (!f) return [];
  const out: string[] = [];
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  const lp = f.list_pages;
  if (lp && (lp.found || lp.read)) {
    const not: string[] = [];
    if (lp.robots) not.push(`${lp.robots} refused by the site's robots.txt`);
    if (lp.not_read) not.push(`${lp.not_read} could not be read`);
    if (lp.over_cap) not.push(`${lp.over_cap} past the limit of ${lp.cap} a run`);
    out.push(`List pages (best-of lists, local news, member directories in the results): ${lp.read} read of ${lp.found} found, ${n(lp.candidates, "business", "businesses")} named on them became candidates${not.length ? ` (${not.join(", ")})` : ""}.`);
  }
  const d = f.directories;
  if (d) {
    if (d.skipped && !d.library_used && !d.queries) out.push(`Member directories: ${DIRECTORY_SKIPPED[d.skipped] || d.skipped}.`);
    else out.push(`Member directories: ${n(d.library_used, "directory", "directories")} from our library (${d.library_reread} read again), ${n(d.queries, "directory search", "directory searches")}, ${n(d.kept, "new directory", "new directories")} kept, ${n(d.candidates, "candidate", "candidates")} (${d.from_library} from the library, free).`);
  }
  // Only when the run had Brave at all.
  if (f.brave_goggle && f.brave_goggle.brave !== false) {
    out.push(f.brave_goggle.on ? "Brave searched with our Goggle (directories, social sites and marketplaces dropped at Brave)." : "Brave searched without our Goggle (it is not set on this server).");
  }
  if (f.pdl_topics && f.pdl_topics.unmapped && f.pdl_topics.unmapped.length) {
    out.push(`People Data Labs was not asked about ${n(f.pdl_topics.unmapped.length, "topic", "topics")} with no industry mapping yet: ${f.pdl_topics.unmapped.join(", ")}.`);
  }
  return out;
}


/**
 * The per-engine lead metrics (Brandon, 23 Oct 2026; LUMEN engineMetrics.js).
 * STAGES: searches -> records -> new records -> prospects -> leads.
 */
export interface EngineMetrics {
  searches: number; records: number; new_records: number; prospects: number; leads: number;
  cps: number | null; cpp: number | null; mcpl: number | null; tcpl: number | null;
  pps: number | null; lps: number | null;
  lead_share?: number | null; weighted_share?: number | null;
  avg_lead_score: number | null; hot_share: number | null;
  plr: number | null; new_record_rate: number | null;
  /** New businesses from a search's own results (the rate's top), and those found on list pages / directories. */
  search_new_records?: number | null; list_found?: number | null; list_new?: number | null;
  exclusive_records: number | null; exclusive_leads: number | null; exclusive_quality_leads: number | null;
  known_businesses: number; out_of_area_share: number | null;
  own_requests?: number | null; own_requests_usd?: number | null; ai_check_usd?: number | null; prospect_usd?: number | null;
  too_few_to_judge: boolean;
  projected_searches?: number | null; projected_cost_usd?: number | null; projected_leads?: number | null;
  review?: Array<{ code: string; words: string }>;
}

const usd4 = (v: number | null | undefined) => (v == null || !Number.isFinite(Number(v)) ? "—" : `$${Number(v).toFixed(Number(v) < 0.1 ? 4 : 2)}`);
const n3 = (v: number | null | undefined) => (v == null || !Number.isFinite(Number(v)) ? "—" : String(Math.round(Number(v) * 1000) / 1000));
const pct1 = (v: number | null | undefined) => (v == null || !Number.isFinite(Number(v)) ? "—" : `${Math.round(Number(v) * 1000) / 10}%`);

/** One engine's metrics as the table's cells, in words. */
export function metricsCells(m: EngineMetrics | null | undefined): Record<string, string> | null {
  if (!m) return null;
  return {
    stages: `${m.searches} → ${m.records} → ${m.new_records} → ${m.prospects} → ${m.leads}`,
    cps: usd4(m.cps), cpp: usd4(m.cpp), mcpl: usd4(m.mcpl), tcpl: usd4(m.tcpl),
    pps: n3(m.pps), lps: n3(m.lps),
    shares: `${pct1(m.lead_share)} of leads · ${pct1(m.weighted_share)} weighted`,
    quality: `${m.avg_lead_score == null ? "—" : Math.round(m.avg_lead_score)} average · ${pct1(m.hot_share)} hot`,
    plr: n3(m.plr), new_rate: pct1(m.new_record_rate),
    list: m.list_found == null || m.list_found === 0 ? "—" : `${m.list_found} (new ${m.list_new ?? 0})`,
    exclusive: m.exclusive_records == null ? "not counted" : `${m.exclusive_records} records · ${m.exclusive_leads} leads (${m.exclusive_quality_leads} warm or hot)`,
    known: String(m.known_businesses ?? 0), out_of_area: pct1(m.out_of_area_share),
    own: m.own_requests == null ? "—" : `${m.own_requests} (${usd4(m.own_requests_usd)})`,
    equal: m.projected_searches == null ? "—" : `${usd4(m.projected_cost_usd)} for ${n3(m.projected_leads)} leads at ${m.projected_searches} searches`,
  };
}

/** "own requests this run: N, allocated $X" from the engines' metrics (null when not counted). */
export function ownRequestsLine(engines: EngineRow[] | null | undefined): string | null {
  const ms = (engines || []).map((e) => e.metrics).filter((m): m is EngineMetrics => !!m && m.own_requests != null);
  if (!ms.length) return null;
  const n = ms.reduce((a, m) => a + (m.own_requests || 0), 0);
  const usd = ms.reduce((a, m) => a + (m.own_requests_usd || 0), 0);
  return `own requests this run: ${n}, allocated $${usd.toFixed(4)}`;
}
