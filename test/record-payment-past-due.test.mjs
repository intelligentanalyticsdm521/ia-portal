// D-RECORD-PAYMENT-SKIPS-PAST-DUE (readiness audit, Summit Lawn & Landscape on
// review/1117, 22 Nov 2026; production reads the same status=sent list):
// Payments > + Record payment listed 19 invoices while 31 were owed; the 12 the
// late-invoice job had moved to past_due (and any partially_paid one) could not
// be picked, so a late customer's check could not be recorded from Payments.
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadOpenInvoices, OWED_STATUSES } from "../src/lib/oliver/openInvoices.ts";

test("a past-due and a part-paid invoice can be picked, each once", async () => {
  const byStatus = {
    sent: [{ id: "s1", invoiceNumber: "INV-1", amount: 100, balanceDue: 100, status: "sent" }],
    past_due: [{ id: "p1", invoiceNumber: "DEMO-INV-1081", amount: 890.24, balanceDue: 890.24, status: "past_due" }],
    partially_paid: [{ id: "h1", invoiceNumber: "INV-2", amount: 300, balanceDue: 120, status: "partially_paid" },
                     { id: "s1", invoiceNumber: "INV-1", amount: 100, balanceDue: 100, status: "sent" }],
  };
  const got = await loadOpenInvoices(async (path) => {
    const st = new URL(path, "http://x").searchParams.get("status");
    return byStatus[st] || [];
  });
  assert.deepEqual(got.map((o) => o.id).sort(), ["h1", "p1", "s1"]);
});

test("the owed statuses are the ones OLIVER counts as money owed", () => {
  assert.deepEqual([...OWED_STATUSES].sort(), ["partially_paid", "past_due", "sent"]);
});

// D-INVOICE-PAST-DUE-NO-ACTIONS (same audit): a past-due or part-paid invoice's
// window had no Mark as paid / Mark uncollectible / Void at all, and the bulk
// bar could not select it; bulk Mark paid sent the total, not what is still owed.
import { readFileSync as readSrc } from "node:fs";
import { isOwedStatus } from "../src/lib/oliver/openInvoices.ts";
test("past due and part paid are owed like sent", () => {
  assert.equal(isOwedStatus("past_due"), true);
  assert.equal(isOwedStatus("partially_paid"), true);
  assert.equal(isOwedStatus("paid"), false);
  const s = readSrc(new URL("../src/pages/oliver/OliverInvoicesPage.tsx", import.meta.url), "utf8");
  // 28 Nov 2026: the window's footer is the standard one (RecordWindowFooter); the same rules, as actions.
  assert.match(s, /isOwedStatus\(inv\.status\) && \{ key: "mark-paid"/, "the invoice window's actions are for every owed status");
  assert.match(s, /isOwedStatus\(inv\.status\) && \{ key: "uncollectible"/);
  assert.match(s, /\(inv\.status === "draft" \|\| \(isOwedStatus\(inv\.status\) && !\(Number\(inv\.amount_paid\) > 0\)\)\) && \{ key: "void"/, "Void only while nothing is paid");
  assert.match(s, /isRowSelectable=\{\(r\) => r\.status === "draft" \|\| isOwedStatus\(r\.status\)\}/);
  assert.match(s, /mark-paid`, \{\s+amount: Number\(r\.balanceDue \?\? r\.amount\), method,/);
});
