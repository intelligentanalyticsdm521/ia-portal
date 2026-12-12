// test/arion-nav-redesign.test.mjs — the ARION navigation of 22 Oct 2026
// (SCOPE_ARION_REDESIGN_ONE_BUILDER_STATIC_SITES_2026-10-22, "Navigation (ARION)").
//
// Each block goes red when that comes apart:
//   1. the rail is the scope's structure, section by section, in order, and
//      none of the pages the scope names that are not built yet has a row;
//   2. every rail row routes to a page: a ServiceRouter case that renders (not a
//      redirect), a catalog row, and a feature-catalog key;
//   3. every OLD ARION route key (the rail before 22 Oct and the older
//      redirects) still resolves to a page, through at most one redirect, and
//      the redirect keeps the old address's query;
//   4. a merge never changes what a plan can see: a tabbed page opens when any
//      tab's old key is open, each tab is walled on its own key, a Standard
//      business without the SEO add-on still reaches Indexing and Bing Copilot;
//   5. WordPress-only tabs drop off a site that is not WordPress;
//   6. Search Performance's All view adds Google and Bing up correctly;
//   7. the words: no "tenant", American spelling, the retired Q&A is gone.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { readMenus, readRouterKeys, readRouterRedirects } from "../scripts/gen-help-index.mjs";
import {
  ARION_TABBED_PAGES, MOVED_ARION_KEYS, movedArionTarget, tabsFor, tabOpen,
  pageEntitled, tabbedPageLocks, isWordPressSite,
} from "../src/arion/arionNavMap.ts";
import { SERVICE_CATALOG } from "../src/config/serviceCatalog.ts";
import { SOCIAL_HUB_TABS } from "../src/lib/socialHub.ts";
import { mergeSearchPerformance } from "../src/arion/utils/searchPerformanceMerge.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/[^\n]*/g, "$1");

const ARION = readMenus().arion;
const ROWS = ARION.groups.flatMap((g) => g.items.map((i) => ({ section: g.label || null, ...i })));
const ROUTER_KEYS = new Set(readRouterKeys());
const REDIRECT_CASES = readRouterRedirects();
const CATALOG = new Set(SERVICE_CATALOG.map((s) => s.key));
const FEATURE_KEYS = new Set(JSON.parse(read("test/fixtures/feature-keys.json")).keys);

/** A key renders a page of its own: a router case that is not a redirect, and not moved. */
// ARGUS > Workflows (the one Workflow Builder) renders from an "if" in
// ServiceRouter, not a case; ARION's workflows land there since 23 Oct 2026.
const IF_PAGES = new Set(["argus_workflows"]);
const rendersPage = (key) => (ROUTER_KEYS.has(key) || IF_PAGES.has(key)) && !REDIRECT_CASES.has(key) && !MOVED_ARION_KEYS[key];

// The ARION rail as it stood before 22 Oct 2026 (Portal be44f51f), plus the
// older addresses that already redirected. Every one must still land on a page.
const OLD_RAIL_KEYS = [
  "arion_dashboard",
  "arion_website_overview", "arion_website_pages", "arion_website_posts", "arion_website_menus",
  "arion_website_design", "arion_website_content", "arion_website_content_seo_overview",
  "arion_website_staging", "arion_website_settings",
  "arion_hosting_overview", "arion_hosting_domain_dns", "arion_hosting_backups",
  "arion_website_security_overview", "arion_website_security_vulnerabilities",
  "arion_website_performance_cache", "arion_website_performance_images", "arion_website_updates",
  "arion_analytics_overview", "arion_analytics_traffic", "arion_analytics_audience",
  "arion_analytics_content", "arion_analytics_conversions",
  "arion_seo_overview", "arion_seo_keywords", "arion_seo_rankings", "arion_seo_site_audit",
  "arion_seo_competitors", "arion_seo_ai_search", "arion_seo_ai_prompts", "arion_seo_market_monitor",
  "arion_seo_reports",
  "arion_search_performance", "arion_search_indexing", "arion_search_bing_copilot",
  "arion_business_overview", "arion_business_locations", "arion_business_reviews",
  "arion_business_insights", "arion_business_posts", "arion_business_services",
  "arion_business_bing_overview", "arion_business_apple_overview",
  "my_brand_image_studio", "my_brand_templates", "my_brand_assets", "my_brand_calendar",
  "my_brand_social_content",
  "arion_flows", "arion_ia_insights_health", "arion_ia_insights_trends",
  "arion_ia_insights_intelligence", "arion_ia_insights_reports",
];
const OLDER_REDIRECT_KEYS = [
  "arion_brand", "arion_website_security_firewall", "arion_search_sitemaps", "arion_search_core_web_vitals",
  "arion_website_ai_builder", "arion_website_content_seo_pages", "arion_website_content_seo_posts",
  "arion_website_content_seo_schema", "arion_seo_opportunities", "my_brand_voice",
];

