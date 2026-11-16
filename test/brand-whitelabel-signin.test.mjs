// test/brand-whitelabel-signin.test.mjs: THE IDA BRAND SWITCH and THE SIGN-IN
// WHITE LABEL (T18, Brandon 11 Nov 2026).
//
// "I'll still use my Intelligent Analytics white label agency for my portal but
// I won't white label the products and platforms. Only things that I'll white
// label will be the colors of the portal login."
//
// One setting, VITE_BRAND_DEFAULT, is the switch:
//   OFF (ia / unset, held for the 12 Nov release): exactly the 10 Nov rule,
//       each address wears its own brand everywhere.
//   ON  (ida): the app is IDA on every address; only the sign-in page wears
//       the address's white label (IA on the IA address).
// Pins: both switch states on both addresses (and an unlisted one), the
// sign-in look, product colors under both, the sign-up stamp, the white
// label as data (a new agency needs one record and one host line), and the
// two sign-in screens reading only from SIGN_IN.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import {
  BRAND_HOSTS, IA_BRAND, IDA_BRAND, IDA_COLORS, IDA_THEME, SIGN_IN, SIGN_IN_WHITE_LABELS, WHITE_LABEL_KEY,
  ADDRESS_BRAND_KEY, BRAND_KEY, IDA_SWITCH_ON, addressBrandKeyForHost, brandColorFor, brandForKey,
  brandKeyForHost, idaSwitchOn, signInLookFor, themeForKey, whiteLabelKeyForHost,
} from "../src/config/brand.ts";
import { applyBrandChrome } from "../src/lib/brandChrome.ts";
import { PRODUCT_COLORS } from "../src/config/productTheme.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8").replace(/\r\n/g, "\n");

const IA_HOST = "portal.intelligentanalyticsdm.com";
const IDA_HOST = "portal.getida.ai";
const UNLISTED = "green-mud-0d1055e10.azurestaticapps.net";
const OFF = { VITE_BRAND_DEFAULT: "ia" };
const ON = { VITE_BRAND_DEFAULT: "ida" };

// Today's sign-in page on each address, written out.
const IA_SIGN_IN = {
  whiteLabelKey: "ia",
  name: "Intelligent Analytics",
  logo: "/ia-logo-i6-horizontal.svg",
  logoSmall: "/ia-logo-i6-horizontal.svg",
  primary: "#EF6C33",
  primaryHover: "#D95D27",
  look: SIGN_IN_WHITE_LABELS.ia.look,
  contact: SIGN_IN_WHITE_LABELS.ia.contact,
};
// Brandon 15 Nov 2026: "It's not branded to actual IDA AI and doesn't use the HD logo": the name is IDA AI,
// the logo the HD hologram, the page IDA AI's Midnight look.
const IDA_SIGN_IN = {
  whiteLabelKey: "ida",
  name: "IDA AI",
  logo: "/ida-logo-hd-400.webp",
  logoSmall: "/ida-logo-hd-400.webp",
  primary: "#8B3DFF",
  primaryHover: "#7A36E0",
  look: SIGN_IN_WHITE_LABELS.ida.look,
  contact: SIGN_IN_WHITE_LABELS.ida.contact,
};

/** Everything one page load decides, for a host and a settings bag. */
function pageFor(host, env) {
  const app = brandKeyForHost(host, env, "VITE_");
  const brand = brandForKey(app, env, "VITE_");
  return {
    app,
    address: addressBrandKeyForHost(host, env, "VITE_"),
    whiteLabel: whiteLabelKeyForHost(host, env, "VITE_"),
    brand,
    theme: themeForKey(app),
    signIn: { ...signInLookFor(whiteLabelKeyForHost(host, env, "VITE_"), brand) },
  };
}

test("the switch is VITE_BRAND_DEFAULT=ida, and nothing else", () => {
  assert.equal(idaSwitchOn(ON, "VITE_"), true);
  assert.equal(idaSwitchOn({ VITE_BRAND_DEFAULT: " IDA " }, "VITE_"), true);
  assert.equal(idaSwitchOn(OFF, "VITE_"), false);
  assert.equal(idaSwitchOn({}, "VITE_"), false, "unset = OFF");
  assert.equal(idaSwitchOn({ VITE_BRAND_DEFAULT: "acme" }, "VITE_"), false, "not a brand = OFF");
  assert.equal(idaSwitchOn({ BRAND_DEFAULT: "ida" }, "VITE_"), false, "the Portal reads only the VITE_ setting");
  assert.equal(IDA_SWITCH_ON, false, "under node (no setting) the switch is OFF");
});

