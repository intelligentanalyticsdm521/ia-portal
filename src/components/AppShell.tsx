import { menuOpensOn } from "../lib/menuOpensOn";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CONSULTING_CLIENT_V2, LEADGEN_LOCKED_KEYS } from '../config/featureFlags';
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { HelpCircle, Menu, X } from "lucide-react";
import { useBreakpoint } from "../hooks/useBreakpoint";
import { MobileTabBar, TABBAR_HEIGHT } from "./mobile/MobileTabBar";
import { QuickAddSheet } from "./mobile/QuickAddSheet";
import { ReportsSheet } from "./mobile/ReportsSheet";
import { isReportRoute } from "./mobile/phoneReports";
import { onAskArgusState, onNeedsCount, openAskArgus } from "../lib/askArgusOpen";
import { HomeScreenCard } from "./mobile/HomeScreenCard";
import { OfflineBanner } from "./mobile/OfflineBanner";
import { UpdateToast } from "./mobile/UpdateToast";
import { PullToRefresh } from "./mobile/PullToRefresh";
import { HeaderBar } from "./HeaderBar";
import { IconRail, type ProductKey } from "./IconRail";
import { SubNav, SUB_NAV_CONFIGS, SETTINGS_KEYS, type SubNavConfig } from "./SubNav";
import { applyRoleNavFilter, railRouteFor } from "./navRoleFilter";
import { useOliverRole } from "../hooks/useOliverRole";
import { useAppState } from "../app/AppState";
import { useLeadgenAccess } from "../hooks/useLeadgenAccess";
import { isActingAsClient } from "../lib/actingAsClient";
import { ArgusChatbot } from "./argus/ArgusChatbot";
import { ASK_IDA_KEY, ASK_IDA_ROUTE } from "../lib/askIda";
import { EmergencyActAsBanner } from "./EmergencyActAsBanner";
import { EmergencyActAsToast } from "./EmergencyActAsToast";
import { ViewAsTenantBanner } from "./ViewAsTenantBanner";
import { ConsultantModeBanner } from "./consulting/ConsultantModeBanner";
import { CLIENT_MENU_V1, clientConsultingLanding } from "../lib/consultingClient";
import { clientMenuRows, useClientNav } from "./consulting/v2/clientConsultingNav";
// Onboarding V3 Phase 3 — slim "next thing to do" strip for first-time
// users. Self-hides once dismissed (session-scoped) or once there are no
// pending tasks. Co-exists with all existing setup banners.
import { WalkthroughPanel } from "./walkthroughs/WalkthroughPanel";
import { PageHelpButton } from "./PageHelpButton";
import { openHelpMenu, PHONE_HELP_ROW } from "./walkthroughs/helpMenuBus";
import { opensFoldedMenu, TOUR_STOP_EVENT, TOUR_TARGET_EVENT, type TourTargetDetail } from "../lib/tourTarget";
import { AutomaticWarningProvider } from "./ida/AutomaticWarning";
import { IdaLearningNotice } from "./ida/IdaLearningNotice";
import { agencyOrNeutral, useAgencyName } from "../lib/agencyName";
import { useAgencyWorkspace } from "../hooks/useAgencyWorkspace";
import { AgencyFooterLine } from "./agency/AgencyFooterLine";
import { AGENCY_WORKSPACE_KEYS, AGENCY_EXTRA_NAV, AGENCY_HOME_ROUTE } from "../lib/agencyWorkspace";
import { useLoadBusinessTimeZone } from "../hooks/useBusinessTimeZone";
import { keepUnscrolled } from "../lib/shellScroll";
import { CONSULTING_FOUNDER_ONLY } from "../lib/searchPageAllowed";

// The accountant's nav filter (applyRoleNavFilter) and the rail target
// (railRouteFor) live in navRoleFilter.ts — pure, so a node test runs the real
// rule. 2 Oct 2026 review: the rail icon read the UNFILTERED nav, so an
// accountant's STELLA icon opened the Dashboard their own menu did not hold.

// F1.9 — Hide founder-only Consulting items (Onboard Client + Access Log +
// Clients picker + Tenant Workspace) for non-super-users. Per locked rule:
// "Onboard Client button hidden from non-founder users".
// 2026-06-29: relocation to /app/admin/consulting/* moved Service Requests
// (consulting_tickets) into the founder-only set as well — the new admin
// URL is gated by RequireFounderRoute, so clients clicking the link would
// just bounce to /overview. Drop the nav row entirely to keep the SubNav
// honest about what's reachable.
// The set itself lives in lib/searchPageAllowed.ts so the top bar Search applies the same rule.

/** The Find leads menu row (SubNav SPARK > Leads); see applyConsultingNavFilter. */
const FIND_LEADS_ROW = "spark_find_leads";