describe("1. the rail is the scope's ARION navigation", () => {
  const section = (label) => ARION.groups.find((g) => g.label === label);
  const labels = (label) => (section(label)?.items || []).map((i) => i.label);

  test("the sections, in order", () => {
    // The desktop menu's sections: a menuOnly row (Hosting overview, phone menu sheet only, 9 Dec 2026) is not a section.
    assert.deepEqual(ARION.groups.filter((g) => !g.menuOnly).map((g) => g.label), [
      // 23 Oct 2026 (Brandon: "Nothing is 'on it's own'"): the one-row Workflows section is gone.
      // 23 Oct 2026 (IA Insights redesign): the IA Insights section was the "Insights" row under Dashboard.
      // 1 Nov 2026 (IA Insights BI, approved): Insights is the last section again, a dropdown.
      "", "Website", "Hosting", "Website Analytics", "SEO", "Google Business Profile", "Creative Studio", "Insights",
    ]);
    // 11 Nov 2026 (Brandon): "Social Hub still belongs in Creative Studio"; nothing sits on its own under Dashboard.
    assert.deepEqual(ARION.groups[0].items.filter((i) => !i.merged).map((i) => i.label), ["Dashboard"]);
    // 16 Nov 2026 (IDA as your manager, question 18): the Digital presence plan after Intelligence.
    assert.deepEqual(ARION.groups.at(-1).items.filter((i) => !i.merged).map((i) => i.label), ["Overview", "Trends", "Intelligence", "Digital Brand Strategy"]); // 17 Nov 2026: ARION's plan title (src/lib/managerNames.ts)
  });
  test("Website: Overview, Pages, Posts, Media, Menus, Brand & Layout, Shop, Staging", () => {
    assert.deepEqual(labels("Website"), ["Overview", "Pages", "Posts", "Media", "Menus", "Brand & Layout", "Shop", "Staging"]);
  });
  // 16 Nov 2026: Mailboxes joined Hosting (MOCKUP_BUSINESS_MAILBOXES_2026-11-10: Digital Presence (ARION) > Hosting > Mailboxes).
  test("Hosting: Overview, Domain & DNS, Security, Backups, Mailboxes", () => {
    assert.deepEqual(labels("Hosting"), ["Overview", "Domain & DNS", "Security", "Backups", "Mailboxes"]);
  });
  test("Website Analytics: Overview, Traffic, Audience, Content, Conversions, Site speed", () => {
    assert.deepEqual(labels("Website Analytics"), ["Overview", "Traffic", "Audience", "Content", "Conversions", "Site speed"]);
  });
  // 22 Oct 2026 (ARION sites piece 6, the scope's "a redirects manager in ARION SEO"): Redirects & 404s after Site Audit.
  test("SEO: Overview, Keywords & Rankings, Search Performance, Site Audit, Redirects & 404s, Links & Mentions, AI Search", () => {
    assert.deepEqual(labels("SEO"), ["Overview", "Keywords & Rankings", "Search Performance", "Site Audit", "Redirects & 404s", "Links & Mentions", "AI Search"]);
  });
  // 8 Dec 2026 (Brandon, F1): the section is named Google Business Profile (the business's own Business Profile is a setting).
  test("Google Business Profile: Overview, Locations, Reviews, Listings, Performance, Services", () => {
    assert.deepEqual(labels("Google Business Profile"), ["Overview", "Locations", "Reviews", "Listings", "Performance", "Services"]);
  });
  // 22 Oct 2026 (Brandon): Design Hub is Design Studio and Social Hub is Social Studio; the group keeps its name.
  // 1 Nov 2026 (Brandon; names decided 27 Oct): Social Studio, Canvas Studio, Media Studio. Brand kit is a setting.
  // 11 Nov 2026 (Brandon): Social Studio is renamed Social Hub and stays in Creative Studio.
  test("Creative Studio: Social Hub, Canvas Studio, Media Studio; Brand kit is under Settings > ARION", () => {
    assert.deepEqual(labels("Creative Studio"), ["Social Hub", "Canvas Studio", "Media Studio"]);
    // PBP-55 (28 Nov 2026): the heading opens its first row, Social Hub.
    assert.equal(section("Creative Studio").landingRoute, "/app/services/my_brand_calendar");
    assert.ok(!ROWS.some((r) => r.key === "my_brand_voice"), "Brand kit left Creative Studio");
  });
  test("removed sections and rows stay removed", () => {
    for (const gone of ["Security & Performance", "Search", "Search Engine Analytics", "My Brand"]) {
      assert.equal(section(gone), undefined, `${gone} is back in the rail`);
    }
    const keys = new Set(ROWS.map((r) => r.key));
    for (const k of ["arion_website_content", "arion_website_content_seo_overview", "arion_website_settings",
      "arion_seo_keywords", "arion_seo_competitors", "arion_seo_ai_prompts", "arion_seo_market_monitor", "arion_seo_reports",
      "arion_search_indexing", "arion_search_bing_copilot", "arion_business_posts", "arion_business_bing_overview",
      "arion_business_apple_overview", "my_brand_image_studio", "my_brand_social_content",
      "arion_website_security_vulnerabilities", "arion_website_updates"]) {
      assert.equal(keys.has(k), false, `${k} is a rail row again`);
    }
  });
  test("no row for a page the scope names that is not built yet", () => {
    const words = ROWS.map((r) => r.label.toLowerCase()).join(" | ");
    for (const notYet of ["library", "popups", "map grid", "mention finder", "logo editor", "content plan", "theme"]) {
      assert.equal(words.includes(notYet), false, `"${notYet}" has a row but is not built`);
    }
  });
});

