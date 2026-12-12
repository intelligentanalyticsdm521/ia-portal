// test/design-offered-widgets.test.mjs: the widgets the offer file promises and Design Studio never drew
// (register "builder-offers", OPEN since 19 Sep 2026; Brandon 26 Nov 2026: "Go ahead and get started on
// feature work that is outstanding").
//
// The panels people use for a website, a landing page and a newsletter are Design Studio's (one registry,
// design/widgets; studios.ts picks each studio's subset). Six widgets were missing there and one was only
// half of what the offer names:
//   Off-canvas            a button that slides a panel of widgets in from the side
//   Loop carousel         posts as cards in a swipe row (Posts carousel)
//   Product cards         cards with a picture, a price and tags, filled from the shop or typed
//   Product line items    priced lines laid out like a quote, with a total
//   Custom field          one fact of the business (website), or one merge field (email)
//   Login                 the door to the business's customer app sign-in
//   Carousel              "Each slide holds: Widgets" (Elementor's nested Carousel)
// Each is drawn by the page compiler (website, landing), keeps working without its script, folds on a
// phone, and the one offered in email compiles to inbox-safe markup.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import { normalizeSite, validateDoc } from "../src/design/schema.ts";
import { compilePage, compileSite } from "../src/design/compile.ts";
import { compileEmail } from "../src/design/email/compileEmail.ts";
import { publishedLandingHtml } from "../src/design/landing/fromLanding.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";
import { widgetsForStudio } from "../src/design/studios.ts";
import { offeredWidgetsFlag, tileHeld } from "../src/design/offeredSwitch.ts";
import { widgetsForMode } from "../src/design/modes.ts";
import { panelGroupOf, tierOf } from "../src/design/panel.ts";
import { addWidget, canDrop, deleteNode, duplicateNode, findInSite, insertWidgetAt, setSlot, setPanelsHold } from "../src/design/editOps.ts";
import { holdsWidgets, panelFor } from "../src/design/tabPanels.ts";
import { resetShopContext, setShopContext } from "../src/design/shopContext.ts";
import { productRows, lineRows, lineTotalCents } from "../src/design/widgets/offered.ts";

const THEME = { skin: "signal", scheme: "light", preset: "simple" };
const page = (widgets, mode = "website") => ({ schema: "ia-design", version: 1, mode, id: "p", title: "Page", theme: THEME, sections: [{ id: "s", columns: [{ id: "c", widgets }] }] });
const site = (widgets) => normalizeSite({ schema: "ia-design-site", version: 1, id: "s", name: "Summit Lawn", theme: THEME, header: [], footer: [], pages: [page(widgets)] });
const build = (widgets, o = {}) => { const s = site(widgets); return compilePage(s.pages[0], { site: s, ...o }); };
const tiles = (studio) => widgetsForStudio(studio).map((d) => d.type);
/** Every rule a page ships: the first screen's (inline) and the rest (the CSS file). */
const cssOf = (p) => p.criticalCss + p.css;
/** The page's markup without its <head> (the first screen's CSS is inline there and names every class). */
const bodyOf = (p) => p.html.slice(p.html.indexOf("<body"));

describe("the panel: each new widget is a tile in the studios that offer it", () => {
  test("Website Studio lists all six", () => {
    for (const t of ["off-canvas", "posts-carousel", "product-cards", "product-line-items", "custom-field", "login"]) assert.ok(tiles("website").includes(t), `${t} is on the website panel`);
  });
  test("Landing Page Studio lists all six (a landing page types its own post cards)", () => {
    for (const t of ["off-canvas", "posts-carousel", "product-cards", "product-line-items", "custom-field", "login"]) assert.ok(tiles("landing").includes(t), `${t} is on the landing panel`);
  });
  test("Newsletter and Email Studio list Custom field and nothing that needs a script", () => {
    for (const s of ["newsletter", "email"]) {
      assert.ok(tiles(s).includes("custom-field"));
      for (const t of ["off-canvas", "posts-carousel", "login", "product-line-items"]) assert.ok(!tiles(s).includes(t), `${t} is not offered in ${s}`);
    }
  });
  test("each tile has a group, a hint and the plan split of the offer file", () => {
    const want = { "off-canvas": ["General", "pro"], "posts-carousel": ["Site", "pro"], login: ["Site", "pro"], "product-cards": ["General", "free"], "product-line-items": ["General", "free"], "custom-field": ["General", "free"] };
    for (const [t, [group, tier]] of Object.entries(want)) {
      const d = WIDGETS[t];
      assert.ok(d, `${t} is registered`);
      assert.equal(panelGroupOf(d), group, `${t} group`);
      assert.equal(tierOf(t), tier, `${t} tier`);
      assert.ok(d.hint && d.hint.length > 20, `${t} says what it is`);
    }
  });
  test("Login is its own widget now: the Form no longer claims Elementor's login", () => {
    assert.ok(!WIDGETS.form.elementor.includes("login"));
    assert.ok(WIDGETS.login.elementor.includes("login"));
  });
});

