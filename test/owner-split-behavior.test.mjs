// test/owner-split-behavior.test.mjs — OWNER SPLIT (Brandon, 10 Nov 2026), Portal.
//
// Every signed-in token carries the same `tid` (the sign-in directory, which is
// Intelligent Analytics' id). The API clients used it as the last resort for
// "which business is this call for", so anyone whose business was not known
// yet landed in IA. Now that case is REFUSED (requireResolvedBusiness throws)
// and the token tid is used only for the explicit founder-endpoint bypass.
//
// A SOURCE test, like founder-tenant-one-module: these files read
// import.meta.env, which node --test cannot load.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8").replace(/\r\n/g, "\n");
const CLIENTS = ["src/lib/oliverApi.ts", "src/lib/lumenApi.ts", "src/lib/sparkApi.ts", "src/lib/stellaApi.ts"];

/** The unconditional fallback that put an unknown business into IA. */
export const UNCONDITIONAL_TID_FALLBACK = /readActiveTenantId\(\)\)?\s*\|\|\s*\n?\s*getTenantId\(token\);/;

test("no API client falls back to the token's tid for an unknown business", () => {
  for (const f of CLIENTS) {
    const src = read(f);
    assert.ok(!UNCONDITIONAL_TID_FALLBACK.test(src), `${f}: unconditional token-tid fallback`);
    assert.match(src, /requireResolvedBusiness\(tenantId\);/, `${f}: refuses an unresolved business`);
  }
});

test("the token tid survives only behind the explicit founder-endpoint bypass", () => {
  for (const f of ["src/lib/oliverApi.ts", "src/lib/stellaApi.ts"]) {
    const code = read(f).replace(/\/\/.*$/gm, "");
    for (const m of code.matchAll(/getTenantId\(token\)/g)) {
      const line = code.slice(0, m.index).split("\n").pop();
      assert.match(line, /\((bypassTenantOverride|bypass) \? (founderBypassTenant\()?$/, `${f}: token tid only when bypassing`);
    }
  }
  for (const f of ["src/lib/lumenApi.ts", "src/lib/sparkApi.ts"]) {
    assert.ok(!/getTenantId\(token\)/.test(read(f)), `${f}: never the token tid`);
  }
});

test("requireResolvedBusiness throws on empty with the backends' own words, and returns the id otherwise", () => {
  const src = read("src/lib/founderTenant.ts");
  const fn = src.slice(src.indexOf("export function requireResolvedBusiness"));
  assert.match(fn, /if \(!id\) \{/);
  assert.match(fn, /throw err;/);
  assert.match(fn, /business_not_resolved/);
  assert.match(fn, /We couldn't tell which business you're working in\. Reload the page, or sign out and sign in again\./);
  assert.match(fn, /return id;/);
});

test("house agency (IA) and platform owner (IDA) are separate ids; IA's plan page stays exempt", () => {
  const src = read("src/lib/founderTenant.ts");
  assert.match(src, /HOUSE_AGENCY_TENANT_ID_DEFAULT = '8c9527b9-8999-4b31-a306-f3d4ccc39fbd'/);
  assert.match(src, /PLATFORM_OWNER_TENANT_ID_DEFAULT = '4715c5da-1588-4a7a-8751-a55537951ab4'/);
  assert.match(src, /configured && configured !== houseAgencyTenantId\(\)/, "a leftover IA value never makes IA the platform owner");
  assert.match(read("src/lib/currentPlan.ts"), /return isHouseAgencyTenantId\(tenantId\);/);
});

test("MUTATION: the detector catches the old fallback in both spellings", () => {
  assert.ok(UNCONDITIONAL_TID_FALLBACK.test("    readActiveTenantId() ||\n    getTenantId(token);"));
  assert.ok(UNCONDITIONAL_TID_FALLBACK.test('    (bypass ? "" : readActiveTenantId()) ||\n    getTenantId(token);'));
  assert.ok(!UNCONDITIONAL_TID_FALLBACK.test('    (bypass ? getTenantId(token) : "");'));
});

test("founder calls under dev sign-in use the dev business; a real build never does (Work board 0 items, 12 Nov 2026)", async () => {
  const { founderBypassTenant } = await import("../src/lib/founderTenant.ts");
  assert.equal(founderBypassTenant("8c9527b9-x", false, "a0000001-y"), "8c9527b9-x", "the token's tid wins");
  assert.equal(founderBypassTenant("", true, "a0000001-y"), "a0000001-y", "dev: the dev business stands in");
  assert.equal(founderBypassTenant("", false, "a0000001-y"), "", "a real build with no tid is still refused");
  for (const f of ["src/lib/oliverApi.ts", "src/lib/stellaApi.ts"]) {
    const src = read(f);
    assert.match(src, /founderBypassTenant\(getTenantId\(token\), DEV_AUTH, readActiveTenantId\(\)\)/, `${f}: the bypass uses the helper`);
    assert.match(src, /import \{ DEV_AUTH \} from "\.\/devAuth";/, `${f}: DEV_AUTH from the one dev switch`);
  }
});
