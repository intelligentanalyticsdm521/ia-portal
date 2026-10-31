// The default cold Lead Journey, the Portal's part (28 Oct 2026; scope
// SCOPE_DEFAULT_COLD_LEAD_JOURNEY_2026-10-28, D1-D9):
//   W  the walkthrough's state (lib/coldLeadJourney.ts walkSteps): which of the
//      four steps is done comes from the data (each email's lifecycle, the
//      flow's status) plus the viewer's "decided later" / "seen" memory;
//   J  the journey in words, read from the flow's saved definition, so the
//      words follow the saved days, time, holidays and waits;
//   F  the flow builder's fields: the "holidays" type, a chooser's default
//      deciding a `when` (a call task's Due), the definition keeping its
//      template and exit_when through a parse (a save never drops them).
//
// MUTATIONS RUN (edit -> node --test this file -> restore; each RED):
//   M1 emailState: "decide later" checked before Ready (later wins)    -> W "Ready wins" RED
//   M2 walkSteps: emails done without the three emails made (drop the length check) -> W "not made yet" RED
//   M3 journeyState: a status that could not be read reads as Off (to_review) -> W "the journey step" RED
//   M4 canRunNow: true for a paused journey                            -> W "Run it now" RED
//   M5 dayAfter: wait_same_time adds its weeks to the day so far       -> J "the days" RED
//   M6 visibleFields: ignore the chooser's default                     -> F "Due" RED
//   M7 (31 Oct 2026) the fixture with a third email back on day 14     -> J "two emails over four weeks" RED
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeLeadJourney, withCampaign, walkSteps, firstOpenStep, emailState, journeyState, canRunNow, readMemory, rememberEmail,
  memoryKey, journeyWords, scheduleLines, leavesWords, dayTitle, emailWhen, runAnswerWords, isNoLeadsPackage, refusalSentences,
  EMAIL_ORDER, HOLIDAYS, holidayList, CALL_LIST_WHEN, EMAIL_LABEL,
} from "../src/lib/coldLeadJourney.ts";
import { parseDefinition, parseForm, visibleFields, fromFormValue, toFormValue, defaultConfig, fieldTypeOf, sameDefinition } from "../src/lib/flowDefinition.ts";

const CAMPAIGNS = [
  { key: "email_2b", campaign_id: 103, name: "New angle", subject: "A different idea", lifecycle_status: "draft" },
  { key: "email_1", campaign_id: 101, name: "Hello", subject: "Quick question", lifecycle_status: "draft" },
  { key: "email_2a", campaign_id: 102, name: "Follow up", subject: "Following up", lifecycle_status: "draft" },
];
const answer = (over = {}) => normalizeLeadJourney({
  ok: true, set_up: true, flow: { flow_id: "F1", status: "paused" }, campaigns: CAMPAIGNS,
  cold_sender: { ready: true, mailboxes: 2, sends_left_today: 100 }, reply_watch: { state: "off", message: "" }, ...over,
});
const mem = (over = {}) => ({ ...readMemory(null), ...over });