/**
 * Two different questions, and they used to share one answer.
 *
 * `isFounder` — the founder-side CONSULTING keys. Internal tooling; correct.
 * `leadgenAllowed` — may THIS BUSINESS run a lead search? SPARK pack 1 moved
 *   that to a server allow-list (LEADGEN_TENANT_ALLOWLIST), because "the founder
 *   is the only one who may" is what stopped a real client verifying a real
 *   paid search. Unresolved hides the entries; see useLeadgenAccess.
 *   Find leads (Sales & Leads menu, 2 Nov 2026) is the exception: it stays, with
 *   the catalog's lock when there is no SPARK Leads package, and its page says
 *   why a search cannot run (the plan card, or the allow-list's own sentence).
 */
function applyConsultingNavFilter(
  config: SubNavConfig,
  isFounder: boolean,
  leadgenAllowed: boolean,
  agencyWorkspace = false,
): SubNavConfig {
  // MOCKUP_AGENCY_PLATFORM_2026-11-10 screen 3 (16 Nov 2026): an agency's own
  // people (agency platform switched on) get Clients, Work and Projects, then
  // Onboard client, Your team and Your brand. The founder's menu is unchanged.
  if (agencyWorkspace && !isFounder) {
    const kept = config.groups
      .map((g) => ({ ...g, items: g.items.filter((i) => AGENCY_WORKSPACE_KEYS.has(i.key)) }))
      .filter((g) => g.items.length > 0);
    return {
      ...config,
      groups: [...kept, { label: "Your agency", items: AGENCY_EXTRA_NAV.map((i) => ({ ...i })) }],
    };
  }
  if (isFounder && leadgenAllowed) return config;
  const filteredGroups = config.groups
    .map((g) => ({ ...g, items: g.items.filter((i) =>
      (isFounder || !CONSULTING_FOUNDER_ONLY.has(i.key))
      && (leadgenAllowed || !LEADGEN_LOCKED_KEYS.includes(i.key) || i.id === FIND_LEADS_ROW)) }))
    .filter((g) => g.items.length > 0);
  return { ...config, groups: filteredGroups };
}

/**
 * Does Consulting show the CLIENT's menu (Home, Requests, Projects, Files, Access)? On the client's own pages, or
 * for anyone who is neither IA acting as itself nor an agency's own people: the same people the rail sends to the
 * client landing (defaultRouteFor). Pure, so a test can ask it (D-PBP-S6-CONSULT-PHONE, 29 Nov 2026).
 */
export function clientConsultingMenu(onClientSurface: boolean, effectiveIsFounder: boolean, agencyWorkspace: boolean): boolean {
  return onClientSurface || (!effectiveIsFounder && !agencyWorkspace);
}

/** Quick add puts the last product used first (the tab bar's product slot until 11 Nov 2026), per browser. */
const LAST_PRODUCT_KEY = "iadm.portal.lastProduct.v1";
const TAB_PRODUCTS = new Set<ProductKey>(["arion", "oliver", "spark", "stella", "forge", "argus"]);

/** Platform pages whose key names no product, and the rail product whose menu lists them. */
// 11 Nov 2026 (approved Settings > IDA): Integrations and Webhook connections moved from FORGE to
// ARGUS > Connections; their keys (forge_integrations, flow_custom_steps) are unchanged.
const PLATFORM_PAGE_PRODUCT: Record<string, ProductKey> = { flow_custom_steps: "argus", forge_integrations: "argus" };

