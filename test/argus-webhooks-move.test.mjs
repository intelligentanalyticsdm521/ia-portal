// test/argus-webhooks-move.test.mjs - SPARK's Webhooks moved to ARGUS > Connections > Webhooks.
//
// Brandon, 12 Nov 2026: "SPARK's Webhooks page (CRM & Marketing > Journeys & Automations >
// Webhooks: SPARK event subscriptions plus Webhook deliveries) MOVES into ARGUS > Connections as
// ONE Webhooks page beside the existing Webhook connections. Old addresses redirect to the new
// place." Audience Sync stays in SPARK; the SPARK section is renamed "Journeys".
//
// Each block goes red if the move comes apart:
//   1. Gate D parity (WORK_PROCESS section 9): every feature of the two old SPARK pages, listed
//      from their code (knowledge-base/projects/PARITY_SPARK_WEBHOOKS_TO_ARGUS_2026-11-12.md), is
//      on the ARGUS page: the page draws those two components, and each feature is still in them;
//   2. the menu: ARGUS > Connections holds Webhooks beside Webhook connections; SPARK has no
//      Webhooks row; SPARK's section is "Journeys" with Tasks, Journeys, Approvals, Audience Sync;
//   3. the gate did not move: the route is SPARK's product gate and the spark_webhooks plan wall,
//      the Deliveries tab its own key's wall, the row locks on SPARK (never on ARGUS);
//   4. the old addresses redirect, keeping the query;
//   5. the tutorials teach the new place (Tour, Self Guided, How To, Ask IDA), and on-screen words
//      carry no em dash and never "Journeys & Automations".
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { readMenus } from "../scripts/gen-help-index.mjs";
import {
  ARGUS_WEBHOOKS_ROUTE, MOVED_ROW_PRODUCT, WEBHOOKS_GATE_KEY, DELIVERIES_GATE_KEY, INBOUND_GATE_KEY, WEBHOOKS_PRODUCT,
  WEBHOOKS_TABS, WEBHOOKS_GROUPS, webhooksTab, movedWebhooksTarget,
} from "../src/lib/argusWebhooks.ts";
import { ARGUS_PAGES } from "../src/journeys/content/argusPages.ts";
import { SPARK_PAGES } from "../src/journeys/content/sparkPages.ts";
import { TOPIC as ARGUS_BASICS } from "../src/help/howto/argus-basics.ts";
import { PAGE_TERMS } from "../src/help/helpTerms.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const MENUS = readMenus();
const PAGE = read("src/pages/argus/ArgusWebhooksPage.tsx");
const SUBS = read("src/pages/spark/SparkWebhooksPage.tsx");
const DELIV = read("src/pages/spark/SparkWebhookDeliveriesPage.tsx");
const SHELL = read("src/components/spark/SparkPageShell.tsx");
const INB = read("src/pages/spark/SparkInboundWebhooksPage.tsx");