describe("the switch: the tiles wait for Brandon's yes on production", () => {
  test("off: no studio offers the six tiles; on: they are back; everything else is untouched", () => {
    const six = ["off-canvas", "posts-carousel", "product-cards", "product-line-items", "custom-field", "login"];
    for (const s of ["website", "landing", "newsletter", "email"]) {
      const off = widgetsForStudio(s, false).map((d) => d.type);
      const on = widgetsForStudio(s, true).map((d) => d.type);
      for (const t of six) assert.ok(!off.includes(t), `${s}: ${t} is held back`);
      // The switch also holds the 26 Nov port (design/widgets/ported.ts; test/design-ported-widgets.test.mjs): every tile it does not hold is the same.
      const mode = s === "newsletter" || s === "email" ? "email" : "website";
      assert.deepEqual(on.filter((t) => !tileHeld(t, s, mode)), off, `${s}: the other tiles are the same`);
    }
    // A builder opened without a studio reads its mode's own list: the same switch holds there.
    for (const m of ["website", "email"]) for (const t of six) assert.ok(!widgetsForMode(m, false).map((d) => d.type).includes(t), `${m} mode: ${t} is held back`);
    assert.ok(widgetsForMode("website", true).some((d) => d.type === "off-canvas"));
  });
  test("a production build is off unless told on; the dev server and the tests are on", () => {
    assert.equal(offeredWidgetsFlag({ PROD: true }), false);
    assert.equal(offeredWidgetsFlag({ PROD: true, VITE_STUDIO_OFFERED_WIDGETS: "on" }), true);
    assert.equal(offeredWidgetsFlag({ PROD: false }), true);
    assert.equal(offeredWidgetsFlag({ VITE_STUDIO_OFFERED_WIDGETS: "off" }), false);
    assert.equal(offeredWidgetsFlag(undefined), true);
    assert.match(fs.readFileSync(new URL("../.env.production", import.meta.url), "utf8"), /^VITE_STUDIO_OFFERED_WIDGETS=off\r?$/m);
  });
  test("a page that already holds one still compiles with the switch off (the switch is only the panel's)", () => {
    assert.ok(bodyOf(build([{ id: "pr", type: "product-cards", content: { items: [{ title: "Mowing", price: "$45" }] } }])).includes('class="ds-pcards"'));
  });
});

