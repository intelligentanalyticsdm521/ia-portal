import { useEffect, useMemo, useRef, useState } from 'react';
import { TOUR_TARGET_EVENT, currentTourTarget, type TourTargetDetail } from '../../lib/tourTarget';
import { GBP_ENABLED } from "../../config/featureFlags";
import { Link, useSearchParams } from 'react-router-dom';
import { Sparkles, ArrowUpRight, AlertCircle } from 'lucide-react';
import type { PortalService, ServiceStatus } from '../../config/serviceCatalog';
import { useAccessToken } from '../../auth/useAccessToken';
import { useAppState } from '../../app/AppState';
import { ArionApiError, getArionOverview, type OverviewResponse } from '../../lib/arionApi';
import { ArionCard, ArionServiceLayout, EmptyPanel } from './ArionServiceLayout';
import { useArionSites } from './useArionSites';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { Sparkline } from '../../components/iainsights/Sparkline';
import { SetupHints, visibleHints, type SetupHint } from '../../components/SetupHints';
import { ARION_DASH_SUBTITLE, arionDashTabForTarget, arionDashTabs, arionDashWaiting, pickArionDashTab, type ArionDashTab } from '../../lib/arionDashboard';
import { BrandActivityCallout } from '../../components/myBrand/BrandActivityCallout';
import { EngagementAlertCallout } from '../../components/insights/EngagementAlertCallout';
import { ProductWorkflowsLink } from '../../components/flows/ProductWorkflowsLink';
import { Globe, Search as SearchIcon, MapPin, Layout, Apple as AppleIcon } from 'lucide-react';
import { BRAND } from "../../config/brand";
import { siteStatusLabel, sslStatusLabel } from '../../arion/pluginStatusWords';
// Task #173 — dashboard onboarding banner that replaced the removed
// "Get Started" nav entry. Self-gating (checks checklist + localStorage dismiss).
// ArionDashboardSetupBanner removed 2026-06-17 — single onboarding nag
// lives on Command Center (UnifiedSetupCard).


interface Props { service: PortalService; status: ServiceStatus }

