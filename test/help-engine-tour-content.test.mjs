// test/help-engine-tour-content.test.mjs - the Tour content decided 28 Nov 2026 (DESIGN_DECISIONS_FROM_EXISTING_
// STRUCTURES_2026-11-28, Wave 4), and the small engine pieces it needed:
//
//   more        a Tour stop is two or three sentences; the rest is for the How To only        (PBP-5, 17, 40)
//   route       an on-page stop may open a tab of its page                                    (PBP-41, 51)
//   howToOnly   words to read, not a Tour stop                                                (PBP-51, 52)
//   foldInTour  no stop of its own in the group's Tour; a stop before it speaks for it        (PBP-41)
//
//   PBP-4   the four Team drawer stops are Self Guided steps; one Tour stop says the drawer holds them
//   PBP-5   Create a proposal and Workers are short            PBP-17  Insights stops 1, 7, 11, 14, 16
//   PBP-40  the listed long stops                              PBP-41  a group's Tour stays in its group
//   PBP-48  sentences the code settles; the two lines with no source are gone
//   PBP-51, PBP-52  stops with a state say when they show; + New and Phone menu open their tab
//   PBP-56  (b) "narrow the list", (c) no Integrations sentence, (d) "Open any award"
//
// MUTATION-TESTED 28 Nov 2026 (each change -> this file -> restored): docPage back to step.explain.body -> test 1
// red; the on-page route override dropped -> tests 2, 3, 4 red; stepsToTourSteps not filtering howToOnly -> test 3
// red; journeyToTour not using tourSteps() -> test 4 red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ALL_JOURNEYS, journeyToTour, journeyToInteractive, stepsToTourSteps } from "../src/journeys/index.ts";
import { docPage, fullWords } from "../src/help/helpDocs.ts";
import { buildHelpTree } from "../src/help/helpTree.ts";

const J = (p) => ALL_JOURNEYS.find((j) => j.product === p);
const step = (id) => { for (const j of ALL_JOURNEYS) { const s = j.steps.find((x) => x.id === id); if (s) return s; } throw new Error(id); };
const onPageStop = (title) => ALL_JOURNEYS.flatMap((j) => j.steps).flatMap((s) => s.onPage || []).find((o) => o.title === title);
const sentences = (t) => t.split(/(?<=[.?!])\s+(?=[A-Z+])/).length;

// The stops the decisions name.
const SHORT = [
  ["Create a proposal", () => step("oliver.oliver_quotes").onPage.find((o) => o.title === "Create a proposal")],
  ["Workers", () => step("oliver.oliver_workers").explain],
  ["OLIVER Insights 1", () => step("oliver.oliver_ia_insights_health").explain],
  ["OLIVER Insights 7", () => step("oliver.oliver_ia_insights_trends").explain],
  ["OLIVER Insights 11", () => step("oliver.oliver_ia_insights_intelligence").explain],
  ["OLIVER Insights 14", () => step("oliver.oliver_ia_insights_office_plan").explain],
  // 7 Dec 2026: the strategy rows open the plan screen; what was The Report is its Where you stand stop.
  ["OLIVER Insights 16", () => step("oliver.oliver_ia_insights_office_plan").onPage.find((o) => o.title === "Where you stand")],
  ["Digital Presence 12", () => step("arion.arion_website_posts").explain],
  ["Digital Presence 66", () => step("arion.my_brand_templates").explain],
  ["CRM & Marketing 160", () => step("spark.spark_ia_insights_health").explain],
  ["CRM & Marketing 174", () => step("spark.spark_ia_insights_growth_plan").explain],
  ["Automations 16", () => step("argus.argus_health").explain],
  ["Ledger & Reporting 59", () => step("stella.stella_ia_insights_trends").explain],
  ["Ledger & Reporting 69", () => step("stella.stella_ia_insights_books_plan").onPage.find((o) => o.title === "Where you stand")],
  ["Settings > IDA 11", () => step("settings.ida_connect").explain],
  ["Your account 19", () => onPageStop("Add-ons")],
  ["Your account 34", () => step("settings.plans_after_payment").explain],
];

