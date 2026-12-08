// The website builder's Brand step (Brandon approved reviews/MOCKUP_BRAND_STEP_2026-12-08.html on 8 Dec 2026,
// decisions page B2: "Approved with your picks", every recommended answer). One check per pick, plus the step's
// screens, the live preview, the phone panes, the Brand kit card and sheet, Brand kit's "Not picked yet" and Gate B.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BRAND_FONTS, MOCKUP_FONTS, NEW_FONTS, FONT_GROUPS, FONT_PAIRS, PANGRAM, BRAND_PRESETS, PRESET_KINDS, VOICES, ICON_STYLES, KIT_WORDS,
  DEFAULT_ICON_STYLE, brandFont, fontsForStep, fontStack, googleFontHref, presetKindFor, presetPool, presetsShown, notPickedYet, presetPatch,
  taglineIdeas, voiceLine, readOffer, priceWords, readableWords, wordLogoText, initials, validHex,
} from "../src/arion/build/brandChoices.ts";
import { FONT_CHOICES } from "../src/design/fonts.ts";
import { FONT_NAMES } from "../src/arion/build/buildForm.ts";
import { LOGO_CHOICES } from "../src/arion/build/logoRules.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const STEP = read("src/arion/build/BrandStep.tsx");
const WIZARD = read("src/arion/build/WebsiteBuildWizard.tsx");
const CHOICES = read("src/arion/build/brandChoices.ts");
const API = read("src/arion/build/buildApi.ts");
const NOT_PICKED = read("src/arion/build/BrandNotPicked.tsx");
const KIT_PAGE = read("src/pages/myBrand/BrandKitPage.tsx");
const HOWTO = read("src/help/howto/ai-website-build.ts");

test("decision 1: the mockup's 29 fonts in 6 groups of 5 (Handwritten 4), 12 of them new", () => {
  assert.equal(MOCKUP_FONTS.length, 29);
  const by = (g) => BRAND_FONTS.filter((f) => f.group === g).map((f) => f.name);
  assert.deepEqual(by("clean"), ["Inter", "DM Sans", "Manrope", "Work Sans", "Open Sans"]);
  assert.deepEqual(by("friendly"), ["Nunito", "Poppins", "Rubik", "Quicksand", "Lato"]);
  assert.deepEqual(by("bold"), ["Montserrat", "Oswald", "Bebas Neue", "Archivo Black", "Anton"]);
  assert.deepEqual(by("classic"), ["Playfair Display", "Merriweather", "Lora", "Libre Baskerville", "PT Serif"]);
  assert.deepEqual(by("playful"), ["Fredoka", "Baloo 2", "Bungee", "Lilita One", "Chewy"]);
  assert.deepEqual(by("hand"), ["Caveat", "Kalam", "Patrick Hand", "Permanent Marker"]);
  assert.deepEqual([...NEW_FONTS], ["Quicksand", "Archivo Black", "Anton", "Fredoka", "Baloo 2", "Bungee", "Lilita One", "Chewy", "Caveat", "Kalam", "Patrick Hand", "Permanent Marker"]);
  assert.equal(BRAND_FONTS.filter((f) => f.group !== "more" && f.inStudio).length, 17, "17 already in Design Studio");
  for (const n of NEW_FONTS) assert.equal(brandFont(n).inStudio, false, n);
  assert.deepEqual(FONT_GROUPS.map((g) => g.label), ["Suggested pairs", "Clean", "Friendly", "Bold", "Classic", "Playful", "Handwritten", "More"]);
});

test("decision 1: the 12 new fonts join Design Studio and Website Studio (one font list); all 29 are there", () => {
  const web = new Set(FONT_CHOICES.filter((f) => f.kind === "web").map((f) => f.label));
  for (const n of MOCKUP_FONTS) assert.ok(web.has(n), `Design Studio has ${n}`);
  for (const n of NEW_FONTS) assert.equal(FONT_CHOICES.find((f) => f.label === n).value, `'${n}', sans-serif`);
  assert.match(read("src/design/fonts.ts"), /Web only: their files are not bundled for pictures and PDFs/);
  // Exports: no file for the new ones (render/kitFonts.ts keeps its 12 bundled families; the kit's stack is the fallback).
  const kitFonts = read("src/render/kitFonts.ts");
  for (const n of NEW_FONTS) assert.doesNotMatch(kitFonts, new RegExp(`"${n}":`), `${n} is web only`);
});

