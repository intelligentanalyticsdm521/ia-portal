// test/argus-do-invoice-link.test.mjs - ARGUS's "Open it" on an invoice lands
// on the invoice: /app/services/oliver_invoices?invoice=<id> opens its drawer
// (the oliver:open-invoice path) and takes ?invoice= out of the address
// (scope SCOPE_ARGUS_DOES_IT_2026-11-06; the OLIVER door links there).
// Mutation-checked: scripts/dev/argus-do-mutation-check.mjs (I1, I2).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { invoiceToOpen, INVOICE_PARAM } from "../src/lib/invoiceDeepLink.ts";

const page = readFileSync(new URL("../src/pages/oliver/OliverInvoicesPage.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("?invoice=<id> names the invoice to open, and the address keeps everything else", () => {
  const r = invoiceToOpen(new URLSearchParams("invoice=8f2c1d4e-1111-2222-3333-444455556666&loc=north"));
  assert.equal(r.invoiceId, "8f2c1d4e-1111-2222-3333-444455556666");
  assert.equal(r.next.toString(), "loc=north");
  assert.equal(INVOICE_PARAM, "invoice");
});

test("no invoice, an empty one or a strange one opens nothing", () => {
  for (const q of ["", "invoice=", "invoice=%20", "view=ready", "invoice=<script>", `invoice=${"a".repeat(65)}`]) assert.equal(invoiceToOpen(new URLSearchParams(q)), null, q);
});

test("the Invoices page opens it in the drawer the duplicate path uses, and drops the parameter", () => {
  assert.match(page, /const open = invoiceToOpen\(searchParams\);\s*if \(!open\) return;\s*setDetailId\(open\.invoiceId\);\s*setSearchParams\(open\.next, \{ replace: true \}\);/);
  assert.match(page, /if \(id\) \{ reload\(\); setDetailId\(id\); \}/, "the oliver:open-invoice path opens the same drawer");
  assert.match(page, /\{detailId && \(/);
});
