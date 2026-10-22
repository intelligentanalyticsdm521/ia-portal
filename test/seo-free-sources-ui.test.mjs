// test/seo-free-sources-ui.test.mjs — the Portal half of the SEO Phase 1 free
// sources and the section 6 defects (SCOPE_SEO_TOOLS_WITHOUT_SERANKING_2026-10-09.md).
// The server side is pinned by arion-api test/seo-free-sources*.test.mjs; here,
// how each page reads what the server sends, and the words on those pages.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const exists = (p) => fs.existsSync(path.join(ROOT, p));
/** The code without its comments: what runs and what a person sees, not the history notes. */
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
const WORDS = [/feed spend/i, /directory listing management/i, /\btenant\b/i];

test("the two Search pages nobody could reach are gone; their keys still go to the live pages (defects 2 and 3)", () => {
  assert.equal(exists("src/arion/pages/search/SearchCoreWebVitals.tsx"), false);
  assert.equal(exists("src/arion/pages/search/SearchSitemaps.tsx"), false);
  const router = read("src/pages/ServiceRouter.tsx");
  // 22 Oct 2026 (ARION navigation): the redirects live in arionNavMap; Indexing is a Site Audit tab.
  assert.match(router, /movedArionTarget\(serviceKey, search\)/);
  const map = read("src/arion/arionNavMap.ts");
  assert.match(map, /arion_search_core_web_vitals: "arion_website_performance_cache"/);
  assert.match(map, /arion_search_sitemaps: "arion_seo_site_audit\?tab=indexing"/);
  assert.match(read("src/arion/pages/search/SearchIndexing.tsx"), /getSearchSitemaps\('google', activeSiteId\)/, "Indexing reads the sitemaps route");
});

test("the live Core Web Vitals page shows what real visitors got, from the stored speed tests (defect 2)", () => {
  const src = read("src/arion/pages/website/PerformanceCache.tsx");
  assert.match(src, /<RealVisitorVitals siteId=\{activeSiteId\} \/>/);
  assert.match(src, /arionApi\.getCoreWebVitals\(siteId\)/);
  assert.match(src, /What real Chrome visitors to your home page got over the last 28 days/);
  assert.match(src, /A lab test cannot measure this/);
});

