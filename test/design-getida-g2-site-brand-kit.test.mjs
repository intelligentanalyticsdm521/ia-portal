// test/design-getida-g2-site-brand-kit.test.mjs: G2 (getida.ai design calls, Brandon 12 Nov 2026,
// "Build a per-site brand kit first"). The Brand kit (and every @primary/@accent token, and the
// theme's "use my brand") was the BUSINESS's, so getida.ai (a second site of Intelligent Analytics,
// IDA's colors) was built with literal colors and showed 98 brand checks.
//   Site settings > Brand kit for this site: colors, fonts and logo of this website only, laid over
//   the business's kit by the compiler (preview and publish alike), the builder's color boxes and
//   brand checks. Absent = the business's kit, byte for byte.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import { normalizeSite } from "../src/design/schema.ts";
import { compilePage, compileSite } from "../src/design/compile.ts";
import { siteBrandKit } from "../src/design/siteSettings.ts";
import { brandChecks } from "../src/design/brandChecks.ts";
import { NEUTRAL_BRAND_KIT } from "../src/lib/brandKit.ts";
import { refreshAssetUrls } from "../src/design/editOps.ts";
import { compileForPublish } from "../src/arion/sites/sitePublish.ts";

// The business: Intelligent Analytics (its own colors).
const IA_KIT = { colours: { primary: "#1A3A4A", secondary: "#FEC82C", accent: "#2D9CDB", text: "#111111", background: "#FFFFFF" }, fonts: { heading: "Inter", body: "Inter", catalog: [] }, logo_url: "https://cdn.example/ia-logo.png", updated_at: null };
// getida.ai's own brand: IDA's Ultraviolet, Aqua, Midnight.
const IDA = { primary: "#8B3DFF", secondary: "#22C3D6", accent: "#22C3D6", text: "#0B1020", background: "#FFFFFF", heading: "'Montserrat', sans-serif", logo: { src: "https://media.example/ida-mark.svg", alt: "IDA", assetId: "abc123" } };

const page = { schema: "ia-design", version: 1, mode: "website", id: "home", title: "Home", theme: { skin: "signal", scheme: "light", preset: "simple", useBrandColors: true },
  sections: [{ id: "s", columns: [{ id: "c", widgets: [
    { id: "lg", type: "site-logo", content: {} },
    { id: "h", type: "heading", content: { text: "Hi" }, style: { base: { color: "@primary", fontFamily: "heading" } } },
    { id: "b", type: "button", content: { label: "Start free", link: { href: "/" } } },
  ] }] }] };
const site = (brand, more = {}) => normalizeSite({ schema: "ia-design-site", version: 1, id: "getida-ai", name: "getida.ai", theme: page.theme, header: [], footer: [], pages: [page], ...(brand ? { settings: { brand, ...more } } : more.colors ? { settings: more } : {}) });
const build = (s) => compilePage(s.pages[0], { site: s, kit: IA_KIT });

