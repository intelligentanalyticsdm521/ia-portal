// test/tour-click-fixes-1129.test.mjs - the Tour and Self Guided defects a click tester found on 29 Nov 2026
// (MASTER_DEFECT_REGISTER, the 29 Nov D-TOUR-* and D-DEALS-SG-* lines), fixed in the engine where the pattern repeats:
//   wall of text      a Tour card shows whole sentences up to TOUR_CARD_WORDS; the How To keeps every word
//   ring late         the scroll is instant and the card waits until its target has stopped moving
//   tab not switched  a Tour stop on a closed tab presses it; the Ledger Dashboard stops open their own tab
//   tablet menu       at 768 x 1024 (icon rail) a menu-row stop opens the folded menu; the next stop folds it
//   hidden match      a target inside a hidden pane is passed over (it drew a 0 x 0 ring)
// and in the words: stop 4's count, stops 14/16 and Outreach stop 2 stitched words, Menus on a Studio site, the
// Digital Brand Strategy stops opening their step, free-website stops, widget and build stops lighting where they
// live, the Social plan's two states, and the Deals Self Guided steps 2, 4, 7 and 8.
//
// MUTATION-CHECKED 29 Nov 2026: tourCardWords taken out of stepsToTourSteps -> tests 1-2 red; el.click() taken out of
// GuidedTour -> test 9 red; the AppShell guard `if (!menuForTour.current)` taken out -> test 11 red; the hidden check
// taken out of isDrawn -> test 8 red. Restored, green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ALL_JOURNEYS, journeyToTour, journeyToInteractive } from "../src/journeys/index.ts";
import { TOUR_CARD_WORDS, tourCardWords, wordCount } from "../src/lib/tourWords.ts";
import { findTourTarget, isClosedTab, isDrawn, opensFoldedMenu, tourScrollOptions, tourTargetSettled } from "../src/lib/tourTarget.ts";
import { docPage } from "../src/help/helpDocs.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const J = (p) => ALL_JOURNEYS.find((j) => j.product === p);
const dp = journeyToTour(J("arion")).steps;
const stop = (title) => {
  const s = dp.find((x) => x.title === title);
  assert.ok(s, `stop "${title}" is in the Digital Presence Tour`);
  return s;
};

test("1. D-TOUR-DP-WALL-OF-TEXT: a Tour card is whole sentences up to the cap, and the How To keeps the rest", () => {
  const long = "One two three. " + "Four five six seven eight nine ten eleven twelve. ".repeat(10);
  const cut = tourCardWords(long, 20);
  assert.ok(wordCount(cut) <= 20, cut);
  assert.match(cut, /\.$/, "ends on a whole sentence");
  assert.equal(tourCardWords("Short. Words.", 20), "Short. Words.");
  const oneLongSentence = Array.from({ length: 70 }, (_, i) => `w${i}`).join(" ") + ".";
  assert.equal(tourCardWords(oneLongSentence), oneLongSentence, "the first sentence is always shown");
  // The stops the click pass named: 11, 16, 68, 71, 73, 79, 86.
  for (const t of ["Edit a page", "Newsletter issues can be posts too", "Media Studio: your logo, icons and pictures", "Make or edit your logo",
    "Insights Overview: what matters right now", "Trends: how each area is moving"]) {
    assert.ok(wordCount(stop(t).body) <= TOUR_CARD_WORDS, `${t}: ${wordCount(stop(t).body)} words`);
  }
  // 7 Dec 2026: the Digital Brand Strategy row has no stop in this Tour (it opens the plan screen); its own card still fits.
  assert.ok(wordCount(tourCardWords(J("arion").steps.find((s) => s.id === "arion.arion_ia_insights_presence_plan").explain.body)) <= TOUR_CARD_WORDS);
  // The How To still has every word (it reads the journey, not the card).
  const media = J("arion").steps.find((s) => s.id === "arion.my_brand_assets");
  assert.ok(docPage(media).about.length > stop("Media Studio: your logo, icons and pictures").body.length);
});

test("2. every Digital Presence Tour card is at most the cap, or one sentence", () => {
  for (const s of dp) {
    const n = wordCount(s.body);
    assert.ok(n <= TOUR_CARD_WORDS || !/[.!?]\s+[A-Z]/.test(s.body.trim().replace(/[.!?]$/, "")), `${s.title}: ${n} words`);
    assert.ok(n <= 75, `${s.title}: ${n} words`);
  }
});

