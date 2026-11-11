// argusDashboards.ts — ARGUS Trends: cross-platform roll-up + its own.
//
// ARGUS is the layer above the products. Its Trends are:
//   1. Cross-Platform Performance — each product's overall trend as a section,
//      drilling into that product's dashboards. This is the roll-up that feeds
//      the Business Pulse.
//   2. Customer Journey — the funnel that spans products: found → visited →
//      enquired → won → paid → retained.
//   3. Automation & Data Health — the event bus and integration health that
//      keep the whole thing connected.
//
// (Future ARGUS enhancements — agents, chat analytics — get their own
// dashboards here as they ship; noted in the model-review doc.)

import { met, buildDashboards, type DashboardDef } from "./catalog";
import { buildDemoPayload, type SeriesSpec } from "./demoSeries";
import type { MetricsPayload } from "./arionDashboards";
import type { DashboardScore, SectionScore, DataPointScore } from "./scoring";
import { clamp } from "./scoring";

// ── ARGUS's own metric-driven dashboards ──
export const ARGUS_DASHBOARDS: DashboardDef[] = [
  {
    key: "customer_journey", label: "Customer Journey",
    question: "Is the whole funnel — from found to paid — healthy?",
    sections: [
      { key: "top_funnel", label: "Getting Found", weight: 0.3, metrics: [
        met("journey_impressions", "Total Impressions", "number", "line", true, 0.5, "Times you appeared in Google and Bing search and on your Google Business Profile."),
        met("journey_visits", "Website Visits", "number", "line", true, 0.5, "People who arrived on your site."),
      ]},
      { key: "mid_funnel", label: "Becoming Leads", weight: 0.35, metrics: [
        met("journey_leads", "Leads Captured", "count", "line", true, 0.5, "Visitors who became contacts.", undefined, 3),
        met("journey_visit_to_lead", "Visit → Lead Rate", "percent", "gauge", true, 0.5, "Share of visits that became a lead.", { value: 2.5, kind: "cohort" }),
      ]},
      { key: "bottom_funnel", label: "Becoming Revenue", weight: 0.35, metrics: [
        met("journey_customers", "New Customers", "count", "line", true, 0.4, "Leads that converted to paying customers.", undefined, 2),
        met("journey_lead_to_customer", "Lead → Customer Rate", "percent", "gauge", true, 0.35, "Share of leads that became customers.", { value: 10, kind: "cohort" }),
        met("journey_revenue", "Attributed Revenue", "currency", "line", true, 0.25, "Revenue traced back to the funnel."),
      ]},
    ],
  },
  {
    key: "automation_data", label: "Automation & Data Health",
    question: "Are the products connected and firing events?",
    sections: [
      { key: "events", label: "Event Flow", weight: 0.5, metrics: [
        met("platform_events", "Platform Events", "number", "line", true, 0.6, "Events flowing between products this month."),
        met("automation_runs", "Automation Runs", "number", "line", true, 0.4, "Cross-product automations that fired."),
      ]},
      { key: "connectivity", label: "Connectivity", weight: 0.5, metrics: [
        met("integrations_healthy", "Healthy Integrations", "percent", "gauge", true, 0.6, "Share of connected sources delivering data on schedule.", { value: 100, kind: "absolute" }),
        met("data_freshness", "Data Freshness", "percent", "gauge", true, 0.4, "Share of data sources refreshed in the expected window.", { value: 95, kind: "absolute" }),
      ]},
    ],
  },
];

/**
 * Why an ARGUS number is blank. The Customer Journey reads ARION and SPARK, so a
 * blank there means one of them has no numbers for it yet. Nothing counts
 * events, automation runs or integration health month by month for the Portal
 * yet (argus.platform_events has no monthly reader), so that area says "Not
 * enough data yet" rather than drawing a made-up line (11 Nov 2026).
 */
export function unmeasuredForArgus(dashKey: string): { reason: string; kind: "connect" | "plan" | "data" } {
  if (dashKey === "automation_data") return { reason: "Not enough data yet: ARGUS does not count these month by month yet.", kind: "data" };
  return { reason: "Not enough data yet.", kind: "data" };
}

// ── Cross-platform dashboard, built from the other platforms' scores ──
export interface PlatformRollup {
  key: string;
  label: string;
  score: number | null;
  movementPct: number | null;
  /** the platform's own dashboards, shown as data points when you drill in */
  dashboards: DashboardScore[];
}

/**
 * Construct the Cross-Platform Performance dashboard directly (not via the
 * catalog): each platform is a section whose "data points" are that platform's
 * dashboards, so drilling in shows the product's own trend breakdown.
 */
