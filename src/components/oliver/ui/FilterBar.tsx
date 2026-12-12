// FilterBar using ARION's .ptabs pattern (segmented control). Search on right.
//
// The base list page's filters (BASE-5, design decisions 28 Nov 2026): status
// pills with counts on the left, one search box on the right, anything more
// behind a "Filters" button. `leading` is a first pill group before the status
// pills (SPARK Campaigns' Email / SMS); `FilterPills` is one group on its own.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useIsPhone } from "../../../hooks/useBreakpoint";

export interface FilterPill {
  key: string;
  label: string;
  count?: number;
  /** Grey words after the label, where a count would sit ("$326.15 owed" on Reimbursable). */
  note?: string;
  /** This pill's own guided-tour hook, kept when a page moves onto these pills. */
  dataTour?: string;
  /** Hover words for the pill. */
  title?: string;
}

/** One segmented group of pills. A count of 0 is left off, as it always was. */
export function FilterPills({ pills, active, onChange, dataTour }: {
  pills: FilterPill[];
  active?: string;
  onChange?: (key: string) => void;
  /** A guided-tour hook on the group; each pill gets "<hook>-<key>". */
  dataTour?: string;
}) {
  return (
    <div className="ptabs" data-tour={dataTour}>
      {pills.map((p) => (
        <button
          key={p.key}
          className={`ptab${active === p.key ? " active" : ""}`}
          onClick={() => onChange?.(p.key)}
          data-tour={p.dataTour ?? (dataTour ? `${dataTour}-${p.key}` : undefined)}
          aria-pressed={active === p.key}
          title={p.title}
        >
          {p.label}
          {p.count != null && p.count > 0 && (
            <span style={{ marginLeft: 6, opacity: 0.7, fontSize: 11 }}>{p.count}</span>
          )}
          {p.note && <span style={{ marginLeft: 6, opacity: 0.7, fontSize: 11 }}>{p.note}</span>}
        </button>
      ))}
    </div>
  );
}

interface Props {
  pills?: FilterPill[];
  activePill?: string;
  onPillChange?: (key: string) => void;
  search?: string;
  onSearchChange?: (q: string) => void;
  searchPlaceholder?: string;
  rightSlot?: ReactNode;
  /** A pill group before the status pills (Email / SMS on SPARK Campaigns). */
  leading?: ReactNode;
  /** Guided-tour hooks on the status pills and the search box. */
  pillsDataTour?: string;
  searchDataTour?: string;
  /** Bump this number to put the cursor in the search box (Codex r3: Sent quotes opens with search ready). */
  focusSearchSignal?: number;
  /** Phone: how many filters are on, for "Filters (N)". Default: 1 when a status pill other than the first is picked. */
  activeFilterCount?: number;
  /** Phone: a chip kept in view beside "Filters (N)" so one tap does not need the panel (Codex phone r9: Sent). */
  phoneChips?: ReactNode;
}

export function FilterBar({
  pills, activePill, onPillChange,
  search, onSearchChange, searchPlaceholder = "Search…",
  rightSlot, leading, pillsDataTour, searchDataTour, focusSearchSignal, activeFilterCount, phoneChips,
}: Props) {
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (focusSearchSignal) searchRef.current?.focus(); }, [focusSearchSignal]);
  // Codex phone r8 (9 Dec 2026): at 390 a list opens with its search box and the first rows; the pills, selects and anything else
  // sit behind ONE "Filters (N)" button instead of three rows of buttons above the list.
  const phone = useIsPhone();
  const [open, setOpen] = useState(false);
  const hasFilters = !!(leading || (pills && pills.length > 0) || rightSlot);
  const n = activeFilterCount ?? (activePill ? 1 : 0);
  if (phone && hasFilters) {
    return (
      <div style={{ display: "grid", gap: 8, marginBottom: 12, position: "sticky", top: 0, zIndex: 9, background: "#F2F6F9", padding: "6px 0" }} data-filter-bar-phone>
        {onSearchChange && (
          <input type="search" ref={searchRef} value={search ?? ""} onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder} aria-label={searchPlaceholder} data-tour={searchDataTour} className="filter-bar-search"
            style={{ width: "100%", padding: "8px 10px", border: "1px solid rgba(45,156,219,0.22)", borderRadius: 6, fontSize: 14, outline: "none" }} />
        )}
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }} data-filter-bar-row>
        <button type="button" data-filter-bar-toggle aria-expanded={open} onClick={() => setOpen((v) => !v)}
          style={{ justifySelf: "start", minHeight: 36, padding: "0 12px", border: "1px solid rgba(45,156,219,0.35)", borderRadius: 6, background: "#fff", fontSize: 13, fontWeight: 600, color: "#1A7DB5" }}>
          Filters ({n})
        </button>
        {phoneChips}
        </div>
        {open && (
          <div style={{ display: "grid", gap: 8 }} data-filter-bar-panel>
            {leading}
            {pills && pills.length > 0 && <FilterPills pills={pills} active={activePill} onChange={onPillChange} dataTour={pillsDataTour} />}
            {rightSlot && <div style={{ display: "flex", gap: 8, flexWrap: "wrap", maxWidth: "100%" }}>{rightSlot}</div>}
          </div>
        )}
      </div>
    );
  }
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14, flexWrap: "wrap" }}>
      {leading}
      {pills && pills.length > 0 && (
        <FilterPills pills={pills} active={activePill} onChange={onPillChange} dataTour={pillsDataTour} />
      )}

      {onSearchChange && (
        <input
          type="search"
          ref={searchRef}
          value={search ?? ""}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          data-tour={searchDataTour}
          // On a phone the box takes its own full row, so its words are never cut short (index.css).
          className="filter-bar-search"
          style={{
            marginLeft: "auto",
            width: 240,
            maxWidth: "100%",
            padding: "6px 10px",
            border: "1px solid rgba(45,156,219,0.22)",
            borderRadius: 6,
            fontSize: 12,
            outline: "none",
          }}
        />
      )}

      {/* Wraps, so two filter selects never push a phone's page sideways. */}
      {rightSlot && <div style={{ display: "flex", gap: 8, flexWrap: "wrap", maxWidth: "100%" }}>{rightSlot}</div>}
    </div>
  );
}
