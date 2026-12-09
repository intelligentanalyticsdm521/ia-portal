// Tabular data using ARION's .tbl pattern.
//
// ON A PHONE IT IS A CARD LIST (mobile app scope, 23 Oct 2026; the phone-width
// audit's "ONE shared table-to-cards component"). Below 768px every DataTable
// renders one card per row instead of a table that pushes the page sideways:
//
//   title    the first column (or the one marked phone: "title"), large
//   amount   the first right-aligned column (or phone: "amount"), top right
//   status   phone: "status", under the title
//   lines    the other columns as label / value lines, three of them, then
//            "More" opens the rest on that card
//   full     phone: "full", always shown, full width at the foot of the card
//   line     phone: "line", a label / value line even when it is right-aligned: a
//            number that means nothing without its column name ("Assigned 4",
//            "Not closed / Total 183 / 190"; PBP-18, 28 Nov 2026)
//            (a row's controls: the STELLA Inbox's category picker, Categorize)
//   hide     phone: "hide", left off the card
//
// Tapping a card is the row click; selection keeps its checkbox at 44px. Pages
// need no change to get cards; a column hint makes a card better. Tablet and
// desktop render the table exactly as before.
import { useMemo, useState, type MouseEvent, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { useBreakpoint } from "../../../hooks/useBreakpoint";

/** Where a column goes on a phone card. See the header comment. */
export type PhoneRole = "title" | "amount" | "status" | "full" | "hide" | "line";

/** How many label / value lines a card shows before "More". */
export const PHONE_CARD_LINES = 3;

export interface Column<T> {
  key: string;
  header: string;
  align?: "left" | "right" | "center";
  width?: string;
  render?: (row: T) => ReactNode;
  sortable?: boolean;
  sortAccessor?: (row: T) => string | number | null | undefined;
  /** Phone card placement; omitted = a label / value line. */
  phone?: PhoneRole;
  /** Only on the phone card (Call / Directions buttons); never a table column. */
  phoneOnly?: boolean;
}

/** Split columns into a phone card's slots. Pure, so a test can ask it. */
export function phoneCardSlots<C extends { key: string; align?: string; phone?: PhoneRole }>(columns: C[]) {
  const visible = columns.filter((c) => c.phone !== "hide");
  const title = visible.find((c) => c.phone === "title") ?? visible.find((c) => !c.phone) ?? null;
  const amount = visible.find((c) => c.phone === "amount")
    ?? visible.find((c) => !c.phone && c.align === "right" && c !== title) ?? null;
  const status = visible.filter((c) => c.phone === "status");
  const full = visible.filter((c) => c.phone === "full");
  const lines = visible.filter((c) => (!c.phone || c.phone === "line") && c !== title && c !== amount);
  return { title, amount, status, full, lines };
}

export type SortState = { key: string; direction: "asc" | "desc" } | null;

/** Rows in a column's order (the column's sortAccessor; empty values last). Pure. */
export function sortRows<T>(rows: T[], columns: Array<Pick<Column<T>, "key" | "sortAccessor">>, sort: SortState): T[] {
  if (!sort) return rows;
  const col = columns.find((c) => c.key === sort.key);
  if (!col?.sortAccessor) return rows;
  return [...rows].sort((a, b) => {
    const av = col.sortAccessor!(a);
    const bv = col.sortAccessor!(b);
    if (av == null && bv == null) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    if (av < bv) return sort.direction === "asc" ? -1 : 1;
    if (av > bv) return sort.direction === "asc" ? 1 : -1;
    return 0;
  });
}

/** A header click: the first direction (ascending; a right-aligned money / number column opens descending, largest first), then the other, then back to the list's own order. */
export function nextSort(cur: SortState, key: string, firstDirection: "asc" | "desc" = "asc"): SortState {
  if (!cur || cur.key !== key) return { key, direction: firstDirection };
  if (cur.direction === firstDirection) return { key, direction: firstDirection === "asc" ? "desc" : "asc" };
  return null;
}

interface Props<T> {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  // The click is passed too, so a page can read shiftKey (range selection).
  onRowClick?: (row: T, e: MouseEvent<HTMLTableRowElement>) => void;
  rowClassName?: (row: T) => string;
  emptyMessage?: string;
  emptyAction?: ReactNode;
  initialSort?: { key: string; direction: "asc" | "desc" };
  // Multi-select. When `selectedIds` is provided the table renders a
  // checkbox column. `isRowSelectable` opts individual rows in/out (used to
  // gate selection by status, e.g. only draft invoices).
  selectedIds?: Set<string>;
  onSelectionChange?: (ids: Set<string>) => void;
  isRowSelectable?: (row: T) => boolean;
  // Optional: the page decides what a row checkbox click does (it gets the
  // click, so shift-click can select a range). Without it the checkbox
  // toggles that one row, as before.
  onRowCheckboxClick?: (row: T, e: MouseEvent<HTMLInputElement>) => void;
  /** Extra attributes on a row (the table's <tr> and the phone card): a
   *  walkthrough hook (data-tour) or hover words (title) for that row. */
  rowAttrs?: (row: T) => Record<string, string | undefined>;
  /** Sort held by the page (a list the page pages itself must sort ALL its
   *  rows before it cuts a page). With onSortChange the table draws the
   *  arrows and leaves the rows in the order it was given. */
  sort?: SortState;
  onSortChange?: (sort: SortState) => void;
  /** Phone only: one compact line per row instead of a card (Codex phone r9: long lists were too tall). */
  phoneLine?: (row: T) => ReactNode;
}

export function DataTable<T>({
  rows, columns, rowKey, onRowClick, rowClassName,
  emptyMessage = "No records found.", emptyAction, initialSort,
  selectedIds, onSelectionChange, isRowSelectable, onRowCheckboxClick, rowAttrs,
  sort: heldSort, onSortChange, phoneLine,
}: Props<T>) {
  const selectable = !!(selectedIds && onSelectionChange);
  const [ownSort, setSort] = useState<SortState>(initialSort ?? null);
  const held = !!onSortChange;
  const sort = held ? (heldSort ?? null) : ownSort;
  const { isPhone } = useBreakpoint();
  const [openCards, setOpenCards] = useState<Set<string>>(() => new Set());

  const sortedRows = useMemo(() => (held ? rows : sortRows(rows, columns, sort)), [rows, sort, columns, held]);

  function toggleSort(key: string) {
    // A money / number column (right-aligned) opens largest first.
    const first = columns.find((c) => c.key === key)?.align === "right" ? "desc" : "asc";
    if (held) { onSortChange!(nextSort(sort, key, first)); return; }
    setSort((cur) => nextSort(cur, key, first));
  }

  if (!rows.length) {
    return (
      <div className="card" style={{ textAlign: "center", padding: "40px 20px" }}>
        <div style={{ color: "#5A7A8A", fontSize: 13 }}>{emptyMessage}</div>
        {emptyAction && <div style={{ marginTop: 14 }}>{emptyAction}</div>}
      </div>
    );
  }

  const eligibleRows = selectable ? sortedRows.filter((r) => !isRowSelectable || isRowSelectable(r)) : [];
  const allSelected = selectable && eligibleRows.length > 0 && eligibleRows.every((r) => selectedIds!.has(rowKey(r)));
  const someSelected = selectable && eligibleRows.some((r) => selectedIds!.has(rowKey(r))) && !allSelected;

  function toggleRow(id: string) {
    if (!selectable) return;
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    onSelectionChange!(next);
  }
  function toggleAll() {
    if (!selectable) return;
    if (allSelected) {
      const next = new Set(selectedIds);
      eligibleRows.forEach((r) => next.delete(rowKey(r)));
      onSelectionChange!(next);
    } else {
      const next = new Set(selectedIds);
      eligibleRows.forEach((r) => next.add(rowKey(r)));
      onSelectionChange!(next);
    }
  }

  const cell = (c: Column<T>, row: T): ReactNode =>
    c.render ? c.render(row) : ((row as never)[c.key as never] as ReactNode);

  if (isPhone && phoneLine) {
    return (
      <div data-phone-lines className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white">
        {selectable && (
          <label className="flex min-h-[40px] items-center gap-3 px-3 text-sm font-medium text-slate-700">
            <input type="checkbox" className="h-5 w-5" checked={allSelected}
              ref={(el) => { if (el) el.indeterminate = someSelected; }} onChange={toggleAll} disabled={!eligibleRows.length} />
            Select all
          </label>
        )}
        {sortedRows.map((row) => {
          const id = rowKey(row);
          const eligible = !isRowSelectable || isRowSelectable(row);
          const isSelected = selectable && selectedIds!.has(id);
          return (
            <div key={id} {...rowAttrs?.(row)} data-phone-line-row={id}
              className={`flex min-h-[44px] items-center gap-2 px-3 ${isSelected ? "bg-sky-50" : ""} ${rowClassName?.(row) ?? ""}`}>
              {selectable && eligible && (
                <input type="checkbox" className="h-5 w-5 shrink-0" checked={!!isSelected}
                  onClick={(e) => e.stopPropagation()}
                  onChange={() => { const next = new Set(selectedIds); if (next.has(id)) next.delete(id); else next.add(id); onSelectionChange!(next); }} />
              )}
              <div role={onRowClick ? "button" : undefined} tabIndex={onRowClick ? 0 : undefined}
                onClick={(e) => onRowClick?.(row, e as unknown as MouseEvent<HTMLTableRowElement>)}
                className="min-w-0 flex-1 cursor-pointer py-1.5">
                {phoneLine(row)}
              </div>
            </div>
          );
        })}
      </div>
    );
  }
  if (isPhone) {
    const slots = phoneCardSlots(columns);
    return (
      <div data-phone-cards className="space-y-2">
        {selectable && (
          <label className="flex min-h-[44px] items-center gap-3 rounded-lg bg-white px-3 text-sm font-medium text-slate-700 shadow-sm">
            <input
              type="checkbox"
              className="h-5 w-5"
              checked={allSelected}
              ref={(el) => { if (el) el.indeterminate = someSelected; }}
              onChange={toggleAll}
              disabled={!eligibleRows.length}
            />
            Select all
          </label>
        )}
        {sortedRows.map((row) => {
          const id = rowKey(row);
          const eligible = !isRowSelectable || isRowSelectable(row);
          const isSelected = selectable && selectedIds!.has(id);
          const open = openCards.has(id);
          const shownLines = open ? slots.lines : slots.lines.slice(0, PHONE_CARD_LINES);
          const hidden = slots.lines.length - shownLines.length;
          const clickRow = (e: unknown) => onRowClick?.(row, e as MouseEvent<HTMLTableRowElement>);
          return (
            <div
              {...rowAttrs?.(row)}
              key={id}
              data-card-row={id}
              className={`rounded-xl border shadow-sm ${isSelected ? "border-sky-400 bg-sky-50" : "border-slate-200 bg-white"} ${rowClassName?.(row) ?? ""}`}
            >
              <div
                role={onRowClick ? "button" : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                onClick={clickRow}
                onKeyDown={onRowClick ? (e) => { if (e.key === "Enter") clickRow(e); } : undefined}
                className={`flex gap-3 px-3 py-3 ${onRowClick ? "cursor-pointer active:bg-slate-50" : ""}`}
              >
                {selectable && (
                  <span className="-my-1 -ml-1 flex h-11 w-9 shrink-0 items-start justify-center pt-1" onClick={(e) => e.stopPropagation()}>
                    {eligible ? (
                      <input
                        type="checkbox"
                        className="h-5 w-5"
                        checked={isSelected}
                        onChange={onRowCheckboxClick ? () => {} : () => toggleRow(id)}
                        onClick={onRowCheckboxClick ? (e) => onRowCheckboxClick(row, e) : undefined}
                        aria-label={`Select row ${id}`}
                      />
                    ) : null}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 text-[15px] font-semibold text-slate-900 [overflow-wrap:anywhere]">
                      {slots.title ? cell(slots.title, row) : null}
                    </div>
                    {slots.amount && <div className="shrink-0 text-right text-[15px] font-semibold tabular-nums">{cell(slots.amount, row)}</div>}
                  </div>
                  {slots.status.length > 0 && (
                    <div className="mt-1 flex flex-wrap items-center gap-2">{slots.status.map((c) => <span key={c.key}>{cell(c, row)}</span>)}</div>
                  )}
                  {shownLines.length > 0 && (
                    <dl className="mt-2 space-y-1">
                      {shownLines.map((c) => (
                        <div key={c.key} className="flex items-baseline justify-between gap-3 text-[13px]">
                          <dt className="shrink-0 text-slate-500">{c.header}</dt>
                          <dd className="min-w-0 text-right text-slate-800 [overflow-wrap:anywhere]">{cell(c, row)}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              </div>
              {hidden > 0 && (
                <button
                  type="button"
                  onClick={() => setOpenCards((prev) => { const n = new Set(prev); n.add(id); return n; })}
                  className="flex min-h-[44px] w-full items-center justify-center gap-1 border-t border-slate-100 text-[13px] font-medium text-slate-600"
                >
                  More <ChevronDown className="h-4 w-4" aria-hidden />
                </button>
              )}
              {slots.full.length > 0 && (
                <div className="space-y-2 border-t border-slate-100 px-3 py-3" data-card-controls>
                  {slots.full.map((c) => <div key={c.key}>{cell(c, row)}</div>)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  const tableColumns = columns.filter((c) => !c.phoneOnly);

  return (
    // overflowX: a table wider than its card (a tablet held upright) scrolls
    // inside the card instead of pushing the page sideways.
    <div className="card" style={{ padding: 0, overflowX: "auto" }}>
      <table className="tbl" style={{ width: "100%" }}>
        <thead>
          <tr>
            {selectable && (
              <th style={{ width: 36, textAlign: "center" }}>
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(el) => { if (el) el.indeterminate = someSelected; }}
                  onChange={toggleAll}
                  disabled={!eligibleRows.length}
                  aria-label="Select all"
                />
              </th>
            )}
            {tableColumns.map((c) => {
              const isSorting = sort?.key === c.key;
              const align = c.align === "right" ? "right" : c.align === "center" ? "center" : "left";
              return (
                <th
                  key={c.key}
                  style={{
                    textAlign: align,
                    cursor: c.sortable ? "pointer" : undefined,
                    userSelect: "none",
                  }}
                  onClick={c.sortable ? () => toggleSort(c.key) : undefined}
                >
                  {c.header}
                  {c.sortable && (
                    <span style={{ marginLeft: 4, fontSize: 9, color: isSorting ? "#0B1C24" : "#CBD5E1" }}>
                      {isSorting ? (sort!.direction === "asc" ? "▲" : "▼") : "↕"}
                    </span>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((row) => {
            const extra = rowClassName?.(row) ?? "";
            const id = rowKey(row);
            const eligible = !isRowSelectable || isRowSelectable(row);
            const isSelected = selectable && selectedIds!.has(id);
            return (
              <tr
                {...rowAttrs?.(row)}
                key={id}
                onClick={(e) => onRowClick?.(row, e)}
                className={extra}
                style={{
                  cursor: onRowClick ? "pointer" : undefined,
                  background: isSelected ? "#E8F4FB" : undefined,
                }}
                onMouseEnter={onRowClick ? (e) => { if (!isSelected) e.currentTarget.style.background = "#F8FAFC"; } : undefined}
                onMouseLeave={onRowClick ? (e) => { if (!isSelected) e.currentTarget.style.background = ""; } : undefined}
              >
                {selectable && (
                  <td style={{ textAlign: "center", width: 36 }} onClick={(e) => e.stopPropagation()}>
                    {eligible ? (
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={onRowCheckboxClick ? () => {} : () => toggleRow(id)}
                        onClick={onRowCheckboxClick ? (e) => onRowCheckboxClick(row, e) : undefined}
                        aria-label={`Select row ${id}`}
                      />
                    ) : null}
                  </td>
                )}
                {tableColumns.map((c) => {
                  const align = c.align === "right" ? "right" : c.align === "center" ? "center" : "left";
                  return (
                    <td key={c.key} style={{ textAlign: align }}>
                      {cell(c, row)}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
