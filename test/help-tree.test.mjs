// test/help-tree.test.mjs - the header's Help dropdown, the Help page (How To), and
// Search read ONE tree (Brandon, 1 Nov 2026): the left rail's groups, each group's full
// walkthrough (Tour | Self Guided), its nav sections each with Tour | Self Guided, and
// each walkthrough and section its own How To page generated from the walkthrough's steps.
//
// "IT IS NOT IT'S OWN PAGE. IT'S THE CLICK HELP AND IT OPENS: DIGITAL PRESENCE /
// INVOICING & ADMIN / ETC LIKE IT DID BEFORE." So the dropdown (HelpMenuPanel.tsx,
// opened by the header's ? in GuidedTourLauncher.tsx) launches; /app/help is the How To
// read-through only; the switches are Settings > Tutorials (tutorials-setting.test.mjs).
//
// THE GUARDS (each with a mutation check: a broken copy must be caught):
//   1. the groups are the rail's labels in the rail's order       treeProblems()
//   2. every section of a journey is in its group with Jump to     treeProblems()
//   3. every walkthrough and section has a How To page that says the
//      walkthrough's own words                                     docProblems()
//   4. the dropdown draws the rail's groups in order, each group's sections in order,
//      and every Tour / Self Guided starts the step the tree says  dropdownProblems()
//
// MUTATION RUN BY HAND (1 Nov 2026, edit -> this file -> restore): HelpMenuPanel's section
// Tour button calling onStart(g, g, "explain") (the group's first step, not the
// section's) turned GUARD 4 red; restored, green.
// And forgeJourney.ts accent back to "#5A7A8A" turned the brand colors test red; restored, green.
import { INTEGRATIONS_APP_PAGES, WORKFLOW_CONNECTED_APPS } from "../src/config/featureFlags.ts";
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { PRODUCTS } from "../src/components/IconRail.tsx";
import { ALL_JOURNEYS, journeyToTour, journeyToInteractive } from "../src/journeys/index.ts";
import { LEADGEN_SECTIONS, LEADGEN_STEPS } from "../src/journeys/leadgenSetupJourney.ts";
import { HELP_TOPICS } from "../src/help/topics.ts";
import { buildHelpTree, railGroups, searchHelpTree, GEAR_LABEL } from "../src/help/helpTree.ts";
import { docPage, docRoute, docRouteForTopic, findDoc, fullWords, groupDoc, menuPathForRoute, sectionDoc, sectionSlug, plainText, plainTitle } from "../src/help/helpDocs.ts";
import { tourSections } from "../src/lib/tourTarget.ts";
import { isValidElement } from "react";
import { Link } from "react-router-dom";
import { HelpMenuPanel } from "../src/components/HelpMenuPanel.tsx";
import { HowToIndex } from "../src/pages/help/HowToIndex.tsx";
import { railGroupColor, PRODUCT_COLORS, IA_CORE_BLUE, textOnColor, colorAsText } from "../src/config/productTheme.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const TREE = buildHelpTree();
const RAIL = PRODUCTS.filter((p) => p.key !== "overview").map((p) => p.label);

/** GUARDS 1 and 2: what the tree gets wrong against the rail and the journeys. */
function treeProblems(tree, journeys = ALL_JOURNEYS) {
  const bad = [];
  const want = ["Getting started", ...RAIL, GEAR_LABEL];
  const got = tree.map((g) => g.label);
  if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`groups ${got.join(" / ")} are not the rail ${want.join(" / ")}`);
  for (const g of tree) {
    const j = journeys.find((x) => x.product === g.key);
    if (!j) { bad.push(`${g.label}: no journey`); continue; }
    if (g.tourStepId !== j.steps[0]?.id) bad.push(`${g.label}: the Tour does not start at the walkthrough's first step`);
    const firstDoable = j.steps.find((s) => (s.doIt || []).length)?.id ?? null;
    if (g.selfStepId !== firstDoable) bad.push(`${g.label}: the Self Guided does not start at its first hands-on step`);
    const labels = [...new Set(j.steps.map((s) => s.sectionLabel))];
    const secs = g.sections.map((s) => s.label);
    if (JSON.stringify(secs) !== JSON.stringify(labels)) bad.push(`${g.label}: sections ${secs.join(", ")} are not the walkthrough's ${labels.join(", ")}`);
    for (const s of g.sections) {
      const steps = j.steps.filter((x) => x.sectionLabel === s.label);
      if (s.tourStepId !== steps[0]?.id) bad.push(`${g.label} > ${s.label}: Jump to Tour does not open its first step`);
      const doable = steps.find((x) => (x.doIt || []).length)?.id ?? null;
      if (s.selfStepId !== doable) bad.push(`${g.label} > ${s.label}: Jump to Self Guided does not open its first hands-on step`);
    }
  }
  return bad;
}