describe("G2: the site's own brand kit", () => {
  test("the brand variables, the action color and the theme color are the site's", () => {
    const p = build(site(IDA));
    assert.ok(p.criticalCss.includes("--ds-primary:#8B3DFF;--ds-secondary:#22C3D6;--ds-brand-accent:#22C3D6;--ds-brand-text:#0B1020"), p.criticalCss.slice(0, 300));
    assert.ok(!p.criticalCss.includes("#1A3A4A"), "the business's primary is not on this site");
    assert.ok(p.html.includes('<meta name="theme-color" content="#8B3DFF">'));
  });

  test("Buttons in my brand color decide on the site's primary, not the business's", () => {
    // A business whose yellow cannot be read on the light theme (the theme's accent is used), and a
    // site whose deep violet can (its own primary is used); and the other way round.
    const yellowBiz = { ...IA_KIT, colours: { ...IA_KIT.colours, primary: "#FEC82C" } };
    const deep = compilePage(site({ primary: "#4C1D95" }).pages[0], { site: site({ primary: "#4C1D95" }), kit: yellowBiz });
    assert.ok(deep.criticalCss.includes("--ds-action:var(--ds-primary)"), "the site's deep violet reads: buttons take it");
    const bizOnly = compilePage(site(undefined).pages[0], { site: site(undefined), kit: yellowBiz });
    assert.ok(bizOnly.criticalCss.includes("--ds-action:var(--ds-accent)"), "the business's yellow does not read: the theme's accent");
    const pale = compilePage(site({ primary: "#FFE08A" }).pages[0], { site: site({ primary: "#FFE08A" }), kit: IA_KIT });
    assert.ok(pale.criticalCss.includes("--ds-action:var(--ds-accent)"), "a pale site primary falls back though the business's navy reads");
  });

  test("fonts: the heading font is the site's, and its web font is loaded", () => {
    const p = build(site(IDA));
    assert.ok(p.criticalCss.includes("--ds-font-heading:'Montserrat',sans-serif,system-ui,sans-serif"));
    assert.ok(p.criticalCss.includes("--ds-font-body:Inter"), "a font left out is the business's");
    assert.ok(p.html.includes("family=Montserrat:wght@"), "Google font link");
  });

  test("the Site logo with no picture of its own shows the site's logo", () => {
    const p = build(site(IDA));
    assert.ok(p.html.includes('src="https://media.example/ida-mark.svg"'));
    assert.ok(!p.html.includes("ia-logo.png"));
  });

  test("off: byte for byte the business's kit", () => {
    const off = build(site(undefined));
    const plain = compilePage(normalizeSite({ schema: "ia-design-site", version: 1, id: "getida-ai", name: "getida.ai", theme: page.theme, header: [], footer: [], pages: [page] }).pages[0], { site: normalizeSite({ schema: "ia-design-site", version: 1, id: "getida-ai", name: "getida.ai", theme: page.theme, header: [], footer: [], pages: [page] }), kit: IA_KIT });
    assert.equal(off.html, plain.html);
    assert.ok(off.criticalCss.includes("--ds-primary:#1A3A4A"));
    assert.equal(siteBrandKit(IA_KIT, { settings: {} }), IA_KIT, "the same kit object");
    assert.equal(siteBrandKit(IA_KIT, { settings: { brand: {} } }), IA_KIT, "an empty brand changes nothing");
  });

  test("only safe values are taken: tokens, CSS tricks and script addresses are ignored", () => {
    const k = siteBrandKit(IA_KIT, { settings: { brand: { primary: "@accent", secondary: "red;}body{x:y", heading: "x;}*{", logo: "javascript:alert(1)" } } });
    assert.equal(k, IA_KIT);
  });

  test("the published files (compileSite and the Publish button's compileForPublish) use it", () => {
    const out = compileSite(site(IDA), { kit: IA_KIT });
    assert.ok(out.files["index.html"].includes("--ds-primary:#8B3DFF"));
    const files = compileForPublish(site(IDA), { kit: IA_KIT });
    assert.ok(files["index.html"].includes("--ds-primary:#8B3DFF"));
  });

  test("a second site of the same business without its own kit keeps the business's", () => {
    const other = compileSite(site(undefined), { kit: IA_KIT });
    assert.ok(other.files["index.html"].includes("--ds-primary:#1A3A4A"));
  });

  test("the logo's Media Library address is refreshed like every library picture", () => {
    const s = refreshAssetUrls(site(IDA), { abc123: "https://media.example/ida-mark.svg?sig=new" });
    assert.equal(s.settings.brand.logo.src, "https://media.example/ida-mark.svg?sig=new");
  });
});

describe("G2: brand checks read the site's brand", () => {
  const literal = (color) => normalizeSite({ ...site(IDA, { colors: [{ token: "@g1", name: "Midnight", value: "#0F1630" }] }), pages: [{ ...page, sections: [{ id: "s", columns: [{ id: "c", widgets: [{ id: "t", type: "text", content: { body: "<p>x</p>" }, style: { base: { color } } }] }] }] }] });
  test("a color of the site's own kit, or one of its named colors, is not flagged", () => {
    const s = literal("#8B3DFF");
    assert.deepEqual(brandChecks(s.pages[0], siteBrandKit(IA_KIT, s), s).filter((f) => f.rule === "off-kit-color"), []);
    const g = literal("#0F1630");
    assert.deepEqual(brandChecks(g.pages[0], siteBrandKit(IA_KIT, g), g).filter((f) => f.rule === "off-kit-color"), []);
  });
  test("a color in neither is still flagged", () => {
    const s = literal("#123456");
    assert.equal(brandChecks(s.pages[0], siteBrandKit(IA_KIT, s), s).filter((f) => f.rule === "off-kit-color").length, 1);
  });
});

test("G2: Website Studio draws, checks and offers the site's kit; Site settings has the Brand kit for this site", () => {
  const b = fs.readFileSync(new URL("../src/design/ui/DesignBuilder.tsx", import.meta.url), "utf8");
  assert.match(b, /const kit = useMemo\(\(\) => \(mode === "website" \? siteBrandKit\(props\.kit/);
  assert.match(b, /brandChecks\(doc, kit, site\)/);
  assert.match(b, /colorResolver\(site\.theme, kit\)/);
  const p = fs.readFileSync(new URL("../src/design/ui/SiteSettingsPanel.tsx", import.meta.url), "utf8");
  for (const s of ["Brand kit for this site", "This website has its own brand kit", "Choose logo", "Use the business's logo", "As the business's Brand kit"]) assert.ok(p.includes(s), s);
  assert.equal(NEUTRAL_BRAND_KIT.colours.primary, "#0F172A");
});
