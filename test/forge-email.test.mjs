// HESTIA email screens (Phase 3, stream E, scope D18/D19): src/pages/forge/forgeEmail.ts.
//
// Waiting to send: donor acknowledgements wait until a person presses Send. The
// rules here are what the screen shows and says; the API enforces who may send
// and that nothing leaves without a press (forge-api test/outbound-db.test.mjs).
//
// MUTATION-TESTED (each broken on purpose, this file run, the catching test named):
//   · queueButtons shows the buttons before the list has loaded          -> "Send and Discard appear only once the list is in …"
//   · sendNotice counts a suppressed email as sent                       -> "after Send, one notice: what went, and what did not and why"
//   · keepChecked keeps a ticked row that was sent meanwhile             -> "a ticked email that was sent meanwhile is unticked"
//   · checkScheduleForm lets an empty recipient list through             -> "the schedule form says what is missing, beside Save"
//   · scheduleBody keeps the weekday on a monthly schedule               -> "the body sent is only what applies"
//   · 'acknowledgement_emailed' falls through to the default wording     -> "a donor's History says what happened to their acknowledgement"
//   · featureSavedNotice for donor_email falls back to "… is on."        -> "turning email on or off says what happens to what is there"
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  checkScheduleForm, describeScheduleForm, discardNotice, emptyScheduleForm, hourWords, issueNotice, keepChecked,
  lastRunWords, ordinal, queueButtons, queuedNotice, recipientChoices, recipientsWords, runNowNotice, scheduleBody, scheduleFiltersWords,
  scheduleSavedNotice, sendNotice, zoneWords,
  droppedWords, sameFilters, scheduleChangedNotice, scheduleFormFrom,
} from "../src/pages/forge/forgeEmail.ts";
import { describeActivity } from "../src/pages/forge/forgeHistory.ts";
import { OFF_MEANS, featureSavedNotice } from "../src/pages/forge/forgeFeatureWords.ts";

const PLAIN = /\b[a-z]+_[a-z_]+\b|\bnull\b|undefined|NaN|tenant/;

test("Send and Discard appear only once the list is in, only for a role that can send, and are held while sending", () => {
  assert.deepEqual(queueButtons({ loaded: false, canWrite: true, busy: false, checked: 2 }),
    { show: false, sendChecked: false, discardChecked: false, rowsDisabled: false });
  assert.equal(queueButtons({ loaded: true, canWrite: false, busy: false, checked: 2 }).show, false, "board and read only see no Send");
  assert.deepEqual(queueButtons({ loaded: true, canWrite: true, busy: false, checked: 2 }),
    { show: true, sendChecked: true, discardChecked: true, rowsDisabled: false });
  assert.equal(queueButtons({ loaded: true, canWrite: true, busy: false, checked: 0 }).sendChecked, false, "nothing ticked, nothing to send");
  const busy = queueButtons({ loaded: true, canWrite: true, busy: true, checked: 2 });
  assert.equal(busy.show, true, "held, not hidden: nothing moves under the cursor");
  assert.equal(busy.sendChecked, false);
  assert.equal(busy.rowsDisabled, true);
});

test("a ticked email that was sent meanwhile is unticked", () => {
  const rows = [
    { outbound_review_id: 1, stage: "waiting" }, { outbound_review_id: 2, stage: "sent" }, { outbound_review_id: 3, stage: "sending" },
  ];
  assert.deepEqual([...keepChecked(new Set([1, 2, 3, 9]), rows)], [1]);
});

