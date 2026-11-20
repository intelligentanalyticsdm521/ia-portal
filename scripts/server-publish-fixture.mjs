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
