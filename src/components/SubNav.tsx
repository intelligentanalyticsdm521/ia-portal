import { useEffect, useRef, useState, type ComponentType } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Monitor, Server, BarChart2, TrendingUp,
  MapPin, Star, ChevronDown, Settings,
  Users, Megaphone, Briefcase, Heart, Target, Sparkles,
  Wrench, UserCircle, CreditCard, LineChart, Zap, Palette, Lock,
  Wallet, Tag, UserPlus, Home as HomeIcon, Coins, Landmark,
} from "lucide-react";
import type { ProductKey } from "./IconRail";
import {
  featureContext,
  groupIsExpanded,
  isSingleRowGroup,
  groupIndexForTourTarget,
  isHiddenFeature,
  myBrandLockedOnRail,
  planBadgeLabel,
  requirementLabel,
  type VisibilityRules,
} from "./navVisibility";
import { useAppState } from "../app/AppState";
import { TOUR_TARGET_EVENT, type TourTargetDetail } from "../lib/tourTarget";
import { useCrewAppPick } from "../hooks/useCrewAppPick";
import { rowShownForCrewApp } from "../lib/crewAppPick";
import { useEffectiveTenantId } from "../lib/tenantContext";
import { useArgusDoEnabled } from "../hooks/useArgusDo";
import { useConnectAiSwitch } from "../hooks/useConnectYourAi";
import { useStellaPayroll, payrollRowsShown, payrollReviewRowShown, payrollSetupRowShown, payrollBringInTopShown } from "../hooks/useStellaPayroll";
import { FORGE_SOFTWARE, optInShown, plansNavKey, plansNavRoute, screenRoute, softwareRoot, softwareSections, softwareSlugFromPath } from "../pages/forge/forgeSoftware";
import { featureOn, useForgeFeatures } from "../pages/forge/forgeFeatures";
import { useForgeLabels } from "../pages/forge/forgeCustomize";
import { useForgeIntake } from "../pages/forge/forgeIntake";
import { intakeShown } from "../pages/forge/forgeIntakeCore";
import { useForgePlan } from "../pages/forge/ForgePlanLock";
import { lockNeeds, navRowLock, optInRowShown } from "../pages/forge/forgePlan";
import { ARGUS_RAIL_LABEL, FORGE_RAIL_LABEL } from "../config/railLabels";
import { FEATURE_GATING_ENABLED } from "../config/featureFlags";
import { forgeReportsSection, pageForKey, VISUAL_ANALYTICS_NAME } from "../lib/customReportsHome";
import { productColor } from "../config/productTheme";
import { useProductAccess } from "../hooks/useProductAccess";
import { ProductEndedNotice } from "./ProductEndedNotice";
import { isOffGatedProduct, offNoticeShownByPage } from "../lib/productAccess";
// A page that holds several old pages is open when any of its tabs is (ARION navigation, 22 Oct 2026).
import { menuRowLocked, pageEntitled } from "../arion/arionNavMap";
import { MOVED_ROW_PRODUCT } from "../lib/argusWebhooks";
import { ROLE_NAV, navRowActive, plainRowShadowed } from "../lib/agentNav";
import { needsTotal } from "../lib/idaSettings";
import { waitingByJob } from "../lib/team";
import { useNeedsYou } from "../hooks/useNeedsYou";
import { BRAND, brandColor } from "../config/brand";
import { MANAGER_NAMES } from "../lib/managerNames";
import { sectionOpenLanding } from "../pages/forge/forgeNavLanding";

export interface SubNavItem extends VisibilityRules {
  key: string;
  label: string;
  route: string;
  /**
   * The row's own name when several rows share one feature key (ARGUS's
   * Agents: one row per role, each gated by its product's agent key; AI
   * Projects and Chat: three views of ARGUS AI). Defaults to `key`.
   */
  id?: string;
  /**
   * Shown only to a business ARGUS can do work for (GET /argus/do/enabled, the
   * pilot list; scope SCOPE_ARGUS_DOES_IT_2026-11-06). Everyone else's menu is unchanged.
   */
  argusDo?: true;
  /**
   * Shown only to a business Connect your AI is switched on for (LUMEN GET /argus/connect-ai: the pilot
   * list and IDA doing work there; off by default). Settings > IDA > Connect your AI, 16 Nov 2026.
   */
  connectAi?: true;
  /**
   * Shown only to a business that added STELLA Payroll (GET /ledger/payroll/stella; mockup
   * walks/MOCKUP_STELLA_PAYROLL_CHECK_2026-12-07.html decision 3, approved 7 Dec 2026).
   */
  stellaPayroll?: true;
  /** Shown only to a business whose STELLA Payroll plan is Authority (Payroll review; plans mockup decision 7, 7 Dec 2026). */
  stellaPayrollReview?: true;
  /** Shown only while STELLA Payroll setup is not finished; it goes once every step is done (Payroll setup row, Brandon 8 Dec 2026). */
  stellaPayrollSetup?: true;
  /** Payroll r17: the top-level Bring in your old payroll row shows while the old payroll is not saved; the Payroll group's own row shows once it is. */
  bringInTop?: "top" | "group";
  /** The role whose Needs you count shows beside the row (ARGUS → Agents). */
  needRole?: string;
  /** Highlight only on this exact route, not on the pages under it. A
   *  software's Overview lives at the root its other screens sit under, so
   *  without this it stayed highlighted on every screen (2026-10-10). */
  end?: boolean;
  /** Renders a padlock ICON only; see navVisibility.ts for actual gating. */
  gated?: boolean;
  /**
   * A plain number beside the row, read by the menu's owner (the client's
   * Consulting menu: Home's Needs you, open Requests, open Projects; approved
   * client mockup 17 Nov 2026). Nothing shows for 0 or no number.
   */
  count?: number;
  /**
   * The Needs you count of every role, added up, beside the row (Settings > IDA > Agents, 12 Nov
   * 2026: the jobs left the menu; "one total on the Agents row; each job shows its own").
   */
  needAll?: true;
  /**
   * A merged row (no menu row of its own) that keeps its own tour stop: the stop lands on `route`
   * and points at `selector`, the link that opens the page there (an agent's job on Settings > IDA
   * > Agents, 12 Nov 2026: "the job stops start from Agents"). journeys/pageGuide.ts reads it.
   */
  openFrom?: { route: string; selector: string };
  intelligence?: boolean; // (legacy) — no longer changes the label color; harmless if set.
  crossPlatform?: boolean; // (legacy) — no longer changes the label color; harmless if set.
  /** @deprecated 2026-06-22 — use `crossPlatform`. Kept for back-compat with older callers. */
  crossChannel?: boolean;
  /**
   * v7.4 — Optional platform/brand tag rendered to the right of the label.
   * The label text always uses the standard sidebar color; only the tag
   * pill carries the brand color. Use this for ARION/SPARK/OLIVER trend +
   * intelligence items, ARGUS Cross-Platform links, STELLA, etc.
   */
  tag?: { label: string; color: string };
  /**
   * Show the catalog's lowest plan for this row as a small badge, in this
   * color ("S" for Standard, "Pro", "Business"). The label is read from the
   * answer (features[key].min_tier, navVisibility.planBadgeLabel), never
   * written on the row; no answer, or a row with no tier, shows no badge.
   */
  planBadge?: string;
  /**
   * Set at render time (not authored in the nav config) when the tenant's plan
   * does NOT include this feature. The item still renders — with an "Upgrade"
   * pill — so customers can see what they're missing. Brandon 2026-08-06:
   * show, don't hide. Real enforcement is server-side (403).
   */
  locked?: boolean;
  /**
   * Set at render time with `locked` when the row's own table names the plan it needs (HESTIA's plan
   * ladder, pages/forge/forgePlan.ts, 17 Nov 2026): "HESTIA Pro". The lock's tooltip says this instead
   * of the catalog's answer, which has no row for a HESTIA page.
   */
  lockedNeeds?: string;
  /**
   * Optional outbound link. When set the row renders as an <a> instead of a
   * NavLink — used for the FORGE catalogue pointer, which leaves the portal.
   */
  externalHref?: string;
  /**
   * Other addresses this row is the menu entry for, so it shows as the open
   * row there too: "Insights" stays lit on an area's Trends or Intelligence
   * address and on the catalogue (23 Oct 2026).
   */
  activeRoutes?: string[];
}

export interface SubNavGroup {
  label: string;
  items: SubNavItem[];
  collapsible?: boolean;
  icon?: ComponentType<{ className?: string }>;
  sectionId?: string; // used for auto-collapse matching
  /**
   * FORGE only. The `forge_<software>` service key that grants this group.
   * Set it on EVERY group belonging to one piece of software, including its
   * sub-sections, so a tenant sees all of it or none of it.
   *
   * This used to be inferred from a `forge_` sectionId prefix, which meant a
   * new sub-section of an existing build looked like a separate product the
   * tenant did not own, and vanished from the nav.
   */
  softwareKey?: string;
  /**
   * FORGE only. The software (its slug) this section belongs to. The menu
   * shows one software's sections at a time, the one picked at the top
   * (13 Nov 2026: platform > software > section > feature).
   */
  forgeSoftware?: string;
  /** A line above the section: FORGE's Integrations, which belongs to the
   *  whole FORGE line, not to the software picked above it. */
  dividerAbove?: boolean;
  /**
   * Optional explicit "landing" route for this section. When a user clicks the
   * collapsible section header, they navigate here AND the section expands.
   * If omitted we fall back to the first item's route (which by convention is
   * the section's Overview).
   */
  landingRoute?: string;
  /** A row for the phone / tablet menu sheet only (the desktop menu already reaches it through its section's header). */
  menuOnly?: boolean;
}

export interface SubNavConfig {
  productName: string;
  tagline: string;
  groups: SubNavGroup[];
}

// ── Navigation configs per product ────────────────────────────

// ─────────────────────────────────────────────────────────────────────────────
// OLIVER navigation — simplified per founder decision 2026-05-25.
//
// SHAPE:
//   - 9 top-level sections (down from 11)
//   - ~18 sub-pages (down from ~30)
//   - Operations + Communication index pages removed entirely
//   - Communications now live in Job + Customer modals (contextual, not global)
//   - All settings (Team Access, Templates, Booking, Territories, SLA,
//     Plan & Pricing, etc.) moved to the hamburger menu (one route per setting)
//   - Gear icon reserved for SUPER_ADMIN platform admin (separate concern)
//
// Recurring jobs surface as a filter/tag inside the Job Board, not a
// separate page. Subscriptions stay in Billing because they're a billing
// concern (when do I get paid).
//
// PLANS: every row's plan is its feature key's row in the catalog
// (platform-api db/seed/feature_catalog.json -> core.features), decided per
// business by platform-api. Nothing here states a tier (2026-10-11). The
// bottom tier is "OLIVER Invoicing" (quotes, invoices, payments, no jobs);
// rows the plan does not include stay visible with a lock.
// ─────────────────────────────────────────────────────────────────────────────
const OLIVER_NAV: SubNavConfig = {
  productName: "OLIVER",
  tagline: "Operations",
  groups: [
    {
      label: "",
      items: [
        { key: "oliver_dashboard", label: "Dashboard", route: "/app/services/oliver_dashboard" },
      ],
    },
    {
      label: "Customers", icon: UserCircle, collapsible: true, sectionId: "oliver_customers",
      items: [
        // Contacts stay on Invoicing — quotes and invoices need a customer, and
        // SPARK contact sync is part of the Invoicing tier.
        { key: "oliver_contacts", label: "Contacts", route: "/app/services/oliver_contacts" },
        // Inquiry capture (portal "request work" + ARION form → inquiry) is
        // stripped from Invoicing; Standard+ (tierFeatures inquiry_capture).
        { key: "oliver_service_requests", label: "Service Requests", route: "/app/services/oliver_service_requests" },
        // Public booking pages are Standard+ (tierFeatures booking_pages).
        { key: "oliver_booking", label: "Booking", route: "/app/services/oliver_booking" },
        // F-114 — the Portals hub (customer portal + crew app). In Customers since
        // 23 Oct 2026 (the Workflow & Automations group it sat in is gone).
        // Customer + crew portals are Standard+ / Pro+ (customer_portal_access,
        // crew_portal_access); Invoicing customers get Stripe payment links only.
        { key: "oliver_portals_hub", label: "Customer & Crew Portals", route: "/app/services/oliver_portals_hub" },
      ],
    },
    {
      // Single Jobs page with the 5-bucket board (Quotes, Scheduled, In Progress,
      // Job Completed, Job Closed) + tag/substatus filters + Recurring filter.
      // Schedule/Dispatch/Projects/Quotes-as-page absorbed into this board's
      // filters + the unified job modal (Phase 2). Archive lives as a
      // sub-page reached via a link from the board.
      // Invoicing has zero jobs — the whole group is Standard+.
      label: "Jobs", icon: Wrench, collapsible: true, sectionId: "oliver_jobs",
      items: [
        { key: "oliver_job_board", label: "Job Board", route: "/app/services/oliver_job_board" },
        // 2026-09-02 — the Standard gate is gone (Brandon, decision 5): every
        // tier gets the calendar. Lite is an invoicing tool, but seeing your own
        // week is a perk and a visual read on availability, and the read
        // endpoint (/calendar/unified) was never tier-gated anyway. The
        // Standard+ gates that remain are the ones that matter:
        // /dispatch/* and /schedule/availability.
        { key: "oliver_schedule", label: "Schedule", route: "/app/services/oliver_schedule" },
        // OLIVER app versions (approved 19 Nov 2026, MOCKUP_OLIVER_APP_VERSIONS_2026-11-19 screen 2b): the Staffing
        // crew app version's office board (sites, posts, call-offs, the fill list, Live hours). Catalog
        // oliver_coverage (Pro and up, migration 207).
        { key: "oliver_coverage", label: "Coverage", route: "/app/services/oliver_coverage" },
        // Dispatch was built (OliverDispatchPage, 249 lines) and had no nav
        // entry at all, so worker assignment was unreachable from the nav.
        { key: "oliver_dispatch", label: "Dispatch", route: "/app/services/oliver_dispatch" },
        // 2026-09-25 (D-BK9): the Reschedule Queue existed but had no way in
        // except top-bar search; a customer's move request sat unseen.
        { key: "oliver_reschedule_requests", label: "Reschedule Queue", route: "/app/services/oliver_reschedule_requests" },
        { key: "oliver_jobs_archive", label: "Archive", route: "/app/services/oliver_jobs_archive" },
      ],
    },
    {
      label: "Products & Services", icon: Briefcase, collapsible: true, sectionId: "oliver_products",
      items: [
        { key: "oliver_catalog", label: "Products & Services", route: "/app/services/oliver_catalog" },
        { key: "oliver_categories", label: "Categories", route: "/app/services/oliver_categories" },
        // F-74 — separate taxonomy for crew skills (Plumbing, Electrical, etc.).
        // Distinct from product categories; drives auto-assign + customer
        // worker preferences.
        { key: "oliver_coupons", label: "Coupons", route: "/app/services/oliver_coupons" },
      ],
    },
    {
      // Billing — money in + the templates you use to bill (invoice, quote,
      // proposal). F-93: oliver_templates was previously in Settings; it's
      // a feature (library you create/edit/use), so it belongs in main nav.
      // Placed in Billing because the templates ARE billing artefacts.
      label: "Billing", icon: CreditCard, collapsible: true, sectionId: "oliver_billing",
      items: [
        { key: "oliver_quotes", label: "Quotes & Proposals", route: "/app/services/oliver_quotes" },
        // ONE destination for both documents (founder 2026-08-19): the page
        // tabs between Quotes and Proposals, and each create opens its own
        // branded modal editor. A second "Proposals" nav row lasted a day.
        { key: "oliver_invoices", label: "Invoices", route: "/app/services/oliver_invoices" },
        // Recurring services are jobs (TIER_CAPS lite max_active_recurring = 0) → Standard+.
        { key: "oliver_recurring", label: "Subscriptions", route: "/app/services/oliver_recurring" },
        { key: "oliver_payments", label: "Payments", route: "/app/services/oliver_payments" },

      ],
    },
    {
      // Team page is Standard+ (tierFeatures team_management); Invoicing is single-seat.
      label: "Team", icon: Users, collapsible: true, sectionId: "oliver_team",
      items: [
        { key: "oliver_workers", label: "Workers", route: "/app/services/oliver_workers" },
        // Paid time off (mockup MOCKUP_STELLA_PAYROLL_PTO_2026-12-08, approved 7 Dec 2026, D17 decision 2): a request is a
        // scheduling question first (who covers the jobs), so it is answered next to Workers. A view of the Workers
        // address (no new catalog page); the page says when STELLA Payroll is not added.
        { key: "oliver_workers", id: "oliver_time_off_requests", label: "Time off requests", route: "/app/services/oliver_workers?view=time_off" },
        // Pay estimate (approved 16 Nov 2026, MOCKUP_PAY_ESTIMATE_2026-11-16): what each person
        // earned this pay period from their job hours and rate. Between Workers and Performance.
        // Plan: catalog oliver_pay_estimate (Standard and up). Owner and admins only (the API).
        // Decision D6 (7 Dec 2026): the page moved to STELLA > Payroll > Start a payroll run; this row stays so the old
        // way in still works, and its address redirects there (Gate D, test/pay-estimate-folded-parity.test.mjs).
        { key: "oliver_pay_estimate", label: "Pay estimate", route: "/app/services/oliver_pay_estimate" },
        // F-44 (2026-05-26) — Time Tracking removed from nav per founder lock
        // "no time tracking until payroll later". Page + route still reachable
        // by URL for legacy data; not surfaced in OLIVER nav.
        // tierFeatures crew_performance_reporting = Pro+ (matrix 2). It read
        // Standard here until 2026-10-11, so the menu offered a Pro report to
        // a Standard business.
        { key: "oliver_crew_performance", label: "Performance", route: "/app/services/oliver_crew_performance" },
      ],
    },
    // F-43 (2026-05-26) Workflow & Automations group, dissolved 23 Oct 2026
    // (Brandon: "Nothing is 'on it's own'"). Its Workflows row is the one
    // Workflow Builder filtered to OLIVER, linked from the OLIVER Dashboard
    // (flows/productWorkflowsLinks); Customer & Crew Portals is in Customers;
    // Add-ons is a section of Plan & Pricing (hamburger), where every plan and
    // add-on is bought; /app/services/oliver_addons opens it there. The
    // oliver_workflow section id is retired.
    // F-116 — Expenses removed from OLIVER nav; rebuilds in STELLA. The
    // routes/page/backend table stay in place (deprecated) so deep links
    // don't 500 if anyone hits them.
    // 2026-07-25 (Brandon): the "Reports" nav item removed — dead navigation,
    // the page never had a working backend ("Failed to fetch"). Reporting is
    // the IA Insights funnel now. Route/page stay so deep links don't 500.
    // 2026-07-26 (Brandon): the leftover "Activity" group dissolved too —
    // Activity Log is reachable from IA Insights → Reports (route unchanged).
    // IA Insights was the bottom section (cosmetic pass 2026-07-22), one row
    // under Dashboard from 23 Oct 2026, and the bottom group again since 1 Nov 2026.
    // IA Insights BI (approved by Brandon 1 Nov 2026, MOCKUP_OLIVER_INSIGHTS_BI_2026-11-01):
    // Insights is a dropdown and the LAST group of the menu: Overview (the
    // Business Pulse), Trends and Intelligence. It replaces the one "Insights"
    // row under Dashboard of 23 Oct 2026 (c0a3f6ae). The keys are the old
    // Health / Trends / Intelligence keys, so every plan sees what it did and
    // every old address opens its matching page (analytics/insightsBI).
    // Reports (the searchable catalogue) keeps its address as a merged row.
    {
      label: "Insights", icon: BarChart2, collapsible: true, sectionId: "oliver_insights",
      items: [
        { key: "oliver_ia_insights_health", label: "Overview", route: "/app/services/oliver_ia_insights_health", activeRoutes: ["/app/services/oliver_ia_insights_reports"] },
        { key: "oliver_ia_insights_trends", label: "Trends", route: "/app/services/oliver_ia_insights_trends" },
        { key: "oliver_ia_insights_intelligence", label: "Intelligence", route: "/app/services/oliver_ia_insights_intelligence" },
        // IDA as your manager (question 18): OLIVER's plan page, IDA Ultra (17 Nov 2026); its title from lib/managerNames.ts.
        { key: "oliver_ia_insights_office_plan", label: MANAGER_NAMES.oliver.plan, route: "/app/services/oliver_ia_insights_office_plan" },
        { key: "oliver_ia_insights_reports", label: "Reports", route: "/app/services/oliver_ia_insights_reports", merged: true },
      ],
    },
  ],
};

