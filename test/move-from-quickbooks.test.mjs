// Move from QuickBooks, phase 2 (Portal): the screens against Brandon's approved mockup, row for row.
//
// Approved 18 Nov 2026 with every question on its Recommended answer (knowledge-base
// walks\MOCKUP_QUICKBOOKS_SWITCH_2026-11-17.html, version 2: the bank example reads books + the
// uncleared check = the statement). Memory rule feedback_build_matches_approved_mockup: the built
// screen matches the mockup row for row. Each test names its mockup screen.
//
//   Screen 1  "Moving from QuickBooks?" on top of Finish setting up (Ledger & Reporting > Dashboard),
//             and the same line on Invoicing & Administration > Dashboard (Q1)
//   Screen 2  Ledger & Reporting > Ledger > Accounting > Move from QuickBooks (the new FIRST tab):
//             the steps, the start date, the nine files with Intuit's clicks, the drop
//   Screen 3  the check, the bank card (Q7), Bring it all in
//   Screen 4  Do the totals match? (the checks, For your accountant, What came over, the carried-over
//             invoices with Start reminders (Q6), Undo the move (Q10))
//   Screen 5  Invoicing & Administration > Customers > Contacts > Import (Q2), its QuickBooks choice
//             pointing at Move from QuickBooks, the Books column (Q3); vendor addresses and the 1099
//             "Paid in QuickBooks this year" line (Q8); Opening Balances' last dashes (D9)
//
// MUTATIONS (each seen red, then restored; see the commit message): bankSentence adding the check
// to the wrong side; the Move tab moved after Opening Balances; the QuickBooks pointer's vendor test
// removed; BooksCell ignoring the start date; the Dashboard line drawn under the steps; the Import
// button removed from Contacts; the accountant's Dashboard showing the line.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";

import * as W from "../src/pages/stella/accounting/moveQboWords.ts";
import { MoveStartView, MoveCheckView, MoveTotalsView, MoveSteps } from "../src/pages/stella/accounting/MoveFromQuickBooks.tsx";
import { MoveFromQuickBooksLine } from "../src/components/MoveFromQuickBooksLine.tsx";
import { StellaDashboardView } from "../src/pages/stella/StellaDashboardView.tsx";
import { stellaSetupSteps } from "../src/pages/stella/stellaSetupSteps.ts";
import { BooksCell, QuickBooksPointer } from "../src/pages/oliver/OliverCustomerImportPage.tsx";
import { accountLabel } from "../src/pages/stella/accounting/OpeningBalances.tsx";
import { hasStellaFrom } from "../src/hooks/useHasStella.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, "src", rel), "utf8");
const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
const render = (el) => {
  const err = console.error;
  console.error = () => {};
  try { return renderToStaticMarkup(h(MemoryRouter, null, el)); } finally { console.error = err; }
};
const noop = () => {};

/* ── Screen 1: the line on both Dashboards ──────────────────────────────── */

