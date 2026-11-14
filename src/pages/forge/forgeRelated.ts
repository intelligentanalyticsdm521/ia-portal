/**
 * forgeRelated.ts — a record's related tabs when one of them has just been
 * switched off (HESTIA, 11 Oct 2026).
 *
 * The screen learns which features are on when the page loads. If an
 * administrator turns one off meanwhile (Payments on assistance, say), the
 * next record opened still asks for that tab's rows, and the API refuses
 * with `feature_off`. That one refusal used to fail the whole record: "This
 * assistance could not be loaded." (found clicking). A tab whose feature is
 * off is left out instead; the record and its other tabs load as usual.
 */
import { ForgeApiError } from '../../lib/forgeApi';

/** Was this refusal "that feature is turned off", so its tab is left out rather than the record failing? */
export function relatedTabSwitchedOff(err: unknown): boolean {
  return err instanceof ForgeApiError && err.code === 'feature_off';
}

/** The related tabs to show: every one except those whose feature turned out to be off. */
export function visibleRelated<D extends { entity: string }>(defs: D[], off: ReadonlySet<string>): D[] {
  return defs.filter((d) => !off.has(d.entity));
}
