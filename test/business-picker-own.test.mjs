// test/business-picker-own.test.mjs — "Your businesses": the top-bar business picker for anyone
// with two or more businesses, each opening at its own address (Brandon 17 Nov 2026, "yes to both,
// picker approved"; mockup knowledge-base walks/MOCKUP_FOUNDER_BUSINESS_PICKER_2026-11-17.html).
//
// The rules (lib/businessAddress.ts is pure) are exercised for real. The wiring inside components
// that import React or MSAL is asserted against source. GATE D: the header's other states (the
// super-user founder picker, the dev business picker, the staff greeting, the client business
// picker) are pinned so this change keeps every one of them.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  OPEN_BUSINESS_PARAM, OPEN_BUSINESS_SIGN_IN_KEY, addressForBusiness, businessHandoffUrl, consumeBusinessHandoff,
  finishHandoff, initialsOf, isProductionPortalHost, kindLabel, openBusiness, ownBusinessRows, ownPickerApplies,
  readHandoff, takeHandoffSignIn,
} from "../src/lib/businessAddress.ts";
import { ACT_AS_SESSION_KEY } from "../src/lib/actAsSession.ts";
import { BRAND_HOSTS, brandKeyForHost } from "../src/config/brand.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8");

const IA = "8c9527b9-8999-4b31-a306-f3d4ccc39fbd".toUpperCase();
const IDA = "4715C5DA-1588-4A7A-8751-A55537951AB4";
const IA_HOST = "portal.intelligentanalyticsdm.com";
const IDA_HOST = "app.getida.ai";

const brandonTenants = [
  { tenantId: IA, tenantName: "Intelligent Analytics", tenantFullName: "Intelligent Analytics & Data Management", tenantKind: "agency", signupBrand: "ia" },
  { tenantId: IDA, tenantName: "IDA", tenantFullName: null, tenantKind: "platform_owner", signupBrand: "ida" },
];

function installStorage() {
  const mk = () => {
    const map = new Map();
    return {
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => void map.set(k, String(v)),
      removeItem: (k) => void map.delete(k),
      key: (i) => [...map.keys()][i] ?? null,
      get length() { return map.size; },
    };
  };
  globalThis.sessionStorage = mk();
  globalThis.localStorage = mk();
}

/* ─────────────────────────── who sees it ─────────────────────────── */

test("hidden with one business: the greeting stays", () => {
  assert.equal(ownPickerApplies({ isSuperUser: false, isStaff: true, inClientBusiness: false, tenants: [brandonTenants[0]], activeTenantId: IA }), false);
});

test("shown with two businesses, for a founder in his own business", () => {
  assert.equal(ownPickerApplies({ isSuperUser: false, isStaff: true, inClientBusiness: false, tenants: brandonTenants, activeTenantId: IA.toLowerCase() }), true);
  assert.equal(ownPickerApplies({ isSuperUser: false, isStaff: true, inClientBusiness: false, tenants: brandonTenants, activeTenantId: IDA }), true);
});

test("founder act-as unchanged: never for a super user, a consultant tab or an emergency session", () => {
  const base = { isStaff: true, tenants: brandonTenants, activeTenantId: IA };
  assert.equal(ownPickerApplies({ ...base, isSuperUser: true, inClientBusiness: false }), false, "the super user keeps the founder picker");
  assert.equal(ownPickerApplies({ ...base, isSuperUser: false, inClientBusiness: true }), false, "a client's business open: greeting");
  // A client business open without the flag (never one of his own) still gets no picker.
  assert.equal(ownPickerApplies({ ...base, isSuperUser: false, inClientBusiness: false, activeTenantId: "11111111-2222-3333-4444-555555555555" }), false);
  assert.equal(ownPickerApplies({ ...base, isSuperUser: false, inClientBusiness: false, activeTenantId: null }), false);
});

test("a business owner (not staff) keeps the client business picker, not this one", () => {
  assert.equal(ownPickerApplies({ isSuperUser: false, isStaff: false, inClientBusiness: false, tenants: brandonTenants, activeTenantId: IA }), false);
});

