import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppStateProvider } from './app/AppState';
// THE brand kit, one fetch for the whole shell. Inside AppStateProvider
// because it needs the active business; outside Routes so a save in Brand
// Identity repaints every builder on screen without a reload
// (BUILDER_PLATFORM_SCOPE_2026-09-15 §2, step 0).
import { BrandKitProvider } from './brand/BrandKitProvider';
// D-154 — the signed-in person's own switches (Tutorials). One fetch for the
// whole shell, inside AppStateProvider because it needs the active business,
// and outside Routes so turning "Builder tips" on in Settings reaches the next
// builder that opens without a reload.
import { PreferencesProvider } from './prefs/PreferencesProvider';

import { LandingPage } from './pages/LandingPage';
import { DEV_AUTH } from './lib/devAuth';
import { AuthCallbackPage } from './pages/AuthCallbackPage';
// Connect your AI's consent page (16 Nov 2026, walks/MOCKUP_CONNECT_YOUR_AI_2026-11-10.html step 2).
import { ConnectYourAiAuthorizePage } from './pages/connectYourAi/ConnectYourAiAuthorizePage';
import { AUTHORIZE_PATH, PENDING_KEY } from './lib/connectYourAi';
// F3 — Scope Change Revisions public surface (no auth, token IS the auth).
import { PublicRevisionPage } from './pages/public/PublicRevisionPage';
import { PublicFormPage } from './pages/public/PublicFormPage';
// STELLA Payroll's old public "Your pay" address: folded into the crew app's Pay tab (decision D5), so it redirects there.
import { YourPayPage } from './pages/public/YourPayPage';
import { PublicFeesPage } from './pages/public/PublicFeesPage';
// ARION Free: Report this site (MOCKUP_FREE_SITES screen 3, approved 16 Nov 2026). Public, no sign-in.
import { ReportSitePage } from './pages/public/ReportSitePage';
// The agency platform's Create your agency (MOCKUP_AGENCY_PLATFORM_2026-11-10 screen 2).
import { AgencyStartPage } from './pages/agency/AgencyStartPage';
import { PublicProposalPage } from './pages/public/PublicProposalPage';
import { BusinessCardPublicPage } from './pages/public/BusinessCardPublicPage';

import { AppGate } from './app/AppGate';
import { IdleLogout } from './components/IdleLogout';
import { AppLayout } from './components/AppLayout';

import { OverviewPage } from './pages/OverviewPage';
import { ServiceRouter } from './pages/ServiceRouter';

import { ProfileViewPage } from './pages/ProfileViewPage';
import { ProfilePage } from './pages/ProfilePage';

import { SettingsViewPage } from './pages/SettingsViewPage';
import { SettingsEditPage } from './pages/SettingsEditPage';
import { TenantSettings } from './pages/settings/TenantSettings';
import { PersonalSettings } from './pages/settings/PersonalSettings';
import {
  SettingsHubPage,
  BusinessProfileSettingsPage,
  PlanPricingSettingsPage,
  TeamMembersSettingsPage,
  IntegrationsSettingsPage,
  DataPrivacySettingsPage,
  IdaLearningSettingsPage,
  CloseAccountSettingsPage,
} from './pages/settings/SettingsRoutes';
import { BrandIdentityPage } from './pages/settings/BrandIdentityPage';
import { YourBusinessPage } from './pages/settings/YourBusinessPage';
import { ResponderSettingsPage } from './pages/settings/ResponderSettingsPage';
// F-79 per-tenant custom email sender domain (task #116).
import { SenderDomainPage } from './pages/settings/SenderDomainPage';
import { UsagePlanPage } from './pages/settings/UsagePlanPage';
// §4.8 — the client's own Phone & texting page, and the carrier form behind it.
import { PhoneTextingSettingsPage } from './pages/settings/PhoneTextingSettingsPage';
import { PhoneRegistrationPage } from './pages/settings/PhoneRegistrationPage';
import { ArgusMarginPage } from './pages/admin/ArgusMarginPage';
import { PlatformAdminPage } from './pages/PlatformAdminPage';
import { ArionOnboardExistingPage } from './pages/admin/ArionOnboardExistingPage';
import { AdminLeadgenPage } from './pages/admin/AdminLeadgenPage';
// G5-S8 (CRITICAL_DEFECTS_SCOPE_2026-06-30) — Founder-only Infra Health snapshot.
// Reads /admin/infra-health/summary from oliver-api. Warns when ADR-001/002
// trigger thresholds are crossed.
import { InfraHealthPage } from './pages/admin/InfraHealthPage';

// NEW: SPARK pricing page route
import { SparkPricingPage } from './pages/spark/SparkPricingPage';

// #77 — Proposal Templates. Explicit route because the desired URL

// Tenant contact-intelligence weight tuning page. Lives at a dedicated
// /app/spark/contact-scoring route (rather than the service-key router)
// because it's a tenant-level settings surface, not a feature page.
import { SparkContactScoringPage } from './pages/spark/SparkContactScoringPage';

// SPARK Lead Gen V1 (F-150/F-163) — dedicated routes because the job page
// takes an :id path param that doesn't fit the service-key router.
import { SparkLeadGenNewPage } from './pages/spark/SparkLeadGenNewPage';
import { SparkLeadGenJobPage } from './pages/spark/SparkLeadGenJobPage';
import SparkLeadGenTermsPage from './pages/spark/SparkLeadGenTermsPage';
import SparkCustomerFlowPage from './pages/spark/SparkCustomerFlowPage';
import SparkSyncIssuesPage from './pages/spark/SparkSyncIssuesPage';
// 1 Nov 2026: Help is the How To read-through; Settings > Tutorials holds the switches
// again; the header's Help dropdown launches every Tour and Self Guided.
import HelpPage from './pages/help/HelpPage';
import SettingsTutorialsPage from './pages/settings/SettingsTutorialsPage';
import HowToPage from './pages/help/HowToPage';
import DocumentationPage from './pages/help/DocumentationPage';

