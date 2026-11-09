// Finish setup works for every owner, not only the founder (Brandon, 9 Nov 2026 walk, decision 1:
// "can you fix this please"). The card and the wizard read/saved through founder-only routes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { setupCalls } from "../src/components/command/setupCalls.ts";

const T = "A0000001-0000-0000-0000-000000000001";

function recorder() {
  const calls = [];
  const rec = (kind) => (path, body) => { calls.push({ kind, path, body }); return Promise.resolve(null); };
  return { calls, api: { get: rec("get"), post: rec("post"), getFounder: rec("getFounder"), postFounder: rec("postFounder") } };
}

test("an owner (not the founder) loads, saves and finishes through /setup/*, never a founder call", async () => {
  const { calls, api } = recorder();
  const s = setupCalls(api, false, T);
  await s.load();
  await s.save({ step: 2, section: "profile", state: {} });
  await s.finish({ defer_welcome: false });
  assert.deepEqual(calls.map((c) => `${c.kind} ${c.path}`), [
    "get /setup/onboarding-progress",
    "post /setup/save-onboarding",
    "post /setup/finish-onboarding",
  ]);
  assert.equal(calls[1].body.tenant_id, T);
  assert.equal(calls[1].body.section, "profile");
});

test("the founder keeps his routes (onboarding a client or himself)", async () => {
  const { calls, api } = recorder();
  const s = setupCalls(api, true, T);
  await s.load();
  await s.save({ step: 0 });
  await s.finish({ defer_welcome: true });
  assert.deepEqual(calls.map((c) => `${c.kind} ${c.path}`), [
    `getFounder /admin/onboard-client/onboarding-progress?tenant_id=${T}`,
    "postFounder /admin/onboard-client/save-onboarding",
    "postFounder /admin/onboard-client/finish-onboarding",
  ]);
  assert.equal(calls[2].body.defer_welcome, true);
});

test("the card and the wizard both go through setupCalls (no direct founder call left for setup)", () => {
  for (const f of ["../src/components/command/UnifiedSetupCard.tsx", "../src/components/consulting/OnboardingWizardModal.tsx"]) {
    const src = readFileSync(new URL(f, import.meta.url), "utf8");
    assert.match(src, /setupCalls\(\{ get, post, getFounder, postFounder \}, isFounder, /, f);
    assert.doesNotMatch(src, /Founder[^\n]*\(\s*[`"]\/admin\/onboard-client\/(onboarding-progress|save-onboarding|finish-onboarding)/, f);
  }
});
