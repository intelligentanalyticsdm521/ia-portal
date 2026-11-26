// Process-flow phase 3 (2026-10-15), the Portal: executed where the decision is
// pure (lib/flowDefinition, lib/chatFlow, lib/webhookConnections,
// lib/automationKnobs, the /me/flows/connections client over a stubbed fetch),
// source-pinned where it is a React screen (the runner imports pure modules).
//
//   (a) the palette shows ARION, STELLA and Custom from the catalog, product
//       colors from productTheme, a locked group says what the plan needs;
//       ARION -> Workflows and STELLA -> Workflows (the flow list by tag);
//       Integrations -> Webhook connections (in + out, Use in a flow).
//   (b) the website chat card opens the one builder through LUMEN's as-flow
//       route (read + write) with the chat connector's steps.
//   (d) ARGUS -> Workflows -> Automations lists every per-feature knob.
//
// MUTATIONS RUN (edit -> npm test -> restore), one per guard:
//   M1 groupLock: `s.allowed !== false` -> `s.allowed === true`            -> "a group with an undecided step is not locked" RED
//   M2 localCheck: drop the "goes nowhere yet" push                          -> "a button that goes nowhere" RED
//   M3 setNodeOutcomes: drop the `renamed[l]` lookup                         -> "a renamed button keeps where it goes" RED
//   M4 WebhookConnectionsPage: `events: []` -> `events: ["contact.created"]` -> "an outgoing connection made here is flows only" RED
//   M5 FlowBuilderModal: drop `!isChat &&` before the Switch on button     -> "a chat has no Switch on" RED
//   M6 automationKnobs: point spark_rules at /app/services/spark_rulez      -> "every knob opens a page that exists" RED
//   M7 insertNode: `{ "Button 1": old }` -> `{ "Button 1": null }`          -> "an Offer buttons step keeps what came after" RED
import { test, describe, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stripComments, screenWords } from "./helpers/screenWords.mjs";
import {
  normalizeCatalog, catalogIndex, groupLock, stepLock, findWebhookStart, connectionFieldKey, connectionValue,
  webhookStartDefinition, insertNode, emptyDefinition, parseDefinition, stepSummary, parseForm, fromFormValue, tagToOffer,
} from "../src/lib/flowDefinition.ts";
import { CHAT_AS_FLOW, CHAT_CONNECTOR, normalizeChatFlow, setNodeOutcomes, localCheck, hasOwnOutcomes, sparkErrorBody } from "../src/lib/chatFlow.ts";
import {
  normalizeInbound, createdInbound, normalizeOutbound, outboundUseWords, addressProblem, lastCallWords, inboundUrl,
} from "../src/lib/webhookConnections.ts";
import { AUTOMATION_KNOBS, KNOB_PRODUCTS, knobGroups } from "../src/lib/automationKnobs.ts";
import { listConnections, createConnection, updateConnection, deleteConnection, rotateConnectionSecret } from "../src/lib/flowsApi.ts";
import { SERVICE_CATALOG } from "../src/config/serviceCatalog.ts";
import { workflowsTabFrom, workflowsTabMoved } from "../src/lib/chatWorkflows.ts";
import { gateExemptServiceKey } from "../src/lib/productAccess.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const code = (rel) => stripComments(read(rel));

const builder = code("src/components/flows/FlowBuilderModal.tsx");
const look = read("src/components/flows/flowLook.ts");
const card = code("src/components/spark/ChatWorkflowCard.tsx");
const argus = code("src/pages/argus/ArgusWorkflowsPage.tsx");
// Raw: SubNav carries "/*" inside strings, which the comment stripper would read as a comment.
const nav = read("src/components/SubNav.tsx");
const router = read("src/pages/ServiceRouter.tsx");
const shell = code("src/components/AppShell.tsx");
// 23 Oct 2026: ARION's (and OLIVER's) Workflows page is gone; the Dashboard links the one builder filtered (flows/productWorkflowsLinks).
const productLinks = code("src/components/flows/productWorkflowsLinks.ts");
const connPage = code("src/pages/flows/WebhookConnectionsPage.tsx");
const automations = code("src/components/flows/AutomationsList.tsx");
const FIXTURE = JSON.parse(read("test/fixtures/feature-keys.json"));
const FIXTURE_KEYS = new Set(Array.isArray(FIXTURE) ? FIXTURE : FIXTURE.keys);

