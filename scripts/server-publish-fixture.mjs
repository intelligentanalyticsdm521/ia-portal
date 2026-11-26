// scripts/server-publish-fixture.mjs - the one design arion-api's parity test compiles with the bundle and
// compares to the Portal's own compileForPublish (scripts/build-server-publish.mjs writes both halves).
// A sample site with a Posts widget, a blog page and a Newsletters page, five posts with categories and
// tags, a Brand kit and a Brand kit icon, the live address. Everything is plain JSON (arion reads it).
import { iaSampleSite, IA_SAMPLE_KIT } from "../src/design/samples/iaHome.ts";

// A 1x1 PNG: the icon pack's every size (the bytes only need to be a real PNG).
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

export function parityInputs() {
  const site = iaSampleSite();
  site.pages[0].sections.push({ id: "latest", columns: [{ id: "latest-c1", widgets: [{ id: "lp", type: "posts", content: { posts: [], source: "latest" }, options: { count: 3 } }] }] });
  // The offer file's widgets (26 Nov 2026): a Posts carousel publish fills, an Off-canvas and a Carousel whose slide holds
  // widgets (their Containers), Product cards, Product line items, a Custom field and a Login.
  site.pages[0].sections.push({ id: "offered", columns: [{ id: "offered-c1", widgets: [
    { id: "opc", type: "posts-carousel", content: { posts: [], source: "latest" }, options: { count: 4, arrows: true, dots: true } },
    { id: "ooc", type: "off-canvas", content: { label: "Open hours", title: "Hours" }, children: [{ id: "ooc-p", type: "group", content: {}, children: [{ id: "ooc-h", type: "heading", content: { text: "We are open" }, options: { level: "h3" } }] }] },
    { id: "ocar", type: "carousel", content: { slides: [{ title: "One", panel: "ocar-1" }, { title: "Two", panel: "ocar-2" }] }, options: { arrows: true }, children: [
      { id: "ocar-1", type: "group", content: {}, children: [{ id: "ocar-1-b", type: "button", content: { label: "Book", link: { href: "/contact/" } } }] },
      { id: "ocar-2", type: "group", content: {}, children: [{ id: "ocar-2-t", type: "text", content: { body: "<p>Second slide</p>" } }] },
    ] },
    { id: "opr", type: "product-cards", content: { items: [{ title: "Weekly mowing", price: "$45", text: "Mow, trim, blow.", tags: "Lawn, Weekly", button: "Book", link: { href: "/contact/" } }] } },
    { id: "oli", type: "product-line-items", content: { items: [{ name: "Weekly mowing", description: "April to October", qty: "28", price: "45" }, { name: "Custom work", qty: "1", price: "Call us" }] } },
    { id: "ocf", type: "custom-field", content: { field: "business.phone", label: "Call", value: "(641) 555-0134" } },
    { id: "olg", type: "login", content: { link: { href: "https://customer.example.org/sample/" } } },
  ] }] });
  // Ported from the older WordPress-page builder (Gate D, 26 Nov 2026; design/widgets/ported.ts): every one that draws on a
  // website, the Pay button with the shop it was given (a scheduled publish has no Studio open to say which shop).
  site.pages[0].sections.push({ id: "ported", columns: [{ id: "ported-c1", widgets: [
    { id: "pbn", type: "book-now", content: { label: "Book now", link: { href: "https://book.example.org/sample/" } }, options: { size: "l" } },
    { id: "pinv", type: "oliver-invoice", content: { name: "Sample Co", phone: "(641) 555-0134", link: { href: "https://customer.example.org/sample/" }, bookAgainLink: { href: "https://book.example.org/sample/" } }, options: { accent: "#B45309" } },
    { id: "ppay", type: "pay-button", content: { price: "price_1SampleMulch", name: "Mulch, one yard", amount: "$45.00", shop: "shp_0123456789abcdef0123", api: "https://api.example.org", after: { href: "/contact/" } }, options: { qty: 2 } },
    { id: "ptp", type: "text-path", content: { text: "Lawns done right" }, options: { path: "arc", showPath: true } },
    { id: "ptoc", type: "table-of-contents", content: {}, options: { deepest: "h3" } },
    { id: "pfb", type: "facebook-page", content: { url: "https://www.facebook.com/example" }, options: { tabs: "events" } },
    { id: "pfe", type: "facebook-embed", content: { url: "https://www.facebook.com/example/posts/1" }, options: { kind: "post" } },
    { id: "phs", type: "hotspot", content: { image: { src: "/media/0123456789abcdef.jpg", alt: "The yard", width: 1200, height: 800 }, spots: [{ label: "Patio", body: "Laid in May.", x: 25, y: 40 }, { label: "Beds", x: 70, y: 65, link: { href: "/contact/" } }] }, options: { trigger: "hover" } },
    { id: "psm", type: "sitemap", content: { links: [{ label: "Reviews", link: { href: "https://example.org/reviews" } }] }, options: { columns: 3 } },
    { id: "pab", type: "author-box", content: { name: "Dana Reyes", bio: "Owner since 2017.", link: { href: "/articles/" } }, options: { showLink: true } },
    { id: "ppn", type: "post-navigation", content: { prevTitle: "Before", prevLink: { href: "/articles/post-1/" }, nextTitle: "After", nextLink: { href: "/articles/post-3/" } } },
    { id: "ppl", type: "price-list", content: { items: [{ title: "Weekly mowing", price: "$45", description: "Mow, trim, blow.", link: { href: "/contact/" } }, { title: "Aeration", price: "$120" }] } },
  ] }] });
  const landings = [
    { landingId: "L-BLOG", name: "Articles", slug: "articles", kind: "blog", intro: "Notes from the field.", look: null },
    { landingId: "L-NEWS", name: "Newsletters", slug: "intelligence-brief", kind: "newsletter", intro: null, look: null },
  ];
  const post = (n, landingId, extra = {}) => ({
    postId: `P${n}`, landingId, title: `Post ${n}: planning the month`, slug: `post-${n}`, excerpt: n % 2 ? `Summary ${n}` : null,
    bodyHtml: `<h2>Part ${n}</h2><p>Words with <a href="/contact/">a link</a> and <strong>weight</strong>.</p><ul><li>One</li><li>Two</li></ul>`,
    image: n === 1 ? { src: "/media/0123456789abcdef.jpg", alt: "Feature 1", width: 1200, height: 630 } : null,
    status: "published", publishedAt: new Date(Date.UTC(2026, 10, n, 15)).toISOString(), authorName: n === 2 ? "Brandon" : null,
    seoTitle: null, seoDescription: null, focusKeyword: null, noindex: false, source: "platform", sourceRef: null,
    updatedAt: "2026-11-20T00:00:00.000Z", design: null,
    categories: [{ name: n === 5 ? "The Intelligence Brief" : "Operations & Admin", slug: n === 5 ? "the-intelligence-brief" : "operations-admin" }],
    tags: n === 3 ? [{ name: "oliver", slug: "oliver" }] : [],
    ...extra,
  });
  const posts = {
    landings,
    posts: [post(5, "L-NEWS"), post(4, "L-BLOG"), post(3, "L-BLOG"), post(2, "L-BLOG"), post(1, "L-BLOG")],
    terms: [
      { kind: "category", name: "Operations & Admin", slug: "operations-admin", description: null },
      { kind: "category", name: "The Intelligence Brief", slug: "the-intelligence-brief", description: null },
      { kind: "tag", name: "oliver", slug: "oliver", description: null },
    ],
  };
  const brandIcon = { src: PNG, alt: "Brand kit icon", png: { 16: PNG, 32: PNG, 48: PNG, 180: PNG, 192: PNG, 512: PNG } };
  return JSON.parse(JSON.stringify({
    site, kit: IA_SAMPLE_KIT, brandIcon, origin: "https://example.org", formAction: null,
    posts, now: "2026-11-26T14:01:00.000Z",
  }));
}
