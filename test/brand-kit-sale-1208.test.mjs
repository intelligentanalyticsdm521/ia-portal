// The Brand kit on the website Brand step, the Portal's half of the purchase (Brandon 8 Dec 2026: B1 "Free basics +
// $9.99 Brand kit", B2 MOCKUP_BRAND_STEP_2026-12-08 approved). The card's states: Coming soon / Add Brand kit $9.99
// (opens checkout) / back from checkout "Paid. Your Brand kit is being made." / Ready (See your Brand kit) / Included
// with your plan; the kit's 3 picture logos drawn by our own logo maker in the business's colors; Use this logo; the
// one-page brand guide as a PDF; Gate B.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readOffer, kitCardState, backFromCheckout, KIT_WORDS, priceWords } from "../src/arion/build/brandChoices.ts";
import { returnUrlWithoutKit } from "../src/arion/build/buildApi.ts";
import { kitTemplates, kitLogoSvg, kitFromBrand, iconFor, brandGuideHtml, KIND_ICONS } from "../src/arion/build/brandKitDraw.ts";
import { ICON_LIBRARY } from "../src/design/iconLibrary.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const STEP = read("src/arion/build/BrandStep.tsx");
const READY = read("src/arion/build/BrandKitReady.tsx");
const API = read("src/arion/build/buildApi.ts");
const HOWTO = read("src/help/howto/ai-website-build.ts");
// arion-api's KIT_CONTENTS (lib/websiteBuilder/brandKitSale.js), as GET /brand-kit sends it.
const KIT = { status: "ready", logos: [{ id: "badge", kind: "Badge", palette: 0, fonts: 0 }, { id: "monogram", kind: "Monogram", palette: 1, fonts: 0 }, { id: "emblem", kind: "Emblem", palette: 0, fonts: 0 }], pickedLogo: null };
const look = (n) => ICON_LIBRARY[n] ?? null;
const BRAND = { colors: { primary: "#7C3AED", secondary: "#FDF4FF", accent: "#F59E0B" }, heading: "Poppins", body: "Inter" };

test("the server's answer as the card's state: every state, and anything unreadable is Coming soon", () => {
  const cs = readOffer({ state: "coming_soon", priceCents: 999 });
  assert.equal(kitCardState(cs, null), "coming_soon");
  const sale = readOffer({ state: "for_sale", priceCents: 999, kit: null });
  assert.deepEqual(sale, { state: "for_sale", priceCents: 999, kit: null });
  assert.equal(kitCardState(sale, null), "for_sale");
  assert.equal(kitCardState(sale, "cancelled"), "for_sale", "closed checkout: Add Brand kit again, nothing charged");
  assert.equal(kitCardState(sale, "paid"), "paid_making", "back from paying before the webhook reached arion");
  const making = readOffer({ state: "purchased", priceCents: null, kit: { status: "making", logos: [] } });
  assert.equal(kitCardState(making, null), "paid_making");
  const ready = readOffer({ state: "purchased", priceCents: null, kit: { ...KIT, pickedLogo: "emblem" } });
  assert.equal(kitCardState(ready, "paid"), "ready");
  assert.deepEqual(ready.kit.logos.map((l) => l.id), ["badge", "monogram", "emblem"]);
  assert.equal(ready.kit.pickedLogo, "emblem");
  const inc = readOffer({ state: "included", priceCents: null, kit: KIT });
  assert.equal(kitCardState(inc, null), "included");
  assert.equal(kitCardState(readOffer({ state: "purchased", kit: { status: "failed" } }), null), "failed");
  assert.equal(kitCardState(readOffer({ state: "nonsense" }), "paid"), "paid_making");
  assert.equal(readOffer({ state: "purchased", kit: { status: "making", logos: KIT.logos } }).kit.logos.length, 0, "no logos until it is ready");
  assert.equal(readOffer({ state: "purchased", kit: { status: "ready", logos: [{ id: "x", kind: "Rocket" }] } }).kit.logos.length, 0, "only the kit's kinds");
  assert.equal(priceWords(999), "$9.99");
});