// Platform admin: team access (role + product gating)
import { PlatformTeamAccess } from './pages/settings/PlatformTeamAccess';

// Public pricing / signup flow (was /signup, renamed to /pricing 2026-05-20)
import { SignupPage as PricingPage } from './pages/signup/SignupPage';
import { OnboardingFlow } from './pages/signup/OnboardingFlow';
import { ProvisioningStatus } from './pages/signup/ProvisioningStatus';
import { WelcomePage } from './pages/signup/WelcomePage';

// In-app add-site flow
import { AddSiteFlow } from './pages/sites/AddSiteFlow';
import { AddWebsiteFlow } from './pages/sites/AddWebsiteFlow';
import { SiteProvisioningStatus } from './pages/sites/SiteProvisioningStatus';

// Task #257 — Tenant Workspace page. Founder lands here after Save & Finish.
// Lives outside the service-key router because it carries a :tenantId path
// param that doesn't fit ServiceRouter's /services/:serviceKey shape.
import { ConsultingTenantWorkspacePage } from './pages/consulting/ConsultingTenantWorkspacePage';

// F4 (Consulting Rework 2026-06-25) — Client-facing intake form player.
// Lives outside the service-key router because it carries a :submissionId
// path param. Client lands here from a SPARK email link after the founder
// hits "Send Intake" on a project.
import { ConsultingIntakeFormPage } from './pages/consulting/ConsultingIntakeFormPage';
import { ForgeSoftwareRouter } from './pages/forge/ForgeSoftwareRouter';
import { LegacyForgeRedirect } from './pages/forge/LegacyForgeRedirect';
import { ForgeCustomReportsRoute } from './pages/forge/ForgeCustomReportsRoute';

// Consultant workspace entry — captures /c/:tid → sessionStorage → /app.
import { ConsultantWorkspaceEntry } from './app/ConsultantWorkspaceEntry';

// 2026-06-29 — Founder-side consulting routes relocated under /app/admin/consulting/*.
// Old /app/services/consulting_{workspace,tickets,projects,onboard_client,documents}
// paths still resolve through ServiceRouter, which 301s founders here and 404s
// non-founders (see ServiceRouter consulting dispatch). RequireFounderRoute
// gates every child so clients who land here directly get bounced to /overview.
import { RequireFounderRoute } from './app/RequireFounderRoute';
import { RequireAgencyWorkspaceRoute } from './app/RequireAgencyWorkspaceRoute';
// Lead Gen's SEARCH surfaces are gated by the server's allow-list, not by who
// you are (SPARK pack 1). The founder's Lead Gen ADMIN below keeps
// RequireFounderRoute — that one really is internal tooling.
import { RequireLeadgenRoute } from './app/RequireLeadgenRoute';
import { ProductGate } from './components/ProductGate';
import { WEBHOOKS_GATE_KEY, WEBHOOKS_PRODUCT } from './lib/argusWebhooks';
import { PlanWall } from './components/PlanWall';
import { lazy, Suspense, useEffect } from 'react';
import { useIsAuthenticated } from '@azure/msal-react';
// Each page file exports a default that matches the named export; using the
// default keeps these lazy() calls minimal and tree-shaker-friendly.
const ConsultingClientsPageAdmin = lazy(() => import('./pages/consulting/ConsultingClientsPage'));
// ARGUS > Connections > Webhooks (12 Nov 2026): SPARK's Webhooks and Webhook deliveries, moved.
const ArgusWebhooksPage = lazy(() => import('./pages/argus/ArgusWebhooksPage'));
// 16 Nov 2026: ARGUS > Connections > Integrations > Payroll (ARGUS payroll connections, approved mockup).
const ArgusPayrollPage = lazy(() => import('./pages/argus/ArgusPayrollPage'));
const IntegrationAppPage = lazy(() => import('./pages/argus/IntegrationAppPage'));
const ForgePlansPage = lazy(() => import('./pages/forge/ForgePlansPage'));
const ArgusConnectYourAiPage = lazy(() => import('./pages/argus/ArgusConnectYourAiPage'));
// 2026-07-24 — Service Requests rewired onto consulting.service_request (the
// 7-stage pipeline + OLIVER bridge). ConsultingTicketsBoardPage read the
// abandoned lumen.consulting_ticket fork (0 rows in prod) and is retired.
const ConsultingRequestsBoardPageAdmin = lazy(() => import('./pages/consulting/ConsultingWorkBoardPage'));
// Sept-A F7 — founder-only client-facing error log viewer.
const ErrorLogPageAdmin = lazy(() => import('./pages/admin/ErrorLogPage'));
// Business groups, phase 1 (11 Nov 2026): All businesses and Add a business to your group.
const WaitingOnReplyPage = lazy(() => import('./components/WaitingOnReply'));
const AllBusinessesPage = lazy(() => import('./pages/businesses/AllBusinessesPage'));
const AddBusinessPage = lazy(() => import('./pages/businesses/AddBusinessPage'));
// Foundation §3A3 — founder queue for ARION website change requests.
const SiteRequestsPageAdmin = lazy(() => import('./pages/admin/SiteRequestsPage'));
// IL-1 — the founder's Intelligence Layer card: can we trust the model yet,
// and what is it costing us. Read-only; LUMEN 403s non-founders on its own.
const IlLearningPageAdmin = lazy(() => import('./pages/admin/IlLearningPage'));
// 22 Oct 2026 — the website spam monitor (is the ALTCHA robot check enough?), founder only.
const SpamMonitorPageAdmin = lazy(() => import('./pages/admin/SpamMonitorPage'));
// ARION Free: Founder > Free websites (MOCKUP_FREE_SITES screen 4, approved 16 Nov 2026), founder only.
const FreeWebsitesPageAdmin = lazy(() => import('./pages/admin/FreeWebsitesPage'));
// Item 5.6 (MOCKUP_EMAIL_SENDING_LIMITS screens 4 and 5): IDA staff's Email senders.
const EmailSendersPageAdmin = lazy(() => import('./pages/admin/EmailSendersPage'));
// Business mailboxes: Platform admin > Mailboxes waiting (MOCKUP_BUSINESS_MAILBOXES screen 4, 16 Nov 2026), founder only.
const MailboxesWaitingPageAdmin = lazy(() => import('./pages/admin/MailboxesWaitingPage'));
// The agency platform (MOCKUP_AGENCY_PLATFORM_2026-11-10, 16 Nov 2026): Your brand, and Founder > Agencies.
const AgencyBrandPage = lazy(() => import('./pages/settings/AgencyBrandPage'));
const AgenciesPageAdmin = lazy(() => import('./pages/admin/AgenciesPage'));
// Agents across businesses — the founder's rollup, and the ONLY surface that
// shows what agent work costs us. LUMEN's /il/admin routes 403 non-founders
// on their own, so the route gate here is belt, not braces.
const AgentsAcrossBusinessesPageAdmin = lazy(() => import('./pages/admin/AgentsAcrossBusinessesPage'));
// Conversations 2 + 3 — every business's phone line, and the buttons that spend
// money on a carrier. Founder-only here AND founder-only in LUMEN, which fails
// closed: hiding the link is not what protects it.
const PhoneLinesPageAdmin = lazy(() => import('./pages/admin/PhoneLinesPage'));
const ConsultingProjectsPageAdmin = lazy(() => import('./pages/consulting/ConsultingProjectsPage'));
const ConsultingOnboardClientPageAdmin = lazy(() => import('./pages/consulting/ConsultingOnboardClientPageV2'));
const ConsultingDocumentLibraryPageAdmin = lazy(() => import('./pages/consulting/ConsultingDocumentLibraryPage'));