describe("2. every rail row routes to a page", () => {
  test("each ARION rail row is a page case, a catalog row and a feature key", () => {
    const bad = [];
    for (const r of ROWS) {
      if (r.route !== `/app/services/${r.key}`) bad.push(`${r.key}: route ${r.route}`);
      if (!rendersPage(r.key)) bad.push(`${r.key}: no page case in ServiceRouter`);
      if (!CATALOG.has(r.key)) bad.push(`${r.key}: no serviceCatalog row`);
      if (!FEATURE_KEYS.has(r.key)) bad.push(`${r.key}: not a feature catalog key`);
    }
    assert.deepEqual(bad, []);
  });
  test("the guard sees a row with no page (mutation)", () => {
    assert.equal(rendersPage("arion_seo_keywords"), false, "a moved key is not a page");
    assert.equal(rendersPage("arion_nonexistent_page"), false);
  });
});

describe("3. every old ARION address still lands on a page", () => {
  test("each old key renders a page or redirects once to a key that does", () => {
    const bad = [];
    for (const k of [...OLD_RAIL_KEYS, ...OLDER_REDIRECT_KEYS]) {
      if (rendersPage(k)) continue;
      const to = movedArionTarget(k, "");
      if (to) {
        const target = to.replace("/app/services/", "").split("?")[0];
        if (!rendersPage(target)) bad.push(`${k} -> ${target}, which is not a page`);
        continue;
      }
      if (REDIRECT_CASES.has(k)) continue; // an older <Navigate> case inside the router
      bad.push(`${k}: neither a page nor a redirect`);
    }
    assert.deepEqual(bad, []);
  });
  test("the redirect keeps the old address's query and adds the tab", () => {
    assert.equal(movedArionTarget("arion_search_indexing", "?siteId=abc"), "/app/services/arion_seo_site_audit?tab=indexing&siteId=abc");
    assert.equal(movedArionTarget("arion_seo_keywords", ""), "/app/services/arion_seo_rankings?open=research");
    assert.equal(movedArionTarget("arion_business_posts", ""), "/app/services/my_brand_calendar?posts=google");
    assert.equal(movedArionTarget("arion_seo_rankings", ""), null, "a page that did not move is not redirected");
  });
  test("ServiceRouter applies the moved-key redirect before the catalog lookup", () => {
    const router = read("src/pages/ServiceRouter.tsx");
    const at = router.indexOf("movedArionTarget(serviceKey, search)");
    assert.ok(at > 0, "the redirect is wired");
    assert.ok(at < router.indexOf("if (!service) {"), "it runs before 'Service not found'");
  });
  test("each tabbed page's ?tab= targets name a tab it has", () => {
    for (const [k, to] of Object.entries(MOVED_ARION_KEYS)) {
      const [base, q] = to.split("?");
      const tab = new URLSearchParams(q || "").get("tab");
      // Social Hub's own tabs (lib/socialHub.ts SOCIAL_HUB_TABS; Social Content lands on Posts and results, RR-a5.2).
      const own = base === "my_brand_calendar" ? SOCIAL_HUB_TABS : (ARION_TABBED_PAGES[base] || []).map((t) => ({ key: t.id }));
      if (tab) assert.ok(own.some((t) => t.key === tab), `${k} -> ${base}?tab=${tab}: no such tab`);
    }
  });
});