test("after Send, one notice: what went, and what did not and why", () => {
  const names = new Map([[1, "Robin Vale"], [2, "Kim Ode"], [3, "Ash Lee"]]);
  /* forge-api's words when the donor's address was corrected after the email was added (lib/outbound.js). */
  assert.deepEqual(sendNotice([{ id: 1, result: "failed", reason: "not_sent",
    message: "Not sent: the address on their record is now robin@new.example, not robin@old.example. Discard this one and add the acknowledgement again, so it goes to the new address." }], names),
  { text: "Not sent to Robin Vale: the address on their record is now robin@new.example, not robin@old.example. Discard this one and add the acknowledgement again, so it goes to the new address.", tone: "error" });
  assert.deepEqual(sendNotice([{ id: 1, result: "sent", outbox_result: "queued" }], names),
    { text: "Sent the acknowledgement for Robin Vale to the mail service. It goes out within a few minutes.", tone: "ok" });
  assert.deepEqual(sendNotice([{ id: 1, result: "sent", outbox_result: "queued" }, { id: 2, result: "sent", outbox_result: "duplicate" }], names),
    { text: "Sent 2 acknowledgements to the mail service. They go out within a few minutes.", tone: "ok" });
  const mixed = sendNotice([
    { id: 1, result: "sent", outbox_result: "queued" },
    { id: 2, result: "sent", outbox_result: "suppressed", message: "Not sent: this person has unsubscribed from email." },
    { id: 3, result: "failed", message: "Not sent: the PDF couldn't be stored just now. Nothing went out; press Send again in a minute." },
  ], names);
  assert.equal(mixed.text, "Sent the acknowledgement for Robin Vale to the mail service. It goes out within a few minutes. "
    + "Not sent to Kim Ode: this person has unsubscribed from email. "
    + "Not sent to Ash Lee: the PDF couldn't be stored just now. Nothing went out; press Send again in a minute.");
  assert.equal(mixed.tone, "warn");
  const none = sendNotice([{ id: 2, result: "refused", message: "Already sent on Oct 12, 2026 at 8:00 AM Central time by hayden.thorne1@example.com." }], names);
  assert.equal(none.text, "Not sent to Kim Ode: already sent on Oct 12, 2026 at 8:00 AM Central time by hayden.thorne1@example.com.");
  assert.equal(none.tone, "error");
  for (const n of [mixed, none]) assert.doesNotMatch(n.text, PLAIN);
});

test("discard and add each say what happened, once", () => {
  const names = new Map([[1, "Robin Vale"], [2, "Kim Ode"]]);
  assert.equal(discardNotice([{ id: 1, result: "discarded" }], names).text, "Discarded the email for Robin Vale. It was not sent.");
  assert.equal(discardNotice([{ id: 1, result: "discarded" }, { id: 2, result: "discarded" }], names).text, "Discarded 2 emails. None of them was sent.");
  assert.deepEqual(queuedNotice({ queued: [{ to: "robin@example.org" }], skipped: [] }),
    { text: "Added to Waiting to send, for robin@example.org. Nothing is sent until someone presses Send.", tone: "ok" });
  assert.equal(queuedNotice({ queued: [], skipped: [{ receipt_id: 4, receipt_no: "R-1", donor_name: "Kim", reason: "already_waiting", message: "Acknowledgement R-1 is already waiting to send." }] }).tone, "warn");
});

test("after Issue, one notice — what now waits to send, and who has no address", () => {
  assert.equal(issueNotice({ generated: 0, skipped: 0, email: null }, 2026), "Nothing new to issue for 2026.");
  assert.equal(issueNotice({ generated: 2, skipped: 1, email: null }, 2026), "Issued 2 receipts, skipped 1 already receipted.");
  assert.equal(issueNotice({ generated: 3, skipped: 0, email: { queued: 2, skipped: [
    { receipt_id: 9, receipt_no: "R-9", donor_name: "Kim Ode", reason: "no_address", message: "x" },
  ] } }, 2026), "Issued 3 receipts. 2 are waiting to send, under Waiting to send. Kim Ode has no usable email address: download that PDF and post it.");
  assert.equal(issueNotice({ generated: 1, skipped: 0, email: { queued: 1, skipped: [] } }, 2026), "Issued 1 receipt. 1 is waiting to send, under Waiting to send.");
  assert.match(issueNotice({ generated: 1, skipped: 0, email: { queued: 0, skipped: [], failed: true, message: "The acknowledgements were issued, but they couldn't be put in Waiting to send just now. Add them from the Issued list." } }, 2026),
    /^Issued 1 receipt\. The acknowledgements were issued, but/);
});

