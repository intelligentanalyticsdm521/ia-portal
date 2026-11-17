// Gate D parity (WORK_PROCESS section 9; memory feedback_rewrite_parity_gate): Move from QuickBooks
// retires nothing. Both old screens stay, every feature they had is still there, and the new page has
// each feature the scope marked "port".
//
// The rows are the scope's own tables, generated from the code of the two screens
// (knowledge-base scopes-and-research\SCOPE_QUICKBOOKS_SWITCH_2026-11-17.md section 10):
//   10a  Import from another system (src/pages/oliver/OliverCustomerImportPage.tsx)
//   10b  Opening Balances (src/pages/stella/accounting/OpeningBalances.tsx)
// Each row: the old screen KEEPS it (a feature of the code, checked in the code), and the switch
// page (src/pages/stella/accounting/MoveFromQuickBooks.tsx + moveQboWords.ts, the server lib/qboMove.js
// for the server rows) has it when the scope says "port". Rows the build left for later are listed
// with the reason; they are on the report to Brandon and need his word, never dropped silently.
//
// MUTATIONS (each seen red, then restored): the Start over button removed from the old page; the
// "Something else" source removed; Opening Balances' Remove taken out; the switch page's
// "Remove this file" removed; the UNCONFIRMED_WARNING emptied.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, "src", rel), "utf8");
const OLD_IMPORT = read("pages/oliver/OliverCustomerImportPage.tsx");
const OLD_OPENING = read("pages/stella/accounting/OpeningBalances.tsx");
const MOVE = read("pages/stella/accounting/MoveFromQuickBooks.tsx") + "\n" + read("pages/stella/accounting/moveQboWords.ts");

const has = (src, needles) => needles.every((n) => (n instanceof RegExp ? n.test(src) : src.includes(n)));

