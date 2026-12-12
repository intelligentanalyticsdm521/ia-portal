// ProductInsightsPages — each product's IA Insights (redesign of 23 Oct 2026,
// SCOPE_INSIGHTS_DASHBOARD_REDESIGN_2026-10-23). Every product draws the
// Insights BI v2 pages (components/insights/InsightsBI, approved by Brandon
// 11 Nov 2026: one-screen dashboards, area detail, full tables): ARION, SPARK
// and OLIVER first; STELLA (in Raspberry, its statements' numbers) and ARGUS
// (business health across products) since round 2 of his walk, 11 Nov 2026
// ("STELLA insights are not the new design and neither is the ARGUS insights").
// Their data sources are unchanged. One component per product,
// because each fetches what that product's old Health / Trends / Intelligence /
// Reports pages fetched, once per visit (convention_data_fetching): moving
// between the home, an area and its tabs only changes the address.
//
// Replaced and deleted (replace means delete): ArionIAInsights{Health,Trends,
// Intelligence,Reports}Page, SparkIAInsights{...}Page, OliverIAInsights{...}Page,
// ArgusHealthPage, ArgusTrendsPage, ArgusIntelligencePage, ArgusIAInsightsPage
// and TrendDashboardView's drill-down. Their addresses still open: see
// analytics/insightsNav (INSIGHTS_KEYS, insightsRedirect).
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { useAppState } from "../../app/AppState";
import { useArionContext } from "../../arion/useArionContext";
import { useArionInsightsPayload } from "../../hooks/useArionInsightsPayload";
import { useProductInsightsPayload } from "../../hooks/useProductInsightsPayload";
import { useProductAccess } from "../../hooks/useProductAccess";
import { featureContext } from "../../components/navVisibility";
import { InsightsBIView, type ExtraReport } from "../../components/insights/InsightsBI";
import { parseBIAddress, withReportDataPoints, INSIGHTS_HISTORY_MONTHS, type BIAddress, type BIProduct } from "../../analytics/insightsBI";
import { InsightsEmpty, InsightsError, InsightsLoading } from "../../components/insights/InsightsStateView";
import { insightsDemoAllowed } from "../../components/insights/insightsDemo";
import { SPARK_INSIGHT_SOURCES } from "../../components/insights/sparkInsightSources";
import { SparkLeadPoolCard } from "../../components/spark/SparkLeadPoolCard";
import { GrowthScorecardCard } from "../../components/insights/GrowthScorecardCard";
import type { MetricsPayload } from "../../analytics/arionDashboards";
import type { ProductInsightsModel } from "../../analytics/insightsNav";
import { arionData, arionHasNumbers, argusData, oliverData, sparkData, stellaData } from "../../analytics/insightsData";
import { REPORT_ANSWERS } from "../../analytics/reportAnswers";
import { ReportActions as StellaReportActions } from "../stella/StellaReportActions";
import { AccountantPack } from "../stella/accounting/AccountantPack";
import { VISUAL_ANALYTICS_NAME, customReportRoute } from "../../lib/customReportsHome";
import { StellaPrintStyles } from "../stella/StatementExportBar";
import { STELLA_RASPBERRY, STELLA_PETAL } from "../stella/StellaShell";
import { currentMonth } from "../stella/stellaReportExports";
import { useSettledInput } from "../../hooks/useSettledInput";
import { isCompleteMonth } from "../../lib/settledInput";
import { readStellaPeriod, saveStellaPeriod, searchWithPeriod } from "../../lib/stellaPeriod";
import { useStellaScore } from "../../hooks/useStellaScore";
import { useStellaApi } from "../../hooks/useStellaApi";
import { IDA_MANAGERS_ENABLED } from "../../config/featureFlags";
import { trendReport, type TrendPayload } from "../../lib/profitPlan";
import type { DetailReport } from "../../analytics/detail";

/**
 * GET /profit-plan/trend as STELLA's report stella_profit_per_hour (Unit Economics > Profit per hour of work by
 * kind of job), read once per visit; null unless the business has IDA Ultra (and VITE_IDA_MANAGERS is on).
 */
function useProfitTrendReport(): DetailReport | null {
  const { get, ready } = useStellaApi();
  const [r, setR] = useState<DetailReport | null>(null);
  useEffect(() => {
    if (!IDA_MANAGERS_ENABLED || !ready) return;
    let gone = false;
    get<TrendPayload>("/profit-plan/trend")
      .then((t) => { if (!gone) setR(trendReport(t) as DetailReport | null); })
      .catch(() => { if (!gone) setR(null); });
    return () => { gone = true; };
  }, [get, ready]);
  return r;
}

