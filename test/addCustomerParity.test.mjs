// GATE D (knowledge-base\WORK_PROCESS.md section 9) for the shared Add contact drawer.
//
// The drawer (components/customers/AddCustomerDrawer.tsx) REPLACES five create forms:
//   A  SPARK > Contacts > + New contact            the old add drawer in pages/spark/SparkContactsPage.tsx
//   D  SPARK > Contacts > Companies > + New company the old four-box form in pages/spark/SparkAccountsPage.tsx
//   G  OLIVER > Customers > + New customer          NewContactModal in pages/oliver/OliverContactsPage.tsx
//   H  OLIVER > Jobs > + New job > New customer     InlineCreateCustomer in components/oliver/customer/NewEntityLauncher.tsx
//   P  Proposal start box > + New customer          NewCustomerInline in components/proposalFlow/ProposalStart.tsx (Slice 1)
// and takes the fields of a sixth that no screen opens any more:
//   I  the job form's New customer tab             pages/oliver/JobCreateForm.tsx (imported by nothing since
//                                                  2026-05-25; OliverJobBoardPage says "The old inline JobCreateForm is gone")
//
// The rows are the scope's Gate D list (SCOPE_ADD_CONTACT_SHARED_2026-11-17.md section 5), each
// pinned to the OLD code it came from (so the list can never be shorter than what the old form
// did: test 1 fails if an old control is not where the row says) and to its NEW home (test 2
// fails while any "port" row has none). Nothing is marked "drop" (no drop has Brandon's yes).
//
// WHAT THIS BLOCKS
//   · switching a door: test 3 fails unless every door opens the drawer with its own key
//   · retiring an old form: test 4 fails if an old form is deleted while OLD_ADD_FORMS_KEPT is
//     true, and fails if the flag goes false without Brandon's Pass quoted with its date in
//     lib/customers/addCustomerModel.ts (OLD_ADD_FORMS_RETIRE_PASS). "Retire" is never marked
//     Pass for him (WORK_PROCESS 9.4): he walks old and new side by side first, through each
//     drawer's "Compare with the old form" link.
//
// The printed list (node --test ... --test-reporter=spec shows it as diagnostics) is the one
// Brandon reads: generated from this table, which tests 1 and 2 hold to the code.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");

const F = {
  sparkContacts: "src/pages/spark/SparkContactsPage.tsx",
  sparkCompanies: "src/pages/spark/SparkAccountsPage.tsx",
  oliverCustomers: "src/pages/oliver/OliverContactsPage.tsx",
  newJob: "src/components/oliver/customer/NewEntityLauncher.tsx",
  proposalStart: "src/components/proposalFlow/ProposalStart.tsx",
  jobForm: "src/pages/oliver/JobCreateForm.tsx",
  picker: "src/components/customers/CustomerLocationPicker.tsx",
  invoice: "src/pages/oliver/InvoiceCreateForm.tsx",
  cards: "src/components/customers/CustomerCards.tsx",
  roles: "src/components/customers/RolesCard.tsx",
  drawer: "src/components/customers/AddCustomerDrawer.tsx",
  person: "src/components/customers/PersonFields.tsx",
  points: "src/components/customers/ContactPointRows.tsx",
  locs: "src/components/customers/LocationRows.tsx",
  spark: "src/components/customers/SparkExtras.tsx",
  oliver: "src/components/customers/OliverExtras.tsx",
  dup: "src/components/customers/DuplicateCheck.tsx",
  dupModel: "src/lib/customers/duplicateModel.ts",
  model: "src/lib/customers/addCustomerModel.ts",
};

