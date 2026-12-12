// Money loop designs, 28 Nov 2026: the STELLA Dashboard and the Customers totals (item 5 of Wave 1).
//
//   RR-s1.1  "Customers owe you" is a third card beside Profit & Loss and Cash, reading the SAME total as
//            Billing > Invoices (OLIVER /invoices/summary); hidden when the business has no invoices
//   RR-s1.2  the reimbursement tile reads "You paid out of pocket" / "The business owes you $X"
//   RR-s1.3  tabs: Needs you, Set up, Go to (panes, not a long scroll); nothing the page had is gone
//   PBP-1    Customers: with no filter the Outstanding and Overdue cards are the business total; with a
//            filter the label reads "Owed by the customers listed"
//
// MUTATION CHECKS (each broken on purpose, seen red, restored; 28 Nov 2026):
//   · customersOweCard - shown with no invoices            -> "hidden when the business has no invoices" RED
//   · contactsOwedCards - filter ignored                   -> "with a filter the cards are about the customers listed" RED
//   · StellaDashboardView - Go to pane not rendered        -> "every pane stays in the page" RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";

import { customersOweCard, owedTile, dashboardTabs, dashboardTabFrom, stellaNeedsYou, CUSTOMERS_OWE_ROUTE } from "../src/pages/stella/stellaDashboard.ts";
import { contactsOwedCards } from "../src/lib/oliver/contactsTotals.ts";
import { StellaDashboardView } from "../src/pages/stella/StellaDashboardView.tsx";
import { StellaGlanceCards } from "../src/pages/stella/StellaGlanceCards.tsx";

const SRC = path.join(process.cwd(), "src");
const read = (rel) => readFileSync(path.join(SRC, rel), "utf8").replace(/\r\n/g, "\n");
const TODAY = "2026-11-28";
const NEEDS = stellaNeedsYou({ overview: { inboxCount: 10, owedToYou: 64.18 }, apAging: { bills: [] }, periods: [], lastMonthCount: 3, today: TODAY });
const STEPS = [{ key: "bank", label: "Connect a bank account", detail: "", route: "/app/services/stella_settings_bank", done: false }];
const view = (at = "/app/services/stella_dashboard") => renderToStaticMarkup(h(MemoryRouter, { initialEntries: [at] }, h(StellaDashboardView, { setupSteps: STEPS, needs: NEEDS })));

describe("RR-s1.1: Customers owe you", () => {
  test("the card reads the Invoices total: what is owed and what is late", () => {
    assert.deepEqual(customersOweCard({ total: 135, outstanding: 15788.83, outstanding_count: 31, overdue: 8138.05, overdue_count: 12 }),
      { owed: 15788.83, late: 8138.05, lateCount: 12, owedCount: 31, route: CUSTOMERS_OWE_ROUTE, linkLabel: "Open Invoices" });
  });

  test("hidden when the business has no invoices, or the read did not answer", () => {
    assert.equal(customersOweCard({ total: 0, outstanding: 0 }), null);
    assert.equal(customersOweCard(null), null);
    assert.equal(customersOweCard(undefined), null);
  });

  test("drawn third, beside Profit & Loss and Cash, with the late amount", () => {
    const html = renderToStaticMarkup(h(MemoryRouter, null, h(StellaGlanceCards, {
      overview: { month: "2026-11", income: 4185.47, expenses: 2273.07, accounts: [{ type: "depository", current: 18304.11 }] },
      customersOwe: customersOweCard({ total: 135, outstanding: 15788.83, overdue: 8138.05, overdue_count: 12 }),
    })));
    const pl = html.indexOf("Profit &amp; Loss"), cash = html.indexOf("Cash in the bank"), owe = html.indexOf("Customers owe you");
    assert.ok(pl > -1 && pl < cash && cash < owe, "Profit & Loss, Cash, then Customers owe you");
    assert.match(html, /\$15,788\.83/);
    assert.match(html, /\$8,138\.05 late<\/span> on 12 invoices/);
    assert.match(html, /href="\/app\/services\/oliver_invoices"/);
    const none = renderToStaticMarkup(h(MemoryRouter, null, h(StellaGlanceCards, { overview: { income: 1, expenses: 0, accounts: [] }, customersOwe: null })));
    assert.doesNotMatch(none, /Customers owe you/);
  });

  test("the Dashboard reads OLIVER's own summary, the one Invoices reads", () => {
    const page = read("pages/stella/StellaDashboardPage.tsx");
    assert.match(page, /oliver\.get<InvoiceSummaryInput>\("\/invoices\/summary"\)\.then\(\(s\) => setCustomersOwe\(customersOweCard\(s\)\)\)\.catch\(\(\) => setCustomersOwe\(null\)\);/);
    assert.match(read("pages/oliver/OliverInvoicesPage.tsx"), /\/invoices\/summary\?/);
  });
});

