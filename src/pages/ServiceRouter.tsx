import { lazy, Suspense, useMemo } from 'react';
import { ForgeLinePage } from './forge/ForgeLinePage';
import { LEGACY_FORGE_ROUTES } from './forge/forgeSoftware';
import { Navigate, useLocation, useParams } from 'react-router-dom';
import { OLD_TEAM_PAGES, agentFromServiceKey } from '../lib/team';
import { idaOldLinkTarget } from '../lib/idaSettings';
import { movedWebhooksTarget } from '../lib/argusWebhooks';
import { movedCustomReportTarget } from '../lib/customReportsHome';
import { agentPageRedirect } from '../lib/agentNav';
import { ARGUS_AI_KEY } from '../lib/askArgus';
import { ARGUS_SETTINGS_KEY, ARGUS_SETTINGS_OLD_KEY, ARGUS_SETTINGS_ROUTE } from '../lib/argusSettings';
import { useIsFounder } from '../hooks/useIsFounder';
import { CONSULTING_CLIENT_V2, LEADGEN_LOCKED_KEYS } from '../config/featureFlags';
import { clientConsultingRedirect } from '../lib/consultingClient';
import { useLeadgenAccess } from '../hooks/useLeadgenAccess';
import { productOfServiceKey } from '../config/productTheme';
import { managerOfPage } from '../lib/managers';
import { ProductGate } from '../components/ProductGate';
import { PlanWall } from '../components/PlanWall';

// Lazy-load a named React export so it's compatible with React.lazy
// (which expects { default: Component }). Lets each service section
// code-split into its own chunk, keeping users who only visit one
// product (e.g. ARION-only) from downloading the others.
function lazyNamed<T extends Record<string, unknown>>(
  loader: () => Promise<T>,
  name: keyof T,
) {
  // Use `any` so callers can pass the original component's props through
  // at the JSX call site (e.g. <ArionOverviewPage service={...} />).
  // The underlying component is unchanged, so prop checks still happen
  // inside its own implementation.
  return lazy(() =>
    loader().then((m) => ({ default: m[name] as React.ComponentType<any> })),
  );
}
import { useEnabledServices } from '../hooks/useEnabledServices';
import { SERVICE_CATALOG, resolveServiceStatus, type PortalService, type ServiceStatus } from '../config/serviceCatalog';
// ArionPageWrapper stays static — it's a small shared frame used by every
// ARION page below. Lazy-loading it would just add a network round-trip
// without saving bytes.
import { ArionPageWrapper } from '../arion/ArionPageWrapper';
import { movedArionTarget } from '../arion/arionNavMap';
import { insightsRedirect } from '../analytics/insightsNav';
import { movedStellaTarget } from './stella/stellaNavMap';
import { movedWorkflowTarget } from '../components/flows/productWorkflowsLinks';
import { PageErrorBoundary } from '../components/PageErrorBoundary';
import { PhonePageGate } from '../components/mobile/PhoneStop';
import { phoneStopForPage } from '../lib/phoneStop';
import { ComingSoonBanner } from '../components/ComingSoonBanner';
import { BRAND } from "../config/brand";


// Business Profile un-gated 2026-07-22 — GBP Connect (client-owned OAuth +
// create + in-portal verification) shipped and walked; the 2026-06-28
// coming-soon wrapper is retired (Brandon's call during the GBP walk).

// IA Insights gated 2026-06-28 — entire stack behind Coming Soon pending model
// audit (SCOPE_WORKING.md F-Onb-D8). No tenant has 30+ days of data; model is
// mis-labeling Platform/Trend and producing math that doesn't reconcile.
// Target re-enable: EOM July 2026. IAInsightsHeader itself short-circuits to
// the same banner; this wrapper covers the page chrome so users see one
// consistent message even if a sub-section forgets to render the header.
function withInsightsComingSoon(page: React.ReactNode) {
  return (
    <>
      <ComingSoonBanner
        feature={`Your ${BRAND.platformShortName} Insights are collecting data`}
        detail="Once we have 30 days of activity for your business, your insights will be available here. We'll let you know as soon as they're ready."
      />
      {page}
    </>
  );
}

// ARION pages — lazy-loaded; each becomes its own chunk
const ArionOverviewPage = lazyNamed(() => import('./arion/ArionOverviewPage'), 'ArionOverviewPage');
// ArionOnboardingPage removed 2026-06-17 — unified flow via UnifiedSetupCard on Command Center.
const ArionOnboardingPage = () => <Navigate to="/app" replace />;
// Website
const WebsiteOverview = lazyNamed(() => import('../arion/pages/website/WebsiteOverview'), 'WebsiteOverview');
const WebsiteContent = lazyNamed(() => import('../arion/pages/website/WebsiteContent'), 'WebsiteContent');
const WebsitePages = lazyNamed(() => import('../arion/pages/website/WebsitePages'), 'WebsitePages');
const WebsitePosts = lazyNamed(() => import('../arion/pages/website/WebsitePosts'), 'WebsitePosts');
const WebsiteMenus = lazyNamed(() => import('../arion/pages/website/WebsiteMenus'), 'WebsiteMenus');
const WebsiteDesign = lazyNamed(() => import('../arion/pages/website/WebsiteDesign'), 'WebsiteDesign');
const ContentSeoOverview = lazyNamed(() => import('../arion/pages/website/ContentSeoOverview'), 'ContentSeoOverview');
// ContentSeoPages / ContentSeoPosts / ContentSeoSchema removed 2026-04-21 —
// consolidated into the single Content SEO Overview storytelling page with
// an internal "See Full Details" modal (tabs for Pages, Posts, Issues).
// ARION navigation (22 Oct 2026): the pages that hold several old pages, behind tabs and pop-ups.
const HostingSecurity = lazyNamed(() => import('../arion/pages/ArionMergedPages'), 'HostingSecurity');
const SeoKeywordsRankings = lazyNamed(() => import('../arion/pages/ArionMergedPages'), 'SeoKeywordsRankings');
const SeoSiteAuditTabs = lazyNamed(() => import('../arion/pages/ArionMergedPages'), 'SeoSiteAuditTabs');
const SeoLinksMentions = lazyNamed(() => import('../arion/pages/ArionMergedPages'), 'SeoLinksMentions');
const SeoAiSearchTabs = lazyNamed(() => import('../arion/pages/ArionMergedPages'), 'SeoAiSearchTabs');
const SeoRedirects = lazyNamed(() => import('../arion/pages/seo/SeoRedirects'), 'SeoRedirects');
const BusinessListings = lazyNamed(() => import('../arion/pages/ArionMergedPages'), 'BusinessListings');
const WebsiteShop = lazyNamed(() => import('../arion/pages/website/WebsiteShop'), 'WebsiteShop');
const PerformanceCache = lazyNamed(() => import('../arion/pages/website/PerformanceCache'), 'PerformanceCache');
const PerformanceImages = lazyNamed(() => import('../arion/pages/website/PerformanceImages'), 'PerformanceImages');
const WebsiteStaging = lazyNamed(() => import('../arion/pages/website/WebsiteStaging'), 'WebsiteStaging');
const WebsiteSupport = lazyNamed(() => import('../arion/pages/website/WebsiteSupport'), 'WebsiteSupport');
// Hosting
const HostingOverview = lazyNamed(() => import('../arion/pages/hosting/HostingOverview'), 'HostingOverview');
const HostingDomainDns = lazyNamed(() => import('../arion/pages/hosting/HostingDomainDns'), 'HostingDomainDns');
const HostingBackups = lazyNamed(() => import('../arion/pages/hosting/HostingBackups'), 'HostingBackups');
// Hosting > Mailboxes (item 7.7, MOCKUP_BUSINESS_MAILBOXES_2026-11-10, built 16 Nov 2026).
const HostingMailboxes = lazyNamed(() => import('../arion/pages/hosting/HostingMailboxes'), 'HostingMailboxes');
const HostingPerformance = lazyNamed(() => import('../arion/pages/hosting/HostingPerformance'), 'HostingPerformance');
// Analytics
const AnalyticsOverview = lazyNamed(() => import('../arion/pages/analytics/AnalyticsOverview'), 'AnalyticsOverview');
const AnalyticsTraffic = lazyNamed(() => import('../arion/pages/analytics/AnalyticsTraffic'), 'AnalyticsTraffic');
const AnalyticsAudience = lazyNamed(() => import('../arion/pages/analytics/AnalyticsAudience'), 'AnalyticsAudience');
const AnalyticsContent = lazyNamed(() => import('../arion/pages/analytics/AnalyticsContent'), 'AnalyticsContent');
const AnalyticsConversions = lazyNamed(() => import('../arion/pages/analytics/AnalyticsConversions'), 'AnalyticsConversions');
const AnalyticsPages = lazyNamed(() => import('../arion/pages/analytics/AnalyticsPages'), 'AnalyticsPages');
const AnalyticsReports = lazyNamed(() => import('../arion/pages/analytics/AnalyticsReports'), 'AnalyticsReports');
const IAInsightsCrossPlatform = lazyNamed(() => import('../arion/pages/analytics/IAInsightsCrossPlatform'), 'IAInsightsCrossPlatform');
const IAInsightsReports = lazyNamed(() => import('../arion/pages/analytics/IAInsightsReports'), 'IAInsightsReports');
// SEO
const SeoOverview = lazyNamed(() => import('../arion/pages/seo/SeoOverview'), 'SeoOverview');
const SeoReports = lazyNamed(() => import('../arion/pages/seo/SeoReports'), 'SeoReports');
// Search
const SearchPerformance = lazyNamed(() => import('../arion/pages/search/SearchPerformance'), 'SearchPerformance');
const SearchBingIndexNow = lazyNamed(() => import('../arion/pages/search/SearchBingIndexNow'), 'SearchBingIndexNow');
// Business
const BusinessOverview = lazyNamed(() => import('../arion/pages/business/BusinessOverview'), 'BusinessOverview');
const BusinessLocations = lazyNamed(() => import('../arion/pages/business/BusinessLocations'), 'BusinessLocations');
const BusinessReviews = lazyNamed(() => import('../arion/pages/business/BusinessReviews'), 'BusinessReviews');
const BusinessInsights = lazyNamed(() => import('../arion/pages/business/BusinessInsights'), 'BusinessInsights');
const BusinessServices = lazyNamed(() => import('../arion/pages/business/BusinessServices'), 'BusinessServices');
// Brand — the old BrandPage "Coming soon" stub is retired; arion_brand now
// redirects to Image Studio (no overview page — Brandon 2026-07-21).
// IA Insights (redesign, 23 Oct 2026; SCOPE_INSIGHTS_DASHBOARD_REDESIGN_2026-10-23):
// one Insights per product, on the keys its Health / Trends / Intelligence /
// Reports pages had (analytics/insightsNav INSIGHTS_KEYS). Those pages are deleted.
const ArionIAInsights = lazyNamed(() => import('./insights/ProductInsightsPages'), 'ArionIAInsights');
const SparkIAInsights = lazyNamed(() => import('./insights/ProductInsightsPages'), 'SparkIAInsights');
// IDA as your manager (16 Nov 2026): each product's plan page in its Insights (catalog page rows, Business; PlanWall judges them).
const ManagerPlanPage = lazyNamed(() => import('./insights/ManagerPlanPage'), 'ManagerPlanPage');
const OliverIAInsights = lazyNamed(() => import('./insights/ProductInsightsPages'), 'OliverIAInsights');
const StellaIAInsights = lazyNamed(() => import('./insights/ProductInsightsPages'), 'StellaIAInsights');
const ArgusIAInsights = lazyNamed(() => import('./insights/ProductInsightsPages'), 'ArgusIAInsights');
const ArionServiceAreaPage = lazyNamed(() => import('../arion/pages/iainsights/ArionServiceAreaPage'), 'ArionServiceAreaPage');
const PublishingSettings = lazyNamed(() => import('../arion/pages/settings/PublishingSettings'), 'PublishingSettings');
const ArgusWorkflowsPage = lazyNamed(() => import('./argus/ArgusWorkflowsPage'), 'ArgusWorkflowsPage');
const ArgusAutomationsPage = lazyNamed(() => import('./argus/ArgusAutomationsPage'), 'ArgusAutomationsPage');
// Process-flow phase 3: Integrations -> Webhook connections. (ARION's, OLIVER's and
// STELLA's Workflows pages are gone since 23 Oct 2026: each is ARGUS > Workflows
// filtered to that product, flows/productWorkflowsLinks.)
const WebhookConnectionsPage = lazyNamed(() => import('./flows/WebhookConnectionsPage'), 'WebhookConnectionsPage');
// Settings → ARGUS (2026-10-08): the real settings page that replaced the
// argus_coming "Coming soon" placeholder; the old key redirects to it.
// 19 Nov 2026: the Integrations hub (approved redesign) replaces the five-card ArgusConnectionsPage at the same
// address; the old file stays until Brandon walks both (Gate D, test/integrations-hub-parity.test.mjs).
const IntegrationsHubPage = lazyNamed(() => import('./argus/IntegrationsHubPage'), 'IntegrationsHubPage');
const ArgusSettingsPage = lazyNamed(() => import('./argus/ArgusSettingsPage'), 'ArgusSettingsPage');
const ReportsHubPage = lazyNamed(() => import('../components/insights/ReportsHubPage'), 'ReportsHubPage');

