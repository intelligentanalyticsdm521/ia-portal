// test/nav-nothing-on-its-own.test.mjs — Brandon, 23 Oct 2026: "we shouldn't
// have anything with it's own menu item, they should fit into another
// appropriate menu navigation if they are still needed as their own nav
// screen. Nothing is 'on it's own'." And on SPARK > AI Tools: "We don't need
// this; the AI pieces for content and other items should just be in their
// pieces. SPARK's email campaigns and new Email Studio should just have the AI
// piece in them."
//
// Each block goes red when that comes apart:
//   1. no rail section shows exactly one row, except the ones waiting on
//      Brandon's answer (each named, and each must still be lone, so the list
//      cannot go stale);
//   2. ARION's and OLIVER's Workflows have no rail row: each Dashboard links
//      the one Workflow Builder filtered to the product, the old address
//      redirects there (keeping its query), and the product's own key still
//      walls the filtered list (no plan sees more or less than before);
//   3. OLIVER's Workflow & Automations is gone (Portals in Customers, Add-ons
//      in Plan & Pricing); ARGUS AI is the first row of Agents; Settings has no
//      FORGE group; SPARK's AI Tools is gone, its merged rows sit with IA Insights;
//   4. the AI Writer has no page and no row: Write with AI is in the campaign
//      composer (subject, body, text message), Email Studio (subject, text
//      blocks) and the social post composer, through lib/aiWriter (the page's
//      endpoints) and gated on its catalog key; its old address opens New campaign.
//
// MUTATIONS RUN (edit -> this test -> restore):
//   M1 SubNav: put ARION's { label: "Workflows" ... arion_flows } section back  -> 1 and 2 RED
//   M2 ArgusWorkflowsPage: drop the <PlanWall ...gate> around the filtered list  -> 2 "walled" RED
//   M3 productWorkflowsLinks: oliver gate -> "argus_workflows"                     -> 2 "gate" RED
//   M4 AiWriteAssist: planWallLocks(gateKey, ...) -> planWallLocks("x", ...)        -> 4 "gated" RED
//   M5 SparkCampaignComposerModal: drop the kind="sms" assist                        -> 4 "composer" RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { readMenus } from "../scripts/gen-help-index.mjs";
import { movedArionTarget } from "../src/arion/arionNavMap.ts";
import {
  PRODUCT_WORKFLOWS_LINKS, productWorkflowsLinkFor, movedWorkflowTarget,
} from "../src/components/flows/productWorkflowsLinks.ts";
import { WORKFLOW_PRODUCT_FILTERS } from "../src/lib/chatWorkflows.ts";
import { AI_WRITER_KEY, AI_WRITER_ROUTES, textToParagraphs, draftPrompt } from "../src/lib/aiWriter.ts";
import { SERVICE_CATALOG } from "../src/config/serviceCatalog.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");

const MENUS = readMenus();
// A row only the ARGUS does it pilot sees (argusDo, Settings > ARGUS > What ARGUS may do,
// 6 Nov 2026) is not counted: every other business's menu still shows the one row.
const visible = (g) => g.items.filter((i) => !i.merged && !i.argusDo);

// Lone on purpose (decided 23 Oct 2026): Settings > ARGUS stays (each product
// has its own settings group). The product Dashboards were lone too until the
// IA Insights redesign put "Insights" under each one (23 Oct 2026).
// ARGUS > Insights (31 Oct 2026): the approved ARGUS menu (SCOPE_ARGUS_NAVIGATION,
// "yes, build it") lists Insights as its own section after Workflows, holding the
// one Insights row (Trends and Cross-Platform merged into it). That is lone by
// the 23 Oct rule above; whether it stays a section or joins another is an open
// question for Brandon (named in the build's report).
// The product Dashboards (1 Nov 2026): the approved IA Insights BI mockups
// (MOCKUP_{ARION,SPARK,OLIVER}_INSIGHTS_BI_2026-11-01) show Dashboard as the
// first row and the Insights dropdown as the last, so ARION's, SPARK's and
// OLIVER's unlabeled top section holds Dashboard alone again, as it did
// before 23 Oct 2026. Approved by Brandon ("approved, build it").
// ARION's top section was not lone for part of 11 Nov 2026 (Social Hub sat under Dashboard);
// Brandon moved Social Hub back into Creative Studio the same day ("nothing is on its own
// under dashboard"), so ARION's Dashboard stands alone again like SPARK's and OLIVER's.
// STELLA (16 Nov 2026, D-STELLA-INSIGHTS-OLD-TOP): its menu now has the same approved shape, so
// its Dashboard stands alone in the top section like the other three. Its Insights dropdown
// shows one row, Overview: STELLA has no Health key and no Intelligence areas, so there is no
// Trends or Intelligence page to list (both are its Overview). Lone like ARGUS > Insights;
// whether Reports (the statements) gets a row of its own there is the open question for Brandon.
const WAITING = new Set([
  "settings:ARGUS",
  "argus:Insights",
  "arion:",
  "spark:",
  "oliver:",
  "stella:",
  // 16 Nov 2026: STELLA > Payroll held Pay estimate alone until Payroll runs (feat/payroll-connections-1116)
  // moved in; it holds both now, so it is off this list.
]);
// 16 Nov 2026 (Brandon: "Insights only has overview for STELLA where are the trending and reporting?"):
// STELLA's Insights holds Overview, Trends and Reports, so it is no longer lone.

