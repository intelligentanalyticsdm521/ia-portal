// test/argus-plan-setup-1210.test.mjs - D-ARION-SOCIAL-PLAN-SETUP-POINTER (DEV click test, 10 Dec 2026).
//
// Settings > IDA > Agents > Social > Plan > Plan next month said "Set ARION up first (Set up ARION at the top of this
// page)" and the page had no control by that name. The business really has no Social Playbook (the check is right), so
// the Plan tab now says so in its own words with a Set up ARION button right under it, which opens the role's setup
// questions (the same ArionSetupPanel as How it learns your business > Answer a few questions).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PLAN_SETUP_WORDS, planNeedsSetup } from "../src/lib/roleBanner.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

test("S1 planNeedsSetup knows ARION's no-Playbook refusals and nothing else", () => {
  assert.equal(planNeedsSetup({ status: 409, body: { error: { code: "NO_PLAYBOOK", message: "x", status: 409 } } }), true);
  assert.equal(planNeedsSetup({ status: 409, body: { error: "arion_not_set_up" } }), true);
  assert.equal(planNeedsSetup({ status: 409, body: { error: { code: "PLAN_EXISTS" } } }), false);
  assert.equal(planNeedsSetup({ status: 500, body: { error: { code: "NO_PLAYBOOK" } } }), false);
  assert.equal(planNeedsSetup(new Error("ARION API 409")), false);
  assert.equal(planNeedsSetup(null), false);
});

test("S2 the words name the role and the button the page really has", () => {
  assert.match(PLAN_SETUP_WORDS.line("ARION - Social"), /^ARION - Social isn't set up yet/);
  assert.match(PLAN_SETUP_WORDS.line("Social Media"), /Nothing was planned/);
  assert.equal(PLAN_SETUP_WORDS.button, "Set up ARION");
  assert.doesNotMatch(Object.values(PLAN_SETUP_WORDS).map((w) => (typeof w === "function" ? w("x") : w)).join(" "), /at the top of this page/);
});

test("S3 the Plan tab draws Set up ARION under the refusal, and the role page opens its setup questions from it", () => {
  const panel = read("src/components/argus/knowledge/ContentPlanPanel.tsx");
  assert.match(panel, /if \(planNeedsSetup\(err\)\) setNeedsSetup\(true\)/);
  assert.match(panel, /data-plan-needs-setup/);
  assert.match(panel, /onSetup\(\); \}\}[^>]*data-plan-setup>\{PLAN_SETUP_WORDS\.button\}/);
  const page = read("src/pages/argus/ArgusAgentPage.tsx");
  assert.match(page, /<ContentPlanPanel[\s\S]{0,400}onSetup=\{offersSetup\(roleKey, standing\) \? \(\) => \{ setSetup\("interview"\);/);
  assert.match(page, /scrollIntoView/);
});
