// test/contacts-import-route.test.mjs — D-CONTACTS-IMPORT-SERVICE-NOT-FOUND (walk 17 Nov 2026).
//
// Invoicing & Administration > Customers > Contacts > Import links to
// /app/services/oliver_customer_import. ServiceRouter only renders a page whose key is in
// SERVICE_CATALOG; the import page had no row, so the button (and Move from QuickBooks'
// Invoicing-only way in, ?move=quickbooks) landed on "Service not found".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SERVICE_CATALOG, resolveServiceStatus } from "../src/config/serviceCatalog.ts";
import { MOVE_ROUTES } from "../src/pages/stella/accounting/moveQboWords.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

test("Contacts > Import's page has a catalog row, so the router renders it", () => {
  const contacts = read("src/pages/oliver/OliverContactsPage.tsx");
  assert.match(contacts, /to="\/app\/services\/oliver_customer_import"/, "Contacts' Import links to the page");
  const row = SERVICE_CATALOG.find((s) => s.key === "oliver_customer_import");
  assert.ok(row, "SERVICE_CATALOG has oliver_customer_import (without it: Service not found)");
  assert.equal(row.section, "OLIVER");
  assert.equal(row.route, "/app/services/oliver_customer_import");
  assert.equal(row.displayName, "Import from another system", "the page's own name");
  assert.equal(resolveServiceStatus(row, {}), "enabled");
});

test("the Invoicing-only Move from QuickBooks route is the same page", () => {
  assert.ok(MOVE_ROUTES.oliver.startsWith("/app/services/oliver_customer_import"));
  const router = read("src/pages/ServiceRouter.tsx");
  assert.match(router, /case 'oliver_customer_import': oliverPage = <OliverCustomerImportPage \/>/);
});

// D-IMPORT-HISTORY-SHOWS-BANK-STATEMENTS (walk 17 Nov 2026): Past imports on this page lists only
// customer, job and invoice imports; a STELLA bank statement import ("bank_statement") is not one.
test("Past imports keeps only this page's own imports", async () => {
  const { isOwnImport } = await import("../src/components/shared/csvPresets.ts");
  assert.equal(typeof isOwnImport, "function");
  assert.deepEqual(["contacts", "jobs", "invoices", "bank_statement", "payroll"].filter(isOwnImport), ["contacts", "jobs", "invoices"]);
  const page = read("src/pages/oliver/OliverCustomerImportPage.tsx");
  assert.match(page, /rows\.filter\(\(r\) => isOwnImport\(r\.entity\)\)/, "the history is filtered before it is shown");
});
