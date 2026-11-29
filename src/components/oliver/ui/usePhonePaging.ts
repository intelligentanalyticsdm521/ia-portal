// usePhonePaging — a long DataTable list cut into pages on a phone only (29 Nov 2026, D-PHONE390-JOBBOARD,
// -SUBSCRIPTIONS, -TEAMACCESS). At 390 these lists ran to 6-12 screens of cards; the base structure's answer is
// the shared Pager (BASE-6, as Invoices, Vendors & Customers and the Journal). A tablet or a computer keeps the
// whole list exactly as before, so its layout does not change.
//
// The rows are sorted in the list's own first order BEFORE a page is cut (a page sorted on its own would show the
// wrong ten), and the table is handed that order to keep (DataTable's held sort).
import { useEffect, useMemo, useState } from "react";
import { useBreakpoint } from "../../../hooks/useBreakpoint";
import { pageSlice } from "../../../lib/paging";
import { sortRows, type Column, type SortState } from "./DataTable";

/** Cards a phone shows on one page. */
export const PHONE_PAGE_SIZE = 10;

/** The rows one phone page shows: sorted as the list first sorts, then cut. PURE. */
export function phonePageRows<T>(rows: T[], columns: Array<Pick<Column<T>, "key" | "sortAccessor">>, sort: SortState, page: number, perPage = PHONE_PAGE_SIZE): T[] {
  return pageSlice(sortRows(rows, columns, sort), page, perPage);
}

export function usePhonePaging<T>(rows: T[], columns: Array<Pick<Column<T>, "key" | "sortAccessor">>, sort: SortState, resetKey: string = "", perPage = PHONE_PAGE_SIZE) {
  const { isPhone } = useBreakpoint();
  const [page, setPage] = useState(1);
  // A new filter, search or week starts at the first page.
  useEffect(() => { setPage(1); }, [resetKey]);
  const shown = useMemo(() => (isPhone ? phonePageRows(rows, columns, sort, page, perPage) : rows), [isPhone, rows, columns, sort, page, perPage]);
  return {
    isPhone,
    rows: shown,
    /** Spread on the DataTable: on a phone the table keeps the order it is given. */
    tableSort: isPhone ? { sort, onSortChange: () => {} } : {},
    pager: { page, total: rows.length, perPage, onPage: setPage },
  };
}
