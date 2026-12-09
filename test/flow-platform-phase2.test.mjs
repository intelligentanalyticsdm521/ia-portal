// Process-flow phase 2 (2026-10-14), the Portal. Executed where the decision
// is pure (lib/flowDefinition.ts, components/navVisibility.ts); source-pinned
// where it is a React screen (the runner imports pure modules only).
//
//   (a) the palette shows every connector the catalog sends (OLIVER, ARGUS),
//       locked rows say what the plan needs, an OLIVER step offers its tag and
//       an ARGUS step never asks (ARGUS lists every flow).
//   (b) OLIVER -> Workflow & Automations -> Workflows = FlowsList tag "oliver";
//       OliverAutomationsPage deleted.
//   (c) SPARK Automations (the four recipe switches) deleted; "Start from a
//       template" on Journeys, OLIVER Workflows and ARGUS Workflows.
//   (d) SparkWorkflowTriggersPage deleted; Webhooks -> Use in a flow.
//   (e) ARGUS -> Workflows: Needs you and History across every flow.
//   (g) dev-click fixes: the campaign picker, Check's summary, the edge plus,
//       the ARGUS Workflows section always drawn.
//
// MUTATIONS RUN (edit -> npm test -> restore), one per guard:
//   M1 journeyCampaignChoices: drop the transactional check        -> "marketing only" RED
//   M2 journeyCampaignChoices: drop the B-id skip                   -> "only the A side" RED
//   M3 checkLines: never promote an unreachable warning             -> "an unreachable step is something to fix" RED
//   M4 groupIsExpanded: drop `if (!group.collapsible) return true`  -> "collapsible: false is always drawn" RED
//   M5 tagToOffer: drop the argus exception                         -> "an ARGUS step never asks" RED
//   M6 flowNeedsYou: drop the argus-step filter                     -> "a run held for the plan is not the owner's" RED
//   M7 templatesFor: return every template for a tag                -> "a menu offers its own templates" RED
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { screenWords } from "./helpers/screenWords.mjs";
import {
  journeyCampaignChoices, checkLines, checkSummary, checkBanner, reachableIds, tagToOffer, endReasonWords,
  normalizeTemplates, templatesFor, flowNeedsYou, mergeFlowHistory, findWebhookStep, webhookFieldKey,
  webhookFlowDefinition, normalizeCatalog, catalogIndex, parseForm, stepLock,
} from "../src/lib/flowDefinition.ts";
import { groupIsExpanded } from "../src/components/navVisibility.ts";
import { SERVICE_CATALOG } from "../src/config/serviceCatalog.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const tick = (s) => s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");

// -- (g) the Send a campaign picker ----------------------------------------------

const CAMPAIGNS = [
  { id: 1, name: "Spring yard check", type: "email" },
  { id: 2, name: "TRANSACTIONAL — Owner alert", type: "email" },
  { id: 3, name: "Lead search complete", type: "email", kind: "transactional" },
  { id: 4, name: "Fall cleanup (A)", type: "email" },
  { id: 5, name: "Fall cleanup (B)", type: "email" },
  { id: 6, name: "Text blast", type: "sms" },
  { id: 7, name: "Gutter offer", type: "email" },
  { id: 8, name: "Gutter offer, second subject", type: "email" },
];
const AB = [{ variant_a_campaign_id: 7, variant_b_campaign_id: 8 }];

test("the campaign picker lists marketing email campaigns only (M1)", () => {
  const ids = journeyCampaignChoices(CAMPAIGNS, AB).map((c) => c.id);
  assert.ok(ids.includes(1));
  assert.equal(ids.includes(2), false, "a TRANSACTIONAL system send is not a campaign a journey sends");
  assert.equal(ids.includes(3), false, "a row marked transactional");
  assert.equal(ids.includes(6), false, "a text campaign");
});

test("the campaign picker lists only the A side of an A/B pair (M2)", () => {
  const out = journeyCampaignChoices(CAMPAIGNS, AB);
  const ids = out.map((c) => c.id);
  assert.equal(ids.includes(8), false, "B of a test, by the ab-tests row");
  assert.equal(ids.includes(5), false, "a \"(B)\" half, by its name, even without the ab-tests row");
  assert.deepEqual(out.find((c) => c.id === 7), { id: 7, name: "Gutter offer", ab: true });
  assert.deepEqual(out.find((c) => c.id === 4), { id: 4, name: "Fall cleanup", ab: true }, "the (A) suffix is dropped, the A/B mark kept");
  assert.deepEqual(journeyCampaignChoices(CAMPAIGNS).map((c) => c.id), [1, 4, 7, 8], "no ab-tests answer: names still decide");
});

