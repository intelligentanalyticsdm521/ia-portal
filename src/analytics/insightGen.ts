// insightGen.ts — derive insights + recommendations from real scored movement.
//
// An insight is a finding; the recommendation is what to do. They are one
// paired unit (Brandon), ranked by score impact, capped, never padded. Nothing
// here is hardcoded per tenant — it reads the actual DashboardScore and speaks
// to whatever genuinely moved.

import type { DashboardScore, DataPointScore, SectionScore } from "./scoring";

export interface InsightPair {
  id: string;
  severity: number;      // higher = bigger impact on the score
  insight: string;
  recommendation: string;
  priority: boolean;     // true = "top priority" (a drop), false = "worth knowing"
}

function fmtPct(n: number): string {
  const a = Math.abs(n);
  return `${a < 10 ? a.toFixed(1) : a.toFixed(0)}%`;
}

/**
 * Which way the VALUE moved — not whether that was good news.
 *
 * movementPct is an improvement percentage (scoring.ts negates it for
 * lower-is-better metrics), so for an inverted metric an improvement means the
 * number came down. Reading the sign as a raw change produced sentences like
 * "Outstanding Receivables rose 100%" next to a $3.8k → $0 drop.
 */
function verb(improvementPct: number, higherIsBetter: boolean): string {
  const valueRose = improvementPct >= 0 === higherIsBetter;
  return valueRose ? "rose" : "fell";
}

/**
 * How the move is worded. The percentage is measured against a short trailing
 * average, so on a tiny or zero base it explodes: dev showed "Recurring Revenue
 * rose 688250% this month" and "Revenue Collected fell 100%" (9 Nov 2026). A
 * percentage an owner can use is kept; anything past 3x is said in plain words.
 */
export function changeWords(dp: Pick<DataPointScore, "movementPct" | "higherIsBetter" | "current">): string {
  const pct = dp.movementPct!;
  const v = verb(pct, dp.higherIsBetter);
  const size = Math.abs(pct);
  if (v === "fell" && dp.current === 0) return "fell to zero";
  if (v === "rose" && size >= 1000) return "rose sharply from a very low level";
  if (v === "rose" && size >= 300) return `rose to about ${Math.round(1 + size / 100)} times its recent level`;
  return `${v} ${fmtPct(pct)}`;
}

/** Recommendation text keyed by data-point key; falls back to a generic line. */
const RECS: Record<string, string> = {
  gsc_clicks: "Focus on the queries losing clicks — refresh those page titles and meta descriptions first.",
  gsc_impressions: "Publish or refresh content around the topics you're slipping on to rebuild impressions.",
  gsc_avg_position: "Strengthen the pages behind your falling keywords with internal links and updated content.",
  kw_top10: "Push the page-two keywords with the most volume over the line — they need the least work.",
  gbp_action_rate: "Add photos, hours and a compelling description to your Google profile so viewers act.",
  gbp_calls: "Make sure your phone number is prominent on the profile and site, and answer during business hours.",
  gbp_rating: "Ask recent happy customers for a review — steady positive reviews lift the average.",
  gbp_review_velocity: "Re-launch your post-job review request; text requests convert far better than email.",
  gbp_response_rate: "Reply to every unanswered review this week — response rate is a published ranking signal.",
  gbp_posts: "Publish one GBP post a week — a service highlight, photo, or seasonal offer keeps you fresh.",
  ga_conversion_rate: "Review the top landing pages for a clear call-to-action and a short, easy form.",
  ga_engagement_rate: "Check whether a recent change slowed the page or buried the content people came for.",
  ga_bounce_rate: "Match your page content to the search intent that brings people there.",
  form_submissions: "Shorten your forms and make the submit button obvious on mobile.",
  content_gap_count: "Create pages for the searches you get impressions for but don't yet answer.",
  content_fresh_ratio: "Refresh your oldest high-traffic pages — decayed content loses rankings.",
  psi_mobile_perf: "Compress the hero image and defer non-critical scripts to lift mobile speed.",
  lcp_ms: "Your largest element is loading slowly — optimize the hero image or the web font it waits on.",
  cwv_pass: "Fix the failing Core Web Vital (usually LCP) — it's a direct ranking factor.",
  security_vulns: "Update the flagged plugins immediately; out-of-date plugins are the top compromise route.",
  broken_links: "Fix or redirect the dead links — they waste crawl budget and frustrate visitors.",
};

function recFor(dp: DataPointScore): string {
  return RECS[dp.key] || `Investigate what changed in ${dp.label.toLowerCase()} this month and address the cause.`;
}

/**
 * Build the insight list for a dashboard from its scored movement.
 * Drops (biggest negative movers, weighted by section weight) become top
 * priorities; strong gains become wins. Only items that cleared the sufficiency
 * bar (movementPct != null) and moved meaningfully are surfaced.
 */