// 2026-06-29 — CLIENT-facing consulting surface. Mounts under
// /app/consulting/{projects,deliverables,requests} inside a thin
// ClientConsultingLayout that supplies the three-tab pill nav. No founder
// gating at this layer; each page does its own subscription/upsell checks
// where needed (Service Requests gates on Build Your Brand sub).
import { ClientConsultingLayout } from './components/consulting/ClientConsultingLayout';
import { LEADGEN_ENABLED } from './config/featureFlags';
import { FeatureUnavailable } from './components/FeatureUnavailable';
const ClientConsultingProjectsPage = lazy(() => import('./pages/consulting/ClientConsultingProjectsPage'));
const ClientConsultingDeliverablesPage = lazy(() => import('./pages/consulting/ClientConsultingDeliverablesPage'));
const ClientConsultingServiceRequestsPage = lazy(() => import('./pages/consulting/ClientConsultingServiceRequestsPage'));
// 17 Nov 2026 — the CLIENT side redesign (approved mockup), behind CONSULTING_CLIENT_V2.
import { ClientConsultingLayoutV2 } from './components/consulting/v2/ClientConsultingLayoutV2';
import { CONSULTING_CLIENT_V2 } from './config/featureFlags';
const ClientHomePageV2 = lazy(() => import('./pages/consulting/v2/ClientHomePage'));
const ClientRequestsPageV2 = lazy(() => import('./pages/consulting/v2/ClientRequestsPage'));
const ClientProjectsPageV2 = lazy(() => import('./pages/consulting/v2/ClientProjectsPage'));
const ClientProjectPageV2 = lazy(() => import('./pages/consulting/v2/ClientProjectPage'));
const ClientFilesPageV2 = lazy(() => import('./pages/consulting/v2/ClientFilesPage'));
const ClientAccessPageV2 = lazy(() => import('./pages/consulting/v2/ClientAccessPage'));

function AdminRouteLoading() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60, color: '#5A7A8A', fontSize: 13 }}>
      Loading…
    </div>
  );
}

/** The consent page keeps its address while the person signs in (AuthCallbackPage returns here; the
 *  page forgets it once it opens), then stands inside the sign-in gate without the app's rail, as the
 *  mockup draws it. Only kept while signed out, so a later sign-in never lands back here. */
function ConnectYourAiGate() {
  const { pathname, search } = useLocation();
  const signedIn = useIsAuthenticated() || DEV_AUTH;
  useEffect(() => {
    if (signedIn) return;
    try { sessionStorage.setItem(PENDING_KEY, `${pathname}${search}`); } catch { /* the request stays in the address */ }
  }, [signedIn, pathname, search]);
  return (
    <AppGate>
      <ConnectYourAiAuthorizePage />
    </AppGate>
  );
}

/** Redirect that preserves the original query string + hash. Used for the
 *  /signup → /pricing 301-style redirects so Stripe Checkout completion
 *  links like /signup/onboarding?session_id=cs_test_… still land on the
 *  onboarding flow with the session_id intact.
 */
