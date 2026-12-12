import { useCallback, useEffect, useMemo, useState } from "react";
import { quoteLinkSeed } from "../../lib/oliver/quoteLinkSeed";
import { useSearchParams } from "react-router-dom";
import { FileText, ScrollText } from "lucide-react";
import { useOliverApi } from "../../hooks/useOliverApi";
import { Button, DataTable, EmptyState, FilterBar, PageHeader, type Column } from "../../components/oliver/ui";
import { OliverPageWrapper } from "../../components/OliverPageWrapper";
import { ReportBar } from "../../components/insights/ReportBar";
import { useProductInsightsPayload } from "../../hooks/useProductInsightsPayload";
import { IadmModal } from "../../components/IadmModal";
import { DocumentBrandFrame } from "../../components/oliver/DocumentBrandFrame";
import { QuoteCreateForm } from "./QuoteCreateForm";
import { QuoteDetailDrawer } from "./OliverQuotesPage";
import { CreateProposalDrawer, ProposalDetailDrawer, type Proposal } from "./OliverProposalsPage";
import { useQuickAddParam } from "../../hooks/useQuickAddParam";
import { quoteNumberOf, loadAllQuotes } from "../../lib/quoteNumber";
import { amountWords } from "../../lib/proposalFlow/amountWords";
import { useIsPhone } from "../../hooks/useBreakpoint";
import { shownStatus, statusGroupOf, isSentUnanswered, splitSent, QUOTE_STATUS_PILLS, noneWaitingLine } from "../../lib/oliver/quoteValidity";
import { ProposalFlow } from "../../components/proposalFlow/ProposalFlow";
// D-04 / D-14 row buttons and the confirm, shared with the OLIVER customer
// window's Proposals tab (D-CUSTOMER-WINDOW-ROWS-DONT-OPEN, 18 Nov 2026).
import { ProposalRowActions, ProposalDeleteConfirm, rowBtn } from "../../components/oliver/ProposalRowActions";

// ONE list for quotes and proposals — the whole point of combining the pages.
//
// Founder 2026-08-19: "this is supposed to be one full list... it either says
// quote or proposal in the description." The earlier tabbed version kept two
// separate pages under a switcher, which is exactly what he was rejecting: a
// customer's documents live in one pipeline, so they belong in one table, in
// date order, with a Type pill saying which is which and an optional
// All/Quotes/Proposals filter on top.
//
// The two big create cards sit below the value stats and above the list, per
// the sketch. Both editors and both detail drawers are owned here now — there
// are no tabs left to own them.

interface QuoteRowRaw {
  id: string;
  jobTitle: string;
  customerName?: string;
  amount: number;
  status: string;
  createdAt: string;
  validUntil?: string | null;
}

interface Row {
  kind: "quote" | "proposal";
  id: string;
  title: string;
  number: string;
  customer: string;
  total: number;
  /**
   * TRUE when the document's priced lines are charged on DIFFERENT bases and
   * cannot honestly be added up (D-164) — a snow & ice agreement is per push
   * AND per application AND per month. The row prints "Per event" instead of a
   * figure, and the figure is left out of the pipeline stats, because a number
   * true of no invoice is worse in a total than it is on a line.
   */
  perEvent: boolean;
  /** The totals by billing basis in words, for a proposal with no single total. */
  amountWords?: string | null;
  status: string;
  /** Valid-until of a quote: a sent one past it shows Expired (quoteValidity.ts). */
  validUntil?: string | null;
  createdAt: string;
}

/** What the amount column says where there is no one total. */
const PER_EVENT_AMOUNT = "Per event";

const STATUS_PILL: Record<string, { label: string; bg: string; color: string }> = {
  draft:    { label: "Draft",    bg: "#F1F5F9", color: "#5A7A8A" },
  sent:     { label: "Sent",     bg: "#DBEAFE", color: "#1E40AF" },
  viewed:   { label: "Viewed",   bg: "#E0E7FF", color: "#4338CA" },
  accepted: { label: "Accepted", bg: "#D1FAE5", color: "#047857" },
  declined: { label: "Declined", bg: "#FEE2E2", color: "#991B1B" },
  rejected: { label: "Declined", bg: "#FEE2E2", color: "#991B1B" },
  expired:  { label: "Expired",  bg: "#F1F5F9", color: "#94A3B8" },
  invoiced: { label: "Invoiced", bg: "#D1FAE5", color: "#047857" },
};