describe("Off-canvas: a button that opens a panel of widgets", () => {
  const OC = { id: "oc", type: "off-canvas", content: { label: "Open hours", title: "Hours" }, options: { side: "right" },
    children: [{ id: "oc-p", type: "group", content: {}, children: [{ id: "oc-h", type: "heading", content: { text: "We are open" } }] }] };

  test("a new one comes with its panel, a Container that holds widgets", () => {
    const r = addWidget(site([]), 0, "off-canvas", null);
    const w = findInSite(r.site, 0, r.id).widget;
    assert.equal(w.children.length, 1);
    assert.equal(w.children[0].type, "group");
    assert.ok(holdsWidgets(w));
    assert.equal(panelFor(w, 0).id, w.children[0].id);
    const d = insertWidgetAt(site([]), 0, "off-canvas", { ownerId: "c", index: 0 });
    assert.equal(findInSite(d.site, 0, d.id).widget.children.length, 1, "dropped from the panel too");
  });
  test("the published page: a button, a closed dialog holding the widgets, and the small script", () => {
    const p = build([OC]);
    assert.match(p.html, /<a class="ds-btn ds-oc-open" id="oc-open" href="#oc-panel" role="button" aria-haspopup="dialog" aria-controls="oc-panel" aria-expanded="false">Open hours<\/a>/);
    assert.match(p.html, /<div class="ds-oc-panel ds-oc-right" id="oc-panel" role="dialog" aria-modal="true" aria-label="Hours" tabindex="-1">/);
    assert.match(p.html, /<strong class="ds-oc-title">Hours<\/strong><a class="ds-oc-x" href="#oc-open" role="button" aria-label="Close">/);
    assert.ok(p.html.includes("We are open"));
    assert.ok(p.types.includes("heading"), "the widgets inside bring their CSS");
    assert.ok(cssOf(p).includes(".ds-btn{") || cssOf(p).includes(".ds-btn,"), "the button's look ships with it");
    assert.ok(p.js.includes(".ds-oc"), "the script ships");
    assert.ok(cssOf(p).includes(".ds-oc-panel{display:none"), "closed until asked");
    // Found clicking the published page (26 Nov 2026): the site header drew over the open panel, because a section's inner box is its own layer.
    assert.ok(cssOf(p).includes(".ds-in:has(.ds-oc-panel:target,.ds-oc-panel.ds-open){z-index:1001}"), "the open panel's section rises above the header");
    assert.ok(p.js.includes('a.style.zIndex="1001"'), "and the script lifts any other layer it sits in");
    assert.doesNotThrow(() => new Function(p.js), "the script parses");
  });
  test("it works where scripts do not run: the button's address opens the panel, Close and the dimmed page close it", () => {
    const p = build([OC]);
    assert.ok(cssOf(p).includes(".ds-oc-panel:target,.ds-oc-panel.ds-open{display:flex}"));
    assert.match(p.html, /<a class="ds-oc-shade" href="#oc-open" aria-hidden="true" tabindex="-1"><\/a>/);
    assert.ok(!bodyOf(build([{ ...OC, options: { overlay: false } }])).includes("ds-oc-shade"), "Dim the page off: no shade");
  });
  test("it opens from the left when asked, and a phone gets a panel no wider than the screen", () => {
    const p = build([{ ...OC, options: { side: "left" } }]);
    assert.ok(p.html.includes("ds-oc-panel ds-oc-left"));
    assert.match(cssOf(p), /\.ds-oc-panel\{[^}]*max-width:100%/);
  });
  test("in the Studio the panel is drawn open on the page so its widgets can be edited", () => {
    const p = build([OC], { annotate: true });
    assert.match(p.html, /class="ds-oc-panel ds-oc-right ds-oc-edit" id="oc-panel"/);
    assert.ok(cssOf(p).includes(".ds-oc-panel.ds-oc-edit{display:flex;position:static"), "open, in the page");
    assert.ok(p.html.includes("stays hidden on your live page until a visitor presses the button"));
    assert.ok(!build([OC]).html.includes("stays hidden on your live page"), "the note is the Studio's only");
  });
  test("its panel cannot be deleted, duplicated or dragged out; the widget itself can", () => {
    const s = site([OC]);
    assert.equal(deleteNode(s, 0, "oc-p").site, s);
    assert.equal(duplicateNode(s, 0, "oc-p").site, s);
    assert.equal(canDrop(s, 0, "oc-p", "c"), false);
    assert.equal(findInSite(deleteNode(s, 0, "oc").site, 0, "oc"), null);
    const d = duplicateNode(s, 0, "oc");
    const copy = findInSite(d.site, 0, d.id).widget;
    assert.equal(copy.children.length, 1);
    assert.notEqual(copy.children[0].id, "oc-p");
  });
  test("the schema accepts its Container and only a Container", () => {
    const ok = site([OC]).pages[0];
    assert.deepEqual(validateDoc(ok).filter((x) => x.path.includes("children")), []);
    const bad = { ...ok, sections: [{ id: "s", columns: [{ id: "c", widgets: [{ ...OC, children: [{ id: "x", type: "text", content: {} }] }] }] }] };
    assert.ok(validateDoc(bad).some((x) => x.path.includes("children")));
  });
});

