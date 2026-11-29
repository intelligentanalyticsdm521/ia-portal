// Shared OLIVER UI primitives. Brand-colored. Used across all 17 admin pages.
// Since 28 Nov 2026 (design decisions BASE-1 to BASE-17) this is THE base list
// page kit for OLIVER, STELLA and SPARK: header, buttons, filters, table,
// paging, bulk bar, number tiles, empty, loading and error.
export { PageHeader, HEADER_LOOK, type PageProduct } from "./PageHeader";
export { KPICard, NumberRow } from "./KPICard";
export { StatusBadge } from "./StatusBadge";
export { FilterBar, FilterPills, type FilterPill } from "./FilterBar";
export { DataTable, sortRows, nextSort, type Column, type SortState } from "./DataTable";
export { DetailDrawer } from "./DetailDrawer";
export { EmptyState } from "./EmptyState";
export { Button } from "./Button";
export { Pager } from "./Pager";
export { usePhonePaging, phonePageRows, PHONE_PAGE_SIZE } from "./usePhonePaging";
export { BulkBar } from "./BulkBar";
export { PageLoading, PageError, errorDetail, STALL_AFTER_MS } from "./PageState";
export { TimeRangeSelector, rangeForPreset, type TimeRange, type RangePreset } from "./TimeRangeSelector";