export function deriveInsights(dash: DashboardScore, opts: { maxPriorities?: number; max?: number; minMovePct?: number } = {}): InsightPair[] {
  const maxPriorities = opts.maxPriorities ?? 3;
  const max = opts.max ?? 5;
  const minMove = opts.minMovePct ?? 4;

  type Cand = { dp: DataPointScore; sec: SectionScore; impact: number };
  const cands: Cand[] = [];
  for (const sec of dash.sections) {
    if (sec.score == null) continue;
    for (const dp of sec.dataPoints) {
      if (dp.unmeasured || dp.movementPct == null) continue;
      if (Math.abs(dp.movementPct) < minMove) continue;
      // Impact = how much this move matters: its movement size × section weight.
      const impact = Math.abs(dp.movementPct) * sec.weight * dp.weight;
      cands.push({ dp, sec, impact });
    }
  }

  // Intelligence mirrors reuse a metric across sections (forecast + anomaly +
  // opportunity all model the same series) — keep only the highest-impact
  // mention of each data point so the insight list never repeats itself.
  const byKey = new Map<string, Cand>();
  for (const c of cands) {
    const prev = byKey.get(c.dp.key);
    if (!prev || c.impact > prev.impact) byKey.set(c.dp.key, c);
  }
  const unique = [...byKey.values()];

  // movementPct is already an IMPROVEMENT percentage — movement() in scoring.ts
  // negates it for lower-is-better metrics — so the sign alone settles good vs
  // bad news here, whatever the metric's direction.
  const drops = unique.filter((c) => c.dp.movementPct! < 0).sort((a, b) => b.impact - a.impact);
  const gains = unique.filter((c) => c.dp.movementPct! > 0).sort((a, b) => b.impact - a.impact);

  const out: InsightPair[] = [];

  for (const c of drops.slice(0, maxPriorities)) {
    out.push({
      id: `drop:${c.sec.key}:${c.dp.key}`,
      severity: c.impact,
      priority: true,
      insight: `${c.dp.label} ${changeWords(c.dp)} this month (${c.sec.label}). This is one of the biggest drags on your ${dash.label} score.`,
      recommendation: recFor(c.dp),
    });
  }

  // Fill the rest with the strongest wins (positive reinforcement) up to the cap.
  const remaining = max - out.length;
  for (const c of gains.slice(0, remaining)) {
    out.push({
      id: `gain:${c.sec.key}:${c.dp.key}`,
      severity: c.impact,
      priority: false,
      insight: `${c.dp.label} ${changeWords(c.dp)} this month. The work in ${c.sec.label} is showing.`,
      // "lifted" only makes sense when up is the good direction; for an
      // inverted metric the win is that it came DOWN.
      recommendation: c.dp.higherIsBetter
        ? `Keep doing what lifted ${c.dp.label.toLowerCase()}; it's moving the right way.`
        : `Keep doing what brought ${c.dp.label.toLowerCase()} down; it's moving the right way.`,
    });
  }

  return out.slice(0, max);
}

/** One data point that moved a score, as the monthly review email names it. */
export interface Mover {
  key: string;
  label: string;
  movementPct: number;
  impact: number;
  higherIsBetter: boolean;
  /** Which way the VALUE moved ("rose" / "fell"), not whether it was good news. */
  verb: string;
  dashboard: string;
  section: string;
}

/**
 * Rank the movers across one or more scored dashboards: the SAME rule as
 * deriveInsights above (measured, moved at least 4%, impact = |movement| x
 * section weight x data-point weight, one mention per data point), returned
 * whole instead of turned into insight text. LUMEN's monthly review ports this
 * as lib/insights/insightGen.rankMovers; the Insights pages use it for the one
 * plain sentence on what moved a score (analytics/whySentence.ts), so the page
 * and the email name the same data points (IA Insights redesign, 23 Oct 2026).
 */
export function rankMovers(dashboards: DashboardScore[], opts: { minMovePct?: number } = {}): { drops: Mover[]; gains: Mover[] } {
  const minMove = opts.minMovePct ?? 4;
  const cands: Mover[] = [];
  for (const dash of dashboards || []) {
    for (const sec of dash.sections || []) {
      if (sec.score == null) continue;
      for (const dp of sec.dataPoints || []) {
        if (dp.unmeasured || dp.movementPct == null) continue;
        if (Math.abs(dp.movementPct) < minMove) continue;
        cands.push({
          key: dp.key, label: dp.label, movementPct: dp.movementPct,
          impact: Math.abs(dp.movementPct) * sec.weight * dp.weight,
          higherIsBetter: dp.higherIsBetter,
          verb: verb(dp.movementPct, dp.higherIsBetter),
          dashboard: dash.key, section: sec.key,
        });
      }
    }
  }
  const byKey = new Map<string, Mover>();
  for (const c of cands) {
    const prev = byKey.get(c.key);
    if (!prev || c.impact > prev.impact) byKey.set(c.key, c);
  }
  const unique = [...byKey.values()];
  return {
    drops: unique.filter((c) => c.movementPct < 0).sort((a, b) => b.impact - a.impact),
    gains: unique.filter((c) => c.movementPct > 0).sort((a, b) => b.impact - a.impact),
  };
}