// The default journey as platform-api lib/flows/coldLeadJourney.js builds it (31 Oct 2026: two emails, checks on
// days 14, 21 and 28, the flag on day 28). over.thirdEmail puts a third email back on day 14 (mutation M7).
const START = {
  step_key: "spark.start_schedule",
  config: { repeat: "weekly_days", weekdays: [2, 3, 4], time: "09:00", rule: "new_leads_days", days: 30, include_inbox_leads: true, never_emailed: true, batch_from_cold_mailboxes: true, skip_holidays: true, send_on_holidays: [], max_per_run: 50 },
};
const cond = (id, yes, no) => ({ id, step_key: "global.condition", config: {}, outcomes: { yes, no } });
function journey(over = {}) {
  return parseDefinition({
    version: 1,
    template: { key: "cold_lead_journey", version: 1, options: { open_only_email_2: "2A" } },
    start: { ...START, config: { ...START.config, ...(over.start || {}) } },
    nodes: [
      { id: "n1", step_key: "spark.send_campaign", config: { campaign_id: 101 }, next: "n2" },
      { id: "n2", step_key: "global.wait", config: { days: over.firstWait ?? 2 }, next: "n3" },
      cond("n3", "n4", "n5"),
      { id: "n4", step_key: "spark.create_call_task", config: { title: "Call", priority: "high" }, next: "n5" },
      { id: "n5", step_key: "global.wait", config: { days: 3 }, next: "n6" },
      cond("n6", "n7", "n9"),
      { id: "n7", step_key: "global.wait_same_time", config: { weeks: 1 }, next: "n8" },
      { id: "n8", step_key: "spark.send_campaign", config: { campaign_id: 102 }, next: "n11" },
      { id: "n9", step_key: "global.wait_same_time", config: { weeks: 1 }, next: "n10" },
      { id: "n10", step_key: "spark.send_campaign", config: { campaign_id: 103 }, next: "n11" },
      { id: "n11", step_key: "global.wait", config: { days: 2 }, next: "n12" },
      cond("n12", "n13", "n14"),
      { id: "n13", step_key: "spark.create_call_task", config: { title: "Call", priority: "normal", skip_if_on_call_list: true }, next: "n14" },
      ...(over.thirdEmail
        ? [{ id: "n14", step_key: "global.wait_same_time", config: { weeks: 2 }, next: "n14x" }, { id: "n14x", step_key: "spark.send_campaign", config: { campaign_id: 104 }, next: "n15" }]
        : [{ id: "n14", step_key: "global.wait", config: { days: 5 }, next: "n15" }]),
      cond("n15", "n16", "n17"),
      { id: "n16", step_key: "spark.create_call_task", config: { title: "Call", priority: "low", skip_if_on_call_list: true }, next: "n17" },
      { id: "n17", step_key: "global.wait", config: { days: 7 }, next: "n18" },
      cond("n18", "n19", "n20"),
      { id: "n19", step_key: "spark.create_call_task", config: { title: "Call", priority: "low", skip_if_on_call_list: true }, next: "n20" },
      { id: "n20", step_key: "global.wait", config: { days: 7 }, next: "n21" },
      cond("n21", "n21c", "n22"),
      { id: "n21c", step_key: "spark.create_call_task", config: { title: "Call", priority: "low", skip_if_on_call_list: true }, next: "n23" },
      { id: "n22", step_key: "spark.flag_for_review", config: {}, next: "n23" },
      { id: "n23", step_key: "global.end", config: {} },
    ],
    entry: "n1",
    exit_tags: ["booked_a_call", "booked", "not interested", "not_interested"],
    exit_when: ["booked", "replied", "unsubscribed", "bounced", "became_customer"],
  });
}

/* ── W: the walkthrough's state ───────────────────────────────────────── */

test("W: the answer is read tolerantly; the emails come in the walkthrough's order", () => {
  const s = answer();
  assert.deepEqual(s.campaigns.map((c) => c.key), EMAIL_ORDER);
  assert.equal(s.flow.status, "paused");
  const odd = normalizeLeadJourney({ ok: true, set_up: false, flow: { flow_id: "F1", status: "weird" }, campaigns: [{ key: "email_9" }], reply_watch: { state: "nope" } });
  assert.equal(odd.flow.status, null, "a status it cannot read is null, never a guess");
  assert.deepEqual(odd.campaigns, [], "an unknown email key is dropped");
  assert.equal(odd.cold_sender.ready, false, "no cold sender answer = not ready");
  assert.equal(odd.reply_watch.state, "unknown");
});

test("W: a fresh journey: no step is done and the emails open first", () => {
  const steps = walkSteps(answer(), mem());
  assert.deepEqual(steps.map((s) => [s.key, s.done]), [["emails", false], ["journey", false], ["call_list", false], ["first_run", false]]);
  assert.equal(steps[0].status, "3 to review");
  assert.equal(firstOpenStep(steps), "emails");
});

