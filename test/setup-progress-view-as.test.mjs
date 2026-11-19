// Home > Finish setup in a client's portal opened with View as (Consulting > Clients > View as).
// N-CONSULTANT-SETUP-PROGRESS-403 (walk 5 pre-flight on review/1117 :5173, 19 Nov 2026): the card read the
// founder-only /admin/onboard-client route and said "Could not read setup progress; opening starts a fresh
// walkthrough." In a consultant workspace the card and the wizard read the CLIENT's own setup at /setup/*
// (oliver-api lets a consultant with a grant on the client read it; everyone else is refused:
// oliver-api test/setup-progress-consultant.test.mjs). Saving is unchanged.
import { test } from "node:test";
import assert from "node:assert/strict";
import { setupCalls, inConsultantWorkspace } from "../src/components/command/setupCalls.ts";

const CLIENT = "C0000003-0000-0000-0000-000000000003";
function recorder() {
  const calls = [];
  const rec = (kind) => (path, body) => { calls.push({ kind, path, body }); return Promise.resolve(null); };
  return { calls, api: { get: rec("get"), post: rec("post"), getFounder: rec("getFounder"), postFounder: rec("postFounder") } };
}

test("View as: the card and the wizard read the client's own setup, never the founder route", async () => {
  for (const founder of [true, false]) {
    const { calls, api } = recorder();
    const s = setupCalls(api, founder, CLIENT, true);
    await s.status();
    await s.load();
    assert.deepEqual(calls.map((c) => `${c.kind} ${c.path}`), [
      "get /setup/onboarding-progress?view=card",
      "get /setup/onboarding-progress",
    ], `founder=${founder}`);
  }
});

test("View as changes reads only: saving goes where it went before", async () => {
  const { calls, api } = recorder();
  const s = setupCalls(api, true, CLIENT, true);
  await s.save({ step: 1 });
  await s.finish({});
  assert.deepEqual(calls.map((c) => `${c.kind} ${c.path}`), [
    "postFounder /admin/onboard-client/save-onboarding",
    "postFounder /admin/onboard-client/finish-onboarding",
  ]);
});

test("outside View as the founder keeps his routes (Consulting's onboarding of a client)", async () => {
  const { calls, api } = recorder();
  await setupCalls(api, true, CLIENT, false).status();
  assert.deepEqual(calls.map((c) => c.kind), ["getFounder"]);
});

test("the workspace is read from the tab's own session flag", () => {
  const store = (v) => ({ getItem: (k) => (k === "iadm.portal.consultantWorkspace.v1" ? v : null) });
  assert.equal(inConsultantWorkspace(store("true")), true);
  assert.equal(inConsultantWorkspace(store(null)), false);
  assert.equal(inConsultantWorkspace(null), false);
  assert.equal(inConsultantWorkspace({ getItem: () => { throw new Error("denied"); } }), false);
});
