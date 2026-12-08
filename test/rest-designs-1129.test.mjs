// test/rest-designs-1129.test.mjs - Wave 7 ("the rest") of the design decisions of 28 Nov 2026
// (DESIGN_DECISIONS_FROM_EXISTING_STRUCTURES_2026-11-28, section 3, items 22 to 25): PBP-57 HESTIA list
// headers, PBP-45 the FORGE plan page's staff seats, PBP-38 + PBP6-5 the Consulting walkthroughs (one per
// audience) and the could-not-be-shown card, PBP-31 a failed step in plain words, PBP-33 the Boosts How To,
// PBP-34 Search lists only what the menu has. RR-c2.3 (customer app) is tested in that repo
// (test/visit-length.test.mjs); PBP-26 (Insights) in test/rest-designs-1129-insights.test.mjs; T-6 waits on
// Brandon (the consultant on "Ask IA about this" is IA the agency, not the software brand).
//
// Brandon, 28 Nov 2026: "if it's just a simple piece then we just do it simply".
//
// GATE D (WORK_PROCESS section 9): each changed screen's feature list was written from its code BEFORE the
// change (review/1117 at d5914efd) and is checked here against the screen after it. A row is "kept",
// "moved" (same feature, new place) or "changed by decision" (the decision row named). Nothing is dropped.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { listMoreItems, EXPORT_LABEL, EXPORT_BUSY_LABEL, EXPORT_EMPTY_TITLE, HEADER_MORE_CLASS } from "../src/pages/forge/forgeListMore.ts";
import { staffSeatsForSale, STAFF_NOT_FOR_SALE_WORDS } from "../src/pages/forge/forgePlansCatalog.ts";
import { historyWords } from "../src/lib/idaSettings.ts";
import { ALL_JOURNEYS, CONSULTING_JOURNEY, SETTINGS_JOURNEY, FORGE_JOURNEY } from "../src/journeys/index.ts";
import { journeysForBusiness, hasNeeds, NO_BUSINESS } from "../src/journeys/businessRules.ts";
import { buildHelpTree, searchHelpTree } from "../src/help/helpTree.ts";
import { CONSULTING_CLIENT_V2_STEPS, CONSULTING_CLIENT_V1_STEPS } from "../src/journeys/content/consultingClientPages.ts";
import { CONSULTING_PAGES } from "../src/journeys/content/consultingPages.ts";
import { HELP_TOPICS } from "../src/help/topics.ts";
import { BOOST_DAYS } from "../src/lib/usagePlan.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const has = (rel, s) => read(rel).includes(s);
/** The code without its comments (a comment may name what was taken off). */
const code = (rel) => read(rel).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, "").replace(/^\s*\/\/.*$/gm, "");

const LIST = "src/pages/forge/ForgeEntityPage.tsx";
const PLANS = "src/pages/forge/ForgePlansPage.tsx";
const TOUR = "src/components/GuidedTour.tsx";
const IDA = "src/pages/ida/IdaSettingsPage.tsx";
const howTo = (id) => HELP_TOPICS.find((t) => t.id === id);
const allText = (t) => JSON.stringify(t);