test("W: the emails step is done when each email is Ready or saved to decide later; one still to review keeps it open", () => {
  const s = answer({ campaigns: CAMPAIGNS.map((c) => ({ ...c, lifecycle_status: c.key === "email_1" || c.key === "email_2a" ? "ready" : "draft" })) });
  assert.equal(walkSteps(s, mem())[0].done, false, "Email 2B is still to review");
  const done = walkSteps(s, mem({ emails_later: ["email_2b"] }));
  assert.equal(done[0].done, true);
  assert.equal(done[0].status, "2 of 3 Ready");
  assert.equal(firstOpenStep(done), "journey", "the next step opens");
});

test("W: the emails step is not done before the emails are made (not made yet)", () => {
  const s = answer({ campaigns: [] });
  const steps = walkSteps(s, mem({ emails_later: EMAIL_ORDER }));
  assert.equal(steps[0].done, false);
  assert.equal(steps[0].status, "Not made yet");
});

test("W: Ready wins over a remembered decide later; Publish and Save & decide later keep the memory right", () => {
  const ready = { key: "email_1", lifecycle_status: "ready" };
  assert.equal(emailState(ready, mem({ emails_later: ["email_1"] })), "ready");
  assert.equal(emailState({ key: "email_1", lifecycle_status: "draft" }, mem({ emails_later: ["email_1"] })), "later");
  assert.equal(emailState({ key: "email_1", lifecycle_status: "draft" }, mem()), "to_review");
  let m = rememberEmail(mem(), "email_2a", true);
  assert.deepEqual(m.emails_later, ["email_2a"]);
  m = rememberEmail(m, "email_2a", true);
  assert.deepEqual(m.emails_later, ["email_2a"], "never twice");
  assert.deepEqual(rememberEmail(m, "email_2a", false).emails_later, [], "Publish takes it off decide later");
});

test("W: the journey step: on from the data, decided later from the memory, unknown when its status could not be read", () => {
  assert.equal(journeyState({ flow_id: "F1", status: "active" }, mem()), "on");
  assert.equal(journeyState({ flow_id: "F1", status: "paused" }, mem()), "to_review");
  assert.equal(journeyState({ flow_id: "F1", status: "paused" }, mem({ journey_later: true })), "later");
  assert.equal(journeyState({ flow_id: "F1", status: null }, mem()), "unknown");
  const steps = (flow, m) => walkSteps(answer({ flow }), m)[1];
  assert.equal(steps({ flow_id: "F1", status: "active" }, mem()).done, true);
  assert.equal(steps({ flow_id: "F1", status: "active" }, mem()).status, "On");
  assert.equal(steps({ flow_id: "F1", status: "paused" }, mem()).done, false);
  assert.equal(steps({ flow_id: "F1", status: null }, mem()).done, false);
  assert.equal(steps({ flow_id: "F1", status: null }, mem()).status, "Could not read whether it is on");
  assert.equal(steps({ flow_id: "F1", status: "paused" }, mem({ journey_later: true })).status, "Off (decide later)");
});

test("W: the Call list step is done once read; the first run once ran or Not now", () => {
  const s = answer();
  assert.equal(walkSteps(s, mem({ call_list_seen: true }))[2].done, true);
  assert.equal(walkSteps(s, mem({ first_run: "not_now" }))[3].status, "Not now");
  assert.equal(walkSteps(s, mem({ first_run: "ran" }))[3].done, true);
  const all = walkSteps(answer({ flow: { flow_id: "F1", status: "active" }, campaigns: CAMPAIGNS.map((c) => ({ ...c, lifecycle_status: "ready" })) }), mem({ call_list_seen: true, first_run: "ran" }));
  assert.equal(firstOpenStep(all), null, "all done: no step opens by itself");
});

test("W: Run it now is offered only while the journey is on", () => {
  assert.equal(canRunNow({ flow_id: "F1", status: "active" }), true);
  assert.equal(canRunNow({ flow_id: "F1", status: "paused" }), false);
  assert.equal(canRunNow({ flow_id: "F1", status: null }), false);
  assert.equal(canRunNow(null), false);
});

