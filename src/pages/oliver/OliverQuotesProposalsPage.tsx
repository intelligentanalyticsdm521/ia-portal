import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FileText, Pencil, ScrollText, Trash2 } from "lucide-react";
import { useOliverApi } from "../../hooks/useOliverApi";
import { DataTable, EmptyState, FilterBar, PageHeader, type Column } from "../../components/oliver/ui";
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
import { ProposalFlow } from "../../components/proposalFlow/ProposalFlow";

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

/**
 * Which documents go for good, and which are archived instead (D-14).
 *
 * A draft nobody has seen is the author's to destroy. A document that has been
 * sent, viewed, accepted or invoiced is a record of what was offered and what
 * was agreed, so "Delete" on it archives: off the list, still in the books.
 * The button says which, before it is pressed.
 */
const CAN_HARD_DELETE = new Set(["draft", "expired"]);

const rowBtn = (danger: boolean): React.CSSProperties => ({
  display: "inline-flex", alignItems: "center", gap: 4,
  border: `1px solid ${danger ? "#FECACA" : "#DBE7ED"}`,
  background: "#fff", borderRadius: 4, padding: "3px 8px",
  fontSize: 11, fontWeight: 600, cursor: "pointer",
  color: danger ? "#B91C1C" : "#1A7DB5",
});

