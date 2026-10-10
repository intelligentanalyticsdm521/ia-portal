/**
 * forgeDesignations.ts — the arithmetic of splitting one gift across funds.
 * Pure, so the rule that decides whether Save is allowed is tested.
 *
 * Restored with the split editor (deleted in 2773087 when the donation page
 * became the record modal). Without the editor every gift entered in the
 * Portal sat in no fund and was reported as unrestricted.
 *
 * The server refuses a split that does not add up to the gift
 * (designations_do_not_reconcile); this is the same rule, shown while the
 * person types so they never press Save on a split that will be refused.
 */

export interface DesignationRow { fund_id: number; amount: number | string }
export interface FundOption { fund_id: number | string; name: string; restriction?: string | null }

const MONEY = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const cents = (v: unknown) => Math.round((Number(v) || 0) * 100);

export interface SplitSummary {
  designated: number;
  /** gift minus designated: positive = still to place, negative = over. */
  difference: number;
  /** Save is allowed only when this is true. */
  reconciles: boolean;
  /** One sentence for the running total under the rows. */
  message: string;
}

export function summarizeSplit(rows: DesignationRow[], giftAmount: number | string): SplitSummary {
  const gift = cents(giftAmount);
  const designated = rows.reduce((s, r) => s + cents(r.amount), 0);
  const difference = gift - designated;
  const funds = rows.map((r) => Number(r.fund_id));
  const everyPositive = rows.every((r) => cents(r.amount) > 0);
  const distinct = new Set(funds).size === funds.length;
  const reconciles = rows.length > 0 && difference === 0 && everyPositive && distinct;
  const total = `Designated ${MONEY.format(designated / 100)} of ${MONEY.format(gift / 100)}`;
  let message: string;
  if (!rows.length) message = 'This gift is not in any fund yet. Add a fund to place it.';
  else if (!distinct) message = `${total} — the same fund is listed twice. Combine them into one line.`;
  else if (!everyPositive) message = `${total} — every line needs an amount above zero.`;
  else if (difference > 0) message = `${total} — ${MONEY.format(difference / 100)} still to place.`;
  else if (difference < 0) message = `${total} — over by ${MONEY.format(-difference / 100)}.`;
  else message = `${total} — balanced.`;
  return { designated: designated / 100, difference: difference / 100, reconciles, message };
}

/** The first fund not already on the split, to add as a new line. */
export function nextUnusedFund(funds: FundOption[], rows: DesignationRow[]): FundOption | null {
  return funds.find((f) => !rows.some((r) => Number(r.fund_id) === Number(f.fund_id))) ?? null;
}

/** What the API takes: numbers, never the strings an input box holds. */
export const toDesignationPayload = (rows: DesignationRow[]) =>
  rows.map((r) => ({ fund_id: Number(r.fund_id), amount: Number(r.amount) }));
