// test/agent-holds.test.mjs - a held role is never a success (verdict M8, 15 Oct 2026).
//
// oliver-api lib/team/agentGate.js holds OLIVER's Customer Outreach and
// Scheduling while OLIVER is not switched on for the business (or the plan
// answer can't be read). Before this, Run it now on a held role came back
// green ("It has had a look and there was nothing to do.") and the button was
// offered. Pinned here:
//   - EXECUTED (pure, src/lib/team.ts and doors.ts): runResult / runFailure on
//     the held answers oliver-api sends (heldCycle, with and without the
//     envelope, and inside a tick), canRunNow with a hold, the hold readers
//     (meta.hold, meta.holds, agents[].held), the card's words with the
//     contact line, and the doors read from platform-api's view only
//   - SOURCE-PINNED (React): the card passes the hold to canRunNow and draws
//     it; Needs you, History and ARGUS -> Workflows say the hold above the
//     list; the hook reads meta.holds; a held Run it now is the warn tone
//
// MUTATIONS: node scripts/dev/argus-team-mutation-check.mjs (H1-H20 must say RED).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import {
  runResult, canRunNow, holdOf, isHeldRun, holdsFromMeta, holdsFromSettings, mergeHolds, holdLine, roleHold,
  cardHoldWords, agentOfHold, RUN_NOTHING_WORDS, SWITCH_ON_CONTACT_WORDS, HOLD_NOT_BOUGHT_WORDS, HOLD_UNCONFIRMED_WORDS,
} from "../src/lib/team.ts";
import { roleDoors, doorLabel } from "../src/components/argus/team/doors.ts";

const SRC = path.join(process.cwd(), "src");
const read = (rel) => readFileSync(path.join(SRC, rel), "utf8");

// oliver-api lib/team/agentGate.js GATE_WORDS, word for word.
const NOT_BOUGHT = "OLIVER is not switched on for this business.";
const UNCONFIRMED = "I couldn't confirm OLIVER is switched on for this business just now, so nothing was done. I'll ask again on the next run.";

// oliver-api lib/team/agentGate.js heldCycle, as POST /qtc-agent/run and POST /fieldops-agent/run answer it.
const heldQtc = {
  runId: null, status: "held", outcome: "agent_not_switched_on", drafted: 0, alerts: [],
  hold: { role: "oliver.outreach", reason: "agent_not_bought", words: NOT_BOUGHT, retry: false },
};
const heldFieldops = {
  runId: null, status: "held", outcome: "plan_unconfirmed", suggestions: 0, alerts: [],
  hold: { role: "oliver.scheduling", reason: "plan_unconfirmed", words: UNCONFIRMED, retry: true },
};

/* -- Run it now on a held role ----------------------------------------- */

test("a held Customer Outreach run is a hold in the warn tone, never the green 'nothing to do'", () => {
  for (const out of [heldQtc, { data: heldQtc }]) {
    const r = runResult(out);
    assert.deepEqual(r, { ok: false, words: NOT_BOUGHT, tone: "warn" });
    assert.notEqual(r.words, RUN_NOTHING_WORDS);
  }
});

test("a held Scheduling run (the plan couldn't be read) says so, ok false, warn tone", () => {
  assert.deepEqual(runResult({ data: heldFieldops }), { ok: false, words: UNCONFIRMED, tone: "warn" });
});

test("a held run whose hold can't be shown still holds, with the plain sentence for its outcome", () => {
  assert.deepEqual(runResult({ status: "held", outcome: "agent_not_switched_on", drafted: 0, hold: null }),
    { ok: false, words: HOLD_NOT_BOUGHT_WORDS, tone: "warn" });
  assert.deepEqual(runResult({ outcome: "plan_unconfirmed", suggestions: 0 }),
    { ok: false, words: HOLD_UNCONFIRMED_WORDS, tone: "warn" }, "the outcome alone is a hold");
  assert.equal(isHeldRun({ status: "held" }), true);
  assert.equal(isHeldRun({ status: "success", outcome: "drafted" }), false);
});

