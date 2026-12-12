// insightsData.ts — each product's Insights, built from the payloads its pages
// already fetch, with the engine and catalogs exactly as they are (LOCKED,
// memory reference_insights_funnel_model).
//
// One function per product. Each reproduces what that product's old Health,
// Trends and Intelligence pages computed (before the 23 Oct 2026 redesign put
// them on one set of pages), so no number changes:
//
//   Trend areas         build<Product>Dashboards(payload)        (catalog.ts)
//   Intelligence areas  buildIntelligenceMirror(payload, MIRROR) (intelligenceMirror.ts)
//   the score strip     healthSummary.platformHealth + demoBusinessPulse
//   the sentences       whySentence.productWhy / pulseWhy over insightGen.rankMovers,
//                       the monthly review email's logic (LUMEN insightsReview/why.js)
//
// Each product keeps its own rule for a missing payload, as its pages had it:
// ARION shows nothing without its server payload; SPARK shows its seeded sample
// only behind the dev-only flag (SPARK pack 1, 2026-09-08); OLIVER falls back to
// its seeded series under its Sample label, as it did. ARGUS reads only the
// products' real numbers (argusMetricsFrom, 11 Nov 2026); its seeded series is
// the dev-only labeled sample, as SPARK's is. The Business Pulse leaves out a
// product with no numbers. STELLA has reports and no scores (stellaDashboards.ts
// declares no metrics yet).
import type { DashboardScore } from "./scoring";
import type { DetailPayload } from "./detail";
import type { MetricsPayload } from "./arionDashboards";
import { buildArionDashboards } from "./arionDashboards";
import { demoArionMetricsClient } from "./arionDemoClient";
import { buildSparkDashboards, demoSparkMetrics } from "./sparkDashboards";
import { demoSparkDetail } from "./sparkDetail";
import { buildOliverDashboards, demoOliverMetrics } from "./oliverDashboards";
import { demoOliverDetail } from "./oliverDetail";
import { buildArgusDashboards, demoArgusMetrics, argusMetricsFrom, hasAnyNumber, NO_METRICS, type PlatformRollup } from "./argusDashboards";
import { demoArgusDetail, argusDetailFrom } from "./argusDetail";
import { STELLA_DASHBOARDS, buildStellaDashboards, stellaMetricsFrom } from "./stellaDashboards";
import { buildIntelligenceMirror, ARION_MIRROR, SPARK_MIRROR, OLIVER_MIRROR, STELLA_MIRROR, ARGUS_MIRROR, type MirrorConfig } from "./intelligenceMirror";
import { platformHealth, priorIntelligence, demoBusinessPulse, rollupScore, blend5050, withoutLastMonth, type DemoPulse } from "./healthSummary";
import { monthLabels } from "./deepReport";
import { businessPulse } from "./scoring";
import { rankMovers } from "./insightGen";
import { productWhy, pulseWhy } from "./whySentence";
import { noScoreWhy } from "../lib/noScoreWhy";
import { buildAreas, unscoredDashboards, INSIGHTS_KEYS, type InsightsProduct, type ProductInsightsModel } from "./insightsNav";

export interface ScoreTile {
  key: "pulse" | "platform" | "trend" | "intelligence";
  label: string;
  score: number | null;
  prior: number | null;
  /** One plain sentence on what moved it (null with nothing to compare). */
  sentence: string | null;
  /** Said instead of a score when there is none. */
  none?: string;
  /** Where the tile opens, if anywhere. */
  href?: string;
}

export interface ProductInsightsData {
  model: ProductInsightsModel;
  tiles: ScoreTile[];
  /**
   * The Platform Score month by month, oldest first (ARION, SPARK, OLIVER):
   * the same blend of Trend and Intelligence, re-run on the data as it stood
   * at the end of each month (withoutLastMonth, as last month's previous is).
   * null where that month had too little data to score.
   */
  history?: Array<{ label: string; score: number | null }>;
}

/**
 * The Platform Score for each of the last `months` months: the payload cut
 * back one month at a time, scored by the same engine. Months come from the
 * payload when it names them.
 */
