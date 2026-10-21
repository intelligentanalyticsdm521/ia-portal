// mergeTagWarnings - plain-words checks on the merge tags a writer typed.
//
// 21 Oct 2026: {{business name}} is the RECIPIENT's business, read from their
// contact record. A contact with no company has nothing to put there, so a
// tag with no fallback prints a gap ("Hello , ..."). The composer says so.

/** The words shown under a field when {{business name}} has no fallback. */
export const BUSINESS_NAME_FALLBACK_WARNING =
  "Add a fallback for people with no business name, e.g. {{business name|your business}}";

/** True when any text uses {{business name}} (or {{business_name}}) with no "|fallback". */
export function businessNameLacksFallback(...texts: Array<string | null | undefined>): boolean {
  const re = /\{\{\s*business[ _]name\s*\}\}/i;
  return texts.some((t) => !!t && re.test(String(t)));
}
