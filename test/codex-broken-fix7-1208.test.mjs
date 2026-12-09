// Codex 8 Dec 2026: a 7-digit phone is never cut into a wrong shape; a saved customer is named on the page.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { displayPhone } from "../src/lib/formatPhone.ts";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("displayPhone: 7 digits stay whole, real 10 or 11 digit numbers are shaped, the rest as typed", () => {
  assert.equal(displayPhone("555-0142"), "555-0142");
  assert.equal(displayPhone("(555) 014-2"), "555-0142");
  assert.equal(displayPhone("5550142"), "555-0142");
  assert.equal(displayPhone("5555555555"), "(555) 555-5555");
  assert.equal(displayPhone("1-555-555-5555"), "(555) 555-5555");
  assert.equal(displayPhone("+44 20 7946 0958"), "+44 20 7946 0958");
  assert.equal(displayPhone("555-0142 ext 4"), "555-0142 ext 4");
  assert.equal(displayPhone("12345"), "12345");
  assert.equal(displayPhone(null), "");
});

test("a 7-digit number typed into the progressive box is repaired before it is saved", () => {
  const m = src("src/lib/customers/addCustomerModel.ts");
  assert.match(m, /import \{ displayPhone \} from "\.\.\/formatPhone"/);
  assert.match(m, /const typedRows = .*displayPhone\(t\(r\.value\)\)/);
});

test("the SPARK contact profile shows the phone through displayPhone", () => {
  assert.match(src("src/pages/spark/SparkContact360Page.tsx"), /value=\{displayPhone\(profile\.phone\)\}/);
});

test("OLIVER Contacts says <name> added to your customers after the add drawer or the old form saves", () => {
  const p = src("src/pages/oliver/OliverContactsPage.tsx");
  assert.match(p, /setAddedNotice\(`\$\{added\.name\} added to your customers\.`\)/);
  assert.match(p, /setAddedNotice\(`\$\{name\} added to your customers\.`\)/);
  assert.match(p, /data-testid="customer-saved-notice"/);
});

test("SPARK Contacts says Saved <name>. after a save", () => {
  const p = src("src/pages/spark/SparkContactsPage.tsx");
  assert.match(p, /setAddedNotice\(`Saved \$\{added\.name\}\.`\)/);
  assert.match(p, /data-testid="customer-saved-notice"/);
});
