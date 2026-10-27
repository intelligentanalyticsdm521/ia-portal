// D-CRM-TWO-COMPANY-LINKS / D-CRM-CONTACT-BILLING-ONLY /
// D-CRM-COMPANY-DETAILS-ON-CONTACT (27 Oct 2026, Brandon): "Companies and
// contacts are different. It should be set up so that you create a contact and
// then you can link them to a company and add a role. Like a billing role will
// be used just for OLIVER billing."
//
// The contact's own Edit (SparkContactModal) and the New contact drawer carry
// Company (typeahead) + Role + a "Marketing emails" switch bound to
// lumen.contact.marketing_optin; Billing defaults marketing off; the company's
// details show read-only on the contact with a link to the company.
//
// The decisions are in src/lib/contactCompany.ts (pure, tested here by
// behaviour); the screens are pinned by source.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  marketingIsOn, marketingAfterRoleChange, companyEditPayload, companyPageHref, companyAddressLine,
} from "../src/lib/contactCompany.ts";

const modal = readFileSync(new URL("../src/components/spark/SparkContactModal.tsx", import.meta.url), "utf8");
const contacts = readFileSync(new URL("../src/pages/spark/SparkContactsPage.tsx", import.meta.url), "utf8");
const roles = readFileSync(new URL("../src/components/customers/RolesCard.tsx", import.meta.url), "utf8");
const companies = readFileSync(new URL("../src/pages/spark/SparkAccountsPage.tsx", import.meta.url), "utf8");

test("Marketing emails: never asked reads On (the send gate treats NULL as allowed); 0 reads Off", () => {
  assert.equal(marketingIsOn(null), true);
  assert.equal(marketingIsOn(undefined), true);
  assert.equal(marketingIsOn(true), true);
  assert.equal(marketingIsOn(false), false);
  assert.equal(marketingIsOn(0), false);
});

test("picking Billing turns Marketing emails off; other roles leave the switch as it is", () => {
  assert.equal(marketingAfterRoleChange("billing", true), false);
  assert.equal(marketingAfterRoleChange("primary", false), false);
  assert.equal(marketingAfterRoleChange("working", true), true);
});

test("the Edit sends only what changed: company, role, switch", () => {
  const before = { accountId: 3, role: "primary", marketing: true };
  assert.deepEqual(companyEditPayload(before, { ...before }), {});
  assert.deepEqual(companyEditPayload(before, { ...before, role: "billing", marketing: false }), { company_role: "billing", marketing_optin: false });
  assert.deepEqual(companyEditPayload(before, { accountId: 9, role: "working", marketing: true }), { account_id: 9, company_role: "working" });
  assert.deepEqual(companyEditPayload(before, { accountId: null, role: null, marketing: true }), { account_id: null });
});

test("the company link and the company's address line", () => {
  assert.equal(companyPageHref(3), "/app/services/spark_accounts?company=3");
  assert.equal(companyAddressLine({ address_line1: "1 Hope Way", city: "Des Moines", state: "IA", postal_code: "50309" }), "1 Hope Way, Des Moines, IA 50309");
  assert.equal(companyAddressLine(null), "");
});

test("the contact modal: Company typeahead + Role + Marketing emails in Edit; company details read-only with a link", () => {
  assert.match(modal, /<CompanyTypeahead/);
  assert.match(modal, /data-testid="contact-company-role"/);
  assert.match(modal, /data-testid="contact-marketing-switch"/);
  assert.match(modal, /data-testid="contact-company-card"/);
  assert.match(modal, /companyPageHref\(/);
  assert.match(modal, /companyEditPayload\(/);
  // No more free-text "Business name" writing the contact's company string.
  assert.doesNotMatch(modal, /label="Business name"/);
});

test("New contact sends the role and the switch with the contact (one link, no second POST)", () => {
  assert.match(contacts, /company_role: role \|\| undefined/);
  assert.match(contacts, /marketing_optin: marketing/);
  assert.match(contacts, /data-testid="new-contact-marketing"/);
  assert.doesNotMatch(contacts, /customers\/company\/\$\{accountId\}\/people/);
});

test("Companies > Add person > New contact: the contact is made, and the role it is given files it", () => {
  assert.match(roles, /data-testid="role-person-new"/);
  assert.doesNotMatch(roles, /body\.account_id = Number\(companyAccountId\)/);
  assert.match(roles, /setPicked\(\{ id,/);
});

test("Companies carries the company's own phone", () => {
  assert.match(companies, /payload\.phone = editForm\.phone\.trim\(\) \|\| null/);
});
