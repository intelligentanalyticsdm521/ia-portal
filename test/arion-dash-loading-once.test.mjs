// test/arion-dash-loading-once.test.mjs - D-DP-DASH-LOADING-FLICKER (merge pass, 29 Nov 2026).
// Digital Presence > Dashboard went Loading -> tabs -> Loading -> tabs on every open (seen in the pane:
// 840 ms Loading, 867 ms tabs and Insights strip, 871 ms Loading again, 3978 ms tabs). The tabs drew for one
// render between the site list answering and the overview read starting. A Tour stop lit in that window lost
// its target and the page dropped to the top; one Next press did nothing (DP Tour stop 5, Tour click pass).
// Fix: lib/arionDashboard.ts arionDashWaiting - wait once, until the site list and the overview read for the
// site on screen have answered; a re-read of the site list never blanks the page.
// MUTATION-CHECKED: arionDashWaiting returning only !sitesAnswered -> test 2 red; the page put back on
// `loading={(loadingSites && sites.length === 0) || loading}` -> test 3 red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { arionDashWaiting } from "../src/lib/arionDashboard.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const SITE = "AD674D70-ED45-4D2B-B99D-EEF4B92B5FEE";

test("1. it waits until the site list has answered, and not after a business with no site", () => {
  assert.equal(arionDashWaiting({ sitesAnswered: false, siteId: null, answeredFor: null }), true);
  assert.equal(arionDashWaiting({ sitesAnswered: true, siteId: null, answeredFor: null }), false, "no site: the empty page shows");
});

test("2. the open-the-page sequence blanks once: never tabs then Loading again", () => {
  // The renders seen in the pane, in order: list asked, list answered (overview read not started yet),
  // overview read running, overview answered, then the list re-read on an address change (tab press).
  const renders = [
    { sitesAnswered: false, siteId: null, answeredFor: null },
    { sitesAnswered: true, siteId: SITE, answeredFor: null },
    { sitesAnswered: true, siteId: SITE, answeredFor: null },
    { sitesAnswered: true, siteId: SITE, answeredFor: SITE },
    { sitesAnswered: true, siteId: SITE, answeredFor: SITE },
  ];
  const shown = renders.map(arionDashWaiting);
  assert.deepEqual(shown, [true, true, true, false, false]);
  const firstTabs = shown.indexOf(false);
  assert.ok(shown.slice(firstTabs).every((w) => w === false), "once the tabs show they stay");
  // The id comes back from SQL Server in capitals and may sit in the address in small letters.
  assert.equal(arionDashWaiting({ sitesAnswered: true, siteId: SITE, answeredFor: SITE.toLowerCase() }), false);
  // Picking another site waits for that site's read (its numbers are not the old site's).
  assert.equal(arionDashWaiting({ sitesAnswered: true, siteId: "B0000000-0000-0000-0000-000000000001", answeredFor: SITE }), true);
});

test("3. the Dashboard uses the rule, and the read answers on success, failure and nothing-to-read", () => {
  const page = read("src/pages/arion/ArionOverviewPage.tsx");
  assert.match(page, /loading=\{arionDashWaiting\(\{ sitesAnswered, siteId: selectedSiteId, answeredFor \}\)\}/);
  assert.doesNotMatch(page, /loading=\{\(loadingSites/);
  assert.match(page, /setData\(null\);\s*setAnsweredFor\(selectedSiteId\);\s*return;/, "nothing to read still answers");
  assert.match(page, /\} finally \{\s*setAnsweredFor\(selectedSiteId\);\s*\}/, "success and failure both answer");
  const ctx = read("src/arion/useArionContext.ts");
  assert.match(ctx, /\} finally \{\s*if \(mine === readNo\.current\) \{ setLoading\(false\); setSitesAnswered\(true\); \}/);
  assert.match(ctx, /setSites\(\[\]\);\s*setSitesAnswered\(true\);/, "no business: answered");
  assert.match(ctx, /not configured\.'\);\s*setSitesAnswered\(true\);/, "no ARION address: answered (the error shows)");
  assert.match(read("src/pages/arion/useArionSites.ts"), /sitesAnswered, error, refresh \};/);
});

// D-TOUR-DP-STOP5-OTHER-TAB (same pass): left on Connections, stop 5 "Your scores, one click away" dimmed the
// screen for 4 s and then said the Insights strip was not on the screen. A stop inside a pane opens its tab.
// MUTATION-CHECKED: arionDashTabForTarget returning null -> test 4 red; the listener's openTab removed -> test 5 red.
import { arionDashTabForTarget } from "../src/lib/arionDashboard.ts";
import { ARION_PAGES } from "../src/journeys/content/arionPages.ts";

test("4. the Insights strip lives on Overview; stops outside the panes open nothing", () => {
  assert.equal(arionDashTabForTarget('[data-tour="arion-insights-glance"]'), "overview");
  for (const s of ['[data-tour="site-domain"]', '[data-tour="arion-dashboard-tabs"]', '[data-subnav-header="website"]', null, undefined]) {
    assert.equal(arionDashTabForTarget(s), null, String(s));
  }
  // Every Dashboard stop that lights the strip is covered (Tour and Self Guided).
  const stops = [...ARION_PAGES.arion_dashboard.onPage, ...(ARION_PAGES.arion_dashboard.doIt || [])];
  const strip = stops.filter((s) => /arion-insights-glance/.test(s.targetSelector || ""));
  assert.ok(strip.length >= 2);
  assert.ok(strip.every((s) => arionDashTabForTarget(s.targetSelector) === "overview"));
});

test("5. the Dashboard listens for the stop and opens the tab before the ring is drawn", () => {
  const page = read("src/pages/arion/ArionOverviewPage.tsx");
  assert.match(page, /const want = arionDashTabForTarget\(\(e as CustomEvent<TourTargetDetail>\)\.detail\?\.selector\);/);
  assert.match(page, /openTabRef\.current\(want\);\s*e\.preventDefault\(\);/, "tells the tour something opened");
  assert.match(page, /window\.addEventListener\(TOUR_TARGET_EVENT, onTarget\);/);
  assert.match(page, /const now = arionDashTabForTarget\(currentTourTarget\(\)\);\s*if \(now && now !== tabRef\.current\) openTabRef\.current\(now\);/, "a stop already showing when the page opens");
});
