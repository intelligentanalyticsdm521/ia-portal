// test/agent-write-now-month.test.mjs - Write now on a role whose Schedule
// writes a month (Brandon 31 Oct 2026: "if it's full month plan the full
// month"). arion-api's POST /arion/agents/run answers a monthly role with the
// month plan's own sentence (routes/arion/agents.js: { data: { month: true,
// words } }); the role page's Write now shows it as it is, as a success. A
// weekly role's answer (the tick's results) reads exactly as before.
import { test } from "node:test";
import assert from "node:assert/strict";
import { runResult, runNowCall } from "../src/lib/team.ts";

const PLANNED = "Planned 3 pieces for December 2026. Their drafts are being written one at a time and wait for you in Needs you.";
const ALREADY = "December 2026 is already planned and written. Its drafts are in Needs you.";

test("a monthly role's Write now answer is the month plan's sentence, shown as a success", () => {
  assert.deepEqual(runResult({ data: { month: true, words: PLANNED } }), { ok: true, words: PLANNED });
  assert.deepEqual(runResult({ data: { month: true, words: ALREADY } }), { ok: true, words: ALREADY });
});

test("a weekly role's Write now answer reads as before, and both roles call the same route", () => {
  assert.deepEqual(runResult({ data: { ran: 1, results: [{ tenantId: "T", drafted: 2 }], productOff: { skipped: [] } } }), { ok: true, words: "It has had a look and wrote 2 things for you. They're in Needs you." });
  for (const role of ["arion.blog", "arion.social"]) assert.deepEqual(runNowCall(role), { source: "arion", path: "/arion/agents/run", body: { job_key: role }, asksBrief: false });
});
