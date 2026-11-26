// test/design-ported-widgets.test.mjs: Gate D for the older WordPress-page builder (src/builder), which
// Design Studio (src/design) replaced for a Website, a Landing page and a Newsletter (11 and 12 Nov 2026).
// Register D-OFFER-NOT-IN-DESIGN-STUDIO (26 Nov 2026): these widgets were offered and existed only as tiles
// of the older registry. WORK_PROCESS section 9: a replacement screen never drops a feature without
// Brandon's own yes, so each is ported into Design Studio (design/widgets/ported.ts) or listed with its
// reason in test/fixtures/STUDIO_OFFER_LATER_2026-11-26.json.
//
//   Website        Book now, OLIVER invoice, Pay button (Elementor's Stripe Button), Text path, Table of
//                  contents, Facebook embed, Facebook page, Hotspot, Sitemap, Author box, Post navigation
//   Landing page   Book now, Pay button, Text path, Table of contents, Facebook embed, Facebook page,
//                  Hotspot, and Posts (covers posts, portfolio, loop-grid, taxonomy-filter, ia_posts)
//   Newsletter     Icon, Icon box, Price table, Price list, Raw HTML, Product cards, Posts, Book now;
//                  Footer and unsubscribe is the offer's unsubscribe_footer
//
// The tiles wait behind the same switch as the 26 Nov offered widgets (VITE_STUDIO_OFFERED_WIDGETS).
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import { normalizeSite, validateDoc } from "../src/design/schema.ts";
import { compilePage, compileSite } from "../src/design/compile.ts";
import { compileEmail } from "../src/design/email/compileEmail.ts";
import { publishedLandingHtml } from "../src/design/landing/fromLanding.ts";
import { WIDGETS } from "../src/design/widgets/index.ts";
import { widgetsForStudio } from "../src/design/studios.ts";
import { widgetsForMode } from "../src/design/modes.ts";
import { tileHeld } from "../src/design/offeredSwitch.ts";
import { panelGroupOf, tierOf } from "../src/design/panel.ts";
import { resetShopContext, setShopContext } from "../src/design/shopContext.ts";
import { bookingAddress, payChoices, tocEntries, PORTED_WIDGETS } from "../src/design/widgets/ported.ts";
import { OFFERS, SETTINGS_KEYS, norm } from "./helpers/familyContract.mjs";

const THEME = { skin: "signal", scheme: "light", preset: "simple" };
const page = (widgets, mode = "website") => ({ schema: "ia-design", version: 1, mode, id: "p", title: "Page", theme: THEME, sections: [{ id: "s", columns: [{ id: "c", widgets }] }] });
const site = (widgets, more = []) => normalizeSite({ schema: "ia-design-site", version: 1, id: "s", name: "Summit Lawn", theme: THEME, header: [], footer: [], pages: [page(widgets), ...more] });
const build = (widgets, o = {}) => { const s = site(widgets); return compilePage(s.pages[0], { site: s, ...o }); };
const tiles = (studio, on = true) => widgetsForStudio(studio, on).map((d) => d.type);
const cssOf = (p) => p.criticalCss + p.css;
const bodyOf = (p) => p.html.slice(p.html.indexOf("<body"));
const FOOT = { id: "ft", type: "email-footer", content: {} };
const email = (widgets) => compileEmail(page([...widgets, FOOT], "email"), {});
const SHOP = { shopKey: "shp_0123456789abcdef0123", apiBase: "https://api.example.test", orgName: "Summit Lawn", products: [
  { id: "a", name: "Spring cleanup", slug: "spring-cleanup", variants: [{ price_id: "price_small", label: "Small yard", price_cents: 12000, currency: "USD", in_stock: true }, { price_id: "price_big", label: "Large yard", price_cents: 18000, currency: "USD", in_stock: true }] },
  { id: "b", name: "Mulch, one yard", variants: [{ price_id: "price_mulch", price_cents: 4500, currency: "USD", in_stock: true }] },
] };

const WEB_NEW = ["book-now", "oliver-invoice", "pay-button", "text-path", "table-of-contents", "facebook-embed", "facebook-page", "hotspot", "sitemap", "author-box", "post-navigation", "price-list"];
const LANDING_NEW = ["book-now", "pay-button", "text-path", "table-of-contents", "facebook-embed", "facebook-page", "hotspot", "price-list", "posts"];
const EMAIL_NEW = ["icon", "icon-box", "price-table", "price-list", "html", "product-cards", "email-posts", "book-now"];

/* ═══════════════════════════════════════════════════════════════════════════
   Gate D: nothing the older registry offered is missing without a reason
   ═════════════════════════════════════════════════════════════════════════ */

