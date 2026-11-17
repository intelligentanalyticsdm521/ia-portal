// HESTIA roles in the Portal (Phase 3, scope D1 and D2), 2026-10-10.
//
// forge-api ENFORCES who can do what; the Portal only mirrors it. What is
// pinned here is the mirroring that would mislead a person if it were wrong:
//
//   the refusal's own words   when the API says "Your role (Board member) can
//                             look at records but not change them…", the screen
//                             shows THAT, not "You do not have access to this
//                             client." — and the sentence survives the trip
//                             through request()
//   today's behaviour first   while the role is unknown, buttons stay as they
//                             are today: every member without a role is an
//                             administrator, and the API is the gate anyway
//   a name, never an id       "Assigned to" never shows a 36-character id
//   "My clients"              is a filter on the list and the export alike
//
// The React screens (Roles, the list, the record) are covered by tsc and by a
// click-through in the browser pane, not here.
//
// MUTATION-TESTED (each broken on purpose; the assertion that caught it):
//   describeForgeError ignores userMessage      -> "a refusal is shown in the API's own words"
//   request() stops reading `message`            -> "the sentence survives the trip through request()"
//   writeAllowed(null) -> false                  -> "while the role is unknown, nothing changes"
//   memberCell returns the raw id                -> "Assigned to shows a name, never an id"
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  caseloadNotice, configureAllowed, configureNotice, describeForgeError, importAllowed, manageAccessAllowed, memberCell,
  releaseAccessFeatures, ROLE_HELP, ROLE_ORDER, viewOnlyNotice, withMine, writeAllowed,
} from "../src/pages/forge/forgeAccess.ts";
import {
  ForgeApiError, getMyAccess, saveAccessSettings, setUserRole,
} from "../src/lib/forgeApi.ts";

const access = (role, extra = {}) => {
  const can = {
    admin: { write: true, import: true, manage_access: true },
    staff: { write: true, import: true, manage_access: false },
    board: { write: false, import: false, manage_access: false, record_board_decision: true },
    read_only: { write: false, import: false, manage_access: false },
  }[role];
  const labels = { admin: "Administrator", staff: "Staff", board: "Board member", read_only: "Read only" };
  return {
    role, roleLabel: labels[role], roleSource: "assigned", roleSourceLabel: null,
    can: { self: true, read: true, manage_organisation: role === "admin", configure: role === "admin",
      record_board_decision: false, see_sensitive: false, ...can },
    restrictedToAssigned: false, userId: "U1", ...extra,
  };
};

/** Nothing a person reads may be a code. */
const CODE_WORDS = /not_permitted|read_only|manage_access|tenant|\b403\b|undefined|null/;

test("a refusal is shown in the API's own words", () => {
  const said = "Your role (Board member) can look at records but not change them. If this needs changing, ask a staff member or an administrator.";
  assert.equal(describeForgeError(new ForgeApiError(403, "not_permitted", { userMessage: said }), "this client"), said);
  // No sentence from the API: the generic words, as before.
  assert.equal(describeForgeError(new ForgeApiError(403, "not_permitted"), "this client"), "You do not have access to this client.");
  assert.equal(describeForgeError(new ForgeApiError(404, "not_found"), "this client"), "this client was not found.");
  assert.equal(describeForgeError(new Error("boom"), "this client"), "Unable to load this client.");
});

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });
const P = { baseUrl: "http://api.test", bearerToken: "t", tenantId: "T" };

test("the sentence survives the trip through request()", async () => {
  const said = "Only an administrator can change who can do what. Ask an administrator in your organization.";
  globalThis.fetch = async () => ({ ok: false, status: 403, statusText: "Forbidden",
    json: async () => ({ error: "not_permitted", capability: "manage_access", message: said }) });
  await assert.rejects(setUserRole(P, "U2", "staff"), (err) => {
    assert.ok(err instanceof ForgeApiError);
    assert.equal(err.status, 403);
    assert.equal(err.userMessage, said);
    assert.equal(describeForgeError(err, "this role"), said);
    return true;
  });
  // An error body with no sentence leaves userMessage empty, never "undefined".
  globalThis.fetch = async () => ({ ok: false, status: 500, statusText: "Server Error", json: async () => ({ error: "internal_error" }) });
  await assert.rejects(getMyAccess(P), (err) => err.userMessage === null);
});

test("the role calls go where the API expects them", async () => {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, method: init.method, body: init.body ? JSON.parse(init.body) : undefined });
    return { ok: true, json: async () => ({ data: {} }) };
  };
  await getMyAccess(P);
  await setUserRole(P, "AB-12", "board");
  await saveAccessSettings(P, { restrict_staff_to_assigned: true });
  assert.deepEqual(calls, [
    { url: "http://api.test/forge/me/access", method: "GET", body: undefined },
    { url: "http://api.test/forge/access/users/AB-12", method: "PUT", body: { role: "board" } },
    { url: "http://api.test/forge/access/settings", method: "PUT", body: { restrict_staff_to_assigned: true } },
  ]);
});

