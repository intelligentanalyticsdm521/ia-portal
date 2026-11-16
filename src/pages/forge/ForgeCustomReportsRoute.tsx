// ForgeCustomReportsRoute - FORGE > IDA Visual Analytics & Custom Reports: /app/services/forge/reports/<page>.
//
// Brandon, 16 Nov 2026: STELLA's custom reporting "goes into IDA Visual Analytics & Custom Reports or
// whatever we're naming that software" (A10-2, 12 Nov 2026: "one home in FORGE Data"). The SAME five
// screens STELLA had (pages/stella/reporting/*), over the SAME data; rules in lib/customReportsHome.ts.
//
// The gate is FORGE's catalog now (platform-api 181: the stella_report_* rows are FORGE's, coming
// soon): the plan wall reads the page's own key, and oliver-api answers who may open the line while
// it is coming soon (GET /reporting/access: a business that has saved reports, dashboards or
// schedules keeps them; the platform owner's own business may open them). Everyone else sees the
// coming-soon card. oliver-api judges every /reporting call the same way, so the card is never the
// only guard.
import { lazy, Suspense, useEffect, useState, type ComponentType } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { PlanWall } from "../../components/PlanWall";
import { PageErrorBoundary } from "../../components/PageErrorBoundary";
import { useStellaApi } from "../../hooks/useStellaApi";
import { productColor } from "../../config/productTheme";
import { VISUAL_ANALYTICS_NAME, accessView, forgeReportsResolve, type CustomReportsAccess } from "../../lib/customReportsHome";

function named<T extends Record<string, unknown>>(loader: () => Promise<T>, name: keyof T) {
  return lazy(() => loader().then((m) => ({ default: m[name] as ComponentType })));
}

/** Each moved screen's component, by its export name (CUSTOM_REPORT_PAGES[].component). */
const PAGES: Record<string, ComponentType> = {
  StellaReportLibraryPage: named(() => import("../stella/reporting/ReportLibraryPage"), "StellaReportLibraryPage"),
  StellaReportBuilderPage: named(() => import("../stella/reporting/ReportBuilderPage"), "StellaReportBuilderPage"),
  StellaDashboardsPage: named(() => import("../stella/reporting/DashboardsPage"), "StellaDashboardsPage"),
  StellaScheduledReportsPage: named(() => import("../stella/reporting/ScheduledReportsPage"), "StellaScheduledReportsPage"),
  StellaExportsPage: named(() => import("../stella/reporting/ExportsPage"), "StellaExportsPage"),
};

function Loading() {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 60, color: "#5A7A8A", fontSize: 13 }}>
      Loading…
    </div>
  );
}

/** The card a business sees while the line is coming soon and it has nothing saved. */
function ComingSoonCard({ label }: { label: string }) {
  const green = productColor("forge");
  return (
    <div data-tour="visual-analytics-coming-soon" style={{ maxWidth: 720, margin: "24px auto", background: "#fff", border: "1px solid #D1FADF", borderRadius: 12, padding: "22px 24px" }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: green, letterSpacing: 0.4 }}>FORGE · {VISUAL_ANALYTICS_NAME}</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: "#0B1C24", marginTop: 4 }}>{label}: coming soon</div>
      <p style={{ fontSize: 13, color: "#334155", lineHeight: 1.6, marginTop: 10 }}>
        Build your own reports and dashboards from your books, send them on a schedule and export them. This is
        coming soon as {VISUAL_ANALYTICS_NAME}, part of FORGE.
      </p>
      <p style={{ fontSize: 13, color: "#334155", lineHeight: 1.6, marginTop: 8 }}>
        Your accounting reports (profit and loss, balance sheet, cash flow, trial balance, general ledger, what
        you're owed and owe, sales tax, 1099 and the accountant pack) are in STELLA, under Insights, Reports.
      </p>
      <Link to="/app/services/stella_ledger_reports" style={{ display: "inline-block", marginTop: 12, fontSize: 13, fontWeight: 600, color: green }}>
        Open STELLA Insights, Reports
      </Link>
    </div>
  );
}

export function ForgeCustomReportsRoute() {
  const { page } = useParams<{ page: string }>();
  const api = useStellaApi();
  const [access, setAccess] = useState<CustomReportsAccess | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!api.ready) return;
    let cancelled = false;
    api.get<CustomReportsAccess>("/reporting/access")
      .then((r) => { if (!cancelled) setAccess(r); })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [api]);

  const verdict = forgeReportsResolve(page);
  if (verdict.action === "redirect") return <Navigate to={verdict.to} replace />;
  const Page = PAGES[verdict.page.component];
  const view = accessView(access, failed);
  return (
    <PlanWall serviceKey={verdict.page.key}>
      <PageErrorBoundary scope={`forge/reports/${verdict.page.page}`}>
        {view === "loading" ? <Loading /> : view === "coming_soon" || !Page ? <ComingSoonCard label={verdict.page.label} /> : (
          <Suspense fallback={<Loading />}><Page /></Suspense>
        )}
      </PageErrorBoundary>
    </PlanWall>
  );
}
