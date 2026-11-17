// test/proposal-basis-totals-list.test.mjs — the amount column says the totals
// by billing basis, not "Per event" (17 Nov 2026; RII's PROP-00001 on production).
//
// The SERVER decides the words (oliver-api lib/proposalWire.js
// basisTotalsWords: "$2,918 per storm · $840 once a season"); the Portal prints
// them. Written first: `amountWords` did not exist and all three screens
// printed the fixed words "Per event".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { amountWords, PER_EVENT_WORDS } from "../src/lib/proposalFlow/amountWords.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

test("a proposal on several bases prints its basis totals", () => {
  assert.equal(amountWords({ pricing_basis: "per_event", basis_totals_words: "$2,918 per storm · $840 once a season" }), "$2,918 per storm · $840 once a season");
});

test("an older API that sends no words still gets the old words, never a zero", () => {
  assert.equal(amountWords({ pricing_basis: "per_event", total: 0 }), PER_EVENT_WORDS);
  assert.equal(amountWords({ pricing_basis: "per_event", basis_totals_words: "  " }), "Per event");
});

test("a proposal with one total is not this column's business", () => {
  assert.equal(amountWords({ pricing_basis: null, total: 1875 }), null);
  assert.equal(amountWords(null), null);
});

test("the three screens that printed 'Per event' ask the one helper", () => {
  for (const f of ["../src/pages/oliver/OliverQuotesProposalsPage.tsx", "../src/pages/oliver/OliverProposalsPage.tsx", "../src/lib/salesProposals.ts"]) {
    const src = read(f);
    assert.match(src, /amountWords\(/, `${f} asks amountWords`);
  }
  const list = read("../src/pages/oliver/OliverQuotesProposalsPage.tsx");
  assert.match(list, /data-basis-totals=/, "the list marks the cell that carries basis totals");
});