test("W: the memory is per journey and read tolerantly", () => {
  assert.equal(memoryKey("F1"), "iadm.spark.leadJourneyWalk.F1");
  assert.notEqual(memoryKey("F1"), memoryKey("F2"));
  assert.deepEqual(readMemory("not json"), { emails_later: [], journey_later: false, call_list_seen: false, first_run: null });
  assert.deepEqual(readMemory(JSON.stringify({ emails_later: ["email_1", "bogus"], journey_later: "yes", first_run: "maybe" })),
    { emails_later: ["email_1"], journey_later: false, call_list_seen: false, first_run: null });
});

test("W: a publish or draft answer updates that one email", () => {
  const list = answer().campaigns;
  const next = withCampaign(list, { ok: true, campaign: { key: "email_2b", campaign_id: 103, name: "New angle", subject: "A different idea", lifecycle_status: "ready" } });
  assert.deepEqual(next.map((c) => c.lifecycle_status), ["draft", "draft", "ready"]);
  assert.equal(withCampaign(list, { ok: true }), list, "an answer without a campaign changes nothing");
});

test("W: a business without SPARK Leads (409) shows nothing; other refusals are errors", () => {
  assert.equal(isNoLeadsPackage(new Error('SPARK API 409: {"ok":false,"message":"Lead Gen is not on your plan"}')), true);
  assert.equal(isNoLeadsPackage(new Error("SPARK API 500: {}")), false);
  assert.equal(isNoLeadsPackage("nope"), false);
  assert.deepEqual(refusalSentences([{ message: "Pick a campaign" }, { message: "Pick a campaign" }, { message: " " }]), ["Pick a campaign"]);
});

test("W: the run's answer: the server's sentence, else the counts", () => {
  assert.equal(runAnswerWords({ message: "12 leads entered." }), "12 leads entered.");
  assert.equal(runAnswerWords({ matched: 12, entered: 10, already_in: 2 }), "12 leads matched; 10 entered the journey (2 were in it already). Email 1 goes to them now.");
  assert.match(runAnswerWords({ matched: 0, entered: 0 }), /Nobody matched/);
});

/* ── J: the journey in words ──────────────────────────────────────────── */

test("J: the days: 0, 2, 5, 7, 9, 14, 21 and 28, each with what happens; two emails, nothing sent after day 7", () => {
  const w = journeyWords(journey(), answer().campaigns);
  assert.deepEqual(w.days.map((d) => d.day), [0, 2, 5, 7, 9, 14, 21, 28]);
  const at = (day) => w.days.find((d) => d.day === day).lines.join(" ");
  assert.match(at(0), /Email 1 goes out, spread across your cold mailboxes/);
  assert.match(at(2), /Call list, high priority/);
  assert.match(at(5), /opened or clicked Email 1 means Email 2A, no open means Email 2B/);
  assert.match(at(7), /Email 2A goes to people who opened or clicked Email 1; Email 2B, with a new subject/);
  assert.match(at(9), /normal priority \(unless they are on it already\)/);
  assert.match(at(14), /Call list, low priority \(unless they are on it already\)/);
  assert.match(at(21), /Call list, low priority \(unless they are on it already\)/);
  assert.match(at(28), /Call list, low priority \(unless they are on it already\)/);
  assert.match(at(28), /flagged for review in your Lead Inbox. Nobody is deleted, and they are never emailed again/);
  for (const d of w.days.filter((x) => x.day > 7)) assert.doesNotMatch(d.lines.join(" "), /goes out|goes to people/, `no email on day ${d.day}`);
  assert.equal(dayTitle(w.days[0], "09:00"), "Day 0, 9:00 AM", "a send day carries the time");
  assert.equal(dayTitle(w.days[1], "09:00"), "Day 2");
});

