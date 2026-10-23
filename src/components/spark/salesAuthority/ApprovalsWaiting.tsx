// ApprovalsWaiting — SPARK Sales Authority on the Deals page: the proposals
// waiting for this person's approval, each with Open (the proposal builder,
// where Approve and Send back are). OLIVER GET /proposals/approvals. Shown only
// to an approver, only when something waits.
import { AUTHORITY_WORDS, type WaitingApproval } from "../../../lib/salesAuthority";

export function ApprovalsWaiting({ rows, money, onOpen }: {
  rows: WaitingApproval[];
  money: (v: number) => string;
  onOpen: (row: WaitingApproval) => void;
}) {
  if (!rows.length) return null;
  return (
    <div className="spark-mini-card mb-3 ring-1 ring-amber-200" data-approvals-waiting>
      <div className="spark-mini-card-header">
        <span className="spark-mini-card-title">{AUTHORITY_WORDS.approvalsTitle}</span>
        <span className="text-xs text-slate-600">{rows.length}</span>
      </div>
      <ul className="space-y-1 text-xs">
        {rows.map((r) => (
          <li key={r.approval_id} className="flex items-center justify-between gap-2" data-approval-row={r.proposal_id}>
            <span className="text-slate-800">
              {r.proposal_number ? `${r.proposal_number} · ` : ""}{r.title || "Proposal"}
              {r.total !== null && r.total !== undefined ? ` · ${money(Number(r.total))}` : ""}
              <span className="text-slate-500"> · asked by {r.requested_by_name || r.requested_by_email || "a rep"}</span>
            </span>
            <button type="button" onClick={() => onOpen(r)} className="spark-btn spark-btn-secondary" data-approval-open={r.proposal_id}>Open</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default ApprovalsWaiting;