/* ─────────────────────────── what it lists ─────────────────────────── */

test("lists only the businesses session/verify sent (the person's own), as the mockup draws them", () => {
  const rows = ownBusinessRows(brandonTenants, IA.toLowerCase(), IA_HOST);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows.map((r) => [r.name, r.initials, r.kindLabel, r.address, r.isActive, r.opensElsewhere]), [
    ["Intelligent Analytics", "IA", "Agency", IA_HOST, true, false],
    ["IDA", "IDA", "Platform", IDA_HOST, false, true],
  ]);
  assert.equal(rows[0].color, "#0B2A3A");
  assert.equal(rows[1].color, "#8B3DFF");
  // Nothing is added that the list did not have (no clients, no "All businesses").
  assert.deepEqual(ownBusinessRows([], IA, IA_HOST), []);
});

test("on app.getida.ai the same list, with IDA open now and Intelligent Analytics opening at its address", () => {
  const rows = ownBusinessRows(brandonTenants, IDA, IDA_HOST);
  assert.deepEqual(rows.map((r) => [r.name, r.address, r.isActive, r.opensElsewhere]), [
    ["Intelligent Analytics", IA_HOST, false, true],
    ["IDA", IDA_HOST, true, false],
  ]);
});

test("off the production addresses (this computer, review, test) nothing opens elsewhere and no address is shown", () => {
  for (const host of ["localhost", "ida.localhost", "green-mud-0d1055e10.azurestaticapps.net", "uat-portal.getida.ai"]) {
    const rows = ownBusinessRows(brandonTenants, IA, host);
    assert.ok(rows.every((r) => r.address === null && !r.opensElsewhere), host);
  }
});

test("labels and squares", () => {
  assert.equal(kindLabel("agency"), "Agency");
  assert.equal(kindLabel("platform_owner"), "Platform");
  assert.equal(kindLabel("direct"), "Business");
  assert.equal(kindLabel(null), "Business");
  assert.equal(initialsOf("IDA"), "IDA");
  assert.equal(initialsOf("Intelligent Analytics"), "IA");
  assert.equal(initialsOf("acme"), "AC");
});

/* ─────────────────────────── brand by domain ─────────────────────────── */

test("brand by domain unchanged: the address decides, these hosts as before", () => {
  assert.equal(BRAND_HOSTS[IA_HOST], "ia");
  assert.equal(BRAND_HOSTS[IDA_HOST], "ida");
  assert.equal(BRAND_HOSTS["portal.getida.ai"], "ida");
  assert.equal(brandKeyForHost(IA_HOST, { BRAND_DEFAULT: "ia" }), "ia");
  assert.equal(brandKeyForHost(IDA_HOST, { BRAND_DEFAULT: "ia" }), "ida");
  assert.equal(brandKeyForHost("localhost", { BRAND_DEFAULT: "ia" }), "ia");
});

test("each business's address: IA businesses at portal.intelligentanalyticsdm.com, IDA's at app.getida.ai", () => {
  assert.equal(addressForBusiness("ida", IA_HOST), "https://app.getida.ai");
  assert.equal(addressForBusiness("ia", IDA_HOST), "https://portal.intelligentanalyticsdm.com");
  assert.equal(addressForBusiness("ia", "portal.getida.ai"), "https://portal.intelligentanalyticsdm.com");
  assert.equal(addressForBusiness(null, IDA_HOST), "https://portal.intelligentanalyticsdm.com", "no brand = Intelligent Analytics");
  assert.equal(addressForBusiness("ida", IDA_HOST), null);
  assert.equal(addressForBusiness("ida", "portal.getida.ai"), null);
  assert.equal(addressForBusiness("ia", IA_HOST), null);
  assert.equal(addressForBusiness("ida", "localhost"), null);
  assert.equal(addressForBusiness("ia", "ida.localhost"), null);
  assert.equal(isProductionPortalHost("App.GetIDA.ai:443"), true);
  assert.equal(isProductionPortalHost("ida.localhost"), false);
});

/* ─────────────────────────── switching ─────────────────────────── */