describe("RR-s1.2: the reimbursement tile says what it is", () => {
  test("You paid out of pocket / The business owes you $X", () => {
    const t = owedTile({ owedToYou: 64.18 });
    assert.equal(t.title, "You paid out of pocket");
    assert.equal(t.headline, "The business owes you $64.18");
    assert.equal(t.detail, "Costs you paid yourself and have not paid back.");
    assert.equal(owedTile({ owedToYou: 0 }).headline, "The business owes you nothing");
    assert.doesNotMatch(JSON.stringify([owedTile({ owedToYou: 5 }), owedTile({ owedToYou: 0 }), owedTile(null)]), /Owed to you|You're owed/);
  });
});

describe("RR-s1.3: tabs switch the pane", () => {
  test("Needs you (N), Set up, Go to; ?tab= opens one", () => {
    assert.deepEqual(dashboardTabs(NEEDS).map((t) => t.label), [`Needs you (${NEEDS.filter((t) => t.state === "needs_you").length})`, "Set up", "Go to"]);
    assert.equal(dashboardTabs([]).map((t) => t.label)[0], "Needs you");
    assert.equal(dashboardTabFrom("goto"), "goto");
    assert.equal(dashboardTabFrom("nonsense"), "needs");
    assert.equal(dashboardTabFrom(null), "needs");
  });

  test("Needs you opens first; the other panes are hidden, not gone", () => {
    const html = view();
    assert.match(html, /<section data-pane="needs" data-tour="stella-dashboard-needs"/);
    assert.match(html, /<div data-pane="setup" hidden=""( data-tour="stella-dashboard-setup")?>/); // 29 Nov 2026: the Tour lights the pane
    assert.match(html, /<section data-pane="goto" hidden="" data-tour="stella-dashboard-shortcuts"/);
    const setup = view("/app/services/stella_dashboard?tab=setup");
    assert.match(setup, /<div data-pane="setup"( data-tour="stella-dashboard-setup")?>/);
    assert.match(setup, /<section data-pane="needs" hidden=""/);
  });

  test("every pane stays in the page: the four tiles, the checklist, the Go to tiles and Workflows", () => {
    const html = view();
    for (const need of ["inbox", "bills", "owed", "close"]) assert.ok(html.includes(`data-need="${need}"`), `tile ${need}`);
    assert.ok(html.includes('data-tour="stella-finish-setup"'), "the Finish setting up checklist");
    assert.ok((html.match(/data-shortcut="/g) || []).length >= 5, "the Go to tiles");
    assert.ok(html.includes("data-stella-workflows-link"), "Workflows for your books");
    assert.ok(html.includes('data-tour="stella-dashboard-tabs-setup"'), "each tab has its own tour hook");
  });
});

describe("PBP-1: Customers totals are one number, one rule", () => {
  const LIST = { outstanding: 9000, overdue: 3000, with_overdue: 4 };
  const BIZ = { total: 135, outstanding: 15788.83, overdue: 8138.05, overdue_count: 12 };

  test("no filter: the business total, the same as Invoices and the Dashboard", () => {
    const c = contactsOwedCards(false, LIST, BIZ);
    assert.equal(c.from, "business");
    assert.equal(c.outstanding.value, 15788.83);
    assert.equal(c.outstanding.note, "across the whole business");
    assert.equal(c.overdue.value, 8138.05);
    assert.equal(c.overdue.note, "12 invoices late");
  });

  test("with a filter the cards are about the customers listed, and say so", () => {
    const c = contactsOwedCards(true, LIST, BIZ);
    assert.equal(c.from, "listed");
    assert.equal(c.outstanding.value, 9000);
    assert.equal(c.outstanding.note, "Owed by the customers listed");
    assert.equal(c.overdue.note, "Late, for the 4 customers listed");
  });

  test("the business read did not answer: the list's own numbers, as before", () => {
    const c = contactsOwedCards(false, LIST, null);
    assert.equal(c.from, "listed");
    assert.equal(c.outstanding.note, "across all customers");
    assert.equal(c.overdue.note, "4 customers");
  });

  test("the page reads the same summary Invoices reads", () => {
    const p = read("pages/oliver/OliverContactsPage.tsx");
    assert.match(p, /get<InvoiceTotalsInput>\("\/invoices\/summary"\)/);
    assert.match(p, /const owed = contactsOwedCards\(!!queryString, summary, businessTotals\);/);
    for (const card of ["Active paying", "Outstanding", "Overdue"]) assert.ok(p.includes(`<div className="stat-lbl">${card}</div>`), `the ${card} card stays`);
  });
});
