// CoaPicker — THE category / account picker (7 Dec 2026): a box you type in, a list that narrows as you type.
//
// Brandon, 7 Dec: "I should be able to type fuel and it should pull that up ... I don't have to scroll."
// Moved here from StellaLedgerInboxPage (CoaCombobox) so Record a bill's "what it is for", Record
// income/expense, a transaction's Account, split lines, recurring bills, receipts and the Ledger Inbox all use
// the one box. The matching rule (name, number, plain synonyms) is coaSearch.ts. Arrow keys + Enter pick,
// Escape closes. On a phone: 16px text so iOS does not zoom, 44px choices.
import { useEffect, useMemo, useState } from "react";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { STELLA_RASPBERRY, STELLA_PETAL } from "./stellaTheme";
import { accountLabel, searchAccounts, type PickAccount } from "./coaSearch";

export function CoaPicker({
  accounts, value, onChange, preferredType, disabled, placeholder = "Search categories… (try fuel, rent, payroll)",
  emptyLabel, width, inputStyle, ariaLabel = "Search categories", dataTour,
}: {
  accounts: PickAccount[];
  value: string;
  onChange: (id: string) => void;
  /** "expense" | "revenue": that kind is listed first, under its own small header. */
  preferredType?: string | null;
  disabled?: boolean;
  placeholder?: string;
  /** When set, the list starts with this choice (e.g. "Uncategorized") that clears the pick. */
  emptyLabel?: string;
  width?: number | string;
  /** The page's own text-box look (a form field or a compact table box). */
  inputStyle?: React.CSSProperties;
  ariaLabel?: string;
  dataTour?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hi, setHi] = useState(0);
  const { isPhone } = useBreakpoint();
  const selected = accounts.find((a) => a.coa_account_id === value) || null;
  const { matches, preferredCount } = useMemo(() => searchAccounts(accounts, query, preferredType), [accounts, query, preferredType]);
  const hasEmpty = !!emptyLabel && !query.trim();
  const rows: Array<PickAccount | null> = hasEmpty ? [null, ...matches] : matches;
  useEffect(() => { setHi(0); }, [query, open]);

  function pick(a: PickAccount | null) {
    onChange(a ? a.coa_account_id : "");
    setQuery("");
    setOpen(false);
  }
  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open && (e.key === "ArrowDown" || e.key === "Enter")) { setOpen(true); e.preventDefault(); return; }
    if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(h + 1, rows.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); if (rows.length) pick(rows[hi] ?? null); }
    else if (e.key === "Escape") { setQuery(""); setOpen(false); }
  }
  const groupHeader = (text: string) => (
    <div style={{ padding: "5px 10px 2px", fontSize: 10, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: 0.4 }}>{text}</div>
  );
  const offset = hasEmpty ? 1 : 0;
  const prefHeader = preferredType === "revenue" ? "Income" : "Expenses";
  const optStyle = (active: boolean, chosen: boolean): React.CSSProperties => ({
    display: "block", width: "100%", textAlign: "left", padding: isPhone ? "12px 12px" : "7px 10px",
    fontSize: isPhone ? 15 : 12, color: "#0B1C24", border: 0, cursor: "pointer", minHeight: isPhone ? 44 : undefined,
    background: active ? "#FDF1F7" : "transparent", fontWeight: chosen ? 700 : 500,
  });

  return (
    <div
      data-tour={dataTour}
      style={{ position: "relative", width: width ?? "100%" }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) { setQuery(""); setOpen(false); } }}
    >
      <input
        role="combobox"
        aria-expanded={open}
        aria-label={ariaLabel}
        value={open ? query : selected ? accountLabel(selected) : ""}
        placeholder={selected ? accountLabel(selected) : placeholder}
        onChange={(e) => { setQuery(e.target.value); if (!open) setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        disabled={disabled}
        style={{
          width: "100%", boxSizing: "border-box", color: "#0B1C24", background: "#fff", borderRadius: 6,
          padding: isPhone ? "10px 12px" : "8px 10px", fontSize: isPhone ? 16 : 13,
          border: `1px solid ${open ? STELLA_RASPBERRY : STELLA_PETAL}`,
          ...inputStyle,
          ...(isPhone ? { fontSize: 16 } : {}),
        }}
      />
      {open && (
        <div role="listbox" style={{
          position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, minWidth: 220, zIndex: 60,
          maxHeight: isPhone ? 300 : 260, overflowY: "auto", background: "#fff",
          border: `1px solid ${STELLA_PETAL}`, borderRadius: 8, boxShadow: "0 8px 24px rgba(11,28,36,0.14)",
        }}>
          {/* Codex money-loop r3 (9 Dec 2026): the list opened full and was scanned; it narrows as you type, and says so. */}
          <div data-coa-hint style={{ position: "sticky", top: 0, background: "#F8FAFC", padding: "5px 10px", fontSize: 11, color: "#475569", borderBottom: `1px solid ${STELLA_PETAL}` }}>
            {query.trim() ? `${matches.length} match${matches.length === 1 ? "" : "es"} for "${query.trim()}"` : "Type to narrow the list (try veh, fuel, rent)."}
          </div>
          {hasEmpty && (
            <button type="button" tabIndex={-1} role="option" aria-selected={!value}
              onMouseDown={(e) => { e.preventDefault(); pick(null); }} onMouseEnter={() => setHi(0)}
              style={optStyle(hi === 0, !value)}>{emptyLabel}</button>
          )}
          {matches.length === 0 ? (
            <div style={{ padding: "8px 10px", fontSize: 12, color: "#64748B" }}>
              Nothing matches "{query}". Try one word, like fuel, rent or payroll.
            </div>
          ) : matches.map((a, i) => (
            <div key={a.coa_account_id}>
              {i === 0 && preferredCount > 0 && groupHeader(prefHeader)}
              {i === preferredCount && preferredType && groupHeader("Other categories")}
              <button type="button" tabIndex={-1} role="option" aria-selected={a.coa_account_id === value}
                onMouseDown={(e) => { e.preventDefault(); pick(a); }} onMouseEnter={() => setHi(i + offset)}
                style={optStyle(i + offset === hi, a.coa_account_id === value)}>{accountLabel(a)}</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
