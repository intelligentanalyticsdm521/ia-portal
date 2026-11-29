import { Fragment, type ReactNode } from "react";
import { useBreakpoint } from "../../hooks/useBreakpoint";

export interface SparkTableColumn<T> {
  key: string;
  /** Header content — string or JSX (e.g. sortable header buttons) */
  header: ReactNode;
  /** Render cell content for a row */
  cell: (row: T) => ReactNode;
  /** Optional width: "narrow" (80px), "compact" (140px), "wide" (auto/grow), or explicit "px". Default grow. */
  width?: "narrow" | "compact" | "wide" | string;
  align?: "left" | "right" | "center";
  /** If true, this column is hidden on small screens */
  hideOnMobile?: boolean;
  /**
   * Phone card placement (mobile app scope, Phase 2). Omitted: the first
   * column is the card's title and the rest are label / value lines. "full"
   * sits across the foot of the card (a row's controls); "hide" leaves it off.
   */
  phone?: "title" | "full" | "hide";
}

export interface SparkTableProps<T> {
  rows: T[];
  columns: SparkTableColumn<T>[];
  getRowKey: (row: T) => string | number;
  onRowClick?: (row: T) => void;
  /** Row-level action icons that appear on hover at the right edge */
  rowActions?: (row: T) => ReactNode;
  emptyState?: ReactNode;
  /** Optional total count for "Showing X of Y" footer */
  totalCount?: number;
  /**
   * A labelled divider drawn BEFORE a row, when this returns something.
   *
   * Added for the mixed customer list (§7 point 1): companies first, then the
   * labelled group "People not at a company". Two tables stacked would have
   * given two header rows and two footers for one list; a group row inside the
   * one table is what the artboard draws. Returns null for every row that does
   * not start a group, which is all of them on every other page.
   */
  groupHeader?: (row: T, prevRow: T | null, index: number) => ReactNode;
  /** Optional page info ({page, pageSize, onPageChange}) */
  pagination?: {
    page: number;
    pageSize: number;
    totalPages: number;
    onPageChange: (page: number) => void;
  };
}

/**
 * SparkTable — compact data-dense table for list pages.
 *
 * Brevo-style: ~38px row height, row hover highlight, action icons appear on
 * hover at the right edge, no nested cards. Header row sticky on scroll.
 */
