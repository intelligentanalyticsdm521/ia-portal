// The two leads meters on the SPARK usage strip, beside EMAILS, SMS and
// CONTACTS (components/spark/UsageChip.tsx).
//
// Brandon, 20-21 Oct 2026: two meters with different names so they are never
// confused, every meter on ONE line at desktop width.
//   LEAD INBOX  299 / 550   people now in the Lead Inbox against its capacity:
//                           25% of the contact cap + the monthly Leads allowance
//                           (1,000 contacts and 300 a month = 550). The count
//                           alone only where the contact cap itself is unlimited.
//   LEAD GEN    300 / 1,300 leads used against this month's allowance + the
//                           one-time ("extra") leads; only with a Leads package
//                           or one-time leads.
// The LEAD GEN hover is one line per bucket, used / total, in his words:
//   "300/300 monthly leads · resets November 1"
//   "0/1,000 extra leads · expires October 1, 2027"
// The lines come from LUMEN GET /api/v1/usage `lead_gen.lines`
// (services/leadgen/usageMeters.js), so the strip and the server never word
// them differently. PURE.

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
  /** the hover, one line per bucket */
  lines?: string[];
}

export const LEAD_INBOX_LABEL = "Lead Inbox";
export const LEAD_GEN_LABEL = "Lead Gen";

/** The Lead Gen hover: one line per bucket (a multi-line tooltip). PURE. */
export function leadGenHover(m: LeadGenMeter): string {
  const lines = (m.lines || []).filter(Boolean);
  return lines.length ? lines.join("\n") : `${m.used.toLocaleString("en-US")}/${m.allowance.toLocaleString("en-US")} leads`;
}

/** The Lead Inbox hover. PURE. */
export function leadInboxHover(m: LeadInboxMeter): string {
  const people = `${m.count.toLocaleString("en-US")} ${m.count === 1 ? "person" : "people"} in your Lead Inbox`;
  if (m.unlimited || m.cap == null) return `${people}. Work them, remove them or move them to your contacts.`;
  return `${people} of ${m.cap.toLocaleString("en-US")} it holds. Work them, remove them or move them to your contacts to make room.`;
}

/** Should the Lead Gen meter be on the strip? PURE. */
export function showLeadGen(m: LeadGenMeter | null | undefined): m is LeadGenMeter {
  return !!m && (m.plan_monthly > 0 || m.one_time > 0 || m.allowance > 0);
}
