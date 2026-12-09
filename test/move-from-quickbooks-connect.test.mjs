// Move from QuickBooks, the automatic way (Portal): the screens against Brandon's approved mockup,
// row for row (knowledge-base walks\MOCKUP_QBO_AUTO_MOVE_2026-11-19.html, approved 19 Nov 2026:
// "quickbooks mockup approved"). Each test names its mockup screen. The mockup's sample business
// (Summit Lawn & Landscape LLC, books start 11/01/2026) is used so the numbers read as drawn.
//
//   Screen 1  step 1: the start date, then "How do you want to bring it over?" (two cards); with no
//             Intuit app the page is today's files-only page (question 2, fails closed)
//   Screen 2  the consent box (what IDA reads, Never, admin line, Continue to QuickBooks)
//   Screen 3  reading: a line per kind ticking to a count; the throttle sentence
//   Screen 4  What we read: Read again, Use a different QuickBooks company, Leave past invoices out, Check them
//   Screen 5  the check: "From QuickBooks", read times, Tax IDs (question 5), the 1099 file note (question 4),
//             the bank card's still-typed line
//   Screen 6  the confirm sentence and step 4's "QuickBooks is still connected (read only)" with Disconnect
//   Screen 7  the error cards
//
// MUTATIONS (each seen red, then restored): the ways card shown with no `ways` (the files-only page
// gains a Connect card: test 1 red); the consent box losing "Changes or deletes anything in
// QuickBooks" (test 2 red); FileRow showing "Remove this file" on a QuickBooks row (test 5 red);
// the Invoicing-only consent listing the chart of accounts (test 2b red).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";

import * as W from "../src/pages/stella/accounting/moveQboWords.ts";
import {
  MoveStartView, MoveCheckView, MoveTotalsView, WaysCard, QboConsentModal, QboReadView, QboConnectedLine,
} from "../src/pages/stella/accounting/MoveFromQuickBooks.tsx";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, "src", rel), "utf8");
const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
const render = (el) => {
  const err = console.error;
  console.error = () => {};
  try { return renderToStaticMarkup(h(MemoryRouter, null, el)); } finally { console.error = err; }
};
const noop = () => {};
const START = "2026-11-01";
const WAYS = { way: "connect", connected: false, company: null, onConnect: noop, onReadAgain: noop, onFiles: noop };

const SUMMARY = {
  accounts: { count: 58 }, customers: { count: 212, inactive: 0 }, vendors: { count: 34, ten99: 5, tin_last4: 5 }, products: { count: 41 },
  open_invoices: { count: 18, total: 11240 }, unpaid_bills: { count: 7, total: 3486.15 }, trial_balance: { count: 44 },
  ten99: { count: 5, total: 28900 }, invoice_list: { count: 2140 },
};
const DONE = {
  available: true, connected: true, status: "connected", company_name: "Summit Lawn & Landscape LLC",
  read: { status: "done", start_date: START, read_at: "2026-11-19T10:42:00", as_of: "2026-10-31", summary: SUMMARY, errors: {}, progress: { lines: [] } },
};

