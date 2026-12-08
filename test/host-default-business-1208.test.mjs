// 8 Dec 2026, clicked on production: a fresh tab on portal.intelligentanalyticsdm.com opened IDA (whose address is
// app.getida.ai); the approved business picker opens each business at its own address. A tab with no pick of its own
// now starts on the person's business that lives at this address.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hostDefaultTenant } from "../src/lib/businessAddress.ts";

const IA = { tenantId: "8C9527B9-8999-4B31-A306-F3D4CCC39FBD", signupBrand: null };
const IDA = { tenantId: "11111111-2222-4333-8444-555555555555", signupBrand: "ida" };

test("IA address, home is IDA: start on IA; IDA's address, home IA: start on IDA", () => {
  assert.equal(hostDefaultTenant([IDA, IA], IDA.tenantId, "portal.intelligentanalyticsdm.com"), IA.tenantId);
  assert.equal(hostDefaultTenant([IA, IDA], IA.tenantId, "app.getida.ai"), IDA.tenantId);
});

test("home already lives here, one business, a dev host, or nothing that lives here: keep home (null)", () => {
  assert.equal(hostDefaultTenant([IDA, IA], IA.tenantId, "portal.intelligentanalyticsdm.com"), null);
  assert.equal(hostDefaultTenant([IDA], IDA.tenantId, "portal.intelligentanalyticsdm.com"), null);
  assert.equal(hostDefaultTenant([IDA, IA], IDA.tenantId, "localhost"), null);
  assert.equal(hostDefaultTenant([IA, { ...IA, tenantId: "99999999-2222-4333-8444-555555555555" }], IA.tenantId, "app.getida.ai"), null);
});

test("AppGate: a tab's own pick first, then the business of this address, then home", () => {
  const gate = readFileSync(new URL("../src/app/AppGate.tsx", import.meta.url), "utf8");
  const n = (gate.match(/sessionMatch\?\.tenantId \|\| hostDefaultTenant\(tenants, v\.homeTenantId, window\.location\.hostname\) \|\| homeMatch\?\.tenantId \|\| tenants\[0\]\.tenantId/g) || []).length;
  assert.equal(n, 2, "both the super-user and the member branch");
});

test("home is found whatever the case of its id (the IA team's home came lower-cased, tenants[] upper-cased)", () => {
  const gate = readFileSync(new URL("../src/app/AppGate.tsx", import.meta.url), "utf8");
  assert.match(gate, /tenants\.find\(\(t\) => String\(t\.tenantId\)\.toLowerCase\(\) === String\(v\.homeTenantId\)\.toLowerCase\(\)\)/);
  assert.doesNotMatch(gate, /t\.tenantId === v\.homeTenantId/);
});