// ─────────────────────────────────────────────────────────────────────────────
// ARION PLANS (Brandon 2026-10-11: "it's by their subscription. ARION pro has
// different features than ARION lite."). Every row names its feature key; the
// key's catalog row (platform-api db/seed/feature_catalog.json) holds its
// product, lowest tier and add-on, and platform-api decides it per business,
// so the menu and arion-api refuse the same things from one list.
// ─────────────────────────────────────────────────────────────────────────────
const ARION_NAV: SubNavConfig = {
  productName: "ARION",
  tagline: "Digital Presence",
  // THE ARION NAVIGATION (SCOPE_ARION_REDESIGN_ONE_BUILDER_STATIC_SITES_2026-10-22,
  // "Navigation (ARION)", decided with Brandon 21-22 Oct 2026). Pages that
  // exist today were moved, merged, renamed and given tabs; pages the scope
  // names that are not built yet (Library, Popups & bars, Map grid, the mention
  // finder, the logo editor, the content plan) have no row until they are.
  // Every old address still works: arion/arionNavMap.ts MOVED_ARION_KEYS says
  // where each one lives now, and its tabbed pages gate each tab on the old
  // page's catalog key, so no plan sees more or less than it did.
  groups: [
    {
      label: "",
      items: [
        // F-87-arion: "Get Started" removed from nav (matches SPARK/OLIVER pattern).
        // Onboarding now lives as a dashboard banner + modal on the ARION home
        // command center. A permanent "Get Started" nav entry was clutter once
        // onboarding completed.
        { key: "arion_dashboard", label: "Dashboard", route: "/app/services/arion_dashboard" },
      ],
    },
    {
      // Phone menu: Hosting's Overview as a row of its own, so "how many websites do I host" is Menu, Digital
      // Presence, Hosting overview (Codex phone regrade, 9 Dec 2026: Hosting > Overview took one tap more than its par).
      // A section header in the menu sheet only opens its list (Brandon, 11 Nov 2026), so the row sits beside Dashboard.
      label: "", menuOnly: true,
      items: [
        { key: "arion_hosting_overview", label: "Hosting overview", route: "/app/services/arion_hosting_overview" },
        // Competitor tracking (Codex phone r5, 9 Dec 2026): SEO > Keywords & Rankings is one tap after Menu.
        { key: "arion_seo_rankings", label: "Keywords & Rankings", route: "/app/services/arion_seo_rankings" },
      ],
    },
    {
      label: "Website", icon: Monitor, collapsible: true, sectionId: "website",
      items: [
        { key: "arion_website_overview", label: "Overview", route: "/app/services/arion_website_overview" },
        // Pages is the client's own job ("change the words on my About page"),
        // so it sits directly under Overview. Site builder Phase 1A, 2026-09-05.
        { key: "arion_website_pages", label: "Pages", route: "/app/services/arion_website_pages" },
        { key: "arion_website_posts", label: "Posts", route: "/app/services/arion_website_posts" },
        // Media came from Security & Performance (the image library and its sizes).
        { key: "arion_website_performance_images", label: "Media", route: "/app/services/arion_website_performance_images" },
        { key: "arion_website_menus", label: "Menus", route: "/app/services/arion_website_menus" },
        // Brand & Layout holds the site identity strip and "what visitors see"
        // from the old Website > Settings, which is gone.
        { key: "arion_website_design", label: "Brand & Layout", route: "/app/services/arion_website_design" },
        // Shop is coming soon: the page takes a "notify me" request.
        { key: "arion_website_shop", label: "Shop", route: "/app/services/arion_website_shop" },
        // Matrix 1: Staging = Pro (requireArionTier /staging -> pro).
        { key: "arion_website_staging", label: "Staging", route: "/app/services/arion_website_staging" },
        // Content and Content SEO left this menu (they become Insights reports;
        // the scores stay where the lists show them). Their addresses still open.
      ],
    },
    {
      label: "Hosting", icon: Server, collapsible: true, sectionId: "hosting",
      items: [
        { key: "arion_hosting_overview", label: "Overview", route: "/app/services/arion_hosting_overview" },
        { key: "arion_hosting_domain_dns", label: "Domain & DNS", route: "/app/services/arion_hosting_domain_dns" },
        // Security came from Security & Performance; Vulnerabilities and Plugins
        // are its WordPress-only tabs (arionNavMap.ARION_TABBED_PAGES).
        { key: "arion_website_security_overview", label: "Security", route: "/app/services/arion_website_security_overview" },
        { key: "arion_hosting_backups", label: "Backups", route: "/app/services/arion_hosting_backups" },
        // Business mailboxes on the business's own domain (item 7.7, MOCKUP_BUSINESS_MAILBOXES_2026-11-10,
        // 16 Nov 2026). Its key is the catalog's mailbox row; Free sees it too (its own domain brings one).
        { key: "arion_mailboxes", label: "Mailboxes", route: "/app/services/arion_mailboxes" },
      ],
    },
    {
      // "Search Engine Analytics" is now "Website Analytics" (Google Analytics).
      // Site speed is the old Core Web Vitals page from Security & Performance.
      label: "Website Analytics", icon: BarChart2, collapsible: true, sectionId: "analytics",
      items: [
        // Analytics Pages and Analytics Reports have no menu row; their
        // pages follow their own catalog rows when opened by URL.
        { key: "arion_analytics_overview", label: "Overview", route: "/app/services/arion_analytics_overview" },
        { key: "arion_analytics_traffic", label: "Traffic", route: "/app/services/arion_analytics_traffic" },
        { key: "arion_analytics_audience", label: "Audience", route: "/app/services/arion_analytics_audience" },
        { key: "arion_analytics_content", label: "Content", route: "/app/services/arion_analytics_content" },
        { key: "arion_analytics_conversions", label: "Conversions", route: "/app/services/arion_analytics_conversions" },
        { key: "arion_website_performance_cache", label: "Site speed", route: "/app/services/arion_website_performance_cache" },
      ],
    },
    {
      // SEO is an ADD-ON, never a base-tier feature (Brandon 2026-08-06,
      // re-affirmed in the 2026-08-21 pricing rework): every SE Ranking-powered
      // surface is sold only through the SEO add-on ladder (Starter /
      // Essentials / Growth / Authority). NO base-tier minimum, on purpose
      // (2026-10-11): a Standard site that bought the add-on must get it.
      //
      // 22 Oct 2026: the Search section folded in. Search Performance keeps its
      // own Standard key; Indexing is a Site Audit tab and Bing Copilot an AI
      // Search tab, each still gated on its own Standard key, so a Standard
      // business without the add-on reaches them as before. Keywords and
      // Competitors are pop-ups on Keywords & Rankings, AI Prompts a pop-up on
      // AI Search; Market Monitor's competitor moves are a Keywords & Rankings
      // tab and its backlinks are Links & Mentions. SEO Reports left the menu
      // (Insights reports); its address still opens.
      label: "SEO", icon: TrendingUp, collapsible: true, sectionId: "seo",
      items: [
        { key: "arion_seo_overview", label: "Overview", route: "/app/services/arion_seo_overview" },
        { key: "arion_seo_rankings", label: "Keywords & Rankings", route: "/app/services/arion_seo_rankings" },
        // Matrix 1: Search Console = Standard (requireArionTier /search/* -> standard).
        { key: "arion_search_performance", label: "Search Performance", route: "/app/services/arion_search_performance" },
        { key: "arion_seo_site_audit", label: "Site Audit", route: "/app/services/arion_seo_site_audit" },
        // In place of Rank Math's redirects and 404 monitor (22 Oct 2026, ARION sites piece 6); every ARION plan.
        { key: "arion_seo_redirects", label: "Redirects & 404s", route: "/app/services/arion_seo_redirects" },
        // Authority, as Market Monitor was (arion-api SeoMarketMonitor authorityGated).
        { key: "arion_seo_links_mentions", label: "Links & Mentions", route: "/app/services/arion_seo_links_mentions" },
        // AI Search Results are Growth+ inside the add-on; the Bing Copilot tab is Standard.
        { key: "arion_seo_ai_search", label: "AI Search", route: "/app/services/arion_seo_ai_search" },
      ],
    },
    {
      // Business Profile un-gated 2026-07-22 — GBP Connect (client-owned
      // OAuth + create + verification) shipped and walked; the 2026-06-28
      // coming-soon locks predated the rework and are retired.
      // 8 Dec 2026 (Brandon, F1: "the business profile is not supposed to be locked.
      // It's only the google pieces"): this section is Google Business Profile, named
      // so; the business's own Business Profile is Account menu > Business settings >
      // Business Profile, open on every plan. Same sectionId, keys and addresses.
      label: "Google Business Profile", icon: MapPin, collapsible: true, sectionId: "business",
      items: [
        // Matrix 1: Google Business Profile, Bing Places and Apple = Pro
        // (requireArionTier /gbp, /business, /my-business, /sites/:id/apple -> pro).
        // 22 Oct 2026: Bing Places + Apple Maps are Listings (All / Google /
        // Bing / Apple); profile posts moved to Social Hub as the Google channel.
        { key: "arion_business_overview", label: "Overview", route: "/app/services/arion_business_overview" },
        { key: "arion_business_locations", label: "Locations", route: "/app/services/arion_business_locations" },
        { key: "arion_business_reviews", label: "Reviews", route: "/app/services/arion_business_reviews" },
        { key: "arion_business_listings", label: "Listings", route: "/app/services/arion_business_listings" },
        { key: "arion_business_insights", label: "Performance", route: "/app/services/arion_business_insights" },
        { key: "arion_business_services", label: "Services", route: "/app/services/arion_business_services" },
      ],
    },
    {
      // Creative Studio (was My Brand, 22 Oct 2026). FEATURES only, as the
      // 2026-07-21 re-cut said. Brand kit is the business's one brand (Settings
      // > Brand Identity, every business) with its voice and brand checks;
      // Design Studio (named Design Hub for a day, 22 Oct 2026); Social Studio
      // (was Social Hub, renamed the same day) is the calendar with
      // every post below it (Social Content merged in). Image Studio and Media
      // Library left the menu: Image Studio is a tool the image picker opens,
      // and both addresses still open.
      // 1 Nov 2026 (Brandon; names decided 27 Oct): Creative Studio is Social Studio,
      // Canvas Studio (the free-form canvas: flyers, posts) and Media Studio (logos,
      // icons, the media library). Brand kit is a SETTING: it moved to Settings > ARION
      // (same address, so every old link still opens it).
      // 11 Nov 2026 (Brandon): Social Studio is renamed Social Hub and STAYS in Creative
      // Studio ("Social Hub still belongs in Creative Studio"; nothing sits on its own
      // under Dashboard). Same key and address, so every old link still opens it.
      label: "Creative Studio", icon: Palette, collapsible: true, sectionId: "arion_my_brand",
      // PBP-55 (28 Nov 2026, "a heading opens its first row"): the heading opens Social Hub, its first row.
      landingRoute: "/app/services/my_brand_calendar",
      items: [
        // 6 Nov 2026 (Brandon): "Creative Studio is pro+": all its pages start at
        // ARION Pro (platform-api migration 120); Business adds depth INSIDE the
        // pages, which LUMEN tierCheck gates per action. Judged against platform-api's
        // derived My Brand tier. Website Studio and the analytics stay on Standard.
        { key: "my_brand_calendar", label: "Social Hub", route: "/app/services/my_brand_calendar" },
        { key: "my_brand_templates", label: "Canvas Studio", route: "/app/services/my_brand_templates" },
        { key: "my_brand_assets", label: "Media Studio", route: "/app/services/my_brand_assets" },
      ],
    },
    // REMOVED 2026-07-21 (Brandon, My Brand verification pass):
    //   * arion_usage "Plan & Pricing" — pricing lives ONLY in the global
    //     hub (hamburger > Plan & Pricing > /app/settings/plan-pricing);
    //     the arion_usage route stays registered for deep links from there.
    //   * arion_plugin_provisioning — it's a SETTING, not a daily-work
    //     feature; moved to Settings > ARION below.
    // Cosmetic pass 2026-07-22 (Brandon): IA Insights is ALWAYS the bottom
    // section of every platform nav; Service Area Config removed from it
    // (it's a setting — lives in Settings > ARION only).
    // Process-flow phase 3 (2026-10-15) gave ARION a Workflows section holding
    // one row. 23 Oct 2026 (Brandon: "Nothing is 'on it's own'"): gone. ARION's
    // workflows are the one Workflow Builder (ARGUS > Workflows) filtered to
    // ARION, linked from the ARION Dashboard ("Workflows for your website");
    // /app/services/arion_flows redirects there (arion/arionNavMap) and the key
    // still gates it.
    // IA Insights was one row under Dashboard from 23 Oct 2026; since 1 Nov
    // 2026 it is the bottom group again (below).
    // IA Insights BI (approved by Brandon 1 Nov 2026, MOCKUP_ARION_INSIGHTS_BI_2026-11-01):
    // Insights is a dropdown and the LAST group of the menu: Overview (the
    // Business Pulse), Trends and Intelligence. It replaces the one "Insights"
    // row under Dashboard of 23 Oct 2026 (c0a3f6ae). The keys are the old
    // Health / Trends / Intelligence keys, so every plan sees what it did and
    // every old address opens its matching page (analytics/insightsBI).
    // Reports (the searchable catalogue) keeps its address as a merged row.
    {
      label: "Insights", icon: BarChart2, collapsible: true, sectionId: "arion_insights",
      items: [
        { key: "arion_ia_insights_health", label: "Overview", route: "/app/services/arion_ia_insights_health", activeRoutes: ["/app/services/arion_ia_insights_reports"] },
        { key: "arion_ia_insights_trends", label: "Trends", route: "/app/services/arion_ia_insights_trends" },
        { key: "arion_ia_insights_intelligence", label: "Intelligence", route: "/app/services/arion_ia_insights_intelligence" },
        // IDA as your manager (question 18): ARION's plan page, IDA Ultra (17 Nov 2026); its title from lib/managerNames.ts.
        { key: "arion_ia_insights_presence_plan", label: MANAGER_NAMES.arion.plan, route: "/app/services/arion_ia_insights_presence_plan" },
        { key: "arion_ia_insights_reports", label: "Reports", route: "/app/services/arion_ia_insights_reports", merged: true },
      ],
    },
  ],
};