test("the schedule form says what is missing, beside Save", () => {
  const f = emptyScheduleForm();
  assert.deepEqual(checkScheduleForm(f), { field: "recipients", message: "Tick at least one person to send it to, then save again." });
  assert.equal(checkScheduleForm({ ...f, recipients: ["A"], send_hour: "" }).field, "send_hour");
  assert.equal(checkScheduleForm({ ...f, recipients: ["A"], cadence: "monthly", day_of_month: 29 }).field, "day_of_month");
  assert.equal(checkScheduleForm({ ...f, recipients: ["A"] }), null);
});

test("the body sent is only what applies", () => {
  const f = { ...emptyScheduleForm(), cadence: "monthly", day_of_week: 3, day_of_month: 15, send_hour: 0, recipients: ["A", "A", "B"] };
  assert.deepEqual(scheduleBody("assistance-summary", { calendarYear: "2026", status: "" }, f), {
    report_key: "assistance-summary", filters: { calendarYear: "2026" }, file_format: "xlsx", cadence: "monthly",
    day_of_week: null, day_of_month: 15, send_hour: 0, recipients: ["A", "B"],
  });
  assert.equal(scheduleBody("k", {}, { ...f, cadence: "weekly" }).day_of_month, null);
  assert.equal(scheduleBody("k", {}, { ...f, cadence: "weekly" }).day_of_week, 3);
});

test("a schedule reads as the same sentence the API says", () => {
  assert.equal(describeScheduleForm({ cadence: "weekly", day_of_week: 1, day_of_month: 1, send_hour: 8 }), "Every Monday at 8 AM Central time");
  assert.equal(describeScheduleForm({ cadence: "monthly", day_of_week: 1, day_of_month: 1, send_hour: 8 }, "America/Denver"),
    "On the 1st of every month at 8 AM Mountain time");
  assert.equal(describeScheduleForm({ cadence: "quarterly", day_of_week: 1, day_of_month: 15, send_hour: 12 }, null, 7),
    "On the 15th of Jan, Apr, Jul and Oct at 12 PM (noon) Central time");
  assert.equal(describeScheduleForm({ cadence: "weekly", day_of_week: 5, day_of_month: 1, send_hour: "" }), "Every Friday");
  assert.equal(zoneWords("America/Phoenix"), "Arizona time");
  assert.equal(zoneWords("Europe/Dublin"), "Europe/Dublin");
  assert.deepEqual([ordinal(1), ordinal(2), ordinal(3), ordinal(11), ordinal(22), ordinal(28)], ["1st", "2nd", "3rd", "11th", "22nd", "28th"]);
  assert.deepEqual([hourWords(0), hourWords(9), hourWords(12), hourWords(23)], ["12 AM (midnight)", "9 AM", "12 PM (noon)", "11 PM"]);
});

