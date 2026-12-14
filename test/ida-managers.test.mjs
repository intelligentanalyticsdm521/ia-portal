// test/ida-managers.test.mjs - IDA as your manager, the Portal (approved by Brandon 16 Nov 2026:
// walks/MOCKUP_IDA_MANAGER_BY_PLAN_2026-11-16 section 3b and questions 3, 13, 15, 17, 18; his rule: the
// proactive plans are Business and up).
//
// MUTATION CHECKS (broken on purpose, seen red, restored):
//   M1 a fifth tab added to PLAN_TABS                            -> "four buttons, nothing more" RED
//   M2 a manager's role page draws the job tabs                   -> "the manager keeps only its banner" RED
//   M3 a manager's card drawn before the server has its role       -> "parity: no card before migration 192" RED
//   M4 (17 Nov 2026) a name typed into managers.ts instead of read from lib/managerNames.ts, or the Business words
//      back in proLine -> "the names come from the one table" / "the page's words" RED
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  MANAGERS, PLAN_TABS, MANAGER_WORDS, idaManagersFlag, managerOfRole, managerOfPage, planTabFrom, quarterLine, dollars, sourceTag, waitingCount, planSections,
} from "../src/lib/managers.ts";
import { ROLES, MANAGER_ROLE_DEFS, roleCards } from "../src/lib/team.ts";
import { ROLE_NAV, MANAGER_NAV, roleNavOf } from "../src/lib/agentNav.ts";
import { HELP_TOPICS } from "../src/help/topics.ts";
import { MANAGER_NAMES } from "../src/lib/managerNames.ts";
import { SERVICE_CATALOG } from "../src/config/serviceCatalog.ts";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("the four managers and their plan pages (question 18): the catalog's keys, no ARGUS manager", () => {
  // 17 Nov 2026 (Brandon): the names and plan titles come from ONE table, src/lib/managerNames.ts.
  assert.deepEqual(MANAGERS.map((m) => [m.role, m.feature, m.page, m.plan]), [
    ["arion.manager", "arion_manager", "arion_ia_insights_presence_plan", "Digital Brand Strategy"],
    ["spark.manager", "spark_manager", "spark_ia_insights_growth_plan", "Growth Strategy"],
    ["oliver.manager", "oliver_manager", "oliver_ia_insights_office_plan", "Operations Strategy"],
    ["stella.manager", "stella_manager", "stella_ia_insights_books_plan", "Financial Strategy"],
  ]);
  assert.equal(managerOfPage("spark_ia_insights_growth_plan").name, "Growth Manager");
  assert.equal(managerOfRole("arion.manager").name, "Digital Brand Manager");
  assert.equal(managerOfRole("oliver.manager").starter, "Plan my office week");
  assert.equal(MANAGERS.find((m) => m.kind === "stella").state, "soon");
  const keys = JSON.parse(read("test/fixtures/feature-keys.json")).keys;
  for (const m of MANAGERS) for (const k of [m.feature, m.page]) assert.ok(keys.includes(k), `${k} is a catalog key`);
});

test("four buttons across the top, nothing more (question 17) (M1)", () => {
  // The Strategic Business Plan (approved 17 Nov 2026, question 6 A): Report | Strategy | Adjustments | Needs you, Report
  // first; still four buttons, nothing dropped (Results is inside Report, Plan is Strategy; old links land there).
  assert.deepEqual(PLAN_TABS.map((t) => t.label), ["Report", "Strategy", "Adjustments", "Needs you"]);
  assert.equal(planTabFrom("adjustments"), "adjustments");
  assert.equal(planTabFrom(null), "report", "Report opens first");
  assert.equal(planTabFrom("plan"), "strategy");
  assert.equal(planTabFrom("results"), "report");
  assert.equal(planTabFrom("history"), "report", "no History tab: history is the Year and Quarter");
});

test("the quarter line and the page's words (the mockup's)", () => {
  assert.equal(quarterLine({ label: "Q4 2026", when: "this", start: "2026-10-05", end: "2027-01-03", weeks: 13 }, { weekOf: 8, version: 4 }), "Q4 2026 · this quarter · Mon 5 Oct to Sun 3 Jan · week 8 of 13 · version 4");
  assert.equal(dollars(120000), "$1,200");
  assert.equal(dollars(null), "not set");
  assert.deepEqual([sourceTag("your_data"), sourceTag("you_said"), sourceTag("playbook"), sourceTag("x")], ["Your data", "You said", "Playbook", null]);
  assert.equal(waitingCount([{ answerable: true, answer: null }, { answerable: true, answer: "approved" }, { answerable: false }]), 1);
  assert.deepEqual(planSections("## Getting paid\nNet 15\n\n## Quotes\nDay 3"), [{ heading: "Getting paid", text: "Net 15" }, { heading: "Quotes", text: "Day 3" }]);
  assert.equal(MANAGER_WORDS.proLine(MANAGERS[2]), "The Operations Manager comes with IDA Ultra: a Business plan, or the IDA Ultra upgrade. Without it, IDA does the jobs you switch on.");
  for (const w of [...Object.values(MANAGER_WORDS).filter((v) => typeof v === "string"), ...MANAGERS.map((m) => MANAGER_WORDS.agentsCard(m))]) {
    assert.doesNotMatch(w, /—|–|tenant|credits/i, w);
  }
});