/** GUARD 3: a walkthrough or section with no Documentation page, or a page that does not say the walkthrough's words. */
function docProblems(tree, make = sectionDoc) {
  const bad = [];
  for (const g of tree) {
    if (findDoc(tree, g.key, undefined)?.group !== g) bad.push(`${g.label}: no Documentation page`);
    for (const s of g.sections) {
      const hit = findDoc(tree, g.key, sectionSlug(s.label));
      if (hit?.section !== s) bad.push(`${g.label} > ${s.label}: no Documentation page of its own`);
      const doc = make(g, s);
      const want = g.journey.steps.filter((x) => x.sectionLabel === s.label);
      if (JSON.stringify(doc.pages.map((p) => p.stepId)) !== JSON.stringify(want.map((x) => x.id))) bad.push(`${g.label} > ${s.label}: the guide leaves out a page`);
      for (const p of doc.pages) {
        const step = want.find((x) => x.id === p.stepId);
        if (!step) continue;
        // 28 Nov 2026 (PBP-5): a Tour stop is two or three sentences (explain.body); the guide says those AND the rest (explain.more).
        if (p.about !== plainText(fullWords(step.explain))) bad.push(`${p.stepId}: the guide does not say the Tour's words`);
        if ((step.onPage || []).length + (p.path ? 1 : 0) !== p.steps.length) bad.push(`${p.stepId}: a Tour stop is missing from the steps`);
        if ((step.doIt || []).length !== p.doIt.length) bad.push(`${p.stepId}: a Self Guided step is missing`);
      }
    }
    if (groupDoc(g).length !== g.sections.length) bad.push(`${g.label}: the full guide leaves out a section`);
  }
  return bad;
}

describe("1. the groups are the left rail", () => {
  test("Getting started, the rail's groups in its order with its labels, then the gear", () => {
    // 11 Nov 2026: Ask IDA, the top of the rail (approved Ask IDA mockup), its own group after Getting started.
    assert.deepEqual(TREE.map((g) => g.label), ["Getting started", "Ask IDA", "Digital Presence", "Invoicing & Administration", "CRM & Marketing", "Ledger & Reporting", "Custom Software", "Automations & Integrations", "Consulting", "Settings"]);
    assert.deepEqual(railGroups().slice(1, -1).map((r) => r.label), RAIL);
    assert.match(read("src/components/IconRail.tsx"), />Settings<\/span>/, "the gear's label");
  });
  test("GUARD 1+2: every group has its full walkthrough and every section of it, with Jump to", () => {
    assert.deepEqual(treeProblems(TREE), []);
    for (const g of TREE) {
      assert.ok(journeyToTour(g.journey, g.tourStepId).steps.length > 0, `${g.label} Tour`);
      if (g.selfStepId) assert.ok(journeyToInteractive(g.journey, g.selfStepId).steps.length > 0, `${g.label} Self Guided`);
    }
  });
  test("GUARD 1+2, mutation: a renamed group, a missing section or a wrong Jump to is caught", () => {
    const renamed = TREE.map((g, i) => (i === 3 ? { ...g, label: "SPARK" } : g));
    assert.ok(treeProblems(renamed).some((p) => /not the rail/.test(p)));
    const dropped = TREE.map((g) => (g.key === "arion" ? { ...g, sections: g.sections.filter((s) => s.label !== "Hosting") } : g));
    assert.ok(treeProblems(dropped).some((p) => /Digital Presence: sections/.test(p)));
    const wrongJump = TREE.map((g) => (g.key === "spark" ? { ...g, sections: g.sections.map((s, i) => (i === 2 ? { ...s, tourStepId: g.sections[0].tourStepId } : s)) } : g));
    assert.ok(treeProblems(wrongJump).some((p) => /Jump to Tour/.test(p)));
  });
  test("a walkthrough with no hands-on steps says so (its Self Guided is off, not invented)", () => {
    for (const g of TREE.filter((x) => !x.selfStepId)) assert.ok(!g.journey.steps.some((s) => (s.doIt || []).length), g.label);
  });
});