export function ArionOverviewPage({ service, status }: Props) {
  const apiBaseUrl = import.meta.env.VITE_ARION_API_BASE_URL;
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const { sites, selectedSite, selectedSiteId, sitesAnswered, error: sitesError } = useArionSites();
  const [data, setData] = useState<OverviewResponse | null>(null);
  // The site whose overview read has answered (data, an error, or nothing to read): the page waits for it once.
  const [answeredFor, setAnsweredFor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [iaTrendScore, setIaTrendScore] = useState<number | null>(null);
  const [iaTrendHistory, setIaTrendHistory] = useState<Array<{ period_end: string; score: number }>>([]);
  // Interactive features moved to ARION Client App

  useEffect(() => {
    async function run() {
      if (!activeTenantId || !apiBaseUrl || !selectedSiteId) {
        setData(null);
        setAnsweredFor(selectedSiteId);
        return;
      }
      setError(null);
      try {
        const token = await getToken();
        const res = await getArionOverview({ baseUrl: apiBaseUrl, bearerToken: token.accessToken, tenantId: activeTenantId, siteId: selectedSiteId });
        setData(res);
      } catch (err) {
        if (err instanceof ArionApiError) setError(`Unable to load overview (${err.status}).`);
        else setError('Unable to load overview.');
        console.error(err);
      } finally {
        setAnsweredFor(selectedSiteId);
      }
    }
    run();
  }, [activeTenantId, apiBaseUrl, getToken, selectedSiteId]);

  // v6.9 — IA Insights presence score + 12-period history for the at-a-glance strip.
  useEffect(() => {
    if (!activeTenantId || !apiBaseUrl || !selectedSiteId) {
      setIaTrendScore(null);
      setIaTrendHistory([]);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const token = await getToken();
        const headers: HeadersInit = {
          Authorization: `Bearer ${token.accessToken}`,
          "x-tenant-key": activeTenantId,
        };
        const today = new Date().toISOString().slice(0, 10);
        const [psRes, histRes] = await Promise.all([
          globalThis.fetch(`${apiBaseUrl}/arion/ia-insights/prior-scores?siteId=${encodeURIComponent(selectedSiteId)}&beforeDate=${today}`, { headers }),
          globalThis.fetch(`${apiBaseUrl}/arion/ia-insights/score-history?siteId=${encodeURIComponent(selectedSiteId)}&reportKey=presence&limit=12`, { headers }),
        ]);
        if (cancelled) return;
        if (psRes.ok) {
          const psBody = await psRes.json();
          setIaTrendScore(psBody?.data?.presence?.score ?? null);
        }
        if (histRes.ok) {
          const histBody = await histRes.json();
          setIaTrendHistory((histBody?.data || []).filter((r: any) => r && r.period_end));
        }
      } catch { /* swallow */ }
    })();
    return () => { cancelled = true; };
  }, [activeTenantId, apiBaseUrl, getToken, selectedSiteId]);

  // RR-a4.2 (28 Nov 2026): the Overview tab's four numbers. Impressions and CTR are in the Console card
  // (Search tab), SEO Package is the SEO card's Package (Search tab), Site count is on the Hosting tab.
  const overviewNumbers = useMemo(() => [
    { label: 'Visits', value: data?.overview.sessions ?? '—' },
    { label: 'Users', value: data?.overview.users ?? '—' },
    { label: 'Search clicks', value: data?.overview.clicks ?? '—' },
    { label: 'Avg position', value: formatNumber(data?.overview.avgPosition) },
  ], [data]);
  const siteCount = data?.permissions.siteCount ?? sites.length;

  const hints: SetupHint[] = [
    {
      id: "arion_gsc_not_connected",
      icon: SearchIcon,
      title: "Connect Google Search Console",
      body: "Powers rankings, impressions, and AI Search results. Takes about 2 minutes if you have a Google account on the site.",
      // D-ARION-CONNECT-GSC-GOES-HOME (17 Nov 2026): this pointed at
      // /app/services/arion_onboarding, which only redirects to Home
      // (that page was removed 17 Jun 2026). Search Console is
      // connected on Connected Accounts, with the Google sign-in.
      cta: { label: "Connect GSC", to: "/app/settings/integrations" },
      // FIX B2 — was `!data?.overview.clicks && !data?.overview.impressions`
      // which produced false positives on brand-new sites that ARE
      // connected but haven't accumulated traffic yet. Read the
      // actual integration boolean instead.
      show: data ? !data.integrations.googleSearchConsole : false,
      accent: "#38BDF8",
    },
    {
      id: "arion_gbp_not_connected",
      icon: MapPin,
      title: "Claim & connect Google Business Profile",
      body: "Unlocks reviews, local-pack rankings, and review-response automation. Skip if you're purely e-commerce.",
      cta: { label: "Open Business Profile", to: "/app/services/arion_business_overview" },
      // FIX B2 — was `show: true` (nagged everyone forever). Read
      // the live googleBusinessProfile flag from /arion/overview.
      show: GBP_ENABLED && data ? !data.integrations.googleBusinessProfile : false,
      accent: "#16A34A",
    },
    {
      // 2026-06-25 — Apple Business Connect has no OAuth/API, so the
      // claim is recorded manually via a "Mark as Claimed" button on
      // BusinessAppleOverview. This hint fades the moment that flag
      // flips. ~1 in 6 Americans uses Apple Maps as their primary
      // maps app (Siri, Spotlight, Mac Maps all read from the same
      // Apple Business Connect listing).
      id: "arion_apple_not_claimed",
      icon: AppleIcon,
      title: "Claim your Apple Maps listing",
      body: "About 1 in 6 Americans uses Apple Maps as their primary maps app, and Siri, Spotlight, and Mac Maps all read from the same listing. Apple has no API, so we record the claim manually once you finish their signup.",
      cta: { label: "Set up Apple Business", to: "/app/services/arion_business_listings?tab=apple" },
      show: data ? !data.integrations.appleBusinessConnect : false,
      accent: "#0B1C24",
    },
    {
      id: "arion_no_seo",
      icon: Layout,
      title: "Add the SEO package",
      body: "Without SEO you still get analytics, but rankings, audits, and AI Search visibility live behind the SEO add-on.",
      cta: { label: "Choose SEO tier", to: "/app/services/arion_usage" },
      show: !data?.seo.seoPackageCode || data?.seo.seoPackageCode === "Not enabled",
      accent: "#7C3AED",
    },
    {
      id: "arion_install_plugin",
      icon: Globe,
      title: "Install the IA plugin",
      body: "The plugin pushes site data to ARION (security scans, plugin status, content health). Plugin Provisioning has the one-click installer.",
      cta: { label: "Open plugin provisioning", to: "/app/services/arion_plugin_provisioning" },
      // A3-2 (2026-07-03) — the backend field now exists:
      // /arion/overview returns hosting.pluginConnected (=
      // arion.site.plugin_status === 'connected'). Show the hint iff
      // the plugin is NOT connected, so we nudge tenants who still
      // need to install it and stay silent for those who already have.
      show: !data?.hosting?.pluginConnected,
      accent: "#1A3A4A",
    },
  ];
  // Connections (n to do): the hints still showing (wanted by the data, not dismissed in this browser).
  const [hintTick, setHintTick] = useState(0);
  const toDo = useMemo(() => visibleHints(hints).length, [data, hintTick]); // eslint-disable-line react-hooks/exhaustive-deps
  const [params, setParams] = useSearchParams();
  const tab: ArionDashTab = pickArionDashTab(params.get('tab'));
  const tabs = arionDashTabs(toDo);
  const { isPhone } = useBreakpoint();
  const [setupCount, setSetupCount] = useState(0);
  const openTab = (next: ArionDashTab) => {
    const p = new URLSearchParams(params);
    if (next === 'overview') p.delete('tab'); else p.set('tab', next);
    setParams(p, { replace: false });
  };
  // A Tour or Self Guided stop whose target sits in another tab's pane opens that tab first, so the stop lights
  // what its words describe (D-TOUR-DP-STOP5-OTHER-TAB; lib/arionDashboard.ts arionDashTabForTarget).
  const tabRef = useRef(tab);
  tabRef.current = tab;
  const openTabRef = useRef(openTab);
  openTabRef.current = openTab;
  useEffect(() => {
    const now = arionDashTabForTarget(currentTourTarget());
    if (now && now !== tabRef.current) openTabRef.current(now);
    function onTarget(e: Event) {
      const want = arionDashTabForTarget((e as CustomEvent<TourTargetDetail>).detail?.selector);
      if (!want || want === tabRef.current) return;
      openTabRef.current(want);
      e.preventDefault(); // tells the tour something opened: measure after it draws
    }
    window.addEventListener(TOUR_TARGET_EVENT, onTarget);
    return () => window.removeEventListener(TOUR_TARGET_EVENT, onTarget);
  }, []);

  return (
    <ArionServiceLayout
      service={service}
      status={status}
      sites={sites}
      subtitle={ARION_DASH_SUBTITLE}
      actions={isPhone && setupCount > 0 ? (
        <button
          type="button"
          data-setup-jump
          onClick={() => document.getElementById('setup-checklist')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border border-sky-300 bg-sky-50 px-3 py-2 text-left text-sm font-semibold text-slate-900"
        >
          <span>Set-up items ({setupCount})</span>
          <span className="text-xs font-normal text-slate-600">Jump to the list</span>
        </button>
      ) : undefined}
      // A tab press changes the address, and the site list reads again on every address change
      // (useArionContext): only the first read blanks the page, so a tab never flashes Loading or jumps
      // to the top (clicked 29 Nov). And it blanks once, not Loading -> tabs -> Loading -> tabs
      // (D-DP-DASH-LOADING-FLICKER, lib/arionDashboard.ts arionDashWaiting).
      loading={arionDashWaiting({ sitesAnswered, siteId: selectedSiteId, answeredFor })}
      error={sitesError || error}
    >
      {/* My Brand this-week call-out — the deleted My Brand Overview's
          call-outs relocated here (scope 2026-07-21, locked 2026-07-22).
          Site-independent (My Brand is tenant-scoped, not site-scoped), so it
          renders above the site conditional. Self-hiding when empty. */}
      {/* Engagement alerts call-out (2026-07-26) — the platform's open
          alerts lead the dashboard, not just the home Alerts tab. */}
      <EngagementAlertCallout platform="arion" onSetupCount={setSetupCount} />
      <BrandActivityCallout variant="week" className="mb-4" />
      {!selectedSite ? (
        <EmptyPanel title="No ARION sites found" body="Create your first ARION website to begin tracking analytics, console, hosting, maps, and SEO data." />
      ) : (
        <>
          {/* RR-a4.2 (28 Nov 2026): four tabs switch the pane (ArionPageTabs' look, ?tab= in the address). */}
          <div className="ptabs" role="tablist" aria-label="Dashboard" data-tour="arion-dashboard-tabs" style={{ marginBottom: 16 }}>
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                data-tour={`arion-dashboard-tab-${t.key}`}
                className={`ptab${tab === t.key ? ' active' : ''}`}
                onClick={() => openTab(t.key)}
              >
                {isPhone ? t.phoneLabel : t.label}
              </button>
            ))}
          </div>

          {tab === 'overview' && (
            <div role="tabpanel" data-arion-dash-pane="overview">
              {/* v6.9 — IA Insights at-a-glance strip */}
              <ArionIAInsightsGlance trendScore={iaTrendScore} trendHistory={iaTrendHistory} />
              <p className="mb-2 text-sm text-slate-700" data-arion-dash-hosted-seo>
                <b>{siteCount} website{siteCount === 1 ? '' : 's'} hosted.</b> SEO tools add-on: <b>{data?.seo?.seoPackageCode ? `on (${data.seo.seoPackageCode})` : 'off'}</b>.
              </p>
              <div className="grid gap-2 grid-cols-2 md:grid-cols-4 mb-4" data-arion-dash-numbers>
                {overviewNumbers.map((item) => (
                  <div key={item.label} className="rounded-xl border border-slate-200 bg-white px-3 py-2">
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{item.label}</div>
                    <div className="mt-1 text-lg font-semibold text-slate-900">{item.value}</div>
                  </div>
                ))}
              </div>
              {data && (data.overview.sessions == null || data.overview.clicks == null) && (
                <p className="-mt-2 mb-4 text-xs text-slate-500" data-arion-dash-dash-note>
                  A dash means no numbers yet. Visits and users come from Google Analytics and search clicks and position come from Search Console. Connect them on the Connections tab and the figures fill in here.
                </p>
              )}
            </div>
          )}

          {tab === 'search' && (
            <div role="tabpanel" data-arion-dash-pane="search" className="grid gap-4 xl:grid-cols-2">
              <ArionCard title="Console" subtitle="Search visibility summary from Google Search Console snapshots">
                <SimpleList rows={[
                  ['Clicks', formatNumber(data?.overview.clicks)],
                  ['Impressions', formatNumber(data?.overview.impressions)],
                  ['CTR', formatPercent(data?.overview.ctr)],
                  ['Average position', formatNumber(data?.overview.avgPosition)]
                ]} />
              </ArionCard>
              <ArionCard title="SEO" subtitle="SEO plan and most recent SEO snapshot">
                <SimpleList rows={[
                  ['Package', data?.seo.seoPackageCode || 'Not enabled'],
                  ['Visibility', formatNumber(data?.seo.visibilityScore)],
                  ['Audit score', formatNumber(data?.seo.auditScore)],
                  ['Tracked keywords', formatNumber(data?.seo.trackedKeywords)],
                  ['Tracked competitors', formatNumber(data?.seo.trackedCompetitors)],
                  ['Tracked models', formatNumber(data?.seo.trackedModels)]
                ]} />
              </ArionCard>
            </div>
          )}

          {tab === 'hosting' && (
            <div role="tabpanel" data-arion-dash-pane="hosting" className="grid gap-4 xl:grid-cols-2">
              <ArionCard title="Hosting" subtitle="Website health and maintenance posture">
                <SimpleList rows={[
                  ['Site status', siteStatusLabel(data?.hosting.siteStatus)],
                  ['Certificate', sslStatusLabel(data?.hosting.sslStatus)],
                  ['WordPress', data?.hosting.wordpressVersion || '—'],
                  ['PHP', data?.hosting.phpVersion || '—'],
                  ['Plugin updates', formatNumber(data?.hosting.pluginUpdatesAvailable)],
                  ['Performance score', formatNumber(data?.hosting.performanceScore)],
                  ['Site count', String(siteCount)]
                ]} />
              </ArionCard>
            </div>
          )}

          {tab === 'connections' && (
            <div role="tabpanel" data-arion-dash-pane="connections">
              {/* F-118: the setup hints. Each one goes once it is done (it reads the live connection) or dismissed. */}
              <SetupHints hints={hints} onDismiss={() => setHintTick((n) => n + 1)} />
              {toDo === 0 && <p className="mb-4 text-sm text-slate-500" data-arion-dash-nothing-to-do>Nothing left to connect right now.</p>}
              <ArionCard title="Integrations" subtitle="Connection status across Google, Bing, Apple, and SEO providers">
                <div className="grid gap-3 sm:grid-cols-2">
                  {renderStatus('Google Analytics', data?.integrations.googleAnalytics)}
                  {renderStatus('Search Console', data?.integrations.googleSearchConsole)}
                  {renderStatus('Google Business', data?.integrations.googleBusinessProfile)}
                  {renderStatus('Bing Webmaster', data?.integrations.bingWebmaster)}
                  {renderStatus('Apple Business', data?.integrations.appleBusinessConnect)}
                  {renderStatus('SEO Project', data?.integrations.seRankingProject)}
                </div>
              </ArionCard>
            </div>
          )}
        </>
      )}
      {/* 23 Oct 2026: ARION's workflows have no menu section; they are the one
          Workflow Builder filtered to ARION (flows/productWorkflowsLinks). */}
      <ProductWorkflowsLink product="arion" accent="#0284C7" className="mt-4" />
    </ArionServiceLayout>
  );
}

