// featureFlags.ts — central, build-time feature switches for the Portal.
//
// Keep these here (not scattered inline) so a capability can be turned off in
// ONE place and every surface that imports the flag follows.

// Google Business Profile.
//
// ON since 16 Nov 2026 (Brandon: "Intelligent Analytics I'll connect it for them
// ... IDA Basic can help them get connected"). A business connects its OWN
// Google account (arion-api POST /arion/integrations/google/connect, the same
// sign-in as Analytics and Search Console) and picks its listing, or creates one
// it owns, on Digital Presence > Google Business Profile > Overview (walked by Brandon
// 22 Jul 2026). An agency's client is told its agency connects it (arion-api
// GET /arion/agency/identity agencyClient).
//
// It was OFF from 24 Jul 2026 because the IA master SERVICE ACCOUNT auto-provision
// (Workspace + domain-wide delegation) is a dead end on a personal Gmail; that
// path stays off (the Settings card never offers it). The business-owned sign-in
// never used it.
//
// The flag drives the connect prompts: the Get Started step, the ARION overview
// hint, the IA Insights locked-report message and the "connect GBP" insight
// rules. GBP data for businesses already connected never depended on it.
export const GBP_ENABLED = true;

// SPARK Lead Gen (B2B Lead Search / "New B2B Lead Run").
//
// OFF in prod (Brandon 2026-07-27). The keyword taxonomy was auto-generated
// from NAICS 2022 + O*NET with uniform weights, so a category like "General
// Contractors" expands to an alphabetical dump of obscure NAICS construction
// specializations (abutment / aqueduct / acid-plant construction…) instead of
// the terms a real contractor would search. The UI is polished but the output
// is unusable — worse than not shipping the feature. See
// overnight-report/SOFTWARE_VERIFICATION_STATE_2026-07-27.md (item B1).
//
// This flag hides the Lead Gen nav entries (serviceCatalog filter) and gates
// the dedicated routes (App.tsx) behind a "temporarily unavailable" screen so
// neither a subscriber nor the founder can run a garbage search. It does NOT
// touch acquired-lead viewing (Lead Inbox) or any data. Re-enable once the
// taxonomy is hand-curated per category (or the category→term mapping is
// weighted and pruned) and a real search is verified end-to-end.
// Sept-A F8 (2026-08-23): flipped TRUE on the release branch so Brandon can
// walk the rescued surfaces in DEV (founder term-review queue now functional —
// platform.keyword_relation exists via LUMEN migration 136; worker registry
// via 044). MERGE GATE: this flip ships to prod ONLY after the prod E2E
// passes — Google Custom Search enabled on GCP (E2), one real capped search
// on the IA tenant producing lumen.lead rows + a leadgen_billing record. If
// E2 isn't done at merge time, revert this line to false before pushing.
export const LEADGEN_ENABLED = true;

// KILL SWITCH for the 2026-08-06 subscription/tier gating (product rail lock,
// per-item "UPGRADE" pills, product-not-owned banner).
//
// Turned OFF 2026-08-06 same day: after shipping, Brandon reported OLIVER
// inaccessible and SPARK behaving wrongly on the Intelligent Analytics tenant.
// The agency owns every product and has no Stripe subscriptions, so any hole in
// the founder-bypass path makes its own products read as locked. Rather than
// leave a broken portal while diagnosing, this flag restores the pre-gating
// behaviour: every product and every nav item renders normally.
//
// Backend enforcement is unaffected (requireSparkAccess / requireSparkTier /
// requireArionTier / oliver enforceTenantAccess) — real access control still
// lives server-side. This flag only controls what the MENU does.
//
// RE-ENABLED 2026-08-16, after fixing the root cause rather than the symptom.
//
// The original failure was NOT the gating logic — it was that tier came
// exclusively from live Stripe product names, so every manually-onboarded or
// comped tenant (Intelligent Analytics, Rolling In It, Cold Start Test Co)
// resolved to NO tier and therefore read as locked.
//
// Two independent protections now exist:
//   1. oliver-api GET /billing/subscriptions (commit 3fd6ff1) grants a tier
//      from core.tenants.subscription_tier for any product the tenant OWNS but
//      has no Stripe subscription for. Ownership is still the gate; Stripe wins
//      wherever a live subscription exists. Verified in prod: Cold Start =
//      business on 5 products, Rolling In It = pro on 3, Midwest Ag = arion only.
//   2. platform-api answers the platform owner as owning every product
//      (sources.is_agency), and every gate reads that one answer (the feature
//      catalog, 2026-10-11; the founder bypass in useProductTier went with it).
//
// If this ever needs killing again, set false and redeploy — but fix the tier
// RESOLUTION, not this flag.
export const FEATURE_GATING_ENABLED = true;