describe("2. Lead Gen and Agents live in their walkthroughs", () => {
  test("CRM & Marketing holds the five Lead Gen sections, in order, right after Sales", () => {
    const spark = TREE.find((g) => g.label === "CRM & Marketing");
    const labels = spark.sections.map((s) => s.label);
    const at = labels.indexOf("Sales");
    assert.deepEqual(labels.slice(at + 1, at + 6), [...LEADGEN_SECTIONS]);
    assert.ok(!TREE.some((g) => /Lead Gen/.test(g.label)), "no Lead Gen row of its own");
    for (const s of LEADGEN_STEPS) assert.ok(spark.journey.steps.some((x) => x.id === s.id), `${s.id} still resolves`);
  });
  test("inside the running walkthrough, Jump to a section lists every section (every journey, not only Lead Gen)", () => {
    for (const g of TREE) {
      const tour = journeyToTour(g.journey, g.sections.at(-1).tourStepId);
      assert.equal(tour.sections, true, g.label);
      assert.deepEqual(tourSections(tour.steps).map((s) => s.label), g.sections.map((s) => s.label), g.label);
      assert.equal(tour.steps[tour.startAt].sectionLabel, g.sections.at(-1).label, `${g.label} opens on the section asked for`);
      if (g.selfStepId) assert.equal(journeyToInteractive(g.journey).sections, true, g.label);
    }
  });
  // 11 Nov 2026 (approved Settings > IDA): ARGUS is the rail's Automations (Workflows, Connections, Insights);
  // the agents (IDA settings, Agents, the role page and its tabs) are Settings > IDA.
  // 12 Nov 2026 (approved simple menu): five rows (What IDA may do ... What IDA did); each job's stop starts on Agents.
  test("Ask IDA: the bubble, panel and full page, then Ask IDA to do it; Automations: Workflows, Connections, Insights; Settings > IDA: the agents", () => {
    const ida = TREE.find((g) => g.label === "Ask IDA");
    assert.deepEqual(ida.sections.map((s) => s.label), ["Ask IDA: bubble, panel, full chat", "Ask IDA to do it"]);
    // 18 Nov 2026: the Strategic Business Plan (approved 17 Nov 2026), Ask IDA's own stop and How To.
    // 20 Nov 2026: the strategy consultant flow (approved 20 Nov 2026), the interview in the chat: askida.strategy.
    // 22 Nov 2026 (D-TESTS-RED-ON-MAIN-1122): the plan walkthrough step is named "Work on your plan with IDA" since the plan page was broken down (243cf3a1); the list and its order are otherwise unchanged.
    assert.deepEqual(ida.sections[0].pages, ["The Ask IDA bubble", "The bigger panel", "The full chat page", "Needs you", "Documents", "How IDA did this", "Strategic Business Plan", "Work on your plan with IDA", "Projects"]);
    assert.deepEqual(ida.sections.flatMap((s) => s.howTos.map((t) => t.id)), ["ask-ida", "strategic-business-plan", "ask-argus-do-it", "ida-website-changes", "ida-in-client-business", "approve-consultant-work"]);
    const argus = TREE.find((g) => g.label === "Automations & Integrations");
    // 11 Nov 2026: the chat and Ask IDA to do it moved to Ask IDA's group.
    // 26 Nov 2026 (Gate B): the Integrations sections are in the tree only when their screens are on (the app-pages and connected-apps switches; on under the test runner).
    assert.deepEqual(argus.sections.map((s) => s.label), ["Workflows", "Connections", "Insights", ...(INTEGRATIONS_APP_PAGES ? ["Integrations: a page per app"] : []), ...(WORKFLOW_CONNECTED_APPS ? ["Integrations: apps inside a workflow"] : [])]);
    const settings = TREE.find((g) => g.label === "Settings");
    const agents = settings.sections.find((s) => s.label === "IDA");
    for (const p of ["What IDA may do", "Agents", "How IDA works for you", "Usage and limits", "What IDA did", "ARION - Social"]) assert.ok(agents.pages.includes(p), p);
    assert.equal(agents.pages.includes("IDA settings"), false, "the IDA settings row is gone (12 Nov 2026)");
    const sel = journeyToTour(settings.journey).steps.filter((s) => s.sectionLabel === "IDA").map((s) => s.targetSelector);
    for (const part of ["how", "learns", "when"]) assert.ok(sel.includes(`[data-banner-part="${part}"]`), `banner ${part}`);
    for (const tab of ["needs-you", "plan", "history", "playbook", "learnings", "settings"]) assert.ok(sel.includes(`[data-role-tab="${tab}"]`), tab);
  });
});

