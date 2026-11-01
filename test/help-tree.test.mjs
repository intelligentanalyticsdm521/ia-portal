// test/help-tree.test.mjs - Help, Documentation and Search read ONE tree (Brandon,
// 1 Nov 2026): the left rail's groups, each group's full walkthrough (Tour | Self
// Guided), its nav sections each with Jump to, and each walkthrough and section its
// own Documentation page generated from the walkthrough's steps.
//
// THE GUARDS (each with a mutation check: a broken copy must be caught):
//   1. the groups are the rail's labels in the rail's order       treeProblems()
//   2. every section of a journey is in its group with Jump to     treeProblems()
//   3. every walkthrough and section has a Documentation page that says the
//      walkthrough's own words                                     docProblems()
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import { PRODUCTS } from "../src/components/IconRail.tsx";
import { ALL_JOURNEYS, journeyToTour, journeyToInteractive } from "../src/journeys/index.ts";
import { LEADGEN_SECTIONS, LEADGEN_STEPS } from "../src/journeys/leadgenSetupJourney.ts";
import { HELP_TOPICS } from "../src/help/topics.ts";
import { buildHelpTree, railGroups, searchHelpTree, GEAR_LABEL } from "../src/help/helpTree.ts";
import { docPage, docRoute, docRouteForTopic, findDoc, groupDoc, menuPathForRoute, sectionDoc, sectionSlug, plainText, plainTitle } from "../src/help/helpDocs.ts";
import { tourSections } from "../src/lib/tourTarget.ts";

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
        if (p.about !== plainText(step.explain.body)) bad.push(`${p.stepId}: the guide does not say the Tour's words`);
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
    assert.deepEqual(TREE.map((g) => g.label), ["Getting started", "Digital Presence", "Invoicing & Administration", "CRM & Marketing", "Ledger & Reporting", "Integrations & Software", "Agents & Automations", "Consulting", "Settings"]);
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
  test("Agents & Automations: AI Projects and Chat, Agents (Overview, the role page and its tabs), Workflows, Insights", () => {
    const argus = TREE.find((g) => g.label === "Agents & Automations");
    assert.deepEqual(argus.sections.map((s) => s.label), ["AI Projects and Chat", "Agents", "Workflows", "Insights"]);
    const agents = argus.sections.find((s) => s.label === "Agents");
    assert.ok(agents.pages.includes("Overview") && agents.pages.includes("ARION - Social"));
    const sel = journeyToTour(argus.journey).steps.filter((s) => s.sectionLabel === "Agents").map((s) => s.targetSelector);
    for (const part of ["how", "learns", "when"]) assert.ok(sel.includes(`[data-banner-part="${part}"]`), `banner ${part}`);
    for (const tab of ["needs-you", "plan", "history", "playbook", "learnings", "settings"]) assert.ok(sel.includes(`[data-role-tab="${tab}"]`), tab);
  });
});

describe("3. Documentation: every walkthrough and section has its own page, in the walkthrough's words", () => {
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
    assert.deepEqual(menuPathForRoute("/app/services/spark_lead_inbox"), ["CRM & Marketing", "Sales", "Lead Inbox"]);
    assert.deepEqual(menuPathForRoute("/app/services/spark_overview"), ["CRM & Marketing", "Dashboard"]);
    assert.equal(plainTitle("Chats — every chat"), "Chats: every chat");
    assert.equal(docRoute("spark", "Create your cold email sender"), "/app/help/docs/spark/create-your-cold-email-sender");
  });
  test("every old How To address opens the Documentation of the section it covers", () => {
    for (const t of HELP_TOPICS) assert.ok(docRouteForTopic(TREE, t.id), t.id);
    assert.equal(docRouteForTopic(TREE, "lead-journey"), docRoute("spark", "Approve your Lead Journey"));
    assert.equal(docRouteForTopic(TREE, "call-list"), docRoute("spark", "Your Call list"));
    assert.match(read("src/pages/help/HowToPage.tsx"), /<Navigate to=\{to\} replace \/>/);
    const app = read("src/App.tsx");
    for (const r of ['path="help/docs"', 'path="help/docs/:group"', 'path="help/docs/:group/:section"', 'path="help/:topicId"']) assert.ok(app.includes(r), r);
  });
  test("every How To topic is placed under a section of its group", () => {
    const placed = TREE.flatMap((g) => g.sections.flatMap((s) => s.howTos.map((t) => [t.id, g.label])));
    assert.deepEqual(placed.map(([id]) => id).sort(), HELP_TOPICS.map((t) => t.id).sort(), "each once");
    for (const [id, group] of placed) {
      const t = HELP_TOPICS.find((x) => x.id === id);
      if (RAIL.includes(t.path[0])) assert.equal(group, t.path[0], id);
    }
    const where = (id) => TREE.flatMap((g) => g.sections.filter((s) => s.howTos.some((t) => t.id === id)).map((s) => `${g.label} > ${s.label}`))[0];
    assert.equal(where("set-up-lead-gen"), "CRM & Marketing > Create your cold email sender");
    assert.equal(where("email-campaign"), "CRM & Marketing > Outreach");
    assert.equal(where("find-your-way-around"), "Getting started > Find your way around");
  });
});

