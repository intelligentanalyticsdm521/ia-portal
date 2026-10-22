// lib/publicFees.ts — the rows of the public /fees page, from oliver-api
// GET /public/fees. Pure, so node --test reads every rule
// (test/public-fees-page.test.mjs). Our fee is written as ours with its cap;
// Stripe's processing as Stripe's; never one blended number.

export interface PublicFeePlan {
  tier: string;
  ia: { percent: number; flat: number; cap: number | null; note?: string };
  stripe: { percent: number; flat: number; note?: string };
  our_fee?: string | null;
}

export interface PublicFeesBody {
  payments_terms: string;
  stripe_rate: string;
  plans: PublicFeePlan[];
}

const money = (n: number) => (Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`);

/** "0.75% + $0.15 per payment, max $4" / "$0.15 per payment" / "None". */
export function ourFeeWords(ia: PublicFeePlan["ia"]): string {
  if (!ia || (ia.percent === 0 && ia.flat === 0)) return "None";
  const parts: string[] = [];
  if (ia.percent) parts.push(`${ia.percent}%`);
  if (ia.flat) parts.push(`$${ia.flat.toFixed(2)}`);
  return `${parts.join(" + ")} per payment${ia.cap != null ? `, max ${money(ia.cap)}` : ""}`;
}

/** "2.9% + $0.30 per card payment". */
export function stripeWords(s: PublicFeePlan["stripe"]): string {
  return `${s.percent}% + $${s.flat.toFixed(2)} per card payment`;
}

export function publicFeeRows(body: PublicFeesBody): Array<{ tier: string; ours: string; stripe: string }> {
  return (body?.plans || []).map((p) => ({ tier: p.tier, ours: ourFeeWords(p.ia), stripe: stripeWords(p.stripe) }));
}
