// lib/freeSitesApi.ts - the public ARION Free calls (no sign-in): the free sign-up (screen 1 of
// MOCKUP_FREE_SITES_2026-11-10) and Report this site (screen 3). arion-api routes/freeSites.js:
//   GET  /onboarding/free-site/address?label=   is this free address allowed and free
//   POST /onboarding/free-site                   { email, businessName, label, altcha, company_website, signup_brand }
//   POST /public/free-sites/report               { site, reason, details?, email?, altcha, company_website }
// The founder review calls are on useSiteOps (src/arion/sites/siteOpsApi.ts), signed in.

import { ADDRESS_BRAND_KEY, BRAND } from "../config/brand";
import { TRAP_FIELD } from "./robotCheck";

export const ARION_API_BASE = String((import.meta.env.VITE_ARION_API_BASE_URL as string)
  || "https://app-arion-api-prod-e6fuc9gzd8f3hqfe.centralus-01.azurewebsites.net").replace(/\/+$/, "");

/** The free sites' domain (arion-api lib/freeSites/rules.js FREE_SITES_DOMAIN). */
export const FREE_SITES_DOMAIN = "idasites.com";

export class FreeSiteError extends Error {
  constructor(message: string, public status: number, public code: string | null) { super(message); }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${ARION_API_BASE}${path}`, init);
  } catch {
    throw new FreeSiteError(`We could not reach ${BRAND.platformShortName}. Check your connection and try again.`, 0, "network");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new FreeSiteError(body?.error?.message || `Something went wrong (${res.status}). Try again.`, res.status, body?.error?.code || null);
  return body?.data as T;
}

export interface FreeAddressAnswer { label: string; address?: string; available: boolean; problem: string | null }

export function checkFreeAddress(label: string): Promise<FreeAddressAnswer> {
  return call<FreeAddressAnswer>(`/onboarding/free-site/address?label=${encodeURIComponent(label)}`);
}

export interface FreeSignupAnswer { sessionId: string; label: string | null; next: string; verifyEmail: boolean }

export function startFreeSite(input: { email: string; businessName: string; label: string; altcha: string | null; trap: string }): Promise<FreeSignupAnswer> {
  return call<FreeSignupAnswer>("/onboarding/free-site", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: input.email, businessName: input.businessName, label: input.label, altcha: input.altcha,
      [TRAP_FIELD]: input.trap, signup_brand: ADDRESS_BRAND_KEY,
    }),
  });
}

/** The reasons, in the server's list (arion-api REPORT_REASONS), with the mockup's words. */
export const REPORT_REASONS: ReadonlyArray<{ key: string; label: string }> = Object.freeze([
  { key: "phishing", label: "It asks for passwords or bank details (phishing)" },
  { key: "scam", label: "A scam" },
  { key: "malware", label: "Harmful downloads" },
  { key: "spam", label: "Spam" },
  { key: "impersonation", label: "Pretends to be another business" },
  { key: "illegal", label: "Illegal" },
  { key: "adult", label: "Adult content" },
  { key: "hate", label: "Hate" },
  { key: "other", label: "Something else" },
]);

export function sendSiteReport(input: { site: string; reason: string; details: string; email: string; altcha: string | null; trap: string }): Promise<{ received: boolean }> {
  return call<{ received: boolean }>("/public/free-sites/report", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ site: input.site, reason: input.reason, details: input.details, email: input.email, altcha: input.altcha, [TRAP_FIELD]: input.trap }),
  });
}

/** A label from a business name, as arion-api freeLabelFor shapes it (letters and digits, at most 40). Pure. */
export function suggestLabel(businessName: string): string {
  return String(businessName || "")
    .toLowerCase()
    .normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 40);
}

/** "acme", "acme.idasites.com", "https://acme.idasites.com/x" -> "acme.idasites.com" (for the report form's Website box). Pure. */
export function siteAddressFrom(input: string | null | undefined): string {
  let s = String(input || "").trim().toLowerCase();
  if (!s) return "";
  s = s.replace(/^[a-z]+:\/\//, "").replace(/[/?#].*$/, "");
  return s.endsWith(`.${FREE_SITES_DOMAIN}`) ? s : `${s}.${FREE_SITES_DOMAIN}`;
}
