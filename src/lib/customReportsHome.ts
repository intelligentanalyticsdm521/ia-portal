// customReportsHome.ts - STELLA's custom reports live in FORGE as IDA Visual Analytics & Custom Reports.
//
// Brandon, 12 Nov 2026 (SCOPE_FORGE_DATA_ENGINEERING_REPORTING_2026-11-11, answer A10-2): "one home
// in FORGE Data; STELLA keeps its canned reports and links to FORGE". Brandon, 16 Nov 2026: "Custom
// Reporting is also still there that should be removed and then the reports that your accountant
// would do like the QuickBooks reports should be folded into STELLA Insights and the rest goes into
// IDA Visual Analytics & Custom Reports or whatever we're naming that software"
// (D-STELLA-CUSTOM-REPORTS-NOT-MOVED, D-STELLA-INSIGHTS-TRENDS-REPORTS). Record of what was built:
// walks/MOCKUP_CUSTOM_REPORTS_TO_FORGE_2026-11-16.html.
//
// WHAT MOVED: the five Custom Reporting screens (Report Library, Report Builder, Dashboards,
// Scheduled Reports, Exports), the SAME screens over the SAME data (oliver-api /reporting/*, the
// stella.saved_report tables), to FORGE's menu at /app/services/forge/reports/<page>. Their catalog
// keys are unchanged (stella_report_*); platform-api migration 181 moves the rows to FORGE (product
// forge, coming soon). The old STELLA addresses land on the FORGE pages, keeping the query.
// WHAT STAYS IN STELLA: the accounting reports, on Insights > Reports (the BI full table): profit
// and loss, balance sheet, cash flow, trial balance, general ledger, what you're owed and owe, sales
// tax, 1099, budget vs actual and the accountant pack.
//
// WHO CAN USE THEM while the FORGE line is coming soon: oliver-api decides (lib/customReportsAccess.js,
// GET /reporting/access): a business that has saved a report, dashboard or schedule keeps using them
// (grandfathered; production 16 Nov 2026: none), and the platform owner's own business can open them
// to walk and demo. Everyone else sees the coming-soon card.
//
// PURE (no React, no import.meta.env): test/custom-reports-home.test.mjs runs the real rules.

/** THE ONE PLACE the line's name is written (Brandon, 16 Nov 2026: "or whatever we're naming that software"). */
export const VISUAL_ANALYTICS_NAME = "IDA Visual Analytics & Custom Reports";

/** One moved screen: its catalog key (unchanged), its menu label, its FORGE address part and its component. */
export interface CustomReportPage {
  /** The catalog key that gates it (platform-api core.features), unchanged by the move. */
  key: string;
  /** The FORGE address's last part: /app/services/forge/reports/<page>. */
  page: string;
  /** The menu label, the same as it was in STELLA. */
  label: string;
  /** The export the page module gives (pages/stella/reporting/*), the same component as before. */
  component: string;
}

export const CUSTOM_REPORT_PAGES: ReadonlyArray<CustomReportPage> = Object.freeze([
  { key: "stella_report_library", page: "library", label: "Report Library", component: "StellaReportLibraryPage" },
  { key: "stella_report_builder", page: "builder", label: "Report Builder", component: "StellaReportBuilderPage" },
  { key: "stella_report_dashboards", page: "dashboards", label: "Dashboards", component: "StellaDashboardsPage" },
  { key: "stella_report_scheduled", page: "scheduled", label: "Scheduled Reports", component: "StellaScheduledReportsPage" },
  { key: "stella_report_exports", page: "exports", label: "Exports", component: "StellaExportsPage" },
]);

/** The FORGE home's address prefix (App.tsx route services/forge/reports/:page). */
export const FORGE_REPORTS_BASE = "/app/services/forge/reports";
/** The FORGE menu group's section id (SubNav.tsx FORGE_NAV). */
export const FORGE_REPORTS_SECTION = "forge_reports";
/** The product the moved screens belong to now. */
export const CUSTOM_REPORTS_PRODUCT = "forge";

const BY_KEY: Readonly<Record<string, CustomReportPage>> = Object.freeze(
  Object.fromEntries(CUSTOM_REPORT_PAGES.map((p) => [p.key, p])),
);
const BY_PAGE: Readonly<Record<string, CustomReportPage>> = Object.freeze(
  Object.fromEntries(CUSTOM_REPORT_PAGES.map((p) => [p.page, p])),
);

export function pageForKey(key: string | null | undefined): CustomReportPage | null {
  return key ? BY_KEY[key] ?? null : null;
}
export function pageForSlug(page: string | null | undefined): CustomReportPage | null {
  return page ? BY_PAGE[page] ?? null : null;
}

export function forgeRoute(page: string): string {
  return `${FORGE_REPORTS_BASE}/${page}`;
}

/** The address every link uses for a moved screen (its FORGE address), or the key's own address. */
export function customReportRoute(key: string): string {
  const p = pageForKey(key);
  return p ? forgeRoute(p.page) : `/app/services/${key}`;
}

/** ServiceRouter: where an old STELLA address lands (keeping its query), or null for any other key. */
export function movedCustomReportTarget(serviceKey: string | null | undefined, search: string | null | undefined): string | null {
  const p = pageForKey(serviceKey);
  return p ? `${forgeRoute(p.page)}${search || ""}` : null;
}

/** The FORGE route (services/forge/reports/:page): the page to render, or the library for an unknown page. */
export function forgeReportsResolve(page: string | null | undefined): { action: "render"; page: CustomReportPage } | { action: "redirect"; to: string } {
  const p = pageForSlug(page);
  return p ? { action: "render", page: p } : { action: "redirect", to: forgeRoute("library") };
}

/** The section a FORGE reports address opens in the menu (SubNav getDefaultSection), or null. */
export function forgeReportsSection(path: string): string | null {
  return path === FORGE_REPORTS_BASE || path.startsWith(`${FORGE_REPORTS_BASE}/`) ? FORGE_REPORTS_SECTION : null;
}

/** oliver-api GET /reporting/access's answer, as the FORGE route reads it. */
export interface CustomReportsAccess {
  open: boolean;
  /** live | grandfathered | platform_owner | coming_soon | not_in_plan */
  reason: string;
  message?: string;
}

/** What the FORGE route shows for an access answer: the page, the coming-soon card, or a wait. */
export function accessView(access: CustomReportsAccess | null | undefined, failed: boolean): "page" | "coming_soon" | "loading" {
  if (failed) return "page"; // the API still judges every call; an unreadable answer never blanks a working page
  if (!access) return "loading";
  return access.open ? "page" : "coming_soon";
}

/** Help and tutorial words: the menu path to a moved screen. */
export function customReportsPath(label: string): string[] {
  return ["Custom Software", VISUAL_ANALYTICS_NAME, label];
}
export function customReportsPathText(label: string): string {
  return customReportsPath(label).join(" → ");
}
