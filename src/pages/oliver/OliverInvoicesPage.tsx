import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { isOwedStatus } from "../../lib/oliver/openInvoices";
import { fmtDueDay, termsLabel } from "../../lib/oliver/paymentTerms";
import { IadmModal, IadmButton } from "../../components/IadmModal";
// 28 Nov 2026 (BASE-10 to BASE-15 and G1 decisions 8 to 10): the window asks in the app's own box, its
// footer is the standard one, and Mark as paid opens the Record payment window.
import { ConfirmDialog, type ConfirmAsk } from "../../components/ConfirmDialog";
import { RecordWindowFooter } from "../../components/RecordWindowFooter";
import { RecordPaymentWindow } from "../../components/oliver/RecordPaymentWindow";
import { todayForDateBox } from "../../lib/oliver/openInvoices";
import { PAYMENT_METHODS, RECORD_PAYMENT_WORDS, BULK_PAID_WORDS, bulkPaidTitle, nothingOwed } from "../../lib/oliver/recordPaymentWords";
import { DocumentBrandFrame } from "../../components/oliver/DocumentBrandFrame";
import { useSearchParams } from "react-router-dom";
import { useOliverApi } from "../../hooks/useOliverApi";
import { OliverPageWrapper } from "../../components/OliverPageWrapper";
import {
  PageHeader, FilterBar, DataTable, DetailDrawer, EmptyState, Button, KPICard, NumberRow, BulkBar, Pager,
  StatusBadge, type Column,
} from "../../components/oliver/ui";
import { useMsal } from "@azure/msal-react";
import { useActiveAccount } from "../../auth/useAccessToken";
import { oliverFetchRaw, oliverDownload } from "../../lib/oliverApi";
import { InvoiceCreateForm } from "./InvoiceCreateForm";
import { ReadyToInvoicePanel } from "./ReadyToInvoicePanel";
import { WhoToChasePanel } from "./WhoToChasePanel";
import { CustomerModal } from "../../components/oliver/customer/CustomerModal";
import { invoiceStateLine } from "../../lib/oliver/phoneRows";
import { chaseRowTarget } from "../../lib/oliver/whoToChase";
import { ReportBar } from '../../components/insights/ReportBar';
import { useProductInsightsPayload } from '../../hooks/useProductInsightsPayload';
import { useOliverLocations } from "../../hooks/useOliverLocations";
import { withLocation, rowLocationId, rowLocationName, locationNameOf } from "../../lib/oliverLocations";
import { depositReceivedOf, depositReceivedLabel } from "../../lib/onsiteMoney";
import { isChangeOrderHeader } from "../../lib/onsiteJob";
import { useQuickAddParam } from "../../hooks/useQuickAddParam";
import { invoiceToOpen } from "../../lib/invoiceDeepLink";
import {
  INVOICE_PAGE_SIZE, EMPTY_INVOICE_SUMMARY, invoiceListQuery, invoiceSummaryQuery,
  normalizeInvoiceSummary, invoicePillCounts, invoicePageLabel, isLateRow, invoiceStatusWord,
  UNPAID_PILL_STATUS, BIGGEST_UNPAID, isBiggestUnpaid, type InvoiceListSummary, type InvoiceSort,
} from "../../lib/invoiceList";
import { brandColor } from "../../config/brand";
import { formatBusinessDate, formatDeadlineDay } from "../../lib/businessDates";
import { useBusinessTimeZone } from "../../hooks/useBusinessTimeZone";
import { isStripeNotConnected, type StripeNotConnectedError } from "../../lib/stripeNotConnected";
import { StripeNotConnectedNotice } from "../../components/oliver/StripeNotConnectedNotice";

/**
 * The $0 "Change order: {reason}" line an accepted change order leaves on the
 * job (and so on its invoice) is a section title over the change's lines, not
 * a $0.00 line of work (pane walk 1 Oct, M10): full width, no quantity or price.
 */
function ChangeOrderHeaderRow({ description }: { description: string }) {
  return (
    <div className="px-3 pt-3 pb-1 bg-slate-50 border-b border-gray-100" data-testid="change-order-header">
      <div className="text-[11px] font-bold uppercase tracking-wide text-slate-600">{description}</div>
    </div>
  );
}

// ── Types ────────────────────────────────────────────────────────────────────

interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  jobTitle: string;
  customerName?: string;
  amount: number;
  /** What is still owed on it. */
  balanceDue?: number | null;
  status: string;
  /** Late by the one rule (oliver-api lib/lateInvoices.js); read through isLateRow. */
  isLate?: boolean | null;
  issuedAt: string;
  dueDate?: string | null;
  stripePaymentLink?: string | null;
  /** On-site flow Phase B: the quote deposit booked against this invoice, when
   *  there is one. Read through depositReceivedOf (lib/onsiteMoney.ts). */
  depositReceived?: number | null;
}

interface InvoiceLineItem {
  line_item_id: string;
  description: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  is_tax: boolean;
  sort_order: number;
}

/**
 * A BILL TO block and a SERVICE LOCATION block, exactly as
 * `GET /invoices/:id` returns them (CUSTOMER_MODEL_MULTISITE §9.6).
 *
 * The owner's screen shows what the customer's copy shows. Until now it showed
 * neither, so "who is this invoice addressed to?" could only be answered by
 * opening the PDF.
 */
interface AddressBlock {
  name?: string | null;
  company?: string | null;
  email?: string | null;
  address?: {
    address_line_1?: string | null; address_line_2?: string | null;
    city?: string | null; state?: string | null; postal_code?: string | null;
  } | null;
  payment_terms_days?: number | null;
  po_number?: string | null;
  tax_exempt?: boolean;
  source?: string | null;
}

/** One site's lines on a multi-site invoice, with its own subtotal and tax. */
interface InvoiceLineGroup {
  location_id: string | null;
  name: string | null;
  address: AddressBlock["address"];
  po_number: string | null;
  lines: InvoiceLineItem[];
  subtotal: number;
  tax_rate: number | null;
  tax_amount: number;
  total: number;
}

interface InvoiceDetail {
  invoice_id: string;
  tenant_id: string;
  invoice_number: string;
  job_id: string;
  contact_id: string;
  status: string;
  subtotal: number;
  tax_amount: number;
  total: number;
  amount_paid: number;
  total_refunded?: number;
  balance_due: number;
  due_date?: string | null;
  /** A draft with no due date: the one it gets when it is sent (oliver GET /invoices/:id). */
  due_when_sent?: { due_date: string; terms_days: number; terms_label: string } | null;
  /** Late by the one rule (oliver-api lib/lateInvoices.js); read through isLateRow. */
  is_late?: boolean | null;
  stripe_payment_url?: string | null;
  sent_at?: string | null;
  paid_at?: string | null;
  created_at: string;
  updated_at: string;
  line_items?: InvoiceLineItem[];
  bill_to?: AddressBlock | null;
  service_location?: (AddressBlock & { location_id?: string | null }) | null;
  line_groups?: InvoiceLineGroup[];
  line_group_totals?: { subtotal: number; tax_amount: number; total: number } | null;
}

/** One address, on one line. Used by both blocks so they cannot read differently. */
function addressLine(a: AddressBlock["address"]): string {
  if (!a) return "";
  return [a.address_line_1, a.address_line_2, [a.city, a.state].filter(Boolean).join(", "), a.postal_code]
    .filter((x) => String(x ?? "").trim())
    .join(", ");
}

const FILTER_PILLS = [
  { key: "", label: "All" },
  { key: "draft", label: "Draft" },
  // Unpaid = everything a customer still owes (sent + past due + part-paid); Sent = only what is marked sent. Codex round 2, 7 Dec 2026.
  { key: UNPAID_PILL_STATUS, label: "Unpaid" },
  { key: "sent", label: "Sent" },
  { key: "paid", label: "Paid" },
  { key: "refunded", label: "Refunded" },
  { key: "void", label: "Void" },
];