// A catalog answer the way platform-api shapes it, with the phase-3 connectors.
const CATALOG = normalizeCatalog({ data: [
  { connector_key: "custom", product_key: null, display_name: "Custom", sort: 70, steps: [
    // As platform-api migration 057 seeds them.
    { step_key: "custom.start_webhook", kind: "start", display_name: "A webhook receives a call", form_json: '[{"key":"connection_id","label":"Webhook","type":"webhook_in","required":true,"match":"connection_id"}]', feature_key: "flow_custom_steps", allowed: false, needs: "a Business plan" },
    { step_key: "custom.call_webhook", kind: "action", display_name: "Call a webhook", form_json: '[{"key":"connection_id","label":"Webhook","type":"webhook","required":true}]', feature_key: "flow_custom_steps", allowed: false, needs: "a Business plan" },
  ] },
  { connector_key: "spark", product_key: "spark", display_name: "SPARK", sort: 10, steps: [
    { step_key: "spark.add_tag", kind: "action", display_name: "Add a tag", allowed: true },
  ] },
  { connector_key: "arion", product_key: "arion", display_name: "ARION", sort: 30, steps: [
    { step_key: "arion.start_form_submitted", kind: "start", display_name: "A website form is submitted", feature_key: "arion_flows", allowed: true },
    { step_key: "arion.ask_review", kind: "action", display_name: "Ask for a review", feature_key: "arion_flows", allowed: false, needs: "ARION Pro" },
    { step_key: "arion.draft_post", kind: "action", display_name: "Ask your web person to draft a post", feature_key: "arion_flows", allowed: false, needs: "ARION Pro" },
  ] },
  { connector_key: "stella", product_key: "stella", display_name: "STELLA", sort: 40, steps: [
    { step_key: "stella.add_expense_line", kind: "action", display_name: "Add an expense line", feature_key: "stella_flows", allowed: null },
    { step_key: "stella.run_report", kind: "action", display_name: "Run a report and email it", form_json: '[{"key":"saved_report_id","label":"Saved report (optional)","type":"stella_report"}]', feature_key: "stella_report_scheduled", allowed: true },
  ] },
] });
const INDEX = catalogIndex(CATALOG);

