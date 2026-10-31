// test/help-topics.test.mjs — the Help model (scope SCOPE_HELP_TOURS_HOWTO_ARGUS_2026-10-31,
// approved by Brandon 31 Oct 2026): Tour / Self Guided / How To for every topic, the Help
// page, Ask ARGUS's high-level answer with the three ways in, and fix 1 (the welcome
// walk-through, Help and "take a tour" reach the current journeys; the old library is gone).
//
// THE GUARDS, each with its own mutation check below (a deliberately broken copy must be
// caught, so a guard that passes everything is a failing test):
//   1. every Help topic has all three ways in            topicProblems()
//   2. a menu path in a How To exists in the live menu    menuPathProblem() over menuTree()
//   3. the welcome walk-through, Help and "take a tour" reach the journeys
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { HELP_TOPICS, HELP_GROUPS, BASICS_FOR_PRODUCT, FIRST_LOGIN_TOPIC, LEGACY_TOUR_TOPICS, topicAnswer, topicById, topicForTourId, arrowPaths, menuPathProblem, pathWords, updatedWords } from "../src/help/topics.ts";
import { resolveSteps, topicSelfGuided, topicTour } from "../src/journeys/helpTopics.ts";
import { ALL_JOURNEYS } from "../src/journeys/index.ts";
import { menuTree } from "../scripts/gen-help-index.mjs";
import { unsafeHits } from "../scripts/help-safety.mjs";
import { answerHelp, helpWords } from "../src/lib/helpAnswer.ts";
import { ARGUS_INTENTS, matchIntent } from "../src/components/argus/argusIntents.ts";
import { routeLocally } from "../src/lib/askArgus.ts";
import { searchJourneySteps } from "../src/journeys/index.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const INDEX = JSON.parse(read("src/help/helpIndex.json"));
const TREE = menuTree();

/** The scope's 30 topics, by id. */
const SCOPE_TOPICS = [
  "find-your-way-around", "business-profile-brand-kit", "team-roles-agency",
  "spark-basics", "contacts-companies", "first-lead-run", "cold-email-setup", "lead-journey", "call-list", "email-campaign", "newsletter-studio", "pipeline-deals",
  "oliver-basics", "quotes-proposals", "jobs-scheduling", "invoices-getting-paid", "booking-customer-portal",
  "stella-basics", "bank-inbox", "import-statement", "reports-close-month",
  "arion-basics", "design-studio-web-page", "creative-studio-posts", "seo-basics",
  "argus-basics", "ask-argus-projects", "agents-playbook-needs-you",
  "insights-basics", "reading-insights",
];

/** Every string a person reads in a topic, with where it is. */
function topicWords(t) {
  const out = [["title", t.title], ["short", t.short], ["answer", t.answer], ["open", t.open.label], ...t.asks.map((a, i) => [`asks[${i}]`, a])];
  if (t.learn) out.push(["learn", t.learn]);
  t.sections.forEach((s, i) => {
    out.push([`sections[${i}].heading`, s.heading]);
    (s.text || []).forEach((x, j) => out.push([`sections[${i}].text[${j}]`, x]));
    (s.steps || []).forEach((x, j) => out.push([`sections[${i}].steps[${j}]`, x]));
  });
  return out;
}

/** GUARD 1: what is missing from a topic's three ways in (and its answer). */
function topicProblems(t, journeys = ALL_JOURNEYS) {
  const bad = [];
  if (!t.tour.length) bad.push("no Tour steps");
  for (const id of t.tour) if (!resolveSteps([id], journeys).length) bad.push(`Tour step ${id} is not a journey step`);
  if (!topicTour(t, journeys)?.steps.length) bad.push("the Tour has no stops");
  if (!t.selfGuided.length) bad.push("no Self Guided steps");
  for (const id of t.selfGuided) {
    const hit = resolveSteps([id], journeys)[0];
    if (!hit) bad.push(`Self Guided step ${id} is not a journey step`);
    else if (!(hit.step.doIt || []).length) bad.push(`Self Guided step ${id} has no practice steps`);
  }
  if (!topicSelfGuided(t, journeys)?.steps.length) bad.push("the Self Guided walk has no steps");
  const steps = t.sections.flatMap((s) => s.steps || []);
  if (!t.sections.length || steps.length < 3) bad.push("the How To has fewer than three steps");
  if (!(t.minutes >= 1 && t.minutes <= 15)) bad.push(`About ${t.minutes} minutes`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t.updated)) bad.push(`Updated ${t.updated}`);
  if (!t.answer.includes("{path}")) bad.push("the answer does not say where it lives ({path})");
  if (!t.open.route.startsWith("/app/") || !t.open.label.startsWith("Open ")) bad.push("no Open <page>");
  if (t.asks.length < 3) bad.push("fewer than three ways to ask");
  return bad;
}