// MY BRAND pages — re-added 2026-07-18 (Item 1 Task 3). The 10 pages under
// src/pages/myBrand/* were built + merged but unrouted since 2026-06-22;
// re-registered here + in serviceCatalog + the MY_BRAND dispatch block below.
// (No My Brand overview page — arion_brand redirects to Image Studio. 2026-07-21.)
const MyBrandImageStudioPage = lazyNamed(() => import('./myBrand/ImageStudioPage'), 'ImageStudioPage');
// Creative Studio > Brand kit (22 Oct 2026): Brand Identity + the brand voice, as tabs.
const MyBrandBrandKitPage = lazyNamed(() => import('./myBrand/BrandKitPage'), 'BrandKitPage');
const MyBrandTemplateStudioPage = lazyNamed(() => import('./myBrand/TemplateStudioPage'), 'TemplateStudioPage');
const MyBrandAssetLibraryPage = lazyNamed(() => import('./myBrand/AssetLibraryPage'), 'AssetLibraryPage');
const MyBrandSocialChannelsPage = lazyNamed(() => import('./myBrand/SocialChannelsPage'), 'SocialChannelsPage');
const MyBrandSocialComposerPage = lazyNamed(() => import('./myBrand/SocialComposerPage'), 'SocialComposerPage');
const MyBrandSocialCalendarPage = lazyNamed(() => import('./myBrand/SocialCalendarPage'), 'SocialCalendarPage');
const MyBrandSocialReportPage = lazyNamed(() => import('./myBrand/SocialReportPage'), 'SocialReportPage');
// SocialAnalyticsPage + SocialApprovalsPage intentionally NOT routed (IA
// re-cut 2026-07-21): analytics → ARION IA Insights; approvals → Consulting.

// SPARK / LUMEN pages — lazy-loaded
const SparkOverviewPage = lazyNamed(() => import('./spark/SparkOverviewPage'), 'SparkOverviewPage');
const SparkContactsPage = lazyNamed(() => import('./spark/SparkContactsPage'), 'SparkContactsPage');
const SparkListsPage = lazyNamed(() => import('./spark/SparkListsPage'), 'SparkListsPage');
const SparkSegmentsPage = lazyNamed(() => import('./spark/SparkSegmentsPage'), 'SparkSegmentsPage');
const SparkCampaignsPage = lazyNamed(() => import('./spark/SparkCampaignsPage'), 'SparkCampaignsPage');
const SparkFormsPage = lazyNamed(() => import('./spark/SparkFormsPage'), 'SparkFormsPage');
// Unified Lead Inbox (2026-06-25) — single tabbed page hosting Lead Inbox +
// Suppressed Domains + Territories. The three legacy route keys
// (spark_leads, spark_lead_suppression, spark_lead_territories) all resolve
// to this component with the appropriate initial tab so deep links + ARGUS
// CTAs keep working without redirect hops. SparkLeadsPage / SparkLead-
// SuppressionPage / SparkTerritoriesPage files are retained on disk for
// reference but no longer mounted.
const SparkLeadInboxPage = lazyNamed(() => import('./spark/SparkLeadInboxPage'), 'SparkLeadInboxPage');
const SparkLeadSourcesPage = lazyNamed(() => import('./spark/SparkLeadSourcesPage'), 'SparkLeadSourcesPage');
const SparkFindLeadsPage = lazyNamed(() => import('./spark/SparkFindLeadsPage'), 'SparkFindLeadsPage');
const SparkProposalsPage = lazyNamed(() => import('./spark/SparkProposalsPage'), 'SparkProposalsPage');
const SparkPropertyMapsPage = lazyNamed(() => import('./spark/SparkPropertyMapsPage'), 'SparkPropertyMapsPage');
const SparkForecastReportPage = lazyNamed(() => import('./spark/SparkForecastReportPage'), 'SparkForecastReportPage');
const SparkIntelligencePage = lazyNamed(() => import('./spark/SparkIntelligencePage'), 'SparkIntelligencePage');
const SparkContactScoringPage = lazyNamed(() => import('./spark/SparkContactScoringPage'), 'SparkContactScoringPage');
const SparkUsagePage = lazyNamed(() => import('./spark/SparkUsagePage'), 'SparkUsagePage');
const SparkUsageReportPage = lazyNamed(() => import('./spark/SparkUsageReportPage'), 'SparkUsageReportPage');
// SPARK Pro
const SparkPipelinesPage = lazyNamed(() => import('./spark/SparkPipelinesPage'), 'SparkPipelinesPage');
const SparkDealsPage = lazyNamed(() => import('./spark/SparkDealsPage'), 'SparkDealsPage');
const SparkNpsPage = lazyNamed(() => import('./spark/SparkNpsPage'), 'SparkNpsPage');
const SparkQrCodesPage = lazyNamed(() => import('./spark/SparkQrCodesPage'), 'SparkQrCodesPage');
const SparkReferralsPage = lazyNamed(() => import('./spark/SparkReferralsPage'), 'SparkReferralsPage');
const SparkNewsletterPage = lazyNamed(() => import('./spark/SparkNewsletterPage'), 'SparkNewsletterPage');
const SparkCalendarPage = lazyNamed(() => import('./spark/SparkCalendarPage'), 'SparkCalendarPage');
// SPARK Business
const SparkLandingPagesPage = lazyNamed(() => import('./spark/SparkLandingPagesPage'), 'SparkLandingPagesPage');
const SparkReviewsPage = lazyNamed(() => import('./spark/SparkReviewsPage'), 'SparkReviewsPage');
const SparkAccountsPage = lazyNamed(() => import('./spark/SparkAccountsPage'), 'SparkAccountsPage');
// SPARK Insights
const SparkInsightsPage = lazyNamed(() => import('./spark/SparkInsightsPage'), 'SparkInsightsPage');
const SparkActivityStreamPage = lazyNamed(() => import('./spark/SparkActivityStreamPage'), 'SparkActivityStreamPage');
const SparkHealthScorePage = lazyNamed(() => import('./spark/SparkHealthScorePage'), 'SparkHealthScorePage');
const SparkDashboardsPage = lazyNamed(() => import('./spark/SparkDashboardsPage'), 'SparkDashboardsPage');
const SparkConversationsPage = lazyNamed(() => import('./spark/SparkConversationsPage'), 'SparkConversationsPage');
const SparkAnalyticsReportsPage = lazyNamed(() => import('./spark/SparkAnalyticsReportsPage'), 'SparkAnalyticsReportsPage');
const SparkContactBulkPage = lazyNamed(() => import('./spark/SparkContactBulkPage'), 'SparkContactBulkPage');
// SPARK v1.0 additions
const SparkApprovalsPage = lazyNamed(() => import('./spark/SparkApprovalsPage'), 'SparkApprovalsPage');
const SparkSmsCampaignsPage = lazyNamed(() => import('./spark/SparkSmsCampaignsPage'), 'SparkSmsCampaignsPage');
const SparkDeliverabilityPage = lazyNamed(() => import('./spark/SparkDeliverabilityPage'), 'SparkDeliverabilityPage');
const SparkAbTestsPage = lazyNamed(() => import('./spark/SparkAbTestsPage'), 'SparkAbTestsPage');
// SparkLeadSuppressionPage + SparkTerritoriesPage replaced by SparkLeadInboxPage
// tabs (2026-06-25). The standalone page files still exist on disk for
// reference / rollback; if you need to revert, re-add the lazyNamed imports
// here and point the spark_lead_suppression / spark_lead_territories cases
// at them again.
const SparkAutoTagRulesPage = lazyNamed(() => import('./spark/SparkAutoTagRulesPage'), 'SparkAutoTagRulesPage');
const SparkCompetitorWatchPage = lazyNamed(() => import('./spark/SparkCompetitorWatchPage'), 'SparkCompetitorWatchPage');
const SparkScoringRulesPage = lazyNamed(() => import('./spark/SparkScoringRulesPage'), 'SparkScoringRulesPage');
const SparkRoutingRulesPage = lazyNamed(() => import('./spark/SparkRoutingRulesPage'), 'SparkRoutingRulesPage');
const SparkStellaPage = lazyNamed(() => import('./spark/SparkStellaPage'), 'SparkStellaPage');
const SparkScheduledReportsPage = lazyNamed(() => import('./spark/SparkScheduledReportsPage'), 'SparkScheduledReportsPage');
const SparkAudienceSyncPage = lazyNamed(() => import('./spark/SparkAudienceSyncPage'), 'SparkAudienceSyncPage');
const SparkJourneyBuilderPage = lazyNamed(() => import('./spark/SparkJourneyBuilderPage'), 'SparkJourneyBuilderPage');
const SparkCallListPage = lazyNamed(() => import('./spark/SparkCallListPage'), 'SparkCallListPage');
const SparkTrackingPage = lazyNamed(() => import('./spark/SparkTrackingPage'), 'SparkTrackingPage');
const SparkSenderDomainsPage = lazyNamed(() => import('./spark/SparkSenderDomainsPage'), 'SparkSenderDomainsPage');
// SPARK Composer v1.1 (2026-06-24) — Senders + Signatures CRUD live in
// the Settings hub alongside Sender Domains.
const SparkSignaturesPage = lazyNamed(() => import('./spark/SparkSignaturesPage'), 'SparkSignaturesPage');
// SparkOnboardingPage removed 2026-06-17 — unified flow via UnifiedSetupCard on Command Center.
const SparkOnboardingPage = () => <Navigate to="/app" replace />;
const SparkAccountProfilePage = lazyNamed(() => import('./spark/SparkAccountProfilePage'), 'SparkAccountProfilePage');
const SparkTemplatesPage = lazyNamed(() => import('./spark/SparkTemplatesPage'), 'SparkTemplatesPage');
const SparkRulesPage = lazyNamed(() => import('./spark/SparkRulesPage'), 'SparkRulesPage');
// Phase 3A merger — unified Workflows + Rules list page.
const SparkLeadRulesPage = lazyNamed(() => import('./spark/SparkLeadRulesPage'), 'SparkLeadRulesPage');
// F-CS.6 Phase 1 admin surface for lumen.spark_task rows (named sub-automations
// invoked via task_call). Backs the F-CS.3 dropdown in the IL Customize editor.
const SparkTasksPage = lazyNamed(() => import('./spark/SparkTasksPage'), 'SparkTasksPage');
const SparkApiKeysPage = lazyNamed(() => import('./spark/SparkApiKeysPage'), 'SparkApiKeysPage');
// SparkInboundWebhooksPage is the Inbound webhooks group of the same page (12 Nov 2026).
// SparkWebhooksPage and SparkWebhookDeliveriesPage are tabs of ARGUS > Connections > Webhooks
// since 12 Nov 2026 (pages/argus/ArgusWebhooksPage, its own route in App.tsx).
const SparkSmsTemplatesPage = lazyNamed(() => import('./spark/SparkSmsTemplatesPage'), 'SparkSmsTemplatesPage');
const SparkContactImportPage = lazyNamed(() => import('./spark/SparkContactImportPage'), 'SparkContactImportPage');
const SparkSecretsPage = lazyNamed(() => import('./spark/SparkSecretsPage'), 'SparkSecretsPage');
const SparkAuditLogPage = lazyNamed(() => import('./spark/SparkAuditLogPage'), 'SparkAuditLogPage');
const SparkCalendarSyncPage = lazyNamed(() => import('./spark/SparkCalendarSyncPage'), 'SparkCalendarSyncPage');
const SparkAnomalyAlertsPage = lazyNamed(() => import('./spark/SparkAnomalyAlertsPage'), 'SparkAnomalyAlertsPage');
const SparkTemplateI18nPage = lazyNamed(() => import('./spark/SparkTemplateI18nPage'), 'SparkTemplateI18nPage');
const SparkContact360Page = lazyNamed(() => import('./spark/SparkContact360Page'), 'SparkContact360Page');
const SparkContactMergePage = lazyNamed(() => import('./spark/SparkContactMergePage'), 'SparkContactMergePage');
const SparkSavedSearchesPage = lazyNamed(() => import('./spark/SparkSavedSearchesPage'), 'SparkSavedSearchesPage');
const SparkQuietHoursPage = lazyNamed(() => import('./spark/SparkQuietHoursPage'), 'SparkQuietHoursPage');
const SparkCustomerLifecyclePage = lazyNamed(() => import('./spark/SparkCustomerLifecyclePage'), 'SparkCustomerLifecyclePage');
const SparkNpsSchedulesPage = lazyNamed(() => import('./spark/SparkNpsSchedulesPage'), 'SparkNpsSchedulesPage');
// Settings -> Custom fields. Moved out of SPARK 2026-09-16: a property's
// trigger depth is read by a crew on a job sheet, not by a marketer, and the
// page now covers customers, properties, jobs and deals. The SPARK page is
// deleted, not left beside it; the route key stays so every link, the nav
// entry and the journey content keep pointing at the page that exists.
const SparkCustomFieldsPage = lazyNamed(() => import('./settings/CustomFieldsPage'), 'CustomFieldsPage');
const SparkConfigBackupPage = lazyNamed(() => import('./spark/SparkConfigBackupPage'), 'SparkConfigBackupPage');
const SparkServiceCategoryPage = lazyNamed(() => import('./spark/SparkServiceCategoryPage'), 'SparkServiceCategoryPage');
const SparkFormBuilderPage = lazyNamed(() => import('./spark/SparkFormBuilderPage'), 'SparkFormBuilderPage');
const SparkRealtimeMetricsPage = lazyNamed(() => import('./spark/SparkRealtimeMetricsPage'), 'SparkRealtimeMetricsPage');
const SparkApiReferencePage = lazyNamed(() => import('./spark/SparkApiReferencePage'), 'SparkApiReferencePage');
const SparkEngineDocsPage = lazyNamed(() => import('./spark/SparkEngineDocsPage'), 'SparkEngineDocsPage');
const SparkSmokeTestPage = lazyNamed(() => import('./spark/SparkSmokeTestPage'), 'SparkSmokeTestPage');