/** [row, doors, control, decision, old evidence [[file, regex]...], new home [[file, regex]...]] */
const ROWS = [
  [1, "A, G, H, I, P", "First name, Last name", "port",
    [[F.sparkContacts, /data-tour="contact-first-name"/], [F.oliverCustomers, /label="First name \*"/], [F.newJob, /First name<\/label>/], [F.jobForm, /label="First name \*"/]],
    [[F.person, /First name\s*\n?\s*<input[^>]*name="first_name"/], [F.person, /Last name\s*\n?\s*<input[^>]*name="last_name"/], [F.model, /Type a first name, a last name or an email\./]]],
  [2, "A, G, H, I, P", "Email", "port (the Main email row)",
    [[F.sparkContacts, /data-tour="contact-email"/], [F.oliverCustomers, /label="Email"/], [F.newJob, /Email<\/label>/]],
    [[F.person, /kind="email"/], [F.points, /<span[^>]*>Main<\/span>/], [F.model, /Enter a complete email address/]]],
  [3, "A, G, H, I, P", "Phone, formatted as typed", "port (the Main phone row)",
    [[F.sparkContacts, /<PhoneInput className="spark-field-input"/], [F.oliverCustomers, /<PhoneFormField label="Phone"/], [F.newJob, /<PhoneInput value=\{phone\}/]],
    [[F.person, /kind="phone"/], [F.points, /<PhoneInput /]]],
  [4, "A", "Company: search existing, Add as new company, help line", "port (works at a business I already have; Add as new company = choose Business)",
    [[F.sparkContacts, /<CompanyTypeahead value=\{company\}/]],
    [[F.drawer, /Business \(optional\)/], [F.drawer, /<CompanyTypeahead /], [F.drawer, /allowCreate/], [F.drawer, /This is a business/]]],
  [5, "G, H, I", "Company name as plain text", "port, changed form (the Business card)",
    [[F.oliverCustomers, /label="Company name"/], [F.newJob, /Company \(optional\)/], [F.jobForm, /Company \(optional\)/]],
    [[F.drawer, /Business name \*/], [F.drawer, /title: "Business", line: "A company or property\. One or several locations\."/]]],
  [6, "A", "Role at this company (auto, Primary, Working, Billing, Site) and its help", "port",
    [[F.sparkContacts, /Role at this company/], [F.sparkContacts, /Primary if they have none, else Working/]],
    [[F.drawer, /Role there/], [F.drawer, /Primary if they have none, else Working/], [F.drawer, /ROLE_HELP\[s\.worksRole\]/], [F.model, /value: "site", label: "Site contact"/]]],
  [7, "A", "Picking Billing turns Marketing off", "port",
    [[F.sparkContacts, /marketingAfterRoleChange\(next, m\)/]],
    [[F.drawer, /marketingAfterRoleChange\(next, s\.marketing\)/]]],
  [8, "A", "Title", "port (person at a business, main contact, location contact)",
    [[F.sparkContacts, /spark-field-label">Title</]],
    [[F.drawer, /Title\s*\n?\s*<input className=\{addInputCls\} placeholder="Office manager"/], [F.person, /showTitle && \(/], [F.locs, /placeholder="Site manager"/]]],
  [9, "A", "Marketing emails switch", "port (SPARK box)",
    [[F.sparkContacts, /data-testid="new-contact-marketing"/]],
    [[F.spark, /data-testid="new-contact-marketing"/], [F.spark, /Invoices and receipts still go\./]]],
  [10, "A", "Plan-limit box, what was typed is kept", "port",
    [[F.sparkContacts, /<PlanLimitBox limit=\{addLimit\}[^>]*testid="new-contact-limit"/]],
    [[F.drawer, /<PlanLimitBox limit=\{limit\} testid="new-contact-limit"/], [F.drawer, /if \(lim\) \{ setLimit\(lim\); return; \}/]]],
  [11, "A, G", "Error shown inside the form, never replacing the list", "port",
    [[F.sparkContacts, /data-testid="new-contact-error"/]],
    [[F.drawer, /data-testid=\{oliver \? "new-customer-error" : "new-contact-error"\}/]]],
  [12, "A", "Company guessed from the email domain", "port, shown (File under ... ?)",
    [[F.sparkContacts, /CompanyTypeahead/]],
    [[F.dupModel, /case "domain_company":/], [F.dupModel, /Yes, file under \$\{name\}/]]],
  [13, "A", "Silent join when email OR phone matches", "CHANGED with his yes (Question 3, 17 Nov): the drawer asks; phone only defaults to Keep both people",
    [[F.sparkContacts, /post\(.*\/api\/v1\/contacts/]],
    [[F.dupModel, /if \(m\.case === "same_phone"\) return "keep_both"/], [F.dupModel, /label: "Keep both people"/], [F.dupModel, /label: "It is the same person"/]]],
  [14, "G, H", "Email of a SPARK-only contact: made a customer, message shown", "port",
    [[F.oliverCustomers, /create\(\{/]],
    [[F.dupModel, /case "spark_contact":/], [F.dupModel, /Make \$\{first\(m\.name\)\} a customer/], [F.model, /was already a SPARK contact and is now a customer too\./]]],
  [15, "G", "Email of a customer: refused with a sentence", "port, better (Use this record / Open it)",
    [[F.oliverCustomers, /A customer with this email already exists\./]],
    [[F.dupModel, /case "already_customer":/], [F.dupModel, /label: "Use this record"/], [F.dupModel, /label: "Open it"/]]],
  [16, "D", "Name, Domain, Industry, Website", "port (Business name + More about this business)",
    [[F.sparkCompanies, /const \[form, setForm\] = useState\(\{ name: "", domain: "", industry: "", website: "" \}\)/]],
    [[F.drawer, /Business name \*/], [F.drawer, /More about this business \(optional\)/], [F.drawer, />Website</], [F.drawer, />Industry</], [F.drawer, />Email domain</]]],
  [17, "I", "Address on create (Street, City, State, ZIP)", "port (Address / Service address, the location card)",
    [[F.jobForm, /placeholder="Street address \*"/]],
    [[F.drawer, /oliver \? "Service address" : "Address"/], [F.locs, /box\("street", "Street"\)\}\{box\("city", "City"\)\}\{box\("state", "State"\)\}\{box\("zip", "ZIP"\)\}/]]],
  [18, "F", "Add location: Name, Street, City, State, ZIP; first is the default", "stays (inline on the record) AND port (location card); gains Contact at this location",
    [[F.cards, /data-testid="new-location-name"/], [F.cards, /is_default: locations\.length === 0/]],
    [[F.locs, /Location name/], [F.locs, /Contact at this location/], [F.cards, /data-testid="new-location-contact"/], [F.cards, /Same as the main contact/]]],
  [19, "E", "Add person: search, inline new contact, Role, Location for Site", "stays",
    [[F.roles, /role/i]],
    [[F.roles, /role/i]]],
  [20, "A, G", "Tour hooks on the boxes", "port (the same hooks on the same boxes)",
    [[F.sparkContacts, /data-tour="save-contact"/], [F.oliverCustomers, /data-tour="save-customer"/], [F.oliverCustomers, /dataTour="customer-first-name"/]],
    [[F.drawer, /first: "customer-first-name", last: "customer-last-name", email: "customer-email", save: "save-customer"/],
     [F.drawer, /first: "contact-first-name", last: "contact-last-name", email: "contact-email", save: "save-contact"/],
     [F.drawer, /data-tour=\{tour\.save\}/], [F.drawer, /inputTestId="contact-company"/],
     [F.person, /data-tour=\{tour\.first\}/], [F.person, /data-tour=\{tour\.last\}/], [F.person, /firstInputTour=\{tour\.email\}/],
     [F.points, /data-tour=\{i === 0 \? firstInputTour : undefined\}/]]],
  [21, "A, G", "Phone quick add links (?new=contact, ?new=customer)", "port",
    [[F.oliverCustomers, /useQuickAddParam\("customer"/]],
    [[F.oliverCustomers, /useQuickAddParam\("customer", \(\) => setShowCreate\(true\)\)/], [F.sparkContacts, /useQuickAddParam\("contact", \(\) => setDrawer\("add"\)\)/]]],
  [22, "G", "Sent to QuickBooks; Add your first customer task closed", "port (OLIVER hears through POST /contacts/announce)",
    [[F.oliverCustomers, /create=\{\(b\) => post\("\/contacts", b\)\}/]],
    [[F.drawer, /oliverApi\.post\("\/contacts\/announce"/]]],
  [23, "A", "New contact's row marked for the walkthrough; usage strip refreshed", "port",
    [[F.sparkContacts, /if \(newId\) setJustCreatedId\(newId\)/]],
    [[F.sparkContacts, /if \(added\.contact_id\) setJustCreatedId\(added\.contact_id\)/], [F.sparkContacts, /refreshSparkUsage\(\);/]]],
  [24, "H", "Create customer and continue, back into the new job", "port",
    [[F.newJob, /setStep\("kind"\)/]],
    [[F.model, /"oliver-new-job":[\s\S]*?save: "Create customer and continue"/], [F.newJob, /door="oliver-new-job"[\s\S]*?setStep\("kind"\)/]]],
  [25, "P", "Proposal start: Individual | Business, Business name, placeholder tick", "port (this IS that drawer)",
    [[F.proposalStart, /function NewCustomerInline/], [F.proposalStart, /is_placeholder: f\.placeholder/]],
    [[F.oliver, /I do not have their real details yet \(placeholder\)/], [F.model, /"proposal-start":[\s\S]*?save: "Create customer and continue"/]]],
];

/** Every door that opens the drawer, with the key the page passes. */
const DOORS = [
  [F.sparkContacts, "spark-contacts"],
  [F.sparkCompanies, "spark-companies"],
  [F.oliverCustomers, "oliver-customers"],
  [F.newJob, "oliver-new-job"],
  [F.proposalStart, "proposal-start"],
  [F.invoice, "oliver-customer-search", /createDoor="oliver-customer-search"/],
];

/** The old forms that are KEPT for the side-by-side walk, and how each is reached. */
const OLD_FORMS = [
  [F.sparkContacts, /\{\/\* The OLD add contact form/, /onOpenOld=\{\(\) => setDrawer\("add-old"\)\}/],
  [F.sparkCompanies, /open=\{oldDrawerOpen\}/, /onOpenOld=\{\(\) => \{ setDrawerOpen\(false\); setOldDrawerOpen\(true\); \}\}/],
  [F.oliverCustomers, /function NewContactModal\(/, /onOpenOld=\{\(\) => \{ setShowCreate\(false\); setShowOldCreate\(true\); \}\}/],
  [F.newJob, /function InlineCreateCustomer\(/, /onOpenOld=\{\(\) => \{ setCreatingCustomer\(false\); setOldCreate\(true\); \}\}/],
  [F.proposalStart, /function NewCustomerInline\(/, /onOpenOld=\{\(\) => \{ setAdding\(false\); setAddingOld\(true\); \}\}/],
];

test("Gate D list (generated from this table, held to the code by the tests below)", (t) => {
  for (const [n, doors, control, decision] of ROWS) t.diagnostic(`${n}. [${doors}] ${control}: ${decision}`);
  assert.equal(ROWS.length, 25);
  assert.ok(ROWS.every((r) => !/^drop/i.test(r[3])), "no row is dropped without Brandon's yes");
});

test("1. every row's old control is in the old code (the list is never shorter than the old forms)", () => {
  const missing = [];
  for (const [n, , control, , oldEv] of ROWS) {
    for (const [file, re] of oldEv) if (existsSync(path.join(ROOT, file)) && !re.test(read(file))) missing.push(`${n} ${control}: ${file} ${re}`);
  }
  assert.deepEqual(missing, []);
});

test("2. every port row has its home in the drawer (blocks the switch)", () => {
  const missing = [];
  for (const [n, , control, , , home] of ROWS) {
    for (const [file, re] of home) if (!re.test(read(file))) missing.push(`${n} ${control}: ${file} ${re}`);
  }
  assert.deepEqual(missing, []);
});

test("3. every door opens THE drawer with its own key", () => {
  for (const [file, key, re] of DOORS) {
    const src = read(file);
    assert.match(src, /import \{ AddCustomerDrawer \} from|<CustomerLocationPicker/, `${file} uses the drawer`);
    assert.match(src, re || new RegExp(`<AddCustomerDrawer[\\s\\S]*?door="${key}"`), `${file} opens door ${key}`);
  }
  // The customer search hands its + New customer to the drawer when the host has no form of its own.
  assert.match(read(F.picker), /<AddCustomerDrawer[\s\S]*?door=\{createDoor\}/);
});

test("4. the old forms stay until Brandon's Pass after walking both (blocks the retire)", async () => {
  const model = read(F.model);
  const kept = /export const OLD_ADD_FORMS_KEPT = true;/.test(model);
  const pass = /export const OLD_ADD_FORMS_RETIRE_PASS = "([^"]*Pass[^"]*\d{1,2} \w+ 20\d\d[^"]*)"/.exec(model);
  if (kept) {
    for (const [file, form, link] of OLD_FORMS) {
      const src = read(file);
      assert.match(src, form, `${file}: the old form is still there while OLD_ADD_FORMS_KEPT`);
      assert.match(src, link, `${file}: the drawer's Compare with the old form opens it`);
    }
    assert.match(read(F.drawer), /OLD_ADD_FORMS_KEPT && onOpenOld && \(/);
    assert.match(read(F.drawer), /Compare with the old form/);
  } else {
    assert.ok(pass, "OLD_ADD_FORMS_KEPT is false: OLD_ADD_FORMS_RETIRE_PASS must quote Brandon's Pass with its date");
  }
});

test("the drawer starts as the mockup draws it: two business rows (Office phone, Billing email)", async () => {
  const { initialAddState, ADD_DOORS } = await import("../src/lib/customers/addCustomerModel.ts");
  const s = initialAddState(ADD_DOORS["oliver-customers"]);
  assert.deepEqual(s.businessPoints.map((r) => r.label), ["Office phone", "Billing email"]);
  assert.equal(s.type, "individual"); // 8 Dec 2026 Q8: Contacts > + New customer opens on Individual (was business)
  assert.equal(initialAddState(ADD_DOORS["spark-contacts"]).type, "individual");
  assert.equal(initialAddState(ADD_DOORS["spark-companies"]).type, "business");
});

test("the one-location card prints the billing address when Same as the billing address is ticked", () => {
  assert.match(read(F.locs), /sameAsBilling\s*\n?\s*\? <AddressRow [^>]*readOnly value=\{billing \?\? loc\}/);
  assert.match(read(F.locs), /billing=\{state\.billing\}/);
});
