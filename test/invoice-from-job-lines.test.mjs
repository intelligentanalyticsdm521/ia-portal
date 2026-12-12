// D-INVOICE-FROM-JOB-BLANK-LINES (money loop walk, Summit Lawn & Landscape, 20 Nov 2026).
//
// Job > + Create invoice opened New invoice with the job picked and one blank
// $0.00 line; the job's "Gutter cleaning, house and garage" $150 line had to be
// typed again. The form now starts from GET /jobs/:id/line-items.
//
// MUTATION CHECK: the form without the line-items effect -> "the form reads
// the job's lines" RED; jobLinesToInvoiceLines dropping unitPrice -> "the
// job's lines" RED.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { jobLinesToInvoiceLines, untouchedLines } from "../src/lib/oliver/jobInvoiceLines.ts";

test("the job's lines become the invoice's lines", () => {
  const got = jobLinesToInvoiceLines({ data: [
    { id: "1", description: "Gutter cleaning, house and garage", quantity: 1, unitPrice: 150, serviceOfferingId: null },
    { id: "2", description: "Downspout flush", quantity: 2, unitPrice: 20, serviceOfferingId: "abc", discountType: "percent", discountValue: 10 },
    { id: "3", description: "   ", quantity: 1, unitPrice: 0 },
  ] });
  assert.deepEqual(got, [
    { description: "Gutter cleaning, house and garage", quantity: 1, unit_price: 150, is_tax: false },
    { description: "Downspout flush", quantity: 2, unit_price: 20, is_tax: false, service_offering_id: "abc", discount: { mode: "percent", value: "10", couponId: "" } },
  ]);
  assert.deepEqual(jobLinesToInvoiceLines(null), []);
});

test("only while nothing is typed", () => {
  assert.equal(untouchedLines([{ description: "", unit_price: 0 }]), true);
  assert.equal(untouchedLines([{ description: "Mulch", unit_price: 0 }]), false);
  assert.equal(untouchedLines([{ description: "", unit_price: 12 }]), false);
  assert.equal(untouchedLines([{ description: "" }, { description: "" }]), false);
});

test("the form reads the job's lines", () => {
  const s = readFileSync(new URL("../src/pages/oliver/InvoiceCreateForm.tsx", import.meta.url), "utf8");
  assert.match(s, /get<[^>]*>\(`\/jobs\/\$\{selectedJobId\}\/line-items`\)/);
  assert.match(s, /setItems\(\(prev\) => \(untouchedLines\(prev\) \? lines : prev\)\)/);
});
