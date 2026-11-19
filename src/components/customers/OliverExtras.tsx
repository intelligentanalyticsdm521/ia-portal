// OliverExtras — "For OLIVER", the colored box at the bottom of the shared add drawer
// (scope 3.5, approved Question 5): Payment terms, PO number, Tax exempt (asks for the
// certificate number) and, for a business, the placeholder tick. All four already live
// on the billing profile and the record; the drawer only fills them at create.
// Gate code and access notes are per location (LocationRows).
import { addInputCls, addLabelCls, addGroupHeadCls } from "./ContactPointRows";
import { PAYMENT_TERMS, type AddCustomerState } from "../../lib/customers/addCustomerModel";

export function OliverExtras({ state, onChange, accent, accentBg }: {
  state: AddCustomerState; onChange: (patch: Partial<AddCustomerState>) => void; accent: string; accentBg: string;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-[10px] border p-2.5" style={{ borderColor: accent, background: accentBg }} data-testid="add-oliver-extras">
      <div className={addGroupHeadCls} style={{ color: accent }}>
        <span>For OLIVER</span>
        <span className="rounded px-2 py-px text-[11.5px] font-extrabold tracking-wider text-white" style={{ background: accent }}>OLIVER</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className={addLabelCls}>Payment terms
          <select className={addInputCls} data-testid="add-payment-terms" value={state.paymentTerms} onChange={(e) => onChange({ paymentTerms: e.target.value })}>
            {PAYMENT_TERMS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </label>
        <label className={addLabelCls}>PO number
          <input className={addInputCls} data-testid="add-po-number" placeholder="Optional" value={state.poNumber} onChange={(e) => onChange({ poNumber: e.target.value })} />
        </label>
      </div>
      <label className="flex items-center gap-2 text-[12.5px] text-slate-800">
        <input type="checkbox" data-testid="add-tax-exempt" checked={state.taxExempt} onChange={(e) => onChange({ taxExempt: e.target.checked })} /> Tax exempt (asks for the certificate number)
      </label>
      {state.taxExempt && (
        <label className={addLabelCls}>Certificate number
          <input className={addInputCls} data-testid="add-tax-certificate" value={state.taxCertificate} onChange={(e) => onChange({ taxCertificate: e.target.value })} />
        </label>
      )}
      {state.type === "business" && (
        <label className="flex items-center gap-2 text-[12.5px] text-slate-800">
          <input type="checkbox" data-testid="add-placeholder" checked={state.placeholder} onChange={(e) => onChange({ placeholder: e.target.checked })} /> I do not have their real details yet (placeholder)
        </label>
      )}
    </div>
  );
}
