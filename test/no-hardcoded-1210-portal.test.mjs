// 10 Dec 2026 hard-wired-business review (portal): another company's words and
// domain must not decide what a business sees.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:])\/\/.*$/gm, "$1");

test("brand queries are read from the business's own domain", async () => {
  assert.ok(existsSync(new URL("../src/arion/analytics/brandTerms.ts", import.meta.url)), "brandTerms.ts exists");
  const { isBrandQuery, brandKeyFromDomain } = await import("../src/arion/analytics/brandTerms.ts");
  assert.equal(brandKeyFromDomain("https://www.acme-plumbing.com/x"), "acmeplumbing");
  assert.equal(isBrandQuery("acme plumbing hours", "acmeplumbing.com"), true);
  assert.equal(isBrandQuery("water heater repair", "acmeplumbing.com"), false);
  assert.equal(isBrandQuery("analytics software", "acmeplumbing.com"), false, "the word analytics is not a brand term");
  assert.equal(isBrandQuery("acme plumbing", null), false, "no domain, no brand split");
});

test("IA Insights reports carry no fixed IA search terms or numbers", () => {
  const src = stripComments(read("src/arion/pages/analytics/IAInsightsReports.tsx"));
  assert.ok(!/\/intelligent\|analytics\/i/.test(src), "no fixed brand regex");
  assert.ok(!/1,437 impressions/.test(src));
  assert.ok(!/analytics des moines/i.test(src));
});

test("onboarding wizard derives the shared sender domain from the platform brand", () => {
  const src = stripComments(read("src/components/consulting/OnboardingWizardModal.tsx"));
  assert.ok(!/send\.ia-dm\.com/.test(src), "no literal shared sender domain");
  assert.match(src, /send\.\$\{BRAND\.senderDomain\}/);
});

test("deprecated orphan Arion pages are removed and nothing imports them", () => {
  for (const f of ["ArionMyBusinessPage", "ArionWebsiteAnalyticsPage", "ArionDomainsPage", "ArionWebsitesPage"]) {
    assert.equal(existsSync(new URL(`../src/pages/arion/${f}.tsx`, import.meta.url)), false, f);
  }
});

test("the super-admin hook carries no default person", () => {
  const src = stripComments(read("src/hooks/useIsSuperAdmin.ts"));
  assert.ok(!/@[a-z0-9-]+\.[a-z]{2,}/i.test(src), "no email literal");
});
