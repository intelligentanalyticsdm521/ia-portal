// test/stella-db-manager-retired.test.mjs — STELLA's Database Manager is retired.
//
// Brandon, 22 Oct 2026: "customers must never add or change platform data except
// through the products' own screens." So:
//   - View Registry is folded into the Report Builder as its data picker ("Data
//     you can report on": the published views and their fields, read-only);
//   - Manual Entry, the generic Uploads & Import History, Custom Fields, Data
//     Engineer Warnings and the SQL Editor are DELETED (page, route, nav, tour,
//     help);
//   - Document Library (STELLA Pro and up) and Compliance Reminders (gate
//     unchanged) are STELLA Accounting tabs;
//   - any report exports to Excel or CSV from the Report Builder (the Exports page
//     stays): that is how a customer gets raw data, never a raw-SQL path;
//   - Tags stayed where they were (since 23 Oct 2026 a Transactions tab);
//   - every old address lands on the new home (stella/stellaNavMap), keeping its
//     own query, so saved links, tours and Ask ARGUS answers don't break.
//
// MUTATIONS (run by hand 22 Oct 2026; each turned the named test RED, restored,
// GREEN again):
//   - stellaNavMap: the stella_report_sql row removed        -> "every retired address lands ..."
//   - ServiceRouter: the movedStellaTarget redirect removed     -> "the router redirects ... before the catalog lookup"
//   - AccountingPage: PlanWall dropped from the documents tab   -> "Accounting carries Document Library ..."
//   - ReportBuilderPage: the "csv" export format removed        -> "the Report Builder exports to Excel and CSV ..."
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MOVED_STELLA_KEYS, movedStellaTarget } from "../src/pages/stella/stellaNavMap.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
// Whole-line comments only: a block-comment regex would eat a "/*" inside a
// string (route globs), and these files say the retired names in comments.
const strip = (s) => s.replace(/^\s*(\/\/|\*|\/\*).*$/gm, "");

const RETIRED = [
  "stella_db_registry", "stella_db_entry", "stella_db_upload", "stella_db_import_history",
  "stella_db_custom_fields", "stella_db_documents", "stella_db_compliance", "stella_db_warnings", "stella_report_sql",
];
const DELETED_FILES = [
  "src/pages/stella/dbmanager/ViewRegistryPage.tsx", "src/pages/stella/dbmanager/ManualEntryPage.tsx",
  "src/pages/stella/dbmanager/ImportsPage.tsx", "src/pages/stella/dbmanager/CustomFieldsPage.tsx",
  "src/pages/stella/dbmanager/WarningsPage.tsx", "src/pages/stella/reporting/SqlEditorPage.tsx",
  "src/pages/stella/dbmanager/DocumentsPage.tsx", "src/pages/stella/dbmanager/CompliancePage.tsx",
];

test("the deleted pages are gone, and no menu row, catalog row, tour or router case names a retired key", () => {
  for (const f of DELETED_FILES) assert.equal(existsSync(path.join(ROOT, f)), false, `${f} is deleted`);
  const nav = strip(read("src/components/SubNav.tsx"));
  const catalog = strip(read("src/config/serviceCatalog.ts"));
  const router = strip(read("src/pages/ServiceRouter.tsx"));
  const tours = strip(read("src/journeys/content/stellaPages.ts"));
  for (const k of RETIRED) {
    assert.doesNotMatch(nav, new RegExp(`key: "${k}"`), `the menu still has ${k}`);
    assert.doesNotMatch(catalog, new RegExp(`key: '${k}'`), `the page catalog still has ${k}`);
    assert.doesNotMatch(router, new RegExp(`case '${k}'`), `the router still renders ${k}`);
    assert.doesNotMatch(tours, new RegExp(`^\\s*${k}: \\{`, "m"), `the tour still teaches ${k}`);
  }
  // The STELLA menu (SPARK has a Custom Fields page of its own, on LUMEN; it stays).
  const stellaNav = nav.slice(nav.indexOf('key: "stella_dashboard"'), nav.indexOf("const SETTINGS_NAV"));
  assert.ok(stellaNav.length > 1000, "found the STELLA menu");
  for (const label of ["Database Manager", "View Registry", "Manual Entry", "Uploads & Import History", "Custom Fields", "Data Engineer Warnings", "SQL Editor"]) {
    assert.doesNotMatch(stellaNav, new RegExp(`label: "${label.replace(/[&]/g, "\\$&")}"`), `the STELLA menu still shows ${label}`);
  }
  // Tags stayed on 22 Oct; since 23 Oct 2026 they are a Transactions tab
  // (test/stella-tags-workflows-coa-import.test.mjs).
  assert.doesNotMatch(nav, /key: "stella_db_tags"/);
  assert.doesNotMatch(router, /case 'stella_db_tags'/);
});