function fmtMoney(n?: number | null) {
  return `$${Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
// Dates on the BUSINESS's clock, not the browser's (13 Nov 2026, lib/businessDates.ts): fmtDate for
// an instant (issued, sent, paid); fmtDay for the due date, a day picked on the calendar and stored
// as midnight UTC, which the browser's clock west of Greenwich read as the day before.
function fmtDate(d?: string | null) {
  return formatBusinessDate(d);
}
function fmtDay(d?: string | null) {
  return formatDeadlineDay(d);
}

// ── Page ─────────────────────────────────────────────────────────────────────

export function OliverInvoicesPage() {
  useBusinessTimeZone(); // dates on the business's clock; re-renders when the zone arrives (13 Nov 2026)
  // Reports covering THIS function (Brandon 2026-08-14). Above any early
  // return — a hook below one runs on some renders only.
  const insightsPayload = useProductInsightsPayload('oliver').payload;

  const { get, post, patch, del, ready } = useOliverApi();
  const loc = useOliverLocations();
  const { instance } = useMsal();
  // useActiveAccount, NOT useMsal().accounts[0]: under VITE_DEV_AUTH=1 there
  // is no MSAL session, so accounts[0] is undefined and every `if (!account)`
  // guard below it turns the control into a button that does nothing.
  const activeAccount = useActiveAccount();
  const [rows, setRows] = useState<InvoiceRow[]>([]);
  // The list is one page of the business's invoices; the cards and the pill
  // counts are the whole business (lib/invoiceList.ts says why).
  const [page, setPage] = useState(1);
  // The column sort is the server's, over every invoice (D-CODEX-INVOICE-SORT-ONE-PAGE, 7 Dec 2026).
  const [sort, setSort] = useState<InvoiceSort>({ key: "issuedAt", direction: "desc" });
  const [summary, setSummary] = useState<InvoiceListSummary>(EMPTY_INVOICE_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");
  // D-CODEX-INVOICE-SEARCH-FULL-COMPANY (7 Dec 2026): every keystroke used to reload and swap the whole
  // page for "Loading...", unmounting the search box, so typing a full company name lost letters. The
  // box now keeps what is typed, the list asks after a short pause, and later loads keep the page up.
  const [searchSent, setSearchSent] = useState("");
  const loadedOnce = useRef(false);
  useEffect(() => {
    const t = setTimeout(() => setSearchSent(search), 300);
    return () => clearTimeout(t);
  }, [search]);
  const [showCreate, setShowCreate] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState<"send" | "mark-paid" | null>(null);
  const [bulkResult, setBulkResult] = useState<{ kind: "send" | "mark-paid"; ok: number; failed: number; noStripe?: StripeNotConnectedError } | null>(null);

  // The app's own question box (BASE-10): no browser confirm or prompt on this page.
  const [ask, setAsk] = useState<ConfirmAsk | null>(null);
  const [bulkPaid, setBulkPaid] = useState<{ method: string; paidAt: string } | null>(null);

  function bulkSendDrafts() {
    const draftIds = rows.filter((r) => selected.has(r.id) && r.status === "draft").map((r) => r.id);
    if (!draftIds.length) return;
    setAsk({
      title: `Send ${draftIds.length} draft invoice${draftIds.length === 1 ? "" : "s"}?`,
      body: `Each one is emailed to its bill-to contact with a pay link. This cannot be unsent.`,
      confirmLabel: `Yes, send ${draftIds.length === 1 ? "it" : "them"}`,
      onConfirm: () => void runBulkSendDrafts(draftIds),
    });
  }

  async function runBulkSendDrafts(draftIds: string[]) {
    setBulkBusy("send");
    setBulkResult(null);
    let ok = 0;
    let failed = 0;
    let noStripe: StripeNotConnectedError | undefined;
    await Promise.all(draftIds.map(async (id) => {
      try { await post(`/invoices/${id}/send`); ok++; }
      catch (e) { failed++; if (isStripeNotConnected(e)) noStripe = e; }
    }));
    setBulkResult({ kind: "send", ok, failed, noStripe });
    setSelected(new Set());
    setBulkBusy(null);
    await reload();
    setTimeout(() => setBulkResult(null), 6000);
  }

  // G1 decision 9: an in-page box with Method and Date received, in place of the browser prompt.
  function bulkMarkPaid() {
    const sentRows = rows.filter((r) => selected.has(r.id) && isOwedStatus(r.status));
    if (!sentRows.length) return;
    setBulkPaid({ method: "check", paidAt: todayForDateBox() });
  }

  async function runBulkMarkPaid(method: string, paidAt: string) {
    const sentRows = rows.filter((r) => selected.has(r.id) && isOwedStatus(r.status));
    setBulkPaid(null);
    if (!sentRows.length) return;
    setBulkBusy("mark-paid");
    setBulkResult(null);
    let ok = 0;
    let failed = 0;
    await Promise.all(sentRows.map(async (r) => {
      try {
        // Mark each invoice paid for its full balance. Backend defaults to balance_due
        // when amount is omitted, so we pass nothing and let it figure out the amount.
        await post(`/invoices/${r.id}/mark-paid`, {
          amount: Number(r.balanceDue ?? r.amount), method,
          paid_at: paidAt ? new Date(paidAt + "T12:00:00").toISOString() : undefined,
        });
        ok++;
      } catch { failed++; }
    }));
    setBulkResult({ kind: "mark-paid", ok, failed });
    setSelected(new Set());
    setBulkBusy(null);
    await reload();
    setTimeout(() => setBulkResult(null), 6000);
  }

  async function exportCsv() {
    const account = activeAccount;
    if (!account) return;
    setExporting(true);
    try {
      const qs = filter ? `?status=${encodeURIComponent(filter)}` : "";
      await oliverDownload(instance, account, withLocation(`/exports/invoices.csv${qs}`, loc.selectedLocationId), `invoices-${new Date().toISOString().slice(0, 10)}.csv`);
    } catch (e) {
      console.error(e);
    } finally {
      setExporting(false);
    }
  }

  // Codex desktop r2 (9 Dec 2026): Home's Overdue card landed on Unpaid with draft invoices listed, because the
  // first (All) read finished after the Unpaid one and replaced it. Only the latest read may fill the page.
  const readSeq = useRef(0);
  const reload = useCallback(async () => {
    const mine = ++readSeq.current;
    setLoading(true);
    setError(null);
    try {
      const [data, sum] = await Promise.all([
        get<InvoiceRow[]>(withLocation(`/invoices?${invoiceListQuery({ status: filter, search: searchSent, page, sort })}`, loc.selectedLocationId)),
        get<unknown>(withLocation(`/invoices/summary?${invoiceSummaryQuery({ status: filter, search: searchSent })}`, loc.selectedLocationId)),
      ]);
      if (mine !== readSeq.current) return;
      setRows(data || []);
      setSummary(normalizeInvoiceSummary(sum));
    } catch (err) {
      if (mine === readSeq.current) setError(err);
    } finally {
      if (mine === readSeq.current) { loadedOnce.current = true; setLoading(false); }
    }
  }, [get, loc.selectedLocationId, filter, searchSent, page, sort]);

  useEffect(() => { if (ready) reload(); }, [ready, reload]);

  // A new filter or search starts at the first page; otherwise page 4 of a
  // narrower list is empty and looks like a bug.
  useEffect(() => { setPage(1); setSelected(new Set()); }, [filter, searchSent, loc.selectedLocationId, sort]);

  // When a Duplicate action fires from inside a drawer, jump to the new invoice.
  useEffect(() => {
    function onOpen(e: Event) {
      const id = (e as CustomEvent<{ invoiceId: string }>).detail?.invoiceId;
      if (id) { reload(); setDetailId(id); }
    }
    window.addEventListener("oliver:open-invoice", onOpen);
    return () => window.removeEventListener("oliver:open-invoice", onOpen);
  }, [reload]);

  // Deep-link: ?from_job=<id> or ?for_customer=<id> opens the creator pre-seeded.
  const [initialJobId, setInitialJobId] = useState<string | undefined>();
  const [initialContactId, setInitialContactId] = useState<string | undefined>();
  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    const fromJob = searchParams.get("from_job");
    const forCustomer = searchParams.get("for_customer");
    if (fromJob || forCustomer) {
      if (fromJob) setInitialJobId(fromJob);
      if (forCustomer) setInitialContactId(forCustomer);
      setShowCreate(true);
      const next = new URLSearchParams(searchParams);
      next.delete("from_job");
      next.delete("for_customer");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Deep-link: ?invoice=<id> opens that invoice's drawer, the same path as oliver:open-invoice
  // (ARGUS's "Open it" on an invoice it made or sent, 6 Nov 2026; lib/invoiceDeepLink.ts).
  useEffect(() => {
    const open = invoiceToOpen(searchParams);
    if (!open) return;
    setDetailId(open.invoiceId);
    setSearchParams(open.next, { replace: true });
  }, [searchParams, setSearchParams]);

  // Codex desktop r2 (9 Dec 2026, void-by-mistake): Home's Overdue invoices card opened All. ?filter=unpaid (or draft)
  // opens that filter, and the address then drops it so Back and the pills behave as usual.
  useEffect(() => {
    const f = searchParams.get("filter");
    if (!f) return;
    const pill = f === "unpaid" ? UNPAID_PILL_STATUS : f === "draft" ? "draft" : null;
    if (pill) setFilter(pill);
    const next = new URLSearchParams(searchParams);
    next.delete("filter");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  // The phone's Quick add / the home-screen shortcut: ?new=invoice opens the creator.
  useQuickAddParam("invoice", () => setShowCreate(true));

  // ── The month-end screen lives in the URL ─────────────────────────────
  // `?view=ready` rather than component state, so the browser's Back button
  // and the left-nav link both return to the list, and a link to the screen is
  // a link somebody can send — convention_back_button_top_left.
  const view = searchParams.get("view");
  const showReady = view === "ready";
  const openReady = useCallback(() => {
    const next = new URLSearchParams(searchParams);
    next.set("view", "ready");
    setSearchParams(next);
  }, [searchParams, setSearchParams]);
  const closeReady = useCallback(() => {
    const next = new URLSearchParams(searchParams);
    next.delete("view");
    setSearchParams(next);
  }, [searchParams, setSearchParams]);
  // Who to chase (7 Dec 2026, Brandon's money-loop walk): one row per customer,
  // a view of this page like Ready to invoice (?view=chase).
  const showChase = view === "chase";
  const openChase = useCallback(() => {
    const next = new URLSearchParams(searchParams);
    next.set("view", "chase");
    setSearchParams(next);
  }, [searchParams, setSearchParams]);
  /** The customer window a Who to chase row opened. */
  const [chaseOpen, setChaseOpen] = useState<
    { customerKind: "company"; customerLumenId: string } | { customerId: string } | null
  >(null);
  const [batchNote, setBatchNote] = useState<string | null>(null);

  // The server filtered and paged the rows (status pill, search, page).
  const filtered = rows;

  // Pill counts and the cards: the whole business, from /invoices/summary.
  const counts = useMemo(() => invoicePillCounts(summary), [summary]);

  const pills = FILTER_PILLS.map((p) => ({ ...p, count: counts[p.key] ?? 0 }));

  const kpis = {
    paid: summary.paid,
    outstanding: summary.outstanding,
    overdue: summary.overdue,
    overdueCount: summary.overdue_count,
  };
  const pageLabel = invoicePageLabel(page, summary.matching);

  const columns: Column<InvoiceRow>[] = [
    {
      key: "invoiceNumber",
      header: "Invoice #",
      sortable: true,
      sortAccessor: (r) => r.invoiceNumber,
      render: (r) => <span className="font-medium text-oliver-teal">{r.invoiceNumber}</span>,
    },
    {
      key: "customer",
      header: "Customer",
      sortable: true,
      sortAccessor: (r) => r.customerName?.toLowerCase() ?? "",
      render: (r) => r.customerName || <span className="text-slate-400">—</span>,
    },
    {
      key: "jobTitle",
      header: "Job",
      render: (r) => <span className="text-sm text-slate-600 line-clamp-1">{r.jobTitle || "—"}</span>,
    },
    ...(loc.multi ? [{
      key: "location", header: "Location",
      render: (r: InvoiceRow) => <span className="text-xs text-slate-600">{locationNameOf(rowLocationId(r), loc.locations, rowLocationName(r)) || "—"}</span>,
    } satisfies Column<InvoiceRow>] : []),
    {
      key: "amount",
      header: "Amount",
      align: "right",
      sortable: true,
      sortAccessor: (r) => Number(r.amount),
      render: (r) => {
        // On-site flow Phase B: "Deposit received" under the amount on a row
        // whose quote deposit was booked against it — the customer owes the
        // rest, not the whole.
        const deposit = depositReceivedOf(r);
        return (
          <span className="inline-flex flex-col items-end">
            <span className="font-medium tabular-nums">{fmtMoney(r.amount)}</span>
            {deposit !== null && (
              <span className="text-[11px] text-emerald-700 tabular-nums" data-testid="deposit-received">{depositReceivedLabel(deposit)}</span>
            )}
          </span>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortAccessor: (r) => r.status,
      render: (r) => (<StatusBadge status={invoiceStatusWord(r.status, isLateRow(r))} />),
    },
    {
      key: "dueDate",
      header: "Due",
      sortable: true,
      sortAccessor: (r) => r.dueDate ?? "",
      render: (r) => <span className="text-sm text-slate-600">{fmtDay(r.dueDate)}</span>,
    },
    {
      key: "issuedAt",
      header: "Issued",
      sortable: true,
      sortAccessor: (r) => r.issuedAt,
      render: (r) => <span className="text-sm text-slate-500">{fmtDate(r.issuedAt)}</span>,
    },
  ];

  // The month-end screen is a VIEW of this page, not a page of its own: it is
  // reached from Invoices, it returns to Invoices, and what it creates lands in
  // this list. One route, one nav item, Back top-left.
  if (showReady) {
    return (
      <OliverPageWrapper title="Invoices" subtitle="Ready to invoice" error={null} loading={false}>
        <ReadyToInvoicePanel
          api={{ get, post }}
          onBack={closeReady}
          onCreated={(result) => {
            const made = result?.created?.length ?? 0;
            const failed = result?.failed?.length ?? 0;
            setBatchNote(
              `${made} invoice${made === 1 ? "" : "s"} created${failed ? ` · ${failed} failed` : ""}.`
              + (made ? ` ${result.created.map((c) => c.invoiceNumber).join(", ")}` : ""),
            );
            closeReady();
            void reload();
            // The first one OPENS, so the line groups are seen rather than
            // assumed — "Create invoices" that only changes a count is a button
            // nobody trusts.
            if (result?.created?.[0]?.invoiceId) setDetailId(result.created[0].invoiceId);
          }}
        />
      </OliverPageWrapper>
    );
  }

  if (showChase) {
    return (
      <OliverPageWrapper title="Invoices" subtitle="Who to chase" error={null} loading={false}>
        <WhoToChasePanel
          api={{ get }}
          onBack={closeReady}
          detail={insightsPayload?.detail}
          onOpenRow={(row) => {
            const t = chaseRowTarget(row);
            if (!t) return;
            if ("invoiceId" in t) setDetailId(t.invoiceId);
            else setChaseOpen(t);
          }}
        />
        {chaseOpen && (
          <CustomerModal
            {...chaseOpen}
            initialSection="invoices"
            initialInvoiceFilter="all"
            onClose={() => setChaseOpen(null)}
            onChanged={() => { void reload(); }}
            api={{ get, post, patch, del }}
          />
        )}
        {detailId && (
          <InvoiceDetailDrawer
            invoiceId={detailId}
            onClose={() => setDetailId(null)}
            onChanged={() => { reload(); }}
            api={{ get, post, patch }}
          />
        )}
      </OliverPageWrapper>
    );
  }

  return (
    <OliverPageWrapper title="Invoices" subtitle="Invoice management" error={error} loading={loading && !loadedOnce.current}>
      {/* Who to chase is a view of this page now, one row per customer
          (7 Dec 2026); Receivables aging stays the Insights report. */}
      <ReportBar product="oliver" detail={insightsPayload?.detail}
        lead={
          <button type="button" data-tour="oliver-who-to-chase" onClick={openChase}
            title="Who owes you money, one row per customer, most owed first"
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#2D9CDB] hover:text-[#2D9CDB]">
            Who to chase: total owed per customer
          </button>
        }
        reports={[
          { id: 'oliver_invoice_aging', label: 'Receivables aging' },
        ]} />
      <PageHeader
        title="Invoices"
        subtitle="Send, track, and reconcile invoices through Stripe"
        actions={
          <>
            <Button
              data-tour="oliver-ready-to-invoice"
              variant="secondary"
              onClick={openReady}
              title="Bill a month's finished work in one go: one invoice per customer, with a section for each of their sites"
            >
              Ready to invoice
            </Button>
            <Button variant="secondary" onClick={exportCsv} disabled={exporting || !rows.length} title="Download this list as a CSV file">
              {exporting ? "Exporting…" : "Export CSV"}
            </Button>
            {!showCreate && <Button variant="primary" data-tour="new-invoice" onClick={() => setShowCreate(true)} title="Raise a single invoice by hand">+ Create invoice</Button>}
          </>
        }
      />

      {batchNote && (
        <div className="card" style={{ background: "#D1FAE5", border: "1px solid #6EE7B7", marginBottom: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#065F46" }}>{batchNote}</span>
            <button type="button" onClick={() => setBatchNote(null)} title="Dismiss this message"
              style={{ background: "transparent", border: 0, color: "#065F46", cursor: "pointer", fontSize: 16 }}>×</button>
          </div>
        </div>
      )}

      {/* BASE-17 (28 Nov 2026): the shared number tiles; same four numbers, same look. */}
      <NumberRow>
        <KPICard label="Paid all-time" value={fmtMoney(kpis.paid)} hint={`${summary.paid_count} paid`} />
        <KPICard label="Outstanding" value={fmtMoney(kpis.outstanding)} hint={`${summary.outstanding_count} owed`} />
        <KPICard label="Overdue" value={fmtMoney(kpis.overdue)} valueColor={kpis.overdue > 0 ? "#D97706" : undefined} hint={`${kpis.overdueCount} past due`} />
        <KPICard label="Drafts" value={counts["draft"] ?? 0} hint="awaiting send" />
      </NumberRow>

      {showCreate && (
        /* Founder 2026-08-19: invoices get the same treatment as quotes — a
           pop-up modal ON the branded document (accent bar, logo, footer as
           the customer receives it), not a screen-switching inline card. */
        <IadmModal
          open
          onClose={() => { setShowCreate(false); setInitialJobId(undefined); setInitialContactId(undefined); }}
          product="oliver"
          eyebrow="OLIVER · BILLING"
          title="New invoice"
          subtitle="What you see here is what the customer receives."
          size="info"
        >
          <div style={{ padding: 20, background: "#EEF3F6" }}>
            <DocumentBrandFrame get={get} docLabel="INVOICE">
              <InvoiceCreateForm
                onCreated={() => { setShowCreate(false); setInitialJobId(undefined); setInitialContactId(undefined); reload(); }}
                onCancel={() => { setShowCreate(false); setInitialJobId(undefined); setInitialContactId(undefined); }}
                initialJobId={initialJobId}
                initialContactId={initialContactId}
              />
            </DocumentBrandFrame>
          </div>
        </IadmModal>
      )}

      {!summary.total && !rows.length && !showCreate ? (
        <EmptyState
          title="No invoices yet"
          description="Create your first invoice to start collecting payments. Each invoice generates a Stripe-hosted Pay Now link."
          action={<Button variant="primary" data-tour="new-invoice" onClick={() => setShowCreate(true)}>+ Create invoice</Button>}
        />
      ) : (
        <>
          <FilterBar
            pills={pills}
            activePill={filter}
            onPillChange={setFilter}
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search invoice #, customer, job…"
          />
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <button type="button" data-invoice-biggest-unpaid aria-pressed={isBiggestUnpaid(filter, sort)}
              onClick={() => { if (isBiggestUnpaid(filter, sort)) { setFilter(""); setSort({ key: "issuedAt", direction: "desc" }); } else { setFilter(BIGGEST_UNPAID.status); setSort({ ...BIGGEST_UNPAID.sort }); } }}
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${isBiggestUnpaid(filter, sort) ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`}>
              Biggest unpaid
            </button>
          </div>

          {bulkResult && (
            <div className="card" style={{ background: "#D1FAE5", border: "1px solid #6EE7B7", marginBottom: 8 }}>
              <div style={{ fontSize: 12, color: "#065F46" }}>
                {bulkResult.ok} invoice{bulkResult.ok === 1 ? "" : "s"} {bulkResult.kind === "send" ? "sent" : "marked paid"}
                {bulkResult.failed > 0 ? ` · ${bulkResult.failed} failed` : ""}.
              </div>
              {bulkResult.noStripe && (
                <div style={{ marginTop: 6 }}>
                  <StripeNotConnectedNotice message={bulkResult.noStripe.message} settingsPath={bulkResult.noStripe.settingsPath} compact />
                </div>
              )}
            </div>
          )}

          {selected.size > 0 && (() => {
            const sel = rows.filter((r) => selected.has(r.id));
            const draftCount = sel.filter((r) => r.status === "draft").length;
            const sentCount = sel.filter((r) => isOwedStatus(r.status)).length;
            return (
              // BASE-16 (28 Nov 2026): the shared bulk bar; same words, same buttons.
              <BulkBar count={selected.size} detail={`(${draftCount} draft${draftCount === 1 ? "" : "s"} · ${sentCount} sent)`}
                onClear={() => setSelected(new Set())} clearTitle="Untick every invoice">
                <Button variant="secondary" data-tour="invoices-bulk-paid" onClick={bulkMarkPaid} disabled={!!bulkBusy || sentCount === 0} title="Record a payment on every sent invoice you have ticked">
                  {bulkBusy === "mark-paid" ? "Marking…" : `Mark ${sentCount} as paid`}
                </Button>
                <Button variant="primary" onClick={bulkSendDrafts} disabled={!!bulkBusy || draftCount === 0} title="Email every draft invoice you have ticked">
                  {bulkBusy === "send" ? "Sending…" : `Send ${draftCount} draft${draftCount === 1 ? "" : "s"}`}
                </Button>
              </BulkBar>
            );
          })()}

          <DataTable
            rows={filtered}
            columns={columns}
            rowKey={(r) => r.id}
            phoneLine={(r) => (
              <span data-invoice-line className="block min-w-0">
                <span className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="min-w-0 truncate font-semibold text-slate-900">{r.customerName || r.invoiceNumber}</span>
                  <span className="shrink-0 font-semibold tabular-nums">{fmtMoney(r.amount)}</span>
                </span>
                <span className="block truncate text-[11px] text-slate-600" data-invoice-state>{r.invoiceNumber} · {invoiceStateLine(r.status, isLateRow(r))} · due {fmtDay(r.dueDate)}</span>
              </span>
            )}
            onRowClick={(r) => setDetailId(r.id)}
            sort={sort}
            onSortChange={setSort}
            emptyMessage="No invoices match these filters."
            selectedIds={selected}
            onSelectionChange={setSelected}
            isRowSelectable={(r) => r.status === "draft" || isOwedStatus(r.status)}
          />

          {/* BASE-6 (28 Nov 2026): the shared pager; same buttons, same label. */}
          <Pager page={page} total={summary.matching} perPage={INVOICE_PAGE_SIZE} onPage={setPage}
            prevTitle="The newer invoices" nextTitle="The older invoices" testId="invoice-pager" />
        </>
      )}

      {detailId && (
        <InvoiceDetailDrawer
          invoiceId={detailId}
          onClose={() => setDetailId(null)}
          onChanged={() => { reload(); }}
          api={{ get, post, patch }}
        />
      )}

      <ConfirmDialog ask={ask} product="oliver" onClose={() => setAsk(null)} />

      {bulkPaid && (() => {
        const sentRows = rows.filter((r) => selected.has(r.id) && isOwedStatus(r.status));
        const total = sentRows.reduce((s, r) => s + Number(r.balanceDue ?? r.amount ?? 0), 0);
        return (
          <IadmModal
            open
            onClose={() => setBulkPaid(null)}
            product="oliver"
            size="confirm"
            eyebrow={BULK_PAID_WORDS.eyebrow}
            title={bulkPaidTitle(sentRows.length, total)}
            footer={
              <>
                <IadmButton variant="ghost" onClick={() => setBulkPaid(null)} title="Go back without marking anything">{BULK_PAID_WORDS.cancel}</IadmButton>
                <IadmButton variant="accent" product="oliver" data-tour="invoices-bulk-paid-go" title="Mark every ticked invoice paid in full"
                  onClick={() => void runBulkMarkPaid(bulkPaid.method, bulkPaid.paidAt)}>
                  {BULK_PAID_WORDS.confirm}
                </IadmButton>
              </>
            }
          >
            <div data-tour="invoices-bulk-paid-box" style={{ padding: 18, display: "grid", gap: 12 }}>
              <div style={{ fontSize: 13, lineHeight: 1.55, color: "#334155" }}>{BULK_PAID_WORDS.body}</div>
              <label style={{ display: "block" }}>
                <span style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#5A7A8A", marginBottom: 4 }}>Method</span>
                <select value={bulkPaid.method} onChange={(e) => setBulkPaid({ ...bulkPaid, method: e.target.value })}
                  style={{ width: "100%", padding: "8px 10px", fontSize: 13, border: "1px solid rgba(45,156,219,0.28)", borderRadius: 6, minHeight: 36 }}>
                  {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </label>
              <label style={{ display: "block" }}>
                <span style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#5A7A8A", marginBottom: 4 }}>Date received</span>
                <input type="date" value={bulkPaid.paidAt} onChange={(e) => setBulkPaid({ ...bulkPaid, paidAt: e.target.value })}
                  style={{ width: "100%", padding: "8px 10px", fontSize: 13, border: "1px solid rgba(45,156,219,0.28)", borderRadius: 6, minHeight: 36 }} />
              </label>
            </div>
          </IadmModal>
        );
      })()}
    </OliverPageWrapper>
  );
}

