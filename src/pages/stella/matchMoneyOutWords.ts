// matchMoneyOutWords — the words of the Match box for money OUT that is already in the books (G1).
//
// Scope SCOPE_MONEY_OUT_MATCHING_2026-11-20, cleared by Brandon 28 Nov 2026 with all 10 answers as
// recommended (DESIGN_DECISIONS_FROM_EXISTING_STRUCTURES_2026-11-28 row RR-s5.1). The box is the Match box
// that already sits inside the Ledger line's record window (MatchPanel.tsx); this adds its money-out
// sections. Pure, so test/match-money-out-words.test.mjs reads every sentence without the sign-in machinery.
//
// oliver-api lib/stellaMatchMoneyOut.js ranks; routes/stellaMatch.js GET match-candidates returns
// `money_out: { matched, best, bill_payments, open_bills, receipts, check_number }`.

export type MoneyOutChip = "same_amount" | "reference" | "name" | "same_day" | "other_account";

export interface MoneyOutPayment {
  bill_payment_id: string;
  bill_id: string;
  bill_number: string | null;
  vendor_name: string | null;
  paid_on: string;
  amount: number;
  reference: string | null;
  account_name?: string | null;
  other_account?: boolean;
  created_by_match?: boolean;
  still_owed?: number;
  chips?: MoneyOutChip[];
}
export interface MoneyOutBill {
  bill_id: string;
  bill_number: string | null;
  vendor_name: string | null;
  bill_date: string;
  due_date?: string | null;
  balance_due: number;
  pay_amount: number;
  pays_in_full: boolean;
  chips?: MoneyOutChip[];
}
export interface MoneyOutReceipt {
  transaction_id: string;
  posted_date: string;
  amount: number;
  vendor_name: string | null;
  description?: string | null;
  account_name?: string | null;
  receipt_id?: string | null;
  file_name?: string | null;
  content_type?: string | null;
  chips?: MoneyOutChip[];
}
export type MoneyOutBest =
  | { kind: "bill_payment"; bill_payment_ids: string[]; chips: MoneyOutChip[] }
  | { kind: "receipt"; receipt_transaction_id: string; chips: MoneyOutChip[] }
  | { kind: "pay_bill"; bill_id: string; amount: number; chips: MoneyOutChip[] };
export interface MoneyOutData {
  matched: null | { kind: "bill_payment" | "receipt"; fee: number; bill_payments: MoneyOutPayment[]; receipts: MoneyOutReceipt[] };
  best: MoneyOutBest | null;
  bill_payments: MoneyOutPayment[];
  open_bills: MoneyOutBill[];
  receipts: MoneyOutReceipt[];
  check_number?: string | null;
}

const money = (n: number) => `$${Math.abs(Number(n || 0)).toFixed(2)}`;

/** YYYY-MM-DD -> 11/19/2026. */
export function usDate(iso?: string | null): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
  return m ? `${Number(m[2])}/${Number(m[3])}/${m[1]}` : String(iso || "");
}

/** The box's words for money out (decision 2). */
export const MONEY_OUT_WORDS = {
  title: "Already in your books?",
  help: "If you already recorded this money (a bill you paid, a receipt you booked), match it so the cost isn't counted twice.",
  seeOthers: "See other matches",
  hideOthers: "Hide other matches",
  notThis: "Not this",
  sections: {
    billPayments: "Paid a bill you recorded?",
    openBills: "Pay an open bill with this line?",
    receipts: "Is this a receipt you booked?",
    reimbursement: "A reimbursement to you?",
  },
  nothing: "Nothing in your books looks like this line. Pick a category for it, or record the bill or receipt first.",
  undo: "Undo match",
  reading: "Looking in your books…",
} as const;

/** A reason chip's words. */
export function chipWords(chip: MoneyOutChip): string {
  switch (chip) {
    case "same_amount": return "Same amount";
    case "reference": return "Check number matches";
    case "name": return "Name matches";
    case "same_day": return "Same day";
    case "other_account": return "Paid from another account";
    default: return "";
  }
}

const billName = (p: { vendor_name: string | null; bill_number: string | null }) =>
  `${p.vendor_name ? `${p.vendor_name} ` : ""}bill${p.bill_number ? ` ${p.bill_number}` : ""}`;

/** The first guess, shown at once (decision 1): a sentence and the button that does it. */
export function bestWords(best: MoneyOutBest, data: MoneyOutData): { lead: string; button: string } | null {
  if (best.kind === "bill_payment") {
    const rows = data.bill_payments.filter((p) => best.bill_payment_ids.includes(p.bill_payment_id));
    if (!rows.length) return null;
    if (rows.length > 1) {
      const total = rows.reduce((s, r) => s + Number(r.amount), 0);
      return {
        lead: `This looks like ${rows.length} bill payments you recorded${rows[0].reference ? ` with ${rows[0].reference}` : ""}, ${money(total)} together.`,
        button: `Match to ${rows.length} bill payments`,
      };
    }
    const p = rows[0];
    return {
      lead: `This looks like ${p.reference ? `${p.reference} to ${p.vendor_name || "your supplier"}, ` : ""}the payment of ${billName(p)} you recorded ${usDate(p.paid_on)} (${money(p.amount)}).`,
      button: "Match to the bill payment",
    };
  }
  if (best.kind === "receipt") {
    const r = data.receipts.find((x) => x.transaction_id === best.receipt_transaction_id);
    if (!r) return null;
    return {
      lead: `This looks like the ${r.vendor_name ? `${r.vendor_name} ` : ""}receipt you booked ${usDate(r.posted_date)}: ${money(r.amount)}${r.account_name ? `, ${r.account_name}` : ""}.`,
      button: "Match to the receipt",
    };
  }
  const b = data.open_bills.find((x) => x.bill_id === best.bill_id);
  if (!b) return null;
  return {
    lead: `This looks like it pays ${billName(b)}, which still owes ${money(b.balance_due)}.`,
    button: payBillButton(b),
  };
}

