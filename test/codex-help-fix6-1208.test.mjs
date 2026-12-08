// Codex fix round 6 (8 Dec 2026): Help search reads How To text; the campaigns Self Guided; a page's own tour from Help.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildHelpTree, howToSaysIt, searchHelpTree as searchResults } from "../src/help/helpTree.ts";
import { searchHelpTree as filterTree } from "../src/components/HelpMenuPanel.tsx";
import { SPARK_JOURNEY } from "../src/journeys/sparkJourney.ts";
import { journeyToInteractive } from "../src/journeys/types.ts";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const TREE = buildHelpTree();
const holders = (tree) => tree.flatMap((g) => g.sections.flatMap((s) => s.howTos.filter(() => true).map((t) => ({ g, s, t }))));

test("Help search: 'how long does a boost last' and 'boost length' and 'boost' find the plan limits How To by its text", () => {
  for (const q of ["how long does a boost last", "boost length", "boost", "does a boost run out"]) {
    const left = filterTree(TREE, q);
    const hit = left.flatMap((g) => g.sections.flatMap((s) => s.howTos)).some((t) => t.id === "plan-limits");
    assert.ok(hit, `${q}: the section holding plan-limits is listed`);
    const global = searchResults(q, TREE);
    assert.ok(global.sections.some((x) => x.section.howTos.some((t) => t.id === "plan-limits")), `${q}: Search lists its section too`);
  }
});

test("Help search: text match needs every meaningful word, so a stray word finds nothing", () => {
  const plan = holders(TREE).find((h) => h.t.id === "plan-limits").t;
  assert.equal(howToSaysIt(plan, "boost zebra"), false);
  assert.equal(howToSaysIt(plan, ""), false);
  assert.equal(howToSaysIt(plan, "boost"), true);
});

test("Help search reuses the help words, no server call", () => {
  const src = read("src/help/helpTree.ts");
  assert.match(src, /from "\.\.\/lib\/helpAnswer"/);
  assert.doesNotMatch(src, /fetch\(/);
  assert.match(read("src/components/HelpMenuPanel.tsx"), /howToSaysIt\(h, query\)/);
});

test("campaigns Self Guided: Next on 'Start a campaign' clicks New campaign, so the next step finds its window", () => {
  const sp = read("src/journeys/content/sparkPages.ts");
  assert.match(sp, /advance: "click",\s*nextClicks: true,\s*title: "Start a campaign"/);
  assert.match(sp, /nextClicks: true,\s*waitForMs: 2500,\s*title: "Email Basic/);
  const run = read("src/components/walkthroughs/InteractiveWalkthroughRunner.tsx");
  assert.match(run, /onClick=\{pressNext\}/);
  assert.match(run, /if \(step\.nextClicks && !notFound/);
});

test("campaigns Self Guided: the delete confirmation waits long enough and says plainly what to do if it is not open", () => {
  const sp = read("src/journeys/content/sparkPages.ts");
  const i = sp.indexOf('title: "Confirm, and we\'re done"');
  const block = sp.slice(i - 400, i);
  assert.match(block, /waitForMs: 5000/);
  assert.match(block, /whenMissing: "The Just checking window opens when you click Delete draft/);
});

test("campaigns Self Guided from the Outreach section ends with the campaign part; the whole walkthrough does not", () => {
  const first = SPARK_JOURNEY.steps.find((s) => s.id === "spark.spark_campaigns");
  assert.ok(first?.practiceEndsSection);
  const section = journeyToInteractive(SPARK_JOURNEY, first.id, "section");
  assert.equal(section.steps.length, first.doIt.length, "only the campaign steps");
  assert.ok(!section.steps.some((s) => /newsletter/i.test(s.targetSelector + s.title)));
  const whole = journeyToInteractive(SPARK_JOURNEY, first.id);
  assert.ok(whole.steps.length > section.steps.length * 2, "the full walkthrough carries on");
});

test("a page's own Tour and Self Guided are offered in Help (one click), from the same step Explain this page uses", () => {
  const l = read("src/components/GuidedTourLauncher.tsx");
  assert.match(l, /findStepForPath\(pathname, search/);
  assert.match(l, /launchJourneyStep\(pageStep\.id, "explain", "page"\)/);
  assert.match(l, /launchJourneyStep\(pageStep\.id, "doIt", "page"\)/);
  const p = read("src/components/HelpMenuPanel.tsx");
  assert.match(p, /data-help-this-page-tour/);
  assert.match(p, /thisPage && !query\.trim\(\)/);
});
