// HESTIA People tags (13 Nov 2026, mockup KXUz6MXU4p1KQvZAcYr41C Pass).
// The rules behind the Roles column, the chips and "Also on record as".
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { ROLE_CHIPS, personTags, tagClass, alsoOnRecord } from "../src/pages/forge/forgePeopleTags.ts";

test("tags come from the API's role columns; archived reads past", () => {
  assert.deepEqual(personTags({ role_donor: "yes", role_volunteer: null, role_client: "past" }).map((t) => t.label),
    ["Donor", "Client (past)"]);
  assert.deepEqual(personTags({}), []);
  assert.deepEqual(personTags(null), []);
  assert.match(tagClass({ key: "client", label: "Client (past)", past: true }), /slate/);
});

test("the chips are the mockup's five, in its order", () => {
  assert.deepEqual(ROLE_CHIPS.map((c) => c.label), ["Everyone", "Donors", "Volunteers", "Clients", "More than one role"]);
  assert.deepEqual(ROLE_CHIPS.map((c) => c.value), ["", "donor", "volunteer", "client", "multi"]);
});

test("Also on record as: client and volunteer open on top, donor goes to the Donations tab", () => {
  const lines = alsoOnRecord({ role_donor: "yes", role_volunteer: "yes", role_client: "yes", client_id: 7, volunteer_id: 9,
    volunteer_hours_year: 3, gift_count: 2, gift_total: 340, pledge_count: 1 });
  assert.deepEqual(lines.map((l) => l.action), ["Open client", "Open volunteer", "Donations tab"]);
  assert.deepEqual(lines[0].open, { entity: "clients", id: "7" });
  assert.deepEqual(lines[1].open, { entity: "volunteers", id: "9" });
  assert.equal(lines[1].detail, "Hours: 3 this year");
  assert.equal(lines[2].detail, "Gifts: 2, $340 lifetime · Pledges: 1");
  assert.equal(lines[2].open, null);
  assert.deepEqual(alsoOnRecord({ role_donor: null }), []);
});

test("People is wired: Roles column, chips, header tags and the box (source)", () => {
  const cfg = fs.readFileSync(new URL("../src/pages/forge/forgeConfig.ts", import.meta.url), "utf8");
  assert.match(cfg, /roleChips: true/);
  assert.match(cfg, /f\('role_donor', 'Roles', 'derived'/);
  const page = fs.readFileSync(new URL("../src/pages/forge/ForgeEntityPage.tsx", import.meta.url), "utf8");
  assert.match(page, /data-tour="forge-role-chips"/);
  assert.match(page, /next\.set\('role', c\.value\)/);
  const modal = fs.readFileSync(new URL("../src/pages/forge/ForgeRecordModal.tsx", import.meta.url), "utf8");
  assert.match(modal, /data-tour="forge-record-also"/);
  assert.match(modal, /setPeek\(line\.open\)/);
});
