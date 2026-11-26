// test/one-creative-studio.test.mjs - one Creative Studio (Brandon, 11 Nov 2026).
//
// "it's supposed to be one literal Design Studio and the bits and pieces are
// shared ... Click a studio it opens to those templates or a start blank, then
// it loads the Design Studio and dynamically pulls in the widgets for that
// specific Studio's subset." And: "email studio still has the cache opens
// whatever you had opened last ... Select from available template or open blank."
//
// What this pins:
//   1. a studio is config (design/studios.ts): its subset of the ONE registry,
//      its final action, its product; no studio has UI code of its own;
//   2. every studio opens on the shared start screen; nothing reopens from a
//      browser cache except the account row being opened (studioOpen.builderStart);
//   3. stored emails (copies of the dev rows: 3 campaigns, 5 newsletter issues)
//      open converted with every word kept and the original node in ext.source;
//   4. proposals (copies of 5 dev rows) round-trip through Document Studio's
//      bridge byte for byte, and the studio's own look (_ds) survives a save;
//   5. landing pages (copies of 3 dev rows) open converted and publish as one
//      HTML file whose form LUMEN fills in;
//   6. the old shells are deleted and nothing imports them.
//
// Mutations run by hand (11 Nov 2026), each turns this file red:
//   M1 builderStart opens the browser copy for a NEW design (accountId ignored) -> "nothing reopens from this browser"
//   M2 fromBuilderEmail drops ext.source on converted widgets                  -> "the original node rides along"
//   M3 bridge widgetTo no longer writes _ds                                     -> "the studio's look survives a save"
//   M4 STUDIOS.landing offers nav-menu                                          -> "landing pages have no site-only widgets"
//   M5 the start screen's Start blank opens the sample instead                    -> "the shared start screen"
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { STUDIOS, widgetsForStudio, studioOfMode } from "../src/design/studios.ts";
import { MODES } from "../src/design/modes.ts";
import { builderStart } from "../src/design/studioOpen.ts";
import { openStoredEmail, fromBuilderEmail, isOldBuilderEmail } from "../src/design/email/fromBuilderEmail.ts";
import { compileEmail } from "../src/design/email/compileEmail.ts";
import { validateDoc } from "../src/design/schema.ts";
import { fromBuilderDocument, toBuilderDocument } from "../src/design/documents/bridge.ts";
import { openStoredLanding, publishedLandingHtml, landingBlocks } from "../src/design/landing/fromLanding.ts";
import { templateCreateBody, templatePatchBody, templateBlockers, hasDesign } from "../src/components/spark/emailTemplateRow.ts";
import { studioEntries } from "../src/design/studioTemplates.ts";
import { blankSite } from "../src/design/samples/blank.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIX = path.join(ROOT, "test/fixtures/one-creative-studio");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const fixtures = (prefix) => fs.readdirSync(FIX).filter((f) => f.startsWith(prefix)).map((f) => ({ name: f, raw: fs.readFileSync(path.join(FIX, f), "utf8") }));