test("switching to a business on the other address opens it there with the pick and nothing personal", () => {
  installStorage();
  const went = [];
  const r = openBusiness({ tenantId: IDA, signupBrand: "ida" }, { host: IA_HOST, assign: (u) => went.push(u) });
  assert.equal(r, "other_address");
  assert.deepEqual(went, [`https://app.getida.ai/app/overview?${OPEN_BUSINESS_PARAM}=${IDA}`]);
  assert.doesNotMatch(went[0], /@|email|login_hint/i);
  assert.equal(sessionStorage.getItem(ACT_AS_SESSION_KEY), null, "the pick is carried by the address, not this tab");
});

test("switching to a business on this address sets the chosen business for this tab (the JWT tid is never the answer)", () => {
  installStorage();
  localStorage.setItem("iadm.portal.activeTenantId", IA);
  const went = [];
  const r = openBusiness({ tenantId: IDA, signupBrand: "ida" }, { host: "localhost", assign: (u) => went.push(u) });
  assert.equal(r, "here");
  assert.deepEqual(went, ["/app/overview"]);
  assert.equal(sessionStorage.getItem(ACT_AS_SESSION_KEY), IDA);
  assert.equal(localStorage.getItem("iadm.portal.activeTenantId"), null, "the long-term pin is cleared so the first requests name the pick");
});

test("arriving on the other address: the pick is set for this tab, the parameter leaves the address, one sign-in", () => {
  installStorage();
  const replaced = [];
  const id = consumeBusinessHandoff(
    { search: `?${OPEN_BUSINESS_PARAM}=${IDA}&tab=1`, pathname: "/app/overview", hash: "" },
    { replaceState: (_d, _u, url) => replaced.push(url) },
  );
  assert.equal(id, IDA);
  assert.equal(sessionStorage.getItem(ACT_AS_SESSION_KEY), IDA);
  assert.deepEqual(replaced, ["/app/overview?tab=1"]);
  assert.equal(sessionStorage.getItem(OPEN_BUSINESS_SIGN_IN_KEY), "pending");
  assert.equal(takeHandoffSignIn(), true, "the first check signs in");
  assert.equal(takeHandoffSignIn(), false, "never twice (a cancelled sign-in shows the Sign in button)");
  finishHandoff();
  assert.equal(sessionStorage.getItem(OPEN_BUSINESS_SIGN_IN_KEY), null);
});

test("a handoff that is not a business id is taken off the address and ignored; no handoff, nothing happens", () => {
  installStorage();
  const replaced = [];
  assert.equal(consumeBusinessHandoff({ search: `?${OPEN_BUSINESS_PARAM}=<script>`, pathname: "/app/overview", hash: "" }, { replaceState: (_d, _u, url) => replaced.push(url) }), null);
  assert.deepEqual(replaced, ["/app/overview"]);
  assert.equal(sessionStorage.getItem(ACT_AS_SESSION_KEY), null);
  assert.equal(sessionStorage.getItem(OPEN_BUSINESS_SIGN_IN_KEY), null);
  assert.equal(consumeBusinessHandoff({ search: "?welcome=1", pathname: "/app/x", hash: "" }, { replaceState: () => assert.fail("no rewrite") }), null);
  assert.equal(takeHandoffSignIn(), false);
  assert.equal(readHandoff(`?${OPEN_BUSINESS_PARAM}=${IDA.toLowerCase()}`), IDA.toLowerCase());
  assert.equal(businessHandoffUrl("https://app.getida.ai/", IDA, "//evil.example"), `https://app.getida.ai/app/overview?${OPEN_BUSINESS_PARAM}=${IDA}`);
});

/* ─────────────────────────── wiring (source) ─────────────────────────── */