test("each schedule's notices and lines are words", () => {
  assert.equal(scheduleSavedNotice({ next_run_words: "Nov 1, 2026 at 8:00 AM Central time" }).text,
    "Saved. The first email goes Nov 1, 2026 at 8:00 AM Central time.");
  assert.deepEqual(runNowNotice({ outcome: "partly_sent", summary: "Sent to A. Not sent to B: x." }), { text: "Sent to A. Not sent to B: x.", tone: "warn" });
  assert.equal(runNowNotice({ outcome: "not_sent", summary: "Not sent: y" }).tone, "error");
  assert.equal(lastRunWords(null), "Not sent yet.");
  assert.equal(lastRunWords({ summary: "Sent to Avery Rasmussen.", started_words: "Oct 12, 2026 at 8:00 AM Central time", trigger: "schedule" }),
    "Last run Oct 12, 2026 at 8:00 AM Central time: Sent to Avery Rasmussen.");
  const started = "2026-10-12T13:00:00Z";
  const running = { outcome: "running", summary: null, started_words: "Oct 12, 2026 at 8:00 AM Central time", started_at: started, trigger: "schedule" };
  assert.equal(lastRunWords(running, new Date("2026-10-12T13:02:00Z")), "Sending now (started Oct 12, 2026 at 8:00 AM Central time).",
    "a run in progress has no result yet: never \"null\"");
  assert.equal(lastRunWords(running, new Date("2026-10-12T13:30:00Z")),
    "A send started Oct 12, 2026 at 8:00 AM Central time stopped part way. HESTIA finishes it within a few minutes, sending only to the people it missed.",
    "a scheduled send that stopped is finished by HESTIA (forge-api takes it over after ten minutes)");
  assert.equal(lastRunWords({ ...running, trigger: "run_now" }, new Date("2026-10-12T13:30:00Z")),
    "A send started Oct 12, 2026 at 8:00 AM Central time didn't finish, so some people on the list may not have had it. Press Run now to send it again.",
    "a Run now that stopped is not taken over: the person is told what to do");
  for (const now of [new Date("2026-10-12T13:02:00Z"), new Date("2026-10-12T13:30:00Z")]) assert.doesNotMatch(lastRunWords(running, now), PLAIN);
  assert.equal(recipientsWords([{ name: "Avery Rasmussen", still_member: true }, { name: null, still_member: false }]),
    "Avery Rasmussen and someone no longer in your organization (skipped)");
  assert.equal(scheduleFiltersWords({ calendarYear: "2026", status: "" }, (k) => (k === "calendarYear" ? "Year" : k)), "With the filters: Year 2026");
  assert.equal(scheduleFiltersWords({}, (k) => k), "No filters: every row.");
  /* A donor reads by the name the API read from the record (found clicking 11 Oct: "Donor 23328"). */
  assert.equal(scheduleFiltersWords({ personId: "23328" }, () => "Donor", { personId: "Rclick Ninedonor" }), "With the filters: Donor Rclick Ninedonor");
});

test("Change fills the form from the schedule, ticks each person as the member list spells them, and says who it leaves off", () => {
  const schedule = {
    file_format: "pdf", cadence: "weekly", day_of_week: 3, day_of_month: null, send_hour: 17,
    recipients: [
      { user_id: "AAAAAAAA-0000-0000-0000-000000000001", name: "Avery Rasmussen", still_member: true, hestia_access: true },
      { user_id: "BBBBBBBB-0000-0000-0000-000000000002", name: "Hayden Thorne", still_member: true, hestia_access: false },
      { user_id: "CCCCCCCC-0000-0000-0000-000000000003", name: null, still_member: false },
    ],
  };
  const members = [{ user_id: "aaaaaaaa-0000-0000-0000-000000000001" }, { user_id: "bbbbbbbb-0000-0000-0000-000000000002" }];
  const { form, dropped } = scheduleFormFrom(schedule, members);
  assert.deepEqual(form, { file_format: "pdf", cadence: "weekly", day_of_week: 3, day_of_month: 1, send_hour: 17,
    recipients: ["aaaaaaaa-0000-0000-0000-000000000001"] }, "the member list's own spelling, so the tick shows");
  assert.deepEqual(dropped, ["Hayden Thorne", "someone no longer in your organization"]);
  assert.equal(droppedWords(dropped),
    "Hayden Thorne and someone no longer in your organization can't get it any more (no longer in your organization, or their HESTIA access is off), so saving takes them off this schedule.");
  assert.equal(droppedWords([]), null, "nobody left off: no line");
  const monthly = scheduleFormFrom({ ...schedule, cadence: "monthly", day_of_week: null, day_of_month: 15 }, members).form;
  assert.deepEqual([monthly.day_of_week, monthly.day_of_month], [1, 15]);
  assert.equal(scheduleChangedNotice({ next_run_words: "Oct 14, 2026 at 5:00 PM Central time" }).text,
    "Saved. The next email goes Oct 14, 2026 at 5:00 PM Central time.");
  assert.ok(sameFilters({ calendarYear: "2026", status: "" }, { calendarYear: "2026" }), "a blank filter is no filter");
  assert.ok(!sameFilters({ calendarYear: "2026" }, { calendarYear: "2025" }));
  assert.ok(!sameFilters({}, { status: "Active" }));
});

const act = (action, field_name = null, old_value = null, new_value = null) => ({ action, field_name, old_value, new_value });