const fmtMoney = (n?: number | null) =>
  `$${Number(n ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Which documents go for good and which are archived (D-14), and the row
// buttons themselves: components/oliver/ProposalRowActions.tsx.

/** Documents shown at first, and added by each Show more. */
export const QUOTE_PAGE = 10;

export function OliverQuotesProposalsPage() {
  const isPhoneQ = useIsPhone();
  const insightsPayload = useProductInsightsPayload("oliver").payload;
  const { get, post, patch, del, ready } = useOliverApi();
  const api = useMemo(() => ({ get, post, patch, del }), [get, post, patch, del]);

  const [quotes, setQuotes] = useState<QuoteRowRaw[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  // Codex r3 (9 Dec 2026, quote-customer-details): the list opens on the newest 10 with "Show more"; Sent quotes also puts the cursor in search.
  const [shown, setShown] = useState(QUOTE_PAGE);
  const [focusSearch, setFocusSearch] = useState(0);
  // Codex money-loop r6 (9 Dec 2026, quote-to-job): the Quotes view (?type=quote) opens on quotes only; the list says Quotes or Proposals first.
  const [kindFilter, setKindFilter] = useState<"all" | "quote" | "proposal">(() => {
    const t = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("type");
    return t === "quote" || t === "proposal" ? t : "all";
  });
  // The status pills the old pages had and the rewrite dropped — founder
  // noticed inside ten minutes, which is how essential they are.
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState<null | "quote" | "proposal">(null);
  // The phone's + (Quick quote, Proposal from a template; IDA apps 11 Nov 2026): ?new=quote|proposal.
  useQuickAddParam(["quote", "proposal"], (what) => setCreateOpen(what === "proposal" ? "proposal" : "quote"));
  // "Create a proposal" opens the builder, which asks blank-or-template as its
  // own first step (founder 2026-08-24's requirement, in one place instead of
  // two — see openProposalBuilder below).
  useEffect(() => { setShown(QUOTE_PAGE); }, [kindFilter, statusFilter, search]);
  const [detail, setDetail] = useState<null | { kind: "quote" | "proposal"; id: string }>(null);
  const [flash, setFlash] = useState<string | null>(null);
  /** D-04 — the builder, opened straight off the row. */
  const [editProposalId, setEditProposalId] = useState<string | null>(null);
  /** Proposal flow: a draft opened on its review screen ("Preview as <customer>"). */
  const [reviewProposalId, setReviewProposalId] = useState<string | null>(null);
  /** Slice 2: a sent proposal's row opens the review screen with Update information showing. */
  const [reviewStart, setReviewStart] = useState<"refresh" | null>(null);
  // ?edit=<proposal id>: Ask ARGUS's "Open in the proposal builder" (ARGUS runs the business, 9 Nov 2026).
  // Read once and cleared, so Back does not open the builder again.
  const [linkParams, setLinkParams] = useSearchParams();
  useEffect(() => {
    const id = linkParams.get("edit");
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return;
    setEditProposalId(id);
    const next = new URLSearchParams(linkParams);
    next.delete("edit");
    setLinkParams(next, { replace: true });
  }, [linkParams, setLinkParams]);
  // D-QUOTE-FOR-CUSTOMER-LINK-IGNORED (28 Nov 2026): the customer window's "+ Quote" (?for_customer=<id>)
  // and Service Requests' "Create quote" (?from_job=<id>) landed here and nothing opened: the page read
  // neither. Create a quote now opens on that customer or that job, the way Invoices already does.
  // Codex phone r12: Home's "Quotes waiting for answer" opens this page on that filter (?status=waiting), read once and cleared.
  useEffect(() => {
    const st = linkParams.get("status");
    if (st !== "waiting" && st !== "expired") return;
    setStatusFilter(st);
    const next = new URLSearchParams(linkParams);
    next.delete("status");
    setLinkParams(next, { replace: true });
  }, [linkParams, setLinkParams]);
  const [quoteFor, setQuoteFor] = useState<{ contactId?: string; jobId?: string }>({});
  useEffect(() => {
    const seed = quoteLinkSeed(linkParams);
    if (!seed) return;
    setQuoteFor(seed);
    setCreateOpen("quote");
    const next = new URLSearchParams(linkParams);
    next.delete("for_customer");
    next.delete("from_job");
    setLinkParams(next, { replace: true });
  }, [linkParams, setLinkParams]);
  /** D-14 — nothing is destroyed without being named first. */
  const [confirmDelete, setConfirmDelete] = useState<Row | null>(null);

  const reload = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      // The oliver api client auto-unwraps { data: ... }; /quotes answers a
      // bare array, /proposals answers { proposals, summary }. Tolerate all.
      const [q, p] = await Promise.all([
        // Every page of quotes, not the API's first 25 (13 Nov 2026).
        loadAllQuotes(get),
        get<any>("/proposals"),
      ]);
      setQuotes(q);
      setProposals(Array.isArray(p?.proposals) ? p.proposals : Array.isArray(p) ? p : []);
    } catch (err) { setError(err); }
    finally { setLoading(false); }
  }, [get]);

  useEffect(() => { if (ready) reload(); }, [ready, reload]);

  // ── the merged list ──────────────────────────────────────────────────────
  const rows = useMemo<Row[]>(() => {
    const qs: Row[] = quotes.map((q) => ({
      kind: "quote" as const,
      id: q.id,
      title: q.jobTitle || "Quote",
      // The quote's own number (oliver-api migration 303: the business's
      // prefix and sequence, like an invoice), never an id fragment; a quote
      // from before the migration keeps the short id until it is numbered.
      number: quoteNumberOf(q),
      customer: q.customerName || "—",
      total: Number(q.amount) || 0,
      perEvent: false,
      status: q.status,
      validUntil: q.validUntil ?? null,
      createdAt: q.createdAt,
    }));
    const ps: Row[] = proposals.map((p) => ({
      kind: "proposal" as const,
      id: p.proposal_id,
      title: p.title || "Proposal",
      number: p.proposal_number,
      customer: p.customer_company || p.customer_name || "—",
      total: Number(p.total) || 0,
      // D-164 — the server's own word, from the document's own rule.
      perEvent: p.pricing_basis === "per_event",
      amountWords: amountWords(p),
      status: p.status,
      createdAt: p.created_at,
    }));
    // An accepted proposal auto-creates its quote (OL-1) so invoicing has
    // something to bill from. In ONE merged list that plumbing quote shows up
    // as a duplicate row at the same value — the founder accepted PROP-00004
    // and immediately saw "$349.98" twice. The child quote is hidden here;
    // the proposal row carries the Accepted status, and the quote still
    // exists underneath for invoicing.
    const childQuoteIds = new Set(proposals.map((p) => p.quote_id).filter(Boolean));
    const visibleQuotes = qs.filter((q) => !childQuoteIds.has(q.id));
    let all = [...visibleQuotes, ...ps].sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
    if (kindFilter !== "all") all = all.filter((r) => r.kind === kindFilter);
    if (statusFilter === "sent") all = all.filter((r) => isSentUnanswered(r.status, r.validUntil));
    else if (statusFilter) all = all.filter((r) => statusGroupOf(r.status, r.validUntil) === statusFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      all = all.filter((r) =>
        r.title.toLowerCase().includes(q) ||
        r.number.toLowerCase().includes(q) ||
        r.customer.toLowerCase().includes(q));
    }
    return all;
  }, [quotes, proposals, kindFilter, statusFilter, search]);

  // ── combined value stats (always the WHOLE pipeline, unaffected by the
  //    filter — the filter narrows the list, not the business) ─────────────
  const stats = useMemo(() => {
    const childIds = new Set(proposals.map((p) => p.quote_id).filter(Boolean));
    const all = [
      ...quotes.filter((q) => !childIds.has(q.id)).map((q) => ({ status: q.status, validUntil: q.validUntil ?? null, total: Number(q.amount) || 0 })),
      /* D-164 — a per-event agreement contributes NOTHING to open or accepted
         value. It is not worth zero; it has no one figure, and inventing one
         here would put the same false sum into the pipeline headline that the
         amount column has stopped printing. */
      ...proposals.map((p) => ({
        status: p.status,
        validUntil: null,
        total: p.pricing_basis === "per_event" ? 0 : Number(p.total) || 0,
      })),
    ];
    const open = all.filter((r) => statusGroupOf(r.status, r.validUntil) === "waiting");
    const accepted = all.filter((r) => r.status === "accepted" || r.status === "invoiced");
    const decided = all.filter((r) => ["accepted", "invoiced", "declined", "rejected"].includes(r.status));
    return {
      openValue: open.reduce((s, r) => s + r.total, 0),
      openCount: open.length,
      acceptedValue: accepted.reduce((s, r) => s + r.total, 0),
      acceptedCount: accepted.length,
      conversion: decided.length ? Math.round((accepted.length / decided.length) * 100) : null,
      drafts: all.filter((r) => r.status === "draft").length,
    };
  }, [quotes, proposals]);

  // The status filters, each with its count for the type picked (Quotes, Proposals or All).
  const kindCounts = useMemo(() => {
    const childIds = new Set(proposals.map((p) => p.quote_id).filter(Boolean));
    const q = quotes.filter((x) => !childIds.has(x.id)).length;
    return { all: q + proposals.length, quote: q, proposal: proposals.length };
  }, [quotes, proposals]);
  const statusPills = useMemo(() => {
    const counts: Record<string, number> = {};
    const childIds = new Set(proposals.map((p) => p.quote_id).filter(Boolean));
    const pool = [
      ...(kindFilter === "proposal" ? [] : quotes.filter((q) => !childIds.has(q.id)).map((q) => statusGroupOf(q.status, q.validUntil ?? null))),
      ...(kindFilter === "quote" ? [] : proposals.map((p) => statusGroupOf(p.status, null))),
    ];
    for (const g of pool) counts[g] = (counts[g] || 0) + 1;
    counts.sent = (counts.waiting || 0) + (counts.expired || 0);
    return QUOTE_STATUS_PILLS.map((p) => ({ ...p, count: counts[p.key] || 0 }));
  }, [quotes, proposals, kindFilter]);

  const columns: Column<Row>[] = [
    {
      key: "kind",
      header: "Type",
      render: (r) => (
        <span style={{
          display: "inline-flex", alignItems: "center", gap: 5,
          fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 999,
          background: r.kind === "proposal" ? "#F1EDFB" : "#E8F3F8",
          color: r.kind === "proposal" ? "#7C3AED" : "#1A7DB5",
        }}>
          {r.kind === "proposal" ? <ScrollText size={12} /> : <FileText size={12} />}
          {r.kind === "proposal" ? "Proposal" : "Quote"}
        </span>
      ),
    },
    {
      key: "title",
      header: "Document",
      sortable: true,
      sortAccessor: (r) => r.title,
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600, color: "#1A3A4A" }}>{r.title}</div>
          <div style={{ fontSize: 11, color: "#5A7A8A", fontFamily: "monospace" }}>{r.number}</div>
        </div>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      render: (r) => <span style={{ fontSize: 12, color: "#0B1C24" }}>{r.customer}</span>,
    },
    {
      key: "total",
      header: "Total",
      align: "right",
      sortable: true,
      sortAccessor: (r) => (r.perEvent ? -1 : r.total),
      /* D-164 — THE SAME RULE THAT KEEPS THE TOTAL OFF THE PAPER. A snow & ice
         agreement is priced per push, per application and per month; this
         column used to add the three and print the answer on the list the
         owner reads their pipeline off. The document decides, the server sends
         the word, and the column prints the word. */
      render: (r) => (r.perEvent ? (
        <span data-per-event="1" data-basis-totals={r.amountWords && r.amountWords !== PER_EVENT_AMOUNT ? "1" : "0"}
          style={r.amountWords && r.amountWords !== PER_EVENT_AMOUNT ? { fontSize: 12, fontWeight: 600, color: "#0B1C24" } : { fontSize: 11, color: "#5A7A8A" }}
          title="The lines on this document are charged on different bases, so each basis has its own total and they are never added together">
          {r.amountWords || PER_EVENT_AMOUNT}
        </span>
      ) : (
        <span style={{ fontFamily: "monospace", fontWeight: 600 }}>{fmtMoney(r.total)}</span>
      )),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => {
        const pill = STATUS_PILL[shownStatus(r.status, r.validUntil)] || STATUS_PILL.draft;
        return (
          <span style={{ fontSize: 11, fontWeight: 600, padding: "3px 10px", borderRadius: 999, background: pill.bg, color: pill.color }}>
            {pill.label}
          </span>
        );
      },
    },
    {
      key: "created",
      header: "Created",
      sortable: true,
      sortAccessor: (r) => r.createdAt,
      render: (r) => <span style={{ fontSize: 12, color: "#5A7A8A" }}>{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "—"}</span>,
    },
    {
      // D-04 and D-14 — the way back in, and the way out.
      //
      // Before this the row opened a record modal with Signatures, Total,
      // Overview, Revisions and Payment splits, and NO Edit anywhere. The only
      // route back into an unsent draft was Revisions → "+ Revise in the
      // builder", under the words "Add one if the scope changes after the
      // client accepts" and a counter reading "Free revisions used: 0 / 1" —
      // three clicks, fifteen seconds, and a revision history on a document
      // nobody had ever seen.
      //
      // And nothing a user made could ever be deleted, on any surface.
      key: "actions",
      header: "",
      align: "right",
      render: (r) => (r.kind === "proposal" ? (
        <span style={{ display: "inline-flex", gap: 6, justifyContent: "flex-end" }}
          onClick={(e) => e.stopPropagation()}>
          {/* Proposal flow (17 Nov 2026): a draft opens on the customer's view,
              with What's wrong and Send. Edit still opens Document Studio.
              Slice 2 (Brandon 18 Nov 2026: "open them for edit, send them to the
              customer (where applicable) or like create a copy/refresh"): every
              proposal opens on Preview, and one already sent has Update
              information, which makes a NEW draft with today's numbers. */}
          {r.kind === "proposal" && (
            <button
              type="button"
              data-tour="oliver-proposal-preview"
              data-preview-proposal={r.id}
              style={rowBtn(false)}
              title={r.status === "draft" ? "See it as the customer will, with what is missing before it can be sent" : "See it as the customer saw it"}
              onClick={() => { setReviewStart(null); setReviewProposalId(r.id); }}
            >
              Preview
            </button>
          )}
          {r.kind === "proposal" && r.status !== "draft" && (
            <button
              type="button"
              data-tour="oliver-proposal-update-information"
              data-refresh-proposal={r.id}
              style={rowBtn(false)}
              title="Make a new draft of this proposal with today's prices, dates, maps and the customer's locations"
              onClick={() => { setReviewStart("refresh"); setReviewProposalId(r.id); }}
            >
              Update information
            </button>
          )}
          <ProposalRowActions row={r} onEdit={setEditProposalId} onRemove={() => setConfirmDelete(r)} />
        </span>
      ) : null),
    },
  ];

  // 2026-09-16 — the template chooser that used to sit here is GONE.
  //
  // It asked "blank or which template?" in a small modal, and the builder's own
  // first step asks exactly that, with the three shipped templates, the
  // business's saved ones and a picture of each. Two modals asking one question
  // is the kind of duplication SD-010's rebuild is supposed to remove, so the
  // card opens the builder and the builder asks once.
  function openProposalBuilder() {
    setCreateOpen("proposal");
  }

  const card: React.CSSProperties = {
    width: 320, minHeight: 140, textAlign: "left", cursor: "pointer",
    background: "#fff", border: "1px solid #DBE7ED", borderRadius: 12,
    padding: "20px 22px", display: "flex", flexDirection: "column", gap: 10,
    alignItems: "flex-start", boxShadow: "0 1px 4px rgba(11,28,36,0.08)",
  };
  const iconWrap: React.CSSProperties = {
    width: 38, height: 38, borderRadius: 8, display: "flex",
    alignItems: "center", justifyContent: "center", flexShrink: 0,
  };
  const filterPill = (active: boolean): React.CSSProperties => ({
    padding: "5px 14px", fontSize: 12, fontWeight: 600, cursor: "pointer",
    border: "1px solid " + (active ? "#1A7DB5" : "#DBE7ED"),
    borderRadius: 999, background: active ? "#1A7DB5" : "#fff",
    color: active ? "#fff" : "#5A7A8A",
  });

  return (
    // OliverPageWrapper renders the .arion-page class every OLIVER style is
    // scoped to (.stat-row, .stat-card, table chrome, pills). The first cut of
    // this page used a bare div and every one of those styles fell away — the
    // stats rendered as a vertical text list and the table as bare rows.
    <OliverPageWrapper
      title="Quotes & Proposals"
      subtitle="Every document you've priced or pitched, in one pipeline"
      error={error}
      loading={loading && !quotes.length && !proposals.length}
    >

      {/* The full-report links both old pages carried — union of the two, so
          nothing that was reachable before the merge got lost in it. */}
      <ReportBar product="oliver" detail={insightsPayload?.detail} reports={[
        { id: "oliver_proposal_funnel", label: "Proposal funnel" },
        { id: "oliver_quotes_by_service", label: "Quotes by service" },
        { id: "oliver_service_catalog", label: "What you sell" },
        { id: "oliver_win_drivers", label: "What wins work" },
      ]} />

      {/* OliverPageWrapper only renders its title in the loading/error/gate
          states — the visible page header has always been THIS component,
          which the unified rewrite dropped. */}
      <PageHeader
        title="Quotes & Proposals"
        subtitle="Every document you've priced or pitched, in one pipeline"
      />

      {/* This banner was unconditionally GREEN. It now carries send outcomes,
          and "sending failed" painted as a success is the same lie in a nicer
          colour, so the styling follows the message. */}
      {flash && (
        <div style={{ margin: "0 0 12px", padding: 10, fontSize: 12, borderRadius: 6,
                      background: /fail/i.test(flash) ? "#FEF2F2" : "#D1FAE5",
                      color: /fail/i.test(flash) ? "#991B1B" : "#047857",
                      border: `1px solid ${/fail/i.test(flash) ? "#FECACA" : "#A7F3D0"}` }}>
          {flash}
        </div>
      )}

      <div className="stat-row">
        <div className="stat-card">
          <div className="stat-lbl">Open value</div>
          <div className="stat-val">{fmtMoney(stats.openValue)}</div>
          <div className="stat-delta neu">{stats.openCount} awaiting a decision</div>
        </div>
        <div className="stat-card">
          <div className="stat-lbl">Accepted value</div>
          <div className="stat-val" style={{ color: "#059669" }}>{fmtMoney(stats.acceptedValue)}</div>
          <div className="stat-delta neu">{stats.acceptedCount} accepted</div>
        </div>
        <div className="stat-card">
          <div className="stat-lbl">Conversion rate</div>
          <div className="stat-val">{stats.conversion != null ? `${stats.conversion}%` : "—"}</div>
          <div className="stat-delta neu">accepted ÷ decided</div>
        </div>
        <div className="stat-card">
          <div className="stat-lbl">Drafts</div>
          <div className="stat-val">{stats.drafts}</div>
          <div className="stat-delta neu">not yet sent</div>
        </div>
      </div>

      {/* Founder sketch: the two big create cards, below the stats, above the list. */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 16, margin: "14px 0", justifyContent: "center" }}>
        <button className="phone-create-card" style={card} data-tour="oliver-quote-create" onClick={() => setCreateOpen("quote")}>
          <span style={{ ...iconWrap, background: "#E8F3F8", color: "#1A7DB5" }}><FileText size={18} /></span>
          <span>
            <span style={{ display: "block", fontSize: 14, fontWeight: 700, color: "#0B1C24" }}>Create a quote</span>
            <span className="phone-hide" style={{ display: "block", fontSize: 11.5, color: "#5A7A8A", marginTop: 3, lineHeight: 1.45 }}>
              A price for a known job: line items and totals the customer can
              accept. Accepted quotes flow straight to a job and an invoice.
            </span>
          </span>
        </button>
        <button className="phone-create-card" style={card} data-tour="oliver-proposal-create" onClick={openProposalBuilder}>
          <span style={{ ...iconWrap, background: "#F1EDFB", color: "#7C3AED" }}><ScrollText size={18} /></span>
          <span>
            <span style={{ display: "block", fontSize: 14, fontWeight: 700, color: "#0B1C24" }}>Create a proposal</span>
            <span className="phone-hide" style={{ display: "block", fontSize: 11.5, color: "#5A7A8A", marginTop: 3, lineHeight: 1.45 }}>
              A pitch document: written sections, services pulled from your
              catalog with their descriptions, tracked send and
              click-to-accept. Use it when you're selling the work, not just
              pricing it.
            </span>
          </span>
        </button>
      </div>

      {/* Kind on the left, status + search on the right — the default is the
          whole pipeline. */}
      <div data-quotes-kind-filter style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: "#5A7A8A" }} title="Pick Quotes to leave proposals out. It stays picked when you change the status.">Type</span>
        {(["all", "quote", "proposal"] as const).map((k) => (
          <button key={k} data-quotes-type={k} style={filterPill(kindFilter === k)} onClick={() => setKindFilter(k)}>
            {k === "all" ? "All" : k === "quote" ? "Quotes" : "Proposals"} <span style={{ opacity: 0.7 }}>{kindCounts[k]}</span>
          </button>
        ))}
        {statusFilter === "waiting" && kindFilter === "all" && (
          <span data-quotes-waiting-mixed style={{ fontSize: 12, color: "#5A7A8A" }}>Waiting for answer includes proposals. Pick Quotes for quotes only.</span>
        )}
      </div>
      <FilterBar
        // Codex phone r11 (trust 2): a "Sent (44)" pill inside Filters listed Expired quotes beside the two chips. On a phone the two chips
        // (Waiting for answer, Expired) replace it, so a label and its list always say the same thing.
        pills={[{ key: "", label: "All statuses" }, ...statusPills.filter((p) => !(isPhoneQ && p.key === "sent"))]}
        activePill={statusFilter}
        onPillChange={setStatusFilter}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search documents…"
        focusSearchSignal={focusSearch}
        phoneChips={
          // Codex phone r10: one "Sent" chip read as "showed expired". Two plain chips, each says what it holds.
          <>
            {([["waiting", "Waiting for answer"], ["expired", "Expired"]] as const).map(([k, label]) => (
              <button key={k} type="button" data-quotes-phone-chip={k} aria-pressed={statusFilter === k} style={filterPill(statusFilter === k)}
                onClick={() => setStatusFilter(statusFilter === k ? "" : k)}>
                {label} <span style={{ opacity: 0.7 }}>({statusPills.find((p) => p.key === k)?.count ?? 0})</span>
              </button>
            ))}
          </>
        }
        rightSlot={
          <div data-quotes-awaiting-wrap style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {/* Codex desktop r2 (9 Dec 2026, quote-customer-details): "had to use both Sent and Quotes". One press, first in the row, named for what it shows. */}
            <button data-quotes-awaiting style={filterPill(kindFilter === "quote" && statusFilter === "waiting")} title="Quotes you sent that the customer has not answered yet: proposals left out"
              onClick={() => { setKindFilter("quote"); setStatusFilter("waiting"); setShown(QUOTE_PAGE); setFocusSearch((n) => n + 1); }}>Quotes waiting for an answer</button>
          </div>
        }
      />

      {rows.length === 0 && statusFilter === "waiting" && !search.trim() ? (
        // Codex money-loop r4 (quote-to-job): an empty Waiting list says so and points at the expired ones.
        <div data-quotes-none-waiting style={{ padding: "18px 4px", fontSize: 14, color: "#334155" }}>
          <b>{noneWaitingLine(statusPills.find((p) => p.key === "expired")?.count ?? 0)}</b>
          {(statusPills.find((p) => p.key === "expired")?.count ?? 0) > 0 && (
            <> <button style={{ ...filterPill(false), marginLeft: 8 }} onClick={() => setStatusFilter("expired")}>Show the expired ones</button></>
          )}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title={kindFilter === "all" ? "Nothing here yet" : `No ${kindFilter}s yet`}
          description="Create a quote to price a job, or a proposal to pitch the work: both land in this pipeline."
        />
      ) : (
        <>
        {statusFilter === "sent" ? (
          // Codex phone r9: Sent holds two different things; each gets a header line that says which.
          splitSent(rows).map((g) => (
            <div key={g.key} data-quotes-sent-group={g.key} style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#334155", margin: "8px 2px" }}>{g.header}</div>
              <DataTable<Row>
                rows={g.rows.slice(0, shown)}
                rowKey={(r) => `${r.kind}:${r.id}`}
                columns={columns}
                onRowClick={(r) => setDetail({ kind: r.kind, id: r.id })}
              />
            </div>
          ))
        ) : (
        <DataTable<Row>
          rows={rows.slice(0, shown)}
          rowKey={(r) => `${r.kind}:${r.id}`}
          columns={columns}
          onRowClick={(r) => setDetail({ kind: r.kind, id: r.id })}
        />
        )}
        {rows.length > shown && (
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 10, fontSize: 13 }} data-quotes-show-more>
            <span style={{ color: "#64748B" }}>Showing the newest {shown} of {rows.length}.</span>
            <Button variant="secondary" onClick={() => setShown((n) => n + QUOTE_PAGE)}>Show more</Button>
          </div>
        )}
        </>
      )}

      {/* ── create editors, both owned here ─────────────────────────────── */}
      {createOpen === "quote" && (
        <IadmModal
          open
          onClose={() => setCreateOpen(null)}
          product="oliver"
          eyebrow="OLIVER · QUOTES & PROPOSALS"
          title="New quote"
          subtitle="What you see here is what the customer receives."
          size="info"
        >
          <div style={{ padding: 20, background: "#EEF3F6" }}>
            <DocumentBrandFrame get={get} docLabel="QUOTE">
              <QuoteCreateForm
                initialContactId={quoteFor.contactId}
                initialJobId={quoteFor.jobId}
                onCreated={(msg) => { setCreateOpen(null); setQuoteFor({}); setFlash(msg || "Quote created."); reload(); }}
                onCancel={() => { setCreateOpen(null); setQuoteFor({}); }}
              />
            </DocumentBrandFrame>
          </div>
        </IadmModal>
      )}

      {/* PROPOSAL FLOW (approved 17 Nov 2026): Create a proposal starts with the
          customer, then the template, then the locations, and opens the filled
          draft on the review screen. Document Studio is reached from inside it
          ("No customer yet: make or edit a template", "Start blank"). */}
      {createOpen === "proposal" && (
        <ProposalFlow onClose={(msg) => { setCreateOpen(null); if (msg) setFlash(msg); reload(); }} />
      )}
      {reviewProposalId && (
        <ProposalFlow reviewProposalId={reviewProposalId} startWith={reviewStart} onClose={(msg) => { setReviewProposalId(null); setReviewStart(null); if (msg) setFlash(msg); reload(); }} />
      )}

      {/* D-04 — Edit on the row opens the SAME builder the document was
          written in, on the document itself. No revision is created. */}
      {editProposalId && (
        <CreateProposalDrawer
          proposalId={editProposalId}
          onClose={() => { setEditProposalId(null); reload(); }}
          onCreated={(msg) => { setEditProposalId(null); setFlash(msg); reload(); }}
          api={api}
        />
      )}

      {/* D-14 — a confirm that says the document's name and what will happen
          to it. "Are you sure?" on its own tells nobody anything. */}
      {confirmDelete && (
        <ProposalDeleteConfirm
          row={confirmDelete}
          eyebrow="OLIVER · QUOTES & PROPOSALS"
          del={api.del}
          onClose={() => setConfirmDelete(null)}
          onDone={async (msg, ok) => {
            if (ok) setConfirmDelete(null);
            setFlash(msg);
            if (ok) await reload();
          }}
        />
      )}

      {/* ── detail drawers ──────────────────────────────────────────────── */}
      {detail?.kind === "quote" && (
        <QuoteDetailDrawer
          quoteId={detail.id}
          onClose={() => setDetail(null)}
          onChanged={reload}
          api={api}
        />
      )}
      {detail?.kind === "proposal" && (
        <ProposalDetailDrawer
          proposalId={detail.id}
          proposalSummary={proposals.find((p) => p.proposal_id === detail.id) || null}
          onClose={() => setDetail(null)}
          onChanged={reload}
          api={api}
        />
      )}
    </OliverPageWrapper>
  );
}
