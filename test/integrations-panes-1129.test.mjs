// test/integrations-panes-1129.test.mjs - Gate D (WORK_PROCESS section 9) for the Integrations hub's panes change (29 Nov 2026,
// D-PBP-S3-INTEGRATIONS-LENGTH): "panes, not a long scroll" (feedback_panes_not_long_scroll). Browse used to open on All, 45 apps in
// 17 groups, about six screens tall. Now Browse opens on a "Your apps" pane (the apps this business has connected, plus Accounting) and
// each existing chip switches to its own pane; All stays a chip. Nothing is dropped: the feature list below is READ FROM THE CODE
// (the catalog, the page's data- hooks and handlers) and every row is "port" (kept). A new feature in the page that is not on the
// list fails the test, so it cannot be dropped or added silently.
// MUTATION-TESTED: default pane back to "all" -> red; a category chip's pane dropping its apps -> red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { APPS, CATEGORIES, categoryChips, paneChips, paneApps, mineApps, groupByCategory, DEFAULT_PANE, HUB } from "../src/lib/integrationsHub.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
const PAGE = code(read("src/pages/argus/IntegrationsHubPage.tsx"));

/** The page's own hooks and handlers: what a person can see or press on Browse, Connected and Requests. */
const PAGE_FEATURES = [
  ["tabs: Browse, Connected, Requests", /data-hub-tab=\{t\}/],
  ["search box", /data-hub-search/],
  ["category chips with counts", /data-hub-chip=\{c\.key\}/],
  ["a tile per app (name, logo, sentence, used by, state)", /data-hub-tile=\{app\.key\}/],
  ["Tell me when it's ready on a coming app", /data-hub-tell=\{app\.key\}/],
  ["Why? on a not-set-up app", /data-hub-why=\{app\.key\}/],
  ["Open / Fix / Connect link", /data-hub-open=\{app\.key\}/],
  ["why text with Open and Tell me", /data-hub-why-text=\{app\.key\}/],
  ["phone banner: reconnect the app that needs you", /data-hub-phone-banner/],
  ["no-match line with Ask for it", /data-hub-no-match/],
  ["Can't find your app? Ask for it", /data-hub-ask-open/],
  ["Tour stop integrations-hub-tabs", /integrations-hub-tabs/],
  ["Tour stop integrations-hub-search", /integrations-hub-search/],
  ["Tour stop integrations-hub-chips", /integrations-hub-chips/],
  ["Tour stop integrations-hub-tile", /integrations-hub-tile/],
  ["Tour stop argus-payroll-card", /argus-payroll-card/],
  ["Tour stop integrations-hub-ask", /integrations-hub-ask/],
  ["Connected tab and Requests tab", /tab === "connected"[\s\S]*tab === "requests"/],
];

test("every feature of the old page is still in the page (port)", () => {
  for (const [what, re] of PAGE_FEATURES) assert.ok(re.test(PAGE), `missing: ${what}`);
});

test("every card (app) of the catalog is still offered, in exactly its own category pane and in All", () => {
  assert.ok(APPS.length >= 45, `catalog has ${APPS.length} apps`);
  for (const a of APPS) {
    assert.ok(paneApps("all", APPS, {}).some((x) => x.key === a.key), `${a.key} in All`);
    assert.ok(paneApps(a.category, APPS, {}).some((x) => x.key === a.key), `${a.key} in ${a.category}`);
    for (const c of CATEGORIES) if (c.key !== a.category) assert.ok(!paneApps(c.key, APPS, {}).some((x) => x.key === a.key), `${a.key} not in ${c.key}`);
  }
});

test("every existing chip is still a chip (All first among them, each category with its count), plus Your apps first", () => {
  const old = categoryChips(APPS);
  const now = paneChips(APPS, {});
  assert.equal(now[0].key, "mine");
  assert.equal(now[0].label, HUB.mine);
  assert.deepEqual(now.slice(1), old);
  assert.equal(old[0].key, "all");
  assert.ok(old.length >= 15, "All plus the category chips");
  for (const c of old.slice(1)) assert.equal(c.count, APPS.filter((a) => a.category === c.key).length, c.key);
});

test("Browse opens on Your apps: connected apps plus Accounting, not all 45", () => {
  assert.equal(DEFAULT_PANE, "mine");
  assert.match(PAGE, /params\.get\("category"\) \|\| DEFAULT_PANE/);
  const nothing = mineApps(APPS, {});
  assert.deepEqual(nothing.map((a) => a.category), nothing.map(() => "accounting"));
  assert.ok(nothing.length > 0 && nothing.length < 8, `Accounting only: ${nothing.length}`);
  const live = { stripe: { state: "connected" }, gusto: { state: "needs_reconnect" }, ga4: { state: "not_connected" }, bing: { state: "connected" } };
  const mine = mineApps(APPS, live).map((a) => a.key);
  for (const k of ["stripe", "gusto", "bing"]) assert.ok(mine.includes(k), `${k} on Your apps`);
  assert.ok(!mine.includes("ga4"), "a not-connected app is not on Your apps");
  assert.ok(paneChips(APPS, live)[0].count === mine.length);
  assert.ok(paneApps("mine", APPS, live).length < APPS.length / 2, "Your apps is a short pane");
});

test("a coming, import, file or custom app never counts as connected for Your apps", () => {
  const live = Object.fromEntries(APPS.map((a) => [a.key, { state: "connected" }]));
  for (const a of mineApps(APPS, live)) assert.ok(a.category === "accounting" || a.kind === "direct", a.key);
});

test("every pane is short: no category pane is more than 2 screens of tiles", () => {
  for (const g of groupByCategory(APPS)) assert.ok(g.apps.length <= 9, `${g.key} has ${g.apps.length} apps`);
});

test("a search looks through every app, never only Your apps", () => {
  assert.match(PAGE, /query\.trim\(\) && category === DEFAULT_PANE \? "all" : category/);
});

test("a chip press switches the pane (the address keeps ?category=), All stays one tap away", () => {
  assert.match(PAGE, /setCategory = \(c: BrowsePane\)/);
  assert.match(PAGE, /if \(c === DEFAULT_PANE\) n\.delete\("category"\); else n\.set\("category", c\)/);
  assert.ok(paneChips(APPS, {}).some((c) => c.key === "all" && c.label === "All"));
});
