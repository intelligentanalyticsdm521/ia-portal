// salesProposals.ts — the Sales > Proposals list, shaped for the screen
// (SCOPE_SALES_LEADS_MENU_BUILD_2026-11-02, piece 4). PURE.
//
// One row per proposal from OLIVER's list (the Quotes & Proposals page's own
// read), with the deal that holds it and the deal's tracking chip from LUMEN's
// signals, the way the Deals cards show it. A proposal on no deal takes its
// chip from OLIVER's own status and view count. Quotes are not here: they stay
// in OLIVER. test/sales-leads-menu.test.mjs executes it.
import type { OliverProposal, ProposalsAnswer } from "./salesApi";
import { amountWords } from "./proposalFlow/amountWords";
import { shortDate } from "./salesSignals";

export type ChipKey = "draft" | "needs_approval" | "sent" | "opened" | "viewed_again" | "gone_quiet" | "asked_for_edits" | "accepted" | "declined" | "expired";
export type ChipTone = "slate" | "violet" | "blue" | "amber" | "rose" | "emerald";
export interface ProposalChip { key: ChipKey; label: string; tone: ChipTone }

export interface ProposalRow {
  id: string; customer: string; title: string; dealId: number | null; dealTitle: string | null;
  total: number | null; perEvent: boolean; chip: ProposalChip; sent: string;
  /** The totals by billing basis in words, for a proposal with no single total. */
  amountWords?: string | null;
}

export type ProposalTab = "all" | "approval" | "quiet" | "accepted" | "drafts";
export const PROPOSAL_TABS: ReadonlyArray<{ key: ProposalTab; label: string; needsApproval?: boolean }> = Object.freeze([
  { key: "all", label: "All" },
  { key: "approval", label: "Needs my approval", needsApproval: true },
  { key: "quiet", label: "Gone quiet" },
  { key: "accepted", label: "Accepted" },
  { key: "drafts", label: "Drafts" },
]);

const TONE: Record<ChipKey, ChipTone> = {
  draft: "slate", needs_approval: "violet", sent: "slate", opened: "blue", viewed_again: "blue",
  gone_quiet: "amber", asked_for_edits: "rose", accepted: "emerald", declined: "rose", expired: "slate",
};
const chip = (key: ChipKey, label: string): ProposalChip => ({ key, label, tone: TONE[key] });

/** Where one proposal stands, in the words the chips use. PURE. */
export function proposalChip(
  p: OliverProposal,
  quote: { state?: string; quiet_days?: number | null; view_count?: number } | null | undefined,
  waitingApproval: boolean,
): ProposalChip {
  const status = String(p.status || "").toLowerCase();
  if (status === "accepted" || status === "invoiced" || quote?.state === "accepted") return chip("accepted", "Accepted");
  if (status === "declined" || status === "rejected" || quote?.state === "declined") return chip("declined", "Declined");
  if (status === "expired") return chip("expired", "Expired");
  if (waitingApproval) return chip("needs_approval", "Needs approval");
  if (p.changes_requested_at) return chip("asked_for_edits", "Asked for edits");
  if (status === "draft") return chip("draft", "Draft");
  if (quote?.state === "gone_quiet") {
    const n = Number(quote.quiet_days) || 0;
    return chip("gone_quiet", n ? `Gone quiet, ${n} ${n === 1 ? "day" : "days"}` : "Gone quiet");
  }
  const views = Number(quote?.view_count ?? p.viewed_count) || 0;
  if (quote?.state === "viewed_again" || views > 1) return chip("viewed_again", `Viewed again, ${views}x`);
  if (quote?.state === "opened" || status === "viewed" || views === 1) return chip("opened", "Opened");
  return chip("sent", "Sent");
}

/** Every row, newest first. PURE. */
export function proposalRows(a: ProposalsAnswer): ProposalRow[] {
  const dealOf = new Map<string, { id: number; title: string }>();
  for (const d of a.deals) if (d.proposal_id) dealOf.set(String(d.proposal_id).toLowerCase(), { id: d.id, title: d.title });
  const waiting = new Set(a.approvals.map((w) => String(w.proposal_id).toLowerCase()));
  return [...a.proposals]
    .sort((x, y) => String(y.sent_at || y.created_at || "").localeCompare(String(x.sent_at || x.created_at || "")))
    .map((p) => {
      const key = String(p.proposal_id).toLowerCase();
      const deal = dealOf.get(key) || null;
      const quote = deal ? a.signals?.data?.[String(deal.id)]?.quote : null;
      const perEvent = p.pricing_basis === "per_event";
      return {
        id: p.proposal_id,
        customer: p.customer_company || String(p.customer_name || "").trim() || "No customer yet",
        title: p.title || p.proposal_number || "Proposal",
        dealId: deal?.id ?? null,
        dealTitle: deal?.title ?? null,
        total: perEvent || p.total === null || p.total === undefined ? null : Number(p.total) || 0,
        perEvent,
        amountWords: amountWords(p),
        chip: proposalChip(p, quote, waiting.has(key)),
        sent: p.sent_at ? shortDate(p.sent_at) : "-",
      };
    });
}

/** The rows one tab shows. PURE. */
export function rowsInTab(rows: ProposalRow[], tab: ProposalTab): ProposalRow[] {
  switch (tab) {
    case "approval": return rows.filter((r) => r.chip.key === "needs_approval");
    case "quiet": return rows.filter((r) => r.chip.key === "gone_quiet");
    case "accepted": return rows.filter((r) => r.chip.key === "accepted");
    case "drafts": return rows.filter((r) => r.chip.key === "draft");
    default: return rows;
  }
}

/** The tabs this business sees: Needs my approval only with approval on. PURE. */
export function tabsFor(approvalOn: boolean) {
  return PROPOSAL_TABS.filter((t) => !t.needsApproval || approvalOn);
}

export const PROPOSALS_WORDS = Object.freeze({
  title: "Proposals",
  subtitle: "Every proposal you made, and where each one stands. Click a row to open it.",
  newProposal: "New proposal",
  head: ["Customer", "Proposal", "Deal", "Total", "Status", "Sent"],
  empty: "No proposals here yet. New proposal starts one, or press Make a proposal on a deal card.",
  perEvent: "Per event",
  noDeal: "-",
  quotesNote: "Quotes stay in Invoicing & Administration > Billing > Quotes & Proposals.",
});