test("the switch: VITE_IDA_MANAGERS off by default; each Insights menu has its plan row (its catalog row locks it on Pro)", () => {
  assert.equal(idaManagersFlag({}), false);
  assert.equal(idaManagersFlag({ VITE_IDA_MANAGERS: "1" }), true);
  const nav = read("src/components/SubNav.tsx");
  // review/1125 (18 Nov 2026): STELLA's row is the Profit Analyst's page (approved 17 Nov 2026) on the Books plan's key.
  // Every label is the one table's (src/lib/managerNames.ts).
  for (const m of MANAGERS) assert.ok(nav.includes(`{ key: "${m.page}", label: MANAGER_NAMES.${m.kind}.plan, route: "/app/services/${m.page}" }`), `${m.page} row`);
  assert.ok(!/label: "Profit plan"/.test(nav), "no copy of STELLA's plan name");
  const router = read("src/pages/ServiceRouter.tsx");
  // The Strategic Business Plan (approved 17 Nov 2026): all four, STELLA's Financial Strategy too, are the managers' page.
  for (const m of MANAGERS) assert.match(router, new RegExp(`case '${m.page}': [a-z]+Page = <ManagerPlanPage`), `${m.page} has its page`);
});

test("Gate D parity: every role and menu row is as before; the manager's card is first once the server has its role, never before (M3)", () => {
  const before = ["arion.seo", "arion.social", "arion.blog", "arion.reviews", "arion.paid_social", "arion.sem", "spark.bulk", "spark.promotions", "oliver.outreach", "oliver.assistant", "oliver.scheduling", "stella.accounting", "stella.database", "argus.research"];
  assert.deepEqual(ROLES.map((r) => r.key), before);
  const navBefore = ["arion.social", "arion.blog", "arion.reviews", "arion.seo", "arion.paid_social", "arion.sem", "spark.bulk", "spark.promotions", "oliver.outreach", "oliver.scheduling", "oliver.assistant", "argus.research"];
  assert.deepEqual(ROLE_NAV.map((r) => r.role), navBefore, "no menu row added");
  assert.deepEqual(MANAGER_NAV.map((r) => r.role), MANAGER_ROLE_DEFS.map((r) => r.key));
  assert.equal(roleNavOf("oliver.manager").short, "Operations Manager", "its page opens by ?role= from its card");
  const job = (k) => ({ job_key: k, employee_key: k.split(".")[0], display_name: "", description_plain: "", state: "live" });
  const without = roleCards("oliver", [job("oliver.outreach")]);
  assert.ok(!without.some((c) => c.key === "oliver.manager"), "before migration 192 no manager card");
  const withIt = roleCards("oliver", [job("oliver.manager"), job("oliver.outreach")]);
  assert.equal(withIt[0].key, "oliver.manager", "first on the agent's card (question 3)");
  assert.deepEqual(withIt.slice(1).map((c) => c.key), without.map((c) => c.key), "every other card as before");
});

