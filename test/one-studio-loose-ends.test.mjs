// test/one-studio-loose-ends.test.mjs - the loose ends of the one Design Studio build (11 Nov 2026).
//
//   2. "Style-tab changes in Document Studio don't reach the customer's copy or
//      the PDF." The look is written into the proposal's own style (the one the
//      customer's page, the sent email and oliver-api's PDF read); an untouched
//      proposal keeps its bytes (copies of the dev rows).
//   3. The Property Maps tile wears its plan padlock; proposal part tiles wear
//      their own icons, not the plain box.
//   1. (below, describe "WordPress page studio") Website Studio for a WordPress
//      site is the Design Studio in its WordPress config; BuilderShell is gone.
//
// Each test here fails on the code before this change (checked by putting the
// old file back: bridge.ts, WidgetPanel.tsx, ProposalStudio.tsx, WebsitePages.tsx).
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { fromBuilderDocument, toBuilderDocument } from "../src/design/documents/bridge.ts";
import { designFromElement, elementFromDesign, sectionFromDesign } from "../src/design/styleMap.ts";
import { deserialise } from "../src/builder/model.ts";
import { renderDocument, makeContext } from "../src/builder/render.ts";
import { resetIds } from "../src/builder/treeOps.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIX = path.join(ROOT, "test/fixtures/one-creative-studio");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const proposals = () => fs.readdirSync(FIX).filter((f) => f.startsWith("proposal-")).map((f) => ({ name: f, raw: fs.readFileSync(path.join(FIX, f), "utf8") }));

/** The customer's page: what PublicProposalPage draws from the stored document. */
function customerPage(stored) {
  resetIds();
  const doc = deserialise(JSON.parse(JSON.stringify(stored)));
  return renderDocument(doc, makeContext(doc, { mode: "view", merge: {}, accent: "#0C4A60", headingFont: "Inter", bodyFont: "Inter", currency: "USD", business: { name: "Harbor Point Coffee" }, locations: {} }));
}
const allWidgets = (d) => d.sections.flatMap((s) => s.columns.flatMap(function f(c) { return (c.widgets ?? c.children ?? []).flatMap((w) => [w, ...(w.children ? f(w) : [])]); }));
const designWidgets = (dd) => dd.sections.flatMap((s) => s.columns.flatMap(function f(c) { return (c.widgets ?? c.children ?? []).flatMap((w) => [w, ...(w.children ? f(w) : [])]); }));

