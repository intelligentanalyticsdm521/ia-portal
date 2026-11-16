// test/brand-by-host.test.mjs — THE WEB ADDRESS DECIDES THE BRAND (Brandon,
// 10 Nov 2026): "portal.getida.ai and portal.intelligentanalyticsdm.com are the
// same app; the address decides the brand." "My current clients still login
// using portal.intelligentanalyticsdm.com and then the current branding for the
// portal will be my white label branding."
//
// Pins: each host -> the right brand; the IA white label equals today's
// defaults byte for byte and changes nothing at runtime; the IDA brand carries
// the approved name, addresses, palette and logo files; the stylesheet recolor
// maps only IA's platform colors (never a product color).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  BRAND, BRAND_DEFAULTS, BRAND_HOSTS, BRAND_KEY, BRAND_THEME, IA_BRAND, IA_THEME, IDA_BRAND, IDA_THEME,
  IDA_COLORS, IDA_PENDING_FIELDS, brandForKey, brandKeyForHost, isPortalHost, normalizeHost,
  parseBrandHosts, recolorCssValue, themeForKey,
} from "../src/config/brand.ts";
import { PRODUCT_COLORS, IA_ACTION_ORANGE, IA_CORE_BLUE } from "../src/config/productTheme.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8").replace(/\r\n/g, "\n");

// Today's values, written out (the same literal brand.test.mjs pins).
const TODAY = {
  platformName: "Intelligent Analytics",
  platformShortName: "IA",
  legalEntityName: "Intelligent Analytics",
  supportEmail: "support@intelligentanalyticsdm.com",
  contactEmail: "info@intelligentanalyticsdm.com",
  senderName: "Intelligent Analytics",
  senderDomain: "ia-dm.com",
  noReplyAddress: "noreply@ia-dm.com",
  unsubscribeAddress: "unsubscribe@ia-dm.com",
  appDomain: "ia-dm.com",
  customerAppHost: "customer.ia-dm.com",
  crewAppHost: "crew.ia-dm.com",
  bookingHost: "book.ia-dm.com",
  portalUrl: "https://portal.intelligentanalyticsdm.com",
  marketingSiteUrl: "https://intelligentanalyticsdm.com",
  logoHorizontal: "/ia-logo-i6-horizontal-white.svg",
  logoHorizontalOnDark: "/ia-logo-i6-horizontal.svg",
  logoLockup: "/ia-logo-i6-horizontal.svg",
  logoIcon: "/icon-ia.svg",
};

test("each host gets the right brand", () => {
  assert.equal(brandKeyForHost("portal.intelligentanalyticsdm.com"), "ia");
  assert.equal(brandKeyForHost("portal.getida.ai"), "ida");
  assert.equal(brandKeyForHost("PORTAL.GetIDA.ai:443"), "ida", "case and port do not matter");
  assert.equal(brandKeyForHost("portal.getida.ai."), "ida", "a trailing dot does not matter");
  assert.equal(brandKeyForHost("ida.localhost"), "ida", "the local address for clicking the IDA brand");
  assert.equal(brandKeyForHost("localhost"), "ia", "dev stays IA");
  assert.equal(brandKeyForHost("127.0.0.1"), "ia");
  assert.equal(brandKeyForHost("green-mud-0d1055e10.azurestaticapps.net"), "ia", "unlisted host, no setting: IA");
  assert.equal(brandKeyForHost(""), "ia", "no host (node, tests): IA");
  assert.equal(brandKeyForHost(undefined), "ia");
});

test("an unlisted host follows VITE_BRAND_DEFAULT (THE IDA BRAND SWITCH)", () => {
  const env = { VITE_BRAND_DEFAULT: "ida" };
  assert.equal(brandKeyForHost("green-mud-0d1055e10.azurestaticapps.net", env, "VITE_"), "ida");
  assert.equal(brandKeyForHost("localhost", env, "VITE_"), "ida", "localhost is configurable too");
  // 11 Nov 2026 (T18): with the switch ON the APP is IDA on IA's address too; only its
  // sign-in page keeps IA (test/brand-whitelabel-signin.test.mjs).
  assert.equal(brandKeyForHost("portal.intelligentanalyticsdm.com", env, "VITE_"), "ida", "switch ON: IA's address runs the IDA app");
  assert.equal(brandKeyForHost("portal.intelligentanalyticsdm.com", { VITE_BRAND_DEFAULT: "ia" }, "VITE_"), "ia", "switch OFF: IA's address is IA");
  assert.equal(brandKeyForHost("x.test", { VITE_BRAND_DEFAULT: " IDA " }, "VITE_"), "ida");
  assert.equal(brandKeyForHost("x.test", { VITE_BRAND_DEFAULT: "acme" }, "VITE_"), "ia", "not a brand: IA");
  assert.equal(brandKeyForHost("x.test", { BRAND_DEFAULT: "ida" }, "VITE_"), "ia", "the Portal reads only VITE_ settings");
});

