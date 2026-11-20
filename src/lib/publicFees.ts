// lib/publicFees.ts — the rows of the public /fees page, from oliver-api
// GET /public/fees. Pure, so node --test reads every rule
// (test/public-fees-page.test.mjs). Our fee is written as ours with its cap;
// Stripe's processing as Stripe's; never one blended number.
// 18 Nov 2026 (Brandon, pricing v12.75): the rates are marketed ALL-IN. Each
// row now leads with the all-in rate per card payment (Stripe's inside, from
// the server's `all_in`), then our part and Stripe's part. No plan has a cap.

/** The all-in rate per card payment (oliver-api lib/iaFee.js allInFee, 18 Nov 2026). */
export interface AllInFee {
  percent: number;
  flatCents: number;
  stripeOnly: boolean;
  label: string;
  /** The label, and on a plan with no fee of ours "...: Stripe's own rate, no IDA fee". */
  line?: string;
}

export interface PublicFeePlan {
  tier: string;
  all_in?: AllInFee;
  ia: { percent: number; flat: number; cap: number | null; note?: string };
  stripe: { percent: number; flat: number; note?: string };
  our_fee?: string | null;
}

/** The Shop by ARION plan (22 Oct 2026): the total per sale and, on /fees only, its split. */
export interface PublicShopFeePlan {
  plan: string;
  label: string;
  total: string;
  stripe: { percent: number; flat: number; note?: string };
  ours: { percent: number; flat: number; cap: number | null; line: string | null } | null;
}

/** Gifts through the donate button: one flat fee on every plan (Brandon, 13 Nov 2026). */
export interface PublicGiftFees {
  summary: string;
  label: string;
  total: string;
  stripe: { percent: number; flat: number; note?: string };
  ours: { percent: number; flat: number; cap: number | null; line: string | null };
}

export interface PublicFeesBody {
  payments_terms: string;
  stripe_rate: string;
  plans: PublicFeePlan[];
  shop?: { summary: string; plans: PublicShopFeePlan[] };
  gifts?: PublicGiftFees;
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

const cents = (c: number) => (c < 100 ? `${c}¢` : money(c / 100));

/**
 * The ALL-IN words a person reads first (v12.75): the server's line ("3.25% +
 * 45¢ per card payment"; Business "2.9% + 30¢ per card payment: Stripe's own
 * rate, no IDA fee"), else worked out from the split when an older API sends
 * no `all_in`.
 */
export function allInWords(p: Pick<PublicFeePlan, "all_in" | "ia" | "stripe">): string {
  if (p.all_in) return p.all_in.line || p.all_in.label;
  const ia = p.ia || { percent: 0, flat: 0, cap: null };
  const percent = Math.round((p.stripe.percent + ia.percent) * 100) / 100;
  const flat = Math.round((p.stripe.flat + ia.flat) * 100);
  return `${percent}% + ${cents(flat)} per card payment`;
}

/**
 * One total per card payment from the all-in percent and dollars (oliver-api
 * blendedCardFee: Stripe's 2.9% + $0.30 with ours inside): "3.25% + 45¢ per
 * card payment". The OLIVER plan cards (20 Nov 2026, Brandon's Pricing walk).
 */
export function allInCardFee(percent: number, flatDollars: number): string {
  const p = Math.round(percent * 100) / 100;
  return `${p}% + ${cents(Math.round(flatDollars * 100))} per card payment`;
}

export function publicFeeRows(body: PublicFeesBody): Array<{ tier: string; allIn: string; ours: string; stripe: string }> {
  return (body?.plans || []).map((p) => ({ tier: p.tier, allIn: allInWords(p), ours: ourFeeWords(p.ia), stripe: stripeWords(p.stripe) }));
}

/**
 * The Shop's rows on /fees, ARION plan by ARION plan: the total per sale, our
 * fee ("None" on Business) and Stripe's processing as Stripe's. Plan and
 * marketing surfaces show only `body.shop.summary` (the totals), never these.
 * Gifts are their own row (giftFeeRow): one fee on every plan since 13 Nov 2026.
 */
export function shopFeeRows(body: PublicFeesBody): Array<{ plan: string; label: string; total: string; ours: string; stripe: string }> {
  return (body?.shop?.plans || []).map((p) => ({
    plan: p.plan,
    label: `ARION ${p.label}`,
    total: p.total,
    ours: p.ours ? ourFeeWords(p.ours) : "None",
    stripe: stripeWords(p.stripe),
  }));
}

/**
 * The signed-in Fees page's "Our fee" cell, the cap in its own column:
 * "$0.05 per payment" (OLIVER Business since 13 Nov 2026), "0.75% + $0.15 per
 * payment", "None". Never "0% + $0.05".
 */
export function ourFeeCell(ia: PublicFeePlan["ia"]): string {
  return ourFeeWords({ ...ia, cap: null });
}

/**
 * The gifts row on /fees (Brandon, 13 Nov 2026): our fee is a flat $0.05 per
 * gift on every plan, no percentage, no cap; Stripe's processing as Stripe's.
 * null when an older API sends no gifts block.
 */
export function giftFeeRow(body: PublicFeesBody): { plan: string; label: string; total: string; ours: string; stripe: string } | null {
  const g = body?.gifts;
  if (!g) return null;
  return {
    plan: "gifts",
    label: g.label,
    total: g.total,
    ours: g.ours?.line || (g.ours && g.ours.flat ? `$${g.ours.flat.toFixed(2)} per gift` : "None"),
    stripe: stripeWords(g.stripe),
  };
}
