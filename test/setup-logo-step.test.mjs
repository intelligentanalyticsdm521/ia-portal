// test/setup-logo-step.test.mjs — setup step B, "Your logo" (Brandon's
// approved mockup, 6 Nov 2026: "pass, show it locked with the upgrade link").
// The logo web-address box is gone; three choices take its place: Upload my
// logo (Media Library + the Brand kit's logo, preview on light and dark, "Use
// my logo's colors"), I don't have one: make one here (Media Studio's logo
// editor and starters inside setup, Ask ARGUS, "Use this logo", back to
// setup with "Your logo is set" + Change it), Skip for now. Without Creative
// Studio (Lite, Standard) "make one here" is LOCKED with "Comes with ARION Pro
// (Creative Studio: Media, Social and Canvas Studio)" and an upgrade link;
// an UNDECIDED plan is locked too.
//
// MUTATION (run by hand 6 Nov 2026): makeOneOpens returning `allowed !== false`
// (undecided opens) turns "undecided is locked" RED; LogoStep drawing the make
// choice without the lock turns "the locked choice" RED; restored, GREEN.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  makeOneOpens, lockedWords, upgradeHref, safeReturn, fileProblem, paletteFromPixels, colorsFromLogo, setupKit, svgDataUrl, LOGO_CHOICES,
} from "../src/arion/build/logoRules.ts";
import { sessionTransport, tenantTransport, buildApi } from "../src/arion/build/buildApi.ts";
import { mediaStudioTemplates } from "../src/design/studioTemplates.ts";
import { LUMEN_ASK_KEYS } from "../src/design/askArgus.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const STEP = read("src/arion/build/LogoStep.tsx");
const WIZARD = read("src/arion/build/WebsiteBuildWizard.tsx");