/** Derive the active product from the current URL path */
function deriveProduct(pathname: string): ProductKey {
  // 2026-06-29 — Founder-side Consulting moved to /app/admin/consulting/*.
  // Activate the Consulting product slot so the SubNav + IconRail highlight
  // matches user expectation. Sits above the SETTINGS_KEYS check because
  // there's no overlap.
  if (pathname.startsWith("/app/admin/consulting")) return "consulting";

  // F-Client.Consulting (2026-06-29) — CLIENT-facing consulting surface
  // at /app/consulting/{projects,deliverables,requests}. The layout
  // provides its own three-pill nav internally so we don't need to render
  // the founder SubNav here — but the IconRail "Consulting" entry should
  // still highlight as active when the user is on one of these tabs.
  // Also covers /app/consulting/intake/:submissionId (the existing client
  // intake form player), which conceptually belongs to the same surface.
  if (/^\/app\/consulting(\/|$)/.test(pathname)) return "consulting";

  // Product sub-routes that AREN'T /app/services/<key>.
  //
  // Brandon 2026-08-06: "OLIVER templates is working but for some reason it's
  // closing the nav page." Quotes & Proposals templates live at
  // a non-/services route, which doesn't match the /app/services/<key>
  // pattern below — so this function fell through to "overview" and the whole
  // OLIVER SubNav disappeared while you were still inside OLIVER.
  if (/^\/app\/oliver(\/|$)/.test(pathname)) return "oliver";

  // F-86 — Settings-class URLs share the product prefix (oliver_settings,
  // spark_account_profile, etc.) but should activate the Settings SubNav,
  // not the product's daily-work SubNav. Check the SETTINGS_KEYS set first.
  const keyMatch = pathname.match(/\/app\/services\/([a-z0-9_]+)/);
  if (keyMatch && SETTINGS_KEYS.has(keyMatch[1])) return "settings";

  // IA re-cut 2026-07-21 — My Brand lives INSIDE ARION as a nav section.
  // Every my_brand_* route must keep the ARION product active (SubNav
  // mounted + rail icon lit); before this, the generic prefix regex below
  // extracted "my" → no product → "overview" → the whole SubNav unmounted
  // the moment you entered Image Studio (Brandon's "nav bar doesn't work").
  if (keyMatch && keyMatch[1].startsWith("my_brand_")) return "arion";

  // A platform page whose key names no product, or names the product it moved from (process-flow
  // phase 3: flow_custom_steps; 11 Nov 2026: forge_integrations, both ARGUS > Connections now),
  // keeps the rail on the product whose menu lists it.
  if (keyMatch && PLATFORM_PAGE_PRODUCT[keyMatch[1]]) return PLATFORM_PAGE_PRODUCT[keyMatch[1]];

  // Ask IDA's full chat page (11 Nov 2026): its own entry at the top of the rail, not ARGUS's.
  if (keyMatch && keyMatch[1] === ASK_IDA_KEY) return "ida";

  const map: Record<string, ProductKey> = {
    arion: "arion",
    oliver: "oliver",
    lumen: "spark",
    spark: "spark",
    stella: "stella",
    forge: "forge",
    argus: "argus",
    consulting: "consulting",
  };

  // NESTED form first: /app/services/<product>/<feature>/<function>.
  //
  // FORGE moved here so one product line can host a build per client
  // (/app/services/forge/hestia/clients), and the other products are following.
  // The flat matcher below requires an UNDERSCORE after the product name, so a
  // nested path matched nothing, this returned "overview", and the entire
  // SubNav unmounted the moment you clicked a FORGE nav item — which reads as
  // the navigation closing itself. Same failure mode as the My Brand and
  // OLIVER-templates fixes above; this is the third time, hence the general
  // rule rather than another special case.
  const nested = pathname.match(/^\/app\/services\/([a-z]+)(?:\/|$)/);
  if (nested && map[nested[1]]) return map[nested[1]];

  // FLAT form: /app/services/<product>_<screen>.
  const match = pathname.match(/\/app\/services\/([a-z]+)_/);
  if (!match) return "overview";
  return map[match[1]] ?? "overview";
}

/** Get the default route for a product (first nav item).
 *  Consulting is role-split: the agency side lands on Consulting Overview
 *  (11 Nov 2026; was the Clients board); clients land on the new
 *  CLIENT-facing /app/consulting/projects surface (F-Client.Consulting).
 *  Other products still use the first-item-wins rule — on the nav THIS person
 *  sees (role-filtered for OLIVER and STELLA, 2 Oct 2026), so the rail never
 *  opens a page their own menu does not hold. */
