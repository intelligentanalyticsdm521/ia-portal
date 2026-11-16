// The IDA address never shows Intelligent Analytics' web address or name where IDA's belongs (Brandon 16 Nov 2026).
// Source-level checks; IA consulting stays IA's service, booked on IA's page (book.getida.ai/intelligent-analytics/).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const rd = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
const code = (s) => s.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");

test("brand.ts holds IA's consulting booking page on IDA's booking domain", () => {
  assert.match(rd("src/config/brand.ts"), /export const IA_CONSULTING_BOOKING_URL = "https:\/\/book\.getida\.ai\/intelligent-analytics\/";/);
});

const BOOKING = [
  "src/components/consulting/BookConsultationCTA.tsx",
  "src/components/consulting/ClientConsultingLayout.tsx",
  "src/components/consulting/OnboardingWizardModal.tsx",
  "src/pages/consulting/ConsultingOnboardClientPageV2.tsx",
  "src/pages/consulting/ConsultingTicketsBoardPage.tsx",
];
for (const f of BOOKING) {
  test(`${f}: booking link reads IA_CONSULTING_BOOKING_URL, no book.intelligentanalyticsdm.com`, () => {
    const s = code(rd(f));
    assert.match(s, /IA_CONSULTING_BOOKING_URL/, "MUTATION guard: uses the constant");
    assert.doesNotMatch(s, /book\.intelligentanalyticsdm\.com/);
  });
}

const IADM = [
  ["src/pages/spark/SparkServiceLayout.tsx", /IADM Reporting/],
  ["src/pages/spark/SparkAuditLogPage.tsx", /the IADM platform/],
  ["src/pages/spark/SparkAccountProfilePage.tsx", /every IADM product/],
  ["src/pages/oliver/OliverSettingsPage.tsx", /every other IADM product/],
  ["src/pages/myBrand/SocialChannelsPage.tsx", /IADM's Key Vault/],
  ["src/pages/ServiceRouter.tsx", /available for IADM clients/],
  ["src/pages/spark/SparkTrackingPage.tsx", /<!-- IADM SPARK/],
  ["src/pages/spark/SparkConfigBackupPage.tsx", /valid IADM SPARK export/],
  ["src/pages/spark/SparkSmsTemplatesPage.tsx", /"tenant\.name": "IADM"/],
];
for (const [f, bad] of IADM) {
  test(`${f}: customer-facing text follows BRAND.platformName, not IADM`, () => {
    const s = code(rd(f));
    assert.doesNotMatch(s, bad);
    assert.match(s, /BRAND\.platformName/, "MUTATION guard: reads the brand");
  });
}
