// Brandon, 27 Oct 2026: "how do I set the lifecycle status for a
// company/contact. I would think if I set it for a company then everyone in
// that contact is also set." The company page carries a Lifecycle status
// (LUMEN POST /customers/company/:id/lifecycle-stage moves every person linked
// to the company); the Companies list shows the company's status.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { companyStageResultText } from "../src/lib/contactCompany.ts";

const card = readFileSync(new URL("../src/components/customers/CompanyLifecycleCard.tsx", import.meta.url), "utf8");
const page = readFileSync(new URL("../src/pages/spark/SparkAccountsPage.tsx", import.meta.url), "utf8");

test("the result says who moved, and who could not be", () => {
  assert.equal(companyStageResultText({ people: [{ changed: true }, { changed: true }, { changed: false }], failed: [] }, "Active customer"),
    "Active customer set for 3 people at this company (2 moved, 1 already there).");
  assert.equal(companyStageResultText({ people: [{ changed: true }], failed: [{ contactId: 5 }] }, "Lead"),
    "Lead set for 1 person at this company. 1 could not be moved: open them and set it on their own record.");
  assert.equal(companyStageResultText({ people: [], failed: [] }, "Lead"),
    "Lead saved for the company. Nobody is linked to it yet; people you add later keep their own status.");
});

test("the card posts to the company's lifecycle route with the ladder from GET /lifecycle/preset", () => {
  assert.match(card, /\/api\/v1\/lifecycle\/preset/);
  assert.match(card, /\/api\/v1\/customers\/company\/\$\{accountId\}\/lifecycle-stage/);
  assert.match(card, /data-testid="company-lifecycle-select"/);
  assert.match(card, /data-testid="company-lifecycle-apply"/);
});

test("the company page shows the card; the Companies list shows the status", () => {
  assert.match(page, /<CompanyLifecycleCard/);
  assert.match(page, /key: "lifecycle_stage", header: "Lifecycle status"/);
});
