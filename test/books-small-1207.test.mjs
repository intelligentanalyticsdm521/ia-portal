// Brandon's 7 Dec 2026 money-loop walk, the small books fixes (branch fix/books-small-1207):
//   1  every category / account picker types-to-search (fuel finds 6050 Vehicle & Fuel)
//   2  Ledger Inbox says what it is for, in plain words; each row's button says what it does
//   3  Month end: purpose line; "Safe to close" ONLY when nothing is left; the dialog lists what is left
//   4  the Dashboard's "Open the full P&L" opens Net profit
//   5  the invoice window's button reads Record payment
//   6  New customer from New invoice starts on Individual and carries the typed name
//   7  Pay estimate opens on the pay period that includes today, labelled "This pay period"
//
// MUTATION CHECKS (each broken on purpose, seen red, restored; 7 Dec 2026):
//   - COA_SYNONYMS fuel entry removed                    -> "typing fuel finds Vehicle & Fuel" RED
//   - closeReadiness safe when only the inbox is clear   -> "Safe to close only when nothing is left" RED
//   - GlanceCards link back to stella_ledger_reports     -> "Open the full P&L opens Net profit" RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { searchAccounts, accountMatches } from "../src/pages/stella/coaSearch.ts";
import { closeReadiness, periodIsClosed, CLOSE_PURPOSE } from "../src/pages/stella/accounting/monthEndWords.ts";
import { INBOX_WORDS } from "../src/pages/stella/inboxWords.ts";
import { seedFromTyped, ADD_DOORS } from "../src/lib/customers/addCustomerModel.ts";
import { RECORD_PAYMENT_WORDS } from "../src/lib/oliver/recordPaymentWords.ts";
import { periodHeading } from "../src/pages/oliver/PayEstimateParts.tsx";

const read = (rel) => readFileSync(path.join(process.cwd(), "src", rel), "utf8").replace(/\r\n/g, "\n");
const coa = [
  { coa_account_id: "1", code: "4000", name: "Service Revenue", type: "revenue" },
  { coa_account_id: "2", code: "5100", name: "Materials & Supplies", type: "expense" },
  { coa_account_id: "3", code: "6050", name: "Vehicle & Fuel", type: "expense" },
  { coa_account_id: "4", code: "6200", name: "Rent & Lease", type: "expense" },
  { coa_account_id: "5", code: "7100", name: "Wages & Salaries", type: "expense" },
  { coa_account_id: "6", code: "8000", name: "Payroll Taxes", type: "expense" },
  { coa_account_id: "7", code: "6350", name: "Software & Subscriptions", type: "expense" },
  { coa_account_id: "8", code: "9999", name: "Old thing", type: "expense", is_active: false },
];

describe("1 type-to-search on every category picker", () => {
  test("typing fuel finds 6050 Vehicle & Fuel; so do gas and truck; the number and the name work", () => {
    for (const q of ["fuel", "Fuel", "gas", "truck", "6050", "vehicle"]) {
      assert.equal(searchAccounts(coa, q, "expense").matches[0].code, "6050", q);
    }
  });
  test("plain words reach the right account", () => {
    assert.ok(searchAccounts(coa, "payroll").matches.some((a) => a.code === "7100"));
    assert.ok(searchAccounts(coa, "wages").matches.some((a) => a.code === "7100"));
    assert.ok(searchAccounts(coa, "mulch").matches.some((a) => a.code === "5100"));
    assert.ok(searchAccounts(coa, "subscription").matches.some((a) => a.code === "6350"));
    assert.equal(searchAccounts(coa, "zzzz").matches.length, 0);
  });
  test("an empty box lists all active accounts, the preferred kind first; inactive ones never", () => {
    const r = searchAccounts(coa, "", "revenue");
    assert.equal(r.matches[0].code, "4000"); assert.equal(r.preferredCount, 1);
    assert.equal(r.matches.length, 7);
    assert.ok(!r.matches.some((a) => a.code === "9999"));
  });
  test("every word typed must match (fuel truck narrows, fuel zzz finds nothing)", () => {
    assert.equal(accountMatches(coa[2], "fuel zzz"), false);
    assert.equal(accountMatches(coa[2], "vehicle fuel"), true);
  });
  test("the pickers are the one box", () => {
    for (const f of ["pages/stella/StellaBillsPage.tsx", "pages/stella/StellaLedgerInboxPage.tsx", "pages/stella/RecordTransactionModal.tsx",
      "pages/stella/TransactionDetailModal.tsx", "pages/stella/SplitEditor.tsx", "pages/stella/RecurringTab.tsx", "pages/stella/accounting/ReceiptsPage.tsx"]) {
      assert.match(read(f), /<CoaPicker|CoaPicker /, `${f} uses CoaPicker`);
    }
    assert.doesNotMatch(read("pages/stella/StellaBillsPage.tsx"), /<option value="">Category…<\/option>/, "the bill's category is not a scroll list");
  });
});

describe("2 the Ledger Inbox says what it is for", () => {
  test("the purpose line, in plain words", () => {
    assert.match(INBOX_WORDS.purpose, /Your bank sends every dollar in and out\. Tell IDA what each one was for \(fuel, payroll, a customer paying you, moving money between your accounts\) so your profit and tax numbers are right\./);
    const page = read("pages/stella/StellaLedgerInboxPage.tsx");
    assert.match(page, /data-inbox-purpose="1"/);
    assert.match(page, /INBOX_WORDS\.categorizeTitle/);
  });
});