describe("4. a merge never changes what a plan can see", () => {
  const entry = (allowed) => ({ allowed, needs: allowed ? null : "a higher plan", product: "arion", availability: "live" });
  // A Standard ARION business without the SEO add-on.
  const standardNoSeo = {
    features: {
      arion_seo_site_audit: entry(false), arion_search_indexing: entry(true),
      arion_seo_ai_search: entry(false), arion_search_bing_copilot: entry(true),
      arion_seo_rankings: entry(false), arion_seo_market_monitor: entry(false),
      arion_business_listings: entry(false), arion_business_overview: entry(false),
      arion_business_bing_overview: entry(false), arion_business_apple_overview: entry(false),
      my_brand_voice: entry(false),
      arion_website_security_overview: entry(true), arion_website_security_vulnerabilities: entry(true), arion_website_updates: entry(true),
    },
  };
  test("Site Audit and AI Search stay open for Indexing and Bing Copilot", () => {
    assert.equal(pageEntitled("arion_seo_site_audit", standardNoSeo), true);
    assert.equal(tabbedPageLocks("arion_seo_site_audit", standardNoSeo), false);
    assert.equal(pageEntitled("arion_seo_ai_search", standardNoSeo), true);
    const [issues, indexing] = ARION_TABBED_PAGES.arion_seo_site_audit;
    assert.equal(tabOpen(issues, standardNoSeo), false, "the audit itself stays an add-on");
    assert.equal(tabOpen(indexing, standardNoSeo), true);
  });
  test("a page whose every tab is locked is locked (Keywords & Rankings, Listings)", () => {
    assert.equal(pageEntitled("arion_seo_rankings", standardNoSeo), false);
    assert.equal(tabbedPageLocks("arion_seo_rankings", standardNoSeo), true);
    assert.equal(tabbedPageLocks("arion_business_listings", standardNoSeo), true);
  });
  test("Brand kit always opens (Brand Identity is an account setting); its Voice tab keeps its gate", () => {
    assert.equal(pageEntitled("my_brand_voice", standardNoSeo), true);
    const [identity, voice] = ARION_TABBED_PAGES.my_brand_voice;
    assert.equal(identity.gate, null);
    assert.equal(tabOpen(voice, standardNoSeo), false);
  });
  test("each tab is gated on its OLD page's key", () => {
    const gates = Object.fromEntries(Object.entries(ARION_TABBED_PAGES).map(([k, tabs]) => [k, tabs.map((t) => t.gate)]));
    // SEO step 3 (22 Oct 2026): the Map grid is a Rankings tab; the content gap is a Site Audit tab.
    assert.deepEqual(gates.arion_seo_rankings, ["arion_seo_rankings", "arion_seo_rankings", "arion_seo_market_monitor"]);
    assert.deepEqual(gates.arion_seo_site_audit, ["arion_seo_site_audit", "arion_search_indexing", "arion_seo_site_audit"]);
    assert.deepEqual(gates.arion_seo_ai_search, ["arion_seo_ai_search", "arion_search_bing_copilot"]);
    assert.deepEqual(gates.arion_seo_links_mentions, ["arion_seo_links_mentions", "arion_seo_mention_finder"], "Links on the page key (Growth), Mentions on its own (Authority)");
    assert.deepEqual(gates.arion_website_security_overview, ["arion_website_security_overview", "arion_website_security_vulnerabilities", "arion_website_updates"]);
    assert.deepEqual(gates.arion_business_listings, ["arion_business_listings", "arion_business_overview", "arion_business_bing_overview", "arion_business_apple_overview"]);
  });
  test("the new keys carry the gate of what they replaced (seed)", { skip: !existsSync(path.resolve(ROOT, "..", "platform-api-septa", "db", "seed", "feature_catalog.json")) && "platform-api-septa not beside this repo" }, () => {
    const seed = JSON.parse(readFileSync(path.resolve(ROOT, "..", "platform-api-septa", "db", "seed", "feature_catalog.json"), "utf8")).features;
    const by = Object.fromEntries(seed.map((r) => [r.key, r]));
    const gate = (k) => [by[k].product, by[k].min_tier, by[k].addon, by[k].addon_min_tier].join("/");
    // Brandon, 22 Oct 2026: the page (its Links tab) opens on Growth; the Mentions tab is its own key, Authority.
    assert.equal(gate("arion_seo_links_mentions"), "arion//seo/growth", "Links & Mentions (its Links tab) opens on Growth");
    assert.equal(gate("arion_seo_mention_finder"), gate("arion_seo_market_monitor"), "the Mentions tab is Authority, as Market Monitor is");
    assert.equal(gate("arion_business_listings"), gate("arion_business_bing_overview"), "Listings is Pro, as Bing Places and Apple Maps were");
    assert.equal(gate("arion_business_listings"), gate("arion_business_apple_overview"));
    // 22 Oct 2026 (step 6): the Shop page is live; it shows "coming soon" itself to a business without OLIVER (platform migration 088).
    assert.equal(by.arion_website_shop.availability, "live");
  });
  test("the menu and the page wall read the tabbed answer", () => {
    // 13 Nov 2026: SubNav reads menuRowLocked, which reads pageEntitled (the tabbed answer).
    assert.match(read("src/components/SubNav.tsx"), /menuRowLocked\(it\.key, visCtx, /);
    assert.match(read("src/arion/arionNavMap.ts"), /if \(pageEntitled\(key, ctx\)\) return false;/);
    assert.match(read("src/components/PlanWall.tsx"), /tabbedPageLocks\(serviceKey, ctx\)/);
  });
});

describe("5. WordPress-only tabs", () => {
  test("Vulnerabilities and Plugins show only on a WordPress site", () => {
    assert.deepEqual(tabsFor("arion_website_security_overview", true).map((t) => t.id), ["overview", "vulnerabilities", "plugins"]);
    assert.deepEqual(tabsFor("arion_website_security_overview", false).map((t) => t.id), ["overview"]);
    assert.equal(isWordPressSite({ wpUrl: "https://example.com" }), true);
    assert.equal(isWordPressSite({ wpUrl: null }), true, "every site today is WordPress, admin address or not");
    assert.equal(isWordPressSite({ platform: "static" }), false, "a site that says it is static loses the tabs");
    assert.equal(isWordPressSite({ platform: "WordPress" }), true);
    assert.equal(isWordPressSite(null), false);
  });
});

describe("6. Search Performance: All adds Google and Bing up", () => {
  test("totals, click-through and the impression-weighted position", () => {
    const g = { summary: { impressions: 1000, clicks: 50, ctr: 5, avgPosition: 10 }, breakdowns: { queries: [{ query: "plumber", impressions: 600, clicks: 30, position: 8 }] } };
    const b = { summary: { impressions: 250, clicks: 10, ctr: 4, avgPosition: 20 }, breakdowns: { queries: [{ query: "Plumber", impressions: 200, clicks: 10, position: 12 }] } };
    const m = mergeSearchPerformance(g, b);
    assert.equal(m.summary.impressions, 1250);
    assert.equal(m.summary.clicks, 60);
    assert.equal(m.summary.ctr.toFixed(2), "4.80");
    assert.equal(m.summary.avgPosition, 12);
    assert.equal(m.breakdowns.queries.length, 1, "the same query from both is one row");
    assert.equal(m.breakdowns.queries[0].clicks, 40);
    assert.equal(m.breakdowns.queries[0].position, 9);
  });
  test("one source alone is returned as it is", () => {
    const g = { summary: { impressions: 1 } };
    assert.equal(mergeSearchPerformance(g, null), g);
    assert.equal(mergeSearchPerformance(null, null), null);
  });
});

describe("7. the words", () => {
  const NEW_SCREENS = [
    "src/arion/pages/ArionMergedPages.tsx", "src/arion/components/ArionPageTabs.tsx",
    "src/arion/pages/website/WebsiteShop.tsx", "src/pages/myBrand/BrandKitPage.tsx",
    "src/arion/pages/website/WebsiteDesign.tsx",
  ];
  test("no tenant, American spelling on the new and changed screens", () => {
    for (const f of NEW_SCREENS) {
      const body = stripComments(read(f));
      assert.equal(/tenant/i.test(body.replace(/\??\.tenant\b|tenantName|tenantFullName/g, "")), false, `${f} says tenant`);
      const strings = [...body.matchAll(/(["'`])((?:(?!\1).)*)\1/g)].map((m) => m[2]).concat([...body.matchAll(/>([^<>{}]+)</g)].map((m) => m[1]).filter((s) => !/[;=()]/.test(s)));
      const british = strings.filter((s) => /\bcolours?\b|organis|favourite|catalogue\b/i.test(s));
      assert.deepEqual(british, [], `${f} has British spelling on screen`);
    }
  });
  test("the retired Google Q&A is shown nowhere", () => {
    assert.doesNotMatch(stripComments(read("src/arion/pages/analytics/IAInsightsReports.tsx")), /Q&amp;A monitoring|unanswered questions/i);
    assert.doesNotMatch(read("src/components/iainsights/arionLocalRules.ts"), /local\.qanda/);
  });
  test("Shop's notify me stores the request and sends nothing", () => {
    const shop = read("src/arion/pages/website/WebsiteShop.tsx");
    assert.match(shop, /submitWaitlist\(\{[\s\S]*product: 'arion_shop'/);
    assert.doesNotMatch(stripComments(shop), /sendEmail|sendMail|notify-owner/i);
  });
});
