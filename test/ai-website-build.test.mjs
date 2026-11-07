// test/ai-website-build.test.mjs — AI website in minutes (approved mockup 6
// Nov 2026) in the Portal: the site the AI builder makes (arion-api
// lib/websiteBuilder/studioAdapter.js, fixture written by its
// scripts/dev/ai-build-fixture.mjs from every emitter's example) is a valid
// Website Studio site that compiles; the steps' checks; the two doors.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { normalizeSite, validateDoc } from "../src/design/schema.ts";
import { knownTypes } from "../src/design/widgets/index.ts";
import { siteParts, resolvePart } from "../src/design/siteParts.ts";
import { compileForPublish } from "../src/arion/sites/sitePublish.ts";
import { problemsFor, servicesFromText, areaFromText, kitFromBrand, compilePreview, emptyBusiness, blankHours, hoursOrNull, startingPages, lookThumb } from "../src/arion/build/buildForm.ts";
import { sessionTransport, tenantTransport, buildApi } from "../src/arion/build/buildApi.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = JSON.parse(fs.readFileSync(path.join(ROOT, "test/fixtures/ai-build-site.json"), "utf8"));

test("the AI builder's site is a Website Studio site: every page validates with the Studio's own widgets", () => {
  const types = knownTypes();
  assert.equal(SITE.schema, "ia-design-site");
  for (const page of SITE.pages) assert.deepEqual(validateDoc(page, types), [], page.title);
  for (const part of SITE.parts) assert.deepEqual(validateDoc({ schema: "ia-design", version: 1, mode: "website", id: part.id, title: part.name, theme: SITE.theme, sections: part.sections }, types), [], part.name);
  const n = normalizeSite(SITE);
  assert.deepEqual(n.pages.map((p) => p.title), ["Home", "Services", "Deep Plant Cleaning", "Warehouse Floor Care", "Office Janitorial", "About", "Reviews", "Service area", "Blog", "Contact"]);
});

test("its Main header and Main footer show on every page by the Brand & Layout rules", () => {
  const n = normalizeSite(SITE);
  const parts = siteParts(n);
  for (const doc of n.pages) {
    assert.equal(resolvePart(parts, "header", { type: "page", id: doc.id })?.name, "Main header");
    assert.equal(resolvePart(parts, "footer", { type: "page", id: doc.id })?.name, "Main footer");
  }
});

