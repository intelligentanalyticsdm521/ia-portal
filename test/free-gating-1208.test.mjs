// ARION Free gating (production walk, 8 Dec 2026, an ARION Free business with a Website Studio site).
//
// Brandon:
//   1. "creative studio has errors: Media Studio ... 0 assets. Something went wrong loading this page.
//      SPARK API 403: {"error":"feature_coming_soon","feature":"my_brand", ...} Reload page"
//   2. "the business profile, google analytics, etc. all show connect google but aren't those features
//      locked for free sites."
//   3. "I should be able to upload images to the website>media section ... the website>media has no upload
//      or visible options for the current site media"
//
// 1: a "coming soon" 403 is its own error (lib/planRefusal ComingSoonError): its message is the API's sentence,
//    and SparkPageShell shows the lock card (FeatureLocked, "Coming soon"), never the JSON.
// 2: the cause was platform-api's (the ARION row had no tier, so every key answered undecided, which opens);
//    the Portal's part is that a DECIDED refusal locks the menu row and the page (pinned below with the answer
//    platform-api now sends for ARION Free), and an undecided one opens (the old symptom, pinned so it is known).
// 3: Website > Media on a Website Studio site is Website Studio's own picture library drawn in the page
//    (DesignMediaPicker inline: the website's pictures + Upload); WordPress keeps the LiteSpeed page (Gate D).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { readSparkResponse } from "../src/lib/sparkApi.ts";
import { comingSoonFromBody, isComingSoonError, refusedByPlanOrLaunch, ComingSoonError, planRefusalFromBody } from "../src/lib/planRefusal.ts";
import { apiErrorMessage } from "../src/lib/apiErrorMessage.ts";
import { menuRowLocked, tabbedPageLocks } from "../src/arion/arionNavMap.ts";
import { planWallLocks, requirementLabel } from "../src/components/navVisibility.ts";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

// The body Brandon's screen printed, byte for byte.
const SOON = { error: "feature_coming_soon", feature: "my_brand", message: "My Brand is launching soon. You'll be invited the moment it opens for customers — no additional cost when activated.", upgrade_url: "/app/services/my_brand" };

