// test/pricing-picker-parity-1208.test.mjs: Gate D for the pricing page's job picker (8 Dec 2026).
// The six platform cards (State 1 of src/pages/signup/SignupPage.tsx before this change) were replaced by the job
// picker (src/pages/signup/JobPicker.tsx). WORK_PROCESS section 9: a replacement never drops a feature. Every row
// below is a feature of the old picker or of today's plan step, read from the old code, with where it lives now and
// the check that it is there. "port" = carried over; "kept" = untouched on the plan step; "drop" needs Brandon's yes
// (none here). The jsdom drives that click these live in test/pricing-picker-a-1208.test.mjs (J1-J7) and the
// rewritten grid tests (signup-getida-links G1/G9, signup-hestia H1/H4, signup-page-words, stella-free S3).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PICKER_ORDER, PICKER_JOBS, pickerTiers, pickerAddOns, startPrice, seePlansWords } from "../src/lib/pricingPicker.ts";

const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const page = read("src/pages/signup/SignupPage.tsx");
const picker = read("src/pages/signup/JobPicker.tsx");
const lib = read("src/lib/pricingPicker.ts");
// State 1 (the picker) and State 2 (the plan step) of SignupPage, split where State 2 starts.
const state1 = page.slice(page.indexOf("if (!selectedPlatform) {"), page.indexOf("// State 2"));
const state2 = page.slice(page.indexOf("// State 2"));

const env = (m) => ({ monthly_usd: m, annual_usd: null, annual_per_month_usd: null, annual_savings_pct: null });
const P = (product, keys, ms) => keys.map((key, i) => ({ key, name: key, description: "", features: [`${key} feature`], product, pricing: env(ms[i]), monthly_usd: ms[i], ...(ms[i] === 0 ? { free: true } : {}) }));
const CATS = {
  arion: P("arion", ["standard", "pro", "business"], [49.99, 99.99, 199.99]),
  arionSeo: { essentials: { pricing: env(99) }, growth: { pricing: env(199) }, authority: { pricing: env(399) } },
  oliver: { plans: P("oliver", ["lite", "standard", "pro", "business"], [0, 49.99, 99.99, 279.99]) },
  spark: { volumes: [{ volume: "5k", monthly_usd: 19.99, pricing: env(19.99) }], featureAddons: { pro: { monthly_usd: 49.99 }, business: { monthly_usd: 99.99 } }, leads: { growth: { name: "Leads Growth", monthly_usd: 99.99, included: 100 } } },
  stella: { plans: P("stella", ["lite", "standard", "pro", "business"], [0, 49.99, 99.99, 279.99]) },
  argus: { plans: P("argus", ["lite", "standard", "pro", "business"], [0, 19.99, 49.99, 99.99]) },
  forge_hestia: { note: "More staff users are extra.", plans: P("forge_hestia", ["standard", "pro", "premium"], [175, 275, 395]) },
};

