// test/portal-ia-brand-logo.test.mjs: the Portal wears Intelligent Analytics' NEW brand on the IA address,
// and the IDA address never shows IA's details (Brandon 15 Nov 2026: "our portal.intelligentanalyticsdm.com
// needs updated with the IA branding too" and "my logo needs updated in the portal.intelligentanalyticsdm.com").
//
// Pins:
//   1. IA address: the top bar logo and the sign-in logo are the locked I6 logo (the small-size cut the new
//      IA website uses), never the old node lockup; the tab icon and app icon are the I6 mark.
//   2. IDA address: the sign-in, "Access error" and start-up screens carry no intelligentanalyticsdm.com
//      address; the contact line points to Ask IDA and getida.ai's Contact page.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  BRAND_DEFAULTS, IA_BRAND, brandForKey, brandKeyForHost, signInLookFor, whiteLabelKeyForHost,
} from "../src/config/brand.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8").replace(/\r\n/g, "\n");
const pub = (p) => path.join(ROOT, "public", p);

const IA_HOST = "portal.intelligentanalyticsdm.com";
const IDA_HOSTS = ["app.getida.ai", "portal.getida.ai", "ida.localhost"];
const OFF = { VITE_BRAND_DEFAULT: "ia" };
const ON = { VITE_BRAND_DEFAULT: "ida" };

// The approved IA logo files: the IA website's source folder (rv-arion scripts/dev/ia-site/images.mjs).
const IA_LOGO_DIR = "C:/Users/brand/OneDrive/Desktop/Claude Code Session Sync/knowledge-base/sales-and-marketing/ia-brand/logo-2026-11";
const NEW_HEADER_LOGO = "/ia-logo-i6-horizontal-white.svg";
const NEW_LIGHT_LOGO = "/ia-logo-i6-horizontal.svg";
// The old IA node lockup (the six-node hub is IDA's mark now) and its node colors.
const OLD_LOGO = /ia-lockup|iadm-logo/;
const NODE_ART = /#2D9CDB|#E8472A|url\(#rg-|url\(#eg-/i;
// The I6 mark's two shapes (the I and the A's cut leg), as drawn in every I6 file.
const I6_MARK = /M11\.4,8 H16\.4 V40 H11\.4 Z|M12\.2,8 H16\.1 V40 H12\.2 Z/;

function pageFor(host, env) {
  const app = brandKeyForHost(host, env, "VITE_");
  const brand = brandForKey(app, env, "VITE_");
  return { app, brand, signIn: signInLookFor(whiteLabelKeyForHost(host, env, "VITE_"), brand) };
}

test("IA address: the top bar logo is the I6 white cut, never the old node lockup", () => {
  const p = pageFor(IA_HOST, OFF);
  assert.equal(p.app, "ia");
  assert.equal(p.brand.logoHorizontal, NEW_HEADER_LOGO, "the top bar (Core Blue) wears the white I6 cut");
  for (const f of ["logoHorizontal", "logoHorizontalOnDark", "logoLockup", "logoIcon"]) {
    assert.doesNotMatch(IA_BRAND[f], OLD_LOGO, `${f} is not the old lockup`);
    assert.ok(fs.existsSync(pub(IA_BRAND[f])), `${f}: ${IA_BRAND[f]} exists`);
  }
  const svg = fs.readFileSync(pub(NEW_HEADER_LOGO), "utf8");
  assert.match(svg, I6_MARK, "the I6 mark");
  assert.match(svg, /fill="#FFFFFF"/, "white words and mark for the Core Blue bar");
  assert.match(svg, /fill="#EF6C33"/, "Analytics. and the dot in Action Orange");
  assert.doesNotMatch(svg, NODE_ART, "no node art");
  // The top bar draws BRAND.logoHorizontal (no hard-coded logo in the header).
  assert.match(read("src/components/HeaderBar.tsx"), /<img src=\{BRAND\.logoHorizontal\} alt=\{BRAND\.platformName\}/);
  assert.doesNotMatch(read("src/components/HeaderBar.tsx"), OLD_LOGO);
});

test("IA address: the sign-in pages wear the I6 logo in the IA website's look", () => {
  for (const env of [OFF, ON]) {
    const s = pageFor(IA_HOST, env).signIn;
    assert.equal(s.whiteLabelKey, "ia");
    assert.equal(s.logo, NEW_LIGHT_LOGO);
    assert.equal(s.logoSmall, NEW_LIGHT_LOGO);
    assert.equal(s.look.text, "#0B1C24", "the IA website's Ink");
    assert.equal(s.look.link, "#0C4A60", "Core Blue links");
    assert.match(s.look.headingFont, /^Manrope/, "Manrope headings, as on the IA website");
    assert.doesNotMatch(s.look.tagline, /software/i, "IA is the consulting firm; the software is IDA AI");
    assert.doesNotMatch(s.look.tagline, /\u2014|!/, "no em dash, no exclamation mark");
  }
  const svg = fs.readFileSync(pub(NEW_LIGHT_LOGO), "utf8");
  assert.match(svg, I6_MARK);
  assert.match(svg, /fill="#0C4A60"/, "Intelligent in Core Blue");
  assert.match(svg, /fill="#EF6C33"/, "Analytics. in Action Orange");
  assert.doesNotMatch(svg, NODE_ART);
});

