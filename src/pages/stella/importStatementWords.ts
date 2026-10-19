// importStatementWords — the words of Import a statement (ImportStatementModal.tsx), pure.
export type ImportKind = "bank" | "personal_card";

export function kindCards(): { kind: ImportKind; title: string; help: string }[] {
  return [
    { kind: "bank", title: "My business bank account", help: "Checking or savings in the business's name. Every line is business money." },
    { kind: "personal_card", title: "A personal card I use for business", help: "Business charges arrive marked “needs reimbursement”; your own charges you mark Personal." },
  ];
}

export function previewWords(s: { created: number; skipped: number; closed: number; errored: number; first_date: string | null; last_date: string | null }): { text: string; ok: boolean } {
  const span = s.first_date && s.last_date ? ` (${s.first_date} to ${s.last_date})` : "";
  if (s.created === 0) {
    if (s.skipped > 0 && s.closed === 0 && s.errored === 0) return { text: `Every line in this file is already in your books${span}. Nothing to import.`, ok: false };
    if (s.closed > 0 && s.skipped === 0) return { text: `Every line falls in a closed month${span}. Reopen it under Settings → Period Close, then import again.`, ok: false };
    if (s.errored > 0) return { text: "No line could be read. Pick another Layout and look at the preview again.", ok: false };
    return { text: "Nothing to import.", ok: false };
  }
  const extra = [];
  if (s.skipped) extra.push(`${s.skipped} already there`);
  if (s.closed) extra.push(`${s.closed} in a closed month`);
  if (s.errored) extra.push(`${s.errored} could not be read`);
  return { text: `${s.created} line${s.created === 1 ? "" : "s"} will land in your Inbox${span}${extra.length ? "; " + extra.join(", ") : ""}. Nothing is written until you press Import.`, ok: true };
}
