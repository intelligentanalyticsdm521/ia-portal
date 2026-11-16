// lib/emailSending.ts - the words and numbers of the email sending limits screens
// (knowledge-base/walks/MOCKUP_EMAIL_SENDING_LIMITS_2026-11-10.html, item 5.6, built
// 16 Nov 2026 for the AWS switch, PLAN_IDA_WORK row 11.1).
//
// The numbers come from LUMEN GET /api/v1/email/sending-health (the business's own)
// and /api/v1/email/admin/senders (IDA staff), which ask iadm-webhooks' send guard,
// the same code that decides at the send: the screen and the send never disagree.
// Everything here is PURE so test/email-sending-limits.test.mjs reads it directly.

export interface SendingHealth {
  tenant_id: string;
  /** enforce = the guard refuses (the business's email is on Amazon); observe = counted only. */
  mode: "enforce" | "observe" | string;
  status: "active" | "paused" | string;
  paused_at: string | null;
  paused_reason: string | null;
  /** bounce | complaint | staff */
  pause_metric: string | null;
  resumed_at: string | null;
  plan: { known: boolean; tier: string | null; free: boolean | null; emails_a_month: number | null };
  caps: { daily: number; hourly: number; left_today: number; left_this_hour: number; source: string; daily_override: number | null; hourly_override: number | null };
  sent: { today: number; this_hour: number };
  window: { days: number; since: string | null; sends: number; bounces: number; complaints: number; bounce_rate: number; complaint_rate: number };
  judgement: "pause" | "warn" | "none" | string;
  thresholds: { bounce_warn: number; bounce_pause: number; complaint_warn: number; complaint_pause: number; ses_bounce_review?: number; ses_complaint_review?: number; min_sends?: number };
  transactional_always_sends?: boolean;
  business_name?: string | null;
  audit?: SenderAuditRow[] | null;
}

export interface SenderAuditRow {
  audit_id: number;
  action: string;
  actor: string | null;
  actor_name: string | null;
  reason: string | null;
  details_json: string | null;
  created_at: string;
}

export interface SenderListRow {
  tenant_id: string;
  business_name?: string | null;
  status: string;
  paused_at: string | null;
  paused_by: string | null;
  paused_reason: string | null;
  pause_metric: string | null;
  pause_rate: number | null;
  pause_window_sends: number | null;
  warned_at: string | null;
  updated_at: string | null;
  window?: { days: number; sends: number; bounces: number; complaints: number; bounce_rate: number; complaint_rate: number };
  thresholds?: { bounce_warn: number; bounce_pause: number; complaint_warn: number; complaint_pause: number };
}

/** The line every screen ends with: what is never limited. */
export const NEVER_PAUSED = "Invoices, receipts, booking and sign-in emails are not counted against these limits and are never paused.";

/** "3%", "3.4%", "0.08%", "0.02%", "0%": a rate as the mockup writes it. */
export function pctWords(rate: number | null | undefined): string {
  const p = Number(rate || 0) * 100;
  if (!Number.isFinite(p) || p <= 0) return "0%";
  const s = p >= 1 ? p.toFixed(1) : p.toFixed(2);
  return `${s.replace(/\.?0+$/, "")}%`;
}

/** "3,120" */
export function num(n: number | null | undefined): string {
  return Math.max(0, Math.round(Number(n || 0))).toLocaleString("en-US");
}

const TIER_WORDS: Record<string, string> = { lite: "Free", free: "Free", standard: "Standard", pro: "Pro", business: "Business" };

/** "SPARK Standard, 10,000 emails a month" (or "SPARK Free, ..."). */
export function planWords(plan: SendingHealth["plan"] | null | undefined): string {
  const tier = plan?.free === true ? "Free" : TIER_WORDS[String(plan?.tier || "").toLowerCase()] || "";
  const name = tier ? `SPARK ${tier}` : "SPARK";
  return plan?.emails_a_month ? `${name}, ${num(plan.emails_a_month)} emails a month` : name;
}

/** The plan's short name for the staff page: "(SPARK Free)". */
export function planShort(plan: SendingHealth["plan"] | null | undefined): string {
  const tier = plan?.free === true ? "Free" : TIER_WORDS[String(plan?.tier || "").toLowerCase()] || "";
  return tier ? `SPARK ${tier}` : "SPARK";
}

/**
 * The note under the two rates when one is close to its pause line (the warning
 * threshold reached), or null. Complaints first, as the guard judges them.
 */
export function nearLimitWords(h: Pick<SendingHealth, "window" | "thresholds" | "status">): string | null {
  if (h.status === "paused") return null;
  const w = h.window; const t = h.thresholds;
  if (!w || !t || !w.sends) return null;
  if (w.complaints > 0 && w.complaint_rate >= t.complaint_warn) {
    return "Your spam complaint rate is close to the limit. Send only to people who asked to hear from you, and make the unsubscribe link easy to find, before your next campaign.";
  }
  if (w.bounces > 0 && w.bounce_rate >= t.bounce_warn) {
    return "Your bounce rate is close to the limit. Remove addresses that bounce and people who did not ask to hear from you before your next campaign.";
  }
  return null;
}

/** Is this business's marketing held right now? Only when the guard enforces (its email is on Amazon). */
export function isPaused(h: Pick<SendingHealth, "status" | "mode"> | null | undefined): boolean {
  return !!h && h.status === "paused" && h.mode === "enforce";
}

/**
 * The paused banner's sentence (screen 2). An automatic pause says what happened in
 * numbers (the guard's own sentence); a pause by IDA staff says only that IDA paused it:
 * the staff member's note is for IDA's record, not the business's screen.
 */
