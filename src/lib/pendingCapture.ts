/**
 * pendingCapture.ts — a photo taken from the phone's "+" sheet, waiting for
 * the page that files it.
 *
 * The camera has to open from the user's own tap, which happens in the sheet,
 * before the Receipts page exists. So the sheet keeps the File here, navigates,
 * and Receipts takes it on mount and runs it through its normal intake
 * (the same POST /ledger/receipts as its own "Take a photo" button). In memory
 * only: a photo is never written to storage on the device.
 */
type Kind = "receipt";

let pending: { kind: Kind; file: File; at: number } | null = null;

export function setPendingCapture(kind: Kind, file: File): void {
  pending = { kind, file, at: Date.now() };
}

/** Take (and clear) a capture of this kind. Older than two minutes is dropped. */
export function takePendingCapture(kind: Kind): File | null {
  if (!pending || pending.kind !== kind) return null;
  const { file, at } = pending;
  pending = null;
  return Date.now() - at > 120_000 ? null : file;
}
