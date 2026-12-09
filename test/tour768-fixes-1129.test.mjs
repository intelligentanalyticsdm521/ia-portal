// test/tour768-fixes-1129.test.mjs - the portrait-tablet (768 x 1024) Tour defects a click tester found on 29 Nov 2026
// (MASTER_DEFECT_REGISTER, the 29 Nov D-TOUR768-CRM-STOP<N> and D-TOUR768-CONSULTING-STOP17/19/20 lines), fixed in the
// engine where the pattern repeats and per stop where the stop itself was wrong:
//   centred, no note   a card with no ring always says why (tourNoRingNote): its own whenMissing words, or the
//                      "isn't visible" line; every CRM & Marketing and Consulting stop lights a target or has words
//   card over target   the card stays under the app's top bar (minTop), covering a target's heading costs more
//                      (coverCost), and a target the card would cover is scrolled up once to make room (makeRoom)
//   page-tall target   brought in at its top, its ring cut to what is on screen (tallerThanRoom, clipToScroller)
//   wrong ring         per stop: Write with AI, the Lead Journey row, a person's / company's / call's row, the five
//                      buttons as one group, the Sales section of the menu, a deal card, the stage column, Help
//
// MUTATION-CHECKED 29 Nov 2026: tourNoRingNote made to drop whenMissing on an unringed card -> tests 1 and 2 red;
// minTop taken out of onScreen in placeTooltip -> test 5 red; HEAD_WEIGHT set to 1 -> test 5 red; the tall rule taken
// out of tourTargetOffScreen -> test 6 red; makeRoom's call taken out of settle -> test 7 red. Restored, green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ALL_JOURNEYS, journeyToTour, journeyToInteractive } from "../src/journeys/index.ts";
import { tourNoRingNote, NOT_ON_SCREEN_WORDS } from "../src/components/GuidedTour.tsx";
import { coverCost, overlapArea, placeTooltip, TARGET_HEAD_PX } from "../src/components/walkthroughs/placeTooltip.ts";
import { clipToScroller, scrollForRoom, splitSelectorList, tallerThanRoom, tourScrollOptions, tourTargetOffScreen } from "../src/lib/tourTarget.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const J = (p) => ALL_JOURNEYS.find((j) => j.product === p);
const crm = journeyToTour(J("spark")).steps;
const consulting = journeyToTour(J("consulting")).steps;
const byTitle = (steps, title) => {
  const s = steps.find((x) => x.title === title);
  assert.ok(s, `stop "${title}"`);
  return s;
};
const centred = (s) => !s.targetSelector || s.placement === "center";

test("1. no CRM & Marketing or Consulting stop is a centred card that says nothing about why", () => {
  for (const [name, steps] of [["CRM & Marketing", crm], ["Consulting", consulting]]) {
    const silent = steps.filter((s) => centred(s) && !s.whenMissing).map((s) => s.title);
    assert.deepEqual(silent, [], `${name}: centred with no words`);
    // Drawn with no ring, every one of them says something.
    for (const s of steps) assert.ok(tourNoRingNote(s, false, false) || !s.targetSelector && !s.whenMissing, `${name}: ${s.title}`);
  }
  // Every other Tour: no NEW silent centred stop (61 on 29 Nov 2026, page welcomes in Settings, OLIVER, ARION, STELLA, Start).
  const others = ALL_JOURNEYS.filter((j) => !["spark", "consulting"].includes(j.product))
    .flatMap((j) => journeyToTour(j).steps).filter((s) => centred(s) && !s.whenMissing);
  // 9 Dec 2026: 62. The one added since is the page welcome of "Several sign-ins in one browser" (8 Dec 2026, approved
  // mockup, Settings): a welcome card is centred by design and tourNoRingNote says nothing for a welcome (test 2).
  assert.ok(others.length <= 62, `${others.length} silent centred stops elsewhere`);
});

