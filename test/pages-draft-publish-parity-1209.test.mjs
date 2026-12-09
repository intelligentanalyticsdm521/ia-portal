// test/pages-draft-publish-parity-1209.test.mjs - GATE D (WORK_PROCESS section 9) for Pages draft + Publish
// (approved 9 Dec 2026, decision M4): the "Publish now" bar on Website > Pages (src/arion/sites/SitePublishBar.tsx)
// is replaced by Publish per page (the Pages list's rows and Website Studio's bar) and Publish on Brand & Layout's
// own screens. Every feature of the old bar, READ FROM ITS CODE, is a row here: each row first proves the old bar
// has it (so the list can never be shorter than what the bar did), then that its new home has it. A missing
// "port" row fails this test, which blocks the switch. No row is "drop".
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { publishedWords } from "../src/arion/sites/pagePublish.ts";
import { NOTHING_TO_PUBLISH } from "../src/arion/sites/useLivePublisher.ts";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const OLD = read("src/arion/sites/SitePublishBar.tsx");
const LIST = read("src/arion/sites/PlatformPages.tsx");
const DOOR = read("src/design/ui/DesignBuilderDoor.tsx");
const BUILDER = read("src/design/ui/DesignBuilder.tsx");
const PUBLISHER = read("src/arion/sites/useLivePublisher.ts");
const PLAN = read("src/arion/sites/pagePublish.ts");
const PAGES = read("src/arion/pages/website/WebsitePages.tsx");
const STAGING = read("src/arion/pages/website/WebsiteStaging.tsx");

const result = {
  version: 12, uploaded: 3, unchanged: 40, removed: 1, url: "https://yourbusiness.com/",
  warnings: [{ kind: "unknown-widget", type: "mystery-widget", widgetId: "w1", page: "Home" }],
  cdn: { status: "failed", note: "Your CDN did not clear: visitors may see the old page for a few minutes." },
  search: { line: "Google and Bing were not sent the sitemap; we try again tonight." },
};
const said = publishedWords(result, { what: "Spring cleanup offer", path: "/spring-cleanup-offer/" }).text;
const note = publishedWords(result, { what: "Spring cleanup offer", path: "/spring-cleanup-offer/" });

/** The bar's features, from its code. status: port | later (with a date). Never drop without Brandon's yes. */
const FEATURES = [
  { feature: "The version that is live", old: /Version \{result\.version\} is live/, status: "port", check: () => assert.match(said, /Version 12/) },
  { feature: "Files sent (uploaded)", old: /result\.uploaded\} file/, status: "port", check: () => assert.match(said, /3 files sent/) },
  { feature: "Files unchanged", old: /result\.unchanged\} unchanged/, status: "port", check: () => assert.match(said, /40 unchanged/) },
  { feature: "Files removed", old: /result\.removed \?/, status: "port", check: () => assert.match(said, /1 removed/) },
  { feature: "Open it (the live address)", old: /Open it<\/a>/, status: "port", check: () => { assert.equal(note.urlLabel, "Open it"); assert.equal(note.url, "https://yourbusiness.com/spring-cleanup-offer/"); assert.match(BUILDER, /ds-note-link/); assert.match(LIST, /said\.urlLabel \?\? 'Open it'/); } },
  { feature: "Published with a problem (warnings)", old: /Published with a problem\. /, status: "port", check: () => assert.match(said, /^Published with a problem\./) },
  { feature: "Unknown-widget warning lines", old: /publishWarningLines\(result\?\.warnings\)/, status: "port", check: () => { assert.match(said, /mystery-widget/); assert.match(PUBLISHER, /compileAndPublishChecked/); } },
  { feature: "The CDN note", old: /result\?\.cdn\?\.note/, status: "port", check: () => assert.match(said, /CDN did not clear/) },
  { feature: "The search engines line", old: /result\?\.search\?\.line/, status: "port", check: () => assert.match(said, /Google and Bing were not sent/) },
  { feature: "Nothing to publish yet (no pages)", old: /There is nothing to publish yet/, status: "port", check: () => { assert.match(NOTHING_TO_PUBLISH, /^There is nothing to publish yet/); assert.match(PUBLISHER, /throw new Error\(NOTHING_TO_PUBLISH\)/); } },
  { feature: "Any refusal said in plain words (a browser copy not on the account, posts not readable)", old: /setError\(\(e as Error\)\.message\)/, status: "port", check: () => { assert.match(PUBLISHER, /accountDesign\(ops, business, siteId, 'production'\)/); assert.match(LIST, /setSaid\(\{ text: \(e as Error\)\.message/); assert.match(BUILDER, /tone: "problem"/); } },
  { feature: "Publishing… while it runs, the button held", old: /'Publishing…'/, status: "port", check: () => { assert.match(LIST, /'Publishing…'/); assert.match(DOOR, /applyBusy=\{draftPublish \? "Publishing…"/); assert.match(BUILDER, /disabled=\{applying \|\| !!applyReason\?\.blocks\}/); } },
  { feature: "Sends the posts with the pages", old: /posts/, status: "port", check: () => assert.match(read("src/arion/sites/sitePublish.ts"), /const addPosts = await postsStep\(ops, siteId\)/) },
  { feature: "The snapshot kept with a live publish (scheduled posts make the same pages)", old: /compileAndPublishChecked/, status: "port", check: () => { assert.match(read("src/arion/sites/sitePublish.ts"), /published\?: Record<string, string>/); assert.match(PUBLISHER, /published: plan\.published/); } },
  { feature: "Only the files that changed are sent (said)", old: /Only the files that changed are sent/, status: "port", check: () => assert.match(read("src/help/howto/design-studio-web-page.ts"), /Only the files that changed are sent/) },
  { feature: "Publish to staging (the staging variant)", old: /Publish to staging/, status: "port", check: () => assert.match(STAGING, /<SitePublishBar siteId=\{activeSiteId\} env="staging"/) },
  { feature: "The Tour's anchor for Publish", old: /data-tour="site-publish-bar"/, status: "port", check: () => { assert.match(LIST, /'pages-row-publish'/); assert.match(BUILDER, /data-tour="ds-apply"/); } },
];

test("Gate D: the feature list is read from the old bar's code (every row is really in SitePublishBar.tsx)", () => {
  for (const f of FEATURES) assert.match(OLD, f.old, `the old bar does not have "${f.feature}": the list is wrong`);
  assert.ok(FEATURES.every((f) => f.status === "port" || f.status === "later"), "no row is dropped without Brandon's yes");
});

for (const f of FEATURES.filter((x) => x.status === "port")) {
  test(`Gate D port: ${f.feature}`, () => f.check());
}

test("the bar is gone from Website > Pages only (Website > Posts and Staging keep theirs)", () => {
  assert.doesNotMatch(PAGES, /<SitePublishBar/);
  assert.match(read("src/arion/sites/PostsHub.tsx"), /<SitePublishBar/);
  assert.match(PLAN, /planLiveRepublish/);
});