test("screen 1: two ways in after the start date; with no Intuit app the page is today's files-only page", () => {
  const withWays = text(render(h(MoveStartView, { scope: "full", start: START, onStart: noop, fileNames: [], onFiles: noop, onRemove: noop, ways: WAYS })));
  assert.ok(withWays.indexOf("How do you want to bring it over?") < withWays.indexOf("When do your books start in IDA?"), "the two ways come first (Codex nov r3)");
  assert.match(withWays, /Connect QuickBooks Recommended IDA reads your QuickBooks Online company for you: no exports\. About 5 minutes\./);
  assert.match(withWays, /Sign in to QuickBooks and pick your company IDA reads your accounts, customers, vendors, products, invoices, bills and balances Nothing comes over until you press Bring it all in/);
  assert.match(withWays, /QuickBooks Online only\. Using QuickBooks Desktop\? Upload files\./);
  assert.match(withWays, /Upload files Export nine reports from QuickBooks and drop them here\. Use this for QuickBooks Desktop, or if you'd rather not connect\./);
  assert.match(withWays, /We list each report with QuickBooks' menu path and date Drop them in any order; we work out which is which/);
  assert.doesNotMatch(withWays, /Get these files from QuickBooks Online/, "the nine reports open with Upload files");
  const filesChosen = text(render(h(MoveStartView, { scope: "full", start: START, onStart: noop, fileNames: [], onFiles: noop, onRemove: noop, ways: { ...WAYS, way: "files" } })));
  assert.match(filesChosen, /Get these files from QuickBooks Online.*Drop all your files here/, "Upload files opens today's list, unchanged");
  const today = text(render(h(MoveStartView, { scope: "full", start: START, onStart: noop, fileNames: [], onFiles: noop, onRemove: noop })));
  assert.match(today, /How do you want to bring it over\? QB Connect QuickBooks Not turned on for your business yet\. Upload the files below instead\. Upload files/, "no Intuit app: both ways still show, Connect plainly off (Codex nov r3, over his 18 Nov no-card rule)");
  assert.doesNotMatch(today, /Recommended|Sign in to QuickBooks and pick your company/, "no Connect card body");
  assert.match(today, /Get these files from QuickBooks Online/);
  const connected = text(render(h(WaysCard, { scope: "full", ways: { ...WAYS, connected: true, company: "Summit Lawn & Landscape LLC" } })));
  assert.match(connected, /Connected to Summit Lawn & Landscape LLC Read again/);
});

test("screen 2: the consent box: what IDA reads, what it never does, a QuickBooks admin approves", () => {
  const t = text(render(h(QboConsentModal, { scope: "full", start: START, onCancel: noop, onGo: noop })));
  assert.match(t, /Connect QuickBooks .*IDA reads your QuickBooks Online company once, for your move\. It changes nothing in QuickBooks\./);
  assert.match(t, /What IDA reads Your company name Chart of accounts Customers and vendors Products and services Invoices and bills \(open on 10\/31, and past invoices\) This year's payments to 1099 contractors Your trial balance on 10\/31/);
  assert.match(t, /Never Changes or deletes anything in QuickBooks Payroll Your bank sign-in Your QuickBooks password \(you type it on Intuit's page, not ours\)/);
  assert.match(t, /A QuickBooks admin has to approve this\. You can disconnect any time; after your move IDA disconnects by itself\. Cancel Continue to QuickBooks/);
});

test("screen 2b (question 10): an Invoicing-only business's consent lists three things", () => {
  const t = text(render(h(QboConsentModal, { scope: "oliver", start: START, onCancel: noop, onGo: noop })));
  assert.match(t, /What IDA reads Your company name Customers Products and services Invoices open on 10\/31 Never/);
  assert.doesNotMatch(t, /Chart of accounts|trial balance|1099/);
});

test("screen 3: reading, a line per kind ticking to a count; the throttle sentence", () => {
  const lines = [
    { kind: "company", state: "done", count: "Summit Lawn & Landscape LLC" }, { kind: "accounts", state: "done", count: { count: 58 } },
    { kind: "customers", state: "done", count: { count: 212 } }, { kind: "vendors", state: "done", count: { count: 34 } },
    { kind: "products", state: "done", count: { count: 41 } }, { kind: "open_invoices", state: "done", count: { count: 18 } },
    { kind: "unpaid_bills", state: "done", count: { count: 7 } }, { kind: "trial_balance", state: "reading" },
  ];
  const status = { ...DONE, read: { ...DONE.read, status: "reading", summary: null, progress: { lines, throttled: true } } };
  const t = text(render(h(QboReadView, { scope: "full", status, start: START, busy: null, leavePast: false, onLeavePast: noop, onReadAgain: noop, onDifferent: noop, onUploadInstead: noop, onCheck: noop, onReconnect: noop })));
  assert.match(t, /Reading Summit Lawn & Landscape LLC from QuickBooks As of 10\/31\/2026, the day before your books start\. You can leave this page; it keeps going\. Reading/);
  assert.match(t, /Your company Summit Lawn & Landscape LLC Chart of accounts 58 accounts Customers 212 Vendors 34 Products and services 41 What customers owed on 10\/31 18 invoices What you owed on 10\/31 7 bills Balances on 10\/31 reading Paid to contractors this year Past invoices/);
  assert.match(t, /QuickBooks asked us to wait a minute\. Still reading; you don't need to do anything\./);
});

test("screen 4: what we read, nothing has come over yet", () => {
  const html = render(h(QboReadView, { scope: "full", status: DONE, start: START, busy: null, leavePast: false, onLeavePast: noop, onReadAgain: noop, onDifferent: noop, onUploadInstead: noop, onCheck: noop, onReconnect: noop }));
  const t = text(html);
  assert.match(t, /Read from QuickBooks at 10:42 AM: Summit Lawn & Landscape LLC, as of 10\/31\/2026\. Nothing has come over yet\. Read again Use a different QuickBooks company/);
  assert.match(t, /What we read What How many From QuickBooks/);
  assert.match(t, /Chart of accounts 58 accounts Your accounts list Customers 212 Active customers, with their billing address Vendors 34 Active vendors; 5 marked for 1099 Products and services 41 Your products and services list/);
  assert.match(t, /What customers owed on 10\/31 18 invoices, \$11,240\.00 Accounts receivable aging detail, as of 10\/31\/2026 What you owed on 10\/31 7 bills, \$3,486\.15 Accounts payable aging detail, as of 10\/31\/2026 Balances on 10\/31 44 accounts Trial balance, 01\/01\/2026 to 10\/31\/2026/);
  assert.match(t, /Paid to contractors this year 5 vendors, \$28,900\.00 Bill payments and checks to your 1099 vendors \(QuickBooks has no 1099 report to read\) Past invoices 2,140 Every invoice, all dates Leave past invoices out/);
  assert.match(t, /Check them The check writes nothing\./);
  const left = text(render(h(QboReadView, { scope: "full", status: DONE, start: START, busy: null, leavePast: true, onLeavePast: noop, onReadAgain: noop, onDifferent: noop, onUploadInstead: noop, onCheck: noop, onReconnect: noop })));
  assert.match(left, /Past invoices Left out: your past invoices stay in QuickBooks\. Bring past invoices in/);
  const failed = { ...DONE, read: { ...DONE.read, errors: { invoice_list: "QuickBooks did not answer in time." } } };
  assert.match(text(render(h(QboReadView, { scope: "full", status: failed, start: START, busy: null, leavePast: false, onLeavePast: noop, onReadAgain: noop, onDifferent: noop, onUploadInstead: noop, onCheck: noop, onReconnect: noop }))),
    /Past invoices Look QuickBooks did not answer in time\. Read this one again Upload this file instead/, "screen 7: one part could not be read");
});

const PLAN = {
  scope: "full", source: "quickbooks", start_date: START, day_before: "2026-10-31", mid_year: true, ready: true, missing: [],
  sentence: "2 customers will be left out (listed above). Everything else comes over.",
  quickbooks: { company_name: "Summit Lawn & Landscape LLC", read_at: "2026-11-19T10:42:00", left_out: [] },
  bank: { coa_account_id: "x", name: "Business Checking", book_balance: 38412.67 },
  files: [
    { file_name: "Accounts", source: "quickbooks", read_at: "2026-11-19T10:42:00", kind: "accounts", read_as: "Chart of accounts", rows: 58, status: "ready", look: null, unplaced: [], left_out: [], what_will_happen: "47 added · 9 are IDA's own accounts and take your QuickBooks name · 2 already here", summary: { rows: 58 }, first_rows: [["Full name", "Type"]] },
    { file_name: "Customers", source: "quickbooks", read_at: "2026-11-19T10:42:00", kind: "customers", read_as: "Customers", rows: 212, status: "look", look: "QuickBooks' \"Customer type\": pick where it goes.", unplaced: ["Customer type"], left_out: [{ row: 9, name: "Test customer", reason: "no email and no phone" }], what_will_happen: "198 added · 12 matched to customers already here · 2 cannot come over", summary: { added: 198, matched: 12 }, first_rows: [["Customer", "Customer type"], ["Amy", "Residential"], ["Bill", "Commercial"]] },
    { file_name: "Vendors", source: "quickbooks", read_at: "2026-11-19T10:42:00", kind: "vendors", read_as: "Vendors", rows: 34, status: "ready", look: null, unplaced: [], left_out: [], what_will_happen: "32 added · 2 matched · 5 marked for 1099, with address", summary: { added: 32, matched: 2, tin_last4: 5 } },
    { file_name: "Products and services", source: "quickbooks", read_at: "2026-11-19T10:42:00", kind: "products", read_as: "Products and services", rows: 41, status: "ready", look: null, unplaced: [], left_out: [], what_will_happen: "41 added to Products & Services (37 services, 4 products)", summary: { added: 41, matched: 0 } },
    { file_name: "Receivable aging, as of 10/31", source: "quickbooks", read_at: "2026-11-19T10:42:00", kind: "open_invoices", read_as: "What customers owed", rows: 18, status: "ready", look: null, unplaced: [], left_out: [], what_will_happen: "18 carried over, $11,240.00; each keeps its QuickBooks number and date", summary: { carried_over: 18 } },
    { file_name: "Payable aging, as of 10/31", source: "quickbooks", read_at: "2026-11-19T10:42:00", kind: "unpaid_bills", read_as: "What you owed", rows: 7, status: "ready", look: null, unplaced: [], left_out: [], what_will_happen: "7 carried over, $3,486.15", summary: { carried_over: 7 } },
    { file_name: "Trial balance, as of 10/31", source: "quickbooks", read_at: "2026-11-19T10:42:00", kind: "trial_balance", read_as: "Balances", rows: 44, status: "ready", look: null, unplaced: [], left_out: [], what_will_happen: "Opening entry dated 11/01/2026 · this year so far: income $486,920.00, expense $402,315.40", summary: { accounts: 44 } },
    { file_name: "1099 payments this year", source: "quickbooks", read_at: "2026-11-19T10:42:00", kind: "ten99", read_as: "Paid to contractors this year", rows: 5, status: "ready", look: null, unplaced: [], left_out: [], what_will_happen: "5 vendors, $28,900.00 paid in QuickBooks this year", summary: { vendors: 5 } },
    { file_name: "Invoices, all dates", source: "quickbooks", read_at: "2026-11-19T10:42:00", kind: "invoice_list", read_as: "Past invoices", rows: 2140, status: "ready", look: null, unplaced: [], left_out: [], what_will_happen: "2131 kept as history on each customer, never income · 9 dated on or after 11/01/2026 come in as normal invoices", summary: { rows: 2140 } },
  ],
};
const checkView = (over = {}) => render(h(MoveCheckView, {
  scope: "full", plan: PLAN, choices: {}, busy: null, onChangeDate: noop, onChoose: noop, onRemove: noop, onFiles: noop,
  statement: "", onStatement: noop, uncleared: [], onUncleared: noop, onBringIn: noop, onReadOneAgain: noop, ...over,
}));

test("screen 5: the check reads 'From QuickBooks', with read times, Tax IDs, the 1099 file note and the still-typed bank line", () => {
  const html = checkView();
  const t = text(html);
  assert.match(t, /From QuickBooks We read it as What will happen/);
  assert.match(t, /Accounts read 10:42 AM Chart of accounts, 58 accounts 47 added/);
  assert.match(t, /Customers read 10:42 AM Customers, 212 198 added · 12 matched to customers already here · 2 cannot come over Look/);
  assert.match(t, /QuickBooks' "Customer type" \(Residential, Commercial\) goes to the choice below\./);
  assert.match(t, /Test customer: no email and no phone\./, "a QuickBooks row is named, not numbered");
  assert.match(t, /See the first 20 as we read them/);
  assert.match(t, /Vendors read 10:42 AM Vendors, 34 32 added · 2 matched · 5 marked for 1099, with address Tax IDs: QuickBooks shares only the last four digits\. The 5 vendors marked for 1099 come over as "Tax ID ends" and those four digits; the 1099 worksheet asks for the full number \(or sends a W-9 request\)\. Or drop your Vendor Contact List file to fill them all Ready/);
  assert.match(t, /Receivable aging, as of 10\/31 What customers owed on 10\/31, 18 invoices 18 carried over, \$11,240\.00/);
  assert.match(t, /Trial balance, as of 10\/31 Balances on 10\/31, 44 accounts Opening entry dated 11\/01\/2026/);
  assert.match(t, /1099 payments this year Paid to contractors this year 5 vendors, \$28,900\.00 paid in QuickBooks this year To use QuickBooks' own 1099 report instead, drop that file here ?\./);
  assert.doesNotMatch(t, /Check the preview\.|Drop all your files here|we guessed it wrong/, "the files path's notes are not on a QuickBooks check");
  assert.match(t, /Invoices, all dates Past invoices, 2,140 2131 kept as history/);
  assert.match(t, /Your bank on 10\/31\/2026 From your trial balance, QuickBooks had \$38,412\.67 in Business Checking/);
  assert.match(t, /Still typed, as today: QuickBooks does not yet tell IDA which checks had cleared the bank on a date\./);
  assert.match(t, /2 customers will be left out \(listed above\)\. Everything else comes over\. Bring it all in/);
  assert.doesNotMatch(t, /Remove this file/, "a QuickBooks row is not a file to remove");
  assert.doesNotMatch(html, /title="Change what this file is"/, "what QuickBooks sent is never re-picked");
  // The files path's check is unchanged (Gate D).
  const files = text(checkView({ plan: { ...PLAN, source: "files", quickbooks: null, files: [{ ...PLAN.files[1], source: undefined, read_at: undefined, file_name: "Customer Contact List.xlsx" }] } }));
  assert.match(files, /Your file We read it as What will happen/);
  assert.match(files, /Remove this file/);
  assert.doesNotMatch(files, /Still typed, as today/);
});

test("screen 6: the confirm sentence, and step 4's read-only connection with Disconnect", () => {
  assert.equal(W.qboBringInSentence({ ...PLAN, files: PLAN.files.map((f) => ({ kind: f.kind, status: f.status, summary: f.summary })) }),
    "IDA adds what was read from QuickBooks at 10:42 AM: 58 accounts, 210 customers, 34 vendors, 41 products and services, 18 carried-over invoices, 7 carried-over bills, the opening entry dated 11/01/2026, and 2,140 past invoices. You can undo the move until November is closed.");
  const line = text(render(h(QboConnectedLine, { company: "Summit Lawn & Landscape LLC", start: START, onDisconnect: noop })));
  assert.equal(line, "QB QuickBooks is still connected (read only) Summit Lawn & Landscape LLC. IDA disconnects by itself when Undo the move closes (after November is closed). Disconnect QuickBooks");
  const TOTALS = { scope: "full", as_of: "2026-10-31", start_date: START, passing: 5, of: 5, all_match: true, sentence: "Your books in IDA match QuickBooks on 10/31/2026. 5 of 5 checks match.", note_for_accountant: null,
    checks: [{ key: "receivables", title: "What customers owe you", amount: 11240, detail: "x", verdict: "matches" }], carried_over_invoices: { count: 0, owed: 0, reminders_off: 0 }, came_over: [], undo: { available: true, sentence: "Available until November is closed." } };
  const t = text(render(h(MoveTotalsView, { scope: "full", totals: TOTALS, busy: null, onExplain: noop, onStatement: noop, onStartReminders: noop, onUndo: noop, qboLine: h(QboConnectedLine, { company: "Summit Lawn & Landscape LLC", start: START, onDisconnect: noop }) })));
  assert.ok(t.indexOf("QuickBooks is still connected (read only)") > t.indexOf("What customers owe you"), "under the five checks");
  assert.ok(t.indexOf("QuickBooks is still connected (read only)") < t.indexOf("What came over"), "above What came over");
});

test("question 5: the Tax ID line counts the vendors QuickBooks gave four digits for, of those marked for 1099", () => {
  assert.equal(W.qboTaxIdNote(1, 2), 'QuickBooks shares only the last four digits. Of the 2 vendors marked for 1099, 1 comes over as "Tax ID ends" and those four digits; the 1099 worksheet asks for the full number (or sends a W-9 request).');
  assert.match(W.qboTaxIdNote(5, 5), /^QuickBooks shares only the last four digits\. The 5 vendors marked for 1099 come over as/);
  assert.match(W.startDateHelp(START, "full", true), /Everything IDA reads is as of the day before: 10\/31\/2026\./);
  assert.match(W.startDateHelp(START, "full"), /Run every QuickBooks report below as of the day before/, "the files path keeps its words");
});

test("a later read that failed says so above the last good read, with Reconnect when QuickBooks wants a new sign-in", () => {
  const failed = { ...DONE, status: "needs_reconnect", read: { ...DONE.read, status: "failed", error: "QuickBooks needs you to sign in again." } };
  const t = text(render(h(QboReadView, { scope: "full", status: failed, start: START, busy: null, leavePast: false, onLeavePast: noop, onReadAgain: noop, onDifferent: noop, onUploadInstead: noop, onCheck: noop, onReconnect: noop })));
  assert.match(t, /^QuickBooks needs you to sign in again\. Reconnect Read from QuickBooks at 10:42 AM/);
});

test("screen 7: when something goes wrong, plain words and a way on", () => {
  assert.deepEqual(W.qboProblem("cancelled"), { title: "Cancelled at Intuit", text: "You didn't finish connecting, so nothing was read.", connect: true, files: true });
  assert.equal(W.qboProblem("not_admin").text, "QuickBooks says a company admin has to approve this. Ask your QuickBooks admin to connect, or upload files.");
  assert.equal(W.qboProblem("qbo_needs_reconnect").text, "QuickBooks needs you to sign in again before IDA can read.");
  assert.equal(W.qboProblem("qbo_needs_reconnect").reconnect, true);
  assert.equal(W.qboProblem("whatever"), null);
});

test("the page asks the server first: no Connect unless GET /qbo says available; plain words, no em dashes, never 'tenant'", () => {
  const src = read("pages/stella/accounting/MoveFromQuickBooks.tsx");
  assert.match(src, /api\.get<QboStatus>\("\/qbo"\)/);
  assert.match(src, /const qboOn = !!qbo\?\.available;/);
  assert.match(src, /ways=\{qboOn \? \{/);
  assert.match(src, /fd\.append\("source", "quickbooks"\)/);
  assert.match(src, /api\.post<\{ url: string \}>\("\/qbo\/connect", \{ start_date: start \}\)/);
  const words = read("pages/stella/accounting/moveQboWords.ts");
  const added = words.slice(words.indexOf("The automatic way: Connect QuickBooks"));
  assert.doesNotMatch(added, /—/, "no em dashes");
  assert.doesNotMatch(added.replace(/^\s*(\/\/|\*|\/\*).*$/gm, ""), /tenant/i);
});