describe("4. Help, Documentation, Search and Ask ARGUS read the same tree", () => {
  test("each reads buildHelpTree (through useHelpTree on the screens)", () => {
    const hook = read("src/help/useHelpTree.ts");
    assert.match(hook, /import \{ buildHelpTree, type HelpTreeGroup \} from "\.\/helpTree";/);
    for (const f of ["src/pages/help/HelpPage.tsx", "src/pages/help/DocumentationPage.tsx", "src/components/GlobalSearch.tsx", "src/pages/help/HowToPage.tsx"]) {
      assert.match(read(f), /import \{ useHelpTree \} from "\.\.\/(\.\.\/)?help\/useHelpTree";/, f);
      assert.match(read(f), /useHelpTree\(\)/, f);
    }
    assert.match(read("src/components/GlobalSearch.tsx"), /searchHelpTree\(query, helpTree\)/);
    assert.match(read("src/components/argus/HelpAnswerParts.tsx"), /buildHelpTree\(\)/);
    assert.doesNotMatch(read("src/components/GlobalSearch.tsx"), /matchHelpTopics|HELP_TOPICS/, "the topic matcher is gone");
  });
  test("the Help page: the switches, then each group's full walkthrough and its sections, each with Read it instead", () => {
    const page = read("src/pages/help/HelpPage.tsx");
    assert.ok(page.indexOf("<TutorialSettings") < page.indexOf(">Take a tour<"), "the switches first, as on the Tutorials page");
    for (const s of ['prefKey="tutorials.welcomeWalkthrough"', 'prefKey="tutorials.builderTips"', "Run onboarding again", "/onboarding/tour-state", "/onboarding/tour-mark", "Last taken", "Jump to a section", "Read it instead", "docRoute(g.key)", "docRoute(g.key, s.label)", "start(g, s, \"explain\")", "start(g, s, \"doIt\")", "start(g, g, \"explain\")", "start(g, g, \"doIt\")", "DOCS_ROUTE"]) assert.ok(page.includes(s), s);
    assert.match(page, /launchJourneyStep\(stepId, mode\)/);
  });
  test("Search: agents finds the Agents & Automations walkthrough and its Agents section", () => {
    const r = searchHelpTree("agents", TREE);
    assert.ok(r.groups.some((g) => g.label === "Agents & Automations"));
    assert.ok(r.sections.some((x) => x.section.label === "Agents" && x.group.label === "Agents & Automations"));
  });
  test("Search: cold email finds the Lead Gen sections of CRM & Marketing; website finds Website", () => {
    const cold = searchHelpTree("cold email", TREE).sections.map((x) => `${x.group.label} > ${x.section.label}`);
    assert.equal(cold[0], "CRM & Marketing > Create your cold email sender");
    assert.ok(cold.includes("CRM & Marketing > Approve your cold emails"));
    assert.equal(searchHelpTree("website", TREE).sections[0].section.label, "Website");
    assert.deepEqual(searchHelpTree("", TREE), { groups: [], sections: [] });
  });
  test("Search lists each with Tour | Self Guided | Read it instead", () => {
    const src = read("src/components/GlobalSearch.tsx");
    assert.match(src, /run\(g\.tourStepId, "explain"\)/);
    assert.match(src, /run\(g\.selfStepId, "doIt"\)/);
    assert.match(src, /run\(s\.tourStepId, "explain"\)/);
    assert.match(src, /run\(s\.selfStepId, "doIt"\)/);
    assert.match(src, /navigate\(docRoute\(g\.key\)\)/);
    assert.match(src, /navigate\(docRoute\(g\.key, s\.label\)\)/);
  });
});