export function crossPlatformDashboard(platforms: PlatformRollup[]): DashboardScore {
  const sections: SectionScore[] = platforms.map((pf): SectionScore => {
    const dataPoints: DataPointScore[] = pf.dashboards.map((d): DataPointScore => ({
      key: d.key, label: d.label, format: "score", visual: "stat",
      what: (d as any).question || "",
      series: [d.score ?? 0],
      current: d.score, priorMonth: d.priorScore,
      movementPct: d.movementPct, movementScore: 50,
      levelScore: d.score, levelKind: null,
      score: d.score ?? 0, weight: 1, higherIsBetter: true,
      unmeasured: d.score == null ? { reason: "Not connected", kind: "connect" } : undefined,
    }));
    return {
      key: pf.key, label: pf.label,
      score: pf.score, priorScore: null,
      movementPct: pf.movementPct,
      coverage: 100,
      dataPoints,
      weight: 1,
    };
  });
  const measured = sections.filter((s) => s.score != null);
  const score = measured.length ? clamp(Math.round(measured.reduce((s, x) => s + x.score!, 0) / measured.length)) : null;
  const movementPct = measured.filter((s) => s.movementPct != null).length
    ? measured.reduce((s, x) => s + (x.movementPct || 0), 0) / measured.filter((s) => s.movementPct != null).length
    : null;
  return {
    key: "cross_platform", label: "Cross-Platform Performance",
    score, priorScore: null, movementPct, coverage: 100, sections,
    ...( { question: "How is the business doing across every product?" } as any ),
  };
}

export function buildArgusDashboards(payload: MetricsPayload, platforms: PlatformRollup[]): DashboardScore[] {
  const own = buildDashboards(ARGUS_DASHBOARDS, payload, unmeasuredForArgus);
  return [crossPlatformDashboard(platforms), ...own];
}

// ── ARGUS's own numbers, from the products' real ones ──
//
// Until 11 Nov 2026 every ARGUS number (the journey, events, automation runs,
// integration health) came from demoArgusMetrics: a series seeded from the
// business id, drawn with no label (Brandon's walk, round 2 note (d); memory
// feedback_no_fabricated_catalog). ARGUS has no metrics endpoint, but the
// products it sits above do, and the Customer Journey is made of their numbers:
//
//   Total Impressions   ARION gsc_impressions + bing_impressions + gbp_impressions
//   Website Visits      ARION ga_sessions (the Sessions card on ARION Insights)
//   Leads Captured      SPARK leads_new
//   New Customers       SPARK customers_new
//   Visit to Lead Rate  leads / visits, where both have the month
//   Lead to Customer    customers / leads, where both have the month
//
// Attributed Revenue (revenue traced to a channel), Platform Events, Automation
// Runs, Healthy Integrations and Data Freshness have no reader yet, so they are
// left out of the payload and the page says "Not enough data yet".

export interface ArgusSources {
  arion?: MetricsPayload | null;
  spark?: MetricsPayload | null;
  oliver?: MetricsPayload | null;
}

const YM = /^(\d{4})-(\d{2})/;

function ymOf(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** `n` month labels ("2026-11") ending at `end`'s month, oldest first. */
export function monthsEnding(n: number, end: Date): string[] {
  const out: string[] = [];
  for (let k = n - 1; k >= 0; k--) out.push(ymOf(new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - k, 1))));
  return out;
}

/**
 * The month each point of a series belongs to. A payload that names its months
 * (ARION; point i is months[i], as platformHistory reads it) uses them; one that
 * does not (the SPARK and OLIVER hook keeps only the series) ends this month,
 * as LUMEN's window does (productMetrics monthLabelsBack).
 */
export function seriesMonths(p: MetricsPayload | null | undefined, len: number, now: Date): string[] {
  const names = Array.isArray(p?.months) ? p!.months.map((m) => String(m)) : [];
  if (names.length >= len && names.slice(0, len).every((m) => YM.test(m))) return names.slice(0, len).map((m) => m.slice(0, 7));
  return monthsEnding(len, now);
}

/** A series as month -> value, its months read as seriesMonths does. */
export function byMonth(p: MetricsPayload | null | undefined, series: Array<number | null> | undefined, now: Date): Map<string, number | null> {
  const out = new Map<string, number | null>();
  if (!Array.isArray(series)) return out;
  const months = seriesMonths(p, series.length, now);
  series.forEach((v, i) => out.set(months[i], v == null || !isFinite(Number(v)) ? null : Number(v)));
  return out;
}

