// RecordPaymentWindow — record a payment taken outside the card system (28 Nov 2026).
//
// One window for both doors:
//   Billing > Payments > "+ Record payment"            pick the invoice here
//   Billing > Invoices > an invoice > "Mark as paid"   the invoice is fixed (G1 decision: the two browser
//                                                      prompt boxes are gone, BASE-10)
// It was a hand-built side drawer on the Payments page (ManualPaymentDrawer). Side panels are retired
// (section 1.1 of DESIGN_DECISIONS_FROM_EXISTING_STRUCTURES_2026-11-28), so it is the standard record
// window now. Every field the drawer had is here (Gate D list in test/record-payment-window-parity.test.mjs):
// the note, Invoice picker with its empty line, the picked invoice's summary, Amount with Pay in full,
// Method (5), Date received, Note, Cancel, Record payment, the error line. Added: Check number (decision 8)
// and the never-sent line on a draft (decision 10).
import { useEffect, useState } from "react";
import { IadmModal } from "../IadmModal";
import { RecordWindowFooter } from "../RecordWindowFooter";
import { loadOpenInvoices, todayForDateBox, type OpenInvoiceOption } from "../../lib/oliver/openInvoices";
import { PAYMENT_METHODS, RECORD_PAYMENT_WORDS as W, recordedWords, referenceLabel } from "../../lib/oliver/recordPaymentWords";

export interface RecordPaymentInvoice {
  id: string;
  invoice_number: string;
  customer_name?: string | null;
  total: number;
  balance_due: number;
  status?: string;
}