function RedirectPreservingSearch({ to }: { to: string }) {
  const { search, hash } = useLocation();
  return <Navigate to={`${to}${search}${hash}`} replace />;
}

export function App() {
  return (
    <BrowserRouter>
      <AppStateProvider>
        <BrandKitProvider>
        <PreferencesProvider>
        <Routes>
          {/* Public routes. Under VITE_DEV_AUTH=1 the bare root goes straight
              into the app — the sign-in landing must never render in local dev
              (there is no CIAM locally; its button redirects to prod CIAM and
              the callback bounces). Build-time constant: prod is unaffected. */}
          <Route path="/" element={DEV_AUTH ? <Navigate to="/app/overview" replace /> : <LandingPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          {/* Connect your AI: the owner's own AI app sends them here to allow it (signed in, one business). */}
          <Route path={AUTHORIZE_PATH} element={<ConnectYourAiGate />} />

          {/* Public pricing / signup flow — unauthenticated end-to-end.
              Renamed from /signup to /pricing on 2026-05-20 per spec
              IA_Portal_GetStarted_PlanManagement_Spec_v1_0. Old /signup
              paths redirect to /pricing for any cached links. */}
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/pricing/onboarding" element={<OnboardingFlow />} />
          <Route path="/pricing/status" element={<ProvisioningStatus />} />
          {/* The payment fee numbers, no sign-in: the public pricing page's "See fees" (22 Oct 2026). */}
          <Route path="/fees" element={<PublicFeesPage />} />
          {/* Every free website's badge links here: "Report this site" (arion-api lib/freeSites/overlay.js). */}
          <Route path="/report-site" element={<ReportSitePage />} />
          {/* Create your agency (MOCKUP_AGENCY_PLATFORM_2026-11-10 screen 2, built 16 Nov 2026):
              getida.ai/agencies/ "Start your agency". Signs in first; off unless VITE_AGENCY_PLATFORM. */}
          <Route path="/agency/start" element={<AgencyStartPage />} />
          <Route path="/welcome" element={<WelcomePage />} />

          {/* F3 — Public revision page.  The token is a URL-safe hex
              string (NVARCHAR(80)) issued by oliver-api when the founder
              creates a draft revision.  No auth needed. */}
          <Route path="/p/revisions/:token" element={<PublicRevisionPage />} />

          {/* The customer's copy of a proposal or agreement. It renders the
              document with src/builder/render.ts — the SAME renderer the author
              edits on — so the page the customer signs is the page that was
              built. blocks_json used to be stored and served with no route
              anywhere in the Portal that read it. */}
          <Route path="/p/proposals/:token" element={<PublicProposalPage />} />

          {/* Public consulting form fill — no auth, public_token IS the auth.
              A prospect who isn't a tenant yet opens the emailed link, fills the
              form, and submits (mirrors /p/proposals). */}
          <Route path="/p/forms/:token" element={<PublicFormPage />} />

          {/* STELLA Payroll's old "Your pay" (decision 5, 7 Dec 2026) folded into the crew app's Pay tab (decision D5):
              both addresses redirect there (Gate D: src/lib/yourPayParity.ts, test/your-pay-folded-parity.test.mjs). */}
          <Route path="/p/your-pay" element={<YourPayPage />} />
          <Route path="/p/your-pay/:token" element={<YourPayPage />} />

          {/* Public Business Card page — no auth. The vCard QR encodes this URL;
              scanning opens the card. Brandon can also "Add to Home Screen" on
              his phone for a one-tap widget. */}
          <Route path="/card/:shortCode" element={<BusinessCardPublicPage />} />

          {/* 301-style redirects from the old /signup URLs.
              RedirectPreservingSearch keeps ?session_id=… so Stripe Checkout
              completion links continue to work. */}
          <Route
            path="/signup"
            element={<RedirectPreservingSearch to="/pricing" />}
          />
          <Route
            path="/signup/onboarding"
            element={<RedirectPreservingSearch to="/pricing/onboarding" />}
          />
          <Route
            path="/signup/status"
            element={<RedirectPreservingSearch to="/pricing/status" />}
          />

          {/* Authenticated app shell */}
          <Route
            path="/app"
            element={
              <AppGate>
                {/* Auto sign-out after 2h idle — authenticated area only. */}
                <IdleLogout />
                <AppLayout />
              </AppGate>
            }
          >
            {/* Default app route → overview */}
            <Route index element={<Navigate to="overview" replace />} />

            {/* Overview */}
            <Route path="overview" element={<OverviewPage />} />
            {/* Home > Needs you > Waiting on your reply: Conversations and Service Requests in one list (8 Dec 2026, Q5). */}
            <Route path="waiting-on-reply" element={<Suspense fallback={null}><WaitingOnReplyPage /></Suspense>} />

            {/* Business groups (approved mockup MOCKUP_BUSINESS_GROUP_2026-11-11): the top-bar
                business picker's All businesses, and Add a business to your group. */}
            <Route path="businesses" element={<Suspense fallback={null}><AllBusinessesPage /></Suspense>} />
            <Route path="businesses/add" element={<Suspense fallback={null}><AddBusinessPage /></Suspense>} />

            {/* Profile */}
            <Route path="profile" element={<ProfileViewPage />} />
            <Route path="profile/edit" element={<ProfilePage />} />

            {/* Settings — tenant-level. 2026-05-25: every setting now has
                its own URL (Phase 1A nav split). The hub page at /app/settings
                lists every setting as a tile; per-setting routes deep-link
                from the hamburger menu. /app/settings/all keeps the original
                tabbed UI reachable for back-compat. */}
            <Route path="settings" element={<SettingsHubPage />} />
            <Route path="settings/all" element={<TenantSettings />} />
            <Route path="settings/edit" element={<SettingsEditPage />} />
            <Route path="settings/business-profile" element={<BusinessProfileSettingsPage />} />
            {/* Foundation B — the ONE record every product and every agent reads. */}
            <Route path="settings/your-business" element={<YourBusinessPage />} />
            <Route path="settings/responder" element={<ResponderSettingsPage />} />
            <Route path="settings/brand-identity" element={<BrandIdentityPage />} />
            <Route path="settings/sender-domain" element={<SenderDomainPage />} />
            <Route path="settings/plan-pricing" element={<PlanPricingSettingsPage />} />
            <Route path="settings/team-members" element={<TeamMembersSettingsPage />} />
            {/* Your brand (MOCKUP_AGENCY_PLATFORM_2026-11-10 screen 5, 16 Nov 2026): an agency's own
                people, agency platform switched on; anyone else reads one sentence. */}
            <Route path="settings/brand" element={<Suspense fallback={null}><AgencyBrandPage /></Suspense>} />
            <Route path="settings/integrations" element={<IntegrationsSettingsPage />} />
            {/* Help (1 Nov 2026): the How To guides, every walkthrough and section written
                out. /app/help/docs lands on the list; an old How To address (/app/help/<id>)
                opens its section's guide. */}
            <Route path="help" element={<HelpPage />} />
            <Route path="help/docs" element={<DocumentationPage />} />
            <Route path="help/docs/:group" element={<DocumentationPage />} />
            <Route path="help/docs/:group/:section" element={<DocumentationPage />} />
            <Route path="help/:topicId" element={<HowToPage />} />
            {/* Settings > Tutorials (D-154): the switches, back on 1 Nov 2026. Tours and
                Walkthroughs were two pages for one job; both old addresses land here. */}
            <Route path="settings/tutorials" element={<SettingsTutorialsPage />} />
            <Route path="settings/tours" element={<Navigate to="/app/settings/tutorials" replace />} />
            <Route path="settings/walkthroughs" element={<Navigate to="/app/settings/tutorials" replace />} />
            <Route path="settings/data-privacy" element={<DataPrivacySettingsPage />} />
            {/* IDA Learning (16 Nov 2026): one switch, on by default; Help improve IDA's old address lands on it. */}
            <Route path="settings/ida-learning" element={<IdaLearningSettingsPage />} />
            <Route path="settings/help-improve-ida" element={<Navigate to="/app/settings/ida-learning" replace />} />
            <Route path="settings/close-account" element={<CloseAccountSettingsPage />} />
            <Route path="settings/usage-plan" element={<UsagePlanPage />} />
            {/* Settings → Usage plan replaced the ARGUS AI Data Plan screen (15 Oct): its old address lands there. */}
            <Route path="settings/argus-data-plan" element={<Navigate to="/app/settings/usage-plan" replace />} />
            <Route path="settings/phone-texting" element={<PhoneTextingSettingsPage />} />
            <Route path="settings/phone-texting/registration" element={<PhoneRegistrationPage />} />
            <Route path="admin/argus-margin" element={<ArgusMarginPage />} />

            {/* Platform admin (SUPER_ADMIN only — gear icon target).
                Stub for now; founder-only UI for cross-tenant ops, dead-tenant
                cleanup, schema migrations, etc. */}
            <Route path="admin" element={<PlatformAdminPage />} />
            <Route path="admin/onboard-arion-existing" element={<ArionOnboardExistingPage />} />
            {/* Hotfix B (2026-09-03): Lead Gen is live for the IA tenant ONLY until
                Brandon has verified real searches. RequireFounderRoute bounces
                everyone else to /app/overview; LUMEN 403s the job routes
                independently, so a direct API call can't bypass this. */}
            <Route path="admin/leadgen" element={<RequireFounderRoute />}>
              <Route index element={LEADGEN_ENABLED ? <AdminLeadgenPage /> : <FeatureUnavailable name="Lead Gen admin" />} />
            </Route>
            <Route path="admin/infra-health" element={<InfraHealthPage />} />

            {/* Sept-A F7 — founder-only client-facing error log (every 4xx/5xx
                across all four APIs; backend 403s non-founders independently). */}
            <Route path="admin/error-log" element={<RequireFounderRoute />}>
              <Route
                index
                element={
                  <Suspense fallback={<AdminRouteLoading />}>
                    <ErrorLogPageAdmin />
                  </Suspense>
                }
              />
            </Route>

            {/* Foundation §3A3 — the founder queue for website change requests.
                arion-api /admin/site-requests refuses non-founders on its own
                (middleware/requireFounder), so this guard is the UI half. */}
            <Route path="admin/site-requests" element={<RequireFounderRoute />}>
              <Route
                index
                element={
                  <Suspense fallback={<AdminRouteLoading />}>
                    <SiteRequestsPageAdmin />
                  </Suspense>
                }
              />
            </Route>

            {/* IL-1 — the Intelligence Layer instrument panel. LUMEN's
                /api/v1/il/admin routes 403 non-founders independently, so a
                direct API call can't bypass this either. */}
            <Route path="admin/mailboxes-waiting" element={<RequireFounderRoute />}>
              <Route
                index
                element={
                  <Suspense fallback={<AdminRouteLoading />}>
                    <MailboxesWaitingPageAdmin />
                  </Suspense>
                }
              />
            </Route>
            <Route path="admin/free-websites" element={<RequireFounderRoute />}>
              <Route
                index
                element={
                  <Suspense fallback={<AdminRouteLoading />}>
                    <FreeWebsitesPageAdmin />
                  </Suspense>
                }
              />
            </Route>
            <Route path="admin/email-senders" element={<RequireFounderRoute />}>
              <Route
                index
                element={
                  <Suspense fallback={<AdminRouteLoading />}>
                    <EmailSendersPageAdmin />
                  </Suspense>
                }
              />
              <Route
                path=":tenantId"
                element={
                  <Suspense fallback={<AdminRouteLoading />}>
                    <EmailSendersPageAdmin />
                  </Suspense>
                }
              />
            </Route>
            <Route path="admin/agencies" element={<RequireFounderRoute />}>
              <Route
                index
                element={
                  <Suspense fallback={<AdminRouteLoading />}>
                    <AgenciesPageAdmin />
                  </Suspense>
                }
              />
            </Route>
            <Route path="admin/spam-monitor" element={<RequireFounderRoute />}>
              <Route
                index
                element={
                  <Suspense fallback={<AdminRouteLoading />}>
                    <SpamMonitorPageAdmin />
                  </Suspense>
                }
              />
            </Route>
            <Route path="admin/il-learning" element={<RequireFounderRoute />}>
              <Route
                index
                element={
                  <Suspense fallback={<AdminRouteLoading />}>
                    <IlLearningPageAdmin />
                  </Suspense>
                }
              />
            </Route>

            {/* Agents across businesses. Same shape, same server-side gate:
                /api/v1/il/admin/agents/activity is founder-only and fails
                closed, so hiding the link is not what protects it. */}
            <Route path="admin/agents" element={<RequireFounderRoute />}>
              <Route
                index
                element={
                  <Suspense fallback={<AdminRouteLoading />}>
                    <AgentsAcrossBusinessesPageAdmin />
                  </Suspense>
                }
              />
            </Route>

            {/* Phone lines. The one page on this platform with a button that
                buys a carrier resource, so the same shape again and the same
                fail-closed gate on every endpoint behind it. */}
            <Route path="admin/phone-lines" element={<RequireFounderRoute />}>
              <Route
                index
                element={
                  <Suspense fallback={<AdminRouteLoading />}>
                    <PhoneLinesPageAdmin />
                  </Suspense>
                }
              />
            </Route>

            {/* 2026-06-29 — Founder-side Consulting relocated to /app/admin/consulting/*.
                RequireFounderRoute bounces non-founders to /app/overview. Old
                /app/services/consulting_{workspace,tickets,projects,onboard_client,documents}
                redirect founders here at the ServiceRouter level and 404 non-founders. */}
            {/* 16 Nov 2026 (MOCKUP_AGENCY_PLATFORM_2026-11-10 screen 3): with the agency
                platform switched on, an agency's own people get Clients, Work, Projects
                and Onboard client for their own clients (RequireAgencyWorkspaceRoute; the
                founder passes as before). The Document Library stays founder only. */}
            <Route path="admin/consulting" element={<RequireAgencyWorkspaceRoute />}>
              <Route index element={<Navigate to="clients" replace />} />
              <Route
                path="clients"
                element={
                  <Suspense fallback={<AdminRouteLoading />}>
                    <ConsultingClientsPageAdmin />
                  </Suspense>
                }
              />
              <Route
                path="requests"
                element={
                  <Suspense fallback={<AdminRouteLoading />}>
                    <ConsultingRequestsBoardPageAdmin />
                  </Suspense>
                }
              />
              <Route
                path="projects"
                element={
                  <Suspense fallback={<AdminRouteLoading />}>
                    <ConsultingProjectsPageAdmin />
                  </Suspense>
                }
              />
              <Route
                path="onboard-client"
                element={
                  <Suspense fallback={<AdminRouteLoading />}>
                    <ConsultingOnboardClientPageAdmin />
                  </Suspense>
                }
              />
              <Route path="document-library" element={<RequireFounderRoute />}>
                <Route
                  index
                  element={
                    <Suspense fallback={<AdminRouteLoading />}>
                      <ConsultingDocumentLibraryPageAdmin />
                    </Suspense>
                  }
                />
              </Route>
            </Route>

            {/* Personal account settings (hamburger menu items) */}
            <Route path="account" element={<PersonalSettings />} />

            {/* NEW: SPARK pricing page used by subscribe buttons */}
            <Route path="spark/pricing" element={<SparkPricingPage />} />

            {/* Tenant contact-intelligence weight tuning (6 sliders, sum=100).
                Lives outside the service-key router because it's a tenant-
                level settings surface (like spark/pricing) rather than a
                feature page. Also reachable via the spark_contact_scoring
                service-catalog entry which routes to the same component. */}
            {/* SCOPE_ACCESS_FOLLOWS_SUBSCRIPTION_2026-10-07 §4.2 — SPARK's own routes
                sit behind the same product gate as /app/services/spark_* (only
                spark/pricing, where SPARK is bought, stays open). */}
            {/* PlanWall: Contact Scoring is SPARK Business (matrix 3); this route used to skip the tier wall the catalog route applies. */}
            <Route path="spark/contact-scoring" element={<ProductGate product="spark"><PlanWall serviceKey="spark_contact_scoring"><SparkContactScoringPage /></PlanWall></ProductGate>} />

            {/* SPARK Lead Gen V1 (F-150/F-163) — search form, job progress,
                saved searches. The job page needs an :id path param so these
                live here instead of the service-key router. */}
            {/* Lead Gen LOCKED 2026-07-27 (LEADGEN_ENABLED=false) — taxonomy
                produces garbage keyword expansions. Direct-URL access shows a
                paused notice; nav entries are filtered in serviceCatalog. */}
            {/* SPARK pack 1 (2026-09-08): Hotfix B's "the IA tenant only" became an
                ALLOW-LIST on the server (LEADGEN_TENANT_ALLOWLIST), so one real
                client can run one real paid search while the blast radius stays
                one business. RequireLeadgenRoute asks LUMEN; LUMEN 403s the job
                routes independently, so a direct API call cannot bypass it. */}
            <Route path="spark/leadgen" element={<ProductGate product="spark"><RequireLeadgenRoute /></ProductGate>}>
              {/* 2026-09-04: "new" → "b2b_new" (there will be several lead gens: B2B, inbound, B2C, premium).
                  The old path redirects so bookmarks and the guided tour keep working. */}
              <Route path="new" element={<Navigate to="/app/spark/leadgen/b2b_new" replace />} />
              <Route path="b2b_new" element={LEADGEN_ENABLED ? <SparkLeadGenNewPage /> : <FeatureUnavailable name="Lead Gen" />} />
              <Route path="terms" element={<SparkLeadGenTermsPage />} />
              <Route path="jobs/:id" element={LEADGEN_ENABLED ? <SparkLeadGenJobPage /> : <FeatureUnavailable name="Lead Gen" />} />
              {/* 2026-10-01: saved searches are the Lead Inbox's Saved Searches tab; the old page is gone and its address lands there. */}
              <Route path="saved" element={<Navigate to="/app/services/spark_lead_inbox?tab=saved" replace />} />
            </Route>
            <Route path="spark/customer-flow" element={<ProductGate product="spark"><SparkCustomerFlowPage /></ProductGate>} />
            {/* 20 Oct 2026: the old Lifecycle page is SPARK -> Settings -> Customer lifecycle now. */}
            <Route path="spark/lifecycle" element={<Navigate to="/app/services/spark_customer_lifecycle" replace />} />
            <Route path="spark/sync-issues" element={<ProductGate product="spark"><SparkSyncIssuesPage /></ProductGate>} />

            {/* Platform admin: team access */}
            <Route path="team-access" element={<PlatformTeamAccess />} />

            {/* Add a website (MOCKUP_ADD_A_WEBSITE_2026-11-11, approved 15 Nov 2026): Website Studio sites.
                The old four-step WordPress wizard stays at sites/new/classic, unlinked, until Brandon walks
                both (Gate D, test/add-website-flow.test.ts lists its features); then it is retired. */}
            <Route path="sites/new" element={<AddWebsiteFlow />} />
            <Route path="sites/new/classic" element={<AddSiteFlow />} />
            <Route path="sites/:siteId/provisioning" element={<SiteProvisioningStatus />} />

            {/* Task #257 — Tenant Workspace (founder lands here after Save &
                Finish on the Path B wizard). Per-product setup status + act-as
                CTAs. Must come BEFORE the catch-all service-key route. */}
            <Route
              path="services/consulting/tenant-workspace/:tenantId"
              element={<ConsultingTenantWorkspacePage />}
            />
            {/* FORGE is a product LINE that can host many bespoke builds, so
                its software lives under a PATH rather than one service key per
                screen: /app/services/forge/<software>/<screen>, with detail
                pages at .../<screen>/<id>. One route serves every screen of
                every build — each build declares its own in forgeSoftware.ts.
                /app/services/forge_overview stays the LINE landing page. */}
            {/* FORGE > Custom Reports (Brandon A10-2, 12 Nov 2026: custom reports have one home in FORGE;
                behind config/featureFlags CUSTOM_REPORTS_IN_FORGE, off by default). STELLA's five
                Custom Reporting screens at /app/services/forge/reports/<page>, still behind STELLA's
                product gate and their stella_report_* plan walls (pages/forge/ForgeCustomReportsRoute).
                Declared before the software route so "reports" is never read as a FORGE build. */}
            <Route path="services/forge/reports/:page" element={<ForgeCustomReportsRoute />} />
            {/* FORGE Plan & Pricing (approved 19 Nov 2026, walks/MOCKUP_FORGE_PLANS_PAGE_2026-11-19.html): every
                FORGE software's plans, picked at the top (?software=hestia|analytics|database). Its own route, not a
                service key: it is not a feature of any plan (the catalog has no row for it), it is where FORGE is
                bought, so no product gate or plan wall stands in front of it. Before the catch-all service route. */}
            <Route path="services/forge_plans" element={<Suspense fallback={<AdminRouteLoading />}><ForgePlansPage /></Suspense>} />
            <Route path="services/forge/:software/*" element={<ForgeSoftwareRouter />} />
            {/* ARGUS > Connections > Webhooks (12 Nov 2026, Brandon: SPARK's Webhooks page moves into
                ARGUS > Connections). It is still SPARK's feature, so it keeps SPARK's gate: the
                SPARK product gate and the spark_webhooks plan wall, the same two the old
                /app/services/spark_webhooks address went through (ServiceRouter). A business
                without SPARK gets SPARK's off notice here, exactly as it did there. */}
            <Route
              path="services/argus/webhooks"
              element={
                <ProductGate product={WEBHOOKS_PRODUCT} serviceKey={WEBHOOKS_GATE_KEY}>
                  <PlanWall serviceKey={WEBHOOKS_GATE_KEY}>
                    <Suspense fallback={<AdminRouteLoading />}><ArgusWebhooksPage /></Suspense>
                  </PlanWall>
                </ProductGate>
              }
            />
            {/* ARGUS > Connections > Integrations > Payroll (16 Nov 2026, approved MOCKUP_ARGUS_PAYROLL_CONNECTIONS
                screens 2 and 3). Payroll runs post to STELLA, so the page reads STELLA's payroll API and says so
                in words when the business has no STELLA; the Gusto connection's own gate is the catalog's
                stella_payroll_connection (Standard and up), read inside the page. */}
            <Route
              path="services/argus/payroll"
              element={<Suspense fallback={<AdminRouteLoading />}><ArgusPayrollPage /></Suspense>}
            />
            {/* ARGUS > Connections > Integrations > an app (19 Nov 2026, approved hub redesign screen 4: the
                QuickBooks Online page, the template every app uses). Every business sees it (question 2). */}
            <Route
              path="services/argus/integrations/:app"
              element={<Suspense fallback={<AdminRouteLoading />}><IntegrationAppPage /></Suspense>}
            />
            {/* ARGUS > Connections > Integrations > Connect your AI (16 Nov 2026, Brandon's answer 5: a free
                integration whose page has each AI app's steps). Every business may read it; the address shows
                only where Connect your AI is on and the IDA usage plan allows it (LUMEN GET /argus/connect-ai). */}
            <Route
              path="services/argus/connect-your-ai"
              element={<Suspense fallback={<AdminRouteLoading />}><ArgusConnectYourAiPage /></Suspense>}
            />
            {/* The old flat URLs were live only briefly; redirect them rather
                than 404 a bookmark. Non-FORGE keys fall through untouched. */}
            <Route path="services/:legacyForgeKey/:id" element={<LegacyForgeRedirect withId />} />

            {/* F4 (Consulting Rework 2026-06-25) — client-facing intake form
                player. URL: /app/consulting/intake/:submissionId. Outside the
                /services/:serviceKey router because it carries a path param. */}
            <Route
              path="consulting/intake/:submissionId"
              element={<ConsultingIntakeFormPage />}
            />

            {/* F-Client.Consulting (2026-06-29) — CLIENT-facing consulting
                surface. Three tabs (Projects / Deliverables / Service Requests)
                served by ClientConsultingLayout. /app/consulting (no child)
                redirects to /projects as the default landing — matches the
                IconRail "Consulting" target in deriveProduct(). Declared
                BEFORE the /services/:serviceKey catch-all and AFTER the
                /consulting/intake route so each child path resolves first. */}
            {CONSULTING_CLIENT_V2 ? (
              // The client side redesign (approved 17 Nov 2026, switch
              // VITE_CONSULTING_CLIENT_V2; src/pages/consulting/v2): Home /
              // Requests / Projects (+ a project's page) / Files / Access. The
              // old Deliverables address goes to Files.
              <Route path="consulting" element={<ClientConsultingLayoutV2 />}>
                <Route index element={<Navigate to="home" replace />} />
                <Route path="home" element={<Suspense fallback={<AdminRouteLoading />}><ClientHomePageV2 /></Suspense>} />
                <Route path="requests" element={<Suspense fallback={<AdminRouteLoading />}><ClientRequestsPageV2 /></Suspense>} />
                <Route path="projects" element={<Suspense fallback={<AdminRouteLoading />}><ClientProjectsPageV2 /></Suspense>} />
                <Route path="projects/:projectId" element={<Suspense fallback={<AdminRouteLoading />}><ClientProjectPageV2 /></Suspense>} />
                <Route path="files" element={<Suspense fallback={<AdminRouteLoading />}><ClientFilesPageV2 /></Suspense>} />
                <Route path="access" element={<Suspense fallback={<AdminRouteLoading />}><ClientAccessPageV2 /></Suspense>} />
                <Route path="deliverables" element={<Navigate to="/app/consulting/files" replace />} />
              </Route>
            ) : (
            <Route path="consulting" element={<ClientConsultingLayout />}>
              <Route index element={<Navigate to="projects" replace />} />
              <Route
                path="projects"
                element={
                  <Suspense fallback={<AdminRouteLoading />}>
                    <ClientConsultingProjectsPage />
                  </Suspense>
                }
              />
              <Route
                path="deliverables"
                element={
                  <Suspense fallback={<AdminRouteLoading />}>
                    <ClientConsultingDeliverablesPage />
                  </Suspense>
                }
              />
              <Route
                path="requests"
                element={
                  <Suspense fallback={<AdminRouteLoading />}>
                    <ClientConsultingServiceRequestsPage />
                  </Suspense>
                }
              />
              {/* Switch off: the new addresses land on the old screens. */}
              <Route path="home" element={<Navigate to="/app/consulting/projects" replace />} />
              <Route path="files" element={<Navigate to="/app/consulting/deliverables" replace />} />
              <Route path="access" element={<Navigate to="/app/consulting/projects" replace />} />
              <Route path="projects/:projectId" element={<Navigate to="/app/consulting/projects" replace />} />
            </Route>
            )}

            {/* All feature-specific pages routed by service key */}
            <Route path="services/:serviceKey" element={<ServiceRouter />} />
          </Route>

          {/* Consultant workspace entry — new-tab passthrough at /c/<tid>.
              Declared BEFORE the catch-all so React Router matches it
              instead of redirecting to "/". The entry component writes the
              tid to sessionStorage and redirects to /app/overview where
              AppGate reads it and bootstraps as the client tenant. */}
          <Route path="/c/:tid" element={<ConsultantWorkspaceEntry />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </PreferencesProvider>
        </BrandKitProvider>
      </AppStateProvider>
    </BrowserRouter>
  );
}