/**
 * Invoicing & Administration > Billing > Invoices > Who to chase.
 *
 * Brandon, 7 Dec 2026 (money-loop walk): "There is no sort option for who to
 * chase, I don't understand really how to even use this. Wouldn't it be smarter
 * to show the total owed and customer instead of the individual invoice then
 * open the owed to show the customer modal which should also contain the
 * outstanding invoices, invoices, paid, etc. and a filter option."
 *
 * The base structure (feedback_reuse_existing_design_structures): a list view of
 * the Invoices page (?view=chase, Back top-left like Ready to invoice), the shared
 * DataTable with phone cards, and a row opens the OLIVER customer window on its
 * Invoices tab filtered to Outstanding. One row per customer: total owed, the
 * late part, how late the oldest is, and the invoice number or "N invoices".
 * Sortable (most owed first), searchable, with the old report's "How late"
 * filter. The old per-invoice analysis is one click away (Full analysis), so
 * nothing it showed is dropped (Gate D, test/who-to-chase-parity-1207).
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { chaseOneLine } from "../../lib/oliver/phoneRows";
import { DataTable, FilterBar, Button, Pager, type Column } from "../../components/oliver/ui";
import { sortRows, type SortState } from "../../components/oliver/ui/DataTable";

/** Customers per page on Who to chase. */
export const CHASE_PAGE_SIZE = 10;
import { ReportButton } from "../../components/insights/ReportButton";
import type { DetailPayload } from "../../analytics/detail";
import type { OwedCustomer, OwedPayload } from "../../analytics/liveReceivables";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import {
  CHASE_FILTERS, passesChaseFilter, matchesChaseSearch, invoicesCell, oldestLateCell, chaseFlag,
  defaultChaseOrder, type ChaseFilter,
} from "../../lib/oliver/whoToChase";