/** The address as the BI pages read it (every product's Insights; the page parameters, siteId, month and basis, are kept). */
function useBIAddress(product: BIProduct): BIAddress {
  const { serviceKey } = useParams<{ serviceKey: string }>();
  const { search } = useLocation();
  return useMemo(
    () => parseBIAddress(serviceKey, search) || { product, view: "overview" as const, range: 3 as const, compare: "prev" as const },
    [serviceKey, search, product],
  );
}

function Page({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-[1500px] p-1">{children}</div>;
}

// ── ARION ───────────────────────────────────────────────────────────────────

export function ArionIAInsights() {
  const address = useBIAddress("arion");
  const { activeSiteId, arionApi } = useArionContext();
  const { activeTenantId } = useAppState();
  const [payload, setPayload] = useState<MetricsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  // D-ARION-INSIGHTS-TIMEOUT (20 Nov 2026): a fetch that failed (it timed out at 20 s for
  // Intelligent Analytics) said "No trend data for this site yet". A failure says so, with Try again.
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const sparkPayload = useProductInsightsPayload("spark").payload;
  const oliverPayload = useProductInsightsPayload("oliver").payload;

  useEffect(() => {
    if (!activeSiteId) return;
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    (arionApi as any).getInsightsMetrics?.(activeSiteId, INSIGHTS_HISTORY_MONTHS)
      .then((r: any) => { if (!cancelled) { setPayload(r); setLoading(false); } })
      .catch(() => { if (!cancelled) { setPayload(null); setFailed(true); setLoading(false); } });
    return () => { cancelled = true; };
  }, [activeSiteId, arionApi, attempt]);

  const data = useMemo(
    () => (arionHasNumbers(payload) ? arionData(payload, { seed: activeTenantId || "arion", sparkPayload, oliverPayload }) : null),
    [payload, activeTenantId, sparkPayload, oliverPayload],
  );

  if (loading && !payload) return <Page><InsightsLoading /></Page>;
  if (failed && !payload) {
    return (
      <Page>
        <h1 className="text-xl font-bold text-slate-900">ARION Insights</h1>
        <div className="mt-3"><InsightsError onRetry={() => setAttempt((n) => n + 1)} /></div>
      </Page>
    );
  }
  // No stored numbers for this site (nothing connected yet, or a new site before its first
  // monthly count): the same answer as an empty site always had, not an empty dashboard
  // reading "Not enough history" (D-ARION-INSIGHTS-EMPTY-DASHBOARD, 20 Nov 2026).
  if (!data) {
    return (
      <Page>
        <h1 className="text-xl font-bold text-slate-900">ARION Insights</h1>
        <div className="mt-3 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-slate-700">
          No trend data for this site yet. Connect Google Analytics 4 and Search Console in Settings, Connected Accounts.{" "}
          <Link to="/app/settings/integrations" className="font-semibold text-sky-700 underline">Open Settings</Link>
        </div>
      </Page>
    );
  }
  // ARION navigation (22 Oct 2026): SEO > Reports left the SEO menu; the SEO
  // report and its schedule open from Insights (its address still works). On
  // the BI v2 pages it is under More reports in every full-table list.
  // Social report (16 Nov 2026, Brandon: ARION has a Social category): the My Brand page that held the post and reach totals, reached before only from Social Content.
  const extras: ExtraReport[] = [
    { id: "seo_report", label: "Your SEO report, its schedule and past reports", href: "/app/services/arion_seo_reports" },
    { id: "social_report", label: "Social report: posts, reach and engagement across your networks", href: "/app/services/my_brand_social_report" },
  ];
  return <InsightsBIView data={data} address={address} answers={REPORT_ANSWERS.arion} extraReports={extras} />;
}

// ── SPARK ───────────────────────────────────────────────────────────────────

export function SparkIAInsights() {
  const address = useBIAddress("spark");
  const { activeTenantId } = useAppState();
  const state = useProductInsightsPayload("spark", { months: INSIGHTS_HISTORY_MONTHS });
  const arionPayload = useArionInsightsPayload();
  const oliverPayload = useProductInsightsPayload("oliver").payload;
  const demo = insightsDemoAllowed();
  const data = useMemo(
    () => sparkData(state.payload, { demo, seed: activeTenantId || "spark", arionPayload, oliverPayload }),
    [state.payload, demo, activeTenantId, arionPayload, oliverPayload],
  );

  if (!data) {
    return (
      <Page>
        <h1 className="mb-3 text-xl font-bold text-slate-900">SPARK Insights</h1>
        {state.status === "loading" && <InsightsLoading />}
        {state.status === "error" && <InsightsError />}
        {state.status === "empty" && (
          <InsightsEmpty
            title="No scores yet"
            lead="A score compares this month with the last one, so Insights stays blank until there is something to compare. These are what fill it:"
            sources={SPARK_INSIGHT_SOURCES}
          />
        )}
      </Page>
    );
  }
  // Merged into Insights (no menu row of their own): Contact Scoring and the
  // Activity Stream (from AI Tools, 23 Oct 2026), Alerts (an alert is a report,
  // 13 Oct 2026) and "Lead pool this month" (the monthly re-score's section,
  // the same payload as the monthly email). On the BI v2 pages they are under
  // More reports in every full-table list; the Lead pool draws in the table's place.
  const extras: ExtraReport[] = [
    { id: "lead_pool", label: "Lead pool this month", render: <SparkLeadPoolCard /> },
    { id: "contact_scoring", label: "Contact scoring: tiers and a contact lookup", href: "/app/services/spark_health_score" },
    { id: "score_distribution", label: "Score distribution by tier", href: "/app/services/spark_intelligence" },
    { id: "activity_stream", label: "Activity stream: every event", href: "/app/services/spark_activity_stream" },
    { id: "alerts", label: "Alerts: when something moves sharply", href: "/app/services/spark_anomaly_alerts" },
  ];
  // The Growth scorecard after the score band on the Overview (16 Nov 2026, PLAN_IDA_WORK 6.2): it draws only
  // when LUMEN's GROWTH_SCORECARD_ENABLED is on (off by default); this page's key gates it (spark_ia_insights_health).
  return <InsightsBIView data={data} address={address} answers={REPORT_ANSWERS.spark} extraReports={extras} sample={demo && !state.payload}
    overviewExtra={(compact) => <GrowthScorecardCard compact={compact} />} />;
}

// ── OLIVER ──────────────────────────────────────────────────────────────────

export function OliverIAInsights() {
  const address = useBIAddress("oliver");
  const { activeTenantId } = useAppState();
  const state = useProductInsightsPayload("oliver", { months: INSIGHTS_HISTORY_MONTHS });
  const arionPayload = useArionInsightsPayload();
  const sparkPayload = useProductInsightsPayload("spark").payload;
  const demo = insightsDemoAllowed();
  const data = useMemo(
    () => oliverData(state.payload, { demo, seed: activeTenantId || "oliver", arionPayload, sparkPayload }),
    [state.payload, demo, activeTenantId, arionPayload, sparkPayload],
  );
  // The seeded series used to draw while the request was in flight, then jump
  // to the real numbers; now the page waits for the answer first.
  if (state.status === "loading") return <Page><InsightsLoading /></Page>;
  // D-OLIVER-INSIGHTS-REVENUE-WRONG (20 Nov 2026): a failed or empty read drew the series seeded from the
  // business id ("Revenue Collected $51.4k" for a business that collected $175 a month). No real numbers
  // now says so, as SPARK: the error, or what fills the page. The sample is the dev-only flag's alone.
  if (!data) {
    return (
      <Page>
        <h1 className="mb-3 text-xl font-bold text-slate-900">OLIVER Insights</h1>
        {state.status === "error" && <InsightsError />}
        {state.status !== "error" && (
          <InsightsEmpty
            title="No numbers yet"
            lead="OLIVER Insights reads your own jobs, quotes and invoices, so it stays blank until there is a month of work to measure. These are what fill it:"
            sources={OLIVER_INSIGHT_SOURCES}
          />
        )}
      </Page>
    );
  }
  return <InsightsBIView data={data} address={address} answers={REPORT_ANSWERS.oliver} sample={demo && !state.payload} />;
}

/** What fills OLIVER Insights, with the page that does it (each a real service key). */
const OLIVER_INSIGHT_SOURCES = [
  { label: "Invoices", to: "/app/services/oliver_invoices", why: "Revenue invoiced and collected, receivables and days to pay." },
  { label: "Job Board", to: "/app/services/oliver_job_board", why: "Jobs scheduled, completed and on time." },
  { label: "Quotes", to: "/app/services/oliver_quotes", why: "Quotes sent and won." },
];

// ── STELLA ──────────────────────────────────────────────────────────────────

type Basis = "cash" | "accrual";

/** The month and the basis every STELLA report follows; kept in the address. */
function StellaPeriodControls({ month, basis, onChange }: { month: string; basis: Basis; onChange: (m: string, b: Basis) => void }) {
  // A typed year is not an answer until it is whole: "2025" must not ask for 0002, 0020 and 0202 first.
  const monthProps = useSettledInput(month, (m) => onChange(m, basis), (r) => isCompleteMonth(r, { maxMonth: currentMonth() }));
  return (
    <div data-tour="stella-report-period" className="stella-no-print flex w-full flex-shrink-0 flex-wrap items-center gap-2 border-l min-[520px]:w-auto border-slate-200 pl-2">
      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
        Month
        <input
          type="month" max={currentMonth()}
          {...monthProps}
          aria-label="Month the reports end on"
          style={{ padding: "3px 8px", fontSize: 12, border: `1px solid ${STELLA_PETAL}`, borderRadius: 6, color: "#0B1C24" }}
        />
      </label>
      <div role="group" aria-label="Basis" style={{ display: "inline-flex", border: `1px solid ${STELLA_PETAL}`, borderRadius: 8, overflow: "hidden" }}>
        {(["cash", "accrual"] as Basis[]).map((b) => (
          <button key={b} type="button" aria-pressed={b === basis} onClick={() => onChange(month, b)}
            style={{ padding: "4px 10px", fontSize: 12, fontWeight: b === basis ? 700 : 500, border: 0, cursor: "pointer", background: b === basis ? STELLA_RASPBERRY : "#fff", color: b === basis ? "#fff" : "#5A7A8A" }}>
            {b === "cash" ? "Cash basis" : "Accrual basis"}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * STELLA's More reports on Insights > Reports (16 Nov 2026, Brandon: "the reports that your accountant
 * would do like the QuickBooks reports should be folded into STELLA Insights"). What the 23 Oct
 * statements frame (StellaReportsPage, deleted) held beside the statements: the accountant pack (it
 * opens in the table's place), budget vs actual (the Budgets page) and the custom reports, which
 * live in FORGE now (Gate D, test/stella-insights-reports-parity.test.mjs).
 */
export const STELLA_EXTRA_REPORTS: ExtraReport[] = [
  { id: "accountant_pack", label: "Accountant pack: general ledger, trial balance and every transaction for a year", render: <AccountantPack /> },
  { id: "budget_vs_actual", label: "Budget vs actual: what you planned beside what happened", href: "/app/services/stella_budgets" },
  { id: "custom_reports", label: `Your own reports, dashboards and schedules: ${VISUAL_ANALYTICS_NAME} in FORGE`, href: customReportRoute("stella_report_library") },
];

export function StellaIAInsights() {
  const address = useBIAddress("stella");
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  // The month and basis picked here stay picked on the other Insights screens (Overview, Reports, Trends open without a query).
  const kept = readStellaPeriod(typeof sessionStorage === "undefined" ? null : sessionStorage, null);
  const month = address.keep?.month || kept?.month || currentMonth();
  const basis: Basis = (address.keep?.month ? address.keep?.basis : address.keep?.basis || kept?.basis) === "accrual" ? "accrual" : "cash";
  useEffect(() => {
    const store = typeof sessionStorage === "undefined" ? null : sessionStorage;
    if (address.keep?.month) { saveStellaPeriod(store, null, { month: address.keep.month, basis: address.keep.basis === "accrual" ? "accrual" : "cash" }); return; }
    const next = searchWithPeriod(search, readStellaPeriod(store, null));
    if (next) navigate(`${pathname}?${next}`, { replace: true });
  }, [address.keep?.month, address.keep?.basis, search, pathname, navigate]);
  const state = useProductInsightsPayload("stella", { month, basis });
  const period = state.status === "ready" ? state.payload.period : undefined;
  // Unit Economics' first section: the Profit Analyst's profit per hour of work by kind of job (Ultra only, 17 Nov 2026).
  const profitTrend = useProfitTrendReport();
  // The statements' monthly series are STELLA's numbers on the BI page (withReportDataPoints); nothing is scored.
  const data = useMemo(() => {
    const detail = profitTrend ? { ...(state.payload?.detail || {}), [profitTrend.id]: profitTrend } : state.payload?.detail;
    const d = stellaData(detail);
    return { ...d, model: withReportDataPoints(d.model) };
  }, [state.payload, profitTrend]);

  const setPeriod = (m: string, b: Basis) => {
    const q = new URLSearchParams(search);
    q.set("month", m);
    q.set("basis", b);
    navigate(`${pathname}?${q.toString()}`, { replace: true });
  };

  // The old statements page's ?open=accountant_pack (STELLA Dashboard > Finish setup, bookmarks) opens
  // the pack under More reports, keeping the month and the basis.
  if (new URLSearchParams(search).get("open") === "accountant_pack") {
    const q = new URLSearchParams(search);
    q.delete("open");
    q.set("report", "more:accountant_pack");
    return <Navigate to={`/app/services/stella_ledger_reports?${q.toString()}`} replace />;
  }

  return (
    <>
      <StellaPrintStyles />
      {state.status === "error" && (
        <div className="mx-auto mb-3 max-w-[1500px] rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          We could not read your books just now, so no report is shown rather than a wrong one. Try again in a moment.
        </div>
      )}
      {state.status === "loading" ? <Page><InsightsLoading /></Page> : (
        <InsightsBIView
          data={data} address={address} answers={REPORT_ANSWERS.stella} extraReports={STELLA_EXTRA_REPORTS}
          controls={<StellaPeriodControls month={month} basis={basis} onChange={setPeriod} />}
          reportActions={period ? (r) => <StellaReportActions report={r} period={period} /> : undefined}
        />
      )}
    </>
  );
}

// ── ARGUS ───────────────────────────────────────────────────────────────────

/** The product is decided off for this business (not merely unknown). */
function productOff(products: Record<string, any> | null | undefined, p: string): boolean {
  const node = products?.[p];
  return !!node && node.decided === true && node.owned === false;
}

export function ArgusIAInsights() {
  const address = useBIAddress("argus");
  const { activeTenantId } = useAppState();
  const { pathname } = useLocation();
  const { payload: access } = useProductAccess(pathname);
  const products = featureContext(access).products as Record<string, any> | null;
  const arionPayload = useArionInsightsPayload();
  const spark = useProductInsightsPayload("spark");
  const oliver = useProductInsightsPayload("oliver");
  const stella = useProductInsightsPayload("stella");
  const stellaScore = useStellaScore(!productOff(products, "stella"));
  const demo = insightsDemoAllowed();
  const seed = activeTenantId || "argus";
  // The seeded series only behind the dev-only flag, and only when no product has numbers (as SPARK's sample).
  const sample = demo && !arionPayload && !spark.payload && !oliver.payload;

  const data = useMemo(() => {
    const others: ProductInsightsModel[] = [];
    const a = arionData(arionPayload, { seed, sparkPayload: spark.payload, oliverPayload: oliver.payload });
    if (a && !productOff(products, "arion")) others.push(a.model);
    const s = sparkData(spark.payload, { demo, seed, arionPayload, oliverPayload: oliver.payload });
    if (s && !productOff(products, "spark")) others.push(s.model);
    // OLIVER's page draws its seeded series under a Sample label when it has no numbers; ARGUS shows OLIVER only with real ones.
    const o = (oliver.payload || sample) && !productOff(products, "oliver") ? oliverData(oliver.payload, { demo: sample, seed, arionPayload, sparkPayload: spark.payload }) : null;
    if (o) others.push(o.model);
    if (stella.payload?.detail && !productOff(products, "stella")) others.push(stellaData(stella.payload.detail).model);
    return argusData({ seed, arionPayload, sparkPayload: spark.payload, oliverPayload: oliver.payload, others, stellaScore: stellaScore.ready ? stellaScore : null, sample });
  }, [seed, arionPayload, spark.payload, oliver.payload, stella.payload, stellaScore.ready, stellaScore.score, stellaScore.prior, products, demo, sample]);

  if (spark.status === "loading" || oliver.status === "loading") return <Page><InsightsLoading /></Page>;
  if (!data.hasNumbers) {
    return (
      <Page>
        <h1 className="mb-3 text-xl font-bold text-slate-900">ARGUS Insights</h1>
        <InsightsEmpty
          title="Not enough data yet"
          lead="ARGUS reads across your other products, so it stays blank until one of them has a month of numbers. These are what fill it:"
          sources={ARGUS_INSIGHT_SOURCES}
        />
      </Page>
    );
  }
  // A dev arion-api can answer with its synthetic site series (source "demo"); say so rather than pass it off as the business's own.
  const sampleShown = sample || [arionPayload, spark.payload, oliver.payload].some((p) => p?.source === "demo");
  return <InsightsBIView data={data} address={address} answers={REPORT_ANSWERS.argus} sample={sampleShown} />;
}

/** What fills ARGUS Insights, with the page that does it (each a real service key). */
const ARGUS_INSIGHT_SOURCES = [
  { label: "ARION Insights", to: "/app/services/arion_ia_insights_health", why: "Search, your Google Business Profile and website visits, from the accounts connected to your site." },
  { label: "SPARK Insights", to: "/app/services/spark_ia_insights_health", why: "Leads and new customers, from your contacts and lead inbox." },
  { label: "OLIVER Insights", to: "/app/services/oliver_ia_insights_health", why: "Jobs, quotes and invoices, once a month of work is in." },
];