/** GUARD 2: every menu path a topic names that is not in the live menu. */
function pathProblems(t, tree = TREE) {
  const bad = [];
  const p0 = menuPathProblem(t.path.length > 1 ? t.path : [...t.path, ""].filter(Boolean), tree);
  if (t.path.length > 1 && p0) bad.push(`path: ${p0}`);
  if (t.path.length === 1 && !(t.path[0] in tree)) bad.push(`path: ${t.path[0]} is not a menu root`);
  for (const [where, s] of topicWords(t)) {
    for (const parts of arrowPaths(s)) {
      const why = menuPathProblem(parts, tree);
      if (why) bad.push(`${where}: ${why}`);
    }
  }
  return bad;
}

describe("1. the 30 topics of the scope, three ways in each", () => {
  test("exactly the scope's topics, each once, each in a Help group", () => {
    assert.deepEqual(HELP_TOPICS.map((t) => t.id), SCOPE_TOPICS);
    const groups = new Set(HELP_GROUPS.map((g) => g.key));
    for (const t of HELP_TOPICS) assert.ok(groups.has(t.group), `${t.id}: group ${t.group}`);
    for (const g of HELP_GROUPS) assert.ok(HELP_TOPICS.some((t) => t.group === g.key), `${g.key} has no topic`);
  });
  test("each product's basics overview leads its group", () => {
    for (const [group, id] of [["spark", "spark-basics"], ["oliver", "oliver-basics"], ["stella", "stella-basics"], ["arion", "arion-basics"], ["argus", "argus-basics"], ["insights", "insights-basics"]]) {
      assert.equal(HELP_TOPICS.find((t) => t.group === group).id, id);
    }
  });
  test("GUARD 1: every topic has a Tour, a Self Guided walk and a How To", () => {
    const bad = HELP_TOPICS.flatMap((t) => topicProblems(t).map((p) => `${t.id}: ${p}`));
    assert.deepEqual(bad, []);
  });
  test("GUARD 1, mutation: a topic with no practice step, a stray tour id or an empty How To is caught", () => {
    const t = topicById("email-campaign");
    assert.deepEqual(topicProblems(t), []);
    assert.ok(topicProblems({ ...t, selfGuided: ["spark.spark_lists"] }).some((p) => /no practice steps/.test(p)), "a step with no doIt is not Self Guided");
    assert.ok(topicProblems({ ...t, selfGuided: [] }).length > 0);
    assert.ok(topicProblems({ ...t, tour: ["spark.spark_no_such_page"] }).some((p) => /not a journey step/.test(p)));
    assert.ok(topicProblems({ ...t, sections: [] }).some((p) => /How To/.test(p)));
    // A journey that loses the step's practice takes the Self Guided away: the guard reads the journeys, not the topic file.
    const stripped = ALL_JOURNEYS.map((j) => ({ ...j, steps: j.steps.map((s) => (s.id === "spark.spark_campaigns" ? { ...s, doIt: undefined } : s)) }));
    assert.ok(topicProblems(t, stripped).some((p) => /no practice steps/.test(p)));
  });
  test("the answer says what it is, where it lives and what the page holds (the mockup's own words)", () => {
    assert.equal(
      topicAnswer(topicById("email-campaign")),
      "Email campaigns are your general outreach tool. They live in CRM & Marketing → Outreach → Campaigns. That page lists all your campaigns and is where you create a new one.",
    );
    assert.equal(updatedWords("2026-10-31"), "Oct 31, 2026");
  });
});

