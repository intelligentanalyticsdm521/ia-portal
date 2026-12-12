// BulkBar — "N selected", what can be done to them, and Clear (BASE-16,
// 28 Nov 2026). OLIVER Invoices' bar is the reference: a light-blue card in the
// page flow, above the list. Never sticky over the list (the no-overlap rule).
// Nothing shows while nothing is ticked, unless the page is in a selection mode
// of its own (Ledger > Inbox > Bulk assign, 29 Nov 2026): then the bar is there
// to pick with, "Nothing selected yet", and `hint` says how to pick. The hint sits
// under the row in BOTH states, so the first tick never moves the list under the
// pointer (found clicking 29 Nov: the second tick landed on the wrong line).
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
  /** A page with its own selection mode: the bar shows at 0, "Nothing selected yet". Without it the bar hides at 0. */
  selecting?: boolean;
  /** How to pick: a grey line under the row, the same with or without a tick. */
  hint?: ReactNode;
  /** Lines under the bar's row: what an action will leave out, its answer, its question. */
  below?: ReactNode;
}

export function BulkBar({ count, detail, onClear, clearTitle = "Untick every row", children, selecting, hint, below }: Props) {
  if (count <= 0 && !selecting) return null;
  const none = count <= 0;
  return (
    <div className="card" data-bulk-bar="" style={{ background: "#E8F4FB", border: "1px solid rgba(45,156,219,0.3)", marginBottom: 8, padding: "10px 14px", borderRadius: 9 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div style={{ fontSize: 12, color: brandColor("#0C4A60") }}>
          {none ? <strong>Nothing selected yet</strong> : <><strong>{count}</strong> selected</>}
          {detail && <span style={{ color: "#5A7A8A", marginLeft: 8 }}>{detail}</span>}
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          {!none && <Button variant="secondary" onClick={onClear} title={clearTitle}>Clear</Button>}
          {children}
        </div>
      </div>
      {hint != null && <div style={{ fontSize: 11, color: "#5A7A8A", marginTop: 6, lineHeight: 1.5 }}>{hint}</div>}
      {below}
    </div>
  );
}
