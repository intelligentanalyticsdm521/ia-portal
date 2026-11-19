// test/tour-stops-at-section.test.mjs - A-TOUR-STOPS-AT-SECTION (walk 19 Nov 2026).
// Brandon, Move from QuickBooks step 9: "We should add stops to the tutorial for specific sections. Like the
// move from quickbooks should stop when that section is done. Not keep going to the next sections".
// A Tour or Self Guided started from a section (Help, Search, a guide) ends at that section's last stop; one
// started from a page's own button ends with that page. The whole-walkthrough start is unchanged.
//
// MUTATION-TESTED 19 Nov 2026: making scopedSteps return every step (ignoring the scope), and the launcher
// dropping the scope it passes for a section row, each turned a case red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ALL_JOURNEYS, journeyToTour, journeyToInteractive } from "../src/journeys/index.ts";
import { buildHelpTree } from "../src/help/helpTree.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const stella = ALL_JOURNEYS.find((j) => j.product === "stella");
const ACCOUNTING = "stella.stella_ledger_accounting";

test("Self Guided from the Ledger section stops at the end of Ledger (not on into Payroll and the rest)", () => {
  const whole = journeyToInteractive(stella, "stella.stella_ledger_inbox");
  const section = journeyToInteractive(stella, "stella.stella_ledger_inbox", "section");
  assert.ok(section.steps.length > 0);
  assert.ok(whole.steps.length > section.steps.length, "the whole walkthrough is longer");
  assert.ok(section.steps.every((s) => s.sectionLabel === "Ledger"), "every step is in Ledger");
  assert.equal(section.sections, false, "nothing to jump to");
  assert.equal(section.startAt, 0);
  assert.notEqual(section.id, whole.id, "finishing a section is not finishing the whole walkthrough");
});

test("Tour from a section ends with that section's last stop", () => {
  const tree = buildHelpTree();
  const g = tree.find((x) => x.key === "stella");
  const sec = g.sections.find((s) => s.label === "Payroll");
  const tour = journeyToTour(stella, sec.tourStepId, "section");
  assert.ok(tour.steps.length > 0);
  assert.ok(tour.steps.every((s) => s.sectionLabel === "Payroll"));
  assert.ok(tour.steps.length < journeyToTour(stella, sec.tourStepId).steps.length);
  assert.equal(tour.sections, false);
});

test("a page's own Self Guided (Move from QuickBooks > Accounting) ends with that page", () => {
  const page = journeyToInteractive(stella, ACCOUNTING, "page");
  const own = stella.steps.find((s) => s.id === ACCOUNTING).doIt.length;
  assert.equal(page.steps.length, own);
  const tour = journeyToTour(stella, ACCOUNTING, "page");
  assert.ok(tour.steps.every((s) => s.sectionLabel === "Ledger"));
  assert.ok(tour.steps.length < journeyToTour(stella, ACCOUNTING).steps.length);
});

test("no scope: the whole walkthrough from the step on, with Jump to a section, as before", () => {
  const t = journeyToTour(stella, ACCOUNTING);
  assert.equal(t.sections, true);
  assert.equal(t.id, stella.tourId);
  assert.ok(t.startAt > 0);
});

test("the surfaces pass the scope: Help section rows, Search section rows, guide section links, the page's buttons", () => {
  assert.match(read("src/components/GuidedTourLauncher.tsx"), /launchJourneyStep\(stepId, mode, walk !== g \? "section" : undefined\)/);
  assert.match(read("src/components/GuidedTourLauncher.tsx"), /journeyToInteractive\(journey, step\.id, req\.scope\)/);
  assert.match(read("src/components/GuidedTourLauncher.tsx"), /journeyToTour\(journey, step\.id, req\.scope\)/);
  const search = read("src/components/GlobalSearch.tsx");
  assert.match(search, /run\(s\.tourStepId, "explain", "section"\)/);
  assert.match(search, /run\(s\.selfStepId, "doIt", "section"\)/);
  assert.match(search, /run\(g\.tourStepId, "explain"\)/, "a group's own row still runs the whole walkthrough");
  assert.match(read("src/pages/help/DocumentationPage.tsx"), /<WalkLinks walk=\{doc\.section\} scope="section" \/>/);
  const page = read("src/components/PageHelpButton.tsx");
  assert.match(page, /launchJourneyStep\(step\.id, "explain", "page"\)/);
  assert.match(page, /launchJourneyStep\(step\.id, "doIt", "page"\)/);
});
