/**
 * ProposalRowActions + ProposalDeleteConfirm: a proposal row's own buttons
 * (D-04 Edit, D-14 Delete/Archive) and the confirm that names what goes.
 *
 * Moved here unchanged from the Quotes & Proposals list (18 Nov 2026,
 * D-CUSTOMER-WINDOW-ROWS-DONT-OPEN) so the OLIVER customer window's Proposals
 * tab carries the SAME buttons, not a copy that drifts. The rules are
 * lib/proposalRowActions.ts.
 */
import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { IadmModal } from "../IadmModal";
import { canEditProposal, canHardDeleteProposal, removeWord } from "../../lib/proposalRowActions";

export const rowBtn = (danger: boolean): React.CSSProperties => ({
  display: "inline-flex", alignItems: "center", gap: 4,
  border: `1px solid ${danger ? "#FECACA" : "#DBE7ED"}`,
  background: "#fff", borderRadius: 4, padding: "3px 8px",
  fontSize: 11, fontWeight: 600, cursor: "pointer",
  color: danger ? "#B91C1C" : "#1A7DB5",
});

/** The proposal a row's buttons act on. */
export interface ProposalRowRef {
  id: string;
  title: string;
  number: string;
  status: string;
}

/**
 * D-04 and D-14: the way back in, and the way out.
 *
 * Before these the row opened a record modal with NO Edit anywhere, and
 * nothing a user made could ever be deleted, on any surface.
 */
export function ProposalRowActions({
  row, onEdit, onRemove,
}: {
  row: ProposalRowRef;
  onEdit: (id: string) => void;
  onRemove: (row: ProposalRowRef) => void;
}) {
  return (
    <span style={{ display: "inline-flex", gap: 6, justifyContent: "flex-end" }}
      onClick={(e) => e.stopPropagation()}>
      {canEditProposal(row.status) && (
        <button
          type="button"
          data-edit-proposal={row.id}
          style={rowBtn(false)}
          title={row.status === "draft"
            ? "Open this draft in the builder and carry on where you left off"
            : "Open it in the builder. It stays exactly as the customer has it until you send an update."}
          onClick={() => onEdit(row.id)}
        >
          <Pencil size={11} /> Edit
        </button>
      )}
      <button
        type="button"
        data-delete-proposal={row.id}
        style={rowBtn(true)}
        title={canHardDeleteProposal(row.status)
          ? "Delete this proposal. It comes off the list for good."
          : "Archive this proposal. A document that has been sent or signed is kept, not destroyed: it comes off the list."}
        onClick={() => onRemove(row)}
      >
        <Trash2 size={11} /> {removeWord(row.status)}
      </button>
    </span>
  );
}

/**
 * D-14: a confirm that says the document's name and what will happen to it.
 * "Are you sure?" on its own tells nobody anything.
 */
export function ProposalDeleteConfirm({
  row, eyebrow, del, onClose, onDone,
}: {
  row: ProposalRowRef;
  eyebrow: string;
  del: (path: string) => Promise<unknown>;
  onClose: () => void;
  /** Called with what to tell the user, after a success or a failure. */
  onDone: (message: string, ok: boolean) => void | Promise<void>;
}) {
  const [deleting, setDeleting] = useState(false);
  const hard = canHardDeleteProposal(row.status);
  return (
    <IadmModal
      open
      onClose={onClose}
      product="oliver"
      eyebrow={eyebrow}
      title={hard ? "Delete this proposal?" : "Archive this proposal?"}
      subtitle={`${row.title} · ${row.number}`}
      size="info"
      footer={
        <>
          <button type="button" style={rowBtn(false)} onClick={onClose}>Keep it</button>
          <button
            type="button"
            data-confirm-delete="1"
            disabled={deleting}
            style={{ ...rowBtn(true), background: "#B91C1C", color: "#fff", borderColor: "#B91C1C", padding: "7px 14px" }}
            onClick={async () => {
              setDeleting(true);
              try {
                await del(`/proposals/${row.id}`);
                await onDone(hard
                  ? `Deleted ${row.number}.`
                  : `Archived ${row.number}. It is off the list and still in your records.`, true);
              } catch (e) {
                // A delete that failed and said nothing is how sixteen test
                // rows came to sit on the list with no way to shift them.
                await onDone(`That failed: ${(e as Error).message}`, false);
              } finally {
                setDeleting(false);
              }
            }}
          >
            {deleting ? "Working…" : hard ? "Delete it" : "Archive it"}
          </button>
        </>
      }
    >
      <div style={{ padding: 20, fontSize: 13, color: "#334155", lineHeight: 1.6 }}>
        {hard
          ? "Nobody has been sent this one, so it comes off the list for good. This cannot be undone."
          : "This one has already gone to the customer, so it is kept as a record of what you offered: it just comes off this list. Their link stops working."}
      </div>
    </IadmModal>
  );
}