const hasNumber = (s: Array<number | null> | undefined) => Array.isArray(s) && s.some((v) => v != null);

/**
 * ARGUS's monthly payload from the products' real payloads (see the table
 * above). Months are the latest 13 any input names; a metric with no input is
 * left out, so it reads "Not enough data yet". `source` is "prod": every number
 * is the business's own.
 */
export function argusMetricsFrom(src: ArgusSources, now: Date = new Date(), months = 13): MetricsPayload {
  const arion = src.arion || null, spark = src.spark || null;
  const read = (p: MetricsPayload | null, key: string) => (p && hasNumber(p.metrics?.[key]) ? byMonth(p, p.metrics[key], now) : null);
  const inputs = {
    gsc: read(arion, "gsc_impressions"), bing: read(arion, "bing_impressions"), gbp: read(arion, "gbp_impressions"),
    visits: read(arion, "ga_sessions"), leads: read(spark, "leads_new"), customers: read(spark, "customers_new"),
  };
  const seen = new Set<string>();
  for (const m of Object.values(inputs)) if (m) for (const k of m.keys()) seen.add(k);
  const axis = [...seen].sort().slice(-months);
  const metrics: Record<string, Array<number | null>> = {};
  const put = (key: string, s: Array<number | null>) => { if (s.some((v) => v != null)) metrics[key] = s; };
  const at = (m: Map<string, number | null> | null) => axis.map((ym) => (m ? m.get(ym) ?? null : null));

  const impr = [inputs.gsc, inputs.bing, inputs.gbp].filter(Boolean) as Array<Map<string, number | null>>;
  if (impr.length) {
    put("journey_impressions", axis.map((ym) => {
      const vals = impr.map((m) => m.get(ym)).filter((v): v is number => v != null);
      return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0)) : null;
    }));
  }
  const visits = at(inputs.visits), leads = at(inputs.leads), customers = at(inputs.customers);
  if (inputs.visits) put("journey_visits", visits);
  if (inputs.leads) put("journey_leads", leads);
  if (inputs.customers) put("journey_customers", customers);
  if (inputs.visits && inputs.leads) {
    put("journey_visit_to_lead", axis.map((_, i) => (visits[i] && leads[i] != null ? Number(((leads[i]! / visits[i]!) * 100).toFixed(2)) : null)));
  }
  if (inputs.leads && inputs.customers) {
    put("journey_lead_to_customer", axis.map((_, i) => (leads[i] && customers[i] != null ? Number(((customers[i]! / leads[i]!) * 100).toFixed(1)) : null)));
  }
  return { source: "prod", months: axis, metrics };
}

/** Does this payload hold any number at all? */
export function hasAnyNumber(p: MetricsPayload | null | undefined): boolean {
  return !!p && Object.values(p.metrics || {}).some(hasNumber);
}

/** A product with no payload, scored as nothing: every area "Not connected", never a seeded series. */
export const NO_METRICS: MetricsPayload = Object.freeze({ source: "prod", months: [], metrics: {} }) as MetricsPayload;

/** The seeded sample: only behind the dev-only flag, and labeled Sample on screen (insightsDemo.ts). */
export function demoArgusMetrics(seed: string): MetricsPayload {
  const specs: Record<string, SeriesSpec> = {
    journey_impressions:   { base: 9200, drift: 0.03, dir: 1, integer: true, noise: 0.1 },
    journey_visits:        { base: 2100, drift: 0.03, dir: 1, integer: true, noise: 0.1 },
    journey_leads:         { base: 62, drift: 0.03, dir: 1, integer: true, noise: 0.15 },
    journey_customers:     { base: 9, drift: 0.03, dir: 1, integer: true, noise: 0.2 },
    journey_revenue:       { base: 21000, drift: 0.03, dir: 1, noise: 0.1 },
    platform_events:       { base: 4800, drift: 0.03, dir: 1, integer: true, noise: 0.1 },
    automation_runs:       { base: 640, drift: 0.03, dir: 1, integer: true, noise: 0.12 },
    integrations_healthy:  { base: 94, drift: 0.003, noise: 0.02, max: 100 },
    data_freshness:        { base: 92, drift: 0.004, noise: 0.02, dir: 1, max: 100 },
  };
  return buildDemoPayload(`argus:${seed}`, specs, (M) => ({
    journey_visit_to_lead:     M.journey_leads.map((l, i) => Number(((l / Math.max(1, M.journey_visits[i])) * 100).toFixed(2))),
    journey_lead_to_customer:  M.journey_customers.map((c, i) => Number(((c / Math.max(1, M.journey_leads[i])) * 100).toFixed(1))),
  }));
}
