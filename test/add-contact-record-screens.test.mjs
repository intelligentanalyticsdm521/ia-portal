// What the shared Add contact drawer saves, shown where the mockup says you see it afterwards
// (MOCKUP_ADD_CONTACT_SHARED_2026-11-17 section 3 and 5; scope section 3.4):
//   · "Extra emails and phones ... the record's contact box": the Emails and phones card on
//     OLIVER's customer record, SPARK's company record and SPARK's contact record
//   · "Tagged Placeholder in both lists": SPARK > Contacts and OLIVER > Customers (people and companies)
//   · "A customer's Locations card > Add location: Stays inline; gains Contact at this location"
// The Portal runner has no DOM, so these hold the wiring in the source; the behaviour is in
// contact-points-card.test.mjs (pure) and LUMEN's location-contact.test.mjs (the writer).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");

test("the Emails and phones card is on all three record screens, read from LUMEN", () => {
  assert.match(read("src/components/oliver/customer/CustomerModal.tsx"), /<ContactPointsCard customerKind=\{subject\.kind\} customerId=\{subject\.id\}/);
  assert.match(read("src/pages/spark/SparkAccountsPage.tsx"), /<ContactPointsCard customerKind="company" customerId=\{String\(selected\.id\)\}/);
  assert.match(read("src/components/spark/SparkContactModal.tsx"), /<ContactPointsCard customerKind="person" customerId=\{String\(contactId\)\}/);
  const card = read("src/components/customers/ContactPointsCard.tsx");
  assert.match(card, /\/api\/v1\/customers\/\$\{customerKind\}\/\$\{customerId\}\/contact-points/);
  assert.match(card, /await put<[^>]*>\(base, putBody\(edit, customerKind\)\)/);
});

test("Placeholder is tagged in both lists", () => {
  const spark = read("src/pages/spark/SparkContactsPage.tsx");
  assert.match(spark, /<PlaceholderPill on=\{c\.is_placeholder\} \/>/);
  const oliver = read("src/pages/oliver/OliverContactsPage.tsx");
  assert.match(oliver, /<PlaceholderPill on=\{c\.is_placeholder\} \/>/, "OLIVER company rows");
  assert.match(oliver, /placeholderByOliverId\.has\(\(c\.contact_id \|\| ""\)\.toUpperCase\(\)\) && <span[^>]*><PlaceholderPill on \/><\/span>/, "OLIVER people rows");
  assert.match(oliver, /m\.customer_kind === "person" && m\.oliver_contact_id && m\.is_placeholder/);
  assert.match(read("src/components/customers/PlaceholderPill.tsx"), /if \(!on\) return null;[\s\S]*Placeholder/);
});

test("OLIVER > Customers refreshes quietly while the drawer or a record is open (found clicking, 19 Nov 2026)", () => {
  const oliver = read("src/pages/oliver/OliverContactsPage.tsx");
  // The page wrapper swaps its children for a spinner while loading: a loud reload unmounted the
  // open drawer (the Saved. box never showed) and closed the record after Add location.
  assert.match(oliver, /const reload = useCallback\(async \(opts\?: \{ quiet\?: boolean \}\) => \{\s*(\/\/[^\n]*\n\s*)*if \(!opts\?\.quiet\) setLoading\(true\);/);
  assert.match(oliver, /door="oliver-customers"[\s\S]*?onCreated=\{\(\) => \{ void reload\(\{ quiet: true \}\); \}\}/);
  assert.doesNotMatch(oliver, /onChanged=\{reload\}/, "every record on this page refreshes quietly");
  // The same on SPARK > Contacts and SPARK > Companies.
  const spark = read("src/pages/spark/SparkContactsPage.tsx");
  assert.match(spark, /const load = useCallback\(async \(opts\?: \{ quiet\?: boolean \}\) => \{\s*if \(!ready\) return;\s*if \(!opts\?\.quiet\) setLoading\(true\);/);
  assert.match(spark, /door="spark-contacts"[\s\S]*?void reload\(\{ quiet: true \}\);/);
  const companies = read("src/pages/spark/SparkAccountsPage.tsx");
  assert.match(companies, /if \(!opts\?\.quiet\) setLoading\(true\);/);
  assert.match(companies, /door="spark-companies"[\s\S]*?onCreated=\{\(\) => \{ void load\(\{ quiet: true \}\); \}\}/);
});

test("Locations card > Add location > Contact at this location: Someone else is sent, an email on file is asked", () => {
  const cards = read("src/components/customers/CustomerCards.tsx");
  assert.match(cards, /Same as the main contact/);
  assert.match(cards, /Someone else/);
  assert.match(cards, /\.\.\.\(own \? \{\s*contact: \{ first_name/);
  assert.match(cards, /contact_person_id: choice\.personId/);
  assert.match(cards, /contact_create_anyway: true/);
  assert.match(cards, /refusal\?\.status === 409/);
  assert.match(cards, /Yes: make them the contact here/);
  assert.match(cards, /No, a different person/);
  // Nothing is sent for "Same as the main contact": the old path, unchanged.
  assert.match(cards, /\.\.\.\(own \? \{[\s\S]*?\} : \{\}\)/);
});
