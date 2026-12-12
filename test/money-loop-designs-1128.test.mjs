// Money loop designs, 28 Nov 2026 (Wave 1 of DESIGN_DECISIONS_FROM_EXISTING_STRUCTURES_2026-11-28).
//
// Brandon, 28 Nov 2026: "OLIVER invoices and STELLA ledger should feel the same ... The modal pop ups when
// selecting a record and what to do with it."
//
// This file covers items 1 and 2:
//   G1 (RR-s5.1)   the Match box's money-out sections: every sentence, the fee and change-the-payment
//                  rules, the Inbox row's Match button, the bill payment's bank chip
//   G1 8/9/10      Mark as paid opens the Record payment window (no browser prompt), check number,
//                  the in-page box for several invoices, the never-sent line, nothing owed is one press
//   BASE-10        no browser confirm/prompt on the Invoices page, the Ledger line window, or Record payment
//   BASE-11/14     the footer rule: danger left, ONE accent, two ghosts, the rest under More
//   BASE-12        the header's right side is the status; downloads and links are under More
//   BASE-13        the Ledger line's form uses two columns, not a 720 px strip
//   BASE-15        IadmModal asks before closing with unsaved changes
//   Gate D         parity lists: every action the old Invoices footer, the old Ledger footer and the old
//                  Record payment drawer had is still there
//
// MUTATION CHECKS (each broken on purpose, seen red, restored; 28 Nov 2026):
//   · paymentSelectionWords - fee cap ignored                  -> "over 10% is not a fee" RED
//   · layoutRecordFooter - MAX_GHOST_SHOWN 5                   -> "at most two ghost buttons" RED
//   · layoutRecordFooter - drop the overflow                   -> "nothing is ever dropped" RED
//   · closeVerdict - always "close"                            -> "a dirty window asks" RED
//   · OliverInvoicesPage - put a prompt( back                  -> "no browser boxes" RED
//   · RecordPaymentWindow - remove the Check number box        -> "Record payment keeps every field" RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import {
  MONEY_OUT_WORDS, bestWords, chipWords, payBillButton, paymentSelectionWords, moneyOutMatchedTitle, madeByMatchWords,
  bankChipWords, usDate, INBOX_MATCH_BUTTON,
} from "../src/pages/stella/matchMoneyOutWords.ts";
import { layoutRecordFooter, allActionKeys, closeVerdict, UNSAVED_WORDS, MAX_GHOST_SHOWN, MORE_LABEL } from "../src/lib/recordWindow.ts";
import {
  recordedWords, referenceLabel, bulkPaidTitle, bulkPaidResult, nothingOwed, RECORD_PAYMENT_WORDS, BULK_PAID_WORDS, PAYMENT_METHODS, methodWord,
} from "../src/lib/oliver/recordPaymentWords.ts";

