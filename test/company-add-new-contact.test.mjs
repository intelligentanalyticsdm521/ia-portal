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

test("a new contact is posted with this company's account id and then picked", () => {
  assert.match(src, /post<[^>]*>\("\/api\/v1\/contacts", body\)/);
  assert.match(src, /body\.account_id = Number\(companyAccountId\)/);
  assert.match(src, /companyAccountId=\{customerKind === "company" \? customerId : null\}/);
  assert.match(src, /setPicked\(\{ id,/);
});
