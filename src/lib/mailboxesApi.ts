// lib/mailboxesApi.ts - business mailboxes on the business's own domain (PLAN_IDA_WORK item 7.7).
// Screens: Digital Presence (ARION) > Hosting > Mailboxes (arion/pages/hosting/HostingMailboxes.tsx)
// and IDA staff console > Platform > Mailboxes waiting (pages/admin/MailboxesWaitingPage.tsx), built
// 16 Nov 2026 to knowledge-base/walks/MOCKUP_BUSINESS_MAILBOXES_2026-11-10.html on its Recommended
// answers. arion-api routes/arion/mailboxes.js:
//   GET    /arion/mailboxes                 allowance, limits, mailboxes, the domain's email records
//   POST   /arion/mailboxes                 { domain, localPart, displayName }  (password answered once)
//   POST   /arion/mailboxes/:id/retry | /:id/password ; DELETE /arion/mailboxes/:id
//   POST   /arion/mailboxes/dns             { switchMail }  (Switch my mail here)
//   GET    /admin/mailboxes/waiting ; POST /admin/mailboxes/:id/retry   (IDA staff, founder gate)
// Mailbox changes stay a dry run on arion-api until MAILBOX_WRITES is "live" (the page says so).
// Prices are never held here: the refusal sentences come from arion-api (the catalog), and buying
// is the add-on purchase on Plan & Pricing > Add-ons (item 3.8), linked, never a second flow.
import { useMemo } from "react";
import { SiteOpsError, useSiteOps } from "../arion/sites/siteOpsApi";

export type MailboxStatus = "requested" | "needs_mail_order" | "needs_domain_setup" | "needs_more_seats" | "active" | "suspended" | "removed";
export type PaidBy = "included" | "custom_domain" | "extra";
export type DnsStatus = "waiting_ok" | "to_add" | "to_update" | "in_place" | "kept" | "points_elsewhere" | "manual";
export type WritesMode = "stand_in" | "dry_run" | "live";

export interface Mailbox {
  id: number; address: string; display_name: string | null; status: MailboxStatus; paid_by: PaidBy;
  storage_gb: number | null; sends_per_day: number | null; next_step: string | null; stubbed: boolean; created_at: string;
}
export interface MailboxAllowance {
  known: boolean; tier: string | null; domain_right: boolean; included: number; with_domain: number; extras: number;
  total: number; used: number; left: number; extra_price_cents: number; domain_addon_price_cents: number;
}
export interface DnsRow { kind: string; type: string; name: string; value: string; status: DnsStatus }
export interface MailboxesAnswer {
  domain: string | null;
  allowance: MailboxAllowance;
  limits: { storage_gb: number; sends_per_day: number; sentence: string; plan_name: string | null; source: string };
  mailboxes: Mailbox[];
  order_state: string | null;
  dns: { rows: DnsRow[]; managed_by_ida: boolean; mail_elsewhere: string | null; ready: boolean } | null;
  provider: string;
  writes?: WritesMode;
}
export interface MadeAnswer { ok: true; status: MailboxStatus; mailbox: Mailbox; password?: string; password_note?: string; next_step?: string; dryRun?: boolean }
export interface WaitingMailbox { id: number; business_id: string; business: string | null; address: string; status: MailboxStatus; step: string | null; detail: string | null; created_at: string }

/** A refusal from arion-api, with its plain sentence and code. */
export class MailboxError extends Error {
  constructor(message: string, public code: string | null, public status: number) { super(message); }
}

/** arion-api answers { error: code, message }; useSiteOps reads the code as the message, so it is put right here. PURE. */
export function mailboxErrorFrom(e: unknown): MailboxError {
  if (e instanceof SiteOpsError) {
    const b = (e.body || {}) as { error?: unknown; message?: unknown; details?: unknown };
    const code = typeof b.error === "string" ? b.error : e.code;
    const msg = typeof b.message === "string" && b.message ? b.message : typeof b.details === "string" && b.details ? b.details : e.message;
    return new MailboxError(msg || "That did not work just now. Try again in a minute.", code || null, e.status);
  }
  return new MailboxError((e as Error)?.message || "That did not work just now. Try again in a minute.", null, 0);
}

/** Where an add-on is bought: Plan & Pricing > Add-ons (the add-on purchase flow, item 3.8). */
export const ADDONS_HREF = "/app/settings/plan-pricing#addons";
export const MAILBOXES_ROUTE = "/app/services/arion_mailboxes";
export const DOMAIN_DNS_ROUTE = "/app/services/arion_hosting_domain_dns";

/** The link a refusal carries (the mockup's screen 2): its words and where it goes, or null. PURE. */
export function refusalLink(code: string | null | undefined): { label: string; href: string } | null {
  if (code === "needs_extra_mailbox") return { label: "Add a mailbox", href: ADDONS_HREF };
  if (code === "needs_own_domain") return { label: "Add your own domain", href: ADDONS_HREF };
  return null;
}

const money = (cents: number) => `$${(Number(cents || 0) / 100).toFixed(2)}`;

