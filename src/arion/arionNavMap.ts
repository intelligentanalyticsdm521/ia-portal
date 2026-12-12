// arionNavMap.ts — the ARION menu's moves, merges and tabs in ONE place
// (SCOPE_ARION_REDESIGN_ONE_BUILDER_STATIC_SITES_2026-10-22, "Navigation (ARION)").
//
// Three things live here, and nothing else in the Portal restates them:
//
//   1. MOVED_ARION_KEYS — an old page address and where it lives now. The old
//      /app/services/<key> address keeps working (ServiceRouter redirects it,
//      keeping any ?query), so a saved link, a tour step or an Ask ARGUS answer
//      that still names the old page lands on its new home.
//
//   2. ARION_TABBED_PAGES — a page that holds what used to be several pages.
//      Each tab names the catalog key it is gated on, so a merge never changes
//      what a plan can see: a tab the plan does not include shows the plan it
//      needs; the menu row and the page lock only when EVERY tab is locked.
//      `gate: null` is an account setting that is never plan-gated.
//
//   3. isWordPressSite — the tabs that only mean something on a WordPress site
//      (Plugins, Vulnerabilities). Every ARION site today is WordPress (it has a
//      wpUrl); a static site will not have one.
import { isEntitled, planWallLocks, productOffFor, type VisibilityContext } from "../components/navVisibility";
import { gateExemptServiceKey } from "../lib/productAccess";

export interface ArionPageTab {
  /** The ?tab= value. */
  id: string;
  label: string;
  /** The catalog key this tab is gated on (its old page's key), or null for an account setting. */
  gate: string | null;
  /** Shown only for a WordPress site. */
  wordpressOnly?: boolean;
}

export const ARION_TABBED_PAGES: Readonly<Record<string, readonly ArionPageTab[]>> = Object.freeze({
  // SEO > Keywords & Rankings: Rankings (competitors shown by default), the Map grid, Market Monitor's competitor moves.
  arion_seo_rankings: [
    { id: "rankings", label: "Rankings", gate: "arion_seo_rankings" },
    // The local rank grid (Growth and Authority; the page says so below them).
    { id: "map-grid", label: "Map grid", gate: "arion_seo_rankings" },
    { id: "competitor-moves", label: "Competitor moves", gate: "arion_seo_market_monitor" },
  ],
  // SEO > Site Audit: the audit's issues (Fix it / Approve / How to), Indexing (+ Bing crawl issues), the competitor content gap.
  arion_seo_site_audit: [
    { id: "issues", label: "Issues", gate: "arion_seo_site_audit" },
    { id: "indexing", label: "Indexing", gate: "arion_search_indexing" },
    { id: "content-gap", label: "Competitor content gap", gate: "arion_seo_site_audit" },
  ],
  // SEO > Links & Mentions (Brandon, 22 Oct 2026): Links (backlinks, link
  // strength, Bing's inbound links) open on Growth; Mentions (the mention
  // finder) is Authority, its own catalog key, and shows the plan card below it.
  arion_seo_links_mentions: [
    { id: "links", label: "Links", gate: "arion_seo_links_mentions" },
    { id: "mentions", label: "Mentions", gate: "arion_seo_mention_finder" },
  ],
  // SEO > AI Search: AI Search Results + Bing Copilot (prompts are a pop-up).
  arion_seo_ai_search: [
    { id: "results", label: "AI search results", gate: "arion_seo_ai_search" },
    { id: "bing-copilot", label: "Bing Copilot", gate: "arion_search_bing_copilot" },
  ],
  // Hosting > Security: the security overview, then the WordPress-only tabs.
  arion_website_security_overview: [
    { id: "overview", label: "Overview", gate: "arion_website_security_overview" },
    { id: "vulnerabilities", label: "Vulnerabilities", gate: "arion_website_security_vulnerabilities", wordpressOnly: true },
    { id: "plugins", label: "Plugins", gate: "arion_website_updates", wordpressOnly: true },
  ],
  // Google Business Profile > Listings: Google, Bing Places and Apple Maps in one place.
  arion_business_listings: [
    { id: "all", label: "All", gate: "arion_business_listings" },
    { id: "google", label: "Google", gate: "arion_business_overview" },
    { id: "bing", label: "Bing", gate: "arion_business_bing_overview" },
    { id: "apple", label: "Apple", gate: "arion_business_apple_overview" },
  ],
  // Creative Studio > Brand kit: Settings > Brand Identity (every business) + the brand voice.
  my_brand_voice: [
    { id: "identity", label: "Logo, colors & text", gate: null },
    { id: "voice", label: "Voice & brand checks", gate: "my_brand_voice" },
  ],
});

/**
 * Old address -> new home, as "<key>" or "<key>?tab=<id>" / "<key>?open=<pop-up>".
 * A key here no longer renders a page of its own.
 */
