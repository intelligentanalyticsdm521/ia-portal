// Money loop designs, 28 Nov 2026: the search pickers (items 3 and 4 of Wave 1).
//
//   RR-o2.1          the customer search box New invoice uses is on Create a quote and on a new
//                    subscription (both were a plain list of every customer in no order, with no search)
//   RR-s7.1/RR-s7.2  Record a bill's Supplier is the same kind of search box: your suppliers first,
//                    bank-feed names second under "Seen on your bank feed", and "+ New supplier" opens
//                    the full Add vendor window on top and comes back with the supplier picked
//
// Gate D: nothing leaves either form. The quote opened from a customer's own record keeps its list on that
// customer; every field of Create a quote, a new subscription and Record a bill is still there.
//
// MUTATION CHECKS (each broken on purpose, seen red, restored; 28 Nov 2026):
//   · supplierGroup - a billed bank-feed name stays "bank"       -> "a bank-feed name you have billed is yours" RED
//   · supplierOptions - voided bills counted                      -> "a voided bill is not billing them" RED
//   · searchSuppliers - bank names dropped                        -> "bank-feed names are shown second" RED
//   · QuoteCreateForm - the picker's location is not sent         -> "the quote takes the place picked" RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { supplierOptions, searchSuppliers, supplierGroup, newSupplierLabel, SUPPLIER_WORDS, BANK_FEED_SOURCES } from "../src/pages/stella/supplierPickerWords.ts";

const SRC = path.join(process.cwd(), "src");
const read = (rel) => readFileSync(path.join(SRC, rel), "utf8").replace(/\r\n/g, "\n");

const ROWS = [
  { counterparty_id: "ACE", display_name: "Ace Hardware", type: "vendor", source: "manual" },
  { counterparty_id: "FEED", display_name: "ACE HDWE 0331 CHAMPAIGN", type: "vendor", source: "plaid" },
  { counterparty_id: "SUN", display_name: "Sunbelt Rentals", type: "vendor", source: "manual" },
  { counterparty_id: "SHELL", display_name: "SHELL OIL 57442", type: "vendor", source: "plaid" },
  { counterparty_id: "QB", display_name: "Acme Mulch", type: "vendor", source: "quickbooks" },
];
const BILLS = [
  { counterparty_id: "ACE", bill_date: "2026-10-28", status: "paid" },
  { counterparty_id: "ACE", bill_date: "2026-09-02", status: "open" },
  { counterparty_id: "SUN", bill_date: "2026-11-04", status: "void" },
  { counterparty_id: "SHELL", bill_date: "2026-11-01", status: "open" },
];