export function pausedWords(h: Pick<SendingHealth, "paused_reason" | "pause_metric"> | null | undefined): string {
  const why = String(h?.paused_reason || "").replace(/^Paused automatically:\s*/i, "").trim();
  const first = h?.pause_metric === "staff" || !why || /^Paused by IDA/i.test(why)
    ? "Your marketing email is paused by IDA."
    : `Your marketing email is paused. ${why}`;
  return `${first} Campaigns and journeys are on hold. Invoices, receipts, booking emails and sign-in emails still go out. Clean your list; IDA reviews your account and turns sending back on.`;
}

/** The staff list's Status pill words (screen 4). */
export function senderStatusWords(r: Pick<SenderListRow, "status" | "pause_metric">): string {
  if (r.status === "paused") return r.pause_metric === "staff" ? "Paused by IDA" : "Paused";
  return "Near the limit";
}

/** The staff list's Why column (screen 4): the measure, its rate and its limit; a staff pause gives the note. */
export function senderWhyWords(r: SenderListRow): string {
  if (r.status === "paused" && r.pause_metric === "staff") return String(r.paused_reason || "").replace(/^Paused by IDA:\s*/i, "") || "Paused by IDA staff";
  const t = r.thresholds; const w = r.window;
  if (r.status === "paused") {
    const metric = r.pause_metric === "complaint" ? "Complaints" : "Bounced";
    const limit = t ? pctWords(r.pause_metric === "complaint" ? t.complaint_pause : t.bounce_pause) : null;
    const rate = r.pause_rate != null ? pctWords(r.pause_rate) : w ? pctWords(r.pause_metric === "complaint" ? w.complaint_rate : w.bounce_rate) : "";
    return `${metric} ${rate}${limit ? ` (limit ${limit})` : ""}`.trim();
  }
  if (!w || !t) return "Near the limit";
  if (w.complaints > 0 && w.complaint_rate >= t.complaint_warn) return `Complaints ${pctWords(w.complaint_rate)} (pause at ${pctWords(t.complaint_pause)})`;
  return `Bounced ${pctWords(w.bounce_rate)} (pause at ${pctWords(t.bounce_pause)})`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "10 Nov, 2:14 PM" in the viewer's own clock; "10 Nov" without the time. */
export function whenWords(iso: string | null | undefined, withTime = true): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const day = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  if (!withTime) return day;
  const h = d.getHours();
  return `${day}, ${((h + 11) % 12) + 1}:${String(d.getMinutes()).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

function detailsOf(row: SenderAuditRow): Record<string, unknown> {
  try { return row.details_json ? JSON.parse(row.details_json) : {}; } catch { return {}; }
}

// The owner notice answers sent | failed; IDA's answers queued | failed | not_configured (send-guard.js).
const told = (v: unknown) => (v === "sent" || v === "queued" ? "yes" : v === "failed" ? "no" : v === "not_configured" ? "no (no address set)" : null);

/** One History row (screen 5): What, Who, Why. */
export function auditWords(row: SenderAuditRow): { what: string; who: string; why: string } {
  const d = detailsOf(row) as { rate?: number; threshold?: number; metric?: string; sends?: number; owner?: unknown; ida?: unknown; daily?: number; hourly?: number };
  const who = row.actor && row.actor !== "automatic" ? row.actor_name || "IDA staff" : "Automatic";
  const measure = (m?: string) => (m === "complaint" ? "spam complaints" : "bounced");
  switch (row.action) {
    case "auto_pause": {
      const base = String(row.reason || "").replace(/^Paused automatically:\s*/i, "");
      const extra = [told(d.owner) ? `Owner told: ${told(d.owner)}.` : "", told(d.ida) ? `IDA told: ${told(d.ida)}.` : ""].filter(Boolean).join(" ");
      return { what: "Paused", who, why: `${base}${extra ? ` ${extra}` : ""}` };
    }
    case "warning":
      return { what: "Near the limit", who, why: d.rate != null && d.threshold != null ? `${d.metric === "complaint" ? "Complaints" : "Bounced"} ${pctWords(d.rate)} (warning at ${pctWords(d.threshold)})` : "Close to the pause limit" };
    case "observed_over_limit":
      return { what: "Over the limit (not paused)", who, why: d.rate != null ? `${pctWords(d.rate)} ${measure(d.metric)} (limit ${pctWords(d.threshold)}). Not paused: this business's email was not on Amazon yet.` : "Over the limit; not paused" };
    case "staff_pause":
      return { what: "Paused by IDA", who, why: row.reason || "" };
    case "resume":
      return { what: "Turned back on", who, why: `${row.reason || ""}${told(d.owner) ? ` Owner told: ${told(d.owner)}.` : ""}`.trim() };
    case "caps_set":
      return { what: "Limits set", who, why: `${d.daily ? `${num(d.daily)} a day` : "the plan's daily limit"}, ${d.hourly ? `${num(d.hourly)} an hour` : "the plan's hourly limit"}${row.reason ? `. ${row.reason}` : ""}` };
    default:
      return { what: row.action, who, why: row.reason || "" };
  }
}

/** Is a campaign send error the send-limit refusal (screen 3)? LUMEN answers 429 { error: "send_cap" }. */
export function isSendCapError(message: string | null | undefined): boolean {
  return /SPARK API 429:.*"error"\s*:\s*"send_cap"/.test(String(message || ""));
}

/** Tomorrow at the same clock time, as a datetime-local value ("2026-11-17T09:30"). */
export function tomorrowSameTime(now: Date = new Date()): string {
  const d = new Date(now.getTime());
  d.setDate(d.getDate() + 1);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
