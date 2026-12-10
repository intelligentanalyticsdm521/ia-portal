// Finish setup's Business profile step saves the address in parts (dev click 9 Nov 2026: Save &
// Continue said "This step was not saved to your account: ... structured_address_required"; OLIVER's
// PATCH /settings refuses the one-line form since 1 Sep 2026, so the step could never save).
import { test } from "node:test";
import assert from "node:assert/strict";
import { flushSectionToCanonical } from "../src/components/consulting/OnboardingWizardModal.tsx";

function profileState(profile) {
  return { profile: {
    business_name: "", primary_contact_email: "", website: "", phone: "",
    address_street: "", address_line2: "", address_city: "", address_state: "", address_zip: "",
    logo_url: "", primary_color: "", secondary_color: "", accent_color: "",
    ...profile,
  } };
}

async function sent(profile) {
  const calls = [];
  const api = { patch: async (path, body) => { calls.push({ path, body }); }, sparkApi: {} };
  await flushSectionToCanonical("profile", profileState(profile), { patch: api.patch, sparkApi: {} });
  return calls;
}

test("a filled address goes as addressLine1 / city / stateProvince / postalCode, never the one-liner", async () => {
  const calls = await sent({
    business_name: "Summit Lawn & Landscape",
    address_street: "2400 Grand Ave", address_city: "Des Moines", address_state: "IA", address_zip: "50310",
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].path, "/settings");
  const b = calls[0].body;
  assert.equal(b.address, undefined);
  assert.equal(b.addressLine1, "2400 Grand Ave");
  assert.equal(b.addressLine2, "");
  assert.equal(b.city, "Des Moines");
  assert.equal(b.stateProvince, "IA");
  assert.equal(b.postalCode, "50310");
});

test("a suite is kept", async () => {
  const [c] = await sent({ address_street: "18 Oak Street", address_line2: "Suite 4" });
  assert.equal(c.body.addressLine2, "Suite 4");
});

test("an empty form (prefill not loaded) sends no address at all, so nothing is wiped", async () => {
  const calls = await sent({});
  assert.equal(calls.length, 0);
  const [c] = await sent({ business_name: "Summit Lawn & Landscape" });
  for (const k of ["address", "addressLine1", "addressLine2", "city", "stateProvince", "postalCode"]) {
    assert.equal(c.body[k], undefined, k);
  }
});

// Same click (9 Nov 2026): an owner's own setup had a "SPARK · Welcome email" step (the founder
// writing his new client's welcome) and owner-step words about "CIAM directory".
import { buildSections } from "../src/components/consulting/OnboardingWizardModal.tsx";
import { readFileSync } from "node:fs";

test("an owner's own setup has no Welcome email step; the founder's onboarding keeps it", () => {
  const cart = ["arion", "spark", "oliver"];
  const own = buildSections(cart, true).map((s) => s.id);
  const founder = buildSections(cart, false).map((s) => s.id);
  assert.ok(!own.includes("spark_welcome_email"));
  assert.ok(founder.includes("spark_welcome_email"));
  // 10 Dec 2026 (IDA voice phase 2): the IDA voice step is the owner's own (their taste), just before Finish.
  assert.deepEqual(founder.filter((id) => id !== "spark_welcome_email"), own.filter((id) => id !== "ida_voice"));
  assert.ok(own.includes("spark") && own.includes("finish"));
  assert.deepEqual(own.slice(-2), ["ida_voice", "finish"]);
  assert.ok(!founder.includes("ida_voice"));
});

test("no 'CIAM' on screen; the owner step speaks to the owner", () => {
  const src = readFileSync(new URL("../src/components/consulting/OnboardingWizardModal.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(src, /Goes to CIAM directory/);
  assert.match(src, /"You, the owner: your name, how you are reached, and where the bills go\."/);
});

test("own setup's Finish says nothing is emailed and the button does not promise a welcome; no 'our DB'", () => {
  const src = readFileSync(new URL("../src/components/consulting/OnboardingWizardModal.tsx", import.meta.url), "utf8");
  assert.match(src, /isFounder \? "Save & Finish \(send welcome\) →" : "Save & Finish →"/);
  assert.match(src, /Save &amp; Finish saves what you set up here and turns it on\. Nothing is emailed\./);
  assert.match(src, /You connect payments after you finish\./);
  assert.doesNotMatch(src, /land in our DB|CIAM welcome email|pushed through ARION setup/);
});
