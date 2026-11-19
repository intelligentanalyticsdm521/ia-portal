// The dev consultant seam, Portal side (src/lib/devAuth.ts, src/lib/devBusinesses.ts; 19 Nov 2026,
// "IDA works in a client business", Request 1). A Consultant Workspace tab (View as) names its CLIENT in
// x-dev-tenant, and a private Vite started with VITE_DEV_CONSULTANT=<email> signs in as that person on
// platform-api and LUMEN (x-dev-consultant). The flag folds out of a production build like DEV_AUTH.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveDevTenantId } from "../src/lib/devBusinesses.ts";

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src");
const FOUNDER = "8c9527b9-8999-4b31-a306-f3d4ccc39fbd";
const AGENCY = "0a6e0c00-0000-4000-8000-00000000a6e0";
const HARBOR = "c0000003-0000-0000-0000-000000000003";
const SUMMIT = "a0000001-0000-0000-0000-000000000001";

test("a Consultant Workspace tab names its client, above the tab's own pick and the env pin", () => {
  assert.equal(resolveDevTenantId({ consultantTarget: HARBOR, actAsTenantId: AGENCY, activeTenantId: SUMMIT, envPin: AGENCY }, FOUNDER), HARBOR);
  assert.equal(resolveDevTenantId({ consultantTarget: null, actAsTenantId: null, envPin: AGENCY }, FOUNDER), AGENCY, "a normal tab is unchanged");
  assert.equal(resolveDevTenantId({ consultantTarget: FOUNDER, envPin: AGENCY }, FOUNDER), AGENCY, "never the founder tenant");
  assert.equal(resolveDevTenantId({ emergencyTarget: SUMMIT, consultantTarget: HARBOR, envPin: AGENCY }, FOUNDER), SUMMIT, "a live emergency act-as still wins");
});

test("the workspace target is read only while the tab IS a workspace (its flag), from its own tab storage", () => {
  const src = fs.readFileSync(path.join(SRC, "lib", "devAuth.ts"), "utf8");
  assert.match(src, /if \(sessionStorage\.getItem\('iadm\.portal\.consultantWorkspace\.v1'\) !== 'true'\) return null;\s*\n\s*return sessionStorage\.getItem\('iadm\.portal\.consultantTargetTid\.v1'\);/);
  assert.match(src, /consultantTarget: consultantWorkspaceTarget\(\)/);
});

test("the person flag folds at build time and is sent to platform-api and LUMEN only", () => {
  const src = fs.readFileSync(path.join(SRC, "lib", "devAuth.ts"), "utf8");
  assert.match(src, /export const DEV_CONSULTANT: string =\s*\n\s*import\.meta\.env\.VITE_DEV_AUTH === '1' \?/, "the inlined literal comparison, so a production build drops it");
  assert.match(src, /return origin === lumenOrigin\(\) \|\| origin === platformOrigin\(\);/);
  assert.match(src, /if \(!DEV_CONSULTANT \|\| !consultantWorkspaceTarget\(\)\) return false;/, "only a Consultant Workspace tab is the consultant");
  assert.match(src, /if \(asksDevConsultant\(url\)\) headers\.set\('x-dev-consultant', DEV_CONSULTANT\);/);
  // Only on loopback: the header is set inside the interceptor after the isLocalApi early return.
  const i = src.indexOf("if (!isLocalApi(url)) return original(input as any, init);");
  const j = src.indexOf("headers.set('x-dev-consultant'");
  assert.ok(i > 0 && j > i);
});

test("no shared env file turns it on", () => {
  for (const f of fs.readdirSync(path.join(SRC, ".."))) {
    if (!/^\.env/.test(f)) continue;
    assert.doesNotMatch(fs.readFileSync(path.join(SRC, "..", f), "utf8"), /^VITE_DEV_CONSULTANT=/m, f);
  }
});