export function SparkTable<T>({
  rows, columns, getRowKey, onRowClick, rowActions, emptyState, totalCount, groupHeader, pagination,
}: SparkTableProps<T>) {
  const widthClass = (w: SparkTableColumn<T>["width"]) => {
    if (!w) return "";
    if (w === "narrow") return "w-20";
    if (w === "compact") return "w-36";
    if (w === "wide") return "";
    return ""; // explicit px would be applied via style
  };
  const widthStyle = (w: SparkTableColumn<T>["width"]): React.CSSProperties => {
    if (!w || w === "narrow" || w === "compact" || w === "wide") return {};
    return { width: w };
  };
  const alignClass = (a?: "left" | "right" | "center") =>
    a === "right" ? "text-right" : a === "center" ? "text-center" : "text-left";

  // ON A PHONE IT IS A CARD LIST (mobile app scope, Phase 2; the audit: the
  // Lead Inbox's tables were 1,313 and 2,782px wide). One card per row: the
  // title column large, the other columns as label / value lines (a column
  // marked hideOnMobile stays off), the row's actions always visible in the
  // card's foot instead of on hover. Tablet and desktop: the table as before.
  const { isPhone } = useBreakpoint();
  if (isPhone) {
    const visible = columns.filter((c) => !c.hideOnMobile && c.phone !== "hide");
    // A selection checkbox column (key "select", no header) sits at the card's
    // left edge, never in its title.
    // A column that says phone: "full" is a foot control (the row's buttons), never the checkbox slot.
    const isPick = (c: SparkTableColumn<T>) => c.phone !== "full" && (c.key === "select" || c.header === "");
    const pick = visible.filter(isPick);
    const title = visible.find((c) => c.phone === "title") ?? visible.find((c) => !c.phone && !isPick(c)) ?? null;
    const pickCells = (row: T) => pick.map((c) => ({ c, node: c.cell(row) })).filter((x) => x.node != null && x.node !== false);
    const full = visible.filter((c) => c.phone === "full");
    const lines = visible.filter((c) => c !== title && c.phone !== "full" && !isPick(c));
    return (
      <div className="spark-table-wrap" data-phone-cards>
        {rows.length === 0 ? (
          <div className="py-12 text-center">{emptyState ?? <span className="text-sm text-slate-400">No results</span>}</div>
        ) : (
          <div className="space-y-2 p-2">
            {rows.map((row, index) => {
              const group = groupHeader ? groupHeader(row, index > 0 ? rows[index - 1] : null, index) : null;
              return (
                <Fragment key={getRowKey(row)}>
                  {group && <div className="px-1 pt-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{group}</div>}
                  <div data-card-row className="flex rounded-xl border border-slate-200 bg-white shadow-sm">
                    {/* The checkbox slot exists only for a row that has a checkbox: a company row's select cell is empty
                        and used to leave a 45px blank gutter at the card's left (D-PHONE390-CONTACTS, 29 Nov 2026). */}
                    {pickCells(row).length > 0 && (
                      <div className="flex shrink-0 items-start pl-3 pt-3" onClick={(e) => e.stopPropagation()}>
                        {pickCells(row).map(({ c, node }) => <span key={c.key} className="flex min-h-[44px] min-w-[32px] items-start">{node}</span>)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                    <div
                      role={onRowClick ? "button" : undefined}
                      tabIndex={onRowClick ? 0 : undefined}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      onKeyDown={onRowClick ? (e) => { if (e.key === "Enter") onRowClick(row); } : undefined}
                      className={`min-w-0 px-3 py-3 ${onRowClick ? "cursor-pointer active:bg-slate-50" : ""}`}
                    >
                      {title && <div className="min-w-0 text-[15px] font-semibold text-slate-900 [overflow-wrap:anywhere]">{title.cell(row)}</div>}
                      {lines.length > 0 && (
                        <dl className="mt-2 space-y-1">
                          {lines.map((c) => (
                            <div key={c.key} className="flex items-baseline justify-between gap-3 text-[13px]">
                              <dt className="shrink-0 text-slate-500">{c.header}</dt>
                              <dd className="min-w-0 text-right text-slate-800 [overflow-wrap:anywhere]">{c.cell(row)}</dd>
                            </div>
                          ))}
                        </dl>
                      )}
                    </div>
                    {(full.length > 0 || rowActions) && (
                      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 px-3 py-2" onClick={(e) => e.stopPropagation()}>
                        {full.map((c) => <div key={c.key} className={`min-w-0 ${full.length === 1 && !rowActions ? "flex-1" : ""}`}>{c.cell(row)}</div>)}
                        {rowActions && <div className="spark-card-actions ml-auto flex items-center gap-1">{rowActions(row)}</div>}
                      </div>
                    )}
                    </div>
                  </div>
                </Fragment>
              );
            })}
          </div>
        )}
        {(totalCount !== undefined || pagination) && (
          <div className="spark-table-footer flex-wrap gap-2">
            {totalCount !== undefined && (
              <span className="text-xs text-slate-500">
                {pagination
                  ? <>Showing {(pagination.page - 1) * pagination.pageSize + 1}–{Math.min(pagination.page * pagination.pageSize, totalCount)} of {totalCount.toLocaleString()}</>
                  : <>{totalCount.toLocaleString()} {totalCount === 1 ? "result" : "results"}</>}
              </span>
            )}
            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center gap-1 text-sm">
                <button onClick={() => pagination.onPageChange(Math.max(1, pagination.page - 1))} disabled={pagination.page === 1}
                  className="min-h-[44px] rounded border border-slate-200 px-3 disabled:opacity-40">Prev</button>
                <span className="px-2">Page {pagination.page} / {pagination.totalPages}</span>
                <button onClick={() => pagination.onPageChange(Math.min(pagination.totalPages, pagination.page + 1))} disabled={pagination.page >= pagination.totalPages}
                  className="min-h-[44px] rounded border border-slate-200 px-3 disabled:opacity-40">Next</button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="spark-table-wrap">
      <table className="spark-table">
        <thead>
          <tr>
            {columns.map(col => (
              <th
                key={col.key}
                className={`${widthClass(col.width)} ${alignClass(col.align)} ${col.hideOnMobile ? "hidden md:table-cell" : ""}`}
                style={widthStyle(col.width)}
              >
                {col.header}
              </th>
            ))}
            {rowActions && <th className="w-12"></th>}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length + (rowActions ? 1 : 0)} className="py-12 text-center">
                {emptyState ?? <span className="text-sm text-slate-400">No results</span>}
              </td>
            </tr>
          ) : (
            rows.map((row, index) => {
              const group = groupHeader ? groupHeader(row, index > 0 ? rows[index - 1] : null, index) : null;
              return (
                <Fragment key={getRowKey(row)}>
                  {group && (
                    <tr className="spark-table-group">
                      <td colSpan={columns.length + (rowActions ? 1 : 0)}>{group}</td>
                    </tr>
                  )}
                  <tr
                    className={`spark-table-row ${onRowClick ? "cursor-pointer" : ""}`}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                  >
                    {columns.map(col => (
                      <td
                        key={col.key}
                        className={`${alignClass(col.align)} ${col.hideOnMobile ? "hidden md:table-cell" : ""}`}
                      >
                        {col.cell(row)}
                      </td>
                    ))}
                    {rowActions && (
                      <td className="spark-table-row-actions" onClick={e => e.stopPropagation()}>
                        {rowActions(row)}
                      </td>
                    )}
                  </tr>
                </Fragment>
              );
            })
          )}
        </tbody>
      </table>

      {(totalCount !== undefined || pagination) && (
        <div className="spark-table-footer">
          {totalCount !== undefined && (
            <span className="text-xs text-slate-500">
              {pagination ? (
                <>Showing {(pagination.page - 1) * pagination.pageSize + 1}–{Math.min(pagination.page * pagination.pageSize, totalCount)} of {totalCount.toLocaleString()}</>
              ) : (
                <>{totalCount.toLocaleString()} {totalCount === 1 ? "result" : "results"}</>
              )}
            </span>
          )}
          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center gap-1 text-xs">
              <button
                onClick={() => pagination.onPageChange(Math.max(1, pagination.page - 1))}
                disabled={pagination.page === 1}
                className="px-2 py-1 rounded border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
              >
                Prev
              </button>
              <span className="px-2">Page {pagination.page} / {pagination.totalPages}</span>
              <button
                onClick={() => pagination.onPageChange(Math.min(pagination.totalPages, pagination.page + 1))}
                disabled={pagination.page >= pagination.totalPages}
                className="px-2 py-1 rounded border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
