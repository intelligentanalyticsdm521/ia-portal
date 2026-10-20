// flow-phase3-fixround-portal.test.mjs - flow phase 3 fix round, the Portal's
// part of M2 (15 Oct 2026): no screen makes, joins or lists an old-style
// journey (lumen.automation) any more.
//
//   (a) SPARK -> Campaigns -> New campaign -> Suggestions -> Accept: LUMEN
//       POST /api/v1/il/suggestions/:id/accept (services/flows/acceptSuggestion.js)
//       answers { data: { flow_id, name, refused: [{ position, step_type,
//       reason }], enroll_error, ... } }; the panel opens that flow in the one
//       builder and says any step left out and a person not added.
//   (b) Settings -> Responder -> Which sequence: the business's switched-on
//       SPARK journeys from platform-api GET /me/flows?tag=spark, stored as
//       default_journey_flow_id, never LUMEN's old `journeys` list.
//   (c) no Portal screen calls LUMEN's deleted /api/v1/automations or
//       /api/v1/automation-steps.
//
// Mutations (one per guard, each turned this file red and was restored):
//   A1 acceptAnswer reads only the bare answer (no data envelope)  -> "the accept answer" RED
//   A2 refusedNotice says nothing                                 -> "left-out steps and a person not added" RED
//   A5 acceptNotice drops LUMEN's enroll_error                    -> "left-out steps and a person not added" RED
//   A3 sequenceChoices offers paused journeys                     -> "only switched-on journeys" RED
//   A6 sequenceChoices compares ids by their letters' case        -> "a GUID in capitals" RED
//   A4 the panel opens no builder (opened never set)              -> "the panel opens the journey" RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stripComments, screenWords } from "./helpers/screenWords.mjs";
import { ACCEPT_QUESTION, acceptAnswer, acceptFailureWords, acceptNotice, refusedNotice } from "../src/lib/suggestionAccept.ts";
import { sequenceChoices, storedSequence } from "../src/lib/responderSequence.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const code = (rel) => stripComments(read(rel));
const panel = code("src/components/spark/SparkSuggestionsPanel.tsx");
const composer = code("src/components/spark/SparkCampaignComposerModal.tsx");
const responder = code("src/pages/settings/ResponderSettingsPage.tsx");
const builder = code("src/components/flows/FlowBuilderModal.tsx");

