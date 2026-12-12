// test/stella-tags-workflows-coa-import.test.mjs - STELLA follow-ups (Brandon, 23 Oct 2026).
//
//   1. The rail's STELLA group is "Ledger & Reporting" (was "Ledger & Data
//      Management"): rail, menu header, tour, Ask ARGUS words, help index; the
//      old name still finds STELLA.
//   2. Tags "can't sit alone in STELLA's menu": STELLA tags label money records
//      (stella.tag / stella.tag_assignment: transactions, vendors and customers,
//      accounts, documents, mileage, materials), so they are a tab of Ledger >
//      Transactions, and a transaction's own window adds and takes off its
//      tags. The old address opens the tab.
//   3. STELLA's "Workflows" item was the one Workflow Builder filtered by the
//      "stella" tag. One home: the item is gone, ARGUS > Workflows takes
//      ?tag=stella, the STELLA Dashboard links there, the old address redirects.
//   4. Chart of Accounts > Import (QuickBooks / Xero / CSV / Excel), preview,
//      Recent imports with Undo (oliver-api routes/stellaCoaImport.js).
//
// MUTATIONS (run by hand 23 Oct 2026; each turned the named test RED, restored, GREEN):
//   - stellaNavMap: the stella_db_tags row removed          -> "the old Tags and Workflows addresses ..." RED
//   - stellaNavMap: the stella_flows row removed            -> "the old Tags and Workflows addresses ..." RED
//   - StellaTransactionsPage: "tags" dropped from TXN_TABS  -> "Transactions has a Tags tab ..." RED
//   - chatWorkflows: workflowsProductFrom accepts any value -> "?tag= is only a product's own tag" RED
//   - IconRail: the old label put back                      -> "the rail says Ledger & Reporting ..." RED
//   - CoaImport: the batch id dropped from the import form  -> "the import sends one batch id per file ..." RED
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MOVED_STELLA_KEYS, movedStellaTarget } from "../src/pages/stella/stellaNavMap.ts";
import { workflowsProductFrom, WORKFLOW_PRODUCT_FILTERS } from "../src/lib/chatWorkflows.ts";
import { STELLA_WORKFLOWS_LINK, workflowsLinkFor } from "../src/pages/stella/stellaDashboard.ts";
import { SERVICE_CATALOG } from "../src/config/serviceCatalog.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const strip = (s) => s.replace(/^\s*(\/\/|\*|\/\*).*$/gm, "");
const index = JSON.parse(read("src/help/helpIndex.json"));
const entries = Array.isArray(index) ? index : index.entries;