// ─────────────────────────────────────────────────────────────────────────────
// SPARK navigation — F-84 re-alignment 2026-05-28 (mirrors OLIVER pattern).
//
// What changed vs v7.1:
//   - Admin section removed from main nav entirely. API Keys, Webhooks,
//     Secrets, Audit Log, Config Backup, Custom Fields, Calendar Sync,
//     and Approvals now live under the gear (SparkSettingsPage hub).
//   - Bottom standalone strip removed. Real-Time Activity + Usage moved
//     into Reporting. Plan & Pricing + API Reference + Engine Docs +
//     Smoke Test moved into the Settings hub (Ops & admin group).
//   - Service Category moved out of IA Insights into Settings (it's a
//     tenant config that drives benchmark selection, not a report).
//   - Sender Domains + Tracking + Audience Sync + Quiet Hours + Saved
//     Searches surfaced in Settings (not in main nav).
//
// SHAPE after refactor:
//   - 8 main-nav sections (down from 11) + Get Started/Overview at top
//   - Settings reached via the gear in the IconRail → SparkSettingsPage hub
//   - Lean main nav covers the daily-work surfaces only
// ─────────────────────────────────────────────────────────────────────────────
const SPARK_NAV: SubNavConfig = {
  productName: "SPARK",
  tagline: "CRM",
  groups: [
    {
      // F-87 — "Get Started" removed from nav. Onboarding now lives as a
      // dashboard banner (SparkSetupCard on SparkOverviewPage) that opens
      // SparkOnboardingWizard as a modal. A permanent "Get Started" nav
      // item told returning users "you're a beginner here forever" — the
      // banner self-hides when the required steps are complete.
      label: "",
      items: [
        { key: "spark_overview", label: "Dashboard", route: "/app/services/spark_overview" },
      ],
    },
    {
      label: "CRM", icon: Users, collapsible: true, sectionId: "spark_crm",
      items: [
        { key: "spark_contacts", label: "Contacts", route: "/app/services/spark_contacts" },
        // MERGED into the Contacts import modal 2026-07-30 (phase 4). The modal
        // now does everything this page did (file picker) plus xlsx, so hiding
        // it removes a nav item without removing a capability.
        { key: "spark_contact_import", label: "Import (CSV)", route: "/app/services/spark_contact_import", merged: true },
        // D-128 (2026-09-15, built 2026-09-16): UN-merged. Companies was a view
        // on Contacts; it is a destination again — company header, billing,
        // people with roles, locations, notes and activity — so it is a nav
        // item again. "merged" means "folded into another surface"; leaving the
        // flag on a page that is no longer folded in would hide the only way to
        // reach it from the nav (reference_nav_visibility_semantics).
        { key: "spark_accounts", label: "Companies", route: "/app/services/spark_accounts" },
        { key: "spark_lists", label: "Lists", route: "/app/services/spark_lists" },
        { key: "spark_segments", label: "Segments", route: "/app/services/spark_segments" },
        // MERGED into the contact record's Activity tab 2026-07-30 (phase 4).
        // Brandon: "Contact 360 - no clue what this is." Its only unique
        // content was email/SMS history + OLIVER jobs, which now render on the
        // record itself — one screen per person instead of two places to look.
        { key: "spark_contact_360", label: "Contact 360°", route: "/app/services/spark_contact_360", intelligence: true, merged: true },
        { key: "spark_health_score", label: "Health Score", route: "/app/services/spark_health_score", intelligence: true, merged: true },
      ],
    },
    {
      // Outreach = the act of sending a message. Active work. Anything
      // that runs on a schedule or by trigger is in Workflow & Automations.
      // Templates lives here (a feature with a library, not a setting) —
      // single entry covering Email + SMS + Translations via tabs inside.
      label: "Outreach", icon: Megaphone, collapsible: true, sectionId: "spark_outreach",
      items: [
        { key: "spark_campaigns", label: "Campaigns", route: "/app/services/spark_campaigns" },
        // F-91 + 2026-05-28 — Templates moved DOWN to Workflow & Automations
        // per founder decision. Library is configuration-like, used BY
        // campaigns rather than alongside them. Keeping reference here so
        // the move is documented.
        { key: "spark_newsletter", label: "Newsletter Studio", route: "/app/services/spark_newsletter" },
        { key: "spark_deliverability", label: "Deliverability", route: "/app/services/spark_deliverability", merged: true /* merged: status indicator on Settings -> Senders links to the full dashboard */ },
        // Sales & Leads menu (approved 2 Nov 2026, SCOPE_SALES_LEADS_MENU_BUILD):
        // Call list and Conversations moved up from Sales. Calling is outreach,
        // and so is answering a text, a call or a chat.
        // Process-flow phase 1 (2026-10-14): the calls a journey's "Create a
        // call task" step puts on the list, hottest first, five outcome buttons.
        { key: "spark_call_list", label: "Call list", route: "/app/services/spark_call_list" },
        // SPARK pack 2 (2026-09-09). Every text, call, voicemail and website
        // chat was reachable only THROUGH a lead, and both "is this a lead"
        // decisions refuse a greeting, so a live chat, or a text that had not
        // got to the point yet, had no screen anywhere.
        { key: "spark_conversations", label: "Conversations", route: "/app/services/spark_conversations" },
      ],
    },
    {
      label: "Capture", icon: Target, collapsible: true, sectionId: "spark_capture",
      items: [
        { key: "spark_forms", label: "Forms", route: "/app/services/spark_forms" },
        { key: "spark_form_builder", label: "Form Builder", route: "/app/services/spark_form_builder", merged: true /* merged: Forms opens the builder as a modal (F-104, 2026-05-28); this page is only a back-compat route for old deep links */ },
        { key: "spark_landing_pages", label: "Landing Pages", route: "/app/services/spark_landing_pages"},
        { key: "spark_qr_codes", label: "QR Codes", route: "/app/services/spark_qr_codes" },
      ],
    },
    {
      // F-89 — Workflow & Automations group, recognition-mirror of OLIVER's
      // same-named group. The mental model is "set it and forget it" — things
      // SPARK runs on its own, without you sending the message.
      //
      // Two sub-flavors live here:
      //   - Multi-step processes: Automations, Journeys, A/B Tests, Approvals,
      //     Workflow Triggers (the event sources that fire automations).
      //   - Always-on rules: Scoring, Routing, Auto-Tag, Anomaly Alerts
      //     (data-driven notifications).
      //
      // Lead Suppression + Lead Territories moved out of this group on
      // 2026-06-25 — they were absorbed into the unified Lead Inbox page
      // (Sales group) as tabs alongside the inbox itself.
      //
      // Keeping them in one group rather than two avoids the user having to
      // decide which sub-bucket their thing lives in — they all share the
      // mental model "configurable behavior that fires automatically".
      //
      // 2026-10-13 (Brandon): renamed "Journeys & Automations" so it is not
      // confused with ARGUS Workflow & Automations. A/B Tests left the nav (the
      // test is built inside the campaign; the results page is reached from the
      // campaign's A/B badge). Anomaly Alerts moved to IA Insights as "Alerts"
      // ("that's just a report").
      // 12 Nov 2026 (Brandon): renamed "Journeys" (Tasks, Journeys, Approvals,
      // Audience Sync); its Webhooks moved to ARGUS > Connections.
      label: "Journeys", icon: Zap, collapsible: true, sectionId: "spark_workflow",
      items: [
        // Process-flow phase 2 (2026-10-14): the Automations row (the four
        // recipe switches) and the Workflow Triggers page are DELETED. The
        // recipes are flows now (Journeys -> Start from a template), and the
        // triggers' one real job, calling another system, is the "Call a
        // webhook" step (Webhooks -> Use in a flow). Old links redirect to
        // Journeys (ServiceRouter).
        // F-CS.6 — admin for the lumen.spark_task rows that `task_call`
        // steps reference. Sits next to Workflows & Automations because
        // tasks ARE workflow building blocks — same mental model, same
        // group home.
        { key: "spark_tasks", label: "Tasks", route: "/app/services/spark_tasks"},
        { key: "spark_journey_builder", label: "Journeys", route: "/app/services/spark_journey_builder"},
        { key: "spark_approvals", label: "Approvals", route: "/app/services/spark_approvals"},
        // Templates moved here from Outreach (2026-05-28 founder decision).
        // It's a library used by other features — configuration-like, not
        // an active send surface.
        { key: "spark_templates", label: "Templates", route: "/app/services/spark_templates", merged: true /* merged: reachable from Campaigns -> Templates. Already unified Email+SMS+Translations into one library (F-91) */ },
        // 12 Nov 2026 (Brandon): Webhooks and Webhook deliveries MOVED to ARGUS >
        // Connections > Webhooks (ARGUS_NAV below, pages/argus/ArgusWebhooksPage);
        // the old addresses redirect there (ServiceRouter).
        { key: "spark_audience_sync", label: "Audience Sync", route: "/app/services/spark_audience_sync"},
        // Lead Suppression + Lead Territories used to live here as separate
        // entries; both were absorbed into the unified Lead Inbox page
        // (Sales group) as tabs on 2026-06-25.
      ],
    },
    {
      // Leads = the people trying to reach you and the businesses you find
      // (Sales & Leads menu, approved 2 Nov 2026). Lead suppression and
      // territories live as tabs inside the Lead Inbox page.
      label: "Leads", icon: UserPlus, collapsible: true, sectionId: "spark_leads_menu",
      items: [
        // Unified Lead Inbox page (2026-06-25): the page hosts the tabs (Lead
        // Inbox, Suppressed Domains, Territories). Legacy routes /spark_leads,
        // /spark_lead_suppression, /spark_lead_territories still resolve and
        // pre-select the correct tab.
        // UNIVERSAL, 2026-09-08 (SPARK pack 1). Both rows carried
        // `addon: "leadgen"`, which hid the Lead Inbox from every SPARK business
        // that had not bought the Leads package, including their OWN leads. A
        // web-chat conversation, a text, a missed call and a website form all
        // become rows in this inbox and none of them was purchased from us; the
        // add-on is about leads we FIND and sell, and the API already masks those
        // (services/leadgen/billing/mask + leadTierView) for a business that has
        // not paid for them.
        { key: "spark_lead_inbox", label: "Lead Inbox", route: "/app/services/spark_lead_inbox" },
        // Find leads (2 Nov 2026): New B2B Lead Search and Search Profiles in
        // one page. Its catalog key is the search's (spark_leadgen_new, the
        // SPARK Leads package), so a business with no package sees the row with
        // a lock and the page's plan card. AppShell keeps this row when the
        // search allow-list says no; the page says why (useLeadgenAccess).
        { key: "spark_leadgen_new", id: "spark_find_leads", label: "Find leads", route: "/app/services/spark_leadgen_new" },
        // How MANY sources a business may connect is a Leads-package question
        // the API answers at runtime, and connecting the first one is how the
        // inbox fills at all, so this row is open to every SPARK business.
        { key: "spark_lead_sources", label: "Lead sources", route: "/app/services/spark_lead_sources" },
      ],
    },
    {
      // Sales = deals with money attached (the SPARK Sales add-on, Essentials
      // and up). A page the plan does not include stays here with its lock and
      // opens on the plan card (PlanWall, SalesPlanAdds). The full forecast
      // report is reached from Deals > Full report, not from this menu.
      label: "Sales", icon: Briefcase, collapsible: true, sectionId: "spark_sales",
      items: [
        { key: "spark_deals", label: "Deals", route: "/app/services/spark_deals", activeRoutes: ["/app/services/spark_sales_forecast"] },
        { key: "spark_pipelines", label: "Pipelines", route: "/app/services/spark_pipelines"},
        // Every proposal and where it stands (2 Nov 2026). Its catalog key is
        // proposal tracking's (Essentials); quotes stay in OLIVER.
        { key: "spark_sales_quote_tracking", label: "Proposals", route: "/app/services/spark_sales_quote_tracking" },
        // Property Maps (Brandon approved the mockup 3 Nov 2026): every saved map and
        // Map a property. Its catalog key is the Measure buttons' (SPARK Pro since 6 Nov 2026, platform-api migration 115).
        { key: "spark_sales_property_measure", label: "Property Maps", route: "/app/services/spark_sales_property_measure" },
      ],
    },
    {
      label: "Customer Success", icon: Heart, collapsible: true, sectionId: "spark_customer_success",
      items: [
        { key: "spark_nps", label: "NPS", route: "/app/services/spark_nps"},
        { key: "spark_nps_schedules", label: "NPS Schedules", route: "/app/services/spark_nps_schedules"},
        // BACK IN NAV, 2026-09-09 (SPARK pack 2). It was cut with the note
        // "reviews live in ARION My Business/GBP", which left a business that
        // has SPARK and not ARION with no reputation surface at all — and the
        // reply box here saved text and stamped a "posted" date without ever
        // posting anything. Replies go to Google through ARION's publisher now,
        // and a business with no Google connection is told so in a sentence.
        { key: "spark_reviews", label: "Reputation Hub", route: "/app/services/spark_reviews" },
        { key: "spark_referrals", label: "Referrals", route: "/app/services/spark_referrals"},
      ],
    },
    // AI Tools (sectionId spark_intelligence) is gone, 23 Oct 2026. Brandon:
    // "We don't need this; the AI pieces for content and other items should
    // just be in their pieces. SPARK's email campaigns and new Email Studio
    // should just have the AI piece in them." AI Writer, its one visible row,
    // has no row anywhere: its writing is "Write with AI" in the campaign
    // composer, Email Studio and the social post composer
    // (components/spark/AiWriteAssist, gated on spark_ai_writer), and its
    // address opens Campaigns' New campaign. Contact Scoring and Activity
    // Stream sit with IA Insights, still merged (no row of their own).
    // 2026-07-26 (Brandon): the standalone "Reporting" nav group removed —
    // general/operational reporting lives under IA Insights → Reports now
    // (Real-Time Activity / Usage / Audit Log reachable from that hub; their
    // routes/pages stay so deep links don't 500). "STELLA Send Intelligence"
    // removed from nav too: its best-time-to-send analysis now ships as the
    // real spark_send_times report inside SPARK Intelligence (Campaign ROI →
    // Campaign Opportunities).
    // Cosmetic pass 2026-07-22 (Brandon): IA Insights is ALWAYS the bottom
    // section of every platform nav. Pure analytics; Service Category is in
    // Settings.
    // IA Insights was one row under Dashboard from 23 Oct 2026; since 1 Nov
    // 2026 it is the bottom group again (below).
    // IA Insights BI (approved by Brandon 1 Nov 2026, MOCKUP_SPARK_INSIGHTS_BI_2026-11-01):
    // Insights is a dropdown and the LAST group of the menu: Overview (the
    // Business Pulse), Trends and Intelligence. It replaces the one "Insights"
    // row under Dashboard of 23 Oct 2026 (c0a3f6ae). The keys are the old
    // Health / Trends / Intelligence keys, so every plan sees what it did and
    // every old address opens its matching page (analytics/insightsBI).
    // Reports (the searchable catalogue) keeps its address as a merged row.
    {
      label: "Insights", icon: BarChart2, collapsible: true, sectionId: "spark_insights",
      items: [
        { key: "spark_ia_insights_health", label: "Overview", route: "/app/services/spark_ia_insights_health", activeRoutes: ["/app/services/spark_ia_insights_reports", "/app/services/spark_anomaly_alerts", "/app/services/spark_intelligence", "/app/services/spark_activity_stream"] },
        { key: "spark_ia_insights_trends", label: "Trends", route: "/app/services/spark_ia_insights_trends" },
        { key: "spark_ia_insights_intelligence", label: "Intelligence", route: "/app/services/spark_ia_insights_intelligence" },
        // IDA as your manager (MOCKUP_IDA_MANAGER_BY_PLAN_2026-11-16 section 3b, question 15): SPARK's plan page, IDA Ultra since 17 Nov 2026 (its catalog row locks it below IDA Ultra; title from lib/managerNames.ts;
        // until LUMEN's IDA_MANAGERS_ENABLED is on the page says it is not switched on yet).
        { key: "spark_ia_insights_growth_plan", label: MANAGER_NAMES.spark.plan, route: "/app/services/spark_ia_insights_growth_plan" },
        { key: "spark_ia_insights_reports", label: "Reports", route: "/app/services/spark_ia_insights_reports", merged: true },
        // Opened from the SPARK Insights Overview, merged (no row of their own):
        // Alerts (moved from Journeys & Automations 2026-10-13: an alert is a
        // report), Contact Scoring and Activity Stream (from AI Tools, 23 Oct 2026).
        { key: "spark_anomaly_alerts", label: "Alerts", route: "/app/services/spark_anomaly_alerts", merged: true },
        { key: "spark_intelligence", label: "Contact Scoring", route: "/app/services/spark_intelligence", merged: true },
        { key: "spark_activity_stream", label: "Activity Stream", route: "/app/services/spark_activity_stream", merged: true },
      ],
    },
  ],
};

// CONSULTING_NAV — F1.1 + F1.7 + F1.10
//   - F1.1: "Requests Board" → "Service Requests"
//   - F1.10: Calendar & Events removed (timeline rendered inside Project Workspace)
//   - F1.9: "Onboard Client" is filtered out for non-founders by
//           applyConsultingNavFilter (AppShell.tsx)
const CONSULTING_NAV: SubNavConfig = {
  productName: "Consulting",
  tagline: "Projects",
  groups: [
    {
      label: "",
      items: [
        // 2026-06-29 — Founder-only surfaces relocated to /app/admin/consulting/*.
        // Overview / Deliverables remain client-readable at the legacy
        // /app/services/consulting_* paths. applyConsultingNavFilter in
        // AppShell continues to drop founder-only items for non-founders;
        // the URL move means founders + clients no longer share a nav row.
        { key: "consulting_overview",          label: "Overview",          route: "/app/services/consulting_overview" },
        { key: "consulting_tickets",           label: "Work",              route: "/app/admin/consulting/requests" },
        { key: "consulting_projects",          label: "Projects",          route: "/app/admin/consulting/projects" },
        { key: "consulting_deliverables",      label: "Deliverables",      route: "/app/services/consulting_deliverables" },
        { key: "consulting_documents",         label: "Document Library",  route: "/app/admin/consulting/document-library" },
        { key: "consulting_workspace",         label: "Clients",           route: "/app/admin/consulting/clients" },
        // Onboard Client wizard reachable at /app/admin/consulting/onboard-client
        // but intentionally NOT in the SubNav — launched from the Projects page
        // / Clients picker. Kept routable for deep links + email CTAs.
      ],
    },
  ],
};

// ─────────────────────────────────────────────────────────────────────────────
// FORGE — custom software built for individual clients.
//
// Unlike the platform products this is NOT one catalogue everybody could buy:
// each entry is software built for a specific client. A tenant only ever sees
// the build they own (gated on its own `forge_<software>` service key), so a
// second client's software never appears in a first client's nav.
//
// HESTIA is the first: non-profit case management. MS Moments is tenant #1.
// ─────────────────────────────────────────────────────────────────────────────
/* The icon beside each FORGE section's name, by the section's name. */
const FORGE_SECTION_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  Home: HomeIcon, Programs: Heart, Fundraising: Coins, Grants: Landmark, Contacts: Users, Settings,
};

/** The software key of "IDA Visual Analytics & Custom Reports": a software of its own, owned by no client's build. */
export const VISUAL_ANALYTICS_KEY = "visual_analytics";
/** Its first screen: where its picker entry opens (the other four are rows of its menu group). */
const VISUAL_ANALYTICS_ROOT = "/app/services/forge/reports/library";

/** One choice in the FORGE software picker: a client's build, or IDA Visual Analytics & Custom Reports. */
export interface PickerSoftware { slug: string; name: string; tagline: string; root: string; serviceKey: string }