test("every retired address lands on its new home, keeping its own query", () => {
  assert.deepEqual(Object.keys(MOVED_STELLA_KEYS).filter((k) => RETIRED.includes(k)).sort(), [...RETIRED].sort(), "every retired key has a home");
  assert.equal(movedStellaTarget("stella_db_registry"), "/app/services/stella_report_builder");
  assert.equal(movedStellaTarget("stella_report_sql"), "/app/services/stella_report_builder");
  assert.equal(movedStellaTarget("stella_db_documents"), "/app/services/stella_ledger_accounting?tab=documents");
  assert.equal(movedStellaTarget("stella_db_compliance"), "/app/services/stella_ledger_accounting?tab=compliance");
  assert.equal(movedStellaTarget("stella_ledger_documents"), "/app/services/stella_ledger_accounting?tab=documents");
  for (const k of ["stella_db_entry", "stella_db_upload", "stella_db_import_history", "stella_db_custom_fields", "stella_db_warnings"]) {
    assert.equal(movedStellaTarget(k), "/app/services/stella_ledger_accounting", k);
  }
  assert.equal(movedStellaTarget("stella_db_documents", "?tour=1"), "/app/services/stella_ledger_accounting?tab=documents&tour=1", "the old address's own query is kept");
  assert.equal(movedStellaTarget("stella_db_documents", "?tab=x"), "/app/services/stella_ledger_accounting?tab=documents", "the new home's tab wins");
  assert.equal(movedStellaTarget("stella_db_tags"), "/app/services/stella_ledger_transactions?tab=tags", "Tags moved to Transactions on 23 Oct 2026");
  assert.equal(movedStellaTarget("stella_report_builder"), null);
  assert.equal(movedStellaTarget(null), null);
});

test("the router redirects a retired address before the catalog lookup (their catalog rows are gone)", () => {
  const router = strip(read("src/pages/ServiceRouter.tsx"));
  const redirect = router.indexOf("movedStellaTarget(serviceKey, search)");
  const notFound = router.indexOf("if (!service) {");
  assert.ok(redirect > 0, "ServiceRouter calls movedStellaTarget");
  assert.ok(redirect < notFound, "and does so before \"Service not found\"");
  assert.match(router.slice(redirect, redirect + 200), /if \(stellaMovedTo\) return <Navigate to=\{stellaMovedTo\} replace \/>/);
});

test("Accounting carries Document Library (walled at STELLA Pro) and Compliance Reminders, on /ledger", () => {
  const page = strip(read("src/pages/stella/accounting/AccountingPage.tsx"));
  assert.match(page, /\{ key: "documents", label: "Document Library" \}/);
  assert.match(page, /\{ key: "compliance", label: "Compliance Reminders" \}/);
  assert.match(page, /tab === "documents" && <PlanWall serviceKey="stella_ledger_documents"><DocumentLibrary \/><\/PlanWall>/);
  assert.match(page, /tab === "compliance" && <PlanWall serviceKey="stella_ledger_compliance"><ComplianceReminders \/><\/PlanWall>/);
  assert.match(page, /const ACCOUNTING_TABS = \[[^\]]*"documents", "compliance"\]/, "?tab=documents and ?tab=compliance open the tab");
  const docs = strip(read("src/pages/stella/accounting/DocumentLibrary.tsx"));
  const comp = strip(read("src/pages/stella/accounting/ComplianceReminders.tsx"));
  for (const [name, src, base] of [["Document Library", docs, "/ledger/documents"], ["Compliance Reminders", comp, "/ledger/compliance"]]) {
    assert.ok(src.includes(base), `${name} calls ${base}`);
    assert.doesNotMatch(src, /\/db-manager\//, `${name} no longer calls the Database Manager`);
    assert.doesNotMatch(src, /<StellaShell/, `${name} is a tab, not a page`);
  }
  // The catalog rows name the lock card; the address opens the tab.
  const catalog = read("src/config/serviceCatalog.ts");
  assert.match(catalog, /key: 'stella_ledger_documents', displayName: 'Document Library', section: 'STELLA', route: '\/app\/services\/stella_ledger_accounting\?tab=documents'/);
  assert.match(catalog, /key: 'stella_ledger_compliance', displayName: 'Compliance Reminders', section: 'STELLA', route: '\/app\/services\/stella_ledger_accounting\?tab=compliance'/);
  // The seed's tiers (the walk-row check in nav-keys-in-catalog pins the fixture).
  const fixture = JSON.parse(read("test/fixtures/feature-keys.json"));
  for (const k of ["stella_ledger_documents", "stella_ledger_compliance", "stella_db_tags"]) assert.ok(fixture.keys.includes(k), `${k} is a catalog key`);
  for (const k of RETIRED) assert.ok(!fixture.keys.includes(k), `${k} is retired from the catalog`);
});