test("3. D-TOUR-DP-STOP4-COUNT and the stitched words (stops 14, 16; Outreach stop 2)", () => {
  assert.doesNotMatch(stop("Four tabs").body, /\(\d+ to do\)/, "no count quoted");
  assert.doesNotMatch(stop("Start a post here").body, /Let me choose the look opens/);
  const nl = stop("Newsletter issues can be posts too").body;
  assert.doesNotMatch(nl, /Landing page your Newsletters page/);
  assert.match(nl, /A website without a Newsletters page has no issues in this list\./, "true on a website with only a Blog page");
  const outreach = journeyToTour(J("spark")).steps.find((s) => s.title === "+ New campaign, top right");
  assert.ok(outreach);
  assert.doesNotMatch(outreach.body, /Create invoice/);
});

test("4. D-TOUR-DP-MENUS-WORDS-MISMATCH: Menus says a Studio site's menu is in its header", () => {
  const m = stop("Menus: how people get around your website").body;
  assert.match(m, /part of your header/);
  assert.match(m, /Headers & footers/);
  assert.match(read("src/arion/pages/website/WebsiteMenus.tsx"), /its menu is part of its header/, "the page says the same");
});

test("5. D-TOUR-DP-DBS-CENTERED-NOTES: each Digital Brand Strategy stop opens the step it is about", () => {
  // 7 Dec 2026 (the plan as pills + seven tabs): Digital Presence > Insights > Digital Brand Strategy opens the one plan
  // screen with Digital Brand picked. Its stops are the row's own page Tour (not in the Digital Presence Tour: a group's
  // Tour stays in its group), and each still opens the tab it is about.
  const row = J("arion").steps.find((s) => s.id === "arion.arion_ia_insights_presence_plan");
  assert.equal(row.foldInTour, true);
  assert.ok(!dp.some((s) => /view=plan/.test(s.route || "")), "no Digital Presence stop opens Ask IDA");
  const R = "/app/services/argus_chat?view=plan&plan=arion";
  const want = { "The plan is picked for you": "", "Where you stand": "&tab=stand", "Strategy": "&tab=strategy", "90 days": "&tab=days", "Forecast, Budget and Monthly review": "&tab=review", "Needs you": "" };
  for (const [t, k] of Object.entries(want)) assert.equal(row.onPage.find((o) => o.title === t)?.route, R + k, t);
  const tabs = read("src/lib/strategyFlow.ts");
  for (const k of ["discover", "assess", "goal", "plan", "track", "needs-you"]) assert.match(tabs, new RegExp(`key: "${k}"`), k);
});

test("6. free-website stops say first that they are about free websites; widget and build stops light where they live", () => {
  for (const t of ["A free website on its own free address", "The badge on a free website", "A quiet free website rests", "When a free website breaks the rules"]) {
    assert.match(stop(t).body, /^(This part is about free websites|Free websites only)/, t);
  }
  const widgets = dp.filter((s) => s.sectionLabel === "New widgets in Website Studio");
  assert.ok(widgets.length >= 2);
  for (const s of widgets) {
    assert.notEqual(s.placement, "center", s.title);
    assert.equal(s.targetSelector, '[data-tour="pages-row-edit"]', s.title);
  }
  const build = dp.filter((s) => s.sectionLabel === "Build your website in minutes");
  assert.equal(build.length, 8);
  for (const s of build) {
    assert.equal(s.route, "/app/services/arion_website_overview", s.title);
    assert.equal(s.targetSelector, '[data-tour="website-ai-update"]', s.title);
  }
  // The widget words are still in the How To.
  const w = J("arion").steps.find((s) => s.id === "arion.studiowidgets_offered");
  assert.ok(docPage(w).steps.some((x) => x.startsWith("Off-canvas:")));
});