test("decision 10: display fonts are headings only; one font stylesheet per family (a bad one breaks only itself)", () => {
  assert.deepEqual(BRAND_FONTS.filter((f) => f.headingsOnly).map((f) => f.name), ["Bebas Neue", "Archivo Black", "Anton", "Bungee", "Lilita One", "Chewy", "Caveat", "Permanent Marker"]);
  assert.match(STEP, /const disabled = fontTarget === 'text' && !!fo\.headingsOnly;/);
  assert.match(STEP, /Fonts marked Headings only are greyed out for text: they are hard to read in long paragraphs\./);
  assert.equal(googleFontHref("Anton"), "https://fonts.googleapis.com/css2?family=Anton&display=swap");
  assert.equal(googleFontHref("Baloo 2"), "https://fonts.googleapis.com/css2?family=Baloo+2:wght@400;700&display=swap");
  assert.equal(googleFontHref("Georgia"), null, "on every computer: nothing to load");
  assert.equal(fontStack("Lora"), "'Lora', Georgia, serif");
  assert.equal(fontStack("Caveat"), "'Caveat', cursive");
});

test("decision 9: the lazy fox line, plus a box to type their own words", () => {
  assert.equal(PANGRAM, "The quick brown fox jumps over the lazy dog");
  assert.match(STEP, /Sample words\s*<input className=\{input\} value=\{sample\} maxLength=\{80\} data-testid="brand-sample"/);
  assert.match(STEP, /\{sample \|\| PANGRAM\}/);
  assert.equal(FONT_PAIRS.length, 6);
  for (const p of FONT_PAIRS) { assert.ok(brandFont(p.head), p.head); assert.ok(brandFont(p.text) && !brandFont(p.text).headingsOnly, p.text); }
});

test("decisions 2 and 3: 3 brands at a time, Shuffle as often as they like (curated sets, no AI call)", () => {
  for (const [kind, list] of Object.entries(BRAND_PRESETS)) {
    assert.equal(list.length, 6, kind);
    for (const p of list) {
      for (const k of ["primary", "secondary", "accent"]) assert.ok(validHex(p.colors[k]), `${p.id} ${k}`);
      assert.ok(brandFont(p.head) && brandFont(p.text), `${p.id} fonts in the list`);
      assert.ok(!brandFont(p.text).headingsOnly, `${p.id}: its text font is not a display font`);
      assert.ok(["friendly", "expert", "bold"].includes(p.voice) && ["none", "line", "filled", "hand"].includes(p.icons), p.id);
      assert.doesNotMatch(`${p.name} ${p.why}`, /—|\$/);
    }
  }
  const ids = Object.values(BRAND_PRESETS).flat().map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length, "unique ids");
  // The mockup's six, for a games business.
  assert.deepEqual(BRAND_PRESETS.games.map((p) => p.name), ["Tabletop workshop", "Game night", "Rulebook classic", "Bright pieces", "Sketchbook", "Arcade box"]);
  const pool = presetPool("games");
  assert.equal(pool.length, 12);
  const seen = new Set();
  for (let n = 0; n < 50; n++) { const s = presetsShown(pool, n); assert.equal(s.length, 3); s.forEach((p) => seen.add(p.id)); }
  assert.equal(seen.size, 12, "Shuffle goes round every set, again and again");
  assert.notDeepEqual(presetsShown(pool, 0), presetsShown(pool, 1));
  assert.match(STEP, /Shuffle: 3 more/);
  assert.match(STEP, /IDA made 3 brands for you/);
  assert.doesNotMatch(STEP + CHOICES, /api\.(interview|logoWrite|logoPicture)\(/, "IDA's picks make no AI call");
});

