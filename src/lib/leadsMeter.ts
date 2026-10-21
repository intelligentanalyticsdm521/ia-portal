// The two leads meters on the SPARK usage strip, beside EMAILS, SMS and
// CONTACTS (components/spark/UsageChip.tsx).
//
// Brandon, 20 Oct 2026: "I'm on their lead inbox and I don't see a leads
// counter ... we should also have leads and then that should top off every
// month. They should have 0/50 used and then once we add the extra 250..."
// His decision the same day: two meters with different names so they are
// never confused.
//   LEAD INBOX  169 / 250   people now in the Lead Inbox against its capacity;
//                           "LEAD INBOX 169" when a Leads package makes it unlimited
//   LEAD GEN    0 / 300     Lead Gen leads found this month against the
//                           month's allowance, refilling on the 1st; only with
//                           a Leads package or one-time leads
// Hover on Lead Gen: "50 a month from SPARK Leads Essentials + 250 one-time for October".
//
// The numbers come from LUMEN GET /api/v1/usage `lead_inbox` and `lead_gen`
// (services/leadgen/usageMeters.js). PURE.

export interface LeadInboxMeter { count: number; cap: number | null; unlimited: boolean }
export interface LeadGenMeter {
  used: number;
  allowance: number;
  remaining: number;
  plan_monthly: number;
  plan_name: string | null;
  plan_source: string;
  one_time: number;
  month: string;        // "2026-10"
  resets_on: string;    // ISO
}

export const LEAD_INBOX_LABEL = "Lead Inbox";
export const LEAD_GEN_LABEL = "Lead Gen";

/** "October" for "2026-10". PURE. */
export function monthName(month: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(String(month || ""));
  if (!m) return "this month";
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, 15)).toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });
}

/** The Lead Gen hover: where the month's allowance comes from, and when it refills. PURE. */
export function leadGenHover(m: LeadGenMeter): string {
  const parts: string[] = [];
  if (m.plan_monthly > 0) parts.push(`${m.plan_monthly.toLocaleString("en-US")} a month from ${m.plan_name || "your SPARK Leads plan"}`);
  if (m.one_time > 0) parts.push(`${m.one_time.toLocaleString("en-US")} one-time for ${monthName(m.month)}`);
  const from = parts.join(" + ") || "No Lead Gen leads this month";
  const d = new Date(m.resets_on);
  const refill = Number.isNaN(d.getTime()) ? "" : `. Refills ${d.toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" })}.`;
  return `${from}${refill}`;
}

/** The Lead Inbox hover. PURE. */
export function leadInboxHover(m: LeadInboxMeter): string {
  const people = `${m.count.toLocaleString("en-US")} ${m.count === 1 ? "person" : "people"} in your Lead Inbox`;
  if (m.unlimited || m.cap == null) return `${people}. Your Leads package makes the inbox unlimited. Work them, remove them or move them to your contacts.`;
  return `${people} of ${m.cap.toLocaleString("en-US")} it holds. Work them, remove them or move them to your contacts to make room.`;
}

/** Should the Lead Gen meter be on the strip? PURE. */
export function showLeadGen(m: LeadGenMeter | null | undefined): m is LeadGenMeter {
  return !!m && (m.plan_monthly > 0 || m.one_time > 0 || m.allowance > 0);
}
