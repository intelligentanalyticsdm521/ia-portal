// test/argus-navigation.test.mjs — the ARGUS menu Brandon approved on 31 Oct 2026
// (knowledge-base scopes-and-research/SCOPE_ARGUS_NAVIGATION_2026-10-31.md: "yes,
// build it"). Brandon: "Lets do like AI Projects & Chat. Then put the chats in
// here, maybe add a projects navigation section where they can create new ones,
// remove/archive old ones. Then it should be Agents. That should have like ARION
// - Social, ARION - Blog, etc, right? Then it should follow the same flow as the
// rest of the navigation. I'm not sure why there is the italicized agents and
// workflows."
//
// Each block goes red when that comes apart:
//   1. the sections: collapsible, with an icon and a sectionId, no italic heading;
//      AI Projects and Chat (New chat, Chats, Projects), Agents (Overview, then one
//      row per role), Workflows, Insights
//   2. one row per role, "<PRODUCT> - <short name>", each on its product's agent
//      key (the plan wall and the product gate read what they read before), each
//      with its Needs you count; the rows written out equal lib/agentNav.ts
//   3. the old addresses still land: an agent page with no role opens the role it
//      names (?job=) or the agent's first role, its tab kept; STELLA opens the
//      Overview; argus_chat with no view is the chats
//   4. the row that is open: a row whose address carries a query is open only on
//      its own values
//   5. Projects: archive and restore keep the project, its chats and its place
//
// MUTATIONS RUN (edit -> this file -> restore):
//   M1 SubNav ARGUS_NAV: Agents back to collapsible: false     -> 1 "every ARGUS section is collapsible" RED
//   M2 agentNav agentPageRedirect: ignore ?job=                 -> 3 "an alert's ?job= opens that role" RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { readMenus } from "../scripts/gen-help-index.mjs";
import {
  ROLE_NAV, ROLE_TABS, CHAT_VIEWS, agentPageRedirect, chatViewFrom, chatViewRoute, navRowActive, roleNavLabel, roleNavOf, roleNavRoute,
  roleRoute, roleTabFrom, rolesOf,
} from "../src/lib/agentNav.ts";
import { AGENT_SERVICE_KEY, ROLES } from "../src/lib/team.ts";
import { activeProjects, archiveProject, archivedProjects, createProject, deleteProject, mergeStates, newChat, EMPTY_STATE } from "../src/lib/askArgus.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const subnav = read("src/components/SubNav.tsx");
const MENU = readMenus().argus;
// 11 Nov 2026 (Brandon, approved Settings > IDA: "IDA = AI, platforms = agents"): the Agents section
// (the Overview, then one row per role) moved from ARGUS to Settings > IDA with the same keys,
// addresses and role pages; ARGUS (the rail's Automations) keeps Workflows, Connections and Insights.
const IDA_GROUP = readMenus().settings.groups.find((g) => g.label === "IDA");

describe("1. the sections", () => {
  test("every ARGUS section is collapsible, with an icon and a sectionId: no italic heading (MUTATION M1)", () => {
    // 11 Nov 2026 (approved Ask IDA mockup): AI Projects and Chat left this menu for Ask IDA's own rail entry.
    assert.deepEqual(MENU.groups.map((g) => g.label), ["Workflows", "Connections", "Insights"]);
    for (const g of MENU.groups) {
      assert.equal(g.collapsible, true, `${g.label} is collapsible`);
      assert.ok(g.sectionId, `${g.label} has a sectionId`);
    }
    const argus = subnav.slice(subnav.indexOf("const ARGUS_NAV"), subnav.indexOf("export const SUB_NAV_CONFIGS"));
    assert.equal(/collapsible: false/.test(argus), false);
    for (const label of ["Workflows", "Connections", "Insights"]) {
      assert.match(argus, new RegExp(`label: "${label}", icon: [A-Za-z0-9]+, collapsible: true, sectionId: "argus_[a-z_]+"`), label);
    }
  });

  test("the chat is Ask IDA's full page: no ARGUS menu row; its views (New chat, Chats, Projects) keep their addresses", () => {
    assert.equal(MENU.groups.flatMap((g) => g.items).some((i) => i.key === "argus_chat"), false);
    assert.deepEqual(CHAT_VIEWS.map((v) => chatViewRoute(v.key)), [
      "/app/services/argus_chat?view=new", "/app/services/argus_chat?view=chats", "/app/services/argus_chat?view=projects",
      // Ask IDA v2 (16 Nov 2026, question 3): Needs you, everything waiting for your OK.
      "/app/services/argus_chat?view=needs",
      // Codex r12: Documents, every document across the chats.
      "/app/services/argus_chat?view=documents",
      // The Strategic Business Plan (approved 17 Nov 2026, question 2 A): Ask IDA > Strategic Business Plan.
      "/app/services/argus_chat?view=plan",
    ]);
    assert.match(read("src/components/IconRail.tsx"), /\{ key: "ida", label: "Ask IDA", tagline: "IDA", icon: PRODUCT_ICONS\.ida \}/);
    assert.match(read("src/components/AppShell.tsx"), /if \(key === "ida"\) return `\$\{ASK_IDA_ROUTE\}\?view=chats`;/);
  });

  test("Workflows: Workflows and Automations; Insights: the one Insights row, Trends and Cross-Platform merged", () => {
    assert.deepEqual(MENU.groups[0].items.map((i) => i.key), ["argus_workflows", "argus_automations"]);
    // Connections (11 Nov 2026, moved from FORGE): Integrations and Webhook connections, their keys unchanged.
    // 12 Nov 2026 (Brandon): SPARK's Webhooks moved here beside Webhook connections; its Deliveries is a merged tab.
    assert.deepEqual(MENU.groups[1].items.filter((i) => !i.merged).map((i) => [i.key, i.label]), [["forge_integrations", "Integrations"], ["flow_custom_steps", "Webhook connections"], ["spark_webhooks", "Webhooks"]]);
    assert.deepEqual(MENU.groups[1].items.filter((i) => i.merged).map((i) => i.key), ["spark_webhook_deliveries"]);
    const insights = MENU.groups[2];
    assert.deepEqual(insights.items.filter((i) => !i.merged).map((i) => [i.key, i.label]), [["argus_health", "Insights"]]);
    assert.deepEqual(insights.items.filter((i) => i.merged).map((i) => i.key), ["argus_trends", "argus_cross_platform"]);
  });
});