// OLIVER pages — lazy-loaded (introduced 2026-05-11)
const OliverDashboardPage = lazyNamed(() => import('./oliver/OliverDashboardPage'), 'OliverDashboardPage');
const OliverJobBoardPage = lazyNamed(() => import('./oliver/OliverJobBoardPage'), 'OliverJobBoardPage');
const OliverJobsArchivePage = lazyNamed(() => import('./oliver/OliverJobsArchivePage'), 'OliverJobsArchivePage');
const OliverSchedulePage = lazyNamed(() => import('./oliver/OliverSchedulePage'), 'OliverSchedulePage');
const OliverDispatchPage = lazyNamed(() => import('./oliver/OliverDispatchPage'), 'OliverDispatchPage');
const OliverCoveragePage = lazyNamed(() => import('./oliver/OliverCoveragePage'), 'OliverCoveragePage');
const OliverAppVersionsPage = lazyNamed(() => import('./oliver/OliverAppVersionsPage'), 'OliverAppVersionsPage');
// ARGUS → Agents (2026-10-15, scope SCOPE_PLATFORM_AGENTS §2.5). One page per
// agent and the Overview replaced, and deleted, the three employee pages (which
// had replaced the per-product Agents pages); every old key redirects
// (lib/team.ts OLD_TEAM_PAGES) so old links land.
const ArgusAgentPage = lazyNamed(() => import('./argus/ArgusAgentPage'), 'ArgusAgentPage');
const AskArgusPage = lazyNamed(() => import('./argus/AskArgusPage'), 'AskArgusPage');
const OliverWorkersPage = lazyNamed(() => import('./oliver/OliverWorkersPage'), 'OliverWorkersPage');
const OliverCrewPerformancePage = lazyNamed(() => import('./oliver/OliverCrewPerformancePage'), 'OliverCrewPerformancePage');
// Pay estimate (approved 16 Nov 2026): OLIVER > Team, and STELLA > Ledger read only.
const OliverPayEstimatePage = lazyNamed(() => import('./oliver/OliverPayEstimatePage'), 'OliverPayEstimatePage');
// 16 Nov 2026: STELLA > Payroll > Payroll runs (ARGUS payroll connections, approved mockup).
const StellaPayrollRunsPage = lazyNamed(() => import('./stella/StellaPayrollRunsPage'), 'StellaPayrollRunsPage');
const OliverContactsPage = lazyNamed(() => import('./oliver/OliverContactsPage'), 'OliverContactsPage');
const OliverCustomerImportPage = lazyNamed(() => import('./oliver/OliverCustomerImportPage'), 'OliverCustomerImportPage');
const OliverServiceRequestsPage = lazyNamed(() => import('./oliver/OliverServiceRequestsPage'), 'OliverServiceRequestsPage');
const OliverBookingPage = lazyNamed(() => import('./oliver/OliverBookingPage'), 'OliverBookingPage');
const OliverQuotesPage = lazyNamed(() => import('./oliver/OliverQuotesPage'), 'OliverQuotesPage');
const OliverQuotesProposalsPage = lazyNamed(() => import('./oliver/OliverQuotesProposalsPage'), 'OliverQuotesProposalsPage');
const OliverInvoicesPage = lazyNamed(() => import('./oliver/OliverInvoicesPage'), 'OliverInvoicesPage');
const OliverPaymentsPage = lazyNamed(() => import('./oliver/OliverPaymentsPage'), 'OliverPaymentsPage');
const OliverRecurringPage = lazyNamed(() => import('./oliver/OliverRecurringPage'), 'OliverRecurringPage');
const OliverMessagesPage = lazyNamed(() => import('./oliver/OliverMessagesPage'), 'OliverMessagesPage');
const OliverNotificationsPage = lazyNamed(() => import('./oliver/OliverNotificationsPage'), 'OliverNotificationsPage');
const OliverReportsPage = lazyNamed(() => import('./oliver/OliverReportsPage'), 'OliverReportsPage');
const OliverActivityLogPage = lazyNamed(() => import('./oliver/OliverActivityLogPage'), 'OliverActivityLogPage');
const OliverSettingsPage = lazyNamed(() => import('./oliver/OliverSettingsPage'), 'OliverSettingsPage');
const OliverTemplateLibraryPage = lazyNamed(() => import('./oliver/OliverTemplateLibraryPage'), 'OliverTemplateLibraryPage');
const OliverServiceCatalogPage = lazyNamed(() => import('./oliver/OliverServiceCatalogPage'), 'OliverServiceCatalogPage');
const OliverCategoriesPage = lazyNamed(() => import('./oliver/OliverCategoriesPage'), 'OliverCategoriesPage');
const OliverServiceCategoriesPage = lazyNamed(() => import('./oliver/OliverServiceCategoriesPage'), 'OliverServiceCategoriesPage');
const OliverWorkflowSettingsPage = lazyNamed(() => import('./oliver/OliverWorkflowSettingsPage'), 'OliverWorkflowSettingsPage');
const OliverBillingOverviewPage = lazyNamed(() => import('./oliver/OliverBillingOverviewPage'), 'OliverBillingOverviewPage');
const OliverRemindersPage = lazyNamed(() => import('./oliver/OliverRemindersPage'), 'OliverRemindersPage');
// OliverOnboardingPage removed 2026-06-17 — unified flow via UnifiedSetupCard on Command Center.
const OliverOnboardingPage = () => <Navigate to="/app" replace />;
const OliverTeamAccessPage = lazyNamed(() => import('./oliver/OliverTeamAccessPage'), 'OliverTeamAccessPage');
const OliverLocationsPage = lazyNamed(() => import('./oliver/OliverLocationsPage'), 'OliverLocationsPage');
const OliverCouponsPage = lazyNamed(() => import('./oliver/OliverCouponsPage'), 'OliverCouponsPage');
const OliverInsightsPage = lazyNamed(() => import('./oliver/OliverInsightsPage'), 'OliverInsightsPage');
const OliverProjectsPage = lazyNamed(() => import('./oliver/OliverProjectsPage'), 'OliverProjectsPage');
const OliverDisputesPage = lazyNamed(() => import('./oliver/OliverDisputesPage'), 'OliverDisputesPage');
const OliverProposalsPage = lazyNamed(() => import('./oliver/OliverProposalsPage'), 'OliverProposalsPage');
const OliverUsagePage = lazyNamed(() => import('./oliver/OliverUsagePage'), 'OliverUsagePage');
const OliverFeesPage = lazyNamed(() => import('./oliver/OliverFeesPage'), 'OliverFeesPage');
const OliverPortalDomainsPage = lazyNamed(() => import('./oliver/OliverPortalDomainsPage'), 'OliverPortalDomainsPage');
// F-114 — unified portals hub
const OliverPortalsHubPage = lazyNamed(() => import('./oliver/OliverPortalsHubPage'), 'OliverPortalsHubPage');
// OLIVER v1.0 additions
const OliverWorkflowTemplatesPage = lazyNamed(() => import('./oliver/OliverWorkflowTemplatesPage'), 'OliverWorkflowTemplatesPage');
const OliverJobOffersPage = lazyNamed(() => import('./oliver/OliverJobOffersPage'), 'OliverJobOffersPage');
const OliverSupportTicketsPage = lazyNamed(() => import('./oliver/OliverSupportTicketsPage'), 'OliverSupportTicketsPage');
const OliverTimeTrackingPage = lazyNamed(() => import('./oliver/OliverTimeTrackingPage'), 'OliverTimeTrackingPage');
// STELLA — Ledger + Unit Economics 4-nav shell (supersedes the 0.1.0 MLP).
// Five most-complete Ledger surfaces are their own chunks; the remaining live
// shells + Unit Economics share a chunk each; locked Layer-3 keys render the
// STELLA coming-soon sheet.
const StellaDashboardPage = lazyNamed(() => import('./stella/StellaDashboardPage'), 'StellaDashboardPage');
const StellaOverviewPage = lazyNamed(() => import('./stella/StellaOverviewPage'), 'StellaOverviewPage');
const StellaLedgerInboxPage = lazyNamed(() => import('./stella/StellaLedgerInboxPage'), 'StellaLedgerInboxPage');
const StellaTransactionsPage = lazyNamed(() => import('./stella/StellaTransactionsPage'), 'StellaTransactionsPage');
const StellaCoaPage = lazyNamed(() => import('./stella/StellaCoaPage'), 'StellaCoaPage');
const StellaVendorsPage = lazyNamed(() => import('./stella/StellaVendorsPage'), 'StellaVendorsPage');
// STELLA pack 2 — what you owe, what you own, what you planned, and the tax you
// charge. All four are real pages over real routes; none of them is a sheet.
const StellaBillsPage = lazyNamed(() => import('./stella/StellaBillsPage'), 'StellaBillsPage');
const StellaAssetsPage = lazyNamed(() => import('./stella/StellaAssetsPage'), 'StellaAssetsPage');
const StellaBudgetsPage = lazyNamed(() => import('./stella/StellaBudgetsPage'), 'StellaBudgetsPage');
const StellaSalesTaxPage = lazyNamed(() => import('./stella/StellaSalesTaxPage'), 'StellaSalesTaxPage');
// Tags, the one Database Manager page left (the rest retired 22 Oct 2026).
// M3 QuickBooks parity — journal/reconciliation/audit, receipts, and the two
// pages that replace the P3/P5 scaffolds in StellaLedgerShellPages.
const StellaAccountingPage = lazyNamed(() => import('./stella/accounting/AccountingPage'), 'StellaAccountingPage');
const StellaReceiptsPage = lazyNamed(() => import('./stella/accounting/ReceiptsPage'), 'StellaReceiptsPage');
const StellaMileageMaterialsRealPage = lazyNamed(() => import('./stella/accounting/MileageMaterialsPage'), 'StellaMileageMaterialsPage');
const StellaPeriodCloseRealPage = lazyNamed(() => import('./stella/accounting/PeriodClosePage'), 'StellaPeriodClosePage');
// M2 Custom Reporting's five screens are FORGE > IDA Visual Analytics & Custom Reports since 16 Nov 2026:
// pages/forge/ForgeCustomReportsRoute renders them; their old keys redirect there (below).
// Live Ledger shells (2026-07-30 consolidation — 8-item nav cap): Mileage &
// Materials is one two-tab page; Bank + Period Close are Settings-hub pages.
const StellaMileageMaterialsPage = lazyNamed(() => import('./stella/StellaLedgerShellPages'), 'StellaMileageMaterialsPage');
const StellaBankPage = lazyNamed(() => import('./stella/StellaBankPage'), 'StellaBankPage');
const StellaPeriodClosePage = lazyNamed(() => import('./stella/StellaLedgerShellPages'), 'StellaPeriodClosePage');
// Unit Economics (Layer 2 — live, scaffolded). Rules + Runs merged into one
// two-tab Allocations page.
const StellaAllocationsPage = lazyNamed(() => import('./stella/StellaUnitEconomicsPages'), 'StellaAllocationsPage');
const StellaMarginsPage = lazyNamed(() => import('./stella/StellaUnitEconomicsPages'), 'StellaMarginsPage');
const StellaReconciliationPage = lazyNamed(() => import('./stella/StellaUnitEconomicsPages'), 'StellaReconciliationPage');
const OliverRescheduleRequestsPage = lazyNamed(() => import('./oliver/OliverRescheduleRequestsPage'), 'OliverRescheduleRequestsPage');
const OliverQuoteOptionsPage = lazyNamed(() => import('./oliver/OliverQuoteOptionsPage'), 'OliverQuoteOptionsPage');
const OliverTerritoriesPage = lazyNamed(() => import('./oliver/OliverTerritoriesPage'), 'OliverTerritoriesPage');
const OliverSlaPoliciesPage = lazyNamed(() => import('./oliver/OliverSlaPoliciesPage'), 'OliverSlaPoliciesPage');
const OliverJobCostingPage = lazyNamed(() => import('./oliver/OliverJobCostingPage'), 'OliverJobCostingPage');
const OliverArgusPage = lazyNamed(() => import('./oliver/OliverArgusPage'), 'OliverArgusPage');
const OliverPayoutsPage = lazyNamed(() => import('./oliver/OliverPayoutsPage'), 'OliverPayoutsPage');
const ArionUsagePage = lazyNamed(() => import('./arion/ArionUsagePage'), 'ArionUsagePage');
const ArionPluginProvisioningPage = lazyNamed(() => import('./arion/ArionPluginProvisioningPage'), 'ArionPluginProvisioningPage');

