// test/leadgen-setup-journey.test.mjs - Set up Lead Gen (Brandon, 1 Nov 2026):
// five sections you can jump to, launched from the Senders page and from Help,
// never pressing the button that buys the domain. Later that day they became five
// sections of the CRM & Marketing walkthrough ("This Lead walkthrough or agent
// walkthroughs should just be that"), so LEADGEN below is those steps of it.
//
// THE GUARDS (each has a mutation check below: a broken copy must be caught):
//   1. inside CRM & Marketing, right after Sales, exactly the five sections in order
//   2. every targetSelector's first choice is a hook that exists in src/
//   3. no step presses OK, set up (or any buy button) for the person
//   4. the Senders section renders "Walk me through Lead Gen setup"; Help lists it,
//      and the three topics it replaced still open it on their own section
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

import { ALL_JOURNEYS, journeyToTour, journeyToInteractive } from "../src/journeys/index.ts";
import { LEADGEN_STEPS, LEADGEN_SECTIONS } from "../src/journeys/leadgenSetupJourney.ts";
import { SPARK_JOURNEY } from "../src/journeys/sparkJourney.ts";
import { findStepForPath } from "../src/components/PageHelpButton.tsx";
import { buildHelpTree } from "../src/help/helpTree.ts";
import { HELP_TOPICS, MERGED_TOPICS, topicById, topicStartStep } from "../src/help/topics.ts";
import { topicTour, topicSelfGuided } from "../src/journeys/helpTopics.ts";
import { splitSelectorList, tourSections } from "../src/lib/tourTarget.ts";
import { unsafeHits } from "../scripts/help-safety.mjs";

const ROOT = process.cwd();
/** The Lead Gen steps as they sit in the CRM & Marketing walkthrough. */
const LEADGEN = { ...SPARK_JOURNEY, steps: SPARK_JOURNEY.steps.filter((s) => s.id.startsWith("leadgen.")) };
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

/** Every .ts/.tsx under src/ except the journeys' own words (a hook must live on a screen). */
function screenSource() {
  const out = [];
  const walk = (dir) => {
    for (const f of readdirSync(dir)) {
      const p = path.join(dir, f);
      if (statSync(p).isDirectory()) { walk(p); continue; }
      if (!/\.(tsx?|jsx?)$/.test(f)) continue;
      const rel = path.relative(ROOT, p).replace(/\\/g, "/");
      if (rel.startsWith("src/journeys/") || rel.startsWith("src/help/")) continue;
      out.push(readFileSync(p, "utf8"));
    }
  };
  walk(path.join(ROOT, "src"));
  return out.join("\n");
}
const SRC = screenSource();

/** Every selector a journey's steps carry (tour stops and Self Guided steps). */
function selectorsOf(journey) {
  const out = [];
  for (const s of journey.steps) {
    if (s.explain.targetSelector) out.push([`${s.id} explain`, s.explain.targetSelector]);
    (s.onPage || []).forEach((o, i) => o.targetSelector && out.push([`${s.id} onPage[${i}]`, o.targetSelector]));
    (s.doIt || []).forEach((d, i) => out.push([`${s.id} doIt[${i}]`, d.targetSelector]));
  }
  return out;
}

/**
 * Does a hook selector exist on a screen? `[attr="value"]` / `[attr='value']`
 * must be written as attr="value" (or as a template attr={`prefix${...}`} whose
 * rest is a quoted word in src); `[attr]` must be written as an attribute.
 */
