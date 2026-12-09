// Codex 8 Dec 2026, Digital Presence + the rest goals: read the source and assert the key lines; the filter is pure.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { filterFlowHistory, NO_HISTORY_FILTER } from "../src/lib/flowHistoryFilter.ts";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("Hosting overview says how many websites are hosted and whether SEO tools are on", () => {
  const s = src("src/arion/pages/hosting/HostingOverview.tsx");
  assert.match(s, /hosting-site-count/);
  assert.match(s, /website\{sites\.length === 1 \? '' : 's'\} hosted/);
  assert.match(s, /SEO tools \(the paid add-on\) are off/);
});

test("Digital Presence dashboard Overview says the hosted count, the SEO add-on and why a dash shows", () => {
  const s = src("src/pages/arion/ArionOverviewPage.tsx");
  assert.match(s, /data-arion-dash-hosted-seo/);
  assert.match(s, /SEO tools add-on:/);
  assert.match(s, /A dash means no numbers yet/);
});

test("SEO Overview makes no SEO calls without the add-on (no 403 console errors)", () => {
  const s = src("src/arion/pages/seo/SeoOverview.tsx");
  assert.match(s, /const seoAddonOn = selectedSite\?\.seoAddonTier != null/);
  for (const fn of ["getSeoOverview", "getSeoAudit", "getSeoCompetitors", "getSeoMarketMonitor"]) assert.ok(s.includes(`seoAddonOn ? arionApi.${fn}`));
});

test("phone menu sheet closes on any page link; Search closes when the page changes", () => {
  assert.match(src("src/components/AppShell.tsx"), /closest\?\.\("a\[href\]"\)/);
  const g = src("src/components/GlobalSearch.tsx");
  assert.match(g, /useLocation/);
  assert.match(g, /\[location\.pathname\]/);
});

test("a phone is told before the draft that hand editing needs a tablet or computer", () => {
  const s = src("src/arion/sites/PostsHub.tsx");
  assert.match(s, /PHONE_POST_WORDS = "On a phone: write the title and text and save a draft\. Finish the layout on a tablet or computer, or ask IDA\."/);
  assert.match(s, /post-phone-note/);
  assert.match(s, /phone \? PHONE_POST_WORDS : null/);
});

test("Consulting Coming up says what comes next; Plan card says the extra staff price; Automations has See Insights", () => {
  assert.match(src("src/pages/consulting/v2/ClientHomePage.tsx"), /None of your open requests has a date yet/);
  assert.match(src("src/pages/settings/TenantSettings.tsx"), /Extra HESTIA staff users are \$\{EXTRA_STAFF_MONTHLY\} a month each/);
  for (const f of ["ArgusWorkflowsPage", "ArgusAutomationsPage"]) assert.match(src(`src/pages/argus/${f}.tsx`), /data-automations-insights-link[^>]*>See Insights/);
});

test("Workflows History can be narrowed by words, status and day", () => {
  const mk = (id, name, status, at) => ({ flow_run_id: id, person_key: "", person_name: null, status, current_node_id: null, entered_at: at, ended_at: at, end_reason: null, steps: [], flow: { flow_id: id, name, tags: [] } });
  const rows = [mk("1", "Welcome email", "failed", "2026-11-06T15:00:00"), mk("2", "Welcome email", "done", "2026-11-07T15:00:00"), mk("3", "Invoice nudge", "failed", "2026-12-01T15:00:00")];
  assert.equal(filterFlowHistory(rows, NO_HISTORY_FILTER).length, 3);
  assert.deepEqual(filterFlowHistory(rows, { ...NO_HISTORY_FILTER, status: "failed" }).map((r) => r.flow_run_id), ["1", "3"]);
  assert.deepEqual(filterFlowHistory(rows, { ...NO_HISTORY_FILTER, from: "2026-11-06", to: "2026-11-06" }).map((r) => r.flow_run_id), ["1"]);
  assert.deepEqual(filterFlowHistory(rows, { ...NO_HISTORY_FILTER, text: "invoice" }).map((r) => r.flow_run_id), ["3"]);
  assert.match(src("src/components/flows/FlowsActivity.tsx"), /data-flows-history-filter/);
});

test("round 3: traffic words, Search Performance note, History points to What IDA did, phone note on the list, Home page size link", () => {
  assert.match(src("src/arion/analytics/AnalyticsNotConnected.tsx"), /Visits and users come from Google Analytics\. Search clicks and your average position in Google come from Search Console/);
  assert.match(src("src/arion/pages/search/SearchPerformance.tsx"), /No Google search numbers yet\./);
  assert.match(src("src/components/flows/FlowsActivity.tsx"), /Settings → IDA → What IDA did/);
  assert.match(src("src/arion/sites/PostsHub.tsx"), /posts-phone-note/);
  assert.match(src("src/arion/pages/website/HomePageSize.tsx"), /home-page-size-build/);
  assert.match(src("src/arion/pages/seo/SeoOverview.tsx"), /seo-setup-dashboard-link/);
});

test("round 4: set-up count and scope on the alerts; home page size says why", () => {
  const c = src("src/components/insights/EngagementAlertCallout.tsx");
  assert.match(c, /to set up/);
  assert.match(c, /about your first website/);
  assert.match(src("src/arion/pages/website/HomePageSize.tsx"), /the last speed test did not record a size/);
});