/**
 * The software the menu shows, from the choices this business has: the one Visual Analytics' own addresses belong
 * to, else the one in the address, else the first build. A business with nothing to pick has none. PURE.
 */
export function pickSoftware(choices: PickerSoftware[], pathSlug: string | null, onOwnAddress: boolean): PickerSoftware | null {
  if (onOwnAddress) return choices.find((c) => c.slug === VISUAL_ANALYTICS_KEY) ?? null;
  return choices.find((c) => c.slug === pathSlug) ?? choices.find((c) => c.slug !== VISUAL_ANALYTICS_KEY) ?? choices[0] ?? null;
}

/**
 * Is a FORGE menu group listed? A client's build's sections (HESTIA's) show only while that build is the picked
 * software; IDA Visual Analytics & Custom Reports is a separate software (19 Nov 2026, Brandon: "showing under
 * settings navigation in HESTIA"), so its group shows only when it is the picked one, or on its own addresses
 * (a link from STELLA's Reports). Any other group (no softwareKey) always shows. PURE.
 */
export function forgeGroupShown(
  g: { softwareKey?: string; forgeSoftware?: string },
  o: { owned: ReadonlySet<string>; pickedSlug: string | null; onOwnAddress: boolean },
): boolean {
  if (g.softwareKey === VISUAL_ANALYTICS_KEY) return o.onOwnAddress || o.pickedSlug === VISUAL_ANALYTICS_KEY;
  if (!g.softwareKey) return true;
  if (o.onOwnAddress) return false;
  return o.owned.has(g.softwareKey) && (!g.forgeSoftware || g.forgeSoftware === o.pickedSlug);
}