/** "Pay this bill ($268.00)" when the line is the whole balance, "Pay $150.00 of this bill" when it is part (decision 3). */
export function payBillButton(b: Pick<MoneyOutBill, "pay_amount" | "pays_in_full">): string {
  return b.pays_in_full ? `Pay this bill (${money(b.pay_amount)})` : `Pay ${money(b.pay_amount)} of this bill`;
}

/**
 * What ticking these recorded payments means against the line (decision 4), and whether Match may go.
 *   equal                       -> Match
 *   bank more, within 10%       -> "Match and book the $7.77 fee"
 *   bank less than ONE payment  -> "Change the payment to $262.64 and match"
 *   anything else               -> say why, no button
 */
export const FEE_SHARE_MAX = 0.1;
export function paymentSelectionWords(selected: number, lineAmount: number, count: number): { text: string; button: string | null; changeTo: number | null } {
  const gap = Number((lineAmount - selected).toFixed(2));
  if (count === 0) return { text: "Tick the payment this line is.", button: null, changeTo: null };
  if (Math.abs(gap) < 0.005) {
    return { text: `Selected ${money(selected)}: matches this line.`, button: count > 1 ? `Match to ${count} bill payments` : "Match to the bill payment", changeTo: null };
  }
  if (gap > 0 && gap <= selected * FEE_SHARE_MAX) {
    return { text: `Selected ${money(selected)}: the bank took ${money(gap)} more. The difference is booked as a bank fee.`, button: `Match and book the ${money(gap)} fee`, changeTo: null };
  }
  if (gap > 0) {
    return { text: `Selected ${money(selected)}: this line is ${money(gap)} more, too much for a bank fee. Tick the rest of what it paid.`, button: null, changeTo: null };
  }
  if (count === 1) {
    return { text: `This line (${money(lineAmount)}) is ${money(-gap)} less than the payment you recorded (${money(selected)}).`, button: `Change the payment to ${money(lineAmount)} and match`, changeTo: Number(lineAmount.toFixed(2)) };
  }
  return { text: `Selected ${money(selected)}: ${money(-gap)} more than this line. Untick a payment.`, button: null, changeTo: null };
}

/** The matched box's title (mockup row 4). */
export function moneyOutMatchedTitle(matched: NonNullable<MoneyOutData["matched"]>): string {
  if (matched.kind === "receipt") {
    const r = matched.receipts[0];
    return `Matched: the ${r?.vendor_name ? `${r.vendor_name} ` : ""}receipt you booked${r ? ` ${usDate(r.posted_date)}` : ""}`;
  }
  const rows = matched.bill_payments;
  const fee = matched.fee > 0.004 ? ` (${money(matched.fee)} bank fee)` : "";
  if (rows.length > 1) return `Matched: ${rows.length} bill payments${fee}`;
  const p = rows[0];
  if (!p) return "Matched";
  return `Matched: the payment of ${billName(p)}${fee}`;
}

/** One line under the matched title for a payment the match itself recorded (decision 5 says so before Undo). */
export function madeByMatchWords(p: MoneyOutPayment): string | null {
  return p.created_by_match ? "This payment was recorded from this bank line. Undo match removes it and the bill is open again." : null;
}

/** The Bills window's chip beside a payment (mockup row 5; decision 7: the bank's date shows here). */
export function bankChipWords(bankLine?: { posted_date: string; description?: string | null } | null): { text: string; seen: boolean } {
  if (!bankLine) return { text: "Bank: not seen yet", seen: false };
  const words = String(bankLine.description || "").trim();
  const short = words.length > 28 ? `${words.slice(0, 28).trim()}…` : words;
  return { text: `Bank: ${short ? `${short}, ` : ""}${usDate(bankLine.posted_date)}, matched`, seen: true };
}

/** The Inbox row's button when the line carries a match hint (decision 6). */
export const INBOX_MATCH_BUTTON = "Match";
export const INBOX_MATCH_TITLE = "Open this line and match it to what is already in your books";
/** When STELLA is sure (Brandon 8 Dec 2026): Match is one press on the row, with Undo right after; unsure lines open the window. */
export const INBOX_ONE_CLICK_TITLE = "STELLA is sure which of your books this is. One press matches it; Undo comes right after.";
export const INBOX_MATCHING = "Matching…";
export const inboxMatchedWords = (description: string | null | undefined, left: string) => `Matched "${description || "that line"}" to what is already in your books. ${left}`;
export const INBOX_UNDO_MATCH = "Undo";
export const INBOX_UNMATCHING = "Putting it back…";
export const inboxUnmatchedWords = (description: string | null | undefined) => `"${description || "That line"}" is back in your inbox, not matched.`;
export type OneClickBody =
  | { bill_payment_ids: string[] }
  | { receipt_transaction_id: string }
  | { pay_bill: { bill_id: string } };
/**
 * The body of the one-press Match: what STELLA's own best match says (the same body the window's best-match button sends).
 * null = STELLA has no single best match, so the press opens the window as before. PURE.
 */
export function oneClickMatchBody(best: MoneyOutBest | null | undefined): OneClickBody | null {
  if (!best) return null;
  if (best.kind === "bill_payment") return best.bill_payment_ids?.length ? { bill_payment_ids: best.bill_payment_ids } : null;
  if (best.kind === "receipt") return best.receipt_transaction_id ? { receipt_transaction_id: best.receipt_transaction_id } : null;
  if (best.kind === "pay_bill") return best.bill_id ? { pay_bill: { bill_id: best.bill_id } } : null;
  return null;
}
