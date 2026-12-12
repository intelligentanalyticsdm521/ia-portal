// D-ARION-DOMAIN-PURCHASE-NOAUTH follow-up (12 Dec 2026): arion-api's
// /onboarding/domains/hostinger-existing is founder-only now, so the founder
// wizard's Hostinger dropdown must send the founder's own sign-in token.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("listHostingerExistingDomains sends the bearer token and reads data.domains", async () => {
  const seen = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    seen.push({ url: String(url), init });
    return new Response(JSON.stringify({ data: { domains: [{ domain: "example.com", status: "active", expires_at: null }] } }), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const { listHostingerExistingDomains } = await import("../src/lib/arionApi.ts");
    const list = await listHostingerExistingDomains({ baseUrl: "https://arion.example/", bearerToken: "tok-123", tenantId: "t1" });
    assert.deepEqual(list.map((d) => d.domain), ["example.com"]);
    assert.equal(seen.length, 1);
    assert.equal(seen[0].url, "https://arion.example/onboarding/domains/hostinger-existing");
    assert.equal(seen[0].init.headers.Authorization, "Bearer tok-123");
    assert.equal(seen[0].init.method, "GET");
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("a refusal (401/403) reaches the wizard as an error, so it falls back to a typed domain", async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ error: { code: "FORBIDDEN", message: "Founder access required", status: 403 } }), { status: 403 });
  try {
    const { listHostingerExistingDomains } = await import("../src/lib/arionApi.ts");
    await assert.rejects(listHostingerExistingDomains({ baseUrl: "https://arion.example", bearerToken: "tok", tenantId: "t2" }), /Founder access required/);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("the wizard gets the founder token and no longer calls the unauthenticated onboarding helper", () => {
  const modal = readFileSync(new URL("../src/components/consulting/OnboardingWizardModal.tsx", import.meta.url), "utf8");
  assert.match(modal, /getArionToken\(\)\s*\.then\(\(token\) => arionListHostingerExistingDomains\(\{ baseUrl: ARION_API_BASE_URL, bearerToken: token\.accessToken, tenantId \}\)\)/);
  assert.doesNotMatch(modal, /fetchHostingerExistingDomains/);
  const onboarding = readFileSync(new URL("../src/lib/onboardingApi.ts", import.meta.url), "utf8");
  assert.doesNotMatch(onboarding, /hostinger-existing/);
});
