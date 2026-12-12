// test/sales-addon-journey.test.mjs - the Sales walkthrough (SPARK Pro and Business since
// Brandon retired the SPARK Sales add-on, 3 Nov 2026; first built 2 Nov 2026, Brandon,
// 2 Nov 2026: "Do we have a tutorial for the Sales Add-on? We should probably add that
// to the tour and self-guided and the read how to document"). One section of the CRM &
// Marketing walkthrough, after the Lead Gen sections, plus its How To.
//
// THE GUARDS (each has a mutation check below: a broken copy must be caught):
//   1. one section, after Lead Gen, listed in Help and Search; Tour stops in the asked order
//   2. every selector in every stop and Self Guided step is a hook in the source of its page
//   3. no Self Guided step waits for a click on a button that sends or spends AI usage
//   4. a stop that lists a fallback says what to do first (never a frozen, silent stop)
//   5. each tool's stop names the plan it needs
//   6. the How To is registered, sits in the section, and links the pipeline How To both ways
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import { ALL_JOURNEYS, journeyToTour, journeyToInteractive } from "../src/journeys/index.ts";
import { SALES_ADDON_STEPS, SALES_ADDON_SECTION, PRACTICE_COLUMNS } from "../src/journeys/salesAddonJourney.ts";
import { LEADGEN_STEPS } from "../src/journeys/leadgenSetupJourney.ts";
import { SPARK_JOURNEY } from "../src/journeys/sparkJourney.ts";
import { findStepForPath } from "../src/components/PageHelpButton.tsx";
import { buildHelpTree, searchHelpTree } from "../src/help/helpTree.ts";
import { docRoute, docRouteForTopic, menuPathForRoute, sectionDoc } from "../src/help/helpDocs.ts";
import { topicById } from "../src/help/topics.ts";
import { topicTour, topicSelfGuided } from "../src/journeys/helpTopics.ts";
import { splitSelectorList, tourSections } from "../src/lib/tourTarget.ts";
import { wantsSalesSettings, SALES_SETTINGS_HOOKS } from "../src/lib/salesSignals.ts";
import { unsafeHits } from "../scripts/help-safety.mjs";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const SALES = { ...SPARK_JOURNEY, steps: SPARK_JOURNEY.steps.filter((s) => s.id.startsWith("salesaddon.")) };
const CARD = SALES.steps.find((s) => s.id === "salesaddon.card");
const SETTINGS = SALES.steps.find((s) => s.id === "salesaddon.settings");

/** What each page renders: its own file and the parts it draws (the cards, the dialogs, the builder). */
const PAGE_FILES = {
  "/app/services/spark_pipelines": ["src/pages/spark/SparkPipelinesPage.tsx", "src/components/SubNav.tsx"],
  // Sales & Leads menu (2 Nov 2026): the full forecast report and Proposals.
  "/app/services/spark_sales_forecast": [
    "src/pages/spark/SparkForecastReportPage.tsx", "src/components/SubNav.tsx",
    "src/components/spark/sales/ForecastChart.tsx", "src/components/spark/sales/SalesPlanCard.tsx",
    "src/components/spark/salesAuthority/ForecastReasonsPanel.tsx",
  ],
  "/app/services/spark_sales_quote_tracking": ["src/pages/spark/SparkProposalsPage.tsx", "src/components/SubNav.tsx"],
  "/app/services/spark_deals": [
    "src/pages/spark/SparkDealsPage.tsx", "src/components/SubNav.tsx",
    // Wave 5 (28 Nov 2026, RR-k3): the card's next step, Move to and ... menu, the deal's window, their hooks.
    "src/components/spark/sales/DealCardActions.tsx", "src/components/spark/sales/DealWindow.tsx", "src/lib/dealCard.ts",
    "src/components/spark/salesAuthority/ApprovalsWaiting.tsx",
    "src/components/spark/sales/DealsForecastCard.tsx", "src/components/spark/sales/ForecastChart.tsx",
    "src/components/spark/sales/DealSignalChips.tsx", "src/components/spark/sales/SalesSettingsCard.tsx",
    "src/components/spark/sales/SalesBookingPageCard.tsx",
    "src/components/spark/salesAuthority/AuthoritySettingsCard.tsx",
    "src/components/spark/salesAuthority/ProposalApprovalChip.tsx",
    "src/components/spark/salesGrowth/AccountGrowthPanel.tsx",
    "src/components/propertyMeasure/MeasurePropertyDialog.tsx", "src/components/propertyMeasure/SmartPricing.tsx",
    "src/builder/proposal/ProposalStudio.tsx", "src/builder/TemplateLibrary.tsx", "src/design/ui/DesignBuilder.tsx", "src/design/ui/WidgetPanel.tsx", "src/design/documents/widgets.ts",
    // 6 Nov 2026: the Property Maps widget's tile, drawn by the builder's Elements list.
    "src/builder/proposal/propertyMapsTile.ts",
  ],
};
const pageSource = (route) => (PAGE_FILES[route] || []).map(read).join("\n");

