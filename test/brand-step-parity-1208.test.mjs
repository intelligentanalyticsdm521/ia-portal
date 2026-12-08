// Gate D (WORK_PROCESS section 9) for the website builder's Brand step rewrite (MOCKUP_BRAND_STEP_2026-12-08, approved
// 8 Dec 2026): every feature of the step before it (read from WebsiteBuildWizard.tsx and LogoStep.tsx at review/1117)
// is still there. Each row: port (kept, where it lives now) / drop (Brandon's yes, named) / later.
//
//   Upload my logo (drop or choose a file, 15 MB, PNG/JPG/SVG/WEBP/GIF)     port: LogoStep, Logo tab
//   Logo preview on light and dark, Your logo is set, Change it            port: LogoStep
//   Use my logo's colors                                                   port: LogoStep
//   I don't have one: make one here (Media Studio), locked with See ...    port: LogoStep, unchanged (decision 5)
//   Skip for now (the name as text)                                        port: renamed "Use my name as a word logo"
//   Main / Second / Accent color: color box + hex box                      port: Colors tab, same testids
//   Use suggested colors for <kind> (with a Brand kit)                     port: Colors tab
//   Headings font and Text font (14 names, or the kit's list)              port: Fonts tab, all 14 + the kit's list;
//                                                                           drop (decision 10, his yes): display fonts
//                                                                           (Bebas Neue) are headings only
//   Pictures: stand-ins / Use my own job photos (+ address or 6 places)    port: below the panes, unchanged
//   The intro line (from your Brand kit / suggested for <kind>)            port: the step's lead line
//   Back / Next, Pick your main color                                      port: unchanged
//   The answers kept in this browser (a refresh keeps the brand)           port: the brand object, with the new choices
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fontsForStep } from "../src/arion/build/brandChoices.ts";
import { problemsFor, readDraft, emptyBusiness, blankHours } from "../src/arion/build/buildForm.ts";
import { LOGO_CHOICES } from "../src/arion/build/logoRules.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const STEP = read("src/arion/build/BrandStep.tsx");
const LOGO = read("src/arion/build/LogoStep.tsx");
const WIZARD = read("src/arion/build/WebsiteBuildWizard.tsx");
const OLD_FONTS = ["Inter", "Roboto", "Open Sans", "Lato", "Montserrat", "Poppins", "Oswald", "Bebas Neue", "Source Sans Pro", "Playfair Display", "Merriweather", "Lora", "Georgia", "Inconsolata"];