test("1. PBP-5, 17, 40: each listed stop is two or three sentences on the card, and the How To still says the rest", () => {
  for (const [name, get] of SHORT) {
    const stop = get();
    assert.ok(stop, name);
    assert.ok(stop.body.length <= 420, `${name}: ${stop.body.length} characters on the card`);
    assert.ok(sentences(stop.body) <= 3, `${name}: ${sentences(stop.body)} sentences`);
    assert.ok(stop.more && stop.more.length > 60, `${name}: the rest is kept for the How To`);
    assert.equal(fullWords(stop), `${stop.body} ${stop.more}`);
  }
  // The Tour never shows `more`; the How To shows body and more.
  const posts = step("arion.arion_website_posts");
  assert.equal(stepsToTourSteps([posts])[0].body, posts.explain.body);
  assert.equal(stepsToTourSteps([posts])[0].more, undefined);
  assert.ok(docPage(posts).about.includes("Every plan has 1 blog page."), "the How To keeps what left the card");
  const quotes = docPage(step("oliver.oliver_quotes"));
  assert.ok(quotes.steps.some((x) => x.startsWith("Create a proposal:") && x.includes("Document Studio is for making or changing a template")));
});

test("2. PBP-41: the Move from QuickBooks stops open that tab (they described it while Journal Entries showed)", () => {
  const stops = stepsToTourSteps([step("stella.stella_ledger_accounting")]);
  assert.equal(stops[0].route, "/app/services/stella_ledger_accounting", "the page's own stop opens the page");
  const move = stops.filter((s) => /move-qbo|stella-accounting-tabs-move/.test(s.targetSelector || ""));
  assert.equal(move.length, 8);
  for (const s of move) assert.equal(s.route, "/app/services/stella_ledger_accounting?tab=move", s.title);
  // PBP-48: which tab the page opens on, from AccountingPage.tsx.
  assert.match(stops[0].body, /The page opens on Journal Entries\. On STELLA Free, .* so there the page opens on Opening Balances\./);
});

test("3. PBP-51, PBP-52: stops with a state, and the stops with nothing to light", () => {
  const social = J("arion").steps.find((s) => (s.onPage || []).some((o) => o.title === "Social channels"));
  const titles = stepsToTourSteps([social]).map((s) => s.title);
  for (const t of ["The post's picture", "Connecting a channel", "Your plan's networks and posts", "Which page it posts to"]) {
    assert.equal(titles.includes(t), false, `${t}: not a Tour stop (it lit nothing)`);
    assert.ok(docPage(social).steps.some((x) => x.startsWith(`${t}:`)), `${t}: still in the How To`);
  }
  const channels = social.onPage.find((o) => o.title === "Social channels");
  assert.match(channels.body, /connect a network, choose which page it posts to, and see how many networks your plan connects/, "the Social channels stop carries them");
  assert.equal(channels.targetSelector, '[data-tour="social-channels-link"]');
  // + New opens Headers & footers; Phone menu opens it too and lights the header's Edit.
  const plus = stepsToTourSteps([step("arion.arion_website_design")]).find((s) => s.title === "+ New");
  assert.equal(plus.route, "/app/services/arion_website_design?tab=header-footer");
  const phone = stepsToTourSteps([step("arion.megamenu_phone_menu")])[0];
  assert.equal(phone.route, "/app/services/arion_website_design?tab=header-footer");
  assert.equal(phone.targetSelector, '[data-tour="parts-edit"]');
  assert.ok(phone.whenMissing);
  assert.notEqual(phone.placement, "center");
  // Words-only stays for On a phone and the four Your free website stops (PBP-52).
  assert.equal(step("arion.megamenu_phone").explain.targetSelector, undefined);
  assert.equal(step("arion.megamenu_phone").explain.placement, "center");
  assert.equal(J("arion").steps.filter((s) => s.sectionLabel === "Your free website").length, 4);
  // A state: its own sentence.
  const agency = onPageStop("If an agency looks after you");
  assert.equal(agency.targetSelector, '[data-tour="gbp-agency-card"]');
  assert.match(agency.whenMissing, /^This card shows once an agency manages your business/);
  const report = step("arion.sitemove_report").explain;
  assert.equal(report.targetSelector, '[data-tour="migration-summary"]');
  assert.equal(report.whenMissing, "The report shows here once an import has finished.");
});

