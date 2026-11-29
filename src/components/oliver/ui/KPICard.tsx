// KPICard — THE number tile (BASE-17, 28 Nov 2026): one number with its label
// and an optional grey line under it. The markup is OLIVER Invoices' own
// (.stat-card / .stat-lbl / .stat-val / .stat-delta), so Invoices draws this
// with no change; .number-tile gives the same look outside .arion-page (STELLA),
// so Ledger's tiles can be this tile too. A tile may filter the list (onClick).
import type { CSSProperties, ReactNode } from "react";

interface Props {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  /** The number's colour when it is a warning (Overdue in amber). */
  valueColor?: string;
  /** A tile that filters the list: clicking it picks that filter. */
  onClick?: () => void;
  /** The filter this tile picks is the one showing. */
  active?: boolean;
  dataTour?: string;
  title?: string;
}

export function KPICard({ label, value, hint, valueColor, onClick, active, dataTour, title }: Props) {
  const style: CSSProperties | undefined = onClick
    ? { cursor: "pointer", textAlign: "left", width: "100%", font: "inherit", ...(active ? { boxShadow: "inset 0 0 0 2px #2D9CDB" } : null) }
    : undefined;
  const body = (
    <>
      <div className="stat-lbl">{label}</div>
      <div className="stat-val" style={valueColor ? { color: valueColor } : undefined}>{value}</div>
      {hint != null && hint !== "" && <div className="stat-delta neu">{hint}</div>}
    </>
  );
  return onClick ? (
    <button type="button" className="stat-card number-tile" data-tour={dataTour} title={title} onClick={onClick} aria-pressed={!!active} style={style}>
      {body}
    </button>
  ) : (
    <div className="stat-card number-tile" data-tour={dataTour} title={title}>{body}</div>
  );
}

/** The row the tiles sit in: four across, two on a phone. A row of three (Ledger > Transactions) is three across. */
export function NumberRow({ children, dataTour, columns }: { children: ReactNode; dataTour?: string; columns?: 3 }) {
  return <div className={`stat-row number-row${columns === 3 ? " number-row-3" : ""}`} data-tour={dataTour}>{children}</div>;
}
