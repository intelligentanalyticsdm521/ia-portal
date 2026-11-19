// The words on the cold sender card once a domain exists (Settings -> SPARK ->
// Senders -> Sending domain for Cold Emails).
//
// 2 Nov 2026, Brandon: simple, never about buying or payment. KEPT.
// 17 Nov 2026, Brandon: "unacceptable. I need to be able to do the process ...
// it's telling me they are done and/or being set up so they need to be getting
// worked on or if there is a problem we need a retry button or an open support
// ticket if there continues to be an issue." The one sentence that stood for
// four situations ("Success! ... up to 48 hours") is gone. Approved mockup
// knowledge-base/walks/MOCKUP_COLD_SENDER_CARD_2026-11-17.html (states A to I),
// scope SCOPE_COLD_SENDER_DO_IT_IN_THE_PORTAL_2026-11-17 section 5; his caveat:
// "approved as long as you can keep it as the select the mailbox names".
//
// Every sentence below is the mockup's, word for word, for the same facts.
// RED on review/1117 14101d4b: cardView, headline and stepLines do not exist,
// and statusLabel still says "Success! ... 48 hours".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as lib from "../src/lib/sendingDomain.ts";

const { cardView, headline, stepLines, leadsIncludesLine, STATUS_UNKNOWN_WORDS, NAMES_HEADING, NAMES_BUTTON } = lib;
const SRC = readFileSync(new URL("../src/lib/sendingDomain.ts", import.meta.url), "utf8");
const CARD = readFileSync(new URL("../src/components/spark/SendingDomainCard.tsx", import.meta.url), "utf8");

// The reader's clock: local time, so the words are the same on any machine.
const at = (y, mo, d, h = 0, mi = 0) => new Date(y, mo - 1, d, h, mi);
const iso = (...a) => at(...a).toISOString();
const NOW = at(2026, 11, 17, 15, 4);

const ACME = ["dana", "dana.reyes", "dreyes"].map((l) => `${l}@acmeplumbing.net`);
const IA = ["brandon", "brandon.sheriff", "bsheriff"].map((l) => `${l}@intelligentanalyticsdm.net`);
const step = (n, key, state, over = {}) => ({ n, key, state, waiting_on: null, since: null, done_at: null, ...over });
function setup({ state, current, steps, addresses = ACME, made = [], replyTo = "dana@acmeplumbing.com", ...over }) {
  const s = [
    step(1, "domain", "todo"), step(2, "records", "todo"), step(3, "email", "todo"),
    step(4, "mailboxes", "todo", { planned: addresses.length, made: made.length, addresses: addresses.map((a) => ({ address: a, made: made.includes(a) })) }),
    step(5, "replies", "todo", { reply_to: replyTo, confirmed: 0, total: 0 }),
  ];
  for (const [n, patch] of Object.entries(steps || {})) Object.assign(s[n - 1], patch);
  return { current, state, stuck: state === "stuck", stopped: state === "stopped", names_pending: false, planned_names: addresses.map((a) => a.split("@")[0]), auto_setup: false, last_checked_at: null, ticket: null, ticket_pending: false, steps: s, ...over };
}
const view = (domain, s, extra = {}) => cardView({ domain: { domain, status: "x" }, setup: s, reply_to: s.steps[4].reply_to, send_capacity: null, mailboxes: [], ...extra }, NOW);
const details = (v) => v.lines.map((l) => l.detail);
const titles = (v) => v.lines.map((l) => l.title + (l.who ? ` [${l.who}]` : ""));
const marks = (v) => v.lines.map((l) => l.mark);
const buttons = (v) => v.buttons.map((b) => `${b.primary ? "*" : ""}${b.label}`);

test("the sentence that was never true is gone: no 'Success!', no '48 hours', no statusLabel", () => {
  for (const text of [SRC, CARD]) {
    assert.doesNotMatch(text.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, ""), /Success!|48 hours|up to two days/i);
  }
  assert.equal(lib.statusLabel, undefined);
  assert.doesNotMatch(CARD, /statusLabel/);
  assert.doesNotMatch(CARD, /is yours\. We're setting up its mailboxes/, "the vague line after OK, set up is gone too");
});