test("4. PBP-41: a group's Tour stays in its group; the ten role stops are one", () => {
  const OUT = /^\/app\/services\/(argus_chat|my_brand_voice)/;
  const arion = journeyToTour(J("arion")).steps;
  assert.deepEqual(arion.filter((s) => OUT.test(s.route || "")).map((s) => s.title), [], "no Digital Presence stop opens Ask IDA or Settings > Brand kit");
  for (const id of ["arion.social_plan_chat", "arion.social_approve_anywhere", "arion.handoff_needs_you", "arion.handoff_brand_kit"]) {
    const s = step(id);
    assert.equal(s.foldInTour, true, id);
    assert.equal(journeyToTour(J("arion"), id, "page").steps[0].title, s.explain.title, `${id}: its own page's Tour still shows it`);
    assert.ok(docPage(s).about.length > 0, `${id}: its How To is kept`);
  }
  assert.ok(journeyToInteractive(J("arion")).steps.some((s) => s.targetSelector === '[data-tour="brand-kit-edit-voice"]'), "Self Guided keeps its steps");
  // Brand kit's stop is in Brand kit's own group now (Settings > ARION > Brand kit).
  const kit = journeyToTour(J("settings")).steps.find((s) => s.targetSelector === '[data-tour="brand-kit-edit-voice"]');
  assert.ok(kit, "the brand check stop is a stop of the Settings Tour");
  assert.equal(kit.route, "/app/services/my_brand_voice?tab=voice");
  // The ten role stops (ARION Blog .. OLIVER Virtual Assistant) showed one paragraph each time.
  const settings = journeyToTour(J("settings")).steps;
  const roles = ["ARION - Blog", "ARION - Reviews", "ARION - SEO", "ARION - Social Marketing", "ARION - SE Marketing", "SPARK - Bulk Marketing", "SPARK - Promotions", "OLIVER - Customer Outreach", "OLIVER - Scheduling", "OLIVER - Virtual Assistant"];
  for (const r of roles) assert.equal(settings.some((s) => s.title === r), false, `${r}: no stop of its own`);
  const one = settings.filter((s) => s.title === "Every other role works the same way");
  assert.equal(one.length, 1, "one stop speaks for them");
  assert.equal(one[0].route, "/app/services/argus_settings?view=ida&tab=agents");
  assert.equal(one[0].targetSelector, '[data-ida-agent="arion"], [data-tour="ida-agents"]', "one agent's card (the whole area is taller than the screen)");
  assert.ok(settings.some((s) => s.title === "ARION - Social") && settings.some((s) => s.title === "ARGUS - Research"), "the roles with words of their own keep their stop");
  const roleSteps = J("settings").steps.filter((x) => roles.includes(x.label));
  assert.equal(roleSteps.length, 10);
  for (const s of roleSteps) {
    assert.equal(journeyToTour(J("settings"), s.id, "page").steps[0].title, s.explain.title, `${s.label}: Explain this page on the role's own page`);
    const from = journeyToTour(J("settings"), s.id);
    assert.equal(from.steps[from.startAt].title, s.explain.title, `${s.label}: a Tour started on it starts with it`);
  }
  // Help's count is the Tour's count with the folds (PBP-13).
  for (const g of buildHelpTree()) assert.equal(g.tourStops, journeyToTour(g.journey).steps.length, g.label);
});

