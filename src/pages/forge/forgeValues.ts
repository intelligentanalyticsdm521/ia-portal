/**
 * forgeValues.ts — what a stored value reads as on a record, a list and a file.
 *
 * Pure (no import.meta.env), so it is tested: test/forge-values.test.mjs.
 * forgeConfig.ts re-exports humanizeValue from here.
 */

/**
 * Lookup values are stored lower_snake_case so that a value picked in the UI is
 * byte-identical to the value every report and every CHECK constraint tests
 * against. That is right for storage and wrong for a person, so the words —
 * and only the words — are turned back into English here.
 */
const ACRONYMS: Record<string, string> = { ach: 'ACH', ein: 'EIN', sms: 'SMS' };

export const humanizeValue = (v: string) => {
  // Only touch values that are clearly machine identifiers. A value someone
  // typed themselves ("Bathroom modification", "Approved") is left exactly as
  // they typed it — this is a display nicety, not an editor.
  if (!/^[a-z][a-z0-9]*(_[a-z0-9]+)*$/.test(v)) return v;
  if (ACRONYMS[v]) return ACRONYMS[v];
  return v.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
};

/** A dropdown value in a cell: its words, or a dash when empty (10 Oct 2026: "in_kind" showed raw). */
export const lookupCell = (v: unknown) =>
  v === null || v === undefined || v === '' ? '—' : humanizeValue(String(v));

/**
 * No deductible figure is stated for donated property: the donor determines
 * its value (IRS Pub. 1771). The recorded value stays on the gift for the
 * organisation's own books; the screen and its files show a dash (10 Oct 2026).
 */
export const statesNoDeductible = (row: Record<string, unknown>) => row.gift_kind === 'in_kind';
