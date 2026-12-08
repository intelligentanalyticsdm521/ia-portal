// Brandon's ARION Free decisions (8 Dec 2026; platform-api migration 216, LUMEN my_brand_designs).
//
//   F1 "Keep locked, fix the line" + "the business profile is not supposed to be locked. It's only the google
//      pieces. The business profile is how we know what their business is": the ARION menu section is named
//      Google Business Profile (same keys and addresses; Standard and up), the business's own Business Profile
//      (Account menu > Business settings > Business Profile) has no plan gate, and the Free plan no longer says
//      "Google Business Profile: connect and view".
//   F2 "Lock them; Creative Studio from Pro": Social Hub, Canvas Studio and Media Studio lock on Free (and
//      Standard), naming ARION Pro, with the existing lock card (PlanWall's FeatureLocked).
//   F3 "Lock Insights, keep Redirects": Insights Overview, Trends and Reports lock on Free, naming ARION Standard;
//      SEO > Redirects & 404s opens.
//
// MUTATIONS (by hand, 8 Dec 2026): the section label back to "Business Profile" turns F1 red; the plan page's
// Insights row back to lite: true turns F3 red; restored, green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { menuRowLocked } from "../src/arion/arionNavMap.ts";
import { planWallLocks, requirementLabel } from "../src/components/navVisibility.ts";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

// What platform-api answers after 216 (its test/arion-free-decisions-1208.test.js decides these from the seed).
const deny = (needs, product = "arion") => ({ allowed: false, reason: `needs ${needs}`, needs, product, availability: "live" });
const allow = (product = "arion") => ({ allowed: true, reason: "the plan includes it", needs: null, product, availability: "live" });
const products = { arion: { owned: true, decided: true }, my_brand: { owned: true, decided: true } };
const CREATIVE = ["my_brand_calendar", "my_brand_templates", "my_brand_assets"];
const INSIGHTS = ["arion_ia_insights_health", "arion_ia_insights_trends", "arion_ia_insights_reports"];

const FREE = {
  ...Object.fromEntries(CREATIVE.map((k) => [k, deny("ARION Pro", "my_brand")])),
  ...Object.fromEntries(INSIGHTS.map((k) => [k, deny("ARION Standard")])),
  arion_business_overview: deny("ARION Standard"),
  arion_seo_redirects: allow(),
  arion_website_pages: allow(),
};
const STANDARD = {
  ...Object.fromEntries(CREATIVE.map((k) => [k, deny("ARION Pro", "my_brand")])),
  ...Object.fromEntries(INSIGHTS.map((k) => [k, allow()])),
  arion_business_overview: allow(),
  arion_seo_redirects: allow(),
};
const PRO = { ...Object.fromEntries(CREATIVE.map((k) => [k, allow("my_brand")])), ...Object.fromEntries(INSIGHTS.map((k) => [k, allow()])) };

test("F1: the ARION menu section is Google Business Profile, same section, keys and addresses", () => {
  const nav = read("src/components/SubNav.tsx");
  assert.match(nav, /label: "Google Business Profile", icon: MapPin, collapsible: true, sectionId: "business",/);
  assert.doesNotMatch(nav, /label: "Business Profile", icon: MapPin/);
  for (const k of ["arion_business_overview", "arion_business_locations", "arion_business_reviews", "arion_business_listings", "arion_business_insights", "arion_business_services"]) {
    assert.match(nav, new RegExp(`\\{ key: "${k}", label: "[^"]+", route: "/app/services/${k}" \\}`), k);
  }
  const wrapper = read("src/arion/ArionPageWrapper.tsx");
  assert.match(wrapper, /business: 'Google Business Profile'/);
  assert.doesNotMatch(wrapper, /section: 'Business Profile'/);
  assert.match(read("src/lib/googleBusinessConnect.ts"), /BUSINESS_PROFILE_PATH_WORDS = "Digital Presence → Google Business Profile → Overview"/);
  const howto = read("src/help/howto/google-business-profile.ts");
  assert.match(howto, /path: \["Digital Presence", "Google Business Profile", "Overview"\]/);
  assert.doesNotMatch(howto, /Digital Presence → Business Profile/);
});

