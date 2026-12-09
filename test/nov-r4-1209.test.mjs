// Codex rel-nov r3 -> nov r4 (9 Dec 2026). Each test goes red when its fix is taken out.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { groupFileSteps, qboFileSteps, MOVE_LINE, MOVE_ROUTES } from "../src/pages/stella/accounting/moveQboWords.ts";

const rd = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("n4-1. the start window is the only dialog; the studio behind it takes no clicks", () => {
  const s = rd("src/design/ui/DesignBuilder.tsx");
  assert.match(s, /<Shell backdrop onClose=\{props\.onClose\}/, "the start screen draws the shell as a backdrop");
  assert.match(s, /backdrop \? \{ "aria-hidden": true, "data-studio-backdrop": "1" \} : \{ role: "dialog"/, "a backdrop is not a second dialog");
  assert.match(s, /\.\.\.\(backdrop \? \{ pointerEvents: "none" \} : null\)/, "and it does not intercept clicks");
  const pick = rd("src/design/ui/StudioTemplatePicker.tsx");
  assert.match(pick, /onClose=\{p\.onClose\}/, "the window's own Close (X, Escape) leaves");
});

test("n4-2. the several-places instruction names real controls", () => {
  const studio = rd("src/builder/proposal/ProposalStudio.tsx");
  assert.doesNotMatch(studio, /Quick actions/, "Home quick actions opens the proposal list, not the batch flow");
  assert.match(studio, /Add a location with \+ Add another location above\./);
  assert.match(studio, /Invoicing &amp; Administration &gt; Billing &gt; Quotes &amp; Proposals\): pick the customer and the template/);
  const how = rd("src/help/howto/quotes-proposals.ts");
  assert.doesNotMatch(how, /under Quick actions press \+ New proposal/);
  assert.match(how, /press \+ Add another location under the locations/);
  const cat = rd("src/config/serviceCatalog.ts");
  assert.match(cat, /key: 'oliver_quotes', displayName: 'Quotes & Proposals'/, "the route the text names exists");
  assert.match(rd("src/pages/oliver/OliverQuotesProposalsPage.tsx"), /<ProposalFlow onClose=/, "and it opens the customer, template, locations flow");
});

test("n4-3. Move from QuickBooks: labelled for files, linked from the Dashboard, files grouped, upload first", () => {
  assert.equal(MOVE_LINE.button, "Move from QuickBooks (upload files)");
  const dash = rd("src/pages/stella/StellaDashboardView.tsx");
  assert.match(dash, /<Link to=\{MOVE_ROUTES\.stella\} data-move-qbo-direct/);
  assert.equal(MOVE_ROUTES.stella, "/app/services/stella_ledger_accounting?tab=move");
  const g = groupFileSteps(qboFileSteps("2026-12-01", "full"));
  assert.deepEqual(g.map((x) => x.title), ["Needed", "Only if you use it"]);
  assert.deepEqual(g[0].steps.length, 7);
  assert.deepEqual(g[1].steps.map((f) => f.kind), ["ten99", "invoice_list"]);
  assert.equal(groupFileSteps(qboFileSteps("2026-12-01", "oliver")).length, 1, "three needed files, no optional group");
  const s = rd("src/pages/stella/accounting/MoveFromQuickBooks.tsx");
  assert.ok(s.indexOf("data-upload-top") < s.indexOf("groupFileSteps(steps).map"), "the upload box is above the list");
});
