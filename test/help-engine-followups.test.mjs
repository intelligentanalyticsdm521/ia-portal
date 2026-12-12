// test/help-engine-followups.test.mjs - two things found on the Wave 4 click pass (28 Nov 2026) and fixed after it.
//
//   1. Help > Custom Software on HESTIA Standard: Self Guided was (rightly) off for Fundraising, but the reason
//      read "This part has no hands-on steps yet. The Tour shows it." The reason is the plan, so Help says the
//      Tour's lock words of the part: "This part is not in your plan: it comes with HESTIA Pro."
//   2. On a phone a Tour's menu-row stop can never find its row (the rail and the menus are behind Menu). It
//      dimmed the screen for 4 s on every page's first stop before showing its card. It now shows the card
//      almost at once with the engine's own "isn't visible" line. What a phone Tour should light instead is a
//      design item (no phone pattern exists in either runner).
//
// MUTATION-TESTED 28 Nov 2026: stepForBusiness not setting lockedNeeds -> test 1 red; the panel back to NO_SELF
// -> test 2 red; targetSearchMs always TARGET_SEARCH_MS -> test 3 red; GuidedTour back to `elapsed < 4000`
// -> test 4 red. Restored, green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ALL_JOURNEYS } from "../src/journeys/index.ts";
import { journeysForBusiness, selfLockedReason } from "../src/journeys/businessRules.ts";
import { buildHelpTree } from "../src/help/helpTree.ts";
import { NO_SELF, noSelfReason } from "../src/components/HelpMenuPanel.tsx";
import { isMenuRowSelector, targetSearchMs, PHONE_MENU_ROW_SEARCH_MS, TARGET_SEARCH_MS } from "../src/lib/tourTarget.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("1. a section the plan locks says why Self Guided is off: the plan, not 'no hands-on steps yet'", () => {
  const std = buildHelpTree(journeysForBusiness(ALL_JOURNEYS, { features: null, hestiaPlan: "standard" }));
  const forge = std.find((g) => g.key === "forge");
  const fundraising = forge.sections.find((s) => s.label === "Fundraising");
  assert.equal(fundraising.selfStepId, null);
  assert.equal(fundraising.selfLocked, "This part is not in your plan: it comes with HESTIA Pro.");
  assert.equal(noSelfReason(fundraising), selfLockedReason("HESTIA Pro"));
  // A section the plan has keeps its Self Guided; one with no practice at all keeps the old reason.
  const programs = forge.sections.find((s) => s.label === "Programs");
  assert.ok(programs.selfStepId);
  assert.equal(programs.selfLocked, undefined);
  const all = buildHelpTree();
  for (const g of all) for (const s of g.sections) {
    assert.equal(s.selfLocked, undefined, `${g.label} > ${s.label}: nothing is locked when nothing is known`);
    if (!s.selfStepId) assert.equal(noSelfReason(s), NO_SELF);
  }
});

test("2. the Help panel shows that reason on the row and on the full walkthrough's card", () => {
  const panel = read("src/components/HelpMenuPanel.tsx");
  assert.match(panel, /title=\{s\.selfStepId \? undefined : noSelfReason\(s\)\}/);
  assert.match(panel, /`Self Guided: \$\{s\.label\}\. \$\{noSelfReason\(s\)\}`/);
  assert.match(panel, /subtitle=\{g\.selfStepId \? g\.journey\.oneLiner : noSelfReason\(g\)\}/);
});

test("3. on a phone a menu-row stop does not wait four seconds for a menu that is behind Menu", () => {
  assert.equal(isMenuRowSelector("a[href='/app/services/oliver_workers']"), true);
  assert.equal(isMenuRowSelector('[data-tour="sub-nav"]'), true);
  assert.equal(isMenuRowSelector('[data-tour="left-rail"]'), true);
  assert.equal(isMenuRowSelector('[data-subnav-group="settings_ida"]'), true);
  assert.equal(isMenuRowSelector('[data-tour="oliver-workers-list"]'), false);
  assert.equal(isMenuRowSelector(undefined), false);
  assert.equal(targetSearchMs("a[href='/app/services/oliver_workers']", 390), PHONE_MENU_ROW_SEARCH_MS);
  // 29 Nov: a portrait tablet folds the menu too (icons): no 3+ s of dim at 768x1024; a landscape tablet and a computer keep the full wait.
  assert.equal(targetSearchMs("a[href='/app/services/oliver_workers']", 768, 1024), PHONE_MENU_ROW_SEARCH_MS);
  assert.equal(targetSearchMs("a[href='/app/services/oliver_workers']", 1024, 768), TARGET_SEARCH_MS);
  assert.equal(targetSearchMs("a[href='/app/services/oliver_workers']", 1366, 800), TARGET_SEARCH_MS);
  assert.equal(targetSearchMs("a[href='/app/services/oliver_workers']", 767), PHONE_MENU_ROW_SEARCH_MS);
  assert.equal(targetSearchMs('[data-tour="left-rail"]', 768, 1024), TARGET_SEARCH_MS, "a tablet has its rail");
  assert.equal(targetSearchMs('[data-tour="oliver-workers-list"]', 390), TARGET_SEARCH_MS, "a thing on the page is still waited for");
  assert.ok(PHONE_MENU_ROW_SEARCH_MS < 1000);
});

test("4. the Tour uses it, and still says the engine's own line", () => {
  const tour = read("src/components/GuidedTour.tsx");
  assert.match(tour, /if \(elapsed < targetSearchMs\(step\.targetSelector, window\.innerWidth, window\.innerHeight\)\) \{/);
  assert.match(tour, /This one isn't visible on your screen right now: the description above still applies\./);
});