test("while the role is unknown, nothing changes", () => {
  assert.equal(writeAllowed(null), true);
  assert.equal(importAllowed(null), true);
  assert.equal(viewOnlyNotice(null), null);
  assert.equal(manageAccessAllowed(null), false, "but the Roles screen does not open on a guess");
});

test("board and read-only are not offered writes, and are told why in words", () => {
  for (const role of ["board", "read_only"]) {
    const a = access(role);
    assert.equal(writeAllowed(a), false);
    assert.equal(importAllowed(a), false);
    const n = viewOnlyNotice(a);
    assert.match(n, new RegExp(a.roleLabel));
    assert.match(n, /\bask\b/);
    assert.doesNotMatch(n, CODE_WORDS);
  }
  for (const role of ["admin", "staff"]) {
    assert.equal(writeAllowed(access(role)), true);
    assert.equal(viewOnlyNotice(access(role)), null);
  }
  assert.equal(manageAccessAllowed(access("admin")), true);
  assert.equal(manageAccessAllowed(access("staff")), false);
});

test("the caseload notice appears only on client records, only when the limit is on", () => {
  const limited = access("staff", { restrictedToAssigned: true });
  assert.match(caseloadNotice(limited, true), /assigned to you/);
  assert.equal(caseloadNotice(limited, false), null, "providers are nobody's caseload");
  assert.equal(caseloadNotice(access("staff"), true), null);
});

test("My clients is the same filter on the list and the export", () => {
  const base = { q: "Ann", page: 2 };
  assert.deepEqual(withMine(base, true), { q: "Ann", page: 2, mine: 1 });
  assert.deepEqual(withMine(base, false), base);
  assert.equal("mine" in withMine(base, false), false);
});

test("Assigned to shows a name, never an id", () => {
  const id = "3771FFE9-465F-42CF-868F-AB5F713BEBFF";
  assert.equal(memberCell({ a: id, a_name: "Hayden Thorne" }, "a", "a_name"), "Hayden Thorne");
  assert.equal(memberCell({ a: null }, "a", "a_name"), "Unassigned");
  assert.equal(memberCell({ a: "" }, "a", "a_name"), "Unassigned");
  const gone = memberCell({ a: id, a_name: null }, "a", "a_name");
  assert.notEqual(gone, id);
  assert.doesNotMatch(gone, /[0-9A-F]{8}-/i);
  assert.match(gone, /no longer in your organization/);
});