test("A. Leads just bought: step 1 of 5, the Leads note, the four steps to come, Check again now", () => {
  const s = setup({ state: "setting_up", current: 1, auto_setup: true, last_checked_at: iso(2026, 11, 17, 14, 10), steps: { 1: { state: "working", waiting_on: "us", since: iso(2026, 11, 17, 14, 8) } } });
  const v = view("acmeplumbing.net", s);
  assert.deepEqual(v.headline, { text: "Setting up: step 1 of 5", tone: "plain" });
  assert.deepEqual(v.note, { tone: "info", lead: "", text: "Your Leads plan includes this. We're setting it up for you; there is nothing to press." });
  assert.deepEqual(marks(v), ["work", "todo", "todo", "todo", "todo"]);
  assert.deepEqual(titles(v), ["Sending domain registered", "Email records set", "Email turned on for the domain", "Sending mailboxes made (3)", "Replies forwarded to dana@acmeplumbing.com"]);
  assert.deepEqual(details(v), ["Registering acmeplumbing.net. Usually a few minutes. We check every 10 minutes.", "", "", "dana@, dana.reyes@, dreyes@", ""]);
  assert.deepEqual(buttons(v), ["Check again now"]);
  assert.equal(v.checked, "Last checked 2:10 PM");
  assert.equal(v.askNames, false);
});

test("the owner's caveat: a setup the Leads plan started asks for the mailbox names; the note says there IS one thing for them", () => {
  const s = setup({ state: "setting_up", current: 1, auto_setup: true, names_pending: true, steps: { 1: { state: "working", waiting_on: "us" } } });
  const v = view("acmeplumbing.net", s);
  assert.equal(v.askNames, true);
  assert.equal(v.note.text, "Your Leads plan includes this. We're setting it up for you. One thing for you: confirm your sending mailbox names.");
  assert.doesNotMatch(v.note.text, /nothing to press/, "it would not be true while the names wait");
  assert.equal(NAMES_HEADING, "Your sending mailboxes (change any of them)", "the approved state L words");
  assert.equal(NAMES_BUTTON, "OK, use these names");
  // email is on and only the names are left: step 4 waits on the owner
  const waiting = setup({ state: "waiting_names", current: 4, auto_setup: true, names_pending: true, steps: { 1: { state: "done", done_at: iso(2026, 11, 17, 14, 14) }, 2: { state: "done", done_at: iso(2026, 11, 17, 14, 14) }, 3: { state: "done", done_at: iso(2026, 11, 17, 14, 40) }, 4: { state: "waiting", waiting_on: "you" } } });
  const w = view("acmeplumbing.net", waiting);
  assert.deepEqual(w.headline, { text: "Setting up: step 4 of 5. Waiting on you.", tone: "plain" });
  assert.equal(titles(w)[3], "Sending mailboxes made (3) [Waiting on you]");
  assert.equal(details(w)[3], "Confirm your sending mailbox names above. We make them as soon as you do.");
  assert.equal(w.askNames, true);
});

test("B. Domain registered, writing its email records", () => {
  const s = setup({ state: "setting_up", current: 2, last_checked_at: iso(2026, 11, 17, 14, 14), steps: { 1: { state: "done", done_at: iso(2026, 11, 17, 14, 14) }, 2: { state: "working", waiting_on: "us", since: iso(2026, 11, 17, 14, 14) } } });
  const v = view("acmeplumbing.net", s);
  assert.equal(v.headline.text, "Setting up: step 2 of 5");
  assert.deepEqual(marks(v), ["done", "work", "todo", "todo", "todo"]);
  assert.equal(details(v)[0], "Done Nov 17, 2:14 PM");
  assert.equal(details(v)[1], "Writing the records that make your mail trusted. Usually under a minute.");
  assert.deepEqual(buttons(v), ["Check again now"]);
  assert.equal(v.checked, "Last checked 2:14 PM");
  assert.equal(v.note, null);
});