function defaultRouteFor(key: ProductKey, isFounder: boolean, allowedServiceKeys: string[] | null): string {
  if (key === "overview") return "/app/overview";
  if (key === "ida") return `${ASK_IDA_ROUTE}?view=chats`;
  // 11 Nov 2026 (Brandon): "consulting always opens to clients instead of
  // overview". The agency side lands on Consulting Overview (the first item
  // of its menu); Clients is one click below it. Clients of an agency still
  // land on their own projects page.
  if (key === "consulting") {
    // A client: Home with the redesign switched on (C1, approved 17 Nov 2026), else their projects.
    return isFounder
      ? "/app/services/consulting_overview"
      : clientConsultingLanding(CONSULTING_CLIENT_V2);
  }
  return railRouteFor(key, SUB_NAV_CONFIGS[key], allowedServiceKeys) ?? "/app/overview";
}

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const [activeProduct, setActiveProduct] = useState<ProductKey>(() =>
    deriveProduct(location.pathname)
  );
  // Mobile MVP shell (2026-06-24): collapse IconRail + SubNav into a slide-over
  // drawer at < md (768px). Desktop layout unchanged. Per Brandon 2026-06-25:
  // tapping a product icon while the drawer is open should NOT close the
  // drawer + navigate — instead it should swap the visible SubNav so the user
  // can drill into a child in one open/close cycle (Menu > OLIVER > Billing >
  // Subscriptions, not Menu > OLIVER > Menu > Billing > Menu > Subscriptions).
  // Only LEAF navigation (SubNav children + product-Dashboards with no SubNav
  // group + Home) closes the drawer.
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  // Mobile app scope (23 Oct 2026): ONE breakpoint system. Phone = the bottom
  // tab bar and a full-screen menu sheet; tablet portrait = an icon rail with
  // the menu sliding over; tablet landscape and desktop = the rail as it was.
  const { navMode } = useBreakpoint();
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  // IDA apps (11 Nov 2026): the tab bar's Reports sheet and Ask (the bubble's chat, full screen).
  const [reportsOpen, setReportsOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  useEffect(() => onAskArgusState(setAskOpen), []);
  // Ask IDA v2 (16 Nov 2026): the Ask IDA tab carries the count of things waiting for your OK (the bubble reads it).
  const [askWaiting, setAskWaiting] = useState(0);
  const [askFloor, setAskFloor] = useState(false);
  useEffect(() => onNeedsCount((n, floor) => { setAskWaiting(n); setAskFloor(floor); }), []);
  // The tab bar's product slot: the product in use, or the last one used
  // (Home, Settings and Consulting are not products you work in).
  const [lastProduct, setLastProduct] = useState<ProductKey | null>(() => {
    try { return (localStorage.getItem(LAST_PRODUCT_KEY) as ProductKey | null) || null; } catch { return null; }
  });

  // Keep activeProduct in sync with URL changes (e.g., back/forward nav).
  // ALSO closes the drawer on a real route change — but the IconRail mobile
  // handler below skips navigation when a target product has a SubNav, so
  // tapping IconRail doesn't trigger this. Only leaf navigation does.
  // D-TOUR-TABLET-MENU-ROW-NO-RING (29 Nov 2026): a Tour stop on a menu row opens the menu beside the icon rail
  // (portrait tablet), and the stop after it that is not a menu row folds it away. While a stop holds it open,
  // the page change the stop made does not close it.
  const menuForTour = useRef(false);
  const navModeRef = useRef(navMode);
  navModeRef.current = navMode;
  useEffect(() => {
    function onTarget(e: Event) {
      const sel = (e as CustomEvent<TourTargetDetail>).detail?.selector;
      if (!opensFoldedMenu(sel, navModeRef.current)) return;
      menuForTour.current = true;
      setMobileNavOpen(true);
      e.preventDefault(); // the tour measures once the menu has drawn
    }
    function onStop(e: Event) {
      const sel = (e as CustomEvent<{ selector: string | null }>).detail?.selector ?? null;
      if (opensFoldedMenu(sel, navModeRef.current)) return;
      if (!menuForTour.current) return;
      menuForTour.current = false;
      setMobileNavOpen(false);
    }
    window.addEventListener(TOUR_TARGET_EVENT, onTarget);
    window.addEventListener(TOUR_STOP_EVENT, onStop);
    return () => { window.removeEventListener(TOUR_TARGET_EVENT, onTarget); window.removeEventListener(TOUR_STOP_EVENT, onStop); };
  }, []);
  useEffect(() => {
    const p = deriveProduct(location.pathname);
    setActiveProduct(p);
    if (!menuForTour.current) setMobileNavOpen(false);
    setQuickAddOpen(false);
    setReportsOpen(false);
    if (TAB_PRODUCTS.has(p)) {
      setLastProduct(p);
      try { localStorage.setItem(LAST_PRODUCT_KEY, p); } catch { /* private mode: the slot just forgets */ }
    }
  }, [location.pathname]);

  // OLIVER role drives accountant nav filtering. The hook fetches /overview/me
  // once per session; defaults to 'admin' until resolved so the full nav
  // doesn't briefly flash a restricted view for real admins.
  const { roleInfo } = useOliverRole();
  const appState = useAppState();
  // Every date on every page on the business's own clock (13 Nov 2026: lib/businessDates.ts).
  useLoadBusinessTimeZone();
  // isFounder drives day-to-day founder UX (Consulting > Onboard Client,
  // Access Log, Tenant Workspace). 2026-06-24 — decoupled from
  // isSuperUser, which is now reserved as an emergency-only role. The
  // backend sets isFounder=true for super-admins as well, so the existing
  // emergency-access path keeps working.
  const isFounder = !!appState.bootstrap?.user?.isFounder;
  // 2026-06-28 (defect 4.03) — view-as override. When the founder is acting
  // AS a client tenant, hide founder-only nav items so the founder sees what
  // the client sees. We read the EXPLICIT WORKSPACE flag that ConsultantWorkspaceEntry
  // sets in sessionStorage (and ConsultantModeBanner clears on exit). URL-only
  // detection was wrong because after /c/:tid → /app redirect the URL no longer
  // matches /c/, so view-as state was lost everywhere (2026-06-29 bug: IconRail
  // "Consulting" sent founder to /admin/consulting/clients even while view-as).
  // We do NOT use useClientTenantIdOverride()/activeTenantId-vs-home checks —
  // those are too broad and caused the 2026-06-28 regression where founder nav
  // disappeared in Brandon's own IA tenant.
  //
  // 2026-08-24 — the flag alone was not enough. It is set ONLY by entering
  // through /c/:tid (the Access Portal button). A founder who reaches a client
  // tenant any other legitimate way — notably the "Switch Tenant" control on
  // the access-error screen — carried no flag, so the portal still treated him
  // as founder while his active tenant was the client's: clicking Consulting
  // went to /app/admin/consulting/clients (the founder Clients board) instead
  // of the client surface, and the client's projects, deliverables and work
  // tasks were nowhere to be seen.
  //
  // So ALSO treat "my active tenant is not my own tenant" as acting-as-client.
  // The 2026-06-28 regression this file warns about — founder nav vanishing in
  // Brandon's own IA tenant — came from a check that had nothing to compare
  // against. `homeTenantId` is that missing piece: /session/verify returns the
  // founder tenant for IA team members, so in his own tenant the two ids are
  // equal and founder nav is untouched. Both ids must be present before this
  // can fire, so it cannot trip while bootstrap is still resolving.
  const actingAsClient = isActingAsClient(
    isFounder,
    appState.activeTenantId,
    appState.bootstrap?.homeTenantId
  );
  const effectiveIsFounder = isFounder && !actingAsClient;
  // The agency platform (switch off by default): a person in their own agency.
  const agencyWorkspace = useAgencyWorkspace().agencyTenantId !== null;
  // May THIS BUSINESS run a lead search? The server's allow-list answers, and
  // `null` (unresolved) hides the entries — see useLeadgenAccess.
  const leadgenAllowed = useLeadgenAccess().allowed === true;

  const handleProductSelect = useCallback(
    (key: ProductKey) => {
      setActiveProduct(key);
      // Mobile-drawer behavior: if the user just opened the drawer and tapped
      // a product that HAS its own SubNav (arion / oliver / spark / consulting
      // / settings), skip the auto-navigate so the drawer stays open and the
      // user can pick a child. For products WITHOUT a SubNav (overview /
      // stella / forge / argus today) we navigate immediately — that route
      // change closes the drawer via the useEffect above.
      // Tablet portrait: the rail is icons only, so a product icon opens its
      // menu beside the rail instead of jumping to the first page.
      if ((mobileNavOpen || navMode === "icons") && SUB_NAV_CONFIGS[key]) {
        setMobileNavOpen(true);
        return;
      }
      // Navigate to the product's default page. Consulting opens on
      // Overview for the agency side (11 Nov 2026) and on the client
      // consulting pages for clients.
      // An agency's own people land on their Clients (MOCKUP_AGENCY_PLATFORM_2026-11-10 screen 3).
      if (key === "consulting" && agencyWorkspace && !effectiveIsFounder) { navigate(AGENCY_HOME_ROUTE); return; }
      navigate(defaultRouteFor(key, effectiveIsFounder, roleInfo.allowedServiceKeys));
    },
    [navigate, mobileNavOpen, navMode, effectiveIsFounder, roleInfo.allowedServiceKeys, agencyWorkspace]
  );

  // F-Client.Consulting — 2026-07-24 (Brandon): the client consulting surface
  // gets THREE INDEPENDENT PAGES in the portal's own left SubNav — Service
  // Requests / Deliverables / Projects — not a pill-tab strip on one page.
  // (Replaces the 2026-06-29 pattern that suppressed the SubNav here and let
  // ClientConsultingLayout render tabs.) Founder /app/admin/consulting/* still
  // gets the founder SubNav.
  const onClientConsultingSurface = /^\/app\/consulting(\/|$)/.test(location.pathname);
  const rawSubNavConfig =
    activeProduct !== "overview" ? SUB_NAV_CONFIGS[activeProduct] : null;
  // The agency serving this business, named from data (lib/agencyName.ts).
  const agencyName = useAgencyName();
  // 17 Nov 2026 (approved client mockup): with CONSULTING_CLIENT_V2 on, the menu is
  // Home / Requests / Projects / Files / Access, locked rows leave it, and Home,
  // Requests and Projects carry their numbers (components/consulting/v2/clientConsultingNav).
  const clientNav = useClientNav();
  const consultingTagline = CONSULTING_CLIENT_V2 && !effectiveIsFounder ? "Your agency" : undefined;
  const clientConsultingSubNav = useMemo<SubNavConfig>(() => ({
    productName: "Consulting",
    tagline: `Your work with ${agencyOrNeutral(agencyName)}`,
    groups: [
      {
        label: "Consulting",
        items: CONSULTING_CLIENT_V2
          ? clientMenuRows(clientNav).map((r) => ({ key: r.key, label: r.label, route: r.route, ...(r.count ? { count: r.count } : {}), ...(r.key === "client_consulting_projects" ? { activeRoutes: ["/app/consulting/projects/"] } : {}) }))
          : CLIENT_MENU_V1.map((r) => ({ key: r.key, label: r.label, route: r.route })),
      },
    ],
  }), [agencyName, clientNav]);
  const subNavConfig = useMemo(() => {
    // D-PBP-S6-CONSULT-PHONE (29 Nov 2026): the client's Consulting menu is shown only while Consulting is the
    // picked product. Before, a Consulting page kept it whatever was picked, so the phone Menu stayed on Consulting
    // when Custom Software or Automations was tapped; and Consulting picked from Home (the phone Menu, where the pick
    // does not navigate) showed the agency menu filtered to "Overview, Deliverables" for a client.
    if (activeProduct === "consulting" && clientConsultingMenu(onClientConsultingSurface, effectiveIsFounder, agencyWorkspace)) {
      return clientConsultingSubNav;
    }
    if (!rawSubNavConfig) return null;
    if (activeProduct === "oliver" || activeProduct === "stella") {
      return applyRoleNavFilter(rawSubNavConfig, roleInfo.allowedServiceKeys);
    }
    if (activeProduct === "forge") {
      // STELLA's custom reports in FORGE (switch on, lib/customReportsHome.ts) keep STELLA's role rule:
      // only their stella_* rows are judged, so an accountant sees exactly the reports they saw in STELLA.
      return applyRoleNavFilter(rawSubNavConfig, roleInfo.allowedServiceKeys, ["stella_"]);
    }
    if (activeProduct === "settings") {
      // Product settings are role-filtered; account settings are not. Period
      // Close IS on the accountant's list and stays; the bank-and-card page is
      // not and goes.
      return applyRoleNavFilter(rawSubNavConfig, roleInfo.allowedServiceKeys, ["stella_", "oliver_"]);
    }
    if (activeProduct === "consulting") {
      // F1.9 — Onboard Client (and other founder-tools) hidden for non-founders
      // 4.03 — also hidden when view-as'ing a client
      return applyConsultingNavFilter(rawSubNavConfig, effectiveIsFounder, leadgenAllowed, agencyWorkspace);
    }
    return rawSubNavConfig;
  }, [rawSubNavConfig, activeProduct, roleInfo.allowedServiceKeys, effectiveIsFounder, leadgenAllowed, onClientConsultingSurface, agencyWorkspace, clientConsultingSubNav]);

  const mainRef = useRef<HTMLElement>(null);
  // 26 Nov 2026 pre-walk: <main> is the one scroller and React keeps it mounted between pages, so a page
  // opened from the menu began wherever the last one was left (Plan & Pricing, scrolled down). A different
  // page (a different path; a tab or filter in the address does not count) starts at the top.
  useEffect(() => { if (mainRef.current) mainRef.current.scrollTop = 0; }, [location.pathname]);
  // D-CODEX-PAGE-DOWN-DOES-NOTHING (7 Dec 2026): <main> scrolls, not the window, so Page Down, Space and the
  // arrow keys did nothing on a page just opened until something in it was clicked. A new page hands the
  // keyboard to <main> when nothing else holds it (a box a page focuses on its own keeps it).
  useEffect(() => {
    const t = window.setTimeout(() => {
      const el = mainRef.current;
      if (!el) return;
      const active = document.activeElement;
      const free = !active || active === document.body || active === document.documentElement
        || (!el.contains(active) && !!active.closest("header, nav, aside, [data-app-chrome]"));
      if (free) el.focus({ preventScroll: true });
    }, 0);
    return () => window.clearTimeout(t);
  }, [location.pathname]);
  // A menu row whose address differs only after the "?" is a page change too (Month end > Reconcile vs
  // Close the month, Settings > IDA's rows): the phone Menu closes on it as on any other row
  // (D-PHONE-MENU-STAYS-OPEN-SAME-PATH, found at 390 on 29 Nov 2026: the sheet stayed over the page).
  useEffect(() => { if (!menuForTour.current) setMobileNavOpen(false); }, [location.search]);
  const isPhoneNav = navMode === "sheet";
  const isIconNav = navMode === "icons";
  // Closing the menu without choosing puts the rail back on the page you are on.
  const closeNav = useCallback(() => {
    menuForTour.current = false;
    setMobileNavOpen(false);
    setActiveProduct(deriveProduct(location.pathname));
  }, [location.pathname]);
  const tabProduct: ProductKey | null = TAB_PRODUCTS.has(activeProduct) ? activeProduct : lastProduct;

  return (
    // IDA's warning before any work goes automatic (Brandon, 16 Nov 2026; components/ida/AutomaticWarning.tsx).
    <AutomaticWarningProvider>
    {/* h-screen (not min-h-screen) locks the shell to exactly 100vh so the nav row's
    // flex-1 height is a definite number — otherwise IconRail/SubNav fall back to
    // content height and the Settings gear sits mid-viewport with empty space below.
    // 100dvh where supported: on a phone 100vh includes the hidden URL bar and
    // the bottom of the page slid under it. */}
    <div
      className="iadm-shell flex h-screen flex-col"
      onScroll={keepUnscrolled}
      data-nav-mode={navMode}
      style={{
        height: "100dvh",
        ["--iadm-tabbar-h" as string]: isPhoneNav ? `calc(${TABBAR_HEIGHT}px + env(safe-area-inset-bottom))` : "0px",
      }}
    >
      {/* Founder-only view-as-tenant banner — slate, no timer, renders above
          the header while the founder is viewing a client's portal
          read-only. Stays on top across navigation. */}
      <div data-app-chrome className="shrink-0">
        <ViewAsTenantBanner />
      </div>

      {/* Founder-only emergency act-as banner — renders above the header
          while a 30-min read-only session is open. shrink-0 so it never
          gets squeezed by the main content area. */}
      <div data-app-chrome className="shrink-0">
        <EmergencyActAsBanner />
      </div>

      {/* Consultant Mode banner — shown while a founder is acting in a
          client tenant via the View-as flow. Returns null when inactive. */}
      <div data-app-chrome className="shrink-0">
        <ConsultantModeBanner />
      </div>

      {/* Top header. Safe area: an installed iPhone app reaches under the
          notch (viewport-fit=cover), so the header pads itself down.
          data-app-chrome — see the icon rail below. */}
      <header data-app-chrome className="iadm-header shrink-0" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <HeaderBar />
      </header>

      {/* No signal: one line and Retry, never a blank page (app-shell offline). */}
      <OfflineBanner />

      {/* Onboarding V3 Phase 3 — sticky "next task" strip for first-time
          users. The component returns null (no wrapper) when dismissed or
          when there are no pending tasks, so this slot collapses cleanly. */}
      <WalkthroughPanel variant="header" />


      {/* Main layout: icon rail + sub-nav + content.
          Mobile app scope (23 Oct 2026):
            phone            no rail; the tab bar's Menu opens the SAME rail and
                             menu as a full-screen sheet (same groups).
            tablet portrait  the rail is icons; a product's menu slides over.
            tablet landscape and desktop: as before. */}
      <div className="flex flex-1 min-h-0 relative bg-[#F2F6F9]">
        {/* Backdrop — tablet slide-over, dismisses on tap */}
        {mobileNavOpen && isIconNav && (
          <div
            className="fixed inset-0 z-40 bg-black/40"
            onClick={closeNav}
            aria-hidden="true"
          />
        )}

        {/* data-app-chrome — THE marker for "this is the app around the page,
            not the page". PRE-WALK 1b, walk row S2: STELLA's print rules hid
            `nav`, `aside` and `.stella-no-print`, and this wrapper is none of
            those, so printing a Balance Sheet put the whole product rail (Home,
            Digital Presence, Invoicing & Administration, …), the STELLA sub-nav
            heading and the "Welcome, <business>" header on the paper a lender
            was going to read. The rail and the sub-nav's product heading live
            OUTSIDE the <nav> that held the links, which is why hiding `nav`
            alone never covered them.

            An attribute rather than a class: nothing styles it, no stylesheet
            depends on it, and one print rule can name every piece of chrome
            without any page learning a STELLA-specific class name. */}
        {isPhoneNav ? (
          mobileNavOpen && (
            <div
              data-app-chrome
              data-menu-sheet
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              className="iadm-nav-sheet fixed inset-x-0 top-0 z-[70] flex flex-col bg-[rgb(var(--iadm-rail))]"
              style={{
                bottom: "var(--iadm-tabbar-h)",
                paddingTop: "env(safe-area-inset-top)",
                paddingLeft: "env(safe-area-inset-left)",
                paddingRight: "env(safe-area-inset-right)",
              }}
            >
              <div className="flex min-h-[52px] shrink-0 items-center justify-between border-b border-white/10 pl-4 pr-1">
                <span className="text-base font-semibold text-white">Menu</span>
                <button
                  type="button"
                  onClick={closeNav}
                  className="flex h-11 w-11 items-center justify-center rounded-full text-white/70 hover:bg-white/10"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {/* PBP-37 (28 Nov 2026): Help on a phone. The top bar has no ? here, so the Menu carries a Help
                  row that opens the same Help (walkthroughs/helpMenuBus.ts). */}
              <button
                type="button"
                onClick={() => { closeNav(); openHelpMenu(); }}
                className="flex min-h-[48px] shrink-0 items-center gap-3 border-b border-white/10 px-4 text-left hover:bg-white/10"
                data-menu-help
              >
                <HelpCircle className="h-5 w-5 shrink-0 text-white/80" aria-hidden />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-white">{PHONE_HELP_ROW.label}</span>
                  <span className="block truncate text-xs text-[#A8CDD8]">{PHONE_HELP_ROW.hint}</span>
                </span>
              </button>
              <div className="flex min-h-0 flex-1">
                <IconRail activeProduct={activeProduct} onSelect={handleProductSelect} consultingTagline={consultingTagline} />
                {subNavConfig ? (
                  <div
                    data-subnav-host="sheet"
                    className="flex min-w-0 flex-1"
                    // A row that opens the page you are already on changes neither path nor query, so the effects
                    // above never close the sheet and it sat over the page (Codex, 8 Dec 2026): any page link
                    // pressed in the sheet closes it.
                    onClick={(e) => {
                      const a = (e.target as HTMLElement).closest?.("a[href]") as HTMLAnchorElement | null;
                      if (a && a.target !== "_blank" && !menuForTour.current) closeNav();
                    }}
                  >
                    <SubNav config={subNavConfig} inMenu />
                  </div>
                ) : (
                  <div className="flex flex-1 items-start p-5 text-sm leading-relaxed text-[#A8CDD8]">
                    Pick a product on the left to see its pages.
                  </div>
                )}
              </div>
            </div>
          )
        ) : (
          <div data-app-chrome className={isIconNav ? "relative z-50 flex" : "relative flex"}>
            <IconRail activeProduct={activeProduct} onSelect={handleProductSelect} compact={isIconNav} consultingTagline={consultingTagline} />
            {subNavConfig && (!isIconNav || mobileNavOpen) && (
              <div
                data-subnav-host={isIconNav ? "overlay" : undefined}
                className={isIconNav ? "absolute inset-y-0 left-full flex shadow-2xl" : "flex"}
              >
                <SubNav config={subNavConfig} inMenu={isIconNav} />
                {isIconNav && (
                  <button
                    type="button"
                    onClick={closeNav}
                    className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-full text-white/60 hover:bg-white/10"
                    aria-label="Close menu"
                  >
                    <X className="h-5 w-5" />
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Main content area. min-w-0 + overflow-x-hidden: the PAGE never
            scrolls sideways (a wide table scrolls inside its own box). On a
            phone the bottom padding clears the tab bar. */}
        <PullToRefresh scrollRef={mainRef} enabled={navMode !== "full"} />
        <main
          ref={mainRef}
          tabIndex={-1}
          className="iadm-main min-w-0 flex-1 overflow-y-auto overflow-x-hidden bg-[#F2F6F9] outline-none"
          // Ask IDA's bubble sits bottom right (approved mockup: "in a corner the page keeps clear, so it never covers a
          // list or a button"). D-ASK-IDA-FAB-OVER-ACTIONS (10 Dec 2026): while the bubble is on the screen the page's
          // scroller ENDS above it (styles/index.css .iadm-main, --iadm-ask-band), so no button, sticky bar or row of a
          // page is ever under the bubble at any scroll position; the strip beside the bubble is the page's own colour.
          style={{ ["--iadm-main-pad" as string]: isPhoneNav ? "calc(var(--iadm-tabbar-h) + 16px + 64px)" : "var(--iadm-main-pb, 72px)", paddingBottom: "var(--iadm-main-pad)" }}
        >
          {/* 2026-09-01 — help offered FROM the page you are stuck on, not only
              from the header's Learn menu (which you have to already suspect
              covers your problem). PageHelpButton resolves the current route
              against the journeys and opens that exact step; it renders nothing
              on pages with no authored content, so it never promises help that
              does not answer the question. */}
          <div className="flex justify-end px-4 pt-3 md:px-6">
            <PageHelpButton />
          </div>
          {/* "Add to your home screen" — phone and tablet, until installed or dismissed. */}
          <HomeScreenCard />
          {/* The one-time "We've updated how IDA learns" notice to owners and admins (16 Nov 2026). */}
          <IdaLearningNotice />
          <Outlet />
          {/* An agency's client: "Help: <agency> · Powered by IDA" (agency platform, off by default). */}
          <AgencyFooterLine />
        </main>

        {/* Ask IDA (approved mockup walks/MOCKUP_ASK_IDA_CHAT_2026-11-10.html): the bubble and its
            small chat float bottom right; the side panel docks HERE, in the page's row, so the
            page narrows beside it and nothing is covered (components/argus/ArgusChatbot.tsx). */}
        <ArgusChatbot />
      </div>

      {isPhoneNav && (
        <>
          <MobileTabBar
            homeActive={activeProduct === "overview" && !mobileNavOpen && !reportsOpen && !askOpen}
            reportsActive={!mobileNavOpen && !askOpen && (reportsOpen || isReportRoute(location.pathname))}
            askOpen={askOpen && !mobileNavOpen}
            askCount={askWaiting}
            askFloor={askFloor}
            onHome={() => { setMobileNavOpen(false); setReportsOpen(false); navigate("/app/overview"); }}
            onReports={() => { setMobileNavOpen(false); setQuickAddOpen(false); setReportsOpen(true); }}
            onQuickAdd={() => { setMobileNavOpen(false); setReportsOpen(false); setQuickAddOpen(true); }}
            onAsk={() => { setMobileNavOpen(false); setReportsOpen(false); setQuickAddOpen(false); openAskArgus(); }}
            onMenu={() => {
              if (mobileNavOpen) { closeNav(); return; }
              setActiveProduct((cur) => menuOpensOn<ProductKey>(cur, lastProduct, (k) => !!SUB_NAV_CONFIGS[k]));
              setMobileNavOpen(true);
            }}
            menuOpen={mobileNavOpen}
          />
          <QuickAddSheet open={quickAddOpen} onClose={() => setQuickAddOpen(false)} currentProduct={tabProduct ?? ""} />
          <ReportsSheet open={reportsOpen} onClose={() => setReportsOpen(false)} />
        </>
      )}

      {/* "A newer version is ready" — copied from the crew app (sw.js waits for the tap). */}
      <UpdateToast />

      {/* Phase 2 followup #4 — one-shot success toast after entering emergency
          mode. Reads the sessionStorage stash set by FounderTenantPicker just
          before its hard navigation. Returns null when nothing's stashed. */}
      <EmergencyActAsToast />
    </div>
    </AutomaticWarningProvider>
  );
}