test("a member whose HESTIA access was turned off is not offered as a recipient, and a schedule naming them says so", () => {
  const members = [
    { user_id: "A", full_name: "Avery Rasmussen", email: "avery@example.org", hestia_access: true },
    { user_id: "S", full_name: "Sage Whitfield", email: "sage@example.org", hestia_access: false },
    { user_id: "D", full_name: "Dana Gallagher", email: "dana@example.org" },
  ];
  assert.deepEqual(recipientChoices(members).map((m) => m.user_id), ["A", "D"],
    "the API refuses Sage by name if asked; the list does not offer them (an older list that does not say is offered, and the API decides)");
  assert.equal(recipientsWords([
    { name: "Avery Rasmussen", still_member: true, hestia_access: true },
    { name: "Sage Whitfield", still_member: true, hestia_access: false },
  ]), "Avery Rasmussen and Sage Whitfield (HESTIA access turned off: skipped)");
  assert.equal(recipientsWords([{ name: "Dana Gallagher", still_member: true }]), "Dana Gallagher", "a card from an older API reads as before");
});

test("a donor's History says what happened to their acknowledgement", () => {
  assert.equal(describeActivity(act("acknowledgement_queued", "HHF-2026-00012", null, "robin@example.org")),
    "put acknowledgement HHF-2026-00012 in Waiting to send, for robin@example.org");
  assert.equal(describeActivity(act("acknowledgement_emailed", "HHF-2026-00012", null, "robin@example.org")),
    "emailed acknowledgement HHF-2026-00012 to robin@example.org");
  assert.equal(describeActivity(act("acknowledgement_not_sent", "HHF-2026-00012", null, "robin@example.org")),
    "pressed Send on acknowledgement HHF-2026-00012, but it was not sent: this person's email preferences don't allow it");
  assert.equal(describeActivity(act("acknowledgement_discarded", "HHF-2026-00012")),
    "discarded the email for acknowledgement HHF-2026-00012 without sending it");
  assert.equal(describeActivity(act("report_emailed", "report", "Assistance awarded", "Sent to Avery Rasmussen.")),
    "ran the scheduled email: sent to Avery Rasmussen.");
  for (const a of ["acknowledgement_queued", "acknowledgement_emailed", "acknowledgement_not_sent", "acknowledgement_discarded", "report_emailed"]) {
    assert.doesNotMatch(describeActivity(act(a)), PLAIN, a);
  }
});

test("turning email on or off says what happens to what is there", () => {
  assert.match(featureSavedNotice("donor_email", "Email acknowledgements to donors", true), /^Saved\. Emailing acknowledgements is on: .* waits under Acknowledgements, Waiting to send, until someone presses Send\.$/);
  assert.equal(featureSavedNotice("donor_email", "Email acknowledgements to donors", false),
    "Saved. Emailing acknowledgements is off. Anything waiting to send stays in the list, unsent, until it is turned back on.");
  assert.match(featureSavedNotice("report_email", "Scheduled report emails", true), /^Saved\. Scheduled report emails are on/);
  assert.match(featureSavedNotice("report_email", "Scheduled report emails", false), /Your schedules are kept, and nothing is sent/);
  assert.match(OFF_MEANS.donor_email, /nothing is emailed to donors/);
  assert.match(OFF_MEANS.report_email, /no report is emailed/);
});