/** feature (old place) -> now, and the check. */
const PARITY = [
  ["Sign in link in the top bar (both steps)", "port", () => {
    assert.match(picker, /Already have an account\? <\/span>Sign in/);
    assert.match(picker, /export function PricingHeader/);
    assert.equal((page.match(/<PricingHeader brand=\{PRICING_BRAND\} \/>/g) || []).length, 2, "the header on the picker and on the plan step");
  }],
  ["Already a customer? Sign in to manage your plan from the portal (old grid footer)", "port", () => {
    assert.match(state1, /Already a customer\? <a href="\/"[^>]*>Sign in<\/a> to manage your plan from the portal\./);
  }],
  ["Cart (Your plan) with Remove, Edit and Checkout above the products", "port", () => {
    assert.match(state1, /<CartBanner[\s\S]*?cart=\{cart\}[\s\S]*?onRemove=\{removeFromCart\}[\s\S]*?onCheckout=\{startCartCheckout\}[\s\S]*?onEdit=/);
    assert.match(state2, /<CartBanner/);
  }],
  ["Bundle 2 or more platforms and save 5% (lede and the cart's Bundle badge)", "port", () => {
    assert.match(picker, /bundle 2 or more platforms and save 5%/);
    assert.match(page, /bundleDiscountPercent\(cart\)/);
    assert.match(page, /Bundle −\{bundle\}%/);
  }],
  ["Monthly / Annual (save 10%) on the plan step", "kept", () => {
    assert.match(state2, /setCycle\('monthly'\)/);
    assert.match(state2, /Annual <span className="text-\[#EF6C33\] ml-1">save 10%<\/span>/);
    for (const k of PICKER_ORDER) assert.match(pickerAddOns(k, CATS).at(-1), /Yearly saves 10%/, `${k}: the picker says where Yearly is`);
  }],
  ["Promo code (Have a promo code?) sent as coupon_code", "kept", () => {
    assert.match(state2, /Have a promo code\?/);
    assert.match(page, /coupon_code: trimmedCoupon/);
  }],
  ["Checkout through the cart (createSignupCartCheckout)", "kept", () => {
    assert.match(page, /await createSignupCartCheckout\(/);
    assert.match(state2, /Continue to checkout \(\$\{pendingCart\.length\} items\)/);
  }],
  ["Each product's live starting price from the catalog (never a written number)", "port", () => {
    assert.deepEqual(PICKER_ORDER.map((k) => startPrice(k, CATS).sub.match(/\$[\d.,]+/)?.[0] ?? startPrice(k, CATS).big), ["$49.99", "$19.99", "$49.99", "$49.99", "$19.99", "$175.00/mo"]);
    assert.match(page, /fetchSignupCatalog\('forge_hestia', 'monthly'\)/);
    assert.match(page, /fetchPlanCatalog\('arion'\)/);
  }],
  ["Free to start (OLIVER fees apply on payments; STELLA and ARGUS no card)", "port", () => {
    assert.match(startPrice("oliver", CATS).sub, /Fees apply on payments received/);
    assert.match(startPrice("stella", CATS).sub, /No card needed/);
    assert.match(startPrice("argus", CATS).sub, /With every IDA account/);
    assert.match(picker, /data-see-fees/, "OLIVER's See fees link");
  }],
  ["Loading price… until the catalog answers", "port", () => { assert.match(picker, /'Loading price…'/); }],
  ["Each product's button into its plan step (Add to your plan)", "port", () => {
    assert.match(state1, /onSeePlans=\{\(k\) => gotoPlatform\(k\)\}/);
    for (const k of PICKER_ORDER) assert.match(seePlansWords(k), /^See all /);
    assert.match(picker, /data-pane-see-plans/);
  }],
  ["✓ In your plan: edit on a product already in the cart", "port", () => {
    assert.match(picker, /'✓ In your plan: edit'/);
    assert.match(page, /if \(cart\.some\(\(it\) => it\.product === k\)\) \{ gotoPlatform\(k\); return; \}/);
  }],
  ["FORGE sells HESTIA for Nonprofits: See HESTIA plans", "port", () => {
    assert.equal(PICKER_JOBS.forge_hestia.button, "See HESTIA plans");
    assert.match(page, /if \(k === 'argus' \|\| k === 'forge_hestia'\) \{ gotoPlatform\(k\); return; \}/);
  }],
  ["HESTIA for Nonprofits from (the catalog's lowest) on the FORGE card", "port", () => {
    assert.equal(startPrice("forge_hestia", CATS).big, "$175.00/mo");
    assert.match(startPrice("forge_hestia", CATS).sub, /HESTIA for Nonprofits/);
  }],
  ["Custom Data Solutions or IDA Visual Analytics? Book a discovery call (FORGE card, HESTIA step)", "port", () => {
    assert.match(state1, /Custom Data Solutions or IDA Visual Analytics\?\{' '\}[\s\S]*?href=\{FORGE_BOOKING_URL\}[\s\S]*?Book a discovery call/);
    assert.match(state2, /data-forge-discovery>Book a discovery call/);
    assert.match(page, /const FORGE_BOOKING_URL = 'https:\/\/book\.getida\.ai\/intelligent-analytics\/';/);
  }],
  ["Checkout canceled. Nothing was charged. (State 1 notice)", "port", () => {
    assert.match(state1, /params\.cancelled &&/);
    assert.match(state1, /Checkout canceled\. Nothing was charged\./);
  }],
  ["Product color and initial on each card", "port", () => {
    assert.match(picker, /PRODUCT_COLORS as THEME/);
    assert.match(picker, /\{j\.name\[0\]\}/);
  }],
  ["The platform's one-line tagline (old cards)", "port (reworded)", () => {
    for (const k of PICKER_ORDER) assert.ok(PICKER_JOBS[k].does && PICKER_JOBS[k].head, `${k}: heading and What it does`);
  }],
  ["No IA Consulting card (Brandon 15 Nov 2026)", "kept", () => {
    assert.doesNotMatch(lib + picker, /IA Consulting/);
  }],
  ["Today's plan step for every product (FREE / STANDARD / PRO / BUSINESS cards)", "kept", () => {
    assert.match(state2, /data-testid="arion-free-card"/);
    assert.match(state2, /arionPlans\.filter\(\(p\) => p\.key !== 'lite'\)\.map/);
    assert.match(state2, /<StellaPlanPicker/);
    assert.match(state2, /<SparkPlanPicker/);
    assert.match(state2, /\(cat\?\.plans \|\| \[\]\)\.map\(\(p\) =>/);
  }],
  ["ARION SEO add-on row (Essentials, Growth, Authority) on the plan step", "kept", () => {
    assert.match(state2, /SEO add-on \(optional\)/);
    assert.match(state2, /\[\.\.\.SIGNUP_SEO_LEVELS\]/);
  }],
  ["SPARK Leads cards and the leads slider on the plan step", "kept", () => {
    assert.match(state2, /<SparkLeadsCards/);
    assert.match(state2, /type="range"/);
  }],
  ["Every tier's card with its features, and the add-ons, reachable from the picker (his ask)", "port", () => {
    assert.deepEqual(PICKER_ORDER.map((k) => pickerTiers(k, CATS).length), [4, 4, 4, 4, 4, 3]);
    for (const k of PICKER_ORDER) assert.ok(pickerTiers(k, CATS).every((t) => t.features.length > 0), `${k}: every card lists its features`);
    assert.match(pickerAddOns("arion", CATS)[0], /^SEO add-on/);
    assert.match(pickerAddOns("spark", CATS)[0], /^Leads add-on: Leads Growth/);
    assert.match(picker, /data-pane-plans/);
  }],
  ["ARION Free: Start free opens Start your free website", "kept + port", () => {
    assert.match(state2, /onClick=\{openArionFree\}/);
    assert.match(page, /if \(k === 'arion'\) \{ setSelectedPlatform\('arion'\); openArionFree\(\); return; \}/);
  }],
  ["getida.ai links (?platform=, ?plan=, ?billing=, SPARK volume, SEO level) open the step directly", "kept", () => {
    assert.match(page, /return readSignupLink\(window\.location\.search\)\.platform;/);
    assert.match(page, /const \[params, setParams\] = useState<SignupLink>\(readParams\);/);
  }],
  ["Back to all platforms (plan step to the picker)", "kept", () => {
    assert.match(state2, /onClick=\{backToSelector\}/);
    assert.match(state2, /Back to all platforms/);
  }],
  ["Terms and Privacy Policy under Checkout", "kept", () => {
    assert.match(state2, /LEGAL_LINKS\.terms/);
    assert.match(state2, /LEGAL_LINKS\.privacy/);
  }],
  ["The Talk to IDA demo hand-off (?demo=)", "kept", () => {
    assert.match(page, /useState\(keepDemoVisitFromAddress\);/);
  }],
];

test("Gate D: every feature of the old picker and today's plan step is on the new page", async (t) => {
  for (const [feature, how, check] of PARITY) {
    await t.test(`${how}: ${feature}`, () => check());
  }
});

test("Gate D: no row is a drop without Brandon's yes, and the list covers the brief's named features", () => {
  assert.ok(PARITY.every(([, how]) => !/^drop/.test(how)));
  const names = PARITY.map(([f]) => f).join(" | ");
  for (const w of ["Sign in", "Cart", "Bundle", "Monthly / Annual", "Promo code", "Checkout", "HESTIA", "Book a discovery call", "SEO add-on", "FREE / STANDARD / PRO / BUSINESS"]) {
    assert.ok(names.includes(w), `the brief names: ${w}`);
  }
});
