// MatchMoneyOut — the money-out sections of the Match box (G1, 28 Nov 2026).
//
// Lives INSIDE the Match box of the Ledger line's record window (MatchPanel.tsx); the base structure is
// unchanged: a title question, the answer, a tick list with a running total, "Undo match".
// Cleared by Brandon 28 Nov 2026 (RR-s5.1, all 10 answers as recommended):
//   1  the best match is shown at once, as payroll's is
//   2  title "Already in your books?" with the four section questions
//   3  "Pay this bill" from the line
//   4  the deposits' 10% fee rule; "Change the payment to $X and match" when the bank took less
//   5  Undo removes a payment the match made, and the box says so before Undo is pressed
// Words: matchMoneyOutWords.ts. Server: oliver-api routes/stellaMatch.js (money_out).
import { useMemo, useState } from "react";
import { STELLA_API_BASE } from "../../lib/stellaApi";
import { STELLA_RASPBERRY, STELLA_PETAL } from "./StellaShell";
import {
  MONEY_OUT_WORDS, bestWords, chipWords, payBillButton, paymentSelectionWords, usDate, moneyOutMatchedTitle, madeByMatchWords,
  type MoneyOutData, type MoneyOutChip, type MoneyOutPayment, type MoneyOutReceipt,
} from "./matchMoneyOutWords";

const money = (n: number) => `$${Math.abs(Number(n || 0)).toFixed(2)}`;
const accent: React.CSSProperties = { fontSize: 12, fontWeight: 600, padding: "7px 12px", borderRadius: 6, border: `1px solid ${STELLA_RASPBERRY}`, background: STELLA_RASPBERRY, color: "#fff", cursor: "pointer" };
const ghost: React.CSSProperties = { fontSize: 12, fontWeight: 600, padding: "7px 12px", borderRadius: 6, border: `1px solid ${STELLA_PETAL}`, background: "#fff", color: "#0B1C24", cursor: "pointer" };
const sectionTitle: React.CSSProperties = { fontSize: 12, fontWeight: 600, color: "#0B1C24", marginTop: 6 };
const rowStyle: React.CSSProperties = { display: "flex", alignItems: "center", gap: 10, padding: "7px 0", borderBottom: `1px solid ${STELLA_PETAL}`, flexWrap: "wrap" };

function Chips({ chips }: { chips?: MoneyOutChip[] }) {
  if (!chips?.length) return null;
  return (
    <span style={{ display: "inline-flex", gap: 4, flexWrap: "wrap" }}>
      {chips.map((c) => (
        <span key={c} data-chip={c} style={{
          fontSize: 10, fontWeight: 600, padding: "2px 7px", borderRadius: 99,
          background: c === "other_account" ? "#FFFBEB" : "#ECFDF5", color: c === "other_account" ? "#92400E" : "#047857",
          border: `1px solid ${c === "other_account" ? "#FDE68A" : "#A7F3D0"}`,
        }}>{chipWords(c)}</span>
      ))}
    </span>
  );
}

/** The stored picture of a booked receipt (the same address the Receipts page shows it from). */
function ReceiptPicture({ r }: { r: MoneyOutReceipt }) {
  if (!r.receipt_id) return null;
  const src = `${STELLA_API_BASE}/ledger/receipts/${r.receipt_id}/file`;
  if (String(r.content_type || "").includes("pdf")) {
    return <a href={src} target="_blank" rel="noreferrer" style={{ fontSize: 11, color: STELLA_RASPBERRY }}>Open the receipt{r.file_name ? ` (${r.file_name})` : ""}</a>;
  }
  return (
    <img src={src} alt={`Receipt${r.vendor_name ? ` from ${r.vendor_name}` : ""}`} data-tour="stella-match-receipt-picture"
      style={{ maxHeight: 140, maxWidth: 200, objectFit: "contain", border: `1px solid ${STELLA_PETAL}`, borderRadius: 6, background: "#FFF8FB" }}
      onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
  );
}

