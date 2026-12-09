// test/pages-draft-publish-1209.test.mjs - Pages draft + Publish (approved by Brandon 9 Dec 2026, decision M4;
// mockup reviews/MOCKUP_PAGE_DRAFT_PUBLISH_2026-12-08.html). The rules, without a browser:
//   - a page's status: Live, Draft (never published), Unpublished changes (live and changed since);
//   - every row has exactly two actions: Edit, and View (live) or Publish (a draft or unpublished changes);
//   - Save draft never touches the live website (nothing here sends; only a plan is made);
//   - publishing one page sends the live website with that page (and its menu link) and nothing else;
//   - a draft page is never in a sent design, its menus or (so) its sitemap;
//   - headers, footers and the colors and fonts publish on their own.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  pageStates, pageStateAt, partStateOf, rowActionsFor, stampSavedPages, planPagePublish, planPartPublish, planPartsPublish,
  planLookPublish, planLiveRepublish, planLiveChanges, withoutMenuLinks, publishedWords, draftSavedWords, lastChangeWords,
  liveBase, NOTHING_LIVE, STATE_WORDS, draftPathsOf,
} from "../src/arion/sites/pagePublish.ts";
import { pagePathOf, compileSite } from "../src/design/compile.ts";
import { emptySite } from "../src/design/samples/blank.ts";
import { createPage, startingFields } from "../src/design/newPage.ts";
import { addToEveryMenu, siteParts } from "../src/design/siteParts.ts";

const NOW = "2026-12-09T14:14:00.000Z";
const clone = (x) => JSON.parse(JSON.stringify(x));

/** A website with a header menu: Home, Services, Contact (all live at publish time). */
function website() {
  let s = emptySite("Your Business", "Home");
  s = { ...s, header: [{ id: "h1", columns: [{ id: "h1c", widgets: [{ id: "menu", type: "nav-menu", content: { items: [{ label: "Home", link: { href: "/" } }] } }] }] }] };
  for (const name of ["Services", "Contact"]) s = createPage(s, { ...startingFields(s, name, "Your Business"), addToMenu: true }).site;
  return s;
}
const liveOf = (site, at = "2026-12-03T10:00:00.000Z") => ({ live: { releaseId: "R1", version: 4, at }, site: clone(site), published: Object.fromEntries(site.pages.map((p) => [p.id, at])), paths: site.pages.map((p, i) => pagePathOf(p, i)) });
const menuHrefs = (s) => siteParts(s).flatMap((p) => p.sections).flatMap((x) => x.columns).flatMap((c) => c.widgets).filter((w) => w.type === "nav-menu").flatMap((w) => w.content.items.map((i) => i.link.href));
const sectionsOf = (s, id) => s.pages.find((p) => p.id === id).sections;
function withText(s, id, text) {
  const n = text.length;
  const section = { id: `x-${n}`, columns: [{ id: `xc-${n}`, widgets: [{ id: `xw-${n}`, type: "text", content: { body: `<p>${text}</p>` } }] }] };
  return { ...s, pages: s.pages.map((p) => (p.id === id ? { ...p, sections: [...p.sections, section] } : p)) };
}

test("statuses: never published = Draft; published and unchanged = Live; changed since = Unpublished changes; new = Draft", () => {
  const s = website();
  assert.deepEqual(pageStates(s, NOTHING_LIVE).map((r) => r.state), ["draft", "draft", "draft"]);
  const live = liveOf(s);
  assert.deepEqual(pageStates(s, live).map((r) => r.state), ["live", "live", "live"]);
  const services = s.pages[1].id;
  let edited = withText(s, services, "Lawn care that shows");
  edited = createPage(edited, { ...startingFields(edited, "Spring cleanup offer", "Your Business"), addToMenu: true }).site;
  const rows = pageStates(edited, live);
  assert.deepEqual(rows.map((r) => r.state), ["live", "changes", "live", "draft"]);
  assert.equal(rows[3].publishedAt, null);
  assert.equal(rows[0].publishedAt, "2026-12-03T10:00:00.000Z");
  assert.equal(pageStateAt(edited, 1, live), "changes");
  assert.equal(pageStateAt(edited, 3, live), "draft");
  assert.deepEqual(STATE_WORDS, { live: "Live", draft: "Draft", changes: "Unpublished changes" });
});

