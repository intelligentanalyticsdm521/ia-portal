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
// the 29 Nov fix above left a client with NO Consulting row. The client's own menu rows are now in Search.
// MUTATION-TESTED: clientConsultingSearchRows returns [] for a client -> the first test below is red.
import { clientConsultingSearchRows, CLIENT_CONSULTING_SEARCH_ROWS } from "../src/lib/searchPageAllowed.ts";

test("a client's Search lists every page of the client's own Consulting menu, at the menu's own routes and labels", () => {
  const rows = clientConsultingSearchRows(client);
  assert.ok(rows.length >= 3);
  const shell = readFileSync(new URL("../src/components/AppShell.tsx", import.meta.url), "utf8");
  const menu = shell.slice(shell.indexOf("const clientConsultingSubNav"), shell.indexOf("const subNavConfig"));
  const menuRows = [...menu.matchAll(/key: "(client_consulting_[a-z_]+)", label: "([^"]+)", route: "([^"]+)"/g)].map((m) => ({ key: m[1], label: m[2], route: m[3] }));
  assert.ok(menuRows.length >= 3, "the client menu is read from AppShell");
  for (const m of menuRows) {
    const r = rows.find((x) => x.key === m.key);
    assert.ok(r, `${m.label} is in Search`);
    assert.equal(r.label, m.label);
    assert.equal(r.route, m.route);
    assert.ok(r.description.length > 20);
  }
  assert.equal(rows.length, menuRows.length, "and nothing the menu does not have");
});

test("IA's founder and an agency's people get no client row (they keep their own), and Search adds the client rows", () => {
  assert.deepEqual([...clientConsultingSearchRows({ isFounder: true, agencyWorkspace: false })], []);
  assert.deepEqual([...clientConsultingSearchRows({ isFounder: false, agencyWorkspace: true })], []);
  assert.ok(CLIENT_CONSULTING_SEARCH_ROWS.every((r) => r.route.startsWith("/app/consulting/")));
  const search = readFileSync(new URL("../src/components/GlobalSearch.tsx", import.meta.url), "utf8");
  assert.match(search, /clientConsultingSearchRows\(who\)\.map/);
  assert.match(search, /return \[\.\.\.catalogRows, \.\.\.clientRows\]/);
});