describe("2. GUARD 2: every menu path in a How To exists in the live menu", () => {
  test("the menu tree is read from the code (the rail, the gear, the account menu)", () => {
    for (const root of ["CRM & Marketing", "Invoicing & Administration", "Ledger & Reporting", "Digital Presence", "Agents & Automations", "Settings (the gear)", "Account menu (top right)", "Home"]) assert.ok(root in TREE, root);
    assert.ok(TREE["CRM & Marketing"].find((k) => k.label === "Outreach").items.includes("Campaigns"));
    assert.ok(TREE["Account menu (top right)"].some((k) => k.label === "Help"), "the account menu's Help");
  });
  test("every topic's path and every arrow path in its words", () => {
    const bad = HELP_TOPICS.flatMap((t) => pathProblems(t).map((p) => `${t.id} ${p}`));
    assert.deepEqual(bad, []);
  });
  test("mutation: a renamed page, a wrong group or an unknown root is caught", () => {
    assert.equal(menuPathProblem(["Open CRM & Marketing", "Outreach", "Campaigns, then click + New campaign."], TREE), null);
    assert.match(menuPathProblem(["Open CRM & Marketing", "Outreach", "Campaign list"], TREE), /not a page/);
    assert.match(menuPathProblem(["Open CRM & Marketing", "Marketing", "Campaigns"], TREE), /not a group or page/);
    assert.match(menuPathProblem(["Open Marketing Hub", "Outreach", "Campaigns"], TREE), /menu root/);
    assert.equal(menuPathProblem(["Settings (the gear)", "SPARK", "Senders"], TREE), null);
    assert.match(menuPathProblem(["Settings (the gear)", "SPARK", "Sender Setup"], TREE), /not a page/);
    const t = topicById("email-campaign");
    const broken = { ...t, sections: [{ heading: "Steps", steps: ["Open CRM & Marketing → Outreach → Email Blasts."] }] };
    assert.equal(pathProblems(broken).length, 1);
    assert.equal(pathProblems({ ...t, path: ["CRM & Marketing", "Outreach", "Blasts"] }).length, 1);
  });
  test("arrow paths are read whole: a gear path's brackets do not split it", () => {
    assert.deepEqual(arrowPaths("No sender yet? Set one up under Settings (the gear) → SPARK → Senders."), [["Set one up under Settings (the gear)", "SPARK", "Senders."]]);
  });
});