/**
 * The refusal before the form opens, in arion-api's own words (lib/mailboxes/allowance.js
 * mayAddMailbox), so a full plan is said at Add mailbox, not after typing a name. null = may add. PURE.
 */
export function addRefusal(a: MailboxAllowance | null | undefined): { code: string; message: string } | null {
  if (!a || !a.known) return null;
  if (!a.domain_right) return { code: "needs_own_domain", message: `A business mailbox needs your own domain. Add your own domain (${money(a.domain_addon_price_cents)} a month); it comes with your first mailbox.` };
  if (a.used >= a.total) return { code: "needs_extra_mailbox", message: `Your plan has ${a.total} mailbox${a.total === 1 ? "" : "es"} and all are in use. Add another for ${money(a.extra_price_cents)} a month.` };
  return null;
}

const TIER_NAMES: Record<string, string> = { lite: "Free", free: "Free", standard: "Standard", pro: "Pro", business: "Business" };

/** "2 of 3 used (ARION Pro)". PURE. */
export function usedLine(a: MailboxAllowance | null | undefined): string {
  if (!a || !a.known) return "";
  const tier = a.tier ? TIER_NAMES[a.tier] || a.tier : null;
  return `${a.used} of ${a.total} used${tier ? ` (ARION ${tier})` : ""}`;
}

/** The Status column: Ready, IDA is setting this up, Paused. PURE. */
export function statusPill(s: MailboxStatus): { text: string; tone: "ok" | "warn" | "off" } {
  if (s === "active") return { text: "Ready", tone: "ok" };
  if (s === "suspended") return { text: "Paused", tone: "off" };
  if (s === "removed") return { text: "Removed", tone: "off" };
  return { text: "IDA is setting this up", tone: "warn" };
}

/** The Included column. PURE. */
export function includedWords(m: Pick<Mailbox, "paid_by">, a: MailboxAllowance | null | undefined): string {
  if (m.paid_by === "custom_domain") return "With your own domain";
  if (m.paid_by === "extra") return `Extra, ${money(a?.extra_price_cents ?? 500)} a month`;
  return "In your plan";
}

/** The Email records Status column. PURE. */
export const DNS_STATUS_WORDS: Record<DnsStatus, string> = {
  waiting_ok: "Waiting for your OK",
  to_add: "To add",
  to_update: "To update",
  in_place: "In place",
  kept: "Yours, kept",
  points_elsewhere: "Points somewhere else",
  manual: "Add where your domain is managed",
};

/** A line above the list while mailbox changes are not real. PURE. */
export function writesNote(w: WritesMode | undefined): string | null {
  if (w === "dry_run") return "Mailbox changes are switched off for now: a mailbox you ask for waits, and IDA finishes it once they are on.";
  if (w === "stand_in") return "Test copy: mailboxes here are stand-ins, nothing is made for real.";
  return null;
}

/** The mail app settings line (the mockup's screen 1). */
export const MAIL_APP_LINE = "Read your mail at webmail or in any mail app: incoming imap.hostinger.com (port 993), outgoing smtp.hostinger.com (port 465).";

/** The staff page's "Try again" answer in a sentence. PURE. */
export function staffRetryWords(a: { status?: MailboxStatus; note?: string; next_step?: string } | null | undefined): string {
  if (!a) return "";
  if (a.status === "active") return a.note || "The mailbox is ready.";
  if (a.status === "requested") return "Still waiting: mailbox changes are switched off on this app (MAILBOX_WRITES is not live).";
  return "Still waiting: the step in hPanel is not done yet.";
}

export function useMailboxesApi() {
  const ops = useSiteOps();
  return useMemo(() => {
    const call = async <T,>(path: string, init?: { method?: string; body?: unknown }): Promise<T> => {
      try { return (await ops.request<{ data: T }>(path, init)).data; } catch (e) { throw mailboxErrorFrom(e); }
    };
    const id = (n: number) => encodeURIComponent(String(n));
    return {
      list: () => call<MailboxesAnswer>("/arion/mailboxes"),
      make: (b: { domain: string; localPart: string; displayName?: string | null }) => call<MadeAnswer>("/arion/mailboxes", { method: "POST", body: b }),
      retry: (n: number) => call<MadeAnswer>(`/arion/mailboxes/${id(n)}/retry`, { method: "POST" }),
      newPassword: (n: number) => call<{ ok: true; password: string; password_note: string }>(`/arion/mailboxes/${id(n)}/password`, { method: "POST" }),
      remove: (n: number) => call<{ ok: true; status: MailboxStatus }>(`/arion/mailboxes/${id(n)}`, { method: "DELETE" }),
      switchMail: () => call<{ ok: true; written: number }>("/arion/mailboxes/dns", { method: "POST", body: { switchMail: true } }),
      waiting: async () => (await call<{ mailboxes: WaitingMailbox[] }>("/admin/mailboxes/waiting")).mailboxes,
      staffRetry: (n: number) => call<{ ok: true; status: MailboxStatus; note?: string; next_step?: string }>(`/admin/mailboxes/${id(n)}/retry`, { method: "POST" }),
    };
  }, [ops]);
}

export type MailboxesApi = ReturnType<typeof useMailboxesApi>;