/** A line that is already matched to a bill payment or a receipt: what it is, and Undo. */
export function MoneyOutMatched({ matched, busy, onUndo, done, err }: {
  matched: NonNullable<MoneyOutData["matched"]>; busy: boolean; onUndo: () => void; done: string | null; err: string | null;
}) {
  return (
    <div data-tour="stella-match-box" data-match-kind={matched.kind}
      style={{ border: `1px solid ${STELLA_RASPBERRY}`, background: "#FDF1F7", borderRadius: 8, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: "#0B1C24", flex: 1, minWidth: 200 }}>{moneyOutMatchedTitle(matched)}</span>
        <button type="button" data-tour="stella-match-undo" onClick={onUndo} disabled={busy} style={ghost}>{busy ? "Working…" : MONEY_OUT_WORDS.undo}</button>
      </div>
      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {matched.bill_payments.map((p) => (
          <li key={p.bill_payment_id} style={rowStyle}>
            <span style={{ fontSize: 11, color: "#5A7A8A", width: 78, flexShrink: 0 }}>{usDate(p.paid_on)}</span>
            <span style={{ fontSize: 12, color: "#0B1C24", flex: 1, minWidth: 160 }}>
              {p.vendor_name || "Supplier"}{p.bill_number ? ` · bill ${p.bill_number}` : ""}{p.reference ? ` · ${p.reference}` : ""}
              {typeof p.still_owed === "number" && p.still_owed > 0.004 ? <span style={{ color: "#5A7A8A" }}> {"·"} still owed {money(p.still_owed)}</span> : null}
            </span>
            <span style={{ fontSize: 12, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{money(p.amount)}</span>
            {madeByMatchWords(p) && <span style={{ flexBasis: "100%", fontSize: 11, color: "#5A7A8A" }}>{madeByMatchWords(p)}</span>}
          </li>
        ))}
        {matched.receipts.map((r) => (
          <li key={r.transaction_id} style={rowStyle}>
            <span style={{ fontSize: 11, color: "#5A7A8A", width: 78, flexShrink: 0 }}>{usDate(r.posted_date)}</span>
            <span style={{ fontSize: 12, color: "#0B1C24", flex: 1, minWidth: 160 }}>{r.vendor_name || r.description || "Receipt"}{r.account_name ? <span style={{ color: "#5A7A8A" }}> {"·"} {r.account_name}</span> : null}</span>
            <span style={{ fontSize: 12, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{money(r.amount)}</span>
            <span style={{ flexBasis: "100%" }}><ReceiptPicture r={r} /></span>
          </li>
        ))}
      </ul>
      {done && !err && <div style={{ fontSize: 12, color: "#047857" }}>{"✓"} {done}</div>}
      {err && <div style={{ fontSize: 12, color: "#B91C1C" }}>{err}</div>}
    </div>
  );
}

export type MoneyOutSend =
  | { bill_payment_ids: string[]; change_payment_to?: number }
  | { receipt_transaction_id: string }
  | { pay_bill: { bill_id: string } };

/**
 * The sections of a money-out line that is not matched yet. `children` is the reimbursement section the
 * box always had ("A reimbursement to you?"), shown as the fourth question, unchanged.
 */
export function MoneyOutSections({ data, amount, busy, onSend, children }: {
  data: MoneyOutData; amount: number; busy: boolean; onSend: (body: MoneyOutSend) => void; children?: React.ReactNode;
}) {
  const [notThis, setNotThis] = useState(false);
  const best = notThis ? null : data.best;
  const bestW = best ? bestWords(best, data) : null;
  const nothingFound = !data.bill_payments.length && !data.open_bills.length && !data.receipts.length;
  const [others, setOthers] = useState(false);
  const showOthers = others || !bestW;
  const [picked, setPicked] = useState<Set<string>>(() => new Set(data.best?.kind === "bill_payment" ? data.best.bill_payment_ids : []));
  const pickedRows = useMemo(() => data.bill_payments.filter((p) => picked.has(p.bill_payment_id)), [data, picked]);
  const selected = useMemo(() => Number(pickedRows.reduce((s, p) => s + Number(p.amount), 0).toFixed(2)), [pickedRows]);
  const sel = paymentSelectionWords(selected, amount, pickedRows.length);
  const bestReceipt = best?.kind === "receipt" ? data.receipts.find((r) => r.transaction_id === best.receipt_transaction_id) : null;

  const sendBest = () => {
    if (!best) return;
    if (best.kind === "bill_payment") onSend({ bill_payment_ids: best.bill_payment_ids });
    else if (best.kind === "receipt") onSend({ receipt_transaction_id: best.receipt_transaction_id });
    else onSend({ pay_bill: { bill_id: best.bill_id } });
  };

  const paymentRow = (p: MoneyOutPayment) => (
    <li key={p.bill_payment_id} style={rowStyle}>
      <input type="checkbox" aria-label={`${p.vendor_name || "Supplier"} ${money(p.amount)}`} checked={picked.has(p.bill_payment_id)} disabled={busy}
        onChange={(e) => { const next = new Set(picked); if (e.target.checked) next.add(p.bill_payment_id); else next.delete(p.bill_payment_id); setPicked(next); }} />
      <span style={{ fontSize: 11, color: "#5A7A8A", width: 78, flexShrink: 0 }}>{usDate(p.paid_on)}</span>
      <span style={{ fontSize: 12, color: "#0B1C24", flex: 1, minWidth: 160 }}>
        {p.vendor_name || "Supplier"}{p.bill_number ? ` · bill ${p.bill_number}` : ""}{p.reference ? ` · ${p.reference}` : ""}
        {p.account_name ? <span style={{ color: "#5A7A8A" }}> {"·"} from {p.account_name}</span> : null}
      </span>
      <Chips chips={p.chips} />
      <span style={{ fontSize: 12, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{money(p.amount)}</span>
    </li>
  );

  return (
    <>
      {bestW && best && (
        <div data-tour="stella-match-best" data-match-kind={best.kind}
          style={{ display: "flex", flexDirection: "column", gap: 8, background: "#FDF1F7", border: `1px solid ${STELLA_PETAL}`, borderRadius: 8, padding: "10px 12px" }}>
          <span style={{ fontSize: 12, color: "#0B1C24", lineHeight: 1.5 }}>{bestW.lead}</span>
          <Chips chips={best.chips} />
          {bestReceipt && <ReceiptPicture r={bestReceipt} />}
          <span style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button type="button" data-tour="stella-match-best-go" onClick={sendBest} disabled={busy} style={accent}>{busy ? "Matching…" : bestW.button}</button>
            <button type="button" data-tour="stella-match-others" onClick={() => setOthers((v) => !v)} disabled={busy} style={ghost}>{others ? MONEY_OUT_WORDS.hideOthers : MONEY_OUT_WORDS.seeOthers}</button>
            <button type="button" onClick={() => { setNotThis(true); setOthers(true); setPicked(new Set()); }} disabled={busy} style={ghost}>{MONEY_OUT_WORDS.notThis}</button>
          </span>
        </div>
      )}

      {showOthers && (
        <div data-tour="stella-match-sections" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {nothingFound && <div style={{ fontSize: 12, color: "#5A7A8A" }}>{MONEY_OUT_WORDS.nothing}</div>}

          {data.bill_payments.length > 0 && (
            <>
              <div style={sectionTitle}>{MONEY_OUT_WORDS.sections.billPayments}</div>
              <ul style={{ listStyle: "none", margin: 0, padding: 0, maxHeight: 200, overflowY: "auto" }}>{data.bill_payments.map(paymentRow)}</ul>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <span data-tour="stella-match-out-sum" style={{ fontSize: 12, color: sel.button ? "#047857" : "#5A7A8A", fontWeight: sel.button ? 600 : 400, flex: 1, minWidth: 200 }}>{sel.text}</span>
                {sel.button && (
                  <button type="button" data-tour="stella-match-out-go" disabled={busy} style={accent}
                    onClick={() => onSend({ bill_payment_ids: pickedRows.map((p) => p.bill_payment_id), ...(sel.changeTo !== null ? { change_payment_to: sel.changeTo } : {}) })}>
                    {busy ? "Matching…" : sel.button}
                  </button>
                )}
              </div>
            </>
          )}

          {data.open_bills.length > 0 && (
            <>
              <div style={sectionTitle}>{MONEY_OUT_WORDS.sections.openBills}</div>
              <ul style={{ listStyle: "none", margin: 0, padding: 0, maxHeight: 200, overflowY: "auto" }}>
                {data.open_bills.map((b) => (
                  <li key={b.bill_id} style={rowStyle}>
                    <span style={{ fontSize: 11, color: "#5A7A8A", width: 78, flexShrink: 0 }}>{usDate(b.bill_date)}</span>
                    <span style={{ fontSize: 12, color: "#0B1C24", flex: 1, minWidth: 160 }}>
                      {b.vendor_name || "Supplier"}{b.bill_number ? ` · bill ${b.bill_number}` : ""}
                      <span style={{ color: "#5A7A8A" }}> {"·"} owes {money(b.balance_due)}</span>
                    </span>
                    <Chips chips={b.chips} />
                    <button type="button" data-tour="stella-match-pay-bill" disabled={busy} style={ghost} onClick={() => onSend({ pay_bill: { bill_id: b.bill_id } })}>{payBillButton(b)}</button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {data.receipts.length > 0 && (
            <>
              <div style={sectionTitle}>{MONEY_OUT_WORDS.sections.receipts}</div>
              <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {data.receipts.map((r) => (
                  <li key={r.transaction_id} style={rowStyle}>
                    <span style={{ fontSize: 11, color: "#5A7A8A", width: 78, flexShrink: 0 }}>{usDate(r.posted_date)}</span>
                    <span style={{ fontSize: 12, color: "#0B1C24", flex: 1, minWidth: 160 }}>{r.vendor_name || r.description || "Receipt"}{r.account_name ? <span style={{ color: "#5A7A8A" }}> {"·"} {r.account_name}</span> : null}</span>
                    <Chips chips={r.chips} />
                    <span style={{ fontSize: 12, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{money(r.amount)}</span>
                    <button type="button" data-tour="stella-match-receipt" disabled={busy} style={ghost} onClick={() => onSend({ receipt_transaction_id: r.transaction_id })}>Match to the receipt</button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {children}
        </div>
      )}
    </>
  );
}