test("VITE_BRAND_HOSTS adds hosts (UAT, previews)", () => {
  assert.deepEqual(parseBrandHosts("uat.getida.ai=ida, Preview.Test:5173=IA, bad, x=acme, =ida"), {
    "uat.getida.ai": "ida",
    "preview.test": "ia",
  });
  const env = { VITE_BRAND_HOSTS: "uat.getida.ai=ida", VITE_BRAND_DEFAULT: "ia" };
  assert.equal(brandKeyForHost("uat.getida.ai", env, "VITE_"), "ida");
  assert.equal(normalizeHost("https://Portal.GetIDA.ai:8443/app/x"), "portal.getida.ai");
});

test("the registry lists exactly the two Portal addresses plus the local IDA address", () => {
  assert.deepEqual({ ...BRAND_HOSTS }, {
    "portal.intelligentanalyticsdm.com": "ia",
    "app.getida.ai": "ida",
    "portal.getida.ai": "ida",
    "ida.localhost": "ida",
  });
  assert.ok(isPortalHost("app.getida.ai"));
  assert.ok(isPortalHost("portal.getida.ai"));
  assert.ok(isPortalHost("Portal.IntelligentAnalyticsDM.com"));
  assert.ok(!isPortalHost("evil.example"));
});

test("the IA white label equals today's defaults byte for byte", () => {
  assert.deepEqual({ ...IA_BRAND }, TODAY);
  assert.equal(IA_BRAND, BRAND_DEFAULTS, "the same frozen object, not a copy");
  for (const [k, v] of Object.entries(TODAY)) {
    assert.equal(Buffer.compare(Buffer.from(IA_BRAND[k], "utf8"), Buffer.from(v, "utf8")), 0, k);
  }
  assert.equal(brandForKey("ia"), IA_BRAND);
});

test("no setting can change the IA white label; the BRAND_* settings fill IDA only", () => {
  const env = { VITE_BRAND_PLATFORM_NAME: "Acme", VITE_BRAND_SUPPORT_EMAIL: "help@acme.test" };
  assert.deepEqual({ ...brandForKey("ia", env, "VITE_") }, TODAY);
  const ida = brandForKey("ida", env, "VITE_");
  assert.equal(ida.platformName, "Acme");
  assert.equal(ida.supportEmail, "help@acme.test");
  assert.equal(ida.portalUrl, "https://app.getida.ai", "unset fields keep IDA's value");
  assert.deepEqual({ ...brandForKey("ida", {}, "VITE_") }, { ...IDA_BRAND });
});

test("under node (no window) the page brand is IA, unchanged", () => {
  assert.equal(BRAND_KEY, "ia");
  assert.deepEqual({ ...BRAND }, TODAY);
  assert.equal(BRAND_THEME, IA_THEME);
});

test("the IDA brand: approved name and addresses; mail and app hosts stay IA's until Brandon decides", () => {
  assert.deepEqual(Object.keys(IDA_BRAND), Object.keys(BRAND_DEFAULTS), "same field list");
  assert.equal(IDA_BRAND.platformName, "IDA");
  assert.equal(IDA_BRAND.platformShortName, "IDA");
  assert.equal(IDA_BRAND.portalUrl, "https://app.getida.ai");
  assert.equal(IDA_BRAND.marketingSiteUrl, "https://getida.ai");
  // IDA AI's own mailboxes (Brandon 16 Nov 2026).
  assert.equal(IDA_BRAND.supportEmail, "support@getida.ai");
  assert.equal(IDA_BRAND.contactEmail, "info@getida.ai");
  assert.deepEqual([...IDA_PENDING_FIELDS], [
    "legalEntityName", "senderName", "senderDomain", "noReplyAddress",
    "unsubscribeAddress", "appDomain", "customerAppHost", "crewAppHost", "bookingHost",
  ]);
  for (const f of IDA_PENDING_FIELDS) assert.equal(IDA_BRAND[f], TODAY[f], `${f} keeps IA's working value`);
  const src = read("src/config/brand.ts");
  for (const f of IDA_PENDING_FIELDS) {
    assert.match(src, new RegExp(`  ${f}: BRAND_DEFAULTS\\.${f}, // TODO\\(Brandon\\)`), `${f} is marked TODO(Brandon)`);
  }
});