test("the logo: upload, its previews, Use my logo's colors, make one here (still locked), the name as text", () => {
  assert.match(STEP, /<LogoStep api=\{api\} brand=\{brand\} setBrand=\{setBrand\}/);
  assert.match(LOGO, /data-testid="build-logo-drop"/);
  assert.match(LOGO, /data-testid="build-logo-file"/);
  assert.match(LOGO, /Drop your logo here, or <span className=\{btn\}>Choose a file<\/span>/);
  assert.match(LOGO, /logo on light/); assert.match(LOGO, /logo on dark/);
  assert.match(LOGO, /Your logo is set\./); assert.match(LOGO, />Change it</);
  assert.match(LOGO, /Use my logo's colors/);
  assert.match(LOGO, /data-testid="build-logo-upgrade"/);
  assert.match(LOGO, /<DesignBuilder\s+mode="logo"/);
  assert.deepEqual(LOGO_CHOICES.map((c) => c.id), ["upload", "word", "make"]);
  assert.match(LOGO, /if \(c\.id === 'word'\) setBrand\(\{ logoUrl: null \}\)/, "the name as text, as Skip did");
});

test("the colors: three color boxes and their codes (same testids), and Use suggested colors with a Brand kit", () => {
  for (const k of ["primary", "secondary", "accent"]) assert.match(STEP, /data-testid=\{`build-color-\$\{k\}`\}/, k);
  assert.match(STEP, /\(\['primary', 'secondary', 'accent'\] as const\)\.map\(\(k\) => \(\s*<label/);
  assert.match(STEP, /'Main color' : k === 'secondary' \? 'Second color' : 'Accent color'/);
  assert.match(STEP, /\{brand\.hasBrand && <button type="button" className=\{`\$\{btn\} justify-self-start`\} onClick=\{\(\) => setBrand\(\{ colors: \{ \.\.\.brand\.suggested\.colors \}, fonts: \{ \.\.\.brand\.suggested\.fonts \} \}\)\}>Use suggested colors for \{brand\.suggested\.because\}<\/button>\}/);
});

test("the fonts: every font the two dropdowns offered is pickable for headings; the kit's own list is kept", () => {
  const list = fontsForStep([{ value: "Kit Only Font" }]);
  for (const n of OLD_FONTS) assert.ok(list.some((f) => f.name === n), n);
  assert.ok(list.some((f) => f.name === "Kit Only Font"), "a font the server sends that the step does not list");
  // Text: every old font but the display one (decision 10, Brandon's yes: headings only).
  const blocked = OLD_FONTS.filter((n) => list.find((f) => f.name === n).headingsOnly);
  assert.deepEqual(blocked, ["Bebas Neue"]);
  assert.match(STEP, /fonts: fontTarget === 'head' \? \{ \.\.\.brand\.fonts, heading: fo\.name \} : \{ \.\.\.brand\.fonts, body: fo\.name \}/);
  assert.match(STEP, /fontsForStep\(brand\.fontChoices, \[head, text\]\)/);
});

test("the pictures: stand-ins or my own job photos (one address, or the 6 places on a template build), below the panes", () => {
  assert.match(WIZARD, /pictures=\{\(\s*<fieldset className="grid gap-2 rounded-md border border-slate-200 p-3 text-sm">\s*<legend className="px-1 text-xs font-semibold text-slate-700">Pictures<\/legend>/);
  assert.match(WIZARD, /Let us put in stand-ins \(marked as stand-ins until you replace them\)/);
  assert.match(WIZARD, /Use my own job photos/);
  assert.match(WIZARD, /brand\.pictureChoice === 'upload' && tpl && \(\s*<div className="grid gap-2" data-testid="build-photo-slots">/);
  assert.match(WIZARD, /The address of a photo of your work \(https:\/\/\.\.\.\)/);
  assert.match(STEP, /\{pictures\}/);
});

test("the step's words, Back and Next, and what stops Next are unchanged", () => {
  assert.match(WIZARD, /'Filled in from your Brand kit, and saved back to it, so every page, email and post uses it\.'/);
  assert.match(WIZARD, /onClick=\{\(\) => go\('business'\)\}>Back<\/button><button type="button" className=\{primary\} data-testid="build-next" onClick=\{\(\) => next\('brand', 'look'\)\}>Next<\/button>/);
  const state = { business: { ...emptyBusiness(), name: "Your Business", industry: "x", services: ["One"], hours: blankHours() }, brand: { colors: { primary: "#14532D", secondary: null, accent: null }, fonts: { heading: "Fredoka", body: "Inter" } }, look: "classic", pages: ["home", "contact"], address: { kind: "free", label: "yourbusiness", domain: "" } };
  assert.deepEqual(problemsFor("brand", state), [], "a word logo and any of the fonts go on");
  assert.deepEqual(problemsFor("brand", { ...state, brand: { ...state.brand, colors: { primary: "", secondary: null, accent: null } } }), ["Pick your main color."]);
});

test("a refresh keeps the brand, with the new choices (the brand object is the draft's)", () => {
  const brand = { colors: { primary: "#14532D", secondary: "#F1F5E9", accent: "#D97706" }, fonts: { heading: "Oswald", body: "Inter" }, logoUrl: null, hasBrand: false, suggested: { colors: { primary: "#000000", secondary: null, accent: null }, fonts: { heading: "Inter", body: "Inter" }, because: "" }, start: "decide", presetId: "outdoor-field", voice: "expert", iconStyle: "line", wordLogoUpper: true, notPickedYet: false };
  const raw = JSON.stringify({ v: 1, siteId: "s1", savedAt: Date.now(), step: "brand", business: emptyBusiness(), servicesText: "", areaInput: "", brand, look: null, accentMode: "suggested", ownAccents: [], pages: [], siteType: "static", address: { kind: "free", label: "", domain: "" }, domainQuery: "", bought: null });
  const d = readDraft(raw, "s1");
  assert.deepEqual(d.brand, brand);
  assert.match(WIZARD, /if \(d\.brand\) setBrand\(d\.brand\);/);
});
