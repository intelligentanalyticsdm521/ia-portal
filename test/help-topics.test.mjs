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
import { atRoute } from "../src/lib/routeMatch.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const INDEX = JSON.parse(read("src/help/helpIndex.json"));
const TREE = menuTree();

/** The scope's topics, by id (1 Nov 2026: cold-email-setup, lead-journey and call-list became set-up-lead-gen; 2 Nov 2026: sales-addon joined; 6 Nov 2026: ai-website-build joined (ai-website-in-minutes folded into it 7 Nov), ask-argus-do-it and argus-permissions joined, the website interview scope; 9 Nov 2026: what-reaches-your-phone joined, Runs itself; 11 Nov 2026: install-the-app joined, IDA apps; 12 Nov 2026: site-migration joined, Bring your current site over; 15 Nov 2026: add-a-website joined, Add another website; website-mega-menu joined, Build a mega menu; 16 Nov 2026: custom-reports joined, IDA Visual Analytics & Custom Reports in FORGE). */
const SCOPE_TOPICS = [
  "find-your-way-around", "home-team" /* 12 Dec 2026: the new Home's five tabs, HOME_TEAM is on in the test runner */, "business-profile-brand-kit", "business-hours" /* 19 Nov 2026: N-IDA-BASIC-NO-BUSINESS-HOURS-HOWTO */, "team-roles-agency", "agency-platform" /* 16 Nov 2026: the agency platform, behind its switch */, "hestia-plans" /* 16 Nov 2026: HESTIA on the pricing page */, "what-reaches-your-phone", "install-the-app", "choose-your-plans" /* 16 Nov 2026: the pricing page */, "plan-limits" /* 16 Nov 2026: 3.9 plan limit screens */, "buy-add-ons" /* 16 Nov 2026: add-ons bought in the app (item 3.8) */,
  // 11 Nov 2026: business groups, phase 1 (the business picker and the group bill).
  "business-group", "switch-businesses" /* 17 Nov 2026: Your businesses, each at its own address */, "several-sign-ins" /* 8 Dec 2026: several sign-ins in one browser */, "group-bill",
  // 17 Nov 2026: a client's Consulting, the approved client mockup's seven topics (CONSULTING_CLIENT_V2 is on in the test runner).
  "consulting-home", "consulting-requests", "consulting-approve", "consulting-projects", "consulting-files", "consulting-forms", "consulting-access",
  // 11 Nov 2026: Ask IDA's group (the approved Ask IDA chat): ask-ida took in ask-argus-projects; ask-argus-do-it moved in.
  // 16 Nov 2026: ida-website-changes joined (PLAN_IDA_WORK 7.6, change your website by asking IDA).
  "ask-ida", "ask-argus-do-it", "ida-website-changes",
  // 18 Nov 2026: the Strategic Business Plan (MOCKUP_STRATEGIC_BUSINESS_PLAN_2026-11-17, approved 17 Nov 2026).
  "strategic-business-plan",
  // 17 Nov 2026: "Your IDA, working in a client's business", Request 1 (approved): the agency's side and the client owner's side.
  "ida-in-client-business", "approve-consultant-work",
  "spark-basics", "contacts-companies", "group-contacts" /* 11 Nov 2026: business groups phase 2 */, "set-up-lead-gen", "first-lead-run", "website-chat" /* 15 Nov 2026: Ask your business, Phase 1 */, "email-campaign", "email-sending-limits" /* 16 Nov 2026: MOCKUP_EMAIL_SENDING_LIMITS */, "newsletter-studio", "landing-page-studio", "pipeline-deals", "sales-addon", "property-maps", "growth-scorecard" /* 16 Nov 2026: PLAN_IDA_WORK 6.2 */, "referrals" /* 16 Nov 2026: PLAN_IDA_WORK 6.4 */, "manage-growth" /* 16 Nov 2026: IDA as your manager */,
  "oliver-basics", "quotes-proposals", "jobs-scheduling", "invoices-getting-paid", "booking-customer-portal", "oliver-app-versions", "staffing-coverage" /* 19 Nov 2026: OLIVER app versions, Your apps and Coverage */, "front-desk" /* 19 Nov 2026: phase 2, the Front Desk version */, "pay-estimate" /* 16 Nov 2026: Pay estimate, OLIVER > Team */, "time-off-requests" /* 7 Dec 2026: STELLA Payroll paid time off, Team > Time off requests (D17 decision 2) */, "manage-office",
  "stella-basics", "move-from-quickbooks" /* 18 Nov 2026: Move from QuickBooks, Ledger > Accounting */, "bank-inbox", "import-statement", "payroll-runs", "stella-payroll" /* 7 Dec 2026: STELLA Payroll, approved mockup (Check dropped, D7) */, "payroll-time-off" /* 7 Dec 2026: STELLA Payroll paid time off, Payroll > Time off (D13, D17) */, "payroll-review" /* 7 Dec 2026: STELLA Payroll plans, Authority's Payroll review (decision 7) */, "crew-pay" /* 7 Dec 2026: the crew app's Pay tab, D5 */, "reports-close-month", "custom-reports", "profit-plan" /* 17 Nov 2026: IDA Ultra's Profit Analyst */,
  // 11 Nov 2026: website-comments, Allow comments (off by default) in Settings > ARION > Publishing.
  "arion-basics", "ai-website-build", "add-a-website", "free-website" /* 16 Nov 2026: ARION Free */, "business-mailboxes" /* 16 Nov 2026: item 7.7 */, "site-migration", "design-studio-web-page", "website-search-data" /* 16 Nov 2026: Studio search builds B1 to B6 */, "website-mega-menu" /* 15 Nov 2026: Build a mega menu */, "website-comments", "website-exclude-my-visits" /* 22 Nov 2026: Exclude this browser from my stats (Settings > ARION > Publishing), its How To + Tour + Self Guided; the scope list follows (D-TESTS-RED-ON-MAIN-1122) */, "creative-studio-posts", "plan-your-social-media" /* 16 Nov 2026: IDA runs your social media */, "drafts-from-your-ai-apps" /* 16 Nov 2026: AI hand-off batches */, "media-studio-logo" /* 16 Nov 2026: Make your logo in Media Studio */, "blog-page", "seo-basics", "google-business-profile" /* 16 Nov 2026: Google Business Profile self-connect */, "manage-digital-presence",
  // 15 Nov 2026: headers-footers joined (MOCKUP_STUDIO_HEADERS_FOOTERS_2026-11-15).
  "headers-footers",
  "argus-basics", "argus-permissions", "connect-your-ai", "integrations-hub" /* 19 Nov 2026: the Integrations hub (approved redesign) */, "ida-learning" /* 16 Nov 2026: IDA Learning, one switch (took in how-ida-learns and help-improve-ida) */, "ida-voice" /* 10 Dec 2026: IDA voice phase 2, Settings > IDA > Voice */, "agents-playbook-needs-you",
  "insights-basics", "reading-insights",
];
// 13 Nov 2026 (rel/hestia-1119, Gate B): HESTIA's seven, group "forge", between ARION and ARGUS as on the rail.
SCOPE_TOPICS.splice(SCOPE_TOPICS.indexOf("argus-basics"), 0,
  "hestia-basics", "hestia-reports", "hestia-programs", "hestia-fundraising", "hestia-grants", "hestia-contacts", "hestia-settings",
  // 19 Nov 2026: FORGE Plan & Pricing on HESTIA (HESTIA > Settings > Plan & Pricing).
  "hestia-change-plan");