test("J: the days follow the saved waits (a 3-day first wait moves the first call to day 3; the second email stays on the same weekday)", () => {
  const w = journeyWords(journey({ firstWait: 3 }), answer().campaigns);
  assert.deepEqual(w.days.map((d) => d.day), [0, 3, 6, 7, 9, 14, 21, 28]);
  const long = journeyWords(journey({ firstWait: 8 }), answer().campaigns);
  assert.equal(long.days.find((d) => /Email 2A goes/.test(d.lines.join(" "))).day, 14, "past a week: the next same weekday");
});

test("J (31 Oct 2026, 'Lets skip the week 3 email'): two emails over four weeks; the Call list at every check through day 28; no Email 3 anywhere", () => {
  const w = journeyWords(journey(), answer().campaigns);
  assert.equal(w.summary, "Each lead gets two emails over four weeks. After the last email it sends nothing more; it only checks who goes on your Call list and, at the end, flags for review anyone who never opened or clicked.");
  assert.deepEqual(EMAIL_ORDER, ["email_1", "email_2a", "email_2b"]);
  assert.deepEqual(Object.values(EMAIL_LABEL), ["Email 1", "Email 2A", "Email 2B"]);
  assert.deepEqual(CALL_LIST_WHEN.map((c) => [c.day, c.priority]), [[2, "High"], [9, "Normal"], [14, "Low"], [21, "Low"], [28, "Low"]]);
  // The Call list step's days are the saved journey's call days (the default journey).
  const callDays = w.days.filter((d) => d.lines.some((l) => /goes on your Call list/.test(l))).map((d) => d.day);
  assert.deepEqual(callDays, CALL_LIST_WHEN.map((c) => c.day));
  assert.doesNotMatch(JSON.stringify(CALL_LIST_WHEN), /Email 3/);
  // M7: a business that adds its own third email sees it counted (the words follow the saved journey).
  const three = journeyWords(journey({ thirdEmail: true }), answer().campaigns);
  assert.match(three.summary, /^Each lead gets three emails over four weeks\./);
});

test("J: when it sends, who and how many, in the saved words", () => {
  assert.deepEqual(scheduleLines(START.config), [
    "It sends on Tuesday, Wednesday and Thursday at 9:00 AM, in your business time zone.",
    "Never on a weekend.",
    "It skips holidays (New Year's Day, Thanksgiving, Christmas Day and the rest).",
    "Who: new leads from the last 30 days that were never emailed and passed the email check, including leads still in your Lead Inbox.",
    "How many: the sends your cold mailboxes have left that day (50 for each ready mailbox, so 50, 100 or 150 by your plan), never more than your plan's daily batch; up to 50 until your cold mailboxes are ready.",
  ]);
  const changed = scheduleLines({ ...START.config, weekdays: [1, 2, 3, 4, 6], time: "10:30", send_on_holidays: ["christmas", "juneteenth"] });
  assert.equal(changed[0], "It sends on Monday, Tuesday, Wednesday, Thursday and Saturday at 10:30 AM, in your business time zone.");
  assert.equal(changed[1], "It sends on Saturday too, because that day is picked.");
  assert.equal(changed[2], "It skips holidays, except Juneteenth and Christmas Day, which you picked.");
  assert.equal(scheduleLines({ ...START.config, skip_holidays: false })[2], "It sends on holidays too.");
  assert.equal(emailWhen("email_1", "10:30"), "The first email, on a send day at 10:30 AM.");
});

test("J: when someone leaves the journey", () => {
  assert.equal(leavesWords(journey()), "Someone leaves the journey the moment they book, are tagged not interested, unsubscribe, bounce, reply or become a customer.");
  assert.equal(leavesWords({ exit_tags: [], exit_when: [] }), "Someone leaves the journey when they reach its end.");
});

test("J: open-only to 2B (the template option) changes the words", () => {
  const def = journey();
  def.template = { key: "cold_lead_journey", version: 1, options: { open_only_email_2: "2B" } };
  const w = journeyWords(def, answer().campaigns);
  assert.match(w.days.find((d) => d.day === 7).lines.join(" "), /Email 2A goes to people who clicked Email 1; Email 2B, with a new subject, goes to everyone else/);
});