// -- (g) Check's summary ------------------------------------------------------------

const CAT = normalizeCatalog({ data: [
  { connector_key: "spark", product_key: "spark", display_name: "SPARK", sort: 10, steps: [
    { step_key: "spark.add_tag", kind: "action", display_name: "Add a tag", form: [{ key: "tag_name", label: "Tag", type: "tag", required: true }], allowed: true },
    { step_key: "spark.send_campaign", kind: "action", display_name: "Send a campaign", feature_key: "spark_campaigns", allowed: true },
  ] },
  { connector_key: "oliver", product_key: "oliver", display_name: "OLIVER", sort: 20, steps: [
    { step_key: "oliver.create_job_from_quote", kind: "action", display_name: "Turn the quote into a job", feature_key: "oliver_flows", allowed: false, needs: "OLIVER Pro" },
  ] },
  { connector_key: "argus", product_key: "argus", display_name: "ARGUS", sort: 50, steps: [
    { step_key: "argus.ask_marketer", kind: "action", display_name: "Ask your marketer to draft", feature_key: "argus_flow_steps", allowed: true },
  ] },
  { connector_key: "global", product_key: null, display_name: "Global", sort: 60, steps: [{ step_key: "global.end", kind: "end", display_name: "End" }] },
  { connector_key: "custom", product_key: null, display_name: "Custom", sort: 70, steps: [
    { step_key: "custom.call_webhook", kind: "action", display_name: "Call a webhook", feature_key: "flow_custom_steps", allowed: true,
      form: [{ key: "webhook_id", label: "Web address", type: "webhook", required: true }] },
  ] },
] });
const INDEX = catalogIndex(CAT);
const DEF = {
  version: 1, start: { step_key: "spark.start_manual", config: {} }, entry: "n1", exit_tags: [], goal: null,
  nodes: [
    { id: "n1", step_key: "spark.add_tag", config: { tag_name: "a" }, next: "n2" },
    { id: "n2", step_key: "global.end", config: {} },
    { id: "n3", step_key: "spark.add_tag", config: { tag_name: "b" }, next: null },
  ],
};

test("an unreachable step is something to fix, other warnings stay to look at (M3)", () => {
  assert.deepEqual([...reachableIds(DEF, INDEX)].sort(), ["n1", "n2"]);
  const r = checkLines({ errors: [], warnings: [
    { node_id: "n3", message: "Nobody can reach this step. Connect it or remove it." },
    { node_id: "n3", message: "Nothing comes after this step." },
    { node_id: "n1", message: "Something to look at." },
  ] }, DEF, INDEX);
  assert.equal(r.lines.filter((l) => l.level === "error").length, 2, "both of n3's lines: it never runs");
  assert.ok(r.errorIds.has("n3"));
  assert.equal(r.lines[0].level, "error", "errors are listed first");
  assert.equal(checkSummary(r.lines), "2 to fix, 1 to look at");
  assert.equal(checkBanner(r.lines).kind, "error");
});

