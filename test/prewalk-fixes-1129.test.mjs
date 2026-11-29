// test/prewalk-fixes-1129.test.mjs - the 29 Nov 2026 pre-walk click pass (D-PREWALK-* on MASTER_DEFECT_REGISTER),
// fixed before Brandon's walks of 7 Dec. Each test is worded as the check for the fix.
//
//   DP T1   Digital Presence > Dashboard Tour stop 1 names the four tabs (the 60-word card cut them off).
//   DP T3   Website > Posts Tour stop 2 names Make it and start my post and Let me choose the look.
//   DP S1   Dashboard Self Guided from the rail: "Now open Pages" rings Pages in the FOLDED Website group
//           (the menu opens the group a stop's row is in).
//   DP P2   "Make it and start my post" promises the address it really uses; a blog page started before and
//           never made (its draft mark lost) is reused, not doubled at /blog-2/.
//   REST S1 Consulting Self Guided keeps one count for the whole run, and a step whose control is not there
//           (no request in review, project, file, form, access) says what would be there.
//   SPARK   Deals Tour names the card's button, not its colour; Lead Inbox Self Guided step 9 drops its ring
//           after Close; "Move cold leads out" says its count is not the Cold pill.
//   (REST I2, the Total Contacts definition, is LUMEN's: int-lumen test/prewalk-fixes-1129.test.mjs.)
//
// Mutation-checked 29 Nov 2026 (each guard broken on purpose, the named test failed, then restored):
//   arionPages dashboard body back to the old order -> "DP T1"; draftWidget back to blogDraft only -> "DP P2 reuse";
//   sameRun always false -> "REST S1 count"; lostOwnTarget always false -> "Lead Inbox step 9".
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ARION_PAGES } from "../src/journeys/content/arionPages.ts";
import { SPARK_PAGES } from "../src/journeys/content/sparkPages.ts";
import { tourCardWords } from "../src/lib/tourWords.ts";
import { groupIndexForTourTarget } from "../src/components/navVisibility.ts";
import { oneClickBlogPage, blogPageAddress } from "../src/design/blogPage.ts";
import { iaSampleSite } from "../src/design/samples/iaHome.ts";
import { NEED_BLOG_WORDS } from "../src/arion/sites/postsWords.ts";
import { sameRun, lostOwnTarget } from "../src/components/walkthroughs/InteractiveWalkthroughRunner.tsx";
import { CONSULTING_CLIENT_STEPS } from "../src/journeys/consultingJourney.ts";
import { coldLeadsLine } from "../src/lib/leadInboxView.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

