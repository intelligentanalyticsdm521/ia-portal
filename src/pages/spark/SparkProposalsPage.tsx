// SparkProposalsPage — CRM & Marketing > Sales > Proposals (Sales & Leads menu,
// approved 2 Nov 2026, SCOPE_SALES_LEADS_MENU_BUILD piece 4; SPARK Sales
// Essentials, catalog key spark_sales_quote_tracking).
//
// One list of every proposal and which one needs you. Tabs: All, Needs my
// approval (Authority, when your business asks for approval), Gone quiet,
// Accepted, Drafts. Columns: Customer, Proposal, Deal, Total, Status, Sent.
// The rows are OLIVER's proposals (the list Quotes & Proposals reads), the
// Deal is the SPARK deal that holds each one, and the Status chip is the deal's
// tracking from LUMEN's signals, as on the Deals cards (lib/salesProposals.ts).
//
// + New proposal opens the same start a deal card's Make a proposal does: the
// proposal builder's Start from a Template step, with a customer picked inside
// it. A row opens that proposal in the builder; a draft's Preview opens the same
// "Preview as <customer>" screen Quotes & Proposals has. Quotes stay in OLIVER.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useOliverApi } from "../../hooks/useOliverApi";
import { useSalesFeature } from "../../components/propertyMeasure/useSalesFeature";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
import { ProposalStudio } from "../../builder/proposal/ProposalStudio";
import { ProposalFlow } from "../../components/proposalFlow/ProposalFlow";
import { getProposalsList, type ProposalsAnswer } from "../../lib/salesApi";
import { money } from "../../lib/salesBoard";
import { AUTHORITY_KEYS } from "../../lib/salesAuthority";
import { DataTable, Pager, usePhonePaging, type Column } from "../../components/oliver/ui";
import {
  PROPOSALS_WORDS as W, proposalRows, rowsInTab, tabsFor, type ChipTone, type ProposalTab,
} from "../../lib/salesProposals";

const CHIP: Record<ChipTone, string> = {
  slate: "bg-slate-100 text-slate-700",
  violet: "bg-violet-100 text-violet-800",
  blue: "bg-blue-100 text-blue-800",
  amber: "bg-amber-100 text-amber-900",
  rose: "bg-rose-100 text-rose-800",
  emerald: "bg-emerald-100 text-emerald-800",
};

type PRow = ReturnType<typeof proposalRows>[number];

