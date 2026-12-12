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
  assert.match(src("src/pages/oliver/OliverQuotesProposalsPage.tsx"), /data-quotes-kind-filter[\s\S]*>Type<\/span>/);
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

// ── Round 3 (8 Dec 2026) ──
import { closeAnywayAskFor } from "../src/pages/stella/accounting/monthEndClosedNote.ts";

test("Close anyway names what the page names, not a count of 1", () => {
  const a = closeAnywayAskFor("November", [{ text: "3 bank or card accounts not yet matched to their statement" }]);
  assert.equal(a.title, "Close November anyway?");
  assert.match(a.body, /Still to do: 3 bank or card accounts not yet matched/);
  assert.match(src("src/pages/stella/accounting/PeriodClosePage.tsx"), /closeAnywayAskFor\(dialogReady\.month, dialogReady\.items\)/);
});

test("quote to job: opening the job says so, scheduling explains the duration, the job links to the calendar", () => {
  assert.match(src("src/pages/oliver/OliverQuotesPage.tsx"), /data-quote-opening-job/);
  assert.match(src("src/components/oliver/ScheduleJobModal.tsx"), /No time was quoted, so it starts at 1 hour/);
  assert.match(src("src/components/oliver/customer/JobDetailPanel.tsx"), /data-job-see-calendar/);
});

test("Quotes & Proposals has a direct Sent quotes filter", () => {
  assert.match(src("src/pages/oliver/OliverQuotesProposalsPage.tsx"), /data-quotes-awaiting[\s\S]*setKindFilter\("quote"\); setStatusFilter\("waiting"\)/);
});

test("who is owed most: Billing Overview links to the per-customer view; the late-only report says so", () => {
  const b = src("src/pages/oliver/OliverBillingOverviewPage.tsx");
  assert.match(b, /oliver_invoices\?view=chase/);
  assert.match(b, /label: 'Late invoices only'/);
  assert.match(src("src/pages/oliver/OliverInvoicesPage.tsx"), /Who to chase: total owed per customer/);
});

test("a person's record says whose contact they are; the quote form says how to add an address", () => {
  assert.match(src("src/components/oliver/customer/CustomerModal.tsx"), /`Contact at \$\{detail\.person_company\}`/);
  assert.match(src("src/components/oliver/customer/CreatePanels.tsx"), /No location yet\? Type the service address in the boxes that appear and press Add address/);
});

// ── Round 4 ──
import { quoteLink } from "../src/lib/customers/duplicateModel.ts";

test("a quote for a customer with no location says so and adds the address in the quote form", () => {
  const s = src("src/components/oliver/customer/CustomerModal.tsx");
  assert.match(s, /data-quote-needs-location[\s\S]*has none yet\. Add it below[\s\S]*<LocationsCard/);
  assert.match(s, /key=\{`quote-\$\{locations\.length\}`\}/);
});

test("the Already a customer notice offers Start a quote, opening the record on its quote form", () => {
  const m = { case: "already_customer", slot: "main", kind: "person", id: "9", name: "Casey", legacy_oliver_uuid: "abc", is_oliver_customer: true };
  assert.equal(quoteLink(m, "oliver"), "/app/services/oliver_contacts?focus=abc&quote=1");
  assert.equal(quoteLink(m, "spark"), null);
  assert.match(src("src/components/customers/DuplicateCheck.tsx"), /Start a quote/);
  assert.match(src("src/pages/oliver/OliverContactsPage.tsx"), /initialCreating=\{openOnQuote \? "quote" : undefined\}/);
});
