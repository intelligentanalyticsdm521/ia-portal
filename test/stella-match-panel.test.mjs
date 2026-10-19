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

import { matchIntro, selectionWords } from "../src/pages/stella/matchWords.ts";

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
    assert.deepEqual(selectionWords(600, 600), { text: "Selected $600.00 — matches this line.", exact: true });
    assert.equal(selectionWords(600.004, 600).exact, true);
    assert.deepEqual(selectionWords(500, 600), { text: "Selected $500.00 of $600.00 — $100.00 to go.", exact: false });
    assert.deepEqual(selectionWords(650, 600), { text: "Selected $650.00 — $50.00 more than this line. Untick something.", exact: false });
    assert.equal(selectionWords(600.01, 600).exact, false);
  });
});

describe("the window is wired to it (a typecheck cannot see this)", () => {
  test("the window offers the box on a bank line only, by direction, and never on the expense line itself or a personal-card inflow", () => {
    const modal = read("pages/stella/TransactionDetailModal.tsx");
    assert.match(modal, /import \{ MatchPanel \} from "\.\/MatchPanel";/);
    assert.match(modal, /const isBankLine = \["plaid", "bank_import", "manual"\]\.includes\(String\(txn\.raw_source \|\| "manual"\)\);/);
    assert.match(modal, /\{!locked && isBankLine && !\(isReimbursable && !reimbursedAt\) && !\(!isExpense && personalAllowed\) && \(\s*<MatchPanel/);
    assert.match(modal, /kind=\{isExpense \? "reimbursement" : "deposit"\}/);
  });

  test("the panel reads the candidates, pre-ticks the suggestion, matches and undoes through the three routes", () => {
    const panel = read("pages/stella/MatchPanel.tsx");
    assert.match(panel, /import \{ matchIntro, selectionWords, type MatchKind \} from "\.\/matchWords";/);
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
