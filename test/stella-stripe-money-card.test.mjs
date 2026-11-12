// STELLA Settings → Bank and card accounts: the Stripe card (19 Oct 2026).
//
// Brandon: "OLIVER Invoices are showing the wrong amounts and not removing
// fees. Should be Gross > Fees > Net ... see the amount from Stripe and mark
// it as the money hitting the account."
//
// MUTATION CHECKS (each broken on purpose, seen red, restored):
//   · stripeStatusWords — drop the fees            → "the status line" RED
//   · StripeMoneyCard — POST to the wrong path     → "the button pulls" RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import { stripeStatusWords, waitingWords, lastPullWords } from "../src/pages/stella/stripeMoneyWords.ts";

const SRC = path.join(process.cwd(), "src");
const read = (rel) => readFileSync(path.join(SRC, rel), "utf8").replace(/\r\n/g, "\n");

describe("the words", () => {
  test("the status line says gross, fees, payouts and what is matched", () => {
    assert.equal(stripeStatusWords(null), "Reading Stripe's ledger…");
    assert.equal(stripeStatusWords({ charges: 0, gross: 0, fees: 0, fee_rows: 0, unbooked: 0, payouts: 0, paid_out: 0, payouts_matched: 0, last_pull_at: null, stripe_configured: false, waiting: [] }),
      "Stripe is not set up on this server, so there is nothing to pull.");
    assert.equal(stripeStatusWords({ charges: 0, gross: 0, fees: 0, fee_rows: 0, unbooked: 0, payouts: 0, paid_out: 0, payouts_matched: 0, last_pull_at: null, stripe_configured: true, waiting: [] }),
      "Nothing pulled from Stripe yet. Pull once for the year so far; after that it keeps itself current.");
    assert.equal(stripeStatusWords({ charges: 15, gross: 1574.7, fees: 50.1, fee_rows: 15, unbooked: 0, payouts: 6, paid_out: 1524.6, payouts_matched: 4, last_pull_at: null, stripe_configured: true, waiting: [] }),
      "15 payments · $1,574.70 gross · $50.10 in fees · 6 payouts ($1,524.60) · 4 matched to the bank");
    assert.equal(stripeStatusWords({ charges: 1, gross: 104.98, fees: 3.34, fee_rows: 1, unbooked: 2, payouts: 0, paid_out: 0, payouts_matched: 0, last_pull_at: null, stripe_configured: true, waiting: [] }),
      "1 payment · $104.98 gross · $3.34 in fees · 2 not booked yet");
  });
  test("a waiting payout says its amount, its day and why", () => {
    assert.equal(waitingWords({ amount: 101.64, arrival_date: "2026-09-19", note: null }), "$101.64 due 2026-09-19 — waiting for the bank line");
    assert.equal(waitingWords({ amount: 101.64, arrival_date: "2026-09-19", note: "2 bank lines of 101.64 on 2026-09-19; match it by hand" }), "$101.64 due 2026-09-19 — 2 bank lines of 101.64 on 2026-09-19; match it by hand");
    assert.equal(lastPullWords(null), "");
    assert.match(lastPullWords("2026-10-19T17:05:00Z"), /^Last read Oct 19 /);
  });
});

describe("the card", () => {
  const card = read("pages/stella/StripeMoneyCard.tsx");
  test("the button pulls from Stripe and the answer's words are shown", () => {
    assert.match(card, /get<StripeMoneyStatus>\("\/ledger\/stripe-money"\)/);
    assert.match(card, /post<SyncAnswer>\("\/ledger\/stripe-money\/sync", \{\}\)/);
    assert.match(card, /setNotice\(r\?\.message \|\| "Pulled from Stripe\."\)/);
    assert.match(card, /Pull fees and payouts from Stripe/);
    assert.match(card, /disabled=\{pulling \|\| !ready \|\| status\?\.stripe_configured === false\}/, "no Stripe on the server: the button is off, in words");
    assert.match(card, /Payouts waiting for their bank line/);
  });
  test("it sits on the Bank page above the account types", () => {
    const page = read("pages/stella/StellaBankPage.tsx");
    assert.match(page, /import \{ StripeMoneyCard \} from "\.\/StripeMoneyCard";/);
    // STELLA Free (13 Nov 2026): the card takes the lock flag (stella_stripe_money).
    const at = page.indexOf("<StripeMoneyCard locked={stripeLocked} />");
    assert.ok(at > 0 && at < page.indexOf("{/* Account types explainer */}"));
  });
});