export function OliverQuotesProposalsPage() {
  const insightsPayload = useProductInsightsPayload("oliver").payload;
  const { get, post, patch, del, ready } = useOliverApi();
  const api = useMemo(() => ({ get, post, patch, del }), [get, post, patch, del]);

  const [quotes, setQuotes] = useState<QuoteRowRaw[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [kindFilter, setKindFilter] = useState<"all" | "quote" | "proposal">("all");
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
  const [detail, setDetail] = useState<null | { kind: "quote" | "proposal"; id: string }>(null);
  const [flash, setFlash] = useState<string | null>(null);
  /** D-04 — the builder, opened straight off the row. */
  const [editProposalId, setEditProposalId] = useState<string | null>(null);
  /** Proposal flow: a draft opened on its review screen ("Preview as <customer>"). */
  const [reviewProposalId, setReviewProposalId] = useState<string | null>(null);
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
  /** D-14 — nothing is destroyed without being named first. */
  const [confirmDelete, setConfirmDelete] = useState<Row | null>(null);
  const [deleting, setDeleting] = useState(false);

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
    if (statusFilter) {
      all = statusFilter === "declined"
        ? all.filter((r) => r.status === "declined" || r.status === "rejected")
        : all.filter((r) => r.status === statusFilter);
    }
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
      ...quotes.filter((q) => !childIds.has(q.id)).map((q) => ({ status: q.status, total: Number(q.amount) || 0 })),
      /* D-164 — a per-event agreement contributes NOTHING to open or accepted
         value. It is not worth zero; it has no one figure, and inventing one
         here would put the same false sum into the pipeline headline that the
         amount column has stopped printing. */
      ...proposals.map((p) => ({
        status: p.status,
        total: p.pricing_basis === "per_event" ? 0 : Number(p.total) || 0,
      })),
    ];
    const open = all.filter((r) => r.status === "sent" || r.status === "viewed");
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
        const pill = STATUS_PILL[r.status] || STATUS_PILL.draft;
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
      render: (r) => (
        <span style={{ display: "inline-flex", gap: 6, justifyContent: "flex-end" }}
          onClick={(e) => e.stopPropagation()}>
          {/* Proposal flow (17 Nov 2026): a draft opens on the customer's view,
              with What's wrong and Send. Edit still opens Document Studio. */}
          {r.kind === "proposal" && r.status === "draft" && (
            <button
              type="button"
              data-tour="oliver-proposal-preview"
              data-preview-proposal={r.id}
              style={rowBtn(false)}
              title="See it as the customer will, with what is missing before it can be sent"
              onClick={() => setReviewProposalId(r.id)}
            >
              Preview
            </button>
          )}
          {r.kind === "proposal" && (r.status === "draft" || r.status === "sent" || r.status === "viewed") && (
            <button
              type="button"
              data-edit-proposal={r.id}
              style={rowBtn(false)}
              title={r.status === "draft"
                ? "Open this draft in the builder and carry on where you left off"
                : "Open it in the builder. It stays exactly as the customer has it until you send an update."}
              onClick={() => setEditProposalId(r.id)}
            >
              <Pencil size={11} /> Edit
            </button>
          )}
          {r.kind === "proposal" && (
            <button
              type="button"
              data-delete-proposal={r.id}
              style={rowBtn(true)}
              title={CAN_HARD_DELETE.has(r.status)
                ? "Delete this proposal. It comes off the list for good."
                : "Archive this proposal. A document that has been sent or signed is kept, not destroyed: it comes off the list."}
              onClick={() => setConfirmDelete(r)}
            >
              <Trash2 size={11} /> {CAN_HARD_DELETE.has(r.status) ? "Delete" : "Archive"}
            </button>
          )}
        </span>
      ),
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
        <button style={card} data-tour="oliver-quote-create" onClick={() => setCreateOpen("quote")}>
          <span style={{ ...iconWrap, background: "#E8F3F8", color: "#1A7DB5" }}><FileText size={18} /></span>
          <span>
            <span style={{ display: "block", fontSize: 14, fontWeight: 700, color: "#0B1C24" }}>Create a quote</span>
            <span style={{ display: "block", fontSize: 11.5, color: "#5A7A8A", marginTop: 3, lineHeight: 1.45 }}>
              A price for a known job: line items and totals the customer can
              accept. Accepted quotes flow straight to a job and an invoice.
            </span>
          </span>
        </button>
        <button style={card} data-tour="oliver-proposal-create" onClick={openProposalBuilder}>
          <span style={{ ...iconWrap, background: "#F1EDFB", color: "#7C3AED" }}><ScrollText size={18} /></span>
          <span>
            <span style={{ display: "block", fontSize: 14, fontWeight: 700, color: "#0B1C24" }}>Create a proposal</span>
            <span style={{ display: "block", fontSize: 11.5, color: "#5A7A8A", marginTop: 3, lineHeight: 1.45 }}>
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
      <FilterBar
        pills={[
          { key: "", label: "All statuses" },
          { key: "draft", label: "Drafts" },
          { key: "sent", label: "Sent" },
          { key: "viewed", label: "Viewed" },
          { key: "accepted", label: "Accepted" },
          { key: "declined", label: "Declined" },
        ]}
        activePill={statusFilter}
        onPillChange={setStatusFilter}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search documents…"
        rightSlot={
          <div style={{ display: "flex", gap: 8 }}>
            <button style={filterPill(kindFilter === "all")} onClick={() => setKindFilter("all")}>All</button>
            <button style={filterPill(kindFilter === "quote")} onClick={() => setKindFilter("quote")}>Quotes</button>
            <button style={filterPill(kindFilter === "proposal")} onClick={() => setKindFilter("proposal")}>Proposals</button>
          </div>
        }
      />

      {rows.length === 0 ? (
        <EmptyState
          title={kindFilter === "all" ? "Nothing here yet" : `No ${kindFilter}s yet`}
          description="Create a quote to price a job, or a proposal to pitch the work: both land in this pipeline."
        />
      ) : (
        <DataTable<Row>
          rows={rows}
          rowKey={(r) => `${r.kind}:${r.id}`}
          columns={columns}
          onRowClick={(r) => setDetail({ kind: r.kind, id: r.id })}
        />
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
                onCreated={(msg) => { setCreateOpen(null); setFlash(msg || "Quote created."); reload(); }}
                onCancel={() => setCreateOpen(null)}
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
        <ProposalFlow reviewProposalId={reviewProposalId} onClose={(msg) => { setReviewProposalId(null); if (msg) setFlash(msg); reload(); }} />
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
        <IadmModal
          open
          onClose={() => setConfirmDelete(null)}
          product="oliver"
          eyebrow="OLIVER · QUOTES & PROPOSALS"
          title={CAN_HARD_DELETE.has(confirmDelete.status) ? "Delete this proposal?" : "Archive this proposal?"}
          subtitle={`${confirmDelete.title} · ${confirmDelete.number}`}
          size="info"
          footer={
            <>
              <button type="button" style={rowBtn(false)} onClick={() => setConfirmDelete(null)}>Keep it</button>
              <button
                type="button"
                data-confirm-delete="1"
                disabled={deleting}
                style={{ ...rowBtn(true), background: "#B91C1C", color: "#fff", borderColor: "#B91C1C", padding: "7px 14px" }}
                onClick={async () => {
                  setDeleting(true);
                  const row = confirmDelete;
                  try {
                    await api.del(`/proposals/${row.id}`);
                    setConfirmDelete(null);
                    setFlash(CAN_HARD_DELETE.has(row.status)
                      ? `Deleted ${row.number}.`
                      : `Archived ${row.number}. It is off the list and still in your records.`);
                    await reload();
                  } catch (e) {
                    // A delete that failed and said nothing is how sixteen test
                    // rows came to sit on the list with no way to shift them.
                    setFlash(`That failed: ${(e as Error).message}`);
                  } finally {
                    setDeleting(false);
                  }
                }}
              >
                {deleting ? "Working…" : CAN_HARD_DELETE.has(confirmDelete.status) ? "Delete it" : "Archive it"}
              </button>
            </>
          }
        >
          <div style={{ padding: 20, fontSize: 13, color: "#334155", lineHeight: 1.6 }}>
            {CAN_HARD_DELETE.has(confirmDelete.status)
              ? "Nobody has been sent this one, so it comes off the list for good. This cannot be undone."
              : "This one has already gone to the customer, so it is kept as a record of what you offered: it just comes off this list. Their link stops working."}
          </div>
        </IadmModal>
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
