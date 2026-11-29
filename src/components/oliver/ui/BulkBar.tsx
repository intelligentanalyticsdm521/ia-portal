// BulkBar — "N selected", what can be done to them, and Clear (BASE-16,
// 28 Nov 2026). OLIVER Invoices' bar is the reference: a light-blue card in the
// page flow, above the list. Never sticky over the list (the no-overlap rule).
// Nothing shows while nothing is ticked.
import type { ReactNode } from "react";
import { Button } from "./Button";
import { brandColor } from "../../../config/brand";

interface Props {
  count: number;
  /** Grey words after the count ("(2 drafts · 1 sent)"). */
  detail?: ReactNode;
  onClear: () => void;
  clearTitle?: string;
  /** The bulk actions, primary last. */
  children?: ReactNode;
}

export function BulkBar({ count, detail, onClear, clearTitle = "Untick every row", children }: Props) {
  if (count <= 0) return null;
  return (
    <div className="card" data-bulk-bar="" style={{ background: "#E8F4FB", border: "1px solid rgba(45,156,219,0.3)", marginBottom: 8, padding: "10px 14px", borderRadius: 9 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div style={{ fontSize: 12, color: brandColor("#0C4A60") }}>
          <strong>{count}</strong> selected
          {detail && <span style={{ color: "#5A7A8A", marginLeft: 8 }}>{detail}</span>}
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={onClear} title={clearTitle}>Clear</Button>
          {children}
        </div>
      </div>
    </div>
  );
}