describe("3. How To: every walkthrough and section has its own page, in the walkthrough's words", () => {
  test("GUARD 3: every page exists and says the Tour's and the Self Guided's steps", () => {
    assert.deepEqual(docProblems(TREE), []);
  });
  test("GUARD 3, mutation: a guide that drops a page, a Tour stop or a Self Guided step is caught", () => {
    const dropPage = (g, s) => { const d = sectionDoc(g, s); return { ...d, pages: d.pages.slice(1) }; };
    assert.ok(docProblems(TREE, dropPage).some((p) => /leaves out a page/.test(p)));
    const dropStop = (g, s) => { const d = sectionDoc(g, s); return { ...d, pages: d.pages.map((p) => ({ ...p, steps: p.steps.slice(0, -1) })) }; };
    assert.ok(docProblems(TREE, dropStop).some((p) => /Tour stop is missing/.test(p)));
    const dropDo = (g, s) => { const d = sectionDoc(g, s); return { ...d, pages: d.pages.map((p) => ({ ...p, doIt: [] })) }; };
    assert.ok(docProblems(TREE, dropDo).some((p) => /Self Guided step is missing/.test(p)));
    const reword = (g, s) => { const d = sectionDoc(g, s); return { ...d, pages: d.pages.map((p) => ({ ...p, about: "Something else." })) }; };
    assert.ok(docProblems(TREE, reword).some((p) => /Tour's words/.test(p)));
  });
  test("a page opens with the step's menu path and carries the Self Guided steps", () => {
    const p = docPage(LEADGEN_STEPS[0]);
    assert.deepEqual(p.path, ["Settings", "SPARK", "Senders"]);
    assert.equal(p.steps[0], "Open Settings → SPARK → Senders.");
    assert.ok(p.doIt.length > 0);
    assert.deepEqual(menuPathForRoute("/app/services/spark_lead_inbox"), ["CRM & Marketing", "Leads", "Lead Inbox"]);
    assert.deepEqual(menuPathForRoute("/app/services/spark_overview"), ["CRM & Marketing", "Dashboard"]);
    assert.equal(plainTitle("Chats — every chat"), "Chats: every chat");
    assert.equal(docRoute("spark", "Create your cold email sender"), "/app/help/docs/spark/create-your-cold-email-sender");
  });
  test("every old How To address opens the Documentation of the section it covers", () => {
    for (const t of HELP_TOPICS) assert.ok(docRouteForTopic(TREE, t.id), t.id);
    assert.equal(docRouteForTopic(TREE, "lead-journey"), docRoute("spark", "Approve your Lead Journey"));
    assert.equal(docRouteForTopic(TREE, "call-list"), docRoute("spark", "Your Call list"));
    // 17 Nov 2026 (D-HOWTO-TOPIC-SECTIONS-NOT-SHOWN): a topic's own address draws its own How To
    // (help-topic-howto.test.mjs); a folded old id still opens its section's guide.
    assert.match(read("src/pages/help/HowToPage.tsx"), /<Navigate to=\{docRouteForTopic\(tree, topicId\) \|\| DOCS_ROUTE\} replace \/>/);
    const app = read("src/App.tsx");
    for (const r of ['path="help/docs"', 'path="help/docs/:group"', 'path="help/docs/:group/:section"', 'path="help/:topicId"']) assert.ok(app.includes(r), r);
  });
  test("every How To topic is placed under a section of its group", () => {
    const placed = TREE.flatMap((g) => g.sections.flatMap((s) => s.howTos.map((t) => [t.id, g.label])));
    assert.deepEqual(placed.map(([id]) => id).sort(), HELP_TOPICS.map((t) => t.id).sort(), "each once");
    for (const [id, group] of placed) {
      const t = HELP_TOPICS.find((x) => x.id === id);
      // A topic that names a walkthrough's own section sits there (help/helpTree.ts placeHowTo):
      // a client's Consulting How Tos (17 Nov 2026) sit in Settings > Your consulting, with their Tour.
      if (t.section) assert.ok(TREE.some((g) => g.label === group && g.sections.some((s) => s.label === t.section && s.howTos.some((h) => h.id === id))), id);
      else if (RAIL.includes(t.path[0])) assert.equal(group, t.path[0], id);
    }
    const where = (id) => TREE.flatMap((g) => g.sections.filter((s) => s.howTos.some((t) => t.id === id)).map((s) => `${g.label} > ${s.label}`))[0];
    assert.equal(where("set-up-lead-gen"), "CRM & Marketing > Create your cold email sender");
    assert.equal(where("email-campaign"), "CRM & Marketing > Outreach");
    assert.equal(where("find-your-way-around"), "Getting started > Find your way around");
  });
});

describe("4. the dropdown, the Help page, Search and Ask ARGUS read the same tree", () => {
  test("each reads buildHelpTree (through useHelpTree on the screens)", () => {
    const hook = read("src/help/useHelpTree.ts");
    assert.match(hook, /import \{ buildHelpTree, type HelpTreeGroup \} from "\.\/helpTree";/);
    for (const f of ["src/components/GuidedTourLauncher.tsx", "src/pages/help/HelpPage.tsx", "src/pages/help/DocumentationPage.tsx", "src/components/GlobalSearch.tsx", "src/pages/help/HowToPage.tsx"]) {
      assert.match(read(f), /import \{ useHelpTree \} from "\.\.\/(\.\.\/)?help\/useHelpTree";/, f);
      assert.match(read(f), /useHelpTree\(\)/, f);
    }
    assert.match(read("src/components/GlobalSearch.tsx"), /searchHelpTree\(query, helpTree\)/);
    assert.match(read("src/components/GuidedTourLauncher.tsx"), /<HelpMenuPanel\s+tree=\{tree\}/, "the dropdown draws the hook's tree");
    assert.match(read("src/components/argus/HelpAnswerParts.tsx"), /buildHelpTree\(\)/);
    assert.doesNotMatch(read("src/components/GlobalSearch.tsx"), /matchHelpTopics|HELP_TOPICS/, "the topic matcher is gone");
  });
  test("the header's Help opens the dropdown: no page, no route change", () => {
    const host = read("src/components/GuidedTourLauncher.tsx");
    assert.match(host, /<button\s+type="button"\s+onClick=\{\(\) => setOpen\(\(v\) => !v\)\}\s+data-tour="header-help"/);
    assert.match(host, /aria-expanded=\{open\}/);
    assert.match(host, /\{open && <HelpMenuDates /);
    assert.doesNotMatch(host, /to="\/app\/help"|navigate\(|useNavigate/, "the ? does not go to a page");
    // A launch: close the dropdown, stamp the date, start the step the tree names.
    assert.match(host, /const stepId = mode === "doIt" \? walk\.selfStepId : walk\.tourStepId;/);
    assert.match(host, /launchJourneyStep\(stepId, mode, walk !== g \? "section" : undefined\)/);
    assert.match(host, /mark\(tourKey\(g\.key, mode === "doIt" \? "walkthrough" : "guided"\)\)/);
    // The launch bus still reaches the runners: alerts, Ask ARGUS, the Senders button.
    assert.match(host, /return onWalkthroughLaunch\(handle\);/);
    assert.match(read("src/journeys/content/sparkPages.ts"), /Walk me through Lead Gen setup/);
  });
  test("the Help page is the How To list only: no Launch, no Tour or Self Guided buttons, no switches", () => {
    const page = read("src/pages/help/HelpPage.tsx");
    assert.match(page, /<HowToIndex tree=\{tree\} \/>/);
    for (const gone of ["launchJourneyStep", "prefKey=", "Launch", "TutorialSettings", "Run onboarding again", "/onboarding/tour-state", "We could not read"]) assert.ok(!page.includes(gone), gone);
    const nodes = expand(HowToIndex({ tree: TREE }));
    assert.equal(nodes.filter((n) => n.type === "button" || n.props.onClick).length, 0, "nothing on it launches");
    const links = nodes.filter((n) => n.type === Link).map((n) => n.props.to);
    // 17 Nov 2026 (D-HOWTO-TOPIC-SECTIONS-NOT-SHOWN): after each group's sections, its topics' own How Tos.
    const want = TREE.flatMap((g) => [docRoute(g.key), ...g.sections.map((s) => docRoute(g.key, s.label)), ...g.sections.flatMap((s) => s.howTos.map((t) => `/app/help/${t.id}`))]);
    assert.deepEqual(links, want, "every group, then each of its sections, in order, each a How To, then its topics' How Tos");
    assert.deepEqual(nodes.filter((n) => n.props["data-doc-group"]).map((n) => n.props["data-doc-group"]), TREE.map((g) => g.key));
  });
  test("/app/help/docs lands on Help; the How To pages keep their addresses", () => {
    const doc = read("src/pages/help/DocumentationPage.tsx");
    assert.match(doc, /if \(!groupKey\) return <Navigate to=\{DOCS_ROUTE\} replace \/>;/);
    assert.match(read("src/help/helpDocs.ts"), /export const DOCS_ROUTE = "\/app\/help";/);
    assert.match(doc, /Take the Tour[\s\S]*Do it Self Guided/);
  });
  test("no customer-facing line about a failed date read", () => {
    for (const f of ["src/pages/help/HelpPage.tsx", "src/pages/settings/SettingsTutorialsPage.tsx", "src/components/HelpMenuPanel.tsx", "src/components/GuidedTourLauncher.tsx", "src/help/tourState.ts"]) {
      assert.doesNotMatch(read(f), /We could not read|this browser's record instead|setStateError/, f);
    }
  });
  test("Search: agents finds Settings and its IDA section (11 Nov 2026: the agents are Settings > IDA's)", () => {
    const r = searchHelpTree("agents", TREE);
    assert.ok(r.sections.some((x) => x.section.label === "IDA" && x.group.label === "Settings"));
  });
  test("Search: cold email finds the Lead Gen sections of CRM & Marketing; website finds Website", () => {
    const cold = searchHelpTree("cold email", TREE).sections.map((x) => `${x.group.label} > ${x.section.label}`);
    assert.equal(cold[0], "CRM & Marketing > Create your cold email sender");
    assert.ok(cold.includes("CRM & Marketing > Approve your cold emails"));
    assert.equal(searchHelpTree("website", TREE).sections[0].section.label, "Website");
    assert.deepEqual(searchHelpTree("", TREE), { groups: [], sections: [], words: [] });
  });
  test("Search lists each with Tour | Self Guided | Read it", () => {
    const src = read("src/components/GlobalSearch.tsx");
    assert.match(src, /run\(g\.tourStepId, "explain"\)/);
    assert.match(src, /run\(g\.selfStepId, "doIt"\)/);
    assert.match(src, /run\(s\.tourStepId, "explain", "section"\)/);
    assert.match(src, /run\(s\.selfStepId, "doIt", "section"\)/);
    assert.match(src, /navigate\(docRoute\(g\.key\)\)/);
    assert.match(src, /navigate\(docRoute\(g\.key, s\.label\)\)/);
  });
});

/* -- 5. the dropdown, drawn ------------------------------------------------------- */

/** The panel's elements, every component but Link expanded (none of them use hooks). */
function expand(node, out = []) {
  if (Array.isArray(node)) { for (const n of node) expand(n, out); return out; }
  if (!isValidElement(node)) return out;
  if (typeof node.type === "function" && node.type !== Link) return expand(node.type(node.props), out);
  out.push(node);
  expand(node.props.children, out);
  return out;
}
const NO_DATES = () => ({ last_taken_at: null, last_completed_at: null, take_count: 0 });
const panelProps = (tree, open, onStart = () => {}) => ({ tree, open, onToggle() {}, onRead() {}, onStart, dates: NO_DATES, loadingDates: false, done: () => false });

/** Draw the dropdown with every group open, recording what each click starts. */
function drawDropdown(tree) {
  const started = [];
  const nodes = expand(HelpMenuPanel(panelProps(tree, new Set(tree.map((g) => g.key)),
    (g, walk, mode) => started.push({ group: g.key, stepId: mode === "doIt" ? walk.selfStepId : walk.tourStepId, mode }))));
  return { nodes, started };
}

/** GUARD 4: the dropdown against the tree (the rail, its sections, the start steps). */
function dropdownProblems({ nodes, started }, tree = TREE) {
  const bad = [];
  const groups = nodes.filter((n) => n.props["data-help-group"]).map((n) => n.props["data-help-group"]);
  if (JSON.stringify(groups) !== JSON.stringify(tree.map((g) => g.key))) bad.push(`groups ${groups.join(" / ")} are not the rail's`);
  const press = (scope, want, label) => {
    const btns = expand(scope.props.children).filter((n) => n.type === "button" && "data-help-start" in n.props);
    const [tour, self] = btns;
    started.length = 0;
    tour?.props.onClick();
    if (started[0]?.stepId !== want.tourStepId || started[0]?.mode !== "explain") bad.push(`${label}: Tour does not start ${want.tourStepId}`);
    if (want.selfStepId) {
      started.length = 0;
      self?.props.onClick();
      if (started[0]?.stepId !== want.selfStepId || started[0]?.mode !== "doIt") bad.push(`${label}: Self Guided does not start ${want.selfStepId}`);
    } else if (!self?.props.disabled) bad.push(`${label}: Self Guided is on with no hands-on steps`);
  };
  for (const g of tree) {
    const full = nodes.find((n) => n.props["data-help-full"] === g.key);
    if (!full) { bad.push(`${g.label}: no full walkthrough`); continue; }
    press(full, g, `${g.label} full walkthrough`);
    const secs = nodes.filter((n) => typeof n.props["data-help-section"] === "string" && n.props["data-help-section"].startsWith(`${g.key}:`));
    const labels = secs.map((n) => n.props["data-help-section"].slice(g.key.length + 1));
    if (JSON.stringify(labels) !== JSON.stringify(g.sections.map((s) => s.label))) bad.push(`${g.label}: sections ${labels.join(", ")} are not its menu's`);
    for (const s of g.sections) {
      const row = secs.find((n) => n.props["data-help-section"] === `${g.key}:${s.label}`);
      if (row) press(row, s, `${g.label} > ${s.label}`);
    }
  }
  return bad;
}

describe("5. GUARD 4: the header's Help dropdown, drawn", () => {
  test("the rail's groups in order, each group's sections in order, each Tour and Self Guided on the right step", () => {
    const drawn = drawDropdown(TREE);
    assert.deepEqual(dropdownProblems(drawn), []);
    const words = drawn.nodes.filter((n) => typeof n.props.children === "string").map((n) => n.props.children);
    for (const g of TREE) assert.ok(words.includes(g.label), g.label);
  });
  test("CRM & Marketing opens to its sections, Lead Gen's five among them, each with Tour | Self Guided | Read it", () => {
    const { nodes } = drawDropdown(TREE);
    const spark = TREE.find((g) => g.key === "spark");
    const rows = nodes.filter((n) => typeof n.props["data-help-section"] === "string" && n.props["data-help-section"].startsWith("spark:")).map((n) => n.props["data-help-section"].slice(6));
    for (const s of LEADGEN_SECTIONS) assert.ok(rows.includes(s), s);
    assert.deepEqual(rows, spark.sections.map((s) => s.label));
    const row = nodes.find((n) => n.props["data-help-section"] === "spark:Create your cold email sender");
    const inRow = expand(row.props.children);
    assert.ok(inRow.some((n) => n.type === Link && n.props.to === docRoute("spark", "Create your cold email sender")), "Read it");
    assert.equal(inRow.filter((n) => n.type === "button").length, 2, "Tour and Self Guided");
  });
  test("a closed group shows no sections; a Self Guided that is off says why", () => {
    const closed = expand(HelpMenuPanel(panelProps(TREE, new Set())));
    assert.equal(closed.filter((n) => n.props["data-help-section"]).length, 0);
    assert.equal(closed.filter((n) => n.props["data-help-group"]).length, TREE.length);
    const off = drawDropdown(TREE).nodes.filter((n) => n.type === "button" && n.props.disabled && n.props.title);
    for (const b of off) assert.match(b.props.title, /no hands-on steps/);
  });
  test("GUARD 4, mutation: a reordered rail, a dropped section or a section starting at the group's first step is caught", () => {
    const reordered = [TREE[1], TREE[0], ...TREE.slice(2)];
    assert.ok(dropdownProblems(drawDropdown(reordered)).some((p) => /not the rail's/.test(p)));
    const dropped = TREE.map((g) => (g.key === "arion" ? { ...g, sections: g.sections.slice(1) } : g));
    assert.ok(dropdownProblems(drawDropdown(dropped)).some((p) => /Digital Presence: sections/.test(p)));
    const wrongStart = TREE.map((g) => (g.key === "spark" ? { ...g, sections: g.sections.map((s, i) => (i === 3 ? { ...s, tourStepId: g.tourStepId } : s)) } : g));
    assert.ok(dropdownProblems(drawDropdown(wrongStart)).some((p) => /CRM & Marketing > .*: Tour does not start/.test(p)));
  });
  test("brand colors: each group's dot is its product's color, IA Core Blue where no product owns it", () => {
    assert.deepEqual({ ...PRODUCT_COLORS }, { arion: "#2D9CDB", oliver: "#FEC82C", spark: "#E64A28", stella: "#C2367F", forge: "#27AE7A", argus: "#97CC04", consulting: "#0C4A60" });
    for (const k of ["platform", "consulting", "settings"]) assert.equal(railGroupColor(k), IA_CORE_BLUE, k);
    const { nodes } = drawDropdown(TREE);
    const dots = nodes.filter((n) => n.props["data-help-group-color"]).map((n) => n.props["data-help-group-color"]);
    assert.deepEqual(dots, TREE.map((g) => railGroupColor(g.key)));
    for (const f of ["src/components/HelpMenuPanel.tsx", "src/pages/help/HowToIndex.tsx", "src/pages/help/HelpPage.tsx", "src/pages/settings/SettingsTutorialsPage.tsx"]) {
      assert.doesNotMatch(read(f).replace(/\/\/.*$/gm, ""), /#[0-9a-fA-F]{3,8}\b/, `${f}: no picked hex, tokens only`);
    }
    const panel = read("src/components/HelpMenuPanel.tsx");
    assert.match(panel, /bg-iadm-darkBlue hover:bg-iadm-blue80/, "Tour: IA Core Blue");
    assert.match(panel, /bg-iadm-orange/, "Self Guided: IA Action Orange");
    const tw = read("tailwind.config.js");
    for (const t of ["orange: '#ef6c33'", "darkBlue: '#0c4a60'", "blue80: '#3d6e80'", "blueMid: '#a8cdd8'"]) assert.ok(tw.includes(t), t);
  });
  test("brand colors: every walkthrough's tour color is its group's, Search's dots are the tokens, light colors never carry white text", () => {
    for (const j of ALL_JOURNEYS) assert.equal(j.accent, railGroupColor(j.product), `${j.product} tour color`);
    for (const f of ["src/journeys", "src/help"].flatMap((d) => readdirSync(path.join(ROOT, d), { recursive: true }).filter((x) => /\.tsx?$/.test(x)).map((x) => path.join(d, x)))) {
      const hexes = (read(f).match(/#[0-9a-fA-F]{6}/g) || []).filter((h) => h !== "#1F6FB2"); // #1F6FB2: the example code a person types on Brand Identity
      assert.deepEqual(hexes, [], `${f}: a picked hex`);
    }
    const search = read("src/components/GlobalSearch.tsx");
    assert.doesNotMatch(search, /#[0-9a-fA-F]{6}/, "Search: tokens only");
    assert.match(search, /SPARK: PRODUCT_COLORS\.spark/);
    assert.equal(textOnColor(PRODUCT_COLORS.oliver), IA_CORE_BLUE, "yellow carries Core Blue text");
    assert.equal(textOnColor(PRODUCT_COLORS.argus), IA_CORE_BLUE, "ARGUS green carries Core Blue text");
    assert.equal(textOnColor(IA_CORE_BLUE), "white");
    assert.equal(colorAsText(PRODUCT_COLORS.oliver), IA_CORE_BLUE, "yellow is never text on white");
    assert.equal(colorAsText(PRODUCT_COLORS.spark), PRODUCT_COLORS.spark);
    // mutation: an off-brand tour color is caught
    const off = ALL_JOURNEYS.map((j) => (j.product === "argus" ? { ...j, accent: "#7C3AED" } : j));
    assert.ok(off.some((j) => j.accent !== railGroupColor(j.product)));
  });
});

test("the Help dropdown opens to the right of Help, which sits by the left rail (dev click 6 Nov 2026: it ran 146px off the left edge)", () => {
  const src = read("src/components/HelpMenuPanel.tsx");
  const cls = /data-help-menu/.test(src) && (src.match(/className="(absolute [^"]*w-\[34rem\][^"]*)"/) || [])[1];
  assert.ok(cls, "the panel's classes");
  assert.match(cls, /(^| )left-0( |$)/);
  assert.doesNotMatch(cls, /(^| )right-0( |$)/);
  assert.match(cls, /max-w-\[calc\(100vw-1rem\)\]/, "never wider than the screen");
});
