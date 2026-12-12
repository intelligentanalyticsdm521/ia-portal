// test/help-engine-business-rules.test.mjs - Help engine rules decided 28 Nov 2026 from the menu's own rule
// ("a row is shown by what the business has"):
//
//   PBP-13, PBP-36  Help shows the Tour's own stop count. Help said "25 stops · 7 sections" for a Tour that
//                   counted 1/87 (it counted pages); Ledger 22 vs 81, CRM 48 vs 184, Digital Presence 79 vs 148.
//   PBP-16          Tour and Self Guided stops for Front Desk or Staffing are left out unless the business
//                   picked them (Settings > OLIVER Tour stops 9-12, Your apps Self Guided step 2, Jobs Self
//                   Guided steps 6-8 on a business with the On-site crew app).
//   PBP-39, PBP-53  On a page the plan locks, the Tour keeps the one menu-row stop that explains the lock and
//                   leaves the rest out; Self Guided is not offered there (Custom Software on HESTIA Standard:
//                   26 Fundraising stops lit an empty box on the "Not in your plan" card; Self Guided
//                   Fundraising could not leave step 1 of 17).
//
// One answer for all of it: journeys/businessRules.ts journeysForBusiness(), read by the launcher, the Help
// tree and the page's own buttons.
//
// MUTATION-TESTED 28 Nov 2026 (each change -> this file -> restored):
//   helpTree tourStops back to journey.steps.length                      -> test 1 red
//   the panel's subtitle back to g.journey.steps.length                  -> test 2 red
//   hasNeeds ignoring crewApp                                            -> tests 3, 4 red
//   stepForBusiness keeping onPage and doIt on a locked page             -> tests 5, 6 red
//   GuidedTourLauncher back to ALL_JOURNEYS + stepsShown                 -> test 8 red
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ALL_JOURNEYS, journeyToTour, journeyToInteractive } from "../src/journeys/index.ts";
import { buildHelpTree } from "../src/help/helpTree.ts";
import { tourCountLine } from "../src/components/HelpMenuPanel.tsx";
import { hasNeeds, journeysForBusiness, lockSentence, NO_BUSINESS, pageLockNeeds, stepForBusiness, stepFeatureKey } from "../src/journeys/businessRules.ts";
import { crewAppOf } from "../src/help/crewApp.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const journey = (list, product) => list.find((j) => j.product === product);
const stopsOf = (j, id) => { const s = j.steps.find((x) => x.id === id); return s ? 1 + (s.onPage || []).length : 0; };

test("1. PBP-13, PBP-36: the number Help shows is the number the Tour counts, for every group", () => {
  const tree = buildHelpTree();
  assert.ok(tree.length >= 9);
  for (const g of tree) {
    assert.equal(g.tourStops, journeyToTour(g.journey).steps.length, g.label);
  }
  // The pages are still what the old line counted, and the two numbers really differ.
  const oliver = tree.find((g) => g.key === "oliver");
  assert.ok(oliver.tourStops > oliver.journey.steps.length * 2, `${oliver.tourStops} stops on ${oliver.journey.steps.length} pages`);
});

test("2. PBP-13: the Help card's line", () => {
  assert.equal(tourCountLine({ tourStops: 84, sections: new Array(7) }), "84 stops · 7 sections");
  assert.equal(tourCountLine({ tourStops: 1, sections: new Array(1) }), "1 stop · 1 section");
  const panel = read("src/components/HelpMenuPanel.tsx");
  assert.match(panel, /subtitle=\{tourCountLine\(g\)\}/);
  assert.doesNotMatch(panel, /journey\.steps\.length\} stops/, "the page count is not called stops");
});

test("3. PBP-16: Coverage (the Staffing crew app) is only for a business that picked Staffing", () => {
  const all = journey(ALL_JOURNEYS, "oliver");
  const coverage = all.steps.find((s) => s.id === "oliver.oliver_coverage");
  assert.deepEqual(coverage.needs, { crewApp: "staffing" });
  assert.ok(coverage.onPage.length >= 8 && coverage.doIt.length >= 3, "it has the nine Tour stops and three Self Guided steps the pre-walk saw");

  const onSite = journey(journeysForBusiness(ALL_JOURNEYS, { features: null, crewApp: "on_site" }), "oliver");
  assert.equal(onSite.steps.some((s) => s.id === "oliver.oliver_coverage"), false, "On-site: no Coverage stops");
  assert.equal(journeyToTour(all).steps.length - journeyToTour(onSite).steps.length, stopsOf(all, "oliver.oliver_coverage"));
  assert.equal(journeyToInteractive(onSite).steps.some((s) => /coverage-/.test(s.targetSelector)), false, "no Coverage step in Self Guided (Jobs steps 6-8)");

  const staffing = journey(journeysForBusiness(ALL_JOURNEYS, { features: null, crewApp: "staffing" }), "oliver");
  assert.ok(staffing.steps.some((s) => s.id === "oliver.oliver_coverage"), "Staffing: Coverage stays");
  const notKnown = journey(journeysForBusiness(ALL_JOURNEYS, { features: null, crewApp: null }), "oliver");
  assert.equal(notKnown.steps.some((s) => s.id === "oliver.oliver_coverage"), false, "asked and not known to be picked: left out");
  assert.ok(journey(journeysForBusiness(ALL_JOURNEYS, NO_BUSINESS), "oliver").steps.some((s) => s.id === "oliver.oliver_coverage"), "never asked (the first draw, the tests): nothing is judged");
});