describe("RR-s7: the supplier search box on Record a bill", () => {
  test("each supplier's second line: how many bills and the last one", () => {
    const o = Object.fromEntries(supplierOptions(ROWS, BILLS).map((x) => [x.id, x]));
    assert.equal(o.ACE.detail, "2 bills · last 10/28/2026");
    assert.equal(o.FEED.detail, "never billed");
    assert.equal(o.SHELL.detail, "1 bill · last 11/1/2026");
  });

  test("a voided bill is not billing them", () => {
    const sun = supplierOptions(ROWS, BILLS).find((x) => x.id === "SUN");
    assert.equal(sun.bills, 0);
    assert.equal(sun.detail, "never billed");
  });

  test("a bank-feed name you have billed is yours; one you never billed is the bank's", () => {
    assert.equal(supplierGroup(ROWS[1], 0), "bank");
    assert.equal(supplierGroup(ROWS[3], 1), "yours");
    assert.equal(supplierGroup(ROWS[0], 0), "yours", "a supplier you typed in is yours before its first bill");
    assert.equal(supplierGroup(ROWS[4], 0), "yours", "a supplier brought over from QuickBooks is yours");
    assert.ok(BANK_FEED_SOURCES.includes("plaid"));
  });

  test("bank-feed names are shown second, under their own heading, and never mixed in", () => {
    const all = searchSuppliers(supplierOptions(ROWS, BILLS), "");
    assert.deepEqual(all.yours.map((o) => o.id), ["ACE", "SHELL", "QB", "SUN"], "your suppliers: most billed first, then by name");
    assert.deepEqual(all.bank.map((o) => o.id), ["FEED"]);
    const ace = searchSuppliers(supplierOptions(ROWS, BILLS), "ace");
    assert.deepEqual(ace.yours.map((o) => o.id), ["ACE"]);
    assert.deepEqual(ace.bank.map((o) => o.id), ["FEED"]);
    const none = searchSuppliers(supplierOptions(ROWS, BILLS), "zzz");
    assert.equal(none.yours.length + none.bank.length, 0);
    assert.equal(SUPPLIER_WORDS.yours, "Your suppliers");
    assert.equal(SUPPLIER_WORDS.bank, "Seen on your bank feed");
  });

  test("a name that starts with what was typed comes before one that only contains it", () => {
    const rows = [
      { counterparty_id: "A", display_name: "Great Ace Supply", type: "vendor", source: "manual" },
      { counterparty_id: "B", display_name: "Ace Hardware", type: "vendor", source: "manual" },
    ];
    assert.deepEqual(searchSuppliers(supplierOptions(rows, []), "ace").yours.map((o) => o.id), ["B", "A"]);
  });

  test("+ New supplier carries what was typed, as + New customer does", () => {
    assert.equal(newSupplierLabel("Ace"), '+ New supplier "Ace"');
    assert.equal(newSupplierLabel("  "), "+ New supplier");
  });

  test("the box opens the full Add vendor window on top and comes back with the supplier picked", () => {
    const p = read("pages/stella/SupplierPicker.tsx");
    assert.match(p, /import \{ AddCounterpartyModal \} from "\.\/StellaVendorsPage";/, "the standard Add vendor window, not a name-only add");
    assert.match(p, /<AddCounterpartyModal\s+initialName=\{typed\.trim\(\)\}/);
    assert.match(p, /if \(row\?\.counterparty_id\) \{ onCreated\(row\); onChange\(row\.counterparty_id\); \}/);
    assert.match(p, /data-tour="stella-bill-new-supplier"/);
    const v = read("pages/stella/StellaVendorsPage.tsx");
    assert.match(v, /export function AddCounterpartyModal\(\{ onClose, onCreated, initialName = "" \}/);
    assert.match(v, /const \[name, setName\] = useState\(initialName\);/);
    // The Add vendor window keeps every field (Gate D): it is the same component, only exported.
    for (const field of ["Name", "Type", "Email", "Phone", "W-9 on file", "1099 contractor", "TIN", "Street", "City", "State", "ZIP"]) {
      assert.ok(v.includes(`>${field}</span>`), `Add vendor lost: ${field}`);
    }
  });

  test("Gate D: Record a bill keeps every field; only the Supplier control changed", () => {
    const b = read("pages/stella/StellaBillsPage.tsx");
    const form = b.slice(b.indexOf("function BillForm("), b.indexOf("await post(`/ledger/bills/${bill.bill_id}/payments`"));
    for (const piece of ["<SupplierPicker", "Their bill number (optional)", "Bill date", ">Due<", "What it is for", "Record the bill", "counterparty_id: vendorId"]) {
      assert.ok(form.includes(piece), `Record a bill lost: ${piece}`);
    }
    assert.doesNotMatch(form, /Choose a supplier…/, "the mixed drop-down is gone");
    assert.doesNotMatch(form, /add one under Vendors &amp; Customers first/, "nobody is sent away to add a supplier");
    assert.match(b, /onVendorAdded=\{\(v\) => setVendors\(/, "a supplier added here joins the page's list at once");
  });
});

describe("RR-o2.1: the customer search box on Quotes and Subscriptions", () => {
  test("Create a quote uses the search box New invoice uses, with + New customer", () => {
    const q = read("pages/oliver/QuoteCreateForm.tsx");
    assert.match(q, /<CustomerLocationPicker\s+value=\{picked\}\s+createDoor="oliver-customer-search"\s+scope="oliver"/);
    assert.match(q, /setSelectedContactId\(next\.customer\?\.oliverContactId \|\| ""\);/);
    const inv = read("pages/oliver/InvoiceCreateForm.tsx");
    assert.match(inv, /createDoor="oliver-customer-search"/, "the same door New invoice opens for + New customer");
  });

  test("the quote takes the place picked in the box", () => {
    const q = read("pages/oliver/QuoteCreateForm.tsx");
    assert.match(q, /if \(picked\.locationIds\.length\) body\.location_ids = picked\.locationIds;/);
  });

  test("Gate D: a quote opened from a customer's own record keeps its list on that customer, and every field stays", () => {
    const q = read("pages/oliver/QuoteCreateForm.tsx");
    assert.match(q, /initialContactId \? \(/);
    assert.match(q, /<select data-tour="oliver-quote-customer" value=\{selectedContactId\}/);
    for (const piece of ["Quote a customer", "From an existing job", "validUntil", "taxMode", "couponLabel(", "Save as draft", "body.job_id = selectedJobId", 'data-tour="oliver-quote-customer"']) {
      assert.ok(q.includes(piece), `Create a quote lost: ${piece}`);
    }
  });

  test("a new subscription uses the same box, asking only who", () => {
    const r = read("pages/oliver/OliverRecurringPage.tsx");
    assert.match(r, /<CustomerLocationPicker\s+value=\{picked\}\s+createDoor="oliver-customer-search"\s+scope="oliver"\s+customerOnly/);
    assert.match(r, /setContactId\(next\.customer\?\.oliverContactId \|\| ""\);/);
    assert.match(r, /contact_id: contactId,/, "the plan is still written against the same customer id");
    const p = read("components/customers/CustomerLocationPicker.tsx");
    assert.match(p, /const forced = !customerOnly && mustPickLocation\(locations\);/, "a subscription is never asked which location");
    assert.match(p, /customerOnly = false,/, "every other form behaves as before");
  });
});