test("inside a tick: a held business is a failure line (runFailure), never counted as 'nothing to do'", () => {
  const tick = { results: [{ ...heldQtc }] };
  assert.deepEqual(runResult(tick), { ok: false, words: NOT_BOUGHT, tone: "warn" });
  // One held, one that failed: rose (no warn tone), both said.
  const mixed = runResult({ results: [{ ...heldQtc }, { status: "failed", outcome: "failed" }] });
  assert.equal(mixed.ok, false);
  assert.equal(mixed.tone, undefined);
  assert.match(mixed.words, /OLIVER is not switched on for this business\./);
});

/* -- the button -------------------------------------------------------- */

test("canRunNow is false while the role is held, whatever else says yes", () => {
  const ok = { hasRunRoute: true, isOn: true, paused: false, halted: false, problem: null };
  assert.equal(canRunNow(ok), true);
  assert.equal(canRunNow({ ...ok, held: null }), true);
  assert.equal(canRunNow({ ...ok, held: holdOf(heldQtc.hold) }), false);
  assert.equal(canRunNow({ ...ok, held: true }), false);
  assert.equal(canRunNow({ ...ok, problem: NOT_BOUGHT }), false, "the role's 'not switched on' problem line keeps it off too");
});

/* -- reading the holds ------------------------------------------------- */

test("holdOf reads oliver-api's hold; a not-bought hold is a switch-on to ask for, an unconfirmed one is not", () => {
  assert.deepEqual(holdOf(heldQtc.hold), { role: "oliver.outreach", words: NOT_BOUGHT, notBought: true });
  assert.deepEqual(holdOf(heldFieldops.hold), { role: "oliver.scheduling", words: UNCONFIRMED, notBought: false });
  assert.equal(holdOf(null), null);
  assert.equal(holdOf([]), null);
  assert.deepEqual(holdOf({ reason: "agent_not_bought", words: "{bad}" }, "oliver.outreach"),
    { role: "oliver.outreach", words: HOLD_NOT_BOUGHT_WORDS, notBought: true }, "an unshowable sentence is replaced, the hold stays");
});

test("the lists' holds: meta.hold (queue, suggestions, runs) and meta.holds (/agents/activity), each once", () => {
  assert.deepEqual(holdsFromMeta({ total: 0, hold: heldQtc.hold }).map((h) => h.role), ["oliver.outreach"]);
  assert.deepEqual(holdsFromMeta({ hold: null }), []);
  const both = holdsFromMeta({ holds: [heldQtc.hold, { ...heldQtc.hold, role: "oliver.scheduling" }, heldQtc.hold] });
  assert.deepEqual(both.map((h) => h.role), ["oliver.outreach", "oliver.scheduling"]);
  assert.equal(holdLine(both), NOT_BOUGHT, "two roles held for one reason: one sentence");
  assert.equal(holdLine([]), null);
  assert.equal(holdLine(mergeHolds(both, [holdOf(heldFieldops.hold)])), `${NOT_BOUGHT} ${UNCONFIRMED}`);
  assert.equal(agentOfHold(both[0]), "oliver");
});

test("GET /agents/settings agents[].held: each OLIVER agent row's hold, under its role", () => {
  const agents = [
    { key: "qtc", held: { ...heldQtc.hold, role: undefined } },
    { key: "fieldops", held: null },
    { key: "oversight" },
  ];
  assert.deepEqual(holdsFromSettings(agents), [{ role: "oliver.outreach", words: NOT_BOUGHT, notBought: true }]);
  assert.deepEqual(roleHold("oliver.outreach", agents), { role: "oliver.outreach", words: NOT_BOUGHT, notBought: true });
  assert.deepEqual(roleHold("oliver.quote_payment_followups", agents)?.role, "oliver.outreach", "an old key reads as its role");
  assert.equal(roleHold("oliver.scheduling", agents), null);
  assert.equal(roleHold("arion.blog", agents), null);
  // No settings row: a list's hold for the role still counts.
  assert.equal(roleHold("oliver.scheduling", null, [holdOf(heldFieldops.hold)])?.words, UNCONFIRMED);
});