describe("2. Settings > IDA: five rows; each role is a job on the Agents page, merged in the menu", () => {
  // 12 Nov 2026 (Brandon failed the 14-row menu: "way to big"; approved MOCKUP_IDA_SETTINGS_NAV_SIMPLE_2026-11-11):
  // the five pages are the five rows; the 12 role rows left the menu and stay merged (key, address, tour stop).
  test("the rows are the mockup's five, in its order", () => {
    assert.ok(IDA_GROUP, "Settings has an IDA group");
    assert.equal(IDA_GROUP.collapsible, true);
    assert.equal(IDA_GROUP.sectionId, "settings_ida");
    const rows = IDA_GROUP.items.filter((r) => !r.merged);
    assert.deepEqual(rows.map((r) => [r.key, r.label, r.route]), [
      ["argus_settings", "What IDA may do", "/app/services/argus_settings?view=ida&tab=do"],
      // 16 Nov 2026: Connect your AI (walks/MOCKUP_CONNECT_YOUR_AI_2026-11-10.html), shown only where its switch is on.
      ["argus_settings", "Connect your AI", "/app/services/argus_settings?view=ida&tab=connect"],
      ["argus_agents", "Agents", "/app/services/argus_settings?view=ida&tab=agents"],
      ["argus_settings", "How IDA works for you", "/app/services/argus_settings?view=ida&tab=about"],
      // 10 Dec 2026 (IDA voice phase 2): the voice calibration's result and Re-run.
      ["argus_settings", "Voice", "/app/services/argus_settings?view=ida&tab=voice"],
      ["argus_settings", "Usage and limits", "/app/services/argus_settings?view=ida&tab=usage"],
      ["argus_settings", "What IDA did", "/app/services/argus_settings?view=ida&tab=log"],
    ]);
  });

  test("the role rows written out in SubNav are lib/agentNav.ts's, merged, each opened from its card on Agents (the help index reads the written rows)", () => {
    const rows = IDA_GROUP.items.filter((r) => r.merged && r.id && r.id.startsWith("role_"));
    assert.equal(rows.length, ROLE_NAV.length);
    ROLE_NAV.forEach((r, i) => {
      assert.equal(rows[i].label, roleNavLabel(r));
      assert.equal(rows[i].route, roleNavRoute(r));
      assert.equal(rows[i].key, AGENT_SERVICE_KEY[r.agent], `${r.role} is gated by its product's agent page key`);
      assert.equal(rows[i].id, `role_${r.role}`);
      assert.equal(rows[i].needRole, r.role);
      assert.deepEqual(rows[i].openFrom, { route: "/app/services/argus_settings?view=ida&tab=agents", selector: `[data-ida-job="${r.role}"] a` });
    });
  });

  test("every role of the one role list has a job (all shown: the page says why one is off), STELLA's coming-soon roles aside", () => {
    const roles = ROLES.filter((r) => r.agent !== "stella").map((r) => r.key).sort();
    assert.deepEqual(ROLE_NAV.map((r) => r.role).sort(), roles);
  });

  test("the Needs you counts are read once for the menu; the Agents row carries them all added up", () => {
    assert.match(subnav, /const needs = useNeedsYou\(NEED_SOURCES\);/);
    assert.match(subnav, /onCounts\(waitingByJob\(needs\.rows, ROLE_NAV\.map\(\(r\) => r\.role\)\)\);/);
    assert.match(subnav, /\{item\.needAll && !item\.locked && needsTotal\(needCounts, ROLE_NAV\.map\(\(r\) => r\.role\)\) > 0 && \(/);
    assert.equal(IDA_GROUP.items.find((r) => r.label === "Agents").needAll, true);
    // Read on ARGUS pages and on Settings > IDA's pages (the jobs' home since 11 Nov 2026), never on every settings page.
    assert.match(subnav, /\{\(productKey === "argus" \|\| \(productKey === "settings" && \/\^\\\/app\\\/services\\\/argus_\(agent\|settings\)\/\.test\(location\.pathname\)\)\) && <ArgusNeedCounts onCounts=\{setNeedCounts\}/);
    assert.equal(/setInterval\s*\(/.test(subnav), false, "never polled");
  });

  test("a row's React key and the open section read the row's own id and its path", () => {
    assert.match(subnav, /<li key=\{item\.id \|\| item\.key\}>/);
    assert.match(subnav, /const path = item\.route \? item\.route\.split\("\?"\)\[0\] : "";/);
  });
});

describe("3. the old addresses still land", () => {
  test("an agent page with no role opens the agent's first role", () => {
    assert.equal(agentPageRedirect("arion", ""), "/app/services/argus_agent_arion?role=arion.social");
    assert.equal(agentPageRedirect("spark", ""), "/app/services/argus_agent_spark?role=spark.bulk");
    assert.equal(agentPageRedirect("oliver", ""), "/app/services/argus_agent_oliver?role=oliver.outreach");
    assert.equal(agentPageRedirect("argus", ""), "/app/services/argus_agent_argus?role=argus.research");
    assert.equal(agentPageRedirect("stella", ""), "/app/services/argus_agents", "STELLA has no role row yet: the Overview");
  });

  test("MUTATION guard (M2): an alert's ?job= opens that role, an old job key the role that absorbed it, its tab kept", () => {
    assert.equal(agentPageRedirect("arion", "?tab=needs-you&job=arion.blog"), "/app/services/argus_agent_arion?role=arion.blog");
    assert.equal(agentPageRedirect("arion", "?job=arion.review_replies&tab=history"), "/app/services/argus_agent_arion?role=arion.reviews&tab=history");
    assert.equal(agentPageRedirect("oliver", "?tab=know"), "/app/services/argus_agent_oliver?role=oliver.outreach&tab=settings");
    assert.equal(agentPageRedirect("oliver", "?tab=today"), "/app/services/argus_agent_oliver?role=oliver.outreach");
    // Another agent's role is not this page's: the agent's first role.
    assert.equal(agentPageRedirect("arion", "?job=spark.bulk"), "/app/services/argus_agent_arion?role=arion.social");
    // SE Marketing and Social Marketing moved from SPARK to ARION (10 Nov 2026): an old link lands on the role at its new home.
    assert.equal(agentPageRedirect("spark", "?role=spark.sem"), "/app/services/argus_agent_arion?role=arion.sem");
    assert.equal(agentPageRedirect("spark", "?role=spark.paid_social&tab=plan"), "/app/services/argus_agent_arion?role=arion.paid_social&tab=plan");
    assert.equal(agentPageRedirect("spark", "?role=arion.sem"), "/app/services/argus_agent_spark?role=spark.bulk", "another agent's role named on SPARK's page is not a move");
  });

  test("an address that already names one of the agent's roles stays", () => {
    assert.equal(agentPageRedirect("arion", "?role=arion.blog&tab=plan"), null);
    assert.equal(agentPageRedirect("arion", "?role=arion.blog_posts"), "/app/services/argus_agent_arion?role=arion.blog", "an old key is put right");
  });

  test("the router sends them before the page draws, with the role in the page's key", () => {
    const router = read("src/pages/ServiceRouter.tsx");
    assert.match(router, /const roleTarget = agentPageRedirect\(agentPage, search\);\s*if \(roleTarget\) return <Navigate to=\{roleTarget\} replace \/>;/);
  });

  test("argus_chat with no view (an old ARGUS AI link) is the chats; the views read their own names", () => {
    assert.equal(chatViewFrom(null), "chats");
    assert.equal(chatViewFrom("projects"), "projects");
    assert.equal(chatViewFrom("nonsense"), "chats");
  });

  test("the role page's tabs, and the old tab names read as their new homes", () => {
    assert.deepEqual(ROLE_TABS.map((t) => t.label), ["Needs you", "Plan", "History", "Playbook", "Learnings", "Settings"]);
    assert.equal(roleTabFrom(null), "needs-you");
    assert.equal(roleTabFrom("today"), "needs-you");
    assert.equal(roleTabFrom("know"), "settings");
    assert.equal(roleRoute("arion.social", "plan"), "/app/services/argus_agent_arion?role=arion.social&tab=plan");
    assert.equal(roleRoute("oliver.assistant", "needs-you"), "/app/services/argus_agent_oliver?role=oliver.assistant");
    assert.deepEqual(rolesOf("arion").map((r) => r.short), ["Social", "Blog", "Reviews", "SEO", "Social Marketing", "SE Marketing"]);
    assert.equal(roleNavOf("spark.campaign_from_brief").role, "spark.bulk");
  });
});

describe("4. the row that is open", () => {
  test("a row with a query is open only on its own values; Chats is open on the bare chat address", () => {
    const social = "/app/services/argus_agent_arion?role=arion.social";
    assert.equal(navRowActive(social, "/app/services/argus_agent_arion", "?role=arion.social&tab=plan"), true);
    assert.equal(navRowActive(social, "/app/services/argus_agent_arion", "?role=arion.blog"), false, "ARION - Blog's page does not light ARION - Social");
    assert.equal(navRowActive("/app/services/argus_chat?view=chats", "/app/services/argus_chat", ""), true);
    assert.equal(navRowActive("/app/services/argus_chat?view=new", "/app/services/argus_chat", ""), false);
    assert.equal(navRowActive("/app/services/argus_agents", "/app/services/argus_agents", "?x=1"), true);
    assert.match(subnav, /\(item\.route\.includes\("\?"\) \? navRowActive\(item\.route, location\.pathname, location\.search\) : isActive\)/);
  });
});

describe("5. Projects: create, archive, restore, delete", () => {
  const T = "2026-10-31T12:00:00.000Z";
  test("archive puts a project away with its chats; restore brings it back; delete keeps the chats under Chats", () => {
    let s = createProject(EMPTY_STATE, { id: "p1", now: T, name: "Spring promotion" });
    s = createProject(s, { id: "p2", now: T, name: "Hiring" });
    s = newChat(s, { id: "c1", now: T, projectId: "p1" });
    s = archiveProject(s, "p1", true, "2026-10-31T13:00:00.000Z");
    assert.deepEqual(activeProjects(s).map((p) => p.id), ["p2"]);
    assert.deepEqual(archivedProjects(s).map((p) => p.id), ["p1"]);
    assert.equal(s.chats.find((c) => c.id === "c1").project_id, "p1", "its chats stay with it");
    s = archiveProject(s, "p1", false, "2026-10-31T14:00:00.000Z");
    assert.deepEqual(activeProjects(s).map((p) => p.id), ["p1", "p2"]);
    s = deleteProject(s, "p2");
    assert.deepEqual(s.projects.map((p) => p.id), ["p1"]);
  });

  test("an archive on one device wins over the older copy on another (the newer updated_at)", () => {
    const base = createProject(EMPTY_STATE, { id: "p1", now: T, name: "Spring promotion" });
    const archived = archiveProject(base, "p1", true, "2026-10-31T13:00:00.000Z");
    assert.ok(mergeStates(base, archived).projects[0].archived_at);
    assert.ok(mergeStates(archived, base).projects[0].archived_at);
  });

  test("the page: New chat, Chats and Projects views; Projects lists archived ones apart with Restore; the picker hides them", () => {
    const page = read("src/pages/argus/AskArgusPage.tsx");
    assert.match(page, /const view = chatViewFrom\(params\.get\("view"\)\);/);
    assert.match(page, /\) : view === "projects" \? \(\s*<div className="min-h-0 flex-1 overflow-y-auto p-4">\s*<ProjectsView/);
    assert.match(page, /onArchive=\{\(p, archived\) => setState\(\(s\) => archiveProject\(s, p\.id, archived\)\)\}/);
    assert.match(page, /data-projects-archived/);
    assert.match(page, /\{activeProjects\(state\)\.map\(\(p\) => \(\s*<ListItem key=\{p\.id\} folder/, "the chat list shows projects in use");
    assert.match(page, /state\.projects\.filter\(\(p\) => !p\.archived_at \|\| p\.id === c\.project_id\)/);
    // (18 Nov 2026) the Strategic Business Plan's chat starts empty when the plan is opened, never on its own tab changes.
    assert.match(page, /if \(!loaded \|\| newArrival\.current === location\.key\) return;\s*newArrival\.current = location\.key;[\s\S]{0,260}if \(view === "new"\) \{\s*session\.newDraft\(\);/, "New chat opens empty each time");
    assert.match(page, /if \(view === "plan"\) \{\s*if \(was !== "plan"\) \{ session\.newDraft\(\); setTicketOpen\(false\); \}\s*return;\s*\}/, "the plan's chat starts empty once per visit");
  });
});
