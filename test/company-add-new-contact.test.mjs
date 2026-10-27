// 27 Oct 2026 (Brandon): on CRM > Companies, "it only lets me dynamically pull
// from my contacts ... I should be able to just add a new contact here".
// The company's "Add person" box offers New contact, makes the contact filed
// at this company (account_id), and picks it for the role.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/components/customers/RolesCard.tsx", import.meta.url), "utf8");

test("the person box offers New contact beside the search hits", () => {
  assert.match(src, /data-testid="role-person-new"/);
  assert.match(src, /data-testid="role-person-new-form"/);
});

// D-CRM-TWO-COMPANY-LINKS (27 Oct 2026): the new contact is made as a person
// and then picked; the role "Add role" gives it is what files it at this
// company (LUMEN writes account_id with the role). Sending account_id with the
// contact as well filed them twice (Working + the role picked).
test("a new contact is posted, then picked; the role files it at this company", () => {
  assert.match(src, /post<[^>]*>\("\/api\/v1\/contacts", body\)/);
  assert.doesNotMatch(src, /body\.account_id = Number\(companyAccountId\)/);
  assert.match(src, /setPicked\(\{ id,/);
});

// 27 Oct 2026, click-check on Warhammer Test Co: a company-domain email made
// the new billing contact Primary at a guessed "Intelligentanalyticsdm"
// company too. The create tells LUMEN not to guess a company.
test("the new contact is created with company_guess: false", () => {
  assert.match(src, /\{ \.\.\.draft, company_guess: false \}/);
});

// 27 Oct 2026: a refused contact save printed `SPARK API 403: {"error":...}`
// in the contact window. Its errors go through apiErrorMessage.
test("the contact window shows refusals as sentences, never the API envelope", () => {
  const modal = readFileSync(new URL("../src/components/spark/SparkContactModal.tsx", import.meta.url), "utf8");
  assert.match(modal, /\{apiErrorMessage\(error\)\}/);
  assert.doesNotMatch(modal, /String\(\(error as Error\)\?\.message \|\| error\)/);
});

// 27 Oct 2026, re-click: Walk Working was given Billing, the bill-to moved in
// the database, but the Billing card kept "Nobody set" until a reload.
test("the Billing card reads the bill-to again when the people change", () => {
  const cards = readFileSync(new URL("../src/components/customers/CustomerCards.tsx", import.meta.url), "utf8");
  assert.match(cards, /useEffect\(\(\) => \{ load\(\); \}, \[load, peopleKey\]\)/);
});