describe("Digital Presence", () => {
  test("DP T1: Dashboard Tour stop 1 says how your website and listings are doing AND names the four tabs", () => {
    const card = tourCardWords(ARION_PAGES.arion_dashboard.body);
    assert.match(card, /how your website and listings are doing/);
    for (const tab of ["Overview", "Search", "Hosting", "Connections"]) assert.ok(card.includes(tab), `stop 1 names ${tab}: ${card}`);
  });

  test("DP T3: Posts Tour stop 2 'Start a post here' names Make it and start my post and Let me choose the look", () => {
    const stop = ARION_PAGES.arion_website_posts.onPage.find((o) => o.title === "Start a post here");
    const card = tourCardWords(stop.body);
    assert.ok(card.includes("Make it and start my post"), card);
    assert.ok(card.includes("Let me choose the look"), card);
    assert.ok(card.includes("Nothing is on your website until you press Publish"), "the whole card fits: " + card);
  });

  test("DP S1: a stop on a row of a folded group opens that group; a stop on anything else opens nothing", () => {
    const groups = [
      { items: [{ route: "/app/services/arion_dashboard" }] },
      { items: [{ route: "/app/services/arion_website_overview" }, { route: "/app/services/arion_website_pages" }, { route: "/app/services/arion_website_posts" }] },
      { items: [{ route: "/app/services/arion_hosting?view=plan" }] },
    ];
    assert.equal(groupIndexForTourTarget(groups, "a[href='/app/services/arion_website_pages']"), 1);
    assert.equal(groupIndexForTourTarget(groups, 'a[href="/app/services/arion_hosting?view=plan"]'), 2);
    assert.equal(groupIndexForTourTarget(groups, "a[href='/app/services/arion_hosting']"), 2, "a row named by its path");
    assert.equal(groupIndexForTourTarget(groups, '[data-tour="pages-new"]'), -1);
    assert.equal(groupIndexForTourTarget(groups, null), -1);
    // The Self Guided step names that row, and the menu listens for every stop (both runners announce it).
    const step = ARION_PAGES.arion_dashboard.doIt.find((s) => s.title === "Now open Pages");
    assert.equal(step.targetSelector, "a[href='/app/services/arion_website_pages']");
    assert.equal(step.advance, "click", "the person clicks Pages: the step must not open the page for them");
    const subnav = read("src/components/SubNav.tsx");
    assert.match(subnav, /window\.addEventListener\(TOUR_TARGET_EVENT, onTarget\)/);
    assert.match(subnav, /groupIndexForTourTarget\(groups, sel\)/);
    assert.match(subnav, /e\.preventDefault\(\)/, "the stop measures after the menu has drawn the group");
  });

  describe("DP P2: the blog page address", () => {
    const facts = { business: "Summit Lawn", postCount: 0, authors: 0, services: ["Mowing"], sparkLists: [] };
    // The second localhost:8084 dev site on 29 Nov: a page at /blog/ with a Posts widget filled from landing:blog,
    // its draft mark gone, and no landing page "blog" made.
    const withOrphanBlog = () => oneClickBlogPage(iaSampleSite(), [], facts).site;

    test("reuse: a blog page started and never made is the one Make it and start my post uses (/blog/, no second page)", () => {
      const site = withOrphanBlog();
      assert.equal(blogPageAddress(site, []), "blog");
      const again = oneClickBlogPage(site, [], facts);
      assert.equal(again.slug, "blog");
      assert.equal(again.site.pages.length, site.pages.length, "no /blog-2/ page was added");
    });

    test("a blog page that IS made is never taken: the next address is promised and used", () => {
      const site = withOrphanBlog();
      const promised = blogPageAddress(site, ["blog"]);
      assert.equal(promised, "blog-2");
      assert.equal(oneClickBlogPage(site, ["blog"], facts).slug, promised);
    });

    test("the box promises that address, and nothing while it is read", () => {
      assert.match(NEED_BLOG_WORDS.body("localhost:8084", "blog-2"), /Blog at localhost:8084\/blog-2\//);
      assert.match(NEED_BLOG_WORDS.body("localhost:8084", "blog"), /Blog at localhost:8084\/blog\//);
      const reading = NEED_BLOG_WORDS.body("localhost:8084", null);
      assert.ok(!/\/blog/.test(reading), reading);
      const hub = read("src/arion/sites/PostsHub.tsx");
      assert.match(hub, /NEED_BLOG_WORDS\.body\(domain, blogSlug\)/);
      assert.match(hub, /setBlogSlug\(blogPageAddress\(site \?\? startingSite\(businessName\), slugs\)\)/);
    });
  });
});

describe("Consulting Self Guided (REST S1)", () => {
  test("one run keeps one list: the same walkthrough handed in again does not change the count", () => {
    assert.equal(sameRun({ id: "journey_consulting_interactive_v1", startAt: 0 }, { id: "journey_consulting_interactive_v1" }), true);
    assert.equal(sameRun({ id: "a", startAt: 0 }, { id: "b", startAt: 0 }), false, "another walkthrough takes its own list");
    assert.equal(sameRun({ id: "a", startAt: 0 }, { id: "a", startAt: 4 }), false, "another start (Jump to a section) too");
    const runner = read("src/components/walkthroughs/InteractiveWalkthroughRunner.tsx");
    assert.match(runner, /if \(frozen\.current !== given && !sameRun\(frozen\.current, given\)\) frozen\.current = given;/);
    assert.match(runner, /\{flow\.title\} · \{stepIdx \+ 1\} of \{flow\.steps\.length\}/);
  });

  test("every step whose control can be missing says what would be there (no 'I can't find that control')", () => {
    const doIt = CONSULTING_CLIENT_STEPS.flatMap((s) => s.doIt || []);
    assert.equal(doIt.length, 15);
    const mayBeMissing = ["consulting-approve", "consulting-request-changes", "consulting-projects-cards", "consulting-files-filters", "consulting-file-row", "consulting-home-form", "consulting-access-turn-off"];
    for (const hook of mayBeMissing) {
      const step = doIt.find((d) => d.targetSelector.includes(`"${hook}"`));
      assert.ok(step, hook);
      assert.ok(step.whenMissing && step.whenMissing.length > 30, `${step.title} has its own words for an empty account`);
      assert.ok(!/can't find/i.test(step.whenMissing));
    }
  });
});

describe("SPARK", () => {
  test("Deals Tour and How Tos name the card's main button, never its colour", () => {
    const deals = JSON.stringify(SPARK_PAGES.spark_deals ?? SPARK_PAGES);
    assert.ok(!/blue button/i.test(deals));
    for (const f of ["src/journeys/salesAddonJourney.ts", "src/help/howto/sales-addon.ts"]) assert.ok(!/blue button/i.test(read(f)), f);
    // The one left in pipeline-deals is a question people ask ("what is the blue button on a deal card").
    const pd = read("src/help/howto/pipeline-deals.ts");
    assert.equal((pd.match(/blue button/g) || []).length, 1);
  });

  test("Lead Inbox step 9: after Close the ring goes; it does not jump to the Lead settings button", () => {
    assert.equal(lostOwnTarget(true, false, { tag: "lead-settings button" }), true, "own target seen, now only the fallback: ring goes");
    assert.equal(lostOwnTarget(false, false, { tag: "fallback" }), false, "a step that only ever had its fallback keeps it");
    assert.equal(lostOwnTarget(true, true, { tag: "own" }), false);
    assert.equal(lostOwnTarget(true, false, null), false, "nothing found is the old two-tick rule");
  });

  test("Move cold leads out says its count is untouched leads, not the Cold pill", () => {
    const line = coldLeadsLine(73);
    assert.match(line, /73 leads nobody has touched for 90 days/);
    assert.match(line, /not the Cold pill/);
    assert.equal(coldLeadsLine(1).includes("1 lead nobody"), true);
    assert.match(coldLeadsLine(0), /no leads untouched for 90 days/);
    assert.match(read("src/pages/spark/SparkLeadInboxPage.tsx"), /: coldLeadsLine\(coldCount\)\}/);
  });
});
