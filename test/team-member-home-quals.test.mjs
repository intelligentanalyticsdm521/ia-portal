// test/team-member-home-quals.test.mjs - OLIVER > Team > a person: Home address and Qualifications
// (Brandon, 19 Nov 2026: "Yes to home address and yes to qualifications"; oliver-api migration 360),
// and the Coverage pieces that read them (the post's qualifications box, the fill list's Expired).
//
// What is pinned: Save sends the home address only when it changed (null when every part is cleared);
// the line under it says whether the map found it; a qualification is good through its expiry date
// and shows Expired the day after; the add box offers only list names the person does not hold;
// the record's two sections sit in the drawer the way its other sections do and the qualification
// changes go to the per-person routes; the Coverage post box names the business's list; no "tenant"
// and no em dash in the new words.
//
// MUTATION-TESTED 19 Nov 2026 (each break made on purpose, the case named went red, restored):
//   homeBody always sends the address                       "Save sends the home address only when it changed"
//   isExpired uses <= (expired on the date itself)          "good through its expiry date"
//   homeStatusWords says found when not located             "the line under the home address"
//   the drawer's PATCH drops ...homeBody(home, loadedHome)  "the record's sections and routes"
//   namesToOffer offers names the person already holds      "the add box offers only names not held"
//   weekly hours saved with api.post again (the 404)       "the record's sections and routes"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  homeForm, homeBody, homeStatusWords, isExpired, qualificationStatus, namesToOffer, dayWords, TEAM_WORDS,
} from "../src/lib/teamMemberHomeQuals.ts";
import { onYourList, SITE_NOT_ON_MAP } from "../src/lib/staffing.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const H = { line1: "1200 Grand Ave", city: "Des Moines", state: "IA", postal_code: "50309" };

test("Save sends the home address only when it changed; null when every part is cleared", () => {
  assert.deepEqual(homeBody(H, H), {});
  assert.deepEqual(homeBody({ ...H, city: " Des Moines " }, H), {}, "spaces are not a change");
  assert.deepEqual(homeBody(H, null), { home_address: H });
  assert.deepEqual(homeBody({ ...H, postal_code: "50310" }, H), { home_address: { ...H, postal_code: "50310" } });
  assert.deepEqual(homeBody({ line1: "", city: "", state: "", postal_code: "" }, H), { home_address: null });
  assert.deepEqual(homeBody({ line1: "", city: "", state: "", postal_code: "" }, null), {}, "a new person with no home sends nothing");
  assert.deepEqual(homeForm(null), { line1: "", city: "", state: "", postal_code: "" });
  assert.deepEqual(homeForm({ ...H, located: true }), { ...H, located: true });
});

test("the line under the home address says whether the map found it", () => {
  assert.match(homeStatusWords(null, "Aisha"), /^No home address\. Coverage shows "distance not on file" for Aisha\.$/);
  assert.match(homeStatusWords({ ...H, located: true }, "Aisha"), /^Found on the map\. Coverage ranks Aisha by distance/);
  assert.match(homeStatusWords({ ...H, located: false }, "Aisha"), /^Not found on the map\./);
});

test("a qualification is good through its expiry date and Expired the day after", () => {
  assert.equal(isExpired("2026-11-19", "2026-11-19"), false);
  assert.equal(isExpired("2026-11-18", "2026-11-19"), true);
  assert.equal(isExpired(null, "2026-11-19"), false);
  assert.deepEqual(qualificationStatus({ expires_on: null }, "2026-11-19"), { tone: "none", tag: null, line: "Does not expire" });
  assert.deepEqual(qualificationStatus({ expires_on: "2027-03-31" }, "2026-11-19"), { tone: "good", tag: null, line: "Good through Mar 31, 2027" });
  const exp = qualificationStatus({ expires_on: "2026-10-01" }, "2026-11-19");
  assert.equal(exp.tag, "Expired");
  assert.equal(exp.line, "Expired Oct 1, 2026. Counts as missing on Coverage.");
  assert.equal(dayWords("2026-10-01"), "Oct 1, 2026");
});