/** Every string a person reads in a topic, with where it is. */
function topicWords(t) {
  const out = [["title", t.title], ["short", t.short], ["answer", t.answer], ["open", t.open.label], ...t.asks.map((a, i) => [`asks[${i}]`, a])];
  if (t.learn) out.push(["learn", t.learn]);
  t.sections.forEach((s, i) => {
    out.push([`sections[${i}].heading`, s.heading]);
    (s.text || []).forEach((x, j) => out.push([`sections[${i}].text[${j}]`, x]));
    (s.steps || []).forEach((x, j) => out.push([`sections[${i}].steps[${j}]`, x]));
    (s.asks || []).forEach((x, j) => out.push([`sections[${i}].asks[${j}]`, x]));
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

describe("1. the topics of the scope, three ways in each", () => {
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
    for (const root of ["CRM & Marketing", "Invoicing & Administration", "Ledger & Reporting", "Digital Presence", "Automations & Integrations", "Settings (the gear)", "Account menu (top right)", "Home"]) assert.ok(root in TREE, root);
    assert.ok(TREE["CRM & Marketing"].find((k) => k.label === "Outreach").items.includes("Campaigns"));
    // 1 Nov 2026: the account menu says Tutorials again (the switches); Help is the header's ?.
    assert.ok(TREE["Account menu (top right)"].some((k) => k.label === "Tutorials"), "the account menu's Tutorials");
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
    // asks are what an owner TYPES (never shown): an owner who sees Plaid's bank window asks "what is plaid",
    // so a vendor's name is allowed there and only there (13 Dec 2026; every other rule still applies to asks).
    const typed = (where, h) => /asks\[\d+\]$/.test(where) && /vendor's name/.test(h.why);
    for (const t of HELP_TOPICS) for (const [where, s] of topicWords(t)) for (const h of unsafeHits(s)) if (!typed(where, h)) bad.push(`${t.id} ${where}: ${h.why} ("${h.match}")`);
    assert.deepEqual(bad, []);
  });
  test("where real money moves the How To stops before the button (it says so)", () => {
    for (const id of ["invoices-getting-paid", "set-up-lead-gen", "bank-inbox"]) {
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
      "what is llms.txt": "website-search-data",
      "how do I improve my seo": "seo-basics",
      "upload a statement pdf": "import-statement",
      "how do I give my agency access": "team-roles-agency",
      "what is the lead journey": "set-up-lead-gen",
      "how do I start a project": "ask-ida",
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
  test("the answer's buttons are Tour | Self Guided | Read it | Open <page>", () => {
    const parts = read("src/components/argus/HelpAnswerParts.tsx");
    for (const hook of ["data-help-topic-tour", "data-help-topic-self", "data-help-topic-howto", "data-help-open"]) assert.ok(parts.includes(hook), hook);
    assert.match(parts, /onTopic\(topic\.id, "tour"\)/);
    assert.match(parts, /onTopic\(topic\.id, "self"\)/);
    // 1 Nov 2026: Read it opens the section's How To page (help/helpDocs.ts).
    assert.match(parts, /to=\{readRouteForTopic\(topic\.id\)\}/);
    // 17 Nov 2026: the button is the topic's Open <page> unless the answer's section names its own page (topicOpenOf).
    assert.match(parts, /const open = topicOpenOf\(pg, topic\.open\);/);
    assert.match(parts, /\{open\.label\}/);
    assert.match(parts, /\{topicLearnLine\(topic\)\}/);
  });
});

describe("5. GUARD 3: the welcome walk-through, Help and \"take a tour\" reach the journeys", () => {
  test("the old library and the three hand-written tours are deleted, not left behind", () => {
    // SettingsTutorialsPage.tsx is back (1 Nov 2026) as the switches only; tutorials-setting.test.mjs holds it.
    for (const f of ["src/components/walkthroughs/walkthroughRegistry.ts", "src/components/walkthroughs/WalkthroughRunner.tsx", "src/components/derivedTours.ts", "src/components/walkthroughs/interactiveFlows.ts", "src/pages/settings/WalkthroughsPage.tsx"]) {
      assert.equal(existsSync(path.join(ROOT, f)), false, f);
    }
    const tour = read("src/components/GuidedTour.tsx");
    assert.doesNotMatch(tour, /QUICK_TOUR|ALL_TOURS|buildAllDerivedTours/);
    for (const f of ["src/components/argus/AskArgusPanel.tsx", "src/pages/argus/AskArgusPage.tsx", "src/pages/help/HelpPage.tsx", "src/pages/settings/SettingsTutorialsPage.tsx", "src/components/HelpMenuPanel.tsx", "src/components/command/UnifiedSetupCard.tsx", "src/pages/spark/SparkOverviewPage.tsx"]) {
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
    // 1 Nov 2026: `from` opens a merged topic's old id on its own section (MERGED_TOPICS).
    assert.match(host, /topicTour\(t, js, k, from\)/);
    assert.match(host, /topicSelfGuided\(t, js, k, from\)/);
    assert.match(host, /if \(how === "finish"\) window\.setTimeout\(nextInQueue, 0\);\s*else queue\.current = \[\];/, "Skip ends the welcome queue");
    // 1 Nov 2026: the header ? opens the Help dropdown, not a page (help-tree.test.mjs draws it).
    assert.match(host, /onClick=\{\(\) => setOpen\(\(v\) => !v\)\}\s*data-tour="header-help"/, "the header ? opens the Help dropdown");
    assert.doesNotMatch(host, /to="\/app\/help"/, "the header ? is not a link to a page");
  });
  test("the Help dropdown lists every walkthrough by the rail (help-tree.test.mjs), and an old How To address opens its How To", () => {
    // 1 Nov 2026 (Brandon): the header's Help dropdown lists the left rail's groups and their
    // sections and launches them; the Help page is the How To read-through; the topics stay as
    // Ask ARGUS's answers, and /app/help/<id> opens the section's How To (help/helpDocs.ts).
    const host = read("src/components/GuidedTourLauncher.tsx");
    assert.match(host, /const tree = useHelpTree\(\);/);
    assert.match(host, /launchJourneyStep\(stepId, mode, walk !== g \? "section" : undefined\)/);
    assert.match(read("src/pages/help/HelpPage.tsx"), /const tree = useHelpTree\(\);/);
    assert.match(read("src/pages/help/HowToPage.tsx"), /docRouteForTopic\(tree, topicId\)/);
    assert.match(read("src/pages/help/DocumentationPage.tsx"), /Take the Tour[\s\S]*Do it Self Guided/);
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
    const hooks = [read("src/components/IconRail.tsx"), read("src/components/SubNav.tsx"), read("src/components/AccountMenu.tsx"), read("src/components/GuidedTourLauncher.tsx"), read("src/components/HelpMenuPanel.tsx"), read("src/components/argus/ArgusChatbot.tsx"), read("src/components/argus/AskArgusPanel.tsx")].join("\n");
    for (const hook of ["left-rail", "sub-nav", "account-menu", "account-menu-list", "settings-gear", "header-help", "ask-argus-bubble", "ask-argus-panel", "help-topics"]) assert.ok(hooks.includes(`data-tour="${hook}"`), hook);
  });
  test("its Self Guided half only opens things: no input, nothing saved", () => {
    const f = topicSelfGuided(topicById("find-your-way-around"));
    assert.ok(f.steps.every((s) => s.advance === "click" || s.advance === "next"));
  });
});

describe("7. the ARGUS navigation (SCOPE_ARGUS_NAVIGATION_2026-10-31): the help follows the new menu", () => {
  test("a menu row whose address carries a query is its page when its values are in the address", () => {
    assert.equal(atRoute("/app/services/argus_chat?view=new", "/app/services/argus_chat", "?view=new"), true);
    assert.equal(atRoute("/app/services/argus_chat?view=new", "/app/services/argus_chat", "?view=chats"), false);
    assert.equal(atRoute("/app/services/argus_agent_arion?role=arion.social", "/app/services/argus_agent_arion", "?role=arion.social&tab=plan"), true, "the role page's own tab may be in the address");
    assert.equal(atRoute("/app/services/argus_agent_arion?role=arion.social", "/app/services/argus_agent_arion", "?role=arion.blog"), false);
    assert.equal(atRoute("/app/services/spark_campaigns", "/app/services/spark_campaigns", "?tab=sent"), true);
    assert.equal(atRoute("/app/services/spark_campaigns", "/app/services/spark_lists", ""), false);
  });
  test("the Tour and Self Guided runners wait for the whole address, not only its path", () => {
    const tour = read("src/components/GuidedTour.tsx");
    const self = read("src/components/walkthroughs/InteractiveWalkthroughRunner.tsx");
    assert.doesNotMatch(tour, /location\.pathname !== inferredRoute/);
    assert.doesNotMatch(self, /location\.pathname !== step\.route/);
    assert.match(tour, /!atRoute\(inferredRoute, location\.pathname, location\.search\)/);
    assert.match(self, /!atRoute\(step\.route, location\.pathname, location\.search\)/);
  });
  test("the ARGUS topics' Tours and Self Guided walks open the new rows", () => {
    const routes = (t) => [...new Set(topicTour(t).steps.map((s) => s.route))];
    // 11 Nov 2026: Ask ARGUS and Projects is Ask IDA's How To; its Tour opens anywhere (the bubble), then the full page and Projects.
    // v2 (16 Nov 2026): then Needs you (?view=needs) and How IDA did this (the chats view) before Projects.
    assert.deepEqual(routes(topicById("ask-argus-projects")), [undefined, "/app/services/argus_chat?view=chats", "/app/services/argus_chat?view=needs", "/app/services/argus_chat?view=documents", "/app/services/argus_chat?view=projects"]);
    assert.deepEqual(routes(topicById("agents-playbook-needs-you")), // 11 Nov 2026: Settings > IDA > Agents, then the role page.
    ["/app/services/argus_settings?view=ida&tab=agents", "/app/services/argus_agent_arion?role=arion.social"]);
    assert.ok(topicSelfGuided(topicById("ask-argus-projects")).steps.some((s) => s.route === "/app/services/argus_chat?view=projects"), "its Self Guided ends on Projects");
    assert.equal(topicSelfGuided(topicById("agents-playbook-needs-you")).steps[0].route, "/app/services/argus_agent_arion?role=arion.social");
    const sel = topicTour(topicById("agents-playbook-needs-you")).steps.map((s) => s.targetSelector);
    for (const part of ["how", "learns", "when"]) assert.ok(sel.includes(`[data-banner-part="${part}"]`), part);
    for (const tab of ["needs-you", "plan", "history", "playbook", "learnings", "settings"]) assert.ok(sel.includes(`[data-role-tab="${tab}"]`), tab);
  });
  test("every hook the ARGUS pages' stops point at is on the screen, and the old ones are gone from the help", () => {
    const chat = read("src/pages/argus/AskArgusPage.tsx");
    for (const hook of ["argus-new-chat", "argus-new-project", "argus-chats", "argus-projects-new", "argus-projects-view", "argus-message", "argus-project-name", "argus-project-instructions", "argus-project-save"]) assert.ok(chat.includes(`data-tour="${hook}"`), hook);
    assert.match(read("src/components/argus/team/RoleBanner.tsx"), /data-banner-part=\{data\}/);
    assert.match(read("src/pages/argus/ArgusAgentPage.tsx"), /data-role-tab=\{t\.key\}/);
    const guide = read("src/journeys/content/argusPages.ts");
    for (const old of ["agent-roles", "role-playbook", "role-learnings", "role-plan-next-month", "agent-tab-know", "agent-tab-needs-you"]) assert.equal(guide.includes(`"${old}"`), false, old);
    const words = HELP_TOPICS.filter((t) => t.group === "argus").flatMap((t) => topicWords(t).map(([, s]) => s)).join(" ");
    for (const old of ["What I know", "Agents → ARGUS AI", "Agents → ARION.", "Set up ARION at the top"]) assert.equal(words.includes(old), false, old);
  });
  test("a row that shares its key has its own copy when it has one (journeys/pageGuide.ts)", () => {
    // 11 Nov 2026 (approved Settings > IDA): the role rows are Settings > IDA's.
    const steps = ALL_JOURNEYS.find((j) => j.product === "settings").steps;
    const by = (id) => steps.find((s) => s.id === id);
    // 11 Nov 2026: the chat rows (argus_chat_*) left the ARGUS menu; their copy is Ask IDA's walkthrough.
    assert.equal(by("settings.argus_chat_new"), undefined);
    assert.ok(by("settings.role_arion.social").onPage.length > 0);
    assert.equal(by("settings.role_arion.blog").onPage, undefined, "the page's stops are shown once, on ARION - Social");
    assert.equal(by("settings.role_arion.blog").explain.title, "ARION - Blog");
    assert.ok(by("settings.ida_agents").onPage.length > 0, "Settings > IDA > Agents has its own copy");
  });
  test("mutation: a topic still naming an old ARGUS step is caught", () => {
    const t = topicById("ask-argus-projects");
    assert.deepEqual(topicProblems(t), []);
    assert.ok(topicProblems({ ...t, tour: ["argus.argus_chat"] }).some((p) => /not a journey step/.test(p)));
    assert.ok(topicProblems({ ...topicById("agents-playbook-needs-you"), selfGuided: ["argus.argus_agent_arion"] }).some((p) => /not a journey step/.test(p)));
    assert.ok(topicProblems({ ...topicById("agents-playbook-needs-you"), selfGuided: ["settings.role_arion.blog"] }).some((p) => /no practice steps/.test(p)), "the Blog row has no practice of its own");
    assert.ok(topicProblems({ ...topicById("agents-playbook-needs-you"), selfGuided: ["argus.role_arion.social"] }).some((p) => /not a journey step/.test(p)), "the old ARGUS role step is gone");
  });
});
