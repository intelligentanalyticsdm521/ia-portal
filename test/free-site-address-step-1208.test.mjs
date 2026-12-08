// Hotfix 8 Dec 2026 (D-FREESITE-ADDRESS-STEP-BUY-ONLY, found by Brandon signing up IA Game Lab on ARION Free):
// the website builder's last step offered only Buy a domain / Bring a domain I own, so a free website
// (gamelab.idasites.com picked at sign-up) could not go on. A free website now shows its free address and goes on.
// Also (Brandon 8 Dec): placeholders are generic ("yourbusiness"), never a made-up business.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isFreeTier, problemsFor } from "../src/arion/build/buildForm.ts";

const wiz = readFileSync(new URL("../src/arion/build/WebsiteBuildWizard.tsx", import.meta.url), "utf8");

test("ARION Free ('lite') is a free tier; paid tiers are not", () => {
  assert.equal(isFreeTier("lite"), true);
  assert.equal(isFreeTier("free"), true);
  assert.equal(isFreeTier(undefined), true);
  for (const t of ["standard", "pro", "business"]) assert.equal(isFreeTier(t), false, t);
});

test("a free website starts on its free address and its address step passes", () => {
  assert.match(wiz, /kind: isFreeTier\(p\.site\.tier\) && mode !== 'update' && !p\.site\.connectedDomain \? 'free' : 'buy'/);
  assert.match(wiz, /addressOk: \(address\.kind === 'free' && !!pre && isFreeTier\(pre\.site\.tier\) && !!address\.label\)/);
  assert.match(wiz, /data-testid="build-free-address"/);
  assert.match(wiz, /Your free address: <strong>\{address\.label\}\.\{pre\.address\.freeDomain\}<\/strong>\. It is yours\./);
  // the address step's own rule lets a free address with addressOk through
  const base = { business: {}, brand: { colors: { primary: "#1E5B45" } }, look: "classic", pages: ["home", "contact"], products: [], update: false, domainBought: false };
  assert.deepEqual(problemsFor("address", { ...base, address: { kind: "free", label: "gamelab", domain: "" }, addressOk: true }), []);
});

test("placeholders are generic, never a made-up business", () => {
  assert.doesNotMatch(wiz, /summitlawn|Springfield|Family owned since 2009/);
  assert.match(wiz, /placeholder="yourbusiness"/);
});

test("a draft saved before the fix (address kind buy) cannot pull a free website off its free address", () => {
  assert.match(wiz, /setAddress\(isFreeTier\(p\.site\.tier\) \? \{ \.\.\.d\.address, kind: 'free', label: p\.address\.label, domain: '' \} : d\.address\)/);
});

test("the interview's area correction reaches /start (D-FREESITE-INTERVIEW-LOCATION-STUCK)", async () => {
  const { cleanSummary } = await import("../src/arion/build/buildInterview.ts");
  assert.equal(cleanSummary({ lines: ["a"], services: [], shop: null, notes: "", area: "anywhere" }).area, "anywhere");
  assert.equal(cleanSummary({ lines: ["a"], services: [], shop: null, notes: "", area: "mars" }).area, undefined);
  assert.equal("area" in cleanSummary({ lines: ["a"], services: [], shop: null, notes: "" }), false);
});