test("back from checkout: brand_kit=paid | cancelled is read, and the next checkout's return address drops it", () => {
  assert.equal(backFromCheckout("?session_id=free_abc&brand_kit=paid"), "paid");
  assert.equal(backFromCheckout("?brand_kit=cancelled"), "cancelled");
  assert.equal(backFromCheckout("?brand_kit=maybe"), null);
  assert.equal(backFromCheckout(""), null);
  assert.equal(returnUrlWithoutKit("http://localhost:5391/pricing/onboarding?session_id=free_abc&brand_kit=cancelled"), "http://localhost:5391/pricing/onboarding?session_id=free_abc");
  assert.equal(returnUrlWithoutKit("not a url"), "not a url");
  assert.match(API, /returnUrl: typeof window !== 'undefined' \? returnUrlWithoutKit\(window\.location\.href\) : null/);
  assert.match(API, /keepKitLogo: \(data: string, filename: string, kitLogo: string\) => t<KeptLogo & \{ kitLogo: string \}>\('\/logo', \{ method: 'POST', body: \{ data, filename, kitLogo \}/);
});

test("the 3 picture logos: our own logo maker, in the business's colors, the icon from its kind of business", () => {
  for (const [kind, icons] of Object.entries(KIND_ICONS)) for (const n of icons) assert.ok(ICON_LIBRARY[n], `${kind}: ${n} is in the icon library`);
  const who = { name: "IA Game Lab", tagline: "", kind: "games" };
  const icon = iconFor(who, (n) => !!look(n));
  assert.ok(KIND_ICONS.games.includes(icon));
  assert.equal(iconFor(who, (n) => !!look(n)), icon, "the same name draws the same icon");
  const ts = kitTemplates(KIT.logos, who, look);
  assert.deepEqual(ts.map((t) => [t.kitId, t.spec.kind]), [["badge", "Badge"], ["monogram", "Monogram"], ["emblem", "Emblem"]]);
  const svgs = ts.map((t) => kitLogoSvg(t, who.name, BRAND));
  for (const s of svgs) {
    assert.match(s, /^<svg[\s>]/);
    assert.match(s, /#7C3AED/i, "drawn in the business's main color");
  }
  assert.match(svgs[1], /#F59E0B/i, "the monogram leads with the accent");
  assert.match(svgs.join(""), /IA Game Lab|IA GAME LAB|IG/i, "the business's name or initials are on them");
  assert.equal(kitFromBrand(BRAND).fonts.heading, "Poppins");
  assert.notEqual(svgs[0], kitLogoSvg(ts[0], who.name, { ...BRAND, colors: { ...BRAND.colors, primary: "#0F766E" } }), "a color change redraws the logo");
});

test("the one-page brand guide: logo, colors, fonts, voice and tagline, printed to PDF by the browser", () => {
  const html = brandGuideHtml({ name: "IA Game Lab", logoSvg: "<svg id=\"x\"></svg>", colors: BRAND.colors, heading: "Poppins", body: "Inter", voiceName: "Friendly", voiceLine: "Warm and plain.", tagline: "Games for every table", fontHrefs: ["https://fonts.googleapis.com/css2?family=Poppins"] });
  assert.match(html, /<title>IA Game Lab brand guide<\/title>/);
  assert.match(html, /<svg id="x"><\/svg>/);
  for (const c of ["#7C3AED", "#FDF4FF", "#F59E0B"]) assert.ok(html.includes(c), c);
  assert.match(html, /Voice: Friendly/);
  assert.match(html, /Tagline: Games for every table/);
  assert.match(html, /@page\{size:letter/);
  assert.match(READY, /printHtml\(brandGuideHtml\(o\)\)/);
  assert.match(brandGuideHtml({ name: "<b>x</b>", logoSvg: "", colors: BRAND.colors, heading: "A", body: "B", voiceName: "V", voiceLine: "L", tagline: "" }), /&lt;b&gt;x&lt;\/b&gt;/);
});

test("the card on the Brand step: each state's words and buttons", () => {
  assert.equal(KIT_WORDS.paidMaking, "Paid. Your Brand kit is being made.");
  assert.equal(KIT_WORDS.readyTitle, "Your Brand kit is ready");
  assert.equal(KIT_WORDS.includedTitle, "Brand kit: included with your plan");
  assert.equal(KIT_WORDS.open, "See your Brand kit");
  assert.equal(KIT_WORDS.useLogo, "Use this logo");
  assert.equal(KIT_WORDS.cancelled, "Checkout closed. Nothing was charged.");
  for (const v of Object.values(KIT_WORDS).flat()) assert.doesNotMatch(String(v), /—/, "no em dashes");
  assert.match(STEP, /data-testid="brand-kit-paid-making">\{KIT_WORDS\.paidMaking\}/);
  assert.match(STEP, /data-testid="brand-kit-open" onClick=\{openKit\}>\{KIT_WORDS\.open\}/);
  assert.match(STEP, /data-testid="brand-kit-buy" onClick=\{\(\) => void buy\(\)\}/);
  assert.match(STEP, /data-testid="brand-kit-coming-soon">\{KIT_WORDS\.comingSoon\}/);
  assert.match(STEP, /data-testid="brand-kit-guide-pdf" onClick=\{guide\}>\{KIT_WORDS\.guidePdf\}/);
  assert.match(STEP, /back === 'cancelled' && <p role="status" className="text-xs text-slate-700" data-testid="brand-kit-cancelled">/);
  // Back from paying: ask again every 3 seconds (at most 60 times) until it is ready; then the address loses brand_kit.
  assert.match(STEP, /if \(st === 'paid_making' && tries\+\+ < 60\) timer = setTimeout\(ask, 3000\);/);
  assert.match(STEP, /u\.searchParams\.delete\('brand_kit'\); window\.history\.replaceState/);
  // Use this logo: the kit logo through arion-api (Media Library + Brand kit), then the step's logo.
  assert.match(STEP, /const r = await api\.keepKitLogo\(kitLogoData\(d\), `brand-kit-\$\{d\.id\}\.svg`, d\.id\);\s+setBrand\(\{ logoUrl: r\.logoUrl \}\);/);
  assert.match(READY, /data-testid=\{`brand-kit-use-\$\{d\.id\}`\}/);
  assert.match(READY, /data-testid=\{`brand-kit-in-use-\$\{d\.id\}`\}>\{KIT_WORDS\.inUse\}/);
  assert.doesNotMatch(READY + STEP, /logoPicture|logo\/ask/, "no AI picture call for the kit");
});

test("Gate B: the How To says how to buy, where the kit is, Use this logo and the PDF, with no price", () => {
  const part = HOWTO.slice(HOWTO.indexOf('heading: "The Brand kit card"'), HOWTO.indexOf('heading: "Steps: the Shop and your products"'));
  assert.match(part, /Paid\. Your Brand kit is being made\./);
  assert.match(part, /Your Brand kit is ready/);
  assert.match(part, /See your Brand kit/);
  assert.match(part, /Use this logo/);
  assert.match(part, /Download the brand guide \(PDF\)/);
  assert.match(part, /Checkout closed\. Nothing was charged\./);
  assert.match(part, /"i paid for the brand kit where is it"/);
  assert.doesNotMatch(part, /\$\d/);
  assert.doesNotMatch(part, /—/);
});