test("switch OFF, IA address: today exactly, IA everywhere, sign-in included", () => {
  const p = pageFor(IA_HOST, OFF);
  assert.equal(p.app, "ia");
  assert.equal(p.address, "ia");
  assert.equal(p.whiteLabel, "ia");
  assert.equal(p.brand, IA_BRAND);
  assert.equal(p.theme.colorMap && Object.keys(p.theme.colorMap).length, 0, "no recolor at all");
  assert.deepEqual(p.signIn, IA_SIGN_IN);
  assert.deepEqual(pageFor(IA_HOST, {}), p, "unset is the same as ia");
});

test("switch OFF, IDA address: IDA everywhere, sign-in included", () => {
  const p = pageFor(IDA_HOST, OFF);
  assert.equal(p.app, "ida");
  assert.equal(p.address, "ida");
  assert.equal(p.whiteLabel, "ida");
  assert.equal(p.theme, IDA_THEME);
  assert.deepEqual(p.signIn, IDA_SIGN_IN);
});

test("switch OFF, unlisted address and localhost: IA (the held production rule)", () => {
  for (const host of [UNLISTED, "localhost", ""]) {
    const p = pageFor(host, OFF);
    assert.equal(p.app, "ia", host);
    assert.deepEqual(p.signIn, IA_SIGN_IN, host);
  }
});

test("switch ON, IA address: the app is IDA; ONLY the sign-in page keeps IA", () => {
  const p = pageFor(IA_HOST, ON);
  assert.equal(p.app, "ida", "products, platforms, IDA, rail and top bar are IDA");
  assert.equal(p.theme, IDA_THEME, "tab title, icons and the stylesheet recolor are IDA's");
  assert.equal(p.brand.platformName, "IDA");
  assert.equal(p.brand.logoHorizontal, IDA_BRAND.logoHorizontal, "the rail / top bar logo is IDA's");
  assert.equal(p.whiteLabel, "ia", "the sign-in page wears the address's white label");
  assert.deepEqual(p.signIn, IA_SIGN_IN, "the sign-in page is today's IA sign-in page");
  assert.equal(p.address, "ia", "a sign-up here is still stamped ia");
  assert.equal(brandColorFor(p.app)("#EF6C33"), IDA_COLORS.ultraviolet, "page-code chrome colors are IDA's");
});

test("switch ON, IDA address and unlisted addresses: IDA everywhere, sign-in included", () => {
  for (const host of [IDA_HOST, UNLISTED, "localhost"]) {
    const p = pageFor(host, ON);
    assert.equal(p.app, "ida", host);
    assert.equal(p.whiteLabel, "ida", host);
    assert.equal(p.address, "ida", host);
    assert.deepEqual(p.signIn, IDA_SIGN_IN, host);
  }
});

test("the address override (VITE_BRAND_HOSTS) re-points a host for the sign-in page under both states", () => {
  const ia = { VITE_BRAND_HOSTS: "localhost=ia" };
  assert.deepEqual(pageFor("localhost", { ...ia, ...OFF }).signIn, IA_SIGN_IN);
  assert.equal(pageFor("localhost", { ...ia, ...OFF }).app, "ia");
  assert.deepEqual(pageFor("localhost", { ...ia, ...ON }).signIn, IA_SIGN_IN);
  assert.equal(pageFor("localhost", { ...ia, ...ON }).app, "ida", "switch ON: the app is IDA even on an IA-pointed host");
  const ida = { VITE_BRAND_HOSTS: "localhost=ida" };
  assert.equal(pageFor("localhost", { ...ida, ...OFF }).app, "ida");
  assert.deepEqual(pageFor("localhost", { ...ida, ...OFF }).signIn, IDA_SIGN_IN);
});

test("product colors stay product colors under both switch states on both addresses", () => {
  const products = [...new Set(Object.entries(PRODUCT_COLORS).filter(([k]) => k !== "consulting").map(([, v]) => v.toUpperCase()))];
  assert.ok(products.length >= 6);
  for (const env of [OFF, ON]) {
    for (const host of [IA_HOST, IDA_HOST]) {
      const recolor = brandColorFor(brandKeyForHost(host, env, "VITE_"));
      for (const c of products) assert.equal(recolor(c).toUpperCase(), c, `${host} ${env.VITE_BRAND_DEFAULT}: ${c}`);
    }
  }
});