test("a website published before the live design was kept: the live addresses are Live, the rest Draft", () => {
  const s = website();
  const live = { live: { releaseId: "R0", version: 1, at: "2026-11-01T00:00:00Z" }, site: null, published: {}, paths: ["/", "/services/"] };
  assert.deepEqual(pageStates(s, live).map((r) => r.state), ["live", "live", "draft"]);
});

test("Brandon's rule: every row has exactly two actions, Edit and View (live) or Publish (draft, unpublished changes)", () => {
  assert.deepEqual(rowActionsFor("live"), ["edit", "view"]);
  assert.deepEqual(rowActionsFor("draft"), ["edit", "publish"]);
  assert.deepEqual(rowActionsFor("changes"), ["edit", "publish"]);
  for (const st of ["live", "draft", "changes"]) assert.equal(rowActionsFor(st).length, 2);
});

test("the saved-at stamp marks only the pages a save changed, and is not itself a change", () => {
  const s = website();
  const a = stampSavedPages(null, s, "2026-12-08T09:00:00.000Z");
  assert.ok(a.pages.every((p) => p.ext.savedAt === "2026-12-08T09:00:00.000Z"));
  const live = liveOf(a);
  const edited = withText(a, a.pages[2].id, "Call us");
  const b = stampSavedPages(a, edited, NOW);
  assert.equal(b.pages[0].ext.savedAt, "2026-12-08T09:00:00.000Z");
  assert.equal(b.pages[2].ext.savedAt, NOW);
  // The builder's own copy has no stamps: saving it again keeps the stamps (nothing re-dated).
  const unstamped = { ...b, pages: b.pages.map((p) => ({ ...p, ext: undefined })) };
  const c = stampSavedPages(b, unstamped, "2026-12-10T00:00:00.000Z");
  assert.deepEqual(c.pages.map((p) => p.ext.savedAt), b.pages.map((p) => p.ext.savedAt));
  // The stamp alone never makes a live page "changed".
  assert.deepEqual(pageStates(b, live).map((r) => r.state), ["live", "live", "changes"]);
  assert.equal(stampSavedPages(b, b, NOW), b, "nothing changed: the same site back");
});

test("Last change words: Published <date> for a live page, Draft saved <when> for a draft", () => {
  const now = new Date("2026-12-09T20:00:00Z");
  assert.match(lastChangeWords({ state: "live", publishedAt: "2026-12-03T10:00:00Z", savedAt: null }, now), /^Published 3 Dec$/);
  assert.match(lastChangeWords({ state: "changes", publishedAt: "x", savedAt: now.toISOString() }, now), /^Draft saved today /);
  assert.equal(lastChangeWords({ state: "draft", publishedAt: null, savedAt: null }, now), "Draft, not published");
});

