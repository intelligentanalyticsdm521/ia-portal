// D-RECORD-PAYMENT-NO-OPEN-INVOICES (money loop walk, Summit Lawn & Landscape, 20 Nov 2026; also production).
//
// Payments > + Record payment always said "No invoices with an outstanding
// balance": it read GET /invoices rows as invoice_id / balance_due, the list
// answers id / balanceDue (oliver lib/invoiceList.js). Now lib/oliver/openInvoices.ts
// reads the list's shape and every page.
//
// MUTATION CHECK: openInvoiceOption reading only r.balance_due -> "the list's
// own shape" RED; the drawer back to its own .filter on balance_due -> "the
// drawer" RED.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { openInvoiceOptions, loadOpenInvoices } from "../src/lib/oliver/openInvoices.ts";

test("the list's own shape (id, invoiceNumber, amount, balanceDue, customerName)", () => {
  const got = openInvoiceOptions([
    { id: "a", invoiceNumber: "INV-00133", amount: 580, balanceDue: 580, customerName: "Dana Whitfield", status: "sent" },
    { id: "b", invoiceNumber: "INV-00099", amount: 200, balanceDue: 0, customerName: "Paid Up", status: "sent" },
    { id: "c", invoiceNumber: "INV-00100", amount: 300, balanceDue: 120.5, customerName: " Part Paid ", status: "sent" },
  ]);
  assert.deepEqual(got.map((o) => [o.id, o.invoice_number, o.balance_due, o.customer_name]), [
    ["a", "INV-00133", 580, "Dana Whitfield"],
    ["c", "INV-00100", 120.5, "Part Paid"],
  ]);
});

test("the old shape still reads", () => {
  const got = openInvoiceOptions([{ invoice_id: "x", invoice_number: "INV-1", total: 50, balance_due: 50, customer_name: "Old" }]);
  assert.equal(got.length, 1);
  assert.equal(got[0].id, "x");
});

test("every page of sent invoices", async () => {
  const rows = Array.from({ length: 150 }, (_, i) => ({ id: `i${i}`, invoiceNumber: `INV-${i}`, amount: 10, balanceDue: 10 }));
  const asked = [];
  const got = await loadOpenInvoices(async (path) => {
    asked.push(path);
    const page = Number(new URL(path, "http://x").searchParams.get("page"));
    return rows.slice((page - 1) * 100, page * 100);
  });
  // 22 Nov 2026: each owed status is read (sent, past_due, partially_paid); the
  // fake answers the same rows for each, and each invoice is listed once.
  assert.equal(got.length, 150);
  assert.equal(asked.filter((p) => p.startsWith("/invoices?status=sent&")).length, 2);
});

// 28 Nov 2026: the Record payment drawer became the standard record window, shared with Invoices >
// Mark as paid (components/oliver/RecordPaymentWindow.tsx). The rule moved with it.
test("the drawer uses it", () => {
  const s = readFileSync(new URL("../src/components/oliver/RecordPaymentWindow.tsx", import.meta.url), "utf8");
  assert.match(readFileSync(new URL("../src/pages/oliver/OliverPaymentsPage.tsx", import.meta.url), "utf8"), /<RecordPaymentWindow/, "Payments opens the shared window");
  assert.ok(s.includes("loadOpenInvoices("), "Record payment does not read open invoices through loadOpenInvoices");
  assert.ok(!s.includes('"/invoices?status=sent")'), "Record payment still reads one page in the old shape");
});

test("Date received is the owner's own day, not the UTC day (D-RECORD-PAYMENT-DATE-UTC)", async () => {
  const { todayForDateBox } = await import("../src/lib/oliver/openInvoices.ts");
  const d = new Date(2026, 10, 19, 18, 55); // 19 Nov, 6:55 PM local
  assert.equal(todayForDateBox(d), "2026-11-19");
  const s = readFileSync(new URL("../src/components/oliver/RecordPaymentWindow.tsx", import.meta.url), "utf8");
  assert.ok(s.includes("useState<string>(todayForDateBox())"), "the window's date box does not start on the owner's day");
});
