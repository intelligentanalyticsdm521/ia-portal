// 29 Nov 2026: three Ask IDA misses found by the page-by-page docs merge spot-clicks (fix/ask-ida-misses-1129).
//   1. "where can I see what cities my website visitors are in" answered Overview / Traffic, not Website Analytics > Audience (By city).
//   2. "where are the cross product reports in automations" named the hidden menu row "Cross-Platform Intelligence"; the screen's tab says Intelligence.
//   3. "how do i import a bank statement to reconcile" gave the Inbox import, not the reconciliation's import (Month end > Reconcile).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { routeBubble } from "../src/lib/askArgusBubble.ts";

const INDEX = JSON.parse(readFileSync(new URL("../src/help/helpIndex.json", import.meta.url), "utf8"));
const deps = { matchIntent: () => ({ intent: null, score: 0 }), searchSteps: () => [], help: { index: INDEX, features: null, flowNames: [] }, business: "Summit Lawn" };
const ask = (q) => routeBubble(q, "/app/services/arion_dashboard", deps).message;

test("visitor cities: Website Analytics > Audience, not a choice of Overview or Traffic", () => {
  for (const q of ["where can I see what cities my website visitors are in", "where are my website visitors from", "which cities visit my website", "where do i see visitors by city"]) {
    const m = ask(q);
    assert.match(m.text, /Audience/, q);
    assert.doesNotMatch(m.text, /Two pages fit/, q);
  }
});

test("cross product reports: the answer uses the label on the screen, Intelligence", () => {
  for (const q of ["where are the cross product reports in automations", "where do i find cross product reports", "where are the cross platform reports in automations"]) {
    const m = ask(q);
    assert.doesNotMatch(m.text + JSON.stringify(m.pages || []), /Cross-Platform Intelligence/, q);
    assert.match(m.text, /Intelligence/, q);
  }
  const e = INDEX.entries.find((x) => x.id === "argus_cross_platform");
  assert.equal(e.name, "Intelligence");
  assert.deepEqual(e.path.slice(-1), ["the Intelligence tab"]);
  // The hidden label stays findable as a synonym, never shown.
  assert.ok(e.synonyms.some((s) => /cross-platform intelligence/i.test(s)));
});

test("importing a statement to reconcile is the reconciliation's import, not the Inbox's", () => {
  for (const q of ["how do i import a bank statement to reconcile", "how do i load my bank statement into a reconciliation", "where do i import a statement to reconcile my books"]) {
    const m = ask(q);
    assert.match(m.text, /Month end/, q);
    assert.doesNotMatch(m.text, /Ledger → Inbox and click \+ Record/, q);
  }
  assert.match(ask("where do i import a bank statement to reconcile").pages[0].path, /Month end > Reconcile/);
  // The plain question still gets the Inbox import.
  assert.match(ask("how do i import a bank statement").text, /Inbox/);
});
