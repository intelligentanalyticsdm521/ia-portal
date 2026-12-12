// Who to chase by customer + the OLIVER customer window's money (Brandon's 7 Dec 2026 money-loop walk):
// "show the total owed and customer instead of the individual invoice then open the owed to show the
// customer modal which should also contain the outstanding invoices, invoices, paid, etc. and a filter option."
// Run: node --import ./scripts/test-ts-loader.mjs --test --test-force-exit test/who-to-chase-1207.test.mjs
// MUTATION CHECKS (run by hand, each went red):
//   - defaultChaseOrder sorts by label                      -> "most owed first" red
//   - invoicesCell always says "N invoices"                  -> "one invoice is named" red
//   - askReminder calls sendReminders directly               -> "a reminder is asked first" red
//   - Who to chase opens the window without initialInvoiceFilter -> "opens on Outstanding" red
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(path.join(ROOT, f), "utf8").replace(/\r\n/g, "\n");

const cust = (over) => ({
  key: "c:x", label: "X", company: null, people: [], account_id: null, lumen_contact_id: 1, contact_ids: ["x"],
  owed: 0, overdue: 0, invoice_count: 1, late_count: 0, oldest_days_late: 0, invoice_number: "INV-1", invoice_id: "i1", invoices: [], ...over,
});
// Summit Lawn DEV, 7 Dec 2026 (GET /invoices/owed, read on the review host).
const northgate = cust({ key: "c:q", label: "Northgate Property Group (Quinn Ortega)", company: "Northgate Property Group", people: ["Quinn Ortega"],
  owed: 2691.05, overdue: 1304.33, invoice_count: 5, late_count: 2, oldest_days_late: 190, invoice_number: null, invoice_id: null,
  invoices: [{ invoice_id: "a", invoice_number: "DEMO-INV-1088", balance_due: 749, days_late: 190, is_late: true }] });
const meadow = cust({ key: "c:m", label: "Meadowlark Dental (Avery Rasmussen)", owed: 1892.79, overdue: 1712.79, invoice_count: 3, late_count: 2, oldest_days_late: 92, invoice_number: null });
const prewalk = cust({ key: "c:p", label: "Prewalk Books", owed: 107, overdue: 107, late_count: 1, oldest_days_late: 206, invoice_number: "PW2-OPEN-S" });
const lakeside = cust({ key: "c:l", label: "Lakeside Dental (Emerson Gallagher)", owed: 804.64, invoice_number: "DEMO-INV-1078" });
const nobody = cust({ key: "c:z", label: "No customer on file", lumen_contact_id: null, owed: 468.9, overdue: 468.9, late_count: 1, oldest_days_late: 41, invoice_number: "SBP-INV-1044", invoice_id: "z1" });

test("most owed first, one row per customer", async () => {
  const { defaultChaseOrder } = await import("../src/lib/oliver/whoToChase.ts");
  assert.deepEqual(defaultChaseOrder([prewalk, lakeside, northgate, meadow]).map((c) => c.label),
    ["Northgate Property Group (Quinn Ortega)", "Meadowlark Dental (Avery Rasmussen)", "Lakeside Dental (Emerson Gallagher)", "Prewalk Books"]);
});

test("one invoice is named; several say how many", async () => {
  const { invoicesCell, oldestLateCell, chaseFlag } = await import("../src/lib/oliver/whoToChase.ts");
  assert.equal(invoicesCell(prewalk), "PW2-OPEN-S");
  assert.equal(invoicesCell(northgate), "5 invoices");
  assert.equal(oldestLateCell(northgate), "190 days");
  assert.equal(oldestLateCell(lakeside), "Not late yet");
  assert.equal(chaseFlag(northgate), "190 days late");
  assert.equal(chaseFlag(nobody), null);
});

test("How late filter and search (name, company, invoice #)", async () => {
  const { passesChaseFilter, matchesChaseSearch } = await import("../src/lib/oliver/whoToChase.ts");
  const all = [northgate, meadow, prewalk, lakeside, nobody];
  assert.equal(all.filter((c) => passesChaseFilter(c, "late")).length, 4);
  assert.equal(all.filter((c) => passesChaseFilter(c, "over30")).length, 4);
  assert.equal(all.filter((c) => passesChaseFilter(c, "over90")).length, 3);
  assert.ok(matchesChaseSearch(northgate, "northgate"));
  assert.ok(matchesChaseSearch(northgate, "quinn"));
  assert.ok(matchesChaseSearch(northgate, "DEMO-INV-1088"));
  assert.ok(!matchesChaseSearch(lakeside, "northgate"));
});

