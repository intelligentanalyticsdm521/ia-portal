// lib/sendingDomain.ts — the words on the "Sending domain" card (Settings ->
// SPARK -> Senders). Every Lead Gen business sends its cold email from its own
// sending domain and mailboxes (Brandon 27 Oct 2026; scope
// SCOPE_LEADGEN_SENDING_DOMAINS_AND_MAILBOXES_2026-10-27). PURE: no React.

export interface SendingQuote { domain: string; first_year_cents: number; renewal_cents: number }
export interface FreeEmail { mailboxes: number; monthly_cents: number; free_until: string | null }
export interface SendingMailbox {
  address: string;
  cap_today?: number;
  sent_today?: number;
  left_today?: number;
  sending_day?: number;
  ramping?: boolean;
  daily_cap?: number;
  status?: string;
}
export interface SendingDomainRow {
  domain: string;
  status: string;
  first_year_cents?: number | null;
  renewal_cents?: number | null;
  chosen_by_owner?: boolean;
  free_mailboxes?: number;
  mail_free_until?: string | null;
}
export interface SendingDomainState {
  ok: boolean;
  has_leads: boolean;
  plan_label: string | null;
  mailbox_count: number;
  business_domain: string | null;
  domain: SendingDomainRow | null;
  mailboxes: SendingMailbox[];
  send_capacity: number | null;
  status_unknown?: boolean;
  pick_own: { monthly_cents: number; active: boolean };
  message: string | null;
}

/** 1499 -> "$14.99". */
export function dollars(cents: number | null | undefined): string {
  const n = Number(cents);
  return Number.isFinite(n) ? `$${(n / 100).toFixed(2)}` : "-";
}

/** "$14.99 the first year, then $17.99 a year". */
export function priceLine(q: { first_year_cents?: number | null; renewal_cents?: number | null } | null | undefined): string {
  if (!q || q.first_year_cents == null || q.renewal_cents == null) return "";
  if (q.first_year_cents === q.renewal_cents) return `${dollars(q.renewal_cents)} a year`;
  return `${dollars(q.first_year_cents)} the first year, then ${dollars(q.renewal_cents)} a year`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2028-08-23" -> "Aug 23, 2028" (the date as written, never shifted by a time zone). */
export function dayLabel(iso: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
  if (!m) return "";
  return `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
}

/** "Free: up to 100 mailboxes on this domain, free until Aug 23, 2028." */
export function freeEmailLine(fe: { mailboxes?: number; free_until?: string | null } | null | undefined): string {
  const n = Number(fe?.mailboxes) || 100;
  const until = dayLabel(fe?.free_until);
  return `Email is free: up to ${n} mailboxes on this domain${until ? `, free until ${until}` : ""}.`;
}

/** Where the domain is, in words. */
export function statusLabel(status: string | null | undefined): string {
  switch (status) {
    case "active": return "Ready to send";
    // Brandon 2 Nov 2026: a bought domain says it is bought, what is being set up and how long; never a billing wait.
    case "payment_pending": return "Bought. We are setting up your domain and mailboxes. This usually takes a few minutes and can take up to 48 hours; nothing to do on your side";
    case "purchased": return "Bought. Setting up your email records. This can take up to 48 hours; nothing to do on your side";
    case "dns_set": return "Email records set. Making your mailboxes. Almost done";
    case "needs_mail_order": return "Bought. Its free email needs one step on our side; we'll finish it";
    case "failed": return "Something went wrong; we've been told";
    case "retired": return "No longer used";
    default: return "";
  }
}

/** "Day 2 of warming up: 3 of 25 sent today" / "8 of 50 sent today". */
export function mailboxLine(m: SendingMailbox): string {
  const cap = Number(m.cap_today);
  const sent = Number(m.sent_today) || 0;
  if (!Number.isFinite(cap) || cap <= 0) return m.status && m.status !== "active" ? "Paused" : "";
  const today = `${sent} of ${cap} sent today`;
  return m.ramping ? `Day ${Number(m.sending_day) || 1} of warming up: ${today}` : today;
}

export const RAMP_SENTENCE = "A new mailbox sends 20 cold emails on its first day, then 5 more each day, up to 50 a day.";

/** The JSON body of a refused SPARK call ("SPARK API 409: {...}"), or null. */
export function refusalBody(e: unknown): Record<string, unknown> | null {
  const msg = e instanceof Error ? e.message : typeof e === "string" ? e : "";
  const m = /^SPARK API \d{3}: (\{[\s\S]*\})$/.exec(msg);
  if (!m) return null;
  try { return JSON.parse(m[1]) as Record<string, unknown>; } catch { return null; }
}

/** The sentence for a refused call: the server's own words, else a plain one. */
export function refusalMessage(e: unknown, fallback = "That didn't work just now. Nothing was bought. Try again in a minute."): string {
  const b = refusalBody(e);
  const m = b && typeof b.message === "string" ? b.message.trim() : "";
  return m || fallback;
}
