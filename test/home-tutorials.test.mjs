// Gate B for the new Home (build step 4 of the approved Home redesign, 12 Dec 2026): each of the five tabs has its
// Tour and Self Guided stop (journeys/content/homeTeamSteps.ts) and the How To (help/howto/home-team.ts); every stop
// points at a control the built screens really draw; and a topic behind a switch that is off never answers.
// Run: node --import ./scripts/test-ts-loader.mjs --test test/home-tutorials.test.mjs
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
const { HOME_TEAM_STEPS, HOME_TEAM_STEP_IDS } = await import("../src/journeys/content/homeTeamSteps.ts");
const { ACCOUNT_STEPS } = await import("../src/journeys/content/accountPages.ts");
const { HELP_TOPICS, topicById } = await import("../src/help/topics.ts");
const { liveTopicsOnly } = await import("../src/lib/helpAnswer.ts");
const { HOME_TABS } = await import("../src/lib/homeTabs.ts");

const SCREENS = [
  "src/components/home/HomeTeam.tsx",
  "src/components/home/OverviewTab.tsx",
  "src/components/home/OverviewBriefing.tsx",
  "src/components/home/WorkTab.tsx",
  "src/components/home/PlanTab.tsx",
  "src/components/home/FilesTab.tsx",
  "src/components/ida/IdaNeedsYou.tsx",
  // Home > Calendar draws CommandCalendar withOutlook: the Outlook line and the Show chips (step 6).
  "src/pages/command/CommandCalendar.tsx",
].map(read).join("\n");

/** `[data-x="y"]` or `[data-x]` -> is that attribute (and value) written in the built screens? */
function drawn(selector) {
  const m = /^\[([\w-]+)(?:="([^"]+)")?\]$/.exec(selector);
  if (!m) return false;
  const [, attr, value] = m;
  if (!new RegExp(`\\b${attr}\\b`).test(SCREENS)) return false;
  if (!value) return true;
  // A literal value, or the tab/chip ids the screens draw from a list (data-home-tab={item.id}).
  return SCREENS.includes(`${attr}="${value}"`) || (attr === "data-home-tab" && HOME_TABS.some((t) => t.id === value)) || (attr === "data-home-work-chip" && ["needs", "scheduled", "done"].includes(value)) || (attr === "data-home-calendar-chip" && ["products", "outlook", "google"].includes(value))
    // Overview's briefing cards are one <Card id="..."> that writes data-home-briefing={id}.
    || (attr === "data-home-briefing" && /data-home-briefing=\{id\}/.test(SCREENS) && new RegExp(`<Card\\s+id="${value}"`).test(SCREENS));
}

describe("the new Home's Tour and Self Guided", () => {
  test("one stop per tab, in the tabs' order, each with a Self Guided walk", () => {
    assert.deepEqual(HOME_TEAM_STEPS.map((s) => s.id), HOME_TABS.map((t) => `settings.home_${t.id}`));
    for (const s of HOME_TEAM_STEPS) assert.ok(s.doIt && s.doIt.length > 0, `${s.id} has no Self Guided walk`);
  });
  test("the stops are in the journey while HOME_TEAM is on (it is on in the test runner)", () => {
    const ids = new Set(ACCOUNT_STEPS.map((s) => s.id));
    for (const id of Object.values(HOME_TEAM_STEP_IDS)) assert.ok(ids.has(id), id);
    assert.match(ACCOUNT_STEPS.find((s) => s.id === "settings.portal_overview").explain.body, /Five tabs/);
  });
  test("every stop points at a control the built screens draw", () => {
    const bad = [];
    for (const s of HOME_TEAM_STEPS) {
      for (const sel of [s.explain.targetSelector, ...(s.onPage || []).map((o) => o.targetSelector), ...(s.doIt || []).map((d) => d.targetSelector)]) {
        if (sel && !drawn(sel)) bad.push(`${s.id}: ${sel}`);
      }
    }
    assert.deepEqual(bad, []);
  });
  test("every stop opens on Home with its tab word", () => {
    for (const s of HOME_TEAM_STEPS) assert.match(s.route, /^\/app\/overview\?home=(overview|work|plan|calendar|files)/, s.id);
  });
  test("the Self Guided never presses an answer, a switch or an upload (the owner's own steps)", () => {
    const words = HOME_TEAM_STEPS.flatMap((s) => (s.doIt || []).filter((d) => d.advance === "click").map((d) => d.targetSelector));
    // The calendar's Show chips only hide or show events on screen: a view, not an answer or a switch.
    for (const sel of words) assert.match(sel, /data-home-(tab|work-chip|numbers-open|numbers-back|calendar-chip)/, sel);
  });
});

describe("the new Home's How To", () => {
  test("registered right after Find your way around, while HOME_TEAM is on", () => {
    const ids = HELP_TOPICS.map((t) => t.id);
    assert.equal(ids[ids.indexOf("find-your-way-around") + 1], "home-team");
  });
  test("its Tour and Self Guided are the Home stops", () => {
    const t = topicById("home-team");
    assert.deepEqual(t.selfGuided, Object.values(HOME_TEAM_STEP_IDS));
    assert.deepEqual(t.tour, ["settings.portal_overview", ...Object.values(HOME_TEAM_STEP_IDS)]);
    for (const tab of ["Overview", "Work", "Plan", "Calendar", "Files"]) assert.ok(t.sections.some((s) => s.heading === tab), tab);
  });
  test("it is registered only behind HOME_TEAM", () => {
    assert.match(read("src/help/topics.ts"), /\.\.\.\(HOME_TEAM \? \[homeTeam\] : \[\]\)/);
    assert.match(read("src/journeys/content/accountPages.ts"), /\.\.\.\(HOME_TEAM \? HOME_TEAM_STEPS : \[\]\)/);
  });
});

describe("a topic behind a switch that is off never answers", () => {
  test("liveTopicsOnly drops topic entries the build does not register and keeps everything else", () => {
    const index = { entries: [
      { id: "topic:home-team", kind: "topic", topic: "home-team" },
      { id: "topic:ask-ida", kind: "topic", topic: "ask-ida" },
      { id: "portal_overview", kind: "page", topic: null },
    ] };
    const out = liveTopicsOnly(index, new Set(["ask-ida"]));
    assert.deepEqual(out.entries.map((e) => e.id), ["topic:ask-ida", "portal_overview"]);
  });
  test("Ask IDA's help answers read the filtered index", () => {
    assert.match(read("src/hooks/useFreeAnswers.ts"), /liveTopicsOnly\(HELP_INDEX_JSON/);
  });
});
