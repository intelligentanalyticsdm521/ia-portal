// stripeMoneyWords.ts — the Stripe card on Settings → Bank and card accounts, in words (19 Oct 2026).
//
// Brandon: "OLIVER Invoices are showing the wrong amounts and not removing
// fees. Should be Gross > Fees > Net ... see the amount paid in OLIVER, mark
// it, then see the amount from Stripe and mark it as the money hitting the
// account."

export type StripeMoneyStatus = {
  charges: number;
  gross: number;
  fees: number;
  fee_rows: number;
  unbooked: number;
  payouts: number;
  paid_out: number;
  payouts_matched: number;
  last_pull_at: string | null;
  stripe_configured: boolean;
  waiting: Array<{ payout_id: string; amount: number; arrival_date: string; note: string | null }>;
};

const usd = (n: number) => `$${Math.abs(Number(n || 0)).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The one line under the title. */
export function stripeStatusWords(s: StripeMoneyStatus | null): string {
  if (!s) return "Reading Stripe's ledger…";
  if (!s.stripe_configured) return "Stripe is not set up on this server, so there is nothing to pull.";
  if (!s.charges && !s.payouts) return "Nothing pulled from Stripe yet. Pull once for the year so far; after that it keeps itself current.";
  const parts = [`${plural(s.charges, "payment")} · ${usd(s.gross)} gross · ${usd(s.fees)} in fees`];
  if (s.payouts) parts.push(`${plural(s.payouts, "payout")} (${usd(s.paid_out)}) · ${s.payouts_matched} matched to the bank`);
  if (s.unbooked) parts.push(`${s.unbooked} not booked yet`);
  return parts.join(" · ");
}

/** A payout still waiting for its bank line. */
export function waitingWords(w: { amount: number; arrival_date: string; note: string | null }): string {
  const base = `${usd(w.amount)} due ${w.arrival_date}`;
  return w.note ? `${base} — ${w.note}` : `${base} — waiting for the bank line`;
}

export function lastPullWords(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `Last read ${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })} ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
}
