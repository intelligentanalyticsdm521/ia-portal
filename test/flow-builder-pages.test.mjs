// Process-flow phase 1 (2026-10-14), the Portal screens. Source-pinned where a
// screen is React (the runner imports pure modules only); executed where the
// decision is pure (the time zone in the business profile form).
//
//   SPARK -> Journeys & Automations -> Journeys: the flows (tag spark) with
//     New journey; phase 3 deleted the "Legacy journeys" section and the old
//     editor, so the page is only core.flow.
//   ARGUS -> Workflows -> All: every flow, no tag filter, the same builder.
//   SPARK -> Sales -> Call list: a menu row after Lead Inbox, a catalog page,
//     a router case, a page guide.
//   Settings -> Your business: a Time zone select saved by the profile PUT.
//   The builder reads its steps from GET /me/flows/catalog, never a list of
//   its own; a locked step cannot be added; no JSON on screen.
//
// MUTATIONS RUN (edit -> npm test -> restore):
//   P1 move the Call list row above Lead Inbox in SubNav    -> "after Lead Inbox" RED
//   P2 give ARGUS's FlowsList a tag="spark"                 -> "every flow" RED
//   P3 drop `lock.locked` from the palette button's disabled -> "a locked step cannot be added" RED
//   P4 drop timeZone from toFields                           -> "the time zone saves" RED
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stripComments, screenWords } from "./helpers/screenWords.mjs";
import { SERVICE_CATALOG } from "../src/config/serviceCatalog.ts";
import { toDraft, toFields, changedFields, EMPTY_DRAFT, FIELD_LABELS, timeZoneChoices } from "../src/lib/businessProfileForm.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

const nav = read("src/components/SubNav.tsx");
const router = read("src/pages/ServiceRouter.tsx");
const journeys = read("src/pages/spark/SparkJourneyBuilderPage.tsx");
const argus = read("src/pages/argus/ArgusWorkflowsPage.tsx");
const builder = read("src/components/flows/FlowBuilderModal.tsx");
const list = read("src/components/flows/FlowsList.tsx");
const callPage = read("src/pages/spark/SparkCallListPage.tsx");
const api = read("src/lib/flowsApi.ts");
const profilePage = read("src/pages/settings/YourBusinessPage.tsx");
const guide = read("src/journeys/content/sparkPages.ts");
const tick = (s) => stripComments(s);

test("SPARK -> Outreach -> Call list, just before Conversations (moved from Sales by the Sales & Leads menu, 2 Nov 2026)", () => {
  // The raw file: stripComments reads "/dispatch/*" in an OLIVER comment as a block
  // comment's start and eats everything up to the Outreach group's "*/".
  const code = nav;
  const news = code.indexOf('{ key: "spark_campaigns"');
  const calls = code.indexOf('{ key: "spark_call_list", label: "Call list", route: "/app/services/spark_call_list" }');
  const conv = code.indexOf('{ key: "spark_conversations"');
  assert.ok(news > 0 && calls > news && calls < conv, `Campaigns ${news}, Call list ${calls}, Conversations ${conv}`);
  assert.match(code, /path\.includes\("\/spark_call_list"\)[^\n]*return "spark_outreach"/, "opening the page expands Outreach");
});