describe("Gate D: Design Studio's own panel covers the offer, or the name is listed with its reason", () => {
  const LIST = JSON.parse(fs.readFileSync(new URL("./fixtures/STUDIO_OFFER_LATER_2026-11-26.json", import.meta.url), "utf8"));
  /** The offer names Design Studio's panel does NOT answer to (no tile's type, label or claimed name). */
  function owed(builder) {
    const have = new Set(widgetsForStudio(builder, true).flatMap((d) => [d.type, d.label, ...d.elementor]).map(norm));
    const b = OFFERS.builders[builder];
    const wanted = [...(b.elementor || []), ...(b.elementor_free || []), ...(b.elementor_pro || []), ...(b.canvas_pieces || []), ...(b.ia || [])];
    return wanted.filter((s) => { const t = SETTINGS_KEYS.widgets[s]?.title; return !have.has(norm(s)) && !(t && have.has(norm(t))); });
  }
  for (const builder of ["website", "landing", "newsletter"]) {
    test(`${builder}: every offered widget is a Design Studio tile, or is on the list`, () => {
      const listed = { ...LIST.later[builder], ...LIST.elsewhere[builder] };
      const missing = owed(builder);
      assert.deepEqual(missing.filter((n) => !(n in listed)), [], `${builder}: offered, not in Design Studio and not on the list`);
      // The list can only shrink: a name that has been built must come off it.
      assert.deepEqual(Object.keys(listed).filter((n) => !missing.includes(n)), [], `${builder}: listed as not built, but Design Studio has it`);
      for (const [n, why] of Object.entries(listed)) assert.ok(String(why).length > 30, `${builder}: ${n} has its reason written`);
    });
  }
  test("the count: 4 later on a website, 2 on a landing page, none in a newsletter", () => {
    assert.deepEqual([Object.keys(LIST.later.website).length, Object.keys(LIST.later.landing).length, Object.keys(LIST.later.newsletter).length], [4, 2, 0]);
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   The panel and the switch
   ═════════════════════════════════════════════════════════════════════════ */

describe("the panel: each ported widget is a tile where the older builder offered it", () => {
  test("Website Studio", () => { for (const t of WEB_NEW) assert.ok(tiles("website").includes(t), t); });
  test("Landing Page Studio (no OLIVER invoice, Sitemap, Author box or Post navigation: those need a website)", () => {
    for (const t of LANDING_NEW) assert.ok(tiles("landing").includes(t), t);
    for (const t of ["oliver-invoice", "sitemap", "author-box", "post-navigation", "email-posts"]) assert.ok(!tiles("landing").includes(t), `${t} is not on the landing panel`);
  });
  test("Newsletter Studio and Email Studio", () => {
    for (const s of ["newsletter", "email"]) {
      for (const t of EMAIL_NEW) assert.ok(tiles(s).includes(t), `${s}: ${t}`);
      for (const t of ["pay-button", "oliver-invoice", "hotspot", "table-of-contents", "facebook-page", "text-path"]) assert.ok(!tiles(s).includes(t), `${s}: ${t} is not offered in an email`);
    }
  });
  test("Footer and unsubscribe answers to the offer's unsubscribe_footer", () => {
    assert.ok(WIDGETS["email-footer"].elementor.includes("unsubscribe_footer"));
  });
  test("every new tile has a hint, a panel group and a plan (Pro where the offer file says Elementor Pro)", () => {
    for (const d of PORTED_WIDGETS) {
      assert.ok(d.hint && d.hint.length > 20, `${d.type} has a hint`);
      assert.ok(panelGroupOf(d), `${d.type} has a group`);
    }
    for (const t of ["pay-button", "table-of-contents", "facebook-embed", "facebook-page", "hotspot", "sitemap", "author-box", "post-navigation", "price-list"]) assert.equal(tierOf(t), "pro", t);
    for (const t of ["book-now", "oliver-invoice", "text-path", "email-posts"]) assert.equal(tierOf(t), "free", t);
  });
});

describe("the switch: the ported tiles wait with the others (VITE_STUDIO_OFFERED_WIDGETS)", () => {
  test("off: none of them is offered anywhere; on: they are back; every other tile is untouched", () => {
    for (const [s, list] of [["website", WEB_NEW], ["landing", LANDING_NEW], ["newsletter", EMAIL_NEW], ["email", EMAIL_NEW]]) {
      const off = tiles(s, false);
      const on = tiles(s, true);
      for (const t of list) assert.ok(!off.includes(t), `${s}: ${t} is held back`);
      for (const t of off) assert.ok(on.includes(t), `${s}: ${t} is still there with the switch on`);
    }
  });
  test("a widget that was already offered somewhere stays offered there with the switch off", () => {
    // Posts, Icon, Icon box, Price table, Raw HTML were website tiles before; only their NEW places wait.
    for (const t of ["posts", "icon", "icon-box", "price-table", "html"]) assert.ok(tiles("website", false).includes(t), `website keeps ${t}`);
    assert.equal(tileHeld("posts", "landing", "website"), true);
    assert.equal(tileHeld("posts", "website", "website"), false);
    assert.equal(tileHeld("icon", "newsletter", "email"), true);
    assert.equal(tileHeld("icon", "website", "website"), false);
  });
  test("a builder opened without a studio (its mode's list) holds them too", () => {
    const off = widgetsForMode("email", false).map((d) => d.type);
    for (const t of EMAIL_NEW) assert.ok(!off.includes(t), t);
    assert.ok(widgetsForMode("email", true).some((d) => d.type === "price-list"));
    assert.ok(!widgetsForMode("website", false).some((d) => d.type === "book-now"));
  });
  test("a page or an email that already holds one still compiles with the switch off", () => {
    assert.ok(bodyOf(build([{ id: "b", type: "book-now", content: { link: { href: "https://book.example.test/summit/" } } }])).includes("ds-btn"));
    assert.deepEqual(email([{ id: "pl", type: "price-list", content: { items: [{ title: "Mowing", price: "$45" }] } }]).dropped, []);
  });
  test("the schema accepts every new type", () => {
    for (const d of PORTED_WIDGETS) {
      const mode = d.modes.includes("website") ? "website" : "email";
      assert.deepEqual(validateDoc(page([{ id: "w1", type: d.type, content: {} }], mode), new Set(Object.keys(WIDGETS))), [], d.type);
    }
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   The money loop: Book now, OLIVER invoice, Pay button
   ═════════════════════════════════════════════════════════════════════════ */

describe("Book now: the Button twin that goes to the booking page", () => {
  const BOOK = { href: "https://book.example.test/summit-lawn/" };
  test("website: a real button to the booking page, in the Button's looks and sizes", () => {
    const p = build([{ id: "b", type: "book-now", content: { label: "Book a visit", link: BOOK }, options: { variant: "outline", size: "l" } }]);
    assert.match(bodyOf(p), /<a class="[^"]*ds-btn ds-outline ds-l[^"]*" href="https:\/\/book\.example\.test\/summit-lawn\/">Book a visit<\/a>/);
    assert.ok(cssOf(p).includes(".ds-btn{"), "the Button's CSS comes with it");
  });
  test("the words default to Book now", () => {
    assert.match(bodyOf(build([{ id: "b", type: "book-now", content: { link: BOOK } }])), />Book now<\/a>/);
  });
  test("no booking address yet: a note in the Studio, nothing on the live page, and a line in the checks", () => {
    const w = [{ id: "b", type: "book-now", content: {} }];
    const live = build(w);
    assert.ok(!bodyOf(live).includes("ds-btn"));
    assert.ok(live.notes.some((n) => n.kind === "book-now"), "the checks say it is not set up");
    assert.ok(build(w, { annotate: true }).html.includes("Not set up yet"));
    // "#" is the Button's empty link: never published as a booking button.
    assert.ok(!bodyOf(build([{ id: "b", type: "book-now", content: { link: { href: "#" } } }])).includes("ds-btn"));
  });
  test("Use my booking page: the business's booking address (where a visitor picks the page and the time); none when there is no live page", () => {
    const pages = [
      { booking_page_id: "1", is_active: false, url: "https://book.example.test/summit-lawn/old" },
      { booking_page_id: "2", is_active: true, url: "https://book.example.test/summit-lawn/estimates" },
      { booking_page_id: "3", is_active: true, is_main: true, url: "https://book.example.test/summit-lawn/book" },
    ];
    assert.equal(bookingAddress(pages), "https://book.example.test/summit-lawn/");
    assert.equal(bookingAddress({ data: pages.slice(0, 2) }), "https://book.example.test/summit-lawn/");
    assert.equal(bookingAddress([{ is_active: true, url: "http://localhost:5407/summit-lawn/lawn-care" }]), "http://localhost:5407/summit-lawn/");
    assert.equal(bookingAddress([{ is_active: true, url: "https://book.example.test/" }]), "", "an address with no business in it is not a booking address");
    assert.equal(bookingAddress([pages[0]]), "");
    assert.equal(bookingAddress([{ is_active: true, url: null }]), "");
    assert.equal(bookingAddress(null), "");
  });
  test("email: a table button to the booking page, and the plain-text part carries the address", () => {
    const out = email([{ id: "b", type: "book-now", content: { label: "Book now", link: BOOK } }]);
    assert.match(out.html, /<table role="presentation"[^>]*>.*<a href="https:\/\/book\.example\.test\/summit-lawn\/"[^>]*>Book now<\/a>/s);
    assert.ok(out.text.includes("Book now: https://book.example.test/summit-lawn/"));
    assert.deepEqual(out.dropped, []);
  });
  test("email: with no address it is left out (never a button that goes nowhere)", () => {
    const out = email([{ id: "b", type: "book-now", content: {} }]);
    assert.ok(!out.html.includes("Book now</a>"));
  });
  test("a landing page LUMEN serves carries it", () => {
    const html = publishedLandingHtml(site([{ id: "b", type: "book-now", content: { link: BOOK } }]), { formAction: "/x" });
    assert.ok(html.includes('href="https://book.example.test/summit-lawn/"') && html.includes(".ds-btn{"));
  });
});

describe("OLIVER invoice: the door to the customer's invoices, with the business's details and Book again", () => {
  const APP = { href: "https://customer.example.test/summit-lawn/" };
  test("the card: business name and contact, the invoice button to the customer app, and Book again", () => {
    const p = build([{ id: "i", type: "oliver-invoice", content: { name: "Summit Lawn & Landscape", phone: "(641) 555-0134", email: "hello@summit.test", link: APP, bookAgainLink: { href: "https://book.example.test/summit-lawn/" } } }]);
    const b = bodyOf(p);
    assert.match(b, /class="ds-inv"/);
    assert.ok(b.includes("Summit Lawn &amp; Landscape") && b.includes("(641) 555-0134") && b.includes("hello@summit.test"));
    assert.match(b, /<a class="ds-btn" href="https:\/\/customer\.example\.test\/summit-lawn\/">View and pay your invoice<\/a>/);
    assert.match(b, /<a class="ds-btn ds-outline" href="https:\/\/book\.example\.test\/summit-lawn\/">Schedule your next service<\/a>/);
  });
  test("the business name falls back to the site's name; Book again can be switched off", () => {
    const b = bodyOf(build([{ id: "i", type: "oliver-invoice", content: { link: APP, bookAgainLink: { href: "https://book.example.test/s/" } }, options: { showBookAgain: false } }]));
    assert.ok(b.includes("Summit Lawn"));
    assert.ok(!b.includes("Schedule your next service"));
  });
  test("the accent color is the author's (rule and buttons)", () => {
    const p = build([{ id: "i", type: "oliver-invoice", content: { link: APP }, options: { accent: "#B45309" } }]);
    assert.match(cssOf(p), /\.d-i\{[^}]*--ds-inv-accent:#B45309/i);
  });
  test("no customer app address: a note in the Studio, nothing on the live page", () => {
    const w = [{ id: "i", type: "oliver-invoice", content: {} }];
    assert.ok(!bodyOf(build(w)).includes("ds-inv"));
    assert.ok(build(w, { annotate: true }).html.includes("Not set up yet"));
  });
  test("it never prints an amount: the invoice itself is in the customer app, behind its sign-in", () => {
    const b = bodyOf(build([{ id: "i", type: "oliver-invoice", content: { link: APP } }], { annotate: true }));
    assert.ok(!/\$\d/.test(b.slice(b.indexOf("ds-inv"))));
  });
});

describe("Pay button (Elementor's Stripe Button): one product of the OLIVER shop, paid on OLIVER Payments", () => {
  const PAY = (content = {}, options = {}) => [{ id: "pay", type: "pay-button", content: { price: "price_mulch", name: "Mulch, one yard", amount: "$45.00", ...content }, options }];
  test("the published page: the name and price, the button, the shop, the price and the quantity", () => {
    setShopContext(SHOP);
    try {
      const p = build(PAY({}, { qty: 2 }));
      const b = bodyOf(p);
      assert.match(b, /<div class="ds-pay" data-shop="shp_0123456789abcdef0123" data-api="https:\/\/api\.example\.test" data-price="price_mulch" data-qty="2"/);
      assert.ok(b.includes("Mulch, one yard") && b.includes("$45.00"));
      assert.match(b, /<button type="button" class="ds-btn">Buy now<\/button>/);
      assert.ok(p.js.includes("/checkout") && p.js.includes("price_id"), "its script sends the buyer to checkout");
      assert.ok(b.includes("<noscript>"));
    } finally { resetShopContext(); }
  });
  test("the server prices the order: the page never sends an amount", () => {
    setShopContext(SHOP);
    try {
      const p = build(PAY());
      const sent = /JSON\.stringify\(\{items:[^}]*\}\]/.exec(p.js)?.[0] ?? p.js;
      assert.ok(!/amount/.test(sent), "only the price id and the quantity are sent");
    } finally { resetShopContext(); }
  });
  test("After paying, go to: the page's own address on this site", () => {
    setShopContext(SHOP);
    try {
      assert.match(bodyOf(build(PAY({ after: { href: "/thank-you/" } }))), /data-return="\/thank-you\/"/);
    } finally { resetShopContext(); }
  });
  test("no shop, or nothing picked: a note in the Studio, nothing on the live page", () => {
    const none = build(PAY());
    assert.ok(!bodyOf(none).includes("ds-pay"), "no shop connected: nothing live");
    assert.ok(none.notes.some((n) => n.kind === "pay-button"));
    assert.ok(build(PAY(), { annotate: true }).html.includes("not connected to a shop"));
    setShopContext(SHOP);
    try {
      const w = [{ id: "pay", type: "pay-button", content: {} }];
      assert.ok(!bodyOf(build(w)).includes('class="ds-pay"'));
      assert.ok(build(w, { annotate: true }).html.includes("Pick what this button sells"));
    } finally { resetShopContext(); }
  });
  test("a publish made on a schedule (no Studio open, so no shop context) still knows the shop the page was given", () => {
    const kept = PAY({ shop: "shp_0123456789abcdef0123", api: "https://api.example.test" });
    assert.match(bodyOf(build(kept)), /<div class="ds-pay" data-shop="shp_0123456789abcdef0123" data-api="https:\/\/api\.example\.test" data-price="price_mulch"/);
    // Only an https address is ever kept as the shop's address.
    assert.ok(!bodyOf(build(PAY({ shop: "shp_0123456789abcdef0123", api: "javascript:alert(1)" }))).includes("ds-pay"));
    assert.ok(!bodyOf(build(PAY({ shop: "shp_0123456789abcdef0123", api: "http://plain.example.test" }))).includes("ds-pay"));
  });
  test("Pick from my shop: one choice per price, named and priced", () => {
    assert.deepEqual(payChoices(SHOP.products), [
      { price: "price_small", name: "Spring cleanup: Small yard", amount: "$120.00" },
      { price: "price_big", name: "Spring cleanup: Large yard", amount: "$180.00" },
      { price: "price_mulch", name: "Mulch, one yard", amount: "$45.00" },
    ]);
  });
  test("the quantity stays between 1 and 99", () => {
    setShopContext(SHOP);
    try {
      assert.match(bodyOf(build(PAY({}, { qty: 500 }))), /data-qty="99"/);
      assert.match(bodyOf(build(PAY({}, { qty: 0 }))), /data-qty="1"/);
    } finally { resetShopContext(); }
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   Posts on a landing page
   ═════════════════════════════════════════════════════════════════════════ */

describe("Posts on a landing page (covers posts, portfolio, loop-grid, taxonomy-filter and ia_posts)", () => {
  test("the Posts tile answers to all five offer names", () => {
    for (const n of ["posts", "ia_posts", "loop-grid", "portfolio", "taxonomy-filter"]) assert.ok(WIDGETS.posts.elementor.includes(n), n);
    assert.ok(tiles("landing").includes("posts"));
  });
  test("a landing page draws the cards its author added, with the filter bar over their categories", () => {
    const cards = [
      { title: "Patio in Ames", excerpt: "Before and after.", link: { href: "https://example.test/patio" }, category: "Patios" },
      { title: "Spring cleanup", excerpt: "A weekend job.", link: { href: "https://example.test/spring" }, category: "Lawns" },
    ];
    const html = publishedLandingHtml(site([{ id: "ps", type: "posts", content: { posts: cards }, options: { post_skin: "signal", filter_bar: "yes" } }]), { formAction: "/x" });
    assert.ok(html.includes("Patio in Ames") && html.includes("Spring cleanup"));
    assert.ok(html.includes("Patios") && html.includes("Lawns"));
    assert.ok(!html.includes("This is a sample post"), "never a sample on a published page");
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   The rest: website and landing
   ═════════════════════════════════════════════════════════════════════════ */

describe("Text path", () => {
  test("the words follow the picked curve as real text (selectable, read by screen readers)", () => {
    const b = bodyOf(build([{ id: "tp", type: "text-path", content: { text: "Lawns done right" }, options: { path: "arc" } }]));
    assert.match(b, /<div class="ds-tp[^"]*"><svg [^>]*viewBox="0 0 500 140"[^>]*role="img" aria-label="Lawns done right">/);
    assert.match(b, /<path id="tp-path" d="M10,125 Q250,-45 490,125"/);
    assert.match(b, /<textPath href="#tp-path"[^>]*>Lawns done right<\/textPath>/);
  });
  test("every path of the older widget is there except a custom SVG", () => {
    assert.deepEqual(WIDGETS["text-path"].options.path.choices.map((c) => c.value), ["wave", "arc", "circle", "line", "oval", "spiral"]);
    for (const path of ["wave", "circle", "line", "oval", "spiral"]) assert.ok(bodyOf(build([{ id: "tp", type: "text-path", content: { text: "A" }, options: { path } }])).includes("<textPath"), path);
  });
  test("Starting point, Show path, right to left and a link", () => {
    const b = bodyOf(build([{ id: "tp", type: "text-path", content: { text: "Go", link: { href: "/contact/" } }, options: { start: 25, showPath: true, direction: "rtl" } }]));
    assert.match(b, /startOffset="25%"/);
    assert.match(b, /class="ds-tp-line ds-tp-show"/);
    assert.match(b, /direction="rtl"/);
    assert.match(b, /<a href="\/contact\/"><text/);
  });
  test("it starts 600px wide (as wide as a whole column the words were huge); 0 lets it fill the column", () => {
    assert.match(cssOf(build([{ id: "tp", type: "text-path", content: { text: "A" } }])), /\.d-tp\{[^}]*--ds-tp-w:600px/);
    assert.ok(!/--ds-tp-w/.test(cssOf(build([{ id: "tp", type: "text-path", content: { text: "A" }, options: { width: 0 } }])).replace(/var\(--ds-tp-w[^)]*\)/g, "")));
  });
  test("no words: a note in the Studio, nothing live", () => {
    const w = [{ id: "tp", type: "text-path", content: { text: " " } }];
    assert.ok(!bodyOf(build(w)).includes("ds-tp"));
    assert.ok(build(w, { annotate: true }).html.includes("Type the words"));
  });
});

describe("Table of contents", () => {
  const PAGE = [
    { id: "toc", type: "table-of-contents", content: {} },
    { id: "h1", type: "heading", content: { text: "Our services" }, options: { level: "h2" } },
    { id: "h2", type: "heading", content: { text: "Mowing" }, options: { level: "h3" } },
    { id: "h3", type: "heading", content: { text: "Fine print" }, options: { level: "h4" } },
    { id: "h4", type: "heading", content: { text: "Prices" }, options: { level: "h2" } },
  ];
  test("the page's own headings, down to the level picked, nested", () => {
    assert.deepEqual(tocEntries(page(PAGE), 3), [{ text: "Our services", level: 2 }, { text: "Mowing", level: 3 }, { text: "Prices", level: 2 }]);
    assert.equal(tocEntries(page(PAGE), 6).length, 4);
  });
  test("drawn in the page without a script (the list is in the HTML), with its title and marker", () => {
    const b = bodyOf(build(PAGE));
    assert.match(b, /<nav class="ds-toc[^"]*" aria-label="Table of contents" data-tags="h2,h3"/);
    assert.match(b, /<ol class="ds-toc-list">.*Our services.*<ol>.*Mowing.*<\/ol>.*Prices.*<\/ol>/s);
    assert.ok(!b.slice(b.indexOf("ds-toc"), b.indexOf("</nav>")).includes("Fine print"));
  });
  test("the script turns each line into a link that jumps to its heading", () => {
    const p = build(PAGE);
    assert.ok(p.js.includes(".ds-toc") && p.js.includes("scrollIntoView") === false, "plain #links, no scroll code");
    assert.ok(/\.id=/.test(p.js) && /href/.test(p.js));
  });
  test("bullets, a flat list and no fold are choices; the fold is a <details> that works without a script", () => {
    const b = bodyOf(build([{ ...PAGE[0], options: { marker: "bullets", nested: false, fold: true } }, ...PAGE.slice(1)]));
    assert.match(b, /<details open><summary[^>]*>Table of contents<\/summary><ul class="ds-toc-list">/);
    assert.ok(!/<ul class="ds-toc-list">.*<ul>/s.test(b.slice(b.indexOf("ds-toc"), b.indexOf("</nav>"))), "flat");
    const plain = bodyOf(build([{ ...PAGE[0], options: { fold: false } }, ...PAGE.slice(1)]));
    assert.ok(!plain.includes("<details"));
  });
  test("the list is every heading the built page has (a Text widget's headings, a card's title), as the published page's script finds them", () => {
    const W = [
      { id: "toc", type: "table-of-contents", content: {}, options: { deepest: "h4" } },
      { id: "h1", type: "heading", content: { text: "Our services" }, options: { level: "h2" } },
      { id: "tx", type: "text", content: { body: "<h2>Pricing &amp; plans</h2><p>words</p><h3>Mowing\n   weekly</h3><h5>too deep</h5><h2> </h2>" } },
      { id: "h2", type: "heading", content: { text: "Contact" }, options: { level: "h2" } },
    ];
    const b = bodyOf(build(W));
    const nav = b.slice(b.indexOf("<nav"), b.indexOf("</nav>"));
    assert.match(nav, /Our services.*Pricing &amp; plans.*<ol>.*Mowing weekly.*<\/ol>.*Contact/s);
    assert.ok(!nav.includes("too deep"), "deeper than the level picked");
    assert.ok(!b.includes("<!--ds-toc"), "the markers never reach the page");
  });
  test("the table of contents' own title is not listed in it", () => {
    const b = bodyOf(build([{ id: "toc", type: "table-of-contents", content: { title: "On this page" }, options: { titleTag: "h2", fold: false } }, { id: "h1", type: "heading", content: { text: "Alpha" }, options: { level: "h2" } }]));
    const list = b.slice(b.indexOf('<ol class="ds-toc-list">'), b.indexOf("</nav>"));
    assert.ok(list.includes("Alpha") && !list.includes("On this page"));
  });
  test("a page with no headings prints the words for it", () => {
    assert.ok(bodyOf(build([{ id: "toc", type: "table-of-contents", content: { empty: "Nothing to list yet." } }])).includes("Nothing to list yet."));
  });
});

describe("Facebook page and Facebook embed", () => {
  test("Facebook page: Facebook's own frame for the page, with the layout and switches", () => {
    const b = bodyOf(build([{ id: "fb", type: "facebook-page", content: { url: "https://www.facebook.com/summitlawn" }, options: { tabs: "events", smallHeader: true, cover: false, height: 600 } }]));
    assert.match(b, /<iframe [^>]*src="https:\/\/www\.facebook\.com\/plugins\/page\.php\?href=https%3A%2F%2Fwww\.facebook\.com%2Fsummitlawn&amp;tabs=events&amp;width=340&amp;height=600&amp;small_header=true&amp;hide_cover=true&amp;show_facepile=true&amp;hide_cta=false[^"]*"/);
    assert.match(b, /title="Facebook page"/);
    assert.match(b, /loading="lazy"/);
  });
  test("Facebook embed: a post, a video or a comment", () => {
    const one = (kind, options = {}) => bodyOf(build([{ id: "fe", type: "facebook-embed", content: { url: "https://www.facebook.com/summitlawn/posts/123" }, options: { kind, ...options } }]));
    assert.match(one("post", { fullPost: true }), /plugins\/post\.php\?href=[^"]*&amp;show_text=true/);
    assert.match(one("video", { autoplay: true }), /plugins\/video\.php\?href=[^"]*&amp;autoplay=true/);
    assert.match(one("comment", { parent: true }), /plugins\/comment_embed\.php\?href=[^"]*&amp;include_parent=true/);
  });
  test("only a facebook.com address is ever framed; anything else is a note in the Studio and nothing live", () => {
    for (const url of ["", "https://evil.example.test/facebook.com", "javascript:alert(1)", "http://facebook.com.evil.test/x"]) {
      const w = [{ id: "fb", type: "facebook-page", content: { url } }];
      assert.ok(!bodyOf(build(w)).includes("<iframe"), url);
      assert.ok(build(w, { annotate: true }).html.includes("Paste your Facebook page address"), url);
    }
  });
});

describe("Hotspot", () => {
  const IMG = { src: "/media/0123456789abcdef.jpg", alt: "The yard", width: 1200, height: 800 };
  const SPOTS = [{ label: "Patio", body: "Laid in May.", x: 25, y: 40 }, { label: "Beds", body: "Mulched.", x: 70, y: 65, link: { href: "/beds/" } }];
  test("one picture with numbered points, each placed by percent and holding its words", () => {
    const b = bodyOf(build([{ id: "hs", type: "hotspot", content: { image: IMG, spots: SPOTS } }]));
    assert.match(b, /<figure class="ds-hs ds-hs-click[^"]*">/);
    assert.match(b, /<li style="left:25%;top:40%">/);
    assert.match(b, /<li style="left:70%;top:65%">/);
    assert.ok(b.includes("Laid in May.") && b.includes('href="/beds/"'));
    assert.match(b, /<summary class="ds-hs-dot"[^>]*>1<\/summary>/);
  });
  test("click opens without a script (details); hover and always are the other triggers", () => {
    const one = (trigger) => bodyOf(build([{ id: "hs", type: "hotspot", content: { image: IMG, spots: SPOTS }, options: { trigger } }]));
    assert.ok(one("click").includes("<details"));
    assert.ok(!one("hover").includes("<details") && one("hover").includes("ds-hs-hover"));
    assert.ok(one("always").includes("ds-hs-always"));
  });
  test("a point outside the picture is pulled back inside it", () => {
    const b = bodyOf(build([{ id: "hs", type: "hotspot", content: { image: IMG, spots: [{ label: "Out", x: 140, y: -20 }] } }]));
    assert.match(b, /<li style="left:100%;top:0%">/);
  });
  test("no picture: a note in the Studio, nothing live", () => {
    const w = [{ id: "hs", type: "hotspot", content: { spots: SPOTS } }];
    assert.ok(!bodyOf(build(w)).includes("ds-hs"));
    assert.ok(build(w, { annotate: true }).html.includes("Pick the picture"));
  });
});

describe("Sitemap", () => {
  const more = [{ ...page([]), id: "about", title: "About us", meta: { slug: "about" } }, { ...page([]), id: "contact", title: "Contact", meta: { slug: "contact" } }];
  test("every page of the site as a link, in columns, under its title", () => {
    const s = site([{ id: "sm", type: "sitemap", content: { title: "Pages" }, options: { columns: 3 } }], more);
    const p = compilePage(s.pages[0], { site: s });
    const b = bodyOf(p);
    assert.match(b, /<nav class="ds-sitemap[^"]*" aria-label="Sitemap">/);
    assert.match(b, /<a href="\/about\/">About us<\/a>/);
    assert.match(b, /<a href="\/contact\/">Contact<\/a>/);
    assert.match(b, /<a href="\/" aria-current="page">Page<\/a>/);
    assert.match(cssOf(p), /--ds-sm-cols:3/);
  });
  test("extra links the author adds are listed under their own title; nofollow is a switch", () => {
    const s = site([{ id: "sm", type: "sitemap", content: { moreTitle: "Elsewhere", links: [{ label: "Our reviews", link: { href: "https://example.test/reviews" } }] }, options: { nofollow: true } }], more);
    const b = bodyOf(compilePage(s.pages[0], { site: s }));
    assert.ok(b.includes("Elsewhere"));
    assert.match(b, /<a href="https:\/\/example\.test\/reviews" rel="nofollow">Our reviews<\/a>/);
  });
});

describe("Author box and Post navigation", () => {
  test("Author box: picture, name, a few lines and a button, laid out as picked", () => {
    const b = bodyOf(build([{ id: "ab", type: "author-box", content: { name: "Dana Reyes", bio: "Owner since 2017.", linkText: "All posts", link: { href: "/blog/" } }, options: { layout: "above", showLink: true, nameTag: "h3" } }]));
    assert.match(b, /<div class="ds-author ds-au-above[^"]*">/);
    assert.match(b, /<h3 class="ds-au-name">Dana Reyes<\/h3>/);
    assert.ok(b.includes("Owner since 2017.") && /<a class="ds-btn[^"]*" href="\/blog\/">All posts<\/a>/.test(b));
  });
  test("Author box: each piece can be switched off; with no name and no words it is a note in the Studio", () => {
    const b = bodyOf(build([{ id: "ab", type: "author-box", content: { name: "Dana", bio: "Words." }, options: { showBio: false } }]));
    assert.ok(b.includes("Dana") && !b.includes("Words."));
    const w = [{ id: "ab", type: "author-box", content: {} }];
    assert.ok(!bodyOf(build(w)).includes("ds-author"));
    assert.ok(build(w, { annotate: true }).html.includes("Add the author"));
  });
  test("Post navigation: the two links with their labels, titles and arrows", () => {
    const b = bodyOf(build([{ id: "pn", type: "post-navigation", content: { prevTitle: "Spring cleanup", prevLink: { href: "/blog/spring/" }, nextTitle: "Mulch 101", nextLink: { href: "/blog/mulch/" } } }]));
    assert.match(b, /<nav class="ds-pnav ds-pnav-lines" aria-label="Posts">/);
    assert.match(b, /<a class="ds-pnav-prev" href="\/blog\/spring\/" rel="prev">.*Previous.*Spring cleanup.*<\/a>/s);
    assert.match(b, /<a class="ds-pnav-next" href="\/blog\/mulch\/" rel="next">.*Next.*Mulch 101.*<\/a>/s);
  });
  test("Post navigation: one side only prints that side; neither is a note in the Studio and nothing live", () => {
    const b = bodyOf(build([{ id: "pn", type: "post-navigation", content: { nextTitle: "Mulch 101", nextLink: { href: "/blog/mulch/" } }, options: { showLabel: false, showArrow: false, borders: false } }]));
    assert.ok(!b.includes("ds-pnav-prev") && b.includes("ds-pnav-next") && !b.includes(">Next<") && !b.includes("ds-pnav-lines"));
    const w = [{ id: "pn", type: "post-navigation", content: {} }];
    assert.ok(!bodyOf(build(w)).includes("ds-pnav"));
    assert.ok(build(w, { annotate: true }).html.includes("Add the address"));
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   Price list (website, landing, email) and the newsletter's ported widgets
   ═════════════════════════════════════════════════════════════════════════ */

describe("Price list: a row per item with its price on the right, like a menu", () => {
  const ITEMS = [{ title: "Weekly mowing", price: "$45", description: "Mow, trim and blow.", link: { href: "/mowing/" } }, { title: "Aeration", price: "$120" }];
  test("website: title, the line between, price, and the words under", () => {
    const b = bodyOf(build([{ id: "pl", type: "price-list", content: { items: ITEMS } }]));
    assert.match(b, /<ul class="ds-pl ds-pl-dotted[^"]*">/);
    assert.match(b, /<a href="\/mowing\/">Weekly mowing<\/a>/);
    assert.match(b, /<span class="ds-pl-p">\$45<\/span>/);
    assert.ok(b.includes("Mow, trim and blow."));
  });
  test("the line between the title and the price is a choice, none included", () => {
    assert.ok(bodyOf(build([{ id: "pl", type: "price-list", content: { items: ITEMS }, options: { separator: "none" } }])).includes("ds-pl-none"));
  });
  test("email: a table row per item, the price on the right, no classes", () => {
    const out = email([{ id: "pl", type: "price-list", content: { items: ITEMS } }]);
    assert.match(out.html, /<table role="presentation" width="100%"[^>]*>.*Weekly mowing.*<td align="right"[^>]*>\$45<\/td>/s);
    assert.ok(out.text.includes("Weekly mowing: $45") && out.text.includes("Aeration: $120"));
    assert.deepEqual(out.dropped, []);
  });
  test("an empty list: a note in the Studio, nothing live", () => {
    const w = [{ id: "pl", type: "price-list", content: { items: [] } }];
    assert.ok(!bodyOf(build(w)).includes("ds-pl"));
    assert.ok(build(w, { annotate: true }).html.includes("Add your first item"));
  });
});

describe("the newsletter: widgets the older email builder drew, now in Email and Newsletter Studio", () => {
  test("Icon: a character every inbox draws (inboxes do not show SVG), in the action color, linked when asked", () => {
    const out = email([{ id: "ic", type: "icon", content: { icon: "phone", link: { href: "tel:+16415550134" } }, options: { size: 40 } }]);
    assert.match(out.html, /<a href="tel:\+16415550134"[^>]*>&#9742;&#65038;<\/a>/);
    assert.ok(!out.html.includes("<svg"));
    assert.deepEqual(out.dropped, []);
    assert.match(email([{ id: "ic", type: "icon", content: { icon: "no-such-icon" } }]).html, /&#9679;&#65038;/, "an unknown icon is a dot, never nothing");
  });
  test("Icon box: the symbol, the title, the words and the link", () => {
    const out = email([{ id: "ib", type: "icon-box", content: { icon: "leaf", title: "Greener lawns", body: "<p>Fed four times a year.</p>", link: { href: "https://example.test/lawns" } } }]);
    assert.ok(out.html.includes("&#10048;") && out.html.includes("Greener lawns") && out.html.includes("Fed four times a year."));
    assert.match(out.html, /<a href="https:\/\/example\.test\/lawns"[^>]*>Greener lawns<\/a>/);
    assert.ok(out.text.includes("Greener lawns"));
    assert.deepEqual(out.dropped, []);
  });
  test("Price table: one plan as a card drawn with tables (name, price, was, per, what is included, button, ribbon)", () => {
    const out = email([{ id: "pt", type: "price-table", content: { name: "Standard", price: "$99", was: "$129", period: "per month", features: [{ text: "Weekly visits" }, { text: "Edging" }], button: "Choose", link: { href: "https://example.test/buy" }, ribbon: "Popular", note: "Cancel any time" } }]);
    for (const s of ["Standard", "$99", "$129", "per month", "Weekly visits", "Edging", "Popular", "Cancel any time"]) assert.ok(out.html.includes(s), s);
    assert.match(out.html, /<a href="https:\/\/example\.test\/buy"[^>]*>Choose<\/a>/);
    assert.match(out.html, /text-decoration:line-through[^>]*>\$129/);
    assert.ok(out.text.includes("Standard") && out.text.includes("$99 per month") && out.text.includes("- Weekly visits"));
    assert.deepEqual(out.dropped, []);
  });
  test("Raw HTML: goes in as typed, minus anything an inbox must never run", () => {
    const out = email([{ id: "h", type: "html", content: { code: '<table><tr><td style="color:red">Mine</td></tr></table><script>alert(1)</script><img src="x" onerror="alert(2)"><iframe src="https://x.test"></iframe>' } }]);
    assert.ok(out.html.includes('<td style="color:red">Mine</td>'));
    assert.ok(!/<script|onerror|<iframe/i.test(out.html));
    assert.deepEqual(out.dropped, []);
    assert.ok(out.notes.some((n) => n.kind === "raw-html"));
  });
  test("Product cards: two across, each with its picture, name, price, words and button", () => {
    const out = email([{ id: "pc", type: "product-cards", content: { items: [
      { title: "Mulch", price: "$45", text: "By the yard.", button: "Order", link: { href: "https://example.test/mulch" }, image: { src: "https://example.test/m.jpg", alt: "Mulch", width: 600, height: 450 } },
      { title: "Sod", price: "From $2", text: "Per square foot." },
      { title: "Seed", price: "$30" },
    ] } }]);
    for (const s of ["Mulch", "$45", "By the yard.", "Sod", "From $2", "Seed"]) assert.ok(out.html.includes(s), s);
    assert.match(out.html, /<img src="https:\/\/example\.test\/m\.jpg" alt="Mulch"/);
    assert.match(out.html, /<a href="https:\/\/example\.test\/mulch"[^>]*>Order<\/a>/);
    assert.equal((out.html.match(/class="ecol"/g) || []).length >= 3, true, "cells that stack on a phone");
    assert.deepEqual(out.dropped, []);
  });
  test("Posts: the stories the author added, each with its picture, title, summary, date and Read more", () => {
    const out = email([{ id: "ep", type: "email-posts", content: { more: "Read it", posts: [
      { title: "Five signs your lawn needs care", excerpt: "What to look for.", link: { href: "https://example.test/blog/five" }, date: "November 3, 2026", image: { src: "https://example.test/a.jpg", alt: "A lawn", width: 600, height: 400 } },
      { title: "Meet the crew", link: { href: "https://example.test/blog/crew" } },
    ] } }]);
    assert.match(out.html, /<a href="https:\/\/example\.test\/blog\/five"[^>]*>Five signs your lawn needs care<\/a>/);
    assert.ok(out.html.includes("What to look for.") && out.html.includes("November 3, 2026") && out.html.includes("Read it"));
    assert.ok(out.text.includes("Meet the crew: https://example.test/blog/crew"));
    assert.deepEqual(out.dropped, []);
    // Switches: no picture, no date.
    const lean = email([{ id: "ep", type: "email-posts", content: { posts: [{ title: "T", date: "Nov 3", link: { href: "https://example.test/t" }, image: { src: "https://example.test/a.jpg", alt: "", width: 600, height: 400 } }] }, options: { showImage: false, showDate: false } }]);
    assert.ok(!lean.html.includes("a.jpg") && !lean.html.includes("Nov 3"));
  });
  test("Posts with no stories: a note while editing, nothing in the sent email", () => {
    const doc = page([{ id: "ep", type: "email-posts", content: { posts: [] } }, FOOT], "email");
    assert.ok(!compileEmail(doc, {}).html.includes("Add your first story"));
    assert.ok(compileEmail(doc, { annotate: true }).html.includes("Add your first story"));
  });
  test("nothing the email set gained needs a script or a class with no stylesheet", () => {
    const out = email([
      { id: "ic", type: "icon", content: { icon: "star" } },
      { id: "pl", type: "price-list", content: { items: [{ title: "A", price: "$1" }] } },
      { id: "pt", type: "price-table", content: {} },
      { id: "b", type: "book-now", content: { link: { href: "https://book.example.test/s/" } } },
    ]);
    assert.ok(!/<script/i.test(out.html));
    assert.ok(!/class="ds-/.test(out.html));
  });
});

describe("where a page goes", () => {
  test("a published website carries every ported widget, and its scripts only where one is used", () => {
    setShopContext(SHOP);
    try {
      const s = site([
        { id: "bn", type: "book-now", content: { link: { href: "https://book.example.test/s/" } } },
        { id: "inv", type: "oliver-invoice", content: { link: { href: "https://customer.example.test/s/" } } },
        { id: "pay", type: "pay-button", content: { price: "price_mulch", name: "Mulch", amount: "$45.00" } },
        { id: "tp", type: "text-path", content: { text: "Hello" } },
        { id: "toc", type: "table-of-contents", content: {} },
        { id: "fb", type: "facebook-page", content: { url: "https://www.facebook.com/summitlawn" } },
        { id: "hs", type: "hotspot", content: { image: { src: "/media/0123456789abcdef.jpg", alt: "", width: 800, height: 600 }, spots: [{ label: "A", x: 10, y: 10 }] } },
        { id: "sm", type: "sitemap", content: {} },
        { id: "ab", type: "author-box", content: { name: "Dana" } },
        { id: "pn", type: "post-navigation", content: { nextTitle: "N", nextLink: { href: "/n/" } } },
        { id: "pl", type: "price-list", content: { items: [{ title: "A", price: "$1" }] } },
      ]);
      const out = compileSite(s);
      const html = out.files["index.html"];
      const body = html.slice(html.indexOf("<body"));
      for (const cls of ["ds-btn", "ds-inv", "ds-pay", "ds-tp", "ds-toc", "ds-fb", "ds-hs", "ds-sitemap", "ds-author", "ds-pnav", "ds-pl"]) assert.ok(body.includes(`class="${cls}`), cls);
      const plain = compileSite(site([{ id: "h", type: "heading", content: { text: "Hi" } }]));
      assert.ok(!JSON.stringify(plain.files).includes("ds-pay"), "a page without one ships none of their code");
    } finally { resetShopContext(); }
  });
});
