// contactCompany — the person/company split on a contact (27 Oct 2026).
//
// D-CRM-TWO-COMPANY-LINKS, D-CRM-CONTACT-BILLING-ONLY,
// D-CRM-COMPANY-DETAILS-ON-CONTACT. Brandon: "Companies and contacts are
// different. It should be set up so that you create a contact and then you can
// link them to a company and add a role. Like a billing role will be used just
// for OLIVER billing."
//
// A contact is a person. Their company is their company ROLE (LUMEN
// lib/companyLink writes the role and the account_id copy together). The
// company's details (website, phone, bill-to address) live on the company and
// show read-only on the contact. "Marketing emails" is
// lumen.contact.marketing_optin, which the send gate's stage 2b honours
// (platform-api lib/notificationGate.js): NULL = never asked = allowed.
//
// Pure: no React, no fetch. Tested in test/contact-company-model.test.mjs.
import type { CustomerRole } from "./customerModel";

/** GET /contacts/:id → data.company (LUMEN routes/contacts.js companyCard). */
export interface ContactCompanyCard {
  account_id: number;
  name: string;
  domain: string | null;
  website: string | null;
  phone: string | null;
  industry: string | null;
  is_archived: boolean;
  /** The role the Edit shows (the best-ranked one this person holds here). */
  role: CustomerRole | null;
  roles: Array<{ role_id: string; role: CustomerRole; location_id: string | null }>;
  billing: {
    address_line1?: string | null; address_line2?: string | null; city?: string | null;
    state?: string | null; postal_code?: string | null; country?: string | null;
    payment_terms_days?: number | null; po_number?: string | null;
  } | null;
}

/** The three answers the contact's Edit holds about the company. */
export interface CompanyAnswers {
  accountId: number | null;
  role: CustomerRole | null;
  marketing: boolean;
}

/** Never asked (null) reads On: the gate only stops an explicit no. */
export function marketingIsOn(v: boolean | number | null | undefined): boolean {
  return !(v === false || v === 0);
}

/** A Billing role is OLIVER billing only: picking it turns marketing off. */
export function marketingAfterRoleChange(nextRole: CustomerRole | "" | null, marketing: boolean): boolean {
  return nextRole === "billing" ? false : marketing;
}

/** The PUT /contacts/:id fields for what the Edit changed, and nothing else. */
export function companyEditPayload(before: CompanyAnswers, after: CompanyAnswers): {
  account_id?: number | null; company_role?: CustomerRole; marketing_optin?: boolean;
} {
  const out: { account_id?: number | null; company_role?: CustomerRole; marketing_optin?: boolean } = {};
  if (after.accountId !== before.accountId) out.account_id = after.accountId;
  if (after.accountId !== null && after.role && (after.role !== before.role || after.accountId !== before.accountId)) {
    out.company_role = after.role;
  }
  if (after.marketing !== before.marketing) out.marketing_optin = after.marketing;
  return out;
}

/** The company's own page (SPARK > CRM > Companies, opened at it). */
export function companyPageHref(accountId: number): string {
  return `/app/services/spark_accounts?company=${accountId}`;
}

/** "1 Hope Way, Des Moines, IA 50309" from a billing profile, or "". */
export function companyAddressLine(b: ContactCompanyCard["billing"] | null | undefined): string {
  if (!b) return "";
  const cityLine = [b.city, [b.state, b.postal_code].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  return [b.address_line1, b.address_line2, cityLine].filter((x) => x && String(x).trim()).join(", ");
}