test("the Call list is a catalog page with a router case and a page guide", () => {
  const row = SERVICE_CATALOG.find((s) => s.key === "spark_call_list");
  assert.ok(row, "serviceCatalog row");
  assert.equal(row.route, "/app/services/spark_call_list");
  assert.equal(row.section, "LUMEN");
  assert.match(router, /case 'spark_call_list': sparkPage = <SparkCallListPage \/>; break;/);
  assert.match(router, /const SparkCallListPage = lazyNamed\(\(\) => import\('\.\/spark\/SparkCallListPage'\), 'SparkCallListPage'\);/);
  assert.match(guide, /spark_call_list: \{/);
});

test("the Call list page reads the open calls and posts the outcome the contract names", () => {
  assert.match(callPage, /get<.+>\("\/api\/v1\/call-tasks\?status=open"\)/);
  assert.match(callPage, /post<.+>\(`\/api\/v1\/call-tasks\/\$\{t\.task_id\}\/outcome`, \{ outcome \}\)/);
  assert.match(callPage, /sortCallTasks\(/);
  assert.match(callPage, /CALL_OUTCOMES\.map/);
});

test("Journeys: only the flows tagged spark with New journey; the legacy section and editor are deleted (phase 3)", () => {
  const code = tick(journeys);
  assert.ok(code.indexOf('<FlowsList tag="spark" newTags={["spark"]}') > 0, "the spark flows with New journey");
  assert.equal(/data-legacy-journeys|Legacy journeys|JourneyFlowModal|\/api\/v1\/automations/.test(code), false, "no legacy section, no legacy editor, no lumen.automation read");
  assert.equal(existsSync(path.join(ROOT, "src/components/spark/journeyFlow")), false, "the legacy editor folder is gone");
});

test("the old automation builder is deleted with the legacy editor: lead rules only, and its deep link opens Journeys", () => {
  for (const gone of ["src/components/spark/SparkAutomationModal.tsx", "src/components/spark/SparkUnifiedWorkflowModal.tsx", "src/pages/spark/SparkWorkflowsAutomationsPage.tsx"]) {
    assert.equal(existsSync(path.join(ROOT, gone)), false, `${gone} is deleted`);
  }
  const rules = tick(read("src/pages/spark/SparkLeadRulesPage.tsx"));
  assert.equal(/\/api\/v1\/automations/.test(rules), false, "the rules page never reads or writes lumen.automation");
  for (const r of ["/api/v1/scoring-rules", "/api/v1/routing-rules", "/api/v1/lead-autotag-rules"]) assert.ok(rules.includes(r), `reads ${r}`);
  assert.match(router, /case 'spark_rules': sparkPage = <SparkLeadRulesPage \/>; break;/);
  assert.match(router, /case 'spark_automation_builder': sparkPage = <SparkJourneyBuilderPage \/>; break;/);
});

test("ARGUS -> Workflows -> All lists every flow (no tag) in the same builder (P2)", () => {
  const code = tick(argus);
  // 23 Oct 2026: ?tag=<product> shows one product's flows (the STELLA Dashboard
  // links ?tag=stella); without it, every flow, no tag.
  const lists = [...code.matchAll(/<FlowsList([^>]*)\/>/g)].map((m) => m[1]);
  assert.equal(lists.length, 2, "the filtered list and the every-flow list");
  const all = lists.find((p) => /title="Workflows"/.test(p));
  assert.ok(all, "FlowsList on the page");
  assert.equal(/\btag=/.test(all), false, "no tag filter");
  assert.equal(/newTags=/.test(all), false);
  assert.ok(lists.some((p) => /tag=\{productFilter\} newTags=\{\[productFilter\]\}/.test(p)), "?tag= filters, and new flows get that tag");
  // 23 Oct 2026: the filtered list is walled on the product's own key (ARION Pro, OLIVER Standard).
  assert.match(code, /\{tab === "all" && \(productFilter \? \(\s*<PlanWall serviceKey=\{WORKFLOW_PRODUCT_FILTERS\[productFilter\]\.gate\}>\s*<FlowsList/);
  assert.match(list, /<FlowBuilderModal /);
});

test("the builder's steps come from the catalog route, never a list in the file", () => {
  const code = tick(builder);
  // 25 Nov 2026: the builder also says whether it wants the outside apps (VITE_WORKFLOW_CONNECTED_APPS).
  assert.match(code, /flows\.catalog\(\{ apps: WORKFLOW_CONNECTED_APPS \}\)/);
  assert.equal(/["'`]spark\.(send|add|remove|split|update|rescore|create|set)_[a-z_]+["'`]/.test(code), false, "no SPARK step key written in the builder");
  assert.equal(/JSON\.stringify\(/.test(code), false, "nothing is shown as JSON");
});

test("a locked step cannot be added and says what the plan needs (P3)", () => {
  const code = tick(builder);
  // Phase 4: one tile for triggers and steps alike; the current trigger stays clickable so its settings can be opened.
  assert.match(code, /disabled=\{busy \|\| \(lock\.locked && !on\)\} onClick=\{\(\) => \(isTrigger \? onPickTrigger\(s\) : onPick\(s\)\)\}/);
  assert.match(code, /if \(stepLock\(step\)\.locked\) return;/, "addStep refuses a locked step too");
  assert.match(code, /\{lock\.words\}/);
});

test("Check validates on the server, Switch on activates and lists the refusals, Pause pauses", () => {
  const code = tick(builder);
  assert.match(code, /await flows\.validate\(flow\.flow_id, def\)/);
  assert.match(code, /await flows\.activate\(flow\.flow_id\)/);
  assert.match(code, /errorsFromBody\(err\.body\)/);
  assert.match(code, /await flows\.pause\(flow\.flow_id\)/);
  assert.match(code, /flows\.save\(flow\.flow_id, \{ name: [^}]+tags, definition: def, approval_required: approvalRequired, reentry \}\)/);
});

test("the time zone is named on the start card's form and the wait forms", () => {
  // 13 Nov 2026: the words live in businessProfileForm.ts flowZoneWords (saved zone, else the address's, else the named last resort).
  assert.match(builder, /const zoneWords = flowZoneWords\(timeZone, addressZone\);/);
  assert.match(builder, /const bp = await getBusinessProfile\(await flows\.params\(\)\); return \{ saved: bp\.profile\?\.timeZone \?\? null, fromAddress: bp\.timeZoneFromAddress \?\? null \};/);
});

test("the client calls exactly the contract's paths", () => {
  for (const p of [
    "`/me/flows${tag ? `?tag=${encodeURIComponent(tag)}` : \"\"}`",
    '"/me/flows", { method: "POST"',
    "`/me/flows/${encodeURIComponent(flowId)}/validate`",
    "`/me/flows/${encodeURIComponent(flowId)}/activate`",
    "`/me/flows/${encodeURIComponent(flowId)}/pause`",
    "`/me/flows/${encodeURIComponent(flowId)}/enroll`, { method: \"POST\", body: { person_keys: personKeys } }",
    "`/me/flows/${encodeURIComponent(flowId)}/runs?${q.toString()}`",
    "`/me/flows/${encodeURIComponent(flowId)}/runs/${encodeURIComponent(runId)}/retry`",
    '"/me/flows/catalog"',
    "`/me/flows/${encodeURIComponent(flowId)}/approvals`",
    "`/me/flows/${encodeURIComponent(flowId)}/approvals/${encodeURIComponent(approvalId)}/${decision}`",
  ]) assert.ok(api.includes(p), `flowsApi calls ${p}`);
  assert.match(api, /"x-tenant-key": params\.tenantId/);
});

test("the words on these screens: no account-record word, no JSON, no machine names", () => {
  const words = [builder, list, journeys, callPage].flatMap((s) => screenWords(s)).join(" | ");
  for (const bad of [/\btenant\b/i, /\bJSON\b/, /\bpayload\b/i, /\bstep_key\b/, /\bnode_id\b/, /\bflow_run\b/, /\bundefined\b/]) {
    assert.equal(bad.test(words), false, `${bad} on screen`);
  }
  assert.equal(/enquir|colour|optimis/i.test(words), false, "American spelling");
});

test("no color is written outside productTheme in the new files", () => {
  for (const [name, src] of [["builder", builder], ["list", list], ["call page", callPage], ["look", read("src/components/flows/flowLook.ts")]]) {
    assert.equal(/#[0-9a-fA-F]{6}\b/.test(tick(src)), false, `${name} has a hex color`);
  }
});

// -- Settings -> Your business: the time zone (executed) ------------------------

const PROFILE = { industry: "Gutters", languages: ["en"], timeZone: "America/Denver" };

test("the time zone loads, saves when changed, clears to null, and is labelled (P4)", () => {
  const d = toDraft(PROFILE);
  assert.equal(d.timeZone, "America/Denver");
  assert.deepEqual(changedFields(PROFILE, d), {}, "loaded and untouched: nothing to save");
  assert.deepEqual(changedFields(PROFILE, { ...d, timeZone: "America/New_York" }), { timeZone: "America/New_York" });
  assert.deepEqual(changedFields(PROFILE, { ...d, timeZone: "" }), { timeZone: null });
  assert.equal(toFields(EMPTY_DRAFT).timeZone, null);
  assert.equal(EMPTY_DRAFT.timeZone, "");
  assert.deepEqual(changedFields({ industry: "Gutters", languages: ["en"] }, toDraft({ industry: "Gutters", languages: ["en"] })), {}, "a server that has no time zone yet sees no change");
  assert.equal(FIELD_LABELS.timeZone, "Time zone");
});

test("the select offers the browser's zones and keeps a saved one this browser does not list", () => {
  const all = timeZoneChoices("");
  assert.ok(all.includes("America/Chicago"));
  assert.equal(timeZoneChoices("Mars/Olympus_Mons")[0], "Mars/Olympus_Mons");
  assert.match(profilePage, /data-time-zone-select/);
  assert.match(profilePage, /set\(\{ timeZone: e\.target\.value \}\)/);
  assert.match(profilePage, /timeZoneChoices\(draft\.timeZone\)/);
});

test("an active journey keeps running its published version: a differing saved draft is named and can be applied", () => {
  // The engine joins core.flow_version on published_version; Save alone never changes what runs.
  assert.match(builder, /sameDefinition\(def, ensureOneEnd\(flow\.published_definition\)\)/);
  assert.match(builder, /Saved as a draft\. The \$\{noun\} keeps running version/);
  assert.match(builder, /Apply changes/);
  assert.match(builder, /data-flow-apply="true"/);
  assert.match(builder, /Draft changes not applied/);
});
