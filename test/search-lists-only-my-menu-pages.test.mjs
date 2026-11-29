// test/search-lists-only-my-menu-pages.test.mjs - D-SEARCH-LISTS-PAGE-NOT-IN-MY-MENU (page-by-page pre-walk,
// third pass): typing "Report Builder" in the top bar Search listed "Document Library (Consulting)"; for an
// owner whose menu has no such page, clicking it landed on Home with no message.
// Fix (smaller change of the two): Search drops pages the menu would not show, with the menu's own Consulting
// rule (lib/searchPageAllowed.ts, the same set AppShell filters with).
// MUTATION-TESTED: the founder-only check removed from searchPageAllowed -> test 1 red; restored -> green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { searchPageAllowed, CONSULTING_FOUNDER_ONLY } from "../src/lib/searchPageAllowed.ts";

const owner = { isFounder: false, agencyWorkspace: false };
test("an owner is not offered the founder-only Consulting pages", () => {
  for (const k of ["consulting_documents", "consulting_workspace", "consulting_projects", "consulting_tickets"]) {
    assert.equal(searchPageAllowed(k, "CONSULTING", owner), false, k);
  }
  assert.equal(searchPageAllowed("consulting_overview", "CONSULTING", owner), false);
});
test("the founder keeps every page; other products' pages are never held back", () => {
  assert.equal(searchPageAllowed("consulting_documents", "CONSULTING", { isFounder: true, agencyWorkspace: false }), true);
  assert.equal(searchPageAllowed("stella_ledger_documents", "STELLA", owner), true);
});
test("an agency's own people get exactly the menu's agency rows", () => {
  const agency = { isFounder: false, agencyWorkspace: true };
  assert.equal(searchPageAllowed("consulting_workspace", "CONSULTING", agency), true);
  assert.equal(searchPageAllowed("consulting_documents", "CONSULTING", agency), false);
  assert.equal(searchPageAllowed("consulting_overview", "CONSULTING", agency), false);
});
test("the menu and the search read one set, and the search applies it", () => {
  const shell = readFileSync(new URL("../src/components/AppShell.tsx", import.meta.url), "utf8");
  assert.match(shell, /import \{ CONSULTING_FOUNDER_ONLY \} from "..\/lib\/searchPageAllowed"/);
  assert.doesNotMatch(shell, /const CONSULTING_FOUNDER_ONLY = new Set/);
  const search = readFileSync(new URL("../src/components/GlobalSearch.tsx", import.meta.url), "utf8");
  assert.match(search, /searchPageAllowed\(s\.key, s\.section, who\)/);
  assert.ok(CONSULTING_FOUNDER_ONLY.has("consulting_documents"));
});