const SRC = path.join(process.cwd(), "src");
const read = (rel) => readFileSync(path.join(SRC, rel), "utf8").replace(/\r\n/g, "\n");
/** Source with comments removed, so a rule is never satisfied by its own description. */
const code = (rel) => read(rel).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const NATIVE = /(?<![.\w$])(?:window\s*\.\s*)?(?:confirm|prompt|alert)\s*\(/;

const SITEONE = { bill_payment_id: "P1", bill_id: "B1", bill_number: "SO-448172", vendor_name: "SiteOne Landscape Supply", paid_on: "2026-11-19", amount: 412.5, reference: "Check 1045" };
const DATA = {
  matched: null, best: null,
  bill_payments: [SITEONE, { ...SITEONE, bill_payment_id: "P2", bill_number: "SO-9", amount: 268 }],
  open_bills: [{ bill_id: "SR", bill_number: "SR-90215", vendor_name: "Sunbelt Rentals", bill_date: "2026-11-04", balance_due: 268, pay_amount: 150, pays_in_full: false }],
  receipts: [{ transaction_id: "R1", posted_date: "2026-11-19", amount: 64.18, vendor_name: "Shell", account_name: "Vehicle & Fuel" }],
};

describe("G1: the Match box's money-out words", () => {
  test("the title and the four section questions (decision 2)", () => {
    assert.equal(MONEY_OUT_WORDS.title, "Already in your books?");
    assert.deepEqual(Object.values(MONEY_OUT_WORDS.sections), [
      "Paid a bill you recorded?", "Pay an open bill with this line?", "Is this a receipt you booked?", "A reimbursement to you?",
    ]);
    assert.equal(MONEY_OUT_WORDS.seeOthers, "See other matches");
    assert.equal(MONEY_OUT_WORDS.undo, "Undo match");
  });

  test("the first guess is a whole sentence and the button that does it (decision 1)", () => {
    assert.deepEqual(bestWords({ kind: "bill_payment", bill_payment_ids: ["P1"], chips: [] }, DATA), {
      lead: "This looks like Check 1045 to SiteOne Landscape Supply, the payment of SiteOne Landscape Supply bill SO-448172 you recorded 11/19/2026 ($412.50).",
      button: "Match to the bill payment",
    });
    assert.deepEqual(bestWords({ kind: "receipt", receipt_transaction_id: "R1", chips: [] }, DATA), {
      lead: "This looks like the Shell receipt you booked 11/19/2026: $64.18, Vehicle & Fuel.",
      button: "Match to the receipt",
    });
    assert.deepEqual(bestWords({ kind: "bill_payment", bill_payment_ids: ["P1", "P2"], chips: [] }, DATA), {
      lead: "This looks like 2 bill payments you recorded with Check 1045, $680.50 together.",
      button: "Match to 2 bill payments",
    });
    assert.equal(bestWords({ kind: "pay_bill", bill_id: "SR", amount: 150, chips: [] }, DATA).button, "Pay $150.00 of this bill");
    assert.equal(bestWords({ kind: "bill_payment", bill_payment_ids: ["GONE"], chips: [] }, DATA), null);
  });

  test("pay a bill from the line: in full or in part (decision 3)", () => {
    assert.equal(payBillButton({ pay_amount: 268, pays_in_full: true }), "Pay this bill ($268.00)");
    assert.equal(payBillButton({ pay_amount: 150, pays_in_full: false }), "Pay $150.00 of this bill");
  });

  test("the running line: equal, a fee within 10%, the bank took less, and what is refused (decision 4)", () => {
    assert.deepEqual(paymentSelectionWords(412.5, 412.5, 1), { text: "Selected $412.50: matches this line.", button: "Match to the bill payment", changeTo: null });
    assert.equal(paymentSelectionWords(680.5, 680.5, 2).button, "Match to 2 bill payments");
    const fee = paymentSelectionWords(262.64, 270.41, 1);
    assert.equal(fee.button, "Match and book the $7.77 fee");
    assert.match(fee.text, /the bank took \$7\.77 more/);
    const less = paymentSelectionWords(270.41, 262.64, 1);
    assert.equal(less.button, "Change the payment to $262.64 and match");
    assert.equal(less.changeTo, 262.64);
    assert.equal(paymentSelectionWords(0, 100, 0).button, null);
  });

  test("over 10% is not a fee, and several payments bigger than the line are never changed", () => {
    const over = paymentSelectionWords(100, 111, 1);
    assert.equal(over.button, null);
    assert.match(over.text, /too much for a bank fee/);
    assert.equal(paymentSelectionWords(500, 400, 2).button, null);
    assert.equal(paymentSelectionWords(100, 110, 1).button, "Match and book the $10.00 fee", "exactly 10% is still a fee");
  });

  test("matched: the title, and a payment the match made says Undo removes it (decision 5)", () => {
    assert.equal(moneyOutMatchedTitle({ kind: "bill_payment", fee: 0, bill_payments: [SITEONE], receipts: [] }), "Matched: the payment of SiteOne Landscape Supply bill SO-448172");
    assert.equal(moneyOutMatchedTitle({ kind: "bill_payment", fee: 7.77, bill_payments: [SITEONE], receipts: [] }), "Matched: the payment of SiteOne Landscape Supply bill SO-448172 ($7.77 bank fee)");
    assert.equal(moneyOutMatchedTitle({ kind: "bill_payment", fee: 0, bill_payments: [SITEONE, SITEONE], receipts: [] }), "Matched: 2 bill payments");
    assert.equal(moneyOutMatchedTitle({ kind: "receipt", fee: 0, bill_payments: [], receipts: DATA.receipts }), "Matched: the Shell receipt you booked 11/19/2026");
    assert.equal(madeByMatchWords({ ...SITEONE, created_by_match: true }), "This payment was recorded from this bank line. Undo match removes it and the bill is open again.");
    assert.equal(madeByMatchWords(SITEONE), null);
  });

  test("chips, the bank chip on a bill payment (decision 7), the Inbox button (decision 6)", () => {
    assert.deepEqual(["same_amount", "reference", "name", "same_day", "other_account"].map(chipWords),
      ["Same amount", "Check number matches", "Name matches", "Same day", "Paid from another account"]);
    assert.deepEqual(bankChipWords(null), { text: "Bank: not seen yet", seen: false });
    assert.deepEqual(bankChipWords({ posted_date: "2026-11-19", description: "CHECK 1045" }), { text: "Bank: CHECK 1045, 11/19/2026, matched", seen: true });
    assert.equal(bankChipWords({ posted_date: "2026-11-19", description: "CHECK 1045 SITEONE LANDSCAPE SUPPLY CHAMPAIGN" }).text.length < 70, true, "long bank words are shortened");
    assert.equal(INBOX_MATCH_BUTTON, "Match");
    assert.equal(usDate("2026-01-05"), "1/5/2026");
  });

  test("no sentence carries an em dash or system talk", () => {
    const all = [
      ...Object.values(MONEY_OUT_WORDS).flatMap((v) => (typeof v === "string" ? [v] : Object.values(v))),
      bestWords({ kind: "bill_payment", bill_payment_ids: ["P1"], chips: [] }, DATA).lead,
      paymentSelectionWords(100, 111, 1).text, paymentSelectionWords(270.41, 262.64, 1).text, paymentSelectionWords(500, 400, 2).text,
      madeByMatchWords({ ...SITEONE, created_by_match: true }),
    ].join(" ");
    assert.doesNotMatch(all, /—|–/);
    assert.doesNotMatch(all, /tenant|journal entry|stella\.|match_kind/i);
  });
});

describe("G1: the screens", () => {
  test("the Match box asks the wider question for money out and keeps the reimbursement match as its fourth section", () => {
    const p = code("pages/stella/MatchPanel.tsx");
    assert.match(p, /if \(data\?\.money_out\?\.matched\) \{\s*return <MoneyOutMatched/);
    assert.match(p, /const out = kind === "reimbursement" && !isMatched && data\?\.can_match \? data\.money_out \|\| null : null;/);
    assert.match(p, /<MoneyOutSections data=\{out\} amount=\{data\.amount\} busy=\{busy\} onSend=\{matchMoneyOut\}>/);
    assert.match(p, /data-tour="stella-match-reimbursement"/);
    assert.match(p, /\{open && pickList\}/, "the reimbursement tick list is the one the box always had");
    assert.match(p, /\{!isMatched && open && !out && pickList\}/, "a deposit, and a server that did not read the books, show the box as before");
    for (const hook of ["stella-match-sum", "stella-match-go", "stella-match-find", "stella-match-undo", "stella-match-payroll", "stella-match-payroll-go"]) {
      assert.ok(read("pages/stella/MatchPanel.tsx").includes(`data-tour="${hook}"`), `the Match box kept ${hook}`);
    }
    const m = code("pages/stella/MatchMoneyOut.tsx");
    for (const send of ["{ bill_payment_ids: best.bill_payment_ids }", "{ receipt_transaction_id: best.receipt_transaction_id }", "{ pay_bill: { bill_id: best.bill_id } }"]) {
      assert.ok(m.includes(send), `the first guess sends ${send}`);
    }
    assert.match(m, /change_payment_to: sel\.changeTo/, "changing the payment is only ever sent with the owner's press");
  });

  test("the Inbox row: the hint in What we think, and Match in place of a category", () => {
    const s = code("pages/stella/StellaLedgerInboxPage.tsx");
    assert.match(s, /r\.match_hint \? \(\s*<span data-tour="stella-inbox-match-hint"/);
    const cell = s.slice(s.indexOf("if (r.match_hint) {"), s.indexOf("const personalOk = canMarkPersonal(r);"));
    assert.match(cell, /data-tour="stella-inbox-match"/);
    // 8 Dec 2026 (Brandon, Q3): a sure line matches in one press with Undo; STELLA's own best match is read first and an unsure line still opens the window.
    assert.match(cell, /void matchOnePress\(r\)/, "Match matches in one press when STELLA is sure");
    assert.match(s, /if \(!body\) \{ setBusy\(null\); setDetail\(r\); return; \}/, "no single best match: the line's window opens, where the box shows the answer");
    assert.doesNotMatch(cell, /CoaCombobox/, "a line already in the books is never offered a category");
  });

  test("the bill window shows where the bank saw each payment; Receipts say when the bank line is matched", () => {
    const b = code("pages/stella/StellaBillsPage.tsx");
    assert.match(b, /const chip = bankChipWords\(p\.bank_line\);/);
    assert.match(b, /r\?\.bank_line_note/);
    assert.match(read("pages/stella/accounting/ReceiptsPage.tsx"), /r\.bank_line_matched \? "booked/);
  });
});

describe("Mark as paid opens the Record payment window (G1 decisions 8, 9, 10; BASE-10)", () => {
  test("no browser boxes on the Invoices page, the Ledger line window, the Payments page or Record payment", () => {
    for (const f of ["pages/oliver/OliverInvoicesPage.tsx", "pages/stella/TransactionDetailModal.tsx", "pages/oliver/OliverPaymentsPage.tsx", "components/oliver/RecordPaymentWindow.tsx", "pages/stella/MatchMoneyOut.tsx", "components/RecordWindowFooter.tsx"]) {
      assert.doesNotMatch(code(f), NATIVE, `${f} asks in the browser's own box`);
    }
  });

  test("the invoice window: Mark as paid opens the window with the invoice fixed; nothing owed is one press", () => {
    const s = code("pages/oliver/OliverInvoicesPage.tsx");
    const fn = s.slice(s.indexOf("async function markPaid()"), s.indexOf("function markUncollectible()"));
    assert.match(fn, /if \(!nothingOwed\(inv!\)\) \{ setPaidNote\(null\); setPayOpen\(true\); return; \}/);
    assert.match(fn, /mark-paid`, \{\}\);/, "nothing owed: no payment row, one press");
    assert.match(s, /<RecordPaymentWindow\s+api=\{\{ get: api\.get, post: api\.post \}\}\s+invoice=\{\{/);
    assert.match(s, /status: inv\.status,\s+\}\}/, "the window knows a draft was never sent");
  });

  test("several invoices: an in-page box with Method and Date received", () => {
    const s = code("pages/oliver/OliverInvoicesPage.tsx");
    assert.match(s, /setBulkPaid\(\{ method: "check", paidAt: todayForDateBox\(\) \}\);/);
    assert.match(s, /title=\{bulkPaidTitle\(sentRows\.length, total\)\}/);
    assert.match(s, /paid_at: paidAt \? new Date\(paidAt \+ "T12:00:00"\)\.toISOString\(\) : undefined,/);
    assert.equal(bulkPaidTitle(3, 1054.88), "Mark 3 invoices paid in full ($1,054.88)");
    assert.equal(bulkPaidTitle(1, 45), "Mark 1 invoice paid in full ($45.00)");
    assert.equal(bulkPaidResult(3, 0), "3 invoices marked paid.");
    assert.match(bulkPaidResult(2, 1), /1 could not be marked: open it to see why\.$/);
    assert.equal(BULK_PAID_WORDS.cancel, "Not now");
  });

  test("the words: the check number in the message, the never-sent line, nothing owed", () => {
    assert.equal(recordedWords({ amount: 45, invoice_status: "paid", invoice_balance: 0 }, "check", "3104"), "Recorded $45.00 via check (#3104). Invoice marked paid.");
    assert.equal(recordedWords({ amount: 45, invoice_status: "paid", invoice_balance: 0 }, "check", "#3104"), "Recorded $45.00 via check (#3104). Invoice marked paid.");
    assert.equal(recordedWords({ amount: 20, invoice_status: "sent", invoice_balance: 25 }, "cash", ""), "Recorded $20.00 via cash. Balance remaining: $25.00.");
    assert.deepEqual(referenceLabel("check"), { label: "Check number (optional)", placeholder: "3104" });
    assert.equal(referenceLabel("wire").label, "Reference (optional)");
    assert.match(RECORD_PAYMENT_WORDS.draftWarning, /^This invoice was never sent\./);
    assert.equal(RECORD_PAYMENT_WORDS.nothingOwedButton, "Mark as paid (nothing owed)");
    assert.equal(nothingOwed({ total: 0, balance_due: 0 }), true);
    assert.equal(nothingOwed({ total: 45, balance_due: 45 }), false);
    assert.equal(nothingOwed({ total: 45, balance_due: 0, amount_paid: 45 }), false, "a paid invoice is not a nothing-owed invoice");
    assert.deepEqual(PAYMENT_METHODS.map((m) => m.value), ["check", "cash", "wire", "ach_manual", "other"]);
    assert.equal(methodWord("ach_manual"), "ACH");
  });

  test("Gate D: Record payment keeps every field the drawer had, and gains the check number", () => {
    const w = read("components/oliver/RecordPaymentWindow.tsx");
    const had = [
      "W.intro", "<span style={cap}>Invoice</span>", "W.pickInvoice", "W.noneOpen", 'data-tour="record-payment-summary"', "Balance due <strong",
      "Amount (USD)", "W.payInFull", "<span style={cap}>Method</span>", "PAYMENT_METHODS.map", "Date received", "todayForDateBox()", "Note (optional)",
      "W.cancel", "W.save", 'role="alert"', "loadOpenInvoices(", '"/payments/manual"', "recordedWords(res, method, reference)",
    ];
    for (const piece of had) assert.ok(w.includes(piece), `Record payment lost: ${piece}`);
    assert.ok(w.includes('data-tour="record-payment-reference"'), "the Check number box (decision 8)");
    assert.ok(w.includes("reference: reference.trim() || undefined"), "the check number is sent");
    assert.ok(w.includes('invoice?.status === "draft"'), "the never-sent line shows on a draft (decision 10)");
    assert.match(w, /<IadmModal[\s\S]*?size="info"/, "it is the standard record window, not a side drawer");
    assert.doesNotMatch(code("pages/oliver/OliverPaymentsPage.tsx"), /function ManualPaymentDrawer/, "one Record payment, not two");
  });
});

describe("the standard record window's footer (BASE-11, BASE-12, BASE-14)", () => {
  const A = (key, tone, extra = {}) => ({ key, label: key, tone, ...extra });

  test("danger on the left, ONE accent, at most two ghost buttons, the rest under More", () => {
    const l = layoutRecordFooter([A("send", "accent"), A("paid"), A("dup"), A("third"), A("fourth"), A("void", "danger"), A("pdf", undefined, { inMore: true })]);
    assert.deepEqual(l.danger.map((a) => a.key), ["void"]);
    assert.equal(l.accent.key, "send");
    assert.deepEqual(l.ghosts.map((a) => a.key), ["paid", "dup"]);
    assert.equal(l.ghosts.length <= MAX_GHOST_SHOWN, true, "at most two ghost buttons");
    assert.deepEqual(l.more.map((a) => a.key), ["third", "fourth", "pdf"]);
    assert.equal(MAX_GHOST_SHOWN, 2);
    assert.equal(MORE_LABEL, "More");
  });

  test("nothing is ever dropped: every action is somewhere, once", () => {
    const input = [A("a", "accent"), A("b", "accent"), A("c"), A("d"), A("e"), A("f", "danger"), A("g", "danger"), A("h", undefined, { inMore: true }), null, false, undefined];
    const keys = allActionKeys(layoutRecordFooter(input));
    assert.deepEqual([...keys].sort(), ["a", "b", "c", "d", "e", "f", "g", "h"]);
    assert.equal(new Set(keys).size, keys.length);
    assert.equal(layoutRecordFooter(input).accent.key, "a", "a second accent is shown as a ghost: one window, one next step");
  });

  test("a window with no next step has no accent, and one with few actions has no More", () => {
    const l = layoutRecordFooter([A("dup"), A("refund", "danger")]);
    assert.equal(l.accent, null);
    assert.equal(l.more.length, 0);
  });

  test("the component draws the rule with the shared buttons and never a browser box", () => {
    const c = code("components/RecordWindowFooter.tsx");
    assert.match(c, /const \{ danger, ghosts, accent, more \} = layoutRecordFooter\(actions\);/);
    assert.match(c, /<IadmButton variant="accent" product=\{product\}/);
    assert.match(c, /marginRight: "auto"/, "danger sits on the left");
    assert.match(c, /border: "1px solid #FCA5A5"/, "danger is a red-outline button");
    assert.match(c, /a\.closes \? requestClose : a\.onClick/, "a closing action meets the unsaved-changes question");
  });

  test("Gate D: the invoice window kept every action, and the header holds the status", () => {
    const s = read("pages/oliver/OliverInvoicesPage.tsx");
    const footer = s.slice(s.indexOf("<RecordWindowFooter product=\"oliver\" actions={["), s.indexOf("<ConfirmDialog ask={ask} product=\"oliver\" onClose={() => setAsk(null)} z={60} />"));
    const had = {
      "Duplicate": 'key: "duplicate", label: "Duplicate"',
      "Void": 'key: "void", label: "Void", tone: "danger"',
      "Record payment (7 Dec 2026: was Mark as paid)": "RECORD_PAYMENT_WORDS.recordButton",
      "Send invoice": 'key: "send", label: "Send invoice", tone: "accent"',
      "Mark uncollectible": 'key: "uncollectible", label: "Mark uncollectible", tone: "danger"',
      "Partial refund": 'key: "partial-refund"',
      "Refund": 'key: "refund", label: `Refund ${fmtMoney(refundable)}`, tone: "danger"',
      "Download PDF": 'key: "pdf", label: "Download PDF", inMore: true',
      "Open in Stripe": 'key: "stripe", label: "Open in Stripe", inMore: true, href: inv.stripe_payment_url',
    };
    for (const [name, piece] of Object.entries(had)) assert.ok(footer.includes(piece), `the invoice window lost: ${name}`);
    assert.match(s, /headerActions=\{<span data-tour="invoice-window-status">/, "the header's right side is the status badge");
    assert.match(s, /dirty=\{editing\}\s+onSaveBeforeClose=\{saveEdit\}/, "an edit in progress asks before closing");
    // The other things the window does stay too.
    for (const piece of ["startEdit", "addEditLine", "addEditTaxLine", "PartialRefundForm", "ApplyCouponInline", 'data-testid="bill-to-block"', "ChangeOrderHeaderRow"]) {
      assert.ok(s.includes(piece), `the invoice window lost: ${piece}`);
    }
    for (const q of ['title: "Void this invoice?"', "title: `Refund ${fmtMoney(inv!.amount_paid)}?`", 'title: "Mark this invoice uncollectible?"', "title: `Send ${draftIds.length} draft invoice"]) {
      assert.ok(s.includes(q), `asked in the app's own box: ${q}`);
    }
  });

  test("Gate D: the Ledger line window kept every action; the form uses the window's width", () => {
    const s = read("pages/stella/TransactionDetailModal.tsx");
    const had = {
      "Delete (manual entries)": '!isVoid && !isPersonal && isDeletable && { key: "delete", tone: "danger"',
      "Void": '!isVoid && !isPersonal && { key: "void", tone: "danger"',
      "This is a personal expense": '"This is a personal expense" : "This is personal"',
      "Add back to business books": 'isPersonal && { key: "add-back"',
      "Close": '{ key: "close", label: "Close", closes: true',
      "Save changes": '"Save changes"',
      "why Save is off": "The split lines have to add up to the charge.",
    };
    for (const [name, piece] of Object.entries(had)) assert.ok(s.includes(piece), `the Ledger line window lost: ${name}`);
    assert.match(s, /headerActions=\{\s*<span data-tour="stella-txn-status"/);
    assert.match(s, /dirty=\{dirty && !locked && busy == null\}/);
    assert.doesNotMatch(code("pages/stella/TransactionDetailModal.tsx"), /maxWidth: 720/, "the form is no longer a 720 px strip");
    assert.equal((s.match(/className="stella-txn-col"/g) || []).length, 2, "two columns");
    assert.match(s, /flexWrap: "wrap"/, "one row if it fits, else one column");
    for (const piece of ["<MatchPanel", "markReimbursed", "undoReimbursed", 'data-tour="stella-txn-detail-tags"', "splitting"]) {
      assert.ok(s.includes(piece), `the Ledger line window lost: ${piece}`);
    }
    assert.ok(s.includes('title: "Void this transaction?"') && s.includes('title: "Delete this manual entry for good?"'));
  });
});

describe("unsaved changes are asked about before a record window closes (BASE-15)", () => {
  test("a dirty window asks; a clean one closes", () => {
    assert.equal(closeVerdict(true), "ask");
    assert.equal(closeVerdict(false), "close");
    assert.equal(closeVerdict(undefined), "close", "a window that never says dirty closes exactly as before");
  });

  test("the question: Save / Leave without saving / Keep editing", () => {
    assert.deepEqual([UNSAVED_WORDS.title, UNSAVED_WORDS.save, UNSAVED_WORDS.leave, UNSAVED_WORDS.keep],
      ["Leave with unsaved changes?", "Save", "Leave without saving", "Keep editing"]);
    assert.equal(UNSAVED_WORDS.eyebrow, "Just checking");
  });

  test("built once in IadmModal: the X, Escape and a click outside all go through it", () => {
    const m = code("components/IadmModal.tsx");
    assert.match(m, /if \(closeVerdict\(dirty\) === "ask"\) setAskLeave\(true\); else onClose\(\);/);
    assert.match(m, /if \(e\.key === "Escape" && !askLeave && isTopWindow\(OPEN_WINDOWS, me\)\) requestClose\(\);/, "Escape answers the question when it is up, not the window");
    assert.match(m, /e\.target === t\) \{ onOutsideClick\?\.\(e\.clientX, e\.clientY\); requestClose\(\); \}/, "a click outside");
    assert.match(m, /onClick=\{requestClose\}\s+aria-label="Close"/, "the X");
    assert.match(m, /const ok = await onSaveBeforeClose\(\);\s+setAskLeave\(false\);\s+if \(ok !== false\) onClose\(\);/, "a save that did not work keeps the window open");
    assert.match(m, /\{onSaveBeforeClose && \(/, "Save is offered only when the window can save");
    assert.match(m, /export function useIadmModalRequestClose\(\)/);
    assert.match(code("components/oliver/ui/DetailDrawer.tsx"), /dirty=\{dirty\}\s+onSaveBeforeClose=\{onSaveBeforeClose\}/, "OLIVER's windows pass it through");
  });
});

// 28 Nov 2026, second pass: the base-structure hand-off and what the click pass found.
describe("second pass: shared pieces on Invoices, Escape, and the Match box on a phone", () => {
  test("Invoices draws the shared tiles, bulk bar and pager, with the same words", () => {
    const s = read("pages/oliver/OliverInvoicesPage.tsx");
    for (const piece of ['<KPICard label="Paid all-time"', '<KPICard label="Outstanding"', '<KPICard label="Overdue"', '<KPICard label="Drafts"', "<BulkBar count={selected.size}", "Mark ${sentCount} as paid", "Send ${draftCount} draft", 'testId="invoice-pager"', 'prevTitle="The newer invoices"']) {
      assert.ok(s.includes(piece), `Invoices lost: ${piece}`);
    }
    assert.doesNotMatch(code("pages/oliver/OliverInvoicesPage.tsx"), /<div className="stat-card">/, "no hand-built tile left on the page");
  });

  test("+ Record is the platform colour; the Inbox sorts on Date and Amount", () => {
    assert.match(read("pages/stella/StellaShell.tsx"), /background: brandColor\("#0C4A60"\),\s+border: 0,/);
    const inbox = read("pages/stella/StellaLedgerInboxPage.tsx");
    assert.match(inbox, /key: "posted_date",[\s\S]{0,160}sortable: true,/);
    assert.match(inbox, /key: "amount_signed",[\s\S]{0,160}sortable: true,\s+sortAccessor: \(r\) => toNum\(r\.amount_signed\),/);
  });

  test("Escape closes only the window on top", async () => {
    const { isTopWindow } = await import("../src/lib/recordWindow.ts");
    const win = Symbol("window"), ask = Symbol("question");
    assert.equal(isTopWindow([win, ask], ask), true);
    assert.equal(isTopWindow([win, ask], win), false, "the record window under a question does not hear Escape");
    assert.equal(isTopWindow([win], win), true);
    assert.equal(isTopWindow([], win), false);
    const m = code("components/IadmModal.tsx");
    assert.match(m, /e\.key === "Escape" && !askLeave && isTopWindow\(OPEN_WINDOWS, me\)/);
    assert.match(m, /OPEN_WINDOWS\.push\(me\);\s+return \(\) => \{ const i = OPEN_WINDOWS\.lastIndexOf\(me\); if \(i >= 0\) OPEN_WINDOWS\.splice\(i, 1\); \};\s+\}, \[open\]\);/, "its place is taken on open and given up on close, never on a re-render");
  });

  test("on a phone the Match box sits with the line, above the form", () => {
    const s = read("pages/stella/TransactionDetailModal.tsx");
    assert.ok(s.indexOf("{isPhone && matchBox}") > -1 && s.indexOf("{isPhone && matchBox}") < s.indexOf("{/* Fields */}"));
    assert.ok(s.indexOf("{!isPhone && matchBox}") > s.indexOf("{/* Reimbursement"), "on a computer it stays in the right column");
    assert.equal((s.match(/<MatchPanel/g) || []).length, 1, "one Match box, placed by screen size");
  });
});