test("IDA's picks follow the kind of business and the owner's own words", () => {
  assert.equal(presetKindFor({ industry: "Board game mods" }), "games");
  assert.equal(presetKindFor({ kind: "trades_field_service", industry: "" }), "trades");
  assert.equal(presetKindFor({ kind: "store_shop", industry: "tabletop game store" }), "games", "the owner's words first");
  assert.equal(presetKindFor({ industry: "", services: ["Teeth cleaning"], kind: "clinic_practice" }), "clinic");
  assert.equal(presetKindFor({}), "general");
  for (const k of PRESET_KINDS) assert.equal(BRAND_PRESETS[k.id].length, 6, k.id);
  assert.deepEqual(presetPatch(BRAND_PRESETS.games[0]), { colors: { primary: "#2F4B3A", secondary: "#F1E9DA", accent: "#D9822B" }, fonts: { heading: "Archivo Black", body: "Work Sans" }, voice: "expert", iconStyle: "line", wordLogoUpper: true });
});

test("decision 8: Skip for now uses IDA's first pick and is marked Not picked yet (decide with nothing picked too)", () => {
  assert.equal(notPickedYet({ start: "skip" }), true);
  assert.equal(notPickedYet({ start: "decide", presetId: null }), true);
  assert.equal(notPickedYet({ start: "decide", presetId: "games-night" }), false);
  assert.equal(notPickedYet({ start: "have" }), false);
  assert.match(STEP, /applyPreset\(pool\[0\], false, 'skip'\);/);
  assert.match(STEP, /In Brand kit it is marked "Not picked yet"\./);
  assert.match(STEP, /Let IDA decide instead/);
  assert.match(STEP, /I have a brand after all/);
  // Brand kit shows the mark, with Keep this as my brand.
  assert.match(KIT_PAGE, /<BrandNotPicked \/>/);
  assert.match(NOT_PICKED, /tag: 'Not picked yet'/);
  assert.match(NOT_PICKED, /keep: 'Keep this as my brand'/);
  assert.match(NOT_PICKED, /api\.brandStatus\(\)/);
  assert.match(NOT_PICKED, /api\.brandPicked\(\)/);
  assert.match(API, /brandStatus: \(\) => t<\{ notPickedYet: boolean; presetName: string \| null \}>\('\/brand-status'\)/);
});