test("C. A step failed and is being retried: how many tries, since when, when a ticket opens, Try again now", () => {
  const s = setup({ state: "retrying", current: 2, last_checked_at: iso(2026, 11, 17, 14, 34), steps: { 1: { state: "done", done_at: iso(2026, 11, 17, 14, 14) }, 2: { state: "problem", waiting_on: "us", retrying: true, tries: 3, since: iso(2026, 11, 17, 14, 14), limit_at: iso(2026, 11, 17, 16, 14) } } });
  const v = view("acmeplumbing.net", s);
  assert.deepEqual(v.headline, { text: "Step 2 of 5 didn't work yet. We're retrying.", tone: "warn" });
  assert.deepEqual(marks(v), ["done", "prob", "todo", "todo", "todo"]);
  assert.equal(details(v)[1], "The last try didn't work. We try again every 10 minutes. Tried 3 times since 2:14 PM. If it is still not done by 4:14 PM we open a support ticket for you.");
  assert.deepEqual(buttons(v), ["*Try again now"]);
  assert.equal(v.checked, "Last tried 2:34 PM");
});

test("D. Waiting on our team, inside the usual time", () => {
  const s = setup({ state: "waiting_team", current: 3, last_checked_at: iso(2026, 11, 17, 15, 4), steps: { 1: { state: "done", done_at: iso(2026, 11, 17, 14, 14) }, 2: { state: "done", done_at: iso(2026, 11, 17, 14, 14) }, 3: { state: "waiting", waiting_on: "team", since: iso(2026, 11, 17, 14, 14) } } });
  const v = view("acmeplumbing.net", s);
  assert.deepEqual(v.headline, { text: "Setting up: step 3 of 5. Waiting on our team, not on you.", tone: "plain" });
  assert.deepEqual(marks(v), ["done", "done", "wait", "todo", "todo"]);
  assert.equal(titles(v)[2], "Email turned on for the domain [Waiting on our team]");
  assert.equal(details(v)[2], "Our team turns email on for your domain by hand. Started Nov 17, 2:14 PM. Usually done within 1 business day.");
  assert.match(details(v)[3], /Made within 10 minutes of step 3\.$/);
  assert.deepEqual(buttons(v), ["Check again now"]);
  assert.equal(v.checked, "Last checked 3:04 PM: still waiting on our team.");
});

test("E. Stuck past the limit, ticket opened (IA's own row today)", () => {
  const s = setup({
    state: "stuck", current: 3, addresses: IA, replyTo: null, last_checked_at: iso(2026, 11, 17, 13, 50),
    ticket: { id: "7F3A2C1B-0000-4000-8000-000000000001", ref: "7F3A2C1B", opened_at: iso(2026, 11, 14, 11, 23), step: 3 },
    steps: { 1: { state: "done", done_at: iso(2026, 11, 2, 9, 45) }, 2: { state: "done", done_at: iso(2026, 11, 2, 9, 46) }, 3: { state: "problem", waiting_on: "team", since: iso(2026, 11, 13, 11, 23) } },
  });
  const v = view("intelligentanalyticsdm.net", s);
  assert.deepEqual(v.note, { tone: "warn", lead: "This is taking longer than it should.", text: "We opened support ticket #7F3A2C1B for you on Nov 14 at 11:23 AM. You don't need to do anything." });
  assert.deepEqual(v.headline, { text: "Step 3 of 5: waiting on our team for 4 days", tone: "warn" });
  assert.deepEqual(marks(v), ["done", "done", "prob", "todo", "todo"]);
  assert.deepEqual(details(v).slice(0, 2), ["Done Nov 2", "Done Nov 2"]);
  assert.equal(titles(v)[2], "Email turned on for the domain [Waiting on our team]");
  assert.equal(details(v)[2], "Waiting since Nov 13, 11:23 AM (4 days). This usually takes 1 business day. Ticket #7F3A2C1B is open.");
  assert.equal(details(v)[3], "brandon@, brandon.sheriff@, bsheriff@. Made within 10 minutes of step 3.");
  assert.equal(titles(v)[4], "Replies forwarded to your inbox");
  assert.deepEqual(buttons(v), ["*Check again now", "See the ticket"]);
  assert.equal(v.checked, "Last checked 1:50 PM");
});