describe("1. nothing on its own", () => {
  test("no section shows one row, except the ones waiting on Brandon", () => {
    const lone = [];
    for (const [product, cfg] of Object.entries(MENUS)) {
      for (const g of cfg.groups) if (visible(g).length === 1) lone.push(`${product}:${g.label}`);
    }
    assert.deepEqual(lone.filter((k) => !WAITING.has(k)), [], "a section with one row");
    for (const k of WAITING) assert.ok(lone.includes(k), `${k} is no longer lone: take it off the waiting list`);
  });
});

describe("2. ARION's and OLIVER's workflows are the one Workflow Builder, filtered", () => {
  test("no rail row of their own", () => {
    const arion = MENUS.arion.groups;
    assert.equal(arion.some((g) => g.label === "Workflows"), false);
    assert.equal(arion.some((g) => g.items.some((i) => i.key === "arion_flows")), false);
    assert.equal(MENUS.oliver.groups.some((g) => g.items.some((i) => i.key === "oliver_automations")), false);
  });
  test("each Dashboard links ARGUS > Workflows ?tag=<product>", () => {
    assert.equal(PRODUCT_WORKFLOWS_LINKS.arion.route, "/app/services/argus_workflows?tag=arion");
    assert.equal(PRODUCT_WORKFLOWS_LINKS.arion.label, "Workflows for your website");
    assert.equal(PRODUCT_WORKFLOWS_LINKS.oliver.route, "/app/services/argus_workflows?tag=oliver");
    assert.equal(PRODUCT_WORKFLOWS_LINKS.oliver.label, "Workflows for your office");
    assert.match(strip(read("src/pages/arion/ArionOverviewPage.tsx")), /<ProductWorkflowsLink product="arion"/);
    assert.match(strip(read("src/pages/oliver/OliverDashboardPage.tsx")), /<ProductWorkflowsLink product="oliver"/);
    assert.match(read("src/components/flows/ProductWorkflowsLink.tsx"), /data-tour=\{link\.tour\}/);
  });
  test("the old addresses redirect once, keeping their query", () => {
    assert.equal(movedArionTarget("arion_flows", "?flow=7"), "/app/services/argus_workflows?tag=arion&flow=7");
    assert.equal(movedWorkflowTarget("oliver_automations", "?flow=7"), "/app/services/argus_workflows?tag=oliver&flow=7");
    assert.equal(movedWorkflowTarget("oliver_addons", ""), null);
    const router = read("src/pages/ServiceRouter.tsx");
    assert.ok(router.indexOf("movedWorkflowTarget(serviceKey, search)") < router.indexOf("if (!service) {"));
    for (const gone of ["src/pages/flows/ProductWorkflowsPage.tsx", "src/pages/oliver/OliverWorkflowsPage.tsx"]) {
      assert.equal(existsSync(path.join(ROOT, gone)), false, `${gone} is deleted`);
    }
  });
  test("gate: the product's own key walls the filtered list (ARION Pro, OLIVER Standard), as it walled the old page", () => {
    assert.equal(WORKFLOW_PRODUCT_FILTERS.arion.gate, "arion_flows");
    assert.equal(WORKFLOW_PRODUCT_FILTERS.oliver.gate, "oliver_automations");
    assert.equal(PRODUCT_WORKFLOWS_LINKS.oliver.gate, "oliver_automations");
    assert.equal(PRODUCT_WORKFLOWS_LINKS.arion.gate, "arion_flows");
    const page = strip(read("src/pages/argus/ArgusWorkflowsPage.tsx"));
    assert.match(page, /<PlanWall serviceKey=\{WORKFLOW_PRODUCT_FILTERS\[productFilter\]\.gate\}>\s*<FlowsList key=\{productFilter\}/, "walled");
    // The lock card names the row.
    assert.equal(SERVICE_CATALOG.find((s) => s.key === "arion_flows").displayName, "Workflows for your website");
    assert.equal(SERVICE_CATALOG.find((s) => s.key === "oliver_automations").displayName, "Workflows for your office");
  });
  test("a role-filtered person whose menu held the old row still gets the link", () => {
    assert.equal(productWorkflowsLinkFor("oliver", null), true, "an owner");
    assert.equal(productWorkflowsLinkFor("oliver", ["oliver_automations"]), true);
    assert.equal(productWorkflowsLinkFor("oliver", ["argus_workflows"]), true);
    assert.equal(productWorkflowsLinkFor("oliver", ["oliver_invoices"]), false);
  });
});

