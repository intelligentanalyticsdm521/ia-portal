/**
 * lib/proposalRowActions.ts: which buttons a proposal row carries, decided once.
 *
 * The Quotes & Proposals list (D-04 Edit, D-14 Delete/Archive) and the OLIVER
 * customer window's Proposals tab (D-CUSTOMER-WINDOW-ROWS-DONT-OPEN, 18 Nov
 * 2026) show the same row buttons, so the rule lives here and both ask it.
 *
 * Pure.
 */

/**
 * D-14: a draft nobody has seen is the author's to destroy. A document that
 * has been sent, viewed, accepted or invoiced is a record of what was offered
 * and what was agreed, so "Delete" on it archives: off the list, still in the
 * books. The button says which, before it is pressed.
 */
export const CAN_HARD_DELETE: ReadonlySet<string> = new Set(["draft", "expired"]);

export function canHardDeleteProposal(status: string | null | undefined): boolean {
  return CAN_HARD_DELETE.has(String(status ?? ""));
}

/** D-04: Edit opens Document Studio on the document while it is still open with the customer. */
export function canEditProposal(status: string | null | undefined): boolean {
  return status === "draft" || status === "sent" || status === "viewed";
}

/** What the remove button says. */
export function removeWord(status: string | null | undefined): "Delete" | "Archive" {
  return canHardDeleteProposal(status) ? "Delete" : "Archive";
}

export default { CAN_HARD_DELETE, canHardDeleteProposal, canEditProposal, removeWord };