test("7. D-TOUR-LEDGER-TABLET-TAB-STOPS: each Dashboard stop opens its tab and lights the pane, never the tab button", () => {
  const stops = journeyToTour(J("stella")).steps.filter((s) => (s.route || "").startsWith("/app/services/stella_dashboard"));
  const by = (t) => stops.find((s) => s.title === t);
  assert.equal(by("What needs you").route, "/app/services/stella_dashboard?tab=needs");
  for (const t of ["Finish setting up", "On STELLA Free: import first"]) {
    assert.equal(by(t).route, "/app/services/stella_dashboard?tab=setup", t);
    assert.equal(by(t).targetSelector, '[data-tour="stella-dashboard-setup"]', t);
  }
  for (const t of ["Go to", "Locked pages, explained once", "Workflows for your books"]) assert.equal(by(t).route, "/app/services/stella_dashboard?tab=goto", t);
  for (const s of stops) assert.doesNotMatch(s.targetSelector || "", /stella-dashboard-tabs-(setup|goto)/, s.title);
  assert.match(read("src/pages/stella/StellaDashboardView.tsx"), /data-pane="setup" hidden=\{tab !== "setup"\} data-tour="stella-dashboard-setup"/);
  const tabs = read("src/pages/stella/StellaShell.tsx");
  assert.match(tabs, /role="tab"\n\s*aria-selected=\{isActive\}/, "StellaTabs say they are tabs");
});

test("8. a target in a hidden pane is passed over (it drew a 0 x 0 ring), the next choice is taken", () => {
  const node = (hidden, name) => ({ name, closest: (sel) => (sel === "[hidden]" && hidden ? {} : null), parentElement: null });
  const hiddenOwn = node(true, "own");
  const shown = node(false, "fallback");
  const root = { querySelectorAll: (sel) => (sel === "[data-own]" ? [hiddenOwn] : sel === "[data-fallback]" ? [shown] : []) };
  const prevGCS = globalThis.getComputedStyle;
  globalThis.getComputedStyle = () => ({ display: "block" });
  globalThis.document = globalThis.document || { documentElement: null };
  try {
    assert.equal(isDrawn(hiddenOwn), false);
    assert.equal(isDrawn(shown), true);
    assert.equal(findTourTarget("[data-own], [data-fallback]", root), shown);
    assert.equal(findTourTarget("[data-own]", root), null);
  } finally { globalThis.getComputedStyle = prevGCS; }
});

