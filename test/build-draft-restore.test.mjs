// test/build-draft-restore.test.mjs - a refresh in the website setup keeps the
// answers so far and the step (Brandon, production walk 6 Nov 2026: "I also
// refreshed and it made me start all over").
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { readDraft, draftKey, DRAFT_MAX_AGE_MS, emptyBusiness } from "../src/arion/build/buildForm.ts";

const SITE = "83B9E99E-7775-451B-A3DE-F526B7517A87";
const NOW = Date.UTC(2026, 10, 6, 21, 30);
const draft = (over = {}) => JSON.stringify({
  v: 1, siteId: SITE, savedAt: NOW - 60_000, step: "address",
  business: { ...emptyBusiness(), name: "IA Game Lab", industry: "Board game cafe" },
  servicesText: "Game nights\nParties", areaInput: "Kansas City", brand: null, look: "bold",
  accentMode: "own", ownAccents: ["#111111"], pages: ["home", "contact"], siteType: "static",
  address: { kind: "buy", label: "iagamelab", domain: "iagamelab.com" }, domainQuery: "iagamelab", bought: "iagamelab.com",
  ...over,
});

test("the saved answers come back for the same website: step, business, pages, the bought domain", () => {
  const d = readDraft(draft(), SITE, NOW);
  assert.ok(d);
  assert.equal(d.step, "address");
  assert.equal(d.business.name, "IA Game Lab");
  assert.equal(d.servicesText, "Game nights\nParties");
  assert.deepEqual(d.pages, ["home", "contact"]);
  assert.equal(d.accentMode, "own");
  assert.equal(d.bought, "iagamelab.com");
  assert.equal(d.address.domain, "iagamelab.com");
});

test("nothing comes back for another website, old answers, a bad step or unreadable text", () => {
  assert.equal(readDraft(draft(), "another-site", NOW), null);
  assert.equal(readDraft(draft({ savedAt: NOW - DRAFT_MAX_AGE_MS - 1 }), SITE, NOW), null);
  assert.equal(readDraft(draft({ step: "nowhere" }), SITE, NOW), null);
  assert.equal(readDraft("{not json", SITE, NOW), null);
  assert.equal(readDraft(null, SITE, NOW), null);
});

test("an old draft that picked the free address reads as Buy a domain (there is no free address)", () => {
  assert.equal(readDraft(draft({ address: { kind: "free", label: "x", domain: "" } }), SITE, NOW).address.kind, "buy");
});

test("the key is per website", () => {
  assert.notEqual(draftKey("a"), draftKey("b"));
});

test("the setup saves as the owner works, restores on load and removes the draft once the build starts", () => {
  const src = fs.readFileSync(new URL("../src/arion/build/WebsiteBuildWizard.tsx", import.meta.url), "utf8");
  assert.match(src, /localStorage\.setItem\(draftKey\(/);
  assert.match(src, /readDraft\(window\.localStorage\.getItem\(draftKey\(/);
  assert.match(src, /localStorage\.removeItem\(draftKey\(/);
  assert.match(src, /setStep\(d\.step\)/);
});
