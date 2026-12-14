// test/home-team-parity.test.mjs - Gate D for the new Home (WORK_PROCESS section 9; build plan
// reviews/ida-team-1213/v4/codex_buildplan.md section 2, the parity table rows 1 to 10, every row "port as is"): the
// tabbed Home (components/home/*, behind HOME_TEAM) keeps every feature of today's Home (pages/OverviewPage.tsx
// LegacyHome). Each row is pinned in BOTH homes by the component, its props and its condition as the code draws them;
// the GUARD fails while any row is missing, which blocks the switch (HOME_TEAM on in production) and the retire of
// LegacyHome. LegacyHome stays in the code until Brandon has walked both homes and passed the new one.
//
// MUTATIONS (12 Dec 2026, each made once by hand, the GUARD red, restored):
//   M1 <PayrollNeedsYou /> taken out of OverviewTab.tsx           -> GUARD row 7 RED
//   M2 the phone "contents md:hidden" Dashboard taken out          -> row 8 phone test RED (GUARD still green: md+ keeps it)
//   M3 CalendarTab rendering a placeholder instead of CommandCalendar -> GUARD row 9 RED
// Run: node --import ./scripts/test-ts-loader.mjs --test test/home-team-parity.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import { homeTeamFlag } from "../src/config/featureFlags.ts";
import { HOME_TABS } from "../src/lib/homeTabs.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");

const OLD = (() => {
  const src = read("src/pages/OverviewPage.tsx");
  const at = src.indexOf("function LegacyHome(");
  assert.ok(at >= 0, "LegacyHome is in pages/OverviewPage.tsx");
  return src.slice(at);
})();
const HOME = read("src/components/home/HomeTeam.tsx");
const OVERVIEW = read("src/components/home/OverviewTab.tsx");
const CALENDAR = read("src/components/home/CalendarTab.tsx");
const NEW = [HOME, OVERVIEW, CALENDAR].join("\n");

/** Each row: what today's Home draws (in OLD) and where the new Home draws the same (in NEW, or the named file). */
const ROWS = [
  [1, "Header card: Home, greeting, long date", [
    "<h1 className=\"text-2xl font-semibold\">Home</h1>",
    "{greetingFor(new Date().getHours())}. Here's what's happening at{\" \"}",
    "active?.tenant?.tenantFullName || active?.tenant?.tenantName || \"your business\"",
    "toLocaleDateString(undefined, { weekday: \"long\", month: \"long\", day: \"numeric\", year: \"numeric\" })",
    "<section className=\"iadm-card order-[-2] md:order-none\">",
  ], HOME],
  [2, "HomeAtAGlance: product score chips, why tooltips, pulse", ["<HomeAtAGlance />"], OVERVIEW],
  [3, "EngagementAlertCallout (arion, homeLink), first on a phone", [
    "<div className=\"order-[-1] md:order-none\"><EngagementAlertCallout platform=\"arion\" variant=\"homeLink\" /></div>",
  ], OVERVIEW],
  [4, "ArgusDailySummary only when IDA does it is on", [
    "const argusDoOn = useArgusDoEnabled(useEffectiveTenantId()) === true;",
    "{argusDoOn && <ArgusDailySummary api={argusDoApi} />}",
  ], OVERVIEW],
  [5, "WaitingOnReplyNeedsYou", ["<WaitingOnReplyNeedsYou />"], OVERVIEW],
  [6, "TimeOffNeedsYou", ["<TimeOffNeedsYou />"], OVERVIEW],
  [7, "PayrollNeedsYou", ["<PayrollNeedsYou />"], OVERVIEW],
  [8, "CommandDashboard: quick actions, focus, invoicing links, phone money links, measures", ["<CommandDashboard />"], OVERVIEW],
  [9, "CommandCalendar: brand activity, unified grid, filters, day detail", ["<CommandCalendar"], CALENDAR],
  [10, "CommandAlerts: engagement severity groups and other alerts", ["<CommandAlerts />"], OVERVIEW],
];