// CONSULTING — lazy-loaded. 2026-06-29: the founder-side pages
// (ConsultingClientsPage / ConsultingTicketsBoardPage / ConsultingProjectsPage /
// ConsultingOnboardClientPageV2 / ConsultingDocumentLibraryPage) moved to
// /app/admin/consulting/* and are imported by App.tsx directly. Only the
// shared/client-readable consulting surfaces remain in this dispatcher.
const ConsultingOverviewPage = lazyNamed(() => import('./consulting/ConsultingOverviewPage'), 'ConsultingOverviewPage');
// Founder-only agency Overview. The shared page above still serves CLIENTS
// unchanged — this is a branch, not a replacement.
const ConsultingWorkOverviewPage = lazyNamed(() => import('./consulting/ConsultingWorkOverviewPage'), 'ConsultingWorkOverviewPage');
const ConsultingCalendarPage = lazyNamed(() => import('./consulting/ConsultingCalendarPage'), 'ConsultingCalendarPage');
const ConsultingAccessLogPage = lazyNamed(() => import('./consulting/ConsultingAccessLogPage'), 'ConsultingAccessLogPage');
const ConsultingDeliverablesPage = lazyNamed(() => import('./consulting/ConsultingDeliverablesPage'), 'ConsultingDeliverablesPage');

// MY BRAND lazy imports live in the consolidated block near the top of
// this file (the "MY BRAND pages — wave-2 lazy imports" section just below
// the SPARK / OLIVER imports). No additional MY BRAND import lines here —
// sibling-agent attempts to re-import the same modules were collapsed into
// the canonical block to keep the file free of duplicate declarations.

// Shared loading fallback used by every Suspense boundary in this router.
function RouteLoading() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60, color: '#5A7A8A', fontSize: 13 }}>
      Loading…
    </div>
  );
}

// 2026-06-29 — Founder-side Consulting pages relocated under /app/admin/consulting/*.
// Founders hitting the old /app/services/consulting_* URLs get a 301-style
// redirect; non-founders get bounced to /app/overview (clients have no
// equivalent admin surface).
const CONSULTING_FOUNDER_RELOCATIONS: Record<string, string> = {
  consulting_workspace: '/app/admin/consulting/clients',
  consulting_tickets: '/app/admin/consulting/requests',
  consulting_projects: '/app/admin/consulting/projects',
  consulting_onboard_client: '/app/admin/consulting/onboard-client',
  consulting_documents: '/app/admin/consulting/document-library',
};


/** Deleted SPARK automation pages; their old links land on Journeys. */
export const RETIRED_AUTOMATION_KEYS = ['spark_workflows_automations', 'spark_automations', 'spark_workflow_triggers'];

/** Decision D6 (7 Dec 2026): the old Pay estimate address goes to STELLA > Payroll > Start a payroll run. */
function PayEstimateMoved() {
  const { search } = useLocation();
  return <Navigate to={`/app/services/stella_pay_estimate${search}`} replace />;
}