export const MOVED_ARION_KEYS: Readonly<Record<string, string>> = Object.freeze({
  // SEO: Keywords, Competitors and AI Prompts are pop-ups.
  arion_seo_keywords: "arion_seo_rankings?open=research",
  arion_seo_competitors: "arion_seo_rankings?open=competitors",
  arion_seo_ai_prompts: "arion_seo_ai_search?open=prompts",
  // Market Monitor is split: its competitor moves and page changes are a
  // Keywords & Rankings tab (where its address lands), its backlinks are Links & Mentions.
  arion_seo_market_monitor: "arion_seo_rankings?tab=competitor-moves",
  // The Search section is gone: Performance moved to SEO under its own key.
  arion_search_indexing: "arion_seo_site_audit?tab=indexing",
  arion_search_sitemaps: "arion_seo_site_audit?tab=indexing",
  arion_search_bing_copilot: "arion_seo_ai_search?tab=bing-copilot",
  arion_search_core_web_vitals: "arion_website_performance_cache",
  // Security & Performance is gone: Security is under Hosting.
  arion_website_security_vulnerabilities: "arion_website_security_overview?tab=vulnerabilities",
  arion_website_security_firewall: "arion_website_security_overview",
  arion_website_updates: "arion_website_security_overview?tab=plugins",
  // Website > Settings is split: identity and what visitors see -> Brand & Layout.
  arion_website_settings: "arion_website_design",
  // Google Business Profile: Bing Places + Apple Maps -> Listings; posts -> Social Hub.
  arion_business_bing_overview: "arion_business_listings?tab=bing",
  arion_business_apple_overview: "arion_business_listings?tab=apple",
  arion_business_posts: "my_brand_calendar?posts=google",
  // Creative Studio: the brand hub is the Brand kit; Social Content is on Social Hub, in its Posts and
  // results tab since that is a real tab (RR-a5.2, 28 Nov 2026).
  arion_brand: "my_brand_voice",
  my_brand_social_content: "my_brand_calendar?tab=posts",
  // 23 Oct 2026 (Brandon: "Nothing is 'on it's own'"): the Workflows section
  // held one row. ARION's workflows are the one Workflow Builder filtered to
  // ARION, linked from the Dashboard; arion_flows still gates them there.
  arion_flows: "argus_workflows?tag=arion",
});

/** The /app/services address an old key now lands on, keeping the old address's own query. */
export function movedArionTarget(key: string | null | undefined, search = ""): string | null {
  const to = key ? MOVED_ARION_KEYS[key] : undefined;
  if (!to) return null;
  const [base, q] = to.split("?");
  const params = new URLSearchParams(q || "");
  new URLSearchParams(search || "").forEach((v, k) => { if (!params.has(k)) params.set(k, v); });
  const qs = params.toString();
  return `/app/services/${base}${qs ? `?${qs}` : ""}`;
}

/** The tabs a page shows for this site (WordPress-only tabs drop off a site that is not WordPress). */
export function tabsFor(key: string, wordpress: boolean): ArionPageTab[] {
  return (ARION_TABBED_PAGES[key] || []).filter((t) => wordpress || !t.wordpressOnly);
}

/** Does the plan include this tab? An account-setting tab (gate null) always opens. */
export function tabOpen(tab: ArionPageTab, ctx: VisibilityContext): boolean {
  return tab.gate === null || !planWallLocks(tab.gate, ctx, gateExemptServiceKey(tab.gate));
}

/**
 * The menu row's answer: a tabbed page is included when ANY of its tabs is,
 * so folding a Standard page (Indexing) into an add-on page (Site Audit)
 * never hides it from a Standard plan. Any other key is its own answer.
 */
export function pageEntitled(key: string, ctx: VisibilityContext): boolean {
  const tabs = ARION_TABBED_PAGES[key];
  if (!tabs) return isEntitled(key, ctx);
  return tabs.some((t) => t.gate === null || isEntitled(t.gate, ctx));
}

/**
 * Does the menu show this row with a lock? The same answer the page's own
 * gates give (ProductGate, PlanWall: gateExemptServiceKey), so a row never
 * wears a lock over a page that opens and works.
 *
 * 13 Nov 2026 (video series batch 2): Settings > ARGUS > What IDA may do (and
 * ARGUS settings) showed a lock for a business without ARGUS while the page
 * opened: the page is one of ARGUS_PAGES_OPEN_WHEN_OFF (the off switch for
 * work running under other products), which the walls exempt and the menu
 * did not. A page exempt when its product is off is locked only by a plan
 * below it, never by the product being off. PURE.
 */
export function menuRowLocked(key: string, ctx: VisibilityContext, productLocked: boolean): boolean {
  const exemptWhenOff = gateExemptServiceKey(key);
  if (productLocked && !exemptWhenOff) return true;
  if (pageEntitled(key, ctx)) return false;
  return !(exemptWhenOff && productOffFor(key, ctx));
}

/**
 * The page wall's answer for a tabbed page: locked only when every tab is.
 * Returns null for a page that is not tabbed (the wall reads its own key).
 */
export function tabbedPageLocks(key: string | null | undefined, ctx: VisibilityContext): boolean | null {
  const tabs = key ? ARION_TABBED_PAGES[key] : undefined;
  if (!tabs) return null;
  return !tabs.some((t) => tabOpen(t, ctx));
}

/**
 * Is this a WordPress site? Every ARION site today is: there is no static
 * publish target yet, and the site record has no platform field (a fixture
 * or an older site may even lack its WordPress admin address). So a site is
 * WordPress unless it SAYS otherwise (`platform`, when static sites arrive,
 * SCOPE_ARION_REDESIGN_ONE_BUILDER_STATIC_SITES_2026-10-22 step 5). Deciding
 * on the admin address dropped Plugins and Vulnerabilities from a connected
 * WordPress site on dev (22 Oct 2026, Bluebird Dental).
 */
export function isWordPressSite(site: { platform?: string | null; wpUrl?: string | null } | null | undefined): boolean {
  if (!site) return false;
  const platform = typeof site.platform === "string" ? site.platform.trim().toLowerCase() : "";
  return platform ? platform === "wordpress" : true;
}

/**
 * The same question, named for what a screen needs: does this website have the IA plugin to talk to? A Website Studio
 * (static) site does not. Screens use this name so the word for the platform stays out of client-facing files.
 */
export const isPluginSite = isWordPressSite;