describe("Carousel: each slide can hold widgets (Elementor's nested Carousel)", () => {
  const OLD = { id: "car", type: "carousel", content: { slides: [{ title: "One", body: "First" }, { title: "Two", body: "Second" }] } };

  test("an older Carousel compiles byte for byte as before", () => {
    const p = build([OLD]);
    assert.ok(p.html.includes('<ul class="ds-car" aria-label="Carousel" tabindex="0"><li><h3>One</h3><p>First</p></li><li><h3>Two</h3><p>Second</p></li></ul>'));
    assert.equal(holdsWidgets(OLD), false);
  });
  test("Each slide holds: Widgets turns every slide into a Container with its words kept", () => {
    const r = setPanelsHold(site([OLD]), 0, "car", "widgets");
    const w = findInSite(r.site, 0, "car").widget;
    assert.ok(holdsWidgets(w));
    assert.equal(w.children.length, 2);
    assert.ok(w.children.every((c) => c.type === "group"));
    const html = compilePage(r.site.pages[0], { site: r.site }).html;
    assert.match(html, /<li><div class="ds-box[^"]*">[^]*One[^]*First[^]*<\/div><\/li><li>/);
  });
  test("a slide added, removed or moved in the list takes its Container with it", () => {
    let s = setPanelsHold(site([OLD]), 0, "car", "widgets").site;
    const before = findInSite(s, 0, "car").widget;
    s = setSlot(s, 0, "car", "slides", [...before.content.slides, { title: "Three" }]);
    let w = findInSite(s, 0, "car").widget;
    assert.equal(w.children.length, 3);
    assert.equal(w.content.slides[2].panel, w.children[2].id);
    s = setSlot(s, 0, "car", "slides", [w.content.slides[2], w.content.slides[0]]);
    w = findInSite(s, 0, "car").widget;
    assert.deepEqual(w.children.map((c) => c.id), [w.content.slides[0].panel, w.content.slides[1].panel]);
    assert.equal(w.children.length, 2);
  });
  test("back to pictures and words keeps the words and counts what could not come along", () => {
    let s = setPanelsHold(site([OLD]), 0, "car", "widgets").site;
    const first = findInSite(s, 0, "car").widget.children[0].id;
    s = addWidget(s, 0, "button", first).site;
    const r = setPanelsHold(s, 0, "car", "words");
    assert.equal(holdsWidgets(findInSite(r.site, 0, "car").widget), false);
    assert.equal(r.lost, 1);
  });
  test("the schema accepts a Carousel's Containers", () => {
    const s = setPanelsHold(site([OLD]), 0, "car", "widgets").site;
    assert.deepEqual(validateDoc(s.pages[0]).filter((x) => x.path.includes("children")), []);
  });
});

describe("Posts carousel (Elementor's Loop Carousel)", () => {
  const CARDS = [
    { title: "Spring cleanup", excerpt: "What we do in April.", link: { href: "/blog/spring/" }, category: "Tips", date: "2026-04-02" },
    { title: "Mowing heights", excerpt: "Three inches.", link: { href: "/blog/mowing/" }, category: "Tips", date: "2026-05-01" },
  ];
  const PC = { id: "pc", type: "posts-carousel", content: { posts: CARDS, source: "latest" }, options: { perView: 3, arrows: true, dots: true } };

  test("draws each post as a card in the carousel's swipe row, with arrows and dots", () => {
    const p = build([PC]);
    assert.match(p.html, /<div class="ds-carw ds-pcar[^"]*"[^>]*role="region" aria-roledescription="carousel" aria-label="Posts">/);
    assert.match(p.html, /<li id="pc-s1"><article class="ds-post">[^]*<h3><a href="\/blog\/spring\/">Spring cleanup<\/a><\/h3>[^]*What we do in April\./);
    assert.ok(p.html.includes('class="ds-car-nav ds-car-prev"') && p.html.includes('class="ds-car-dots"'));
    assert.ok(cssOf(p).includes(".ds-car{") && cssOf(p).includes(".ds-post{"), "it brings the Carousel's and the post card's CSS");
    assert.ok(p.js.includes(".ds-carw"), "the Carousel's script turns it");
  });
  test("How many keeps only the newest ones", () => {
    const p = build([{ ...PC, options: { count: 1 } }]);
    assert.ok(p.html.includes("Spring cleanup") && !p.html.includes("Mowing heights"));
  });
  test("with no posts the Studio shows marked samples; a published page shows the empty words, never a sample", () => {
    const empty = { ...PC, content: { posts: [], source: "latest", empty: "No posts yet." } };
    const studio = build([empty], { annotate: true });
    assert.ok(studio.html.includes("Sample"));
    const live = build([empty]);
    assert.ok(!live.html.includes("Sample"));
    assert.ok(live.html.includes("No posts yet."));
  });
  test("a website publish fills it from the site's real posts, like the Posts widget", async () => {
    const { withPostPages } = await import("../src/arion/sites/postPages.ts");
    const s = site([{ ...PC, content: { posts: [], source: "latest" } }]);
    const posts = [{ postId: "1", title: "A real post", slug: "a-real-post", status: "published", excerpt: "Real words.", body: "<p>x</p>", publishedAt: "2026-11-01T10:00:00Z", landingId: "L1", categories: [], tags: [] }];
    const out = withPostPages(s, { posts, landings: [{ landingId: "L1", name: "Blog", slug: "blog", kind: "blog", intro: null }], terms: [] });
    const w = findInSite(out, 0, "pc").widget;
    assert.equal(w.content.posts.length, 1);
    assert.equal(w.content.posts[0].title, "A real post");
  });
});