function hookExists(sel, src = SRC) {
  const m = /^(?:[a-z]+)?\[([a-zA-Z-]+)(?:=(["'])(.*?)\2)?\]$/.exec(sel.trim());
  if (!m) return false;
  const [, attr, , value] = m;
  if (value === undefined) return new RegExp(`\\s${attr}(?=[\\s=>/{])`).test(src);
  if (src.includes(`${attr}="${value}"`) || src.includes(`${attr}='${value}'`)) return true;
  // A component that passes its hook through a prop (FilterChip's dataTour -> data-tour).
  if (attr === "data-tour" && src.includes(`dataTour="${value}"`) && /data-tour=\{dataTour\}/.test(src)) return true;
  const tpl = new RegExp(`${attr}=\\{\`([a-z0-9-]+)\\$\\{`, "g");
  for (const t of src.matchAll(tpl)) {
    const prefix = t[1];
    if (value.startsWith(prefix) && src.includes(`"${value.slice(prefix.length)}"`)) return true;
  }
  return false;
}

/** GUARD 2: the selectors whose first choice is not a real hook. */
function missingHooks(journey, src = SRC) {
  return selectorsOf(journey).filter(([, sel]) => !hookExists(splitSelectorList(sel)[0], src)).map(([where, sel]) => `${where}: ${sel}`);
}

const BUY_HOOKS = ['[data-tour="sending-domain-ok"]'];
/** GUARD 3: Self Guided steps that would wait for (or invite) a click on a buy button. */
function buyClicks(journey) {
  const bad = [];
  for (const s of journey.steps) {
    (s.doIt || []).forEach((d, i) => {
      const first = splitSelectorList(d.targetSelector)[0];
      if ((d.advance ?? "click") !== "next" && BUY_HOOKS.includes(first)) bad.push(`${s.id} doIt[${i}]`);
    });
  }
  return bad;
}

describe("1. one journey, five sections", () => {
  test("five sections of CRM & Marketing, right after Sales; no journey of its own", () => {
    assert.ok(!ALL_JOURNEYS.some((j) => j.tourId === "journey_leadgen_setup_tour_v1"), "no Set up Lead Gen journey");
    assert.equal(ALL_JOURNEYS.filter((j) => j.product === "spark").length, 1);
    const ids = SPARK_JOURNEY.steps.map((s) => s.id);
    const lastSales = ids.findLastIndex((id, i) => SPARK_JOURNEY.steps[i].sectionLabel === "Sales");
    assert.deepEqual(ids.slice(lastSales + 1, lastSales + 1 + LEADGEN_STEPS.length), LEADGEN_STEPS.map((s) => s.id));
    assert.deepEqual(LEADGEN.steps.map((s) => s.id), LEADGEN_STEPS.map((s) => s.id));
  });
  test("exactly the five sectionLabels, in order", () => {
    const seen = [];
    for (const s of LEADGEN.steps) if (seen[seen.length - 1] !== s.sectionLabel) seen.push(s.sectionLabel);
    assert.deepEqual(seen, [
      "Create your cold email sender",
      "Approve your cold emails",
      "Approve your Lead Journey",
      "Your Call list",
      "Your first lead run and how to use it",
    ]);
    assert.deepEqual(seen, [...LEADGEN_SECTIONS]);
  });
  test("the CRM & Marketing Tour and Self Guided list the five sections to jump to, and open on the step asked for", () => {
    const five = (labels) => { const i = labels.indexOf(LEADGEN_SECTIONS[0]); return labels.slice(i, i + 5); };
    const tour = journeyToTour(SPARK_JOURNEY, "leadgen.call_list");
    assert.equal(tour.sections, true);
    assert.deepEqual(five(tourSections(tour.steps).map((s) => s.label)), [...LEADGEN_SECTIONS]);
    assert.equal(tour.steps[tour.startAt].sectionLabel, "Your Call list", "the whole tour, opened on the Call list");
    assert.equal(tour.steps.length, journeyToTour(SPARK_JOURNEY).steps.length);
    const self = journeyToInteractive(SPARK_JOURNEY, "leadgen.first_run");
    assert.equal(self.sections, true);
    assert.deepEqual(five(tourSections(self.steps).map((s) => s.label)), [...LEADGEN_SECTIONS]);
    assert.equal(self.steps[self.startAt].sectionLabel, "Your first lead run and how to use it");
  });
  test("each section has a Tour stop and a Self Guided step", () => {
    for (const sec of LEADGEN_SECTIONS) {
      const steps = LEADGEN.steps.filter((s) => s.sectionLabel === sec);
      assert.ok(steps.length > 0, sec);
      assert.ok(steps.some((s) => (s.doIt || []).length > 0), `${sec}: Self Guided`);
    }
  });
  test("Ask ARGUS keywords: set up lead gen, cold email, lead journey, first lead run, call list", () => {
    const kws = LEADGEN.steps.flatMap((s) => s.keywords || []);
    for (const k of ["set up lead gen", "cold email", "lead journey", "first lead run", "call list"]) assert.ok(kws.includes(k), k);
  });
  test("plain words: no tenant, no stage, no dollar figure, American spelling, no em dash", () => {
    const bad = [];
    for (const s of LEADGEN.steps) {
      const words = [s.label, s.sectionLabel, s.explain.title, s.explain.body, s.explain.whenMissing,
        ...(s.onPage || []).flatMap((o) => [o.title, o.body, o.whenMissing]),
        ...(s.doIt || []).flatMap((d) => [d.title, d.body, d.whenMissing])].filter(Boolean);
      for (const w of words) {
        for (const h of unsafeHits(w)) bad.push(`${s.id}: ${h.why} ("${h.match}")`);
        if (w.includes("\u2014")) bad.push(`${s.id}: an em dash in "${w.slice(0, 40)}"`);
      }
    }
    assert.deepEqual(bad, []);
  });
});

describe("2. every stop points at a hook that is really on a screen", () => {
  test("GUARD 2: each selector's first choice exists in src/", () => {
    assert.deepEqual(missingHooks(LEADGEN), []);
  });
  test("the hooks this walkthrough added are on their screens", () => {
    const walk = read("src/components/spark/LeadJourneyWalkthrough.tsx");
    assert.match(walk, /data-tour=\{`leadjourney-step-\$\{s\.key\}`\}/);
    for (const h of ["leadjourney-setup", "leadjourney-emails", "leadjourney-journey-actions", "leadjourney-run", "leadgen-walkthrough-launch"]) assert.ok(walk.includes(`data-tour="${h}"`), h);
    assert.ok(read("src/pages/spark/SparkCallListPage.tsx").includes('data-tour="call-list-empty"'));
    const inbox = read("src/pages/spark/SparkLeadInboxPage.tsx");
    for (const h of ['data-tour="lead-score"', 'data-tour="lead-row-menu"', 'dataTour="lead-flagged-chip"']) assert.ok(inbox.includes(h), h);
    assert.match(read("src/components/spark/FilterChip.tsx"), /data-tour=\{dataTour\}/);
  });
  test("GUARD 2, mutation: a stop pointing at a hook nobody wrote is caught", () => {
    const broken = { ...LEADGEN, steps: [{ ...LEADGEN.steps[0], explain: { ...LEADGEN.steps[0].explain, targetSelector: '[data-tour="sending-domain-nowhere"], [data-tour="sending-domain-card"]' } }] };
    assert.equal(missingHooks(broken).length, 1);
    assert.equal(hookExists('[data-tour="leadjourney-step-emails"]'), true, "a template hook with a real key");
    assert.equal(hookExists('[data-tour="leadjourney-step-nothing_like_it"]'), false, "a template hook with a made-up key");
  });
});

describe("3. it never buys for the person", () => {
  test("GUARD 3: no Self Guided step waits for a click on OK, set up", () => {
    assert.deepEqual(buyClicks(LEADGEN), []);
  });
  test("the OK step says pressing it is their step, and the emails and journey are already made for them (2 Nov 2026)", () => {
    const ok = LEADGEN.steps[0].doIt.find((d) => splitSelectorList(d.targetSelector)[0] === '[data-tour="sending-domain-ok"]');
    assert.ok(ok);
    assert.equal(ok.advance, "next");
    assert.match(ok.body, /never presses it for you/);
    assert.match(ok.body, /Press it yourself/);
    assert.match(ok.body, /made for you/);
    assert.doesNotMatch(ok.body, /opens after/, "the rest no longer waits for the domain");
  });
  test("GUARD 3, mutation: a click step on OK, set up is caught", () => {
    const s0 = LEADGEN.steps[0];
    const broken = { ...LEADGEN, steps: [{ ...s0, doIt: [{ targetSelector: '[data-tour="sending-domain-ok"]', advance: "click", title: "x", body: "x" }] }] };
    assert.equal(buyClicks(broken).length, 1);
    const noAdvance = { ...LEADGEN, steps: [{ ...s0, doIt: [{ targetSelector: '[data-tour="sending-domain-ok"]', title: "x", body: "x" }] }] };
    assert.equal(buyClicks(noAdvance).length, 1, "no advance means click");
  });
});

describe("4. always available: the Senders page and Help", () => {
  test("the Senders page renders Walk me through Lead Gen setup, which starts this Tour", () => {
    const page = read("src/pages/spark/SparkSenderDomainsPage.tsx");
    assert.match(page, /<LeadJourneyWalkthrough \/>/);
    const walk = read("src/components/spark/LeadJourneyWalkthrough.tsx");
    assert.match(walk, /Walk me through Lead Gen setup/);
    // The CRM & Marketing walkthrough, opened on Create your cold email sender.
    assert.match(walk, /launchJourneyStep\(LEADGEN_STEPS\[0\]\.id, "explain"\)/);
    assert.equal(LEADGEN_STEPS[0].id, "leadgen.cold_sender");
    const tour = journeyToTour(SPARK_JOURNEY, LEADGEN_STEPS[0].id);
    assert.equal(tour.id, SPARK_JOURNEY.tourId);
    assert.equal(tour.steps[tour.startAt].sectionLabel, "Create your cold email sender");
    // In the header, outside every state branch: shown before and after setup.
    const header = walk.slice(walk.indexOf('data-tour="lead-journey-walkthrough"'), walk.indexOf('<div className="p-4 space-y-3'));
    assert.match(header, /Walk me through Lead Gen setup/);
    assert.doesNotMatch(header, /state\?\.set_up && \(\s*<button/);
  });
  test("Help lists the five sections under CRM & Marketing (no row of their own); the Set up Lead Gen topic still answers Ask ARGUS", () => {
    const spark = buildHelpTree().find((g) => g.label === "CRM & Marketing");
    for (const sec of LEADGEN_SECTIONS) assert.ok(spark.sections.some((s) => s.label === sec && s.tourStepId.startsWith("leadgen.")), sec);
    const t = topicById("set-up-lead-gen");
    assert.ok(t);
    assert.equal(t.short, "Set up Lead Gen");
    assert.equal(t.group, "spark");
    assert.deepEqual(t.tour, LEADGEN.steps.map((s) => s.id));
    assert.ok(topicTour(t).sections, "its Tour has Jump to a section");
    assert.ok(topicSelfGuided(t).sections);
    for (const old of ["cold-email-setup", "lead-journey", "call-list"]) assert.ok(!HELP_TOPICS.some((x) => x.id === old), old);
  });
  test("on Senders, Explain this page is still the Senders page's own step, not a Lead Gen section", () => {
    assert.equal(findStepForPath("/app/services/spark_senders")?.id, "settings.spark_senders");
    assert.equal(findStepForPath("/app/services/spark_lead_inbox")?.id, "spark.spark_lead_inbox");
    assert.equal(findStepForPath("/app/services/spark_call_list")?.id, "spark.spark_call_list");
  });
  test("the three old topic ids still open it, each on its own section", () => {
    const want = { "cold-email-setup": "Create your cold email sender", "lead-journey": "Approve your Lead Journey", "call-list": "Your Call list" };
    for (const [old, section] of Object.entries(want)) {
      const t = topicById(old);
      assert.equal(t?.id, "set-up-lead-gen", old);
      const tour = topicTour(t, ALL_JOURNEYS, () => true, topicStartStep(old));
      assert.equal(tour.steps[tour.startAt ?? 0].sectionLabel, section, old);
      const self = topicSelfGuided(t, ALL_JOURNEYS, () => true, topicStartStep(old));
      assert.equal(self.steps[self.startAt ?? 0].sectionLabel, section, `${old} Self Guided`);
    }
    // 7 Nov 2026: the AI website's old How To id joined the folds (it opens ai-website-build).
    // 11 Nov 2026: Ask ARGUS and Projects joined Ask IDA's How To (the approved Ask IDA chat).
    // 16 Nov 2026: How IDA learns and Help improve IDA joined IDA Learning (one switch).
    assert.deepEqual(Object.keys(MERGED_TOPICS).sort(), ["ai-website-in-minutes", "ask-argus-projects", "call-list", "cold-email-setup", "help-improve-ida", "how-ida-learns", "lead-journey"]);
    assert.equal(topicById("ai-website-in-minutes")?.id, "ai-website-build");
    assert.equal(topicById("ask-argus-projects")?.id, "ask-ida");
  });
  test("the launcher and the How To pass the old id through, so it lands on its section", () => {
    assert.match(read("src/components/GuidedTourLauncher.tsx"), /topicStartStep\(req\.topicId\)/);
    // The old How To address opens that section's Documentation (help/helpDocs.ts docRouteForTopic).
    assert.match(read("src/pages/help/HowToPage.tsx"), /docRouteForTopic\(tree, topicId\)/);
  });
  test("the Senders page's own tour points at the new walkthrough", () => {
    const pages = read("src/journeys/content/sparkPages.ts");
    const block = pages.slice(pages.indexOf("  spark_senders: {"), pages.indexOf("\n  spark_signatures:"));
    assert.equal((block.match(/Walk me through Lead Gen setup/g) || []).length, 2, "the last Tour stop and the last Self Guided step");
  });
});
