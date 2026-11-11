// ProductInsightsPages — each product's IA Insights (redesign of 23 Oct 2026,
// SCOPE_INSIGHTS_DASHBOARD_REDESIGN_2026-10-23). One component per product,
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
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useAppState } from "../../app/AppState";
import { useArionContext } from "../../arion/useArionContext";
import { useArionInsightsPayload } from "../../hooks/useArionInsightsPayload";
import { useProductInsightsPayload } from "../../hooks/useProductInsightsPayload";
import { useProductAccess } from "../../hooks/useProductAccess";
import { featureContext } from "../../components/navVisibility";
import { InsightsView } from "../../components/insights/InsightsPage";
import { InsightsEmpty, InsightsError, InsightsLoading, SampleDataBadge } from "../../components/insights/InsightsStateView";
import { insightsDemoAllowed } from "../../components/insights/insightsDemo";
import { SPARK_INSIGHT_SOURCES } from "../../components/insights/sparkInsightSources";
import { SparkLeadPoolCard } from "../../components/spark/SparkLeadPoolCard";
import type { MetricsPayload } from "../../analytics/arionDashboards";
import { parseInsightsAddress, type InsightsAddress, type InsightsProduct, type ProductInsightsModel } from "../../analytics/insightsNav";
import { arionData, argusData, oliverData, sparkData, stellaData } from "../../analytics/insightsData";
import { REPORT_ANSWERS } from "../../analytics/reportAnswers";
import { ReportActions as StellaReportActions } from "../stella/StellaReportsPage";
import { StellaPrintStyles } from "../stella/StatementExportBar";
import { STELLA_INDIGO, STELLA_LAVENDER } from "../stella/StellaShell";
import { currentMonth } from "../stella/stellaReportExports";

/** The address this page is open at. */
function useInsightsAddress(product: InsightsProduct): InsightsAddress {
  const { serviceKey } = useParams<{ serviceKey: string }>();
  const { search } = useLocation();
  return useMemo(
    () => parseInsightsAddress(serviceKey, search) || { product, view: "home" },
    [serviceKey, search, product],
  );
}

const linkCls = "rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50";