describe("Product cards", () => {
  const ROWS = [
    { title: "Weekly mowing", text: "Mow, trim, blow.", price: "$45", tags: "Lawn, Weekly", button: "Book", link: { href: "/book/" } },
    { title: "Aeration", text: "Once a year.", price: "$120" },
  ];
  const PCARDS = { id: "pr", type: "product-cards", content: { items: ROWS }, options: { columns: 3 } };

  test("each card: title, words, price, tags as chips, and its button", () => {
    const p = build([PCARDS]);
    assert.match(p.html, /<div class="ds-pcards[^"]*">/);
    assert.match(p.html, /<article class="ds-pcard">[^]*<h3>Weekly mowing<\/h3>[^]*<p class="ds-pcard-price">\$45<\/p>[^]*<li>Lawn<\/li><li>Weekly<\/li>[^]*<a class="ds-btn" href="\/book\/">Book<\/a>/);
    assert.ok(!(p.html.split("Aeration")[1] ?? "x ds-btn").includes("ds-btn"), "a card with no button words has no button");
    assert.match(cssOf(p), /@media \(max-width:767px\)\{\.ds-pcards\{grid-template-columns:1fr\}/, "one column on a phone");
  });
  test("Add from my shop turns the shop's products into rows (name, words, lowest price, category, product page)", () => {
    const rows = productRows([
      { id: "a", name: "Mulch bag", description: "Brown, 2 cu ft", image: "https://x.test/m.jpg", slug: "mulch", category: "Garden", variants: [{ price_id: "p1", price_cents: 650, currency: "USD", in_stock: true }, { price_id: "p2", price_cents: 900, currency: "USD", in_stock: true }] },
      { id: "b", name: "Gift card", variants: [{ price_id: "p3", price_cents: 2500, currency: "USD", in_stock: true }] },
    ], "/product/");
    assert.deepEqual(rows[0], { title: "Mulch bag", text: "Brown, 2 cu ft", image: { src: "https://x.test/m.jpg", alt: "Mulch bag" }, price: "From $6.50", tags: "Garden", button: "View", link: { href: "/product/?p=mulch" } });
    assert.equal(rows[1].price, "$25.00");
    assert.equal(rows[1].image, undefined);
  });
  test("an empty one says so in the Studio and prints nothing on the live page", () => {
    const empty = { id: "pr", type: "product-cards", content: { items: [] } };
    assert.ok(build([empty], { annotate: true }).html.includes("Add your first card"));
    assert.ok(!build([empty]).html.includes("Add your first card"));
  });
});

describe("Product line items", () => {
  const LINES = { id: "li", type: "product-line-items", content: { items: [{ name: "Weekly mowing", description: "April to October", qty: "28", price: "45" }, { name: "Spring cleanup", qty: "1", price: "$250.00" }] }, options: { total: true } };

  test("a table like a quote: item, quantity, price, amount, and the total", () => {
    const p = build([LINES]);
    assert.match(p.html, /<table class="ds-lines-t">[^]*<th scope="col">Item<\/th><th scope="col">Qty<\/th><th scope="col">Price<\/th><th scope="col">Amount<\/th>/);
    assert.match(p.html, /<td data-l="Item"><b>Weekly mowing<\/b><small>April to October<\/small><\/td><td data-l="Qty">28<\/td><td data-l="Price">\$45\.00<\/td><td data-l="Amount">\$1,260\.00<\/td>/);
    assert.match(p.html, /<tfoot><tr><th scope="row" colspan="3">Total<\/th><td>\$1,510\.00<\/td><\/tr><\/tfoot>/);
  });
  test("the money is counted in cents, and a price that is not a number is printed as typed and left out of the total", () => {
    assert.equal(lineTotalCents(lineRows([{ name: "a", qty: "3", price: "0.10" }, { name: "b", qty: "1", price: "Call us" }])), 30);
    const p = build([{ ...LINES, content: { items: [{ name: "Custom work", qty: "1", price: "Call us" }] } }]);
    assert.match(p.html, /<td data-l="Price">Call us<\/td><td data-l="Amount"><\/td>/);
  });
  test("Total off: no total row; on a phone each line stacks with its labels", () => {
    const p = build([{ ...LINES, options: { total: false } }]);
    assert.ok(!p.html.includes("<tfoot>"));
    assert.match(cssOf(p), /@media \(max-width:767px\)\{\.ds-lines-t thead\{/);
  });
});

describe("Custom field", () => {
  test("website: prints the stored value styled like text, with its label, and links a phone or an email", () => {
    const p = build([
      { id: "f1", type: "custom-field", content: { field: "business.phone", label: "Call", value: "(641) 555-0134" } },
      { id: "f2", type: "custom-field", content: { field: "business.email", value: "hello@summit.test" } },
      { id: "f3", type: "custom-field", content: { field: "business.name", value: "Summit Lawn" } },
    ]);
    assert.match(p.html, /<p class="ds-cf"><b>Call<\/b> <a href="tel:6415550134">\(641\) 555-0134<\/a><\/p>/);
    assert.match(p.html, /<p class="ds-cf"><a href="mailto:hello@summit\.test">hello@summit\.test<\/a><\/p>/);
    assert.match(p.html, /<p class="ds-cf"><span>Summit Lawn<\/span><\/p>/);
  });
  test("website: the business name falls back to the site's own name; any other empty field prints nothing live and a note in the Studio", () => {
    assert.match(build([{ id: "f", type: "custom-field", content: { field: "business.name" } }]).html, /<p class="ds-cf"><span>Summit Lawn<\/span><\/p>/);
    const empty = [{ id: "f", type: "custom-field", content: { field: "business.phone" } }];
    assert.ok(!bodyOf(build(empty)).includes("ds-cf"));
    assert.ok(build(empty, { annotate: true }).html.includes("Phone: not filled in yet"));
  });
  test("email: a contact field compiles to its merge tag with the fallback, a business field to the sender's tag", () => {
    const doc = page([
      { id: "e1", type: "custom-field", content: { field: "contact.first_name", label: "Hi", fallback: "there" } },
      { id: "e2", type: "custom-field", content: { field: "business.phone" } },
      { id: "ft", type: "email-footer", content: {} },
    ], "email");
    const out = compileEmail(doc, {});
    assert.match(out.html, /<p style="[^"]*">(?:<b>|<strong>)Hi(?:<\/b>|<\/strong>) \{\{first name\|there\}\}<\/p>/);
    assert.ok(out.html.includes("{{business phone}}"));
    assert.ok(out.text.includes("Hi {{first name|there}}"));
    assert.deepEqual(out.dropped, []);
  });
  test("email: a website-only field is never sent as a broken tag", () => {
    const out = compileEmail(page([{ id: "e", type: "custom-field", content: { field: "business.hours", value: "Mon to Fri" } }, { id: "ft", type: "email-footer", content: {} }], "email"), {});
    assert.match(out.html, /<p style="[^"]*">Mon to Fri<\/p>/);
    assert.ok(!out.html.includes("{{business hours"), "no tag LUMEN does not know");
    const blank = compileEmail(page([{ id: "e", type: "custom-field", content: { field: "business.hours" } }, { id: "ft", type: "email-footer", content: {} }], "email"), {});
    assert.ok(!blank.html.includes("hours"), "and nothing at all when there is no value");
  });
});

describe("Login: the door to the customer app", () => {
  const L = { id: "lg", type: "login", content: { title: "Customer sign in", body: "See your jobs, quotes and invoices.", button: "Sign in", link: { href: "https://customer.example.test/summit/" } } };

  test("with the address set: a card with the words and the Sign in button", () => {
    const p = build([L]);
    assert.match(p.html, /<div class="ds-login"><h3>Customer sign in<\/h3><p>See your jobs, quotes and invoices\.<\/p><a class="ds-btn" href="https:\/\/customer\.example\.test\/summit\/"[^>]*>Sign in<\/a><\/div>/);
    assert.ok(cssOf(p).includes(".ds-btn"), "the button's look ships");
    assert.ok(!/<input/.test(p.html), "the website never takes a password itself");
  });
  test("no address yet: Not set up yet in the Studio, nothing on the live page, and a line in the checks", () => {
    const blank = { id: "lg", type: "login", content: {} };
    const studio = build([blank], { annotate: true });
    assert.ok(studio.html.includes("Not set up yet"));
    const live = build([blank]);
    assert.ok(!bodyOf(live).includes("ds-login"));
    assert.ok(live.notes.some((n) => n.kind === "login"), "the page checks say it");
  });
});

describe("where a page goes", () => {
  test("a published website carries every one of them", () => {
    const s = site([
      { id: "oc", type: "off-canvas", content: { label: "Menu" }, children: [{ id: "ocp", type: "group", content: {}, children: [] }] },
      { id: "pr", type: "product-cards", content: { items: [{ title: "Mowing", price: "$45" }] } },
      { id: "li", type: "product-line-items", content: { items: [{ name: "Mowing", qty: "1", price: "45" }] } },
      { id: "cf", type: "custom-field", content: { field: "business.name" } },
      { id: "lg", type: "login", content: { link: { href: "https://customer.example.test/s/" } } },
      { id: "pc", type: "posts-carousel", content: { posts: [{ title: "Hello", link: { href: "/blog/hello/" } }] } },
    ]);
    const out = compileSite(s);
    const html = out.files["index.html"];
    const body = html.slice(html.indexOf("<body"));
    for (const cls of ['class="ds-oc"', 'class="ds-pcards"', 'class="ds-lines"', 'class="ds-cf"', 'class="ds-login"', 'class="ds-carw ds-pcar"']) assert.ok(body.includes(cls), cls);
  });
  test("a landing page LUMEN serves is one file with their CSS and scripts inside it", () => {
    const s = site([
      { id: "oc", type: "off-canvas", content: { label: "More" }, children: [{ id: "ocp", type: "group", content: {}, children: [{ id: "t", type: "text", content: { body: "<p>Inside</p>" } }] }] },
      { id: "pr", type: "product-cards", content: { items: [{ title: "Mowing", price: "$45" }] } },
    ]);
    const html = publishedLandingHtml(s, { formAction: "/api/v1/landing/t/s/submit" });
    assert.ok(html.includes("<style>") && html.includes(".ds-oc-panel{") && html.includes(".ds-pcards{"));
    assert.ok(/<script>[^]*\.ds-oc[^]*<\/script>/.test(html));
    assert.ok(!html.includes("data-ds-id"));
  });
  test("shop products reach the cards only through Add from my shop (the page holds what was picked)", () => {
    setShopContext({ shopKey: "shp_0123456789abcdef0123", apiBase: "https://api.example.test", products: [{ id: "a", name: "Mulch", variants: [{ price_id: "p", price_cents: 500, currency: "USD", in_stock: true }] }] });
    try { assert.ok(!bodyOf(build([{ id: "pr", type: "product-cards", content: { items: [] } }], { annotate: true })).includes("Mulch")); } finally { resetShopContext(); }
  });
});
