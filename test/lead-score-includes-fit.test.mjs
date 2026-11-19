// The lead score counts the fit (Brandon, 17 Nov 2026: "We'd have a lead score
// and then a fit and the fit would be like text with like a scale. The lead
// score should incorporate the fit into its score so something with a low
// score should never be a great fit."). Spec: knowledge-base
// scopes-and-research/SPEC_LEAD_SCORE_INCLUDES_FIT_2026-11-17.md.
//
// LUMEN works the number out (services/leadgen/scoring.js rule 5). The Portal:
//   · calls the score's part "Match", so "Fit" is one thing on the screen: the verdict;
//   · says the fit's effect on the score chip's hover, after the cap and the score;
//   · takes the new score from Check fit's answer, so the lead window agrees at once;
//   · says the rule in the Lead Inbox explainer, the Tour, Self Guided and How To.
//
// MUTATION CHECKS (scripted, 17 Nov 2026, each red then restored): see the
// commit message.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import * as parts from "../src/lib/leadScoreParts.ts";
import { scoreFieldsOf } from "../src/lib/leadFit.ts";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const ROW = { composite_score: 88, score_contact_accessibility: 23, score_business_health: 49, score_findability: 16, score_enrichment_depth: 0 };

test("one thing is called Fit: the score's part is Match, and its help says what a Strong fit adds", () => {
  assert.deepEqual(parts.SCORE_PARTS.map((p) => p.label), ["Match", "Reachability", "Place", "Freshness"]);
  const match = parts.SCORE_PARTS[0];
  assert.equal(match.key, "score_business_health");
  assert.match(match.help, /^Match: /);
  assert.match(match.help, /A Strong fit adds 10 points here\.$/);
  assert.equal(parts.SCORE_PARTS_SENTENCE, "a 0-100 score built from Match, Reachability, Place and Freshness, with the Fit counted in");
});

test("the rule, in one sentence, with LUMEN's numbers", () => {
  assert.equal(parts.FIT_IN_SCORE.strongPoints, 10);
  assert.equal(parts.FIT_IN_SCORE.strongFloor, 55);
  assert.equal(parts.FIT_IN_SCORE_SENTENCE, "The score counts the Fit: a Strong fit adds 10 points and is never scored below Warm, Maybe and Not checked change nothing, and Not a fit is held at cold.");
});

test("the score chip's hover says the fit's effect in LUMEN's own words, after the score", () => {
  const strong = { ...ROW, fit_verdict: "strong", score_reasons_json: JSON.stringify(["Fit: Strong fit. That adds 10 points.", "Fits the search: a local business."]) };
  assert.equal(parts.fitReasonOf(strong.score_reasons_json), "Fit: Strong fit. That adds 10 points.");
  assert.equal(parts.scoreTip(strong), "Score 88 · Fit: Strong fit. That adds 10 points. · Match 49 · Reachability 23 · Place 16 · Freshness 0");
  const held = { ...ROW, composite_score: 55, fit_verdict: "strong", score_reasons_json: JSON.stringify(["Fit: Strong fit. A Strong fit never scores below Warm, so it is held at 55."]) };
  assert.match(parts.scoreTip(held), /^Score 55 · Fit: Strong fit\. A Strong fit never scores below Warm, so it is held at 55\. · Match /);
});

test("a Not a fit says the cap first and does not say the fit twice", () => {
  const naf = { ...ROW, composite_score: 42, fit_verdict: "not_a_fit", score_reasons_json: JSON.stringify(["Capped at cold. Not a fit: its website says something you marked as a deal-breaker.", "No phone found."]) };
  assert.equal(parts.scoreTip(naf), "Capped at cold. Not a fit: its website says something you marked as a deal-breaker. · Score 42 · Match 49 · Reachability 23 · Place 16 · Freshness 0");
});

test("a lead checked before its score was worked out again still says what its fit does", () => {
  const tip = (v) => parts.scoreTip({ ...ROW, fit_verdict: v, score_reasons_json: JSON.stringify(["Fits the search: a local business."]) });
  assert.match(tip("strong"), /· Fit: Strong fit\. That adds up to 10 points, and never scores below Warm\. ·/);
  assert.match(tip("maybe"), /· Fit: Maybe\. That neither adds nor takes away points\. ·/);
  assert.match(tip("not_checked"), /· Fit: Not checked\. The score does not count the fit until Check fit runs\. ·/);
  assert.match(tip("not_a_fit"), /· Fit: Not a fit\. That holds the score at cold\. ·/);
  // No verdict (a homeowner, no website, or a plan that may not see it): not a word about fit.
  for (const v of [null, undefined, "", "nonsense"]) assert.equal(tip(v), "Score 88 · Match 49 · Reachability 23 · Place 16 · Freshness 0");
});