test("the white label is data: every listed host names a record; every record has the sign-in shape", () => {
  for (const [host, key] of Object.entries(BRAND_HOSTS)) assert.ok(SIGN_IN_WHITE_LABELS[key], `${host} -> ${key} has a record`);
  for (const [key, wl] of Object.entries(SIGN_IN_WHITE_LABELS)) {
    assert.deepEqual(Object.keys(wl).sort(), ["colors", "contact", "logo", "logoSmall", "look", "name"], key);
    assert.match(wl.colors.primary, /^#[0-9A-F]{6}$/, `${key} primary`);
    assert.match(wl.colors.primaryHover, /^#[0-9A-F]{6}$/, `${key} hover`);
    for (const f of ["logo", "logoSmall"]) {
      if (wl[f]) assert.ok(fs.existsSync(path.join(ROOT, "public", wl[f])), `${key} ${f} ${wl[f]} exists`);
    }
  }
  assert.equal(SIGN_IN_WHITE_LABELS.ia.name, IA_BRAND.platformName);
  assert.equal(SIGN_IN_WHITE_LABELS.ida.name, "IDA AI", "the platform's own sign-in says IDA AI (brand decided 10 Nov 2026)");
  assert.equal(SIGN_IN_WHITE_LABELS.ida.look.theme, "midnight", "IDA AI signs in on Midnight");
  assert.doesNotMatch(SIGN_IN_WHITE_LABELS.ida.logo, /lockup|ida-favicon|ida-icon/, "never the old flat lockup on the IDA AI sign-in (Brandon 15 Nov)");
  assert.equal(SIGN_IN_WHITE_LABELS.ia.look.theme, "light", "IA's sign-in page is unchanged");
  assert.equal(signInLookFor("nobody", IDA_BRAND).whiteLabelKey, "ida", "an unknown key gets the platform's sign-in");
});

test("a future agency white-labels its sign-in with one record and one host line, no page change", async () => {
  // Copy brand.ts, add "acme" (no logo: it signs in under the platform's) and its address.
  let src = read("src/config/brand.ts");
  const recordAnchor = "  // The platform itself: no white label.\n";
  const hostAnchor = '  "ida.localhost": "ida",\n';
  assert.ok(src.includes(recordAnchor) && src.includes(hostAnchor), "the anchors exist");
  src = src
    .replace(recordAnchor, '  acme: Object.freeze({ name: "Acme Agency", logo: "", logoSmall: "", colors: Object.freeze({ primary: "#117755", primaryHover: "#0E6047" }) }),\n' + recordAnchor)
    .replace(hostAnchor, hostAnchor + '  "portal.acme.test": "acme",\n');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wl-agency-"));
  const file = path.join(dir, "brand.ts");
  fs.writeFileSync(file, src);
  try {
    const m = await import(pathToFileURL(file).href);
    for (const env of [OFF, ON]) {
      const app = m.brandKeyForHost("portal.acme.test", env, "VITE_");
      const look = m.signInLookFor(m.whiteLabelKeyForHost("portal.acme.test", env, "VITE_"), m.brandForKey(app, env, "VITE_"));
      assert.equal(look.whiteLabelKey, "acme");
      assert.equal(look.name, "Acme Agency");
      assert.equal(look.primary, "#117755");
      assert.equal(look.logo, m.brandForKey(app).logoLockup, "no logo of its own: the platform's");
    }
    assert.equal(m.brandKeyForHost("portal.acme.test", ON, "VITE_"), "ida", "switch ON: its app is IDA");
    assert.equal(m.addressBrandKeyForHost("portal.acme.test", OFF, "VITE_"), "ia", "not a platform brand: the platform's");
    assert.equal(m.whiteLabelKeyForHost("x.test", { VITE_BRAND_HOSTS: "x.test=acme" }, "VITE_"), "acme", "or by setting");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("the page's own values: under node the sign-in is IA's and the app is IA's (switch OFF)", () => {
  assert.equal(WHITE_LABEL_KEY, "ia");
  assert.equal(ADDRESS_BRAND_KEY, "ia");
  assert.equal(BRAND_KEY, "ia");
  assert.deepEqual({ ...SIGN_IN }, IA_SIGN_IN);
});

// The two sign-in screens read ONLY from SIGN_IN and paint with inline CSS variables.
const landing = read("src/pages/LandingPage.tsx");
const gate = read("src/app/AppGate.tsx");
const gateSignIn = gate.slice(gate.indexOf("if (!isAuthenticated) {"), gate.indexOf("if (loading) {"));

test("the welcome page takes its name, logo and colors from the address's white label", () => {
  assert.match(landing, /import \{ SIGN_IN \} from "\.\.\/config\/brand";/);
  assert.match(landing, /'--signin-primary': SIGN_IN\.primary,\n\s+'--signin-primary-hover': SIGN_IN\.primaryHover,/);
  assert.equal((landing.match(/style=\{SIGN_IN_COLORS\}/g) || []).length, 2, "the splash and the page both carry the colors");
  assert.equal((landing.match(/<img src=\{SIGN_IN\.logo\} alt=\{SIGN_IN\.name\}/g) || []).length, 2, "both logos are the white label's");
  assert.match(landing, /Welcome to \{SIGN_IN\.name\}/);
  assert.match(landing, /className=\{`[^`]*\bbg-\[var\(--signin-primary\)\][^`]*\bhover:bg-\[var\(--signin-primary-hover\)\]/, "the Sign In button");
  assert.match(landing, /\{SIGN_IN\.look\.tagline\}/, "the tagline is the white label's");
  assert.match(landing, /border-t-\[var\(--signin-primary\)\]/, "the spinner");
  assert.doesNotMatch(landing, /#EF6C33|#d95d27|ia-lockup|Intelligent Analytics|BRAND\.(logo\w*|platformName)/i, "no brand literal and no app-brand logo or name");
});

test("the sign-in prompt (AppGate) takes its logo and button color from the white label", () => {
  assert.ok(gateSignIn.length > 200, "found the sign-in prompt");
  assert.match(gateSignIn, /'--signin-primary': SIGN_IN\.primary/);
  assert.match(gateSignIn, /<img src=\{SIGN_IN\.logoSmall\} alt=\{SIGN_IN\.name\}/);
  assert.match(gateSignIn, /className="iadm-btn-primary w-fit bg-\[var\(--signin-primary\)\]"/);
  assert.doesNotMatch(gateSignIn, /#EF6C33|ia-lockup|BRAND\./i);
});

test("in the browser: the IDA recolor leaves the sign-in page's white label colors alone", () => {
  // The app stylesheet as Tailwind builds it, the IDA chrome applied (switch ON), and the
  // welcome page's inline variables for the IA white label.
  const dom = new JSDOM(read("index.html"), { url: `https://${IA_HOST}/` });
  const doc = dom.window.document;
  const css = doc.createElement("style");
  css.setAttribute("data-vite-dev-id", "src/styles/index.css");
  css.textContent = ".bg-\\[var\\(--signin-primary\\)\\] { background-color: var(--signin-primary); } .old-bg { background-color: #EF6C33; }";
  doc.head.appendChild(css);
  const look = signInLookFor(whiteLabelKeyForHost(IA_HOST, ON, "VITE_"), brandForKey("ida"));
  const page = doc.createElement("div");
  page.style.setProperty("--signin-primary", look.primary);
  page.style.setProperty("--signin-primary-hover", look.primaryHover);
  doc.body.appendChild(page);
  applyBrandChrome(doc, brandKeyForHost(IA_HOST, ON, "VITE_"), themeForKey(brandKeyForHost(IA_HOST, ON, "VITE_")));
  assert.equal(doc.title, "IDA AI", "the chrome is IDA's");
  assert.equal(page.style.getPropertyValue("--signin-primary"), "#EF6C33", "the sign-in button stays IA orange");
  assert.equal(page.style.getPropertyValue("--signin-primary-hover"), "#D95D27");
  assert.equal(css.sheet.cssRules[0].style.getPropertyValue("background-color"), "var(--signin-primary)", "the button rule reads the variable");
  assert.notEqual(css.sheet.cssRules[1].style.getPropertyValue("background-color").toUpperCase(), "#EF6C33", "a stylesheet color WOULD have turned IDA (why the sign-in page uses variables)");
});

test("held for the 12 Nov release: .env.production keeps the switch OFF and says how to flip it", () => {
  const env = read(".env.production");
  const m = /^VITE_BRAND_DEFAULT=(.*)$/m.exec(env);
  assert.ok(m);
  assert.equal(m[1].trim(), "ia", "the switch is OFF until Brandon says switch");
  assert.equal(idaSwitchOn({ VITE_BRAND_DEFAULT: m[1] }, "VITE_"), false);
  assert.match(env, /THE IDA BRAND SWITCH/, "the setting is named as the switch");
  assert.match(env, /RUNBOOK_GETIDA_GO_LIVE_2026-11-10/, "and points at the steps");
});