test("the card says why it is held, with the contact line when it is a switch-on to ask for", () => {
  assert.equal(cardHoldWords({ problem: null }, holdOf(heldQtc.hold)), `${NOT_BOUGHT} ${SWITCH_ON_CONTACT_WORDS}`);
  assert.equal(cardHoldWords({ problem: null }, holdOf(heldFieldops.hold)), UNCONFIRMED, "it asks again by itself: no contact line");
  assert.equal(cardHoldWords({ problem: "OLIVER is not switched on for this business" }, null), SWITCH_ON_CONTACT_WORDS,
    "platform-api's problem line already says why: the contact line goes under it");
  assert.equal(cardHoldWords({ problem: null }, null), null);
  assert.equal(cardHoldWords({ problem: "It can't read its job description." }, null), null);
});

/* -- the doors come from platform-api's view (replace means delete) ------ */

test("Customer Outreach's doors are the view's list; the Portal adds none of its own", () => {
  const qtc = { kind: "oliver_agent", section: "qtc" };
  const ask = { kind: "oliver_rule", rule_key: "review_request_after_job", name: "Review asks after a job" };
  assert.deepEqual(roleDoors({ job_key: "oliver.outreach", door: qtc }), [qtc], "only the door the server sent");
  assert.deepEqual(roleDoors({ job_key: "oliver.outreach", door: qtc, doors: [qtc, ask, qtc] }), [qtc, ask]);
  assert.equal(doorLabel({ kind: "oliver_rule", rule_key: "review_request_after_job", name: "A part named by the server" }), "A part named by the server");
  assert.equal(doorLabel(qtc), "Quote and invoice follow-ups");
  const doorsSrc = read("components/argus/team/doors.ts");
  assert.doesNotMatch(doorsSrc, /ABSORBED_DOORS/, "the Portal's copy of the review-ask door is deleted");
});

/* -- the screens (React, source-pinned) --------------------------------- */

test("the role page passes the hold to canRunNow and draws it in the warn tone on its banner card", () => {
  // 31 Oct 2026 (SCOPE_ARGUS_NAVIGATION): the role card is the role page's banner card.
  const page = read("pages/argus/ArgusAgentPage.tsx");
  const banner = read("components/argus/team/RoleBanner.tsx");
  assert.match(page, /canRunNow\(\{[^}]*held: held \|\| null \}\)/);
  assert.match(page, /const holdWords = job \? cardHoldWords\(job, held \|\| null\) : null;/);
  assert.match(page, /\{holdWords && <StatusLine tone="warn" data="hold">\{holdWords\}<\/StatusLine>\}/);
  assert.match(banner, /export function StatusLine[\s\S]*?tone === "warn" \? `\$\{TONE\.warn\.border\} \$\{TONE\.warn\.box\}`[\s\S]*?role="status" data-role-status=\{data\}/);
});

test("the OLIVER page: a held run is the warn tone, each card gets its hold, Needs you and History say it", () => {
  const page = read("pages/argus/ArgusAgentPage.tsx");
  assert.match(page, /else if \(result\.tone === "warn"\) setPageHold\(result\.words\);/);
  assert.match(page, /\{pageHold && \(\s*<div className=\{`[^`]*TONE\.warn\.box/);
  assert.match(page, /const held = job \? roleHold\(job\.job_key, settings\.oliver\?\.agents, myHolds\) : null;/);
  assert.match(page, /mergeHolds\(holdsFromSettings\(settings\.oliver\?\.agents\), needs\.holds\)/);
  assert.match(page, /holds=\{myHolds\}/);
  assert.match(page, /\{heldLine && \(\s*<div[^>]*data-history-hold>/);
});

test("Needs you reads /agents/activity's meta.holds and says them above the list", () => {
  const hook = read("hooks/useNeedsYou.ts");
  assert.match(hook, /held\.push\(\.\.\.holdsFromMeta\(payload\?\.meta\)\);/);
  assert.match(hook, /setHolds\(mergeHolds\(held\)\);/);
  const list = read("components/argus/team/NeedsYouList.tsx");
  assert.match(list, /\{held && \(\s*<div className=\{`[^`]*TONE\.warn\.box[^`]*`\} role="status" data-needs-hold>/);
  const workflows = read("pages/argus/ArgusWorkflowsPage.tsx");
  assert.match(workflows, /holds=\{needs\.holds\}/);
});