// ── 1. Gate D parity ─────────────────────────────────────────────────────────────────────────────
// [feature, where it lives, a pattern that is only there while the feature is]. The same rows, in
// the same order, are the table in PARITY_SPARK_WEBHOOKS_TO_ARGUS_2026-11-12.md; every one is "port".
const SUBSCRIPTION_FEATURES = [
  ["List the webhooks and the events they can hear", /get<\{ data: Subscription\[\]; known_events: string\[\] \}>\("\/api\/v1\/webhook-subscriptions"\)/],
  ["New webhook button", /<Plus className="h-4 w-4" \/> New webhook/],
  ["Empty state with New webhook", /No webhooks yet/],
  ["Drawer: Name", /<span className="block text-xs font-semibold text-slate-700">Name<\/span>/],
  ["Drawer: Where should we send it?", /Where should we send it\?/],
  ["Drawer: pick the events, with the count picked", /\{form\.events\.length\} of \{knownEvents\.length\} picked/],
  ["Checks: name, address, https, at least one event", /Give it a name[\s\S]*Where should we send it\?"\)[\s\S]*not a full web address[\s\S]*Pick at least one thing/],
  ["Create webhook (POST)", /post<\{ data: \{ name: string; signing_secret: string \} \}>\("\/api\/v1\/webhook-subscriptions"/],
  ["Signing secret shown once, Copy, I have it", /Copy this now: you cannot see it again[\s\S]*<CopyOnce text=\{freshSecret\.secret\} \/>[\s\S]*I have it/],
  ["Edit and Save changes (PATCH)", /onClick=\{\(\) => openEdit\(row\)\}[\s\S]*"Save changes"/],
  ["Turn on / Turn off", /row\.is_active \? "Turn off" : "Turn on"/],
  ["Switch it off for good (DELETE) with its notice", /del\(`\/api\/v1\/webhook-subscriptions\/\$\{row\.id\}`\)[\s\S]*is switched off\. Nothing else will be sent to it\./],
  ["Send test with its notice", /post\(`\/api\/v1\/webhook-subscriptions\/\$\{row\.id\}\/test`[\s\S]*Test sent to/],
  ["Use in a flow (a journey with the Call a webhook step, opened in the builder)", /data-webhook-use-in-flow=\{row\.id\}[\s\S]*<FlowBuilderModal open=\{!!openFlowId\}/],
  ["Use in a flow: the step missing or locked says why", /The Call a webhook step is not in your list of steps yet[\s\S]*Calling a webhook from a flow/],
  ["What we sent it: the last 25 for one webhook", /\/deliveries\?limit=25[\s\S]*What we sent it/],
  ["Its log columns: When, What happened, Answer, Tries, Problem", />When<[\s\S]*>What happened<[\s\S]*>Answer<[\s\S]*>Tries<[\s\S]*>Problem</],
  ["Row: Off pill, last answer, failures in a row, address, events, last sent", />Off<\/span>[\s\S]*<StatusPill code=\{row\.last_status\} \/>[\s\S]*in a row failed[\s\S]*\{row\.target_url\}[\s\S]*events\.map[\s\S]*Last sent/],
  ["Not fired yet", /Not fired yet/],
  ["Header counts: on, failing, link to every delivery", /<strong className="text-slate-900">\{active\.length\}<\/strong> on[\s\S]*failing, check the log[\s\S]*Every delivery, across all of them/],
  ["The (?) explanation", /help="A webhook is a message we POST/],
  ["A failed list is shown, not swallowed", /setError\(err\);/],
];
const DELIVERY_FEATURES = [
  ["Tiles: Total, Success, Failed, Pending, Avg ms", /label="Total"[\s\S]*label="Success"[\s\S]*label="Failed"[\s\S]*label="Pending"[\s\S]*label="Avg ms"/],
  ["Summary for the window", /\/api\/v1\/webhook-deliveries\/summary\?days=\$\{days\}/],
  ["Filter: Days 1, 7, 30", /<option value=\{1\}>1<\/option>[\s\S]*<option value=\{7\}>7<\/option>[\s\S]*<option value=\{30\}>30<\/option>/],
  ["Filter: Status All, Success, Failed, Pending", /<option value="all">All<\/option>[\s\S]*<option value="success">Success<\/option>[\s\S]*<option value="failed">Failed<\/option>[\s\S]*<option value="pending">Pending<\/option>/],
  ["Filter: Event type (typed, waits a moment)", /setTimeout\(\(\) => setDebouncedEventType[\s\S]*placeholder="e\.g\. contact\.created"/],
  ["Clear the filters", />\s*Clear\s*</],
  ["Columns: Time, Status, Event, Subscription, Attempts, Duration", />Time<[\s\S]*>Status<[\s\S]*>Event<[\s\S]*>Subscription<[\s\S]*>Attempts<[\s\S]*>Duration</],
  ["Time ago, exact time on hover", /title=\{fmtAbsolute\(row\.occurred_at\)\}[\s\S]*\{timeAgo\(row\.occurred_at\)\}/],
  ["Open a row: Target URL, Occurred, Delivered, Next retry, Error, Event ID", /Target URL[\s\S]*Occurred[\s\S]*Delivered[\s\S]*Next retry[\s\S]*Error[\s\S]*Event ID/],
  ["Open a row: Payload and Response body (fetched when opened)", /\/deliveries\/\$\{id\}`[\s\S]*Payload[\s\S]*prettyJson\(detail\.payload_json\)[\s\S]*Response body/],
  ["Retry a failed delivery", /post\(`\/api\/v1\/webhook-deliveries\/\$\{row\.id\}\/retry`[\s\S]*kind === "fail" &&[\s\S]*Retry/],
  ["Load more, 100 at a time, End of delivery log", /const PAGE_SIZE = 100;[\s\S]*"Load more"[\s\S]*End of delivery log\./],
  ["Refresh", /<RefreshCw className="h-4 w-4" \/> Refresh/],
  ["Top events and By status", /title="Top events"[\s\S]*title="By status"/],
  ["Empty state", /No webhook deliveries/],
  ["How many are loaded", /deliver\$\{total === 1 \? "y" : "ies"\} loaded/],
  ["The (?) explanation", /help="Outbound webhook delivery log\./],
];

// Inbound webhooks (the receivers other systems send leads to) joined the page on 12 Nov 2026 as its
// third group; listed from SparkInboundWebhooksPage.tsx, all "port".
const INBOUND_FEATURES = [
  ["List the receivers (name, address, Live or Off, how many received, last received)", /\/api\/v1\/inbound-webhooks"\)[\s\S]*\/hooks\/\{h\.slug\}[\s\S]*>Live<[\s\S]*>Off<[\s\S]*received\{h\.last_received_at/],
  ["Header: count of active receivers", /receivers`/],
  ["New receiver button", /<Plus className="h-4 w-4" \/> New receiver/],
  ["Empty states: no receivers, select one to inspect", /No receivers yet\.[\s\S]*Select a receiver to inspect recent events\./],
  ["Form: Name, Description", /label="Name"[\s\S]*label="Description \(optional\)"/],
  ["Form: Action (create or merge contact, fire automation event, log only)", /Create \/ merge contact[\s\S]*Fire automation event[\s\S]*Log only \(inspect payloads\)/],
  ["Form: Field mapping (JSON, $.path) and Apply tags", /Field mapping \(JSON, \$\.path notation\)[\s\S]*Apply tags \(comma-separated, optional\)/],
  ["Form: Event trigger name (fire event)", /label="Event trigger name"/],
  ["Form: Require HMAC-SHA256 signature header", /Require HMAC-SHA256 signature header \(X-IADM-Signature or Stripe-Signature\)/],
  ["Create receiver (POST) with the mapping checked as JSON", /Field mapping must be valid JSON[\s\S]*post<CreateResp>\("\/api\/v1\/inbound-webhooks"/],
  ["Webhook ready: URL and signing secret shown once, Copy, hide", /Webhook ready[\s\S]*Signing secret \(HMAC-SHA256 over raw body\)[\s\S]*saved it, hide this/],
  ["Open a receiver: name, description, its address with Copy, its action", /\/api\/v1\/hooks\/\$\{h\.slug\}[\s\S]*Action: <strong>/],
  ["Pause / Activate (PATCH)", /is_active: !h\.is_active[\s\S]*"Pause" : "Activate"/],
  ["Disable (DELETE) with its confirm", /Disable this inbound webhook\? Future POSTs will return 404\.[\s\S]*del\(`\/api\/v1\/inbound-webhooks\/\$\{id\}`\)/],
  ["Recent events: result, email, contact or error, bad-signature flag, time", /\/events\?limit=50[\s\S]*Recent events \(\{events\.length\}\)[\s\S]*No events received yet\.[\s\S]*\(no email\)[\s\S]*signature_valid === false/],
  ["The (?) explanation", /help="Publish a URL that accepts POSTs/],
  ["A failed list is shown, not swallowed", /setError\(err\);/],
];

describe("1. Gate D: every feature of the SPARK pages is on the ARGUS page", () => {
  test("the ARGUS page draws the two SPARK pages themselves, embedded, as its two tabs", () => {
    assert.match(PAGE, /import \{ SparkWebhooksPage \} from "\.\.\/spark\/SparkWebhooksPage";/);
    assert.match(PAGE, /import \{ SparkWebhookDeliveriesPage \} from "\.\.\/spark\/SparkWebhookDeliveriesPage";/);
    assert.match(PAGE, /<SparkWebhookDeliveriesPage embedded \/>/);
    assert.match(PAGE, /<SparkWebhooksPage embedded \/>/);
    assert.deepEqual(WEBHOOKS_TABS.map((t) => t.label), ["Event subscriptions", "Deliveries"]);
    assert.match(SUBS, /export function SparkWebhooksPage\(\{ embedded = false \}[\s\S]*<SparkPageShell\s+embedded=\{embedded\}/);
    assert.match(DELIV, /export function SparkWebhookDeliveriesPage\(\{ embedded = false \}[\s\S]*<SparkPageShell\s+embedded=\{embedded\}/);
  });
  for (const [name, re] of SUBSCRIPTION_FEATURES) {
    test(`Event subscriptions: ${name}`, () => assert.match(SUBS, re));
  }
  for (const [name, re] of DELIVERY_FEATURES) {
    test(`Deliveries: ${name}`, () => assert.match(DELIV, re));
  }
  test("the ARGUS page draws the Inbound webhooks page itself, embedded, as its third group, with its own wall", () => {
    assert.match(PAGE, /import \{ SparkInboundWebhooksPage \} from "\.\.\/spark\/SparkInboundWebhooksPage";/);
    assert.match(PAGE, /data-webhooks-group="inbound"[\s\S]*<PlanWall serviceKey=\{INBOUND_GATE_KEY\}>\s*<SparkInboundWebhooksPage embedded \/>/);
    assert.match(INB, /export function SparkInboundWebhooksPage\(\{ embedded = false \}[\s\S]*<SparkPageShell\s+embedded=\{embedded\}/);
    assert.equal(WEBHOOKS_GROUPS.inbound.label, "Inbound webhooks");
    assert.doesNotMatch(INB, /WebhooksTabStrip/, "the Outbound/Inbound strip is replaced by the groups");
  });
  for (const [name, re] of INBOUND_FEATURES) {
    test(`Inbound webhooks: ${name}`, () => assert.match(INB, re));
  }
  test("embedded keeps the (?) explanation and the plan card a refused call shows", () => {
    const embedded = SHELL.slice(SHELL.indexOf("if (embedded) {"), SHELL.indexOf("if (isTierGateError(error)) {\n    return (\n      <div"));
    assert.match(embedded, /if \(isTierGateError\(error\)\)[\s\S]*<OliverUpgradeGate/);
    assert.match(embedded, /\{help && <SparkTooltip content=\{help\}/);
    assert.match(embedded, /\{actions && <div/);
    assert.match(embedded, /\{stats && <div/);
    assert.match(embedded, /\{filters && <div/);
  });
  test("the parity list in the knowledge base has every row of this test, all port", () => {
    const kb = path.join(process.env.USERPROFILE || "", "OneDrive", "Desktop", "Claude Code Session Sync", "knowledge-base", "projects", "PARITY_SPARK_WEBHOOKS_TO_ARGUS_2026-11-12.md");
    let doc = null;
    try { doc = readFileSync(kb, "utf8"); } catch { /* the pipeline has no knowledge base */ }
    if (doc === null) return;
    for (const [name] of [...SUBSCRIPTION_FEATURES, ...DELIVERY_FEATURES, ...INBOUND_FEATURES]) assert.ok(doc.includes(`| ${name} |`), name);
  });
});

// ── 2. The menu ──────────────────────────────────────────────────────────────────────────────────
describe("2. ARGUS > Connections > Webhooks; SPARK's section is Journeys", () => {
  test("Connections: Integrations, Webhook connections, Webhooks (Deliveries a merged tab)", () => {
    const conn = MENUS.argus.groups.find((g) => g.label === "Connections");
    assert.deepEqual(conn.items.map((i) => [i.key, i.label, i.route, !!i.merged]), [
      ["forge_integrations", "Integrations", "/app/services/forge_integrations", false],
      ["flow_custom_steps", "Webhook connections", "/app/services/flow_custom_steps", false],
      ["spark_webhooks", "Webhooks", ARGUS_WEBHOOKS_ROUTE, false],
      ["spark_webhook_deliveries", "Webhook deliveries", `${ARGUS_WEBHOOKS_ROUTE}?tab=deliveries`, true],
    ]);
    assert.equal(ARGUS_WEBHOOKS_ROUTE, "/app/services/argus/webhooks");
  });
  test("SPARK has no Webhooks row; its section is Journeys: Tasks, Journeys, Approvals, Audience Sync", () => {
    const keys = MENUS.spark.groups.flatMap((g) => g.items.map((i) => i.key));
    assert.ok(!keys.includes("spark_webhooks") && !keys.includes("spark_webhook_deliveries"), keys.join(","));
    assert.ok(!MENUS.spark.groups.some((g) => g.label === "Journeys & Automations"));
    const j = MENUS.spark.groups.find((g) => g.label === "Journeys");
    assert.ok(j, "a Journeys section");
    assert.deepEqual(j.items.filter((i) => !i.merged).map((i) => i.label), ["Tasks", "Journeys", "Approvals", "Audience Sync"]);
  });
  test("the page groups the kinds clearly: workflow connections, SPARK events, then Inbound webhooks", () => {
    assert.ok(PAGE.indexOf('data-webhooks-group="connections"') < PAGE.indexOf('data-webhooks-group="spark"'));
    assert.ok(PAGE.indexOf('data-webhooks-group="spark"') < PAGE.indexOf('data-webhooks-group="inbound"'));
    assert.equal(WEBHOOKS_GROUPS.connections.to, "/app/services/flow_custom_steps");
    assert.equal(WEBHOOKS_GROUPS.spark.label, "SPARK events");
  });
  test("the nested address keeps the rail and menu on ARGUS", () => {
    assert.match(read("src/components/AppShell.tsx"), /const nested = pathname\.match\(\/\^\\\/app\\\/services\\\/\(\[a-z\]\+\)\(\?:\\\/\|\$\)\/\);/);
    assert.match(read("src/components/AppShell.tsx"), /argus: "argus",/);
  });
  test("Settings > ARGUS and Integrations point at it", () => {
    const s = read("src/lib/argusSettings.ts");
    assert.match(s, /\{ label: "Webhooks", to: "\/app\/services\/argus\/webhooks" \}/);
    assert.match(s, /\{ label: "Webhooks", to: "\/app\/services\/argus\/webhooks", sentence:/);
  });
});

// ── 3. The gate did not move ─────────────────────────────────────────────────────────────────────
describe("3. SPARK's gate still applies", () => {
  const app = read("src/App.tsx");
  test("the route is SPARK's product gate and the spark_webhooks plan wall", () => {
    assert.equal(WEBHOOKS_PRODUCT, "spark");
    assert.equal(WEBHOOKS_GATE_KEY, "spark_webhooks");
    assert.match(app, /path="services\/argus\/webhooks"\s+element=\{\s+<ProductGate product=\{WEBHOOKS_PRODUCT\} serviceKey=\{WEBHOOKS_GATE_KEY\}>\s+<PlanWall serviceKey=\{WEBHOOKS_GATE_KEY\}>[\s\S]{0,120}<ArgusWebhooksPage \/>/);
  });
  test("the Deliveries tab adds its own key's wall", () => {
    assert.equal(DELIVERIES_GATE_KEY, "spark_webhook_deliveries");
    assert.match(PAGE, /<PlanWall serviceKey=\{DELIVERIES_GATE_KEY\}>\s*<SparkWebhookDeliveriesPage embedded \/>/);
  });
  test("the Inbound group keeps the key its own page had: its own plan wall, SPARK's catalog key", () => {
    assert.equal(INBOUND_GATE_KEY, "spark_inbound_webhooks");
    const keys = JSON.parse(read("test/fixtures/feature-keys.json"));
    assert.ok(new Set(keys.keys ?? keys).has("spark_inbound_webhooks"));
  });
  test("both keys are still catalog keys (SPARK Pro in the seed), never an ARGUS key", () => {
    const keys = new Set(JSON.parse(read("test/fixtures/feature-keys.json")).keys ?? JSON.parse(read("test/fixtures/feature-keys.json")));
    assert.ok(keys.has("spark_webhooks") && keys.has("spark_webhook_deliveries"));
    assert.ok(!keys.has("argus_webhooks"));
  });
  test("the menu row locks on SPARK, not on ARGUS", () => {
    assert.deepEqual({ ...MOVED_ROW_PRODUCT }, { spark_webhooks: "spark", spark_webhook_deliveries: "spark" });
    const nav = read("src/components/SubNav.tsx");
    assert.match(nav, /const movedRowLocked = \(k: string\): boolean => lockKnown\(MOVED_ROW_PRODUCT\[k\]\) === true \|\| !pageEntitled\(k, visCtx\);/);
    assert.match(nav, /FEATURE_GATING_ENABLED && \(MOVED_ROW_PRODUCT\[it\.key\] \? movedRowLocked\(it\.key\) : /);
  });
  test("the old addresses go through SPARK's gate before they redirect", () => {
    const router = read("src/pages/ServiceRouter.tsx");
    assert.match(router, /<ProductGate product=\{product\} serviceKey=\{serviceKey\}>\s*<PlanWall serviceKey=\{serviceKey\}>\s*<ServiceRouterInner \/>/);
  });
});

// ── 4. Old addresses redirect ────────────────────────────────────────────────────────────────────
describe("4. old addresses land on the new page", () => {
  test("spark_webhooks opens Event subscriptions; spark_webhook_deliveries opens Deliveries; the query stays", () => {
    assert.equal(movedWebhooksTarget("spark_webhooks"), "/app/services/argus/webhooks");
    assert.equal(movedWebhooksTarget("spark_webhook_deliveries"), "/app/services/argus/webhooks?tab=deliveries");
    assert.equal(movedWebhooksTarget("spark_webhooks", "?from=alert"), "/app/services/argus/webhooks?from=alert");
    assert.equal(movedWebhooksTarget("spark_webhook_deliveries", "?from=alert"), "/app/services/argus/webhooks?from=alert&tab=deliveries");
    assert.equal(movedWebhooksTarget("spark_inbound_webhooks"), "/app/services/argus/webhooks");
    assert.equal(movedWebhooksTarget("spark_inbound_webhooks", "?from=zapier&x=1"), "/app/services/argus/webhooks?from=zapier&x=1");
    assert.equal(movedWebhooksTarget("spark_audience_sync"), null);
    assert.equal(webhooksTab("?tab=deliveries"), "deliveries");
    assert.equal(webhooksTab(""), "subscriptions");
  });
  test("ServiceRouter redirects before the catalog lookup and no longer draws the SPARK pages", () => {
    const router = read("src/pages/ServiceRouter.tsx");
    assert.match(router, /const webhooksMovedTo = movedWebhooksTarget\(serviceKey, search\);\s+if \(webhooksMovedTo\) return <Navigate to=\{webhooksMovedTo\} replace \/>;/);
    assert.ok(router.indexOf("webhooksMovedTo") < router.indexOf("if (!service) {"));
    assert.doesNotMatch(router, /case 'spark_webhooks'|case 'spark_webhook_deliveries'|case 'spark_inbound_webhooks'/);
    assert.doesNotMatch(router, /SparkInboundWebhooksPage = lazyNamed/);
  });
  test("links inside the pages use the new address", () => {
    assert.match(SUBS, /<Link to=\{`\$\{ARGUS_WEBHOOKS_ROUTE\}\?tab=deliveries`\}/);
    assert.doesNotMatch(SUBS + INB, /"\/app\/services\/spark_(webhook|inbound)/);
  });
});

// ── 5. Tutorials and words ───────────────────────────────────────────────────────────────────────
describe("5. Tour, Self Guided, How To and Ask IDA teach the new place", () => {
  test("the Tour copy moved with the page (ARGUS's), with stops for both groups and both tabs", () => {
    assert.ok(!SPARK_PAGES.spark_webhooks, "no SPARK tour for a page SPARK's menu no longer has");
    const c = ARGUS_PAGES.spark_webhooks;
    assert.ok(c);
    assert.deepEqual(c.onPage.map((s) => s.targetSelector), ['[data-webhooks-group="connections"]', '[data-webhooks-tab="subscriptions"]', '[data-webhooks-tab="deliveries"]', '[data-webhooks-group="inbound"]']);
    assert.ok(c.doIt?.length, "Self Guided has a practice step");
    for (const sel of ['data-webhooks-group="connections"', 'data-webhooks-group="inbound"', "data-webhooks-tab={t.id}"]) assert.ok(PAGE.includes(sel), sel);
  });
  test("the How To and Ask IDA name Automations & Integrations > Connections > Webhooks", () => {
    assert.ok(ARGUS_BASICS.tour.includes("argus.spark_webhooks"));
    assert.ok(ARGUS_BASICS.selfGuided.includes("argus.spark_webhooks"));
    assert.ok(ARGUS_BASICS.sections.some((s) => (s.steps || []).some((t) => t.includes("Automations & Integrations → Connections → Webhooks"))));
    assert.ok(PAGE_TERMS.spark_webhooks.steps[0].includes("Automations & Integrations > Connections > Webhooks"));
    assert.ok(PAGE_TERMS.spark_webhooks.steps.some((t) => t.includes("Inbound webhooks: press New receiver")));
    assert.ok(ARGUS_BASICS.sections.some((s) => (s.steps || []).some((t) => t.includes("Inbound webhooks"))));
    const idx = JSON.parse(read("src/help/helpIndex.json"));
    const e = idx.entries.find((x) => x.id === "spark_webhooks");
    assert.deepEqual(e.path, ["Automations & Integrations", "Connections", "Webhooks"]);
    assert.equal(e.route, "/app/services/argus/webhooks");
    assert.equal(e.tourStep, "argus.spark_webhooks");
  });
  test("no help, tour or screen still says Journeys & Automations", () => {
    for (const rel of [
      "src/help/helpTerms.ts", "src/help/howto/sales-addon.ts", "src/help/howto/set-up-lead-gen.ts", "src/help/howto/spark-basics.ts",
      "src/journeys/leadgenSetupJourney.ts", "src/journeys/salesAddonJourney.ts", "src/pages/argus/ArgusWorkflowsPage.tsx",
      "src/pages/settings/ResponderSettingsPage.tsx", "src/pages/spark/SparkLeadRulesPage.tsx", "src/help/helpIndex.json",
    ]) assert.doesNotMatch(read(rel), /Journeys (&|&amp;|and) Automations/, rel);
  });
  test("the moved pages show no em dash", () => {
    const shown = (src) => src.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
    for (const [rel, src] of [["SparkWebhooksPage", SUBS], ["SparkWebhookDeliveriesPage", DELIV], ["SparkInboundWebhooksPage", INB], ["ArgusWebhooksPage", PAGE], ["argusWebhooks", read("src/lib/argusWebhooks.ts")]]) {
      assert.doesNotMatch(shown(src).replace(/\/\/[^\n]*/g, ""), /—/, rel);
    }
    assert.doesNotMatch(JSON.stringify(ARGUS_PAGES.spark_webhooks), /—|tenant|credits/i);
  });
});