test("Check fit's answer carries the new score into the lead window; an answer without one changes nothing", () => {
  const data = { lead_id: 7, fit_verdict: "strong", composite_score: 88, hot_warm_cold: "hot", score_contact_accessibility: 23, score_business_health: 49, score_findability: 16, score_enrichment_depth: 0, score_reasons_json: "[\"Fit: Strong fit. That adds 10 points.\"]" };
  assert.deepEqual(scoreFieldsOf(data), { composite_score: 88, hot_warm_cold: "hot", score_contact_accessibility: 23, score_business_health: 49, score_findability: 16, score_enrichment_depth: 0, score_reasons_json: "[\"Fit: Strong fit. That adds 10 points.\"]" });
  assert.deepEqual(scoreFieldsOf({ lead_id: 7, fit_verdict: "maybe" }), {}, "an older LUMEN, or a re-score that did not run: the window keeps its score");
  // A Standard answer has the score nulled by the plan line: nothing is drawn over.
  assert.deepEqual(scoreFieldsOf({ composite_score: null, hot_warm_cold: null, score_reasons_json: "[]" }), {});
  assert.deepEqual(scoreFieldsOf(null), {});
  const panel = read("src/components/spark/LeadFitPanel.tsx");
  assert.match(panel, /\.\.\.scoreFieldsOf\(d\)/, "the panel hands the score on with the fit");
});

test("the screens and the help say the rule: explainer, Tour, Self Guided, How To, help terms", () => {
  const inbox = read("src/pages/spark/SparkLeadInboxPage.tsx");
  assert.match(inbox, /\{FIT_IN_SCORE_SENTENCE\}/, "the Lead Inbox explainer");
  const pages = read("src/journeys/content/sparkPages.ts");
  assert.ok(pages.split("a Strong fit adds 10 points and is never scored below Warm").length >= 3, "the Lead Inbox Tour and Self Guided");
  const howto = read("src/help/howto/first-lead-run.ts");
  assert.match(howto, /The score counts the fit: a Strong fit adds 10 points and is never scored below Warm, Maybe and Not checked change nothing, and Not a fit is held at cold\./);
  assert.doesNotMatch(howto, /does not change it/, "the old line (the fit sits beside the score and does not change it) is gone");
  assert.ok(howto.includes("If you press Not a lead on a lead (under Did we read this right?), its Fit reads Not a fit, whatever its website says, until you press This is real; then Check fit reads the website again."), "the owner's own word (LUMEN fitScore.ownerFitPatch)");
  const buttons = read("src/components/spark/LeadCorrectionButtons.tsx");
  for (const words of ['"Not a lead"', '"This is real"', "Did we read this right?"]) assert.ok(buttons.includes(words), `the How To names the buttons as the screen does: ${words}`);
  const terms = read("src/help/helpTerms.ts");
  assert.match(terms, /The score counts the fit: a Strong fit adds 10 points and is never scored below Warm/);
  const index = read("src/help/helpIndex.json");
  assert.match(index, /a Strong fit adds 10 points and is never scored below Warm/, "the help index was rebuilt");
  assert.doesNotMatch(index, /does not change it/);
  for (const src of [inbox, pages, howto, terms]) assert.doesNotMatch(src, /Fit, Reachability, Place and Freshness/, "no screen or help names the old part");
});

// 19 Nov 2026 (Gate B for the Match part): the four parts are taught by name, with the words the screen uses.
test("the How To and the Tour teach the score's four parts by the names the screen shows (Match first)", async () => {
  const { TOPIC } = await import("../src/help/howto/first-lead-run.ts");
  const sec = TOPIC.sections.find((s) => s.heading === "Steps: read a lead's score and its four parts");
  assert.ok(sec, "How To 'Start a lead run' has a section for reading the score");
  const all = [...(sec.text || []), ...(sec.steps || [])].join(" ");
  for (const p of parts.SCORE_PARTS) assert.ok(all.includes(p.label), `the section names ${p.label}`);
  assert.ok(all.includes(`a Strong fit adds its ${parts.FIT_IN_SCORE.strongPoints} points here`), "the fit's points land in Match");
  assert.ok(all.includes("Hot is 80 and up, Warm 55 to 79, Cold under 55"), "the bands");
  assert.ok(sec.asks.some((a) => /match/.test(a)) && sec.asks.some((a) => /check fit/.test(a)), "asked the ways an owner asks");
  const trouble = TOPIC.sections.find((s) => s.heading === "Troubleshooting: lead runs");
  assert.ok(trouble.steps.some((s) => s.startsWith("A lead's score looks wrong: point at the score.")), "a troubleshooting step for a score that looks wrong");
  const { SPARK_PAGES } = await import("../src/journeys/content/sparkPages.ts");
  const inboxTour = SPARK_PAGES.spark_lead_inbox;
  const stop = inboxTour.onPage.find((s) => s.targetSelector === "[data-tour='lead-score']");
  assert.ok(stop && /Match .*Reachability .*Place .*Freshness/.test(stop.body), "the Tour points at a score and names its four parts");
  assert.ok(inboxTour.doIt.some((s) => /lead-score/.test(s.targetSelector) && /Match/.test(s.body)), "Self Guided has the same step");
  const inbox = read("src/pages/spark/SparkLeadInboxPage.tsx");
  assert.ok(inbox.includes('data-tour="lead-score"'), "the Tour's target is on the screen");
});