describe("screen 1: Moving from QuickBooks? on both Dashboards", () => {
  const NOTHING = { plaidStatus: { configured: true, itemCount: 0 }, plaidItems: [], coa: [], taxRates: [], bookedCount: 0, accountantPackDownloaded: false };
  const steps = stellaSetupSteps(NOTHING);

  test("on top of STELLA's Finish setting up, above the six steps, opening the Accounting tab", () => {
    const html = render(h(StellaDashboardView, { setupSteps: steps, needs: [], showMoveLine: true }));
    const t = text(html);
    assert.match(t, /Moving from QuickBooks\? Bring your customers, vendors, products, open invoices, unpaid bills and balances over in one go\. About 20 minutes\. Move from QuickBooks/);
    assert.ok(t.indexOf("Moving from QuickBooks?") > t.indexOf("Finish setting up"), "inside the card");
    assert.ok(t.indexOf("Moving from QuickBooks?") < t.indexOf("Connect your bank"), "on top of the steps");
    assert.match(html, /href="\/app\/services\/stella_ledger_accounting\?tab=move"/);
  });

  test("gone once a move has come over, and never on an accountant's Dashboard", () => {
    assert.doesNotMatch(text(render(h(StellaDashboardView, { setupSteps: steps, needs: [], showMoveLine: false }))), /Moving from QuickBooks/);
    const accountant = text(render(h(StellaDashboardView, { setupSteps: steps, needs: [], showMoveLine: true, allowedServiceKeys: ["stella_dashboard", "stella_ledger_coa", "stella_settings_sales_tax", "stella_ledger_inbox"] })));
    assert.match(accountant, /Finish setting up/, "the accountant still has setup steps");
    assert.doesNotMatch(accountant, /Moving from QuickBooks/, "the move is the owner's");
  });

  test("the Invoicing Dashboard's line: the Accounting tab with Ledger & Reporting, the Invoicing-only move without", () => {
    const withStella = render(h(MoveFromQuickBooksLine, { hasStella: true }));
    assert.match(withStella, /href="\/app\/services\/stella_ledger_accounting\?tab=move"/);
    const oliverOnly = render(h(MoveFromQuickBooksLine, { hasStella: false }));
    assert.match(oliverOnly, /href="\/app\/services\/oliver_customer_import\?move=quickbooks"/);
    assert.match(text(oliverOnly), /Bring your customers, products and open invoices over in one go/);
    const src = read("pages/oliver/OliverDashboardPage.tsx");
    assert.match(src, /get<\{ move_id: string \} \| null>\("\/imports\/move"\)/, "asks whether a move came over");
    assert.match(src, /moveDone === false && \([\s\S]*?<MoveFromQuickBooksLine hasStella=\{hasStella\} \/>/);
    assert.equal(hasStellaFrom(false), true);
    assert.equal(hasStellaFrom(true), false);
    assert.equal(hasStellaFrom(null), null);
  });
});

/* ── Screen 2: the new first tab, step 1 ────────────────────────────────── */

describe("screen 2: the first tab, start date and files", () => {
  test("Move from QuickBooks is the FIRST tab on Accounting (?tab=move), never walled", () => {
    const src = read("pages/stella/accounting/AccountingPage.tsx");
    const tabs = src.slice(src.indexOf("tabs={["), src.indexOf("]}", src.indexOf("tabs={[")));
    const keys = [...tabs.matchAll(/key: "(\w+)"/g)].map((m) => m[1]);
    assert.deepEqual(keys, ["move", "opening", "journal", "reconcile", "audit", "documents", "compliance"]);
    assert.match(tabs, /\{ key: "move", label: "Move from QuickBooks" \}/);
    assert.match(src, /\{tab === "move" && <MoveFromQuickBooks scope="full" \/>\}/, "every plan (Q11): no PlanWall");
    assert.match(src, /ACCOUNTING_TABS = \["move",/);
  });

  test("the four steps, in the mockup's words", () => {
    assert.deepEqual([...W.MOVE_STEPS], ["1 Start date and files", "2 Check", "3 Bring it in", "4 Do the totals match?"]);
    const html = render(h(MoveSteps, { step: 2 }));
    assert.match(html, /data-step="1" data-state="done"/);
    assert.match(html, /aria-current="step" data-step="2" data-state="on"/);
    assert.match(html, /data-step="4" data-state="todo"/);
  });

  test("When do your books start in IDA? with the mockup's help line (mid-year)", () => {
    const t = text(render(h(MoveStartView, { scope: "full", start: "2026-11-01", onStart: noop, fileNames: [], onFiles: noop, onRemove: noop })));
    assert.match(t, /When do your books start in IDA\? Books start on/);
    assert.match(t, /Pick the first day of the month after the last month you reconciled in QuickBooks\. Run every QuickBooks report below as of the day before: 10\/31\/2026\. This is mid-year, so this year's income and expense so far come over too \(they make this year's Profit and Loss whole\)\./);
    assert.doesNotMatch(W.startDateHelp("2027-01-01", "full"), /mid-year/);
    assert.equal(W.suggestedStartDate(new Date(2026, 10, 18)), "2026-11-01", "Q4: the first day of the current month");
  });

  test("Get these files from QuickBooks Online: the nine rows, Intuit's clicks, Copy steps, the drop", () => {
    const t = text(render(h(MoveStartView, { scope: "full", start: "2026-11-01", onStart: noop, fileNames: [], onFiles: noop, onRemove: noop })));
    assert.match(t, /Get these files from QuickBooks Online Copy steps/);
    const rows = [
      ["Account List", "Reports > Standard reports > Account List > Export/Print > Export to Excel", "any date"],
      ["Customer Contact List", "Reports > Standard reports > Customer Contact List > Export > Export to Excel", "any date"],
      ["Vendor Contact List", "Reports > Standard reports > Vendor Contact List > Customize > Columns: tick the address and 1099 columns > Apply > Export > Export to Excel", "any date"],
      ["Product/Service List", "Reports > Standard reports > Product/Service List > Export > Export to Excel", "any date"],
      ["Open Invoices", "Reports > Standard reports > Open Invoices, as of 10/31/2026 > Export to Excel", "as of 10/31"],
      ["Unpaid Bills", "Reports > Standard reports > Unpaid Bills, as of 10/31/2026 > Export to Excel", "as of 10/31"],
      ["Trial Balance", "Reports > Standard reports > Trial Balance, 01/01/2026 to 10/31/2026 > Export to Excel", "as of 10/31"],
      ["1099 Transactions detail report", "Reports > Standard reports > 1099 Transactions detail report, this year to 10/31/2026 > Export to Excel", "this year"],
      ["Invoice List", "Reports > Standard reports > Invoice List, all dates > Export to Excel", "all dates"],
    ];
    let at = 0;
    for (const [name, clicks, when] of rows) {
      const i = t.indexOf(clicks, at);
      assert.ok(i > at, `${name}: ${clicks}`);
      assert.ok(t.slice(i, i + clicks.length + 20).includes(when), `${name}: ${when}`);
      at = i;
    }
    assert.match(t, /\(only if you pay contractors\)/);
    assert.match(t, /\(optional: past invoices show on each customer, never as income\)/);
    assert.match(t, /Drop all your files here , Excel or CSV, in any order\. We work out which is which\. Choose files/);
    assert.match(t, /You can drop more later\. Nothing comes over until step 3\./);
    assert.equal(W.copyStepsText("2026-11-01", "full").split("\n").length, 9);
  });

  test("Invoicing only (Q1): the three files that land in Invoicing & Administration", () => {
    assert.deepEqual(W.qboFileSteps("2026-11-01", "oliver").map((f) => f.report), ["Customer Contact List", "Product/Service List", "Open Invoices"]);
    assert.doesNotMatch(W.startDateHelp("2026-11-01", "oliver"), /income and expense/);
  });
});

/* ── Screen 3: the check and the bank ───────────────────────────────────── */

const PLAN = {
  scope: "full", start_date: "2026-11-01", day_before: "2026-10-31", mid_year: true, ready: true,
  sentence: "2 customers will be left out (listed above). Everything else comes over.",
  missing: [],
  bank: { coa_account_id: "A", name: "Business Checking", book_balance: 24615.22 },
  files: [
    { file_name: "Account List.xlsx", kind: "accounts", read_as: "Chart of accounts", rows: 74, status: "ready", look: null, unplaced: [], left_out: [], what_will_happen: "62 added · 9 are IDA's own accounts and take your QuickBooks name · 3 already here" },
    { file_name: "Customer Contact List.xlsx", kind: "customers", read_as: "Customers", rows: 212, status: "look", look: "One column we could not place", unplaced: ["Customer Type"],
      left_out: [{ row: 88, reason: "no name on this row" }, { row: 141, reason: "no email and no phone, so we cannot tell this customer apart" }],
      what_will_happen: "198 added · 12 matched to customers already here · 2 cannot come over", first_rows: [["Customer", "Email"], ["Amy", "a@x.com"]] },
    { file_name: "Open Invoices.xlsx", kind: "open_invoices", read_as: "What customers owed", rows: 12, status: "ready", look: null, unplaced: [], left_out: [], what_will_happen: "12 carried over, $8,450.00; each keeps its QuickBooks number and date" },
  ],
};
const checkView = (over = {}) => render(h(MoveCheckView, {
  scope: "full", plan: PLAN, choices: { "Customer Contact List.xlsx": { columns: { "Customer Type": "tags" } } }, busy: null,
  onChangeDate: noop, onChoose: noop, onRemove: noop, onFiles: noop,
  statement: "25795.22", onStatement: noop, uncleared: [{ date: "2026-10-29", who: "Check 2214, Valley Supply Co", amount: "-1180" }], onUncleared: noop,
  onBringIn: noop, ...over,
}));

describe("screen 3: check, then bring it in", () => {
  test("the banner, the table and a file that needs you opens by itself", () => {
    const html = checkView();
    const t = text(html);
    assert.match(t, /Books start on 11\/01\/2026 \. Nothing has come over yet: this is what will happen\. Change date/);
    assert.match(t, /Your file We read it as What will happen/);
    assert.match(t, /Account List\.xlsx Chart of accounts, 74 rows 62 added · 9 are IDA's own accounts and take your QuickBooks name · 3 already here Ready/);
    assert.match(t, /Customer Contact List\.xlsx Customers, 212 rows 198 added · 12 matched to customers already here · 2 cannot come over Look/);
    assert.match(t, /One column we could not place: "Customer Type"\. Not used columns are never lost; they stay in your file\./);
    assert.match(t, /Customer Type goes to/);
    assert.match(html, /<option value="tags" selected="">Tags<\/option>/);
    assert.match(t, /Row 88: no name on this row\. · Row 141: no email and no phone, so we cannot tell this customer apart\./);
    assert.match(t, /See the first 20 rows as we read them Remove this file/);
    assert.match(t, /Dropped a file by mistake, or we guessed it wrong\? Click "We read it as" to change it\./);
    assert.doesNotMatch(html, /data-file-detail="Account List\.xlsx"/, "a ready file stays closed");
  });

  test("the bank card (Q7, mockup version 2): books + the uncleared check = the statement", () => {
    const t = text(checkView());
    assert.match(t, /Your bank on 10\/31\/2026/);
    assert.match(t, /From your trial balance, QuickBooks had \$24,615\.22 in Business Checking\. Your bank statement for 10\/31 says:/);
    assert.match(t, /Statement ending balance/);
    assert.match(t, /Checks and deposits that had not cleared your bank by 10\/31 \(QuickBooks: Reports > Reconciliation Reports; it cannot export, so add them here or paste them\):/);
    assert.match(t, /\+ Add a line Paste from the report/);
    assert.match(t, /\$24,615\.22 in your books plus the \$1,180\.00 check that has not left the bank yet = \$25,795\.22, the same as your statement\. Your first bank reconciliation in IDA will tie\./);
  });

  test("the bank sentence: a deposit not yet in the bank, a statement that does not tie, nothing typed", () => {
    assert.deepEqual(W.bankSentence(1000, [{ amount: 200 }], 800), { ok: true, text: "$1,000.00 in your books less the $200.00 deposit that has not reached the bank yet = $800.00, the same as your statement. Your first bank reconciliation in IDA will tie." });
    const off = W.bankSentence(24615.22, [{ amount: -1180 }], 25000);
    assert.equal(off.ok, false);
    assert.match(off.text, /your statement says \$25,000\.00, \$795\.22 apart/);
    assert.equal(W.bankSentence(1, [], null), null);
  });

  test("Paste from the report reads QuickBooks' rows (tabs or commas, a check in brackets)", () => {
    assert.deepEqual(W.parseUnclearedPaste("10/29/2026\tCheck 2214\tValley Supply Co\t(1,180.00)\n10/30/2026,Deposit,450.00\njunk"), [
      { date: "2026-10-29", who: "Check 2214 Valley Supply Co", amount: "-1180" },
      { date: "2026-10-30", who: "Deposit", amount: "450" },
    ]);
  });

  test("Bring it all in, with the sentence; no bank card for an Invoicing-only move", () => {
    const t = text(checkView());
    assert.match(t, /2 customers will be left out \(listed above\)\. Everything else comes over\. Bring it all in/);
    assert.doesNotMatch(text(checkView({ scope: "oliver" })), /Your bank on/);
  });

  test("a file an Invoicing-only move leaves out says so and never opens", () => {
    const plan = { ...PLAN, scope: "oliver", bank: null, files: [...PLAN.files, { file_name: "Trial Balance.xlsx", kind: "trial_balance", read_as: "Balances", rows: 38, status: "not_in_plan", look: null, unplaced: [], left_out: [], what_will_happen: "Trial Balance lands in Ledger & Reporting, which this business does not have, so it is left out." }] };
    const html = checkView({ scope: "oliver", plan });
    assert.match(text(html), /Trial Balance\.xlsx Balances, 38 rows Trial Balance lands in Ledger & Reporting, which this business does not have, so it is left out\. Left out/);
    assert.doesNotMatch(html, /data-file-detail="Trial Balance\.xlsx"/);
  });
});

/* ── Screen 4: do the totals match? ─────────────────────────────────────── */

const TOTALS = {
  scope: "full", as_of: "2026-10-31", start_date: "2026-11-01", passing: 5, of: 5, all_match: true,
  sentence: "Your books in IDA match QuickBooks on 10/31/2026. 5 of 5 checks match.",
  note_for_accountant: 'QuickBooks had $1,250.00 in "Opening Balance Equity". It came over as it was. Accountants usually move it into Retained Earnings; IDA does not move it by itself.',
  checks: [
    { key: "receivables", title: "What customers owe you", amount: 8450, detail: "IDA receivables · QuickBooks open invoices · trial balance", verdict: "matches" },
    { key: "payables", title: "What you owe suppliers", amount: 2310.4, detail: "IDA payables · QuickBooks unpaid bills · trial balance", verdict: "matches" },
    { key: "accounts", title: "Every account", amount: "38 of 38", detail: "IDA trial balance on 11/01/2026 vs your QuickBooks file, line by line", verdict: "matches" },
    { key: "bank", title: "Bank", amount: 25795.22, detail: "IDA balance less 1 uncleared item = your statement", verdict: "matches" },
    { key: "lists", title: "Lists", amount: "287 of 289", detail: "Customers, vendors, products: 2 left out, with the reason", verdict: "accounted_for", left_out: [{ row: 88, reason: "no name on this row", file: "Customer Contact List.xlsx" }] },
  ],
  carried_over_invoices: { count: 12, owed: 8450, reminders_off: 12 },
  came_over: [
    { kind: "accounts", summary: { added: 62, built_in: 9, already_here: 3 }, left_out: 0 },
    { kind: "customers", summary: { added: 198, matched: 12 }, left_out: 2 },
    { kind: "vendors", summary: { added: 39, matched: 2 }, left_out: 0 },
    { kind: "products", summary: { added: 36, matched: 0 }, left_out: 0 },
    { kind: "open_invoices", summary: { carried_over: 12 }, left_out: 0 },
    { kind: "unpaid_bills", summary: { carried_over: 5 }, left_out: 0 },
    { kind: "trial_balance", summary: { left_out: 0 }, left_out: 0 },
    { kind: "invoice_list", summary: { rows: 1913, history: 1906, after: 7 }, left_out: 0 },
  ],
  undo: { available: true, until: "November", sentence: "Available until November is closed." },
};
const totalsView = (over = {}) => render(h(MoveTotalsView, { scope: "full", totals: { ...TOTALS, ...over }, busy: null, onExplain: noop, onStatement: noop, onStartReminders: noop, onUndo: noop }));

describe("screen 4: do the totals match?", () => {
  test("the verdict, the five tiles and the accountant's note", () => {
    const t = text(totalsView());
    assert.match(t, /Your books in IDA match QuickBooks on 10\/31\/2026\. 5 of 5 checks match\. One note for your accountant below\./);
    for (const [title, amount, pill] of [["What customers owe you", "\\$8,450\\.00", "Matches"], ["What you owe suppliers", "\\$2,310\\.40", "Matches"], ["Every account", "38 of 38", "Matches"], ["Bank", "\\$25,795\\.22", "Matches"], ["Lists", "287 of 289", "Accounted for"]]) {
      assert.match(t, new RegExp(`${title} ${amount} .*? ${pill}`), title);
    }
    assert.match(t, /For your accountant: QuickBooks had \$1,250\.00 in "Opening Balance Equity"\. It came over as it was\. Accountants usually move it into Retained Earnings; IDA does not move it by itself\. Give your accountant access/);
  });

  test("What came over: the mockup's rows and where to see each", () => {
    const html = totalsView();
    const t = text(html);
    assert.match(t, /What came over What Added Matched Left out Where to see it/);
    assert.match(t, /Accounts 62 12 0 Chart of Accounts/);
    assert.match(t, /Customers 198 12 2 Contacts · The 2 left out/);
    assert.match(t, /Vendors 39 2 0 Vendors & Customers/);
    assert.match(t, /Products and services 36 0 0 Products & Services/);
    assert.match(t, /Open invoices \(carried over\) 12 0 0 Invoices/);
    assert.match(t, /Unpaid bills \(carried over\) 5 0 0 Bills/);
    assert.match(t, /Opening balances, 11\/01\/2026 1 entry .*?Opening Balances/);
    assert.match(t, /Invoice history 1913 .*?1906 history, never income · 7 normal invoices/);
    for (const r of ["stella_ledger_coa", "oliver_contacts", "stella_ledger_vendors", "oliver_catalog", "oliver_invoices", "stella_bills", "stella_ledger_accounting\\?tab=opening"]) assert.match(html, new RegExp(`href="/app/services/${r}"`));
  });

  test("the carried-over invoices (Q6): reminders off, Start reminders for these 12", () => {
    const t = text(totalsView());
    assert.match(t, /12 carried-over invoices, \$8,450\.00 owed Your customers can pay these through IDA's pay link today\. When one is paid, it clears what that customer owed; it is not counted as new income\. Reminders are off for these\. Start reminders for these 12/);
    assert.match(text(totalsView({ carried_over_invoices: { count: 12, owed: 8450, reminders_off: 0 } })), /Reminders are on for these\./);
  });

  test("Undo the move (Q10), until the month is closed", () => {
    const t = text(totalsView());
    assert.match(t, /Undo the move removes what came over from QuickBooks that nothing else uses yet\. Anything you have already used stays, and we list it\. Available until November is closed\. Undo the move/);
    const closed = totalsView({ undo: { available: false, reason: "November is closed, so the move can no longer be undone. Reopen November to undo it." } });
    assert.match(text(closed), /November is closed/);
    assert.match(closed, /disabled="" style="[^"]*">Undo the move<\/button>/);
  });

  test("a check that differs lists both figures and can be marked explained", () => {
    const t = text(totalsView({ all_match: false, sentence: "4 of 5 checks match. The ones that do not are listed with both figures.", checks: [{ ...TOTALS.checks[0], verdict: "differs", figures: { ida_receivables: 8450, quickbooks_open_invoices: 8400 } }] }));
    assert.match(t, /Differs IDA receivables: \$8,450\.00 QuickBooks open invoices: \$8,400\.00 Mark the difference explained/);
  });
});

/* ── Screen 5: Import from another system, Contacts, vendors, Opening Balances ── */

describe("screen 5 and the changed pages", () => {
  test("Contacts > Import (Q2): top right, beside + New customer, opening Import from another system", () => {
    const src = read("pages/oliver/OliverContactsPage.tsx");
    const at = src.indexOf('<Link to="/app/services/oliver_customer_import" data-tour="contacts-import"><Button variant="secondary">Import</Button></Link>');
    assert.ok(at > 0, "the Import button");
    const next = src.indexOf('data-tour="new-customer"');
    assert.ok(next > at && next - at < 400, "right before + New customer, in the header's actions");
  });

  test("the QuickBooks choice points at Move from QuickBooks; the one list can still come over", () => {
    const t = text(render(h(QuickBooksPointer, { hasStella: true })));
    assert.equal(t, "Moving from QuickBooks? Use Move from QuickBooks: it brings everything in the right order, your vendors, bills and balances too, and checks the totals. Move from QuickBooks (upload files) You can still bring just this one list from here.");
    assert.match(render(h(QuickBooksPointer, { hasStella: true })), /href="\/app\/services\/stella_ledger_accounting\?tab=move"/);
    assert.match(render(h(QuickBooksPointer, { hasStella: false })), /href="\/app\/services\/oliver_customer_import\?move=quickbooks"/);
    const src = read("pages/oliver/OliverCustomerImportPage.tsx");
    assert.match(src, /\{preset\?\.vendor === 'quickbooks_online' && \(\s*<QuickBooksPointer hasStella=\{hasStella\} \/>/);
    assert.match(src, /Back to Contacts/);
    assert.match(src, /if \(hasStella === true\) return <Navigate to=\{MOVE_ROUTES\.stella\} replace \/>/, "Q1: with Ledger & Reporting the move is the Accounting tab");
    assert.match(src, /hasStella === false && <MoveFromQuickBooks scope="oliver" \/>/);
  });

  test("the Books column (Q3): dated after the start date, history not income; as before with no start date", () => {
    const base = { batch_id: "b", entity: "invoices", invoices_held_from_books: 418, invoices_in_books: 0 };
    const dated = text(render(h(BooksCell, { b: { ...base, books_start_date: "2026-11-01", invoices_held_after_start: 3, invoices_history_before_start: 415 }, working: false, onBring: noop })));
    assert.equal(dated, "Bring 3 dated after your start date into your books 415 before 11/01/2026: history, not income");
    const allHistory = text(render(h(BooksCell, { b: { ...base, books_start_date: "2026-11-01", invoices_held_after_start: 0, invoices_history_before_start: 418 }, working: false, onBring: noop })));
    assert.equal(allHistory, "History: not income 418 before 11/01/2026: history, not income");
    const undated = text(render(h(BooksCell, { b: { ...base, books_start_date: null, invoices_held_after_start: null, invoices_history_before_start: null }, working: false, onBring: noop })));
    assert.equal(undated, "Bring 418 into your books");
    assert.equal(text(render(h(BooksCell, { b: { ...base, entity: "contacts" }, working: false, onBring: noop }))), "not for lists");
    assert.match(read("pages/oliver/OliverCustomerImportPage.tsx"), /Invoices dated before your start date are history from your old system: they show on each customer and are never counted as income\. Invoices on or after it belong in your books\./);
  });

  test("vendors gain Street, City, State, ZIP (Q8) on Add and on the vendor's window, saved to the API", () => {
    const src = read("pages/stella/StellaVendorsPage.tsx");
    for (const f of ["address_street", "address_city", "address_state", "address_postal_code"]) {
      assert.equal((src.match(new RegExp(`${f}: [a-z]+\\.?[a-z_]*\\.trim\\(\\) \\|\\| null`, "gi")) || []).length, 2, `${f} sent on Add and on Save`);
    }
    for (const label of ["Street", "City", "State", "ZIP"]) assert.equal((src.match(new RegExp(`>${label}</span>`, "g")) || []).length, 2, label);
    assert.match(src, /totals\?\.paid_before_label && \(/, "the vendor's 1099 strip: Paid in QuickBooks this year");
  });

  test("Opening Balances (D9): no dash on screen; an account with no number reads by name", () => {
    const src = read("pages/stella/accounting/OpeningBalances.tsx");
    const code = src.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l) && !/\{\/\*/.test(l)).join("\n");
    assert.doesNotMatch(code, /—/, "an em dash left on screen");
    assert.equal(accountLabel({ code: "1000", name: "Business Checking" }), "1000 · Business Checking");
    assert.equal(accountLabel({ code: "", name: "Business Checking" }), "Business Checking");
    assert.match(src, /an account <strong>Code<\/strong> or account <strong>Name<\/strong> column/);
  });

  test("no dash and no 'tenant' or 'credits' on any new screen's words", () => {
    for (const f of ["pages/stella/accounting/MoveFromQuickBooks.tsx", "pages/stella/accounting/moveQboWords.ts", "components/MoveFromQuickBooksLine.tsx", "help/howto/move-from-quickbooks.ts"]) {
      const words = [...read(f).matchAll(/"([^"\n]{12,})"/g)].map((m) => m[1]).join("\n");
      assert.doesNotMatch(words, /—/, `${f}: em dash`);
      assert.doesNotMatch(words, /\btenant\b|\bcredits\b/i, `${f}: tenant or credits`);
    }
  });
});
