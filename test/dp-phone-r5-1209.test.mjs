// Codex phone r4 (9 Dec 2026): menu opens on where you are, set-up jump, Posts cards, Calendar rows, Site speed summary card, Traffic alternatives.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { menuOpensOn } from "../src/lib/menuOpensOn.ts";
import { ANALYTICS_WITHOUT_GOOGLE } from "../src/arion/analytics/AnalyticsNotConnected.tsx";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const hasMenu = (k) => k !== "overview" && k !== "stella";

test("1 phone Menu: on a product page it opens on that product; on Home it opens on the last product used", () => {
  assert.equal(menuOpensOn("arion", "oliver", hasMenu), "arion");
  assert.equal(menuOpensOn("overview", "arion", hasMenu), "arion");
  assert.equal(menuOpensOn("overview", "stella", hasMenu), "overview");
  assert.equal(menuOpensOn("overview", null, hasMenu), "overview");
});

test("1 phone Menu: the Menu button uses it before opening the sheet", () => {
  const s = src("src/components/AppShell.tsx");
  assert.match(s, /menuOpensOn<ProductKey>\(cur, lastProduct, \(k\) => !!SUB_NAV_CONFIGS\[k\]\)/);
});

test("2 Dashboard on a phone: a Set-up items (N) jump goes to the checklist", () => {
  const o = src("src/pages/arion/ArionOverviewPage.tsx");
  assert.match(o, /data-setup-jump/);
  assert.match(o, /Set-up items \(\{setupCount\}\)/);
  assert.match(o, /onSetupCount=\{setSetupCount\}/);
  assert.match(src("src/components/insights/EngagementAlertCallout.tsx"), /id="setup-checklist"/);
});

test("3 Posts on a phone: compact cards (title, status, date), the table stays on wider screens", () => {
  const s = src("src/arion/sites/PostsHub.tsx");
  assert.match(s, /phoneList \?\s*\(\s*<ul data-testid="posts-cards"/);
  assert.match(s, /data-testid="posts-table"/);
});

test("4 Social Hub Calendar list on a phone: one compact row per post, a tap opens the post", () => {
  const s = src("src/pages/myBrand/SocialCalendarPage.tsx");
  assert.match(s, /data-social-list-rows/);
  assert.match(s, /data-social-list-row[\s\S]{0,40}className="flex min-h-\[48px\]/);
  assert.doesNotMatch(s, /POST_PHONE_COLUMNS/);
});

test("5 Site speed on a phone: a summary card (score and the three vitals as chips), the rest behind More detail", () => {
  const s = src("src/arion/pages/website/PerformanceCache.tsx");
  assert.match(s, /data-testid="speed-summary-card"/);
  assert.match(s, /data-testid=\{`speed-chip-\$\{m\.key\}`\}/);
  assert.match(s, /<MoreDetailWrap phone=\{phone\}>[\s\S]*<RealVisitorVitals siteId=\{activeSiteId\} \/>[\s\S]*<\/MoreDetailWrap>/);
  assert.match(s, /data-testid="speed-all-detail"/);
});

test("6 Traffic not connected: says what can be opened without Google", () => {
  assert.deepEqual(ANALYTICS_WITHOUT_GOOGLE.map((r) => r.key), ["speed", "hosting", "search"]);
  assert.ok(ANALYTICS_WITHOUT_GOOGLE.every((r) => r.href.startsWith("/app/")));
  assert.match(src("src/arion/analytics/AnalyticsNotConnected.tsx"), /data-testid="analytics-without-google"/);
});