test("4. PBP-16: the Front Desk setup stops and step are only for a business that picked Front Desk", () => {
  const FD = /front-desk-(rooms|pins|form|tablets)/;
  for (const product of ["oliver", "settings"]) {
    const all = journey(ALL_JOURNEYS, product);
    const apps = all.steps.find((s) => stepFeatureKey(s.id) === "oliver_app_versions");
    if (!apps) continue;
    assert.equal(apps.onPage.filter((o) => FD.test(o.targetSelector || "")).length, 4, `${product}: the four Front Desk setup stops`);
    const onSite = journey(journeysForBusiness(ALL_JOURNEYS, { features: null, crewApp: "on_site" }), product).steps.find((s) => s.id === apps.id);
    assert.equal(onSite.onPage.filter((o) => FD.test(o.targetSelector || "")).length, 0, "On-site: left out of the Tour");
    assert.equal(onSite.doIt.some((d) => FD.test(d.targetSelector)), false, "and of Self Guided (Your apps step 2)");
    assert.equal(onSite.onPage.length, apps.onPage.length - 4, "every other stop stays");
    const frontDesk = journey(journeysForBusiness(ALL_JOURNEYS, { features: null, crewApp: "front_desk" }), product).steps.find((s) => s.id === apps.id);
    assert.equal(frontDesk.onPage.length, apps.onPage.length, "Front Desk: all there");
    assert.equal(frontDesk.doIt.length, apps.doIt.length);
  }
  assert.ok(journey(ALL_JOURNEYS, "settings").steps.some((s) => stepFeatureKey(s.id) === "oliver_app_versions"), "Your apps is in the Settings walkthrough");
});

test("5. PBP-39, PBP-53: on HESTIA Standard a locked page keeps its one menu stop; Self Guided is not offered there", () => {
  const all = journey(ALL_JOURNEYS, "forge");
  const std = journey(journeysForBusiness(ALL_JOURNEYS, { features: null, hestiaPlan: "standard" }), "forge");
  const locked = ["donations", "campaigns", "pledges", "recurring", "funds", "acknowledgements", "people", "board-review", "roles", "intake"];
  for (const path of locked) {
    const id = `forge.forge_hestia_${path}`;
    const before = all.steps.find((s) => s.id === id);
    const after = std.steps.find((s) => s.id === id);
    assert.ok(before && after, `${path}: the page's stop is still in the Tour`);
    assert.equal(after.onPage, undefined, `${path}: its on-page stops are left out`);
    assert.equal(after.doIt, undefined, `${path}: no Self Guided`);
    assert.match(after.explain.body, /Not in your plan/, `${path}: the one stop says so`);
    assert.equal(after.explain.targetSelector, before.explain.targetSelector, "and lights the menu row");
  }
  // Pages the plan has are untouched.
  for (const path of ["clients", "assistance", "services", "funders", "applications", "volunteers", "providers", "setup"]) {
    const id = `forge.forge_hestia_${path}`;
    assert.equal(std.steps.find((s) => s.id === id), all.steps.find((s) => s.id === id), `${path}: unchanged`);
  }
  // The Overview's board tile belongs to Board review (HESTIA Pro).
  const overview = (j) => j.steps.find((s) => s.id === "forge.forge_hestia_overview");
  assert.ok(overview(all).onPage.some((o) => o.title === "Waiting for the board"));
  assert.equal(overview(std).onPage.some((o) => o.title === "Waiting for the board"), false, "left out on Standard");
  const pro = journey(journeysForBusiness(ALL_JOURNEYS, { features: null, hestiaPlan: "pro" }), "forge");
  assert.ok(overview(pro).onPage.some((o) => o.title === "Waiting for the board"), "there on Pro");
  assert.ok(pro.steps.find((s) => s.id === "forge.forge_hestia_donations").onPage.length > 0, "Pro has Fundraising: its stops stay");
  // Premium, and a plan not known yet: nothing is locked on a guess.
  for (const plan of ["premium", null]) {
    assert.deepEqual(journey(journeysForBusiness(ALL_JOURNEYS, { features: null, hestiaPlan: plan }), "forge").steps, all.steps, String(plan));
  }
  // The pre-walk's count: 26 Fundraising stops became the 6 menu stops.
  const fundraising = (j) => journeyToTour(j).steps.filter((s) => s.sectionLabel === "Fundraising").length;
  assert.equal(fundraising(all), 26);
  assert.equal(fundraising(std), 6);
  assert.equal(journeyToInteractive(std).steps.some((s) => s.sectionLabel === "Fundraising"), false, "Self Guided has no Fundraising step");
});

