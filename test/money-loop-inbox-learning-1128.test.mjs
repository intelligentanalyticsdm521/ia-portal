// Money loop designs, 28 Nov 2026: the Inbox's transfers and "What STELLA learned" (item 8 of Wave 1).
//
//   RR-s6.2  a payment to a card or a move between own accounts is never offered an expense; the row
//            offers "Mark as a transfer"
//   RR-s6.3  "What STELLA learned" opens as a STANDARD WINDOW from a link beside "Edit categories": one
//            row per rule with Forget. The mockup drew a side pane; side panels are retired
//   NOT built (waits on Brandon): s6.1, how many answers before a guess counts
//
// Gate D: the Inbox keeps everything it had (search, the pills, the queue line, Edit categories, Approve,
// Bulk assign, Categorize, Personal with Undo, the line window, Show more).
//
// MUTATION CHECKS (each broken on purpose, seen red, restored; 28 Nov 2026):
//   · the transfer cell shows a category picker               -> "a transfer is never offered a category" RED
//   · LearnedRulesWindow - drawn as a fixed side pane         -> "a standard window, not a side pane" RED
//   · forget without asking                                   -> "Forget asks first" RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  LEARNED_WORDS, learnedCountLabel, learnedLinkLabel, forgetAsk, transferDoneWords, transferButtonTitle,
} from "../src/pages/stella/learnedRulesWords.ts";

const SRC = path.join(process.cwd(), "src");
const read = (rel) => readFileSync(path.join(SRC, rel), "utf8").replace(/\r\n/g, "\n");
const NATIVE = /(?<![.\w$])(?:window\s*\.\s*)?(?:confirm|prompt|alert)\s*\(/;
const CARD = { kind: "card_payment", label: "A payment to your card, not a cost.", button: "Mark as a transfer", coa_account_id: "CC", account_name: "Credit Card Payable" };

describe("RR-s6.2: a transfer is not a cost", () => {
  test("the words: where one press books it, or that it opens the line", () => {
    assert.equal(transferDoneWords("CARD PAYMENT THANK YOU", CARD), 'Marked "CARD PAYMENT THANK YOU" as a transfer to Credit Card Payable: it is not counted as a cost.');
    assert.equal(transferButtonTitle(CARD), "Book this to Credit Card Payable: money moved, not money spent");
    assert.equal(transferButtonTitle({ ...CARD, coa_account_id: null, account_name: null }), "Open this line and pick the account the money moved to");
  });

  test("a transfer is never offered a category: the row says what it is and offers Mark as a transfer", () => {
    const s = read("pages/stella/StellaLedgerInboxPage.tsx");
    assert.match(s, /r\.transfer_hint \? \(\s*<span data-tour="stella-inbox-transfer-hint"/);
    const cell = s.slice(s.indexOf("if (r.transfer_hint) {"), s.indexOf("const personalOk = canMarkPersonal(r);"));
    assert.match(cell, /data-tour="stella-inbox-transfer"/);
    assert.match(cell, /onClick=\{\(\) => void markTransfer\(r\)\}/);
    assert.doesNotMatch(cell, /CoaCombobox/);
    const fn = s.slice(s.indexOf("async function markTransfer("), s.indexOf("const [learnedOpen, setLearnedOpen]"));
    assert.match(fn, /if \(!hint\.coa_account_id\) \{ setDetail\(r\); return; \}/, "STELLA does not guess the account: the press opens the line");
    assert.match(fn, /\{ coa_account_id: hint\.coa_account_id, status: "categorized" \}/, "booked through the one edit that posts and audits");
  });

  test("a line already in the books comes first: it is matched, not marked as a transfer", () => {
    const s = read("pages/stella/StellaLedgerInboxPage.tsx");
    assert.ok(s.indexOf("if (r.match_hint) {") < s.indexOf("if (r.transfer_hint) {"));
  });
});

describe("RR-s6.3: What STELLA learned", () => {
  test("the words", () => {
    assert.equal(LEARNED_WORDS.title, "What STELLA learned");
    assert.equal(LEARNED_WORDS.forget, "Forget");
    assert.equal(learnedLinkLabel(7), "What STELLA learned (7)");
    assert.equal(learnedLinkLabel(0), "What STELLA learned");
    assert.equal(learnedLinkLabel(null), "What STELLA learned");
    assert.equal(learnedCountLabel(1), "1 rule from your own answers");
    assert.equal(learnedCountLabel(0), "No rules yet");
    assert.deepEqual(forgetAsk({ title: "STAPLES, under $50" }), {
      title: "Forget this rule?", body: "STAPLES, under $50. STELLA stops suggesting it. Lines you already categorized stay as they are.", confirmLabel: "Yes, forget it",
    });
    assert.doesNotMatch(Object.values(LEARNED_WORDS).join(" "), /—|tenant|confidence|categorization_rule/i);
  });

  test("a standard window, not a side pane, opened from a link beside Edit categories", () => {
    const w = read("pages/stella/LearnedRulesWindow.tsx");
    assert.match(w, /<IadmModal\s+open\s+onClose=\{onClose\}\s+product="stella"\s+size="info"/);
    assert.doesNotMatch(w, /position: "fixed"|justifyContent: "flex-end"/, "no hand-built side panel");
    assert.match(w, /footer=\{<RecordWindowFooter product="stella" actions=\{\[\{ key: "close", label: "Close", closes: true \}\]\} \/>\}/);
    const page = read("pages/stella/StellaLedgerInboxPage.tsx");
    const edit = page.indexOf("Edit categories\n            </Link>");
    const link = page.indexOf('data-tour="stella-inbox-learned"');
    assert.ok(edit > -1 && link > edit && link - edit < 200, "the link sits right beside Edit categories");
    assert.match(page, /\{learnedOpen && <LearnedRulesWindow /);
  });

  test("one row per rule; Forget asks first, in the app's own box", () => {
    const w = read("pages/stella/LearnedRulesWindow.tsx");
    assert.match(w, /rules\.map\(\(r, i\) => \(\s*<li key=\{r\.rule_id\}/);
    assert.match(w, /onClick=\{\(\) => setAsk\(\{ \.\.\.forgetAsk\(r\), onConfirm: \(\) => void forget\(r\) \}\)\}/);
    assert.doesNotMatch(w, NATIVE);
    assert.match(w, /del<\{ message\?: string \}>\(`\/ledger\/learned-rules\/\$\{rule\.rule_id\}`\)/);
    assert.match(w, /data-tour="stella-learned-empty"/, "an empty list says so");
    assert.match(w, /role="alert"/, "a failure says what failed");
  });
});

describe("Gate D: the Inbox kept everything it had", () => {
  test("every control is still there", () => {
    const s = read("pages/stella/StellaLedgerInboxPage.tsx");
    const had = [
      "<FilterBar pills={FILTER_PILLS}", "queueLine(total, rows.length)", "Edit categories", 'data-tour="stella-inbox-approve"', 'data-tour="stella-inbox-bulk-assign"',
      "<InboxBulkBar", 'data-tour="stella-inbox-quick-categorize"', 'data-tour="stella-inbox-categorize"', "<CoaCombobox", "markPersonal(r)", "canMarkPersonal(r)",
      'header: "What we think"', 'header: "Reason"', "<Pager page={page}", "<TransactionDetailModal", "showRecord", "suggestionTitle(r.suggestion)",
    ];
    for (const piece of had) assert.ok(s.includes(piece), `the Inbox lost: ${piece}`);
  });
});
