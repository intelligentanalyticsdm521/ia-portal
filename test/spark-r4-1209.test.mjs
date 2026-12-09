// Codex rel-spark r3 (9 Dec 2026): Renewals due in the summary strip, next step + owner on the card, suggested deal name selected on focus.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { renewalsDue, dealNextLine } from "../src/lib/salesBoard.ts";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const deal = (o) => ({ id: 1, title: "D", value: 100, status: "open", stage_id: 1, expected_close_date: null, ...o });

test("Renewals due: a count and each name with its full date, soonest first; none when nothing is due", () => {
  const due = renewalsDue([
    deal({ id: 2, title: "Birch HOA", growth_kind: "renewal", expected_close_date: "2026-11-12" }),
    deal({ id: 1, title: "Acme Lawn", growth_kind: "renewal", expected_close_date: "2026-11-04" }),
    deal({ id: 3, title: "Upsell", growth_kind: "upsell" }),
  ], new Date("2026-10-01"));
  assert.equal(due.label, "Renewals due: 2");
  assert.deepEqual(due.items.map((i) => i.text), ["Acme Lawn (Nov 4, 2026)", "Birch HOA (Nov 12, 2026)"]);
  assert.equal(renewalsDue([deal({})]), null);
  const p = read("src/pages/spark/SparkDealsPage.tsx");
  assert.match(p, /onClick=\{\(\) => setDealsShow\("renewals"\)\} data-renewals-due-label/);
  assert.match(p, /onClick=\{\(\) => setOpenDealId\(it\.id\)\} data-renewals-due-name/);
});

test("A card says its next step, when it closes and who owns it, on one line", () => {
  assert.equal(dealNextLine("Make a proposal", "2026-12-10", null), "Next: Make a proposal · Closes Thu Dec 10 · No owner yet");
  assert.equal(dealNextLine("Log a call", null, "Avery Rasmussen"), "Next: Log a call · No close date · Avery Rasmussen");
  assert.match(read("src/pages/spark/SparkDealsPage.tsx"), /data-deal-next-line=\{d\.id\}>\{dealNextLine\(nextFor\(d\)\.label, d\.expected_close_date, who\)\}/);
});

test("New deal: the name prefilled from the customer is marked suggested and fully selected on focus", () => {
  const p = read("src/pages/spark/SparkDealsPage.tsx");
  assert.match(p, /"Deal \(suggested\)" : "Deal"/);
  assert.match(p, /onFocus=\{\(e\) => e\.currentTarget\.select\(\)\}/);
});

import { renewalRows, renewalWhen } from "../src/lib/salesBoard.ts";
import { coldMailboxWords, coldDomainLine } from "../src/lib/senderHeader.ts";
import { leadsTotalWords } from "../src/lib/leadInboxView.ts";

test("r4 phone: a renewal date that has passed says so, with the year, and never reads as overdue by accident", () => {
  const rows = renewalRows([deal({ id: 1, title: "Acme", growth_kind: "renewal", expected_close_date: "2026-11-04" }), deal({ id: 2, title: "Birch", growth_kind: "renewal", expected_close_date: "2027-01-05" })], new Date("2026-12-09"));
  assert.equal(renewalWhen(rows[0]), "renewal date passed Nov 4, 2026");
  assert.equal(renewalWhen(rows[1]), "Jan 5, 2027");
  assert.equal(renewalsDue([deal({ id: 1, title: "Acme", growth_kind: "renewal", expected_close_date: "2026-11-04" })], new Date("2026-12-09")).items[0].text, "Acme (renewal date passed Nov 4, 2026)");
});

test("r4 phone: the sender summary counts what can send NOW, and the domain has its own line", () => {
  const cold = { domain: { domain: "mail.example", status: "active" }, mailboxes: [{ status: "active", ramping: true, sending_day: 3 }, { status: "paused" }] };
  assert.equal(coldMailboxWords(cold, new Date("2026-12-14T12:00:00Z")), "0 of 2 mailboxes can send now: 1 warming up (ready Dec 18), 1 paused");
  assert.equal(coldMailboxWords({ domain: { domain: "x", status: "active" }, mailboxes: [{ status: "active" }, { status: "active" }] }), "2 of 2 mailboxes can send now");
  assert.equal(coldDomainLine(cold), "Cold email domain mail.example: ready to send");
  assert.doesNotMatch(coldMailboxWords(cold), /, ready/);
  assert.match(read("src/pages/spark/SparkSenderDomainsPage.tsx"), /data-cold-domain-line/);
});

test("r4 phone: Source chips scroll sideways in a sticky row with the filtered total beside them", () => {
  assert.equal(leadsTotalWords(5), "5 leads");
  assert.equal(leadsTotalWords(1), "1 lead");
  const p = read("src/pages/spark/SparkLeadInboxPage.tsx");
  assert.match(p, /sticky top-0 z-10[^"]*sm:static[^"]*" data-lead-source-chips/);
  assert.match(p, /overflow-x-auto whitespace-nowrap[^"]*" data-lead-source-scroll/);
  assert.match(p, /data-lead-filtered-total>\{leadsTotalWords\(meta\?\.total \?\? leads\.length\)\}/);
});

test("r4 phone: the lead row menu (the dots) has Block this domain, on a computer and on a phone", () => {
  const p = read("src/pages/spark/SparkLeadInboxPage.tsx");
  assert.match(p, /key: "suppress", label: "Block this domain"/);
  assert.match(p, /<RowActions title=\{leadTitle\(l\)\} actions=\{rowMenu\(l\)/);
});

import { inlineMatchField } from "../src/lib/customers/duplicateModel.ts";
import { savedOnRecordLine } from "../src/lib/customers/addCustomerModel.ts";

test("r12: the match card also stands under the field that matched, and one press saves AND opens the record with the Saved line", () => {
  assert.equal(inlineMatchField({ case: "spark_contact", slot: "person", kind: "person", id: 1, matched_on: "phone" }), "phone");
  assert.equal(inlineMatchField({ case: "spark_contact", slot: "person", kind: "person", id: 1, matched_on: "email" }), "email");
  assert.equal(inlineMatchField({ case: "spark_contact", slot: "person", kind: "person", id: 1 }), "email");
  assert.equal(savedOnRecordLine("Drew Zzfive", ["Added now: phone 555-0142"]), "Saved. Added to Drew Zzfive. No new contact was made. Added: phone 555-0142.");
  assert.equal(savedOnRecordLine("Drew Zzfive", ["Added now: nothing new, they already had everything you typed"]), "Saved. Added to Drew Zzfive. No new contact was made. Drew already had these details.");
  const d = read("src/components/customers/AddCustomerDrawer.tsx");
  assert.match(d, /afterEmail=\{[^}]*inlineMatchField\(m\) === "email"/);
  assert.match(d, /afterPhone=\{[^}]*inlineMatchField\(m\) === "phone"/);
  assert.match(d, /onClick=\{\(\) => pressAnswer\(matchId\(m\), "use", true\)\}/);
  assert.match(d, /navigate\(`\/app\/services\/spark_contacts\?contactId=\$\{usedMatch\.id\}`, \{ state: \{ savedLine: savedOnRecordLine/);
  const pf = read("src/components/customers/PersonFields.tsx");
  assert.match(pf, /\{afterEmail\}/); assert.match(pf, /\{afterPhone\}/);
  assert.match(read("src/components/spark/SparkContactModal.tsx"), /data-contact-saved-line/);
  assert.match(read("src/pages/spark/SparkContactsPage.tsx"), /savedLine=\{recordSavedLine\}/);
});
