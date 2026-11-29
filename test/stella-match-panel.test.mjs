// STELLA: a bank line matched to the rows it settles — the Portal side (19 Oct 2026).
//
// Brandon: "I use my personal card to pay for things and I get money from
// OLIVER into my business account ... it counts it as money in and then money
// out ... it doesn't say like 'hey now you have $500 for reimbursement'."
//
// What has to stay true:
//   • the transaction window offers the match box on a bank line: money out
//     asks "A reimbursement to you?", money in "Already in your books?"; never
//     on a voided or personal line, never on a line itself waiting to be paid
//     back, never on money in from a personal card
//   • the running line says how much is selected against the bank line and
//     the Match button is enabled only when they are equal to the cent
//   • the reimbursement box shows Owed to you, read again after every mark
//
// MUTATION CHECKS (each broken on purpose, seen red, restored):
//   · selectionWords — tolerance 1.00                     → "exact to the cent" RED
//   · TransactionDetailModal — drop the personal-card inflow guard
//                                                         → "the window offers the box ..." RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import { matchIntro, selectionWords, matchedTitle, unitsOf, selectedNet } from "../src/pages/stella/matchWords.ts";

const SRC = path.join(process.cwd(), "src");
const read = (rel) => readFileSync(path.join(SRC, rel), "utf8").replace(/\r\n/g, "\n");

describe("the words", () => {
  test("money out asks about a reimbursement, money in about payments already in the books", () => {
    assert.equal(matchIntro("reimbursement").title, "A reimbursement to you?");
    assert.equal(matchIntro("reimbursement").button, "Find the lines");
    assert.match(matchIntro("reimbursement").help, /stop counting toward Owed to you/);
    assert.equal(matchIntro("deposit").title, "Already in your books?");
    assert.equal(matchIntro("deposit").button, "Find the payments");
    assert.match(matchIntro("deposit").help, /OLIVER payments land by themselves/);
  });

  test("exact to the cent", () => {
    assert.deepEqual(selectionWords("reimbursement", 600, 600), { text: "Selected $600.00: matches this line.", exact: true });
    assert.equal(selectionWords("deposit", 600.004, 600).exact, true);
    assert.equal(selectionWords("reimbursement", 600.01, 600).exact, false);
  });

  test("a processing fee kept out of a deposit is explained and allowed; a bigger gap is not", () => {
    // Brandon, 19 Oct 2026: OLIVER shows $104.98 paid, the bank shows $100.91.
    const fee = selectionWords("deposit", 104.98, 100.91);
    assert.equal(fee.exact, true);
    assert.equal(fee.text, "Selected $104.98: $4.07 more than this deposit; the difference is booked as card processing fees.");
    assert.equal(selectionWords("deposit", 200, 100.91).exact, false, "half the money is not a fee");
    const short = selectionWords("deposit", 50, 100.91);
    assert.equal(short.exact, false);
    assert.match(short.text, /Pick the rest of the payments/);
  });

  test("the rest of a transfer is a draw to the owner; more than the transfer is refused", () => {
    const draw = selectionWords("reimbursement", 300, 500);
    assert.equal(draw.exact, true);
    assert.equal(draw.text, "Selected $300.00 of $500.00: the rest ($200.00) is booked as a draw to you.");
    const over = selectionWords("reimbursement", 650, 600);
    assert.equal(over.exact, false);
    assert.match(over.text, /a transfer pays back whole lines/);
  });
});