test("Publish one DRAFT page: the live site plus that page and its menu link; other drafts and their links stay off", () => {
  const s = website();
  const live = liveOf(s);
  let acc = createPage(s, { ...startingFields(s, "Spring cleanup offer", "Your Business"), addToMenu: true }).site;
  acc = createPage(acc, { ...startingFields(acc, "Winter offer", "Your Business"), addToMenu: true }).site;
  acc = withText(acc, acc.pages[1].id, "an unpublished change to Services");
  const spring = acc.pages[3];
  const plan = planPagePublish(acc, live, spring.id, NOW);
  assert.equal(plan.problem, null);
  assert.deepEqual(plan.site.pages.map((p) => p.title), ["Home", "Services", "Contact", "Spring cleanup offer"]);
  // Services goes out as it is LIVE, not with its unpublished change.
  assert.deepEqual(sectionsOf(plan.site, acc.pages[1].id), sectionsOf(s, s.pages[1].id));
  const hrefs = menuHrefs(plan.site);
  assert.ok(hrefs.includes("/spring-cleanup-offer/"), "the published draft joins the menu");
  assert.ok(!hrefs.includes("/winter-offer/"), "another draft is not in the live menu");
  // The sitemap the compiler makes holds the published page and never the draft.
  const files = compileSite(plan.site, {}).files;
  const sitemap = String(files["sitemap.xml"] ?? "");
  assert.ok(files["spring-cleanup-offer/index.html"], "the page is sent");
  assert.ok(!files["winter-offer/index.html"], "the other draft is not");
  if (sitemap) { assert.match(sitemap, /spring-cleanup-offer/); assert.doesNotMatch(sitemap, /winter-offer/); }
  assert.equal(plan.published[spring.id], NOW);
  assert.equal(plan.published[s.pages[0].id], "2026-12-03T10:00:00.000Z");
});

test("Publish a LIVE page's unpublished changes: only that page changes; the rest stays as it is live", () => {
  const s = website();
  const live = liveOf(s);
  let acc = withText(s, s.pages[1].id, "new services words");
  acc = withText(acc, s.pages[2].id, "new contact words (not published)");
  const plan = planPagePublish(acc, live, s.pages[1].id, NOW);
  assert.deepEqual(sectionsOf(plan.site, s.pages[1].id), sectionsOf(acc, s.pages[1].id));
  assert.deepEqual(sectionsOf(plan.site, s.pages[2].id), sectionsOf(s, s.pages[2].id));
  // After it went live, the status reads Live for Services and still Unpublished changes for Contact.
  const after = { ...live, site: plan.site, published: plan.published };
  assert.deepEqual(pageStates(acc, after).map((r) => r.state), ["live", "live", "changes"]);
});

test("a live page with a new address: the live menu link follows it", () => {
  const s = website();
  const live = liveOf(s);
  const acc = { ...s, pages: s.pages.map((p, i) => (i === 1 ? { ...p, meta: { ...p.meta, slug: "our-services" } } : p)) };
  const plan = planPagePublish(acc, live, s.pages[1].id, NOW);
  assert.ok(menuHrefs(plan.site).includes("/our-services/"));
  assert.ok(!menuHrefs(plan.site).includes("/services/"));
});

test("a page's address does not move when a draft sits before it in the list", () => {
  let s = emptySite("Your Business", "Home");
  const live = liveOf(s);
  s = createPage(s, { ...startingFields(s, "Draft first", "Your Business"), addToMenu: false }).site;
  s = createPage(s, { ...startingFields(s, "About", "Your Business"), addToMenu: false }).site;
  const plan = planPagePublish(s, live, s.pages[2].id, NOW);
  assert.deepEqual(plan.site.pages.map((p, i) => pagePathOf(p, i)), ["/", "/about/"]);
});

test("the home page goes first: publishing another page of a website with no live home page is refused, with what to do", () => {
  let s = emptySite("Your Business", "Home");
  s = createPage(s, { ...startingFields(s, "About", "Your Business"), addToMenu: true }).site;
  const plan = planPagePublish(s, NOTHING_LIVE, s.pages[1].id, NOW);
  assert.match(plan.problem, /Publish your home page \(Home\) first/);
  const first = planPagePublish(s, NOTHING_LIVE, s.pages[0].id, NOW);
  assert.equal(first.problem, null);
  assert.deepEqual(first.site.pages.map((p) => p.title), ["Home"]);
  assert.ok(!menuHrefs(first.site).includes("/about/"), "the About draft's menu link stays off the live website");
});

test("a page deleted in Website Studio comes off the website with the next publish, and the message names it", () => {
  const s = website();
  const live = liveOf(s);
  const acc = { ...s, pages: s.pages.filter((_, i) => i !== 2) };
  const plan = planPagePublish(acc, live, s.pages[1].id, NOW);
  assert.deepEqual(plan.removedPages, ["Contact"]);
  assert.ok(!plan.site.pages.some((p) => p.title === "Contact"));
});

