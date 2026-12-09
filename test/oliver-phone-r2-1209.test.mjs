// OLIVER on a phone (390x844), Codex round 2, 9 Dec 2026 (review/1117). Brandon's rule: every Codex measure 4-5.
// Run: node --import ./scripts/test-ts-loader.mjs --test --test-force-exit test/oliver-phone-r2-1209.test.mjs
// MUTATION CHECKS (each reverted fix went red):
//   1 menu walk         - sectionLandingRoute returns a route in the menu            -> "every group opens its list" red
//   2 dialogs on top    - modalZ returns z as given (60)                              -> "a nested window is never under its parent" red
//   3 Home line         - owedVsLateLine returns ""                                   -> "Home says why" red
//   4 cents             - Billing Overview Outstanding back to fmtMoney(x)            -> "totals show cents" red
//   5 one list          - Who to chase opens on "outstanding"                         -> "one list" red; orderOwedFirst removed -> red
//   6 quote address     - the default site name printed again                         -> "quote address" red
//   7 phone layout      - order classes / sticky total / groups removed               -> the three layout tests red
//   8 schedule a job    - sticky footer / next open days removed                      -> "New job" tests red
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(path.join(ROOT, f), "utf8").replace(/\r\n/g, "\n");

// 1. The phone menu: every group row expands to its pages (Codex add-homeowner-then-quote).
test("every group in every product's phone menu opens its list and never navigates away", async () => {
  const { SUB_NAV_CONFIGS, sectionLandingRoute } = await import("../src/components/SubNav.tsx");
  let groups = 0;
  for (const [product, cfg] of Object.entries(SUB_NAV_CONFIGS)) {
    if (!cfg) continue;
    for (const g of cfg.groups) {
      if (!g.collapsible) continue;
      groups++;
      assert.equal(sectionLandingRoute(g, true), undefined, `${product} > ${g.label}: in the phone menu the header only opens its list`);
      assert.ok(g.items.length > 0, `${product} > ${g.label} has pages to show`);
    }
  }
  assert.ok(groups > 10);
  const oliver = SUB_NAV_CONFIGS.oliver;
  const customers = oliver.groups.find((g) => g.label === "Customers");
  assert.ok(customers && customers.items.some((i) => /contacts/.test(i.route)));
  const nav = read("src/components/SubNav.tsx");
  assert.match(nav, /const landingRoute = sectionLandingRoute\(group, inMenu\);\s+if \(sid\) toggleSection\(sid, landingRoute\);\s+else toggleGroup\(gi, landingRoute\);/);
  const shell = read("src/components/AppShell.tsx");
  assert.match(shell, /closest\?\.\("a\[href\]"\)/, "only a page LINK closes the sheet, never a group button");
});

// 2. Windows opened from inside a window sit above it (Codex void-by-mistake).
test("a nested window is never under its parent: modalZ lifts every ordinary window to at least 9100", async () => {
  const { modalZ, MODAL_OVER_ASK_IDA_Z } = await import("../src/components/IadmModal.tsx");
  assert.equal(modalZ(60, false), MODAL_OVER_ASK_IDA_Z, "the invoice Void question asks for 60");
  assert.equal(modalZ(undefined, false), MODAL_OVER_ASK_IDA_Z);
  assert.equal(modalZ(1400, false), 9100);
  assert.equal(modalZ(70, true), 70, "a full-bleed builder keeps its z");
  assert.match(read("src/components/IadmModal.tsx"), /zIndex: modalZ\(z, dims\.fullBleed\)/);
  // The invoice window's own questions and Record payment form are the ones that were hidden.
  const inv = read("src/pages/oliver/OliverInvoicesPage.tsx");
  assert.match(inv, /<ConfirmDialog ask=\{ask\} product="oliver" onClose=\{\(\) => setAsk\(null\)\} z=\{60\} \/>/);
  assert.match(read("src/components/oliver/RecordPaymentWindow.tsx"), /z=\{60\}/);
});