test("AppGate honors the pick only for the person's own businesses (unchanged), and signs in once on a handoff", () => {
  const gate = read("src", "app", "AppGate.tsx");
  assert.match(gate, /tenants\.find\(\(t\) => String\(t\.tenantId\)\.toLowerCase\(\) === wanted\)/, "the pick is looked up in tenants[]");
  assert.match(gate, /tenantToSelect = sessionMatch\?\.tenantId \|\| hostDefaultTenant\(tenants, v\.homeTenantId, window\.location\.hostname\) \|\| homeMatch\?\.tenantId \|\| tenants\[0\]\.tenantId;/);
  assert.match(gate, /if \(isAuthenticated \|\| inProgress !== InteractionStatus\.None\) return;\s*if \(!takeHandoffSignIn\(\)\) return;\s*login\(\);/);
  assert.match(gate, /bootstrapDoneRef\.current = true;\s*finishHandoff\(\);/);
  const main = read("src", "main.tsx");
  assert.ok(main.indexOf("consumeBusinessHandoff();") > 0 && main.indexOf("consumeBusinessHandoff();") < main.indexOf("async function bootstrap()"),
    "the handoff is read before sign-in starts");
});

test("GATE D: the header keeps every state it had (super user, dev, staff greeting, client picker) and adds Your businesses", () => {
  const h = read("src", "components", "HeaderBar.tsx");
  // Order: super user -> own businesses -> staff greeting -> client business picker.
  const iSuper = h.indexOf("{isSuperUser ? (");
  const iFounderPicker = h.indexOf("<FounderTenantPicker />");
  const iOwn = h.indexOf(") : showOwnPicker ? (");
  const iStaff = h.indexOf(") : isStaff ? (");
  const iClient = h.indexOf("<BusinessPicker");
  assert.ok(iSuper > 0 && iSuper < iFounderPicker && iFounderPicker < iOwn && iOwn < iStaff && iStaff < iClient, "branch order");
  assert.match(h, /<span className="text-white\/70">Welcome,<\/span> <span className="font-medium text-white">\{tenantLabel\}<\/span>/);
  assert.match(h, /\{DEV_AUTH && !isSuperUser && \(/, "the dev business picker is unchanged");
  assert.match(h, /const inClientBusiness = readSessionFlag\('iadm\.portal\.consultantWorkspace\.v1'\) \|\| !!getEmergencyActAsState\(\);/);
  assert.match(h, /const isStaff = isSuperUser \|\| !!bootstrap\?\.user\?\.isFounder \|\| !!bootstrap\?\.user\?\.agencyGrant\s*\|\| inClientBusiness;/);
  assert.match(h, /ownPickerApplies\(\{\s*isSuperUser,\s*isStaff,\s*inClientBusiness,/);
  const own = read("src", "components", "OwnBusinessPicker.tsx");
  assert.match(own, /ownBusinessRows\(\(bootstrap\?\.tenants \|\| \[\]\)/, "the list is the person's own tenants[], no other source");
  assert.match(own, /openBusiness\(\{ tenantId: row\.tenantId, signupBrand: row\.brand \}\)/);
  assert.match(own, /Your businesses/);
  assert.match(own, /'Open now'/);
  assert.doesNotMatch(own, /useOliverApi|\/business-group/, "no API call: the list is session/verify's");
  const screenWords = [...own.matchAll(/>([^<>{}=()]+)</g)].map((m) => m[1].trim()).filter(Boolean);
  assert.ok(screenWords.includes("Your businesses"), "the screen words are read");
  assert.ok(screenWords.every((w) => !/tenant/i.test(w)), "never the word tenant on screen");
});

test("the client business picker opens a business at its own address too, and keeps its group, plans and Add rows", () => {
  const b = read("src", "components", "BusinessPicker.tsx");
  assert.match(b, /if \(addressForBusiness\(brandOf\(tenantId\), host\)\) \{ openBusiness\(\{ tenantId, signupBrand: brandOf\(tenantId\) \}\); return; \}\s*switchToBusiness\(tenantId, '\/app\/overview'\);/);
  assert.match(b, /Opens at \{addressLabel/);
  for (const kept of ["All businesses", "Add a business to your group", "Not in your group", "'/business-group'"]) assert.ok(b.includes(kept), kept);
});

test("session/verify's tenants carry the kind and brand the picker reads", () => {
  const api = read("src", "lib", "platformApi.ts");
  assert.match(api, /tenantKind\?: string \| null;/);
  assert.match(api, /signupBrand\?: string \| null;/);
});
