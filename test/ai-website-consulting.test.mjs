// test/ai-website-consulting.test.mjs — the consulting path of "AI website in
// minutes" (approved mockup 6 Nov 2026, consulting tab): the cart's Site type,
// the onboarding's new-site branch is the same build, Ready sends it to the client.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

test("Onboard Client's Site type: the four choices, Move a site is coming next", () => {
  const s = read("src/pages/consulting/ConsultingOnboardClientPageV2.tsx");
  assert.match(s, /<option value="new_static">New website \(Fast, recommended\)<\/option>/);
  assert.match(s, /<option value="new_wordpress">New website \(WordPress\)<\/option>/);
  assert.match(s, /<option value="existing">Their existing WordPress site<\/option>/);
  assert.match(s, /<option value="migrate" disabled>Move a site from elsewhere \(coming next\)<\/option>/);
  assert.match(s, /useState<ArionSiteType>\("new_static"\)/, "Fast is the default");
});

test("the onboarding's new website is the same build, as the consultant, on the client's business", () => {
  const m = read("src/components/consulting/OnboardingWizardModal.tsx");
  assert.match(m, /\{v\.siteMode === "new" && <ConsultingWebsiteBuild tenantId=\{tenantId\} \/>\}/);
  assert.doesNotMatch(m, /Spin up a brand-new WordPress site\. We'll ask a few questions[\s\S]{0,400}Domain . 5 options per Brandon/, "the old domain picker is gone from the new-site branch");
  const c = read("src/arion/build/ConsultingWebsiteBuild.tsx");
  assert.match(c, /tenantTransport\(\{ getToken: async \(\) => \(await getToken\(\)\)\.accessToken, tenantId, consulting: true/);
  assert.match(c, /path="consulting"/);
  assert.match(c, /\/admin\/onboard-client\/finish-onboarding', \{ tenant_id: tenantId, defer_welcome: false \}/);
  const w = read("src/arion/build/WebsiteBuildWizard.tsx");
  assert.match(w, /path === 'consulting' && onSendToClient/);
  assert.match(w, /Send it to the client/);
});