const fmtMoney = (n: number) => `$${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const field: React.CSSProperties = { width: "100%", padding: "8px 10px", fontSize: 13, border: "1px solid rgba(45,156,219,0.28)", borderRadius: 6, background: "#fff", color: "#0B1C24", minHeight: 36 };
const cap: React.CSSProperties = { display: "block", fontSize: 11, fontWeight: 600, color: "#5A7A8A", marginBottom: 4 };

export function RecordPaymentWindow({ onClose, onRecorded, api, invoice }: {
  onClose: () => void;
  onRecorded: (msg: string) => void;
  api: { get: <T>(p: string) => Promise<T>; post: <T>(p: string, body?: unknown) => Promise<T> };
  /** Opened from an invoice: the invoice is fixed and the amount starts at what it owes. */
  invoice?: RecordPaymentInvoice | null;
}) {
  const locked = !!invoice;
  const [invoices, setInvoices] = useState<OpenInvoiceOption[]>([]);
  const [invoiceId, setInvoiceId] = useState<string>(invoice?.id || "");
  const [amount, setAmount] = useState<string>(invoice ? Number(invoice.balance_due || 0).toFixed(2) : "");
  const [method, setMethod] = useState<string>("check");
  const [reference, setReference] = useState<string>("");
  const [paidAt, setPaidAt] = useState<string>(todayForDateBox());
  const [note, setNote] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (locked) return;
    (async () => {
      try {
        // Every sent invoice that still owes money, in the list's own shape
        // (D-RECORD-PAYMENT-NO-OPEN-INVOICES, lib/oliver/openInvoices.ts).
        setInvoices(await loadOpenInvoices((p) => api.get<Array<Record<string, unknown>>>(p)));
      } catch {
        setInvoices([]);
      }
    })();
  }, [api, locked]);

  const picked = invoices.find((i) => i.id === invoiceId);
  const selected = invoice
    ? { invoice_number: invoice.invoice_number, customer_name: invoice.customer_name || null, total: invoice.total, balance_due: invoice.balance_due }
    : picked || null;
  const ref = referenceLabel(method);
  const typed = !!(note.trim() || reference.trim() || (!locked && (invoiceId || amount)));

  async function submit(): Promise<boolean> {
    if (!invoiceId) { setErr("Pick the invoice this payment is for."); return false; }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) { setErr("Enter an amount above $0.00."); return false; }
    setErr(null);
    setSaving(true);
    try {
      const res = await api.post<{ amount: number; invoice_status: string; invoice_balance: number }>("/payments/manual", {
        invoice_id: invoiceId,
        amount: amt,
        method,
        reference: reference.trim() || undefined,
        paid_at: paidAt ? new Date(paidAt + "T12:00:00").toISOString() : undefined,
        note: note.trim() || undefined,
      });
      onRecorded(recordedWords(res, method, reference));
      return true;
    } catch (e) {
      setErr(e instanceof Error ? e.message : "The payment could not be recorded. Please try again.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  return (
    <IadmModal
      open
      onClose={onClose}
      product="oliver"
      size="info"
      z={60}
      eyebrow={selected ? `OLIVER · ${selected.invoice_number}` : "OLIVER"}
      title={W.title}
      subtitle={selected ? `${selected.customer_name || "No customer"} · Balance due ${fmtMoney(selected.balance_due)}` : "A payment that did not come through the card system"}
      dirty={typed && !saving}
      onSaveBeforeClose={submit}
      footer={
        <RecordWindowFooter product="oliver" actions={[
          { key: "save", label: saving ? W.saving : W.save, tone: "accent", onClick: () => void submit(), disabled: saving || !invoiceId || !amount, tour: "record-payment-save" },
          { key: "cancel", label: W.cancel, closes: true, disabled: saving },
        ]} />
      }
    >
      <div data-tour="record-payment-window" style={{ padding: "20px 24px", display: "grid", gap: 16 }}>
        <div style={{ fontSize: 12, color: "#5A7A8A", lineHeight: 1.5, padding: 10, background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 6 }}>{W.intro}</div>

        {invoice?.status === "draft" && (
          <div data-tour="record-payment-draft-warning" style={{ fontSize: 12, color: "#92400E", lineHeight: 1.5, padding: 10, background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 6 }}>{W.draftWarning}</div>
        )}

        {/* One row if it fits, else one column: two equal columns that drop to one under 520px each. */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))", gap: 16, alignItems: "start" }}>
          <div style={{ display: "grid", gap: 14 }}>
            {!locked && (
              <label style={{ display: "block" }}>
                <span style={cap}>Invoice</span>
                <select data-tour="record-payment-invoice" style={field} value={invoiceId} onChange={(e) => setInvoiceId(e.target.value)}>
                  <option value="">{W.pickInvoice}</option>
                  {invoices.map((i) => (
                    <option key={i.id} value={i.id}>{i.invoice_number}: {i.customer_name || "(no customer)"} {"·"} {fmtMoney(i.balance_due)} due</option>
                  ))}
                </select>
                {!invoices.length && <div style={{ fontSize: 11, color: "#5A7A8A", marginTop: 6 }}>{W.noneOpen}</div>}
              </label>
            )}

            {selected && (
              <div data-tour="record-payment-summary" style={{ padding: 10, background: "#F0F9FF", border: "1px solid #BAE6FD", borderRadius: 8, fontSize: 12 }}>
                <div style={{ color: "#0B1C24" }}>{selected.invoice_number}: {selected.customer_name || "(no customer)"}</div>
                <div style={{ color: "#5A7A8A", marginTop: 4 }}>
                  Total {fmtMoney(selected.total)} {"·"} Balance due <strong style={{ color: "#B91C1C" }}>{fmtMoney(selected.balance_due)}</strong>
                </div>
              </div>
            )}

            <label style={{ display: "block" }}>
              <span style={cap}>Amount (USD)</span>
              <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <span style={{ color: "#5A7A8A" }}>$</span>
                <input data-tour="record-payment-amount" type="number" min="0.01" step="0.01" inputMode="decimal"
                  placeholder={selected ? Number(selected.balance_due).toFixed(2) : "0.00"}
                  style={{ ...field, flex: "1 1 140px", width: "auto" }} value={amount} onChange={(e) => setAmount(e.target.value)} />
                {selected && (
                  <button type="button" onClick={() => setAmount(Number(selected.balance_due).toFixed(2))}
                    style={{ padding: "7px 10px", minHeight: 36, fontSize: 11, fontWeight: 600, borderRadius: 6, border: "1px solid #1A7DB5", background: "#fff", color: "#1A7DB5", cursor: "pointer" }}>
                    {W.payInFull}
                  </button>
                )}
              </div>
            </label>
          </div>

          <div style={{ display: "grid", gap: 14 }}>
            <label style={{ display: "block" }}>
              <span style={cap}>Method</span>
              <select data-tour="record-payment-method" style={field} value={method} onChange={(e) => setMethod(e.target.value)}>
                {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </label>

            <label style={{ display: "block" }}>
              <span style={cap}>{ref.label}</span>
              <input data-tour="record-payment-reference" style={field} maxLength={60} placeholder={ref.placeholder} value={reference} onChange={(e) => setReference(e.target.value)} />
            </label>

            <label style={{ display: "block" }}>
              <span style={cap}>Date received</span>
              <input data-tour="record-payment-date" type="date" style={field} value={paidAt} onChange={(e) => setPaidAt(e.target.value)} />
            </label>

            <label style={{ display: "block" }}>
              <span style={cap}>Note (optional)</span>
              <textarea rows={2} style={{ ...field, resize: "vertical" }} placeholder="Deposited 5/12" value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
          </div>
        </div>

        {err && <div role="alert" style={{ padding: 10, fontSize: 12, background: "#FEF2F2", color: "#991B1B", border: "1px solid #FECACA", borderRadius: 6 }}>{err}</div>}
      </div>
    </IadmModal>
  );
}

export default RecordPaymentWindow;