/* ── F: the flow builder's fields ─────────────────────────────────────── */

const START_FORM = parseForm(JSON.stringify([
  { key: "skip_holidays", label: "Skip holidays", type: "toggle" },
  { key: "send_on_holidays", label: "Send on these holidays anyway", type: "holidays" },
  { key: "never_emailed", label: "Only leads never emailed", type: "toggle" },
  { key: "batch_from_cold_mailboxes", label: "How many: what your cold mailboxes can send", type: "toggle" },
]));

test("F: holidays is a field type: ticked keys stored as a list, in the year's order, none ticked is fine", () => {
  const f = START_FORM.find((x) => x.key === "send_on_holidays");
  assert.equal(f.type, "holidays");
  assert.equal(fieldTypeOf("Holidays"), "holidays");
  assert.deepEqual(fromFormValue(f, "christmas,juneteenth,bogus,christmas"), ["juneteenth", "christmas"]);
  assert.deepEqual(fromFormValue(f, ""), []);
  assert.equal(toFormValue(f, ["juneteenth", "christmas"]), "juneteenth,christmas");
  assert.deepEqual(defaultConfig(START_FORM).send_on_holidays, []);
  assert.equal(HOLIDAYS.length, 11);
  assert.deepEqual(holidayList(["thanksgiving", "new_years_day"]), ["new_years_day", "thanksgiving"]);
  assert.deepEqual(START_FORM.filter((x) => x.type === "toggle").map((x) => x.key), ["skip_holidays", "never_emailed", "batch_from_cold_mailboxes"]);
});

test("F: a call task's Due: the day shows for A day of the week (stored or the default), never for The next business day", () => {
  const form = parseForm(JSON.stringify([
    { key: "title", label: "Task", type: "text" },
    { key: "due", label: "Due", type: "select", default: "weekday", options: [{ value: "weekday", label: "A day of the week" }, { value: "next_business_day", label: "The next business day" }] },
    { key: "due_weekday", label: "Call on", type: "weekday", when: { due: "weekday" }, required_when_shown: true },
  ]));
  const keys = (cfg) => visibleFields(form, cfg).map((f) => f.key);
  assert.deepEqual(keys({ due: "weekday" }), ["title", "due", "due_weekday"]);
  assert.deepEqual(keys({ due: "next_business_day" }), ["title", "due"]);
  assert.deepEqual(keys({ due_weekday: 5 }), ["title", "due", "due_weekday"], "an older call task (no Due stored) keeps its day");
});

test("F: a row written for the empty value still shows when nothing is stored, once", () => {
  const form = parseForm(JSON.stringify([
    { key: "repeat", label: "Repeat", type: "select", default: "weekly", options: [{ value: "weekly", label: "Weekly" }, { value: "daily", label: "Daily" }] },
    { key: "weekday", label: "Day", type: "weekday", when: { repeat: "" } },
    { key: "weekday", label: "Day", type: "weekday", when: { repeat: "weekly" } },
    { key: "other", label: "Other", type: "text", when: { mode: "" } },
  ]));
  assert.deepEqual(visibleFields(form, {}).map((f) => f.key), ["repeat", "weekday", "other"]);
  assert.deepEqual(visibleFields(form, { repeat: "daily" }).map((f) => f.key), ["repeat", "other"]);
});

test("F: the definition keeps its template and exit_when through a parse (a builder save never drops them)", () => {
  const def = journey();
  assert.equal(def.template.key, "cold_lead_journey");
  assert.deepEqual(def.exit_when, ["booked", "replied", "unsubscribed", "bounced", "became_customer"]);
  const again = parseDefinition(JSON.parse(JSON.stringify(def)));
  assert.equal(sameDefinition(def, again), true);
  const old = parseDefinition({ version: 1, start: { step_key: "spark.start_manual", config: {} }, nodes: [] });
  assert.equal("template" in old, false, "an older flow gains no new keys");
  assert.equal("exit_when" in old, false);
});