test("a row opens the customer window; nobody on file opens the invoice", async () => {
  const { chaseRowTarget } = await import("../src/lib/oliver/whoToChase.ts");
  assert.deepEqual(chaseRowTarget(northgate), { customerId: "x" });
  assert.deepEqual(chaseRowTarget(cust({ key: "a:2023", account_id: 2023 })), { customerKind: "company", customerLumenId: "2023" });
  assert.deepEqual(chaseRowTarget(nobody), { invoiceId: "z1" });
});

test("Who to chase opens the customer window on Invoices, one list of every invoice with its status (Codex 9 Dec: not a filter switch)", () => {
  const page = read("src/pages/oliver/OliverInvoicesPage.tsx");
  assert.match(page, /const showChase = view === "chase";/);
  assert.match(page, /<WhoToChasePanel/);
  assert.match(page, /initialSection="invoices"\s+initialInvoiceFilter="all"/);
  assert.match(page, /lead=\{\s*<button type="button" data-tour="oliver-who-to-chase" onClick=\{openChase\}/);
  const panel = read("src/pages/oliver/WhoToChasePanel.tsx");
  assert.match(panel, /useState<SortState>\(\{ key: "owed", direction: "desc" \}\)/);
  assert.match(panel, /api\.get<OwedPayload \| \{ data: OwedPayload \}>\("\/invoices\/owed"\)/);
});

test("the customer window: Outstanding / Late / All / Paid / Drafts and a search", async () => {
  const { invoiceFilterSummary, passesInvoiceFilter, matchesInvoiceSearch, customerWindowTitle } = await import("../src/lib/oliver/customerInvoiceFilter.ts");
  // Quinn Ortega on DEV: 11 invoices, 5 owed $2,691.05, 2 late $1,304.33, 6 paid.
  const row = (n, status, bal, owed, late) => ({ invoice_id: n, invoice_number: n, status, total: bal || 100, amount_paid: 0, balance_due: bal, is_owed: owed, is_late: late, created_at: "2026-01-01" });
  const rows = [
    row("DEMO-INV-1088", "past_due", 749, 1, 1), row("DEMO-INV-1093", "past_due", 555.33, 1, 1),
    row("DEMO-INV-1057", "past_due", 404.46, 1, 0), row("DEMO-INV-1055", "sent", 425.86, 1, 0), row("DEMO-INV-1033", "sent", 556.4, 1, 0),
    ...["a", "b", "c", "d", "e", "f"].map((x) => row(x, "paid", 0, 0, 0)),
  ];
  const s = invoiceFilterSummary(rows);
  assert.equal(s.owed, 2691.05);
  assert.equal(s.late, 1304.33);
  assert.deepEqual(s.counts, { outstanding: 5, late: 2, all: 11, paid: 6, draft: 0 });
  assert.equal(rows.filter((r) => passesInvoiceFilter(r, "outstanding") && matchesInvoiceSearch(r, "1088")).length, 1);
  assert.equal(customerWindowTitle("Quinn Ortega", "Northgate Property Group"), "Northgate Property Group (Quinn Ortega)");
  assert.equal(customerWindowTitle("Prewalk Books", null), "Prewalk Books");
});

test("a reminder is asked first, through the Reminders page's own send, and only for late invoices", () => {
  const cm = read("src/components/oliver/customer/CustomerModal.tsx");
  assert.match(cm, /const askReminder = \(\) => setAsk\(\{/);
  assert.match(cm, /onConfirm: \(\) => \{ void sendReminders\(\); \}/);
  // Codex 7 Dec 2026 (chase-in-one-place): the button says what it covers ("Remind about 2 late invoices").
  assert.match(cm, /lateRows\.length > 0 && \{ key: "remind", label: `Remind about \$\{lateRows\.length\} late invoice\$\{lateRows\.length === 1 \? "" : "s"\}`, tone: "accent", onClick: askReminder/);
  assert.match(cm, /await api\.post\(`\/reminders\/send\/\$\{i\.invoice_id\}`\)/);
  assert.match(cm, /<ConfirmDialog ask=\{ask\} product="oliver"/);
  assert.match(cm, /footer=\{footer\}/);
});
