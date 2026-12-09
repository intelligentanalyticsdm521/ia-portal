// test/codex-newbuilds-1209.test.mjs - Codex's grading of the 9 Dec 2026 builds (report 2026-12-09-new-builds-r1), Portal side:
//   host      Publish says BEFORE the press that the website has no host, and gives the way to ask for one (the Ask your
//             service provider card); a Publish that still comes back with "no host" shows the same
//   home      a new page is the home page only when the owner says so (the box is on only while the website has no home page);
//             any other new page has an address made from its name
//   changes   a live page with saved, unpublished changes is Live + "Unpublished changes" on its row; a page never published is Draft
//   groups    the push-the-week card's jobs come under a heading per day pair, each job in one group, every job reachable
// Each test goes red with its fix reverted.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { noHostYet, isNoHostWords, pageStates, STATE_WORDS, NOTHING_LIVE } from "../src/arion/sites/pagePublish.ts";
import { pagePathOf } from "../src/design/compile.ts";
import { emptySite } from "../src/design/samples/blank.ts";
import { createPage, startingFields, hasHomePage, setAddress } from "../src/design/newPage.ts";
import { siteParts } from "../src/design/siteParts.ts";
import { readPermissionRequest, splitGroups } from "../src/lib/argusDo.ts";

const src = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const clone = (x) => JSON.parse(JSON.stringify(x));
const paths = (s) => s.pages.map((p, i) => pagePathOf(p, i));
const noPages = () => ({ ...emptySite("Summit Lawn & Landscape", "Home"), pages: [] });

/* ── host ── */

test("no host: static website with no production target; a WordPress website, staging and a website with a host are not", () => {
  const t = (env, kind = "sftp") => ({ env, kind, host: "h", publicUrl: null, switchMode: "x", credential: "c" });
  assert.equal(noHostYet({ mode: "static", targets: [] }, "production"), true);
  assert.equal(noHostYet({ mode: "static", targets: [t("staging")] }, "production"), true, "a staging host is not a live host");
  assert.equal(noHostYet({ mode: "static", targets: [t("production")] }, "production"), false);
  assert.equal(noHostYet({ mode: "wordpress", targets: [] }, "production"), false, "WordPress publishes to its own address");
  assert.equal(noHostYet({ mode: "static", targets: [] }, "staging"), false);
  assert.equal(noHostYet(null, "production"), false, "unknown is not 'no host'");
  assert.equal(isNoHostWords("This website has no host to publish to yet. Open Website > Pages ..."), true);
  assert.equal(isNoHostWords("Something else failed"), false);
});

