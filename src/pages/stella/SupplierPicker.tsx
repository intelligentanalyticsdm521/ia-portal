// SupplierPicker — the supplier search box on Record a bill (RR-s7.1, RR-s7.2; 28 Nov 2026).
//
// The search picker substructure, as New invoice's customer box: type to search, results with a second
// line, "+ New supplier" opens the full Add vendor window on top and comes back with the supplier picked.
// Rules and words: supplierPicker.ts. The add window is StellaVendorsPage's own (AddCounterpartyModal),
// so a supplier added here has every field one added under Vendors & Customers has.
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Plus, Search } from "lucide-react";
import { STELLA_RASPBERRY, STELLA_PETAL } from "./StellaShell";
import { AddCounterpartyModal } from "./StellaVendorsPage";
import { SUPPLIER_WORDS as W, newSupplierLabel, searchSuppliers, supplierOptions, type BillLite, type SupplierRow } from "./supplierPickerWords";

const inputS: React.CSSProperties = { width: "100%", padding: "9px 10px 9px 30px", fontSize: 13, color: "#0B1C24", border: "1px solid #CBD5E1", borderRadius: 6, background: "#fff", minHeight: 38 };
const groupHeadS: React.CSSProperties = { padding: "6px 12px", background: "#F8FAFC", fontSize: 10, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "#5A7A8A" };
const optS: React.CSSProperties = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "9px 12px", minHeight: 44, fontSize: 13, cursor: "pointer", width: "100%", background: "none", border: "none", textAlign: "left" };

export function SupplierPicker({ suppliers, bills, value, onChange, onCreated }: {
  suppliers: SupplierRow[];
  /** The bills already on the page, for each supplier's second line. */
  bills: BillLite[];
  value: string;
  onChange: (counterpartyId: string) => void;
  /** A supplier was added in the window on top: the page re-reads its list. */
  onCreated: (row: SupplierRow) => void;
}) {
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const wrap = useRef<HTMLDivElement | null>(null);
  const options = useMemo(() => supplierOptions(suppliers, bills), [suppliers, bills]);
  const found = useMemo(() => searchSuppliers(options, typed), [options, typed]);
  const picked = options.find((o) => o.id === value) || null;

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open]);

  const pick = (id: string) => { onChange(id); setOpen(false); setTyped(""); };

  if (picked) {
    return (
      <div data-tour="stella-bill-supplier" data-supplier-picked={picked.id}
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "8px 10px", border: `1px solid ${STELLA_PETAL}`, borderRadius: 6, background: "#FFF8FB", minHeight: 38 }}>
        <span style={{ minWidth: 0 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "#0B1C24" }}><Check size={13} color={STELLA_RASPBERRY} /> {picked.name}</span>
          <span style={{ display: "block", fontSize: 11, color: "#5A7A8A" }}>{picked.detail}</span>
        </span>
        <button type="button" onClick={() => { onChange(""); setOpen(true); }}
          style={{ fontSize: 12, fontWeight: 600, color: STELLA_RASPBERRY, background: "none", border: "none", cursor: "pointer", minHeight: 36, padding: "0 6px" }}>{W.change}</button>
      </div>
    );
  }

  return (
    <div ref={wrap} data-tour="stella-bill-supplier" style={{ position: "relative" }}>
      <Search size={14} color="#94A3B8" style={{ position: "absolute", left: 10, top: 12 }} />
      <input
        style={inputS}
        value={typed}
        placeholder={W.placeholder}
        aria-label={W.label}
        role="combobox"
        aria-expanded={open}
        onFocus={() => setOpen(true)}
        onChange={(e) => { setTyped(e.target.value); setOpen(true); }}
      />
      {open && (
        <div role="listbox" data-tour="stella-bill-supplier-results"
          style={{ position: "absolute", zIndex: 20, left: 0, right: 0, top: "calc(100% + 4px)", background: "#fff", border: "1px solid #CBD5E1", borderRadius: 8, boxShadow: "0 10px 28px rgba(11,28,36,0.16)", maxHeight: 320, overflowY: "auto" }}>
          {found.yours.length > 0 && <div style={groupHeadS}>{W.yours}</div>}
          {found.yours.map((o) => (
            <button key={o.id} type="button" role="option" aria-selected={false} style={optS} onClick={() => pick(o.id)}>
              <span style={{ minWidth: 0 }}>
                <span style={{ display: "block", fontWeight: 600, color: "#0B1C24" }}>{o.name}</span>
                <span style={{ display: "block", fontSize: 11, color: "#5A7A8A" }}>{o.detail}</span>
              </span>
            </button>
          ))}
          {found.bank.length > 0 && <div style={groupHeadS}>{W.bank}</div>}
          {found.bank.map((o) => (
            <button key={o.id} type="button" role="option" aria-selected={false} style={optS} onClick={() => pick(o.id)}>
              <span style={{ minWidth: 0 }}>
                <span style={{ display: "block", color: "#334155" }}>{o.name}</span>
                <span style={{ display: "block", fontSize: 11, color: "#5A7A8A" }}>{o.detail}</span>
              </span>
            </button>
          ))}
          {!found.yours.length && !found.bank.length && (
            <div style={{ padding: "10px 12px", fontSize: 12, color: "#5A7A8A" }}>{options.length ? W.none : W.noneYet}</div>
          )}
          <button type="button" data-tour="stella-bill-new-supplier" style={{ ...optS, color: "#047857", fontWeight: 600, borderTop: "1px solid #F1F5F9" }}
            onClick={() => { setOpen(false); setAdding(true); }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Plus size={13} /> {newSupplierLabel(typed).replace(/^\+ /, "")}</span>
          </button>
        </div>
      )}
      {adding && (
        <AddCounterpartyModal
          initialName={typed.trim()}
          onClose={() => setAdding(false)}
          onCreated={(row) => {
            setAdding(false);
            setTyped("");
            if (row?.counterparty_id) { onCreated(row); onChange(row.counterparty_id); }
          }}
        />
      )}
    </div>
  );
}

export default SupplierPicker;
