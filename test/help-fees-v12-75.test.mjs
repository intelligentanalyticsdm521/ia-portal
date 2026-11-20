// Pricing v12.75 (Brandon, 18 Nov 2026): the payment rates are marketed ALL-IN, no caps, and
// Business $279.99. Gate B (tutorials for everything touched): the How To "Payment fees: what
// each card payment costs" (src/help/howto/invoices-getting-paid.ts) states the all-in rates as
// oliver-api lib/iaFee.js allInFee builds them; IDA Basic answers fee questions from it
// (test/fixtures/ida-basic-questions.json, test/ida-basic-checker.test.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TOPIC } from "../src/help/howto/invoices-getting-paid.ts";
import { basicRoute } from "../src/lib/idaBasic/route.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(ROOT, p), "utf8");
const INDEX = JSON.parse(read("src/help/helpIndex.json"));
const SECTION = "Payment fees: what each card payment costs";

test("the How To states each plan's all-in rate, Stripe's inside, and no cap", () => {
  const s = TOPIC.sections.find((x) => x.heading === SECTION);
  assert.ok(s, "the section exists");
  const words = s.steps.join(" ");
  for (const rate of ["Free 3.25% + 45¢", "Standard 2.99% + 40¢", "Pro 2.9% + 40¢", "Business 2.9% + 30¢"]) {
    assert.ok(words.includes(rate), rate);
  }
  assert.match(words, /There is no cap/);
  assert.match(words, /See the full breakdown/);
  assert.doesNotMatch(words, /0\.75%|max \$4|max \$3|\$0\.05|\b5¢/, "no old rate or cap");
  assert.doesNotMatch(words, /—|\btenant|\bcredits\b/i, "plain words");
  // The Fees page answer in the help index, generated from the service catalog.
  const fees = INDEX.entries.find((r) => r.id === "oliver_fees");
  assert.match(fees.answer, /^What each card payment costs in all, plan by plan/);
  assert.doesNotMatch(fees.answer, /splits|our fee/i, "one total (20 Nov 2026)");
  assert.doesNotMatch(fees.answer, /cap/i);
});

test("IDA Basic answers a fee question with that section", () => {
  const deps = { index: INDEX, features: null, flowNames: [], business: "Cold Start Test Co" };
  for (const q of ["what are your payment fees", "what is the fee on the business plan", "how much does stripe charge me"]) {
    const r = basicRoute(q, [], deps);
    assert.equal(r.kind, "answer", q);
    assert.equal(r.result.kind, "answer", q);
    assert.equal(r.result.doc.id, "invoices-getting-paid#payment-fees-what-each-card-payment-costs", q);
    assert.match(r.message.text, /3\.25% \+ 45¢/, `${q}: the answer states the all-in rate`);
  }
});

test("words that named the old claims are gone: card payments only, Business $279.99 on the Plan & Pricing fallback", () => {
  for (const f of ["src/help/howto/oliver-basics.ts", "src/pages/oliver/OliverUsagePage.tsx"]) {
    assert.doesNotMatch(read(f), /card and bank payment/, `${f}: the code takes card payments only`);
  }
  const usage = read("src/pages/oliver/OliverUsagePage.tsx");
  const biz = usage.slice(usage.indexOf('key: "business"'));
  assert.match(biz, /monthly: 279\.99,/);
});

// D-PRICING-LINK-SAYS-CAPS (walk 17 Nov 2026): no screen promises caps that v12.75 removed.
test("Plan & Pricing's link to the fee breakdown never mentions caps", () => {
  const page = read("src/pages/oliver/OliverUsagePage.tsx");
  assert.match(page, /See the card fee for each plan →/); // 20 Nov 2026: one total, no "(Stripe + platform)"
  assert.doesNotMatch(page, /including caps/i);
});