describe("(a) the palette: ARION, STELLA and Custom come from the catalog", () => {
  test("the groups are the catalog's, in its order, with each product's own key", () => {
    assert.deepEqual(CATALOG.map((c) => c.connector_key), ["spark", "arion", "stella", "custom"]);
    assert.equal(CATALOG.find((c) => c.connector_key === "custom").product_key, null, "Custom belongs to no product: the neutral look");
    // Phase 4 (15 Oct 2026): the library flattens the catalog's rows and groups them by what a step does.
    // A row the catalog says cannot be added now (inactive, coming soon) stays out (catalogOffers).
    // 19 Oct 2026: the + picker (the same library, over the canvas) leaves the triggers out (hideTriggers).
    // 25 Nov 2026: `ida` is the catalog without the outside apps (their rows are a list of their own, never tiles).
    assert.match(builder, /const ida = \(apps \? catalogForChip\(catalog, chip\) : catalog\)\.filter\(\(c\) => !isAppConnector\(c\)\);/);
    assert.match(builder, /ida\.flatMap\(\(c\) => c\.steps\.filter\(\(s\) => catalogOffers\(s\) && \(\(s\.kind === "start" && !hideTriggers\) \|\| isAddable\(s\)\)\)/, "the library maps the catalog, never a list of its own");
  });

  test("a locked group says the plan it needs; a group with something addable says nothing (M1)", () => {
    const arion = CATALOG.find((c) => c.connector_key === "arion").steps.filter((s) => s.kind !== "start");
    assert.equal(groupLock(arion), "Needs ARION Pro");
    assert.equal(groupLock([{ allowed: false, needs: "ARION Pro" }, { allowed: false, needs: "a Business plan" }]), "Not in your plan", "two plans: no single plan named");
    assert.equal(groupLock([{ allowed: false, needs: "ARION Pro" }, { allowed: true, needs: null }]), null);
    assert.equal(groupLock([{ allowed: false, needs: "ARION Pro" }, { allowed: null, needs: null }]), null, "a group with an undecided step is not locked");
    assert.equal(groupLock([]), null);
    assert.match(builder, /const groupLocked = groupLock\(rows\.map\(\(r\) => r\.s\)\);/, "a library group the plan leaves out says so in its header");
    assert.equal(stepLock(INDEX.get("arion.ask_review")).words, "Needs ARION Pro", "each locked row says it too");
  });

  test("the product colors come from productTheme; the icons follow what the key says", () => {
    assert.match(look, /import \{ productColor \} from "\.\.\/\.\.\/config\/productTheme";/);
    for (const rule of ["start_webhook$", "call_webhook$", "start_weekly$", "[/form/, FileInput]", "[/review/, Star]", "expense|invoice", "[/report/, ChartColumn]", "[/\\.say$/, MessageSquare]", "[/\\.choose$/, MousePointerClick]"]) {
      assert.ok(look.includes(rule), `an icon rule for ${rule}`);
    }
    for (const f of ["src/components/flows/flowLook.ts", "src/components/flows/FlowBuilderModal.tsx", "src/components/flows/AutomationsList.tsx",
      "src/components/flows/ProductWorkflowsLink.tsx", "src/components/flows/productWorkflowsLinks.ts", "src/pages/flows/WebhookConnectionsPage.tsx", "src/lib/chatFlow.ts", "src/lib/webhookConnections.ts", "src/lib/automationKnobs.ts"]) {
      const c = code(f);
      assert.equal(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/.test(c), false, `${f}: no color written out`);
      assert.equal(/\b(bg|text|border|ring)-(emerald|amber|rose|sky|orange|indigo|red|green|yellow|lime|violet|purple)-\d/.test(c), false, `${f}: status colors come from TONE`);
    }
  });

  test("a step from ARION or STELLA asks to show the flow there; Custom never asks", () => {
    assert.equal(tagToOffer(["spark"], INDEX.get("arion.ask_review")), "arion");
    assert.equal(tagToOffer(["spark"], INDEX.get("stella.add_expense_line")), "stella");
    assert.equal(tagToOffer(["spark"], INDEX.get("custom.call_webhook")), null);
  });

  test("the inbound webhook, STELLA report and chat tool pickers are form types", () => {
    const form = parseForm([{ key: "connection_id", type: "webhook_in" }, { key: "tool_id", type: "tool" }, { key: "saved_report_id", type: "stella_report" }, { key: "x", type: "made_up" }]);
    assert.deepEqual(form.map((f) => f.type), ["webhook_in", "tool", "stella_report", "text"]);
    assert.equal(fromFormValue(form[0], "6f1c0c1e-0000-4000-8000-000000000001"), "6f1c0c1e-0000-4000-8000-000000000001");
    assert.equal(fromFormValue(form[1], "12"), 12);
    assert.match(builder, /field\.type === "webhook_in" \|\| field\.type === "stella_report" \|\| field\.type === "tool"/);
    assert.match(builder, /flows\.connections\(\)\.then/);
    assert.match(builder, /stella\.getFull<\{ data: Lookups\["reports"\] \}>\("\/reporting\/saved"\)/);
    assert.match(builder, /Make or change incoming web addresses in Integrations, Webhook connections\./);
  });
});

describe("(a) ARION -> Workflows (and STELLA's, in ARGUS -> Workflows): the one flow list by tag", () => {
  test("menu rows, catalog pages and router cases", () => {
    // 23 Oct 2026 (Brandon: "Nothing is 'on it's own'"): ARION's one-row Workflows
    // section is gone; the catalog row stays (it names the lock card and the
    // address opens ARGUS -> Workflows ?tag=arion, where arion_flows walls it).
    assert.doesNotMatch(nav, /key: "arion_flows"/);
    assert.doesNotMatch(nav, /sectionId: "arion_workflow"/);
    const row = SERVICE_CATALOG.find((s) => s.key === "arion_flows");
    assert.ok(row, "arion_flows catalog row");
    assert.equal(row.route, "/app/services/argus_workflows?tag=arion");
    assert.doesNotMatch(router, /case 'arion_flows'/);
    // 23 Oct 2026 (Brandon: one home for workflows): STELLA has no Workflows
    // section; its workflows are ARGUS -> Workflows ?tag=stella, and the old
    // address redirects there (test/stella-tags-workflows-coa-import.test.mjs).
    assert.doesNotMatch(nav, /key: "stella_flows"/);
    assert.equal(SERVICE_CATALOG.find((s) => s.key === "stella_flows"), undefined);
    assert.doesNotMatch(router, /case 'stella_flows'/);
  });

  test("each product's Dashboard link opens ARGUS -> Workflows filtered to it, walled on its own key", () => {
    assert.match(productLinks, /route: "\/app\/services\/argus_workflows\?tag=arion"/);
    assert.match(productLinks, /gate: "arion_flows"/);
    assert.match(argus, /<PlanWall serviceKey=\{WORKFLOW_PRODUCT_FILTERS\[productFilter\]\.gate\}>\s*<FlowsList key=\{productFilter\}[^>]*tag=\{productFilter\} newTags=\{\[productFilter\]\}/);
  });
});

describe("(a) Integrations -> Webhook connections", () => {
  // 11 Nov 2026 (Brandon: integrations and webhooks move from FORGE to ARGUS): ARGUS > Connections, the key and address unchanged.
  test("a menu row under ARGUS > Connections, gated by the platform's Custom flow steps, and the rail stays on it", () => {
    const argus = nav.slice(nav.indexOf("const ARGUS_NAV"), nav.indexOf("export const SUB_NAV_CONFIGS"));
    assert.match(argus, /\{ key: "flow_custom_steps", label: "Webhook connections", route: "\/app\/services\/flow_custom_steps" \}/);
    const forge = nav.slice(nav.indexOf("const FORGE_NAV"), nav.indexOf("const PLACEHOLDER_NAV"));
    assert.doesNotMatch(forge, /flow_custom_steps|forge_integrations/, "FORGE keeps custom software only");
    assert.ok(FIXTURE_KEYS.has("flow_custom_steps"), "flow_custom_steps is a catalog key");
    assert.equal(SERVICE_CATALOG.find((s) => s.key === "flow_custom_steps")?.section, "FORGE");
    assert.match(router, /if \(service\.key === 'flow_custom_steps'\) \{[\s\S]{0,200}<WebhookConnectionsPage \/>/);
    assert.match(shell, /const PLATFORM_PAGE_PRODUCT: Record<string, ProductKey> = \{ flow_custom_steps: "argus", forge_integrations: "argus" \};/);
  });

  test("incoming reads /me/flows/connections as platform-api answers it: address, status, secret hint", () => {
    const rows = normalizeInbound({ data: [
      { connection_id: "c1", name: "Typeform", status: "active", address: "https://api.example.test/hooks/in/k_typeform", secret_hint: "…9f2a", last_received_at: "2026-10-15T10:00:00Z", received_count: 4 },
      { connection_id: "c2", name: "Zap", status: "paused", address: "https://api.example.test/hooks/in/k_zap" },
      { id: "c3", key: "old one", name: "" },
    ], allowed: true }, "https://api.example.test/");
    assert.equal(rows[0].url, "https://api.example.test/hooks/in/k_typeform");
    assert.equal(rows[0].key, "k_typeform", "the key is read from the address");
    assert.equal(rows[0].secret_hint, "…9f2a");
    assert.equal(rows[0].received_count, 4);
    assert.equal(rows[1].is_active, false, "paused is off");
    assert.equal(rows[2].url, "https://api.example.test/hooks/in/old%20one", "no address: built from the key");
    assert.equal(rows[2].name, "old one");
    assert.equal(inboundUrl({}, "https://api.example.test", ""), "");
    // POST answers the connection itself with the secret beside it, once.
    const made = createdInbound({ connection_id: "c4", name: "New", status: "active", address: "https://api.example.test/hooks/in/k4", secret: "whin_abc" }, "https://api.example.test");
    assert.equal(made.secret, "whin_abc");
    assert.equal(made.connection.id, "c4");
    assert.equal(createdInbound({ connection_id: "c5" }, "x").secret, null);
  });

  test("outgoing is LUMEN's subscriptions; a connection made here is flows only (M4)", () => {
    const rows = normalizeOutbound({ data: [
      { id: 7, name: "Booking tool", target_url: "https://book.example.test/hook", events: "[]", is_active: true, last_status: 200, last_fire_at: "2026-10-15T09:00:00Z" },
      { id: 8, name: "Old", target_url: "https://x.example.test", events: '["contact.created"]', is_active: false },
    ] });
    assert.deepEqual(rows.map((r) => r.events.length), [0, 1]);
    assert.equal(outboundUseWords(rows[0]), "Only your flows call it (the Call a webhook step).");
    assert.match(outboundUseWords(rows[1]), /also fires on 1 SPARK event/);
    assert.match(connPage, /spark\.post<[^>]+>\(OUTBOUND, \{ name, target_url: url, events: \[\] \}\)/);
    assert.match(lastCallWords("2026-10-15T09:00:00Z", 500), /failed \(500\)/);
    assert.equal(lastCallWords(null), "Not called yet");
  });

  test("a typed address is checked before it is saved", () => {
    assert.equal(addressProblem(""), "Type the web address to call.");
    assert.match(addressProblem("not a url"), /not a web address/);
    assert.match(addressProblem("ftp://files.example.test"), /not a web address/);
    assert.match(addressProblem("https://localhost"), /no real host/);
    assert.equal(addressProblem("https://book.example.test/hook"), null);
  });

  test("Use in a flow: incoming makes a workflow that starts on the address; outgoing one that calls it", () => {
    const start = findWebhookStart(CATALOG);
    assert.equal(start.step_key, "custom.start_webhook");
    assert.equal(connectionFieldKey(start), "connection_id");
    const def = webhookStartDefinition(start, { id: "c1", key: "k_typeform" });
    assert.deepEqual(def.start, { step_key: "custom.start_webhook", config: { connection_id: "c1" } }, "the start names the connection by its id, as the engine matches it");
    assert.equal(connectionValue("connection_key", { id: "c1", key: "k_typeform" }), "k_typeform", "a field named for the key stores the key");
    assert.equal(findWebhookStart(normalizeCatalog({ data: [{ connector_key: "spark", steps: [{ step_key: "spark.start_event", kind: "start" }] }] })), null);
    assert.match(connPage, /kind === "in" \? findWebhookStart\(catalog\) : findWebhookStep\(catalog\)/);
    assert.match(connPage, /if \(lock\.locked\) \{ say\(key/, "a locked start or step is said, nothing made");
    assert.match(connPage, /flows\.create\(\{ name, tags: CONNECTION_FLOW_TAGS, definition \}\)/);
    assert.match(connPage, /<FlowBuilderModal open=\{!!openFlowId\} flowId=\{openFlowId\}/);
  });

  test("the secret is shown once, and delete asks in the app's own dialog", () => {
    assert.match(connPage, /Copy it now: it is not shown again\./);
    assert.match(connPage, /<ConfirmDialog ask=\{ask\}/);
    assert.equal(/(?<![.\w$])(?:window\s*\.\s*)?(confirm|prompt|alert)\s*\(/.test(connPage), false);
  });
});

describe("the /me/flows/connections client (stubbed fetch)", () => {
  const realFetch = globalThis.fetch;
  afterEach(() => { globalThis.fetch = realFetch; });
  const P = { baseUrl: "https://api.example.test", bearerToken: "t0k", tenantId: "biz-1" };
  function stub(answer, status = 200) {
    const calls = [];
    globalThis.fetch = async (url, init) => { calls.push({ url, init }); return { ok: status < 400, status, text: async () => (answer == null ? "" : JSON.stringify(answer)) }; };
    return calls;
  }

  test("list, create, update and delete call the routes the contract names, signed in as the business", async () => {
    let calls = stub({ data: [{ connection_id: "c1", connection_key: "k1", name: "One" }] });
    const rows = await listConnections(P);
    assert.equal(calls[0].url, "https://api.example.test/me/flows/connections");
    assert.equal(calls[0].init.method, "GET");
    assert.equal(calls[0].init.headers.Authorization, "Bearer t0k");
    assert.equal(calls[0].init.headers["x-tenant-key"], "biz-1");
    assert.equal(rows[0].url, "https://api.example.test/hooks/in/k1");

    calls = stub({ connection_id: "c2", name: "Two", status: "active", address: "https://api.example.test/hooks/in/k2", secret: "s3cret" }, 201);
    const made = await createConnection(P, { name: "Two" });
    assert.equal(calls[0].init.method, "POST");
    assert.deepEqual(JSON.parse(calls[0].init.body), { name: "Two" });
    assert.equal(made.secret, "s3cret");

    calls = stub({ connection_id: "c2", status: "paused" });
    await updateConnection(P, "c 2", { is_active: false });
    assert.equal(calls[0].url, "https://api.example.test/me/flows/connections/c%202");
    assert.equal(calls[0].init.method, "PUT");
    assert.deepEqual(JSON.parse(calls[0].init.body), { status: "paused" }, "the route takes status, not is_active");
    calls = stub({});
    await updateConnection(P, "c2", { name: "Renamed", is_active: true });
    assert.deepEqual(JSON.parse(calls[0].init.body), { name: "Renamed", status: "active" });

    calls = stub({ connection_id: "c2", address: "https://api.example.test/hooks/in/k2", secret: "n3w" });
    const rotated = await rotateConnectionSecret(P, "c2");
    assert.equal(calls[0].url, "https://api.example.test/me/flows/connections/c2/secret");
    assert.equal(calls[0].init.method, "POST");
    assert.equal(rotated.secret, "n3w");

    calls = stub({ deleted: true, connection_id: "c2" });
    await deleteConnection(P, "c2");
    assert.equal(calls[0].init.method, "DELETE");
    assert.equal(calls[0].init.body, undefined);
  });

  test("a refusal keeps the server's sentence (a plan that does not include it)", async () => {
    stub({ error: "feature_not_in_plan", message: "Webhook connections need a Business plan." }, 403);
    await assert.rejects(listConnections(P), (e) => e.status === 403 && /Business plan/.test(e.message));
  });
});

describe("(b) the website chat in the one builder, through the as-flow route", () => {
  test("the route is the contract's, read and written", () => {
    assert.equal(CHAT_AS_FLOW("pb 1"), "/api/v1/chat-workflows/pb%201/as-flow");
    assert.match(builder, /spark\.get<unknown>\(CHAT_AS_FLOW\(chatId\)\)/);
    assert.match(builder, /spark\.put<unknown>\(CHAT_AS_FLOW\(chatId\), \{ definition: def, name: name\.trim\(\) \|\| flow\?\.name \}\)/);
  });

  test("the answer's steps list is used; without one the chat runner's step kinds stand in, and a chat has no leave-when rules", () => {
    const withCatalog = normalizeChatFlow({ data: { playbook_id: "pb1", name: "Lawn chat", status: "live",
      definition: { version: 1, start: { step_key: "chat.chat_message", config: {} }, nodes: [{ id: "n1", step_key: "chat.say", config: { text: "Hi" } }], entry: "n1" },
      catalog: [{ connector_key: "chat", product_key: "spark", display_name: "Website chat", steps: [{ step_key: "chat.say", kind: "action" }] }] } }, "pb1");
    assert.equal(withCatalog.catalogFromServer, true);
    assert.equal(withCatalog.live, true);
    assert.deepEqual(withCatalog.catalog[0].steps.map((s) => s.step_key), ["chat.say"]);
    assert.deepEqual(withCatalog.definition.exit_tags, [], "no leave-when tags added to a chat");
    assert.equal(withCatalog.definition.goal, null);
    const bare = normalizeChatFlow({ definition: { start: { step_key: "chat.chat_message" }, nodes: [], entry: null } }, "pb2");
    assert.equal(bare.catalogFromServer, false);
    assert.equal(bare.catalog[0], CHAT_CONNECTOR);
    assert.equal(bare.playbook_id, "pb2");
    assert.equal(bare.live, false);
    assert.deepEqual(CHAT_CONNECTOR.steps.map((s) => s.step_key.split(".")[1]), ["chat_message", "say", "ask", "choose", "run_tool", "do", "handoff", "end", "rule"], "LUMEN's CHAT_CATALOG, step for step (test/chat-flow-contract.test.mjs)");
  });

  test("Offer buttons: its answers are its own; a renamed button keeps where it goes (M3)", () => {
    const choose = CHAT_CONNECTOR.steps.find((s) => s.step_key === "chat.choose");
    assert.equal(hasOwnOutcomes(choose), true);
    assert.equal(hasOwnOutcomes(INDEX.get("spark.add_tag")), false);
    const def = parseDefinition({ version: 1, start: { step_key: "chat.chat_message", config: {} }, entry: "n1", nodes: [
      { id: "n1", step_key: "chat.choose", config: {}, outcomes: { Quote: "n2", Call: "n3" } },
      { id: "n2", step_key: "chat.say", config: { text: "a" } }, { id: "n3", step_key: "chat.say", config: { text: "b" } },
    ] });
    const kept = setNodeOutcomes(def, "n1", ["Get a quote", "Call", "  ", "Call", "Book"], { "Get a quote": "Quote" });
    assert.deepEqual(kept.nodes[0].outcomes, { "Get a quote": "n2", Call: "n3", Book: null });
    assert.deepEqual(setNodeOutcomes(def, "n1", ["Call"]).nodes[0].outcomes, { Call: "n3" }, "a removed button is gone");
  });

  test("an Offer buttons step put on a line keeps what came after on its first button (M7)", () => {
    const idx = catalogIndex([CHAT_CONNECTOR]);
    let def = { ...emptyDefinition("chat.chat_message"), exit_tags: [], goal: null };
    def = insertNode(def, { fromId: null, exit: "next" }, idx.get("chat.say")).def;
    const r = insertNode(def, { fromId: null, exit: "next" }, idx.get("chat.choose"));
    const node = r.def.nodes.find((n) => n.id === r.id);
    assert.deepEqual(node.outcomes, { "Button 1": "n1" });
    assert.equal(r.detached, null);
  });

  test("the builder's own check: start, first step, known steps, required words, every button wired (M2)", () => {
    const idx = catalogIndex([CHAT_CONNECTOR]);
    const empty = localCheck({ ...emptyDefinition("chat.nope"), exit_tags: [], goal: null }, idx);
    assert.deepEqual(empty.errors.map((e) => e.node_id), ["start", null]);
    const def = parseDefinition({ version: 1, start: { step_key: "chat.chat_message", config: {} }, entry: "n1", nodes: [
      { id: "n1", step_key: "chat.choose", config: {}, outcomes: { Quote: "n2", Call: null } },
      { id: "n2", step_key: "chat.say", config: { text: "" } },
      { id: "n4", step_key: "chat.gone", config: {} },
      { id: "n5", step_key: "chat.choose", config: {}, outcomes: {} },
    ] });
    const r = localCheck(def, idx);
    const msgs = r.errors.map((e) => `${e.node_id}: ${e.message}`);
    assert.ok(msgs.includes('n1: "Call" goes nowhere yet.'), "a button that goes nowhere");
    assert.ok(msgs.includes("n2: Still needed: What IDA says."));
    assert.ok(msgs.some((m) => m.startsWith("n4: This step is not in the list any more")));
    assert.ok(msgs.includes("n5: Add at least one button."));
    assert.deepEqual(r.warnings.map((w) => w.node_id), ["n4", "n5"], "unreachable steps are named");
    assert.match(builder, /checkLines\(localCheck\(def, index\), def, index\)/);
  });

  test("a refused save lists the server's own errors over the canvas", () => {
    const body = sparkErrorBody(new Error('SPARK API 422: {"errors":[{"node_id":"n1","message":"A button needs words."}]}'));
    assert.deepEqual(body, { errors: [{ node_id: "n1", message: "A button needs words." }] });
    assert.equal(sparkErrorBody(new Error("network down")), null);
    assert.match(builder, /const refused = errorsFromBody\(sparkErrorBody\(err\)\);/);
  });

  test("a chat has no Switch on, History, Enroll or Show-under tags; its Live switch stays on the card (M5)", () => {
    assert.match(builder, /\{!isChat && \(\s*<button type="button" className=\{`spark-btn spark-btn-sm \$\{isActive/);
    assert.match(builder, /\{!isChat && \(\s*<button type="button" className="spark-btn spark-btn-secondary spark-btn-sm" disabled=\{!flow\} onClick=\{\(\) => setPanel\(\{ kind: "history" \}\)\}/);
    assert.match(builder, /\{!isChat && def\?\.start\.step_key\.endsWith\("start_manual"\)/);
    assert.match(builder, /\{!isChat && <div className="flex flex-wrap items-center gap-1" data-flow-tags/);
    assert.match(builder, /setTagOffer\(isChat \? null : tagToOffer\(tags, step\)\)/);
  });

  test("the card and ARGUS -> Workflows open it; the summaries read the chat's words", () => {
    assert.match(card, /<FlowBuilderModal open flowId=\{null\} chat=\{\{ playbookId: playbook\.playbook_id \}\}/);
    assert.match(argus, /<FlowBuilderModal open flowId=\{null\} chat=\{\{ playbookId: builderFor \}\}/);
    const idx = catalogIndex([CHAT_CONNECTOR]);
    assert.equal(stepSummary(idx.get("chat.say"), { text: "Hi there" }), '"Hi there"');
    assert.equal(stepSummary(idx.get("chat.ask"), { prompt: "Your email?" }), 'Asks "Your email?"');
    assert.equal(stepSummary(idx.get("chat.choose"), {}), "Offers buttons");
    assert.equal(stepSummary(idx.get("chat.handoff"), { text: "Back soon" }), '"Back soon", then you answer');
  });
});

describe("(d) ARGUS -> Automations: every per-feature knob, with a link (its own menu row since the fix round)", () => {
  test("its own menu row, page and catalog key; no longer a tab on ARGUS -> Workflows, whose old link lands on it", () => {
    const nav = read("src/components/SubNav.tsx");
    assert.match(nav, /\{ key: "argus_automations",\s+label: "Automations", route: "\/app\/services\/argus_automations" \}/);
    assert.ok(FIXTURE_KEYS.has("argus_automations"), "the menu row's key is a catalog key (platform-api 059)");
    assert.match(read("src/pages/ServiceRouter.tsx"), /if \(service\.key === 'argus_automations'\) \{\s+return <Suspense fallback=\{<RouteLoading \/>\}><ArgusAutomationsPage \/><\/Suspense>;/);
    assert.match(code("src/pages/argus/ArgusAutomationsPage.tsx"), /<OliverPageWrapper\s+title="Automations"[\s\S]*<AutomationsList \/>/);
    assert.ok(SERVICE_CATALOG.some((s) => s.key === "argus_automations" && s.route === "/app/services/argus_automations"));
    assert.doesNotMatch(argus, /key: "automations"|AutomationsList|tab !== "automations"/, "the tab is deleted");
    assert.match(argus, /const moved = workflowsTabMoved\(params\.get\("tab"\)\);\s+useEffect\(\(\) => \{ if \(moved\) navigate\(moved, \{ replace: true \}\); \}, \[moved, navigate\]\);/);
    assert.equal(workflowsTabMoved("automations"), "/app/services/argus_automations");
    assert.equal(workflowsTabMoved("history"), null);
    assert.equal(workflowsTabFrom("automations", false), "all", "Workflows has no Automations tab to open");
    assert.equal(gateExemptServiceKey("argus_automations"), true, "open when ARGUS is off, like Workflows: it lists the switches of work other products run");
  });

  test("every knob opens a page that exists, gated by a catalog key (M6)", () => {
    const appRoutes = read("src/App.tsx");
    for (const k of AUTOMATION_KNOBS) {
      const page = SERVICE_CATALOG.find((s) => s.route === k.route);
      const appRoute = k.route.startsWith("/app/") && appRoutes.includes(`path="${k.route.replace(/^\/app\//, "")}"`);
      assert.ok(page || appRoute, `${k.key}: ${k.route} is a page`);
      if (k.feature_key) assert.ok(FIXTURE_KEYS.has(k.feature_key), `${k.key}: ${k.feature_key} is a catalog key`);
    }
    assert.equal(new Set(AUTOMATION_KNOBS.map((k) => k.key)).size, AUTOMATION_KNOBS.length, "no knob twice");
    assert.deepEqual([...new Set(AUTOMATION_KNOBS.map((k) => k.product))], KNOB_PRODUCTS.map((p) => p.product), "every product has knobs, in menu order");
  });

  test("a knob the plan does not include says what it needs; no answer locks nothing", () => {
    const gate = { locked: (k) => k === "spark_rules", needs: () => "SPARK Business" };
    const groups = knobGroups(AUTOMATION_KNOBS, gate);
    assert.deepEqual(groups.map((g) => g.name), ["SPARK", "OLIVER", "ARION", "STELLA", "ARGUS"]);
    const rules = groups[0].rows.find((r) => r.key === "spark_rules");
    assert.equal(rules.lockWords, "Needs SPARK Business");
    assert.equal(groups[0].rows.find((r) => r.key === "spark_lifecycle").lockWords, null, "a knob with no key never locks");
    assert.ok(knobGroups(AUTOMATION_KNOBS, null).every((g) => g.rows.every((r) => r.lockWords === null)));
    assert.match(automations, /knobGroups\(AUTOMATION_KNOBS, gate\.ready \? gate : null\)/);
    assert.match(automations, /<Link key=\{k\.key\} to=\{k\.route\}/);
  });
});

describe("words on the new screens: plain, no 'tenant', no machine words", () => {
  test("presence first, then nothing banned", () => {
    const words = ["src/pages/flows/WebhookConnectionsPage.tsx", "src/components/flows/ProductWorkflowsLink.tsx", "src/components/flows/productWorkflowsLinks.ts", "src/components/flows/AutomationsList.tsx", "src/lib/automationKnobs.ts"]
      .flatMap((f) => screenWords(read(f)));
    assert.ok(words.some((w) => w.includes("New incoming connection")), "the extractor sees the page's words");
    assert.ok(words.some((w) => w.includes("Scores, routes and tags every new lead")));
    const BANNED = /\b(tenant|node|nodes|payload|JSON|HMAC|endpoint|enrollment|trigger)\b|anthropic|claude|openai/i;
    assert.deepEqual(words.filter((w) => BANNED.test(w)), []);
    assert.equal(/\benquir/i.test(words.join(" ")), false, "American spelling");
  });

  test("nothing written for one business", () => {
    for (const f of ["src/pages/flows/WebhookConnectionsPage.tsx", "src/lib/automationKnobs.ts", "src/lib/chatFlow.ts", "src/lib/webhookConnections.ts"]) {
      assert.equal(/intelligent analytics|summit lawn|\bRII\b/i.test(read(f)), false, f);
    }
  });

  test("the deleted tree is gone, and nothing imports it", () => {
    assert.equal(existsSync(path.join(ROOT, "src/components/spark/ChatWorkflowTree.tsx")), false);
    for (const f of ["src/components/spark/ChatWorkflowCard.tsx", "src/pages/argus/ArgusWorkflowsPage.tsx"]) {
      assert.equal(/ChatWorkflowTree|ChatWorkflowSteps/.test(code(f)), false, f);
    }
  });
});