export function platformHistory(
  metrics: MetricsPayload,
  build: (p: MetricsPayload) => DashboardScore[],
  cfg: MirrorConfig,
  months = 12,
): Array<{ label: string; score: number | null }> {
  const out: Array<{ label: string; score: number | null }> = [];
  let p: MetricsPayload = metrics;
  const names = Array.isArray(metrics?.months) ? metrics.months : [];
  const len = Math.max(0, ...Object.values(metrics?.metrics || {}).map((s) => (Array.isArray(s) ? s.length : 0)));
  const fallback = monthLabels(Math.min(12, len || 12));
  for (let k = 0; k < months; k++) {
    const seriesLeft = len - k;
    if (seriesLeft < 2) break;
    const t = rollupScore(build(p)).score;
    const i = rollupScore(buildIntelligenceMirror(p, cfg).dashboards).score;
    const at = names.length >= len ? names[seriesLeft - 1] : fallback[fallback.length - 1 - k];
    out.unshift({ label: shortMonth(at), score: blend5050(t, i) });
    p = withoutLastMonth(p);
  }
  return out;
}

/** "2026-10" or "2026-10-01" -> "Oct"; anything else as it is. */
function shortMonth(m: string | undefined): string {
  const x = /^(\d{4})-(\d{2})/.exec(String(m || ""));
  if (!x) return String(m || "");
  return new Date(Date.UTC(Number(x[1]), Number(x[2]) - 1, 1)).toLocaleString("en-US", { month: "short", timeZone: "UTC" });
}

const diff = (a: number | null, b: number | null) => (a != null && b != null ? a - b : null);

/** The Business Pulse tile, the review email's first block. */
export function pulseTile(pulse: DemoPulse | null, none?: string): ScoreTile {
  if (!pulse || pulse.pulse == null) {
    return {
      key: "pulse", label: "Business Pulse", score: null, prior: null, sentence: null, href: "/app/services/argus_health",
      none: none || "This needs numbers from your other products too. It appears once ARION and OLIVER have a month behind them.",
    };
  }
  const products = (["arion", "spark", "oliver"] as const).map((k) => ({
    name: INSIGHTS_KEYS[k].name, delta: diff(pulse.components[k], pulse.componentPriors?.[k] ?? null),
  }));
  return {
    key: "pulse", label: "Business Pulse", score: pulse.pulse, prior: pulse.prior,
    sentence: pulseWhy({ delta: diff(pulse.pulse, pulse.prior) }, products), href: "/app/services/argus_health",
  };
}

/** One product's areas and its score strip, from its scored dashboards. */
export function productData(
  product: InsightsProduct,
  trendDs: DashboardScore[],
  trendDetail: DetailPayload | undefined,
  intel: { dashboards: DashboardScore[]; detail: DetailPayload },
  intelPrior: DashboardScore[],
  pulse: DemoPulse | null,
  opts: { pulseNone?: string; pulseFirst?: boolean } = {},
): ProductInsightsData {
  const name = INSIGHTS_KEYS[product].name;
  const h = platformHealth(trendDs, intel.dashboards, "", "", intelPrior);
  const model: ProductInsightsModel = {
    product, name,
    trends: buildAreas(product, "trends", trendDs, trendDetail),
    intelligence: buildAreas(product, "intelligence", intel.dashboards, intel.detail, intelPrior),
  };
  const tiles: ScoreTile[] = [
    pulseTile(pulse, opts.pulseNone),
    {
      key: "platform", label: `${name} Score`, score: h.platformScore, prior: h.platformPrior,
      sentence: productWhy(diff(h.platformScore, h.platformPrior), rankMovers(trendDs))?.text ?? null,
      none: noScoreWhy(product),
    },
    { key: "trend", label: "Trend Score", score: h.trendScore, prior: h.trendPrior, sentence: "Where you are and which way you are moving, across the Trends areas below." },
    // The mirror carries no prior of its own; last month's is the mirror re-run
    // without the last month (priorIntelligence), as the platform's previous is.
    { key: "intelligence", label: "Intelligence Score", score: h.intelScore, prior: h.intelPrior ?? rollupScore(intelPrior).score, sentence: "Modeled: where the business is heading, across the Intelligence areas below." },
  ];
  return { model, tiles };
}