test("6. PBP-39: a page the platform's plan answer refuses keeps its one stop, with the plan that has it", () => {
  const all = journey(ALL_JOURNEYS, "spark");
  const page = all.steps.find((s) => (s.onPage || []).length > 0 && (s.doIt || []).length > 0 && s.route === `/app/services/${stepFeatureKey(s.id)}`);
  assert.ok(page, "a SPARK page with stops and a practice");
  const key = stepFeatureKey(page.id);
  const refused = { [key]: { allowed: false, needs: "SPARK Business", availability: "live" } };
  const after = stepForBusiness(page, { features: refused });
  assert.equal(after.onPage, undefined);
  assert.equal(after.doIt, undefined);
  assert.equal(after.explain.body, `${page.explain.body} ${lockSentence("SPARK Business")}`);
  assert.equal(pageLockNeeds(page, { features: refused }), "SPARK Business");
  assert.equal(pageLockNeeds(page, { features: { [key]: { allowed: false, needs: "", availability: "live" } } }), "a higher plan");
  // Undecided (a hiccup) and allowed open, like the page itself; a page cut from the product has no stop at all.
  assert.equal(stepForBusiness(page, { features: { [key]: { allowed: null, availability: "live" } } }), page);
  assert.equal(stepForBusiness(page, { features: { [key]: { allowed: true, availability: "live" } } }), page);
  assert.equal(stepForBusiness(page, { features: { [key]: { allowed: false, availability: "hidden" } } }), null);
  assert.equal(stepForBusiness(page, { features: null }), page, "no answer: nothing is cut or locked");
});

test("7. needs: what a stop may ask for", () => {
  assert.equal(hasNeeds(undefined, NO_BUSINESS), true);
  assert.equal(hasNeeds({ crewApp: "staffing" }, { features: null, crewApp: "staffing" }), true);
  assert.equal(hasNeeds({ crewApp: "staffing" }, { features: null, crewApp: "front_desk" }), false);
  assert.equal(hasNeeds({ feature: "x" }, { features: { x: { allowed: false } } }), false);
  assert.equal(hasNeeds({ feature: "x" }, { features: { x: { allowed: null } } }), true);
  assert.equal(hasNeeds({ hestia: "fundraising" }, { features: null, hestiaPlan: "standard" }), false);
  assert.equal(hasNeeds({ hestia: "fundraising" }, { features: null, hestiaPlan: "pro" }), true);
  assert.equal(hasNeeds({ hestia: "fundraising" }, { features: null, hestiaPlan: null }), true);
  // The picked version, from oliver-api's /app-versions answer.
  assert.equal(crewAppOf({ crew: { allowed: true, definition: { template: "front_desk" } } }), "front_desk");
  assert.equal(crewAppOf({ crew: { allowed: false, definition: { template: "on_site" } } }), null, "a plan without the crew app picked nothing");
  assert.equal(crewAppOf(null), null);
});

test("8. one answer: the launcher, the Help tree and the page's buttons read the same journeys", () => {
  const launcher = read("src/components/GuidedTourLauncher.tsx");
  assert.match(launcher, /const \{ journeys, settled \} = useBusinessJourneys\(\);/);
  assert.doesNotMatch(launcher, /ALL_JOURNEYS\.map/, "the launcher has no list of its own");
  assert.match(launcher, /wantHelpBusiness\(\);\s*if \(!live\.current\.settled\) \{\s*pending\.current = req;\s*window\.setTimeout\(flush, HELP_BUSINESS_WAIT_MS\);\s*return;\s*\}\s*run\(req\);/, "a start waits for the business's answers, then runs");
  const tree = read("src/help/useHelpTree.ts");
  assert.match(tree, /const \{ journeys \} = useBusinessJourneys\(\);\s*return useMemo\(\(\) => buildHelpTree\(journeys\), \[journeys\]\);/);
  const page = read("src/components/PageHelpButton.tsx");
  // 29 Nov 2026 (D-PBP-S6-TEAM-PHONE): only steps the business is shown compete for the page (test/pbp-s6-fixes-1129).
  assert.match(page, /const step = useMemo\(\(\) => findStepForPath\(pathname, search, \(s\) => stepForBusiness\(s, business\)\), \[pathname, search, business\]\);/);
  const hook = read("src/help/useHelpBusiness.ts");
  assert.match(hook, /const journeys = useMemo\(\(\) => journeysForBusiness\(ALL_JOURNEYS, business\), \[business\]\);/);
  // Nothing is read on a plain page load: the two extra reads wait for Help to be used.
  assert.match(hook, /const crew = useCrewApp\(isWanted && hasOliver, activeTenantId \?\? null\);/);
  assert.match(hook, /const crewApp = !isWanted \? undefined : crew\.crewApp;/);
});