test("stuck and the ticket could not be opened yet: the card says we are telling our team, never that a ticket exists", () => {
  const s = setup({ state: "stuck", current: 3, ticket: null, ticket_pending: true, steps: { 1: { state: "done" }, 2: { state: "done" }, 3: { state: "problem", waiting_on: "team", since: iso(2026, 11, 13, 11, 23) } } });
  const v = view("acmeplumbing.net", s);
  assert.equal(v.note.text, "We are telling our team now. You don't need to do anything.");
  assert.match(details(v)[2], /This usually takes 1 business day\. We are telling our team now\.$/);
  assert.deepEqual(buttons(v), ["*Check again now"], "no See the ticket without a ticket");
  assert.doesNotMatch(JSON.stringify(v), /ticket #|Ticket #/);
});

test("F. Making the mailboxes: 1 of 3, which one is made and which are being made", () => {
  const s = setup({ state: "setting_up", current: 4, addresses: IA, made: [IA[0]], replyTo: null, last_checked_at: iso(2026, 11, 17, 14, 41), steps: { 1: { state: "done", done_at: iso(2026, 11, 2, 9, 45) }, 2: { state: "done", done_at: iso(2026, 11, 2, 9, 46) }, 3: { state: "done", done_at: iso(2026, 11, 17, 14, 40) }, 4: { state: "working", waiting_on: "us", since: iso(2026, 11, 17, 14, 40) } } });
  const v = view("intelligentanalyticsdm.net", s);
  assert.equal(v.headline.text, "Setting up: step 4 of 5");
  assert.deepEqual(marks(v), ["done", "done", "done", "work", "todo"]);
  assert.equal(details(v)[2], "Done Nov 17, 2:40 PM");
  assert.equal(titles(v)[3], "Sending mailboxes made: 1 of 3");
  assert.equal(details(v)[3], "brandon@ made. brandon.sheriff@ and bsheriff@ are being made now.");
  assert.equal(v.checked, "Last checked 2:41 PM");
});

test("a refused mailbox (the same picture as C, on step 4): which are made, which could not be, the retry and the ticket time", () => {
  const s = setup({ state: "retrying", current: 4, made: [ACME[0]], steps: { 1: { state: "done" }, 2: { state: "done" }, 3: { state: "done" }, 4: { state: "problem", waiting_on: "us", retrying: true, refused: ACME[1], tries: 2, since: iso(2026, 11, 17, 14, 40), limit_at: iso(2026, 11, 17, 16, 40) } } });
  const v = view("acmeplumbing.net", s);
  assert.equal(v.headline.text, "Step 4 of 5 didn't work yet. We're retrying.");
  assert.equal(details(v)[3], "dana@ made. dana.reyes@ couldn't be made yet. We try again every 10 minutes. Tried 2 times since 2:40 PM. If it is still not done by 4:40 PM we open a support ticket for you.");
  assert.deepEqual(buttons(v), ["*Try again now"]);
});

const DAY = { cap_today: 20, sent_today: 0, sending_day: 1, ramping: true, status: "active" };
test("G. Ready to send; one thing left for you: the confirmation emails, Send them again", () => {
  const s = setup({ state: "waiting_owner", current: 5, addresses: IA, made: IA, replyTo: "brandon@intelligentanalyticsdm.com", steps: { 1: { state: "done" }, 2: { state: "done" }, 3: { state: "done" }, 4: { state: "done", done_at: iso(2026, 11, 17, 14, 42) }, 5: { state: "waiting", waiting_on: "you", confirmed: 0, total: 3, sent_at: iso(2026, 11, 17, 14, 42) } } });
  const v = view("intelligentanalyticsdm.net", s, { send_capacity: 60, mailboxes: IA.map((a) => ({ address: a, ...DAY })) });
  assert.deepEqual(v.headline, { text: "Ready to send. One thing left for you.", tone: "ok" });
  assert.deepEqual(marks(v), ["done", "wait"], "the four finished steps fold into one row");
  assert.deepEqual(titles(v), ["Domain, email records, email and 3 mailboxes", "Replies forwarded to brandon@intelligentanalyticsdm.com [Waiting on you]"]);
  assert.equal(details(v)[0], "Done Nov 17, 2:42 PM");
  assert.equal(details(v)[1], "We sent 3 confirmation emails to brandon@intelligentanalyticsdm.com on Nov 17 at 2:42 PM, one for each mailbox. Click the link in each so replies reach you. Until then replies stay in the sending mailbox. Confirmed so far: 0 of 3.");
  assert.deepEqual(buttons(v), ["*Send them again", "Check again now"]);
  assert.equal(v.showMailboxes, true);
  assert.equal(v.finishedLine, null);
  // one mailbox (Essentials): the singular words of the scope's state 13
  const one = setup({ state: "waiting_owner", current: 5, addresses: [ACME[0]], made: [ACME[0]], steps: { 4: { state: "done", done_at: iso(2026, 11, 17, 14, 42) }, 5: { state: "waiting", waiting_on: "you", confirmed: 0, total: 1, sent_at: iso(2026, 11, 17, 14, 42) } } });
  const o = view("acmeplumbing.net", one);
  assert.equal(details(o)[1], "We sent a confirmation email to dana@acmeplumbing.com on Nov 17 at 2:42 PM. Click the link in it so replies reach you. Until then replies stay in the sending mailbox. Confirmed so far: 0 of 1.");
  assert.deepEqual(buttons(o), ["*Send it again", "Check again now"]);
  assert.equal(titles(o)[0], "Domain, email records, email and 1 mailbox");
});

test("H. Ready to send (finished): one line with when it was set up, where replies go and sends left; no steps, no buttons", () => {
  const s = setup({ state: "ready", current: null, addresses: IA, made: IA, replyTo: "brandon@intelligentanalyticsdm.com", steps: { 1: { state: "done" }, 2: { state: "done" }, 3: { state: "done" }, 4: { state: "done", done_at: iso(2026, 11, 17, 14, 42) }, 5: { state: "done" } } });
  const v = view("intelligentanalyticsdm.net", s, { send_capacity: 68 });
  assert.deepEqual(v.headline, { text: "Ready to send", tone: "ok" });
  assert.equal(v.finishedLine, "Set up Nov 17. Replies go to brandon@intelligentanalyticsdm.com. Sends left today across your mailboxes: 68.");
  assert.deepEqual([v.lines.length, v.buttons.length, v.checked, v.note, v.showMailboxes], [0, 0, "", null, true]);
});

test("I. Setup stopped: the red note with the ticket, where it stopped, See the ticket, and nothing else", () => {
  const s = setup({ state: "stopped", current: 3, stopped_at: iso(2026, 12, 1, 10, 0), ticket: { id: "x", ref: "7F3A2C1B", opened_at: iso(2026, 11, 17, 14, 14), step: 3 }, steps: { 1: { state: "done" }, 2: { state: "done" }, 3: { state: "stopped" } } });
  const v = cardView({ domain: { domain: "acmeplumbing.net", status: "failed" }, setup: s, reply_to: null, send_capacity: null, mailboxes: [] }, at(2026, 12, 2, 9, 0));
  assert.deepEqual(v.note, { tone: "bad", lead: "Setup stopped.", text: "We could not finish acmeplumbing.net. Support ticket #7F3A2C1B is open and our team will contact you. Nothing more was charged." });
  assert.deepEqual(v.headline, { text: "Stopped at step 3 of 5 on Dec 1", tone: "bad" });
  assert.deepEqual([v.lines.length, buttons(v), v.askNames, v.showMailboxes], [0, ["See the ticket"], false, false]);
});

test("every status names who it waits on, or that it is done or stopped; no line says bought, purchase or payment (2 Nov rule)", () => {
  const cases = [
    setup({ state: "setting_up", current: 1, steps: { 1: { state: "working", waiting_on: "us" } } }),
    setup({ state: "setting_up", current: 2, steps: { 1: { state: "done" }, 2: { state: "working", waiting_on: "us" } } }),
    setup({ state: "retrying", current: 2, steps: { 2: { state: "problem", retrying: true, tries: 1 } } }),
    setup({ state: "waiting_team", current: 3, steps: { 3: { state: "waiting", waiting_on: "team", since: iso(2026, 11, 17, 14, 14) } } }),
    setup({ state: "stuck", current: 3, steps: { 3: { state: "problem", waiting_on: "team", since: iso(2026, 11, 13, 11, 23) } } }),
    setup({ state: "stuck", current: 1, steps: { 1: { state: "problem", waiting_on: "us", since: iso(2026, 11, 17, 10, 0) } } }),
    setup({ state: "stuck", current: 2, steps: { 2: { state: "problem", waiting_on: "us", since: iso(2026, 11, 17, 10, 0) } } }),
    setup({ state: "stuck", current: 4, made: [ACME[0]], steps: { 4: { state: "problem", waiting_on: "us", refused: ACME[1], since: iso(2026, 11, 17, 10, 0) } } }),
    setup({ state: "waiting_names", current: 4, names_pending: true, steps: { 4: { state: "waiting", waiting_on: "you" } } }),
    setup({ state: "setting_up", current: 4, steps: { 4: { state: "working", waiting_on: "us" } } }),
    setup({ state: "waiting_owner", current: 5, steps: { 5: { state: "waiting", waiting_on: "you", total: 3 } } }),
    setup({ state: "ready", current: null }),
    setup({ state: "stopped", current: 3 }),
  ];
  const WHO = /Setting up: step [1-5] of 5|didn't work yet\. We're retrying\.|waiting on (our team|us) for|Waiting on our team|Waiting on you|Ready to send|Stopped at step/;
  for (const s of cases) {
    const h = headline(s, NOW);
    assert.match(h.text, WHO, `${s.state}/${s.current}: ${h.text}`);
    const v = view("acmeplumbing.net", s);
    const all = [h.text, v.note?.lead, v.note?.text, v.finishedLine, v.checked, ...v.lines.flatMap((l) => [l.title, l.detail, l.who]), ...v.buttons.map((b) => b.label)].filter(Boolean).join(" | ");
    assert.doesNotMatch(all, /bought|purchas|payment|paid\b/i, all);
    assert.doesNotMatch(all, /tenant|hostinger|hpanel|undefined|NaN|null/i, all);
  }
  // a stuck machine step says us, not our team; the retry button is never offered on a finished or stopped domain
  assert.equal(headline(cases[5], NOW).text, "Step 1 of 5: waiting on us for 5 hours");
  for (const s of [cases[11], cases[12]]) assert.ok(!view("acmeplumbing.net", s).buttons.some((b) => b.id === "retry"));
  assert.deepEqual(stepLines(null), []);
  assert.equal(cardView({ domain: null }), null);
});

test("an API that does not say where the setup is: only what is certain, never 'Success'", () => {
  const v = cardView({ domain: { domain: "acmeplumbing.net", status: "needs_mail_order" }, setup: null, mailboxes: [], send_capacity: null }, NOW);
  assert.deepEqual([v.headline.text, buttons(v)], ["Setting up", ["Check again now"]]);
  assert.equal(cardView({ domain: { domain: "acmeplumbing.net", status: "active" }, setup: null, mailboxes: [], send_capacity: 60 }, NOW).headline.text, "Ready to send");
});

test("J and the Leads line: the unknown-status sentence and what the Leads package says it includes", () => {
  assert.equal(STATUS_UNKNOWN_WORDS, "We can't read your sending domain's status right now. Nothing is lost and nothing was bought. Try again in a minute.");
  assert.equal(leadsIncludesLine(3), "Includes your cold email sending domain and 3 sending mailboxes. We set them up for you.");
  assert.equal(leadsIncludesLine(1), "Includes your cold email sending domain and 1 sending mailbox. We set them up for you.");
  const tiers = readFileSync(new URL("../src/lib/sparkLeadsTiers.ts", import.meta.url), "utf8");
  assert.deepEqual([...tiers.matchAll(/leadsIncludesLine\((\d)\)/g)].map((m) => m[1]), ["1", "2", "3"], "Essentials 1, Growth 2, Authority 3");
});

// 19 Nov 2026 (D-COLD-HEADLINE-NOT-ON-YOU-WITH-NAMES, found clicking the Leads start on the spare stack): with
// the owner's mailbox names still to confirm (the names form and "One thing for you" above), the headline said
// "Setting up: step 3 of 5. Waiting on our team, not on you." The "not on you" was not true. RED before.
test("while the mailbox names wait on the owner, the headline never says 'not on you'", () => {
  const s = setup({ state: "waiting_team", current: 3, names_pending: true, auto_setup: true, steps: { 3: { state: "waiting", waiting_on: "team", since: iso(2026, 11, 19, 14, 8) } } });
  assert.equal(headline(s, NOW).text, "Setting up: step 3 of 5. Waiting on our team, and on you for your mailbox names.");
  const plain = setup({ state: "waiting_team", current: 3, steps: { 3: { state: "waiting", waiting_on: "team", since: iso(2026, 11, 19, 14, 8) } } });
  assert.equal(headline(plain, NOW).text, "Setting up: step 3 of 5. Waiting on our team, not on you.", "unchanged when nothing waits on the owner");
});