function ServiceRouterInner() {
  const { serviceKey } = useParams<{ serviceKey: string }>();
  const { features } = useEnabledServices();
  const isFounder = useIsFounder();
  const leadgenAccess = useLeadgenAccess();
  const { pathname, search } = useLocation();
  const actingAsClient = /^\/c\/[0-9a-f-]{8,}/i.test(pathname);
  const effectiveIsFounder = isFounder && !actingAsClient;
  // Every hook BEFORE the first early return. This lookup used to sit below the
  // redirects, so one ServiceRouterInner that redirected (fewer hooks) and then
  // rendered the page it landed on (one more hook) threw "Rendered more hooks
  // than during the previous render" and drew nothing — found 2026-10-08 on the
  // dev pane when /oliver_agents redirected to /argus_team_office (now /argus_agent_oliver).
  const service: PortalService | null = useMemo(
    () => SERVICE_CATALOG.find((s) => s.key === serviceKey) ?? null,
    [serviceKey]
  );

  // Old founder-side consulting URLs — relocate to /app/admin/consulting/*.
  // Done before the SERVICE_CATALOG lookup so the redirect fires even if the
  // catalog row gets pruned later.
  if (serviceKey && CONSULTING_FOUNDER_RELOCATIONS[serviceKey]) {
    if (effectiveIsFounder) {
      return <Navigate to={CONSULTING_FOUNDER_RELOCATIONS[serviceKey]} replace />;
    }
    // Non-founders (and founders acting-as-client) bounce to /overview —
    // mirrors RequireFounderRoute behaviour and matches the spec's
    // "404 for clients" choice (we don't render a 404 inside the app shell;
    // overview is the consistent fallback).
    return <Navigate to="/app/overview" replace />;
  }

  // Sept-A F5 — Attribution moved into the reports system (Trends > Lead
  // Pipeline > Attribution). MUST redirect BEFORE the catalog lookup: the
  // spark_attribution catalog row is retired, so the switch-case below is
  // unreachable and a bookmark would dead-end on "Service not found"
  // (adversarial-review finding).
  if (serviceKey === 'spark_attribution') {
    return <Navigate to={insightsRedirect(serviceKey) || '/app/services/spark_ia_insights_health'} replace />;
  }

  // ARGUS → Agents (2026-10-15). The three employee pages (argus_team_web,
  // argus_team_marketer, argus_team_office) and, before them, the three
  // per-product Agents pages are DELETED (replace means delete); their work
  // lives on the agent's page. Redirected BEFORE the catalog lookup — their
  // catalog rows are gone — so a bookmark, an alert email or the ARGUS
  // assistant lands on the right page, with its ?tab= and ?job= kept.
  if (serviceKey && OLD_TEAM_PAGES[serviceKey]) {
    return <Navigate to={`/app/services/${OLD_TEAM_PAGES[serviceKey]}${search}`} replace />;
  }

  // Settings → ARGUS (2026-10-08). The argus_coming "Coming soon" placeholder
  // is DELETED: ARGUS is live, so Settings → ARGUS is a real page now. The old
  // key redirects BEFORE the catalog lookup (its catalog row is gone) so a
  // bookmark lands on the settings page instead of "Service not found".
  if (serviceKey === ARGUS_SETTINGS_OLD_KEY) {
    return <Navigate to={ARGUS_SETTINGS_ROUTE} replace />;
  }

  // Settings > IDA (11 Nov 2026, approved walks/MOCKUP_IDA_SETTINGS_2026-11-11.html): the old
  // What IDA may do address (argus_settings?view=permissions) and the Agents Overview
  // (argus_agents) land on Settings > IDA's tabs, so a saved link, an alert or an Ask IDA answer works.
  const idaMovedTo = idaOldLinkTarget(serviceKey, search);
  if (idaMovedTo) return <Navigate to={idaMovedTo} replace />;

  // 12 Nov 2026 (Brandon): SPARK's Webhooks, Webhook deliveries and Inbound webhooks moved to ARGUS > Connections >
  // Webhooks (two tabs). Their old addresses land there, keeping the query, so a bookmark, a help
  // answer or an alert that names the SPARK page still works. The wrapper below has already judged
  // the old key's SPARK gate; the new route judges the same one (App.tsx).
  const webhooksMovedTo = movedWebhooksTarget(serviceKey, search);
  if (webhooksMovedTo) return <Navigate to={webhooksMovedTo} replace />;

  // SPARK pack 1 (2026-09-08) — ONE inbox. The SPARK SMS Inbox page is DELETED:
  // it read lumen.sms_inbound, which stopped receiving new messages the day
  // inbound texts started routing to the Conversations thread store, so it was a
  // frozen archive calling itself an inbox. Texts now arrive in the Lead Inbox
  // with the whole thread on the lead.
  //
  // A REDIRECT, not a removal, for the same reason spark_attribution has one: a
  // bookmark, an old alert email and the ARGUS assistant all navigate by route,
  // and "Service not found" is a worse answer than the right page.
  if (serviceKey === 'spark_sms_inbox') {
    return <Navigate to="/app/services/spark_lead_inbox" replace />;
  }

  // Process-flow phase 2 (2026-10-14) — the SPARK Automations page (four
  // recipe switches), its older alias and the Workflow Triggers page are
  // DELETED with their catalog rows: the recipes are flows on Journeys (Start
  // from a template). A REDIRECT, for the same reason spark_sms_inbox has one.
  if (serviceKey && RETIRED_AUTOMATION_KEYS.includes(serviceKey)) {
    return <Navigate to="/app/services/spark_journey_builder" replace />;
  }

  // 23 Oct 2026 (Brandon: "the AI pieces for content and other items should
  // just be in their pieces. SPARK's email campaigns and new Email Studio should
  // just have the AI piece in them."): the AI Writer page is DELETED; its writing
  // is "Write with AI" in the campaign composer, Email Studio and the social post
  // composer (components/spark/AiWriteAssist, gated on spark_ai_writer). Its
  // address opens Campaigns > New campaign, where Email Studio is one choice.
  // 23 Oct 2026 (Brandon: "Nothing is 'on it's own'"): OLIVER's Add-ons have no
  // menu row; they are a section of Plan & Pricing, where plans and add-ons are bought.
  if (serviceKey === 'oliver_addons') {
    return <Navigate to="/app/settings/plan-pricing#oliver-addons" replace />;
  }

  if (serviceKey === 'spark_ai_writer') {
    return <Navigate to="/app/services/spark_campaigns?new=1" replace />;
  }

  // SPARK pack 2 (2026-09-09) — the SPARK Social Scheduler is DELETED. It stored
  // posts nothing would ever publish: no dispatcher has ever read
  // lumen.social_post, and the real publisher runs over My Brand's queue. The
  // page was nav-hidden with a note saying the feature had moved; hiding a page
  // does not stop it storing posts, and the route stayed reachable by bookmark.
  // The table is gone (migration 177) and so is the page.
  //
  // A REDIRECT to where the feature actually lives, for the same reason
  // spark_sms_inbox has one.
  if (serviceKey === 'spark_social') {
    return <Navigate to="/app/services/my_brand_calendar" replace />;
  }

  // Sales & Leads menu (2 Nov 2026): Search Profiles is the second tab of
  // Leads > Find leads, so its address opens that tab.
  if (serviceKey === 'spark_search_profiles') {
    return <Navigate to="/app/services/spark_leadgen_new?tab=profiles" replace />;
  }

  // SPARK pack 1 — a Lead Gen page served through the catalog router takes the
  // same answer as the dedicated /app/spark/leadgen/* routes: the server's
  // allow-list, not who you are. `null` is unresolved and holds the frame
  // rather than bouncing somebody off a page they are allowed to be on (see
  // RequireLeadgenRoute). Find leads (spark_leadgen_new) is the exception: it
  // is a menu row every SPARK business sees, so it opens and says itself why a
  // search cannot run (its plan card, or the allow-list's sentence).
  if (serviceKey && LEADGEN_LOCKED_KEYS.includes(serviceKey) && serviceKey !== 'spark_leadgen_new') {
    if (leadgenAccess.allowed === null) return null;
    if (!leadgenAccess.allowed) return <Navigate to="/app/overview" replace />;
  }

  // ARION navigation (SCOPE_ARION_REDESIGN_ONE_BUILDER_STATIC_SITES_2026-10-22):
  // an address whose page moved, merged or became a tab or pop-up lands on its
  // new home (arion/arionNavMap MOVED_ARION_KEYS), keeping its own query, so a
  // saved link, a tour step and an Ask ARGUS answer that name the old page
  // still work.
  const movedTo = movedArionTarget(serviceKey, search);
  if (movedTo) return <Navigate to={movedTo} replace />;

  // IA Insights (23 Oct 2026): Trends / Intelligence with no area open land on
  // the product's Insights home, whose area cards they were (STELLA and ARGUS;
  // since 1 Nov 2026 ARION, SPARK and OLIVER open their Trends and
  // Intelligence Overview landings instead, analytics/insightsBI); the ARGUS aliases
  // open Cross-Platform (analytics/insightsNav insightsRedirect). Keeps the query.
  const insightsMovedTo = insightsRedirect(serviceKey, search);
  if (insightsMovedTo) return <Navigate to={insightsMovedTo} replace />;

  // STELLA (22 Oct 2026): the Database Manager is retired and the SQL editor is
  // deleted; their addresses land on the Report Builder or STELLA Accounting
  // (stella/stellaNavMap MOVED_STELLA_KEYS), before the catalog lookup, since
  // their catalog rows are gone. 23 Oct 2026: Tags opens Transactions > Tags and
  // STELLA's Workflows opens the one Workflow Builder filtered to STELLA.
  const stellaMovedTo = movedStellaTarget(serviceKey, search);
  if (stellaMovedTo) return <Navigate to={stellaMovedTo} replace />;

  // 16 Nov 2026 (Brandon): STELLA's Custom Reporting moved to FORGE > IDA Visual Analytics & Custom
  // Reports (lib/customReportsHome.ts). An old STELLA address (a bookmark, a scheduled report's email,
  // a help answer) lands on the FORGE page, keeping its query.
  const customReportMovedTo = movedCustomReportTarget(serviceKey, search);
  if (customReportMovedTo) return <Navigate to={customReportMovedTo} replace />;

  // 23 Oct 2026 (Brandon: "Nothing is 'on it's own'"): OLIVER's Workflows row is
  // gone; its address opens the one Workflow Builder filtered to OLIVER, which
  // oliver_automations still gates (ARION's is in MOVED_ARION_KEYS above).
  const workflowMovedTo = movedWorkflowTarget(serviceKey, search);
  if (workflowMovedTo) return <Navigate to={workflowMovedTo} replace />;

  if (!service) {
    return (
      <div className="p-6">
        <h1 className="text-xl font-semibold text-slate-900">Service not found</h1>
        <p className="mt-2 text-sm text-slate-600">We couldn&apos;t find that service in your portal.</p>
      </div>
    );
  }

  // ── Feature wall (SPARK simplification, 2026-07-30) ──────────────────────
  // The nav hides these, but hiding a LINK doesn't stop a URL. Bookmarks, old
  // deep links and the engagement alerts all navigate by route, so the route
  // has to enforce the same rules or the "cut" surfaces stay reachable.
  // Same declarations the nav reads (SERVICE_VISIBILITY), so the two can't
  // disagree about what a tenant is allowed to see.
  // Locked surfaces still RENDER — ServiceRouter (the exported wrapper below)
  // greys the real page out and floats an explanation card over it. Rendering
  // the genuine UI is the point: a customer should see the thing they don't
  // have, not a placeholder. The API still 403s every call underneath, which
  // is why the overlay blocks interaction.

  // The page's status is the feature catalog answer for its key (coming
  // soon / not in the plan / open); the plan's lock card is PlanWall's.
  const status: ServiceStatus = resolveServiceStatus(service, features);

  if (service.section === 'ARION') {
    let arionPage: React.ReactNode = null;
    switch (service.key) {
      case 'arion_dashboard': arionPage = <ArionOverviewPage service={service} status={status} />; break;
      case 'arion_onboarding': arionPage = <ArionOnboardingPage />; break;
      case 'arion_website_overview': arionPage = <WebsiteOverview />; break;
      case 'arion_website_content': arionPage = <WebsiteContent />; break;
      case 'arion_website_pages': arionPage = <WebsitePages kind="page" />; break;
      // Posts on the platform for a site built in the Design Builder (piece 5); a WordPress site keeps its list.
      case 'arion_website_posts': arionPage = <WebsitePosts />; break;
      case 'arion_website_menus': arionPage = <WebsiteMenus />; break;
      case 'arion_website_design': arionPage = <WebsiteDesign />; break;
      case 'arion_website_shop': arionPage = <WebsiteShop />; break;
      // The AI Builder is GONE (2026-09-16): its configure → generate →
      // accept → assemble wizard is the thing the one builder replaces, and
      // Ask ARGUS lives inside the builder now. The route stays as a redirect
      // so an old bookmark still lands somewhere that works.
      case 'arion_website_ai_builder': return <Navigate to="/app/services/arion_website_pages" replace />;
      case 'arion_website_content_seo_overview': arionPage = <ContentSeoOverview />; break;
      // Legacy sub-routes — redirect to the consolidated Content SEO Overview
      case 'arion_website_content_seo_pages':
      case 'arion_website_content_seo_posts':
      case 'arion_website_content_seo_schema':
        return <Navigate to="/app/services/arion_website_content_seo_overview" replace />;
      // Hosting > Security: Overview, and the WordPress-only Vulnerabilities and
      // Plugins tabs. Their old addresses and the Firewall's redirect above.
      case 'arion_website_security_overview': arionPage = <HostingSecurity />; break;
      case 'arion_website_performance_cache': arionPage = <PerformanceCache />; break;
      case 'arion_website_performance_images': arionPage = <PerformanceImages />; break;
      case 'arion_website_staging': arionPage = <WebsiteStaging />; break;
      case 'arion_website_support': arionPage = <WebsiteSupport />; break;
      case 'arion_hosting_overview': arionPage = <HostingOverview />; break;
      case 'arion_hosting_domain_dns': arionPage = <HostingDomainDns />; break;
      case 'arion_hosting_backups': arionPage = <HostingBackups />; break;
      // Business mailboxes: the catalog row arion_mailboxes (its coming-soon banner follows the catalog).
      case 'arion_mailboxes': arionPage = <HostingMailboxes status={status} />; break;
      case 'arion_hosting_performance': arionPage = <HostingPerformance />; break;
      case 'arion_analytics_overview': arionPage = <AnalyticsOverview />; break;
      case 'arion_analytics_traffic': arionPage = <AnalyticsTraffic />; break;
      case 'arion_analytics_audience': arionPage = <AnalyticsAudience />; break;
      case 'arion_analytics_content': arionPage = <AnalyticsContent />; break;
      case 'arion_analytics_conversions': arionPage = <AnalyticsConversions />; break;
      case 'arion_analytics_pages': arionPage = <AnalyticsPages />; break;
      case 'arion_analytics_reports': arionPage = <AnalyticsReports />; break;
      case 'arion_analytics_ia_cross_platform':
      case 'arion_analytics_ia_cross_channel': // legacy alias
        arionPage = <IAInsightsCrossPlatform />; break;
      case 'arion_analytics_ia_reports': arionPage = <IAInsightsReports />; break;
      case 'arion_seo_overview': arionPage = <SeoOverview />; break;
      // SEO (22 Oct 2026): Keywords & Rankings holds Keywords and Competitors as
      // pop-ups and Market Monitor's competitor moves as a tab; Site Audit holds
      // Indexing; AI Search holds Bing Copilot and the prompts pop-up; Links &
      // Mentions holds Market Monitor's backlinks. The old addresses redirect above.
      case 'arion_seo_rankings': arionPage = <SeoKeywordsRankings />; break;
      case 'arion_seo_site_audit': arionPage = <SeoSiteAuditTabs />; break;
      case 'arion_seo_ai_search': arionPage = <SeoAiSearchTabs />; break;
      case 'arion_seo_redirects': arionPage = <SeoRedirects />; break;
      case 'arion_seo_links_mentions': arionPage = <SeoLinksMentions />; break;
      // Opportunities was folded into IA Insights Search Intelligence modal
      // (whitespace + SERP-feature gap sections). Old links redirect to the
      // IA Insights page rather than 404.
      case 'arion_seo_opportunities': return <Navigate to="/app/services/arion_analytics_ia_reports" replace />;
      case 'arion_seo_reports': arionPage = <SeoReports />; break;
      case 'arion_search_performance': arionPage = <SearchPerformance />; break;
      case 'arion_search_bing_indexnow': arionPage = <SearchBingIndexNow />; break;
      case 'arion_business_overview': arionPage = <BusinessOverview />; break;
      case 'arion_business_locations': arionPage = <BusinessLocations />; break;
      case 'arion_business_reviews': arionPage = <BusinessReviews />; break;
      case 'arion_business_insights': arionPage = <BusinessInsights />; break;
      case 'arion_business_services': arionPage = <BusinessServices />; break;
      // Listings (22 Oct 2026): All / Google / Bing / Apple. Bing Places, Apple
      // Maps and the profile posts (now on Social Hub) redirect above, as does
      // arion_brand (the Creative Studio Brand kit).
      case 'arion_business_listings': arionPage = <BusinessListings />; break;
      // v5.x IA Insights architecture
      // IA Insights: the home, the Trends and Intelligence areas, the catalogue.
      case 'arion_ia_insights_health':
      case 'arion_ia_insights_trends':
      case 'arion_ia_insights_reports':
      case 'arion_ia_insights_intelligence': arionPage = <ArionIAInsights />; break;
      case 'arion_ia_insights_presence_plan': arionPage = <ManagerPlanPage m={managerOfPage(serviceKey)!} />; break;
      case 'arion_service_area': arionPage = <ArionServiceAreaPage />; break;
      // Settings > ARION > Publishing (SCOPE_ARION_REDESIGN step 5): Static or WordPress, Tracking & scripts.
      case 'arion_publishing': arionPage = <PublishingSettings />; break;
      case 'arion_usage': arionPage = <ArionUsagePage service={service} status={status} />; break;
      case 'arion_plugin_provisioning': arionPage = <ArionPluginProvisioningPage service={service} status={status} />; break;
      default: break;
    }
    if (arionPage) {
      return (
        <PageErrorBoundary scope={`arion/${service.key}`}>
          <Suspense fallback={<RouteLoading />}>
            <ArionPageWrapper>{arionPage}</ArionPageWrapper>
          </Suspense>
        </PageErrorBoundary>
      );
    }
  }

  // MY_BRAND — Creative Studio (Item 1 Task 3). Hub is reached via arion_brand
  // (ARION section, above); these are the sub-page routes the hub tiles link to.
  if (service.section === 'MY_BRAND') {
    let page: React.ReactNode = null;
    switch (service.key) {
      case 'my_brand_image_studio': page = <MyBrandImageStudioPage />; break;
      case 'my_brand_voice': page = <MyBrandBrandKitPage />; break;
      case 'my_brand_templates': page = <MyBrandTemplateStudioPage />; break;
      case 'my_brand_assets': page = <MyBrandAssetLibraryPage />; break;
      case 'my_brand_social_channels': page = <MyBrandSocialChannelsPage />; break;
      case 'my_brand_compose': page = <MyBrandSocialComposerPage />; break;
      case 'my_brand_calendar': page = <MyBrandSocialCalendarPage />; break;
      // Re-cut item 5 (2026-07-22): Social Content's full-report page. Social
      // Content itself is the post list on Social Hub (22 Oct 2026; redirect above).
      case 'my_brand_social_report': page = <MyBrandSocialReportPage />; break;
      // IA re-cut 2026-07-21: analytics is a REPORT → ARION IA Insights;
      // approvals is the IA↔client project workflow → removed from My Brand.
      case 'my_brand_analytics': return <Navigate to="/app/services/arion_ia_insights_health" replace />;
      default: break;
    }
    // On a phone, Creative Studio says "Open this on a tablet or computer" (IDA apps, 11 Nov 2026).
    const stop = phoneStopForPage(service.key);
    if (page && stop) page = <PhonePageGate title={stop.title} subtitle="Creative Studio" noun={stop.noun}>{page}</PhonePageGate>;
    if (page) {
      return (
        <PageErrorBoundary scope={`my-brand/${service.key}`}>
          <Suspense fallback={<RouteLoading />}>{page}</Suspense>
        </PageErrorBoundary>
      );
    }
  }

  if (service.section === 'STELLA') {
    // Legacy 0.1.0 MLP routes — the old Overview P&L + Expenses pages are
    // retired. Old deep links land on STELLA's landing, which since 2 Oct 2026
    // is the product Dashboard (it was the Ledger Overview before).
    if (service.key === 'stella_coming') return <Navigate to="/app/services/stella_dashboard" replace />;
    if (service.key === 'stella_expenses_coming') return <Navigate to="/app/services/stella_dashboard" replace />;

    let stellaPage: React.ReactNode = null;
    switch (service.key) {
      // The PRODUCT Dashboard (2 Oct 2026) — first in the STELLA nav, what the
      // rail icon opens; the cross-feature layer (setup, what needs you, a way
      // into each part). The Ledger keeps its own Overview below.
      case 'stella_dashboard': stellaPage = <StellaDashboardPage />; break;
      // Ledger (Layer 1 — live; 2026-07-30 consolidation, 8-item nav cap)
      case 'stella_ledger_overview': stellaPage = <StellaOverviewPage />; break;
      case 'stella_ledger_inbox': stellaPage = <StellaLedgerInboxPage />; break;
      case 'stella_ledger_transactions': stellaPage = <StellaTransactionsPage />; break;
      case 'stella_ledger_vendors': stellaPage = <StellaVendorsPage />; break;
      case 'stella_ledger_coa': stellaPage = <StellaCoaPage />; break;
      case 'stella_ledger_mileage_materials': stellaPage = <StellaMileageMaterialsRealPage />; break;
      // 16 Nov 2026 (Brandon: "the reports that your accountant would do like the QuickBooks reports
      // should be folded into STELLA Insights"): Insights > Reports is the BI full table, the same page
      // as Overview and Trends on its reports key (StellaIAInsights), with the accountant pack, budget
      // vs actual and the link to FORGE's custom reports under More reports. It replaces the 23 Oct
      // statements frame (StellaReportsPage, deleted; Gate D test/stella-insights-reports-parity.test.mjs).
      case 'stella_ledger_reports': stellaPage = <StellaIAInsights />; break;
      case 'stella_ledger_receipts': stellaPage = <StellaReceiptsPage />; break;
      case 'stella_ledger_accounting': stellaPage = <StellaAccountingPage />; break;
      // Decision D6 (7 Dec 2026): the Pay estimate folded into STELLA Payroll as "Start a payroll run": the whole
      // editable page in STELLA's frame (read-only for those who may not change hours, as this row was before).
      // Gate D: test/pay-estimate-folded-parity.test.mjs.
      case 'stella_pay_estimate': stellaPage = <OliverPayEstimatePage home="stella" />; break;
      case 'stella_payroll_runs': stellaPage = <StellaPayrollRunsPage />; break;
      // STELLA pack 2 — bills (accounts payable), the asset register and the
      // budget. Daily-work nav, beside the ledger.
      case 'stella_bills': stellaPage = <StellaBillsPage />; break;
      case 'stella_assets': stellaPage = <StellaAssetsPage />; break;
      case 'stella_budgets': stellaPage = <StellaBudgetsPage />; break;
      // Unit Economics (Layer 2 — live)
      case 'stella_ue_margins': stellaPage = <StellaMarginsPage />; break;
      case 'stella_ue_allocations': stellaPage = <StellaAllocationsPage />; break;
      case 'stella_ue_reconciliation': stellaPage = <StellaReconciliationPage />; break;
      // Settings hub (SETTINGS_NAV → STELLA group). These keys live in
      // SETTINGS_KEYS so deriveProduct renders them in Settings mode; the
      // pages themselves stay STELLA-branded.
      case 'stella_settings_bank': stellaPage = <StellaBankPage />; break;
      case 'stella_settings_period_close': stellaPage = <StellaPeriodCloseRealPage />; break;
      // Rates and what they apply to are SETTINGS; the return itself is a
      // report (Reports → Sales Tax).
      case 'stella_settings_sales_tax': stellaPage = <StellaSalesTaxPage />; break;
      // IA Insights — Trends + Intelligence build AFTER the Aug-6 insights
      // redesign, following that structure (founder direction 2026-07-30).
      // Reports (stella_ledger_reports) is the live financial-statements page.
      // 7 Dec 2026 (Brandon: "this should be exactly like the other insights"): STELLA Insights is scored by the
      // same engine as the other products, and Intelligence is its own page of the same BI view, like theirs.
      case 'stella_ia_insights_trends': stellaPage = <StellaIAInsights />; break;
      case 'stella_ia_insights_intelligence': stellaPage = <StellaIAInsights />; break;
      // The planned Books plan row is the Financial Strategy (the Strategic Business Plan, approved 17 Nov 2026,
      // question 5 A): the managers' page, Report first; its Report holds the Profit Analyst's What your jobs earn and
      // One job type; the Profit plan's Your plan and How it's counted moved to Ask IDA > Strategic Business Plan.
      // pages/stella/ProfitPlanPage stays in the code until Brandon's Pass on both (Gate D: no retire without it).
      case 'stella_ia_insights_books_plan': stellaPage = <ManagerPlanPage m={managerOfPage(serviceKey)!} />; break;

      // Tags — the one Database Manager page left (22 Oct 2026). The others are
      // deleted or moved to STELLA Accounting; their addresses redirect above
      // (stella/stellaNavMap).
      default: break;
    }
    if (stellaPage) {
      return (
        <PageErrorBoundary scope={`stella/${service.key}`}>
          <Suspense fallback={<RouteLoading />}>{stellaPage}</Suspense>
        </PageErrorBoundary>
      );
    }
  }

  // FORGE › HESTIA — the first FORGE software.
  if (service.section === 'FORGE') {
    // FORGE software no longer lives behind service keys — it lives under
    // /app/services/forge/<software>/<screen> (see forgeSoftware.ts), which is
    // what lets one product line host a build per client. What remains here is
    // the LINE landing page: an invitation to commission software, plus a way
    // into whatever builds this tenant owns. It reads no client data, so every
    // tenant may see it.
    if (service.key === 'forge_overview') return <ForgeLinePage />;
    // ARGUS > Connections > Integrations (11 Nov 2026): the key it had under FORGE; was a placeholder.
    if (service.key === 'forge_integrations') {
      return (
        <PageErrorBoundary scope="argus/connections">
          <Suspense fallback={<RouteLoading />}><IntegrationsHubPage /></Suspense>
        </PageErrorBoundary>
      );
    }
    // Integrations -> Webhook connections (process-flow phase 3). Its key is
    // the platform's Custom flow steps feature, so the page wall reads it.
    if (service.key === 'flow_custom_steps') {
      return (
        <PageErrorBoundary scope="flows/webhook-connections">
          <Suspense fallback={<RouteLoading />}><WebhookConnectionsPage /></Suspense>
        </PageErrorBoundary>
      );
    }
    // Every other legacy forge_* key is a screen that moved under
    // /app/services/forge/<software>/. Redirect so an old bookmark or an
    // emailed link lands on the real page instead of a generic stub.
    const moved = LEGACY_FORGE_ROUTES[service.key];
    if (moved) return <Navigate to={moved} replace />;
  }

  if (service.section === 'OLIVER') {
    let oliverPage: React.ReactNode = null;
    switch (service.key) {
      case 'oliver_dashboard': oliverPage = <OliverDashboardPage />; break;
      case 'oliver_job_board': oliverPage = <OliverJobBoardPage />; break;
      case 'oliver_jobs_archive': oliverPage = <OliverJobsArchivePage />; break;
      case 'oliver_schedule': oliverPage = <OliverSchedulePage />; break;
      case 'oliver_dispatch': oliverPage = <OliverDispatchPage />; break;
      case 'oliver_coverage': oliverPage = <OliverCoveragePage />; break;
      case 'oliver_app_versions': oliverPage = <OliverAppVersionsPage />; break;
      case 'oliver_workers': oliverPage = <OliverWorkersPage />; break;
      // Decision D6: OLIVER > Team > Pay estimate moved to STELLA > Payroll > Start a payroll run; the old address
      // (bookmarks, the OLIVER row, the Tour's links) lands there with its ?start= kept.
      case 'oliver_pay_estimate': oliverPage = <PayEstimateMoved />; break;
      case 'oliver_crew_performance': oliverPage = <OliverCrewPerformancePage />; break;
      case 'oliver_contacts': oliverPage = <OliverContactsPage />; break;
      case 'oliver_customer_import': oliverPage = <OliverCustomerImportPage />; break;
      case 'oliver_service_requests': oliverPage = <OliverServiceRequestsPage />; break;
      case 'oliver_booking': oliverPage = <OliverBookingPage />; break;
      case 'oliver_quotes': oliverPage = <OliverQuotesProposalsPage />; break;
      case 'oliver_invoices': oliverPage = <OliverInvoicesPage />; break;
      case 'oliver_payments': oliverPage = <OliverPaymentsPage />; break;
      case 'oliver_recurring': oliverPage = <OliverRecurringPage />; break;
      case 'oliver_messages': oliverPage = <OliverMessagesPage />; break;
      case 'oliver_notifications': oliverPage = <OliverNotificationsPage />; break;
      case 'oliver_reports': oliverPage = <OliverReportsPage />; break;
      case 'oliver_activity_log': oliverPage = <OliverActivityLogPage />; break;
      case 'oliver_settings': oliverPage = <OliverSettingsPage />; break;
      case 'oliver_templates': oliverPage = <OliverTemplateLibraryPage />; break;
      case 'oliver_catalog': oliverPage = <OliverServiceCatalogPage />; break;
      case 'oliver_categories': oliverPage = <OliverCategoriesPage />; break;
      case 'oliver_service_categories': oliverPage = <OliverServiceCategoriesPage />; break;
      case 'oliver_workflow_settings': oliverPage = <OliverWorkflowSettingsPage />; break;
      case 'oliver_billing_overview': oliverPage = <OliverBillingOverviewPage />; break;
      case 'oliver_reminders': oliverPage = <OliverRemindersPage />; break;
      case 'oliver_onboarding': oliverPage = <OliverOnboardingPage />; break;
      case 'oliver_team_access': oliverPage = <OliverTeamAccessPage />; break;
      case 'oliver_locations': oliverPage = <OliverLocationsPage />; break;
      case 'oliver_coupons': oliverPage = <OliverCouponsPage />; break;
      case 'oliver_insights': oliverPage = <OliverInsightsPage />; break;
      case 'oliver_projects': oliverPage = <OliverProjectsPage />; break;
      case 'oliver_disputes': oliverPage = <OliverDisputesPage />; break;
      case 'oliver_proposals': oliverPage = <OliverProposalsPage />; break;
      case 'oliver_usage': oliverPage = <OliverUsagePage />; break;
      case 'oliver_fees': oliverPage = <OliverFeesPage />; break;
      case 'oliver_portal_domains': oliverPage = <OliverPortalDomainsPage />; break;
      case 'oliver_portals_hub': oliverPage = <OliverPortalsHubPage />; break;
      // v1.0 additions
      case 'oliver_workflow_templates': oliverPage = <OliverWorkflowTemplatesPage />; break;
      case 'oliver_job_offers': oliverPage = <OliverJobOffersPage />; break;
      case 'oliver_support_tickets': oliverPage = <OliverSupportTicketsPage />; break;
      case 'oliver_time_tracking': oliverPage = <OliverTimeTrackingPage />; break;
      // F-116 — Expenses moved to STELLA and rebuilt as the Ledger. The 0.1.0
      // Expenses MLP is retired; deep links to the deprecated oliver_expenses
      // route redirect to the STELLA Transactions ledger.
      case 'oliver_expenses': return <Navigate to="/app/services/stella_ledger_transactions" replace />;
      case 'oliver_reschedule_requests': oliverPage = <OliverRescheduleRequestsPage />; break;
      case 'oliver_quote_options': oliverPage = <OliverQuoteOptionsPage />; break;
      case 'oliver_territories': oliverPage = <OliverTerritoriesPage />; break;
      case 'oliver_sla_policies': oliverPage = <OliverSlaPoliciesPage />; break;
      case 'oliver_job_costing': oliverPage = <OliverJobCostingPage />; break;
      case 'oliver_argus': oliverPage = <OliverArgusPage />; break;
      case 'oliver_payouts': oliverPage = <OliverPayoutsPage />; break;
      // v5.x IA Insights architecture
      case 'oliver_ia_insights_health':
      case 'oliver_ia_insights_trends':
      case 'oliver_ia_insights_reports':
      case 'oliver_ia_insights_intelligence': oliverPage = <OliverIAInsights />; break;
      case 'oliver_ia_insights_office_plan': oliverPage = <ManagerPlanPage m={managerOfPage(serviceKey)!} />; break;
    }
    if (oliverPage) {
      return (
        <PageErrorBoundary scope={`oliver/${service.key}`}>
          <Suspense fallback={<RouteLoading />}>{oliverPage}</Suspense>
        </PageErrorBoundary>
      );
    }
  }

  // ARGUS routes — handled here so the page is reachable regardless of which
  // product section a tenant is currently inside.
  // ARGUS Insights (23 Oct 2026): Health is the home (Business Pulse first,
  // every product's areas), Trends and Cross-Platform hold its areas, and
  // argus_ia_insights is its catalogue. argus_intelligence / argus_cross_channel
  // redirect to Cross-Platform above (insightsRedirect).
  if (service.key === 'argus_health' || service.key === 'argus_trends' || service.key === 'argus_cross_platform' || service.key === 'argus_ia_insights') {
    return (
      <PageErrorBoundary scope={`argus/${service.key}`}>
        <Suspense fallback={<RouteLoading />}><ArgusIAInsights /></Suspense>
      </PageErrorBoundary>
    );
  }
  // ARGUS → Workflows (2026-10-07, chat workflows contract §F.2). Replaced the
  // P0-7 observe page; the legacy key still lands here for old bookmarks.
  if (service.key === 'argus_workflows' || service.key === 'argus_workflow_automations') {
    return <Suspense fallback={<RouteLoading />}><ArgusWorkflowsPage /></Suspense>;
  }
  // ARGUS → Automations (flow phase 3 fix round): was the Automations tab on Workflows.
  if (service.key === 'argus_automations') {
    return <Suspense fallback={<RouteLoading />}><ArgusAutomationsPage /></Suspense>;
  }
  // Settings → ARGUS — links to Agents, Workflows and the usage plan.
  if (service.key === ARGUS_SETTINGS_KEY) {
    return (
      <PageErrorBoundary scope={`argus/${service.key}`}>
        <Suspense fallback={<RouteLoading />}><ArgusSettingsPage /></Suspense>
      </PageErrorBoundary>
    );
  }
  // ARGUS → ARGUS AI: the AI assistant (agents phase B; renamed 21 Oct 2026, the key is unchanged so old links land here).
  if (service.key === ARGUS_AI_KEY) {
    return (
      <PageErrorBoundary scope={`argus/${service.key}`}>
        <Suspense fallback={<RouteLoading />}><AskArgusPage /></Suspense>
      </PageErrorBoundary>
    );
  }
  // Settings > IDA > Agents > ARION / SPARK / OLIVER / STELLA / ARGUS (the Overview, argus_agents,
  // is Settings > IDA > Agents since 11 Nov 2026: redirected above).
  const agentPage = agentFromServiceKey(service.key);
  if (agentPage) {
    // Each role has its own page since 31 Oct 2026 (SCOPE_ARGUS_NAVIGATION): an
    // address that names no role (an old menu row, an alert, an email) lands
    // on the role it names (?job=), else the agent's first role; STELLA's on
    // the Overview.
    const roleTarget = agentPageRedirect(agentPage, search);
    if (roleTarget) return <Navigate to={roleTarget} replace />;
    return (
      <PageErrorBoundary scope={`argus/${service.key}`}>
        <Suspense fallback={<RouteLoading />}><ArgusAgentPage key={`${agentPage}:${new URLSearchParams(search).get('role')}`} agent={agentPage} /></Suspense>
      </PageErrorBoundary>
    );
  }

  if (service.section === 'LUMEN') {
    let sparkPage: React.ReactNode = null;
    switch (service.key) {
      case 'spark_overview': sparkPage = <SparkOverviewPage />; break;
      case 'spark_contacts': sparkPage = <SparkContactsPage />; break;
      case 'spark_lists': sparkPage = <SparkListsPage />; break;
      case 'spark_segments': sparkPage = <SparkSegmentsPage />; break;
      case 'spark_campaigns': sparkPage = <SparkCampaignsPage />; break;
      case 'spark_forms': sparkPage = <SparkFormsPage />; break;
      // F-CS.6 — named-task admin (lumen.spark_task)
      case 'spark_tasks': sparkPage = <SparkTasksPage />; break;
      // Unified Lead Inbox (2026-06-25). `spark_lead_inbox` is the new canonical
      // key the SubNav points at; `spark_leads` is back-compat for old links
      // and ARGUS intents — both render the same tabbed page (default tab = inbox).
      case 'spark_lead_inbox':
      case 'spark_leads': sparkPage = <SparkLeadInboxPage />; break;
      // Intake connectors (G-2) — the Lead sources page beside the inbox.
      case 'spark_lead_sources': sparkPage = <SparkLeadSourcesPage />; break;
      // Find leads (2 Nov 2026): New B2B Lead Search and Search Profiles as two tabs.
      case 'spark_leadgen_new': sparkPage = <SparkFindLeadsPage />; break;
      case 'spark_intelligence': sparkPage = <SparkIntelligencePage />; break;
      case 'spark_contact_scoring': sparkPage = <SparkContactScoringPage />; break;
      case 'spark_usage': sparkPage = <SparkUsagePage />; break;
      case 'spark_usage_report': sparkPage = <SparkUsageReportPage />; break;
      // SPARK Pro
      case 'spark_pipelines': sparkPage = <SparkPipelinesPage />; break;
      case 'spark_deals': sparkPage = <SparkDealsPage />; break;
      // Sales & Leads menu (2 Nov 2026): Sales > Proposals, and the forecast
      // report opened from Deals > Full report.
      case 'spark_sales_quote_tracking': sparkPage = <SparkProposalsPage />; break;
      // Property Maps (3 Nov 2026): the saved maps and Map a property.
      case 'spark_sales_property_measure': sparkPage = <SparkPropertyMapsPage />; break;
      case 'spark_sales_forecast': sparkPage = <SparkForecastReportPage />; break;
      case 'spark_nps': sparkPage = <SparkNpsPage />; break;
      case 'spark_qr_codes': sparkPage = <SparkQrCodesPage />; break;
      case 'spark_referrals': sparkPage = <SparkReferralsPage />; break;
      case 'spark_newsletter': sparkPage = <SparkNewsletterPage />; break;
      case 'spark_calendar': sparkPage = <SparkCalendarPage />; break;
      // SPARK Business
      case 'spark_landing_pages': sparkPage = <SparkLandingPagesPage />; break;
      case 'spark_reviews': sparkPage = <SparkReviewsPage />; break;
      case 'spark_accounts': sparkPage = <SparkAccountsPage />; break;
      // Insights
      case 'spark_insights': sparkPage = <SparkInsightsPage />; break;
      case 'spark_activity_stream': sparkPage = <SparkActivityStreamPage />; break;
      case 'spark_health_score': sparkPage = <SparkHealthScorePage />; break;
      case 'spark_dashboards': sparkPage = <SparkDashboardsPage />; break;
      case 'spark_conversations': sparkPage = <SparkConversationsPage />; break;
      case 'spark_analytics_reports': sparkPage = <SparkAnalyticsReportsPage />; break;
      case 'spark_contact_bulk': sparkPage = <SparkContactBulkPage />; break;
      // v1.0 additions
      case 'spark_approvals': sparkPage = <SparkApprovalsPage />; break;
      // SP-6 — orphaned pre-unification routes redirect to their canonical
      // replacements so old deep links land somewhere sensible instead of a
      // dead page. Process-flow phase 3 (2026-10-15): the old automation
      // builder (SparkAutomationModal) is deleted, so its deep link opens
      // Journeys, where journeys are built on the one flow engine.
      case 'spark_email_templates': sparkPage = <SparkTemplatesPage />; break;
      case 'spark_automation_builder': sparkPage = <SparkJourneyBuilderPage />; break;
      case 'spark_deliverability': sparkPage = <SparkDeliverabilityPage />; break;
      case 'spark_ab_tests': sparkPage = <SparkAbTestsPage />; break;
      // Back-compat for the pre-unification routes. Render the unified Lead
      // Inbox page with the matching tab pre-selected so old deep links land
      // on the right surface. The standalone SparkLeadSuppressionPage /
      // SparkTerritoriesPage files are retained for now as a safety net but
      // are no longer mounted by the router.
      case 'spark_lead_suppression': sparkPage = <SparkLeadInboxPage initialTab="suppressed" />; break;
      case 'spark_lead_territories': sparkPage = <SparkLeadInboxPage initialTab="territories" />; break;
      case 'spark_autotag_rules': sparkPage = <SparkAutoTagRulesPage />; break;
      case 'spark_competitor_watch': sparkPage = <SparkCompetitorWatchPage />; break;
      case 'spark_scoring_rules': sparkPage = <SparkScoringRulesPage />; break;
      case 'spark_routing_rules': sparkPage = <SparkRoutingRulesPage />; break;
      // Sept-A F5 — spark_attribution redirects before the catalog lookup
      // (see ServiceRouterInner top); no case needed here.
      case 'spark_stella': sparkPage = <SparkStellaPage />; break;
      case 'spark_scheduled_reports': sparkPage = <SparkScheduledReportsPage />; break;
      case 'spark_audience_sync': sparkPage = <SparkAudienceSyncPage />; break;
      case 'spark_journey_builder': sparkPage = <SparkJourneyBuilderPage />; break;
      case 'spark_call_list': sparkPage = <SparkCallListPage />; break;
      case 'spark_tracking': sparkPage = <SparkTrackingPage />; break;
      case 'spark_sender_domains': sparkPage = <SparkSenderDomainsPage />; break;
      // SPARK Composer v1.1 (2026-06-24)
      // 2026-09-01 — both keys render the merged page. spark_sender_domains is
      // kept only so older links, tours and help entries do not 404.
      case 'spark_senders': sparkPage = <SparkSenderDomainsPage />; break;
      case 'spark_signatures': sparkPage = <SparkSignaturesPage />; break;
      case 'spark_onboarding': sparkPage = <SparkOnboardingPage />; break;
      case 'spark_account_profile': sparkPage = <SparkAccountProfilePage />; break;
      case 'spark_templates': sparkPage = <SparkTemplatesPage />; break;
      // The lead rules library (scoring, routing, auto-tag): a knob listed on
      // ARGUS -> Workflows -> Automations.
      case 'spark_rules': sparkPage = <SparkLeadRulesPage />; break;
      case 'spark_api_keys': sparkPage = <SparkApiKeysPage />; break;
      case 'spark_sms_templates': sparkPage = <SparkSmsTemplatesPage />; break;
      case 'spark_sms_campaigns': sparkPage = <SparkSmsCampaignsPage />; break;
      case 'spark_contact_import': sparkPage = <SparkContactImportPage />; break;
      case 'spark_secrets': sparkPage = <SparkSecretsPage />; break;
      case 'spark_audit_log': sparkPage = <SparkAuditLogPage />; break;
      case 'spark_calendar_sync': sparkPage = <SparkCalendarSyncPage />; break;
      case 'spark_anomaly_alerts': sparkPage = <SparkAnomalyAlertsPage />; break;
      case 'spark_template_i18n': sparkPage = <SparkTemplateI18nPage />; break;
      case 'spark_contact_360': sparkPage = <SparkContact360Page />; break;
      case 'spark_contact_merge': sparkPage = <SparkContactMergePage />; break;
      case 'spark_saved_searches': sparkPage = <SparkSavedSearchesPage />; break;
      case 'spark_quiet_hours': sparkPage = <SparkQuietHoursPage />; break;
      case 'spark_customer_lifecycle': sparkPage = <SparkCustomerLifecyclePage />; break;
      case 'spark_nps_schedules': sparkPage = <SparkNpsSchedulesPage />; break;
      case 'spark_custom_fields': sparkPage = <SparkCustomFieldsPage />; break;
      case 'spark_config_backup': sparkPage = <SparkConfigBackupPage />; break;
      // v5.x IA Insights architecture
      case 'spark_ia_insights_health':
      case 'spark_ia_insights_trends':
      case 'spark_ia_insights_reports':
      case 'spark_ia_insights_intelligence': sparkPage = <SparkIAInsights />; break;
      case 'spark_ia_insights_growth_plan': sparkPage = <ManagerPlanPage m={managerOfPage(serviceKey)!} />; break;
      case 'spark_service_category': sparkPage = <SparkServiceCategoryPage />; break;
      case 'spark_form_builder': sparkPage = <SparkFormBuilderPage />; break;
      case 'spark_realtime_metrics': sparkPage = <SparkRealtimeMetricsPage />; break;
      case 'spark_api_reference': sparkPage = <SparkApiReferencePage />; break;
      case 'spark_engine_docs': sparkPage = <SparkEngineDocsPage />; break;
      case 'spark_smoke_test': sparkPage = <SparkSmokeTestPage />; break;
      // Backward compat aliases for old lumen_* keys
      case 'lumen_overview': sparkPage = <SparkOverviewPage />; break;
      case 'lumen_contacts': sparkPage = <SparkContactsPage />; break;
      case 'lumen_campaigns': sparkPage = <SparkCampaignsPage />; break;
      case 'lumen_leads': sparkPage = <SparkLeadInboxPage />; break;
      default: break;
    }
    if (sparkPage) {
      return (
        <PageErrorBoundary scope={`spark/${service.key}`}>
          <Suspense fallback={<RouteLoading />}>{sparkPage}</Suspense>
        </PageErrorBoundary>
      );
    }
  }

  if (service.section === 'CONSULTING') {
    let consultingPage: React.ReactNode = null;
    switch (service.key) {
      // F-140 — Consulting dispatch. NOTE: consulting_workspace / _tickets /
      // _projects / _onboard_client / _documents are intercepted by the
      // CONSULTING_FOUNDER_RELOCATIONS table at the top of this component
      // (founders → /app/admin/consulting/*; non-founders → /overview),
      // so they never reach this switch.
      // 2026-08-29 — clients are OFF the legacy surface entirely. Rolling In
      // It's owner was living on these pages (Overview + Deliverables nav, no
      // Service Requests, a dead intake-submissions call erroring the page)
      // because the 2026-06-29 relocation only intercepted the five founder
      // keys and left the client keys serving the pre-rework pages. Every
      // client entry point (FeatureLocked link, old bookmarks, stale nav)
      // now lands on the real client surface at /app/consulting/*.
      case 'consulting_overview':
        if (!effectiveIsFounder) return <Navigate to={clientConsultingRedirect('consulting_overview', CONSULTING_CLIENT_V2)} replace />;
        consultingPage = <ConsultingWorkOverviewPage />;
        break;
      case 'consulting_deliverables':
        if (!effectiveIsFounder) return <Navigate to={clientConsultingRedirect('consulting_deliverables', CONSULTING_CLIENT_V2)} replace />;
        consultingPage = <ConsultingDeliverablesPage />;
        break;
      case 'consulting_calendar':
        if (!effectiveIsFounder) return <Navigate to={clientConsultingRedirect('consulting_calendar', CONSULTING_CLIENT_V2)} replace />;
        consultingPage = <ConsultingCalendarPage />;
        break;
      // Founder-only utility surfaces (still accessible by URL)
      case 'consulting_access_log':
        if (!effectiveIsFounder) return <Navigate to={clientConsultingRedirect('consulting_access_log', CONSULTING_CLIENT_V2)} replace />;
        consultingPage = <ConsultingAccessLogPage />;
        break;
      // Legacy "Build Your X" per-engagement task/deliverable pages —
      // forwarded to the relocated Requests Board (founder admin). The
      // CONSULTING_FOUNDER_RELOCATIONS table only matches the canonical
      // consulting_tickets key, so we redirect explicitly here for the
      // legacy aliases that still exist in old emails / saved links.
      case 'consulting_brand_tasks':
      case 'consulting_brand_deliverables':
      case 'consulting_foundation_tasks':
      case 'consulting_foundation_deliverables':
      case 'consulting_clarity_tasks':
      case 'consulting_clarity_deliverables':
      case 'consulting_engine_tasks':
      case 'consulting_engine_deliverables':
        return effectiveIsFounder
          ? <Navigate to="/app/admin/consulting/requests" replace />
          : <Navigate to="/app/consulting/requests" replace />;
      default: break;
    }
    if (consultingPage) {
      return (
        <PageErrorBoundary scope={`consulting/${service.key}`}>
          <Suspense fallback={<RouteLoading />}>{consultingPage}</Suspense>
        </PageErrorBoundary>
      );
    }
  }

  // MY_BRAND dispatch block REMOVED 2026-06-22 — Q4 2026 deferred product.
  // Page files under src/pages/myBrand/* are intentionally kept on disk
  // for the eventual build, but unreachable from nav and not registered
  // in serviceCatalog any more so this branch is unreachable.

  return <GenericServicePage service={service} status={status} />;
}