test("Check's summary says Nothing to fix when only warnings are left", () => {
  const lines = [{ level: "warning" }, { level: "warning" }];
  assert.equal(checkSummary(lines), "Nothing to fix, 2 to look at");
  assert.equal(checkSummary([]), "Nothing to fix");
  assert.equal(checkSummary([{ level: "error" }]), "1 to fix");
  assert.deepEqual(checkBanner(lines), { kind: "info", text: "Nothing to fix. 2 things to look at are listed above the canvas." });
  assert.deepEqual(checkBanner([{ level: "warning" }]), { kind: "info", text: "Nothing to fix. One thing to look at is listed above the canvas." });
  assert.equal(checkBanner([]).text, "Every step is connected and has what it needs.");
  const b = read("src/components/flows/FlowBuilderModal.tsx");
  assert.match(b, /\{checkSummary\(check\.lines\)\}/);
  assert.match(b, /setBanner\(checkBanner\(lines\.lines\)\)/);
  assert.equal(/to fix, \{check\.lines/.test(b), false, "the old \"0 to fix\" line is gone");
});

// -- (g) the edge plus --------------------------------------------------------------

test("the plus on a line is smaller than the plus under a card and says Insert a step on this line", () => {
  const b = tick(read("src/components/flows/FlowBuilderModal.tsx"));
  // 21 Oct 2026: a line into the one End is where a path's next step goes, so its + is the full-size one with the path's words.
  assert.match(b, /<PlusButton p=\{shape\.mid\} size=\{e\.to === endIdOf\(def\) \? "md" : "sm"\} disabled=\{busy \|\| !catalog\.length\}\s*title=\{e\.to === endIdOf\(def\) \? \(e\.label === "next" \? "Add a step before the End" : `Add a step for "\$\{[^}]+\}"`\) : "Insert a step on this line"\}/);
  assert.match(b, /export const PLUS_SIZES = \{ md: "h-6 min-w-6 px-1", sm: "h-4 min-w-4 px-0" \}/);
  assert.match(b, /title=\{o\.label \? `Add a step for "\$\{o\.label\}"` : "Add the next step"\}/, "the plus under a card keeps its title and size");
  assert.equal(/"Add a step here"/.test(b), false);
});

// -- (g) the ARGUS sub-menu ---------------------------------------------------------

test("a collapsible: false group is always drawn, even while another section is open (M4)", () => {
  const state = { hasSectionIds: true, activeSection: "argus_ia_insights", expanded: new Set(), index: 1 };
  assert.equal(groupIsExpanded({ collapsible: false, sectionId: "argus_workflow" }, state), true);
  assert.equal(groupIsExpanded({ collapsible: false, sectionId: "argus_workflow" }, { ...state, activeSection: null }), true);
  assert.equal(groupIsExpanded({ collapsible: true, sectionId: "argus_ia_insights" }, state), true);
  assert.equal(groupIsExpanded({ collapsible: true, sectionId: "spark_sales" }, state), false, "collapsible sections still open one at a time");
  assert.equal(groupIsExpanded({ collapsible: true }, { hasSectionIds: false, activeSection: null, expanded: new Set([2]), index: 2 }), true);
  const nav = read("src/components/SubNav.tsx");
  // 31 Oct 2026 (SCOPE_ARGUS_NAVIGATION, Brandon: "I'm not sure why there is the italicized agents and workflows"): a collapsible section like the rest.
  assert.match(nav, /label: "Workflows", icon: Zap, collapsible: true, sectionId: "argus_workflow"/);
  assert.match(nav, /const isExpanded = !single && groupIsExpanded\(group, \{ hasSectionIds, activeSection, expanded, index: gi \}\);/);
});

// -- (a) OLIVER and ARGUS in the palette --------------------------------------------

test("the library lists every connector the catalog sends, grouped by what a step does; a locked OLIVER row says what the plan needs", () => {
  assert.deepEqual(CAT.map((c) => c.connector_key), ["spark", "oliver", "argus", "global", "custom"]);
  const job = INDEX.get("oliver.create_job_from_quote");
  assert.deepEqual(stepLock(job), { locked: true, words: "Needs OLIVER Pro" });
  const b = tick(read("src/components/flows/FlowBuilderModal.tsx"));
  // Phase 4 (15 Oct 2026): the groups are what a step does (LIBRARY_GROUPS), never a product; the product is the tile's color and badge.
  assert.match(b, /data-library-group=\{g\.key\}/, "each group is a library group");
  assert.match(b, /data-library-badge=\{c\.connector_key\}/, "the product is the tile's badge");
  assert.match(b, /const color = stepColor\(s, catalog\);/, "and the tile's color");
  assert.match(b, /data-flow-badge=\{step\?\.connector_key\}/, "a step from another product carries its badge");
  assert.match(b, /a person who reaches this step leaves the \$\{noun\} here/, "D6: a locked step ends the run, it is never skipped");
  assert.equal(/this step is skipped and people move on/.test(b), false);
});

test("an OLIVER step offers its tag; an ARGUS, global or custom step never asks (M5)", () => {
  assert.equal(tagToOffer(["spark"], { connector_key: "oliver" }), "oliver");
  assert.equal(tagToOffer(["spark", "oliver"], { connector_key: "oliver" }), null);
  assert.equal(tagToOffer(["spark"], { connector_key: "argus" }), null, "ARGUS -> Workflows already lists every flow");
  assert.equal(tagToOffer(["spark"], { connector_key: "custom" }), null);
  assert.match(read("src/components/flows/FlowBuilderModal.tsx"), /Also show this under \{connectorOf\(catalog, tagOffer\)\?\.display_name \|\| valueWords\(tagOffer\)\} Workflows\?/);
});

test("a webhook picker field is read from the catalog form", () => {
  assert.deepEqual(parseForm([{ key: "webhook_id", label: "Web address", type: "webhook" }]), [{ key: "webhook_id", label: "Web address", type: "webhook" }]);
  assert.match(read("src/components/flows/FlowBuilderModal.tsx"), /"\/api\/v1\/webhook-subscriptions"/);
});

// -- (b) OLIVER -> Workflows ----------------------------------------------------------

test("OLIVER's workflows are the flow list tagged oliver (ARGUS -> Workflows ?tag=oliver); the rule page is deleted", () => {
  assert.equal(existsSync(path.join(ROOT, "src/pages/oliver/OliverAutomationsPage.tsx")), false);
  // 23 Oct 2026 (Brandon: "Nothing is 'on it's own'"): no OLIVER Workflows row or page.
  assert.equal(existsSync(path.join(ROOT, "src/pages/oliver/OliverWorkflowsPage.tsx")), false);
  const nav = read("src/components/SubNav.tsx");
  assert.doesNotMatch(nav, /key: "oliver_automations"/);
  assert.doesNotMatch(read("src/pages/ServiceRouter.tsx"), /case 'oliver_automations'/);
  assert.match(read("src/pages/ServiceRouter.tsx"), /movedWorkflowTarget\(serviceKey, search\)/);
  const row = SERVICE_CATALOG.find((s) => s.key === "oliver_automations");
  assert.equal(row?.displayName, "Workflows for your office");
  assert.equal(row?.route, "/app/services/argus_workflows?tag=oliver");
  assert.equal(/\/automations\/rules/.test(read("src/pages/oliver/OliverDashboardPage.tsx")), false, "the dashboard hint counts switched-on workflows now");
  assert.match(read("src/pages/oliver/OliverDashboardPage.tsx"), /flows\.list\("oliver"\)/);
});

// -- (c) recipes as templates ---------------------------------------------------------

test("the SPARK recipe switches and the Workflow Triggers page are deleted with their menu rows; old links land on Journeys", () => {
  for (const f of ["src/pages/spark/SparkAutomationsSimplePage.tsx", "src/pages/spark/SparkWorkflowTriggersPage.tsx", "src/pages/spark/SparkAutomationsPage.tsx"]) {
    assert.equal(existsSync(path.join(ROOT, f)), false, `${f} is deleted`);
  }
  const nav = read("src/components/SubNav.tsx");
  assert.equal(/key: "spark_workflows_automations"/.test(nav), false);
  assert.equal(/key: "spark_workflow_triggers"/.test(nav), false);
  for (const k of ["spark_workflows_automations", "spark_automations", "spark_workflow_triggers"]) {
    assert.equal(SERVICE_CATALOG.some((s) => s.key === k), false, `${k} catalog row is gone`);
  }
  const router = read("src/pages/ServiceRouter.tsx");
  assert.match(router, /RETIRED_AUTOMATION_KEYS = \['spark_workflows_automations', 'spark_automations', 'spark_workflow_triggers'\]/);
  assert.match(router, /RETIRED_AUTOMATION_KEYS\.includes\(serviceKey\)\) \{\s*return <Navigate to="\/app\/services\/spark_journey_builder" replace \/>;/);
  assert.equal(/spark_workflows_automations: \{/.test(read("src/journeys/content/sparkPages.ts")), false, "its page guide goes too");
});

test("templates: read tolerantly, each menu offers its own (M7)", () => {
  const t = normalizeTemplates({ data: [
    { template_key: "spark.welcome", name: "Welcome new contacts", description: "A hello within the hour.", tags: ["spark"] },
    { key: "oliver.booked_prospect", display_name: "Booking confirmed: stage prospect", tags: "oliver,spark", allowed: false, needs: "OLIVER Pro" },
    { template_key: "global.any", name: "Any" },
    { name: "no key" },
  ] });
  assert.deepEqual(t.map((x) => x.template_key), ["spark.welcome", "oliver.booked_prospect", "global.any"]);
  assert.deepEqual(t[1], { template_key: "oliver.booked_prospect", name: "Booking confirmed: stage prospect", description: "", tags: ["oliver", "spark"], allowed: false, needs: "OLIVER Pro" });
  assert.equal(t[0].allowed, true);
  assert.deepEqual(templatesFor(t, "oliver").map((x) => x.template_key), ["oliver.booked_prospect", "global.any"]);
  assert.deepEqual(templatesFor(t, "spark").map((x) => x.template_key), ["spark.welcome", "oliver.booked_prospect", "global.any"]);
  assert.equal(templatesFor(t, null).length, 3, "ARGUS offers every template");
  assert.deepEqual(normalizeTemplates([{ template_key: "a" }]).map((x) => x.name), ["A"]);
});

test("Start from a template is on Journeys, OLIVER Workflows and ARGUS Workflows, calling the two template routes", () => {
  const api = read("src/lib/flowsApi.ts");
  assert.ok(api.includes("`/me/flows/templates${tag ? `?tag=${encodeURIComponent(tag)}` : \"\"}`"));
  assert.ok(api.includes('"/me/flows/from-template", { method: "POST", body: input }'));
  const list = tick(read("src/components/flows/FlowsList.tsx"));
  assert.match(list, /Start from a template/);
  assert.match(list, /flows\.fromTemplate\(\{ template_key: t\.template_key, name: t\.name/);
  assert.match(list, /disabled=\{locked \|\| templateBusy !== null\}/, "a locked template cannot be used");
  assert.match(list, /Needs \{t\.needs \|\| "a higher plan"\}/);
  assert.match(tick(read("src/pages/spark/SparkJourneyBuilderPage.tsx")), /<FlowsList tag="spark"[^>]* templates/);
  assert.match(tick(read("src/pages/argus/ArgusWorkflowsPage.tsx")), /<FlowsList title="Workflows"[^>]* templates/);
});

// -- (d) Webhooks -> Use in a flow ----------------------------------------------------

test("Use in a flow makes a journey whose one step calls this webhook", () => {
  const step = findWebhookStep(CAT);
  assert.equal(step.step_key, "custom.call_webhook");
  assert.equal(webhookFieldKey(step), "webhook_id");
  assert.equal(webhookFieldKey({ form: [{ key: "connection_id", label: "x", type: "select" }] }), "connection_id");
  assert.equal(webhookFieldKey({ form: [] }), "webhook_id");
  const def = webhookFlowDefinition(step, 42);
  assert.equal(def.entry, "n1");
  assert.deepEqual(def.nodes, [{ id: "n1", step_key: "custom.call_webhook", config: { webhook_id: 42 }, next: "n2" }, { id: "n2", step_key: "global.end", config: {} }]);
  assert.equal(def.start.step_key, "spark.start_manual");
  assert.equal(findWebhookStep(normalizeCatalog({ data: [] })), null);
  const page = tick(read("src/pages/spark/SparkWebhooksPage.tsx"));
  assert.match(page, /Use in a flow/);
  assert.match(page, /findWebhookStep\(await flows\.catalog\(\)\)/);
  assert.match(page, /flows\.create\(\{ name: `Send to \$\{row\.name\}`, tags: \["spark"\], definition: webhookFlowDefinition\(step, row\.id\) \}\)/);
  assert.match(page, /if \(lock\.locked\)/, "a locked step makes nothing and says what the plan needs");
  assert.match(page, /<FlowBuilderModal open=\{!!openFlowId\}/);
});

// -- (e) ARGUS: Needs you and History across every flow ------------------------------

const FLOW_A = { flow_id: "a", name: "New leads", tags: ["spark"] };
const FLOW_B = { flow_id: "b", name: "Booked", tags: ["oliver"] };
const run = (o) => ({ flow_run_id: "r", person_key: "contact:9", person_name: null, status: "held", current_node_id: "n2", entered_at: "2026-10-14T10:00:00Z", ended_at: null, end_reason: null, steps: [], ...o });

test("Needs you: pending approval cards and runs held on an ARGUS draft; a run held for the plan is not the owner's (M6)", () => {
  const items = flowNeedsYou([
    { flow: FLOW_A, approvals: [
      { flow_approval_id: "ap1", send_day: "2026-10-15", status: "pending", held_runs: 3 },
      { flow_approval_id: "ap0", send_day: "2026-10-14", status: "approved", held_runs: 2 },
    ], heldRuns: [] },
    { flow: FLOW_B, approvals: [], heldRuns: [
      run({ flow_run_id: "r1", person_name: "Dana Ruiz", steps: [{ node_id: "n2", step_key: "argus.ask_marketer", status: "held", outcome: null, sentence: "Waiting for the owner to approve the draft.", started_at: "2026-10-14T11:00:00Z", attempt: 1 }] }),
      run({ flow_run_id: "r2", steps: [{ node_id: "n1", step_key: "spark.send_campaign", status: "held", outcome: null, sentence: "We could not check the plan.", started_at: null, attempt: 1 }] }),
      run({ flow_run_id: "r3", status: "active", steps: [{ node_id: "n1", step_key: "argus.ask_marketer", status: "ok", outcome: null, sentence: null, started_at: null, attempt: 1 }] }),
    ] },
  ], (k) => (k === "argus.ask_marketer" ? "Ask your marketer to draft" : "A step"));
  assert.equal(items.length, 2);
  // 20 Oct 2026: the card carries who it would send to (none read here).
  assert.deepEqual(items[0], { kind: "approval", flow: FLOW_A, approval_id: "ap1", send_day: "2026-10-15", held_runs: 3, people: [] });
  assert.deepEqual(items[1], { kind: "draft", flow: FLOW_B, run_id: "r1", person: "Dana Ruiz", step: "Ask your marketer to draft", sentence: "Waiting for the owner to approve the draft.", since: "2026-10-14T11:00:00Z" });
});

test("History across flows: failed first, then newest, each run with its flow, capped", () => {
  const rows = mergeFlowHistory([
    { flow: FLOW_A, runs: [run({ flow_run_id: "a1", status: "done", ended_at: "2026-10-14T12:00:00Z" }), run({ flow_run_id: "a2", status: "failed", ended_at: "2026-10-13T12:00:00Z" })] },
    { flow: FLOW_B, runs: [run({ flow_run_id: "b1", status: "waiting", entered_at: "2026-10-14T13:00:00Z" })] },
  ]);
  assert.deepEqual(rows.map((r) => r.flow_run_id), ["a2", "b1", "a1"]);
  assert.equal(rows[1].flow.name, "Booked");
  assert.equal(mergeFlowHistory([{ flow: FLOW_A, runs: [run({ flow_run_id: "x" }), run({ flow_run_id: "y" })] }], 1).length, 1);
});

test("ARGUS -> Workflows draws the flows' Needs you and History, counted in the tab", () => {
  const page = tick(read("src/pages/argus/ArgusWorkflowsPage.tsx"));
  assert.match(page, /<FlowsNeedsYou onCount=\{setFlowNeeds\} \/>/);
  assert.match(page, /\{tab === "history" && <FlowsHistory \/>\}/);
  const act = tick(read("src/components/flows/FlowsActivity.tsx"));
  assert.match(act, /flows\.approvals\(f\.flow_id\), flows\.runs\(f\.flow_id, \{ status: "held", limit: 50 \}\)/);
  assert.match(act, /flows\.runs\(f\.flow_id, \{ limit: 20 \}\)/);
  assert.match(act, /Promise\.allSettled/);
  assert.match(act, /could not be read, so/, "a flow that failed to load is said, never dropped silently");
  assert.match(act, /await flows\.decide\(it\.flow\.flow_id, it\.approval_id, d\)/);
});

test("a run that reached End shows no raw reason line", () => {
  assert.equal(endReasonWords("end"), null);
  assert.equal(endReasonWords("no_next"), "There was no step after the last one.");
});

test("the new screens use plain words and no color outside productTheme", () => {
  const files = ["src/components/flows/FlowsActivity.tsx", "src/components/flows/FlowsList.tsx", "src/components/flows/ProductWorkflowsLink.tsx", "src/components/flows/FlowBuilderModal.tsx"];
  const words = files.flatMap((f) => screenWords(read(f))).join(" | ");
  for (const bad of [/\btenant\b/i, /\bJSON\b/, /\bpayload\b/i, /\bstep_key\b/, /\bundefined\b/, /\btemplate_key\b/]) assert.equal(bad.test(words), false, `${bad} on screen`);
  assert.equal(/enquir|colour|optimis/i.test(words), false);
  for (const f of files) assert.equal(/#[0-9a-fA-F]{6}\b/.test(tick(read(f))), false, `${f} has a hex color`);
});