test("Customize changes are offered to administrators only, and everyone else is told why", () => {
  // Fixer, 2026-10-10: forge-api gives `configure` to administrators alone.
  assert.equal(configureAllowed(access("admin")), true);
  for (const role of ["staff", "board", "read_only"]) {
    const a = access(role);
    assert.equal(configureAllowed(a), false, role);
    const n = configureNotice(a);
    assert.match(n, /Only an administrator can change your organization's dropdown lists, fields and record names/);
    assert.match(n, new RegExp(a.roleLabel));
    assert.match(n, /\bask an administrator\b/);
    assert.doesNotMatch(n, CODE_WORDS);
  }
  assert.equal(configureNotice(access("admin")), null);
  assert.equal(configureAllowed(null), false, "not opened for changes on a guess");
  assert.equal(configureNotice(null), null, "and nothing is said until access is known");
  // An answer without the capability at all is not a yes.
  assert.equal(configureAllowed(access("admin", { can: { write: true } })), false);
});

test("the Customize screen puts every changing control behind the administrator check", () => {
  /* Wiring, read from the screen's source: the React screen itself is clicked
     in the browser pane. A fieldset disabled by `readOnly` switches off every
     input and button inside it. */
  const src = fs.readFileSync(new URL("../src/pages/forge/ForgeCustomizePage.tsx", import.meta.url), "utf8");
  assert.match(src, /const readOnly = !configureAllowed\(access\)/);
  for (const tab of ["ListsTab", "FieldsTab", "NamesTab", "FeaturesTab"]) {
    assert.match(src, new RegExp(`<${tab} readOnly=\{readOnly\} />`), `${tab} is told`);
  }
  assert.match(src, /<ListEditor [^>]*readOnly=\{readOnly\}/);
  /* Stream B (2026-10-10) added the fifth: the Features switches (Documents,
     Board review), an administrator's call like the rest. */
  assert.equal((src.match(/<fieldset disabled=\{readOnly\}/g) ?? []).length, 5,
    "the new-list box, the list editor, the fields, the names and the features");
});

test("with the access release off, Clients has no Assigned to and no My clients", () => {
  /* Fixer, 2026-10-10. Against today's production API (no /members, no
     /me/access, no assigned_user_id, no ?mine) these showed every client as
     Unassigned, a My clients box that filtered nothing, a picker that errored
     and an assignee that was silently dropped. MS Moments' Clients screen
     must not change before the release. */
  const mini = {
    clients: { key: "clients", mineFilter: "My clients", clientRecord: true, fields: [
      { key: "full_name", type: "text" }, { key: "assigned_user_id", type: "member" }, { key: "phone", type: "text" }] },
    providers: { key: "providers", fields: [{ key: "name", type: "text" }] },
  };
  const off = releaseAccessFeatures(mini, false);
  assert.equal(off.clients.mineFilter, undefined, "no My clients");
  assert.deepEqual(off.clients.fields.map((x) => x.key), ["full_name", "phone"], "no Assigned to column or form field");
  assert.ok(!Object.values(off).some((c) => c.fields.some((x) => x.type === "member")), "no member picker anywhere");
  assert.deepEqual(off.providers, mini.providers);
  assert.equal(mini.clients.fields.length, 3, "the full configuration itself is untouched");
  const on = releaseAccessFeatures(mini, true);
  assert.equal(on.clients.mineFilter, "My clients");
  assert.deepEqual(on.clients.fields.map((x) => x.key), ["full_name", "assigned_user_id", "phone"]);
});

test("the real configuration and the access calls go through the release switch", () => {
  /* Wiring, read from source: forgeConfig and useForge read import.meta.env
     (through forgeSoftware), which this runner cannot load. */
  const read = (rel) => fs.readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
  const sw = read("src/pages/forge/forgeSoftware.ts");
  assert.match(sw, /export const accessEnabled = PHASE2_ON;/);
  const cfg = read("src/pages/forge/forgeConfig.ts");
  /* Stream V wraps it in its own release switch (forgePeople.releasePeopleFeatures);
     the access switch is still the one applied to ALL_ENTITIES. */
  assert.match(cfg, /export const FORGE_ENTITIES = releasePeopleFeatures\(\s*releaseAccessFeatures\(ALL_ENTITIES, accessEnabled\), peopleRecordsEnabled,?\s*\);/);
  assert.doesNotMatch(cfg, /export const FORGE_ENTITIES: Record/, "nothing else exports the unswitched configuration");
  const hooks = read("src/pages/forge/useForge.ts");
  const body = (name) => hooks.slice(hooks.indexOf(`export function ${name}(`), hooks.indexOf("\n}\n", hooks.indexOf(`export function ${name}(`)));
  /* 17 Nov 2026 (the plan ladder): useForgeAccess is useForgeAccessState's answer; the call and its
     release switch live there, and there is still exactly one /me/access call in the file. */
  assert.match(body("useForgeAccess"), /return useForgeAccessState\(\)\.access;/);
  assert.match(body("useForgeAccessState"), /if \(!accessEnabled\) return;[\s\S]*withParams\(getMyAccess\)/,
    "no /me/access call before the release");
  assert.equal(hooks.split("withParams(getMyAccess)").length - 1, 1, "one place asks /me/access");
  assert.match(body("useOrgMembers"), /if \(!accessEnabled\) return;[\s\S]*withParams\(listOrgMembers\)/,
    "no /members call before the release");
});

test("the role picker offers four roles in plain words, and not volunteer", () => {
  assert.deepEqual(ROLE_ORDER, ["admin", "staff", "board", "read_only"]);
  for (const r of ROLE_ORDER) {
    assert.ok(ROLE_HELP[r] && ROLE_HELP[r].length > 15);
    assert.doesNotMatch(ROLE_HELP[r], CODE_WORDS);
  }
});

test("a staff member who sees only their clients is told the tiles count the whole organization", async () => {
  const { summaryScopeNote } = await import("../src/pages/forge/forgeAccess.ts");
  assert.equal(summaryScopeNote({ restrictedToAssigned: true }, true), "These counts are for the whole organization, not only your clients.");
  assert.equal(summaryScopeNote({ restrictedToAssigned: false }, true), null, "everyone else sees the tiles as they are");
  assert.equal(summaryScopeNote({ restrictedToAssigned: true }, false), null, "no tiles, no line");
  assert.equal(summaryScopeNote(null, true), null);
});

test("a restricted staff member's new client form opens assigned to them", async () => {
  const { newRecordInitial } = await import("../src/pages/forge/forgeAccess.ts");
  const fields = [{ key: "full_name" }, { key: "assigned_user_id" }];
  assert.deepEqual(newRecordInitial({ restrictedToAssigned: true, userId: "3771ffe9-465f-42cf-868f-ab5f713bebff" }, fields),
    { assigned_user_id: "3771FFE9-465F-42CF-868F-AB5F713BEBFF" }, "upper case, as the member list's values are");
  assert.equal(newRecordInitial({ restrictedToAssigned: false, userId: "x" }, fields), undefined);
  assert.equal(newRecordInitial({ restrictedToAssigned: true, userId: "x" }, [{ key: "full_name" }]), undefined, "a record with no Assigned to");
  const page = (await import("node:fs")).readFileSync("src/pages/forge/ForgeEntityPage.tsx", "utf8");
  assert.match(page, /initial=\{editing \? undefined : newRecordInitial\(access, cfg\.fields\)\}/);
});
