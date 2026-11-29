// test/sales-authority.test.mjs — SPARK Sales Authority on the Deals page and in
// the proposal builder (Brandon's brief, 23 Oct 2026). The pure half
// (src/lib/salesAuthority.ts) is executed; the pages are source-pinned.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  AUTHORITY_KEYS, AUTHORITY_WORDS, OTHER, stateOf, isOn, lockWords, closeBody, asksReason, approvalChip, canDecide,
  sendAnswerWords, nextInTurn, stallHeadline, daysWords, historyWords, apiWords,
} from "../src/lib/salesAuthority.ts";

const ans = (states) => ({
  features: Object.fromEntries(Object.entries(states).map(([k, v]) => [k, { state: v, needs: v === "locked" ? "SPARK Sales Authority" : null }])),
  loss_reasons: ["Price too high", OTHER], win_reasons: ["Referred to us", OTHER], stall_rule: "",
});

test("a feature works only when LUMEN said on; locked names the plan; anything else is off", () => {
  const a = ans({ [AUTHORITY_KEYS.ai]: "on", [AUTHORITY_KEYS.reasons]: "locked", [AUTHORITY_KEYS.roundRobin]: "weird" });
  assert.equal(isOn(a, AUTHORITY_KEYS.ai), true);
  assert.equal(isOn(a, AUTHORITY_KEYS.reasons), false);
  assert.equal(stateOf(a, AUTHORITY_KEYS.roundRobin), "unchecked", "an unknown word is unchecked, never on");
  assert.equal(stateOf(null, AUTHORITY_KEYS.ai), "unchecked");
  assert.equal(lockWords(a, AUTHORITY_KEYS.reasons), "This comes with SPARK Sales Authority.");
  assert.equal(lockWords(a, AUTHORITY_KEYS.roundRobin), AUTHORITY_WORDS.unchecked);
});

test("MUTATION guard: isOn is true for 'on' only", () => {
  for (const v of ["locked", "unchecked", "ON", "true", "", undefined]) assert.equal(isOn(ans({ x: v }), "x"), false, String(v));
});

test("the close box: a loss reason is required, Other needs words, a win reason is optional", () => {
  assert.deepEqual(closeBody("lost", "", "", true), { error: AUTHORITY_WORDS.lossNeeded });
  assert.deepEqual(closeBody("lost", "Price too high", "", true), { body: { loss_reason: "Price too high" } });
  assert.deepEqual(closeBody("lost", OTHER, "", true), { error: AUTHORITY_WORDS.otherNeedsWords });
  assert.deepEqual(closeBody("lost", OTHER, " moved ", true), { body: { loss_reason: OTHER, loss_reason_other: "moved" } });
  assert.deepEqual(closeBody("won", "", "", false), { body: {} }, "no win reason is fine");
  assert.deepEqual(closeBody("won", "Referred to us", "", false), { body: { win_reason: "Referred to us" } });
  assert.equal(asksReason(ans({ [AUTHORITY_KEYS.reasons]: "on" })), true);
  assert.equal(asksReason(ans({ [AUTHORITY_KEYS.reasons]: "locked" })), false, "below Authority Won and Lost close straight away");
});

const st = (latest, extra = {}) => ({ hold_applies: true, you_approve: false, latest, ...extra });
const L = (o) => ({ approval_id: "a", status: "waiting", note: null, requested_by: "Rita", requested_at: null, decided_by: "Ann", decided_at: null, sent_at: null, for_this_version: true, ...o });

test("the builder's approval chip says where the proposal stands", () => {
  assert.equal(approvalChip(null), null);
  assert.equal(approvalChip({ hold_applies: false, you_approve: false, latest: null }), null, "not required: nothing");
  assert.equal(approvalChip(st(null)).label, "Needs approval");
  assert.equal(approvalChip(st(null, { you_approve: true })), null, "an approver sends straight away");
  assert.equal(approvalChip(st(L({}))).label, "Waiting for approval");
  assert.match(approvalChip(st(L({ status: "sent_back", note: "Fix the price" }))).detail, /Ann sent it back: Fix the price\. Change it/);
  assert.match(approvalChip(st(L({ status: "sent_back", note: "Fix the price." }))).detail, /Fix the price\. Change it/, "never two full stops");
  assert.equal(approvalChip(st(L({ status: "approved" }))).label, "Approved");
  assert.equal(approvalChip(st(L({ status: "approved", for_this_version: false }))).label, "Changed since approval");
  assert.equal(canDecide(st(L({}), { you_approve: true })), true);
  assert.equal(canDecide(st(L({}))), false, "a rep cannot decide");
  assert.equal(canDecide(st(L({ status: "approved" }), { you_approve: true })), false, "only while waiting");
});

test("Send's hold answer is said in the server's words", () => {
  assert.equal(sendAnswerWords({ status: "waiting_for_approval", message: "Waiting for approval. Ann Admin has been asked to approve it before it goes to the customer." }), "Waiting for approval. Ann Admin has been asked to approve it before it goes to the customer.");
  assert.equal(sendAnswerWords({ status: "sent" }), null);
  assert.equal(sendAnswerWords(null), null);
});

