// test/agents-phaseB-minors-portal.test.mjs - the Portal's part of the phase B
// minors (the round-3 verdict and the dev clicks, 16 Oct 2026):
//
//   EXECUTED (pure): lib/askArgus.ts (the refusal while ARGUS is not switched
//   on carries the cards' contact line; the data suggestions hide while ARGUS
//   is off, the tour and "I'm stuck" stay) and lib/roleCard.ts (a door role
//   offers Open the steps once its flow exists; a role with a flow says the
//   start in its steps wins over its usual timing).
//   SOURCE-PINNED (React): Ask ARGUS reads ARGUS's switch-on and shows
//   quickStartsFor; the agent page uses offersSteps and roleNextRunWords.
//
// MUTATIONS: node scripts/dev/argus-team-mutation-check.mjs (P24-P27 must say RED).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import { QUICK_STARTS, quickStartsFor, argusIsOff, researchFailure, ARGUS_OFF_WORDS } from "../src/lib/askArgus.ts";
import { offersSteps, roleNextRunWords, BUILDER_START_WINS } from "../src/lib/roleCard.ts";
import { SWITCH_ON_CONTACT_WORDS } from "../src/lib/team.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

/* ── Ask ARGUS while ARGUS is not switched on ───────────────────────────── */

test("MUTATION guard: the refusal while ARGUS is not switched on carries the contact line the cards use", () => {
  assert.equal(SWITCH_ON_CONTACT_WORDS, "Switch it on under Settings -> AI and agent usage. A platform's Business plan includes its own agent.");
  const lumen = researchFailure(new Error('SPARK API 403: {"error":{"code":"agent_not_switched_on","message":"ARGUS is not switched on for this business.","status":403}}'));
  assert.deepEqual(lumen, { words: `ARGUS is not switched on for this business. ${SWITCH_ON_CONTACT_WORDS}`, tone: "warn" });
  const bare = researchFailure(new Error('LUMEN API 403: {"error":"agent_not_switched_on"}'));
  assert.deepEqual(bare, { words: `${ARGUS_OFF_WORDS} ${SWITCH_ON_CONTACT_WORDS}`, tone: "warn" }, "no sentence from the server: ours, with the contact line");
  // Research not in the plan is a different refusal: no contact line.
  const plan = researchFailure(new Error('SPARK API 403: {"error":{"code":"not_in_plan","message":"Research needs ARGUS Pro.","status":403}}'));
  assert.deepEqual(plan, { words: "Research needs ARGUS Pro.", tone: "warn" });
});

test("MUTATION guard: while ARGUS is off the data suggestions hide; the tour and I'm stuck stay", () => {
  assert.deepEqual(quickStartsFor(true).map((q) => q.label), ["Take a tour", "I'm stuck"]);
  assert.deepEqual(quickStartsFor(false).map((q) => q.label), QUICK_STARTS.map((q) => q.label));
  assert.equal(QUICK_STARTS.filter((q) => q.data).length, 3, "the three that ARGUS answers over the business's data");
});

test("MUTATION guard: ARGUS counts as off only when the plan answer says its switch-on is not bought", () => {
  assert.equal(argusIsOff({ bought: false, allowed: false }), true);
  assert.equal(argusIsOff({ bought: true, allowed: true }), false);
  assert.equal(argusIsOff({ allowed: false }), true, "a catalog entry's refusal reads as not bought");
  assert.equal(argusIsOff({ bought: false, allowed: false, trial_ends_at: "2099-01-01T00:00:00Z" }), false, "on its trial");
  assert.equal(argusIsOff(null), false, "nothing read is never off");
  assert.equal(argusIsOff({ allowed: null }), false, "not decided is never off");
});

test("Ask ARGUS reads ARGUS's switch-on as the agent pages do and shows quickStartsFor", () => {
  const page = read("src/pages/argus/AskArgusPage.tsx");
  // 11 Nov 2026: Ask IDA's full page also reads which products the business has (a request for one it lacks).
  assert.match(page, /const \{ payload, isLockedOnRail \} = useProductAccess\(location\.pathname\);/);
  assert.match(page, /const argusOff = argusIsOff\(payload\?\.agents\?\.argus \|\| featuresOf\(payload\)\?\.\[AGENT_FEATURE_KEY\.argus\] \|\| null\);/);
  assert.match(page, /\{quickStartsFor\(argusOff\)\.map\(\(q\) => \(/);
  assert.doesNotMatch(page, /\{QUICK_STARTS\.map/, "never every suggestion whatever ARGUS's switch");
});

/* ── the role card ──────────────────────────────────────────────────────── */

const door = (over = {}) => ({ job_key: "oliver.outreach", state: "live", setting_home: "door", enabled: null, trigger_words: "When a quote or invoice is sent", ...over });

test("MUTATION guard: a door role offers Open the steps once its flow exists, never before", () => {
  assert.equal(offersSteps(door({ flow: { flow_id: "f-1", status: "active" } })), true);
  assert.equal(offersSteps(door({ flow: null })), false, "no flow yet: switched in OLIVER first");
  assert.equal(offersSteps(door({ state: "planned", flow: { flow_id: "f-1" } })), false);
  assert.equal(offersSteps({ state: "live", setting_home: "team" }), true, "a platform role finds its flow by its setting");
  assert.equal(offersSteps({ state: "live", setting_home: "none", flow: { flow_id: "f-1" } }), false);
});

test("MUTATION guard: a role with a flow says the start in its steps wins over its usual timing", () => {
  const now = Date.parse("2026-10-16T12:00:00Z");
  const weekly = { state: "live", enabled: true, trigger_words: "Every Monday morning" };
  assert.equal(roleNextRunWords({ ...weekly, flow: { flow_id: "f-2" } }, now), `Next run: every Monday morning, ${BUILDER_START_WINS}.`);
  assert.equal(roleNextRunWords(weekly, now), "Next run: every Monday morning", "no flow: the usual timing alone");
  assert.equal(roleNextRunWords({ ...weekly, enabled: false, flow: { flow_id: "f-2" } }, now), "Off: it does nothing until you switch it on.");
  assert.match(roleNextRunWords({ ...weekly, next_run_at: "2026-10-19T14:00:00Z", flow: { flow_id: "f-2" } }, now), /^Next run: Mon, Oct 19, [^,]+$/, "a real next run from the server is said as it is");
  assert.equal(roleNextRunWords(door({ flow: { flow_id: "f-3" } }), now), `Next run: when a quote or invoice is sent, ${BUILDER_START_WINS}.`);
});

test("the role page offers the steps through offersSteps, and When it writes says the schedule, its next run and what it writes", () => {
  // 31 Oct 2026 (SCOPE_ARGUS_NAVIGATION): the card is the role page; its next run is the banner's When it writes.
  const page = read("src/pages/argus/ArgusAgentPage.tsx");
  assert.match(page, /\{offersSteps\(job\) && \(\s*<button type="button" onClick=\{\(\) => void openSteps\(\)\}/);
  assert.match(page, /const when = whenItWrites\(job, roleKey\);/);
  assert.match(page, /when=\{when\}/);
});

test("MUTATION guard: a door save that OLIVER changed (more than three reminder days) says OLIVER's sentence after Saved", () => {
  const page = read("src/pages/argus/ArgusAgentPage.tsx");
  assert.match(page, /const said = typeof next\?\.notice === "string" \? next\.notice\.trim\(\) : "";\n\s+if \(said\) \{ setNotice\(`\$\{done\} \$\{said\}`\); return; \}/);
  assert.match(read("src/components/agents/types.ts"), /notice\?: string \| null;/);
});