test("Bing: Copilot AI reads Bing's own numbers and never prints a made-up zero (defect 3)", () => {
  const src = read("src/arion/pages/search/SearchBingCopilot.tsx");
  assert.doesNotMatch(src, /getConsole\(/);
  assert.doesNotMatch(src, /copilotAppearances/);
  assert.match(src, /arionApi\.getBingPerformance\(activeSiteId, 30\)/);
  assert.match(src, /arionApi\.getBingQueries\(activeSiteId\)/);
  assert.match(src, /Bing does not report how often Copilot names a business/);
});

test("the Overview AI cards are ours: five engines, Claude in, Perplexity out, no placeholder (defect 6)", () => {
  const src = code(read("src/arion/pages/seo/SeoOverview.tsx"));
  assert.doesNotMatch(src, /placeholder\s*\?/);
  assert.doesNotMatch(src, /stats coming soon|stats syncing/i);
  assert.doesNotMatch(src, /Perplexity/);
  assert.doesNotMatch(src, /Configure AI engines in SE Ranking/);
  assert.match(src, /No answers checked yet/);
  assert.match(src, /heroCards\.aiError/);
  const api = read("src/lib/arionApi.ts");
  assert.match(api, /export interface SeoAiEngineCard \{/);
  assert.match(api, /ai: SeoAiEngineCard\[\];/);
});

test("competitor slots come from the server's limit, and the fallback matches the onboarding table (defect 12)", () => {
  const src = read("src/arion/pages/seo/SeoCompetitors.tsx");
  assert.doesNotMatch(src, /tier === 'authority' \? 10 : tier === 'growth' \|\| tier === 'essentials' \? 5 : 2/);
  assert.match(src, /\(compData as any\)\?\.competitorLimit/);
  assert.match(src, /\{ starter: 1, essentials: 3, growth: 5, authority: 10 \}/);
});

test("the Domain Trust card that was always a dash shows the sites linking in, or says no check is on file (defect 1)", () => {
  const src = read("src/arion/pages/seo/SeoCompetitors.tsx");
  assert.doesNotMatch(src, /label="Your Domain Trust"/);
  assert.match(src, /label="Sites linking to you"/);
  assert.match(src, /No link check on file yet/);
});

test("the Reports page has no dead button: the report, the schedule and the PDF are real (defect 14; SEO run 3 replaced the interim cards)", () => {
  // The interim page (five cards that opened other pages, run 1) is replaced by
  // the real Reports page; test/seo-reports-page.test.mjs renders and clicks it.
  const src = read("src/arion/pages/seo/SeoReports.tsx");
  assert.doesNotMatch(src, />Generate Report</);
  assert.doesNotMatch(src, /are coming/);
  assert.match(src, /arionApi\.makeSeoReport\(activeSiteId\)/);
  assert.match(src, /arionApi\.saveSeoReportSchedule\(/);
  assert.match(src, /arionApi\.downloadSeoReportPdf\(activeSiteId, reportId\)/);
});

test("the presence score is built from this site's numbers, not constants (defect 9)", () => {
  const src = code(read("src/arion/pages/analytics/IAInsightsReports.tsx"));
  assert.doesNotMatch(src, /intelligentanalyticsdm\.com/, "never Intelligent Analytics' own domain on a business's report");
  assert.doesNotMatch(src, /10869/);
  assert.doesNotMatch(src, /22\.08/);
  assert.doesNotMatch(src, /'10,869 impressions'/);
  assert.doesNotMatch(src, /const gbpScore = 35/);
  assert.match(src, /searchData\?\.summary\?\.impressions/);
});

test("the ARGUS detail no longer lists made-up Healthy integrations (defect 13)", () => {
  const src = read("src/analytics/argusDetail.ts");
  assert.doesNotMatch(src, /status: "Healthy"/);
  assert.doesNotMatch(src, /argus_integrations/);
});

test("Keywords shows Bing and Search Console beside the paid research, and Opportunities from Search Console", () => {
  const kw = read("src/arion/pages/seo/SeoKeywords.tsx");
  assert.match(kw, /<SeoKeywordResearchFree free=\{research\.free\}/);
  assert.match(kw, /research\?\.dataError/);
  assert.match(kw, /<SeoOpportunitiesPanel \/>/);
  const opp = code(read("src/arion/pages/seo/SeoOpportunities.tsx"));
  assert.match(opp, /arionApi\.getSeoOpportunities\(activeSiteId, days\)/);
  assert.doesNotMatch(opp, /SE Ranking is analyzing/);
  assert.match(read("src/arion/pages/seo/SeoKeywordResearchFree.tsx"), /including close variations/);
});

test("Site Audit shows what the website's plugin found", () => {
  const src = read("src/arion/pages/seo/SeoSiteAudit.tsx");
  assert.match(src, /Found by your website's plugin/);
  assert.match(src, /arionApi\.getSeoPluginAudit\(siteId\)/);
  assert.equal(src.split("<PluginAuditPanel siteId={activeSiteId} />").length - 1, 3, "shown while running, when unavailable, and on a finished audit");
});

test("words on the pages this run wrote", () => {
  for (const f of [
    "src/arion/pages/search/SearchBingCopilot.tsx", "src/arion/pages/seo/SeoOpportunities.tsx", "src/arion/pages/seo/SeoKeywordResearchFree.tsx",
    "src/arion/pages/seo/SeoReports.tsx",
  ]) {
    const t = code(read(f));
    for (const w of WORDS) assert.doesNotMatch(t, w, `${f} ${w}`);
    assert.doesNotMatch(t, /SE Ranking/, `${f} reads our data or the free sources, so it does not name SE Ranking`);
  }
});