// 3. Home totals.
test("Home says why 15 overdue ($8,750.28) and Customers owe you ($13,151.19) differ", async () => {
  const { owedVsLateLine } = await import("../src/pages/command/CommandDashboard.tsx");
  assert.equal(owedVsLateLine(13151.19, 8750.28), "$13,151.19 owed in all; $8,750.28 of it is past due.");
  const src = read("src/pages/command/CommandDashboard.tsx");
  assert.match(src, /data-owed-vs-late/);
  assert.match(src, /\(\{money2\(oliverToday\.overdue_amount\)\}\)/, "the focus line shows cents");
  assert.match(src, /hint=\{oliverToday\?\.overdue_invoices \? `\$\{money2\(oliverToday\.overdue_amount\)\} past due`/);
});

// 4. Cents wherever a money total is compared.
test("money totals that are compared show cents", () => {
  const bo = read("src/pages/oliver/OliverBillingOverviewPage.tsx");
  assert.match(bo, /<div className="stat-val">\{fmtMoney\(billing\?\.outstanding, 2\)\}<\/div>/);
  assert.match(bo, /\{fmtMoney\(billing\?\.outstanding, 2\)\} outstanding/);
  assert.match(bo, /fmtMoney\(b\.amount, 2\)/);
  const dash = read("src/pages/oliver/OliverDashboardPage.tsx");
  assert.match(dash, /\{money2\(billing\?\.outstanding\)\}/);
  const con = read("src/pages/oliver/OliverContactsPage.tsx");
  assert.match(con, /\{fmtMoney\(totalOutstanding\)\}/);
  assert.doesNotMatch(con, /fmtMoneyShort\(totalOutstanding\)/);
});

// 5. Chase in one place.
test("the customer window opens on one list: owed first with status, paid beside it, no-due-date explained", async () => {
  const f = await import("../src/lib/oliver/customerInvoiceFilter.ts");
  const row = (o) => ({ invoice_id: o.n, invoice_number: o.n, status: "sent", total: 100, amount_paid: 0, balance_due: 100, due_date: "2026-01-01", is_owed: 1, is_late: 0, days_late: 0, created_at: "2026-02-01", ...o });
  const rows = [
    row({ n: "PAID-1", status: "paid", balance_due: 0, amount_paid: 100, is_owed: 0, created_at: "2026-03-01" }),
    row({ n: "NODUE", due_date: null }),
    row({ n: "LATE-10", is_late: 1, days_late: 10 }),
    row({ n: "LATE-90", is_late: 1, days_late: 90 }),
    row({ n: "DRAFT", status: "draft", is_owed: 0, balance_due: 0 }),
  ];
  assert.deepEqual(f.orderOwedFirst(rows).map((r) => r.n), ["LATE-90", "LATE-10", "NODUE", "DRAFT", "PAID-1"]);
  assert.equal(f.owedWithoutDueDate(rows), 1);
  const money = (n) => `$${n.toFixed(2)}`;
  const line = f.customerOwedLine(rows, 5, "all", money);
  assert.match(line, /^Owes \$300\.00 on 3 unpaid invoices; \$200\.00 of it late \(2\)\. 1 invoice paid\./);
  assert.match(line, /1 unpaid invoice has no due date set, so it counts as owed but never as late\./);
  assert.match(f.customerOwedLine(rows, 1, "paid", money), /Showing 1 of 5\.$/);
  const page = read("src/pages/oliver/OliverInvoicesPage.tsx");
  assert.match(page, /initialSection="invoices"\s+initialInvoiceFilter="all"/);
  const modal = read("src/components/oliver/customer/CustomerModal.tsx");
  assert.match(modal, /"No due date set"/);
  assert.match(modal, /orderOwedFirst\(invoiceRows\.filter/);
});

// 6. Quote service address.
test("a quote's service address says when no street is saved and drops the default site name", async () => {
  const { quoteServiceAddresses } = await import("../src/pages/oliver/OliverQuotesPage.tsx");
  const loc = { location_id: "1", name: "Service", address_line_1: null, address_line_2: null, city: "Des Moines", state: "IA", postal_code: "50310" };
  assert.deepEqual(quoteServiceAddresses({ locations: [loc] }), ["Des Moines, IA 50310 (no street address saved)"]);
  assert.deepEqual(quoteServiceAddresses({ locations: [{ ...loc, address_line_1: "12 Oak St" }] }), ["12 Oak St, Des Moines, IA 50310"]);
  assert.deepEqual(quoteServiceAddresses({ locations: [{ ...loc, name: "Back lot", address_line_1: "12 Oak St" }] }), ["Back lot: 12 Oak St, Des Moines, IA 50310"]);
  assert.match(read("src/pages/oliver/OliverQuotesPage.tsx"), /\{ key: "sent", label: "Sent" \}/, "the Sent filter is there");
});

// 7. Phone layout.
test("Home: the four OLIVER measures come right under the greeting on a phone only", () => {
  const home = read("src/pages/OverviewPage.tsx");
  assert.match(home, /className="insights-shell flex flex-col gap-4 px-2 md:block md:space-y-4 lg:px-0"/);
  assert.match(home, /iadm-card order-\[-2\] md:order-none/);
  assert.match(home, /<div className="contents md:block">/);
  const cd = read("src/pages/command/CommandDashboard.tsx");
  assert.match(cd, /className="contents md:flex md:flex-col md:gap-4"/);
  assert.match(cd, /data-home-oliver-cards className="order-\[-1\] grid[^"]*md:order-none/);
  for (const l of ["Overdue invoices", "Open service requests", "Draft invoices", "Customers owe you"]) assert.match(cd, new RegExp(`<Card phoneFirst label="${l}"`), l);
  assert.match(cd, /phoneFirst \? " order-\[-1\] md:order-none"/);
});

test("Who to chase: the owed total is pinned while the list scrolls", () => {
  const p = read("src/pages/oliver/WhoToChasePanel.tsx");
  assert.match(p, /className="sticky top-0 z-10[^"]*bg-\[#F2F6F9\][^"]*" data-chase-shown/);
});

test("Schedule and Reschedule: open times come in Morning / Afternoon groups", async () => {
  const { groupTimesByPartOfDay } = await import("../src/lib/oliver/slotPicker.ts");
  const at = (h) => ({ startUtc: new Date(2026, 11, 15, h, 0).toISOString() });
  const g = groupTimesByPartOfDay([at(8), at(11), at(12), at(16), at(17)]);
  assert.deepEqual(g.map((x) => [x.key, x.times.length]), [["morning", 2], ["afternoon", 2], ["evening", 1]]);
  assert.deepEqual(groupTimesByPartOfDay([at(9)]).map((x) => x.key), ["morning"]);
  assert.match(read("src/components/oliver/scheduling/SlotPicker.tsx"), /groups=\{groupTimesByPartOfDay\(allDaySlots\)/);
});

// 8. New job (Codex money-loop-r2, schedule-a-job).
test("New job: Create job stays in view, says what an unscheduled job is, and a full day offers the next open days", () => {
  const cp = read("src/components/oliver/customer/CreatePanels.tsx");
  assert.match(cp, /data-new-job-footer style=\{\{ position: "sticky", bottom: 0/);
  assert.match(cp, /data-new-job-unscheduled-note/);
  assert.match(cp, /so Create job saves it without a day\. You can schedule it next, from the job\./);
  const sp = read("src/components/oliver/scheduling/SlotPicker.tsx");
  assert.match(sp, /data-slot-picker-next-open/);
  assert.match(sp, /Next open days:/);
  assert.match(sp, /A typed time is checked against your bookings and working hours\./);
});