// ── Detail Drawer ────────────────────────────────────────────────────────────

interface DrawerProps {
  invoiceId: string;
  onClose: () => void;
  onChanged: () => void;
  api: {
    get: <T>(p: string) => Promise<T>;
    post: <T>(p: string, b?: unknown) => Promise<T>;
    patch: <T>(p: string, b: unknown) => Promise<T>;
  };
}

/** The "Recorded ..." line for an invoice whose window is open, kept across the list's reload. */
const PAID_NOTES = new Map<string, string>();

export function InvoiceDetailDrawer({ invoiceId, onClose: closeWindow, onChanged, api }: DrawerProps) {
  const onClose = () => { PAID_NOTES.delete(invoiceId); closeWindow(); };
  const { instance } = useMsal();
  // useActiveAccount, NOT useMsal().accounts[0]: under VITE_DEV_AUTH=1 there
  // is no MSAL session, so accounts[0] is undefined and every `if (!account)`
  // guard below it turns the control into a button that does nothing.
  const activeAccount = useActiveAccount();
  const [inv, setInv] = useState<InvoiceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [noStripe, setNoStripe] = useState<StripeNotConnectedError | null>(null);
  const [refundOpen, setRefundOpen] = useState(false);
  const [ask, setAsk] = useState<ConfirmAsk | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  // The note outlives the list's reload, which remounts this window (found clicking, 28 Nov 2026: the
  // "Recorded ... (#3104)" line never showed).
  const [paidNote, setPaidNoteState] = useState<string | null>(() => PAID_NOTES.get(invoiceId) || null);
  const setPaidNote = (msg: string | null) => { if (msg) PAID_NOTES.set(invoiceId, msg); else PAID_NOTES.delete(invoiceId); setPaidNoteState(msg); };
  const [editing, setEditing] = useState(false);
  const [editItems, setEditItems] = useState<Array<{ description: string; quantity: number; unit_price: number; is_tax: boolean }>>([]);
  const [editDueDate, setEditDueDate] = useState<string>("");

  async function downloadPdf() {
    const account = activeAccount;
    if (!account || !inv) return;
    try {
      const res = await oliverFetchRaw(instance, account, `/invoices/${inv.invoice_id}/pdf`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${inv.invoice_number}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setErr(`PDF download failed: ${(e as Error).message}`);
    }
  }

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const d = await api.get<InvoiceDetail>(`/invoices/${invoiceId}`);
      setInv(d);
    } finally {
      setLoading(false);
    }
  }, [api, invoiceId]);

  useEffect(() => { reload(); }, [reload]);

  if (loading || !inv) {
    return (
      <DetailDrawer open onClose={onClose} title="Loading…" width="xl">
        <div className="text-sm text-slate-500">Loading invoice…</div>
      </DetailDrawer>
    );
  }

  async function send() {
    setBusy("send"); setErr(null); setNoStripe(null);
    try {
      await api.post(`/invoices/${inv!.invoice_id}/send`);
      await reload();
      onChanged();
    } catch (e) {
      const m = (e as Error).message || "";
      if (isStripeNotConnected(e)) {
        setNoStripe(e);
      } else {
        setErr(`Send failed: ${m}`);
      }
    } finally { setBusy(null); }
  }

  function voidInvoice() {
    setAsk({
      title: "Void this invoice?",
      body: "It stays on the record but is no longer owed. This cannot be undone.",
      confirmLabel: "Yes, void it",
      onConfirm: () => void runVoid(),
    });
  }
  async function runVoid() {
    setBusy("void"); setErr(null);
    try {
      await api.post(`/invoices/${inv!.invoice_id}/void`);
      await reload();
      onChanged();
    } catch (e) { setErr(`Void failed: ${(e as Error).message}`); }
    finally { setBusy(null); }
  }

  function fullRefund() {
    setAsk({
      title: `Refund ${fmtMoney(inv!.amount_paid)}?`,
      body: "Everything paid on this invoice goes back to the customer. This cannot be undone.",
      confirmLabel: "Yes, refund it",
      onConfirm: () => void runFullRefund(),
    });
  }
  async function runFullRefund() {
    setBusy("refund"); setErr(null);
    try {
      await api.post(`/invoices/${inv!.invoice_id}/refund`);
      await reload();
      onChanged();
    } catch (e) { setErr(`Refund failed: ${(e as Error).message}`); }
    finally { setBusy(null); }
  }

  // Mark as paid opens the Record payment window with this invoice fixed (G1; the two browser prompt
  // boxes are gone). An invoice with nothing owed has no payment to record: one press marks it paid.
  async function markPaid() {
    if (!nothingOwed(inv!)) { setPaidNote(null); setPayOpen(true); return; }
    setBusy("markpaid"); setErr(null);
    try {
      await api.post(`/invoices/${inv!.invoice_id}/mark-paid`, {});
      await reload();
      onChanged();
    } catch (e) { setErr(`Mark paid failed: ${(e as Error).message}`); }
    finally { setBusy(null); }
  }

  function markUncollectible() {
    setAsk({
      title: "Mark this invoice uncollectible?",
      body: "It is written off as money you will not collect, and voided. This cannot be undone.",
      confirmLabel: "Yes, write it off",
      onConfirm: () => void runUncollectible(),
    });
  }
  async function runUncollectible() {
    setBusy("uncollectible"); setErr(null);
    try {
      await api.post(`/invoices/${inv!.invoice_id}/mark-uncollectible`);
      await reload();
      onChanged();
    } catch (e) { setErr(`Mark uncollectible failed: ${(e as Error).message}`); }
    finally { setBusy(null); }
  }

  async function duplicate() {
    setBusy("duplicate"); setErr(null);
    try {
      const dup = await api.post<{ invoice_id: string }>(`/invoices/${inv!.invoice_id}/duplicate`);
      onChanged();
      // Hop the drawer to the new draft so the user can immediately edit + send.
      onClose();
      // The parent reload + opening logic doesn't expose a "switch invoice" API,
      // so emit a custom event the page listens for.
      window.dispatchEvent(new CustomEvent("oliver:open-invoice", { detail: { invoiceId: dup.invoice_id } }));
    } catch (e) { setErr(`Duplicate failed: ${(e as Error).message}`); }
    finally { setBusy(null); }
  }

  function startEdit() {
    if (!inv) return;
    setEditItems((inv.line_items ?? []).map((li) => ({
      description: li.description,
      quantity: Number(li.quantity),
      unit_price: Number(li.unit_price),
      is_tax: !!li.is_tax,
    })));
    setEditDueDate(inv.due_date ? new Date(inv.due_date).toISOString().slice(0, 10) : "");
    setEditing(true);
    setErr(null);
  }

  /** Resolves false when nothing was saved, so the unsaved-changes question keeps the window open. */
  async function saveEdit(): Promise<boolean> {
    setBusy("save"); setErr(null);
    try {
      const cleaned = editItems.filter((it) => it.description.trim() && Number(it.unit_price) >= 0);
      if (!cleaned.length) { setErr("Add at least one line item."); setBusy(null); return false; }
      await api.patch(`/invoices/${inv!.invoice_id}`, {
        line_items: cleaned,
        due_date: editDueDate || null,
      });
      setEditing(false);
      await reload();
      onChanged();
      return true;
    } catch (e) {
      setErr(`Save failed: ${(e as Error).message}`);
      return false;
    } finally { setBusy(null); }
  }

  function updateEditItem(idx: number, patch: Partial<{ description: string; quantity: number; unit_price: number; is_tax: boolean }>) {
    setEditItems((prev) => prev.map((it, i) => i === idx ? { ...it, ...patch } : it));
  }
  function removeEditItem(idx: number) {
    setEditItems((prev) => prev.filter((_, i) => i !== idx));
  }
  function addEditLine() {
    setEditItems((prev) => [...prev, { description: "", quantity: 1, unit_price: 0, is_tax: false }]);
  }
  function addEditTaxLine() {
    setEditItems((prev) => [...prev, { description: "Sales Tax", quantity: 1, unit_price: 0, is_tax: true }]);
  }

  const overdue = isLateRow(inv);
  const refundable = Number(inv.amount_paid || 0) - Number(inv.total_refunded || 0);

  return (
    <DetailDrawer
      open
      onClose={onClose}
      title={inv.invoice_number}
      subtitle={`Issued ${fmtDate(inv.created_at)} · Total ${fmtMoney(inv.total)}`}
      width="xl"
      // BASE-12: the header's right side is the record's status; the download and the outside link
      // moved under "More" in the footer.
      headerActions={<span data-tour="invoice-window-status"><StatusBadge status={invoiceStatusWord(inv.status, overdue)} size="md" /></span>}
      // BASE-15: an edit in progress asks before the window closes.
      dirty={editing}
      onSaveBeforeClose={saveEdit}
      footer={
        // BASE-11 and BASE-14: destructive actions on the left as red-outline buttons, the next step as the
        // one accent button, two ghost buttons at most, the rest under "More". Every action the old footer
        // had is here (test/invoice-window-parity.test.mjs): Duplicate, Void, Mark as paid, Send invoice,
        // Mark uncollectible, Partial refund, Refund, Download PDF, Open in Stripe.
        // D-INVOICE-PAST-DUE-NO-ACTIONS (readiness audit, 22 Nov 2026): a past-due or part-paid invoice
        // is owed like a sent one. Void only while nothing has been paid on it (the server refuses otherwise).
        <RecordWindowFooter product="oliver" actions={[
          inv.status === "draft" && { key: "send", label: "Send invoice", tone: "accent", onClick: () => void send(), busy: busy === "send", title: "Email this invoice to the bill-to contact with a pay link", tour: "invoice-send" },
          isOwedStatus(inv.status) && { key: "mark-paid", label: nothingOwed(inv) ? RECORD_PAYMENT_WORDS.nothingOwedButton : RECORD_PAYMENT_WORDS.recordButton, tone: "accent", onClick: () => void markPaid(), busy: busy === "markpaid", title: nothingOwed(inv) ? RECORD_PAYMENT_WORDS.nothingOwedTitle : "Record a payment you took outside the system (cash, check or wire): opens the payment form", tour: "invoice-mark-paid" },
          inv.status === "draft" && { key: "mark-paid", label: nothingOwed(inv) ? RECORD_PAYMENT_WORDS.nothingOwedButton : RECORD_PAYMENT_WORDS.recordButton, onClick: () => void markPaid(), busy: busy === "markpaid", title: nothingOwed(inv) ? RECORD_PAYMENT_WORDS.nothingOwedTitle : "Record a payment you took outside the system (cash, check or wire): opens the payment form", tour: "invoice-mark-paid" },
          { key: "duplicate", label: "Duplicate", onClick: () => void duplicate(), busy: busy === "duplicate", title: "Copy this invoice into a new draft" },
          (inv.status === "draft" || (isOwedStatus(inv.status) && !(Number(inv.amount_paid) > 0))) && { key: "void", label: "Void", tone: "danger", onClick: voidInvoice, busy: busy === "void", title: "Cancel this invoice. It stays on the record but is no longer owed." },
          isOwedStatus(inv.status) && { key: "uncollectible", label: "Mark uncollectible", tone: "danger", onClick: markUncollectible, busy: busy === "uncollectible", title: "Write this off as money you will not collect" },
          inv.status === "paid" && refundable > 0 && { key: "refund", label: `Refund ${fmtMoney(refundable)}`, tone: "danger", onClick: fullRefund, busy: busy === "refund", title: "Refund everything that was paid on this invoice" },
          inv.status === "paid" && refundable > 0 && { key: "partial-refund", label: "Partial refund\u2026", tone: "danger", onClick: () => setRefundOpen(true), title: "Refund part of what was paid" },
          { key: "pdf", label: "Download PDF", inMore: true, onClick: () => void downloadPdf(), title: "Download this invoice as a PDF, exactly as the customer receives it" },
          inv.stripe_payment_url ? { key: "stripe", label: "Open in Stripe", inMore: true, href: inv.stripe_payment_url, title: "Open the pay page your customer sees" } : null,
        ]} />
      }
    >
      <ConfirmDialog ask={ask} product="oliver" onClose={() => setAsk(null)} z={60} />
      {payOpen && (
        <RecordPaymentWindow
          api={{ get: api.get, post: api.post }}
          invoice={{
            id: inv.invoice_id, invoice_number: inv.invoice_number, total: Number(inv.total || 0),
            balance_due: Number(inv.balance_due) || (Number(inv.total) - Number(inv.amount_paid || 0)),
            customer_name: inv.bill_to?.company || inv.bill_to?.name || null, status: inv.status,
          }}
          onClose={() => setPayOpen(false)}
          onRecorded={async (msg) => { setPayOpen(false); setPaidNote(msg); await reload(); onChanged(); }}
        />
      )}
      {paidNote && <div data-tour="invoice-paid-note" className="mb-4 rounded-lg bg-emerald-50 ring-1 ring-emerald-200 px-4 py-2 text-sm text-emerald-800">{"\u2713"} {paidNote}</div>}
      {err && <div className="mb-4 rounded-lg bg-red-50 ring-1 ring-red-200 px-4 py-2 text-sm text-red-800">{err}</div>}
      {noStripe && <div className="mb-4"><StripeNotConnectedNotice message={noStripe.message} settingsPath={noStripe.settingsPath} /></div>}

      <div className="flex items-center gap-2 mb-5">
        {inv.paid_at && <span className="text-sm text-slate-500">Paid {fmtDate(inv.paid_at)}</span>}
        {inv.sent_at && !inv.paid_at && <span className="text-sm text-slate-500">Sent {fmtDate(inv.sent_at)}</span>}
        {/* Every invoice has a due date (D-INVOICE-NO-DUE-DATE-NEVER-LATE, 22 Nov 2026). */}
        {!inv.paid_at && inv.due_date && <span className="text-sm text-slate-700 font-medium" data-invoice-due>· Due {fmtDueDay(inv.due_date)}</span>}
        {!inv.paid_at && !inv.due_date && inv.due_when_sent && (
          <span className="text-sm text-slate-700" data-invoice-due-when-sent>
            · Due {fmtDueDay(inv.due_when_sent.due_date)} if you send it today ({inv.due_when_sent.terms_label}). Edit to set another date.
          </span>
        )}
      </div>

      {/* ── BILL TO + SERVICE LOCATIONS ─────────────────────────────────
          §9.6: "GET /invoices/:id returns bill_to — print it as the BILL TO
          block". The owner's screen shows what the customer's copy shows; it
          used to show neither, so "who is this addressed to?" could only be
          answered by opening the PDF. */}
      {(inv.bill_to || inv.service_location || (inv.line_groups?.length ?? 0) > 0) && (
        <div className="grid gap-4 mb-5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
          {inv.bill_to && (
            <div className="rounded-xl ring-1 ring-gray-200 p-4" data-testid="bill-to-block">
              <div className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500 mb-1">Bill to</div>
              <div className="text-sm font-semibold text-slate-900">
                {inv.bill_to.company || inv.bill_to.name || "—"}
              </div>
              {inv.bill_to.company && inv.bill_to.name && (
                <div className="text-xs text-slate-600">Attn: {inv.bill_to.name}</div>
              )}
              {inv.bill_to.email && <div className="text-xs text-slate-600">{inv.bill_to.email}</div>}
              {addressLine(inv.bill_to.address) && (
                <div className="text-xs text-slate-600 mt-1">{addressLine(inv.bill_to.address)}</div>
              )}
              <div className="text-xs text-slate-500 mt-1">
                {inv.bill_to.payment_terms_days != null ? termsLabel(inv.bill_to.payment_terms_days) : "Your payment terms"}
                {inv.bill_to.po_number ? ` · PO ${inv.bill_to.po_number}` : ""}
                {inv.bill_to.tax_exempt ? " · Tax exempt" : ""}
              </div>
            </div>
          )}

          {/* One site, or the several a batch invoice covers. Both from the
              same shape, so a single-site invoice reads exactly as it did. */}
          {(() => {
            const sited = (inv.line_groups || []).filter((g) => g.location_id);
            if (sited.length > 1) {
              return (
                <div className="rounded-xl ring-1 ring-gray-200 p-4" data-testid="service-location-block">
                  <div className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500 mb-1">
                    Service locations ({sited.length})
                  </div>
                  {sited.map((g) => (
                    <div key={g.location_id} className="mb-1">
                      <div className="text-sm font-semibold text-slate-900">{g.name || "This site"}</div>
                      <div className="text-xs text-slate-600">{addressLine(g.address)}</div>
                      {g.po_number && <div className="text-xs text-slate-500">PO {g.po_number}</div>}
                    </div>
                  ))}
                </div>
              );
            }
            const one = inv.service_location || (sited.length === 1 ? {
              name: sited[0].name, address: sited[0].address, po_number: sited[0].po_number,
            } as AddressBlock : null);
            if (!one) return null;
            return (
              <div className="rounded-xl ring-1 ring-gray-200 p-4" data-testid="service-location-block">
                <div className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500 mb-1">Service location</div>
                <div className="text-sm font-semibold text-slate-900">{one.name || "—"}</div>
                <div className="text-xs text-slate-600">{addressLine(one.address)}</div>
                {one.po_number && <div className="text-xs text-slate-500">PO {one.po_number}</div>}
              </div>
            );
          })()}
        </div>
      )}

      {/* Summary block */}
      <div className="rounded-xl bg-slate-50 ring-1 ring-gray-200 p-4 mb-5">
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="text-slate-500">Subtotal</div>
          <div className="text-right tabular-nums">{fmtMoney(inv.subtotal)}</div>
          {Number(inv.tax_amount) > 0 && (
            <>
              <div className="text-slate-500">Tax</div>
              <div className="text-right tabular-nums">{fmtMoney(inv.tax_amount)}</div>
            </>
          )}
          {Number((inv as InvoiceDetail & { discount_amount?: number }).discount_amount || 0) > 0 && (
            <>
              <div className="text-emerald-700">
                Discount
                {(inv as InvoiceDetail & { discount_code?: string }).discount_code && (
                  <span style={{ marginLeft: 6, fontSize: 10, fontWeight: 600, padding: "1px 6px", borderRadius: 99, background: "#D1FAE5", color: "#047857", fontFamily: "monospace" }}>
                    {(inv as InvoiceDetail & { discount_code?: string }).discount_code}
                  </span>
                )}
              </div>
              <div className="text-right tabular-nums text-emerald-700">
                −{fmtMoney((inv as InvoiceDetail & { discount_amount?: number }).discount_amount || 0)}
                {inv.status === "draft" && (
                  <button
                    onClick={async () => {
                      try {
                        await api.post(`/coupons/remove`, { invoice_id: inv.invoice_id });
                        await reload();
                        onChanged();
                      } catch (e) {
                        setErr(`Remove coupon failed: ${(e as Error).message}`);
                      }
                    }}
                    style={{ marginLeft: 8, fontSize: 10, color: "#9333EA", background: "transparent", border: 0, textDecoration: "underline", cursor: "pointer" }}
                  >
                    remove
                  </button>
                )}
              </div>
            </>
          )}
          <div className="text-slate-700 font-semibold">Total</div>
          <div className="text-right tabular-nums font-semibold text-oliver-teal">{fmtMoney(inv.total)}</div>
          {Number(inv.amount_paid) > 0 && (
            <>
              <div className="text-emerald-700">Paid</div>
              <div className="text-right tabular-nums text-emerald-700">−{fmtMoney(inv.amount_paid)}</div>
            </>
          )}
          {Number(inv.total_refunded) > 0 && (
            <>
              <div className="text-purple-700">Refunded</div>
              <div className="text-right tabular-nums text-purple-700">+{fmtMoney(inv.total_refunded)}</div>
            </>
          )}
          {Number(inv.balance_due) !== 0 && (
            <>
              <div className="text-slate-700 font-semibold">Balance due</div>
              <div className="text-right tabular-nums font-semibold">{fmtMoney(inv.balance_due)}</div>
            </>
          )}
        </div>

        {/* Apply coupon affordance — draft only, hidden if a coupon already applied */}
        {inv.status === "draft" && !Number((inv as InvoiceDetail & { discount_amount?: number }).discount_amount || 0) && (
          <ApplyCouponInline
            onApply={async (code) => {
              await api.post(`/coupons/apply`, { code, invoice_id: inv.invoice_id });
              await reload();
              onChanged();
            }}
          />
        )}
      </div>

      {/* Line items — editable when draft */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <h3 className="text-sm font-semibold text-oliver-teal uppercase tracking-wide" style={{ margin: 0 }}>Line items</h3>
        {inv.status === "draft" && !editing && (
          <Button variant="secondary" onClick={startEdit} title="Change the lines on this draft">Edit</Button>
        )}
        {editing && (
          <div style={{ display: "flex", gap: 6 }}>
            <Button variant="secondary" onClick={addEditLine} title="Add another line to this invoice">+ Line</Button>
            <Button variant="secondary" onClick={addEditTaxLine} title="Add a tax line. Tax lines are never taxed again.">+ Tax line</Button>
          </div>
        )}
      </div>

      {!editing ? (
        // §9.6: "show group headings only when line_groups has more than one
        // sited group; a single-site invoice must look exactly as it does
        // today." That condition is the whole rule, and it is written once.
        (inv.line_groups || []).filter((g) => g.location_id).length > 1 ? (
          <div className="rounded-lg ring-1 ring-gray-200 mb-5 overflow-hidden" data-testid="line-groups">
            {(inv.line_groups || []).map((g) => (
              <div key={g.location_id || "none"} data-testid="line-group">
                <div className="px-3 py-2 bg-slate-100 flex justify-between gap-3">
                  <span className="text-xs font-bold text-slate-800">
                    {g.location_id ? (g.name || "This site") : "Not tied to a site"}
                    {addressLine(g.address) && <span className="font-normal text-slate-500"> · {addressLine(g.address)}</span>}
                    {g.po_number && <span className="font-normal text-slate-500"> · PO {g.po_number}</span>}
                  </span>
                  <span className="text-xs font-bold tabular-nums text-slate-800">{fmtMoney(g.subtotal)}</span>
                </div>
                {g.lines.map((li) => isChangeOrderHeader(li) ? (
                  <ChangeOrderHeaderRow key={li.line_item_id} description={li.description} />
                ) : (
                  <div key={li.line_item_id} className={`px-3 py-2 grid grid-cols-12 gap-2 items-center border-b border-gray-100 ${li.is_tax ? "bg-amber-50/50" : ""}`}>
                    <div className="col-span-7">
                      <div className="text-sm text-slate-800">{li.description}</div>
                      {li.is_tax && <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-100 text-amber-700">Tax</span>}
                    </div>
                    <div className="col-span-1 text-right text-xs text-slate-500 tabular-nums">{li.quantity}</div>
                    <div className="col-span-2 text-right text-sm tabular-nums">{fmtMoney(li.unit_price)}</div>
                    <div className="col-span-2 text-right text-sm font-medium tabular-nums">{fmtMoney(li.line_total)}</div>
                  </div>
                ))}
                {Number(g.tax_amount) > 0 && (
                  <div className="px-3 py-1.5 flex justify-between gap-3 text-xs text-slate-500 border-b border-gray-100">
                    <span>Tax{g.tax_rate != null ? ` · ${g.tax_rate}%` : ""} · {g.name || "this site"}</span>
                    <span className="tabular-nums">{fmtMoney(g.tax_amount)}</span>
                  </div>
                )}
              </div>
            ))}
            {inv.line_group_totals && (
              <div className="px-3 py-2 flex justify-between gap-3 bg-slate-50">
                <span className="text-xs font-bold text-slate-800">Total across all locations</span>
                <span className="text-xs font-bold tabular-nums text-slate-800">{fmtMoney(inv.line_group_totals.total)}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-lg ring-1 ring-gray-200 divide-y divide-gray-100 mb-5">
            {(inv.line_items ?? []).map((li) => isChangeOrderHeader(li) ? (
              <ChangeOrderHeaderRow key={li.line_item_id} description={li.description} />
            ) : (
              <div key={li.line_item_id} className={`px-3 py-2 grid grid-cols-12 gap-2 items-center ${li.is_tax ? "bg-amber-50/50" : ""}`}>
                <div className="col-span-7">
                  <div className="text-sm text-slate-800">{li.description}</div>
                  {li.is_tax && <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-100 text-amber-700">Tax</span>}
                </div>
                <div className="col-span-1 text-right text-xs text-slate-500 tabular-nums">{li.quantity}</div>
                <div className="col-span-2 text-right text-sm tabular-nums">{fmtMoney(li.unit_price)}</div>
                <div className="col-span-2 text-right text-sm font-medium tabular-nums">{fmtMoney(li.line_total)}</div>
              </div>
            ))}
          </div>
        )
      ) : (
        <>
          <div style={{ border: "1px solid #eef2f4", borderRadius: 6, marginBottom: 12 }}>
            {editItems.map((it, i) => (
              <div key={i} style={{
                display: "grid", gridTemplateColumns: "1fr 80px 110px 110px 32px", gap: 8,
                padding: "8px 10px", alignItems: "center",
                borderBottom: i < editItems.length - 1 ? "1px solid #f0f4f6" : "none",
                background: it.is_tax ? "#FFFBEB" : "transparent",
              }}>
                <input
                  type="text"
                  placeholder={it.is_tax ? "e.g. Sales Tax 6%" : "Description"}
                  value={it.description}
                  onChange={(e) => updateEditItem(i, { description: e.target.value })}
                  style={editInputStyle}
                />
                <input
                  type="number" step="0.001" min="0" placeholder="Qty"
                  value={it.quantity}
                  onChange={(e) => updateEditItem(i, { quantity: Number(e.target.value) })}
                  style={{ ...editInputStyle, textAlign: "right" }}
                />
                <input
                  type="number" step="0.01" min="0" placeholder="Unit $"
                  value={it.unit_price}
                  onChange={(e) => updateEditItem(i, { unit_price: Number(e.target.value) })}
                  style={{ ...editInputStyle, textAlign: "right" }}
                />
                <span style={{ textAlign: "right", fontSize: 12, fontFamily: "monospace", color: "#0B1C24" }}>
                  {fmtMoney(it.quantity * it.unit_price)}
                </span>
                <button onClick={() => removeEditItem(i)} title="Remove"
                  style={{ background: "none", border: "none", color: "#94A3B8", cursor: "pointer", fontSize: 18, padding: 0 }}>×</button>
              </div>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
            <label style={{ display: "block" }}>
              <span style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#5A7A8A", marginBottom: 4 }}>Due date</span>
              <input type="date" value={editDueDate} onChange={(e) => setEditDueDate(e.target.value)} style={editInputStyle} />
            </label>
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>
              <Button variant="primary" onClick={saveEdit} disabled={busy === "save"}>
                {busy === "save" ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </div>
        </>
      )}

      <div className="text-xs text-slate-400 space-y-1">
        <div>Invoice ID: <span className="font-mono">{inv.invoice_id}</span></div>
        <div>Job ID: <span className="font-mono">{inv.job_id}</span></div>
        {inv.due_date && <div>Due: {fmtDay(inv.due_date)}</div>}
      </div>

      {refundOpen && (
        <PartialRefundForm
          maxAmount={refundable}
          onCancel={() => setRefundOpen(false)}
          onSubmit={async (amount, reason) => {
            try {
              await api.post(`/invoices/${inv.invoice_id}/refund`, { amount, reason });
              setRefundOpen(false);
              await reload();
              onChanged();
            } catch (e) {
              setErr(`Refund failed: ${(e as Error).message}`);
              setRefundOpen(false);
            }
          }}
        />
      )}
    </DetailDrawer>
  );
}

function PartialRefundForm({ maxAmount, onCancel, onSubmit }: { maxAmount: number; onCancel: () => void; onSubmit: (amount: number, reason: string) => Promise<void>; }) {
  const [amount, setAmount] = useState(maxAmount.toFixed(2));
  const [reason, setReason] = useState("requested_by_customer");
  const [busy, setBusy] = useState(false);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-oliver-teal/40">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
        <h3 className="text-lg font-semibold text-oliver-teal">Partial refund</h3>
        <p className="text-sm text-slate-500 mt-1">Up to {fmtMoney(maxAmount)} refundable</p>
        <div className="mt-4 space-y-3">
          <label className="block text-sm">
            <span className="text-slate-700 font-medium">Amount</span>
            <input type="number" step="0.01" min="0.01" max={maxAmount}
              value={amount} onChange={(e) => setAmount(e.target.value)}
              className="mt-1 w-full rounded-lg ring-1 ring-gray-300 px-3 py-2 text-sm" />
          </label>
          <label className="block text-sm">
            <span className="text-slate-700 font-medium">Reason</span>
            <select value={reason} onChange={(e) => setReason(e.target.value)}
              className="mt-1 w-full rounded-lg ring-1 ring-gray-300 px-3 py-2 text-sm">
              <option value="requested_by_customer">Requested by customer</option>
              <option value="duplicate">Duplicate charge</option>
              <option value="fraudulent">Fraudulent</option>
            </select>
          </label>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={onCancel} disabled={busy}>Cancel</Button>
          <Button variant="danger" loading={busy} onClick={async () => {
            const a = Number(amount);
            if (!(a > 0 && a <= maxAmount)) return;
            setBusy(true);
            try { await onSubmit(a, reason); } finally { setBusy(false); }
          }}>Refund {fmtMoney(Number(amount))}</Button>
        </div>
      </div>
    </div>
  );
}

const editInputStyle: React.CSSProperties = {
  width: "100%", padding: "5px 8px", fontSize: 12,
  border: "1px solid rgba(45,156,219,0.18)", borderRadius: 4,
  background: "#fff",
};

// ─── Apply Coupon inline ─────────────────────────────────────────────────────
// Compact form embedded in the invoice summary block. Lets an admin type a
// code, hit Apply, and see the discount appear immediately on the totals.
function ApplyCouponInline({ onApply }: { onApply: (code: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (!open) {
    return (
      <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px dashed #CBD5E1", textAlign: "right" }}>
        <button
          onClick={() => setOpen(true)}
          style={{ fontSize: 11, fontWeight: 600, color: "#1A7DB5", background: "transparent", border: 0, cursor: "pointer", padding: 0 }}
        >
          + Apply coupon
        </button>
      </div>
    );
  }

  return (
    <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px dashed #CBD5E1" }}>
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <input
          type="text"
          placeholder="Enter coupon code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          autoFocus
          style={{ flex: 1, padding: "6px 10px", fontSize: 12, border: "1px solid rgba(45,156,219,0.28)", borderRadius: 6, background: "#fff", textTransform: "uppercase", letterSpacing: 0.5, fontFamily: "monospace" }}
        />
        <Button
          variant="primary"
          onClick={async () => {
            if (!code.trim()) return;
            setBusy(true); setErr(null);
            try {
              await onApply(code.trim());
              setOpen(false); setCode("");
            } catch (e) {
              setErr((e as Error).message || "Failed to apply");
            } finally {
              setBusy(false);
            }
          }}
          disabled={busy || !code.trim()}
        >
          {busy ? "Applying…" : "Apply"}
        </Button>
        <Button variant="ghost" onClick={() => { setOpen(false); setCode(""); setErr(null); }}>Cancel</Button>
      </div>
      {err && (
        <div style={{ marginTop: 6, fontSize: 11, color: "#B91C1C" }}>{err}</div>
      )}
    </div>
  );
}