// Service keys hidden from nav while LEADGEN_ENABLED is false. Kept here (not
// inline in serviceCatalog) so the lock lives with the flag it depends on.
export const LEADGEN_LOCKED_KEYS: readonly string[] = [
  'spark_leadgen_new',   // New Lead Search (the garbage-producing form)
  'spark_search_profiles', // Search Profiles (saved lead-search configs)
];

// THE AGENCY PLATFORM (MOCKUP_AGENCY_PLATFORM_2026-11-10, screens built 16 Nov
// 2026; PLAN_IDA_WORK rows 4.3-4.5). OFF unless the build sets
// VITE_AGENCY_PLATFORM=1. While off nothing new shows: no Create your agency
// screen, no agency workspace for a second agency, no Your brand page, no
// client access on Your team, no Founder > Agencies tile, and the Portal
// never reads an agency brand. The backends have their own switches
// (oliver-api AGENCY_SIGNUP_ENABLED and AGENCY_PLATFORM_ENABLED, platform-api
// AGENCY_PLATFORM_ENABLED), all off by default.
/** Pure: the switch from a settings bag (testable under node). */
export function agencyPlatformFlag(env: Record<string, unknown> | undefined | null): boolean {
  const v = String(env?.VITE_AGENCY_PLATFORM ?? '').trim().toLowerCase();
  return v === '1' || v === 'true' || v === 'on' || v === 'yes';
}
export const AGENCY_PLATFORM_ENABLED: boolean = agencyPlatformFlag(
  (import.meta as unknown as { env?: Record<string, unknown> }).env,
);

// IDA AS YOUR MANAGER (MOCKUP_IDA_MANAGER_BY_PLAN_2026-11-16, approved 16 Nov 2026). OFF unless the build
// sets VITE_IDA_MANAGERS=1. While off: no manager line on Home, and a manager's role page has no Open the
// plan button. The plan page rows are in each Insights menu (their catalog rows lock them on Pro) and the page
// says it is not switched on yet until LUMEN's IDA_MANAGERS_ENABLED (off by default), the backend's own switch. The pure reader is lib/managers.ts idaManagersFlag.
import { idaManagersFlag } from '../lib/managers';
export const IDA_MANAGERS_ENABLED: boolean = idaManagersFlag(
  (import.meta as unknown as { env?: Record<string, unknown> }).env,
);
// Consulting, the CLIENT side redesign (Brandon, 17 Nov 2026: "consulting
// client side mockup approved with your recommendations"; mockup
// walks/MOCKUP_CONSULTING_CLIENT_2026-11-17.html, scope
// SCOPE_CONSULTING_REDESIGN_2026-11-17.md). ON: a client's Consulting opens
// Home, and the menu is Home / Requests / Projects / Files / Access
// (src/pages/consulting/v2). OFF: the screens as they were (Service Requests,
// Deliverables, Projects). Gate D (WORK_PROCESS section 9): the old screens
// stay reachable until Brandon walks both, so the switch is OFF on a production
// build (vite build: import.meta.env.PROD) unless VITE_CONSULTING_CLIENT_V2=on is
// set (.env.production says off), and ON in DEV (the vite dev server) and in the
// node test runner, which has no import.meta.env (so the tests and the help
// index read the new screens' tutorials). The agency side is not part of this
// switch.
export function readSwitch(value: unknown, fallback: boolean): boolean {
  const v = String(value ?? "").trim().toLowerCase();
  if (["on", "true", "1", "yes"].includes(v)) return true;
  if (["off", "false", "0", "no"].includes(v)) return false;
  return fallback;
}
const viteEnv = ((import.meta as unknown as { env?: Record<string, unknown> }).env) || {};
export const CONSULTING_CLIENT_V2: boolean = readSwitch(viteEnv.VITE_CONSULTING_CLIENT_V2, viteEnv.PROD !== true);