/**
 * Is a hook on its page? `[attr="value"]` must be written attr="value" (or passed as
 * dataTour="value" to a part that writes data-tour={dataTour}); `[attr]` must be
 * written as an attribute; `a[href='<route>']` is the menu row with that route.
 */
function hookOnPage(sel, src) {
  const s = sel.trim();
  const link = /^a\[href='([^']+)'\]$/.exec(s);
  if (link) return !!menuPathForRoute(link[1]) && src.includes(`route: "${link[1]}"`);
  const m = /^(?:[a-z]+)?\[([a-zA-Z-]+)(?:=(["'])(.*?)\2)?\]$/.exec(s);
  if (!m) return false;
  const [, attr, , value] = m;
  if (value === undefined && new RegExp(`\\s${attr}(?=[\\s=>/{])`).test(src)) return true;
  // A deal action's hook is written once, in lib/dealCard.ts DEAL_ACTION_HOOKS, and spread on its button (Wave 5, 28 Nov 2026).
  if (value === undefined) return src.includes(`"${attr}"`) && /\[DEAL_ACTION_HOOKS\[/.test(src);
  if (src.includes(`${attr}="${value}"`) || src.includes(`${attr}='${value}'`)) return true;
  // A menu group (SubNav data-subnav-group={sectionId}) is beside every page of its product (D-TOUR768-CRM-STOP128, 29 Nov 2026).
  if (attr === "data-subnav-group" && read("src/components/SubNav.tsx").includes(`sectionId: "${value}"`)) return true;
  if (attr === "data-tour" && src.includes(`dataTour="${value}"`) && /data-tour=\{dataTour\}/.test(src)) return true;
  return false;
}

/** Every stop and Self Guided step: [where, selector, route, the stop]. */
function stopsOf(journey) {
  const out = [];
  for (const s of journey.steps) {
    out.push([`${s.id} explain`, s.explain.targetSelector, s.route, s.explain]);
    (s.onPage || []).forEach((o, i) => out.push([`${s.id} onPage[${i}]`, o.targetSelector, s.route, o]));
    (s.doIt || []).forEach((d, i) => out.push([`${s.id} doIt[${i}]`, d.targetSelector, d.route || s.route, d]));
  }
  return out;
}

/** GUARD 2: every selector (each choice in its list) that is not a hook on its page. */
function missingHooks(journey) {
  const bad = [];
  for (const [where, sel, route] of stopsOf(journey)) {
    if (!sel) { bad.push(`${where}: no target`); continue; }
    const src = pageSource(route);
    if (!src) { bad.push(`${where}: no page for ${route}`); continue; }
    for (const one of splitSelectorList(sel)) if (!hookOnPage(one, src)) bad.push(`${where}: ${one} is not on ${route}`);
  }
  return bad;
}

/** The buttons that send something or spend AI usage. */
const SENDS = ['[data-builder-anchor="send"]', "[data-follow-up-start]", "[data-booking-send]", "[data-deal-summarize]", "[data-deal-draft-email]", "[data-growth-run]", "[data-assistant-switch]"];
/** GUARD 3: Self Guided steps that would wait for a click on one of them. */
function sendClicks(journey) {
  const bad = [];
  for (const s of journey.steps) {
    (s.doIt || []).forEach((d, i) => {
      if ((d.advance ?? "click") !== "click") return;
      if (splitSelectorList(d.targetSelector).some((x) => SENDS.includes(x))) bad.push(`${s.id} doIt[${i}]`);
    });
  }
  return bad;
}

/** GUARD 4: stops with a fallback (or that wait for something made first) and no word about it. */
function silentFallbacks(journey) {
  return stopsOf(journey)
    .filter(([, sel, , stop]) => sel && splitSelectorList(sel).length > 1 && !stop.whenMissing)
    .map(([where]) => where);
}

/** GUARD 5: the plan each tool's stop must name (Brandon, 3 Nov 2026: the plans, not an add-on). */
const PRO = "SPARK Pro";
const BUSINESS = "SPARK Business";
// Brandon, 6 Nov 2026 (platform-api migration 115): Property Maps is SPARK Pro, not any Pro plan.
const ANY_PRO = "Property Maps, with SPARK Pro";
const PLAN_OF = {
  "[data-forecast-full-report]": PRO,
  "[data-report-by-month]": PRO,
  "[data-report-by-rep]": BUSINESS,
  "[data-report-reasons]": BUSINESS,
  "[data-proposal-tabs]": PRO,
  "[data-sales-booking-page]": PRO,
  "[data-growth-panel]": BUSINESS,
  "[data-quote-chip]": PRO,
  "[data-quiet-chip]": PRO,
  "[data-measure-deal]": ANY_PRO,
  "[data-booking-link]": PRO,
  "[data-deal-call]": PRO,
  "[data-deal-follow-up]": PRO,
  "[data-deal-summarize]": BUSINESS,
  "[data-make-proposal]": PRO,
  "[data-deal-lost]": BUSINESS,
  "[data-approval-settings]": BUSINESS,
  "[data-rr-settings]": BUSINESS,
  "[data-sales-settings]": PRO,
};
function planProblems(journey) {
  const bad = [];
  const seen = new Set();
  for (const s of journey.steps) {
    for (const o of s.onPage || []) {
      const first = splitSelectorList(o.targetSelector || "")[0];
      const plan = PLAN_OF[first];
      if (!plan) continue;
      seen.add(first);
      if (!o.body.startsWith(plan) && !o.body.includes(`With ${plan}`)) bad.push(`${o.title}: does not say ${plan}`);
    }
  }
  for (const k of Object.keys(PLAN_OF)) if (!seen.has(k)) bad.push(`no Tour stop for ${k}`);
  return bad;
}

describe("1. one section of CRM & Marketing, listed in Help and Search", () => {
  test("one Sales section, right after the Lead Gen sections; no journey of its own", () => {
    assert.equal(ALL_JOURNEYS.filter((j) => j.product === "spark").length, 1);
    const ids = SPARK_JOURNEY.steps.map((s) => s.id);
    const lastLeadGen = ids.lastIndexOf(LEADGEN_STEPS[LEADGEN_STEPS.length - 1].id);
    assert.deepEqual(ids.slice(lastLeadGen + 1, lastLeadGen + 1 + SALES_ADDON_STEPS.length), SALES_ADDON_STEPS.map((s) => s.id));
    assert.deepEqual([...new Set(SALES.steps.map((s) => s.sectionLabel))], [SALES_ADDON_SECTION]);
    assert.equal(SALES_ADDON_SECTION, "Sales in SPARK Pro and Business");
    assert.deepEqual(SALES.steps.map((s) => s.route), [
      "/app/services/spark_pipelines", "/app/services/spark_deals", "/app/services/spark_sales_forecast",
      "/app/services/spark_deals", "/app/services/spark_sales_quote_tracking", "/app/services/spark_deals",
    ], "the Sales section's pages: Pipelines, Deals, its Full report, Proposals");
  });
  test("the Tour stops, in the order asked: Pipelines > the forecast on Deals > Full report > Renewals > the report > a card and each button > Proposals > Sales settings", () => {
    const tour = journeyToTour(SPARK_JOURNEY, "salesaddon.pipeline");
    const mine = tour.steps.slice(tour.startAt).filter((s) => s.sectionLabel === SALES_ADDON_SECTION).map((s) => s.title);
    assert.deepEqual(mine, [
      "Sales: the Sales section of the menu",
      "New pipeline",
      "Your columns are its stages",
      "Your deals board: the forecast at the top",
      "Full report",
      "Renewals and upsells",
      "New deal",
      "The full forecast report",
      "The numbers, by close month and by lead source",
      "By rep",
      "Why deals are won and lost",
      "A deal card",
      "Proposal tracking",
      "Quiet deals",
      "Measure: Property Maps",
      "Booking link",
      "Call",
      "Follow up",
      "Summarize this deal and Draft my next email",
      "Make a proposal",
      "Won, and Lost with a reason",
      "Proposals: every proposal and where it stands",
      "The tabs",
      "Where each one stands",
      "Preview",
      "New proposal",
      "Sales settings",
      "When a deal goes quiet",
      "Your sales booking page",
      "Proposal approval",
      "Round robin",
    ]);
    assert.equal(tour.steps[tour.startAt].sectionLabel, SALES_ADDON_SECTION, "Jump to opens the whole tour on the section");
    assert.ok(tourSections(tour.steps).some((s) => s.label === SALES_ADDON_SECTION));
    assert.match(SALES.steps[0].explain.body, /is the Sales section of CRM & Marketing: Deals, Pipelines and Proposals/, "the first stop answers \"I thought there was a whole new area\": now there is one");
    assert.match(SALES.steps[0].explain.body, /Leads, just above it, holds the Lead Inbox, Find leads and Lead sources/);
  });
  test("Help lists it under CRM & Marketing with Tour and Self Guided; Search finds it", () => {
    const spark = buildHelpTree().find((g) => g.label === "CRM & Marketing");
    const sec = spark.sections.find((s) => s.label === SALES_ADDON_SECTION);
    assert.ok(sec, "the section is in Help");
    assert.equal(sec.tourStepId, "salesaddon.pipeline");
    assert.equal(sec.selfStepId, "salesaddon.pipeline");
    assert.deepEqual(sec.pages, ["Make your pipeline", "Your deals board", "The full forecast report", "A deal card and its buttons", "Proposals", "Sales settings"]);
    const found = searchHelpTree("sales add-on", buildHelpTree()).sections.map((x) => x.section.label);
    assert.equal(found[0], SALES_ADDON_SECTION);
  });
  test("Explain this page on Pipelines and Deals is still the page's own step", () => {
    assert.equal(findStepForPath("/app/services/spark_pipelines")?.id, "spark.spark_pipelines");
    assert.equal(findStepForPath("/app/services/spark_deals")?.id, "spark.spark_deals");
  });
  test("plain words: no tenant, no dollar figure, no email, American spelling, no em dash", () => {
    const bad = [];
    for (const s of SALES.steps) {
      const words = [s.label, s.sectionLabel, s.explain.title, s.explain.body, s.explain.whenMissing,
        ...(s.onPage || []).flatMap((o) => [o.title, o.body, o.whenMissing]),
        ...(s.doIt || []).flatMap((d) => [d.title, d.body, d.whenMissing])].filter(Boolean);
      for (const w of words) {
        for (const h of unsafeHits(w)) bad.push(`${s.id}: ${h.why} ("${h.match}")`);
        if (w.includes("—")) bad.push(`${s.id}: an em dash in "${w.slice(0, 40)}"`);
      }
    }
    assert.deepEqual(bad, []);
  });
});

describe("2. every stop points at a hook in the source of its page", () => {
  test("GUARD 2: each selector, and each of its fallbacks, is on its page", () => {
    assert.deepEqual(missingHooks(SALES), []);
  });
  test("the hooks this walkthrough added are on their screens", () => {
    const pipes = read("src/pages/spark/SparkPipelinesPage.tsx");
    for (const h of ["pipeline-new", "pipeline-list", "pipeline-name", "pipeline-create", "pipeline-stages", "stage-add", "stage-name", "stage-win", "stage-won-lost", "stage-save"]) assert.ok(pipes.includes(`data-tour="${h}"`), h);
    const deals = read("src/pages/spark/SparkDealsPage.tsx");
    for (const h of ['data-tour="deal-title"', 'data-tour="deal-value"', 'data-tour="deal-close"', 'data-tour="deal-stage"']) assert.ok(deals.includes(h), h);
    // Wave 5 (28 Nov 2026): Won, Lost and Follow up are the card's ... menu items (and the next-step button when it is one).
    const hooks = read("src/lib/dealCard.ts");
    for (const h of ['won: "data-deal-won"', 'lost: "data-deal-lost"', 'follow_up: "data-deal-follow-up"']) assert.ok(hooks.includes(h), h);
    assert.ok(read("src/components/spark/sales/DealCardActions.tsx").includes("{...{ [DEAL_ACTION_HOOKS[k]]: deal.id }}"));
    // The numbers stop is the forecast card on top now (2 Nov 2026), not the old stat strip.
    assert.match(read("src/components/spark/sales/DealsForecastCard.tsx"), /data-forecast data-tour="deals-numbers"/);
    const report = read("src/pages/spark/SparkForecastReportPage.tsx");
    for (const h of ["data-back-to-deals", 'data-filter="dates"', 'data-filter="source"', "data-forecast-filters"]) assert.ok(report.includes(h), h);
    assert.match(read("src/components/propertyMeasure/MeasurePropertyDialog.tsx"), /onClick=\{onClose\} data-measure-close>Close</);
  });
  test("GUARD 2, mutation: a stop pointing at a hook nobody wrote, or at another page's hook, is caught", () => {
    const s1 = CARD;
    const broken = { ...SALES, steps: [{ ...s1, onPage: [{ ...s1.onPage[2], targetSelector: "[data-measure-nowhere], [data-deal-card], [data-sales-board]" }] }] };
    assert.deepEqual(missingHooks(broken), ["salesaddon.card onPage[0]: [data-measure-nowhere] is not on /app/services/spark_deals"]);
    const wrongPage = { ...SALES, steps: [{ ...SALES.steps[0], onPage: [{ title: "x", body: "x", targetSelector: "[data-measure-deal]" }] }] };
    assert.equal(missingHooks(wrongPage).length, 1, "a Deals hook on the Pipelines page");
    assert.equal(hookOnPage("a[href='/app/services/spark_pipelines']", pageSource("/app/services/spark_pipelines")), true);
    assert.equal(hookOnPage("a[href='/app/services/spark_nothing']", pageSource("/app/services/spark_pipelines")), false);
  });
});

describe("3. it never sends or spends for the person", () => {
  test("GUARD 3: no Self Guided step waits for a click on Send, Start the follow-up, Send it, Find them now or the AI assistant", () => {
    assert.deepEqual(sendClicks(SALES), []);
  });
  test("the last Self Guided step explains Send to customer and stops before it", () => {
    const last = CARD.doIt[CARD.doIt.length - 1];
    // One Creative Studio (11 Nov 2026): Send to customer is Document Studio's final action.
    assert.equal(last.targetSelector, '[data-tour="ds-apply"]');
    assert.equal(last.advance, "next");
    assert.match(last.body, /never presses it/);
  });
  test("the AI assistant stop says it uses AI usage and is never pressed", () => {
    const ai = CARD.onPage.find((o) => o.targetSelector.startsWith("[data-deal-summarize]"));
    assert.match(ai.body, /uses your AI usage/);
    assert.match(ai.body, /never presses them/);
  });
  test("GUARD 3, mutation: a click step on Send to customer or on Summarize this deal is caught", () => {
    const s = CARD;
    const send = { ...SALES, steps: [{ ...s, doIt: [{ targetSelector: '[data-builder-anchor="send"]', advance: "click", title: "x", body: "x" }] }] };
    assert.equal(sendClicks(send).length, 1);
    const ai = { ...SALES, steps: [{ ...s, doIt: [{ targetSelector: "[data-deal-summarize], [data-deal-card]", title: "x", body: "x" }] }] };
    assert.equal(sendClicks(ai).length, 1, "no advance means click");
  });
});

describe("4. a stop that needs a pipeline or a deal says what to do first", () => {
  test("GUARD 4: every stop with a fallback has its whenMissing words", () => {
    assert.deepEqual(silentFallbacks(SALES), []);
  });
  test("the card stops fall back to the card, then the board", () => {
    for (const o of CARD.onPage) {
      const list = splitSelectorList(o.targetSelector);
      assert.deepEqual(list.slice(-2), ["[data-deal-card]", "[data-sales-board]"], o.title);
    }
    assert.match(CARD.explain.whenMissing, /Press New deal/);
  });
  test("GUARD 4, mutation: a fallback stop with no words is caught", () => {
    const s = CARD;
    const broken = { ...SALES, steps: [{ ...s, onPage: [{ ...s.onPage[0], whenMissing: undefined }] }] };
    assert.equal(silentFallbacks(broken).length, 1);
  });
  test("the Deals page opens Sales settings for a stop inside it, and only for those", () => {
    for (const h of SALES_SETTINGS_HOOKS) assert.equal(wantsSalesSettings(`${h}, [data-open-sales-settings]`), true, h);
    assert.equal(wantsSalesSettings("[data-open-sales-settings]"), false, "the button itself is not inside it");
    assert.equal(wantsSalesSettings("[data-deal-card], [data-sales-settings]"), false, "only the first choice counts");
    assert.equal(wantsSalesSettings(null), false);
    const page = read("src/pages/spark/SparkDealsPage.tsx");
    assert.match(page, /window\.addEventListener\(TOUR_TARGET_EVENT, onTarget\)/);
    assert.match(page, /if \(wantsSalesSettings\(currentTourTarget\(\)\)\) setShowSettings\(true\);/);
    assert.match(page, /e\.preventDefault\(\);/);
    for (const o of SETTINGS.onPage) assert.equal(wantsSalesSettings(o.targetSelector), true, o.title);
  });
});

describe("5. each tool names the plan it needs", () => {
  test("GUARD 5: SPARK Pro, SPARK Business or Property Maps on every tool's stop", () => {
    assert.deepEqual(planProblems(SALES), []);
  });
  test("the first stop names the plans and what each adds", () => {
    const b = SALES.steps[0].explain.body;
    for (const w of ["SPARK Pro", "SPARK Business", "Property Maps", "a widget in Document Studio) comes with SPARK Pro", "OLIVER Pro", "CRM & Marketing > Sales > Property Maps", "round robin", "proposal approval", "smart pricing", "Call and Follow up", "Proposals", "your own sales booking page"]) assert.ok(b.includes(w), w);
  });
  test("GUARD 5, mutation: a Measure stop that says the wrong plan is caught", () => {
    const s = CARD;
    const broken = { ...SALES, steps: SALES.steps.map((x) => (x === s ? { ...s, onPage: s.onPage.map((o) => (o.targetSelector.startsWith("[data-measure-deal]") ? { ...o, body: o.body.replace(ANY_PRO, BUSINESS) } : o)) } : x)) };
    assert.deepEqual(planProblems(broken), [`Measure: Property Maps: does not say ${ANY_PRO}`]);
  });
});

// 3 Nov 2026: Measure opens Property Maps, its own page; its Self Guided steps are that page's
// stop (content/sparkPages.ts spark_sales_property_measure, test/property-maps.test.mjs).
describe("6. Self Guided: a pipeline with four columns, a deal, a proposal", () => {
  const self = journeyToInteractive(SPARK_JOURNEY, "salesaddon.pipeline");
  const mine = self.steps.slice(self.startAt).filter((s) => s.sectionLabel === SALES_ADDON_SECTION);
  test("it opens on the section and walks the four parts in order", () => {
    assert.equal(self.steps[self.startAt].sectionLabel, SALES_ADDON_SECTION);
    assert.equal(mine[0].route, "/app/services/spark_pipelines");
    const firstOf = (sel) => mine.findIndex((s) => splitSelectorList(s.targetSelector)[0] === sel);
    const order = ['[data-tour="pipeline-new"]', '[data-tour="stage-add"]', "[data-new-deal]", "[data-create-deal]", '[data-filter="dates"]', "[data-back-to-deals]", "[data-make-proposal]", '[data-tour="ds-apply"]'].map(firstOf);
    assert.ok(order.every((i) => i >= 0), JSON.stringify(order));
    assert.deepEqual([...order].sort((a, b) => a - b), order, "in this order");
    assert.equal(mine.find((s) => s.targetSelector === "[data-new-deal]").route, "/app/services/spark_deals", "the deal part opens Deals");
    assert.equal(mine.find((s) => s.targetSelector === '[data-filter="dates"]').route, "/app/services/spark_sales_forecast", "the report part opens Deals > Full report");
  });
  test("four columns, each typed: what to type is in the step", () => {
    const names = mine.filter((s) => s.targetSelector === '[data-tour="stage-name"]');
    assert.equal(names.length, 4);
    names.forEach((s, i) => {
      assert.equal(s.advance, "input");
      assert.match(s.body, new RegExp(`Type ${PRACTICE_COLUMNS[i]} in Stage name`));
    });
    assert.equal(mine.filter((s) => s.targetSelector === '[data-tour="stage-save"]').length, 4);
  });
  test("the steps that type say what to type; every step says what to press", () => {
    for (const s of mine.filter((x) => x.advance === "input")) assert.match(s.body, /Type /, s.title);
    for (const s of mine) assert.match(s.body, /Click|Press|press|Pick|Type/, s.title);
  });
  test("the walk names what it saves, and says nothing is sent", () => {
    const words = mine.map((s) => s.body).join(" ");
    assert.match(words, /saves the pipeline; nothing is sent/);
    assert.match(words, /Nothing is sent to the person/);
    assert.ok(!mine.some((s) => /^\[data-measure-(deal|address)\]/.test(s.targetSelector)), "Measure is walked on the Property Maps page");
  });
});

describe("7. the How To: Sell with Sales in SPARK Pro and Business", () => {
  const t = topicById("sales-addon");
  test("registered, in the section, and Read it opens the section's How To", () => {
    assert.ok(t);
    assert.equal(t.title, "Sell with Sales in SPARK Pro and Business");
    assert.equal(t.updated, "2026-11-29");  // Wave 5: the deal card's next step and ... menu (29 Nov 2026); before it, one Creative Studio (11 Nov 2026)
    assert.equal(t.group, "spark");
    assert.deepEqual(t.path, ["CRM & Marketing", "Sales", "Deals"]);
    assert.deepEqual(t.tour, SALES_ADDON_STEPS.map((s) => s.id));
    assert.deepEqual(t.selfGuided, SALES_ADDON_STEPS.filter((s) => (s.doIt || []).length).map((s) => s.id));
    const tree = buildHelpTree();
    const spark = tree.find((g) => g.key === "spark");
    const sec = spark.sections.find((s) => s.label === SALES_ADDON_SECTION);
    assert.ok(sec.howTos.some((x) => x.id === "sales-addon"), "listed under the section");
    assert.ok(!spark.sections.find((s) => s.label === "Sales").howTos.some((x) => x.id === "sales-addon"), "not under Sales");
    assert.ok(spark.sections.find((s) => s.label === "Sales").howTos.some((x) => x.id === "pipeline-deals"), "the pipeline How To stays under Sales");
    assert.equal(docRouteForTopic(tree, "sales-addon"), docRoute("spark", SALES_ADDON_SECTION));
    assert.equal(docRoute("spark", SALES_ADDON_SECTION), "/app/help/docs/spark/sales-in-spark-pro-and-business");
    assert.ok(topicTour(t).sections);
    assert.ok(topicSelfGuided(t).steps.length > 20);
  });
  test("the section's generated How To page has every stop and every Self Guided step", () => {
    const tree = buildHelpTree();
    const spark = tree.find((g) => g.key === "spark");
    const doc = sectionDoc(spark, spark.sections.find((s) => s.label === SALES_ADDON_SECTION));
    assert.deepEqual(doc.pages.map((p) => p.heading), ["Make your pipeline", "Your deals board", "The full forecast report", "A deal card and its buttons", "Proposals", "Sales settings"]);
    assert.deepEqual(doc.pages.map((p) => p.path?.join(" > ")), ["CRM & Marketing > Sales > Pipelines", "CRM & Marketing > Sales > Deals", "CRM & Marketing > Sales > Deals", "CRM & Marketing > Sales > Deals", "CRM & Marketing > Sales > Proposals", "CRM & Marketing > Sales > Deals"]);
    assert.equal(doc.pages.reduce((n, p) => n + p.doIt.length, 0), SALES_ADDON_STEPS.reduce((n, s) => n + (s.doIt || []).length, 0));
  });
  test("plan by plan, with the path to each part (group > section > page > control), and it says where the Sales section is", () => {
    const heads = t.sections.map((s) => s.heading);
    assert.ok(heads.some((h) => h.startsWith("SPARK Pro")) && heads.some((h) => h.startsWith("SPARK Business")) && heads.some((h) => h.startsWith("Property Maps")), heads.join(" | "));
    const all = t.sections.flatMap((s) => [...(s.text || []), ...(s.steps || [])]).join(" ");
    assert.match(all, /is the Sales section of CRM & Marketing: Deals, Pipelines and Proposals/);
    for (const p of ["CRM & Marketing → Sales → Deals → Full report", "CRM & Marketing → Sales → Proposals", "CRM & Marketing → Sales → Deals → Sales settings → Your sales booking page", "CRM & Marketing → Sales → Deals → a deal card → its dots menu → Reach out → Follow up", "CRM & Marketing → Sales → Deals → Full report → By rep", "CRM & Marketing → Sales → Deals → Full report → Why deals are won and lost", "CRM & Marketing → Sales → Pipelines → New pipeline", "CRM & Marketing → Sales → Property Maps", "CRM & Marketing → Sales → Deals → Sales settings → Authority settings → Round robin", "CRM & Marketing → Sales → Deals → Sales settings → Authority settings → Proposal approval", "CRM & Marketing → Sales → Deals → a deal card → its dots menu → Reach out → Call", "CRM & Marketing → Sales → Deals → a deal card → Make a proposal"]) assert.ok(all.includes(p), p);
    assert.match(all, /county's facts/);
  });
  test("the two How Tos point at each other", () => {
    const words = (x) => x.sections.flatMap((s) => [...(s.text || []), ...(s.steps || [])]).join(" ");
    assert.match(words(t), /Track sales with your pipeline and deals/);
    assert.match(words(topicById("pipeline-deals")), /Sell with Sales in SPARK Pro and Business/);
  });
});