describe("the window is wired to it (a typecheck cannot see this)", () => {
  test("the window offers the box on a bank line only, by direction, and never on the expense line itself or a personal-card inflow", () => {
    const modal = read("pages/stella/TransactionDetailModal.tsx");
    assert.match(modal, /import \{ MatchPanel \} from "\.\/MatchPanel";/);
    assert.match(modal, /const isBankLine = \["plaid", "bank_import", "manual"\]\.includes\(String\(txn\.raw_source \|\| "manual"\)\);/);
    assert.match(modal, /const matchBox = !locked && isBankLine && !\(isReimbursable && !reimbursedAt\) && !\(!isExpense && personalAllowed\) \? \(\s*<MatchPanel/);
    assert.match(modal, /kind=\{isExpense \? "reimbursement" : "deposit"\}/);
  });

  test("the panel reads the candidates, pre-ticks the suggestion, matches and undoes through the three routes", () => {
    const panel = read("pages/stella/MatchPanel.tsx");
    assert.match(panel, /import \{ matchIntro, selectionWords, type MatchKind, matchedTitle, unitsOf, selectedNet \} from "\.\/matchWords";/);
    assert.match(panel, /`\/ledger\/transactions\/\$\{transactionId\}\/match-candidates`/);
    assert.match(panel, /setPicked\(new Set\(d\?\.suggested \|\| \[\]\)\)/);
    assert.match(panel, /post<\{ message\?: string \}>\(`\/ledger\/transactions\/\$\{transactionId\}\/match`, \{ transaction_ids: \[\.\.\.picked\] \}\)/);
    assert.match(panel, /post<\{ message\?: string \}>\(`\/ledger\/transactions\/\$\{transactionId\}\/unmatch`, \{\}\)/);
    assert.match(panel, /disabled=\{busy \|\| !words\?\.exact\}/, "Match only when the sum is exact");
    assert.match(panel, /if \(d\?\.matched\?\.length\) setOpen\(true\)/, "a matched line shows its rows without being asked");
  });

  test("the reimbursement box shows Owed to you and reads it again after every mark", () => {
    const modal = read("pages/stella/TransactionDetailModal.tsx");
    assert.match(modal, /const ov = await get<\{ owedToYou\?: number \}>\(`\/ledger\/overview\?from=2000-01-01&to=\$\{d\}`\);/);
    assert.match(modal, /Owed to you now: \$\$\{owed\.toFixed\(2\)\} across every line waiting to be paid back\./);
    assert.match(modal, /Nothing is waiting to be paid back right now\./);
    const marks = modal.split("void loadOwed();").length - 1;
    assert.ok(marks >= 3, `loadOwed runs after mark, undo and a match (${marks})`);
  });
});

test("the matched box counts payments and fees by what they are", () => {
  // Dev click 19 Oct 2026: a Stripe payout's deposit read "the deposit of 6 payments" for 3 payments and 3 fee rows.
  const i = { direction: "inflow" }, o = { direction: "outflow" };
  assert.equal(matchedTitle("deposit", [i, i, i, o, o, o], null), "Matched: the deposit of 3 payments less 3 fees");
  assert.equal(matchedTitle("deposit", [i], { fee: 8.8 }), "Matched: the deposit of 1 payment ($8.80 processing fees)");
  assert.equal(matchedTitle("deposit", [i, o], null), "Matched: the deposit of 1 payment less 1 fee");
  assert.equal(matchedTitle("reimbursement", [o, o], { draw: 73.85 }), "Matched: a reimbursement for 2 lines ($73.85 as a draw to you)");
  const panel = read("pages/stella/MatchPanel.tsx");
  assert.match(panel, /matchedTitle\(kind, matched, data\?\.settled\)/);
});

test("a Stripe fee rides with its payment: one tick, the net the bank shows", () => {
  const pay = { transaction_id: "P1", amount: 267.5, direction: "inflow" };
  const fee = { transaction_id: "F1", amount: 8.06, direction: "outflow", rides_with: "P1", description: "Stripe fee on OLIVER invoice PW2-PAID-S" };
  const other = { transaction_id: "P2", amount: 50, direction: "inflow" };
  const units = unitsOf([pay, fee, other]);
  assert.deepEqual(units.map((u) => [u.id, u.fees.length, u.net]), [["P1", 1, 259.44], ["P2", 0, 50]]);
  assert.equal(selectedNet([pay, fee, other], new Set(["P1", "F1"])), 259.44);
  assert.equal(selectedNet([pay, fee, other], new Set(["P1", "F1", "P2"])), 309.44);
  assert.equal(selectedNet([pay, fee, other], new Set(["P1"])), 267.5, "a fee not ticked is not taken off");
  const panel = read("pages/stella/MatchPanel.tsx");
  assert.match(panel, /const ids = \[c\.transaction_id, \.\.\.fees\.map\(\(f\) => f\.transaction_id\)\];/, "the tick takes the fees along");
  assert.match(panel, /units\.map\(\(u\) => row\(u\.head, true, u\.fees\)\)/);
  assert.match(panel, /less \{f\.description \|\| "Stripe fee"\}/);
});
