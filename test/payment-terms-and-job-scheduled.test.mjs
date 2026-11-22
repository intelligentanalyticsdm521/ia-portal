// Brandon, 22 Nov 2026 (readiness audit decisions):
//   "invoices should always have a due date, it should be part of onboarding
//    where mine are set like 15 days, or 30 days or something."
//   "Schedule job should probably move them but that's the customer lifecycle
//    they can choose from"
// D-INVOICE-NO-DUE-DATE-NEVER-LATE and D-JOB-SCHEDULED-STAYS-INQUIRY, the screens.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PAYMENT_TERMS, DEFAULT_TERMS_DAYS, termsLabel, termsMeaning, fmtDueDay } from "../src/lib/oliver/paymentTerms.ts";

const src = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("five payment terms, Net 30 when nothing is chosen, words an owner reads", () => {
  assert.deepEqual(PAYMENT_TERMS.map((t) => t.label), ["Due on receipt", "Net 15", "Net 30", "Net 45", "Net 60"]);
  assert.equal(DEFAULT_TERMS_DAYS, 30);
  assert.equal(termsLabel(15), "Net 15");
  assert.equal(termsMeaning(0), "Due the day you send the invoice.");
  assert.equal(termsMeaning(30), "Due 30 days after the day you send the invoice.");
  assert.equal(fmtDueDay("2026-12-22T00:00:00.000Z"), "Dec 22, 2026", "the calendar day, never shifted by the zone");
});

test("Settings > Business Setup > Invoice template: Payment terms is the five choices, not free text", () => {
  const s = src("src/pages/oliver/OliverSettingsPage.tsx");
  assert.match(s, /data-payment-terms/);
  assert.match(s, /PAYMENT_TERMS\.map\(\(t\) => <option/);
  assert.ok(!/placeholder="Due upon receipt"/.test(s), "the old free-text box is back");
  assert.match(s, /paymentTermsDays: days, terms: termsLabel\(days\)/, "the printed line follows the choice");
});

test("onboarding asks it once (OLIVER · Payments, Net 30 pre-selected) and saves it where Settings reads it", () => {
  const s = src("src/components/consulting/OnboardingWizardModal.tsx");
  assert.match(s, /When are your invoices due\?/);
  assert.match(s, /payment_terms_days: 30,/);
  assert.match(s, /sectionId === "oliver_payments"[\s\S]{0,200}\/settings\/invoice-template", \{ paymentTermsDays:/);
  assert.equal((s.match(/<PaymentTermsQuestion /g) || []).length, 2, "asked on the owner's own setup and on a client's");
});

test("the invoice window shows the due date, and a draft the date it will get", () => {
  const s = src("src/pages/oliver/OliverInvoicesPage.tsx");
  assert.match(s, /data-invoice-due>/);
  assert.match(s, /data-invoice-due-when-sent/);
  assert.ok(!/"No payment terms set"/.test(s), "the bill-to box no longer says No payment terms set");
  assert.match(src("src/pages/oliver/InvoiceCreateForm.tsx"), /data-due-from-terms/);
});

test("Customer lifecycle: 4. When a job is scheduled, Customer recommended, never backwards", async () => {
  const s = src("src/pages/spark/SparkCustomerLifecyclePage.tsx");
  assert.match(s, /4\. When a job is scheduled/);
  assert.match(s, /job_scheduled_stage: oliverDraft\.job_scheduled_stage \?\? "active_customer"/);
  assert.match(s, /\{ id: "none", label: "Don't change their lifecycle status" \}/);
});

test("Schedule job says what moved", () => {
  const s = src("src/components/oliver/ScheduleJobModal.tsx");
  assert.match(s, /lifecycleMoveWords\(saved\?\.lifecycle_move \?\? null\)/);
  assert.match(s, /"The job is now Scheduled\."/);
  assert.match(src("src/components/oliver/customer/JobDetailPanel.tsx"), /\$\{lifecycleWords \? ` \$\{lifecycleWords\}` : ""\}/);
});

test("Gate B: the How Tos and the Tours teach both", () => {
  assert.match(src("src/help/howto/invoices-getting-paid.ts"), /Steps: set your payment terms \(when invoices are due\)/);
  assert.match(src("src/help/howto/spark-basics.ts"), /Under 4\. When a job is scheduled/);
  assert.match(src("src/help/howto/jobs-scheduling.ts"), /moves to Scheduled on the Job Board/);
  assert.match(src("src/journeys/content/oliverPages.ts"), /Payment terms: when your invoices are due/);
  assert.match(src("src/journeys/content/sparkPages.ts"), /targetSelector: "\[data-lifecycle-job-scheduled\]"/);
});
