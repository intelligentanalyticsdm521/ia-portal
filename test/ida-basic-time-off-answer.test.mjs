// test/ida-basic-time-off-answer.test.mjs - IDA Basic answers "how much vacation is left" with the business's own
// balances (8 Dec 2026; the paid-time-off build's Gate B left it answering with the Balances How To only).
//   1. the route lands the owner's balance questions on the Balances section and marks the answer "timeoff" with the question
//   2. the line: everyone, or only the person named; no rules yet; nobody on the list; more than six people
//   3. withLive reads Payroll > Time off; a failed read or no reader keeps the How To as it was
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import { timeOffAnswer, personLine, peopleAsked, TIME_OFF_BALANCES_SECTION, TIME_OFF_PEOPLE_SHOWN } from "../src/lib/timeOffAnswer.ts";
import { withTimeOffState, basicRoute } from "../src/lib/idaBasic/route.ts";
import { withLive } from "../src/lib/idaBasic/live.ts";
import { INDEX as HELP_IDX } from "../scripts/ida-basic-eval.mjs";

const R = (name, left, extra = {}) => ({ rule_id: name, name, unlimited: false, left, earned: left, used: 0, carried: 0, left_words: `${left} hr`, ...extra });
const P = (name, rules) => ({ worker_id: name, name, tags: [], rules, line: "", sub: "" });
const DATA = (people, rules = [{ name: "Vacation" }]) => ({
  viewer: { can_write: true, pay_hidden: false }, today: "2026-12-07", year: 2026, rules, suggested: null, rules_saved_at: null, iowa_words: "",
  holidays: { year: 2026, counts: true, heading: "", days: [], not_paid_line: "", who_words: "", note: null, saved_at: null, settings: { holiday_hours: 8, holiday_wait_hourly_days: 0, holiday_wait_salaried_days: 0 } },
  balances: { heading: "Balances after the 27 Nov payroll", columns: [], people, adjust_label: "", adjust_words: "" },
  requests: { words: "", open_label: "", route: "", waiting: 0, list: [] }, footer: "",
});
const CREW = [
  P("Marcus Lee", [R("Vacation", 40), R("Sick time", 12.5)]),
  P("Luis Ortega", [R("Vacation", 7.59), R("Sick time", 3.25)]),
  P("Tara Nguyen", [R("Vacation", 0), R("Sick time", 6)]),
];

test("the owner's balance questions land on Balances, marked timeoff with the question", () => {
  const deps = { index: HELP_IDX, features: null, flowNames: [], business: "Summit Lawn & Landscape" };
  for (const q of ["how much vacation is left", "how much pto does my crew have left", "sick time left", "how much vacation does each employee have left",
    "what's Marcus's sick balance", "how many vacation hours does tara have"]) {
    const r = basicRoute(q, [], deps);
    assert.equal(r.kind, "answer", q);
    assert.equal(r.result.doc.id, TIME_OFF_BALANCES_SECTION, q);
    assert.equal(r.message.basic.state, "timeoff", q);
    assert.equal(r.message.basic.asked, q);
  }
  assert.notEqual(basicRoute("how do I add a worker", [], deps).message?.basic?.state, "timeoff");
  // A job to do with time off is its own How To, never the balances.
  for (const q of ["how do I add a vacation rule", "how do I approve a time off request", "pay out unused vacation at final pay", "how does time off work"]) {
    assert.notEqual(basicRoute(q, [], deps).message?.basic?.state, "timeoff", q);
  }
});

test("the line: everyone, or the person named; no rules; nobody; more than six", () => {
  assert.equal(timeOffAnswer(DATA(CREW), "how much vacation is left"),
    "Time off left after the 27 Nov payroll: Marcus Lee: Vacation 40 hr, Sick time 12.5 hr; Luis Ortega: Vacation 7.59 hr, Sick time 3.25 hr; Tara Nguyen: Vacation 0 hr, Sick time 6 hr.");
  assert.equal(timeOffAnswer(DATA(CREW), "how much vacation does Luis have left?"),
    "Time off left after the 27 Nov payroll: Luis Ortega: Vacation 7.59 hr, Sick time 3.25 hr.");
  assert.equal(peopleAsked(CREW, "what about marcus's sick time").map((p) => p.name).join(), "Marcus Lee");
  assert.equal(peopleAsked(CREW, "is there anything left").length, 3, "no name: everyone");
  assert.match(timeOffAnswer(DATA(CREW, []), "x"), /^You have no time-off rules yet/);
  assert.equal(timeOffAnswer(DATA([]), "x"), null);
  assert.equal(timeOffAnswer(null, "x"), null);
  const many = Array.from({ length: TIME_OFF_PEOPLE_SHOWN + 2 }, (_, i) => P(`Person${i} Crew`, [R("Vacation", i)]));
  assert.match(timeOffAnswer(DATA(many), "x"), / and 2 more on Balances\.$/);
  assert.equal(personLine(P("Ann Office", [R("Sick time", 0, { unlimited: true, left_words: "unlimited" })])), "Sick time unlimited");
  const noHeading = DATA(CREW); noHeading.balances.heading = "Balances";
  assert.match(timeOffAnswer(noHeading, "luis"), /^Time off left: Luis Ortega/);
});

test("withLive reads Payroll > Time off; a failed read or no reader keeps the How To", async () => {
  const m = { text: "Open Ledger & Reporting → Payroll → Time off and press Balances.", pages: [], basic: { objects: [], action: null, section: TIME_OFF_BALANCES_SECTION, state: "timeoff", asked: "how much vacation does Tara have" } };
  const shown = await withLive(m, { timeOff: async () => DATA(CREW) });
  assert.equal(shown.text, `Time off left after the 27 Nov payroll: Tara Nguyen: Vacation 0 hr, Sick time 6 hr.\n\n${m.text}`);
  assert.equal(await withLive(m, { timeOff: async () => { throw new Error("403"); } }), m);
  assert.equal(await withLive(m, {}), m);
  assert.equal(withTimeOffState({ ...m, basic: { ...m.basic, state: null } }, DATA(CREW)).text, m.text, "only on the Balances answer");
  const hook = fs.readFileSync(new URL("../src/hooks/useFreeAnswers.ts", import.meta.url), "utf8");
  assert.match(hook, /timeOff: stella\.ready \? \(\) => stella\.get<[^>]+>\(TIME_OFF_API\.page\) : null,/);
});