test("it compiles to a website: a page per address, the services under /services/, the contact form", () => {
  const brand = { colors: { primary: "#14532D", secondary: "#F59E0B", accent: "#65A30D" }, fonts: { heading: "Oswald", body: "Inter" }, logoUrl: null, hasBrand: true, suggested: { colors: { primary: "#000000", secondary: null, accent: null }, fonts: { heading: "Inter", body: "Inter" }, because: "" } };
  const files = compilePreview(SITE, brand, null);
  for (const f of ["index.html", "services/index.html", "services/deep-plant-cleaning/index.html", "about/index.html", "contact/index.html", "404/index.html"]) assert.ok(files[f], f);
  assert.match(files["contact/index.html"], /<form/);
  assert.match(files["index.html"], /<h1/);
  assert.match(files["index.html"], /Stand-in picture|data:image\/svg\+xml/);
  assert.doesNotMatch(Object.values(files).join(""), /elementor|unsplash/i);
  // The brand colors are the site's.
  assert.match(Object.values(files).join(""), /--ds-primary:#14532D/i);
  // Same compiler as Publish.
  assert.equal(Object.keys(files).length, Object.keys(compileForPublish(normalizeSite(SITE), { kit: kitFromBrand(brand) })).length);
});

const STATE = (o = {}) => ({
  business: { ...emptyBusiness(), name: "Summit Lawn", industry: "Lawn care", services: ["Mowing"], hours: blankHours() },
  brand: { colors: { primary: "#14532D", secondary: null, accent: null }, fonts: { heading: "Inter", body: "Inter" } },
  look: "classic", pages: ["home", "contact"], address: { kind: "free", label: "summitlawn", domain: "" }, addressOk: true, domainBought: false, ...o,
});

test("each step says what stops Next, in plain words", () => {
  assert.deepEqual(problemsFor("business", STATE()), []);
  assert.deepEqual(problemsFor("business", STATE({ business: { ...emptyBusiness() } })), ["Your business name is needed.", "Say what you do, in a few words.", "Add at least one service (one per line)."]);
  assert.match(problemsFor("business", STATE({ business: { ...STATE().business, hours: { ...blankHours(), mon: { open: "", close: "17:00", closed: false }, tue: { open: "08:00", close: "17:00", closed: false } } } }))[0], /Monday/);
  assert.match(problemsFor("brand", STATE({ brand: { colors: { primary: "green" } } }))[0], /main color/);
  assert.deepEqual(problemsFor("look", STATE({ look: null })), ["Pick a look."]);
  assert.match(problemsFor("address", STATE({ addressOk: false }))[0], /free address/);
  assert.match(problemsFor("address", STATE({ address: { kind: "buy", label: "x", domain: "summitlawn.com" } }))[0], /Buy a domain first/);
  assert.deepEqual(problemsFor("address", STATE({ address: { kind: "buy", label: "x", domain: "summitlawn.com" }, domainBought: true })), []);
});

test("services one per line, the service area from a list, the pages ticked at the start", () => {
  assert.deepEqual(servicesFromText("Weekly mowing\n- Snow removal\n\nweekly mowing"), ["Weekly mowing", "Snow removal"]);
  assert.deepEqual(areaFromText("Des Moines, Ankeny", null), { kind: "list", cities: ["Des Moines", "Ankeny"] });
  assert.deepEqual(startingPages([{ id: "home", ticked: true, required: true }, { id: "blog", ticked: false }, { id: "contact", ticked: false, required: true }]), ["home", "contact"]);
  assert.match(lookThumb("bold", { primary: "#14532D", secondary: "#F59E0B" }, ["#0369A1"]).background, /#14532D, #0369A1/);
});

test("the two doors: the signup session rides on every call; signed in sends the sign-in and the business", async () => {
  const seen = [];
  const fake = async (url, init) => { seen.push({ url, init }); return new Response(JSON.stringify({ data: { ok: true } }), { status: 200 }); };
  const s = buildApi(sessionTransport("cs_test_1", fake, "http://arion"));
  await s.prefill();
  await s.start({ business: {}, brand: {}, look: "classic", accents: [], pages: [], siteType: "static", address: { kind: "free", label: "x", domain: "" } });
  assert.equal(seen[0].url, "http://arion/onboarding/build/prefill?session_id=cs_test_1");
  assert.equal(JSON.parse(seen[1].init.body).session_id, "cs_test_1");
  const t = buildApi(tenantTransport({ getToken: async () => "tok", tenantId: "t-1", siteId: "s-1", consulting: true }, fake, "http://arion"));
  await t.status("b-1");
  assert.equal(seen[2].url, "http://arion/arion/website-build/status?buildId=b-1&siteId=s-1&path=consulting");
  assert.equal(seen[2].init.headers.Authorization, "Bearer tok");
  assert.equal(seen[2].init.headers["x-tenant-key"], "t-1");
  const bad = buildApi(sessionTransport("cs", async () => new Response(JSON.stringify({ error: { code: "X", message: "Plain words." } }), { status: 409 }), "http://arion"));
  await assert.rejects(() => bad.prefill(), /Plain words\./);
});

test("buying a domain: step 1 needs the address, phone and contact name, saying why; the registrant is the business", async () => {
  const { registrantFrom, registrantProblems } = await import("../src/arion/build/buildForm.ts");
  const b = { ...emptyBusiness(), name: "Summit Lawn LLC", industry: "Lawn care", services: ["Mowing"], email: "pat@summitlawn.com" };
  const buying = STATE({ business: b, address: { kind: "buy", label: "x", domain: "summitlawn.com" } });
  const p = problemsFor("business", buying);
  assert.match(p.join(" "), /registered to your business \(you own it\), so the registry needs your first name, your last name, a phone number, a street address, a city, a state, a ZIP code/);
  assert.deepEqual(problemsFor("business", STATE({ business: b })), [], "not asked when no domain is bought");
  const full = { ...b, contactFirstName: "Pat", contactLastName: "Rivers", phone: "515-555-0142", address: { line1: "1 Main St", city: "Ankeny", state: "IA", postal: "50023" } };
  assert.deepEqual(registrantProblems(full), []);
  assert.deepEqual(registrantFrom(full), { businessName: "Summit Lawn LLC", firstName: "Pat", lastName: "Rivers", email: "pat@summitlawn.com", phone: "515-555-0142", address1: "1 Main St", city: "Ankeny", state: "IA", zip: "50023", country: "US" });
});


test("no made-up hours: the grid starts empty and nothing is sent until the owner sets a day (Brandon's walk, 6 Nov 2026)", () => {
  const h = blankHours();
  assert.equal(Object.keys(h).length, 7);
  assert.ok(Object.values(h).every((d) => d.open === null && d.close === null && d.closed === false), "no 8 to 5, no weekend closed");
  assert.equal(hoursOrNull(h), null, "an untouched grid is not saved");
  assert.equal(hoursOrNull(null), null);
  const one = { ...h, mon: { open: "07:30", close: "17:00", closed: false } };
  assert.deepEqual(hoursOrNull(one), one);
  const closedOnly = { ...h, sun: { open: null, close: null, closed: true } };
  assert.deepEqual(hoursOrNull(closedOnly), closedOnly, "a day marked closed is the owner's word");
  const half = { ...h, tue: { open: "08:00", close: null, closed: false } };
  assert.equal(hoursOrNull(half), null, "half a day is not hours");
});

test("the wizard sends hoursOrNull and starts from blankHours, never 8 to 5", () => {
  const src = fs.readFileSync(new URL("../src/arion/build/WebsiteBuildWizard.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(src, /'08:00'|'17:00'|defaultHours/);
  assert.match(src, /business: \{ \.\.\.state\.business, hours: hoursOrNull\(state\.business\.hours\) \}/);
});


test("step A: no hours at all is fine; once a day is set, every day needs its times or Closed", () => {
  const base = { ...STATE().business };
  assert.deepEqual(problemsFor("business", STATE({ business: { ...base, hours: blankHours() } })).filter((p) => /pick the opening/.test(p)), []);
  const one = { ...blankHours(), mon: { open: "07:30", close: "17:00", closed: false } };
  assert.match(problemsFor("business", STATE({ business: { ...base, hours: one } })).join(" "), /Tuesday: pick the opening and closing times, or mark it closed\./);
});