test("withoutMenuLinks takes only the named links out", () => {
  const s = addToEveryMenu(website(), "Extra", "/extra/", []);
  const out = withoutMenuLinks(s, ["/extra/"]);
  assert.ok(!menuHrefs(out).includes("/extra/"));
  assert.ok(menuHrefs(out).includes("/services/"));
});

test("a header publishes on its own: its new look goes on every live page, pages stay as they are live", () => {
  const s = website();
  const live = liveOf(s);
  const part = siteParts(s)[0];
  let acc = withText(s, s.pages[1].id, "not published");
  acc = { ...acc, header: [{ ...acc.header[0], label: "Taller header" }] };
  assert.equal(partStateOf(live, siteParts(acc)[0]), "changes");
  const plan = planPartPublish(acc, live, part.id, NOW);
  assert.equal(plan.problem, null);
  assert.equal(siteParts(plan.site).find((p) => p.id === part.id).sections[0].label, "Taller header");
  assert.deepEqual(sectionsOf(plan.site, s.pages[1].id), sectionsOf(s, s.pages[1].id));
  assert.equal(plan.pages, 3);
  assert.equal(plan.published[`part:${part.id}`], NOW);
  assert.equal(partStateOf({ ...live, site: plan.site }, siteParts(acc)[0]), "live");
});

test("a header whose only difference is a menu link to a DRAFT page reads Live (that link is never sent)", () => {
  const s = website();
  const live = liveOf(s);
  const acc = createPage(s, { ...startingFields(s, "Winter offer", "Your Business"), addToMenu: true }).site;
  assert.ok(menuHrefs(acc).includes("/winter-offer/"));
  assert.deepEqual(draftPathsOf(acc, live), ["/winter-offer/"]);
  assert.equal(partStateOf(live, siteParts(acc)[0]), "changes", "without the draft addresses the link looks like a change");
  assert.equal(partStateOf(live, siteParts(acc)[0], draftPathsOf(acc, live)), "live");
});

test("a website live before dates were kept: the first publish dates its live pages with that release, not blank", () => {
  const s = website();
  const live = { ...liveOf(s, "2026-12-07T10:57:37.000Z"), published: {} };
  const acc = createPage(s, { ...startingFields(s, "Spring cleanup offer", "Your Business"), addToMenu: true }).site;
  const plan = planPagePublish(acc, live, acc.pages[3].id, NOW);
  assert.equal(plan.published[acc.pages[3].id], NOW);
  for (const p of s.pages) assert.equal(plan.published[p.id], "2026-12-07T10:57:37.000Z");
});

test("headers and footers, and the colors and fonts, publish from their own screens", () => {
  const s = website();
  const live = liveOf(s);
  const acc = { ...withText(s, s.pages[1].id, "x"), theme: { ...s.theme, scheme: "dark" }, settings: { brand: { primary: "#123456" } } };
  const look = planLookPublish(acc, live, NOW);
  assert.equal(look.site.theme.scheme, "dark");
  assert.deepEqual(look.site.settings, { brand: { primary: "#123456" } });
  assert.deepEqual(sectionsOf(look.site, s.pages[1].id), sectionsOf(s, s.pages[1].id));
  assert.equal(look.published.look, NOW);
  const parts = planPartsPublish(acc, live, NOW);
  assert.equal(parts.site.parts.length, siteParts(acc).length);
});

test("Website > Posts' Publish and a newsletter's post send the pages as they are live, never a draft", () => {
  const s = website();
  const live = liveOf(s);
  let acc = createPage(s, { ...startingFields(s, "Secret draft", "Your Business"), addToMenu: true }).site;
  acc = withText(acc, s.pages[1].id, "changed");
  const plan = planLiveRepublish(acc, live);
  assert.deepEqual(plan.site.pages.map((p) => p.title), ["Home", "Services", "Contact"]);
  assert.deepEqual(sectionsOf(plan.site, s.pages[1].id), sectionsOf(s, s.pages[1].id));
  assert.ok(!menuHrefs(plan.site).includes("/secret-draft/"));
  assert.deepEqual(liveBase(acc, NOTHING_LIVE).pages, []);
});