describe("3. the groups say what they hold", () => {
  test("OLIVER: Workflow & Automations is gone; Portals are in Customers, Add-ons in Plan & Pricing", () => {
    assert.equal(MENUS.oliver.groups.some((x) => x.sectionId === "oliver_workflow"), false);
    const customers = MENUS.oliver.groups.find((x) => x.sectionId === "oliver_customers");
    assert.deepEqual(customers.items.map((i) => i.key), ["oliver_contacts", "oliver_service_requests", "oliver_booking", "oliver_portals_hub"]);
    assert.equal(MENUS.oliver.groups.some((g) => g.items.some((i) => i.key === "oliver_addons")), false);
    const router = read("src/pages/ServiceRouter.tsx");
    assert.match(router, /if \(serviceKey === 'oliver_addons'\) \{\s*return <Navigate to="\/app\/settings\/plan-pricing#oliver-addons" replace \/>;/);
    assert.doesNotMatch(router, /case 'oliver_addons'/);
    const plan = strip(read("src/pages/settings/SettingsRoutes.tsx"));
    // 16 Nov 2026 (item 3.8): every product's add-ons, AddonsSection, which keeps the #oliver-addons address.
    assert.match(plan, /<div className="mt-6 border-t pt-5">\s*<AddonsSection \/>/);
    assert.match(read("src/components/billing/AddonsSection.tsx"), /id="oliver-addons"/);
    assert.equal(existsSync(path.join(ROOT, "src/pages/oliver/OliverAddonsPage.tsx")), false);
  });
  test("ARGUS (11 Nov 2026, approved Settings > IDA): Workflows first, then Connections and Insights; the agents are Settings > IDA's; the chat is Ask IDA's own rail entry", () => {
    const groups = MENUS.argus.groups;
    assert.equal(groups.some((g) => g.label === "ARGUS AI" || g.label === "AI Projects and Chat"), false);
    assert.deepEqual(groups.map((g) => g.label), ["Workflows", "Connections", "Insights"]);
    assert.equal(groups[0].items[0].route, "/app/services/argus_workflows");
    const ida = MENUS.settings.groups[0];
    assert.equal(ida.label, "IDA", "Settings > IDA is the first Settings group");
    assert.equal(ida.items.find((i) => i.label === "Agents").route, "/app/services/argus_settings?view=ida&tab=agents");
    assert.equal(groups.flatMap((g) => g.items).some((i) => i.key === "argus_chat"), false, "one home: the chat is Ask IDA's full page");
  });
  test("Settings: no FORGE group (it held one Coming Soon row)", () => {
    assert.equal(MENUS.settings.groups.some((g) => g.sectionId === "settings_forge"), false);
  });
  test("SPARK: no AI Tools; Contact Scoring and Activity Stream are merged rows beside Insights", () => {
    assert.equal(MENUS.spark.groups.some((g) => g.label === "AI Tools" || g.sectionId === "spark_intelligence"), false);
    // IA Insights is the last section, a dropdown, since 1 Nov 2026 (it was the
    // "Insights" row under Dashboard from 23 Oct); the rows it merged sit with
    // it, and its Overview links to each.
    const ia = MENUS.spark.groups.find((g) => g.sectionId === "spark_insights");
    assert.ok(ia.items.some((i) => i.key === "spark_ia_insights_health" && i.label === "Overview" && !i.merged));
    for (const k of ["spark_intelligence", "spark_activity_stream", "spark_anomaly_alerts"]) {
      const row = ia.items.find((i) => i.key === k);
      assert.ok(row && row.merged, `${k} is a merged row beside Insights`);
    }
  });
});

describe("4. Write with AI is where the words are written", () => {
  test("no AI Writer page, no row anywhere; its address opens New campaign", () => {
    assert.equal(existsSync(path.join(ROOT, "src/pages/spark/SparkAiWriterPage.tsx")), false);
    for (const cfg of Object.values(MENUS)) for (const g of cfg.groups) assert.equal(g.items.some((i) => i.key === "spark_ai_writer"), false);
    const router = read("src/pages/ServiceRouter.tsx");
    assert.match(router, /if \(serviceKey === 'spark_ai_writer'\) \{\s*return <Navigate to="\/app\/services\/spark_campaigns\?new=1" replace \/>;/);
    assert.doesNotMatch(router, /case 'spark_ai_writer'/);
    assert.match(strip(read("src/pages/spark/SparkCampaignsPage.tsx")), /params\.get\("new"\) !== "1"/);
  });
  test("the calls are the page's endpoints, in one place", () => {
    assert.deepEqual(Object.values(AI_WRITER_ROUTES), [
      "/api/v1/ai-writer/pricing", "/api/v1/ai-writer/generate-email", "/api/v1/ai-writer/suggest-subject",
      "/api/v1/ai-writer/improve-copy", "/api/v1/ai-writer/draft",
    ]);
    assert.equal(textToParagraphs("Hi <you>\n\nSecond\nline"), "<p>Hi &lt;you&gt;</p><p>Second<br>line</p>");
    assert.match(draftPrompt("sms", "closed Monday", 160), /under 160 characters/);
  });
  test("gated on the AI Writer's catalog key, shown locked with the plan it needs", () => {
    assert.equal(AI_WRITER_KEY, "spark_ai_writer");
    const a = strip(read("src/components/spark/AiWriteAssist.tsx"));
    // SPARK's writing on the AI Writer's key; a social post on Social Hub's (Social Studio's, 23 Oct 2026).
    assert.match(a, /const featureKey = kind === "social" \? SOCIAL_AI_KEY : AI_WRITER_KEY;/);
    assert.match(a, /planWallLocks\(gateKey, ctx, false\)/, "gated");
    assert.match(a, /Write with AI · \{requirementLabel\(gateKey, ctx\)\}/);
    for (const fn of ["suggestSubjects(post", "writeEmail(post", "improveCopy(post", "draftCopy(post"]) assert.ok(a.includes(fn), `calls ${fn}`);
  });
  test("composer: subject, body (Email Basic) and text message; Email Studio: subject and text blocks; social post", () => {
    const c = strip(read("src/components/spark/SparkCampaignComposerModal.tsx"));
    for (const k of ["subject", "email", "sms"]) assert.match(c, new RegExp(`<AiWriteAssist kind="${k}"`), `composer ${k}`);
    const studio = strip(read("src/design/ui/EmailStudio.tsx"));
    assert.match(studio, /textAssist=\{emailTextAssist\}/);
    assert.match(studio, /<AiWriteAssist kind="subject"/);
    assert.match(studio, /<AiWriteAssist kind="text"/);
    const builder = strip(read("src/design/ui/DesignBuilder.tsx"));
    assert.match(builder, /props\.textAssist\(\{ kind: "subject"/);
    assert.match(builder, /assist=\{isEmail && props\.textAssist/);
    assert.match(strip(read("src/components/myBrand/SocialComposerModal.tsx")), /<AiWriteAssist kind="social"/);
  });
  test("Ask ARGUS and the help index send email writing to Write with AI in the composer", () => {
    const idx = JSON.parse(read("src/help/helpIndex.json"));
    const entries = idx.entries || idx;
    const e = entries.find((x) => x.id === "spark_ai_writer");
    assert.deepEqual(e.path, ["CRM & Marketing", "Outreach", "Campaigns", "New campaign > Write with AI"]);
    assert.equal(e.route, "/app/services/spark_campaigns?new=1");
    for (const id of ["arion_flows", "oliver_automations"]) {
      const w = entries.find((x) => x.id === id);
      assert.equal(w.path[1], "Dashboard", `${id} is found from its Dashboard`);
      assert.match(w.route, /^\/app\/services\/argus_workflows\?tag=/);
    }
  });
});