test("2. tourNoRingNote: own words on a fallback or with no ring, the isn't-visible line otherwise, nothing for a welcome", () => {
  assert.deepEqual(tourNoRingNote({ placement: "center", whenMissing: "It is on getida.ai." }, false, true), { words: "It is on getida.ai.", kind: "own" }, "a centred stop's own words now show");
  assert.deepEqual(tourNoRingNote({ targetSelector: "[a], [b]", whenMissing: "Why." }, true, false), { words: "Why.", kind: "own" }, "a fallback is lit");
  assert.equal(tourNoRingNote({ targetSelector: "[a]", whenMissing: "Why." }, true, true), null, "its own target is lit");
  assert.deepEqual(tourNoRingNote({ targetSelector: "[a]" }, false, false), { words: NOT_ON_SCREEN_WORDS, kind: "generic" });
  assert.equal(tourNoRingNote({}, false, true), null, "a welcome stop");
  const src = read("src/components/GuidedTour.tsx");
  assert.match(src, /const note = tourNoRingNote\(step, !!targetRect, ownTarget, window\.innerWidth < 768\);/);
  assert.match(src, /\{note\?\.kind === "own" && \(/);
  assert.match(src, /\{note\?\.kind === "generic" && \(/);
});

test("3. each stop lights what its words name (first choice), and the hook is on its screen", () => {
  const first = (s) => splitSelectorList(s.targetSelector)[0];
  const want = [
    [crm, "A person's window: calls and lifecycle status", '[data-contact-name="person"]'],
    [crm, "A company's page", ".spark-table-row > td:first-child"],
    [crm, "Write with AI", "[data-ai-write]"],
    [crm, "More widgets in Newsletter Studio", '[data-tour="ds-widgets"]'],
    [crm, "More widgets in Landing Page Studio", '[data-tour="ds-widgets"]'],
    [crm, "The five outcome buttons", "[data-call-outcomes]"],
    [crm, "Click a person to open their window", "[data-call-task]"],
    [crm, "The workflow for new leads", "[data-flow-lead]"],
    [crm, "Trigger: what starts it", "[data-flow-trigger]"],
    [crm, "Send a campaign: pick the email", '[data-step-key="spark.send_campaign"]'],
    [crm, "Condition: If yes, If no", '[data-step-key="global.condition"]'],
    [crm, "Wait, and the one End", '[data-step-key="global.wait"]'],
    [crm, "Ask me first, Check and Switch on", "[data-flow-settings]"],
    [crm, "Saved Searches run again with one click", '[data-tour="lead-tab-saved"]'],
    [crm, "Each card follows its proposal", "[data-quote-chip]"],
    [crm, "On a phone, one stage at a time", "[data-deals-stage-tabs]"],
    [crm, "Afterward: CRM & Marketing > Journeys > Journeys", "[data-flow-lead]"],
    [crm, "CRM & Marketing > Outreach > Call list", "[data-call-task]"],
    [crm, "Come back any time", '[data-tour="header-help"]'],
    [crm, "Sales: the Sales section of the menu", '[data-subnav-group="spark_sales"]'],
    [crm, "When your marketing email is paused", '[data-tour="sending-paused-banner"]'],
    [crm, "A send bigger than what is left today", '[data-tour="campaign-send-now"]'],
    [consulting, "Files we sent you", '[data-tour="consulting-page-heading"]'],
    [consulting, "Forms to fill in", '[data-tour="consulting-home-form"]'],
    [consulting, "Who can work in your account", '[data-tour="consulting-access-banner"]'],
    [consulting, "Who can work here", '[data-tour="consulting-access-people"]'],
  ];
  for (const [steps, title, sel] of want) {
    const s = byTitle(steps, title);
    assert.equal(first(s), sel, title);
    assert.notEqual(s.placement, "center", `${title} is not centred`);
  }
  // The hooks these stops added are on their screens.
  assert.match(read("src/components/flows/FlowsList.tsx"), /data-flow-lead=\{f\.name === "Lead Journey" \? "" : undefined\}/);
  assert.equal((read("src/pages/spark/SparkCallListPage.tsx").match(/data-call-outcomes>/g) || []).length, 2, "phone cards and the table");
  assert.match(read("src/pages/spark/SparkCampaignsPage.tsx"), /"data-campaign-row": c\.status,/);
  assert.match(read("src/components/consulting/v2/ClientBits.tsx"), /data-tour="consulting-page-heading"/);
  const access = read("src/pages/consulting/v2/ClientAccessPage.tsx");
  assert.match(access, /data-tour="consulting-access-people"/);
  assert.match(access, /data-tour="consulting-access-enable"/);
  assert.match(read("src/components/SubNav.tsx"), /sectionId: "spark_sales"/);
  assert.match(read("src/pages/spark/SparkDealsPage.tsx"), /data-stage=\{stage\.name\}/);
});

test("4. a stop that teaches something not on this screen says so in plain words", () => {
  assert.match(byTitle(crm, "On a phone, one stage at a time").whenMissing, /only on a phone/);
  assert.match(byTitle(crm, "On a phone, one stage at a time").targetSelector, /\[data-stage\]/, "wider, a stage column is lit, not the whole board");
  assert.match(byTitle(crm, "Each card follows its proposal").targetSelector, /\[data-deal-card\], \[data-sales-board\]$/);
  assert.match(byTitle(consulting, "Who can work here").whenMissing, /Managed consulting is off/);
  for (const t of ["Send a campaign: pick the email", "Condition: If yes, If no", "Wait, and the one End", "Ask me first, Check and Switch on", "Trigger: what starts it"]) {
    assert.match(byTitle(crm, t).whenMissing, /workflow builder, which is not open/, t);
  }
  assert.match(byTitle(crm, "Write with AI").whenMissing, /inside the campaign window/);
  assert.match(byTitle(crm, "When your marketing email is paused").whenMissing, /not paused/);
  // The builder stops' words still say workflow, never journey (ask-argus-help-index rule).
  for (const t of ["Send a campaign: pick the email", "The workflow for new leads"]) assert.doesNotMatch(byTitle(crm, t).whenMissing, /journey/i, t);
});

test("5. at 768 x 1024 a wide, tall panel: the card stays under the top bar and off the panel's heading", () => {
  const VW = 768, VH = 1024, TOP_BAR = 74, W = 320, H = 260;
  // Lead sources > Look (your white label) at 768: 443 x 776 from x 187 (measured 29 Nov 2026).
  const panel = { top: 160, left: 187, right: 630, bottom: 936 };
  const c = placeTooltip({ targetRect: panel, width: W, height: H, placement: "right", viewportWidth: VW, viewportHeight: VH, minTop: TOP_BAR });
  assert.ok(c.top >= TOP_BAR, `card top ${c.top} is under the top bar`);
  const head = { ...panel, bottom: panel.top + TARGET_HEAD_PX };
  assert.equal(overlapArea(c, W, H, head), 0, "the panel's heading and first lines stay in view");
  // The old rule (no minTop, no head weight) picked the window's top-left corner, over the bar and the heading.
  assert.ok(coverCost({ top: 8, left: 8 }, W, H, panel) > coverCost(c, W, H, panel));
  // Room below a panel that fits once it is scrolled up: the card is clear of it.
  const scrolled = { top: TOP_BAR + 8, left: 187, right: 630, bottom: TOP_BAR + 8 + 600 };
  const d = placeTooltip({ targetRect: scrolled, width: W, height: H, placement: "right", viewportWidth: VW, viewportHeight: VH, minTop: TOP_BAR });
  assert.equal(overlapArea(d, W, H, scrolled), 0, "clear of the panel");
  // The spot above a target that would sit over the top bar is not used, even when it is clear of the target.
  const under = placeTooltip({ targetRect: { top: 300, left: 70, right: 760, bottom: 800 }, width: W, height: H, placement: "top", viewportWidth: VW, viewportHeight: VH, minTop: TOP_BAR });
  assert.ok(under.top >= TOP_BAR, `card top ${under.top} is not over the top bar`);
  // A computer is unchanged: a small target with room beside it keeps its side.
  const e = placeTooltip({ targetRect: { top: 300, left: 400, right: 500, bottom: 340 }, width: W, height: H, placement: "bottom", viewportWidth: 1366, viewportHeight: 768, minTop: TOP_BAR });
  assert.equal(e.top, 352);
});

test("6. a page-tall target: brought in at its top, on screen while its top is, ring cut to the screen", () => {
  const main = { top: 74, bottom: 1024 };
  const list = { top: 300, bottom: 3300 };
  assert.equal(tallerThanRoom(list, main, 1024), true);
  assert.equal(tallerThanRoom({ top: 300, bottom: 500 }, main, 1024), false);
  assert.equal(tourScrollOptions(true, false, true).block, "start");
  assert.equal(tourScrollOptions(true, false).block, "center", "a target that fits is still centred");
  assert.equal(tourTargetOffScreen({ top: 82, bottom: 3082 }, main, 1024), false, "its top is on screen: no more scrolling to its middle");
  assert.equal(tourTargetOffScreen({ top: -1200, bottom: 1800 }, main, 1024), true, "scrolled to its middle: off");
  const ring = clipToScroller({ top: 82, bottom: 3082, left: 70, right: 760, width: 690, height: 3000 }, main);
  assert.equal(ring.bottom, 1024);
  assert.equal(scrollForRoom({ top: 500, bottom: 900 }, main), 500 - 74 - 8);
  assert.equal(scrollForRoom({ top: 85, bottom: 900 }, main), 0, "already at the top");
});

test("7. the Tour makes room once, then lights the ring it cut, under the top bar", () => {
  const src = read("src/components/GuidedTour.tsx");
  assert.match(src, /if \(makeRoom\(el\)\) \{ settle\(el\.getBoundingClientRect\(\), performance\.now\(\)\); return; \}/);
  assert.match(src, /if \(roomMade \|\| step\.placement === "center"\) return false;\n\s*roomMade = true;/, "once per stop");
  assert.match(src, /if \(!sc \|\| !scrollForRoom\(el\.getBoundingClientRect\(\), sc\)\) return false;/, "only a target in a scrolling area moves");
  assert.match(src, /setTargetRect\(clipToScroller\(r, sc\)\);/, "the follow timer cuts the ring too");
  assert.match(src, /avoid,\n\s*minTop,\n\s*\}\)/, "the card is placed under the top bar");
  assert.match(src, /el\.scrollIntoView\(tourScrollOptions\(offUpDown, offSideways, tallerThanRoom\(r, sc, window\.innerHeight\)\)\);/);
});

// ── Round 2 (29 Nov 2026, same click pass): Ledger & Reporting Tour and Deals Self Guided at 768 x 1024 ──────────────
test("8. Ledger & Reporting: rows and buttons, not the whole table; tabs and New rule, not a centred card", async () => {
  const ledger = journeyToTour(J("stella")).steps;
  const first = (s) => splitSelectorList(s.targetSelector)[0];
  assert.equal(first(byTitle(ledger, "A line that is already in your books")), '[data-tour="stella-inbox-match"]');
  assert.match(byTitle(ledger, "A line that is already in your books").whenMissing, /no row shows Match/);
  assert.equal(first(byTitle(ledger, "Open a row: details and Match")), ".tbl tbody tr > td:first-child");
  for (const t of ["A line that is already in your books", "Open a row: details and Match"]) assert.doesNotMatch(byTitle(ledger, t).targetSelector, /^\.tbl$/, t);
  assert.equal(byTitle(ledger, "Document Library").targetSelector, '[data-tour="stella-accounting-tabs-documents"]');
  assert.equal(byTitle(ledger, "Compliance Reminders").targetSelector, '[data-tour="stella-accounting-tabs-compliance"]');
  assert.equal(byTitle(ledger, "The method is a judgment, not a fact").targetSelector, '[data-tour="stella-alloc-new-rule"]');
  // The tabs carry the hook StellaTabs writes (`${dataTour}-${t.key}`), with role="tab" so the Tour presses them.
  const shell = read("src/pages/stella/StellaShell.tsx");
  assert.match(shell, /data-tour=\{dataTour \? `\$\{dataTour\}-\$\{t\.key\}` : undefined\}/);
  assert.match(read("src/pages/stella/accounting/AccountingPage.tsx"), /\{ key: "documents", label: "Document Library" \}[\s\S]*\{ key: "compliance", label: "Compliance Reminders" \}[\s\S]*dataTour="stella-accounting-tabs"/);
  assert.match(read("src/pages/stella/StellaUnitEconomicsPages.tsx"), /data-tour="stella-alloc-new-rule"/);
  assert.match(read("src/pages/stella/StellaLedgerInboxPage.tsx"), /data-tour="stella-inbox-match"/);
  // More reports: the heading AND its rows are the stop's target, so the card is placed clear of the rows.
  assert.match(read("src/components/insights/InsightsBI.tsx"), /<div key="more" data-tour="insights-more-reports">\n\s*<h5[^>]*>More reports<\/h5>\n\s*\{shownExtras\.map/);
  // No Ledger stop is a centred card with nothing to say.
  assert.deepEqual(ledger.filter((s) => centred(s) && !s.whenMissing).map((s) => s.title), []);
});

test("9. Self Guided: a step on the same page with words for a missing control shows them at once, not after a 10 s dim", async () => {
  const { selfNoteAfterMs, SELF_EARLY_NOTE_MS } = await import("../src/components/walkthroughs/InteractiveWalkthroughRunner.tsx");
  assert.equal(selfNoteAfterMs({ waitForMs: 10000, whenMissing: "The facts show once the property has loaded." }), SELF_EARLY_NOTE_MS);
  assert.equal(selfNoteAfterMs({ whenMissing: "x" }), SELF_EARLY_NOTE_MS);
  assert.equal(selfNoteAfterMs({ waitForMs: 3000, whenMissing: "No button", route: "/app/services/spark_sales_property_measure" }), 3000, "a step that opens a page keeps its wait");
  assert.equal(selfNoteAfterMs({ waitForMs: 6000 }), 6000, "no words of its own: the full wait");
  assert.match(read("src/components/walkthroughs/InteractiveWalkthroughRunner.tsx"), /const maxWait = selfNoteAfterMs\(step\);/);
  // The Property Maps steps the click pass saw dim (Attach to, county facts, shapes) all have words now.
  const flow = journeyToInteractive(J("spark"), "spark.spark_deals", "section");
  for (const t of ["Attach to", "Step 3. The county's facts", "Keep, draw and price the shapes"]) {
    const s = flow.steps.find((x) => x.title === t);
    assert.ok(s?.whenMissing, t);
    assert.equal(selfNoteAfterMs(s), SELF_EARLY_NOTE_MS, t);
  }
});

test("10. re-click follow-ups: Send now first on 191, a person's NAME on stop 8, and the room re-made when the page grows above", () => {
  assert.equal(splitSelectorList(byTitle(crm, "A send bigger than what is left today").targetSelector)[0], '[data-tour="campaign-send-now"]');
  assert.match(read("src/components/spark/SparkCampaignComposerModal.tsx"), /data-tour="campaign-send-now"/);
  assert.match(read("src/pages/spark/SparkContactsPage.tsx"), /data-contact-name=\{c\.customer_kind === "company" \? "company" : "person"\}/);
  const src = read("src/components/GuidedTour.tsx");
  assert.match(src, /else if \(mayScroll && roomScrolled && sc && roomRescrolls < 3 && scrollForRoom\(r, sc\)\)/);
});

test("11. Consulting re-click follow-ups: an empty Projects page lights its empty card and says so; the access cards keep clear of the buttons and the log", () => {
  const projects = byTitle(consulting, "Your projects: step by step");
  assert.match(projects.targetSelector, /\[data-tour="consulting-empty"\]/);
  assert.match(projects.whenMissing, /No projects yet/);
  assert.match(read("src/components/consulting/v2/ClientBits.tsx"), /data-tour="consulting-empty"/);
  for (const t of ["Who can work in your account", "Who can work here"]) {
    assert.match(byTitle(consulting, t).keepClear, /consulting-access-enable.*consulting-access-log/, t);
  }
});