/** Most months the models read (the last 12 and this one); the Trend areas get every month the page fetched. */
const MODEL_MONTHS = 13;

/**
 * The payload cut to its last `n` months (every metric series, the month
 * names, each detail report's item series). The Insights pages fetch 24 months
 * so "Last 12 months" can be compared (13 Nov 2026); the Intelligence models
 * and the Platform Score's history still read the last 13, as they always did. PURE.
 */
export function lastMonthsOf<T extends MetricsPayload>(payload: T, n = MODEL_MONTHS): T {
  if (!payload) return payload;
  const cut = <S,>(s: S): S => (Array.isArray(s) && s.length > n ? (s.slice(-n) as unknown as S) : s);
  const metrics: Record<string, Array<number | null>> = {};
  for (const [k, s] of Object.entries(payload.metrics || {})) metrics[k] = cut(s);
  const out: any = { ...payload, metrics };
  if (Array.isArray((payload as any).months)) out.months = cut((payload as any).months);
  const detail = (payload as any).detail as DetailPayload | undefined;
  if (detail && typeof detail === "object") {
    const d: any = {};
    for (const [id, r] of Object.entries(detail)) d[id] = r && Array.isArray((r as any).items) ? { ...r, items: (r as any).items.map((it: any) => ({ ...it, series: cut(it.series) })) } : r;
    out.detail = d;
  }
  return out as T;
}

function mirror(payload: MetricsPayload, cfg: MirrorConfig, detail?: DetailPayload) {
  const p = lastMonthsOf(detail === undefined ? payload : { ...payload, detail });
  return { intel: buildIntelligenceMirror(p, cfg), prior: priorIntelligence(p, cfg) };
}

// ── ARION ───────────────────────────────────────────────────────────────────

/**
 * True when GET /arion/insights/metrics answered with at least one stored number or report for the
 * site. An answer with none (nothing connected, or a new site before its first monthly count) draws
 * the empty answer, not a dashboard of blanks (D-ARION-INSIGHTS-EMPTY-DASHBOARD, 20 Nov 2026).
 */
export function arionHasNumbers(p: MetricsPayload | null | undefined): boolean {
  if (!p) return false;
  if (Object.values(p.metrics || {}).some((s) => Array.isArray(s) && s.some((v) => v != null))) return true;
  return !!(p.detail && Object.keys(p.detail).length);
}

/** ARION: the site's server payload (GET /arion/insights/metrics), or nothing. */
export function arionData(
  payload: MetricsPayload | null,
  others: { seed: string; sparkPayload: MetricsPayload | null; oliverPayload: MetricsPayload | null },
): ProductInsightsData | null {
  if (!payload) return null;
  const { intel, prior } = mirror(payload, ARION_MIRROR);
  const pulse = demoBusinessPulse(others.seed || "arion", { arionPayload: lastMonthsOf(payload), sparkPayload: others.sparkPayload, oliverPayload: others.oliverPayload });
  const data = productData("arion", buildArionDashboards(payload), payload.detail, intel, prior, pulse);
  data.history = platformHistory(lastMonthsOf(payload), buildArionDashboards, ARION_MIRROR);
  return data;
}

// ── SPARK ───────────────────────────────────────────────────────────────────

/** SPARK: the business's own metrics, or — only when the dev-only flag allows — the seeded sample. */
export function sparkData(
  real: MetricsPayload | null,
  opts: { demo: boolean; seed: string; arionPayload: MetricsPayload | null; oliverPayload: MetricsPayload | null },
): ProductInsightsData | null {
  const seed = opts.seed || "spark";
  const metrics = real || (opts.demo ? demoSparkMetrics(seed) : null);
  if (!metrics) return null;
  // Real detail with real metrics; the demo detail only beside demo metrics.
  const detail = real
    ? (real.detail && Object.keys(real.detail).length ? real.detail : undefined)
    : demoSparkDetail(seed);
  const { intel, prior } = mirror(metrics, SPARK_MIRROR, detail || {});
  // The cross-product Pulse only with real numbers from every product (or the dev flag).
  const crossProductReal = !!(opts.arionPayload && real && opts.oliverPayload);
  const pulse = crossProductReal || opts.demo
    ? demoBusinessPulse(seed, { arionPayload: opts.arionPayload, sparkPayload: real && lastMonthsOf(real), oliverPayload: opts.oliverPayload, sample: opts.demo && !crossProductReal })
    : null;
  const data = productData("spark", buildSparkDashboards(metrics), detail, intel, prior, pulse);
  data.history = platformHistory(lastMonthsOf(metrics), buildSparkDashboards, SPARK_MIRROR);
  return data;
}