const FORGE_NAV: SubNavConfig = {
  // 11 Nov 2026 (approved Settings > IDA): FORGE is the custom software built for a business; its
  // integrations and webhooks moved to ARGUS (Connections). The name is config/railLabels.ts.
  productName: FORGE_RAIL_LABEL,
  tagline: "FORGE",
  groups: [
    // ONE collapsible section per BUILD, generated from the software registry
    // (pages/forge/forgeSoftware.ts) rather than written out here.
    //
    // FORGE is a product LINE, not a product: it can host a build per client,
    // each with its own `forge_<slug>` entitlement so one client never sees
    // another's software. Hand-maintaining sections here would mean editing
    // this file for every new build — and an earlier revision that split ONE
    // build across three sibling sections showed the failure mode: with two
    // builds you get HESTIA, Fundraising, Reporting, OtherBuild, Fundraising…
    // and no way to tell which section belongs to which software.
    // 13 Nov 2026 (Brandon, mockup option A): platform > software > section
    // > feature. Each build contributes ITS OWN sections (forgeSoftware.ts
    // `sections`), tagged with the build; the menu shows only the sections of
    // the software picked at the top, so a second build is a choice in the
    // picker, never a second long list.
    ...FORGE_SOFTWARE.flatMap((sw) => softwareSections(sw).map((sec) => ({
      label: sec.label,
      icon: FORGE_SECTION_ICONS[sec.label] ?? Heart,
      collapsible: true,
      sectionId: `forge_${sw.slug}_${sec.label.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
      softwareKey: sw.serviceKey,
      forgeSoftware: sw.slug,
      landingRoute: screenRoute(sw.slug, sec.screens[0].path),
      items: [
        ...sec.screens.map((sc) => ({
          key: `forge_${sw.slug}_${sc.path || "overview"}`,
          label: sc.label,
          route: screenRoute(sw.slug, sc.path),
          end: !sc.path,
        })),
        // The section's last row: Plan & Pricing, FORGE Plan & Pricing on this software (19 Nov 2026).
        ...(sw.plansSection === sec.label ? [{ key: plansNavKey(sw.slug), label: "Plan & Pricing", route: plansNavRoute(sw.slug) }] : []),
      ],
    }))),
    // 11 Nov 2026 (Brandon: integrations, webhooks "and whatnot" move from FORGE to ARGUS): the
    // Integrations section (Integrations, Webhook connections) is ARGUS > Connections now; its
    // keys and addresses are unchanged (AppShell PLATFORM_PAGE_PRODUCT keeps the rail on ARGUS).
    // IDA Visual Analytics & Custom Reports (16 Nov 2026, Brandon: STELLA's custom reporting "goes into
    // IDA Visual Analytics & Custom Reports or whatever we're naming that software"; A10-2 12 Nov 2026).
    // STELLA's five Custom Reporting screens, the same screens and data, keyed as they were
    // (stella_report_*; platform-api 181 makes them FORGE rows, coming soon). The label lives in ONE
    // place, lib/customReportsHome.ts VISUAL_ANALYTICS_NAME; the help index reads this literal, so
    // test/custom-reports-forge-parity.test.mjs holds the two equal. No softwareKey: it is not one
    // client's bespoke build, so FORGE's "only your own software" rule never hides it. Who may open
    // the pages while the line is coming soon is oliver-api's answer (GET /reporting/access).
    {
      label: "IDA Visual Analytics & Custom Reports", icon: BarChart2, collapsible: true, sectionId: "forge_reports",
      // Its own software (19 Nov 2026, Brandon: it "is a seperate Custom software" and must not show under HESTIA's
      // menu): the key marks it as a line of its own, never one client's build; see VISUAL_ANALYTICS_KEY below.
      softwareKey: VISUAL_ANALYTICS_KEY,
      landingRoute: "/app/services/forge/reports/library",
      items: [
        { key: "stella_report_library", label: "Report Library", route: "/app/services/forge/reports/library" },
        { key: "stella_report_builder", label: "Report Builder", route: "/app/services/forge/reports/builder" },
        { key: "stella_report_dashboards", label: "Dashboards", route: "/app/services/forge/reports/dashboards" },
        { key: "stella_report_scheduled", label: "Scheduled Reports", route: "/app/services/forge/reports/scheduled" },
        { key: "stella_report_exports", label: "Exports", route: "/app/services/forge/reports/exports" },
      ],
    },
  ],
};

const PLACEHOLDER_NAV = (name: string, tagline: string): SubNavConfig => ({
  productName: name,
  tagline,
  groups: [
    {
      label: "",
      items: [{ key: `${name.toLowerCase()}_coming`, label: "Coming Soon", route: `/app/services/${name.toLowerCase()}_coming` }],
    },
  ],
});

// STELLA — Ledger + Unit Economics 4-nav shell (August build). Two live layers
// (Ledger, Unit Economics) + two locked/coming-soon layers (Database Manager,
// Custom Reporting) that show the catalog's plan badge. Supersedes the parked
// 0.1.0 MLP (Overview P&L + Expenses over oliver.expense).
//
// PLANS (2026-10-11, the feature catalog): every STELLA row names its key and
// nothing else; a row the plan does not include gets the lock with the
// catalog's `needs`, like every other product. The plan badges (STELLA_TAG) were
// on the Custom Reporting rows, which left STELLA for FORGE on 16 Nov 2026.
const STELLA_NAV: SubNavConfig = {
  productName: "STELLA",
  // 23 Oct 2026: the rail says "Ledger & Reporting"; the menu header says the same.
  tagline: "Ledger & Reporting",
  groups: [
    {
      // 2 Oct 2026 — the PRODUCT Dashboard, first and on its own, exactly the
      // shape of OLIVER / SPARK / ARION (a label-less group holding one
      // "Dashboard" item). Being the first item makes it what STELLA's rail
      // icon opens (first-item-wins in AppShell.defaultRouteFor). Brandon:
      // "Each feature has an overview and then STELLA is supposed to have it's
      // own dashboard/overview. all the other platforms call it a dashboard."
      label: "",
      items: [
        { key: "stella_dashboard", label: "Dashboard", route: "/app/services/stella_dashboard" },
        // The one "Insights" row that sat here from 23 Oct 2026 (c0a3f6ae) is the
        // Insights dropdown, the LAST group of the menu, since 16 Nov 2026 (below).
      ],
    },
    {
      // Payroll r17 (Codex r16 effort): while the old payroll is not saved, Bring in your old payroll is a row of its own right under
      // Dashboard (one click, not a click to open Payroll first). The group has no rows once it is saved, and the Payroll group's row takes over.
      label: "",
      items: [
        { key: "stella_payroll_runs", id: "stella_bring_in_top", label: "Bring in your old payroll", route: "/app/services/stella_payroll_runs?view=run&step=switch", bringInTop: "top" },
      ],
    },
    {
      // 2026-07-30 consolidation — founder capped every sub-nav at 8 items.
      // 18 → 6: Income/Recurring are Transactions tabs, Receipts is a modal
      // hint on Transactions, Mileage + Materials merged (two tabs), the
      // seven reports collapsed into ONE Reports page (P&L live, rest P2),
      // and Bank Connections + Period Close moved to the SETTINGS hub.
      label: "Ledger", icon: CreditCard, collapsible: true, sectionId: "stella_ledger",
      items: [
        // Overview FIRST (2026-07-30 design pass) — the Ledger feature's
        // overview and the group's landing (clicking "Ledger" opens it).
        // Since 2 Oct 2026 it is no longer STELLA's default landing — the
        // Dashboard group above is. Group sits at 8 items — the cap.
        { key: "stella_ledger_overview", label: "Overview", route: "/app/services/stella_ledger_overview" },
        { key: "stella_ledger_inbox", label: "Inbox", route: "/app/services/stella_ledger_inbox" },
        { key: "stella_ledger_transactions", label: "Transactions", route: "/app/services/stella_ledger_transactions" },
        { key: "stella_ledger_vendors", label: "Vendors & Customers", route: "/app/services/stella_ledger_vendors" },
        { key: "stella_ledger_coa", label: "Chart of Accounts", route: "/app/services/stella_ledger_coa" },
        { key: "stella_ledger_receipts", label: "Receipts", route: "/app/services/stella_ledger_receipts" },
        { key: "stella_ledger_mileage_materials", label: "Mileage & Materials", route: "/app/services/stella_ledger_mileage_materials" },
        { key: "stella_ledger_accounting", label: "Accounting", route: "/app/services/stella_ledger_accounting" },
      ],
    },
    {
      // Payroll (Brandon, 16 Nov 2026: "For STELLA, I'd add it's own section for this and when we
      // add Payroll that's where this will take over. Then we can add more to it now if needed or
      // when integrations come."). Pay estimate first: OLIVER's Team page read only, with the "do
      // they add up" bank check (MOCKUP_PAY_ESTIMATE_2026-11-16 screen 4). STELLA Payroll and the
      // payroll connections' Payroll runs (feat/payroll-connections-1116) join this group.
      label: "Payroll", icon: Wallet, collapsible: true, sectionId: "stella_payroll",
      items: [
        // STELLA Payroll (approved 7 Dec 2026, mockup decision 3): Run payroll, People and Taxes & forms, shown
        // only once the business added it. Views of the Payroll runs address, so they share its plan answer
        // (any STELLA plan) with no new catalog page; the two rows that were here keep their order.
        // Decision D6 (7 Dec 2026): the Pay estimate folded into STELLA Payroll as "Start a payroll run" (the hours from
        // jobs, the draft's start); OLIVER > Team > Pay estimate goes here too.
        { key: "stella_pay_estimate", label: "Start a payroll run", route: "/app/services/stella_pay_estimate" },
        // Payroll setup (Brandon 8 Dec 2026, Ledger & Reporting > Payroll): while setup is not finished, a row that opens the setup that
        // lives on Run payroll; it disappears once setup is done.
        { key: "stella_payroll_runs", id: "stella_payroll_setup", label: "Payroll setup", route: "/app/services/stella_payroll_runs?view=setup", stellaPayroll: true, stellaPayrollSetup: true },
        { key: "stella_payroll_runs", id: "stella_run_payroll", label: "Run payroll", route: "/app/services/stella_payroll_runs?view=run", stellaPayroll: true },
        // Payroll runs (ARGUS payroll connections, approved 16 Nov 2026; Brandon's later change: here in
        // STELLA's Payroll section, not Ledger): each run from the payroll service, posted as one entry,
        // the bank debits matched to it (pages/stella/StellaPayrollRunsPage). Any STELLA plan.
        { key: "stella_payroll_runs", label: "Payroll runs", route: "/app/services/stella_payroll_runs" },
        { key: "stella_payroll_runs", id: "stella_payroll_people", label: "People", route: "/app/services/stella_payroll_runs?view=people", stellaPayroll: true },
        { key: "stella_payroll_runs", id: "stella_payroll_taxes", label: "Taxes & forms", route: "/app/services/stella_payroll_runs?view=taxes", stellaPayroll: true },
        // Paid time off (mockup MOCKUP_STELLA_PAYROLL_PTO_2026-12-08, approved 7 Dec 2026, D17 decision 1): rules, paid holidays,
        // balances and the requests read-only, next to People and Taxes & forms because it changes pay. Every plan.
        { key: "stella_payroll_runs", id: "stella_payroll_time_off", label: "Time off", route: "/app/services/stella_payroll_runs?view=time_off", stellaPayroll: true },
        // Payroll review (STELLA Payroll plans, approved 7 Dec 2026, decision 7): the quarterly review and forecasts,
        // tabs Review | Forecasts. Only on the Authority plan; anyone else who opens the address sees "See Authority".
        { key: "stella_payroll_runs", id: "stella_payroll_review", label: "Payroll review", route: "/app/services/stella_payroll_runs?view=review", stellaPayrollReview: true },
        // Codex payroll r6 (9 Dec 2026): Bring in your old payroll straight from the Payroll menu (Authority, the plan that has it), not only through Run payroll.
        { key: "stella_payroll_runs", id: "stella_payroll_bring_in", label: "Bring in your old payroll", route: "/app/services/stella_payroll_runs?view=run&step=switch", stellaPayrollReview: true, bringInTop: "group" },
      ],
    },
    {
      // Month end (28 Nov 2026, RR-s2.1): the two jobs every month ends with were in two places (Ledger >
      // Accounting, tab 4 of 7, and Settings > STELLA > Period Close). A group of their own, because
      // Ledger is at its 8-row cap. Both rows are the one Month end page, opened on its step. It is a view
      // of the Accounting page's own address (?view=month_end), so it is the same catalog page with the
      // same plan answer: no new page key, and reconciliation stays on every STELLA plan.
      label: "Month end", icon: CreditCard, collapsible: true, sectionId: "stella_month_end",
      // 29 Nov 2026 (found on the Wave 1 click pass: the heading opened the group, not a page, while Ledger's
      // opens its Overview): the heading lands on the Month end page itself, on 1 Review, the group's own
      // page as Ledger's Overview is; never on its first row (Brandon, walk 11 Nov 2026).
      // 9 Dec 2026 (Codex money-loop r3): no step here, so Month end opens on the first step still to do (Close when 1 and 2 are done).
      landingRoute: "/app/services/stella_ledger_accounting?view=month_end",
      items: [
        { key: "stella_ledger_accounting", id: "stella_month_end_reconcile", label: "Reconcile", route: "/app/services/stella_ledger_accounting?view=month_end&step=reconcile" },
        { key: "stella_ledger_accounting", id: "stella_month_end_close", label: "Close the month", route: "/app/services/stella_ledger_accounting?view=month_end&step=close" },
      ],
    },
    {
      // STELLA pack 2 — a group of its own rather than a ninth item in Ledger:
      // the Ledger group is at the 8-item cap, and these three are read as a
      // set (what you owe · what you own · what you planned).
      label: "Bills, Assets & Budgets", icon: Wallet, collapsible: true, sectionId: "stella_books",
      items: [
        { key: "stella_bills", label: "Bills", route: "/app/services/stella_bills" },
        { key: "stella_assets", label: "Assets", route: "/app/services/stella_assets" },
        { key: "stella_budgets", label: "Budgets", route: "/app/services/stella_budgets" },
      ],
    },
    {
      label: "Unit Economics", icon: LineChart, collapsible: true, sectionId: "stella_ue",
      items: [
        { key: "stella_ue_margins", label: "Margins", route: "/app/services/stella_ue_margins" },
        // The mileage- and revenue-weighted methods inside are Pro (matrix 9);
        // that split is on the page, the page itself is every tier.
        { key: "stella_ue_allocations", label: "Allocations", route: "/app/services/stella_ue_allocations" },
        { key: "stella_ue_reconciliation", label: "Reconciliation", route: "/app/services/stella_ue_reconciliation" },
      ],
    },
    // 2026-07-30 founder decision: STELLA reports live under the platform IA
    // Insights pattern, NOT in the Ledger nav. Since 16 Nov 2026 that is the
    // Insights dropdown, the last group (below).
    // 22 Oct 2026 (Brandon): the Database Manager is retired; customers never
    // add or change platform data except through the products' own screens.
    // 23 Oct 2026: its last page, Tags, is a tab of Ledger > Transactions (tags
    // label money records), and STELLA's own Workflows item is gone: STELLA's
    // workflows are the one Workflow Builder (ARGUS > Workflows) filtered to
    // STELLA, linked from the STELLA Dashboard. Both old addresses redirect
    // (stella/stellaNavMap).
    // Custom Reporting LEFT STELLA on 16 Nov 2026 (Brandon: "Custom Reporting is also still there that
    // should be removed ... the rest goes into IDA Visual Analytics & Custom Reports"; A10-2, 12 Nov 2026).
    // Its five screens are FORGE > IDA Visual Analytics & Custom Reports (FORGE_NAV below, same keys);
    // their old addresses land there (lib/customReportsHome.ts). STELLA's accounting reports are
    // Insights > Reports.
    // IA Insights BI (16 Nov 2026, D-STELLA-INSIGHTS-OLD-TOP). Brandon: "the stella
    // insights did not get pushed properly in the release, I still see the old
    // insights at the top". STELLA's page moved onto the BI design on 11 Nov 2026
    // (a0c31b24) but its menu kept the 23 Oct "Insights" row under Dashboard. Now it
    // is the pattern ARION, SPARK and OLIVER have had since 1 Nov 2026 (approved,
    // MOCKUP_*_INSIGHTS_BI_2026-11-01; "those become the pattern for STELLA"):
    // Insights is a dropdown and the LAST group of the menu. STELLA has no Health
    // key and no Intelligence areas (analytics/insightsNav), so its one BI page is
    // the Overview on the Trends key; Intelligence and Reports (the statements,
    // with the Accountant pack) keep their addresses and gates as merged rows.
    {
      label: "Insights", icon: BarChart2, collapsible: true, sectionId: "stella_insights",
      items: [
        // 16 Nov 2026 (Brandon, after 418385ba went live: "Insights only has overview for STELLA where are
        // the trending and reporting?"): Overview, Trends and Reports, like ARION, SPARK and OLIVER.
        // STELLA's Overview and Trends share one key (analytics/insightsNav), so Trends is the same page
        // with ?g=trends (analytics/insightsBI parseBIAddress); Reports is the accountant's statements on
        // the BI full table (P&L, balance sheet, cash flow, trial balance, general ledger, aging, sales
        // tax, 1099, budget vs actual, the accountant pack), a menu row of its own again.
        // 7 Dec 2026 (Brandon: "this should be exactly like the other insights"): Intelligence is a row of its own,
        // as on ARION, SPARK and OLIVER (it was merged while STELLA had no scores).
        { key: "stella_ia_insights_trends", label: "Overview", route: "/app/services/stella_ia_insights_trends" },
        { key: "stella_ia_insights_trends", id: "stella_insights_trends_view", label: "Trends", route: "/app/services/stella_ia_insights_trends?g=trends" },
        { key: "stella_ia_insights_intelligence", label: "Intelligence", route: "/app/services/stella_ia_insights_intelligence" },
        // IDA Ultra's Profit Analyst (approved by Brandon 17 Nov 2026, MOCKUP_IDA_ULTRA_PROFIT_ANALYST_2026-11-17, question 2):
        // STELLA's plan page, in place of the planned row of 191 and on its catalog key, like the other three managers'
        // plan rows (its catalog row locks it; until oliver-api's switch is on the page says it is not switched on yet).
        // review/1125 (18 Nov 2026): its label is the one table's (src/lib/managerNames.ts), not a copy typed on its branch.
        { key: "stella_ia_insights_books_plan", label: MANAGER_NAMES.stella.plan, route: "/app/services/stella_ia_insights_books_plan" },
        { key: "stella_ledger_reports", label: "Reports", route: "/app/services/stella_ledger_reports" },
      ],
    },
  ],
};

// ─────────────────────────────────────────────────────────────────────────────
// F-86 + F-93 — Settings as its own IconRail destination.
//
// F-93 TAXONOMY (locked 2026-05-28):
//
//   FEATURE = distinct piece of functionality. Library of items. Users
//             *create*, *edit*, *use*. Example: Templates, Webhooks, Campaigns.
//             → Lives in MAIN NAV, with modal-driven CRUD.
//
//   SETTING = customization option. Toggle / on-off / single value /
//             pure config. Example: Quiet Hours, Custom Fields schema,
//             Service Category. → Lives in this Settings SubNav.
//
//   GLOBAL  = set once across the whole platform. → Lives in the
//             hamburger ☰ (Business Profile, Plan & Pricing, Team Members).
//
// Earlier I dumped ~22 SPARK items here without distinguishing. Founder
// called it: Templates and Webhooks are features (with libraries), not
// settings. Business Profile + Plan & Pricing are GLOBAL — already in
// the hamburger, never in here. This rewrite applies the taxonomy
// strictly.
// ─────────────────────────────────────────────────────────────────────────────
const SETTINGS_NAV: SubNavConfig = {
  productName: "Settings",
  tagline: "Per-product configuration",
  groups: [
    // 11 Nov 2026 (Brandon, approved walks/MOCKUP_IDA_SETTINGS_2026-11-11.html: "IDA = AI,
    // platforms = agents"): Settings > IDA, a view of argus_settings (gate-exempt when ARGUS is off).
    // 12 Nov 2026 (Brandon failed the 14-row menu: "way to big ... We don't have more then what 6
    // things in a sub nav, 8 if you have too"; approved walks/MOCKUP_IDA_SETTINGS_NAV_SIMPLE_2026-11-11.html):
    // five rows, one per page, no tabs (lib/idaSettings.ts IDA_PAGES; a test compares them). The 12
    // job rows left the menu for cards on the Agents page: they stay here merged (no row of their
    // own) so each job's page keeps its key, its address, its tour stop (from the Agents page) and
    // opens in Settings with this group open; the Agents row stays lit on a job's page and carries
    // every job's Needs you count added up.
    {
      label: "IDA", icon: Sparkles, collapsible: true, sectionId: "settings_ida",
      items: [
        { key: "argus_settings", id: "ida_settings", label: "What IDA may do", route: "/app/services/argus_settings?view=ida&tab=do" },
        // 16 Nov 2026 (walks/MOCKUP_CONNECT_YOUR_AI_2026-11-10.html): only where Connect your AI is switched on.
        { key: "argus_settings", id: "ida_connect", label: "Connect your AI", route: "/app/services/argus_settings?view=ida&tab=connect", connectAi: true },
        { key: "argus_agents", id: "ida_agents", label: "Agents", route: "/app/services/argus_settings?view=ida&tab=agents", needAll: true, activeRoutes: ["/app/services/argus_agent_"] },
        { key: "argus_settings", id: "ida_about", label: "How IDA works for you", route: "/app/services/argus_settings?view=ida&tab=about" },
        // 10 Dec 2026 (IDA voice phase 2): the voice calibration's result and Re-run.
        { key: "argus_settings", id: "ida_voice", label: "Voice", route: "/app/services/argus_settings?view=ida&tab=voice" },
        { key: "argus_settings", id: "ida_usage", label: "Usage and limits", route: "/app/services/argus_settings?view=ida&tab=usage" },
        { key: "argus_settings", id: "ida_log", label: "What IDA did", route: "/app/services/argus_settings?view=ida&tab=log" },
        // Each job's page: no menu row; opened from its card on Agents (lib/agentNav.ts ROLE_NAV, written out for the help index).
        { key: "argus_agent_arion", id: "role_arion.social", label: "ARION - Social", route: "/app/services/argus_agent_arion?role=arion.social", needRole: "arion.social", merged: true, openFrom: { route: "/app/services/argus_settings?view=ida&tab=agents", selector: '[data-ida-job="arion.social"] a' } },
        { key: "argus_agent_arion", id: "role_arion.blog", label: "ARION - Blog", route: "/app/services/argus_agent_arion?role=arion.blog", needRole: "arion.blog", merged: true, openFrom: { route: "/app/services/argus_settings?view=ida&tab=agents", selector: '[data-ida-job="arion.blog"] a' } },
        { key: "argus_agent_arion", id: "role_arion.reviews", label: "ARION - Reviews", route: "/app/services/argus_agent_arion?role=arion.reviews", needRole: "arion.reviews", merged: true, openFrom: { route: "/app/services/argus_settings?view=ida&tab=agents", selector: '[data-ida-job="arion.reviews"] a' } },
        { key: "argus_agent_arion", id: "role_arion.seo", label: "ARION - SEO", route: "/app/services/argus_agent_arion?role=arion.seo", needRole: "arion.seo", merged: true, openFrom: { route: "/app/services/argus_settings?view=ida&tab=agents", selector: '[data-ida-job="arion.seo"] a' } },
        { key: "argus_agent_arion", id: "role_arion.paid_social", label: "ARION - Social Marketing", route: "/app/services/argus_agent_arion?role=arion.paid_social", needRole: "arion.paid_social", merged: true, openFrom: { route: "/app/services/argus_settings?view=ida&tab=agents", selector: '[data-ida-job="arion.paid_social"] a' } },
        { key: "argus_agent_arion", id: "role_arion.sem", label: "ARION - SE Marketing", route: "/app/services/argus_agent_arion?role=arion.sem", needRole: "arion.sem", merged: true, openFrom: { route: "/app/services/argus_settings?view=ida&tab=agents", selector: '[data-ida-job="arion.sem"] a' } },
        { key: "argus_agent_spark", id: "role_spark.bulk", label: "SPARK - Bulk Marketing", route: "/app/services/argus_agent_spark?role=spark.bulk", needRole: "spark.bulk", merged: true, openFrom: { route: "/app/services/argus_settings?view=ida&tab=agents", selector: '[data-ida-job="spark.bulk"] a' } },
        { key: "argus_agent_spark", id: "role_spark.promotions", label: "SPARK - Promotions", route: "/app/services/argus_agent_spark?role=spark.promotions", needRole: "spark.promotions", merged: true, openFrom: { route: "/app/services/argus_settings?view=ida&tab=agents", selector: '[data-ida-job="spark.promotions"] a' } },
        { key: "argus_agent_oliver", id: "role_oliver.outreach", label: "OLIVER - Customer Outreach", route: "/app/services/argus_agent_oliver?role=oliver.outreach", needRole: "oliver.outreach", merged: true, openFrom: { route: "/app/services/argus_settings?view=ida&tab=agents", selector: '[data-ida-job="oliver.outreach"] a' } },
        { key: "argus_agent_oliver", id: "role_oliver.scheduling", label: "OLIVER - Scheduling", route: "/app/services/argus_agent_oliver?role=oliver.scheduling", needRole: "oliver.scheduling", merged: true, openFrom: { route: "/app/services/argus_settings?view=ida&tab=agents", selector: '[data-ida-job="oliver.scheduling"] a' } },
        { key: "argus_agent_oliver", id: "role_oliver.assistant", label: "OLIVER - Virtual Assistant", route: "/app/services/argus_agent_oliver?role=oliver.assistant", needRole: "oliver.assistant", merged: true, openFrom: { route: "/app/services/argus_settings?view=ida&tab=agents", selector: '[data-ida-job="oliver.assistant"] a' } },
        { key: "argus_agent_argus", id: "role_argus.research", label: "ARGUS - Research", route: "/app/services/argus_agent_argus?role=argus.research", needRole: "argus.research", merged: true, openFrom: { route: "/app/services/argus_settings?view=ida&tab=agents", selector: '[data-ida-job="argus.research"] a' } },
        // STELLA's agent page (no role in the menu yet) opens in Settings too.
        { key: "argus_agent_stella", label: "STELLA agent", route: "/app/services/argus_agent_stella", merged: true },
      ],
    },
    {
      label: "ARION", icon: Monitor, collapsible: true, sectionId: "settings_arion",
      items: [
        // Service Area = single-value config (setting).
        // REMOVED 2026-07-21: arion_brand — My Brand is a FEATURE section in
        //   the ARION main nav (Brandon's IA re-cut). Having it registered
        //   here put arion_brand in SETTINGS_KEYS, so landing on the My Brand
        //   hub flipped the whole shell into the Settings panel. Brand
        //   IDENTITY config remains a GLOBAL (hamburger > Brand Identity).
        // arion_plugin_provisioning RETURNED here 2026-07-21 (Brandon, My
        //   Brand verification pass): provisioning is a setup/config concern,
        //   not a daily-work feature — reversing the earlier feature→main-nav
        //   move. arion_usage stays OUT of both navs (global hamburger hub).
        // The Agents entry that lived here (2026-09-05) is gone: the work moved
        // to ARGUS → Your team → The web person (2026-10-08), and the old route
        // redirects there.
        { key: "arion_service_area", label: "Service Area", route: "/app/services/arion_service_area" },
        { key: "arion_plugin_provisioning", label: "Plugin Provisioning", route: "/app/services/arion_plugin_provisioning" },
        // 22 Oct 2026 (SCOPE_ARION_REDESIGN step 5): Static or WordPress, and Tracking & scripts.
        { key: "arion_publishing", label: "Publishing", route: "/app/services/arion_publishing" },
        // 1 Nov 2026: Brand kit is a setting (logo, colors, fonts, voice), not a studio.
        { key: "my_brand_voice", label: "Brand kit", route: "/app/services/my_brand_voice" },
      ],
    },
    {
      label: "OLIVER", icon: Wrench, collapsible: true, sectionId: "settings_oliver",
      items: [
        // Business Setup = foundational config + Stripe connect (mixed
        // but mostly setup — kept as setting).
        // Workflow Settings = toggles for reschedule/no-show policy (setting).
        // Service Categories = taxonomy config for worker skills (setting).
        // Team Access = role assignment config (borderline; kept here for
        // now — moving it out would force a separate Team Management page
        // that doesn't justify its own main-nav slot).
        // REMOVED: oliver_booking (feature, in main nav)
        // REMOVED: oliver_portal_domains (feature, in main nav W&A)
        // REMOVED: oliver_coupons (feature, in main nav Products & Services)
        // REMOVED: oliver_categories (feature, in main nav Products & Services)
        // oliver_templates came back here 2026-08-19, reversing F-93. It is how
        // your documents LOOK — letterhead, colours, which template an invoice
        // or proposal renders with. That is configuration you set once, and it
        // belongs beside the invoice template in Business Setup rather than in
        // Billing, where it sat four rows from a different row also called
        // "Templates" and nothing on screen said which was which.
        // REMOVED: oliver_addons (feature, in main nav W&A)
        { key: "oliver_settings", label: "Business Setup", route: "/app/services/oliver_settings" },
        // OLIVER app versions (approved 19 Nov 2026, mockup screen 1): what the crew app and the customers' app
        // are for. Catalog oliver_app_versions (Standard and up; the crew version is Pro and up).
        { key: "oliver_app_versions", label: "Your apps", route: "/app/services/oliver_app_versions" },
        { key: "oliver_templates", label: "Document Design", route: "/app/services/oliver_templates" },
        { key: "oliver_workflow_settings", label: "Workflow Settings", route: "/app/services/oliver_workflow_settings" },
        { key: "oliver_service_categories", label: "Service Categories", route: "/app/services/oliver_service_categories" },
        { key: "oliver_team_access", label: "Team Access", route: "/app/services/oliver_team_access" },
        // Multi-location (Business earns the 2nd location; the default one is
        // viewable/editable at every tier, so its catalog row has no tier).
        { key: "oliver_locations", label: "Locations", route: "/app/services/oliver_locations" },
      ],
    },
    {
      label: "SPARK", icon: Megaphone, collapsible: true, sectionId: "settings_spark",
      items: [
        // True settings only — every item is a toggle / single-value config
        // / setup config. Features moved to main nav (Templates → Outreach,
        // Webhooks + Audience Sync → Workflow & Automations, Review Widget
        // → Customer Success, Audit Log → Reports). Business Profile +
        // Plan & Pricing are global, live in hamburger.
        // SPARK Composer v1.1 (2026-06-24) — sender setup is now a 2-card
        // pick (IA default vs white-label) and Senders + Signatures are
        // separate CRUD pages alongside Sender Domains.
        // 2026-09-01 — was TWO entries, "Sender Setup" and "Senders", which is
        // the plumbing showing through: one listed sender DOMAINS, the other
        // listed the addresses, and "Add sender" on the second was disabled
        // until you had been to the first. Nobody thinks in domains — they
        // think "I want to send as hello@". One entry now; adding a sender runs
        // the whole setup, domain and all.
        // 20 Oct 2026 (Brandon): Basic / Moderate / Advanced and the rules that move people.
        { key: "spark_customer_lifecycle", label: "Customer lifecycle", route: "/app/services/spark_customer_lifecycle" },
        { key: "spark_senders", label: "Senders", route: "/app/services/spark_senders" },
        { key: "spark_signatures", label: "Signatures", route: "/app/services/spark_signatures" },
        { key: "spark_api_keys", label: "API Keys", route: "/app/services/spark_api_keys" },
        { key: "spark_secrets", label: "Business Secrets", route: "/app/services/spark_secrets" },
        { key: "spark_custom_fields", label: "Custom Fields", route: "/app/services/spark_custom_fields" },
        { key: "spark_quiet_hours", label: "Quiet Hours", route: "/app/services/spark_quiet_hours" },
        { key: "spark_tracking", label: "Tracking Pixels", route: "/app/services/spark_tracking" },
        { key: "spark_calendar_sync", label: "Calendar Sync", route: "/app/services/spark_calendar_sync" },
        { key: "spark_service_category", label: "Service Category", route: "/app/services/spark_service_category" },
        { key: "spark_config_backup", label: "Config Backup", route: "/app/services/spark_config_backup" },
      ],
    },
    {
      label: "STELLA", icon: BarChart2, collapsible: true, sectionId: "settings_stella",
      items: [
        // 2026-07-30 — founder's call: Bank Connections + Period Close are
        // configuration, not daily-work nav. They moved here from the STELLA
        // Ledger group (keys renamed stella_ledger_* → stella_settings_* so
        // SETTINGS_KEYS/deriveProduct routes them to Settings mode WITHOUT
        // hijacking the STELLA SubNav — the stella_settings_coming trap).
        { key: "stella_settings_bank", label: "Bank and card accounts", route: "/app/services/stella_settings_bank" },
        { key: "stella_settings_period_close", label: "Period Close", route: "/app/services/stella_settings_period_close" },
        { key: "stella_settings_sales_tax", label: "Sales tax", route: "/app/services/stella_settings_sales_tax" },
      ],
    },
    // Settings > FORGE held one "Coming Soon" row; removed 23 Oct 2026 (Brandon:
    // "Nothing is 'on it's own'") until FORGE has a real setting.
    {
      label: "ARGUS", icon: Sparkles, collapsible: true, sectionId: "settings_argus",
      items: [
        // 2026-10-08 — was ONE "Coming Soon" row (argus_coming) while ARGUS was
        // live. Now the real settings page: Agents, Workflows, the usage plan.
        // NEVER add this key to ARGUS_NAV (SETTINGS_KEYS would hijack it).
        { key: "argus_settings", label: "ARGUS settings", route: "/app/services/argus_settings" },
        // 6 Nov 2026 the What IDA may do row sat here (?view=permissions); 11 Nov 2026 it is the
        // first row of Settings > IDA (above), and the old address redirects there.
      ],
    },
  ],
};

// Set of every key that lives under Settings — used by AppShell.deriveProduct
// to recognise a settings-mode URL even though the URL prefix is still the
// product code (oliver_settings, spark_account_profile, etc.).
export const SETTINGS_KEYS = new Set<string>(
  SETTINGS_NAV.groups.flatMap((g) => g.items.map((i) => i.key)),
);

// v9.3 — ARGUS subnav mirrors per-platform IA Insights pattern (2026-06-22).
// Brandon's call: ARGUS Insights should look identical in structure to
// ARION/SPARK/OLIVER → IA Insights. Three items:
//
//   - Health  (no tag — matches per-platform Health)
//   - Trends  (ARGUS tag — matches per-platform Trends w/ platform tag)
//   - Intelligence  (ARGUS tag — the live multi-platform 6-report page,
//                    routed via the canonical `argus_cross_platform` key;
//                    legacy `argus_cross_channel` remains a back-compat alias.)
//
// "Platform Diagnostics" (argus_intelligence, the ARGUS-internal coming-soon
// connectivity/automation-ROI set) dropped from the visible nav — folds into
// Intelligence per spec rename. The page route still resolves by URL for
// any deep links, but no nav entry surfaces it.
const ARGUS_NAV: SubNavConfig = {
  productName: "ARGUS",
  // 11 Nov 2026 (approved Settings > IDA): ARGUS is the backend and the integrations agent.
  tagline: ARGUS_RAIL_LABEL,
  groups: [
    // 31 Oct 2026 (Brandon, SCOPE_ARGUS_NAVIGATION_2026-10-31, approved "yes,
    // build it"): "Lets do like AI Projects & Chat. Then put the chats in here,
    // maybe add a projects navigation section where they can create new ones,
    // remove/archive old ones. Then it should be Agents. That should have like
    // ARION - Social, ARION - Blog, etc, right? Then it should follow the same
    // flow as the rest of the navigation. I'm not sure why there is the
    // italicized agents and workflows."
    // Collapsible sections like OLIVER's, no italic headings. The rows' keys
    // are the catalog keys they always were (argus_chat, argus_agent_<agent>),
    // so the plan wall and the product gate are unchanged; `id` names each row.
    // 11 Nov 2026 (approved Ask IDA mockup, walks/MOCKUP_ASK_IDA_CHAT_2026-11-10.html): AI Projects
    // and Chat left this menu. The chats and projects are Ask IDA's full page, its own entry at
    // the top of the left rail (IconRail "ida"); IDA is the AI, ARGUS keeps agents, workflows
    // and automations. The address (/app/services/argus_chat?view=new|chats|projects) is unchanged.
    // 11 Nov 2026 (Brandon, approved Settings > IDA: "IDA = AI, platforms = agents"): the Agents
    // section (Overview and one row per role) moved to Settings > IDA with the same keys and
    // addresses; the Overview's address opens Settings > IDA > Agents.
    {
      label: "Workflows", icon: Zap, collapsible: true, sectionId: "argus_workflow",
      items: [
        { key: "argus_workflows",      label: "Workflows", route: "/app/services/argus_workflows", tag: { label: "ARGUS", color: productColor("argus") } },
        // Flow phase 3 fix round (15 Oct 2026): every per-feature setting that
        // makes something happen on its own, its own row (catalog key
        // argus_automations, platform-api 059), no longer a tab on Workflows.
        { key: "argus_automations",    label: "Automations", route: "/app/services/argus_automations" },
      ],
    },
    {
      // 11 Nov 2026 (Brandon: integrations, webhooks "and whatnot" move from FORGE to ARGUS; "That's
      // the paid piece for argus. Connect your Quickbooks, connect your 3rd party website"): the keys
      // and addresses are FORGE's as before (catalog rows forge_integrations, flow_custom_steps).
      label: "Connections", icon: Server, collapsible: true, sectionId: "argus_connections",
      items: [
        // Its Payroll page (ARGUS payroll connections, 16 Nov 2026), the app pages and the Connect your AI page (16 Nov 2026)
        // are pages below Integrations, not rows.
        { key: "forge_integrations", label: "Integrations", route: "/app/services/forge_integrations", activeRoutes: ["/app/services/argus/payroll", "/app/services/argus/integrations", "/app/services/argus/connect-your-ai"] },
        // Process-flow phase 3 (2026-10-15): webhook connections in and out, made once and used in
        // any flow. Gated by the platform's Custom flow steps (flow_custom_steps, a Business plan).
        { key: "flow_custom_steps", label: "Webhook connections", route: "/app/services/flow_custom_steps" },
        // 12 Nov 2026 (Brandon: SPARK's Webhooks page moves into ARGUS > Connections as ONE Webhooks
        // page beside Webhook connections): SPARK's event subscriptions and Webhook deliveries as two
        // tabs (lib/argusWebhooks ARGUS_WEBHOOKS_ROUTE; literal here, help reads it). The keys are SPARK's catalog keys, so the plan and the SPARK subscription still gate
        // them (the row locks on SPARK, MOVED_ROW_PRODUCT; the route on spark_webhooks, App.tsx).
        { key: "spark_webhooks", label: "Webhooks", route: "/app/services/argus/webhooks" },
        { key: "spark_webhook_deliveries", label: "Webhook deliveries", route: "/app/services/argus/webhooks?tab=deliveries", merged: true },
      ],
    },
    {
      // IA Insights (23 Oct 2026): "Insights" opens the ARGUS home, the Business
      // Pulse first, then every product's areas. Trends and Cross-Platform hold
      // its areas (merged rows, their keys gate them).
      label: "Insights", icon: BarChart2, collapsible: true, sectionId: "argus_insights",
      items: [
        { key: "argus_health",       label: "Insights",             route: "/app/services/argus_health", activeRoutes: ["/app/services/argus_trends", "/app/services/argus_cross_platform", "/app/services/argus_ia_insights"] },
        { key: "argus_trends",       label: "Trends",               route: "/app/services/argus_trends", merged: true },
        { key: "argus_cross_platform", label: "Cross-Platform Intelligence", route: "/app/services/argus_cross_platform", merged: true },
      ],
    },
  ],
};

// 2026-06-22 — MY_BRAND_NAV REMOVED. My Brand was a premature Wave-2 add
// for the Q4 2026 deferred product; the top-level slot has been pulled from
// IconRail and SubNav. Sub-pages still exist under /pages/myBrand/* and
// the routes remain unregistered in ServiceRouter (kept on disk for the
// eventual Q4 build, but unreachable from nav).
// The legitimate ARION-internal "My Brand" entry (route /app/services/arion_brand)
// stays in ARION_NAV and ARION Settings — see arion_brand entries below.

export const SUB_NAV_CONFIGS: Record<ProductKey, SubNavConfig | null> = {
  // Ask IDA's full page has its own projects and chats on its left (approved mockup, state C): no sub-nav.
  ida: null,
  overview: null, // overview uses the flat Overview page, no sub-nav
  arion: ARION_NAV,
  oliver: OLIVER_NAV,
  spark: SPARK_NAV,
  consulting: CONSULTING_NAV,
  stella: STELLA_NAV,
  forge: FORGE_NAV,
  argus: ARGUS_NAV,
  settings: SETTINGS_NAV,
};

// ── Component ────────────────────────────────────────────────

interface SubNavProps {
  config: SubNavConfig;
  /** The phone / tablet menu sheet or overlay: a section header only opens its list there,
   *  because a page change closes the menu before you can pick (Brandon, walk 11 Nov 2026). */
  inMenu?: boolean;
}

/**
 * Where a collapsible section header goes when clicked, or null to only open its list.
 * Brandon, walk 11 Nov 2026: "Menu>Digital Presence>Creative studio>automatically opens Social
 * Studio ... it should open the drop down for creative studio and let me pick canvas or social or
 * media." In the menu sheet a header never navigates. On desktop it lands on the section's own
 * Overview (or explicit landingRoute) and otherwise only opens the list.
 */
export function sectionLandingRoute(group: { landingRoute?: string; items: { route: string; label: string }[] }, inMenu: boolean): string | undefined {
  if (inMenu) return undefined;
  if (group.landingRoute) return group.landingRoute;
  const first = group.items[0];
  return first && /^overview$/i.test(first.label.trim()) ? first.route : undefined;
}

/**
 * Whether a header's landing page is another page than the one open: a click then navigates; on the
 * landing page itself it opens or closes the list. A landing with no query is another page when the open
 * page names a ?view= (Settings > ARGUS vs Settings > IDA, 11 Nov 2026). A landing WITH a query (Month end,
 * 29 Nov 2026: ?view=month_end&step=review) is the open page only when every one of its values matches.
 */
export function isOtherPage(landingRoute: string, pathname: string, search: string): boolean {
  const [path, query] = landingRoute.split("?");
  if (pathname !== path) return true;
  const open = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  if (!query) return open.get("view") !== null;
  for (const [k, v] of new URLSearchParams(query)) if (open.get(k) !== v) return true;
  return false;
}

// Determine which section should auto-expand based on current path.
// Each entry maps a path predicate to a sectionId (which must match a group's sectionId).
/**
 * route → sectionId, DERIVED from the nav config itself.
 *
 * The hand-written `path.includes(...)` chain below has drifted from the nav
 * three times, because moving an item between groups doesn't touch it. Found
 * 2026-07-28 while walking the tours:
 *   - /spark_templates returned "spark_outreach" but the item now lives in
 *     Workflow & Automations
 *   - /spark_lead_inbox matched nothing at all (the Sales test is
 *     "/spark_leads", which "spark_lead_inbox" does not contain)
 *   - arion_ia_insights_* had no mapping whatsoever
 * In each case the wrong group expanded (or none did), so the page you were
 * looking at stayed hidden inside a collapsed group.
 *
 * Every nav item already knows its group, so read it from there. Built once,
 * and it cannot go stale — moving an item updates this automatically.
 */
const ROUTE_TO_SECTION: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  for (const config of Object.values(SUB_NAV_CONFIGS)) {
    if (!config) continue;
    for (const group of config.groups) {
      const sid = (group as { sectionId?: string }).sectionId;
      if (!sid) continue;
      for (const item of group.items) {
        // FIRST claim wins. Three routes appear in both a main-nav group and
        // the Settings hub (oliver_service_categories, oliver_workflow_settings,
        // stella_coming); main nav is declared first and is where users expect
        // to be shown, so don't let the settings entry overwrite it.
        // A row whose address carries a query (ARGUS's role and chat rows) opens its group by its path.
        const path = item.route ? item.route.split("?")[0] : "";
        if (path && !map[path]) map[path] = sid;
      }
    }
  }
  return map;
})();

function getDefaultSection(path: string, search = ""): string | null {
  // 11 Nov 2026 (approved Settings > IDA): one address, two Settings groups. ?view=ida is
  // Settings > IDA; the plain address is Settings > ARGUS.
  if (path === "/app/services/argus_settings") {
    return new URLSearchParams(search.startsWith("?") ? search.slice(1) : search).get("view") === "ida" ? "settings_ida" : "settings_argus";
  }
  // 28 Nov 2026 (RR-s2.1): one address, two STELLA groups. ?view=month_end is Month end; the plain
  // address is Ledger > Accounting.
  if (path === "/app/services/stella_ledger_accounting"
      && new URLSearchParams(search.startsWith("?") ? search.slice(1) : search).get("view") === "month_end") {
    return "stella_month_end";
  }
  // Exact nav route wins — this is the authoritative answer whenever the
  // path IS a nav destination. The legacy chain below still handles retired
  // routes and deep links that aren't in the nav any more.
  const exact = ROUTE_TO_SECTION[path];
  if (exact) return exact;

  // F-93 — Settings auto-expand. ONLY the routes that are CURRENTLY in
  // Settings should expand a settings group. Routes that moved OUT to
  // main nav (Templates, Webhooks, Audience Sync, Audit Log, Review Widget,
  // Coupons, Categories, Booking, etc.) are intentionally excluded —
  // they expand their main-nav group instead.
  if (path.includes("/oliver_settings") || path.includes("/oliver_app_versions") || path.includes("/oliver_templates") || path.includes("/oliver_workflow_settings") || path.includes("/oliver_service_categories") || path.includes("/oliver_team_access") || path.includes("/oliver_locations")) return "settings_oliver";
  if (path.includes("/arion_service_area") || path.includes("/arion_plugin_provisioning") || path.includes("/arion_publishing") || path.includes("/my_brand_voice")) return "settings_arion";
  // My Brand is a FEATURE section in the ARION main nav (IA re-cut 2026-07-21)
  // — the hub (arion_brand) and every my_brand_* child expand it.
  if (path.includes("/arion_brand") || path.includes("/my_brand_")) return "arion_my_brand";
  if (
    path.includes("/spark_customer_lifecycle") ||
    path.includes("/spark_sender_domains") ||
    path.includes("/spark_senders") ||
    path.includes("/spark_signatures") ||
    path.includes("/spark_api_keys") ||
    path.includes("/spark_secrets") ||
    path.includes("/spark_custom_fields") ||
    path.includes("/spark_quiet_hours") ||
    path.includes("/spark_tracking") ||
    path.includes("/spark_calendar_sync") ||
    path.includes("/spark_service_category") ||
    path.includes("/spark_config_backup")
  ) return "settings_spark";
  if (path.includes("/stella_settings_bank") || path.includes("/stella_settings_period_close")
      || path.includes("/stella_settings_sales_tax")) return "settings_stella";
  if (path.includes("/stella_bills") || path.includes("/stella_assets") || path.includes("/stella_budgets")) return "stella_books";

  // STELLA sections (Ledger / Unit Economics / Custom Reporting / Insights). Reports
  // is STELLA Insights (the last group, the Insights dropdown, since 16 Nov 2026):
  // check it BEFORE the stella_ledger_ prefix match or the Ledger group would expand.
  if (path.includes("/stella_ledger_reports") || path.includes("/stella_ia_insights_")) return "stella_insights";
  if (path.includes("/stella_pay_estimate") || path.includes("/stella_payroll_runs")) return "stella_payroll";
  if (path.includes("/stella_ledger_")) return "stella_ledger";
  if (path.includes("/stella_ue_")) return "stella_ue";
  // FORGE > IDA Visual Analytics & Custom Reports (16 Nov 2026): a deep link below its rows opens the group.
  const forgeReports = forgeReportsSection(path);
  if (forgeReports) return forgeReports;

  // ARION sections (the 22 Oct 2026 navigation: Security is under Hosting,
  // Site speed under Website Analytics, Media under Website, the Search
  // section is part of SEO). Old addresses redirect, so these only catch
  // deep links that are not menu rows.
  if (path.includes("arion_website_security") || path.includes("arion_website_updates")) return "hosting";
  if (path.includes("arion_website_performance_cache")) return "analytics";
  if (path.includes("arion_website_")) return "website";
  if (path.includes("arion_hosting_")) return "hosting";
  if (path.includes("/arion_mailboxes")) return "hosting";
  if (path.includes("arion_analytics_")) return "analytics";
  // The SEO report opens from Insights > All reports (22 Oct 2026); no group to open.
  if (path.includes("arion_seo_reports")) return null;
  if (path.includes("arion_seo_")) return "seo";
  if (path.includes("arion_search_")) return "seo";
  if (path.includes("arion_business_")) return "business";
  // SPARK sections — F-84 refactored auto-expand. Admin items now live in
  // the Settings hub (not in main nav); their auto-expand entries are
  // removed because hitting one of those routes opens the page directly
  // (e.g. /spark_audit_log) without needing a main-nav group to expand.
  if (path.includes("/spark_contacts") || path.includes("/spark_contact_") || path.includes("/spark_accounts") || path.includes("/spark_lists") || path.includes("/spark_tags") || path.includes("/spark_segments") || path.includes("/spark_health_score")) return "spark_crm";
  // F-93 — Email Templates / SMS Templates / Translations all live under
  // the SPARK_NAV "Templates" entry (Outreach group) now. They collapse
  // into a single feature with channel tabs.
  if (path.includes("/spark_campaigns") || path.includes("/spark_templates") || path.includes("/spark_email_templates") || path.includes("/spark_sms_templates") || path.includes("/spark_template_i18n") || path.includes("/spark_newsletter") || path.includes("/spark_deliverability") || path.includes("/spark_ab_tests")) return "spark_outreach";
  // F-89 + F-93 — Workflow & Automations contains everything that fires on
  // its own. Audience Sync moved here from Settings (Webhooks went on to ARGUS >
  // Connections on 12 Nov 2026; its old addresses redirect).
  // F-93 + rules consolidation (2026-05-28): spark_rules replaces the 3
  // separate scoring/routing/autotag entries but old deep-links still
  // expand the right group.
  if (path.includes("/spark_workflows_automations") || path.includes("/spark_tasks") || path.includes("/spark_automations") || path.includes("/spark_journey_") || path.includes("/spark_approvals") || path.includes("/spark_workflow_triggers") || path.includes("/spark_inbound_webhooks") || path.includes("/spark_audience_sync") || path.includes("/spark_rules") || path.includes("/spark_scoring_rules") || path.includes("/spark_routing_rules") || path.includes("/spark_autotag_rules") || path.includes("/spark_lead_suppression") || path.includes("/spark_lead_territories")) return "spark_workflow";
  if (path.includes("/spark_forms") || path.includes("/spark_form_") || path.includes("/spark_landing_pages") || path.includes("/spark_qr_codes")) return "spark_capture";
  // Sales & Leads menu (2 Nov 2026): the Lead Inbox, Find leads and lead
  // sources open Leads; Call list and Conversations open Outreach; deals,
  // pipelines, proposals and the forecast report open Sales.
  if (path.includes("/spark_call_list") || path.includes("/spark_conversations")) return "spark_outreach";
  if (path.includes("/spark_leads") || path.includes("/spark_lead_inbox") || path.includes("/spark_lead_sources") || path.includes("/spark_leadgen_new") || path.includes("/spark_search_profiles") || path.includes("/spark/leadgen/")) return "spark_leads_menu";
  if (path.includes("/spark_pipelines") || path.includes("/spark_deals") || path.includes("/spark_sales_")) return "spark_sales";
  if (path.includes("/spark_nps") || path.includes("/spark_reviews") || path.includes("/spark_review_") || path.includes("/spark_referrals")) return "spark_customer_success";
  // Insights is the last group again (IA Insights BI, 1 Nov 2026): its pages
  // and its merged ones (Contact Scoring, Activity Stream, Alerts) open it.
  if (path.includes("/spark_intelligence") || path.includes("/spark_activity_stream")) return "spark_insights";
  if (path.includes("/spark_ia_insights_") || path.includes("/spark_anomaly_alerts")) return "spark_insights";
  if (path.includes("/spark_stella")) return null;
  if (path.includes("/spark_dashboards") || path.includes("/spark_analytics_reports") || path.includes("/spark_scheduled_reports") || path.includes("/spark_realtime_metrics") || path.includes("/spark_usage_report") || path.includes("/spark_audit_log")) return null;
  // OLIVER sections (simplified nav 2026-05-25 — see OLIVER_NAV comment)
  //   - Removed entries for retired nav items (Projects, Schedule, Dispatch,
  //     Quotes-page, Billing Overview, Template Library, Operations *, Comms)
  //     so the auto-expand picks the correct collapsed section when a deep
  //     link is opened. Their underlying routes still load (legacy pages
  //     reachable via /app/services/<key>) but new nav doesn't expose them.
  if (path.includes("/oliver_job_board") || path.includes("/oliver_schedule") || path.includes("/oliver_coverage") || path.includes("/oliver_jobs_archive")) return "oliver_jobs";
  if (path.includes("/oliver_workers") || path.includes("/oliver_pay_estimate") || path.includes("/oliver_crew_performance") || path.includes("/oliver_time_tracking")) return "oliver_team";
  if (path.includes("/oliver_contacts") || path.includes("/oliver_service_requests") || path.includes("/oliver_booking")) return "oliver_customers";
  if (path.includes("/oliver_catalog") || path.includes("/oliver_categories") || path.includes("/oliver_service_categories") || path.includes("/oliver_coupons")) return "oliver_products";
  if (path.includes("/oliver_expenses") || path.includes("/oliver_job_costing")) return "oliver_expenses";
  // 2026-08-19 — oliver_templates went back to Settings (Document Design), so
  // it must NOT resolve to the Billing section any more or the wrong nav group
  // opens. oliver_proposals is Billing.
  if (path.includes("/oliver_quotes") || path.includes("/oliver_proposals") || path.includes("/oliver_invoices") || path.includes("/oliver_payments") || path.includes("/oliver_recurring") || path.includes("/oliver_disputes") || path.includes("/oliver_reminders")) return "oliver_billing";
  // F-114 — Portals hub + legacy Portals & Domains live in Customers since 23 Oct 2026. (The Portal Designer page was deleted 2026-09-25; its job is the hub's Look tab.)
  if (path.includes("/oliver_portals_hub") || path.includes("/oliver_portal_domains")) return "oliver_customers";
  // Insights is the last group again (IA Insights BI, 1 Nov 2026).
  if (path.includes("/oliver_ia_insights")) return "oliver_insights";
  if (path.includes("/oliver_reports") || path.includes("/oliver_activity_log")) return null;
  // MY BRAND sections REMOVED 2026-06-22 — top-level slot pulled from
  // IconRail/SubNav (Q4 2026 deferred product). ARION's internal arion_brand
  // is handled by the settings_arion auto-expand above.
  return null;
}

/** Which product a config belongs to — configs are singletons, so identity works. */
export function productOfConfig(config: SubNavConfig): ProductKey | undefined {
  return (Object.keys(SUB_NAV_CONFIGS) as ProductKey[])
    .find((k) => SUB_NAV_CONFIGS[k] === config);
}

// The lock tooltip's "Requires …" text is navVisibility.requirementLabel —
// shared with FeatureLocked (ServiceRouter) so the menu and the page never
// disagree about which plan a surface needs.

/**
 * ARGUS → Agents: each role row's Needs you count (lib/team.ts waitingByJob over
 * every product's waiting items, the same read the role page makes). Read
 * when the menu opens and again on each ARGUS page, never polled.
 */
const NEED_SOURCES: Array<"arion" | "spark" | "oliver"> = ["arion", "spark", "oliver"];

function ArgusNeedCounts({ onCounts, pathname }: { onCounts: (c: Record<string, number>) => void; pathname: string }) {
  const needs = useNeedsYou(NEED_SOURCES);
  const reload = useRef(needs.reload);
  reload.current = needs.reload;
  const seen = useRef(pathname);
  useEffect(() => {
    // The hook reads once on its own; each later ARGUS page reads again (a decision there moves the count).
    if (seen.current === pathname) return;
    seen.current = pathname;
    void reload.current();
  }, [pathname]);
  useEffect(() => {
    if (needs.loading) return;
    onCounts(waitingByJob(needs.rows, ROLE_NAV.map((r) => r.role)));
  }, [needs.rows, needs.loading, onCounts]);
  return null;
}

/** STELLA's Payroll group starts open for a business that runs payroll; folding it is remembered (payroll r18). */
export const STELLA_PAYROLL_SECTION = "stella_payroll";
const PAYROLL_GROUP_KEY = "iadm.nav.stellaPayrollGroup";
export function readPayrollGroupChoice(): "open" | "closed" | null {
  try { const v = window.localStorage.getItem(PAYROLL_GROUP_KEY); return v === "closed" || v === "open" ? v : null; } catch { return null; }
}
export function savePayrollGroupChoice(v: "open" | "closed"): void {
  try { window.localStorage.setItem(PAYROLL_GROUP_KEY, v); } catch { /* private mode: the choice just is not remembered */ }
}

export function SubNav({ config, inMenu = false }: SubNavProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [needCounts, setNeedCounts] = useState<Record<string, number>>({});

  // ── Feature wall ────────────────────────────────────────────────────────
  // Every row names its feature key and nothing else. Whether the plan
  // includes it, and what it needs if not, is platform-api's catalog answer
  // (features[key] on /me/entitlements), the same document the APIs gate on.
  // No answer = undecided = open (navVisibility logs it).
  const productKey = productOfConfig(config);
  const { ownedProducts } = useAppState();
  const productAccess = useProductAccess(location.pathname);
  const visCtx = featureContext(productAccess.payload);
  // ARGUS does it: its rows show only when the server says yes (asked once per page load, in Settings only).
  const businessId = useEffectiveTenantId();
  const argusDoOn = useArgusDoEnabled(config === SETTINGS_NAV ? businessId : null) === true;
  // Connect your AI: its row shows only where the rollout switch is on (off by default); without the IDA
  // usage plan the page itself says what is needed (16 Nov 2026, Brandon: an IDA usage plan, not a tier).
  const connectAiOn = useConnectAiSwitch(config === SETTINGS_NAV ? businessId : null).rollout === true;
  // STELLA Payroll (7 Dec 2026): Run payroll, People and Taxes & forms show once it is added (asked once, on STELLA's menu only).
  const stellaPayrollData = useStellaPayroll(businessId, productKey === "stella");
  const stellaPayrollOn = payrollRowsShown(stellaPayrollData);
  const stellaPayrollReviewOn = payrollReviewRowShown(stellaPayrollData);
  const stellaPayrollSetupOn = payrollSetupRowShown(stellaPayrollData);
  const bringInTopOn = payrollBringInTopShown(stellaPayrollData);
  // PBP-3 (28 Nov 2026): Coverage is the Staffing crew app's screen, so its row shows only when Staffing
  // is the picked crew app version (asked once, on the OLIVER menu only; lib/crewAppPick).
  const crewApp = useCrewAppPick(config === OLIVER_NAV ? businessId : null);
  /* HESTIA Phase 3 (D4): an organisation that renamed a record type sees its
     own word in the nav ("Participants", not "Clients"). Read only on the
     FORGE nav and only for an organisation that owns a build, so no other
     product's page ever asks forge-api for anything. */
  const forgeNames = useForgeLabels(
    productKey === "forge" && FORGE_SOFTWARE.some((sw) => ownedProducts.has(sw.serviceKey))
  );
  /* HESTIA Phase 3 (D6): Intake is a screen each organisation turns on for
     itself, and it is off until an administrator does. Its menu item stays
     out until the organisation's setting is known to be on. Same rule as the
     names above: asked only on the FORGE nav, only for an owner. */
  /* HESTIA's plan (D-HESTIA-NO-PLAN-LADDER, 17 Nov 2026): a row the plan does not have keeps its place
     with a lock, read from the plan table (pages/forge/forgePlan.ts). Asked only on the FORGE nav, for an
     owner; null until it is known, and nothing is locked on a guess. */
  const forgePlan = useForgePlan(
    productKey === "forge" && FORGE_SOFTWARE.some((sw) => ownedProducts.has(sw.serviceKey))
  );
  const forgeIntake = useForgeIntake(
    // Not asked while the plan is unknown, or for a plan without Intake: forge-api would refuse it.
    forgePlan !== null && navRowLock("forge_hestia_intake", forgePlan) === null &&
    productKey === "forge" && FORGE_SOFTWARE.some((sw) => ownedProducts.has(sw.serviceKey))
  );
  const intakeOn = intakeShown(forgeIntake.settings);
  /* Board review (D11) is in the menu only once an administrator turns it on
     under Customize → Features. Same rule: FORGE nav, owners only. */
  const forgeFeatures = useForgeFeatures(
    productKey === "forge" && FORGE_SOFTWARE.some((sw) => ownedProducts.has(sw.serviceKey))
  );
  const optInOn = { intake: intakeOn, board_review: featureOn(forgeFeatures.features, "board_review") };

  // 2026-08-06 (Brandon) — SHOW, DON'T HIDE. Features the tenant's plan doesn't
  // include stay VISIBLE and are marked "Upgrade", so they can see what they're
  // missing. Hiding them destroyed the upsell: a Standard customer had no idea
  // Pipelines or Newsletter Studio existed. The API still hard-blocks them
  // (LUMEN requireSparkTier -> 403 tier_upgrade_required), so this is purely a
  // discovery/merchandising surface, not an access decision.
  // If the business doesn't own this PRODUCT at all, every item is locked —
  // they can still browse the whole feature list (with the upgrade banner
  // above it) to see what buying it would give them.
  const PRODUCT_SERVICE_KEY: Record<string, string | undefined> = {
    arion: "arion", oliver: "oliver", spark: "spark",
    stella: "stella", forge: "forge", argus: "argus",
  };
  const needsKey = PRODUCT_SERVICE_KEY[productKey || ""];
  // Kill switch (2026-08-06) — see config/featureFlags.FEATURE_GATING_ENABLED.
  // With gating off nothing is marked locked, restoring the pre-gating menu.
  //
  // SCOPE_ACCESS_FOLLOWS_SUBSCRIPTION_2026-10-07 §4.2 — the same source as the
  // rail and the page gate: platform-api's decided answer first (so a product
  // whose subscription ended mid-session locks within a minute), then the
  // sign-in list. For OLIVER, SPARK, ARION and STELLA the banner is the same
  // sentence and control the page shows (ProductEndedNotice, variant "nav").
  const railLock = needsKey ? productAccess.isLockedOnRail(needsKey) : null;
  const productLocked =
    FEATURE_GATING_ENABLED &&
    !!needsKey && (railLock !== null ? railLock : ownedProducts.size > 0 && !ownedProducts.has(needsKey));
  // My Brand rows sit in ARION's menu but are owned through ARION OR SPARK
  // (matrix 13), so they lock only when both are known to be locked: a
  // SPARK-only business pays for My Brand Standard and must reach it.
  const lockKnown = (k: string): boolean | null => {
    const r = productAccess.isLockedOnRail(k);
    if (r !== null) return r;
    return ownedProducts.size > 0 ? !ownedProducts.has(k) : null;
  };
  const myBrandLocked = FEATURE_GATING_ENABLED && myBrandLockedOnRail(lockKnown("arion"), lockKnown("spark"));
  // A row that moved into this menu from another product's (ARGUS > Connections > Webhooks is SPARK's,
  // 12 Nov 2026) locks on ITS product being off, or its own plan answer, never on this menu's product.
  const movedRowLocked = (k: string): boolean => lockKnown(MOVED_ROW_PRODUCT[k]) === true || !pageEntitled(k, visCtx);

  // 2026-08-17 — SHOW-DON'T-HIDE applies to ENTITLEMENT ONLY.
  //
  // A row leaves the menu for two structure reasons: the catalog cut it from
  // the product (availability "hidden") or it is `merged` into another page.
  // Those come out at every tier. A row the plan does not include (the
  // catalog's allowed false) stays, with a lock that says what it needs: the
  // upsell the 2026-08-06 decision asked for. (Merged routes still resolve —
  // see isRoutable.)
  const gatedGroups = config.groups
    .map((g) => ({
      ...g,
      items: g.items
        .filter((it) => !it.merged && !isHiddenFeature(it.key, visCtx))
        .filter((it) => !it.argusDo || argusDoOn)
        .filter((it) => !it.connectAi || connectAiOn)
        .filter((it) => !it.stellaPayroll || stellaPayrollOn)
        .filter((it) => !it.stellaPayrollReview || stellaPayrollReviewOn)
        .filter((it) => !it.stellaPayrollSetup || stellaPayrollSetupOn)
        .filter((it) => !it.bringInTop || (it.bringInTop === "top" ? bringInTopOn : !bringInTopOn))
        .filter((it) => productKey !== "oliver" || rowShownForCrewApp(it.key, crewApp))
        // An opt-in row (Intake, Board review) the plan does not have is SHOWN, locked: it cannot be switched on.
        .filter((it) => productKey !== "forge" || optInRowShown(it.key, forgePlan, optInShown(it.key, optInOn)))
        .map((it) => (productKey === "forge" ? { ...it, label: forgeNames.navLabel(it.key, it.label) } : it))
        .map((it) =>
          // menuRowLocked: the page's own gate's answer, so a page that opens never wears a lock (13 Nov 2026).
          // A row moved under ARGUS keeps its own product's lock (MOVED_ROW_PRODUCT, 12 Nov 2026).
          // IDA Visual Analytics & Custom Reports (FORGE, 16 Nov 2026) is a line every business may see, not
          // one client's software: its rows lock on their own plan answer only, never on FORGE being off.
          (productKey === "forge" && pageForKey(it.key) ? FEATURE_GATING_ENABLED && !pageEntitled(it.key, visCtx) : FEATURE_GATING_ENABLED && (MOVED_ROW_PRODUCT[it.key] ? movedRowLocked(it.key) : menuRowLocked(it.key, visCtx, it.key.startsWith("my_brand_") ? myBrandLocked : productLocked)))
            ? { ...it, locked: true as const }
            : it
        )
        .map((it) => {
          // HESTIA's plan ladder: the row stays, with a lock that names the plan that has it.
          const planLock = productKey === "forge" ? navRowLock(it.key, forgePlan) : null;
          return planLock ? { ...it, locked: true as const, lockedNeeds: lockNeeds(planLock) } : it;
        }),
    }))
    .filter((g) => g.items.length > 0)
    // A FORGE section header opens the first row the business can use, never a locked or hidden one
    // (D-HESTIA-SECTION-LANDS-ON-LOCKED, 20 Nov 2026: Programs opened the Intake lock card on Standard).
    .map((g) => (productKey === "forge" ? { ...g, landingRoute: sectionOpenLanding(g) } : g));

  // FORGE does NOT follow show-don't-hide, and deliberately so.
  //
  // The platform products are one catalogue anybody could buy, so listing a
  // locked SPARK feature is a genuine upsell. FORGE holds bespoke software
  // built for individual clients — showing client A the software we built for
  // client B is noise at best and a disclosure at worst. So: a tenant sees the
  // FORGE software they own and nothing else, and a tenant who owns none gets
  // one pointer to the public catalogue instead of a list of other people's
  // builds. A software group declares its `softwareKey` explicitly — the
  // `forge_<software>` service key that grants it. One piece of software can
  // span several groups (HESTIA has Case Management, Fundraising and
  // Reporting); they all carry the same softwareKey and so appear or vanish
  // together.
  let visibleGroups = gatedGroups;
  /* The FORGE software this business owns, and the one whose sections the
     menu shows: the one in the address, else the first owned. */
  const onOwnAddress = forgeReportsSection(location.pathname) !== null;
  const ownedSoftware: PickerSoftware[] = productKey === "forge"
    ? [
        ...FORGE_SOFTWARE.filter((sw) => ownedProducts.has(sw.serviceKey)).map((sw) => ({ slug: sw.slug, name: sw.name, tagline: sw.tagline, root: softwareRoot(sw.slug), serviceKey: sw.serviceKey })),
        // IDA Visual Analytics & Custom Reports is a choice only for a business that has it (coming soon: none yet).
        ...(ownedProducts.has(VISUAL_ANALYTICS_KEY) ? [{ slug: VISUAL_ANALYTICS_KEY, name: VISUAL_ANALYTICS_NAME, tagline: "Reports", root: VISUAL_ANALYTICS_ROOT, serviceKey: VISUAL_ANALYTICS_KEY }] : []),
      ]
    : [];
  const pathSoftware = softwareSlugFromPath(location.pathname);
  const pickedSoftware = pickSoftware(ownedSoftware, pathSoftware, onOwnAddress);
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement | null>(null);
  /* A click anywhere else, or Escape, closes the picker. */
  useEffect(() => {
    if (!pickerOpen) return;
    const onDown = (e: MouseEvent) => { if (!pickerRef.current?.contains(e.target as Node)) setPickerOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setPickerOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [pickerOpen]);
  if (productKey === "forge") {
    // A client's build (HESTIA); IDA Visual Analytics & Custom Reports is not one (forgeGroupShown).
    const isSoftware = (g: SubNavGroup) => !!g.softwareKey && g.softwareKey !== VISUAL_ANALYTICS_KEY;
    const hadSoftware = gatedGroups.some(isSoftware);
    visibleGroups = gatedGroups.filter(
      (g) => forgeGroupShown(g, { owned: ownedProducts, pickedSlug: pickedSoftware?.slug ?? null, onOwnAddress })
    );
    if (hadSoftware && !onOwnAddress && !visibleGroups.some(isSoftware)) {
      visibleGroups = [
        {
          label: "",
          items: [
            {
              key: "forge_catalog",
              label: "Explore custom software",
              route: "/app/services/forge_coming",
              externalHref:
                (import.meta.env.VITE_FORGE_CATALOG_URL as string | undefined) ||
                `${BRAND.marketingSiteUrl}/forge`,
            },
          ],
        },
        ...visibleGroups,
      ];
    }
  }
  config = { ...config, groups: visibleGroups };
  // Single-section-expanded mode for products that opt in via sectionId on groups.
  // ARION, SPARK, OLIVER all have sectionIds; STELLA/FORGE/ARGUS placeholders don't.
  const hasSectionIds = config.groups.some(g => !!g.sectionId);

  // Single active section at a time (for any product with sectionIds)
  const [activeSection, setActiveSection] = useState<string | null>(() => {
    if (!hasSectionIds) return null;
    return getDefaultSection(location.pathname, location.search);
  });

  // Keep the open section in sync with the URL (2026-07-27).
  //
  // activeSection was seeded ONCE at mount and only changed on a header
  // click, so any navigation the user didn't perform by clicking that header
  // — a deep link, an alert "Open →", a guided tour stepping between
  // sections — left the wrong group open and the destination group COLLAPSED.
  // Collapsed means its <a> isn't in the DOM at all, which is why the tour
  // had nothing to highlight and fell back to a bare centred box.
  //
  // Only forces a section when the path maps to one, so a user who collapses
  // everything on the page they're already on keeps that state.
  useEffect(() => {
    if (!hasSectionIds) return;
    const target = getDefaultSection(location.pathname, location.search);
    if (target) setActiveSection((prev) => (prev === target ? prev : target));
  }, [location.pathname, location.search, hasSectionIds]);

  // Payroll r18 (Codex r17 effort): a business that runs payroll sees STELLA's Payroll group OPEN, not folded behind a click.
  // The owner can still fold it; that choice is remembered (per browser) and wins from then on.
  const payrollSeeded = useRef(false);
  useEffect(() => {
    if (productKey !== "stella" || payrollSeeded.current || !stellaPayrollOn) return;
    payrollSeeded.current = true;
    if (readPayrollGroupChoice() === "closed") return;
    setActiveSection((prev) => prev ?? STELLA_PAYROLL_SECTION);
  }, [productKey, stellaPayrollOn]);

  // Legacy expanded set for non-ARION products
  const [expanded, setExpanded] = useState<Set<number>>(() => {
    const initial = new Set<number>();
    config.groups.forEach((group, gi) => {
      if (group.collapsible && group.items.some(item => location.pathname.startsWith(item.route.split("?")[0]))) {
        initial.add(gi);
      }
    });
    return initial;
  });

  // D-PREWALK-DP-STEP-S1 (29 Nov 2026): a Tour or Self Guided stop on a row of a folded group opens that group
  // (navVisibility groupIndexForTourTarget). The stop waits for the menu to draw (preventDefault, TOUR_TARGET_OPEN_MS).
  const groupsRef = useRef(config.groups);
  groupsRef.current = config.groups;
  const sectionIdsRef = useRef(hasSectionIds);
  sectionIdsRef.current = hasSectionIds;
  useEffect(() => {
    function onTarget(e: Event) {
      const sel = (e as CustomEvent<TourTargetDetail>).detail?.selector;
      const groups = groupsRef.current;
      const gi = groupIndexForTourTarget(groups, sel);
      if (gi < 0) return;
      const g = groups[gi];
      if (!g.collapsible) return;
      if (sectionIdsRef.current && g.sectionId) {
        const sid = g.sectionId;
        setActiveSection((prev) => (prev === sid ? prev : sid));
      } else {
        setExpanded((prev) => (prev.has(gi) ? prev : new Set([...prev, gi])));
      }
      e.preventDefault();
    }
    window.addEventListener(TOUR_TARGET_EVENT, onTarget);
    return () => window.removeEventListener(TOUR_TARGET_EVENT, onTarget);
  }, []);

  /**
   * Section-header click handler (global landing pattern).
   *
   * Rules:
   *   - If we are NOT already on this section's landing route, navigate there
   *     AND expand the section. This is the new "click section → Overview + expand" pattern.
   *   - If we ARE already on the landing route, treat the click as a toggle
   *     (collapse it, or re-expand).
   */
  // A header whose landing shares its path with the page open but names another ?view= (Settings >
  // ARGUS's ARGUS settings vs Settings > IDA, 11 Nov 2026) is another page: it navigates too.
  const otherPage = (landingRoute: string) => isOtherPage(landingRoute, location.pathname, location.search);
  const toggleSection = (sectionId: string, landingRoute?: string) => {
    if (landingRoute && otherPage(landingRoute)) {
      setActiveSection(sectionId);
      navigate(landingRoute);
      return;
    }
    if (sectionId === STELLA_PAYROLL_SECTION) savePayrollGroupChoice(activeSection === sectionId ? "closed" : "open");
    setActiveSection(prev => prev === sectionId ? null : sectionId);
  };

  const toggleGroup = (gi: number, landingRoute?: string) => {
    if (landingRoute && location.pathname !== landingRoute) {
      navigate(landingRoute);
      setExpanded(prev => new Set([gi]));
      return;
    }
    setExpanded(prev => {
      if (prev.has(gi)) { const n = new Set(prev); n.delete(gi); return n; }
      return new Set([gi]);
    });
  };

  return (
    <div className="flex w-52 flex-col bg-[#0B1C24]">
      {/* Product header */}
      <div className="px-4 pb-3 pt-4">
        <h2 className="text-sm font-bold text-white">{config.productName}</h2>
        <p className="text-[10px] text-[#A8CDD8]">{config.tagline}</p>
      </div>

      {/* FORGE: the software picker (13 Nov 2026, option A). Below it the
          menu reads section > page like every other platform. Only software
          this business owns is listed. */}
      {pickedSoftware && (
        <div ref={pickerRef} className="relative px-3 pb-2" data-tour="forge-software-picker">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={pickerOpen}
            aria-label={`Software: ${pickedSoftware.name}, ${pickedSoftware.tagline}. Change software`}
            onClick={() => setPickerOpen((o) => !o)}
            className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#2A4A5A] bg-[#12303D] px-3 py-2 text-left text-xs font-semibold text-white hover:bg-[#173A49]"
          >
            <span className="flex min-w-0 items-center gap-2">
              <Heart className="h-3.5 w-3.5 shrink-0 text-[#A8CDD8]" />
              <span className="min-w-0 leading-tight">
                <span className="block truncate">{pickedSoftware.name}</span>
                <span className="block truncate text-[10px] font-normal text-[#A8CDD8]">{pickedSoftware.tagline}</span>
              </span>
            </span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#A8CDD8]" />
          </button>
          {pickerOpen && (
            <ul role="listbox" aria-label="Your software" className="absolute left-3 right-3 z-20 mt-1 rounded-lg border border-[#2A4A5A] bg-[#0F2731] p-1 shadow-lg">
              {ownedSoftware.map((sw) => (
                <li key={sw.slug}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={sw.slug === pickedSoftware.slug}
                    onClick={() => { setPickerOpen(false); if (sw.slug !== pickedSoftware.slug) navigate(sw.root); }}
                    className={`block w-full rounded-md px-2 py-1.5 text-left text-xs hover:bg-[#173A49] ${sw.slug === pickedSoftware.slug ? "text-white" : "text-[#C9D6E3]"}`}
                  >
                    {sw.name}, {sw.tagline}
                    <span className="block text-[10px] text-[#7F93A8]">{sw.slug === pickedSoftware.slug ? "Open now" : "Your software"}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* 2026-08-06 (Brandon) — product NOT owned: the whole feature list stays
          browsable so the customer can see exactly what they'd get, with a
          prominent "add this product" banner above it. Access itself is
          enforced server-side (403), never by hiding the nav. */}
      {/* One sentence per screen: when the page itself is the off notice, the
          menu does not repeat it (review 2026-10-08). On the plan page, the
          menu banner is the only place it is said. */}
      {productLocked && isOffGatedProduct(productKey) && !(productAccess.isOff(productKey) && offNoticeShownByPage(location.pathname, productKey)) && (
        <ProductEndedNotice product={productKey} variant="nav" />
      )}
      {productLocked && !isOffGatedProduct(productKey) && (
        <div
          className="mx-3 mb-3 rounded-md px-3 py-2.5"
          style={{ background: brandColor("#EF6C3318"), border: brandColor("1px solid #EF6C3355") }}
        >
          <div className="text-[11px] font-bold" style={{ color: brandColor("#EF6C33") }}>
            🔒 Not included in your plan
          </div>
          <div className="mt-1 text-[10px] leading-snug text-[#D5E8F0]/80">
            Add <span className="font-semibold">{config.productName}</span> to unlock these features.
          </div>
          <button
            type="button"
            onClick={() => navigate("/app/settings/plan-pricing")}
            className="mt-2 w-full rounded px-2 py-1 text-[10px] font-bold text-white"
            style={{ background: brandColor("#EF6C33") }}
          >
            Add {config.productName}
          </button>
        </div>
      )}

      {/* 11 Nov 2026: the role rows (with their Needs you counts) are in Settings > IDA; read on its pages only. */}
      {(productKey === "argus" || (productKey === "settings" && /^\/app\/services\/argus_(agent|settings)/.test(location.pathname))) && <ArgusNeedCounts onCounts={setNeedCounts} pathname={location.pathname + location.search} />}

      {/* Scrollable nav groups */}
      <nav className="flex-1 overflow-y-auto px-2 py-2" data-tour="sub-nav">
        {config.groups.map((group, gi) => {
          if (group.menuOnly && !inMenu) return null;
          const sid = group.sectionId;
          const single = isSingleRowGroup(group);
          const isExpanded = !single && groupIsExpanded(group, { hasSectionIds, activeSection, expanded, index: gi });
          const hasActiveItem = group.items.some(item => location.pathname.startsWith(item.route.split("?")[0]));
          const Icon = group.icon;

          return (
            <div
              key={gi}
              className={group.dividerAbove ? "mt-3 border-t border-[#23405A] pt-3" : gi > 0 ? "mt-1" : ""}
              // #256 2026-07-04: expose sectionId so the derived-tour runner's
              // group-intro step can spotlight the entire nav group.
              data-subnav-group={sid || group.label || undefined}
            >
              {/* Section header — collapsible with icon, or standalone link.
                  Clicking routes to the section's landing page (usually Overview) AND expands.
                  text-left: a <button> centers its text by default, so a header too long
                  for one line ("Journeys & Automations") wrapped onto two centered lines
                  while every other header read left-aligned (Brandon, walk 12 Nov 2026).
                  The label sits in its own span so it wraps beside the icon, left. */}
              {group.label && group.collapsible && single ? (
                /* One page in the group: the header IS the page's link (Codex rest r3), no folder to open first. */
                <NavLink
                  to={group.items[0].route}
                  end={group.items[0].end}
                  data-subnav-header={sid || group.label || undefined}
                  data-subnav-row={group.items[0].id || undefined}
                  data-subnav-direct
                  title={group.items[0].label}
                  className={({ isActive }) => `mb-0.5 flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-[13px] font-semibold transition-colors ${
                    (((group.items[0].route.includes("?") ? navRowActive(group.items[0].route, location.pathname, location.search) : isActive) && !plainRowShadowed(group.items[0].route, config.groups.flatMap((g) => g.items.map((o) => o.route)), location.pathname, location.search)) || (group.items[0].activeRoutes || []).some((r) => location.pathname.startsWith(r)))
                      ? "bg-white/10 text-white" : "text-[#A8CDD8]/70 hover:text-[#A8CDD8]"}`}
                >
                  <span className="flex min-w-0 items-center gap-1.5 text-left">
                    {Icon && <Icon className="h-3.5 w-3.5 flex-shrink-0" />}
                    <span className="min-w-0 text-left leading-tight">{group.label}</span>
                  </span>
                  {group.items[0].locked && <Lock size={11} style={{ color: productColor(productKey), opacity: 0.75 }} aria-label={`Locked: requires ${group.items[0].lockedNeeds ?? requirementLabel(group.items[0].key, visCtx)}`} />}
                  {(group.items[0].count || 0) > 0 && !group.items[0].locked && <span data-row-count={group.items[0].key} className="flex-shrink-0 text-[11px] font-semibold opacity-70">{group.items[0].count}</span>}
                </NavLink>
              ) : group.label && group.collapsible ? (
                <button
                  type="button"
                  // Tours spotlight this to teach the nav itself ("click
                  // Website — that's where your pages live") before drilling
                  // into an item inside it.
                  data-subnav-header={sid || group.label || undefined}
                  aria-expanded={isExpanded}
                  onClick={() => {
                    const landingRoute = sectionLandingRoute(group, inMenu);
                    if (sid) toggleSection(sid, landingRoute);
                    else toggleGroup(gi, landingRoute);
                  }}
                  className={`mb-0.5 flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-[13px] font-semibold transition-colors ${
                    hasActiveItem || isExpanded ? "text-white" : "text-[#A8CDD8]/70 hover:text-[#A8CDD8]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5 text-left">
                    {Icon && <Icon className="h-3.5 w-3.5 flex-shrink-0" />}
                    <span className="min-w-0 text-left leading-tight">{group.label}</span>
                  </span>
                  <ChevronDown className={`h-3 w-3 flex-shrink-0 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                </button>
              ) : group.label ? (
                <div className="mb-1 px-2 text-[9.5px] italic text-[#A8CDD8]/45">{group.label}</div>
              ) : null}

              {/* Sub-items — visible when section is expanded */}
              {isExpanded && (
                <ul className="space-y-0.5" aria-label={`${group.label || "Pages"} pages`} data-subnav-pages>
                  {group.items.map((item, itemIdx) => (
                    <li key={item.id || item.key}>
                      {item.externalHref ? (
                        <a
                          href={item.externalHref}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-2 rounded px-2 py-1.5 text-[13px] text-[#D5E8F0]/80 transition-colors hover:bg-white/5 hover:text-white"
                        >
                          <span className="h-1 w-1 flex-shrink-0 rounded-full bg-current opacity-50" />
                          <span className="truncate">{item.label}</span>
                        </a>
                      ) : (
                      <NavLink
                        to={item.route}
                        data-subnav-row={item.id || undefined}
                        aria-label={item.label}
                        end={item.end}
                        className={({ isActive }) =>
                          `flex items-center gap-2 rounded px-2 py-1.5 text-[13px] transition-colors ${
                            // A row whose address carries a query (?role=, ?view=) is open only on its own values.
                            // A plain row sharing its page with such a row (ARGUS settings, What ARGUS may do) steps back while that one is open.
                            ((item.route.includes("?") ? navRowActive(item.route, location.pathname, location.search) : isActive) && !plainRowShadowed(item.route, config.groups.flatMap((g) => g.items.map((o) => o.route)), location.pathname, location.search))
                              || (item.activeRoutes || []).some((r) => location.pathname.startsWith(r))
                              ? "bg-white/10 font-medium text-white"
                              : "text-[#D5E8F0]/80 hover:bg-white/5 hover:text-white"
                          }`
                        }
                      >
                        <span className="h-1 w-1 flex-shrink-0 rounded-full bg-current opacity-50" />
                        <span className={`truncate${item.locked ? " opacity-60" : ""}`}>{item.label}</span>
                        {/* Plan-locked features stay VISIBLE so customers discover
                            what they're missing. 2026-08-17 — a shouty orange
                            UPGRADE pill on every locked row read as a storefront
                            and drowned out the nav; a quiet lock says the same
                            thing. The full pitch belongs on the page itself
                            (FeatureLocked), not in the menu. API still 403s. */}
                        {item.locked && (
                          <span
                            title={`Requires ${item.lockedNeeds ?? requirementLabel(item.key, visCtx)}`}
                            aria-label={`Locked: requires ${item.lockedNeeds ?? requirementLabel(item.key, visCtx)}`}
                            data-nav-lock={item.lockedNeeds ? item.key : undefined}
                            style={{
                              flexShrink: 0,
                              marginLeft: 'auto',
                              display: 'inline-flex',
                              // Brand color of the product this row belongs to,
                              // so a locked SPARK row reads orange and a locked
                              // ARION row reads blue. Muted so the lock stays a
                              // hint rather than competing with the active item.
                              color: productColor(productKey),
                              opacity: 0.75,
                            }}
                          >
                            <Lock size={11} />
                          </span>
                        )}
                        {item.needAll && !item.locked && needsTotal(needCounts, ROLE_NAV.map((r) => r.role)) > 0 && (
                          <span
                            data-need-count="all"
                            aria-label={`${needsTotal(needCounts, ROLE_NAV.map((r) => r.role))} need you`}
                            title="Needs you"
                            className="ml-auto flex-shrink-0 rounded-full bg-amber-400/90 px-1.5 text-[10px] font-bold text-[#0B1C24]"
                          >
                            {needsTotal(needCounts, ROLE_NAV.map((r) => r.role))}
                          </span>
                        )}
                        {(item.count || 0) > 0 && !item.locked && (
                          <span
                            data-row-count={item.key}
                            aria-label={`${item.count}`}
                            className="ml-auto flex-shrink-0 text-[11px] font-semibold opacity-70"
                          >
                            {item.count}
                          </span>
                        )}
                        {item.needRole && !item.locked && (needCounts[item.needRole] || 0) > 0 && (
                          <span
                            data-need-count={item.needRole}
                            aria-label={`${needCounts[item.needRole]} need you`}
                            title="Needs you"
                            className="ml-auto flex-shrink-0 rounded-full bg-amber-400/90 px-1.5 text-[10px] font-bold text-[#0B1C24]"
                          >
                            {needCounts[item.needRole]}
                          </span>
                        )}
                        {item.tag && !item.locked && (
                          <span
                            style={{
                              background: `${item.tag.color}22`,
                              color: item.tag.color,
                              fontSize: 9,
                              fontWeight: 700,
                              letterSpacing: '0.04em',
                              padding: '1px 5px',
                              borderRadius: 99,
                              flexShrink: 0,
                              marginLeft: 'auto',
                            }}
                          >
                            {item.tag.label}
                          </span>
                        )}
                        {item.planBadge && !item.tag && !item.locked && planBadgeLabel(item.key, visCtx) && (
                          <span
                            data-plan-badge={item.key}
                            style={{
                              background: `${item.planBadge}22`,
                              color: item.planBadge,
                              fontSize: 9,
                              fontWeight: 700,
                              letterSpacing: '0.04em',
                              padding: '1px 5px',
                              borderRadius: 99,
                              flexShrink: 0,
                              marginLeft: 'auto',
                            }}
                          >
                            {planBadgeLabel(item.key, visCtx)}
                          </span>
                        )}
                      </NavLink>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/* Settings gear removed from ARION sub-nav — moved to global icon rail */}
    </div>
  );
}