test("IA address: the tab icon and the app icon are the I6 mark, not the node mark", () => {
  for (const f of ["/favicon.svg", "/icon-ia.svg"]) {
    const svg = fs.readFileSync(pub(f), "utf8");
    assert.match(svg, I6_MARK, `${f} is the I6 mark`);
    assert.doesNotMatch(svg, NODE_ART, `${f} has no node art`);
  }
});

test("the IA logo and icon files are the IA website's own files, byte for byte (when the brand folder is here)", (t) => {
  if (!fs.existsSync(IA_LOGO_DIR)) return t.skip("the IA brand folder is not on this machine");
  const same = {
    "ia-logo-i6-horizontal-white.svg": "ia-logo-horizontal-white-small.svg",
    "ia-logo-i6-horizontal.svg": "ia-logo-horizontal-small.svg",
    "favicon.svg": "ia-favicon.svg",
    "favicon.ico": "favicon.ico",
    "favicon-32.png": "favicon-32.png",
    "favicon-16.png": "site-icon/site-icon-16.png",
    "icon-ia.svg": "ia-app-icon.svg",
    "icon-192.png": "ia-app-icon-192.png",
    "icon-512.png": "ia-app-icon-512.png",
    "apple-touch-icon.png": "ia-app-icon-180.png",
  };
  for (const [ours, theirs] of Object.entries(same)) {
    assert.ok(fs.readFileSync(pub(ours)).equals(fs.readFileSync(path.join(IA_LOGO_DIR, theirs))), `public/${ours} = ${theirs}`);
  }
});

test("IDA address: the contact line and Contact us carry no intelligentanalyticsdm.com address", () => {
  for (const host of IDA_HOSTS) {
    for (const env of [OFF, ON]) {
      const s = pageFor(host, env).signIn;
      assert.equal(s.whiteLabelKey, "ida", host);
      const all = JSON.stringify(s.contact);
      assert.doesNotMatch(all, /intelligentanalyticsdm|ia-dm\.com|Intelligent Analytics/i, `${host}: no IA detail`);
      assert.deepEqual(s.contact.links.map((l) => l.href), ["https://getida.ai/#ask-ida", "https://getida.ai/about/#contact"]);
      assert.equal(s.contact.newService, "https://getida.ai/about/#contact");
      // The sentence the Access error screen draws from it.
      const line = `If this continues, ${s.contact.lead} ${s.contact.links.map((l) => l.label).join(" or ")}.`;
      assert.equal(line, "If this continues, contact us through Ask IDA or the Contact page.");
    }
  }
  // IA keeps its own line exactly.
  const ia = pageFor(IA_HOST, OFF).signIn.contact;
  assert.equal(`If this continues, ${ia.lead} ${ia.links.map((l) => l.label).join(" or ")}.`, `If this continues, contact ${BRAND_DEFAULTS.contactEmail}.`);
  assert.equal(ia.links[0].href, `mailto:${BRAND_DEFAULTS.contactEmail}`);
  assert.equal(ia.newService, `mailto:${BRAND_DEFAULTS.contactEmail}?subject=New%20service%20request`);
});

test("the Access error, start-up and sign-in screens read the address's contact and name, never the app brand's IA email", () => {
  const gate = read("src/app/AppGate.tsx");
  const errorScreen = gate.slice(gate.indexOf("if (error) {"), gate.indexOf("if (!appState.bootstrap) {"));
  assert.ok(errorScreen.includes("Access error"), "found the Access error screen");
  assert.match(errorScreen, /If this continues, \{SIGN_IN\.contact\.lead\}/);
  assert.match(errorScreen, /SIGN_IN\.contact\.links\.map\(/);
  assert.doesNotMatch(errorScreen, /BRAND\.contactEmail|intelligentanalyticsdm/);
  assert.doesNotMatch(gate, /IADM Portal|IADM support/, "the gate's messages name the address's brand");
  assert.doesNotMatch(gate, /\bBRAND\.(contactEmail|supportEmail)/);
  const landing = read("src/pages/LandingPage.tsx");
  assert.match(landing, /href=\{NEW_SERVICE_HREF\}/);
  assert.match(landing, /const NEW_SERVICE_HREF = SIGN_IN\.contact\.newService;/);
  assert.doesNotMatch(landing, /BRAND\.contactEmail|intelligentanalyticsdm|mailto:/);
});
