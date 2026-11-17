// reportCategories.ts - the category every report on a product's Insights > Reports page belongs to
// (Brandon, 16 Nov 2026: "a category for each of the insights reports. Like STELLA would be like Tax
// Reports. ARION would have like SEO" and "add a dynamic filter option where you can select one or
// more places").
//
// One home per report. The category is decided here, in the Portal, from what a report already
// carries (its section "dashboardKey.sectionKey", plus a few id exceptions), so a report the server
// starts sending later still lands in the right place instead of dropping out of the filter. A report
// whose section is unknown lists under OTHER_CATEGORY: it is never hidden. test/insights-report-
// categories.test.mjs fails if any report this app knows about has no category of its own.
//
// Pure: no React, so the test runner imports it directly.
import type { InsightsProduct } from "./insightsNav";

export const OTHER_CATEGORY = "Other";

/** The category chips of each product, in the order they show (the headline topic first). */
export const REPORT_CATEGORIES: Readonly<Record<InsightsProduct, readonly string[]>> = Object.freeze({
  // "Job profit" (17 Nov 2026): Unit Economics, the Profit Analyst's profit per hour of work by kind of job (IDA Ultra).
  stella: ["Financial statements", "Money owed", "Tax reports", "Accountant & ledger", "Job profit", "Budgets", "Payroll", "Your own reports"],
  arion: ["SEO", "Website", "Content", "Site health", "Google Business & reviews", "Social"],
  spark: ["Contacts", "Leads", "Campaigns", "Deliverability", "Automations", "Customers", "Activity & records"],
  oliver: ["Money", "Jobs", "Quotes", "Team", "Customers"],
  argus: ["Customer journey", "Platform health"],
});

/** "dashboardKey" or "dashboardKey.sectionKey" -> category. A section key wins over its dashboard key. */
const BY_SECTION: Readonly<Record<InsightsProduct, Readonly<Record<string, string>>>> = Object.freeze({
  stella: {
    profitability: "Financial statements",
    cash_flow: "Financial statements",
    revenue_quality: "Money owed",
    "books.tax": "Tax reports",
    "books.ledger": "Accountant & ledger",
    books: "Accountant & ledger",
    unit_economics: "Job profit",
  },
  arion: {
    search_visibility: "SEO",
    visibility_trajectory: "SEO",
    audience_conversion: "Website",
    conversion_forecast: "Website",
    content: "Content",
    content_site_risk: "Content",
    "content_site_risk.technical_anomalies": "Site health",
    technical: "Site health",
    local_presence: "Google Business & reviews",
    local_momentum: "Google Business & reviews",
    social_presence: "Social",
  },
  spark: {
    contact_health: "Contacts",
    list_growth: "Contacts",
    lead_pipeline: "Leads",
    pipeline_value: "Leads",
    campaign_performance: "Campaigns",
    campaign_roi: "Campaigns",
    "campaign_roi.deliverability_anomalies": "Deliverability",
    deliverability: "Deliverability",
    automation_retention: "Automations",
    "automation_retention.retention": "Customers",
    churn_prediction: "Customers",
  },
  oliver: {
    revenue_cash: "Money",
    cash_pressure: "Money",
    jobs_operations: "Jobs",
    demand_forecast: "Jobs",
    sales_pipeline: "Quotes",
    pipeline_revenue: "Quotes",
    crew_capacity: "Team",
    crew_utilisation: "Team",
    customer_retention: "Customers",
    churn_retention: "Customers",
  },
  argus: {
    customer_journey: "Customer journey",
    revenue_journey: "Customer journey",
    automation_data: "Platform health",
    platform_health: "Platform health",
  },
});

/** Report ids that file somewhere other than their section says. */
const BY_ID: Readonly<Record<InsightsProduct, Readonly<Record<string, string>>>> = Object.freeze({
  stella: {},
  arion: {},
  spark: { spark_automations_opp: "Automations" },
  oliver: {},
  argus: {},
});

/** The "More reports" pages (ExtraReport ids) on each product's Reports page. */
const EXTRAS: Readonly<Record<InsightsProduct, Readonly<Record<string, string>>>> = Object.freeze({
  stella: { accountant_pack: "Accountant & ledger", budget_vs_actual: "Budgets", custom_reports: "Your own reports" },
  arion: { seo_report: "SEO", social_report: "Social" },
  spark: { lead_pool: "Leads", contact_scoring: "Contacts", score_distribution: "Contacts", activity_stream: "Activity & records", alerts: "Activity & records" },
  oliver: {},
  argus: {},
});

/** The category of one report ({ id, section } is every DetailReport carries). */
export function categoryOf(product: InsightsProduct, report: { id: string; section?: string }): string {
  const byId = BY_ID[product][report.id];
  if (byId) return byId;
  const section = String(report.section || "");
  const map = BY_SECTION[product];
  return map[section] || map[section.split(".")[0]] || OTHER_CATEGORY;
}

/** The category of one More-reports page. */
export function extraCategoryOf(product: InsightsProduct, extraId: string): string {
  return EXTRAS[product][extraId] || OTHER_CATEGORY;
}

/** Every More-reports id this module knows, per product (the test walks these). */
export function knownExtraIds(product: InsightsProduct): string[] {
  return Object.keys(EXTRAS[product]);
}

export interface CategoryChip { name: string; count: number }

/**
 * The chips to draw: the product's categories in order, with how many of `categories` (one per list
 * row) fall in each. A category with no rows is left out; a row in an unlisted category (Other) gets
 * a chip at the end, so a row can always be reached from the filter.
 */
export function categoryChips(product: InsightsProduct, categories: readonly string[]): CategoryChip[] {
  const counts = new Map<string, number>();
  for (const c of categories) counts.set(c, (counts.get(c) || 0) + 1);
  const out: CategoryChip[] = [];
  for (const name of REPORT_CATEGORIES[product]) if (counts.get(name)) out.push({ name, count: counts.get(name)! });
  for (const [name, count] of counts) if (!REPORT_CATEGORIES[product].includes(name)) out.push({ name, count });
  return out;
}

/** Selected categories narrow the list to their UNION; nothing selected is All. */
export function passesCategories(category: string, selected: ReadonlySet<string> | readonly string[]): boolean {
  const set = selected instanceof Set ? selected : new Set(selected as readonly string[]);
  return set.size === 0 || set.has(category);
}

/** Toggle one chip: a new set, never the old one mutated. */
export function toggleCategory(selected: ReadonlySet<string>, name: string): Set<string> {
  const next = new Set(selected);
  if (next.has(name)) next.delete(name); else next.add(name);
  return next;
}

// ── remembered per viewer (cheap: one localStorage key per product; every access guarded) ──

const storeKey = (product: InsightsProduct) => `ida.reportCategories.${product}`;

export function loadSelectedCategories(product: InsightsProduct): Set<string> {
  try {
    const raw = typeof localStorage === "undefined" ? null : localStorage.getItem(storeKey(product));
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr.filter((x: unknown): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

export function saveSelectedCategories(product: InsightsProduct, selected: ReadonlySet<string>): void {
  try {
    if (typeof localStorage === "undefined") return;
    if (selected.size) localStorage.setItem(storeKey(product), JSON.stringify([...selected]));
    else localStorage.removeItem(storeKey(product));
  } catch {
    /* private window or blocked storage: the filter still works for this visit */
  }
}