test("the IDA logo files exist, are IDA's, and name no IA brand", () => {
  for (const f of ["logoHorizontal", "logoHorizontalOnDark", "logoLockup", "logoIcon"]) {
    const file = path.join(ROOT, "public", IDA_BRAND[f]);
    assert.ok(fs.existsSync(file), `${f}: ${IDA_BRAND[f]} exists`);
    const svg = fs.readFileSync(file, "utf8");
    assert.match(svg, /#8B3DFF/, `${f} carries Ultraviolet`);
    assert.match(svg, /#22C3D6/, `${f} carries Aqua (the center node)`);
    assert.doesNotMatch(svg, /Intelligent|Analytics|#0C4A60|#EF6C33/i, `${f} has nothing of IA`);
  }
  assert.match(read("public/ida-lockup-horiz-on-dark.svg"), />IDA<\/text>/);
  assert.match(read("public/ida-lockup-horiz-on-dark.svg"), /fill="#FFFFFF">IDA/, "white wordmark for the dark header");
  assert.match(read("public/ida-lockup-horiz-on-light.svg"), /fill="#0F1630">IDA/, "Midnight wordmark on white");
  const mark = read("public/ida-mark.svg");
  assert.match(mark, /<line /, "the full mark has the lines");
  // 11 Nov 2026: the tab icon is the APPROVED IDA icon set (knowledge-base sales-and-marketing/IDA_brand/icons,
  // favicon.svg: the HD art on Midnight, lines and all), replacing the 10 Nov center-and-dots placeholder.
  const fav = read("public/ida-favicon.svg");
  assert.match(fav, /<title>IDA icon<\/title>/, "the approved IDA favicon");
  assert.match(fav, /fill="#0F1630"/, "on Midnight");
});

test("the IA theme is exactly what index.html already is (so IA changes nothing)", () => {
  const html = read("index.html");
  assert.equal(themeForKey("ia"), IA_THEME);
  assert.ok(html.includes(`<title>${IA_THEME.documentTitle}</title>`));
  assert.ok(html.includes(`<meta name="theme-color" content="${IA_THEME.themeColor}" />`));
  assert.ok(html.includes(`<meta name="apple-mobile-web-app-title" content="${IA_THEME.appTitle}" />`));
  assert.deepEqual({ ...IA_THEME.links }, {});
  assert.deepEqual({ ...IA_THEME.cssVars }, {});
  assert.deepEqual({ ...IA_THEME.colorMap }, {});
});

test("the IDA theme: title, icons and manifest swap to files that exist", () => {
  const html = read("index.html");
  assert.equal(IDA_THEME.documentTitle, "IDA AI");
  assert.equal(IDA_THEME.themeColor, "#0F1630");
  for (const [from, to] of Object.entries(IDA_THEME.links)) {
    assert.ok(html.includes(`href="${from}"`), `index.html links ${from}`);
    assert.ok(fs.existsSync(path.join(ROOT, "public", to)), `${to} exists`);
  }
  const manifest = JSON.parse(read("public/ida-manifest.webmanifest"));
  assert.equal(manifest.short_name, "IDA");
  assert.equal(manifest.theme_color, "#0F1630");
  for (const icon of manifest.icons) assert.ok(fs.existsSync(path.join(ROOT, "public", icon.src)), icon.src);
  assert.ok(read("staticwebapp.config.json").includes('"/ida-manifest.webmanifest"'), "served as a file, not the SPA");
});

test("the IDA palette is the approved one: Midnight primary, Ultraviolet secondary, Aqua accent", () => {
  assert.equal(IDA_COLORS.midnight, "#0F1630");
  assert.equal(IDA_COLORS.ultraviolet, "#8B3DFF");
  assert.equal(IDA_COLORS.aqua, "#22C3D6");
  assert.equal(IDA_THEME.colorMap[IA_ACTION_ORANGE], "#8B3DFF", "Ultraviolet replaces today's orange");
  assert.equal(IDA_THEME.colorMap[IA_CORE_BLUE], "#0F1630", "Midnight replaces today's blue");
  assert.equal(IDA_THEME.cssVars["--iadm-orange"], "139 61 255");
  assert.equal(IDA_THEME.cssVars["--iadm-dark-blue"], "15 22 48");
  assert.equal(IDA_THEME.cssVars["--iadm-light-blue"], "34 195 214");
  assert.equal(IDA_THEME.cssVars["--iadm-rail"], "15 22 48", "the rail is Midnight (mockup)");
});

test("the recolor never touches a product color", () => {
  const products = Object.values(PRODUCT_COLORS).filter((c) => c !== IA_CORE_BLUE).map((c) => c.toUpperCase());
  for (const c of Object.keys(IDA_THEME.colorMap)) assert.ok(!products.includes(c.toUpperCase()), `${c} is a product color`);
  for (const c of products) assert.equal(recolorCssValue(c, IDA_THEME.colorMap), c);
});

test("every IDA color variable has its IA value declared in index.css", () => {
  const css = read("src/styles/index.css");
  const ia = {
    "--iadm-orange": "239 108 51",
    "--iadm-dark-blue": "12 74 96",
    "--iadm-light-blue": "171 223 241",
    "--iadm-rail": "11 28 36",
    "--iadm-rail-active": "255 255 255 / 0.1",
  };
  assert.deepEqual(Object.keys(IDA_THEME.cssVars).sort(), Object.keys(ia).sort());
  for (const [name, value] of Object.entries(ia)) assert.ok(css.includes(`${name}: ${value};`), `${name}: ${value}`);
});

test("recolor: every CSS color form, alpha and separators kept, unmapped colors untouched", () => {
  const map = IDA_THEME.colorMap;
  assert.equal(recolorCssValue("rgb(239 108 51 / var(--tw-bg-opacity))", map), "rgb(139 61 255 / var(--tw-bg-opacity))");
  assert.equal(recolorCssValue("rgb(239 108 51 / 0.1)", map), "rgb(139 61 255 / 0.1)");
  assert.equal(recolorCssValue("rgba(12, 74, 96, 0.98)", map), "rgba(15, 22, 48, 0.98)");
  assert.equal(recolorCssValue("rgb(12, 74, 96)", map), "rgb(15, 22, 48)");
  assert.equal(
    recolorCssValue("linear-gradient(rgba(12, 74, 96, 0.98) 0%, rgba(8, 55, 71, 0.98) 100%)", map),
    "linear-gradient(rgba(15, 22, 48, 0.98) 0%, rgba(11, 16, 32, 0.98) 100%)",
  );
  assert.equal(recolorCssValue("#EF6C33", map), "#8B3DFF");
  assert.equal(recolorCssValue("#ef6c33 var(--tw-gradient-from-position)", map), "#8B3DFF var(--tw-gradient-from-position)");
  assert.equal(recolorCssValue("#EF6C3380", map), "#8B3DFF80", "8-digit hex keeps its alpha");
  assert.equal(recolorCssValue("#d75a25", map), "#7A36E0", "orange hover -> Ultraviolet hover");
  assert.equal(recolorCssValue("rgb(171 223 241 / 0.5)", map), "rgb(34 195 214 / 0.5)", "focus ring -> Aqua");
  assert.equal(recolorCssValue("rgb(11 28 36)", map), "rgb(11 16 32)", "IA ink -> IDA ink");
  assert.equal(recolorCssValue("rgb(45 156 219)", map), "rgb(45 156 219)", "ARION untouched");
  assert.equal(recolorCssValue("#EF6C331", map), "#EF6C331", "not a color: untouched");
  assert.equal(recolorCssValue("1px solid rgb(229 231 235)", map), "1px solid rgb(229 231 235)");
  assert.equal(recolorCssValue("", map), "");
  assert.equal(recolorCssValue("rgb(239 108 51)", IA_THEME.colorMap), "rgb(239 108 51)", "IA: identity");
});

test("the brand chrome is applied before the first render, and IA returns before touching anything", () => {
  const main = read("src/main.tsx");
  assert.ok(main.indexOf("applyBrandChrome();") > 0);
  assert.ok(main.indexOf("applyBrandChrome();") < main.indexOf("ReactDOM.createRoot"));
  const chrome = read("src/lib/brandChrome.ts");
  assert.match(chrome, /if \(key === "ia"\) return;\n  try \{/, "IA returns first");
});

// 11 Nov 2026 (release 12 Nov): the IDA brand switch is HELD until Brandon says
// "switch". The production build must not turn IDA on for an unlisted address
// (the Static Web App's own name, any other domain bound to it). portal.getida.ai
// stays IDA by its listed host. At the switch: set ida in .env.production and here.
test("held: the production build gives an unlisted address IA, not IDA", () => {
  const m = /^VITE_BRAND_DEFAULT=(.*)$/m.exec(read(".env.production"));
  assert.ok(m, ".env.production names VITE_BRAND_DEFAULT");
  assert.equal(m[1].trim(), "ia", "the IDA switch is held: unlisted hosts stay IA");
  assert.equal(brandKeyForHost("green-mud-0d1055e10.azurestaticapps.net", { VITE_BRAND_DEFAULT: m[1] }, "VITE_"), "ia");
  assert.equal(brandKeyForHost("portal.getida.ai", { VITE_BRAND_DEFAULT: m[1] }, "VITE_"), "ida", "the IDA address is listed");
});