test("the table is rows 1 to 10 of the build plan's parity table", () => {
  assert.deepEqual(ROWS.map((r) => r[0]), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});

test("GUARD every feature of today's Home is on the new Home (Gate D: blocks the switch and the retire while a row is missing)", () => {
  const missing = [];
  for (const [n, what, pins, where] of ROWS) {
    for (const pin of pins) {
      if (!OLD.includes(pin)) missing.push(`row ${n} (${what}): today's Home no longer draws ${pin} - update the row first`);
      if (!where.includes(pin)) missing.push(`row ${n} (${what}): the new Home does not draw ${pin}`);
    }
  }
  assert.deepEqual(missing, []);
});

test("row 4: the daily summary reads the same switch from the same hooks in both homes", () => {
  for (const src of [OLD, OVERVIEW]) {
    assert.match(src, /const argusDoApi = useArgusDoApi\(\);/);
    assert.match(src, /useArgusDoEnabled\(useEffectiveTenantId\(\)\) === true/);
  }
});

test("row 8: a phone keeps the Dashboard inline (the four OLIVER measures under the greeting); md+ opens it with See your numbers", () => {
  // Today: the Dashboard tab's body sits in a "contents md:block" wrapper inside a phone column.
  assert.match(OLD, /<div className="contents md:block">\s*\{tab === "dashboard" && <CommandDashboard \/>\}/);
  assert.match(OLD, /insights-shell flex flex-col gap-4/);
  // New: the phone keeps it inline under the same column, and the tab body passes the column through on a phone.
  assert.match(OVERVIEW, /<div className="contents md:hidden">\s*<CommandDashboard \/>\s*<\/div>/);
  assert.match(OVERVIEW, /data-home-numbers-open/);
  assert.match(HOME, /insights-shell flex flex-col gap-4/);
  assert.match(HOME, /<div className="contents md:flex md:flex-col md:gap-4">/);
});

test("row 9: the month calendar is a tab of its own (the old Home's Calendar tab), drawn by the same component", () => {
  assert.ok(HOME_TABS.some((t) => t.id === "calendar"), "Home has a Calendar tab");
  assert.match(HOME, /\{tab === "calendar" && <CalendarTab \/>\}/);
  assert.match(CALENDAR, /import \{ CommandCalendar \} from "..\/..\/pages\/command\/CommandCalendar";/);
  // Step 6: the new Home adds the owner's Outlook (withOutlook); the old Home's Calendar tab is the plain calendar.
  assert.match(CALENDAR, /<CommandCalendar withOutlook \/>/);
  assert.match(OLD, /\{tab === "calendar" && <CommandCalendar \/>\}/);
});

test("row 10: every alert is one click from Overview (the old Home's Alerts tab)", () => {
  assert.match(OVERVIEW, /setShowAllAlerts\(true\)/);
  assert.match(OVERVIEW, /if \(showAllAlerts\)[\s\S]*?<CommandAlerts \/>/);
});

test("the old Home is not retired without Brandon's Pass: LegacyHome stays and is what the flag switches to", () => {
  assert.match(read("src/pages/OverviewPage.tsx"), /return HOME_TEAM \? <HomeTeam \/> : <LegacyHome \/>;/);
});

// 14 Dec 2026: Brandon released the new Home ("if it has passed the design test you can release it"; Codex r23 all 5,
// live UAT r9 SHIP-TO-OWNER), so production switches it on in .env.production. The parity rows above still block a
// dropped feature, and the switch itself still defaults off for a production build that names no value.
test("production switches the new Home on by Brandon's release decision (14 Dec); the default stays off", () => {
  assert.equal(homeTeamFlag({ PROD: true }), false, "a production build with no value has the old Home");
  assert.equal(homeTeamFlag({ PROD: false }), true, "dev and the test runner have the new Home");
  const prod = read(".env.production");
  assert.match(prod, /^\s*VITE_HOME_TEAM\s*=\s*on\s*$/im, ".env.production switches the new Home on");
});
