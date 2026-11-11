// argusDetail.ts — ARGUS cross-platform dimensioned detail reports.
//
// The line items under the cross-platform journey: which channel produced the
// impressions, which source produced the leads and the revenue, which product
// fired the events. argusDetailFrom builds the ones the products' real numbers
// can fill; demoArgusDetail (seeded) is only the dev-only labeled sample.

import { genSeries } from "./demoSeries";
import type { DetailPayload, DetailReport, DetailItem } from "./detail";
import type { MetricsPayload } from "./arionDashboards";
import { byMonth, type ArgusSources } from "./argusDashboards";

const mom = (s: number[]) => {
  const c = s[s.length - 1], p = s[s.length - 2];
  return p ? ((c - p) / Math.abs(p)) * 100 : null;
};

/**
 * ARGUS's reports from the products' real numbers (11 Nov 2026; before this
 * every one was demoArgusDetail, seeded and unlabeled):
 *
 *   Impressions by Channel   ARION's Google Search, Google Business Profile and
 *                            Bing series, on ARGUS's months
 *   Leads by Source          SPARK's own Leads by Source (spark_lead_sources)
 *
 * Attributed Revenue by Source and Platform Events by Product have no reader
 * yet, so they are not drawn.
 */
export function argusDetailFrom(src: ArgusSources, axis: string[], now: Date = new Date()): DetailPayload {
  const reports: DetailPayload = {};
  if (!axis.length) return reports;
  const onAxis = (p: MetricsPayload | null | undefined, series: Array<number | null> | undefined) => {
    const m = byMonth(p, series, now);
    return axis.map((ym) => m.get(ym) ?? null);
  };
  const finish = (items: DetailItem[]) =>
    items.filter((it) => it.series.some((v) => v != null)).map((it) => ({ ...it, momPct: it.series.length >= 2 ? mom(it.series as number[]) : null }));

  const arion = src.arion || null;
  if (arion?.metrics) {
    const channels: Array<[string, string]> = [["gsc_impressions", "Google Search (website)"], ["gbp_impressions", "Google Business Profile"], ["bing_impressions", "Bing"]];
    const items = finish(channels.map(([k, name]) => ({ name, series: onAxis(arion, arion.metrics[k]).map((v) => (v == null ? null : Math.round(v))) })));
    if (items.length) {
      reports.argus_impressions_by_channel = {
        id: "argus_impressions_by_channel", section: "customer_journey.top_funnel", label: "Impressions by Channel",
        itemLabel: "Channel", primaryLabel: "Impressions", format: "number", higherIsBetter: true, items,
      };
    }
  }
  const leads = src.spark?.detail?.spark_lead_sources;
  if (leads?.items?.length) {
    const items = finish(leads.items.map((it) => ({ ...it, series: onAxis(src.spark, it.series) })));
    if (items.length) {
      reports.argus_leads_by_source = {
        id: "argus_leads_by_source", section: "customer_journey.mid_funnel", label: "Leads by Source",
        itemLabel: leads.itemLabel || "Source", primaryLabel: leads.primaryLabel || "Leads", format: leads.format || "count",
        higherIsBetter: true, columns: leads.columns, items,
      };
    }
  }
  return reports;
}

/** The seeded sample: only behind the dev-only flag, and labeled Sample on screen (insightsDemo.ts). */
export function demoArgusDetail(seed: string): DetailPayload {
  const reports: DetailPayload = {};
  const add = (id: string, meta: Omit<DetailReport, "id" | "items">, items: DetailItem[]) => {
    for (const it of items) if (it.series?.length >= 2) it.momPct = mom(it.series as number[]);
    reports[id] = { id, ...meta, items };
  };
  const S = (salt: string, base: number, spec: Record<string, unknown> = {}) =>
    genSeries(`${seed}:argusd:${salt}`, { base, ...spec } as any);

  add("argus_impressions_by_channel", {
    section: "customer_journey.top_funnel", label: "Impressions by Channel",
    itemLabel: "Channel", primaryLabel: "Impressions", format: "number", higherIsBetter: true,
  }, [
    { name: "Google Search (website)", series: S("i0", 3400, { drift: 0.03, dir: 1, integer: true, noise: 0.08 }) },
    { name: "Google Business Profile", series: S("i1", 5200, { drift: 0.025, dir: 1, integer: true, noise: 0.08 }) },
    { name: "Social", series: S("i2", 900, { drift: 0.01, dir: -1, integer: true, noise: 0.2 }) },
    { name: "Bing", series: S("i3", 420, { drift: 0.02, integer: true, noise: 0.15 }) },
  ]);

  add("argus_leads_by_source", {
    section: "customer_journey.mid_funnel", label: "Leads by Source",
    itemLabel: "Source", primaryLabel: "Leads", format: "count", higherIsBetter: true,
    columns: [{ key: "toCustomer", label: "→ Customer %", format: "percent" }],
  }, [
    { name: "Organic Search", series: S("l0", 24, { drift: 0.03, dir: 1, integer: true, noise: 0.15 }), extra: { toCustomer: 15 } },
    { name: "Google Business Profile", series: S("l1", 18, { drift: 0.03, dir: 1, integer: true, noise: 0.15 }), extra: { toCustomer: 19 } },
    { name: "Referral", series: S("l2", 9, { drift: 0.02, integer: true, noise: 0.2 }), extra: { toCustomer: 24 } },
    { name: "Paid", series: S("l3", 8, { drift: 0.005, dir: -1, integer: true, noise: 0.25 }), extra: { toCustomer: 8 } },
    { name: "Social", series: S("l4", 4, { drift: 0.01, integer: true, noise: 0.3 }), extra: { toCustomer: 5 } },
  ]);

  add("argus_revenue_by_source", {
    section: "customer_journey.bottom_funnel", label: "Attributed Revenue by Source",
    itemLabel: "Source", primaryLabel: "Revenue", format: "currency", higherIsBetter: true,
  }, [
    { name: "Organic Search", series: S("r0", 8200, { drift: 0.03, dir: 1, integer: true, noise: 0.12 }) },
    { name: "Google Business Profile", series: S("r1", 6400, { drift: 0.03, dir: 1, integer: true, noise: 0.12 }) },
    { name: "Referral", series: S("r2", 3800, { drift: 0.02, integer: true, noise: 0.15 }) },
    { name: "Paid", series: S("r3", 1900, { drift: 0.005, dir: -1, integer: true, noise: 0.2 }) },
    { name: "Repeat / direct", series: S("r4", 5100, { drift: 0.02, dir: 1, integer: true, noise: 0.1 }) },
  ]);

  add("argus_events_by_product", {
    section: "automation_data.events", label: "Platform Events by Product",
    itemLabel: "Product", primaryLabel: "Events", format: "number", higherIsBetter: true,
  }, [
    { name: "SPARK (contacts, campaigns)", series: S("e0", 2100, { drift: 0.03, dir: 1, integer: true, noise: 0.1 }) },
    { name: "OLIVER (jobs, invoices)", series: S("e1", 1700, { drift: 0.03, dir: 1, integer: true, noise: 0.1 }) },
    { name: "ARION (forms, site)", series: S("e2", 980, { drift: 0.02, integer: true, noise: 0.12 }) },
  ]);

  // "Integration Health" is not built here any more (scope section 6, item 13):
  // it listed six integrations as "Healthy" with made-up sync times and record
  // counts, on a page every business sees. Real connection state lives on each
  // product's own settings and status pages; a report that reads it can be
  // added back here when there is one.

  return reports;
}
