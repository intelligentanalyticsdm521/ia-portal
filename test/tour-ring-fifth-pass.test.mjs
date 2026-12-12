// test/tour-ring-fifth-pass.test.mjs - the Tour stops that lit the wrong thing or nothing (page-by-page
// pre-walk, fifth pass, 27 Nov 2026; each run from Help on Summit Lawn, a screenshot read at each stop).
//
// D-TOUR-NO-RING-SIDEWAYS: CRM & Marketing Tour, Leads > Lead Inbox, "Check fit reads a little more of their
//   website" and "A row's menu": the first lead's ... button sits at x 1806 in a table that scrolls sideways
//   on a 1366 screen. The tour's on-screen rule read top and bottom only, so it never scrolled sideways and
//   drew the ring off the right edge: a stop with no ring. Left and right count now (Tour and Self Guided).
// D-TOUR-RING-WRONG-TARGET:
//   Capture > Landing Pages, "Your landing pages" ("Each row is a page ...") lit the + New page button.
//   Outreach > Newsletter Studio, "Status and Goes out" lit the first issue's ... button.
//   Digital Presence > Dashboard, "The site you're working on" lit nothing for a business with more than
//     one website (the mark was only on the one-website link, not on the picker).
//   Digital Presence > Dashboard, "Where you actually change your website" lit nothing: it pointed at the
//     Pages row, which is folded away inside Website on the Dashboard. It lights the Website row.
//
// MUTATION-TESTED (27 Nov 2026): tourTargetOffSideways to `return false` -> test 1 red; the
// GuidedTour scroll back to { behavior: "smooth", block: "center" } -> test 3 red; data-tour taken off the
// website picker -> test 5 red; the landing stop back to the button alone -> test 4 red; restored -> green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { tourTargetOffSideways, tourScrollOptions, tourTargetOffScreen, findTourTarget } from "../src/lib/tourTarget.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r/g, "");
const side = (left, right) => ({ left, right });

test("a target past the right or left edge is off screen sideways", () => {
  // The Lead Inbox row's ... button: 40 px wide at x 1806, the table's box 404 to 1252, the screen 1366.
  assert.equal(tourTargetOffSideways(side(1806, 1846), side(404, 1252), 1366), true);
  assert.equal(tourTargetOffSideways(side(1806, 1846), null, 1366), true, "no sideways parent: the window decides");
  assert.equal(tourTargetOffSideways(side(-60, -20), null, 1366), true, "off the left edge");
  assert.equal(tourTargetOffSideways(side(300, 380), side(404, 1252), 1366), true, "hidden left of its table's box");
  // In view: nothing to do.
  assert.equal(tourTargetOffSideways(side(1190, 1230), side(404, 1252), 1366), false);
  assert.equal(tourTargetOffSideways(side(98, 302), null, 1366), false, "a menu row");
});

test("a target wider than the room there is never counts as off sideways", () => {
  // The whole table (2000 px) inside an 848 px box: scrolling cannot bring it all in.
  assert.equal(tourTargetOffSideways(side(404, 2404), side(404, 1252), 1366), false);
  assert.equal(tourTargetOffSideways(side(0, 1500), null, 1366), false);
  // The up-and-down rule is unchanged.
  assert.equal(tourTargetOffScreen({ top: 120, bottom: 162 }, { top: 72, bottom: 768 }, 768), false);
  assert.equal(tourTargetOffScreen({ top: 700, bottom: 760 }, null, 768), true);
});

test("the Tour and Self Guided scroll along the side the target is cut off on", () => {
  // 29 Nov 2026 (D-TOUR-DP-STOP15-RING-LATE): the scroll is instant; the card waits for the target to settle.
  assert.deepEqual(tourScrollOptions(true, false), { behavior: "instant", block: "center", inline: "nearest" });
  assert.deepEqual(tourScrollOptions(false, true), { behavior: "instant", block: "nearest", inline: "center" });
  assert.deepEqual(tourScrollOptions(true, true), { behavior: "instant", block: "center", inline: "center" });
  for (const file of ["src/components/GuidedTour.tsx", "src/components/walkthroughs/InteractiveWalkthroughRunner.tsx"]) {
    const src = read(file);
    assert.match(src, /tourTargetOffSideways\([a-zA-Z]+, sideScrollParentBox\(el\), window\.innerWidth\)/, file);
    assert.match(src, /el\.scrollIntoView\(tourScrollOptions\(/, file);
    assert.doesNotMatch(src, /scrollIntoView\(\{ behavior: "smooth", block: "center" \}\)/, `${file}: no up-and-down-only scroll left`);
  }
});

// A stop's target list as written in a content file, by the stop's title.
function targetOf(file, title) {
  const src = read(file);
  const at = src.indexOf(`title: "${title}"`);
  assert.ok(at > 0, `${title} is in ${file}`);
  const m = src.slice(at, at + 1600).match(/targetSelector:\s*(['"])(.*?)\1,\n/);
  assert.ok(m, `${title} has a target`);
  return m[2];
}
// A tiny page: findTourTarget only needs querySelector, answered from the marks the page code carries.
const pageWith = (marks) => ({ querySelector: (sel) => (marks.includes(sel) ? { sel } : null) });

test("Your landing pages lights a page's row, and Status and Goes out lights the Status", () => {
  const landing = targetOf("src/journeys/content/sparkPages.ts", "Your landing pages");
  assert.equal(landing, '[data-tour="landing-page-row"], [data-tour="landing-new-page"]');
  assert.match(read("src/pages/spark/SparkLandingPagesPage.tsx"), /data-tour="landing-page-row"/);
  // With a page in the list the row wins; with none the button is lit.
  assert.equal(findTourTarget(landing, pageWith(['[data-tour="landing-page-row"]', '[data-tour="landing-new-page"]'])).sel, '[data-tour="landing-page-row"]');
  assert.equal(findTourTarget(landing, pageWith(['[data-tour="landing-new-page"]'])).sel, '[data-tour="landing-new-page"]');

  const status = targetOf("src/journeys/content/sparkPages.ts", "Status and Goes out");
  assert.equal(status.split(", ")[0], '[data-tour="newsletter-status"]');
  assert.match(read("src/pages/spark/SparkNewsletterPage.tsx"), /data-testid="newsletter-status" data-tour="newsletter-status"/);
  // The ... menu stop still lights the ... button.
  assert.equal(targetOf("src/journeys/content/sparkPages.ts", "An issue's ... menu").split(", ")[0], '[data-tour="newsletter-row-menu"]');
});

test("the Dashboard's two stops have something to light for a business with several websites", () => {
  assert.equal(targetOf("src/journeys/content/arionPages.ts", "The site you're working on"), '[data-tour="site-domain"]');
  const header = read("src/arion/components/ArionPageHeader.tsx");
  const picker = header.slice(header.indexOf("<select"), header.indexOf("</select>"));
  assert.match(picker, /data-tour="site-domain"/, "the website picker carries the mark");
  assert.equal((header.match(/data-tour="site-domain"/g) || []).length, 2, "the picker and the one-website link");

  assert.equal(targetOf("src/journeys/content/arionPages.ts", "Where you actually change your website"), '[data-subnav-header="website"]');
  const nav = read("src/components/SubNav.tsx");
  assert.match(nav, /data-subnav-header=\{sid \|\| group\.label \|\| undefined\}/, "menu section rows carry their id");
  assert.match(nav, /label: "Website", icon: Monitor, collapsible: true, sectionId: "website"/, "Digital Presence > Website is the section 'website'");
});
