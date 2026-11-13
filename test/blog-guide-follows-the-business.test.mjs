// IDA's blog page guide follows the business (series video, 13 Nov 2026).
//
// 1. "Add from your services" added ONE category, "Services", on a generated website:
//    blogFacts (arion/sites/blogGuide.ts) read the site's page titles, and every
//    generated website has one page called Services (its services are cards on it,
//    or their own /services/<name>/ pages). Now design/postsQuery.ts servicesOf reads
//    the service pages, else the services grid's cards, else the page titles that are
//    not a standard page or the Services page: one category per service.
// 2. The sample posts in the preview were about lawn care for every business
//    ("Five signs your lawn needs care this season", postsQuery.ts SAMPLE_TITLES).
//    Now the sample titles are about the business's own services, and general ones
//    when they are not known.
//
// Mutation checks (13 Nov 2026): blogFacts reading page titles again (the old
// slice(1).map(title)) turns "Add from your services" red; samplePosts ignoring its
// services turns "the sample posts are about what it does" red; putting the lawn
// title back in SAMPLE_TITLES turns "no lawn posts" red.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { servicesOf, samplePosts, sampleTitles, inSentence, SAMPLE_TITLES } from "../src/design/postsQuery.ts";
import { blogFacts } from "../src/arion/sites/blogGuide.ts";

const page = (title, slug, sections = []) => ({ title, meta: { slug }, sections });
const iconBox = (title) => ({ id: title, type: "icon-box", content: { title, body: "x" } });
const cards = (...titles) => ({ id: "cards", label: "Service cards", columns: titles.map((t) => ({ widgets: [iconBox(t)] })) });

// A generated website: the Services page holds the services as cards (no page of their own).
const GENERATED = { pages: [
  page("Home", "", [cards("Tree Removal", "Stump Grinding")]),
  page("Services", "services", [{ id: "intro", label: "Services", columns: [{ widgets: [] }] }, cards("Tree Removal", "Stump Grinding", "Pruning & Trimming", "Emergency Storm Cleanup")]),
  page("About", "about"), page("Contact", "contact"),
] };

test("Add from your services: one category per service on a generated website, never one called Services", () => {
  const f = blogFacts(GENERATED, { posts: [] }, "Tall Pines Tree Care", null);
  assert.deepEqual(f.services, ["Tree Removal", "Stump Grinding", "Pruning & Trimming", "Emergency Storm Cleanup"]);
  assert.ok(!f.services.includes("Services"));
  // The guide's button adds exactly facts.services (design/ui/PostsGuide.tsx).
  assert.match(readFileSync(new URL("../src/design/ui/PostsGuide.tsx", import.meta.url), "utf8"), /setCategories\(\[\.\.\.cats, \.\.\.facts\.services\.filter/);
});

test("a website with a page per service reads those pages; a hand-made one reads its page titles, never the standard pages", () => {
  const perPage = { pages: [page("Home", ""), page("Services", "services", [cards("Mowing")]), page("Lawn Mowing", "services/lawn-mowing"), page("Snow Removal", "/services/snow-removal/"), page("Contact", "contact")] };
  assert.deepEqual(servicesOf(perPage), ["Lawn Mowing", "Snow Removal"]);
  const handMade = { pages: [page("Home", ""), page("Espresso Bar", "espresso-bar"), page("Catering", "catering"), page("Our Services", "our-services"), page("About Us", "about"), page("Blog", "blog")] };
  assert.deepEqual(servicesOf(handMade), ["Espresso Bar", "Catering"]);
  assert.deepEqual(servicesOf(null), []);
  assert.deepEqual(servicesOf({ pages: [page("Home", ""), page("Services", "services"), page("Contact", "contact")] }), [], "nothing offered is known: no category");
});

test("the sample posts are about what the business does", () => {
  const titles = samplePosts(9, [], ["Espresso Drinks", "Pastries", "Catering"]).map((p) => p.title);
  assert.equal(titles[0], "Five things to know about espresso drinks");
  assert.ok(titles.some((t) => /pastries/i.test(t)) && titles.some((t) => /catering/i.test(t)));
  assert.equal(inSentence("HVAC Repair"), "HVAC repair", "an acronym keeps its capitals");
  assert.deepEqual(sampleTitles([]), SAMPLE_TITLES);
});

test("no lawn posts for a business that is not a lawn business, and none at all when its services are unknown", () => {
  const lawn = /lawn|mow|crew|yard/i;
  for (const t of SAMPLE_TITLES) assert.doesNotMatch(t, lawn, t);
  for (const p of samplePosts(12, [], ["Espresso Drinks"])) assert.doesNotMatch(p.title, lawn, p.title);
});

test("the posts widget's preview reads the website's services for its samples", () => {
  assert.match(readFileSync(new URL("../src/design/widgets/posts.ts", import.meta.url), "utf8"), /samplePosts\(.*servicesOf\(ctx\.site\)\)/);
});
