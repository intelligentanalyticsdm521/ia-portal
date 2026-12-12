// forgeListMore.ts - the More menu of every HESTIA list header (PBP-57, design decisions 28 Nov 2026, Wave 7).
//
// The base list page header (DESIGN_DECISIONS section 1.1): the primary action is right-most, and more than
// three actions put the rest in a "More" menu. HESTIA's lists had four (Export CSV, Import, Bulk add, + New X)
// and at 1366 wide the dark + New button broke onto a second line alone (Funders, Funding Applications,
// Assistance, Services). Now: More (Export CSV, Import, Bulk add, in the order they had) and + New X.
//
// PURE: no React, so the Wave 7 parity test reads the real list.
import type { HeaderMoreItem } from "../../components/HeaderMoreMenu";

export const EXPORT_LABEL = "Export CSV";
export const EXPORT_BUSY_LABEL = "Preparing…";
export const EXPORT_EMPTY_TITLE = "Nothing to export yet";
export const IMPORT_LABEL = "Import";
export const BULK_ADD_LABEL = "Bulk add";

/** The More button looks like the header's other grey buttons (ForgeLayout Button, secondary, md). */
export const HEADER_MORE_CLASS =
  "inline-flex items-center gap-1.5 rounded-lg font-medium shadow-sm transition px-3 py-2 text-sm border border-slate-200 bg-white text-slate-700 hover:bg-slate-50";

export interface ListMoreInput {
  /** The list has arrived and holds at least one row. */
  canExport: boolean;
  /** A file is being made right now. */
  exporting: boolean;
  /** This person may import (Import and Bulk add both write through the import route). */
  canImport: boolean;
  onExport: () => void;
  onImport: () => void;
  onBulkAdd: () => void;
}

/** The menu's rows: Export CSV always (grey while there is nothing to write), Import and Bulk add for who may import. */
export function listMoreItems(i: ListMoreInput): HeaderMoreItem[] {
  const out: HeaderMoreItem[] = [{
    key: "export",
    label: i.exporting ? EXPORT_BUSY_LABEL : EXPORT_LABEL,
    onClick: i.onExport,
    disabled: !i.canExport || i.exporting,
    title: !i.canExport ? EXPORT_EMPTY_TITLE : undefined,
    tour: "forge-list-export",
  }];
  if (i.canImport) {
    out.push({ key: "import", label: IMPORT_LABEL, onClick: i.onImport, tour: "forge-list-import" });
    out.push({ key: "bulk_add", label: BULK_ADD_LABEL, onClick: i.onBulkAdd, tour: "forge-list-bulk-add" });
  }
  return out;
}
