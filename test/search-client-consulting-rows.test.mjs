// test/search-client-consulting-rows.test.mjs - N-SEARCH-CLIENT-CONSULTING-ROWS (29 Nov 2026): the top bar Search
// offered a Consulting CLIENT the catalog rows "Overview", "Calendar & Events" and "Deliverables", which are not in
// a client's Consulting menu (Home, Requests, Projects, Files, Access) and only sent the client on to Home / Files.
// Fix: lib/searchPageAllowed.ts lists no catalog Consulting row for a client; the founder (IA) and an agency's own
// people keep theirs. MUTATION-TESTED: the client branch returns true again -> test 1 red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { searchPageAllowed } from "../src/lib/searchPageAllowed.ts";

const client = { isFounder: false, agencyWorkspace: false };
const catalog = readFileSync(new URL("../src/config/serviceCatalog.ts", import.meta.url), "utf8");
const consultingKeys = [...catalog.matchAll(/key: '(consulting_[a-z_]+)'[^\n]*section: 'CONSULTING'/g)].map((m) => m[1]);

test("a client is offered none of the Consulting catalog rows (Overview, Calendar & Events, Deliverables included)", () => {
  assert.ok(consultingKeys.includes("consulting_overview") && consultingKeys.includes("consulting_calendar") && consultingKeys.includes("consulting_deliverables"));
  for (const k of consultingKeys) assert.equal(searchPageAllowed(k, "CONSULTING", client), false, k);
});

test("IA's founder keeps every Consulting row; an agency's people keep their four", () => {
  for (const k of consultingKeys) assert.equal(searchPageAllowed(k, "CONSULTING", { isFounder: true, agencyWorkspace: false }), true, k);
  const agency = { isFounder: false, agencyWorkspace: true };
  for (const k of ["consulting_workspace", "consulting_tickets", "consulting_projects", "consulting_onboard_client"]) assert.equal(searchPageAllowed(k, "CONSULTING", agency), true, k);
  assert.equal(searchPageAllowed("consulting_calendar", "CONSULTING", agency), false);
});

test("a client's other pages are never held back, and the Search applies the rule", () => {
  assert.equal(searchPageAllowed("oliver_job_board", "OLIVER", client), true);
  assert.equal(searchPageAllowed("portal_overview", "Shared", client), true);
  const search = readFileSync(new URL("../src/components/GlobalSearch.tsx", import.meta.url), "utf8");
  assert.match(search, /searchPageAllowed\(s\.key, s\.section, who\)/);
});

// 7 Dec 2026 (Brandon: consulting clients must find their own Consulting pages, D-SEARCH-CLIENT-OWN-CONSULTING):
// the 29 Nov fix above left a client with NO Consulting row. The client's own menu rows are now in Search: the SAME
// rows AppShell's client menu draws (Home, Requests, Projects, Files, Access with the redesign on; the old three off).
// MUTATION-TESTED: clientConsultingSearchRows returns [] for a client -> the first test below is red.
import { clientConsultingSearchRows } from "../src/lib/searchPageAllowed.ts";
import { CLIENT_MENU_V1, CLIENT_MENU_V2, clientMenuRows } from "../src/lib/consultingClient.ts";

test("a client's Search lists every page of the client's own Consulting menu, at the menu's own routes and labels", () => {
  for (const menu of [CLIENT_MENU_V2, CLIENT_MENU_V1]) {
    const rows = clientConsultingSearchRows(client, menu);
    assert.deepEqual(rows.map((r) => [r.key, r.label, r.route]), menu.map((m) => [m.key, m.label, m.route]));
    for (const r of rows) assert.ok(r.description.length > 30 && /consulting/i.test(r.description), `${r.label} has words Search can match`);
  }
  assert.deepEqual(clientConsultingSearchRows(client, CLIENT_MENU_V2).map((r) => r.label), ["Home", "Requests", "Projects", "Files", "Access"]);
});

test("a locked page leaves Search as it leaves the menu", () => {
  const locked = clientMenuRows({ unlock: { requests: true, projects: false, files: false }, counts: {} });
  assert.deepEqual(clientConsultingSearchRows(client, locked).map((r) => r.label), ["Home", "Requests", "Access"]);
});

test("IA's founder and an agency's people get no client row (they keep their own), and Search reads the menu AppShell draws", () => {
  assert.deepEqual(clientConsultingSearchRows({ isFounder: true, agencyWorkspace: false }, CLIENT_MENU_V2), []);
  assert.deepEqual(clientConsultingSearchRows({ isFounder: false, agencyWorkspace: true }, CLIENT_MENU_V2), []);
  const search = readFileSync(new URL("../src/components/GlobalSearch.tsx", import.meta.url), "utf8");
  assert.match(search, /CONSULTING_CLIENT_V2 \? clientMenuRows\(clientNav\) : CLIENT_MENU_V1/);
  assert.match(search, /clientConsultingSearchRows\(who, clientMenu\)\.map/);
  assert.match(search, /return \[\.\.\.catalogRows, \.\.\.clientRows\]/);
  const shell = readFileSync(new URL("../src/components/AppShell.tsx", import.meta.url), "utf8");
  assert.match(shell, /CONSULTING_CLIENT_V2\s*\? clientMenuRows\(clientNav\)/, "the same menu AppShell draws");
});

test("Search opens empty: the last search is not left in the box (D-SEARCH-KEEPS-LAST-QUERY, 7 Dec 2026)", () => {
  const search = readFileSync(new URL("../src/components/GlobalSearch.tsx", import.meta.url), "utf8");
  assert.match(search, /useEffect\(\(\) => \{ if \(open\) setQuery\(""\); \}, \[open\]\);/);
});