test("decision 6 and 7: voices Friendly / Expert / Bold; icon style optional, Line by default", () => {
  assert.deepEqual(VOICES.map((v) => v.name), ["Friendly", "Expert", "Bold"]);
  assert.deepEqual(ICON_STYLES.map((v) => v.name), ["None", "Line", "Filled", "Hand-drawn"]);
  assert.equal(DEFAULT_ICON_STYLE, "line");
  assert.match(STEP, /Icon style \(optional\)/);
  assert.match(STEP, /How your site, emails and posts sound when IDA writes them\./);
  // The sample lines say only the owner's name and what they do.
  assert.equal(voiceLine("expert", "Your Business", "Lawn care"), "Your Business offers lawn care. Here is what to expect and how it works.");
  assert.match(voiceLine("friendly", "Your Business", ""), /^Hi, we're Your Business\./);
});

test("taglines: the Business Profile's one line, with ideas made only from the owner's own words", () => {
  const ideas = taglineIdeas({ name: "Your Business", industry: "lawn care", services: ["Mowing", "Edging", "Leaf removal"], cities: ["Springfield"] });
  assert.deepEqual(ideas, ["Lawn care in Springfield", "Mowing, Edging and Leaf removal", "Your Business: lawn care"]);
  const words = new Set("your business lawn care in springfield mowing edging and leaf removal :,".split(/[\s]+/));
  for (const t of ideas) for (const w of t.toLowerCase().replace(/[:,]/g, " ").split(/\s+/).filter(Boolean)) assert.ok(words.has(w), `"${w}" came from the owner`);
  assert.deepEqual(taglineIdeas({}), []);
  assert.match(WIZARD, /setTagline=\{\(t\) => setB\(\{ tagline: t \}\)\}/);
  assert.match(STEP, /The same line as "One line about you" on the first step\./);
});

test("the step: three starts, the tabs, the colors check, the word logo, decision 11 (the free word logo is enough)", () => {
  for (const id of ["have", "decide", "skip"]) assert.match(STEP, new RegExp(`id: '${id}'`));
  assert.match(STEP, /title: 'I have a brand'/);
  assert.match(STEP, /title: 'We are brand new: decide for me'/);
  assert.match(STEP, /title: 'Skip for now'/);
  assert.match(STEP, /\{ id: 'logo', label: 'Logo' \}, \{ id: 'colors', label: 'Colors' \}, \{ id: 'fonts', label: 'Fonts' \}, \{ id: 'more', label: 'More branding' \}/);
  assert.match(STEP, /mode === 'decide' \? \[\{ id: 'picks' as Tab, label: "IDA's picks" \}\]/);
  assert.equal(readableWords({ primary: "#1E3A8A", secondary: "#FFFFFF", accent: "#1D4ED8" }).ok, true);
  assert.match(readableWords({ primary: "#1E3A8A", accent: "#777777" }).text, /Button text is hard to read on this Accent color\./);
  assert.match(readableWords({ primary: "#777777", accent: "#111827" }).text, /Homepage text is hard to read/);
  assert.deepEqual(LOGO_CHOICES.map((c) => c.id), ["upload", "word", "make"]);
  assert.equal(wordLogoText("Your Business", true), "YOUR BUSINESS");
  assert.match(STEP, /ALL CAPITALS/);
  // Nothing new blocks Next: the brand step's problems are the colors only, as before.
  assert.match(read("src/arion/build/buildForm.ts"), /if \(step === 'brand'\) \{\n    if \(!HEX\.test\(s\.brand\.colors\.primary \|\| ''\)\) out\.push\('Pick your main color\.'\);/);
});

test("the live preview names the fonts in use (the mockup's fix) and updates from the picks; phone Edit / Preview panes", () => {
  assert.match(STEP, /data-preview-fonts[^>]*>Headings: <span style=\{\{ fontFamily: fontStack\(head\) \}\}>\{head\}<\/span> · Text: \{text\}<\/p>/);
  assert.match(STEP, /Your site, live preview/);
  assert.match(STEP, /<div className="flex gap-1 md:hidden" role="group" aria-label="Edit or preview">/);
  assert.match(STEP, />Preview my site</);
  assert.match(STEP, /className=\{view === 'preview' \? 'hidden md:block' : ''\} data-testid="brand-edit"/);
  assert.match(STEP, /\$\{view === 'edit' \? 'hidden md:block' : ''\}/);
  assert.match(STEP, /Starter look until you choose/);
  assert.match(STEP, /Showing IDA's first option/);
  // Generic placeholders, no made-up business.
  assert.match(WIZARD, /address\.domain \|\| 'yourbusiness\.com'/);
  assert.doesNotMatch(STEP + CHOICES, /IA Game Lab|gamelab/);
});

test("decisions 4 and 5: the Brand kit card under IDA's picks and on the Logo tab, with Not now; the locked tile stays", () => {
  const picks = STEP.slice(STEP.indexOf("const panePicks"), STEP.indexOf("const wordCard"));
  const logo = STEP.slice(STEP.indexOf("const paneLogo"), STEP.indexOf("const readable ="));
  assert.match(picks, /\{kitCard\}/);
  assert.match(logo, /\{kitCard\}/);
  assert.equal(KIT_WORDS.title, "Want a picture logo?");
  assert.equal(KIT_WORDS.see, "See what is in it");
  assert.equal(KIT_WORDS.notNow, "Not now");
  assert.equal(KIT_WORDS.enough, "Your free brand above is complete without it.");
  assert.match(STEP, /data-testid="brand-kit-sheet"/);
  assert.match(STEP, /onKeyDown=\{\(e\) => \{ if \(e\.key === 'Escape'\) setKitOpen\(false\); \}\}/);
  // The locked "make one here" tile is untouched; on the free plan the card is the way to a picture logo.
  assert.match(read("src/arion/build/LogoStep.tsx"), /const locked = c\.id === 'make' && !opens;/);
  assert.match(STEP, /On the free plan, the Brand kit below gives you 3 picture logos\./);
});

test("the Brand kit purchase: the server's offer; Coming soon records interest (the waitlist); for sale opens checkout", () => {
  // 8 Dec 2026 (the purchase finished, test/brand-kit-sale-1208): the offer carries the kit (null until it is theirs).
  assert.deepEqual(readOffer({ state: "for_sale", priceCents: 999 }), { state: "for_sale", priceCents: 999, kit: null });
  assert.deepEqual(readOffer(null), { state: "coming_soon", priceCents: null, kit: null });
  assert.deepEqual(readOffer({ state: "free!", priceCents: -1 }), { state: "coming_soon", priceCents: null, kit: null });
  assert.equal(priceWords(999), "$9.99");
  assert.match(API, /brandKit: \(\) => t<BrandKitOfferView>\('\/brand-kit'\)/);
  assert.match(API, /brandKitCheckout: \(\) => t<\{ checkoutUrl: string \| null \}>\('\/brand-kit\/checkout', \{ method: 'POST'/);
  assert.match(STEP, /api\.brandKit\(\)\.then\(\(o\) => \{\s+if \(cancelled\) return;\s+const next = readOffer\(o\);\s+setOffer\(next\);/);
  assert.match(STEP, /else setOffer\(COMING_SOON_OFFER\);/);
  assert.match(STEP, /submitWaitlist\(\{ product: 'my_brand'/);
  assert.match(STEP, /data-testid="brand-kit-coming-soon">\{KIT_WORDS\.comingSoon\}/);
  assert.match(STEP, /if \(r\.checkoutUrl\) window\.location\.assign\(r\.checkoutUrl\);/);
  assert.match(WIZARD, /showKit=\{path === 'self_serve'\}/);
  assert.equal(initials("Your Business"), "YB");
});

test("Gate B: the How To covers the Brand step and the Brand kit card, with no price in it", () => {
  assert.match(HOWTO, /heading: "Steps: your brand \(colors, fonts and logo\)"/);
  assert.match(HOWTO, /heading: "The Brand kit card"/);
  const brandPart = HOWTO.slice(HOWTO.indexOf('heading: "Steps: your brand'), HOWTO.indexOf('heading: "Steps: the Shop and your products"'));
  assert.doesNotMatch(brandPart, /\$\d/);
  assert.doesNotMatch(brandPart, /—/);
  // The help index is rebuilt from the topics (scripts/gen-help-index.mjs): this topic's entry matches it.
  const index = JSON.parse(read("src/help/helpIndex.json"));
  const entry = index.entries.find((e) => e.id === "topic:ai-website-build");
  assert.ok(entry, "the How To is in the help index");
  // The Tour's B. Brand stop says what the step now holds.
  assert.match(read("src/journeys/content/websiteBuild.ts"), /Start from I have a brand, We are brand new: decide for me \(IDA makes 3 brands from your interview; Shuffle for more\) or Skip for now\./);
});

test("no em dashes on the new screens", () => {
  for (const src of [STEP, CHOICES, NOT_PICKED]) assert.doesNotMatch(src.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""), /—/);
});

test("fontsForStep keeps a server font the step does not list (in More)", () => {
  const list = fontsForStep([{ value: "Inter" }, { value: "Some Kit Font" }], ["Another Font"]);
  assert.equal(list.length, BRAND_FONTS.length + 2);
  assert.deepEqual(list.slice(-2).map((f) => [f.name, f.group]), [["Some Kit Font", "more"], ["Another Font", "more"]]);
  assert.deepEqual(FONT_NAMES, BRAND_FONTS.map((f) => f.name));
});
