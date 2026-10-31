/**
 * forgeSearch.ts — the words around the Overview's "Find anyone" results.
 * Pure (no React, no app state), so it is tested.
 */

/** What each kind of hit is called on screen. The API's group keys are plural
 *  route names ("clients"); a person reads "Client". */
const KIND: Record<string, { one: string; many: string }> = {
  clients: { one: 'Client', many: 'clients' },
  providers: { one: 'Provider', many: 'providers' },
  funders: { one: 'Funder', many: 'funders' },
  volunteers: { one: 'Volunteer', many: 'volunteers' },
};

/** The organization's own names for a record type (Customize, Record names), when known. */
export type NamesOf = (key: string) => { singular: string; plural: string };
const lowerFirst = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

/* A renamed record type kept its old word here: Clients renamed Participants
   still showed "Client" on every search hit (Wave 1 builder's open gap,
   closed 2026-10-10). */
export const searchKindLabel = (entity: string, names?: NamesOf) =>
  (KIND[entity] && names ? names(entity).singular : KIND[entity]?.one) ?? 'Record';

/** "Search clients, providers, funders, volunteers…" in the organization's words. */
export const searchPlaceholder = (names?: NamesOf) =>
  `Search ${Object.keys(KIND).map((k) => (names ? lowerFirst(names(k).plural) : KIND[k].many)).join(', ')}…`;

const joinWords = (words: string[]) =>
  words.length <= 1 ? words.join('')
    : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;

/**
 * The search caps each group at `cap` rows and says which groups it cut. Say
 * so on the screen: a list of 25 clients that is really 25 of 40 reads as
 * "everyone called Smith", and nobody looks further.
 */
export function truncatedSearchNotice(truncated: readonly string[] | null | undefined, cap = 25, names?: NamesOf): string | null {
  if (!truncated || !truncated.length) return null;
  const groups = truncated.map((k) => (KIND[k] ? (names ? lowerFirst(names(k).plural) : KIND[k].many) : 'records'));
  return `Showing the first ${cap} ${joinWords(groups)}. Type more of the name to narrow the search.`;
}

/**
 * Where Close takes a record opened from "Find anyone": back to the Overview
 * it was found on. The hit links to the record's own list (?record=<id>), and
 * Close used to leave the person on that list (Volunteers, Funders...) with
 * the search gone. Only a FORGE screen path is honored, never a full URL.
 */
export function returnToFromState(state: unknown): string | null {
  const to = (state as { returnTo?: unknown } | null)?.returnTo;
  return typeof to === 'string' && to.startsWith('/app/services/forge/') ? to : null;
}