test("1. LUMEN's coming-soon 403 throws a ComingSoonError whose message is the sentence, never the JSON", () => {
  let thrown;
  try { readSparkResponse({ ok: false, status: 403, text: JSON.stringify(SOON) }); } catch (e) { thrown = e; }
  assert.ok(thrown instanceof ComingSoonError, "its own error");
  assert.ok(thrown instanceof Error, "an Error, so every banner that prints error.message prints words");
  assert.equal(isComingSoonError(thrown), true);
  assert.equal(thrown.message, SOON.message);
  assert.equal(thrown.feature, "my_brand");
  assert.equal(apiErrorMessage(thrown), SOON.message);
  assert.doesNotMatch(apiErrorMessage(thrown), /SPARK API|\{|feature_coming_soon/);
  assert.equal(planRefusalFromBody(SOON), null, "not a plan refusal: there is nothing to buy");
});

test("1. the LUMEN client throws the same error, and a refusal without a sentence still reads as words", () => {
  assert.match(read("src/lib/lumenApi.ts"), /const soon = comingSoonFromBody\(body\);\s+if \(soon\) throw soon;/);
  assert.match(read("src/lib/sparkApi.ts"), /const soon = comingSoonFromBody\(body\);\s+if \(soon\) throw soon;/);
  assert.match(comingSoonFromBody({ error: "feature_coming_soon" }).message, /coming soon/i);
  assert.equal(comingSoonFromBody({ error: "feature_not_in_plan" }), null);
  assert.equal(comingSoonFromBody(null), null);
});

test("1. SparkPageShell shows the lock card for it (page and embedded), and the API's sentence for any other error", () => {
  const shell = read("src/components/spark/SparkPageShell.tsx");
  assert.equal((shell.match(/if \(isComingSoonError\(error\)\)/g) || []).length, 2);
  assert.match(shell, /<ComingSoonLock title=\{title\} message=\{error\.message\} \/>/);
  assert.match(shell, /<FeatureLocked name=\{title\} requiredPlan="Coming soon" heading="Coming soon" sentence=\{message\} hidePlans \/>/);
  assert.doesNotMatch(shell, /error instanceof Error \? error\.message : String\(error\)/, "no raw message under 'Something went wrong'");
  // review/1117: the shell's error boxes are the shared PageError (src/components/oliver/ui/PageState.tsx), whose
  // words come from apiErrorMessage, so any other error is the API's sentence there too, never its JSON.
  assert.equal((shell.match(/<PageError error=\{error\}/g) || []).length >= 2, true);
  const state = read("src/components/oliver/ui/PageState.tsx");
  assert.match(state, /if \(error instanceof Error\) return apiErrorMessage\(error\);/);
  const lock = read("src/components/FeatureLocked.tsx");
  assert.match(lock, /\{heading \|\| "Not in your plan"\}/, "every other lock card keeps its words");
  assert.match(lock, /\{!hidePlans && <a/);
});

test("refusedByPlanOrLaunch: a plan refusal or 'coming soon' is not a failure; anything else is", () => {
  assert.equal(refusedByPlanOrLaunch(new ComingSoonError("x")), true);
  assert.equal(refusedByPlanOrLaunch({ type: "tier_gate", needs: "ARION Standard", tierRequired: "", currentTier: "" }), true);
  assert.equal(refusedByPlanOrLaunch(new Error("SPARK API 500: boom")), false);
  assert.equal(refusedByPlanOrLaunch(null), false);
});

/* ── 2. the menu and the page wall on ARION Free ─────────────────────────── */

const deny = (needs) => ({ allowed: false, reason: `needs ${needs}`, needs, product: "arion", min_tier: "standard", availability: "live" });
const allow = () => ({ allowed: true, reason: "ARION Lite includes it", needs: null, product: "arion", availability: "live" });
const undecided = () => ({ allowed: null, reason: "ARION is in the subscription but its tier is not known", needs: "ARION Standard", product: "arion", availability: "live" });
const products = { arion: { owned: true, decided: true }, my_brand: { owned: true, decided: true } };

// What platform-api answers an ARION Free business after migrations 213 and 214 (test/arion-free-gating-1208.test.js there).
const FREE = {
  arion_website_pages: allow(), arion_website_performance_images: allow(), arion_hosting_overview: allow(),
  arion_business_overview: deny("ARION Standard"), arion_business_reviews: deny("ARION Standard"),
  arion_business_listings: deny("ARION Pro"), arion_business_bing_overview: deny("ARION Pro"), arion_business_apple_overview: deny("ARION Pro"),
  arion_analytics_overview: deny("ARION Standard"), arion_search_performance: deny("ARION Standard"),
  my_brand_assets: { ...deny("ARION Standard"), product: "my_brand" },
};

test("2. ARION Free: Business Profile, Website Analytics, Search and Media Studio rows and pages are locked, naming the plan", () => {
  const ctx = { features: FREE, products };
  for (const k of ["arion_business_overview", "arion_business_reviews", "arion_analytics_overview", "arion_search_performance", "my_brand_assets"]) {
    assert.equal(menuRowLocked(k, ctx, false), true, `${k}: the menu row shows the lock`);
    assert.equal(planWallLocks(k, ctx, false), true, `${k}: the page shows the lock card`);
  }
  assert.equal(tabbedPageLocks("arion_business_listings", ctx), true, "Listings: every tab is locked");
  assert.equal(requirementLabel("arion_business_overview", ctx), "ARION Standard");
});

test("2. ARION Free: Website pages, Website > Media and Hosting open", () => {
  const ctx = { features: FREE, products };
  for (const k of ["arion_website_pages", "arion_website_performance_images", "arion_hosting_overview"]) {
    assert.equal(menuRowLocked(k, ctx, false), false, k);
    assert.equal(planWallLocks(k, ctx, false), false, k);
  }
});

test("2. THE OLD SYMPTOM: an undecided answer (the ARION row with no tier) opens every page - fixed at the source (platform-api 214, arion-api's grant)", () => {
  const ctx = { features: Object.fromEntries(Object.keys(FREE).map((k) => [k, undecided()])), products };
  for (const k of ["arion_business_overview", "arion_analytics_overview", "my_brand_assets"]) {
    assert.equal(planWallLocks(k, ctx, false), false, `${k} opens while undecided (a read never locks a paying business out)`);
  }
});

/* ── 3. Website > Media on a Website Studio site ─────────────────────────── */

test("3. Website > Media on a Website Studio site is Website Studio's own picture library in the page, with Upload", () => {
  const page = read("src/arion/pages/website/PerformanceImages.tsx");
  assert.match(page, /if \(activeSiteId && selectedSite && !isPluginSite\(selectedSite as any\)\) return <StudioMedia siteId=\{activeSiteId\} \/>;/);
  assert.match(page, /<DesignMediaPicker key=\{siteId\} inline current=\{null\} logoUrl=\{null\} onDesign=\{\[\]\} site=\{site\}/);
  assert.match(page, /arionApi\.listSiteMedia\(siteId, params\)/);
  assert.match(page, /arionApi\.uploadSiteMedia\(siteId, \{ filename: file\.name, contentType: file\.type, dataBase64: await fileBase64\(file\) \}\)/);
  assert.doesNotMatch(page, /Its pictures are the ones in your Creative Studio library, and you choose them from the picture chooser/, "the old 'nothing here' notice is gone");
});

test("3. Gate D: a WordPress site keeps every feature of the LiteSpeed Media page", () => {
  const page = read("src/arion/pages/website/PerformanceImages.tsx");
  for (const s of ["return <PluginMedia />;", "arionApi.getPluginPerformance(activeSiteId)", "arionApi.getPluginContentAggregate(activeSiteId)",
    "arionApi.triggerImageOptimize(activeSiteId)", "Run bulk optimization", "LiteSpeed image optimization", "Optimization coverage",
    "Recommendations", "reportId=\"media_library\"", "triggerPage=\"performance-images\""]) {
    assert.ok(page.includes(s), `WordPress keeps: ${s}`);
  }
});

test("3. the inline library: the website's pictures and Upload only, straight into the website's library; no Generate, no 'Use this picture'", () => {
  const p = read("src/design/ui/DesignMediaPicker.tsx");
  assert.match(p, /\{!inline && tabBtn\("generate", "Generate with AI"\)\}/);
  assert.match(p, /\{tab === "generate" && !inline && \(/);
  assert.match(p, /if \(inline && site\) \{\s+\/\/ Website > Media: straight into the website's own library\.\s+url = \(await site\.upload\(file\)\)\.url;/);
  assert.match(p, /if \(!inline\) try \{\s+const r = await lumen\.get/, "the Creative Studio library is not read in the page");
  assert.match(p, /\{!inline && <div style=\{\{ display: "flex", gap: 10, alignItems: "end"/, "no description / Use this picture bar");
  assert.match(p, /if \(inline\) return <div data-testid="website-media-library">\{body\}<\/div>;/);
  // The chooser over a page is unchanged apart from saying nothing about a library the plan does not have.
  assert.match(p, /if \(!\(site && refusedByPlanOrLaunch\(e\)\)\) setError\(`Creative Studio library: \$\{apiErrorMessage\(e\)\}`\);/);
});

test("3. Website Studio's picture chooser gets the website's own library on a Website Studio site too", () => {
  const pages = read("src/arion/pages/website/WebsitePages.tsx");
  assert.match(pages, /const studioMedia = api\?\.field\.media \?\? null;/);
  assert.doesNotMatch(pages, /isPluginSite\(selectedSite as any\) \? api\?\.field\.media/);
  const design = read("src/arion/pages/website/WebsiteDesign.tsx");
  assert.match(design, /<HeadersFooters siteId=\{sid\} env=\{siteEnv\} media=\{mediaApi\}/);
});
