// "These look like businesses": the line shown after Make (lib/customers/looksLikeBusiness.ts).
// D-LOOKS-LIKE-FILED-UNDER-WORDS (walk pre-flight, review/1117, 19 Nov 2026): ticking Frankie
// Iverson (company typed Cliffside Dental, email at example.com) filed him under the business
// "Example" as a Working contact, and the line said "Cliffside Dental is now filed under the
// business you already had. The person is its Primary contact." Wrong name, wrong role.
// Pinned here: the line names the PERSON and the business they were filed under, and says the
// role LUMEN saved (MadeRow.role). The panel keeps both names when Make is pressed (madeLabels).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { madeSentence, madeLabels } from "../src/lib/customers/looksLikeBusiness.ts";

const row = (o) => ({ contact_id: 1, name: "Frankie Iverson", company: "Cliffside Dental", signal: "company_text_no_record", says: "", ...o });

test("filed under a business you had: the person's name, that business, and the role saved", () => {
  const l = madeLabels(row({ existing_account_id: 1002, existing_account_name: "Example" }));
  assert.deepEqual(l, { name: "Frankie Iverson", filedUnder: "Example" });
  const working = madeSentence(l.name, { contact_id: 1, account_id: 1002, created_company: false, placeholder_main: false, role: "working" }, l.filedUnder);
  assert.equal(working, "Frankie Iverson is now filed under Example, the business you already had. The person is a Working contact there.");
  assert.doesNotMatch(working, /Cliffside|Primary/);
  const primary = madeSentence(l.name, { contact_id: 1, account_id: 1002, created_company: false, placeholder_main: false, role: "primary" }, l.filedUnder);
  assert.equal(primary, "Frankie Iverson is now filed under Example, the business you already had. The person is its Primary contact.");
});

test("a business made: its own name, Primary or main contact not known yet (unchanged)", () => {
  const l = madeLabels(row({ existing_account_id: null }));
  assert.deepEqual(l, { name: "Cliffside Dental", filedUnder: null });
  assert.equal(madeSentence(l.name, { contact_id: 1, account_id: 9, created_company: true, placeholder_main: false, role: "primary" }, l.filedUnder),
    "Cliffside Dental is now a business. The person is its Primary contact.");
  assert.equal(madeSentence("Customer 2", { contact_id: 2, account_id: 9, created_company: true, placeholder_main: true, role: "primary" }, null),
    "Customer 2 is now a business. Main contact not known yet.");
});

test("the panel keeps both names from madeLabels and passes the business to the line", () => {
  const src = readFileSync(new URL("../src/components/customers/LooksLikeBusinessPanel.tsx", import.meta.url), "utf8");
  assert.match(src, /keep\[r\.contact_id\] = madeLabels\(r\)/);
  assert.match(src, /madeSentence\(names\[m\.contact_id\]\?\.name \|\| "This record", m, names\[m\.contact_id\]\?\.filedUnder\)/);
});
