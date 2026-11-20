// everyContact: EVERY customer of the business, for the plain customer pickers
// (New quote, New job, New subscription).
//
// D-QUOTE-PICKER-FIRST-50-CUSTOMERS (found clicking the money loop on review/1117,
// Summit Lawn & Landscape, 20 Nov 2026): GET /contacts answers one page (50 by
// default, 100 at most, by last name), and the pickers asked once, so a business
// with 96 customers could not quote, schedule or subscribe the other 46; a
// customer added a minute earlier (Dana Whitfield) was not in New quote's list.
// The pages are read until one comes back short.

export const CONTACT_PAGE = 100;
/** A stop for a list that never ends (a server ignoring `page`): 50 pages = 5,000 customers. */
export const CONTACT_PAGE_LIMIT = 50;

export async function everyContact<T>(get: (path: string) => Promise<T[] | null | undefined>): Promise<T[]> {
  const all: T[] = [];
  for (let page = 1; page <= CONTACT_PAGE_LIMIT; page++) {
    const rows = (await get(`/contacts?per_page=${CONTACT_PAGE}&page=${page}`)) || [];
    all.push(...rows);
    if (rows.length < CONTACT_PAGE) break;
  }
  return all;
}
