// lib/referrals.ts - the words and numbers of SPARK > Customer Success > Referrals
// (PLAN_IDA_WORK 6.4, 16 Nov 2026; walks/MOCKUP_SPARK_REFERRALS_2026-11-10.html, built
// as drawn). The page and the contact window read these; nothing here calls the API.
//
// The new page shows only while LUMEN's SPARK_REFERRAL_LINKS_ENABLED is on and its
// migration 271 is in (GET /api/v1/referrals/settings { enabled, ready }); otherwise
// the Referrals page is the one it was (Gate D: nothing is retired).

export interface ReferralRow {
  id: number;
  program_id: number;
  referrer_contact_id: number | null;
  partner_id?: number | null;
  referred_contact_id?: number | null;
  referred_email: string | null;
  referral_code: string;
  status: string;
  source?: string | null;
  reward_note?: string | null;
  qualified_reason?: string | null;
  created_at: string;
  rewarded_at?: string | null;
  referrer_first_name?: string | null;
  referrer_last_name?: string | null;
  referred_first_name?: string | null;
  referred_last_name?: string | null;
  referred_contact_email?: string | null;
  partner_name?: string | null;
  partner_kind?: string | null;
  program_name?: string | null;
}

export interface ReferralProgram {
  id: number;
  name: string;
  reward_type: string;
  reward_value: string | null;
  referee_reward_value?: string | null;
  is_active: boolean;
  form_id?: number | null;
  qualify_on?: string | null;
}

export interface ReferralPartner {
  id: number;
  name: string;
  kind: string;
  email?: string | null;
  phone?: string | null;
  thank_you?: string | null;
  notes?: string | null;
  is_active?: boolean;
  referrals?: number;
  became_customers?: number;
}

/** The kinds a partner can be, in the mockup's order and words. */
export const PARTNER_KINDS: ReadonlyArray<{ key: string; label: string }> = [
  { key: "accountant", label: "Accountant" },
  { key: "supplier", label: "Supplier" },
  { key: "contractor", label: "Contractor" },
  { key: "realtor", label: "Realtor" },
  { key: "insurance", label: "Insurance" },
  { key: "other", label: "Other" },
];

export function partnerKindLabel(kind: string | null | undefined): string {
  return PARTNER_KINDS.find((k) => k.key === kind)?.label || "Other";
}

/** The kinds of thank-you (the program's reward type, kept from the page before). */
export const REWARD_TYPES: ReadonlyArray<{ key: string; label: string }> = [
  { key: "gift_card", label: "Gift card" },
  { key: "discount", label: "Discount" },
  { key: "credit", label: "Account credit" },
  { key: "custom", label: "Something else" },
];

const name = (f?: string | null, l?: string | null) => [f, l].map((x) => String(x || "").trim()).filter(Boolean).join(" ");

/** The friend: their name, else their email, else plain words. */
export function friendName(r: ReferralRow): string {
  return name(r.referred_first_name, r.referred_last_name) || r.referred_contact_email || r.referred_email || "Someone from your form";
}

/** Who sent them: the customer, or the partner with their kind. */
export function referredBy(r: ReferralRow): string {
  if (r.partner_id != null || r.partner_name) return `${r.partner_name || "A partner"} (${partnerKindLabel(r.partner_kind).toLowerCase()})`;
  return name(r.referrer_first_name, r.referrer_last_name) || "A customer";
}

/** How the referral came in: a link, or typed in by hand. */
export function howItCame(r: ReferralRow): string {
  return r.source === "link" ? "Their link" : "Logged by hand";
}

export type PillTone = "plain" | "warn" | "ok" | "off";

/** The status pill, in the mockup's words. */
export function statusPill(r: ReferralRow): { text: string; tone: PillTone } {
  switch (r.status) {
    case "qualified": return { text: "Qualified: give the thank-you", tone: "warn" };
    case "rewarded": return { text: "Rewarded", tone: "ok" };
    case "declined": return { text: "Declined", tone: "off" };
    default: return { text: "Pending", tone: "plain" };
  }
}

/** The buttons a row shows (the moves LUMEN allows, lib/referrals canMove). */
export function rowActions(status: string): Array<{ to: "qualified" | "declined" | "rewarded" | "pending"; label: string }> {
  switch (status) {
    case "pending": return [{ to: "qualified", label: "Mark qualified" }, { to: "declined", label: "Decline" }];
    case "qualified": return [{ to: "rewarded", label: "Mark rewarded" }, { to: "declined", label: "Decline" }];
    case "declined": return [{ to: "pending", label: "Back to pending" }];
    default: return [];
  }
}

/** The three numbers at the top: Referred this year, Became customers, Thank-yous to give. */
export function referralNumbers(rows: ReferralRow[], now: Date = new Date()): { referred: number; customers: number; toThank: number } {
  const year = now.getFullYear();
  const thisYear = rows.filter((r) => new Date(r.created_at).getFullYear() === year);
  return {
    referred: thisYear.length,
    customers: thisYear.filter((r) => r.status === "qualified" || r.status === "rewarded").length,
    toThank: rows.filter((r) => r.status === "qualified").length,
  };
}

/** The program a contact's or partner's link is made in: the newest active one (programs come newest first). */
export function linkProgram(programs: ReferralProgram[]): ReferralProgram | null {
  return programs.find((p) => p.is_active) || null;
}

/** "A referral counts when" choices. */
export const QUALIFY_ON: ReadonlyArray<{ key: string; label: string }> = [
  { key: "became_customer", label: "The friend becomes a customer" },
  { key: "manual", label: "I mark it" },
];

/** The lifecycle stages that make someone a customer (LUMEN lib/referrals CUSTOMER_STAGES). */
export const CUSTOMER_STAGES: readonly string[] = ["active_customer", "past_customer", "repeat_customer"];

/** The message a customer's link goes out with (Text it / Email it). */
export function shareMessage(businessName: string | null | undefined, url: string): string {
  const who = String(businessName || "").trim();
  return `${who ? `Thanks for choosing ${who}! ` : "Thanks for being a customer! "}If you know someone who could use us, send them this link: ${url}`;
}