describe("3. the words", () => {
  test("plain words: no tenant, no stage, no vendor, no dollar figure, no person, American spelling", () => {
    const bad = [];
    for (const t of HELP_TOPICS) for (const [where, s] of topicWords(t)) for (const h of unsafeHits(s)) bad.push(`${t.id} ${where}: ${h.why} ("${h.match}")`);
    assert.deepEqual(bad, []);
  });
  test("where real money moves the How To stops before the button (it says so)", () => {
    for (const id of ["invoices-getting-paid", "cold-email-setup", "bank-inbox"]) {
      const text = topicWords(topicById(id)).map(([, s]) => s).join(" ");
      assert.match(text, /real money|charges|charge|money|payment|bank's own/i, id);
    }
  });
});

describe("4. Ask ARGUS answers each topic at a high level, with the three ways in", () => {
  test("every topic is in the help index as a topic, with its answer and its page", () => {
    for (const t of HELP_TOPICS) {
      const e = INDEX.entries.find((x) => x.id === `topic:${t.id}`);
      assert.ok(e, t.id);
      assert.equal(e.kind, "topic");
      assert.equal(e.topic, t.id);
      assert.equal(e.answer, topicAnswer(t));
      assert.equal(e.route, t.open.route);
      assert.deepEqual(e.path, [...t.path]);
    }
  });
  test("each topic is the answer to the way it is first asked", () => {
    const bad = [];
    for (const t of HELP_TOPICS) {
      const r = answerHelp(t.asks[0], INDEX, null);
      if (r.kind === "none" || r.cards[0].topic !== t.id) bad.push(`${t.id}: "${t.asks[0]}" -> ${r.kind === "none" ? "nothing" : r.cards[0].id}`);
    }
    assert.deepEqual(bad, []);
  });
  test("the audit's wrong top answers now land on their topic", () => {
    const want = {
      "how do I send my first email campaign": "email-campaign",
      "how do I add a customer in oliver": "oliver-basics",
      "where are my scores": "insights-basics",
      "how do I read my insights": "reading-insights",
      "how do I build a web page": "design-studio-web-page",
      "how do I improve my seo": "seo-basics",
      "upload a statement pdf": "import-statement",
      "how do I give my agency access": "team-roles-agency",
      "what is the lead journey": "lead-journey",
      "how do I start a project": "ask-argus-projects",
      "how do I find my way around": "find-your-way-around",
    };
    const bad = [];
    for (const [q, id] of Object.entries(want)) {
      const r = answerHelp(q, INDEX, null);
      if (r.kind === "none" || r.cards[0].topic !== id) bad.push(`"${q}" -> ${r.kind === "none" ? "nothing" : r.cards[0].id} (want ${id})`);
    }
    assert.deepEqual(bad, []);
  });
  test("the mockup's question: the high-level answer, no step list, and the card carries the topic", () => {
    const r = answerHelp("How do I create an email campaign?", INDEX, null);
    assert.equal(r.kind, "one");
    assert.equal(r.cards[0].topic, "email-campaign");
    assert.equal(helpWords(r), topicAnswer(topicById("email-campaign")));
  });
  test("the answer's buttons are Tour | Self Guided | How To | Open <page>", () => {
    const parts = read("src/components/argus/HelpAnswerParts.tsx");
    for (const hook of ["data-help-topic-tour", "data-help-topic-self", "data-help-topic-howto", "data-help-open"]) assert.ok(parts.includes(hook), hook);
    assert.match(parts, /onTopic\(topic\.id, "tour"\)/);
    assert.match(parts, /onTopic\(topic\.id, "self"\)/);
    assert.match(parts, /to=\{howToRoute\(topic\.id\)\}/);
    assert.match(parts, /\{topic\.open\.label\}/);
    assert.match(parts, /\{topicLearnLine\(topic\)\}/);
  });
});

describe("5. GUARD 3: the welcome walk-through, Help and \"take a tour\" reach the journeys", () => {
  test("the old library and the three hand-written tours are deleted, not left behind", () => {
    for (const f of ["src/components/walkthroughs/walkthroughRegistry.ts", "src/components/walkthroughs/WalkthroughRunner.tsx", "src/components/derivedTours.ts", "src/components/walkthroughs/interactiveFlows.ts", "src/pages/settings/SettingsTutorialsPage.tsx"]) {
      assert.equal(existsSync(path.join(ROOT, f)), false, f);
    }
    const tour = read("src/components/GuidedTour.tsx");
    assert.doesNotMatch(tour, /QUICK_TOUR|ALL_TOURS|buildAllDerivedTours/);
    for (const f of ["src/components/argus/AskArgusPanel.tsx", "src/pages/argus/AskArgusPage.tsx", "src/pages/help/HelpPage.tsx", "src/components/command/UnifiedSetupCard.tsx", "src/pages/spark/SparkOverviewPage.tsx"]) {
      const code = read(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
      assert.doesNotMatch(code, /walkthroughRegistry|WalkthroughRunner|ALL_TOURS|QUICK_TOUR/, f);
    }
  });
  test("the welcome walk-through plays find your way around, then each bought product's basics Tour", () => {
    const card = read("src/components/command/UnifiedSetupCard.tsx");
    assert.match(card, /launchHelpQueue\(queue\)/);
    assert.match(card, /const queue = \[FIRST_LOGIN_TOPIC, \.\.\./);
    assert.match(card, /if \(!welcomeWalkthroughOn\) return;/, "the person's switch still gates it");
    for (const id of [FIRST_LOGIN_TOPIC, ...Object.values(BASICS_FOR_PRODUCT)]) assert.ok(topicTour(topicById(id))?.steps.length, id);
  });
  test("the runner host plays a topic's Tour and Self Guided from the journeys, and a queue in turn", () => {
    const host = read("src/components/GuidedTourLauncher.tsx");
    assert.match(host, /topicTour\(t, js, k\)/);
    assert.match(host, /topicSelfGuided\(t, js, k\)/);
    assert.match(host, /if \(how === "finish"\) window\.setTimeout\(nextInQueue, 0\);\s*else queue\.current = \[\];/, "Skip ends the welcome queue");
    assert.match(host, /to="\/app\/help"[\s\S]{0,80}data-tour="header-help"/, "the header ? opens Help");
  });
  test("the Help page lists every group's topics with Tour, Self Guided and How To", () => {
    const page = read("src/pages/help/HelpPage.tsx");
    assert.match(page, /HELP_GROUPS\.map\(\(g\) => \(\{ \.\.\.g, topics: topicsInGroup\(g\.key\) \}\)\)/);
    assert.match(page, /onClick=\{\(\) => launchHelpTopic\(topic\.id, "tour"\)\}/);
    assert.match(page, /onClick=\{\(\) => launchHelpTopic\(topic\.id, "self"\)\}/);
    assert.match(page, /to=\{howToRoute\(topic\.id\)\}/);
    assert.match(read("src/pages/help/HowToPage.tsx"), /Take the Tour[\s\S]*Do it Self Guided/);
  });
  test("every ARGUS tour intent is a topic with a Tour; take a tour and tour STELLA work", () => {
    for (const i of ARGUS_INTENTS.filter((x) => x.tour)) assert.ok(topicTour(topicById(i.tour))?.steps.length, `${i.id} -> ${i.tour}`);
    assert.equal(matchIntent("Take a tour of the platform").intent?.tour, "find-your-way-around");
    assert.equal(matchIntent("take a tour of stella").intent?.tour, "stella-basics");
    assert.equal(matchIntent("tour spark").intent?.tour, "spark-basics");
    const deps = { matchIntent, searchSteps: searchJourneySteps, help: { index: INDEX, features: null, flowNames: [] } };
    for (const [q, id] of [["Take a tour of the platform", "find-your-way-around"], ["tour stella", "stella-basics"]]) {
      const r = routeLocally(q, false, deps);
      assert.equal(r.kind, "answer", q);
      assert.equal(r.message.tourId, id, q);
      assert.equal(r.message.pages?.[0]?.topic, id, `${q}: the answer shows the topic's three ways in`);
    }
  });
  test("chats that still carry an old tour id open its topic", () => {
    for (const [old, id] of Object.entries(LEGACY_TOUR_TOPICS)) assert.equal(topicForTourId(old)?.id, id);
    assert.equal(topicForTourId("email-campaign")?.id, "email-campaign");
    assert.equal(topicForTourId("no_such_tour"), null);
  });
  test("mutation: a tour intent naming something that is not a topic is caught", () => {
    assert.equal(topicTour(topicById("oliver_full_v1") || { tour: [] }) , null);
  });
});

describe("6. the find your way around tour (fix 5)", () => {
  test("it stops at the rail, the menu, the account menu, the gear, Help and Ask ARGUS, and each hook is on screen", () => {
    const t = topicTour(topicById("find-your-way-around"));
    const sel = t.steps.map((s) => s.targetSelector).filter(Boolean);
    for (const hook of ["left-rail", "sub-nav", "account-menu", "settings-gear", "header-help", "ask-argus-bubble"]) assert.ok(sel.includes(`[data-tour="${hook}"]`), hook);
    const hooks = [read("src/components/IconRail.tsx"), read("src/components/SubNav.tsx"), read("src/components/AccountMenu.tsx"), read("src/components/GuidedTourLauncher.tsx"), read("src/components/argus/ArgusChatbot.tsx"), read("src/components/argus/AskArgusPanel.tsx"), read("src/pages/help/HelpPage.tsx")].join("\n");
    for (const hook of ["left-rail", "sub-nav", "account-menu", "account-menu-list", "settings-gear", "header-help", "ask-argus-bubble", "ask-argus-panel", "help-topics"]) assert.ok(hooks.includes(`data-tour="${hook}"`), hook);
  });
  test("its Self Guided half only opens things: no input, nothing saved", () => {
    const f = topicSelfGuided(topicById("find-your-way-around"));
    assert.ok(f.steps.every((s) => s.advance === "click" || s.advance === "next"));
  });
});