test("a manager's page under Agents keeps only its banner; every other role keeps its tabs (M2)", () => {
  const page = read("src/pages/argus/ArgusAgentPage.tsx");
  assert.match(page, /const manager = managerOfRole\(roleKey\);\s*\n\s*const tabsShown = !manager;/);
  assert.match(page, /\{tabsShown && <div className="mb-4 flex flex-wrap gap-2" role="tablist">/);
  const tabBlocks = page.match(/\{!loading && (?:!loadError && )?(?:tabsShown && )?tab === "/g) || [];
  assert.ok(tabBlocks.length >= 6);
  assert.ok(tabBlocks.every((b) => b.includes("tabsShown")), "every tab panel is a job's, never a manager's");
});

test("Gate B: a How To per manager, Let IDA manage your <area>, each with its Tour and Self Guided stop in the page's walkthrough", () => {
  const titles = HELP_TOPICS.filter((t) => /^manage-/.test(t.id)).map((t) => t.title).sort();
  // STELLA's How To ships with the STELLA agent (question 11), with its menu row.
  assert.deepEqual(titles, ["Let IDA manage your digital presence", "Let IDA manage your growth", "Let IDA manage your office"]);
  const content = ["sparkPages", "oliverPages", "arionPages"].map((f) => read(`src/journeys/content/${f}.ts`)).join("\n");
  for (const t of HELP_TOPICS.filter((x) => /^manage-/.test(x.id))) {
    const key = t.tour[0].split(".")[1];
    // 7 Dec 2026: a strategy row's words are the plan screen's (journeys/content/planTabsContent.ts).
    assert.match(content, new RegExp(`\\n  ${key}: (\\{|planTabsPageContent\\(|strategyRowContent\\()`), `${key} has its walkthrough words`); // 8 Dec 2026: strategyRowContent follows VITE_SBP_TABS
    assert.deepEqual(t.selfGuided, t.tour);
    for (const s of t.sections) for (const line of [...(s.text || []), ...(s.steps || [])]) assert.doesNotMatch(line, /—|–|tenant|credits/i, line);
  }
  const index = read("src/help/helpIndex.json");
  for (const m of MANAGERS.filter((x) => x.state === "live")) assert.ok(index.includes(m.page), `the help index knows ${m.page}`);
  assert.match(read("src/help/howto/agents-playbook-needs-you.ts"), /each agent's card starts with its manager/);
});

test("Home: one line per manager, from the same Needs you list (question 13)", () => {
  const sum = read("src/components/argus/do/ArgusDailySummary.tsx");
  assert.match(sum, /<ManagerMorningLines \/>/);
  const lines = read("src/components/argus/do/ManagerMorningLines.tsx");
  assert.match(lines, /if \(!IDA_MANAGERS_ENABLED \|\| !ready\) return;/);
  assert.match(lines, /\/api\/v1\/il\/managers/);
  assert.match(lines, /\?tab=needs-you/);
});

test("the plan chat: Talk it through with IDA opens Ask IDA with the product's starter", () => {
  const page = read("src/pages/insights/ManagerPlanPage.tsx");
  assert.match(page, /openAskArgus\(\{ newChat: true, message: m\.starter \}\)/);
  // review/1117 (16 Nov 2026): the socials branch's starter effect (D-MANAGER-STARTER-GOES-FREE-PATH): with IDA's doing chat
  // on, the starter goes to IDA's chat (where the plan tools are); else the free chat answers it.
  const panel = read("src/components/argus/AskArgusPanel.tsx");
  assert.ok(panel.includes("const starter = takeStarter();"));
  assert.ok(panel.includes("if (doOn && !recommendationAsked(starter)) setAutoAsk({ n: newChatAsk, text: starter });")) // 13 Dec: a recommendation's why stays in the free chat;
  assert.ok(read("src/lib/askArgusOpen.ts").includes("export function takeStarter(): string | null {"));
});

// 17 Nov 2026 (Brandon): "let's change the name of the digital presence manager to digital brand manager"; SPARK's is
// the Growth Manager; the managers are IDA Ultra only. Every name and plan title is the one table's.
test("the names come from the one table, lib/managerNames.ts, everywhere the Portal draws them (M4)", () => {
  assert.deepEqual(MANAGER_NAMES, {
    arion: { name: "Digital Brand Manager", plan: "Digital Brand Strategy" },
    spark: { name: "Growth Manager", plan: "Growth Strategy" },
    oliver: { name: "Operations Manager", plan: "Operations Strategy" },
    stella: { name: "Finance Manager", plan: "Financial Strategy" },
  });
  for (const m of MANAGERS) {
    assert.equal(m.name, MANAGER_NAMES[m.kind].name, m.kind);
    assert.equal(m.plan, MANAGER_NAMES[m.kind].plan, m.kind);
    assert.equal(m.path.at(-1), m.plan, `${m.kind}: the menu path ends at the plan title`);
    assert.equal(MANAGER_ROLE_DEFS.find((r) => r.key === m.role).name, m.name, `${m.role} on the Team page`);
    assert.equal(MANAGER_NAV.find((r) => r.role === m.role).short, m.name, `${m.role} in the Agents menu`);
    assert.equal(SERVICE_CATALOG.find((s) => s.key === m.page)?.displayName, m.plan, `${m.page} in the service catalog`);
    assert.match(MANAGER_ROLE_DEFS.find((r) => r.key === m.role).line, /Comes with IDA Ultra\.$/, `${m.role}: the gate is IDA Ultra`);
  }
  // No hand-typed name: the files that draw them import the table.
  for (const f of ["src/lib/managers.ts", "src/lib/team.ts", "src/lib/agentNav.ts", "src/config/serviceCatalog.ts", "src/components/SubNav.tsx",
    "src/help/howto/manage-digital-presence.ts", "src/help/howto/manage-growth.ts", "src/help/howto/manage-office.ts"]) {
    const t = read(f);
    for (const n of Object.values(MANAGER_NAMES)) {
      assert.ok(!t.includes(`"${n.name}"`) && !t.includes(`'${n.name}'`), `${f} types "${n.name}" by hand`);
      assert.ok(!t.includes(`"${n.plan}"`) && !t.includes(`'${n.plan}'`), `${f} types "${n.plan}" by hand`);
    }
    assert.doesNotMatch(t, /Growth Strategist|Growth Analyst|Digital presence manager|Books manager|Books plan/, f);
  }
  const topics = JSON.stringify(HELP_TOPICS.filter((t) => /^manage-|agents-playbook|growth-scorecard/.test(t.id)));
  assert.doesNotMatch(topics, /Growth Strategist plan|Digital presence manager|Books manager|\(Business\)|comes with [A-Z]+ Business/);
  assert.match(topics, /Digital Brand Manager \(IDA Ultra\)/);
  assert.match(topics, /Growth Manager \(IDA Ultra\)/);
});