/** Every word a stored widget holds (not ids, colors, links, picture addresses or option names). */
function words(o, out = []) {
  if (typeof o === "string") {
    const t = o.trim();
    if (t.length > 2 && !/^(#|https?:|\d|\{\{)/.test(t) && !/^[a-z_-]+$/.test(t)) out.push(t);
  } else if (Array.isArray(o)) o.forEach((x) => words(x, out));
  else if (o && typeof o === "object") {
    for (const [k, v] of Object.entries(o)) {
      if (["id", "kind", "style", "src", "url", "image", "icon", "level", "align", "colour", "type", "layout", "currency_symbol", "header_size", "size", "drop_cap_view", "typography_text_transform", "blend_mode", "_skin", "network", "platform"].includes(k)) continue;
      if (/^(classic_|posts_|pagination_|post_query_|taxonomy_filter_)/.test(k)) continue;
      words(v, out);
    }
  }
  return out;
}
const plain = (h) => h.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ");
const flat = (s) => s.replace(/<[^>]+>/g, " ").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();

describe("1. a studio is config over the one registry", () => {
  test("every studio's widgets are registry widgets tagged for its mode", () => {
    for (const id of Object.keys(STUDIOS)) {
      const s = STUDIOS[id];
      const defs = widgetsForStudio(id);
      assert.ok(defs.length > 3, `${id} offers widgets`);
      for (const d of defs) assert.ok(d.modes.includes(s.mode), `${id}: ${d.type} is tagged for ${s.mode}`);
    }
  });
  test("landing pages have no site-only widgets; a form is there", () => {
    const types = widgetsForStudio("landing").map((d) => d.type);
    for (const t of ["nav-menu", "breadcrumbs", "shop-grid", "shop-cart"]) assert.ok(!types.includes(t), `no ${t}`);
    // Posts: the older landing builder offered posts, portfolio, loop-grid, taxonomy-filter and ia_posts; this studio's
    // 11 Nov 2026 list left Posts out. Gate D (26 Nov 2026): ported (the cards its author adds), held behind the
    // offered-widgets switch until Brandon says which stands. Off (production): no Posts on a landing page.
    assert.ok(!widgetsForStudio("landing", false).map((d) => d.type).includes("posts"), "no posts while the switch is off");
    assert.ok(types.includes("form"));
    assert.equal(STUDIOS.landing.onePage, true);
  });
  test("Document Studio offers the proposal parts, Products & services, Property Maps and Terms", () => {
    const types = widgetsForStudio("document").map((d) => d.type);
    for (const t of ["proposal:product_cards", "proposal:product_line_items", "proposal:property_maps", "proposal:totals", "proposal:signature", "proposal:custom_field", "proposal-terms", "heading", "text", "image"]) assert.ok(types.includes(t), t);
    assert.ok(!types.includes("proposal:heading"), "the engine's own Heading, not a second one");
  });
  test("Email and Newsletter Studio are one widget set; the final actions and products are the studios'", () => {
    assert.deepEqual(widgetsForStudio("email").map((d) => d.type), widgetsForStudio("newsletter").map((d) => d.type));
    assert.equal(STUDIOS.website.product, "arion");
    for (const id of ["email", "newsletter", "landing"]) assert.equal(STUDIOS[id].product, "spark", id);
    assert.equal(STUDIOS.document.product, null, "Document Studio wears the page it was opened from (OLIVER, or SPARK Deals)");
    assert.equal(STUDIOS.document.finalAction, "Send to customer");
    assert.equal(studioOfMode("document"), "document");
    assert.ok(MODES.email.widgets.includes("email-footer"));
  });
});

describe("2. the shared start screen; nothing reopens from a cache", () => {
  const cached = { ...blankSite("Cached"), name: "last thing on the screen" };
  test("nothing reopens from this browser (a new design, an email, a document)", () => {
    assert.equal(builderStart({ account: false, saved: cached, initial: null }).site, null, "no account: the start screen");
    assert.equal(builderStart({ account: true, accountId: null, saved: cached, initial: null }).site, null, "a NEW design never opens the copy left by the last one");
    const asked = blankSite("Asked");
    assert.equal(builderStart({ account: true, accountId: null, saved: cached, initial: asked }).site, asked, "what was asked for opens");
  });
  test("the account row being opened gets its own newer copy back", () => {
    const r = builderStart({ account: true, accountId: "row-1", saved: cached, initial: blankSite("Row") });
    assert.equal(r.fromBrowser, true);
    assert.equal(r.site, cached);
  });
  test("the shared start screen: DesignBuilder opens StudioTemplatePicker; every email door goes through EmailStudio's templates", () => {
    const b = read("src/design/ui/DesignBuilder.tsx");
    assert.match(b, /if \(!site\) \{[\s\S]{0,2500}<StudioTemplatePicker kind=\{kind\} templates=\{list\}/);
    assert.match(b, /onBlank=\{\(\) => setSiteRaw\(props\.blank\(\)\)\}/);
    assert.doesNotMatch(b, /Start from a sample quote/, "the old two-button start is gone");
    const e = read("src/design/ui/EmailStudio.tsx");
    assert.match(e, /studio=\{props\.kind\}/);
    assert.match(e, /startTemplates=\{startTemplates/);
    assert.doesNotMatch(e, /restoreSaved/);
  });
  test("the template cards: email drawn as an email, documents as a printed page", () => {
    const site = fromBuilderEmail(JSON.parse(fixtures("newsletter-4")[0].raw), { name: "Summit", kind: "newsletter", subject: "Hi" });
    const [blank, card] = studioEntries([{ id: "t", name: "T", source: "ia", categories: [], useCase: "u", bestFor: "b", site: () => site }], "newsletter");
    assert.equal(blank.blank, true, "the blank card first");
    const p = card.preview();
    assert.match(p.html, /<table/i, "an email is tables");
    assert.doesNotMatch(p.html, /prefers-color-scheme:\s*dark/, "a card is never repainted by an inbox's dark mode");
  });
});

describe("3. stored emails open converted, every word kept (copies of the dev rows)", () => {
  const rows = [...fixtures("campaign-"), ...fixtures("newsletter-")];
  test("8 rows", () => assert.equal(rows.length, 8));
  for (const r of rows) {
    test(r.name, () => {
      const old = JSON.parse(r.raw);
      assert.ok(isOldBuilderEmail(old));
      const { site, from } = openStoredEmail({ design: r.raw, subject: "Subject", preheader: "" }, { businessName: "Summit Lawn & Landscape", kind: r.name.startsWith("news") ? "newsletter" : "email" });
      assert.equal(from, "converted");
      const page = site.pages[0];
      assert.deepEqual(validateDoc(page), [], "a valid design");
      const html = compileEmail({ ...page, theme: site.theme }, { businessName: site.name }).html;
      const text = plain(html);
      const want = [...new Set(old.sections.flatMap((s) => s.columns.flatMap((c) => words(c.widgets))))]
        .filter((w) => !["Update your preferences", "See the pictures", "Read it"].includes(w)); // links the older builder drew only with an address
      for (const w of want) {
        const parts = w.split(/\n+/).map(flat).filter(Boolean);
        assert.ok(parts.every((p) => text.includes(p) || html.includes(p)), `"${w.slice(0, 60)}" is in the email`);
      }
      assert.match(html, /\{\{unsubscribe_url\}\}|unsubscribe/i, "the footer is there");
      // The original node rides along on every top-level widget.
      for (const s of page.sections) for (const c of s.columns) for (const w of c.widgets) {
        if (s.id === "footer" && !s.ext) continue;
        assert.ok(w.ext?.source, `${w.id} keeps the original node`);
      }
    });
  }
  test("an Email Studio design opens as it is; an HTML-only row is read in", () => {
    const design = fromBuilderEmail(JSON.parse(rows[0].raw), { name: "S", kind: "email" });
    assert.equal(openStoredEmail({ design: JSON.stringify(design) }, { businessName: "S", kind: "email" }).from, "studio");
    const html = openStoredEmail({ design: null, html: "<h1>Hello there</h1><p>Words of the template.</p>", subject: "x" }, { businessName: "S", kind: "email" });
    assert.equal(html.from, "html");
    assert.match(JSON.stringify(html.site), /Words of the template/);
  });
  test("an email template saves the design beside the HTML its senders use", () => {
    const f = { html: "<p>x</p>", text: "x", subject: "Hello", preheader: "", document_json: fromBuilderEmail(JSON.parse(rows[0].raw), { name: "S", kind: "email" }), guards: [] };
    const s = { name: "Spring offer", category: "marketing", description: "", from_name: "", from_email: "", reply_to: "", is_active: true };
    const c = templateCreateBody(f, s);
    assert.equal(c.body_html, "<p>x</p>");
    assert.equal(c.blocks_json, f.document_json);
    assert.equal(c.template_key, "spring_offer");
    assert.ok(!("template_key" in templatePatchBody(f, s)), "a rename never repoints a send by key");
    assert.deepEqual(templateBlockers({ subject: "" }, { name: "" }).length, 2);
    assert.equal(hasDesign({ blocks_json: f.document_json }), true);
  });
});

describe("4. proposals round-trip through Document Studio (copies of the dev rows)", () => {
  const rows = fixtures("proposal-");
  test("5 rows", () => assert.equal(rows.length, 5));
  for (const r of rows) {
    test(`${r.name}: opened and saved untouched, the same document`, () => {
      const bd = JSON.parse(r.raw);
      const back = toBuilderDocument(fromBuilderDocument(bd));
      assert.deepEqual(back, bd);
    });
  }
  test("the studio's own look survives a save (_ds), and the proposal renderers never see a new field they need", () => {
    const bd = JSON.parse(rows[0].raw);
    const dd = fromBuilderDocument(bd);
    const sec = dd.sections.find((s) => s.columns.some((c) => c.widgets.some((w) => w.type === "heading")));
    const col = sec.columns.find((c) => c.widgets.some((w) => w.type === "heading"));
    const h = col.widgets.find((w) => w.type === "heading");
    h.style = { base: { fontSize: 40 } };
    h.label = "Big title";
    sec.style = { base: { background: "#F2F6F9" } };
    const saved = toBuilderDocument(dd);
    const again = fromBuilderDocument(saved);
    const h2 = again.sections.flatMap((s) => s.columns.flatMap((c) => c.widgets)).find((w) => w.id === h.id);
    assert.deepEqual(h2.style, { base: { fontSize: 40 } });
    assert.equal(h2.label, "Big title");
    assert.deepEqual(again.sections.find((s) => s.id === sec.id).style, { base: { background: "#F2F6F9" } });
    const savedHeading = saved.sections.flatMap((s) => s.columns.flatMap((c) => c.widgets)).find((w) => w.id === h.id);
    assert.deepEqual(savedHeading.props._ds, { style: { base: { fontSize: 40 } }, label: "Big title" });
  });
  test("Document Studio is the one DesignBuilder; the old proposal shell is gone", () => {
    const s = read("src/builder/proposal/ProposalStudio.tsx");
    assert.match(s, /<DesignBuilder\s+mode="document"\s+studio="document"/);
    assert.doesNotMatch(s, /from "\.\.\/(BuilderShell|TemplateLibrary)"|<SaveOptions|<BuilderShell/);
    assert.match(s, /onPickWidget=\{pickWidget\}/);
    assert.match(s, /applyLabel=\{sendLabel\}/);
  });
});

describe("5. landing pages open converted and publish as one page (copies of the dev rows)", () => {
  const rows = fixtures("landing-");
  test("3 rows", () => assert.equal(rows.length, 3));
  for (const r of rows) {
    test(r.name, () => {
      const old = JSON.parse(r.raw);
      const { site, from } = openStoredLanding({ blocks_json: r.raw, name: "Offer", title: "Offer page" }, "Summit Lawn & Landscape");
      assert.equal(from, "converted");
      const html = publishedLandingHtml(site, { formAction: "__LANDING_FORM__" });
      assert.match(html, /^<!doctype html>/i);
      assert.match(html, /action="__LANDING_FORM__"/, "the form posts where LUMEN says");
      assert.doesNotMatch(html, /<link rel="stylesheet"/, "one file: the CSS is inside it");
      const text = plain(html);
      // Kinds a page that stands on its own cannot show (a website's post list, its filters, a saved
      // template) are kept whole in ext.source; every other word is on the page.
      const SITE_ONLY = new Set(["posts", "portfolio", "loop_grid", "taxonomy_filter", "template"]);
      const shown = (ws) => ws.filter((w) => !SITE_ONLY.has(w.kind));
      const want = [...new Set(old.sections.flatMap((s) => s.columns.flatMap((c) => words(shown(c.widgets)))))];
      for (const w of want) {
        const parts = w.split(/\n+/).map(flat).filter(Boolean);
        assert.ok(parts.every((p) => text.includes(p)), `"${w.slice(0, 60)}" is on the page`);
      }
      const kept = JSON.stringify(site);
      for (const s of old.sections) for (const c of s.columns) for (const w of c.widgets) {
        if (SITE_ONLY.has(w.kind)) assert.ok(kept.includes(`"kind":"${w.kind}"`), `${w.kind} kept in ext.source`);
      }
      const stored = landingBlocks(site, html);
      assert.equal(stored.published.html, html);
      assert.equal(openStoredLanding({ blocks_json: JSON.stringify(stored) }, "S").from, "studio", "a saved page opens as it is");
    });
  }
  test("an empty page opens the start screen", () => {
    assert.equal(openStoredLanding({ blocks_json: "[]" }, "S").site, null);
  });
});

describe("6. the old shells are deleted and nothing imports them", () => {
  const gone = [
    "src/builder/adapters/email/EmailBuilder.tsx", "src/builder/adapters/email/emailDoc.ts", "src/builder/adapters/email/emailTemplates.ts",
    "src/builder/adapters/email/emailCatalogue.ts", "src/builder/adapters/email/templateDoc.ts", "src/builder/adapters/landing/LandingBuilder.tsx",
    "src/builder/adapters/landing/landingTemplates.ts", "src/builder/proposal/ProposalBuilder.tsx", "src/design/ui/NewsletterStart.tsx",
    "src/design/documents/ProposalPreview.tsx",
  ];
  for (const f of gone) test(`${f} is gone`, () => assert.equal(fs.existsSync(path.join(ROOT, f)), false));
  test("no source file imports a retired shell", () => {
    const hits = [];
    const walk = (d) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.(ts|tsx)$/.test(e.name)) {
          const t = fs.readFileSync(p, "utf8");
          if (/from "[^"]*(EmailBuilder|LandingBuilder|proposal\/ProposalBuilder|NewsletterStart|ProposalPreview|adapters\/email\/(emailDoc|emailTemplates|templateDoc))"/.test(t)) hits.push(path.relative(ROOT, p));
        }
      }
    };
    walk(path.join(ROOT, "src"));
    assert.deepEqual(hits, []);
  });
});