describe("(a) accepting a suggestion makes a journey and opens it in the one builder", () => {
  test("the accept answer: bare or under data, its flow, its name and what was left out", () => {
    assert.deepEqual(acceptAnswer({ flow_id: "f-1", name: "Warming lead", refused: [] }), { flowId: "f-1", name: "Warming lead", refused: [], enrollError: null });
    assert.deepEqual(acceptAnswer({ data: { suggestion_id: 4, flow_id: "f-2", name: "Hot lead", refused: [{ position: 2, step_type: "task_call", reason: "A call task cannot run in a flow." }],
      switched_on: false, status: "paused", enroll_error: "The flow was made switched off, so nobody was added yet." } }),
      { flowId: "f-2", name: "Hot lead", refused: ["A call task cannot run in a flow."], enrollError: "The flow was made switched off, so nobody was added yet." });
    assert.deepEqual(acceptAnswer({ data: { flow_id: "f-3", refused: [{ step_type: "task_call", message: "A call task has no step on the one engine." }, { step_type: "update_field" }, {}] } }).refused,
      ["A call task has no step on the one engine.", 'A "update field" step']);
    assert.equal(acceptAnswer({ data: { automation_id: 12 } }), null, "an old-style answer opens nothing");
    assert.equal(acceptAnswer(null), null);
  });

  test("left-out steps and a person not added are said over the builder; all in says nothing", () => {
    assert.equal(refusedNotice([]), null);
    assert.equal(acceptNotice({ refused: [], enrollError: null }), null);
    assert.equal(acceptNotice({ refused: ["A call task cannot run in a flow."], enrollError: "Nobody was added yet." }),
      "Nobody was added yet. One suggested step was left out, because a journey cannot take it: A call task cannot run in a flow. Add a step in its place if you need one.");
    assert.equal(refusedNotice(["A call task step"]), "One suggested step was left out, because a journey cannot take it: A call task step. Add a step in its place if you need one.");
    assert.match(refusedNotice(["a", "b"]), /^2 suggested steps were left out/);
  });

  test("the panel opens the journey: accept -> acceptAnswer -> the one builder with the notice; closing it closes the composer", () => {
    assert.match(panel, /const made = acceptAnswer\(await post<unknown>\(`\/api\/v1\/il\/suggestions\/\$\{id\}\/accept`, \{\}\)\);/);
    assert.match(panel, /setOpened\(\{ \.\.\.made, suggestionId: id \}\);/);
    assert.match(panel, /<FlowBuilderModal open flowId=\{opened\.flowId\} eyebrow="SPARK · Workflow" product="spark" noun="workflow"\s+notice=\{acceptNotice\(opened\)\}/);
    assert.match(panel, /setError\(acceptFailureWords\(sparkErrorBody\(err\)\)\);/, "a refusal shows LUMEN's sentence, not the raw body");
    assert.match(panel, /onAccepted\?\.\(o\.flowId, o\.suggestionId\)/);
    assert.match(panel, /if \(!confirm\(ACCEPT_QUESTION\)\) return;/);
    assert.doesNotMatch(panel, /automation_id|automationId|create an automation/);
    assert.match(composer, /<SparkSuggestionsPanel\s+contactId=\{contactId\}\s+onAccepted=\{\(\) => \{\s+onClose\(\);/);
    assert.match(builder, /\{notice && <div role="status" className=\{`border-b px-4 py-2 text-sm \$\{TONE\.warn\.box\} \$\{TONE\.warn\.border\}`\} data-flow-notice>\{notice\}<\/div>\}/);
  });

  test("a refused accept says LUMEN's sentence; anything else says try again", () => {
    assert.equal(acceptFailureWords({ error: "nothing_to_make", message: "None of this suggestion's steps can run in a flow, so nothing was made.", refused: [] }),
      "None of this suggestion's steps can run in a flow, so nothing was made.");
    assert.match(acceptFailureWords(null), /still open\. Try again in a minute\.$/);
  });

  test("the question before accepting says what happens, in plain words", () => {
    assert.match(ACCEPT_QUESTION, /makes a journey/);
    assert.doesNotMatch(ACCEPT_QUESTION, /automation|enroll|tenant/i);
  });
});

describe("(b) the Responder's Which sequence lists switched-on SPARK journeys", () => {
  const flows = [
    { flow_id: "b", name: "Welcome", status: "active" },
    { flow_id: "a", name: "After a quote", status: "active" },
    { flow_id: "c", name: "Old win-back", status: "paused" },
  ];

  test("only switched-on journeys, by name; the stored one is shown even when paused or gone", () => {
    assert.deepEqual(sequenceChoices(flows, null), [{ value: "a", label: "After a quote" }, { value: "b", label: "Welcome" }]);
    assert.deepEqual(sequenceChoices(flows, "c").at(-1), { value: "c", label: "Old win-back (paused, so nobody is added)" });
    assert.deepEqual(sequenceChoices(flows, "zzz").at(-1), { value: "zzz", label: "A journey that is gone (nobody is added)" });
    assert.equal(sequenceChoices(flows, "a").length, 2, "a stored switched-on journey is not listed twice");
    assert.deepEqual(sequenceChoices([], null), []);
  });

  test("a GUID in capitals (platform-api) and the same in small letters (LUMEN) are one journey", () => {
    const up = [{ flow_id: "0B8F2A4E-1111-4222-8333-444455556666", name: "Welcome", status: "active" }];
    assert.deepEqual(sequenceChoices(up, "0b8f2a4e-1111-4222-8333-444455556666"), [{ value: "0b8f2a4e-1111-4222-8333-444455556666", label: "Welcome" }],
      "the stored journey is the listed one, not a second 'gone' row");
    assert.equal(storedSequence("0B8F2A4E-1111-4222-8333-444455556666"), "0b8f2a4e-1111-4222-8333-444455556666");
    assert.equal(storedSequence(null), "");
  });

  test("the page reads GET /me/flows?tag=spark and stores default_journey_flow_id; LUMEN's old journeys list is gone", () => {
    assert.match(responder, /flowsApi\.list\('spark'\)/);
    assert.match(responder, /value=\{storedSequence\(c\.default_journey_flow_id\)\}/);
    assert.match(responder, /save\(\{ default_journey_flow_id: e\.target\.value \|\| null \}\)/);
    assert.match(responder, /sequenceChoices\(flows \|\| \[\], c\.default_journey_flow_id\)/);
    assert.doesNotMatch(responder, /default_journey_automation_id|data\.journeys|journeys:/);
    assert.match(responder, /disabled=\{!c\.enabled \|\| !c\.journey_enrol_enabled \|\| flows === null\}/, "an unread list cannot be changed");
  });

  test("words: plain, no account-record word, American spelling", () => {
    const words = [...screenWords(read("src/pages/settings/ResponderSettingsPage.tsx")), ACCEPT_QUESTION, refusedNotice(["x"])];
    assert.ok(words.some((w) => w.includes("You have no SPARK journeys switched on yet")), "the extractor sees the page's words");
    assert.deepEqual(words.filter((w) => /\btenant\b|lumen\.automation|automation_id/i.test(w)), []);
    assert.equal(/\benquir/i.test(words.join(" ")), false);
  });
});

describe("(c) no screen calls the deleted legacy journey API", () => {
  test("nothing under src/ names /api/v1/automations or /api/v1/automation-steps outside a comment", () => {
    const hits = [];
    const walk = (dir) => {
      for (const name of readdirSync(dir)) {
        const p = path.join(dir, name);
        if (statSync(p).isDirectory()) { walk(p); continue; }
        if (!/\.(ts|tsx|js|mjs)$/.test(name)) continue;
        const rel = path.relative(ROOT, p).replace(/\\/g, "/");
        if (/\/api\/v1\/automation(s\b|-steps)/.test(stripComments(read(rel)))) hits.push(rel);
      }
    };
    walk(path.join(ROOT, "src"));
    assert.deepEqual(hits, []);
  });
});