// Integrations, the three LATER items of the approved redesign (scope
// SCOPE_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16, APPROVED 19 Nov 2026; mockup screens 2, 4, 5, 8):
// a page per app for what Settings > Connected Accounts & Integrations holds (Google Analytics,
// Search Console, Bing, Google Business Profile, Stripe, Lead intake), QuickBooks two-mode
// connect with the Mode row, and health in the hub (last check, plain reasons, Reconnect straight
// to the app's sign-in). ON: the hub's tiles and Connected rows open the new pages. OFF: everything
// as it was (those apps open Settings > Connected Accounts; QuickBooks connects with no question).
// Gate D (WORK_PROCESS section 9): the old Settings screen is untouched and reachable either way,
// and the switch is OFF on a production build unless VITE_INTEGRATIONS_APP_PAGES=on is set
// (.env.production says off), ON in DEV and in the node test runner (which has no import.meta.env).
/** Pure: the switch from a settings bag (testable under node). */
export function integrationsAppPagesFlag(env: Record<string, unknown> | undefined | null): boolean {
  return readSwitch(env?.VITE_INTEGRATIONS_APP_PAGES, env?.PROD !== true);
}
export const INTEGRATIONS_APP_PAGES: boolean = integrationsAppPagesFlag(viteEnv);

// Outside apps as workflow starts and steps (SCOPE_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16 section
// 3.5, mockup screen 7; approved 19 Nov 2026, built 25 Nov 2026). ON: ARGUS > Workflows > a workflow
// > Add a step gains the chip row All / IDA products / Connected apps / Custom, and QuickBooks
// Online, Gusto and Xero are listed with their starts and steps (src/lib/flowConnectedApps.ts); the
// builder asks platform-api for them (GET /me/flows/catalog?apps=1). OFF: the picker exactly as it
// was, and the builder neither asks for the apps nor shows any it is sent. Read the same way as
// CONSULTING_CLIENT_V2: OFF on a production build unless VITE_WORKFLOW_CONNECTED_APPS=on is set
// (.env.production says off), ON in DEV and in the node test runner. IDA's QuickBooks and Gusto
// apps are not approved yet, so no business can connect either one: leave it off in production
// until one is.
export const WORKFLOW_CONNECTED_APPS: boolean = readSwitch(viteEnv.VITE_WORKFLOW_CONNECTED_APPS, viteEnv.PROD !== true);

// THE STRATEGIC BUSINESS PLAN AS PLAN PILLS + SEVEN TABS (mockup "Strategy Plan Tabs", approved by Brandon 8 Dec 2026:
// "Approved, build it"; built 7 Dec 2026 as pages/ida/PlanTabsPage.tsx). Gate D (WORK_PROCESS section 9): nothing is
// retired until Brandon has walked BOTH screens. ON: Ask IDA > Strategic Business Plan opens the plan pills + seven tabs,
// the four Insights > <X> Strategy rows open it with that plan picked, and its More menu still opens the old page. OFF:
// the plan page and the four strategy pages exactly as they were, with their own Tours and Self Guided
// (journeys/content/sbpPageTutorials.ts) and How To. Read the same way as CONSULTING_CLIENT_V2: OFF on a production
// build unless VITE_SBP_TABS=on is set (.env.production says off), ON in DEV (the review host) and in the node test
// runner, which has no import.meta.env. test/sbp-tabs-1208.test.mjs pins "off" in .env.production.
/** Pure: the switch from a settings bag (testable under node). */
export function sbpTabsFlag(env: Record<string, unknown> | undefined | null): boolean {
  return readSwitch(env?.VITE_SBP_TABS, env?.PROD !== true);
}
export const SBP_TABS: boolean = sbpTabsFlag(viteEnv);

// IDA Portal Home tabs (owner approved the mockup 12 Dec 2026: "otherwise the mockup is approved and ready to code").
// Gate D: the old Home stays until he walks both.
export function homeTeamFlag(env: Record<string, unknown> | undefined | null): boolean {
  return readSwitch(env?.VITE_HOME_TEAM, env?.PROD !== true);
}
export const HOME_TEAM: boolean = homeTeamFlag(viteEnv);