test("the add box offers only names not held", () => {
  const list = [{ qualification_id: "1", name: "CPR", people: 3 }, { qualification_id: "2", name: "Unarmed license", people: 4 }, { qualification_id: "3", name: "Armed license", people: 0 }];
  assert.deepEqual(namesToOffer(list, [{ qualification_id: "1", name: "cpr", expires_on: null }]), ["Unarmed license", "Armed license"]);
});

test("the record's sections and routes", () => {
  const page = read("src/pages/oliver/OliverWorkersPage.tsx");
  const drawer = page.slice(page.indexOf("function WorkerDrawer("), page.indexOf("function QualificationsPanel("));
  // The same section shape as Specialties and Weekly availability: a border-top section with a teal h3.
  assert.match(drawer, /<section className="mt-6 space-y-3 pt-4 border-t border-gray-200" data-tour="oliver-worker-home">/);
  assert.match(drawer, /\{TEAM_WORDS\.homeTitle\}<\/h3>/);
  assert.ok(drawer.indexOf("TEAM_WORDS.homeTitle") < drawer.indexOf("Specialties"), "Home address comes right after Profile");
  assert.match(drawer, /\.\.\.homeBody\(home, loadedHome\),/, "an edit sends only a changed home");
  assert.match(drawer, /\.\.\.homeBody\(home, null\),/, "a new person's home goes with the first save");
  assert.match(drawer, /<QualificationsPanel workerId=\{worker\.id\} api=\{api\} \/>/);
  const panel = page.slice(page.indexOf("function QualificationsPanel("), page.indexOf("function CrewPermissionsPanel("));
  assert.match(panel, /api\.post<WorkerQualification\[\]>\(`\/workers\/\$\{workerId\}\/qualifications`, \{ name: n, expires_on: expires \|\| null \}\)/);
  assert.match(panel, /api\.patch<WorkerQualification\[\]>\(`\/workers\/\$\{workerId\}\/qualifications\/\$\{q\.qualification_id\}`/);
  assert.match(panel, /api\.del<WorkerQualification\[\]>\(`\/workers\/\$\{workerId\}\/qualifications\/\$\{q\.qualification_id\}`\)/);
  assert.match(panel, /setHeld\(next \|\| \[\]\)/, "the list shown is the one the server answered with");
  // D-TEAM-AVAILABILITY-SAVE-404 (found on this click, 19 Nov 2026): the API answers PUT, never POST.
  // Merged into review/1117 19 Nov 2026 with feat/ida-in-client-r1's fix of the same defect: both saves go through
  // lib/workerAvailability.ts saveWorkerAvailability, whose PUT test/worker-availability.test.mjs pins.
  assert.equal((page.match(/saveWorkerAvailability\(api, workerIdForSync, slots\)/g) || []).length, 2, "both saves of weekly hours use the PUT helper");
  assert.doesNotMatch(page, /api\.post\(`\/availability\/workers\//);
  // 8 Dec 2026: a saved worker always says so ("Saved <name>."), and the map's answer follows it.
  assert.match(page, /onSaved=\{\(note, name\) => \{\s+setEditingId\(null\);[\s\S]{0,300}\$\{note\.text\}[\s\S]{0,200}else if \(note\) setInviteNote\(note\);\s+reload\(\);/, "the map's answer is shown after Save");
});

test("Coverage: the post box names the business's list; a site off the map says so", () => {
  assert.equal(onYourList(["CPR", "Unarmed license"]), "On your list: CPR, Unarmed license. A new name joins the list.");
  assert.match(onYourList([]), /joins your list/);
  const cov = read("src/pages/oliver/OliverCoveragePage.tsx");
  assert.match(cov, /get<\{ name: string \}\[\]>\("\/workers\/qualifications"\)/);
  assert.match(cov, /list\.shift\.site_located === false && <div[^>]*>\{SITE_NOT_ON_MAP\}<\/div>/);
  assert.match(SITE_NOT_ON_MAP, /not found on the map/);
});

test("no tenant and no em dash in the new words", () => {
  const words = [read("src/lib/teamMemberHomeQuals.ts"), JSON.stringify(TEAM_WORDS), onYourList(["A"]), SITE_NOT_ON_MAP].join("\n");
  assert.doesNotMatch(words, /tenant/i);
  assert.doesNotMatch(words, /—/);
});
