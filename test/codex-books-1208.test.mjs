import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isFarBehind, closedMonthNote } from "../src/pages/stella/accounting/monthEndClosedNote.ts";
import { plainFieldHelp, WRONG_INTRO } from "../src/lib/proposalFlow/whatsWrong.ts";
import { cardFor } from "../src/lib/customers/duplicateModel.ts";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const period = { start: "2026-11-01", end: "2026-11-30" };

test("a 2001 reconciled-through date is called out; a recent one is not", () => {
  assert.equal(isFarBehind("2001-04-30", period), true);
  assert.equal(isFarBehind("2026-10-31", period), false);
  assert.equal(isFarBehind(null, period), false);
});

test("a closed month says reconciling is separate; an open month says nothing", () => {
  assert.match(closedMonthNote(true, "November 2026", 3), /already closed and locked.*3 accounts are not matched/);
  assert.equal(closedMonthNote(false, "November 2026", 3), null);
  assert.match(src("src/pages/stella/accounting/MonthEndPage.tsx"), /accountLineFor\(a, data\.period\)/);
});

test("Explain this page on Month end has its own stop on the bare month end address", () => {
  const s = src("src/journeys/stellaJourney.ts");
  assert.match(s, /id: "stella\.stella_month_end"/);
  assert.match(s, /route: MONTH_END_ROUTE/);
  assert.match(s, /Month end: Review, Reconcile, Close/);
});

test("Home shows draft invoices and the total owed", () => {
  const s = src("src/pages/command/CommandDashboard.tsx");
  assert.match(s, /label="Draft invoices"/);
  assert.match(s, /label="Customers owe you"/);
  assert.match(s, /"\/overview\/billing"/);
});

test("Quotes & Proposals labels its type filter", () => {
  assert.match(src("src/pages/oliver/OliverQuotesProposalsPage.tsx"), /data-quotes-kind-filter[\s\S]*Type:/);
});

test("a customer record has a direct New quote that opens the quote form", () => {
  assert.match(src("src/components/oliver/customer/CustomerModal.tsx"), /data-customer-new-quote onClick=\{\(\) => \{ setTab\("quotes"\); setCreating\("quote"\); \}\}/);
  assert.match(src("src/components/proposalFlow/ProposalStart.tsx"), /a template here is your quote/);
});

test("the quote review explains itself and the valid until date", () => {
  assert.match(WRONG_INTRO, /This is your quote/);
  assert.match(plainFieldHelp({ label: "Contract valid until" }), /last day your customer can say yes/);
  assert.equal(plainFieldHelp({ label: "Other", help: "Own help" }), "Own help");
});

test("an existing customer match says no second one is made and how to start a quote", () => {
  const c = cardFor({ case: "already_customer", slot: "main", kind: "customer", id: "1", name: "Casey" }, { product: "oliver" });
  assert.match(c.sentence, /no second one is made.*Open it to start a quote/);
});