export function SparkProposalsPage() {
  const spark = useSparkApi();
  const oliver = useOliverApi();
  const approval = useSalesFeature(AUTHORITY_KEYS.approval);
  const [answer, setAnswer] = useState<ProposalsAnswer | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<ProposalTab>("all");
  // null = closed; "" = a new proposal (the builder's start); an id = that proposal.
  const [open, setOpen] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // The SAME Preview Quotes & Proposals has on its rows (proposal flow, 17 Nov 2026): the proposal as the
  // customer will see it, with What's wrong and Send. Defect N-SPARK-PROPOSAL-NO-PREVIEW, 20 Nov 2026.
  const [reviewId, setReviewId] = useState<string | null>(null);
  // Slice 2: a sent proposal's Update information opens the same review screen with it showing.
  const [reviewStart, setReviewStart] = useState<"refresh" | null>(null);

  const sparkGet = spark.get;
  const oliverGet = oliver.get;
  const load = useCallback(async () => {
    if (!spark.ready || !oliver.ready) return;
    setLoading(true); setError(null);
    try { setAnswer(await getProposalsList({ get: sparkGet }, { get: oliverGet }, !approval.locked)); }
    catch (err) { setError(err); } finally { setLoading(false); }
  }, [sparkGet, oliverGet, spark.ready, oliver.ready, approval.locked]);
  useEffect(() => { void load(); }, [load]);

  const rows = useMemo(() => (answer ? proposalRows(answer) : []), [answer]);
  // Needs my approval is a tab with SPARK Sales Authority (manager approval).
  const tabs = tabsFor(!approval.locked);
  const shown = rowsInTab(rows, tab);

  // D-PHONE390-PROPOSALS (29 Nov 2026): at 390 the table was 640px wide in a 342px area (Status off the edge,
  // names clipped, 11 screens tall). A phone gets one card per proposal with every column and both buttons, ten
  // a page; a tablet or a computer keeps the table.
  const phoneColumns: Column<PRow>[] = [
    { key: "customer", header: W.head[0], phone: "title", render: (r) => r.customer },
    { key: "title", header: W.head[1], render: (r) => r.title },
    { key: "deal", header: W.head[2], render: (r) => r.dealTitle || W.noDeal },
    // A line, not the corner number: a per-storm price is words and squeezed the customer to three letters a line (re-click 390).
    { key: "total", header: W.head[3], render: (r) => (r.perEvent ? (r.amountWords || W.perEvent) : r.total === null ? "-" : money(r.total)) },
    { key: "status", header: W.head[4], phone: "status", render: (r) => <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${CHIP[r.chip.tone]}`} data-proposal-chip={r.chip.key}>{r.chip.label}</span> },
    { key: "sent", header: W.head[5], render: (r) => r.sent },
    { key: "actions", header: "Actions", phone: "full", render: (r) => (
      <span className="flex flex-wrap gap-2">
        <button type="button" className="spark-btn min-h-[44px]" data-tour="oliver-proposal-preview" data-preview-proposal={r.id}
          title={r.chip.key === "draft" ? "See it as the customer will, with what is missing before it can be sent" : "See it as the customer saw it"}
          onClick={() => { setReviewStart(null); setReviewId(r.id); }}>
          Preview
        </button>
        {r.chip.key !== "draft" && (
          <button type="button" className="spark-btn min-h-[44px]" data-tour="oliver-proposal-update-information" data-refresh-proposal={r.id}
            title="Make a new draft of this proposal with today's prices, dates, maps and the customer's locations"
            onClick={() => { setReviewStart("refresh"); setReviewId(r.id); }}>
            Update information
          </button>
        )}
      </span>
    ) },
  ];
  const phonePage = usePhonePaging(shown, phoneColumns, null, tab);

  return (
    <SparkPageShell
      title={W.title}
      subtitle={W.subtitle}
      actions={
        <button onClick={() => setOpen("")} className="spark-btn spark-btn-accent" data-new-proposal>
          <Plus className="h-3.5 w-3.5" /> {W.newProposal}
        </button>
      }
      filters={
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" data-proposal-tabs>
          {tabs.map((t) => (
            <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)} className={`spark-pill ${tab === t.key ? "spark-pill-active" : ""}`} data-proposal-tab={t.key}>
              {t.label} {rowsInTab(rows, t.key).length}
            </button>
          ))}
        </div>
      }
      loading={loading}
      error={error}
    >
      {notice && <div className="mb-3 rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-900 ring-1 ring-emerald-200" role="status">{notice}</div>}
      <div className="spark-mini-card overflow-x-auto" data-proposals-list>
        {shown.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">{W.empty}</p>
        ) : phonePage.isPhone ? (
          <div data-proposals-phone-cards>
            <DataTable rows={phonePage.rows} {...phonePage.tableSort} columns={phoneColumns} rowKey={(r) => r.id}
              onRowClick={(r) => setOpen(r.id)} rowAttrs={(r) => ({ "data-proposal-row": r.id })} />
            <Pager {...phonePage.pager} prevTitle="The proposals before these" nextTitle="The next proposals" testId="proposals-pager" />
          </div>
        ) : (
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-500">{W.head.map((h) => <th key={h} className="py-1 pr-3 font-medium">{h}</th>)}<th className="py-1 pr-3" aria-label="Preview" /></tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50" onClick={() => setOpen(r.id)} data-proposal-row={r.id}>
                  <td className="py-2 pr-3 font-medium text-slate-900">{r.customer}</td>
                  <td className="py-2 pr-3 text-slate-700">{r.title}</td>
                  <td className="py-2 pr-3 text-slate-600">{r.dealTitle || W.noDeal}</td>
                  <td className="py-2 pr-3 text-slate-800">{r.perEvent ? (r.amountWords || W.perEvent) : r.total === null ? "-" : money(r.total)}</td>
                  <td className="py-2 pr-3"><span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${CHIP[r.chip.tone]}`} data-proposal-chip={r.chip.key}>{r.chip.label}</span></td>
                  <td className="py-2 pr-3 text-slate-600">{r.sent}</td>
                  <td className="py-2 pr-3 text-right" onClick={(e) => e.stopPropagation()}>
                    <span className="inline-flex gap-1.5">
                      <button type="button" className="spark-btn" data-tour="oliver-proposal-preview" data-preview-proposal={r.id}
                        title={r.chip.key === "draft" ? "See it as the customer will, with what is missing before it can be sent" : "See it as the customer saw it"}
                        onClick={() => { setReviewStart(null); setReviewId(r.id); }}>
                        Preview
                      </button>
                      {r.chip.key !== "draft" && (
                        <button type="button" className="spark-btn" data-tour="oliver-proposal-update-information" data-refresh-proposal={r.id}
                          title="Make a new draft of this proposal with today's prices, dates, maps and the customer's locations"
                          onClick={() => { setReviewStart("refresh"); setReviewId(r.id); }}>
                          Update information
                        </button>
                      )}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p className="mt-2 text-[11px] text-slate-500">{W.quotesNote}</p>

      {reviewId && (
        <ProposalFlow reviewProposalId={reviewId} startWith={reviewStart} onClose={(msg) => { setReviewId(null); setReviewStart(null); if (msg) setNotice(msg); void load(); }} />
      )}
      {open !== null && (
        <ProposalStudio
          api={{ get: oliver.get, post: oliver.post, patch: oliver.patch }}
          proposalId={open || null}
          onClose={() => { setOpen(null); void load(); }}
          onSaved={(msg) => { setOpen(null); setNotice(msg); void load(); }}
        />
      )}
    </SparkPageShell>
  );
}

export default SparkProposalsPage;