function fmtMoney(n?: number | null) {
  return `$${Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

interface Props {
  api: { get: <T>(p: string) => Promise<T> };
  onBack: () => void;
  /** A row was clicked: open that customer's window (or the invoice, when nobody is on file). */
  onOpenRow: (row: OwedCustomer) => void;
  /** The insights detail, for the per-invoice Full analysis. */
  detail?: DetailPayload;
}

export function WhoToChasePanel({ api, onBack, onOpenRow, detail }: Props) {
  const [data, setData] = useState<OwedPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [filter, setFilter] = useState<ChaseFilter>("all");
  const [search, setSearch] = useState("");
  // Codex r3 (9 Dec 2026, check-owed-total): the table pages at 10 rows (sorted over ALL rows first), the total above it.
  const [sort, setSort] = useState<SortState>({ key: "owed", direction: "desc" });
  const [page, setPage] = useState(1);
  useEffect(() => { setPage(1); }, [filter, search, sort]);

  const load = useCallback(async () => {
    setLoading(true); setErr(null);
    try {
      const r = await api.get<OwedPayload | { data: OwedPayload }>("/invoices/owed");
      setData(((r as { data?: OwedPayload })?.data ?? r) as OwedPayload);
    } catch (e) {
      setErr(apiErrorMessage(e));
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [api]);
  useEffect(() => { void load(); }, [load]);

  const customers = useMemo(() => defaultChaseOrder(data?.customers || []), [data]);
  const counts = useMemo(() => Object.fromEntries(
    CHASE_FILTERS.map((f) => [f.key, customers.filter((c) => passesChaseFilter(c, f.key)).length]),
  ) as Record<ChaseFilter, number>, [customers]);
  const rows = useMemo(
    () => customers.filter((c) => passesChaseFilter(c, filter) && matchesChaseSearch(c, search)),
    [customers, filter, search],
  );
  const shownOwed = rows.reduce((s, c) => s + c.owed, 0);
  const shownLate = rows.reduce((s, c) => s + c.overdue, 0);

  const columns: Column<OwedCustomer>[] = [
    {
      key: "label", header: "Customer", sortable: true, phone: "title",
      sortAccessor: (c) => c.label.toLowerCase(),
      render: (c) => (
        <span style={{ fontWeight: 600, color: "#0B1C24" }}>
          {c.label}
          {chaseFlag(c) && (
            <span title={`Oldest late invoice: ${chaseFlag(c)}`} data-chase-flag
              style={{ marginLeft: 6, fontSize: 11, fontWeight: 600, color: "#B45309" }}>⚠</span>
          )}
        </span>
      ),
    },
    {
      key: "owed", header: "Total owed", align: "right", sortable: true, phone: "amount",
      sortAccessor: (c) => c.owed,
      render: (c) => <strong>{fmtMoney(c.owed)}</strong>,
    },
    {
      key: "overdue", header: "Overdue", align: "right", sortable: true,
      sortAccessor: (c) => c.overdue,
      render: (c) => <span style={{ color: c.overdue > 0 ? "#B91C1C" : "#5A7A8A" }}>{c.overdue > 0 ? fmtMoney(c.overdue) : "None"}</span>,
    },
    {
      key: "oldest", header: "Oldest late", align: "right", sortable: true,
      sortAccessor: (c) => c.oldest_days_late,
      render: (c) => <span style={{ color: c.late_count ? "#0B1C24" : "#5A7A8A" }}>{oldestLateCell(c)}</span>,
    },
    {
      key: "invoices", header: "Invoices", sortable: true,
      sortAccessor: (c) => c.invoice_count,
      render: (c) => (
        <span style={{ fontFamily: c.invoice_count === 1 ? "monospace" : undefined, fontSize: 12 }}>{invoicesCell(c)}</span>
      ),
    },
  ];

  const pagedRows = useMemo(() => sortRows(rows, columns, sort).slice((page - 1) * CHASE_PAGE_SIZE, page * CHASE_PAGE_SIZE), [rows, columns, sort, page]);

  return (
    <div data-testid="who-to-chase" data-tour="chase-list">
      {/* Back: TOP-LEFT, first in the row, one level (convention_back_button_top_left). */}
      <button
        type="button"
        onClick={onBack}
        title="Back to the invoice list"
        className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-[#1A7DB5] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to invoices
      </button>

      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, flexWrap: "wrap", marginBottom: 14 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#0B1C24" }}>Who to chase</h2>
          <div style={{ fontSize: 12, color: "#5A7A8A", marginTop: 2 }} data-chase-summary>
            {data
              ? `Customers owe you ${fmtMoney(data.owed)} on ${data.invoice_count} invoice${data.invoice_count === 1 ? "" : "s"}; ${fmtMoney(data.overdue)} of it is late. Most owed first: click a customer to see their invoices and send a reminder.`
              : "Who owes you money, most owed first."}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <span data-tour="chase-full-analysis">
            <ReportButton detail={detail} reportId="oliver_overdue_invoices" label="Full analysis (by invoice)" product="oliver" />
          </span>
          <Button variant="secondary" onClick={load} disabled={loading} title="Read what is owed again">
            {loading ? "Checking…" : "Refresh"}
          </Button>
        </div>
      </div>

      {err && (
        <div className="card" style={{ background: "#FEF2F2", border: "1px solid #FECACA", color: "#991B1B", fontSize: 12, marginBottom: 10 }}>
          {err}
        </div>
      )}

      {!loading && (
        /* Codex phone round 2 (9 Dec 2026, who-to-chase layout): the owed total stays pinned at the top of the page
           while the list scrolls (sticky inside the page's own scroller). */
        <div className="sticky top-0 z-10 -mx-1 mb-2 border-b border-slate-200 bg-[#F2F6F9] px-1 py-1.5 text-xs font-semibold text-[#334155]" data-chase-shown>
          {rows.length} customer{rows.length === 1 ? "" : "s"} · {fmtMoney(shownOwed)} owed · {fmtMoney(shownLate)} late
        </div>
      )}

      <FilterBar
        pills={CHASE_FILTERS.map((f) => ({ key: f.key, label: f.label, count: counts[f.key], title: f.title }))}
        activePill={filter}
        onPillChange={(k) => setFilter(k as ChaseFilter)}
        pillsDataTour="chase-filter"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search customer, company or invoice #"
        searchDataTour="chase-search"
      />

      {loading ? (
        <div style={{ fontSize: 13, color: "#5A7A8A" }}>Adding up what each customer owes…</div>
      ) : (
        <>
        <DataTable
          rows={pagedRows}
          columns={columns}
          rowKey={(c) => c.key}
          phoneLine={(c) => (
            <span data-chase-line aria-label={chaseOneLine(c.label, fmtMoney(c.owed), c.late_count, c.oldest_days_late)} className="flex min-w-0 text-sm font-semibold text-slate-900">
              <span className="min-w-0 truncate">{c.label}</span>
              <span className="shrink-0 whitespace-pre"> · {fmtMoney(c.owed)} · {c.late_count ? `${c.oldest_days_late}d late` : "not late"}</span>
            </span>
          )}
          onRowClick={(c) => onOpenRow(c)}
          sort={sort}
          onSortChange={setSort}
          emptyMessage={customers.length ? "Nobody matches this filter." : "Nobody owes you anything right now."}
          rowAttrs={(c) => ({ "data-tour": "chase-row", "data-chase-row": c.key, title: `Open ${c.label}: their invoices, what is outstanding and a reminder` })}
        />
        <Pager page={page} total={rows.length} perPage={CHASE_PAGE_SIZE} onPage={setPage} prevTitle="The customers owed more" nextTitle="The next customers" testId="who-to-chase-pager" />
        </>
      )}
    </div>
  );
}

export default WhoToChasePanel;
