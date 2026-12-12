// Codex r9 (9 Dec 2026): the "already in your contacts" card shows while typing (full email, debounced), under the name.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { readyToCheck, CHECK_DEBOUNCE_MS, initialAddState, ADD_DOORS } from "../src/lib/customers/addCustomerModel.ts";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const withEmail = (value) => {
  const s = initialAddState(ADD_DOORS["spark-contacts"] || Object.values(ADD_DOORS)[0]);
  s.type = "individual";
  s.person.emails = [{ ...(s.person.emails[0] || { label: "Personal" }), value }];
  return s;
};

test("the look-up is ready at a FULL email or phone, not a half-typed one, and never for a business", () => {
  assert.equal(readyToCheck(withEmail("drew.zzfive@exam")), false);
  assert.equal(readyToCheck(withEmail("drew.zzfive@example.com")), true);
  const p = withEmail("");
  p.person.phones = [{ ...(p.person.phones[0] || { label: "Mobile" }), value: "(515) 555-0142" }];
  assert.equal(readyToCheck(p), true);
  const b = withEmail("drew.zzfive@example.com"); b.type = "business";
  assert.equal(readyToCheck(b), false);
  assert.equal(CHECK_DEBOUNCE_MS, 400);
});

test("New contact checks while typing (debounced) and draws the card under the name boxes", () => {
  const d = read("src/components/customers/AddCustomerDrawer.tsx");
  assert.match(d, /window\.setTimeout\(\(\) => void runCheck\(s\), CHECK_DEBOUNCE_MS\)/);
  assert.match(d, /afterName=\{/);
  assert.match(d, /data-testid="add-inline-match-open"/);
  const pf = read("src/components/customers/PersonFields.tsx");
  assert.ok(pf.indexOf("{afterName}") > pf.indexOf('name="last_name"') && pf.indexOf("{afterName}") < pf.indexOf("<span>Email</span>"));
});