test("9. D-TOUR-DP-STOP21-104-TAB-NOT-SWITCHED: a Tour stop on a closed tab presses it (never a locked one)", () => {
  const tab = (attrs) => ({ getAttribute: (k) => (k in attrs ? attrs[k] : null) });
  assert.equal(isClosedTab(tab({ role: "tab", "aria-selected": "false" })), true);
  assert.equal(isClosedTab(tab({ role: "tab", "aria-selected": "true" })), false);
  assert.equal(isClosedTab(tab({ role: "tab", "aria-selected": "false", title: "Not in your plan" })), false);
  assert.equal(isClosedTab(tab({ role: "button" })), false);
  const src = read("src/components/GuidedTour.tsx");
  assert.match(src, /if \(!tabPressed && isClosedTab\(el\)\) \{\n\s*tabPressed = true;\n\s*el\.click\(\);/);
  // Self Guided never presses for the person.
  assert.doesNotMatch(read("src/components/walkthroughs/InteractiveWalkthroughRunner.tsx"), /isClosedTab/);
});

test("10. D-TOUR-DP-STOP15-RING-LATE, D-TOUR-TABLET-RING-SETTLE-SLOW: instant scroll, the card waits for the target to settle", () => {
  assert.equal(tourScrollOptions(true, false).behavior, "instant");
  assert.equal(tourTargetSettled({ top: 10, left: 10, width: 100, height: 20 }, { top: 10.5, left: 10, width: 100, height: 20 }), true);
  assert.equal(tourTargetSettled({ top: 10, left: 10, width: 60, height: 12 }, { top: 40, left: 30, width: 100, height: 20 }), false, "a window still zooming in");
  assert.equal(tourTargetSettled(null, { top: 0, left: 0, width: 1, height: 1 }), false);
  assert.match(read("src/components/walkthroughs/InteractiveWalkthroughRunner.tsx"), /if \(tourTargetSettled\(prev, now\) \|\| performance\.now\(\) - since > SETTLE_MAX_MS\) \{\n\s*setTargetRect\(now\);\n\s*setReady\(true\);/);
  // The Tour, once settled, may first scroll its target up to make room for the card (makeRoom, 29 Nov 2026 tablet pass), then lights it.
  assert.match(read("src/components/GuidedTour.tsx"), /if \(tourTargetSettled\(prev, now\) \|\| performance\.now\(\) - since > SETTLE_MAX_MS\) \{\n\s*if \(makeRoom\(el\)\) \{ settle\(el\.getBoundingClientRect\(\), performance\.now\(\)\); return; \}\n(.*\n){2}\s*setTargetRect\(ringOf\(el\)\);\n\s*setReady\(true\);/);
  // D-DEALS-SG-STEP7-TARGET-BELOW-FOLD: Self Guided keeps bringing a pushed-down target on screen for its first seconds.
  const run = read("src/components/walkthroughs/InteractiveWalkthroughRunner.tsx");
  assert.match(run, /everSeen = true;\n\s*bringIntoView\(el\);/);
});

test("11. D-TOUR-TABLET-MENU-ROW-NO-RING: on a portrait tablet a menu-row stop opens the folded menu", () => {
  assert.equal(opensFoldedMenu("a[href='/app/services/spark_contacts']", "icons"), true);
  assert.equal(opensFoldedMenu('[data-subnav-header="website"]', "icons"), true);
  assert.equal(opensFoldedMenu('[data-subnav-group="settings_ida"]', "icons"), true);
  assert.equal(opensFoldedMenu('[data-tour="forge-software-picker"]', "icons"), true, "Custom Software's picker is in the menu");
  assert.equal(opensFoldedMenu("a[href='/app/services/spark_contacts']", "full"), false, "the menu is already there");
  assert.equal(opensFoldedMenu("a[href='/app/services/spark_contacts']", "sheet"), false, "a phone is its own design item");
  assert.equal(opensFoldedMenu('[data-tour="left-rail-spark"]', "icons"), false, "the rail itself is on screen");
  assert.equal(opensFoldedMenu('[data-tour="new-campaign"]', "icons"), false);
  const shell = read("src/components/AppShell.tsx");
  assert.match(shell, /window\.addEventListener\(TOUR_TARGET_EVENT, onTarget\);/);
  assert.match(shell, /if \(!opensFoldedMenu\(sel, navModeRef\.current\)\) return;\n\s*menuForTour\.current = true;\n\s*setMobileNavOpen\(true\);\n\s*e\.preventDefault\(\);/);
  assert.match(shell, /if \(!menuForTour\.current\) setMobileNavOpen\(false\);\n/, "the page change a stop made does not close the menu it opened");
  assert.match(shell, /useEffect\(\(\) => \{ if \(!menuForTour\.current\) setMobileNavOpen\(false\); \}, \[location\.search\]\);/);
  // Every stop is said, a centred one too, so the menu folds away at the next stop that is not a menu row.
  assert.match(read("src/components/GuidedTour.tsx"), /step\.placement === "center" \? announceTourTarget\(null\) : announceTourTarget\(step\.targetSelector\)/);
});

test("12. Deals Self Guided: names clear, Cancel moves on, the whole foot lit", () => {
  const walk = journeyToInteractive(J("spark"), "spark.spark_deals", "page").steps;
  const s2 = walk.find((s) => s.title === "Who is this deal for?");
  assert.equal(s2.keepClear, "[data-person-results]");
  const s4 = walk.find((s) => s.title === "The rest, then Make the deal");
  assert.equal(s4.advance, "click");
  assert.match(s4.targetSelector, /^\[data-deal-cancel\]/);
  const s8 = walk.find((s) => s.title === "What you can do with this deal");
  assert.match(s8.targetSelector, /^\[role="dialog"\] \[data-record-footer\]/);
  const page = read("src/pages/spark/SparkDealsPage.tsx");
  assert.match(page, /data-deal-cancel>Cancel<\/button>/);
  assert.match(page, /data-person-results>/);
  assert.match(read("src/components/RecordWindowFooter.tsx"), /data-record-footer/);
});

test("13. D-TOUR-DP-STOP113-SOCIAL-PLAN-CONTRADICTS: the empty Social plan says which thing is missing", () => {
  const src = read("src/components/myBrand/SocialPlanTab.tsx");
  assert.doesNotMatch(src, /<p[^>]*>No Social plan yet\.<\/p>/);
  assert.match(src, /Your Social plan is not written yet\./);
  assert.match(src, /The month.s topics below are a separate list/);
});

test("14. Settings Tour: the Add-ons stops are on Settings > Plan & Pricing (#addons)", () => {
  const st = journeyToTour(J("settings")).steps;
  const add = st.filter((s) => /Add-ons/.test(s.title));
  assert.ok(add.length >= 2);
  assert.ok(add.every((s) => (s.route || "").startsWith("/app/settings/plan-pricing")));
});
