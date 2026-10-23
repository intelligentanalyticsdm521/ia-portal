// lib/leadgenBilling.ts — shapes + helpers for B2B Lead Gen leads (LUMEN
// GET /leadgen/credits, POST /leadgen/estimate, GET /leadgen/billing).
//
// Brandon, 21 Oct 2026: leads are HARD-capped and never charged per run.
//   * a business has the month's own leads (its Leads package, or an
//     allowance IA set) plus one-time leads ("extra leads" on screen), each
//     purchase good for 12 months and used after the month's own;
//   * a run that asks for more than is left is refused before it starts, and
//     the refusal offers "Upgrade to <next package> (<N> a month)" and
//     "Buy one-time leads at $<price> each", both an OLIVER checkout;
//   * the leads change only after the upgrade or purchase has gone through.
// Prices come from OLIVER (GET /billing/leads/offers) — nothing here hardcodes one.

export type LeadsPackage = "none" | "essentials" | "growth" | "authority" | "override";

export interface LeadGenGrantSummary {
  leads: number;
  remaining: number;
  reason: string;
  source?: string;
  expires_at: string;
  added_at: string;
}

export interface LeadGenCredits {
  package: LeadsPackage;
  package_source: "stripe" | "override" | "none";
  package_unknown?: boolean;
  /** the meter's total: the month's own + the one-time leads there were this month */
  included: number;
  remaining: number;
  /** the month's own leads and what is left of them */
  base_included?: number;
  base_remaining?: number;
  refills_at?: string | null;
  one_time_leads?: number;
  one_time_used?: number;
  one_time_remaining?: number;
  one_time_grants?: LeadGenGrantSummary[];
  delivered_this_period: number;
  reserved_in_flight: number;
  period_start: string | null;
  period_end: string | null;
}

/** A one-time grant as the consulting side lists it (LUMEN GET /leadgen/one-time-leads). */
export interface OneTimeLeadsGrant {
  grant_id: string;
  leads: number;
  used?: number;
  remaining?: number;
  reason: string;
  month_start: string | null;
  expires_at: string;
  source: "admin" | "oliver_invoice" | "oliver_checkout";
  granted_by_name: string | null;
  created_at: string;
  revoked_at: string | null;
}

/** The two ways past the cap (OLIVER GET /billing/leads/offers, or a refusal's details.offers). */
export interface LeadsOffers {
  current?: { package: string | null; monthly: number; decided: boolean };
  upgrade: { package: "essentials" | "growth" | "authority"; name: string; monthly_leads: number; monthly_cents?: number | null } | null;
  one_time: { price_id?: string; price_cents: number; currency?: string; name?: string | null; min?: number; max?: number } | null;
}

/**
 * X1 — what POST /leadgen/estimate says about whether a search will fill the order.
 *
 * The server measures the pool with a handful of FREE Hunter Discover calls and
 * sends back a WORD and, when the search looks tight, one soft sentence. There is
 * deliberately NO count in this shape and there never will be: a vendor's index
 * size is not a promise, and showing it turns the conversation into an argument
 * about a number. `message` is null whenever the search looks fine, or whenever a
 * forecast could not be taken — silence is the ordinary case.
 */
export interface LeadGenForecast {
  band: "comfortable" | "tight" | "unlikely" | "unknown";
  message: string | null;
}

export interface LeadGenBillingRow {
  id: number;
  job_id: number;
  /** The business's own run number ("Run #3"); job_id is for links only. */
  tenant_run_no?: number | null;
  run_name: string;
  created_at: string;
  completed_at: string | null;
  status: "reserved" | "settling" | "delivered" | "paid" | "invoice_open" | "invoice_failed" | "void" | "refunded" | "failed" | string;
  job_status: string;
  pay_method: string;
  target_count: number;
  delivered_count: number | null;
  /** Leads saved so far while the run is still going (live; the billed count is delivered_count). */
  leads_so_far?: number | null;
  credits_reserved: number | null;
  credits_consumed: number | null;
  metered_reserved: number | null;
  metered_delivered: number | null;
  rate_cents: number | null;
  amount_cents: number | null;
  stripe_invoice_id: string | null;
  hosted_invoice_url: string | null;
  invoice_pdf: string | null;
  invoice_status: string | null;
  credit_note_id: string | null;
  refund_amount_cents: number | null;
  error_message: string | null;
  leads_locked: boolean;
}

export function hasLeadsPackage(c: LeadGenCredits | null | undefined): boolean {
  return !!c && c.package !== "none";
}

