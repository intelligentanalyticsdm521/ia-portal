// test/ida-managers.test.mjs - IDA as your manager, the Portal (approved by Brandon 16 Nov 2026:
// walks/MOCKUP_IDA_MANAGER_BY_PLAN_2026-11-16 section 3b and questions 3, 13, 15, 17, 18; his rule: the
// proactive plans are Business and up).
//
// MUTATION CHECKS (broken on purpose, seen red, restored):
//   M1 a fifth tab added to PLAN_TABS                            -> "four buttons, nothing more" RED
//   M2 a manager's role page draws the job tabs                   -> "the manager keeps only its banner" RED
//   M3 a manager's card drawn before the server has its role       -> "parity: no card before migration 192" RED
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  MANAGERS, PLAN_TABS, MANAGER_WORDS, idaManagersFlag, managerOfRole, managerOfPage, planTabFrom, quarterLine, dollars, sourceTag, waitingCount, planSections,
} from "../src/lib/managers.ts";
import { ROLES, MANAGER_ROLE_DEFS, roleCards } from "../src/lib/team.ts";
import { ROLE_NAV, MANAGER_NAV, roleNavOf } from "../src/lib/agentNav.ts";
import { HELP_TOPICS } from "../src/help/topics.ts";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("the four managers and their plan pages (question 18): the catalog's keys, no ARGUS manager", () => {
  assert.deepEqual(MANAGERS.map((m) => [m.role, m.feature, m.page, m.plan]), [
    ["arion.manager", "arion_manager", "arion_ia_insights_presence_plan", "Digital presence plan"],
    ["spark.manager", "spark_manager", "spark_ia_insights_growth_plan", "Growth plan"],
    ["oliver.manager", "oliver_manager", "oliver_ia_insights_office_plan", "Office plan"],
    // 17 Nov 2026: STELLA's page is IDA Ultra's Profit plan (the planned Books plan row, same key; pages/stella/ProfitPlanPage).
    ["stella.manager", "stella_manager", "stella_ia_insights_books_plan", "Profit plan"],
  ]);
  assert.equal(managerOfPage("spark_ia_insights_growth_plan").name, "Growth manager");
  assert.equal(managerOfRole("oliver.manager").starter, "Plan my office week");
  assert.equal(MANAGERS.find((m) => m.kind === "stella").state, "soon");
  const keys = JSON.parse(read("test/fixtures/feature-keys.json")).keys;
  for (const m of MANAGERS) for (const k of [m.feature, m.page]) assert.ok(keys.includes(k), `${k} is a catalog key`);
});

test("four buttons across the top, nothing more (question 17) (M1)", () => {
  assert.deepEqual(PLAN_TABS.map((t) => t.label), ["Plan", "Results", "Adjustments", "Needs you"]);
  assert.equal(planTabFrom("adjustments"), "adjustments");
  assert.equal(planTabFrom("history"), "plan", "no History tab: history is the Year and Quarter");
});

test("the quarter line and the page's words (the mockup's)", () => {
  assert.equal(quarterLine({ label: "Q4 2026", when: "this", start: "2026-10-05", end: "2027-01-03", weeks: 13 }, { weekOf: 8, version: 4 }), "Q4 2026 · this quarter · Mon 5 Oct to Sun 3 Jan · week 8 of 13 · plan version 4");
  assert.equal(dollars(120000), "$1,200");
  assert.equal(dollars(null), "not set");
  assert.deepEqual([sourceTag("your_data"), sourceTag("you_said"), sourceTag("playbook"), sourceTag("x")], ["Your data", "You said", "Playbook", null]);
  assert.equal(waitingCount([{ answerable: true, answer: null }, { answerable: true, answer: "approved" }, { answerable: false }]), 1);
  assert.deepEqual(planSections("## Getting paid\nNet 15\n\n## Quotes\nDay 3"), [{ heading: "Getting paid", text: "Net 15" }, { heading: "Quotes", text: "Day 3" }]);
  assert.equal(MANAGER_WORDS.proLine(MANAGERS[2]), "The Office manager comes with OLIVER Business. On Pro, IDA does the jobs you switch on.");
  for (const w of [...Object.values(MANAGER_WORDS).filter((v) => typeof v === "string"), ...MANAGERS.map((m) => MANAGER_WORDS.agentsCard(m))]) {
    assert.doesNotMatch(w, /—|–|tenant|credits/i, w);
  }
});

test("the switch: VITE_IDA_MANAGERS off by default; each Insights menu has its plan row (its catalog row locks it on Pro)", () => {
  assert.equal(idaManagersFlag({}), false);
  assert.equal(idaManagersFlag({ VITE_IDA_MANAGERS: "1" }), true);
  const nav = read("src/components/SubNav.tsx");
  // STELLA's row is the Profit plan (IDA Ultra's Profit Analyst, approved 17 Nov 2026) on the Books plan's key: its own page.
  for (const m of MANAGERS) assert.ok(nav.includes(`{ key: "${m.page}", label: "${m.plan}", route: "/app/services/${m.page}" }`), `${m.page} row`);
  const router = read("src/pages/ServiceRouter.tsx");
  for (const m of MANAGERS.filter((x) => x.kind !== "stella")) assert.match(router, new RegExp(`case '${m.page}': [a-z]+Page = <ManagerPlanPage`), `${m.page} has its page`);
  assert.match(router, /case 'stella_ia_insights_books_plan': stellaPage = <ProfitPlanPage \/>;/, "the Profit plan has its page");
});

test("Gate D parity: every role and menu row is as before; the manager's card is first once the server has its role, never before (M3)", () => {
  const before = ["arion.seo", "arion.social", "arion.blog", "arion.reviews", "arion.paid_social", "arion.sem", "spark.bulk", "spark.promotions", "oliver.outreach", "oliver.assistant", "oliver.scheduling", "stella.accounting", "stella.database", "argus.research"];
  assert.deepEqual(ROLES.map((r) => r.key), before);
  const navBefore = ["arion.social", "arion.blog", "arion.reviews", "arion.seo", "arion.paid_social", "arion.sem", "spark.bulk", "spark.promotions", "oliver.outreach", "oliver.scheduling", "oliver.assistant", "argus.research"];
  assert.deepEqual(ROLE_NAV.map((r) => r.role), navBefore, "no menu row added");
  assert.deepEqual(MANAGER_NAV.map((r) => r.role), MANAGER_ROLE_DEFS.map((r) => r.key));
  assert.equal(roleNavOf("oliver.manager").short, "Office manager", "its page opens by ?role= from its card");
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
    assert.match(content, new RegExp(`\\n  ${key}: \\{`), `${key} has its walkthrough words`);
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
  assert.ok(panel.includes("if (doOn) setAutoAsk({ n: newChatAsk, text: starter });"));
  assert.ok(read("src/lib/askArgusOpen.ts").includes("export function takeStarter(): string | null {"));
});
