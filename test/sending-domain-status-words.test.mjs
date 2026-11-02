// Brandon 2 Nov 2026, after his cold domain purchase showed "Waiting for the
// payment to go through": a bought domain says it is bought, what is being set
// up and how long it can take, never that a payment is waiting.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const SRC = readFileSync(new URL("../src/lib/sendingDomain.ts", import.meta.url), "utf8");

test("no status mentions a payment", () => {
  assert.doesNotMatch(SRC, /Waiting for the payment|payment to go through/i);
});

test("a just-bought domain says bought, what is being set up and up to 48 hours", () => {
  assert.match(SRC, /case "payment_pending": return "Bought\. We are setting up your domain and mailboxes\. This usually takes a few minutes and can take up to 48 hours; nothing to do on your side";/);
  assert.match(SRC, /case "purchased": return "Bought\. Setting up your email records\. This can take up to 48 hours/);
});
