// test/customer-window-row-actions.test.mjs: every row in the OLIVER customer
// window opens its record, with the row actions its own list page has.
//
// D-CUSTOMER-WINDOW-ROWS-DONT-OPEN, production, 18 Nov 2026. Brandon, on
// Customer 1's Proposals tab: "I can't open an edit or send or update a
// proposal in the OLIVER Customer modal. I should be able to come to a
// customer see all their proposals, invoices, notes, etc and then open them
// for edit, send them to the customer (where applicable)..."
//
// The window's Quotes, Proposals, Invoices and Payments rows had no click at
// all, and a proposal on several billing bases printed its null total as
// $0.00. The fix opens the SAME drawers the list pages open (Quotes &
// Proposals, Invoices, Payments), puts the Quotes & Proposals row buttons
// (Edit, Delete/Archive) on the proposal rows from ONE shared component, and
// prints the basis totals words through the one helper (amountWords).
//
// WRITTEN FIRST and seen failing on origin/main 6487bf54.
// Mutation checks are in the fix report.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { amountWords } from "../src/lib/proposalFlow/amountWords.ts";
import { canEditProposal, canHardDeleteProposal, removeWord } from "../src/lib/proposalRowActions.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const MODAL = read("../src/components/oliver/customer/CustomerModal.tsx");
const LIST = read("../src/pages/oliver/OliverQuotesProposalsPage.tsx");

test("the Total says the basis totals for a proposal on several bases, never $0.00", () => {
  assert.equal(
    amountWords({ pricing_basis: "per_event", basis_totals_words: "$2,826 per storm · $840 once a season" }),
    "$2,826 per storm · $840 once a season",
  );
  assert.equal(amountWords({ pricing_basis: null, total: 1875 }), null);
  assert.match(MODAL, /amountWords\(p\)/, "the proposals tab asks the one helper");
});

test("the row rules are the list page's rules, from one place", () => {
  assert.equal(canEditProposal("draft"), true);
  assert.equal(canEditProposal("sent"), true);
  assert.equal(canEditProposal("viewed"), true);
  assert.equal(canEditProposal("accepted"), false, "an accepted proposal is opened, not edited off the row");
  assert.equal(canHardDeleteProposal("draft"), true);
  assert.equal(canHardDeleteProposal("sent"), false);
  assert.equal(removeWord("draft"), "Delete");
  assert.equal(removeWord("accepted"), "Archive");
});

test("the list page and the customer window render the SAME proposal row buttons and confirm", () => {
  for (const [name, src] of [["list page", LIST], ["customer window", MODAL]]) {
    assert.match(src, /<ProposalRowActions\b/, `${name} renders ProposalRowActions`);
    assert.match(src, /<ProposalDeleteConfirm\b/, `${name} renders ProposalDeleteConfirm`);
  }
  assert.doesNotMatch(LIST, /const CAN_HARD_DELETE = new Set/, "the list page no longer keeps its own copy of the rule");
});

test("every row opens: quote, proposal, invoice, payment open the list pages' own drawers", () => {
  // The drawers, by name, from the list pages that own them.
  assert.match(MODAL, /import\("\.\.\/\.\.\/\.\.\/pages\/oliver\/OliverQuotesPage"\)[\s\S]*?"QuoteDetailDrawer"/);
  assert.match(MODAL, /import\("\.\.\/\.\.\/\.\.\/pages\/oliver\/OliverProposalsPage"\)[\s\S]*?"ProposalDetailDrawer"/);
  assert.match(MODAL, /import\("\.\.\/\.\.\/\.\.\/pages\/oliver\/OliverProposalsPage"\)[\s\S]*?"CreateProposalDrawer"/);
  assert.match(MODAL, /import\("\.\.\/\.\.\/\.\.\/pages\/oliver\/OliverInvoicesPage"\)[\s\S]*?"InvoiceDetailDrawer"/);
  assert.match(MODAL, /import\("\.\.\/\.\.\/\.\.\/pages\/oliver\/OliverPaymentsPage"\)[\s\S]*?"PaymentDetailDrawer"/);
  assert.match(read("../src/pages/oliver/OliverInvoicesPage.tsx"), /export function InvoiceDetailDrawer\(/);
  assert.match(read("../src/pages/oliver/OliverPaymentsPage.tsx"), /export function PaymentDetailDrawer\(/);
  // Each tab's row is clickable and says so.
  for (const [what, re] of [
    ["quote", /data-customer-quote-row=\{q\.quote_id\}[^>]*onClick=\{\(\) => setOpenDoc\(\{ kind: "quote", id: q\.quote_id \}\)\}/],
    ["proposal", /data-customer-proposal-row=\{p\.proposal_id\}[^>]*onClick=\{\(\) => setOpenDoc\(\{ kind: "proposal", id: p\.proposal_id \}\)\}/],
    // The invoices list is the base DataTable: the row's attribute and click come through rowAttrs and onRowClick.
    ["invoice", /rowKey=\{\(i\) => i\.invoice_id\}\s+onRowClick=\{\(i\) => setOpenDoc\(\{ kind: "invoice", id: i\.invoice_id \}\)\}\s+rowAttrs=\{\(i\) => \(\{ "data-customer-invoice-row": i\.invoice_id \}\)\}/],
    ["payment", /data-customer-payment-row=\{p\.payment_id\}[^>]*onClick=\{\(\) => setOpenDoc\(\{ kind: "payment", id: p\.payment_id \}\)\}/],
  ]) assert.match(MODAL, re, `a ${what} row opens its record`);
  // Edit opens Document Studio on the document itself (where Send lives).
  assert.match(MODAL, /<CreateProposalDrawer[\s\S]*?proposalId=\{editProposalId\}/);
});

test("Duplicate inside a drawer lands on the new copy here too, as it does on the list pages", () => {
  assert.match(MODAL, /addEventListener\("oliver:open-quote"/);
  assert.match(MODAL, /addEventListener\("oliver:open-invoice"/);
});

test("a send or archive in a drawer does not reload the page under the window (it would unmount both)", () => {
  // Seen in the pane 18 Nov: Archive's "Archived PROP-…" sentence vanished
  // because the page reloaded and remounted the window. The page is told on close.
  const drawers = MODAL.slice(MODAL.indexOf("The list pages' own drawers, opened from a row"), MODAL.indexOf("A proposal row as the shared row buttons"));
  assert.ok(drawers.length > 100, "found the drawers block");
  assert.doesNotMatch(drawers, /onChanged\?\.\(\)/, "no drawer or confirm reloads the page directly");
  assert.match(drawers, /markPageStale\(\)/);
  assert.match(MODAL, /const closeWindow = \(\) => \{\s*onClose\(\);\s*if \(pageStale\.current\) \{ pageStale\.current = false; onChanged\?\.\(\); \}/);
  assert.match(MODAL, /onClose=\{closeWindow\}/);
});

test("the invoice row's own buttons do not also open the invoice", () => {
  assert.match(MODAL, /<span onClick=\{\(e\) => e\.stopPropagation\(\)\}>\s*<InvoiceRowActions/);
});
