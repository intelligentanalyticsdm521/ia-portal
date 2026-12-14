import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { homeTabFrom, homeTabHref, HOME_TABS } from "../src/lib/homeTabs.ts";
import { homeTeamFlag } from "../src/config/featureFlags.ts";

test("home tab defaults to overview", () => {
  assert.equal(homeTabFrom(null), "overview");
  assert.equal(homeTabFrom(undefined), "overview");
});

test("unknown home tab defaults to overview", () => {
  assert.equal(homeTabFrom("not-a-tab"), "overview");
});

test("each home tab is accepted", () => {
  for (const tab of HOME_TABS) assert.equal(homeTabFrom(tab.id), tab.id);
});

test("home tab href includes the tab and extra query parameters", () => {
  assert.equal(homeTabHref("work", { chip: "needs" }), "/app/overview?home=work&chip=needs");
});

test("home team flag is off in production unless explicitly enabled", () => {
  assert.equal(homeTeamFlag({ PROD: true }), false);
  assert.equal(homeTeamFlag({ PROD: true, VITE_HOME_TEAM: "on" }), true);
});

test("home team flag is on in development and the node test runner", () => {
  assert.equal(homeTeamFlag({ DEV: true, PROD: false }), true);
  assert.equal(homeTeamFlag(undefined), true);
  assert.equal(homeTeamFlag(null), true);
});

test("going to Home again (rail Home, Overview tab) closes Your numbers and Alerts", () => {
  const src = readFileSync(new URL("../src/components/home/OverviewTab.tsx", import.meta.url), "utf8");
  assert.match(src, /const \{ key: visit \} = useLocation\(\);/);
  assert.match(src, /useEffect\(\(\) => \{ setShowNumbers\(false\); setShowAllAlerts\(false\); \}, \[visit\]\);/);
});

test("production builds turn the new Home on (Brandon 14 Dec: release it once it passed the design test)", () => {
  const env = readFileSync(new URL("../.env.production", import.meta.url), "utf8");
  assert.match(env, /^VITE_HOME_TEAM=on\r?$/m);
});