// ── OLIVER ──────────────────────────────────────────────────────────────────

/**
 * OLIVER: the business's own metrics, or (only when the dev-only flag allows, `demo`) the seeded sample.
 *
 * D-OLIVER-INSIGHTS-REVENUE-WRONG (20 Nov 2026, Brandon: "OLIVER says I made $51.4k"): this used to fall
 * back to demoOliverMetrics(seed) whenever the business's metrics did not arrive (the request failed or
 * came back empty), so a production business read a series SEEDED FROM ITS OWN BUSINESS ID as its
 * revenue: Intelligent Analytics' seed averages $51,415 a month over 3 months ("Revenue Collected
 * $51.4k") against $175 a month actually collected. The small "Sample data" chip did not stop it being
 * read as real. Now no real numbers means null (the page shows its error or empty state), as SPARK.
 */
export function oliverData(
  real: MetricsPayload | null,
  opts: { demo?: boolean; seed: string; arionPayload: MetricsPayload | null; sparkPayload: MetricsPayload | null },
): ProductInsightsData | null {
  const seed = opts.seed || "oliver";
  const metrics = real || (opts.demo ? demoOliverMetrics(seed) : null);
  if (!metrics) return null;
  // Real detail with real metrics; the demo detail only beside demo metrics.
  const detail = real
    ? (real.detail && Object.keys(real.detail).length ? real.detail : undefined)
    : demoOliverDetail(seed);
  const { intel, prior } = mirror(metrics, OLIVER_MIRROR, detail || {});
  const pulse = demoBusinessPulse(seed, { arionPayload: opts.arionPayload, sparkPayload: opts.sparkPayload, oliverPayload: real && lastMonthsOf(real), sample: !real && opts.demo === true });
  const data = productData("oliver", buildOliverDashboards(metrics), detail, intel, prior, pulse);
  data.history = platformHistory(lastMonthsOf(metrics), buildOliverDashboards, OLIVER_MIRROR);
  return data;
}

// ── STELLA ──────────────────────────────────────────────────────────────────

// ONE source for the product scores (Codex rest r6, product-scores-agree): Home's At a glance chips, the Automations
// Insights Score by product, each product's Insights hero and tile read their numbers here: the Business Pulse roll-up
// (businessPulseFor) and STELLA's own score (stellaProductScore). No screen computes a score of its own
// (test/rest-r6-1209.test.mjs walks them).

/** The Business Pulse roll-up: ARION, SPARK, OLIVER and ARGUS scores, each with last month's. */
export const businessPulseFor = demoBusinessPulse;

/** STELLA's score and last month's, the platform tile of its own Insights page. null/null when the books have nothing to score yet. */
export function stellaProductScore(detail: DetailPayload | undefined): { score: number | null; prior: number | null } {
  const t = stellaData(detail).tiles.find((x) => x.key === "platform");
  return { score: t?.score ?? null, prior: t?.prior ?? null };
}

/**
 * STELLA, exactly like the other products (7 Dec 2026): its statements from /ledger/insights-detail, with the five
 * numbers they carry month by month scored by the same engine (stellaDashboards buildStellaDashboards), the same
 * Intelligence models over them (STELLA_MIRROR) and the same score strip and history. Books with no monthly series
 * yet (a new business) have nothing to score: the areas hold the statements and what they say, unscored, as before.
 */
