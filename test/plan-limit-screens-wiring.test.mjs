// test/plan-limit-screens-wiring.test.mjs
//
// 3.9 plan limit screens, the three limits that already refuse on production (social networks,
// social posts a month, ARION storage): each screen shows the red box with the way up where the
// button was pressed, and the near-limit banner on the page (walks/MOCKUP_PLAN_LIMITS_2026-11-16.html
// sections 2, 3, 4, approved by Brandon 16 Nov 2026), and on a phone the banner and the box are
// tight: no height or flex size on the sentence, small gaps (Brandon, 16 Nov 2026: "the phone
// mockup ... has tons of whitespace between the upgrade for more and the meter").
//
// MUTATIONS (each made, red here, restored):
//   W1 Social Channels opens the window again when no network is left  -> "answers on the page" red
//   W2 the post window prints err.message again on a limit             -> "the post window" red
//   W3 the Upload window drops the box                                 -> "Media Studio" red
//   W4 the banner's bar goes back to mt-2.5 on a phone                 -> "phone: tight" red
//   W5 the way-up button href loses the product                        -> "Plan & Pricing at the product" red
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { wayUpButtons, planPricingHref, ADDONS_HREF } from "../src/lib/planLimit.ts";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("Social Channels answers past the plan on the page, before the account step and the sign-in window", () => {
  const src = read("src/pages/myBrand/SocialChannelsPage.tsx");
  const open = src.slice(src.indexOf("function openOAuthPopup("), src.indexOf("function launchOAuthPopup("));
  const room = open.indexOf("networkRoom?.full && networkRoom.refusal && !networkRoom.networks.includes(");
  assert.ok(room > 0, "the room check is in openOAuthPopup");
  assert.ok(room < open.indexOf("accountStepFor(platform)"), "before the account step");
  assert.match(open.slice(room, open.indexOf("accountStepFor(platform)")), /setLimit\(\{ code: "social_network_limit_reached"[\s\S]*?return;/);
  // the room comes from GET /social-oauth/connections network_cap; the popup's refusal carries the sentence
  assert.match(src, /const room = body\?\.network_cap;/);
  assert.match(src, /if \(reason === "social_network_limit_reached" && sentence\) \{\s*setError\(null\);\s*setLimit\(\{ code: reason, sentence, cap \}\);/);
  assert.match(src, /<PlanLimitNotes kinds=\{\["networks"\]\} \/>/);
  assert.match(src, /\{limit && <PlanLimitBox limit=\{limit\} onDismiss=\{\(\) => setLimit\(null\)\} testid="social-channels-limit" \/>\}/);
  assert.doesNotMatch(src, /Could not connect \$\{platform\}: \$\{reason\}/);
});

test("the post window shows the posts-a-month box and keeps the post; Social Hub shows the note", () => {
  const src = read("src/components/myBrand/SocialComposerModal.tsx");
  assert.match(src, /const lim = planLimitFromError\(err\);\s*if \(lim\) \{\s*setLimit\(lim\);\s*\} else if \(isTierGateError\(err\)\)/);
  assert.match(src, /\{limit && <PlanLimitBox limit=\{limit\} className="mb-4" testid="post-limit" \/>\}/);
  // a refused post does not close the window (onClose only after the post saved)
  const submit = src.slice(src.indexOf("async function submit()"), src.indexOf("const lim = planLimitFromError(err);\n      if (lim) {"));
  assert.ok(submit.lastIndexOf("onClose();") > 0);
  assert.match(read("src/pages/myBrand/SocialCalendarPage.tsx"), /<PlanLimitNotes kinds=\{\["posts"\]\} className="mb-3" \/>/);
});

test("Media Studio: the Upload window shows the storage box and keeps the file; the page shows the note; Image Studio too", () => {
  const lib = read("src/pages/myBrand/AssetLibraryPage.tsx");
  assert.match(lib, /<PlanLimitNotes kinds=\{\["arion_storage"\]\} className="mb-3" \/>/);
  assert.match(lib, /const lim = planLimitFromError\(err\);\s*if \(lim\) setLimit\(lim\);/);
  assert.match(lib, /\{limit && <PlanLimitBox limit=\{limit\} testid="upload-limit" \/>\}/);
  const studio = read("src/pages/myBrand/ImageStudioPage.tsx");
  assert.match(studio, /if \(limit\) return \{ tone: "error", message: limit\.sentence, limit \};/);
  assert.match(studio, /error\.limit \? <PlanLimitBox limit=\{error\.limit\} testid="image-studio-limit" \/>/);
});

test("phone: the banner and the box are tight (no height or flex size, small gaps)", () => {
  const src = read("src/components/planLimit/PlanLimit.tsx");
  assert.doesNotMatch(src, /min-h-\[(4\d|[5-9]\d)px\]/, "no button taller than 36px on a phone");
  assert.doesNotMatch(src, /(?<![\w-])h-(\d{2,}|\[)/, "nothing gets a fixed height");
  assert.doesNotMatch(src, /\bbasis-|flex-\[/, "nothing gets a flex size");
  assert.match(src, /className="mt-1\.5 h-1\.5 w-full overflow-hidden rounded-full bg-white\/70 sm:mt-2\.5"/, "the bar sits 6px under the sentence on a phone");
  assert.match(src, /className="mt-1\.5 flex flex-col gap-1\.5 sm:mt-2/, "the buttons sit 6px under, 6px apart");
  assert.match(src, /px-3 py-2 sm:px-4 sm:py-3/);
});

test("the way-up buttons go to Plan & Pricing at the product (or its add-ons)", () => {
  assert.equal(planPricingHref("arion"), "/app/settings/plan-pricing#plan-arion");
  const b = wayUpButtons({ code: "storage_limit_reached", cap: { setting: "CAP_ARION_STORAGE_ENFORCE", limit: 10, used: 10, unit: "GB", wayUp: { kind: "addon", label: "Add 100 GB", priceMonthly: 4.99 }, sentence: "x" } }, { tier: "standard", prices: null });
  assert.deepEqual(b.map((x) => x.href), ["/app/settings/plan-pricing#plan-arion", "/app/settings/plan-pricing#plan-arion"], "ARION extra storage is bought at the ARION card");
  assert.equal(ADDONS_HREF, "/app/settings/plan-pricing#oliver-addons", "OLIVER add-ons: the panel's own anchor");
  const settings = read("src/pages/settings/SettingsRoutes.tsx");
  // D-PLAN-HASH-FORGE-HESTIA (19 Nov 2026): the address's #plan-<product> goes through lib/planCardHash.ts, which
  // opens #plan-forge_hestia at the FORGE card (id plan-forge); test/forge-plans-page.test.mjs holds the mapping.
  assert.match(settings, /const id = planCardIdFromHash\(window\.location\.hash\);/);
  // review/1117 (16 Nov 2026): the add-ons block is the add-on purchase screen (item 3.8, AddonsSection), still at #oliver-addons.
  assert.match(settings, /<div className="mt-6 border-t pt-5">\s*<AddonsSection \/>/, "the add-ons block is in place");
  assert.match(read("src/components/billing/AddonsSection.tsx"), /id="oliver-addons"/);
  assert.match(read("src/pages/settings/TenantSettings.tsx"), /id=\{`plan-\$\{p\.key\}`\}/);
});

test("Gate B: the How To 'When you reach a plan limit' and the Social Hub and Media Studio stops teach the new messages", () => {
  const how = read("src/help/howto/plan-limits.ts");
  assert.match(how, /id: "plan-limits"/);
  assert.match(how, /tour: \[[^\]]*"arion\.my_brand_calendar", "arion\.my_brand_assets"[^\]]*"settings\.settings_plan_pricing"\]/);
  assert.match(how, /Your plan connects 1 social network\. Disconnect one, or upgrade to connect more\./);
  assert.match(how, /Your plan includes 10 GB of storage and it is full\./);
  assert.doesNotMatch(how, /\bX\b, LinkedIn|adds X\b/);
  const arion = read("src/journeys/content/arionPages.ts");
  assert.match(arion, /title: "Your plan's networks and posts"/);
  assert.doesNotMatch(arion, /A file your storage has no room for is refused/);
  assert.match(read("src/help/topics.ts"), /chooseYourPlans, planLimits,/);
});