/** Leads come out of what the business has (the month's own, or one-time leads). */
export function hasIncludedLeads(c: LeadGenCredits | null | undefined): boolean {
  return hasLeadsPackage(c) || (Number(c?.one_time_remaining) || 0) > 0;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** "November 1" / "October 20, 2027" (UTC). PURE. */
export function dateWords(iso: string | null | undefined, year = false): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}${year ? `, ${d.getUTCFullYear()}` : ""}`;
}
const n = (v: number) => Math.max(0, Math.round(Number(v) || 0)).toLocaleString("en-US");

/**
 * One line per bucket, used / total, in Brandon's words (the same as the
 * strip's LEAD GEN hover): "300/300 monthly leads · resets November 1",
 * "0/1,000 extra leads · expires October 1, 2027". PURE.
 */
export function leadsBucketLines(c: LeadGenCredits | null | undefined): string[] {
  if (!c) return [];
  const out: string[] = [];
  const monthly = Number(c.base_included) || 0;
  if (hasLeadsPackage(c) && monthly > 0) {
    const used = Math.max(0, monthly - (Number(c.base_remaining) || 0));
    const when = dateWords(c.refills_at || c.period_end);
    out.push(`${n(used)}/${n(monthly)} monthly leads${when ? ` · resets ${when}` : ""}`);
  }
  for (const g of c.one_time_grants || []) {
    const leads = Number(g.leads) || 0;
    const left = Math.min(leads, Number(g.remaining) || 0);
    out.push(`${n(leads - left)}/${n(leads)} extra leads · expires ${dateWords(g.expires_at, true)}`);
  }
  return out;
}

/** Kept for the consulting card: the one-time leads in one sentence, or null. PURE. */
export function oneTimeLeadsLine(c: LeadGenCredits | null | undefined): string | null {
  const left = Number(c?.one_time_remaining) || 0;
  if (!c || left <= 0) return null;
  const ends = (c.one_time_grants || []).map((g) => g.expires_at).filter(Boolean).sort();
  const last = ends.length ? dateWords(ends[ends.length - 1], true) : "";
  return `${n(left)} extra lead${left === 1 ? "" : "s"} left${last ? `, the last ${ends.length > 1 ? "ending" : "good until"} ${last}` : ""}.`;
}

export function fmtUsd(cents: number | null | undefined): string {
  return `$${((Number(cents) || 0) / 100).toFixed(2)}`;
}

/** A run against what is left: the month's own first, then extra leads; `short` past both. PURE. */
export function splitRun(c: LeadGenCredits | null, target: number): { fromCredits: number; fromMonthly: number; fromOneTime: number; short: number } {
  const t = Math.max(0, Math.floor(Number(target) || 0));
  const left = Math.max(0, Number(c?.remaining) || 0);
  const fromCredits = Math.min(left, t);
  const fromMonthly = Math.min(fromCredits, Math.max(0, Number(c?.base_remaining) || 0));
  return { fromCredits, fromMonthly, fromOneTime: fromCredits - fromMonthly, short: t - fromCredits };
}

/** "Upgrade to SPARK Leads Growth (100 a month)" or null at the top package. PURE. */
export function upgradeLabel(o: LeadsOffers | null | undefined): string | null {
  return o?.upgrade ? `Upgrade to ${o.upgrade.name} (${n(o.upgrade.monthly_leads)} a month)` : null;
}

/** "Buy one-time leads at $1.25 each", or null when OLIVER has no price for them. PURE. */
export function oneTimeLabel(o: LeadsOffers | null | undefined): string | null {
  return o?.one_time && Number(o.one_time.price_cents) > 0 ? `Buy one-time leads at ${fmtUsd(o.one_time.price_cents)} each` : null;
}

/** The over-the-cap sentence before the run is even tried (the server says the same when it refuses). PURE. */
export function overCapSentence(c: LeadGenCredits | null, target: number, o: LeadsOffers | null | undefined): string | null {
  const sp = splitRun(c, target);
  if (!c || sp.short <= 0) return null;
  const left = Math.max(0, Number(c.remaining) || 0);
  const head = left > 0 ? `This search asks for ${n(target)} leads and you have ${n(left)} left.` : "You have no leads left.";
  const ways = [upgradeLabel(o), oneTimeLabel(o)].filter(Boolean).map((w) => (w as string).replace(/^U/, "u").replace(/^B/, "b"));
  const ask = ways.length ? ` To run it, ${ways.join(", or ")}.` : "";
  return `${head}${ask}${left > 0 ? ` Or lower the max to ${n(left)}.` : ""}`;
}

/** The leads to offer in the one-time checkout: what this run is short by, at least the minimum, in steps of 10. PURE. */
export function suggestedOneTime(short: number, o: LeadsOffers | null | undefined): number {
  const min = Number(o?.one_time?.min) || 10;
  const max = Number(o?.one_time?.max) || 5000;
  const want = Math.ceil(Math.max(min, Number(short) || 0) / 10) * 10;
  return Math.min(max, want);
}

export const BILLING_STATUS_LABEL: Record<string, { label: string; tone: "ok" | "warn" | "bad" | "muted" }> = {
  reserved:       { label: "Running",        tone: "muted" },
  settling:       { label: "Finishing",      tone: "muted" },
  void:           { label: "Waived",         tone: "ok" },
  delivered:      { label: "Included",       tone: "ok" },
  paid:           { label: "Paid",           tone: "ok" },
  invoice_open:   { label: "Payment due",    tone: "warn" },
  invoice_failed: { label: "Payment failed", tone: "bad" },
  refunded:       { label: "Refunded",       tone: "muted" },
  failed:         { label: "Failed",         tone: "bad" },
};

/**
 * sparkApi throws `Error("SPARK API <status>: <json>")` for non-2xx. Pull the
 * server's `message` (or `error` code) out so the customer sees a sentence,
 * not a JSON blob. Anything else passes through.
 */
export function friendlyApiError(err: unknown): Error {
  if (!(err instanceof Error)) return new Error(String(err));
  const m = /^SPARK API (\d{3}): ([\s\S]*)$/.exec(err.message);
  if (!m) return err;
  try {
    const body = JSON.parse(m[2]) as { message?: string; error?: string };
    if (body.message) return Object.assign(new Error(body.message), { code: body.error, status: Number(m[1]) });
    if (body.error) return Object.assign(new Error(String(body.error).replace(/_/g, " ")), { code: body.error, status: Number(m[1]) });
  } catch { /* not JSON */ }
  return err;
}
