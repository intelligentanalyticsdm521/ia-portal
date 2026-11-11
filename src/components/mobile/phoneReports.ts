/**
 * phoneReports.ts - what the phone tab bar's Reports opens (IDA apps scope,
 * SCOPE_IDA_APPS_DESKTOP_MOBILE_2026-11-10 and MOCKUP_IDA_MOBILE_APP_2026-11-10,
 * screen 2 "Reports", built 11 Nov 2026): "Look at reporting". Each product's
 * existing Insights Overview (summary cards and one chart per report); the
 * big tables stay on a computer. The groups are the mockup's segments:
 * All, Money, Customers, Online.
 *
 * Each row is a page that exists today (the same address its menu's
 * Insights > Overview row opens; SubNav.tsx): each product's Insights home
 * key (analytics/insightsNav.ts INSIGHTS_KEYS). For ARION, SPARK and OLIVER
 * that is the Insights BI v2 Overview (approved 11 Nov 2026), which kept the
 * same keys; test/ida-apps.test.mjs holds the two together. Products the
 * business cannot open are left out by the sheet. Pure (no React) so node
 * --test reads it.
 */
export type ReportProduct = "argus" | "oliver" | "stella" | "spark" | "arion";
export type ReportGroup = "All" | "Money" | "Customers" | "Online";

export interface PhoneReport {
  key: string;
  product: ReportProduct;
  group: ReportGroup;
  label: string;
  hint: string;
  route: string;
}

export const PHONE_REPORTS: readonly PhoneReport[] = [
  { key: "business_pulse", product: "argus", group: "All", label: "Your whole business", hint: "Every product in one view", route: "/app/services/argus_health" },
  { key: "oliver_insights", product: "oliver", group: "Money", label: "Jobs and invoices", hint: "Revenue, cash, quotes won", route: "/app/services/oliver_ia_insights_health" },
  { key: "stella_insights", product: "stella", group: "Money", label: "Your books", hint: "Money in and out, profit", route: "/app/services/stella_ia_insights_trends" },
  { key: "spark_insights", product: "spark", group: "Customers", label: "Customers and marketing", hint: "Leads, contacts, campaigns", route: "/app/services/spark_ia_insights_health" },
  { key: "arion_insights", product: "arion", group: "Online", label: "Website and online", hint: "Visitors, search, reviews", route: "/app/services/arion_ia_insights_health" },
];

export const REPORT_GROUPS: readonly ReportGroup[] = ["All", "Money", "Customers", "Online"];

/** The rows a business can open, in the mockup's group order. */
export function phoneReportsFor(allowed?: (p: ReportProduct) => boolean): PhoneReport[] {
  return PHONE_REPORTS.filter((r) => (allowed ? allowed(r.product) : true));
}

/** True when the page on screen is one of the Reports rows (the tab lights up). */
export function isReportRoute(pathname: string): boolean {
  return PHONE_REPORTS.some((r) => pathname === r.route)
    || /^\/app\/services\/(?:argus_(?:health|trends|cross_platform|ia_insights)|(?:oliver|spark|arion)_ia_insights_\w+|stella_ia_insights_\w+|stella_ledger_reports)$/.test(pathname);
}
