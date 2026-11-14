/**
 * A quote on Quotes & Proposals: its own number, and every quote, not the first 25.
 *
 * 13 Nov 2026 (video series batch 2): quotes showed as id fragments
 * ("DA7A97BE"). oliver-api now stores the business's own quote number
 * (migration 303, lib/quoteNumber.js: the quote template's prefix, else QTE-,
 * then a sequence that only moves forward, like an invoice) and GET /quotes
 * answers it as `quoteNumber`. A quote from before the migration has none
 * until the migration numbers it, and keeps the short id. PURE except
 * loadAllQuotes.
 */

export interface QuoteListRow { id: string; quoteNumber?: string | null }

export function quoteNumberOf(q: QuoteListRow): string {
  const n = String(q?.quoteNumber ?? "").trim();
  return n || String(q?.id ?? "").slice(0, 8).toUpperCase();
}

/**
 * Every quote. GET /quotes answers 25 rows unless asked (100 at most); the
 * oliver client keeps only `data`, so a short page is the end of the list.
 * `maxPages` only stops a runaway loop.
 */
export async function loadAllQuotes<T = any>(
  get: <R>(path: string) => Promise<R>,
  opts: { perPage?: number; maxPages?: number } = {},
): Promise<T[]> {
  const perPage = opts.perPage ?? 100;
  const maxPages = opts.maxPages ?? 50;
  const out: T[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const raw = await get<unknown>(`/quotes?per_page=${perPage}&page=${page}`);
    const rows = (Array.isArray(raw) ? raw : ((raw as { data?: T[] })?.data ?? [])) as T[];
    out.push(...rows);
    if (rows.length < perPage) break;
  }
  return out;
}