describe("2. Document Studio's Style tab reaches the customer's copy and the PDF", () => {
  test("a restyled heading: its own style says the size, and the customer's page draws it", () => {
    const bd = JSON.parse(proposals()[0].raw);
    const dd = fromBuilderDocument(bd);
    const h = designWidgets(dd).find((w) => w.type === "heading");
    h.style = { base: { fontSize: 40, fontWeight: 700, color: "#B45309", padding: { top: 12, bottom: 12 } }, phone: { fontSize: 28 } };
    const saved = toBuilderDocument(dd);
    const w = allWidgets(saved).find((x) => x.id === h.id);
    assert.deepEqual(w.style, { padding: { top: 12, bottom: 12 }, typography: { size: 40, weight: 700, color: "#B45309" }, phone: { typography: { size: 28 } } });
    const html = customerPage(saved);
    assert.match(html, /font-size:\s*40px/);
    assert.match(html, /#B45309/i);
    assert.doesNotMatch(customerPage(bd), /font-size:\s*40px/, "the untouched copy never had it");
  });

  test("a restyled section's background is the section's own background (the PDF paints a light section's)", () => {
    const bd = JSON.parse(proposals()[0].raw);
    const dd = fromBuilderDocument(bd);
    dd.sections[1].style = { base: { background: "#F2F6F9", padding: { top: 40, right: 40, bottom: 40, left: 40 } } };
    const saved = toBuilderDocument(dd);
    const s = saved.sections.find((x) => x.id === dd.sections[1].id);
    assert.equal(s.background, "#F2F6F9");
    assert.deepEqual(s.style?.padding, { top: 40, right: 40, bottom: 40, left: 40 });
    assert.match(customerPage(saved), /data-section="[^"]+" style="background:#F2F6F9/);
  });

  test("a brand color from the Style tab is said as the brand's color, never the token", () => {
    const bd = JSON.parse(proposals()[0].raw);
    const dd = fromBuilderDocument(bd);
    const h = designWidgets(dd).find((w) => w.type === "heading");
    h.style = { base: { color: "@primary" } };
    const saved = toBuilderDocument(dd, { color: (v) => (v === "@primary" ? "#0E7490" : undefined) });
    assert.equal(allWidgets(saved).find((x) => x.id === h.id).style.typography.color, "#0E7490");
    const noResolver = toBuilderDocument(dd);
    assert.equal(allWidgets(noResolver).find((x) => x.id === h.id).style, undefined, "an unresolved token is dropped, never written as @primary");
  });

  test("a look the stored style already had opens in the Style tab", () => {
    const look = designFromElement({ padding: { top: 8 }, typography: { size: 22, color: "#111111" }, background: { type: "classic", color: "#FFFFFF" }, tablet: { hidden: true } });
    assert.deepEqual(look, { base: { padding: { top: 8 }, background: "#FFFFFF", fontSize: 22, color: "#111111" }, tablet: { hidden: true } });
  });

  test("only what the Style tab changed is written: a video background and a sticky box are kept", () => {
    const base = { background: { type: "video", videoUrl: "https://x.test/v.mp4" }, sticky: "top", padding: { top: 4 } };
    const out = elementFromDesign({ base: { padding: { top: 30 } } }, base);
    assert.deepEqual(out, { background: { type: "video", videoUrl: "https://x.test/v.mp4" }, sticky: "top", padding: { top: 30 } });
    const sec = sectionFromDesign(undefined, { background: "", style: undefined });
    assert.equal(sec.changed, false);
  });

  for (const r of proposals()) {
    test(`${r.name}: untouched, the customer's page is byte for byte what it was`, () => {
      const bd = JSON.parse(r.raw);
      const back = toBuilderDocument(fromBuilderDocument(bd));
      assert.equal(JSON.stringify(back), JSON.stringify(bd));
      assert.equal(customerPage(back), customerPage(bd));
    });
  }

  test("the dev row restyled in Document Studio before this fix (PROP-00001): saved again, its look reaches the customer", () => {
    const bd = JSON.parse(fs.readFileSync(path.join(FIX, "restyled-proposal-EA082E9B.json"), "utf8"));
    const before = allWidgets(bd).find((w) => w.props?._ds);
    assert.deepEqual(before.props._ds, { style: { base: { fontSize: 40 } } });
    assert.equal(before.style, undefined, "before: only the studio knew the size");
    const saved = toBuilderDocument(fromBuilderDocument(bd));
    const after = allWidgets(saved).find((w) => w.id === before.id);
    assert.deepEqual(after.style, { typography: { size: 40 } });
    assert.match(customerPage(saved), /font-size:\s*40px/);
    // Opened again, it is the same look in the studio.
    const again = designWidgets(fromBuilderDocument(saved)).find((w) => w.id === before.id);
    assert.deepEqual(again.style, { base: { fontSize: 40 } });
  });

  test("ProposalStudio says the Style tab's colors and fonts through the studio's theme", () => {
    const s = read("src/builder/proposal/ProposalStudio.tsx");
    assert.match(s, /setDoc\(toBuilderDocument\(page, lookOpts\(site\)\)\)/);
    assert.match(s, /colorResolver\(site\.theme, kit\)/);
  });
});

describe("3. Document Studio's tiles: the Property Maps padlock and real icons", () => {
  test("the panel draws a host lock (padlock badge with the plan) over its own answer", () => {
    const s = read("src/design/ui/WidgetPanel.tsx");
    assert.match(s, /const host = p\.hostLocks\?\.\[d\.type\] \?\? null;/);
    assert.match(s, /host\?\.plan \|\| lockPlan/);
    assert.match(s, /data-ds-lock-badge[^>]*><Lock size=\{9\}/, "a locked tile wears the padlock beside its plan");
    const b = read("src/design/ui/DesignBuilder.tsx");
    assert.match(b, /hostLocks=\{props\.widgetLocks \?\? null\}/);
  });
  test("Document Studio hands the panel the Property Maps lock from the plan answer", () => {
    const s = read("src/builder/proposal/ProposalStudio.tsx");
    assert.match(s, /widgetLocks=\{partLocks\}/);
    assert.match(s, /propertyMapsTileLock\(propertyMapsEntry\)/);
    assert.match(s, /\[proposalPartType\(PROPERTY_MAPS_TILE_KIND\)\]/);
  });
  test("every proposal part tile wears its own registry icon", async () => {
    const { partIconName } = await import("../src/design/ui/WidgetPanel.tsx");
    const { PROPOSAL_PARTS } = await import("../src/design/documents/widgets.ts");
    const missing = PROPOSAL_PARTS.filter((p) => !partIconName(p.type)).map((p) => p.type);
    assert.deepEqual(missing, []);
    assert.equal(partIconName("proposal:property_maps"), "Ruler");
    assert.equal(partIconName("proposal:product_cards"), "LayoutGrid");
    assert.equal(partIconName("heading"), null, "engine widgets keep their own icons");
  });
});

/* ── 1. Website Studio for a WordPress site is the one Design Studio ──────── */

import { toDocument, toPayload, toDraftPayload, sectionsWithoutNodes } from "../src/builder/adapters/website/siteModel.ts";
import { siteOfPage, toSitePage, normalizeSitePage, WP_BLOCK } from "../src/design/wordpress/bridge.ts";
import { STUDIOS, widgetsForStudio } from "../src/design/studios.ts";

const wpPages = () => fs.readdirSync(FIX).filter((f) => f.startsWith("wordpress-page-")).map((f) => ({ name: f, page: JSON.parse(fs.readFileSync(path.join(FIX, f), "utf8")) }));
const openPage = (page) => { resetIds(); const bd = toDocument(page.sections); return { bd, site: siteOfPage(bd, { title: page.title, name: "Summit Lawn & Landscape" }) }; };
const studioWidgets = (site) => site.pages[0].sections.flatMap((s) => s.columns.flatMap(function f(c) { return (c.widgets ?? c.children ?? []).flatMap((w) => [w, ...(w.children ? f(w) : [])]); }));

describe("1. Website Studio on a WordPress page: the one Design Studio, WordPress publishing unchanged", () => {
  test("5 dev pages copied (hero, about, contact, every content kind, boxes)", () => assert.equal(wpPages().length, 5));
  for (const { name, page } of wpPages()) {
    test(`${name}: opened in the studio and saved untouched, the website gets exactly what it got before`, () => {
      const { bd, site } = openPage(page);
      const back = toSitePage(site.pages[0]);
      assert.equal(JSON.stringify(back), JSON.stringify(bd));
      assert.equal(JSON.stringify(toPayload(back)), JSON.stringify(toPayload(bd)));
      assert.equal(JSON.stringify(toDraftPayload(back)), JSON.stringify(toDraftPayload(bd)));
    });
  }

  test("a section's field typed in the studio is the field the website gets (hero headline)", () => {
    const { site } = openPage(wpPages().find((p) => p.name === "wordpress-page-10.json").page);
    const hero = studioWidgets(site).find((w) => w.type === WP_BLOCK && w.content.kind === "site_hero");
    hero.ext.source.props.headline = "Autumn clean-up, booked in the studio";
    const sent = toPayload(toSitePage(site.pages[0]));
    assert.equal(sent[0].fields.headline, "Autumn clean-up, booked in the studio");
    assert.ok(sent[0].node, "the node arion-api built rides back with it");
  });

  test("a heading's words and its Style tab size reach the block arion-api publishes", () => {
    const { site } = openPage(wpPages().find((p) => p.name === "wordpress-page-3121.json").page);
    const h = studioWidgets(site).find((w) => w.type === "heading");
    h.content.text = "Book before November 30";
    h.style = { base: { fontSize: 36 } };
    const blocks = toPayload(toSitePage(site.pages[0]))[0].fields.blocks;
    const b = JSON.stringify(blocks);
    assert.match(b, /"text":"Book before November 30"/);
    assert.match(b, /"__style":\{[^}]*"typography":\{"size":36\}/);
  });

  test("a page is made of sections: a widget put inside a section's own part moves into a section of its own (the host builds its node)", () => {
    const { site } = openPage(wpPages().find((p) => p.name === "wordpress-page-10.json").page);
    site.pages[0].sections[0].columns[0].widgets.push({ id: "wnew", type: "heading", content: { text: "Book now" }, options: { level: "h2" } });
    const bd = toSitePage(site.pages[0]);
    assert.equal(bd.sections.length, 5);
    assert.deepEqual(bd.sections[1].columns[0].widgets.map((w) => w.kind), ["heading"]);
    assert.equal(sectionsWithoutNodes(bd).length, 1, "one new section waits for its node from the server");
    assert.equal(normalizeSitePage(bd), bd, "normalising twice changes nothing");
  });

  test("four columns become one column holding a row Box (the shape arion-api publishes)", () => {
    const { site } = openPage(wpPages().find((p) => p.name === "wordpress-page-3121.json").page);
    site.pages[0].sections.push({ id: "s4", columns: [1, 2, 3, 4].map((i) => ({ id: `s4c${i}`, widgets: [{ id: `s4w${i}`, type: "text", content: { body: `<p>Column ${i}</p>` } }] })) });
    const bd = toSitePage(site.pages[0]);
    const s = bd.sections[bd.sections.length - 1];
    assert.equal(s.layout, 1);
    assert.equal(s.columns[0].widgets[0].kind, "container");
    assert.equal(s.columns[0].widgets[0].children.length, 4);
  });

  test("the WordPress config: Website Studio, ARION blue, Publish, one page, the host's page settings", () => {
    const w = STUDIOS.wordpress;
    assert.equal(w.name, "Website Studio");
    assert.equal(w.mode, "website");
    assert.equal(w.product, "arion");
    assert.equal(w.finalAction, "Publish");
    assert.equal(w.onePage, true);
    assert.equal(w.hostPage, true);
    const types = widgetsForStudio("wordpress").map((d) => d.type);
    for (const t of ["group", "heading", "text", "image", "button", "wp-section:hero", "wp-section:contact", "wp:book_now", "wp:video"]) assert.ok(types.includes(t), t);
    for (const t of ["form", "posts", "nav-menu", "shop-grid", "proposal:totals"]) assert.ok(!types.includes(t), `${t} cannot be published to WordPress, so it is not offered`);
  });

  test("Pages opens the one DesignBuilder in its WordPress config; the old shell is gone and nothing imports it", () => {
    const pages = read("src/arion/pages/website/WebsitePages.tsx");
    assert.match(pages, /<WebsitePageStudio/);
    assert.doesNotMatch(pages, /WebsiteBuilder\b(?!Api)/);
    const host = read("src/arion/sites/WebsitePageStudio.tsx");
    assert.match(host, /<DesignBuilder[\s\S]*?mode="website"[\s\S]*?studio="wordpress"/);
    assert.match(host, /applyLabel="Publish"/);
    assert.match(host, /isLive \? holdDraft\(\) : write\("draft"\)/, "D-05: Save never takes a live page off the internet");
    for (const f of ["src/builder/BuilderShell.tsx", "src/builder/adapters/website/WebsiteBuilder.tsx", "src/builder/Canvas.tsx", "src/builder/Inspector.tsx", "src/builder/Navigator.tsx"]) {
      assert.equal(fs.existsSync(path.join(ROOT, f)), false, `${f} is deleted`);
    }
    const hits = [];
    (function walk(d) {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.(ts|tsx)$/.test(e.name) && /from "[^"]*\/(BuilderShell|WebsiteBuilder|Canvas|Inspector|Navigator)"/.test(fs.readFileSync(p, "utf8"))) hits.push(p);
      }
    })(path.join(ROOT, "src"));
    assert.deepEqual(hits, []);
  });
});
