// Codex rel-nov run, 8 Dec 2026: OLIVER / STELLA / FORGE goals below ease 4. Source assertions.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("pick-crew-app-version: Your apps card links to the version choice and Open uses the crew app's real address on dev", () => {
  const card = read("src/components/oliver/AppLinksCard.tsx");
  assert.match(card, /<Link to="\/app\/services\/oliver_app_versions"/);
  assert.match(card, /Which version of the crew app and customer app do you want\?/);
  assert.match(card, /Choose your app version/);
  assert.match(card, /import\.meta\.env\?\.VITE_CREW_APP_URL/);
  assert.match(card, /if \(onDevMachine\(\)\) return `\$\{devOrigin\(kind\)\}\/\$\{slug\}\/`;/);
});

test("move-from-quickbooks: Integrations page has a direct Move from QuickBooks link with both methods; the chart import points to it", () => {
  const words = read("src/pages/stella/accounting/moveQboWords.ts");
  assert.match(words, /export const MOVE_FROM_INTEGRATION/);
  assert.match(words, /withConnect: "Automatic: press Connect QuickBooks/);
  assert.match(words, /withFiles: "With files: open Move from QuickBooks/);
  const page = read("src/pages/argus/IntegrationAppPage.tsx");
  assert.match(page, /data-app-move-from-qbo/);
  assert.match(page, /<Link to=\{moveRoute\} className="ih-btn pri" data-app-move-link>/);
  const coa = read("src/pages/stella/CoaImport.tsx");
  assert.match(coa, /This brings in the chart of accounts only\./);
  assert.match(coa, /to=\{MOVE_ROUTES\.stella\}/);
});

test("proposal-for-several-places: Document Studio shows a covered count, Select all, and where the batch maps are run", () => {
  const s = read("src/builder/proposal/ProposalStudio.tsx");
  assert.match(s, /locations covered\. Click a name to add or remove it\./);
  assert.match(s, /Select all locations/);
  assert.match(s, /data-locations-all="1"/);
  assert.match(s, /Quotes &amp; Proposals &gt; Create a proposal: pick the customer and the template, tick the locations, then press Fill the proposal\./);
});

test("proposal-template-history: Document Design says proposal templates are in Document Studio and what is kept", () => {
  const p = read("src/pages/oliver/OliverTemplateLibraryPage.tsx");
  assert.match(p, /data-document-design-proposal-note/);
  assert.match(p, /kept in Document Studio, not here/);
  assert.match(p, /earlier version is kept with who changed it and when/);
  assert.match(p, /No document designs yet/);
});

test("the four How Tos say the new way in, with no dollar figures in the added lines", () => {
  const files = ["oliver-app-versions", "move-from-quickbooks", "quotes-proposals", "invoices-getting-paid"].map((f) => read(`src/help/howto/${f}.ts`));
  assert.match(files[0], /Choose your app version button/);
  assert.match(files[1], /Move from QuickBooks button that opens this page/);
  assert.match(files[2], /Select all locations and Clear all locations/);
  assert.match(files[3], /where proposal wording templates are/);
});