describe("3 Month end: purpose, and Safe to close only when nothing is left", () => {
  const d = (o) => ({ today: "2026-12-07", period: { start: "2026-11-01", end: "2026-11-30" }, unreviewed: 0, accounts: [], to_reconcile: 0, bank_accounts: 1, ...o });
  test("safe only when nothing is left", () => {
    assert.equal(closeReadiness(d({}), { balanced: true, difference: 0 }).safe, true);
    assert.equal(closeReadiness(d({ unreviewed: 3 }), { balanced: true, difference: 0 }).safe, false);
    assert.equal(closeReadiness(d({ to_reconcile: 2 }), { balanced: true, difference: 0 }).safe, false);
    assert.equal(closeReadiness(d({}), { balanced: false, difference: 12.5 }).safe, false);
    assert.equal(closeReadiness(null, null).safe, null);
  });
  test("a month that is already closed says so, never 'not ready'", () => {
    const per = { start: "2026-11-01", end: "2026-11-30" };
    assert.equal(periodIsClosed(per, [{ period_start: "2026-11-01", period_end: "2026-11-30", status: "closed" }]), true);
    assert.equal(periodIsClosed(per, [{ period_start: "2026-11-01", period_end: "2026-11-30", status: "reopened" }]), false);
    const r = closeReadiness(d({ unreviewed: 2 }), null, true);
    assert.equal(r.closed, true); assert.equal(r.items.length, 0);
  });
  test("what is left is listed with a button each, and the dialog says what closing anyway does", () => {
    const r = closeReadiness(d({ unreviewed: 1, to_reconcile: 2 }), null);
    assert.deepEqual(r.items.map((i) => [i.key, i.button]), [["inbox", "Open the Inbox"], ["reconcile", "Reconcile"]]);
    assert.match(r.items[0].text, /1 bank line still needs a category/);
    assert.match(r.ifYouCloseAnyway, /close November anyway/);
    assert.equal(closeReadiness(d({}), null).ifYouCloseAnyway, null);
  });
  test("the purpose line and the page wiring", () => {
    assert.match(CLOSE_PURPOSE.lead, /Closing a month locks it, so nobody changes that month's numbers by accident/);
    const page = read("pages/stella/accounting/MonthEndPage.tsx");
    assert.match(page, /CLOSE_PURPOSE\.lead/);
    assert.match(page, /<CloseLeft ready=\{ready\} \/>/);
    const close = read("pages/stella/accounting/PeriodClosePage.tsx");
    assert.doesNotMatch(close, /Safe to close\./, "no unconditional Safe to close in the Close screen");
    assert.match(close, /ready\.ifYouCloseAnyway/);
  });
});

describe("4-5 the Dashboard link and the invoice button", () => {
  test("Open the full P&L opens Net profit", () => {
    assert.match(read("pages/stella/StellaGlanceCards.tsx"), /stella_ledger_reports\?report=stella_net_profit/);
  });
  test("the invoice window's button reads Record payment", () => {
    assert.equal(RECORD_PAYMENT_WORDS.recordButton, "Record payment");
    const inv = read("pages/oliver/OliverInvoicesPage.tsx");
    assert.doesNotMatch(inv, /: "Mark as paid", /);
    assert.match(inv, /RECORD_PAYMENT_WORDS\.recordButton/);
  });
});

describe("6 New customer starts on Individual with the typed name", () => {
  test("door default and name carry-over", () => {
    assert.equal(ADD_DOORS["oliver-customer-search"].type, "individual");
    assert.equal(ADD_DOORS["oliver-new-job"].type, "individual");
    const p = seedFromTyped("individual", "  Dana   Whitfield ");
    assert.equal(p.person.first, "Dana"); assert.equal(p.person.last, "Whitfield");
    assert.equal(seedFromTyped("individual", "Cher").person.first, "Cher");
    assert.equal(seedFromTyped("business", "Summit Lawn").businessName, "Summit Lawn");
    assert.deepEqual(seedFromTyped("individual", "  "), {});
    assert.match(read("components/customers/CustomerLocationPicker.tsx"), /seed=\{seedFromTyped\(/);
    assert.match(read("components/oliver/customer/NewEntityLauncher.tsx"), /seed=\{seedFromTyped\(/);
  });
});

describe("7 Pay estimate opens on this pay period", () => {
  test("the heading says This pay period when the period includes today", () => {
    const p = { start: "2026-12-01", end: "2026-12-14", label: "Dec 1 to Dec 14" };
    assert.equal(periodHeading(p, "2026-12-07"), "This pay period: Dec 1 to Dec 14");
    assert.equal(periodHeading(p, "2026-12-15"), "Dec 1 to Dec 14");
    assert.match(read("pages/stella/StellaPayEstimatePage.tsx"), /useState<string \| null>\(\(\) => businessDayIso\(\)\)/);
    assert.match(read("pages/oliver/OliverPayEstimatePage.tsx"), /\|\| businessDayIso\(\)/);
  });
});