test("step B: the web-address box is gone; the three choices, in the mockup's order and words", () => {
  assert.doesNotMatch(WIZARD, /The address of your logo/);
  assert.doesNotMatch(WIZARD, /mediaStudioHref/);
  // The Brand step (MOCKUP_BRAND_STEP_2026-12-08, approved 8 Dec 2026) holds the logo in its Logo tab, and names
  // "Skip for now" for what it is: "Use my name as a word logo", between upload and make one here.
  assert.match(read("src/arion/build/BrandStep.tsx"), /<LogoStep api=\{api\} brand=\{brand\} setBrand=\{setBrand\}/);
  assert.match(WIZARD, /<BrandStep api=\{api\} brand=\{brand\} setBrand=\{setBr\}/);
  assert.deepEqual(LOGO_CHOICES.map((c) => [c.id, c.title]), [
    ["upload", "Upload my logo"],
    ["word", "Use my name as a word logo"],
    ["make", "I don't have one: make one here"],
  ]);
  for (const id of ["upload", "word", "make"]) assert.match(STEP, /data-testid=\{`build-logo-\$\{c\.id\}`\}/, id);
  assert.match(STEP, /Your logo is set\./);
  assert.match(STEP, />Change it</);
  assert.match(STEP, /Use my logo's colors/);
  assert.match(STEP, /on light/);
  assert.match(STEP, /on dark/);
});

test("only a decided yes opens the logo editor: Lite and Standard are locked, and undecided is locked", () => {
  assert.equal(makeOneOpens({ key: "my_brand_assets", allowed: true, needs: null }), true);
  assert.equal(makeOneOpens({ key: "my_brand_assets", allowed: false, needs: "ARION Pro" }), false);
  assert.equal(makeOneOpens({ key: "my_brand_assets", allowed: null, needs: "ARION Pro" }), false, "undecided = locked");
  assert.equal(makeOneOpens(null), false, "no answer = locked");
  assert.equal(makeOneOpens(undefined), false);
});

test("the locked choice: the plan words, a lock and the upgrade link that opens the plan change and comes back", () => {
  assert.equal(lockedWords({ key: "my_brand_assets", allowed: false, needs: "ARION Standard" }), "Comes with ARION Standard (Media Studio).");
  assert.equal(lockedWords(null), "Comes with ARION Standard (Media Studio).", "10 Nov 2026: Media Studio is Standard and up");
  assert.match(STEP, /const locked = c\.id === 'make' && !opens;/);
  assert.match(STEP, /const opens = makeOneOpens\(cs\);/);
  assert.match(STEP, /data-testid="build-logo-upgrade" href=\{upgradeHref\(/);
  assert.match(STEP, /target="_blank"/);
  assert.equal(upgradeHref("/pricing/onboarding?session_id=cs_1"), "/app/settings/plan-pricing?return=%2Fpricing%2Fonboarding%3Fsession_id%3Dcs_1");
  // Only a path on this site is carried back.
  assert.equal(safeReturn("//evil.example/x"), null);
  assert.equal(safeReturn("https://evil.example"), null);
  assert.equal(safeReturn("/\\evil.example"), null);
  assert.equal(upgradeHref("https://evil.example"), "/app/settings/plan-pricing");
  // Back from the plan change, the plan is asked again.
  assert.match(STEP, /api\.logoPlan\(\)/);
  assert.match(STEP, /addEventListener\('focus'/);
});

test("the plan page says Back to setup when it was opened from setup", () => {
  const plan = read("src/pages/settings/SettingsRoutes.tsx");
  assert.match(plan, /safeReturn\(new URLSearchParams\(window\.location\.search\)\.get\('return'\)\)/);
  assert.match(plan, /data-testid="plan-back-to-setup"/);
  assert.match(plan, />Back to setup</);
  assert.match(plan, /window\.opener\.focus\(\); window\.close\(\)/);
});

test("make one here: Media Studio's own logo editor and starters, in the business's name, colors and fonts", () => {
  const starters = mediaStudioTemplates([], "Summit Lawn").filter((t) => t.categories.includes("Logos"));
  assert.deepEqual(starters.map((t) => t.name), ["Monogram logo", "Wordmark logo", "Emblem logo", "Badge logo", "Mark beside the name logo"]);
  assert.match(JSON.stringify(starters[1].site()), /Summit Lawn/, "the name is already in it");
  assert.match(STEP, /<StudioTemplatePicker kind="media" templates=\{logoTemplates\}/);
  assert.match(STEP, /onBlank=\{\(\) => startFrom\(null\)\}/, "Blank");
  assert.match(STEP, /mode="logo"/);
  assert.match(STEP, /backLabel="Back to setup"/);
  assert.match(STEP, /'Use this logo'/);
  assert.match(STEP, /askSource=\{askSource\}/);
  assert.match(STEP, /askFeatures=\{askFeatures\}/);
  const kit = setupKit({ colors: { primary: "#14532D", secondary: "#F59E0B", accent: null }, fonts: { heading: "Montserrat", body: "Inter" }, fontChoices: [{ value: "Montserrat", label: "Montserrat" }] });
  assert.deepEqual(kit.colours, { primary: "#14532D", secondary: "#F59E0B", accent: "#F59E0B", text: "#111827", background: "#FFFFFF" });
  assert.equal(kit.fonts.heading, "Montserrat");
  assert.equal(kit.fonts.catalog[0].value, "Montserrat");
  // Ask ARGUS in the editor is judged on the same keys as every studio.
  assert.match(STEP, /keys: \{ write: \['my_brand_write_assist'\], picture: \['my_brand_image_studio'\] \}/);
  assert.deepEqual(LUMEN_ASK_KEYS.write, ["my_brand_write_assist"]);
});

test("the builder takes the setup's words and plan answer: Back to setup, and Ask ARGUS's own answer", () => {
  const b = read("src/design/ui/DesignBuilder.tsx");
  assert.match(b, /backLabel\?: string;/);
  assert.match(b, /askFeatures\?: FeatureMap \| null;/);
  assert.match(b, /const askFeatures = props\.askFeatures !== undefined \? props\.askFeatures : gate\.features;/);
  assert.match(b, /← \{backLabel \?\? "Back"\}/);
});

test("Use this logo keeps the primary version as SVG, made: true; an upload keeps the file, made: false", () => {
  assert.match(STEP, /sets\.find\(\(s\) => s\.version === 'primary'\)/);
  assert.match(STEP, /keep\(svgDataUrl\(svg\), 'logo\.svg', true\)/);
  assert.match(STEP, /keep\(await readFile\(f\), f\.name, false\)/);
  assert.match(STEP, /setBrand\(\{ logoUrl: r\.logoUrl \}\)/);
  const url = svgDataUrl("<svg xmlns='http://www.w3.org/2000/svg'><text>Café</text></svg>");
  assert.match(url, /^data:image\/svg\+xml;base64,/);
  assert.equal(Buffer.from(url.split(",")[1], "base64").toString("utf8"), "<svg xmlns='http://www.w3.org/2000/svg'><text>Café</text></svg>");
});

test("the upload takes a PNG, JPG or SVG up to 15 MB, in plain words", () => {
  assert.equal(fileProblem(null), "Pick your logo file first.");
  assert.equal(fileProblem({ type: "application/pdf", size: 10 }), "Use a PNG, JPG or SVG file.");
  assert.equal(fileProblem({ type: "image/png", size: 16 * 1024 * 1024 }), "That file is too big (15 MB at most).");
  for (const type of ["image/png", "image/jpeg", "image/svg+xml"]) assert.equal(fileProblem({ type, size: 1000 }), null, type);
});

test("Use my logo's colors: the logo's main colors, most used first; white, black, grey and see-through left out", () => {
  const px = [];
  const put = (r, g, b, a, n) => { for (let i = 0; i < n; i++) px.push(r, g, b, a); };
  put(255, 255, 255, 255, 500); // white background
  put(20, 83, 45, 255, 300);    // green
  put(245, 158, 11, 255, 120);  // gold
  put(0, 0, 0, 0, 400);         // see-through
  put(128, 128, 128, 255, 200); // grey
  put(22, 85, 47, 255, 50);     // the same green
  put(37, 99, 235, 255, 40);    // blue
  const palette = paletteFromPixels(px, 3);
  assert.equal(palette.length, 3);
  assert.equal(palette[1], "#F59E0B");
  assert.match(palette[0], /^#1[45]5[35]2[DEF]$/);
  assert.equal(palette[2], "#2563EB");
  assert.deepEqual(colorsFromLogo(["#111111"], { primary: "#000000", secondary: "#222222", accent: null }), { primary: "#111111", secondary: "#222222", accent: null });
});

test("the calls: through the signup session and signed in, the same paths", async () => {
  const sent = [];
  const fake = async (url, init) => { sent.push([url, init.method, init.body ? JSON.parse(init.body) : null]); return new Response(JSON.stringify({ data: { ok: true } }), { status: 200 }); };
  const s = buildApi(sessionTransport("cs_test_1", fake, "http://arion"));
  await s.logoPlan();
  await s.keepLogo("data:image/png;base64,AAAA", "summit.png", false);
  await s.keepLogo("data:image/svg+xml;base64,BBBB", "logo.svg", true);
  await s.logoWrite("a tagline", "Summit Lawn");
  await s.logoPicture("a leaf mark");
  assert.deepEqual(sent.map((x) => [x[0], x[1]]), [
    ["http://arion/onboarding/build/logo/plan?session_id=cs_test_1", "GET"],
    ["http://arion/onboarding/build/logo", "POST"],
    ["http://arion/onboarding/build/logo", "POST"],
    ["http://arion/onboarding/build/logo/ask", "POST"],
    ["http://arion/onboarding/build/logo/ask", "POST"],
  ]);
  assert.deepEqual(sent[1][2], { data: "data:image/png;base64,AAAA", filename: "summit.png", made: false, session_id: "cs_test_1" });
  assert.equal(sent[2][2].made, true);
  assert.deepEqual(sent[3][2], { action: "write", prompt: "a tagline", current: "Summit Lawn", session_id: "cs_test_1" });
  assert.equal(sent[4][2].action, "picture");
  const t = buildApi(tenantTransport({ getToken: async () => "tok", tenantId: "t1" }, fake, "http://arion"));
  await t.keepLogo("data:image/png;base64,AAAA", "x.png", false);
  assert.equal(sent.at(-1)[0], "http://arion/arion/website-build/logo");
});

test("plain words on screen: no em dashes, no 'tenant'", () => {
  const strings = (src) => [...src.matchAll(/>([^<>{}]+)</g), ...src.matchAll(/'([^'\n]{6,})'/g)].map((m) => m[1]);
  for (const s of [...strings(STEP), ...LOGO_CHOICES.flatMap((c) => [c.title, c.sub])]) {
    assert.doesNotMatch(s, /—/, s);
    assert.doesNotMatch(s, /\btenant\b/i, s);
  }
});