// ── PBP-57: HESTIA list headers fit one line ─────────────────────────────────────────────────────────
describe("PBP-57 HESTIA list headers: + New right-most, the three grey buttons in More", () => {
  const noop = () => {};
  test("More holds Export CSV, Import, Bulk add in the order they had; Import and Bulk add only for who may import", () => {
    const all = listMoreItems({ canExport: true, exporting: false, canImport: true, onExport: noop, onImport: noop, onBulkAdd: noop });
    assert.deepEqual(all.map((i) => i.label), ["Export CSV", "Import", "Bulk add"]);
    assert.deepEqual(all.map((i) => i.tour), ["forge-list-export", "forge-list-import", "forge-list-bulk-add"]);
    const view = listMoreItems({ canExport: true, exporting: false, canImport: false, onExport: noop, onImport: noop, onBulkAdd: noop });
    assert.deepEqual(view.map((i) => i.label), ["Export CSV"]);
  });
  test("Export CSV is grey while the list is empty (with why) and says Preparing while the file is made", () => {
    const empty = listMoreItems({ canExport: false, exporting: false, canImport: true, onExport: noop, onImport: noop, onBulkAdd: noop })[0];
    assert.equal(empty.disabled, true);
    assert.equal(empty.title, EXPORT_EMPTY_TITLE);
    const busy = listMoreItems({ canExport: true, exporting: true, canImport: true, onExport: noop, onImport: noop, onBulkAdd: noop })[0];
    assert.equal(busy.label, EXPORT_BUSY_LABEL);
    assert.equal(busy.disabled, true);
    assert.equal(EXPORT_LABEL, "Export CSV");
  });
  test("the header draws HeaderMoreMenu then the primary; no grey button is left in the header row", () => {
    const c = code(LIST);
    assert.match(c, /<HeaderMoreMenu tour="forge-list-more" className=\{HEADER_MORE_CLASS\} items=\{listMoreItems\(\{/);
    const actions = c.slice(c.indexOf("actions={("), c.indexOf("<Card>", c.indexOf("actions={(")));
    assert.ok(actions.indexOf("<HeaderMoreMenu") < actions.indexOf('dataTour="forge-list-new"'), "More first, + New right-most");
    assert.doesNotMatch(actions, /<ForgeExportButton|<Upload|<Rows3/, "no Export / Import / Bulk add button beside More");
    assert.match(HEADER_MORE_CLASS, /border-slate-200 bg-white text-slate-700/, "More looks like the header's other grey buttons");
  });
  // Gate D: the list header's features before (d5914efd) and where each is now.
  const HEADER_PARITY = [
    ["Export CSV (the list with its search, sort, filters, archived and review choices)", "moved into More", () => /onExport: runExport/.test(code(LIST)) && /await exportCsv\(\)/.test(code(LIST)) && has(LIST, "exportEntity(p, entity, withReview(withMine({")],
    ["Export disabled until the list arrives and has rows", "kept (More's row is grey)", () => has(LIST, "canExport: !!result && result.total > 0")],
    ["Export 'Preparing…' while the file is made; one at a time", "kept", () => has(LIST, "exporting,") && has(LIST, "if (exporting) return;")],
    ["Export failure said on the page ('the <list> export')", "kept", () => has(LIST, "setError(describeError(err, `the ${cfg.title.toLowerCase()} export`));")],
    ["Import (opens Import <list>) for who may import", "moved into More", () => has(LIST, "onImport: () => setImporting(true)") && has(LIST, "canImport,") && has(LIST, "<ForgeImportModal")],
    ["Bulk add (opens Bulk add <list>) for who may import", "moved into More", () => has(LIST, "onBulkAdd: () => setBulkAdding(true)") && has(LIST, "<ForgeBulkAddModal")],
    ["+ New <record> (primary, Tour hook forge-list-new) for who may write", "kept, right-most", () => /\{canWrite && \(\s*<Button variant="primary" onClick=\{\(\) => setCreating\(true\)\} dataTour="forge-list-new">/.test(read(LIST))],
    ["Title and subtitle from the list's config", "kept", () => has(LIST, "title={cfg.title}") && has(LIST, "subtitle={cfg.subtitle}")],
  ];
  for (const [what, now, check] of HEADER_PARITY) test(`Gate D, HESTIA list header: ${what} -> ${now}`, () => assert.ok(check(), what));
  test("click fix (29 Nov, 390 wide): More near the left edge opens its menu on its left edge, never off the screen", () => {
    const m = read("src/components/HeaderMoreMenu.tsx");
    assert.match(m, /setAlignLeft\(!!r && r\.right - MENU_MIN_WIDTH < 8\);/);
    assert.match(m, /\.\.\.\(alignLeft \? \{ left: 0 \} : \{ right: 0 \}\)/);
  });
  test("click fix (29 Nov): the Import window points at More for the template file", () => {
    assert.ok(has("src/pages/forge/ForgeImportModal.tsx", "Close this and press More, then Export CSV"));
  });
  test("Gate B: the list Tour's New stop says More holds the three (no new stop: the Tour stays as long) and the How To says where they went", () => {
    const funders = FORGE_JOURNEY.steps.find((s) => s.id === "forge.forge_hestia_funders");
    const stop = funders.onPage.find((o) => o.title === "New Funder");
    assert.match(stop.body, /More, beside it, holds Export CSV, Import and Bulk add/);
    assert.equal(stop.keepClear, '[data-tour="forge-list-more"]', "the card does not sit on More");
    assert.ok(!funders.onPage.some((o) => o.title === "More"));
    const basics = howTo("hestia-basics");
    const sec = basics.sections.find((s) => /More/.test(s.heading));
    assert.ok(sec && sec.steps.some((x) => /Press More: Export CSV/.test(x)), "the How To names More");
    assert.equal(basics.updated, "2026-11-29");
  });
});

// ── PBP-45: FORGE Plan & Pricing, Extra staff users ──────────────────────────────────────────────────
describe("PBP-45 Extra staff users: no counter and no Add while seats cannot be bought in the app", () => {
  test("for sale only when the offer is there and says on sale", () => {
    assert.equal(staffSeatsForSale(null), false);
    assert.equal(staffSeatsForSale(undefined), false);
    assert.equal(staffSeatsForSale({ on_sale: false }), false);
    assert.equal(staffSeatsForSale({}), false);
    assert.equal(staffSeatsForSale({ on_sale: true }), true);
    assert.equal(STAFF_NOT_FOR_SALE_WORDS, "Not for sale in the app yet. Contact us and we'll add them for you.");
  });
  test("the counter and Add sit inside {staffForSale && (...)}; the line shows once the offers were read and seats are not for sale", () => {
    const c = code(PLANS);
    assert.match(c, /\{staffForSale && \(\s*<div className="flex items-center gap-2" data-forge-plans-extra-buy>/);
    const buy = c.slice(c.indexOf("data-forge-plans-extra-buy"), c.indexOf("data-forge-plans-your-plan"));
    for (const k of ['aria-label="One fewer"', 'aria-label="One more"', "data-forge-plans-extra-qty", "data-forge-plans-extra-add"]) assert.ok(buy.includes(k), `${k} only while for sale`);
    assert.match(c, /\{offersRead && !staffForSale && <div className="mt-1 text-\[11px\] text-slate-500" data-forge-plans-extra-soon>\{STAFF_NOT_FOR_SALE_WORDS\}<\/div>\}/);
    assert.match(c, /\.finally\(\(\) => \{ if \(!cancelled\) setOffersRead\(true\); \}\);/, "no 'not for sale' flash while the offers load");
  });
  const STAFF_PARITY = [
    ["Extra staff users title, price a month each, volunteers always free", "kept", () => has(PLANS, "Extra staff users</div>") && has(PLANS, "a month each, on any HESTIA plan. Volunteers are always free.")],
    ["Not for sale in the app yet line", "kept (also when the offer is missing)", () => has(PLANS, "{STAFF_NOT_FOR_SALE_WORDS}")],
    ["- / + counter, 0 to 100", "shown only while for sale (PBP-45)", () => has(PLANS, "Math.max(0, v - 1)") && has(PLANS, "Math.min(100, v + 1)")],
    ["Add disabled without billing rights, at 0, or not on sale", "kept", () => has(PLANS, "disabled={!canBill || extra === 0 || !staffForSale}")],
    ["Add N for $X a month", "kept", () => has(PLANS, "`Add ${extra} for ${money(extra * (staffOffer?.price_cents ? staffOffer.price_cents / 100 : EXTRA_STAFF_MONTHLY))} a month`")],
    ["Add opens the add-on window (price before anything is charged)", "kept", () => has(PLANS, "setAddonOpen({ kind: 'buy', offer: staffOffer })")],
    ["Tour hook forge-plans-extra-staff", "kept", () => has(PLANS, 'data-tour="forge-plans-extra-staff"')],
  ];
  for (const [what, now, check] of STAFF_PARITY) test(`Gate D, Extra staff users: ${what} -> ${now}`, () => assert.ok(check(), what));
  test("Gate B: the Tour stop and the How To say there is no counter while not for sale", () => {
    const plans = FORGE_JOURNEY.steps.flatMap((s) => s.onPage || []).find((o) => o.title === "Extra staff users");
    assert.match(plans.body, /While it says Not for sale in the app yet there is no counter/);
    const t = howTo("hestia-change-plan");
    assert.ok(allText(t).includes("While it says Not for sale in the app yet, there is no counter and no Add"));
    assert.equal(t.updated, "2026-11-29");
  });
});

// ── PBP-38 + PBP6-5: the Consulting walkthroughs ─────────────────────────────────────────────────────
describe("PBP-38 + PBP6-5 Consulting: one short walkthrough for clients, one for IA and agency people", () => {
  const client = journeysForBusiness(ALL_JOURNEYS, { features: null, consultingAudience: "client" });
  const agency = journeysForBusiness(ALL_JOURNEYS, { features: null, consultingAudience: "agency" });
  const consulting = (js) => js.find((j) => j.product === "consulting").steps.map((s) => s.id);
  test("a client's Consulting walkthrough is Home, Requests, Approve, Projects, Files, Forms, Access; it never opens the agency's Overview", () => {
    assert.deepEqual(consulting(client), CONSULTING_CLIENT_V2_STEPS.map((s) => s.id));
    assert.deepEqual(consulting(client).map((id) => id.replace("settings.consulting_client_", "")), ["home", "requests", "approve", "projects", "files", "forms", "access"]);
    assert.ok(!consulting(client).includes("consulting.consulting_overview"), "the old first stop (it sends a client on to Home) is not theirs");
  });
  test("IA and agency people get the agency menu's stops, then Your agency; none of the client's", () => {
    assert.deepEqual(consulting(agency), [
      "consulting.consulting_overview", "consulting.consulting_tickets", "consulting.consulting_projects", "consulting.consulting_deliverables",
      "consulting.consulting_documents", "consulting.consulting_workspace",
      "consulting.agency_start", "consulting.agency_clients", "consulting.agency_team", "consulting.agency_brand", "consulting.agency_powered_by",
    ]);
  });
  test("short: each agency stop is two or three sentences and written for the agency, not to a client", () => {
    for (const [k, c] of Object.entries(CONSULTING_PAGES)) {
      const n = c.body.split(/(?<=[.!?])\s+/).filter(Boolean).length;
      assert.ok(n >= 1 && n <= 3, `${k}: ${n} sentences`);
      assert.doesNotMatch(c.body, /we're doing for you|Service Requests|in flight together/i, k);
      assert.deepEqual(c.needs, { audience: "agency" });
    }
  });
  test("the audience rule: not known keeps both (the first draw, the tests); the menu's own rule decides in the app", () => {
    assert.equal(hasNeeds({ audience: "client" }, NO_BUSINESS), true);
    assert.equal(hasNeeds({ audience: "client" }, { features: null, consultingAudience: "agency" }), false);
    const hook = read("src/help/useHelpBusiness.ts");
    assert.match(hook, /isFounder \|\| agencyWorkspace \? "agency" : "client"/);
    assert.match(hook, /isActingAsClient\(/, "the founder viewing a client's business is a client there, as the menu is");
  });
  // Gate D: what Help > Consulting and the Settings walkthrough held before (d5914efd) and where each is now.
  const CONSULTING_PARITY = [
    ["Overview, Work, Projects, Deliverables, Document Library, Clients stops", "kept, agency audience", () => ["consulting_overview", "consulting_tickets", "consulting_projects", "consulting_deliverables", "consulting_documents", "consulting_workspace"].every((k) => CONSULTING_PAGES[k])],
    ["Projects' 'Phases tell you what happens next' stop", "moved into the Projects stop's two sentences", () => /steps and where it has got to/.test(CONSULTING_PAGES.consulting_projects.body)],
    ["Your agency stops (Create your agency, clients, team, brand, Powered by IDA)", "kept, agency audience", () => CONSULTING_JOURNEY.steps.filter((s) => s.sectionLabel === "Your agency").every((s) => s.needs?.audience === "agency") && CONSULTING_JOURNEY.steps.filter((s) => s.sectionLabel === "Your agency").length === 5],
    ["The client's seven stops (Settings > Your consulting)", "moved to Help > Consulting, same ids", () => CONSULTING_CLIENT_V2_STEPS.every((s) => CONSULTING_JOURNEY.steps.some((c) => c.id === s.id)) && !SETTINGS_JOURNEY.steps.some((s) => s.id.startsWith("settings.consulting_client_"))],
    ["Their Self Guided steps (Submit request, Yes approve, Send change request, Turn off stay the person's own)", "kept", () => CONSULTING_CLIENT_V2_STEPS.filter((s) => s.doIt?.length).length === 7 && /Submit request is your step/.test(JSON.stringify(CONSULTING_CLIENT_V2_STEPS))],
    ["The old three client stops while the redesign is switched off", "kept (client audience)", () => CONSULTING_CLIENT_V1_STEPS.length === 3 && CONSULTING_CLIENT_V1_STEPS.every((s) => s.needs?.audience === "client")],
    ["The client How Tos (Your consulting)", "kept, filed under Help > Consulting", () => buildHelpTree(client).find((g) => g.key === "consulting").sections.find((s) => s.label === "Your consulting").howTos.map((t) => t.id).includes("consulting-home")],
  ];
  for (const [what, now, check] of CONSULTING_PARITY) test(`Gate D, Consulting walkthrough: ${what} -> ${now}`, () => assert.ok(check(), what));
  test("Help lists each person only their own How Tos: no agency How To for a client, no client How To for an agency", () => {
    const c = buildHelpTree(client).find((g) => g.key === "consulting").sections.flatMap((s) => s.howTos.map((t) => t.id));
    const a = buildHelpTree(agency).find((g) => g.key === "consulting").sections.flatMap((s) => s.howTos.map((t) => t.id));
    assert.ok(!c.includes("agency-platform"));
    assert.ok(a.includes("agency-platform"));
    assert.ok(!a.includes("consulting-home"));
  });
  test("Gate B: both How Tos say how to take their own Consulting Tour", () => {
    assert.ok(howTo("consulting-home").sections.some((s) => s.heading === "Take the Consulting Tour"));
    assert.ok(howTo("agency-platform").sections.some((s) => s.heading === "Take the Consulting Tour for agencies"));
  });
});

describe("PBP-38 the could-not-be-shown card offers Next and End tour", () => {
  test("Next goes on to the next stop; the last stop has End tour only", () => {
    const c = code(TOUR);
    assert.match(c, /export const TOUR_STUCK_NEXT_LABEL = "Next";/);
    assert.match(c, /const nextFromStuck = \(\) => \{ clearTourTarget\(\); setStepIdx\(\(i\) => Math\.min\(i \+ 1, tour\.steps\.length - 1\)\); \};/);
    assert.match(c, /\{stepIdx \+ 1 < tour\.steps\.length && \(\s*<button\s*onClick=\{nextFromStuck\}[\s\S]*?data-tour-stuck-next/);
    assert.ok(c.includes("onClick={endStuck}"), "End tour kept");
    assert.match(read("src/help/howto/find-your-way-around.ts"), /This stop could not be shown, with Next and End tour/);
  });
});

// The real GuidedTour in a DOM (stuck, Next, the next stop shows): test/rest-designs-1129-tour.test.mjs.

// ── PBP-31: a failed step in plain words ─────────────────────────────────────────────────────────────
describe("PBP-31 What IDA did: 'SPARK could not be reached. Not done.'", () => {
  test("a raw error reads in plain words and names the product once", () => {
    assert.equal(historyWords({ what: "connect ECONNREFUSED 127.0.0.1:4999", product: "spark", status: "failed" }), "SPARK could not be reached. Not done.");
    assert.equal(historyWords({ what: "SPARK could not be reached.", product: "spark", status: "failed" }), "SPARK could not be reached. Not done.", "LUMEN's words, product not named twice");
    assert.equal(historyWords({ what: "fetch failed", product: null, status: "failed" }), "That product could not be reached. Not done.");
  });
  test("Gate D: every other row reads as before (what, (PRODUCT), Undone. / Not done.)", () => {
    assert.equal(historyWords({ what: "I sent 3 payment reminders.", product: "oliver", status: "done" }), "I sent 3 payment reminders. (OLIVER)");
    assert.equal(historyWords({ what: "Drafted a proposal.", product: "ida", status: "done" }), "Drafted a proposal.");
    assert.equal(historyWords({ what: "Posted to Facebook", product: "arion", status: "undone" }), "Posted to Facebook (ARION) Undone.");
    assert.equal(historyWords({ what: "The campaign has no one to send to.", product: "spark", status: "failed" }), "The campaign has no one to send to. (SPARK) Not done.");
    assert.equal(historyWords({ what: "Schedule email campaigns", product: "spark", status: "not_done" }), "Schedule email campaigns (SPARK)");
    assert.match(read(IDA), /const historyWhat = \(r: IdaHistoryRow\) => historyWords\(r\);/, "the table and the phone card share it");
  });
});

// ── PBP-33: the Boosts How To ─────────────────────────────────────────────────────────────────────────
describe("PBP-33 Boosts How To: 90 days, as the screen says", () => {
  test("the How To says 90 days and never 'this month only'", () => {
    const t = howTo("plan-limits");
    const words = allText(t);
    assert.equal(BOOST_DAYS, 90);
    assert.match(words, /a boost adds usage for 90 days from the day you buy it, and it is used after your monthly plan runs out/);
    assert.doesNotMatch(words, /this month only/);
    assert.match(words, /A boost is the exception: it lasts 90 days/);
    assert.equal(t.updated, "2026-11-29");
  });
});

// ── PBP-34: Search lists a walkthrough only when the menu has that group ──────────────────────────────
describe("PBP-34 Search and Help list a FORGE software's walkthrough only when the menu has its group", () => {
  const hestiaOnly = journeysForBusiness(ALL_JOURNEYS, { features: null, menuSoftware: new Set(["forge_hestia"]) });
  const none = journeysForBusiness(ALL_JOURNEYS, { features: null, menuSoftware: new Set() });
  const sections = (js) => buildHelpTree(js).find((g) => g.key === "forge")?.sections.map((s) => s.label) ?? [];
  test("the page-by-page finding: IDA Visual Analytics & Custom Reports is not listed for a business whose menu has only HESTIA", () => {
    assert.ok(!sections(hestiaOnly).includes("IDA Visual Analytics & Custom Reports"));
    // 8 Dec 2026 (Codex fix 6): Search also reads How To body text, so other sections that MENTION visual analytics may
    // be found; what must never be listed is the Visual Analytics walkthrough or its How To.
    const vaHits = searchHelpTree("visual analytics", buildHelpTree(hestiaOnly)).sections;
    assert.ok(!vaHits.some((s) => s.section.label === "IDA Visual Analytics & Custom Reports"), "Search never lists the Visual Analytics walkthrough");
    assert.ok(!vaHits.flatMap((s) => (s.section.howTos || []).map((t) => t.id)).includes("custom-reports"), "nor its How To");
    assert.ok(searchHelpTree("grants", buildHelpTree(hestiaOnly)).sections.some((s) => s.section.label === "Grants"), "HESTIA's own sections still are");
    assert.ok(!buildHelpTree(hestiaOnly).find((g) => g.key === "forge").sections.flatMap((s) => s.howTos.map((t) => t.id)).includes("custom-reports"), "its How To is not filed under another section either");
  });
  test("no FORGE software in the menu: no Custom Software walkthrough at all", () => {
    assert.deepEqual(sections(none), []);
  });
  test("on its own pages (or once it is owned) the group is in the menu, and its walkthrough is listed", () => {
    const withVa = journeysForBusiness(ALL_JOURNEYS, { features: null, menuSoftware: new Set(["forge_hestia", "visual_analytics"]) });
    assert.ok(sections(withVa).includes("IDA Visual Analytics & Custom Reports"));
    const hook = read("src/help/useHelpBusiness.ts");
    assert.match(hook, /ownedProducts\.has\(VISUAL_ANALYTICS_KEY\) \|\| onReports \? \[VISUAL_ANALYTICS_KEY\] : \[\]/);
    assert.match(hook, /FORGE_SOFTWARE\.filter\(\(sw\) => ownedProducts\.has\(sw\.serviceKey\)\)/);
  });
  test("the stops carry their group's softwareKey from the menu itself", () => {
    const step = FORGE_JOURNEY.steps.find((s) => s.id === "forge.stella_report_builder");
    assert.equal(step.needs?.software, "visual_analytics");
    assert.equal(FORGE_JOURNEY.steps.find((s) => s.id === "forge.forge_hestia_funders").needs?.software, "forge_hestia");
    assert.equal(FORGE_JOURNEY.steps.find((s) => s.id === "forge.hestia_picker").needs?.software, "forge_hestia");
    assert.match(read("src/journeys/pageGuide.ts"), /group\.softwareKey \? \{ software: group\.softwareKey \} : \{\}/);
  });
  test("Gate D: nothing known keeps every stop and every How To (the tests' default, the first draw)", () => {
    assert.deepEqual(buildHelpTree(journeysForBusiness(ALL_JOURNEYS, NO_BUSINESS)).map((g) => g.sections.length), buildHelpTree(ALL_JOURNEYS).map((g) => g.sections.length));
    assert.equal(buildHelpTree(ALL_JOURNEYS).flatMap((g) => g.sections.flatMap((s) => s.howTos)).length, buildHelpTree().flatMap((g) => g.sections.flatMap((s) => s.howTos)).length);
  });
});

describe("D-PREWALK-CONSULTING-SG14-WORDS: the Access Self Guided step reads right with managed consulting on and off", () => {
  test("it names the names only while it is on, and says no names are listed while it is off", () => {
    const access = CONSULTING_CLIENT_V2_STEPS.find((s) => s.id === "settings.consulting_client_access");
    const step = access.doIt.find((d) => d.targetSelector === '[data-tour="consulting-access-banner"]');
    assert.match(step.body, /While managed consulting is on[^.]*listed here by name/);
    assert.match(step.body, /While it is off, no names are listed/);
    assert.doesNotMatch(step.body, /The names here are/);
  });
});