test("the Pages list says it before the press: a note and the ask-for-a-host card, Publish held, and the same card after a 'no host' answer", () => {
  const list = src("src/arion/sites/PlatformPages.tsx");
  assert.match(list, /noHostYet\(st, env\)/);
  assert.match(list, /data-testid="pages-no-host"/);
  assert.match(list, /<ConsultingUpsell[\s\S]{0,200}set up your website's host/);
  assert.match(list, /serviceType="IT & Hosting Management"/);
  assert.match(list, /noHost \|\| \(!!said\?\.error && isNoHostWords\(said\.text\)\)/);
  assert.match(list, /disabled=\{!!publishing \|\| noHost\}/);
  assert.equal((list.match(/\{noHostBox\}/g) || []).length, 2, "on the table and on the phone cards");
});

/* ── home page ── */

test("a website with no pages: the first page is the home page by default; unticked it gets its own address", () => {
  const s = noPages();
  assert.equal(hasHomePage(s), false);
  assert.equal(startingFields(s, "Fall Aeration Special", "Summit").makeHome, true);
  const home = createPage(s, startingFields(s, "Fall Aeration Special", "Summit"));
  assert.deepEqual(paths(home.site), ["/"]);
  const own = createPage(s, { ...startingFields(s, "Fall Aeration Special", "Summit"), makeHome: false });
  assert.deepEqual(paths(own.site), ["/fall-aeration-special/"]);
  assert.equal(hasHomePage(own.site), false);
});

test("a website that has a home page: a new page is NOT the home page (its address comes from its name) unless asked", () => {
  const s = emptySite("Summit", "Home");
  assert.equal(hasHomePage(s), true);
  const f = startingFields(s, "Fall Aeration Special", "Summit");
  assert.equal(f.makeHome, false, "off by default");
  const r = createPage(s, f);
  assert.deepEqual(paths(r.site), ["/", "/fall-aeration-special/"]);
  assert.equal(r.index, 1);
  assert.equal(r.site.pages[0].title, "Home");
});

test("asked to be the home page: it takes '/', moves first, the old home page gets an address of its own, and no link is left to the old address", () => {
  let s = emptySite("Summit", "Home");
  s = { ...s, header: [{ id: "h1", columns: [{ id: "h1c", widgets: [{ id: "menu", type: "nav-menu", content: { items: [{ label: "Home", link: { href: "/" } }] } }] }] }] };
  const r = createPage(s, { ...startingFields(s, "Fall Aeration Special", "Summit"), makeHome: true, addToMenu: true });
  assert.equal(r.index, 0);
  assert.equal(r.site.pages[0].title, "Fall Aeration Special");
  assert.deepEqual(paths(r.site), ["/", "/home/"]);
  const menu = siteParts(r.site).flatMap((p) => p.sections).flatMap((x) => x.columns).flatMap((c) => c.widgets).filter((w) => w.type === "nav-menu").flatMap((w) => w.content.items);
  assert.ok(!menu.some((i) => i.link.href === "/fall-aeration-special/"), "no link is left to the address the page had before it became home (Set as home's own rule)");
  assert.equal(menu.filter((i) => i.link.href === "/").length, 1, "the menu's one link to '/' now goes to the new home page (no second link is added)");
  assert.equal(paths(r.site).filter((p) => p === "/").length, 1, "one home page");
});

test("a first page with its own address can have it changed (only the home page's '/' is fixed)", () => {
  const own = createPage(noPages(), { ...startingFields(noPages(), "Fall Aeration Special", "Summit"), makeHome: false }).site;
  assert.deepEqual(paths(setAddress(own, 0, "fall-special")), ["/fall-special/"]);
  const home = createPage(noPages(), startingFields(noPages(), "Home", "Summit")).site;
  assert.deepEqual(paths(setAddress(home, 0, "x")), ["/"]);
});

test("the New page screen has the choice, on by default only without a home page, and says what it will do", () => {
  const d = src("src/design/ui/NewPageDialog.tsx");
  assert.match(d, /data-testid="ds-new-page-home"/);
  assert.match(d, /Make this the home page/);
  assert.match(d, /Your website has no home page yet/);
  assert.match(d, /Tick to make this page the home page instead/);
  assert.doesNotMatch(d, /Your first page is your home page\./);
  const n = src("src/design/newPage.ts");
  assert.match(n, /makeHome: !hasHomePage\(site\)/);
});

/* ── a live page with saved changes ── */

test("a live page changed since it went live reads Live + Unpublished changes on its row; a never-published page reads Draft", () => {
  const s = createPage(emptySite("Summit", "Home"), { ...startingFields(emptySite("Summit", "Home"), "Services", "Summit") }).site;
  const live = { live: { releaseId: "R1", version: 2, at: "2026-12-03T10:00:00.000Z" }, site: clone(s), published: Object.fromEntries(s.pages.map((p) => [p.id, "2026-12-03T10:00:00.000Z"])), paths: paths(s) };
  const edited = { ...s, pages: s.pages.map((p, i) => (i === 1 ? { ...p, title: "Services and pricing" } : p)) };
  assert.deepEqual(pageStates(edited, live).map((r) => r.state), ["live", "changes"]);
  assert.deepEqual(pageStates(edited, NOTHING_LIVE).map((r) => r.state), ["draft", "draft"]);
  assert.equal(STATE_WORDS.changes, "Unpublished changes");
  const list = src("src/arion/sites/PlatformPages.tsx");
  assert.match(list, /st\.state === 'changes'[\s\S]{0,200}pill\('live', STATE_WORDS\.live\)\}\{pill\('changes', STATE_WORDS\.changes\)/, "both pills on a live page with changes");
});

/* ── the push-the-week card ── */

const card = (extra = {}) => ({
  id: "r1", kind: "oliver.job_schedule", tool: "move_jobs", title: "Move 8 jobs to new days",
  bullets: ["A: Mon Dec 14 to Wed Dec 16.", "B: Mon Dec 14 to Wed Dec 16.", "C: Tue Dec 15 to Thu Dec 17.", "D: Tue Dec 15 to Thu Dec 17.", "E: Tue Dec 15 to Thu Dec 17.", "F: Wed Dec 16 to Fri Dec 18.", "G: Wed Dec 16 to Fri Dec 18.", "H: Wed Dec 16 to Fri Dec 18.", "Left out: Z on Fri Dec 18, because Fri Dec 18 plus two days lands on Sun Dec 20, and you're closed Sundays (Settings hours)."],
  previews: [], usageText: "", undoText: "", alwaysLabel: null, limit: null, askedBy: null, ...extra,
});

test("the card's groups are read, every bullet in one group at most, and the rest stay plain lines", () => {
  const groups = [{ title: "Mon Dec 14 → Wed Dec 16: 2 jobs", at: [0, 1] }, { title: "Tue Dec 15 → Thu Dec 17: 3 jobs", at: [2, 3, 4] }, { title: "Wed Dec 16 → Fri Dec 18: 3 jobs", at: [5, 6, 7, 1, 99] }];
  const r = readPermissionRequest(card({ groups }));
  assert.deepEqual(r.groups.map((g) => g.at), [[0, 1], [2, 3, 4], [5, 6, 7]], "a place used twice or past the end is dropped");
  const s = splitGroups(r);
  assert.deepEqual(s.groups.map((g) => g.lines.length), [2, 3, 3]);
  assert.equal(s.plain.length, 1);
  assert.match(s.plain[0], /^Left out: Z/);
  assert.equal(s.groups.reduce((n, g) => n + g.lines.length, 0) + s.plain.length, r.bullets.length, "every bullet is shown once");
  assert.equal(readPermissionRequest(card()).groups, undefined, "a card without groups is unchanged");
  assert.deepEqual(splitGroups(readPermissionRequest(card())).plain.length, 9);
});

test("the permission card draws each group under its heading, with Open every day, and keeps Show all for plain lines only", () => {
  const t = src("src/components/argus/do/ArgusDoParts.tsx");
  assert.match(t, /const split = splitGroups\(request\)/);
  assert.match(t, /<details[\s\S]{0,900}data-do-group/);
  assert.match(t, /Open every day/);
  assert.match(t, /split\.plain\.length > CARD_LINES_SHOWN \+ 1/);
});