export function stellaData(detail: DetailPayload | undefined, keep?: Record<string, string>): ProductInsightsData {
  const metrics = stellaMetricsFrom(detail);
  if (!metrics) {
    const model: ProductInsightsModel = {
      product: "stella", name: "STELLA", keep,
      trends: buildAreas("stella", "trends", unscoredDashboards(STELLA_DASHBOARDS), detail, [], { scored: false }),
      intelligence: [],
    };
    return { model, tiles: [] };
  }
  // The models read the statements' series only; the statements themselves stay in the Trends areas.
  const { intel, prior } = mirror({ ...metrics, detail: undefined }, STELLA_MIRROR, {});
  const data = productData("stella", buildStellaDashboards(metrics), detail, intel, prior, null);
  data.model.keep = keep;
  data.history = platformHistory(lastMonthsOf({ ...metrics, detail: undefined }), buildStellaDashboards, STELLA_MIRROR);
  return data;
}

// ── ARGUS ───────────────────────────────────────────────────────────────────

function rollup(label: string, key: string, ds: DashboardScore[]): PlatformRollup {
  const moves = ds.map((d) => d.movementPct).filter((v): v is number => v != null);
  return {
    key, label, dashboards: ds,
    score: businessPulse(ds.map((d) => d.score)),
    movementPct: moves.length ? moves.reduce((s, v) => s + v, 0) / moves.length : null,
  };
}

/**
 * ARGUS: the cross-platform areas (the three products rolled up, the customer
 * journey, automation and data), with the Business Pulse first, and every
 * product's own areas beside them (`others`, each built by its function above).
 *
 * Every number is the business's own (11 Nov 2026): a product with no payload
 * rolls up as "Not connected", the journey is built from ARION's and SPARK's
 * real series (argusMetricsFrom), and what nothing counts yet reads "Not enough
 * data yet". `sample` (the dev-only flag, labeled on screen) draws the seeded
 * series instead. `hasNumbers` is false when there is nothing real to show.
 */
export function argusData(opts: {
  seed: string;
  arionPayload: MetricsPayload | null;
  sparkPayload: MetricsPayload | null;
  oliverPayload: MetricsPayload | null;
  others: ProductInsightsModel[];
  /** STELLA's score (stellaProductScore), so Score by product shows the number Home shows. */
  stellaScore?: { score: number | null; prior: number | null } | null;
  sample?: boolean;
  now?: Date;
}): ProductInsightsData & { hasNumbers: boolean } {
  const seed = opts.seed || "argus";
  const sample = opts.sample === true;
  const src = (p: MetricsPayload | null, demo: () => MetricsPayload) => p || (sample ? demo() : NO_METRICS);
  const platforms: PlatformRollup[] = [
    rollup("ARION", "arion", buildArionDashboards(src(opts.arionPayload, () => demoArionMetricsClient(seed)))),
    rollup("SPARK", "spark", buildSparkDashboards(src(opts.sparkPayload, () => demoSparkMetrics(seed)))),
    rollup("OLIVER", "oliver", buildOliverDashboards(src(opts.oliverPayload, () => demoOliverMetrics(seed)))),
  ];
  const sources = { arion: opts.arionPayload, spark: opts.sparkPayload, oliver: opts.oliverPayload };
  const argusPayload = sample ? demoArgusMetrics(seed) : argusMetricsFrom(sources, opts.now);
  const detail = sample ? demoArgusDetail(seed) : argusDetailFrom(sources, argusPayload.months, opts.now);
  const trendDs = buildArgusDashboards(argusPayload, platforms);
  const { intel, prior } = mirror(argusPayload, ARGUS_MIRROR, detail);
  const pulse = demoBusinessPulse(seed, { arionPayload: opts.arionPayload, sparkPayload: opts.sparkPayload, oliverPayload: opts.oliverPayload, sample });
  const data = productData("argus", trendDs, detail, intel, prior, pulse);
  data.model.others = opts.others;
  // PBP-26: Score by product reads each product's Score from the Pulse roll-up, the number Home's cards show.
  data.model.productScores = {
    arion: { score: pulse.components.arion, prior: pulse.componentPriors.arion },
    spark: { score: pulse.components.spark, prior: pulse.componentPriors.spark },
    oliver: { score: pulse.components.oliver, prior: pulse.componentPriors.oliver },
    argus: { score: pulse.argus.score, prior: pulse.argus.prior },
    ...(opts.stellaScore ? { stella: opts.stellaScore } : {}),
  };
  const hasNumbers = sample || [opts.arionPayload, opts.sparkPayload, opts.oliverPayload].some(hasAnyNumber);
  return { ...data, hasNumbers };
}