test("an approved change in Ask IDA goes live on every live page; a draft still stays off", () => {
  const s = website();
  const live = liveOf(s);
  let acc = createPage(s, { ...startingFields(s, "Secret draft", "Your Business"), addToMenu: true }).site;
  acc = withText(acc, s.pages[1].id, "IDA's approved change");
  const plan = planLiveChanges(acc, live, NOW);
  assert.deepEqual(plan.site.pages.map((p) => p.title), ["Home", "Services", "Contact"]);
  assert.deepEqual(sectionsOf(plan.site, s.pages[1].id), sectionsOf(acc, s.pages[1].id));
  assert.ok(!menuHrefs(plan.site).includes("/secret-draft/"));
  assert.equal(plan.published[s.pages[1].id], NOW);
});

test("the words: Draft saved never says it went live; Published carries the old bar's every line", () => {
  assert.match(draftSavedWords("draft").text, /^Draft saved\. Not on your website yet\. Publish it here or from Website > Pages\.$/);
  assert.match(draftSavedWords("live").text, /live page stays exactly as it was until you press Publish/);
  assert.equal(draftSavedWords("draft").tone, "draft");
  const ok = publishedWords({ version: 9, uploaded: 3, unchanged: 41, removed: 0, url: "https://yourbusiness.com/", search: { line: "Google and Bing were told." }, cdn: null }, { what: "Spring cleanup offer", path: "/spring-cleanup-offer/" });
  assert.match(ok.text, /^Published\. Spring cleanup offer is live at yourbusiness\.com\/spring-cleanup-offer\/\./);
  assert.match(ok.text, /Version 9: 3 files sent, 41 unchanged\./);
  assert.equal(ok.url, "https://yourbusiness.com/spring-cleanup-offer/");
  assert.equal(ok.urlLabel, "Open it");
  assert.equal(ok.tone, "live");
  const bad = publishedWords({ version: 10, uploaded: 1, unchanged: 0, removed: 2, url: null, cdn: { status: "failed", note: "The CDN was not cleared." }, search: { line: "The search engines were not told yet." }, warnings: [{ kind: "unknown-widget", type: "mystery", widgetId: "w", page: "Home" }] }, { what: "Home", path: "/", removedPages: ["Old page"] });
  assert.match(bad.text, /^Published with a problem\./);
  assert.match(bad.text, /2 removed/);
  assert.match(bad.text, /Old page/);
  assert.match(bad.text, /The CDN was not cleared\./);
  assert.match(bad.text, /not told yet/);
  assert.match(bad.text, /mystery/);
  assert.equal(bad.tone, "problem");
});

test("the screens: Website > Pages has no Publish now bar; Website Studio reads Save draft | Publish", () => {
  const pages = fs.readFileSync(new URL("../src/arion/pages/website/WebsitePages.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(pages, /<SitePublishBar/);
  const door = fs.readFileSync(new URL("../src/design/ui/DesignBuilderDoor.tsx", import.meta.url), "utf8");
  assert.match(door, /saveLabel: "Save draft"/);
  assert.match(door, /draftPublish \? "Publish"/);
  assert.match(door, /Publishes every page with this \$\{part\.kind\}/);
  const list = fs.readFileSync(new URL("../src/arion/sites/PlatformPages.tsx", import.meta.url), "utf8");
  assert.match(list, /data-testid="platform-page-edit"/);
  assert.match(list, /data-testid="platform-page-publish"/);
  assert.match(list, /data-testid="platform-page-view"/);
  assert.match(list, /repeat\(2, /, "the two actions are one grid of two equal columns");
});
