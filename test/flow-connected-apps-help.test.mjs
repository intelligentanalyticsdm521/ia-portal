// Gate B for connected apps in workflows (25 Nov 2026): the How To section "Steps: add a connected
// app to a workflow", its troubleshooting step, and what IDA Basic answers.
//
// The screens are behind VITE_WORKFLOW_CONNECTED_APPS (off in production), so the How To words are
// in the Help only when the switch is on. Both sides are held here:
//   ON  (dev, the test runner)  the section and the troubleshooting step are there, worded from
//                               the screen's own words; IDA Basic answers the three questions
//   OFF (a production build)    not one of those words is in the How To: an owner is never told to
//                               press a chip that is not on their screen
//
// The three questions are in the shared bank too (test/fixtures/ida-basic-questions.json, graded by
// test/ida-basic-checker.test.mjs), with the meaning model's answers for them written by LUMEN's
// scripts/ida-basic-meaning-near.js into test/fixtures/ida-basic-meaning-near.json (same vectors,
// corpus 5ac09e3b: three keys added, none changed). They are graded here as well so this file
// fails on its own when the section is renamed.
//
// MUTATION RUN (edit -> this file -> restore):
//   H1 argus-basics.ts: CONNECTED_APP_SECTIONS built with `true ?` instead of the switch -> "behind the same switch" and OFF RED
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundleForDom } from "./helpers/domBundle.mjs";
import { grade } from "../scripts/ida-basic-eval.mjs";
import { TOPIC } from "../src/help/howto/argus-basics.ts";
import { LIBRARY_CHIPS } from "../src/lib/flowConnectedApps.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const HEADING = "Steps: add a connected app to a workflow";
const SECTION_ID = "argus-basics#steps-add-a-connected-app-to-a-workflow";
const TROUBLE = "Troubleshooting: workflows and automations";

test("ON: ARGUS basics has the How To section, opening Workflows, with the steps in the order an owner does them", () => {
  const s = TOPIC.sections.find((x) => x.heading === HEADING);
  assert.ok(s, "the section is in the How To");
  assert.deepEqual(s.open, { label: "Open Workflows", route: "/app/services/argus_workflows" });
  assert.equal(s.steps.length, 8);
  assert.match(s.steps[0], /^Open Automations & Integrations → Workflows → Workflows /, "it starts from the left rail");
  assert.match(s.steps.at(-1), /Switch on starts the workflow once the app is connected\./);
  assert.ok(s.asks.length >= 8, "the ways an owner asks for it");
});

test("ON: the steps use the screen's own words (the chips, Dynamic content, Connection, Change, Check again, Outputs)", () => {
  const words = TOPIC.sections.find((x) => x.heading === HEADING).steps.join(" ");
  for (const chip of LIBRARY_CHIPS) assert.ok(words.includes(chip.label), `the ${chip.label} chip is named as the screen names it`);
  const builder = read("src/components/flows/FlowBuilderModal.tsx");
  const lib = read("src/lib/flowConnectedApps.ts");
  for (const [said, where, src] of [["Dynamic content", "the field's button", read("src/components/flows/FlowConditionEditors.tsx")], ["Check again", "the step", builder], ["Connection", "the row's label", lib], ["Change", "the row's link", lib], ["Not set up yet", "the app's state", lib], ["Outputs", "the step's line", lib], ["Starts: ", "a start's row", lib]]) {
    assert.ok(words.includes(said.trim()), `the How To says ${said}`);
    assert.ok(src.includes(said), `${said} is ${where} on the screen`);
  }
  assert.ok(!/[–—]/.test(words), "no em or en dashes");
  assert.ok(!/tenant/i.test(words));
});

test("ON: the troubleshooting section has the step for a connected app's step, before the ticket step", () => {
  const t = TOPIC.sections.find((x) => x.heading === TROUBLE);
  const i = t.steps.findIndex((x) => x.startsWith("A step for a connected app won't switch on:"));
  assert.ok(i >= 0, "the step is there");
  assert.ok(i < t.steps.length - 1, "the ticket stays the last step");
  assert.match(t.steps.at(-1), /^Still not fixed\?/);
  assert.match(t.steps[i], /press Check again and Switch on/);
});

test("ON: IDA Basic answers the three questions (the checker's grading)", () => {
  const DEPS = { index: JSON.parse(read("src/help/helpIndex.json")), features: null, flowNames: [], business: "Intelligent Analytics" };
  for (const item of [
    { q: "how do I add QuickBooks to a workflow", intent: "howto", expect: SECTION_ID },
    { q: "how do I use an outside app as a step in a workflow", intent: "howto", expect: SECTION_ID },
    { q: "I'm having problems with a connected app step in my workflow", intent: "troubleshoot", expect: "trouble:workflows" },
  ]) {
    const g = grade(item, DEPS);
    assert.equal(g.got, item.expect, item.q);
    assert.equal(g.ok, true, item.q);
  }
});

test("the How To words are behind the same switch as the screen", () => {
  const src = read("src/help/howto/argus-basics.ts");
  assert.match(src, /const CONNECTED_APP_SECTIONS: HowToSection\[\] = WORKFLOW_CONNECTED_APPS \? \[/);
  assert.match(src, /const CONNECTED_APP_TROUBLE: string\[\] = WORKFLOW_CONNECTED_APPS \? \[/);
  assert.match(src, /import \{ WORKFLOW_CONNECTED_APPS \} from "\.\.\/\.\.\/config\/featureFlags";/);
});

test("OFF (a production build, nothing set): the How To has no such section, no such troubleshooting step, and not a word about connected apps in a workflow", async () => {
  const off = await bundleForDom({ entry: `export { TOPIC } from "./src/help/howto/argus-basics.ts";`, env: { PROD: true } });
  assert.equal(off.TOPIC.sections.find((x) => x.heading === HEADING), undefined);
  const trouble = off.TOPIC.sections.find((x) => x.heading === TROUBLE);
  assert.ok(!trouble.steps.some((x) => /connected app/i.test(x)));
  assert.ok(!trouble.asks.some((x) => /connected app/i.test(x)));
  assert.equal(off.TOPIC.sections.length, TOPIC.sections.length - 1, "one section fewer, nothing else changed");
  assert.ok(!/press Connected apps|IDA products/.test(JSON.stringify(off.TOPIC.sections)), "the chip row is not named anywhere");
  // And set to on, a production build has it.
  const on = await bundleForDom({ entry: `export { TOPIC } from "./src/help/howto/argus-basics.ts";`, env: { PROD: true, VITE_WORKFLOW_CONNECTED_APPS: "on" } });
  assert.ok(on.TOPIC.sections.find((x) => x.heading === HEADING));
});