function renderStatus(label: string, connected?: boolean) {
  return (
    <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
      <div className="text-sm font-medium text-slate-900">{label}</div>
      <div className={`mt-1 text-xs font-semibold ${connected ? 'text-emerald-600' : 'text-slate-500'}`}>{connected ? 'Connected' : 'Not connected'}</div>
    </div>
  );
}

function formatPercent(value?: number | null) { return value === null || value === undefined ? '—' : `${(value * 100).toFixed(1)}%`; }
function formatNumber(value?: number | null) { return value === null || value === undefined ? '—' : Number(value).toLocaleString(); }
function SimpleList({ rows }: { rows: Array<[string, string]> }) {
  return <div className="space-y-2">{rows.map(([label, value]) => <div key={label} className="flex items-center justify-between gap-4 text-sm"><span className="text-slate-500">{label}</span><span className="font-medium text-slate-900">{value}</span></div>)}</div>;
}

// ─ v6.9 — ARION IA Insights at-a-glance ────────────────────────────────────
function ArionIAInsightsGlance({
  trendScore,
  trendHistory,
}: {
  trendScore: number | null;
  trendHistory: Array<{ period_end: string; score: number }>;
}) {
  const score = trendScore ?? 0;
  const band = score >= 70 ? "green" : score >= 50 ? "amber" : score > 0 ? "red" : "gray";
  const bandColor = ({ green: "#16A34A", amber: "#EAB308", red: "#DC2626", gray: "#94A3B8" } as const)[band];
  return (
    <div
      data-tour="arion-insights-glance"
      className="mb-4 rounded-xl border border-slate-200 px-4 py-3"
      style={{ background: "linear-gradient(90deg, rgba(26,125,181,0.10), #ffffff)" }}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#1A7DB5]" />
          <span className="font-semibold text-slate-900 text-sm">ARION {BRAND.platformShortName} Insights at a glance</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/app/services/arion_ia_insights_health" className="text-xs text-[#1A7DB5] hover:underline flex items-center gap-0.5">
            Open Insights <ArrowUpRight className="h-3 w-3" />
          </Link>
          <Link to="/app/services/argus_health" className="text-xs text-slate-600 hover:underline flex items-center gap-0.5">
            ARGUS <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
      <div className="flex items-center gap-4 flex-wrap">
        <div className="bg-white rounded-lg border border-slate-200 px-3 py-2 flex-shrink-0">
          <div className="text-[10px] uppercase font-semibold text-slate-500 tracking-wide mb-1">ARION Trend Score</div>
          <div className="flex items-center gap-2">
            <div className="text-2xl font-bold tabular-nums" style={{ color: bandColor }}>
              {trendScore != null ? trendScore : "—"}
            </div>
            {trendHistory.length > 1 && (
              <Sparkline data={trendHistory} color={bandColor} width={100} height={26} showBands={false} />
            )}
          </div>
          <div className="text-[9px] text-slate-400 mt-0.5">
            {trendScore != null
              ? `Band: ${band}`
              : (
                <span className="flex items-center gap-1">
                  <AlertCircle className="h-3 w-3 text-amber-600" />
                  No data yet: connect GA4, GSC, GBP
                </span>
              )}
          </div>
        </div>
        <div className="text-xs text-slate-600 flex-1 min-w-[260px]">
          Composite across <strong>Visibility &amp; Reach</strong>, <strong>Audience</strong>, <strong>Conversion</strong>,
          <strong> Search</strong>, <strong> Content</strong>, <strong> Local Presence</strong>, and <strong> Technical Health</strong>.
          Open the Trends page for per-report observations, recommended actions, and the 12-period score history.
        </div>
      </div>
    </div>
  );
}

export default ArionOverviewPage;