function Page({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-[1500px] p-1">{children}</div>;
}

// ── ARION ───────────────────────────────────────────────────────────────────

export function ArionIAInsights() {
  const address = useInsightsAddress("arion");
  const { activeSiteId, arionApi } = useArionContext();
  const { activeTenantId } = useAppState();
  const [payload, setPayload] = useState<MetricsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const sparkPayload = useProductInsightsPayload("spark").payload;
  const oliverPayload = useProductInsightsPayload("oliver").payload;

  useEffect(() => {
    if (!activeSiteId) return;
    let cancelled = false;
    setLoading(true);
    (arionApi as any).getInsightsMetrics?.(activeSiteId, 13)
      .then((r: any) => { if (!cancelled) { setPayload(r); setLoading(false); } })
      .catch(() => { if (!cancelled) { setPayload(null); setLoading(false); } });
    return () => { cancelled = true; };
  }, [activeSiteId, arionApi]);

  const data = useMemo(
    () => arionData(payload, { seed: activeTenantId || "arion", sparkPayload, oliverPayload }),
    [payload, activeTenantId, sparkPayload, oliverPayload],
  );

  if (loading && !payload) return <Page><InsightsLoading /></Page>;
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
  return (
    <InsightsView
      model={data.model} tiles={data.tiles} address={address} answers={REPORT_ANSWERS.arion}
      catalogueExtras={
        // ARION navigation (22 Oct 2026): SEO > Reports left the SEO menu; the
        // SEO report and its schedule open from here (its address still works).
        <div data-tour="seo-report-link" className="mt-2 text-xs text-slate-500">
          Your SEO report, its schedule and past reports:{" "}
          <Link to="/app/services/arion_seo_reports" className="font-semibold text-sky-700">Open the SEO report →</Link>
        </div>
      }
    />
  );
}

// ── SPARK ───────────────────────────────────────────────────────────────────

export function SparkIAInsights() {
  const address = useInsightsAddress("spark");
  const { activeTenantId } = useAppState();
  const state = useProductInsightsPayload("spark");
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
  return (
    <>
      {demo && !state.payload && <div className="mx-auto max-w-[1500px] px-1"><SampleDataBadge /></div>}
      <InsightsView
        model={data.model} tiles={data.tiles} address={address} answers={REPORT_ANSWERS.spark}
        homeExtras={
          <>
            {/* "Lead pool this month": the monthly re-score's section, the same payload as the monthly email. */}
            <SparkLeadPoolCard className="mt-4" />
            {/* Merged into Insights (no menu row of their own): Contact Scoring and the Activity Stream
                (from AI Tools, 23 Oct 2026) and Alerts (an alert is a report, 13 Oct 2026). */}
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to="/app/services/spark_health_score" data-tour="insights-contact-scoring" className={linkCls}>Contact scoring: tier distribution &amp; per-contact lookup →</Link>
              <Link to="/app/services/spark_intelligence" data-tour="insights-score-distribution" className={linkCls}>Score distribution: how your list splits by tier →</Link>
              <Link to="/app/services/spark_activity_stream" data-tour="insights-activity-stream" className={linkCls}>Activity stream: every event, unfiltered →</Link>
              <Link to="/app/services/spark_anomaly_alerts" data-tour="insights-alerts" className={linkCls}>Alerts: when something moves sharply →</Link>
            </div>
          </>
        }
      />
    </>
  );
}

// ── OLIVER ──────────────────────────────────────────────────────────────────

export function OliverIAInsights() {
  const address = useInsightsAddress("oliver");
  const { activeTenantId } = useAppState();
  const state = useProductInsightsPayload("oliver");
  const arionPayload = useArionInsightsPayload();
  const sparkPayload = useProductInsightsPayload("spark").payload;
  const data = useMemo(
    () => oliverData(state.payload, { seed: activeTenantId || "oliver", arionPayload, sparkPayload }),
    [state.payload, activeTenantId, arionPayload, sparkPayload],
  );
  // The seeded series used to draw while the request was in flight, then jump
  // to the real numbers; now the page waits for the answer first.
  if (state.status === "loading") return <Page><InsightsLoading /></Page>;
  // OLIVER draws its seeded series for a business with nothing to measure yet (as its pages always did); the page says so (hotfix 11 Nov 2026).
  return (
    <>
      {!state.payload && <div className="mx-auto max-w-[1500px] px-1"><SampleDataBadge /></div>}
      <InsightsView model={data.model} tiles={data.tiles} address={address} answers={REPORT_ANSWERS.oliver} />
    </>
  );
}

// ── STELLA ──────────────────────────────────────────────────────────────────

type Basis = "cash" | "accrual";

/** The month and the basis every STELLA report follows; kept in the address. */
function StellaPeriodControls({ month, basis, onChange }: { month: string; basis: Basis; onChange: (m: string, b: Basis) => void }) {
  return (
    <div data-tour="stella-report-period" className="stella-no-print flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
        Month
        <input
          type="month" value={month} max={currentMonth()}
          onChange={(e) => e.target.value && onChange(e.target.value, basis)}
          aria-label="Month the reports end on"
          style={{ padding: "6px 10px", fontSize: 12, border: `1px solid ${STELLA_LAVENDER}`, borderRadius: 6, color: "#0B1C24" }}
        />
      </label>
      <div role="group" aria-label="Basis" style={{ display: "inline-flex", border: `1px solid ${STELLA_LAVENDER}`, borderRadius: 8, overflow: "hidden" }}>
        {(["cash", "accrual"] as Basis[]).map((b) => (
          <button key={b} type="button" aria-pressed={b === basis} onClick={() => onChange(month, b)}
            style={{ padding: "6px 14px", fontSize: 12, fontWeight: b === basis ? 700 : 500, border: 0, cursor: "pointer", background: b === basis ? STELLA_INDIGO : "#fff", color: b === basis ? "#fff" : "#5A7A8A" }}>
            {b === "cash" ? "Cash basis" : "Accrual basis"}
          </button>
        ))}
      </div>
    </div>
  );
}

export function StellaIAInsights() {
  const address = useInsightsAddress("stella");
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const month = address.keep?.month || currentMonth();
  const basis: Basis = address.keep?.basis === "accrual" ? "accrual" : "cash";
  const state = useProductInsightsPayload("stella", { month, basis });
  const period = state.status === "ready" ? state.payload.period : undefined;
  const keep = address.keep;
  const data = useMemo(() => stellaData(state.payload?.detail, keep), [state.payload, keep]);

  const setPeriod = (m: string, b: Basis) => {
    const q = new URLSearchParams(search);
    q.set("month", m);
    q.set("basis", b);
    navigate(`${pathname}?${q.toString()}`, { replace: true });
  };

  return (
    <>
      <StellaPrintStyles />
      {state.status === "error" && (
        <div className="mx-auto mb-3 max-w-[1500px] rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          We could not read your books just now, so no report is shown rather than a wrong one. Try again in a moment.
        </div>
      )}
      {state.status === "loading" ? <Page><InsightsLoading /></Page> : (
        <InsightsView
          model={data.model} tiles={data.tiles} address={address} answers={REPORT_ANSWERS.stella}
          controls={<StellaPeriodControls month={month} basis={basis} onChange={setPeriod} />}
          reportActions={period ? (r) => <StellaReportActions report={r} period={period} /> : undefined}
          homeExtras={
            <p className="mt-4 text-xs text-slate-500">
              STELLA's areas have reports and no score yet: a score needs monthly snapshots of the books, which arrive with STELLA Trends.
            </p>
          }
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
  const address = useInsightsAddress("argus");
  const { activeTenantId } = useAppState();
  const { pathname } = useLocation();
  const { payload: access } = useProductAccess(pathname);
  const products = featureContext(access).products as Record<string, any> | null;
  const arionPayload = useArionInsightsPayload();
  const spark = useProductInsightsPayload("spark");
  const oliver = useProductInsightsPayload("oliver");
  const stella = useProductInsightsPayload("stella");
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
    if ((oliver.payload || sample) && !productOff(products, "oliver")) others.push(oliverData(oliver.payload, { seed, arionPayload, sparkPayload: spark.payload }).model);
    if (stella.payload?.detail && !productOff(products, "stella")) others.push(stellaData(stella.payload.detail).model);
    return argusData({ seed, arionPayload, sparkPayload: spark.payload, oliverPayload: oliver.payload, others, sample });
  }, [seed, arionPayload, spark.payload, oliver.payload, stella.payload, products, demo, sample]);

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
  return (
    <>
      {sampleShown && <div className="mx-auto max-w-[1500px] px-1"><SampleDataBadge /></div>}
      <InsightsView model={data.model} tiles={data.tiles} address={address} answers={REPORT_ANSWERS.argus} />
    </>
  );
}

/** What fills ARGUS Insights, with the page that does it (each a real service key). */
const ARGUS_INSIGHT_SOURCES = [
  { label: "ARION Insights", to: "/app/services/arion_ia_insights_health", why: "Search, your Google Business Profile and website visits, from the accounts connected to your site." },
  { label: "SPARK Insights", to: "/app/services/spark_ia_insights_health", why: "Leads and new customers, from your contacts and lead inbox." },
  { label: "OLIVER Insights", to: "/app/services/oliver_ia_insights_health", why: "Jobs, quotes and invoices, once a month of work is in." },
];