test("F1: the business's own Business Profile is open on every plan: no plan wall, no catalog key", () => {
  assert.match(read("src/App.tsx"), /<Route path="settings\/business-profile" element=\{<BusinessProfileSettingsPage \/>\} \/>/);
  assert.match(read("src/components/AccountMenu.tsx"), /<MenuItem to="\/app\/settings\/business-profile" icon=\{<Building2 className="h-4 w-4" \/>\} label="Business Profile" onClick=\{close\} \/>/);
  const settings = read("src/pages/settings/SettingsRoutes.tsx");
  const page = settings.slice(settings.indexOf("export function BusinessProfileSettingsPage"), settings.indexOf("export function PlanPricingSettingsPage"));
  assert.match(page, /<OrganizationTab \/>/);
  assert.doesNotMatch(page, /PlanWall|FeatureLocked|locked|entitle/i);
  // The How To keeps the two apart: the business's details are a setting, the Google listing is the ARION section.
  const kit = read("src/help/howto/business-profile-brand-kit.ts");
  assert.match(kit, /path: \["Account menu \(top right\)", "Business settings", "Business Profile"\]/);
  assert.match(kit, /Digital Presence → Google Business Profile → Overview\. Changing the address on Business Profile/);
});

test("F1: the Free plan does not say Google Business Profile: connect and view", () => {
  const page = read("src/pages/arion/ArionUsagePage.tsx").split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
  assert.doesNotMatch(page, /connect and view/);
  const free = page.slice(page.indexOf('{ key: "lite", name: "Free"'), page.indexOf('{ key: "standard", name: "Standard"'));
  assert.doesNotMatch(free, /Google Business Profile|social|Design Studio/);
  assert.doesNotMatch(read("src/help/howto/arion-basics.ts"), /connect and view/);
});

test("F2: on Free and Standard, Social Hub, Canvas Studio and Media Studio lock the menu row and the page, naming ARION Pro; Pro opens them", () => {
  for (const features of [FREE, STANDARD]) {
    const ctx = { features, products };
    for (const k of CREATIVE) {
      assert.equal(menuRowLocked(k, ctx, false), true, `${k}: the menu row shows the lock`);
      assert.equal(planWallLocks(k, ctx, false), true, `${k}: the page shows the lock card`);
      assert.equal(requirementLabel(k, ctx), "ARION Pro", k);
    }
  }
  const pro = { features: PRO, products };
  for (const k of CREATIVE) assert.equal(planWallLocks(k, pro, false), false, `${k} opens on Pro`);
  const page = read("src/pages/arion/ArionUsagePage.tsx");
  assert.match(page, /\{ label: "Social Hub, Canvas Studio and Media Studio", lite: false, std: false, pro: true, biz: true, status: "built" \}/);
  assert.match(page, /"Creative Studio: Social Hub, Canvas Studio and Media Studio"/);
  assert.match(read("src/arion/build/logoRules.ts"), /answer\?\.needs \|\| "ARION Pro"/);
});

test("F3: on Free, Insights Overview, Trends and Reports lock, naming ARION Standard; Redirects & 404s opens", () => {
  const ctx = { features: FREE, products };
  for (const k of INSIGHTS) {
    assert.equal(menuRowLocked(k, ctx, false), true, k);
    assert.equal(planWallLocks(k, ctx, false), true, k);
    assert.equal(requirementLabel(k, ctx), "ARION Standard", k);
  }
  assert.equal(menuRowLocked("arion_seo_redirects", ctx, false), false);
  assert.equal(planWallLocks("arion_seo_redirects", ctx, false), false);
  const std = { features: STANDARD, products };
  for (const k of INSIGHTS) assert.equal(planWallLocks(k, std, false), false, `${k} opens on Standard`);
  assert.match(read("src/pages/arion/ArionUsagePage.tsx"), /\{ label: "Insights: Overview, Trends, Reports", lite: false, std: true, pro: true, biz: true, status: "built" \}/);
});

test("the lock is the existing card: PlanWall draws FeatureLocked around every /app/services page", () => {
  assert.match(read("src/components/PlanWall.tsx"), /<FeatureLocked/);
  assert.match(read("src/pages/ServiceRouter.tsx"), /<PlanWall serviceKey=\{serviceKey\}>/);
});