test("the rail says Ledger & Reporting; the menu header and the tour agree; Ask ARGUS's plan words too", () => {
  const rail = strip(read("src/components/IconRail.tsx"));
  assert.match(rail, /\{ key: "stella", label: "Ledger & Reporting", tagline: "STELLA"/);
  assert.doesNotMatch(rail, /Ledger & Data Management/);
  assert.match(strip(read("src/components/SubNav.tsx")), /productName: "STELLA",\n\s*tagline: "Ledger & Reporting",/);
  // No em dash on screen (STELLA Free, 12 Nov 2026): the tour names the group like the other journeys.
  assert.match(read("src/journeys/stellaJourney.ts"), /productLabel: "Ledger & Reporting"/);
  // review/1117 moved the plan words from askArgusData.ts to lib/planStatus.ts (the one product-name table).
  assert.match(read("src/lib/planStatus.ts"), /stella: "Ledger & Reporting \(STELLA\)"/);
  for (const f of ["src/lib/askArgusData.ts", "src/pages/settings/TenantSettings.tsx", "src/journeys/stellaJourney.ts", "src/journeys/content/stellaPages.ts"]) {
    assert.doesNotMatch(strip(read(f)), /Data Management|data management/, f);
  }
});

test("the help index puts every STELLA page under Ledger & Reporting, and the old name still finds STELLA", () => {
  const stella = entries.filter((e) => e.product === "stella" && e.inMenu && e.kind === "page");
  // 16 Nov 2026: the five Custom Reporting pages left STELLA for FORGE (IDA Visual Analytics & Custom Reports).
  assert.ok(stella.length > 15);
  for (const e of stella) assert.equal(e.area, "Ledger & Reporting", e.id);
  const dash = entries.find((e) => e.id === "stella_dashboard");
  assert.ok(dash.synonyms.includes("Ledger & Data Management"), "the old rail name");
  assert.equal(JSON.stringify(index).split("Ledger & Data Management").length - 1, 1, "only as that synonym");
});

test("the old Tags and Workflows addresses land on their new homes, keeping their query", () => {
  assert.equal(MOVED_STELLA_KEYS.stella_db_tags, "stella_ledger_transactions?tab=tags");
  assert.equal(MOVED_STELLA_KEYS.stella_flows, "argus_workflows?tag=stella");
  assert.equal(movedStellaTarget("stella_db_tags"), "/app/services/stella_ledger_transactions?tab=tags");
  assert.equal(movedStellaTarget("stella_db_tags", "?tour=1"), "/app/services/stella_ledger_transactions?tab=tags&tour=1");
  assert.equal(movedStellaTarget("stella_flows"), "/app/services/argus_workflows?tag=stella");
  assert.equal(movedStellaTarget("stella_flows", "?flow=abc"), "/app/services/argus_workflows?tag=stella&flow=abc", "an Open <workflow> link still opens it");
  const router = strip(read("src/pages/ServiceRouter.tsx"));
  assert.doesNotMatch(router, /case 'stella_db_tags'|case 'stella_flows'|StellaTagsPage/);
  assert.ok(router.indexOf("movedStellaTarget(serviceKey, search)") < router.indexOf("if (!service) {"), "redirected before Service not found");
});

test("no STELLA menu row for Tags or Workflows; nothing on its own", () => {
  const nav = strip(read("src/components/SubNav.tsx"));
  const stellaNav = nav.slice(nav.indexOf("const STELLA_NAV"), nav.indexOf("const SETTINGS_NAV"));
  assert.doesNotMatch(stellaNav, /key: "stella_db_tags"|key: "stella_flows"|sectionId: "stella_db"|sectionId: "stella_workflow"/);
  assert.doesNotMatch(stellaNav, /label: "Tags"|label: "Workflows"/);
  assert.equal(existsSync(path.join(ROOT, "src/pages/stella/dbmanager/TagsPage.tsx")), false, "the page of its own is gone");
});

test("Transactions has a Tags tab (walled on the Tags catalog key), ?tab=tags opens it", () => {
  const page = strip(read("src/pages/stella/StellaTransactionsPage.tsx"));
  assert.match(page, /\{ key: "tags", label: "Tags" \}/);
  assert.match(page, /const TXN_TABS = \[[^\]]*"tags"\]/);
  assert.match(page, /new URLSearchParams\(location\.search\)\.get\("tab"\)/);
  assert.match(page, /tab === "tags" \? \(\s*<PlanWall serviceKey="stella_db_tags"><StellaTagsTab \/><\/PlanWall>/);
  const row = SERVICE_CATALOG.find((s) => s.key === "stella_db_tags");
  assert.equal(row.route, "/app/services/stella_ledger_transactions?tab=tags", "the catalog row names the lock card and opens the tab");
  const tab = strip(read("src/pages/stella/TagsTab.tsx"));
  assert.doesNotMatch(tab, /<StellaShell/, "a tab, not a page");
  assert.match(tab, /a\.target_kind \|\| /, "See where names each record's kind");
  assert.match(tab, /a\.target_label \|\| /, "and the record itself, in words");
});

test("a transaction's window adds and takes off its tags through the tag routes", () => {
  const modal = strip(read("src/pages/stella/TransactionDetailModal.tsx"));
  assert.match(modal, /<TransactionTags transactionId=\{txn\.transaction_id\} \/>/);
  const tab = strip(read("src/pages/stella/TagsTab.tsx"));
  assert.match(tab, /`\$\{TAG_ROUTES\.assignments\}\?target_type=transaction&target_id=\$\{encodeURIComponent\(transactionId\)\}`/);
  assert.match(tab, /api\.post\(TAG_ROUTES\.assignments, \{ tag_id: tagId, target_type: "transaction", target_id: transactionId \}\)/);
  assert.match(tab, /api\.del\(`\$\{TAG_ROUTES\.assignments\}\/\$\{a\.tag_assignment_id\}`\)/);
});

test("?tag= is only a product's own tag; ARGUS > Workflows shows that product's flows and makes new ones with it", () => {
  assert.equal(workflowsProductFrom("stella"), "stella");
  assert.equal(workflowsProductFrom("STELLA"), null);
  assert.equal(workflowsProductFrom("constructor"), null);
  assert.equal(workflowsProductFrom("anything"), null);
  assert.equal(workflowsProductFrom(null), null);
  assert.deepEqual(Object.keys(WORKFLOW_PRODUCT_FILTERS).sort(), ["arion", "oliver", "spark", "stella"]);
  const page = strip(read("src/pages/argus/ArgusWorkflowsPage.tsx"));
  assert.match(page, /const productFilter = workflowsProductFrom\(params\.get\("tag"\)\);/);
  assert.match(page, /<FlowsList key=\{productFilter\}[^>]*tag=\{productFilter\} newTags=\{\[productFilter\]\}/);
  assert.match(page, /Show every workflow/);
});

test("the STELLA Dashboard links to STELLA's workflows; an accountant without ARGUS Workflows doesn't see it", () => {
  assert.equal(STELLA_WORKFLOWS_LINK.route, "/app/services/argus_workflows?tag=stella");
  assert.equal(workflowsLinkFor(null), true, "an owner");
  assert.equal(workflowsLinkFor(["stella_dashboard"]), false);
  assert.equal(workflowsLinkFor(["stella_dashboard", "argus_workflows"]), true);
  const view = strip(read("src/pages/stella/StellaDashboardView.tsx"));
  assert.match(view, /\{workflowsLinkFor\(allowedServiceKeys \?\? null\) && \(\s*<Link to=\{STELLA_WORKFLOWS_LINK\.route\}/);
  // Ask ARGUS answers "accounting workflows" with that address.
  const ctl = entries.find((e) => e.kind === "control" && e.name === "STELLA's workflows");
  assert.ok(ctl, "a help entry for STELLA's workflows");
  assert.equal(ctl.route, "/app/services/argus_workflows?tag=stella");
  assert.equal(entries.find((e) => e.id === "stella_db_tags").parent, "stella_ledger_transactions");
});

test("Chart of Accounts: Import opens the import, Recent imports has Undo; the import sends one batch id per file", () => {
  const page = strip(read("src/pages/stella/StellaCoaPage.tsx"));
  assert.match(page, /data-tour="stella-coa-import" onClick=\{\(\) => setImporting\(true\)\}/);
  assert.match(page, /<RecentCoaImports reloadKey=\{importsKey\} onChanged=\{reload\} flash=\{flashMsg\} \/>/);
  const imp = strip(read("src/pages/stella/CoaImport.tsx"));
  assert.match(imp, /preview: "\/ledger\/coa\/import\/preview"/);
  assert.match(imp, /commit: "\/ledger\/coa\/import"/);
  assert.match(imp, /undo: \(batchId: string\) => `\/ledger\/coa\/imports\/\$\{batchId\}\/undo`/);
  assert.match(imp, /fd\.append\("batch_id", batchId\);/);
  assert.match(imp, /setBatchId\(newBatchId\(\)\);/, "a new file is a new batch");
  assert.match(imp, /fd\.append\("type_overrides", JSON\.stringify\(o\)\);/, "the owner's type picks go to the preview");
  assert.match(imp, /accept="\.csv,\.xlsx/);
  const ctl = entries.find((e) => e.kind === "control" && e.name === "Import a chart of accounts");
  assert.ok(ctl && ctl.asks.includes("import accounts from quickbooks"), "Ask ARGUS knows the import");
});