/** Scope 10a: Import from another system. keep = in the old page's code; port = on the switch page (or null). */
const IMPORT_ROWS = [
  { n: 1, what: "Tabs Customers / Jobs / Invoices", keep: ["label: 'Customers'", "label: 'Jobs'", "label: 'Invoices'", 'role="tab"'], port: ["KIND_LABELS", "customers: \"Customers\"", "open_invoices: \"What customers owed\""] },
  { n: 2, what: "Source picker incl. Something else", keep: ["Which system are you coming from?", "Something else: I&apos;ll map the columns myself"], port: null, why: "QuickBooks only, so no picker (scope)" },
  { n: 3, what: "Where to get the file", keep: ["Where to get the file: {preset.export_path}"], port: ["Get these files from QuickBooks Online", "Reports > Standard reports > Account List"] },
  { n: 4, what: "Auto-detect from column names", keep: ["we recognized this from your column names", "detectPreset("], port: ["We read it as", "Let IDA work it out"] },
  { n: 5, what: "Unconfirmed-file warning", keep: ["Check the preview. </span>{warning}"], port: [/UNCONFIRMED_WARNING =\s*"Check the preview\./, "{UNCONFIRMED_WARNING}"] },
  { n: 6, what: "Preset notes", keep: ["{preset.notes}"], port: ["we split the Full Name and the one-cell Billing Address for you"] },
  { n: 7, what: "Choose a file, row count, 5,000-row limit, empty file", keep: ["Choose a CSV file", "MAX_ROWS = 5000", "That file looks empty, or it is not a CSV."], port: ["Choose files", "f.rows.toLocaleString()"] },
  { n: 8, what: "How we read your columns, hints, not in this file, Not used, Still needed", keep: ["How we read your columns", "not in this file", "Not used: {unmapped.join(', ')}", "Still needed before we can import"], port: ["we could not place", "goes to", "Not used columns are never lost; they stay in your file."] },
  { n: 9, what: "First 20 rows as we read them, unreadable values marked", keep: ["rows, as we read them", "We could not read this value"], port: ["See the first 20 rows as we read them"] },
  { n: 10, what: "Start over", keep: [">\n              Start over"], port: ["Remove this file"] },
  { n: 11, what: "Check without importing and its results", keep: ["Check without importing", "could not be imported", "skipped", "worth a look"], port: ["Nothing has come over yet: this is what will happen.", "data-left-out"] },
  { n: 12, what: "Import after the check, double-click safe, already imported", keep: ["Run the check first so you can see what will happen", "batch_id: batchId", "This file was already imported"], port: ["newMoveId", "move_id: moveId.current"] },
  { n: 13, what: "Jobs import", keep: ["label: 'Jobs'"], port: null, why: "later: QuickBooks Projects are not in the switch (scope)" },
  { n: 14, what: "Past imports table", keep: ["Past imports", ">When<", ">What<", ">File<", ">Added<", ">Updated<", ">Skipped<", ">Problems<", ">Books<"], port: ["What came over", ">Added<", ">Matched<", ">Left out<", ">Where to see it<"] },
  { n: 15, what: "Bring N into your books (changed, Q3 approved)", keep: ["`Bring ${after} into your books`", "dated after your start date into your books"], port: null, why: "the switch page brings invoices on or after the start date in as normal invoices itself" },
  { n: 16, what: "Footer: imported invoices kept out of income", keep: ["kept out of your STELLA income", "never counted as income"], port: ["never as income", "history, never income"] },
  { n: 17, what: "Server: match, address, tags, job per invoice, renumber, skip repeats", keep: ["/imports/${entity}"], port: null, why: "server row: lib/qboMove.js reuses importContactRow and importInvoiceRow (test/qbo-switch-move-dev.test.mjs in oliver-api)" },
];

/** Scope 10b: Opening Balances. */
const OPENING_ROWS = [
  { n: 1, what: "Your opening balances card, Posted / closed period, lines, Remove", keep: ["Your opening balances", "In a closed period", ">Posted<", '"Removing…" : "Remove"'], port: ["Opening Balances", "stella_ledger_accounting?tab=opening"] },
  { n: 2, what: "Books start on with its help line", keep: ['label="Books start on"', "Usually the first day of a month"], port: ['label="Books start on"', "Pick the first day of the month after the last month you reconciled in QuickBooks"] },
  { n: 3, what: "Type lines: account, You had / own, You owed / equity, amount, add and remove", keep: ["You had / own", "You owed / equity", "Add a line"], port: null, why: "later: the move takes the Trial Balance file; a line it missed is typed on Opening Balances (the tab stays). Needs Brandon's word" },
  { n: 4, what: "Import a trial balance (Code or name, Debit/Credit or Balance)", keep: ["Import a trial balance", "or account <strong>Name</strong> column"], port: ["Trial Balance, 01/01/"] },
  { n: 5, what: "Income and expense refused, with the reason", keep: ["Income and", "expense accounts are not offered on purpose"], port: ["this year's income and expense so far come over too"], why: "changed on the switch page only (Q4 approved)" },
  { n: 6, what: "Carry in what customers / suppliers still owe", keep: ["Carry in what customers still owe you", "Carry in what you still owe suppliers"], port: ['open_invoices: "What customers owed"', 'unpaid_bills: "What you owed"'] },
  { n: 7, what: "Show me what will be posted, Debits / Credits", keep: ["Show me what will be posted", "Debits {fmtMoney(preview.totals.debits)}"], port: null, why: "later: the check shows the opening entry's sentence; the lines are on Opening Balances after Bring it all in, and Every account checks each against QuickBooks. Needs Brandon's word" },
  { n: 8, what: "The named retained-earnings line and its explanation", keep: ["The last line is the figure you did not have to know."], port: null, why: "later: the move's entry carries the named line (server), the explanation is on Opening Balances. Needs Brandon's word" },
  { n: 9, what: "Rows the file could not read; accounts not in the chart", keep: ["could not be read and will be left out", "These account codes are not in your chart of accounts"], port: ["data-left-out", "not in your chart of accounts"] },
  { n: 10, what: "Posting REPLACES the opening balances you already have", keep: ["Posting this REPLACES the opening balances you already have."], port: ["Bringing it in REPLACES the opening balances you already have", "{REPLACES_WARNING}"] },
  { n: 11, what: "Confirm box Post opening balances", keep: ['title="Post opening balances"'], port: ['title="Bring it all in"', "data-move-confirm"] },
];

describe("Gate D 10a: Import from another system keeps every feature; the switch page ports its rows", () => {
  for (const r of IMPORT_ROWS) {
    test(`10a.${r.n} ${r.what}: kept on the old page`, () => assert.ok(has(OLD_IMPORT, r.keep), JSON.stringify(r.keep.filter((n) => !(n instanceof RegExp ? n.test(OLD_IMPORT) : OLD_IMPORT.includes(n))))));
    if (r.port) test(`10a.${r.n} ${r.what}: on Move from QuickBooks`, () => assert.ok(has(MOVE, r.port), JSON.stringify(r.port.filter((n) => !(n instanceof RegExp ? n.test(MOVE) : MOVE.includes(n))))));
  }
});

describe("Gate D 10b: Opening Balances keeps every feature; the switch page ports its rows", () => {
  for (const r of OPENING_ROWS) {
    test(`10b.${r.n} ${r.what}: kept on the old tab`, () => assert.ok(has(OLD_OPENING, r.keep), JSON.stringify(r.keep.filter((n) => !(n instanceof RegExp ? n.test(OLD_OPENING) : OLD_OPENING.includes(n))))));
    if (r.port) test(`10b.${r.n} ${r.what}: on Move from QuickBooks`, () => assert.ok(has(MOVE, r.port), JSON.stringify(r.port.filter((n) => !(n instanceof RegExp ? n.test(MOVE) : MOVE.includes(n))))));
  }
});

test("Gate D: both old screens are still routed and reachable", () => {
  const router = read("pages/ServiceRouter.tsx");
  assert.match(router, /case 'oliver_customer_import': oliverPage = <OliverCustomerImportPage \/>/);
  const accounting = read("pages/stella/accounting/AccountingPage.tsx");
  assert.match(accounting, /\{ key: "opening", label: "Opening Balances" \}/);
  assert.match(accounting, /\{tab === "opening" && <OpeningBalances \/>\}/);
  assert.match(read("pages/oliver/OliverContactsPage.tsx"), /to="\/app\/services\/oliver_customer_import"/, "the old page has a way in now (Q2)");
});

test("Gate D: the rows left for later are named, each with its reason (for Brandon's word)", () => {
  const later = [...IMPORT_ROWS.map((r) => ({ ...r, s: "10a" })), ...OPENING_ROWS.map((r) => ({ ...r, s: "10b" }))].filter((r) => !r.port);
  for (const r of later) assert.ok(r.why && r.why.length > 10, `${r.s}.${r.n} needs its reason`);
  assert.deepEqual(later.map((r) => `${r.s}.${r.n}`), ["10a.2", "10a.13", "10a.15", "10a.17", "10b.3", "10b.7", "10b.8"]);
});