test("5. PBP-4: the Team drawer stops are Self Guided steps; one Tour stop says the window holds them", () => {
  const workers = step("oliver.oliver_workers");
  const tourTitles = workers.onPage.map((o) => o.title);
  for (const t of ["How each person is paid", "Waiting for approval, and who added them", "Home address", "Qualifications"]) {
    assert.equal(tourTitles.includes(t), false, `${t}: not a Tour stop`);
    assert.ok(workers.doIt.some((d) => d.title === t), `${t}: a Self Guided step`);
  }
  const holds = workers.onPage.find((o) => o.title === "Inside a person's window");
  assert.match(holds.body, /how they are paid, who added them and whether they wait for your approval, their home address and their qualifications/);
  assert.equal(holds.targetSelector, '[data-tour="oliver-workers-list"]');
  assert.deepEqual(workers.doIt.map((d) => d.targetSelector), ['[data-tour="oliver-workers-list"]', '[data-tour="oliver-workers-list"]', '[data-tour="oliver-worker-pay-type"]', '[data-tour="oliver-worker-summary"]', '[data-tour="oliver-worker-home"]', '[data-tour="oliver-worker-qualifications"]', '[data-tour="oliver-worker-cancel"]']);
  // 11 Dec 2026: the first step reads the Plan seat column (Full user / Crew app only); the second opens the drawer.
  assert.equal(workers.doIt[0].title, "Find the Plan seat column");
  assert.match(workers.doIt[0].body, /Full user or Crew app only · \$4\.99/);
  assert.equal(workers.doIt[1].advance, "click", "it opens the drawer");
  for (const d of [workers.doIt[0], ...workers.doIt.slice(2)]) assert.equal(d.advance, "next", "and never saves");
  const seat = workers.onPage.find((o) => o.title === "Full user or Crew app only");
  assert.match(seat.body, /Plan seat column says what each active person is/);
  // Nothing the stops said was dropped.
  const said = workers.doIt.map((d) => d.body).join(" ");
  for (const w of ["Hourly (hours on your jobs x the rate)", "Per job", "Salary", "amber Waiting pill", "Added by the consultant's name", "distance not on file", "armed or unarmed", "counts as missing"]) assert.ok(said.includes(w), w);
});

test("6. PBP-48 and PBP-56: the sentences", () => {
  const all = ALL_JOURNEYS.flatMap((j) => j.steps.flatMap((s) => [s.explain, ...(s.onPage || []), ...(s.doIt || [])].map((x) => `${x.body} ${x.more ?? ""}`))).join("\n");
  assert.doesNotMatch(all, /About 89% of customers/, "no source");
  assert.doesNotMatch(all, /close faster and churn less than any paid channel/, "no source");
  assert.doesNotMatch(all, /The boxes beside it filter by status and type/);
  assert.match(all, /The boxes beside it narrow the list\./);
  assert.doesNotMatch(all, /Integrations sits under the line at the bottom/);
  assert.doesNotMatch(all, /Open an award that is Pending Approval and its Overview says/);
  assert.match(all, /Open any award\. One that is Pending Approval says Waiting for the board on its Overview/);
  const mileage = step("stella.stella_ledger_mileage_materials").explain;
  assert.doesNotMatch(`${mileage.title} ${mileage.body}`, /later phase|coming/i, "Mileage & Materials works");
  assert.match(mileage.body, /Two tabs, Mileage and Materials\./);
  const ida = step("settings.ida_settings");
  assert.doesNotMatch(`${ida.explain.body} ${ida.onPage.map((o) => `${o.title} ${o.body} ${o.whenMissing ?? ""}`).join(" ")}`, /five rows/i);
  assert.match(ida.explain.body, /plus Connect your AI where it is switched on/);
  assert.match(onPageStop("The ARGUS card").body, /^The card says your ARGUS plan\. A Pro or Business plan on any product already includes ARGUS at the same level, so the card then shows that level at \$0/);
  // The free address is his call (class C): both stops are as they were.
  assert.match(all, /idasites\.com/);
});