test("the Report Builder's data picker lists the published views and their fields, read-only", () => {
  const rb = strip(read("src/pages/stella/reporting/ReportBuilderPage.tsx"));
  assert.match(rb, /Data you can report on/);
  assert.match(rb, /catalog\?\.views\.map\(\(v\) =>/, "every published view");
  assert.match(rb, /v\.columns\.map\(\(c\) =>/, "and its fields");
  assert.match(rb, /fieldKind\(c\)/, "each field's kind in a word");
  assert.match(rb, /Use this/);
  // Read-only: the picker only chooses the report's From; nothing in the page
  // writes anything but a saved report (POST /reporting/saved).
  const writes = [...rb.matchAll(/api\.(post|patch|put|del)\w*\(\s*"([^"]+)"/g)].map((m) => m[2]);
  assert.deepEqual(writes.filter((p) => p !== "/reporting/saved" && p !== "/reporting/preview"), [], `the builder writes only a saved report: ${writes}`);
  assert.doesNotMatch(rb, /db-manager|\/sql\b|sql_sandbox/);
});

test("the Report Builder exports to Excel and CSV through POST /reporting/exports, with the report's config", () => {
  const rb = strip(read("src/pages/stella/reporting/ReportBuilderPage.tsx"));
  assert.match(rb, /\{ key: "xlsx", label: "Excel"/);
  assert.match(rb, /\{ key: "csv", label: "CSV"/);
  assert.match(rb, /stellaExportDownload\(instance, account, \{ config, title, format \}/);
  assert.match(rb, /`Export to \$\{f\.label\}`/);
  const dl = strip(read("src/pages/stella/reporting/exportDownload.ts"));
  assert.match(dl, /`\$\{STELLA_API_BASE\}\/reporting\/exports`/);
  assert.match(dl, /method: "POST"/);
  // The Exports page stays: FORGE > IDA Visual Analytics & Custom Reports > Exports since 16 Nov 2026.
  assert.match(strip(read("src/pages/forge/ForgeCustomReportsRoute.tsx")), /StellaExportsPage: named\(\(\) => import\("\.\.\/stella\/reporting\/ExportsPage"\), "StellaExportsPage"\)/);
});

test("no Portal file calls a raw-SQL route or a deleted Database Manager route", () => {
  const files = readdirSync(path.join(ROOT, "src"), { recursive: true }).map(String).filter((f) => /\.(ts|tsx)$/.test(f));
  const offenders = [];
  for (const f of files) {
    const src = strip(read(path.join("src", f)));
    if (/\/reporting\/sql\b/.test(src)) offenders.push(`${f}: /reporting/sql`);
    for (const m of src.matchAll(/\/db-manager\/([a-z-]+)/g)) {
      if (m[1] !== "tags" && m[1] !== "tag-assignments") offenders.push(`${f}: /db-manager/${m[1]}`);
    }
  }
  assert.deepEqual(offenders, [], offenders.join("\n"));
});

test("the help index and Ask ARGUS answer the new homes, never the retired pages", () => {
  const index = JSON.parse(read("src/help/helpIndex.json"));
  const pages = index.pages || index.entries || index;
  const list = Array.isArray(pages) ? pages : Object.values(pages);
  const ids = new Set(list.map((p) => p.id));
  for (const k of RETIRED) assert.ok(!ids.has(k), `the help index still answers ${k}`);
  const docs = list.find((p) => p.id === "stella_ledger_documents");
  assert.ok(docs, "Document Library is in the help index");
  assert.equal(docs.route, "/app/services/stella_ledger_accounting?tab=documents");
  assert.deepEqual(docs.path.slice(-2), ["Accounting", "Document Library"]);
  const builder = list.find((p) => p.id === "stella_report_builder");
  assert.ok(builder.asks.includes("get my raw data"), "\"get my raw data\" answers with the Report Builder");
  const text = JSON.stringify(index);
  for (const w of ["SQL Editor", "View Registry", "Data Engineer Warnings"]) assert.ok(!text.includes(w), `the help index still says ${w}`);
});