test("Waiting to send fits the card at 1280px: the address sits under the donor's name, not in a column of its own", async () => {
  // Found clicking, 10 Oct 2026: each row's Send sat past the card's right
  // edge behind a sideways scroll.
  const src = (await import("node:fs")).readFileSync(new URL("../src/pages/forge/ForgeOutboundQueue.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(src, />To<\/th>/, "no To column in either table");
  assert.equal((src.match(/<div className="break-all text-xs text-slate-500">\{r\.to_address\}<\/div>/g) ?? []).length, 2);
});

test("an issued receipt's row names its live email in words and offers Add only when it has none", async () => {
  const { issuedEmailAction } = await import("../src/pages/forge/forgeEmail.ts");
  const base = { featuresLoaded: true, emailOn: true, canWrite: true, issued: true, hasAddress: true, stage: null };
  assert.deepEqual(issuedEmailAction(base), { kind: "button" });
  assert.deepEqual(issuedEmailAction({ ...base, featuresLoaded: false }), { kind: "none" }, "nothing until the switches load");
  assert.deepEqual(issuedEmailAction({ ...base, stage: "waiting" }), { kind: "words", text: "Waiting to send" }, "never a button that would be refused");
  assert.deepEqual(issuedEmailAction({ ...base, stage: "sending" }), { kind: "words", text: "Being sent" });
  assert.deepEqual(issuedEmailAction({ ...base, stage: "sent", emailedAt: "2026-10-10T21:50:00Z" }), { kind: "words", text: "Emailed Oct 10, 2026" });
  assert.deepEqual(issuedEmailAction({ ...base, canWrite: false }), { kind: "none" });
  assert.deepEqual(issuedEmailAction({ ...base, canWrite: false, stage: "waiting" }), { kind: "words", text: "Waiting to send" }, "a reader still sees what happened");
  assert.deepEqual(issuedEmailAction({ ...base, hasAddress: false }), { kind: "none" });
  assert.deepEqual(issuedEmailAction({ ...base, emailOn: false }), { kind: "none" });
});

test("the Issued row draws its email left of View and PDF, and donated property states no deductible figure", async () => {
  const src = (await import("node:fs")).readFileSync(new URL("../src/pages/forge/ForgeReceiptsPage.tsx", import.meta.url), "utf8");
  const row = src.slice(src.indexOf("const a = issuedEmailAction("), src.indexOf("{r.issued_at && (", src.indexOf("const a = issuedEmailAction(")));
  assert.ok(row.indexOf("Add to Waiting to send") < row.indexOf(">View</Button>"), "the email comes before View");
  assert.match(src, /r\.has_cash_gift === 0\s*\? <span className="text-slate-400" title="No value is stated for donated property">—<\/span>/);
  assert.match(src, /label: 'Deductible', value: \(r: ReceiptRow\) => \(r\.has_cash_gift === 0 \? '' :/);
  assert.match(src, /<ForgeOutboundQueue refreshKey=\{refresh \+ queueKey\} onChanged=\{issuedChanged\} \/>/);
  // An Add re-reads the queue and the Issued list, never the whole page (it jumped to the top).
  assert.match(src, /if \(out\.queued\.length\) \{ setQueueKey\(\(k\) => k \+ 1\); setIssuedReload\(\(k\) => k \+ 1\); \}/);
  const load = src.slice(src.indexOf("Only the first load blanks the page"), src.indexOf("withParams((p) => listReceipts(p)),"));
  assert.doesNotMatch(load, /setLoading\(true\)/, "a reload never blanks the page");
  // It fits the card at 1280px: the kind under the number, small buttons, the label on one line.
  assert.doesNotMatch(src, /<th className="py-2 pr-4 font-semibold">Kind<\/th>/);
  assert.match(src, /<span className="whitespace-nowrap">Add to Waiting to send<\/span>/);
});

test("a row's notice moves to the card once the row has left the list (a Send said nothing)", async () => {
  const { noticeHome } = await import("../src/pages/forge/forgeEmail.ts");
  assert.equal(noticeHome(35, [34, 35]), 35, "still listed: on its row");
  assert.equal(noticeHome(34, [35]), "card", "sent and gone: in the card");
  assert.equal(noticeHome("card", []), "card");
  const src = (await import("node:fs")).readFileSync(new URL("../src/pages/forge/ForgeOutboundQueue.tsx", import.meta.url), "utf8");
  assert.equal((src.match(/\{notice && home === 'card' && <NoticeLine/g) ?? []).length, 2);
  assert.match(src, /\{notice && home === r\.outbound_review_id && <NoticeLine/);
});

/* At 1024px each row's Send still sat past the card's edge (clicked 31 Oct,
   book Test 29.11): the row's buttons wrap inside their cell instead. */
test("each waiting email's Send stays inside the card at narrow widths", async () => {
  const src = (await import("node:fs")).readFileSync(new URL("../src/pages/forge/ForgeOutboundQueue.tsx", import.meta.url), "utf8");
  assert.match(src, /<div className="flex flex-wrap justify-end gap-2">\s*<Button size="sm" onClick=\{\(\) => view\(r\)\}>/);
});