test("the next rep, as the server picks: away skipped, never-assigned first, a pipeline's own list", () => {
  const list = [
    { rep_email: "ann@x", rep_name: "Ann", is_away: false, pipeline_id: null, last_assigned_at: "2026-10-20T00:00:00Z" },
    { rep_email: "bo@x", rep_name: "Bo", is_away: true, pipeline_id: null, last_assigned_at: null },
    { rep_email: "cy@x", rep_name: "Cy", is_away: false, pipeline_id: null, last_assigned_at: null },
    { rep_email: "nine@x", rep_name: "Nine", is_away: false, pipeline_id: 9, last_assigned_at: null },
  ];
  assert.equal(nextInTurn(list, null).rep_email, "cy@x");
  assert.equal(nextInTurn(list, 9).rep_email, "nine@x");
  assert.equal(nextInTurn(list, 4).rep_email, "cy@x", "no own list: the business-wide one");
  assert.equal(nextInTurn([{ ...list[1] }], null), null);
});

test("the Forecast panel's words and the deal history's new lines", () => {
  assert.equal(stallHeadline({ stalled: [], most_stalled_stage: null }), "No open deal has stalled.");
  assert.equal(stallHeadline({ stalled: [{}, {}], most_stalled_stage: "Quoted" }), "2 open deals have stalled, most in Quoted.");
  assert.equal(daysWords(1), "1 day");
  assert.equal(daysWords(4.25), "4.3 days");
  assert.equal(daysWords(null), "no history yet");
  assert.equal(historyWords({ event_type: "assigned", to_value: "kim@x" }), "Given to kim@x in turn (round robin)");
  assert.equal(historyWords({ event_type: "proposal_sent_back", to_value: "Sent back by Ann: fix it" }), "Sent back by Ann: fix it");
  assert.equal(historyWords({ event_type: "booking_link_sent", to_value: "ada@x", metadata: '{"booking_page":"Consult"}' }), "Booking link sent to ada@x (Consult)");
  assert.equal(historyWords({ event_type: "booked", to_value: "ada@x", metadata: "{}" }), "ada@x booked a time");
  assert.equal(historyWords({ event_type: "quiet_alert", to_value: "9" }), "The owner was told this deal has gone quiet (9 days with nothing happening)");
  assert.equal(historyWords({ event_type: "sequence_reply" }), "They replied, so the sequence stopped");
  for (const t of ["booking_link_made", "booking_link_not_sent", "call_logged", "sequence_started", "sequence_email_sent", "sequence_finished", "sequence_stopped"]) {
    assert.ok(!/_/.test(historyWords({ event_type: t }) || "_"), `${t} has a sentence`);
  }
  assert.equal(apiWords(new Error('SPARK API 402: {"error":"no_ai_in_plan","message":"AI features come with a Pro plan"}')), "AI features come with a Pro plan");
});

const page = readFileSync(new URL("../src/pages/spark/SparkDealsPage.tsx", import.meta.url), "utf8");
const builder = readFileSync(new URL("../src/builder/proposal/ProposalStudio.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("Deals: the AI buttons show only when the assistant is on; Won and Lost ask why at Authority", () => {
  // Wave 5 (28 Nov 2026, RR-k3): the two AI actions are in the card's ... menu, gated the same way.
  assert.match(page, /const gates = \{ ai: isOn\(authority, AUTHORITY_KEYS\.ai\),/);
  const card = readFileSync(new URL("../src/lib/dealCard.ts", import.meta.url), "utf8");
  assert.match(card, /a === "summarize" \|\| a === "draft_email" \? gates\.ai/);
  assert.match(card, /summarize: "data-deal-summarize",\s*draft_email: "data-deal-draft-email",/);
  assert.match(page, /if \(!reasons && asksReason\(authority\)\) \{ setCloseFor\(\{ deal: d, status \}\); return; \}/);
  // Why deals are won and lost moved from above the board into the full forecast report (2 Nov 2026).
  assert.doesNotMatch(page, /<ForecastReasonsPanel |ForecastReasonsView/);
  assert.match(readFileSync(new URL("../src/pages/spark/SparkForecastReportPage.tsx", import.meta.url), "utf8"), /<ForecastReasonsView data=\{data\.reasons\}/);
  assert.match(page, /<AuthoritySettingsCard /);
  assert.match(page, /\/api\/v1\/deals\/authority/);
});

test("Deals: the deal's proposal opens itself (not a new one), and a new one is kept on the deal", () => {
  assert.match(page, /proposalId=\{proposalFor\.proposal_id \|\| null\}/);
  assert.match(page, /onCreated=\{\(pid\) => \{ void post\(`\/api\/v1\/deals\/\$\{proposalFor\.deal_id\}\/proposal`, \{ proposal_id: pid \}\)/);
});

test("the builder says the hold instead of 'Sent', and shows the approval chip", () => {
  assert.match(builder, /const held = sendAnswerWords\(sent as any\);\n\s+if \(held\) \{ setApprovalTick/);
  assert.equal((builder.match(/sendAnswerWords\(sent as any\)/g) || []).length, 2, "the proposal send and the revision send");
  assert.match(builder, /<ProposalApprovalChip api=\{api\} proposalId=\{revision \? revision\.proposalId : liveId\}/);
  assert.match(builder, /if \(id\) onCreated\?\.\(id\);/);
});

test("the AI assistant spends once per press: asked by key, never by render (found clicking: one press made 8 calls)", () => {
  const d = readFileSync(new URL("../src/components/spark/salesAuthority/DealAssistantDialog.tsx", import.meta.url), "utf8");
  assert.match(d, /if \(asked\.current === key\) return;\s+asked\.current = key;/);
  assert.match(d, /\}, \[deal\.id, which\]\);/, "only the deal and the kind re-run it");
});
