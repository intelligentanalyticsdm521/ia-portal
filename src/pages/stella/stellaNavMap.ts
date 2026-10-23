// stellaNavMap — STELLA page addresses that moved, and where they live now.
//
// 22 Oct 2026 (Brandon): customers never add or change platform data except
// through the products' own screens, so STELLA's Database Manager is retired
// and the SQL editor is deleted. An old address (a saved link, a tour step, an
// Ask ARGUS answer, an alert email) lands on the new home instead of "Service
// not found", keeping its own query (the same shape as arion/arionNavMap):
//   - View Registry -> the Report Builder, whose data picker ("Data you can
//     report on") lists the published views and their fields, read-only;
//   - the SQL editor -> the Report Builder (any report exports to Excel or CSV);
//   - Document Library and Compliance Reminders -> their STELLA Accounting tabs;
//   - Manual Entry, Uploads & Import History, Custom Fields and Data Engineer
//     Warnings (deleted) -> STELLA Accounting, where the purpose-built imports
//     (bank statements, opening balances) live.
//
// 23 Oct 2026 (Brandon): Tags "can't sit alone in STELLA's menu". They label
// money records, so they are a tab of Ledger > Transactions (stella_db_tags ->
// ?tab=tags). STELLA's own Workflows item is gone too: there is ONE Workflow
// Builder (ARGUS > Workflows), and STELLA's workflows are that list filtered to
// STELLA (stella_flows -> argus_workflows?tag=stella).

/** Old address -> new home, as "<key>" or "<key>?tab=<id>". A key here renders no page of its own. */
export const MOVED_STELLA_KEYS: Readonly<Record<string, string>> = Object.freeze({
  stella_db_registry: "stella_report_builder",
  stella_report_sql: "stella_report_builder",
  stella_db_documents: "stella_ledger_accounting?tab=documents",
  stella_db_compliance: "stella_ledger_accounting?tab=compliance",
  stella_ledger_documents: "stella_ledger_accounting?tab=documents",
  stella_ledger_compliance: "stella_ledger_accounting?tab=compliance",
  stella_db_entry: "stella_ledger_accounting",
  stella_db_upload: "stella_ledger_accounting",
  stella_db_import_history: "stella_ledger_accounting",
  stella_db_custom_fields: "stella_ledger_accounting",
  stella_db_warnings: "stella_ledger_accounting",
  stella_db_tags: "stella_ledger_transactions?tab=tags",
  stella_flows: "argus_workflows?tag=stella",
});

/** The /app/services address an old key now lands on, keeping the old address's own query. */
export function movedStellaTarget(key: string | null | undefined, search = ""): string | null {
  const to = key ? MOVED_STELLA_KEYS[key] : undefined;
  if (!to) return null;
  const [base, q] = to.split("?");
  const params = new URLSearchParams(q || "");
  new URLSearchParams(search || "").forEach((v, k) => { if (!params.has(k)) params.set(k, v); });
  const qs = params.toString();
  return `/app/services/${base}${qs ? `?${qs}` : ""}`;
}