function GenericServicePage({ service, status }: { service: PortalService; status: ServiceStatus }) {
  const title = status === 'coming_soon' ? 'Coming soon' : status === 'not_subscribed' ? 'Not subscribed yet' : service.displayName;
  const body =
    status === 'coming_soon'
      ? 'This surface is planned but not available yet in your portal.'
      : status === 'not_subscribed'
        ? `This feature is available for ${BRAND.platformName} clients but has not been added to your subscription yet.`
        : 'This area will surface read-only views from the underlying service once the module is implemented.';

  return (
    <div className="flex flex-col gap-4 p-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{service.displayName}</h1>
        <p className="mt-1 text-sm text-slate-600">{service.description}</p>
      </div>
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">{body}</p>
      </div>
    </div>
  );
}


/**
 * Public ServiceRouter. Renders the real page, and when the tenant's plan
 * doesn't include it, greys that page out behind a FeatureLocked card.
 *
 * Kept as a wrapper so the ~500-line section switch below stays untouched —
 * it has many return points, and threading a "locked" flag through all of
 * them would be far more fragile than composing at the boundary.
 */
export function ServiceRouter() {
  const { serviceKey } = useParams<{ serviceKey: string }>();
  const { search: movedSearch } = useLocation();
  // 16 Nov 2026: STELLA's Custom Reporting is FORGE's IDA Visual Analytics & Custom Reports, gated by
  // FORGE now, so an old STELLA address moves BEFORE STELLA's product gate and plan wall judge it
  // (a business without STELLA must still reach the FORGE page and its own answer there).
  const customReportsMoved = movedCustomReportTarget(serviceKey, movedSearch);
  if (customReportsMoved) return <Navigate to={customReportsMoved} replace />;
  // Resolve the tier + add-ons of the PRODUCT this route belongs to. Until
  // the 2026-08-21 pricing rework only SPARK carried rules, so the guard read
  // the SPARK tier for everything; OLIVER (Invoicing) and ARION (SEO add-on)
  // rules would have been judged against the wrong subscription. Hooks run
  // unconditionally — non-gated products resolve but are never applied.
  const product = productOfServiceKey(serviceKey);
  // The tier wall (menu and route judge one plan) lives in PlanWall since
  // 2026-10-11, so a page mounted on its own route goes through it too.

  // SCOPE_ACCESS_FOLLOWS_SUBSCRIPTION_2026-10-07 §4.2 — the PRODUCT gate
  // (ProductGate) sits OUTSIDE the tier check: a product that is decided off
  // shows the off notice whatever the tier says. Undecided stays open; the
  // product's own plan page (<product>_usage) is never closed.
  return (
    <ProductGate product={product} serviceKey={serviceKey}>
      <PlanWall serviceKey={serviceKey}>
        <ServiceRouterInner />
      </PlanWall>
    </ProductGate>
  );
}
