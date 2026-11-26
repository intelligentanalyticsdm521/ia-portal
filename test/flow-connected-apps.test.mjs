// Connected apps in the workflow builder's picker (SCOPE_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16
// section 3.5, mockup screen 7; built 25 Nov 2026 behind VITE_WORKFLOW_CONNECTED_APPS).
// The pure rules (src/lib/flowConnectedApps.ts) and the wiring, read from the source.
// The screen itself is drawn and clicked in test/flow-connected-apps-render.test.mjs.
//
// MUTATIONS RUN (edit -> this file -> restore), one per guard:
//   A1 withoutConnectedApps: return the catalog untouched           -> "switch off" RED
//   A2 appRowPickable: drop the step.available check                -> "Not set up yet rows cannot be picked" RED
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stripComments } from "./helpers/screenWords.mjs";
import { normalizeCatalog, catalogIndex } from "../src/lib/flowDefinition.ts";
import {
  LIBRARY_CHIPS, catalogPath, isAppConnector, withoutConnectedApps, catalogForChip, appGroups, appStateWords, appRowWords, appRowPickable,
  connectionRow, appLogo, outputsLine, TURN_ON_WORDS,
} from "../src/lib/flowConnectedApps.ts";
import { readSwitch } from "../src/config/featureFlags.ts";
import { serverCatalog } from "./helpers/connectedAppsCatalog.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const CATALOG = normalizeCatalog(serverCatalog());

/* ── the switch ──────────────────────────────────────────────────────── */

test("the switch is VITE_WORKFLOW_CONNECTED_APPS, read like CONSULTING_CLIENT_V2: on in dev, OFF in a production build unless set to on", () => {
  const flags = read("src/config/featureFlags.ts");
  assert.match(flags, /export const WORKFLOW_CONNECTED_APPS: boolean = readSwitch\(viteEnv\.VITE_WORKFLOW_CONNECTED_APPS, viteEnv\.PROD !== true\);/);
  // What that line answers, for each build.
  assert.equal(readSwitch(undefined, /* PROD !== true */ true), true, "dev and the test runner: on");
  assert.equal(readSwitch(undefined, false), false, "a production build with nothing set: off");
  assert.equal(readSwitch("off", true), false);
  assert.equal(readSwitch("on", false), true, "a production build set to on");
  assert.match(read(".env.production"), /^VITE_WORKFLOW_CONNECTED_APPS=off$/m, "production says off");
});

test("the catalog is asked for apps only when the switch is on; every other caller asks for the catalog as it was", () => {
  assert.equal(catalogPath(false), "/me/flows/catalog");
  assert.equal(catalogPath(true), "/me/flows/catalog?apps=1");
  assert.equal(catalogPath(undefined), "/me/flows/catalog");
  const api = stripComments(read("src/lib/flowsApi.ts"));
  assert.match(api, /export async function getCatalog\(params: FlowCallParams, opts: \{ apps\?: boolean \} = \{\}\)/);
  assert.match(api, /catalogPath\(opts\.apps === true, "\/me\/flows\/catalog"\)/);
  assert.match(api, /opts\.apps === true \? c : withoutConnectedApps\(c\)/, "an answer that carries apps nobody asked for is stripped");
  const builder = stripComments(read("src/components/flows/FlowBuilderModal.tsx"));
  assert.match(builder, /flows\.catalog\(\{ apps: WORKFLOW_CONNECTED_APPS \}\)/, "the builder is the one caller that asks");
  assert.match(builder, /WORKFLOW_CONNECTED_APPS \? c\.value : withoutConnectedApps\(c\.value\)/, "and it drops them again itself when the switch is off");
  for (const rel of ["src/components/flows/FlowsActivity.tsx", "src/pages/flows/WebhookConnectionsPage.tsx", "src/pages/spark/SparkWebhooksPage.tsx", "src/lib/askArgusData.ts"]) {
    assert.match(stripComments(read(rel)), /flows\.catalog\(\)/, `${rel} asks for the catalog as it was`);
  }
});

test("MUTATION guard A1, switch off: withoutConnectedApps leaves exactly the catalog a server that never heard of apps would send", () => {
  const before = normalizeCatalog({ data: serverCatalog().data.filter((g) => !g.app) });
  assert.deepEqual(withoutConnectedApps(CATALOG), before);
  assert.ok(!JSON.stringify(withoutConnectedApps(CATALOG)).includes("quickbooks"));
  assert.deepEqual(withoutConnectedApps(before), before, "nothing to drop: unchanged");
  assert.equal(catalogIndex(withoutConnectedApps(CATALOG)).has("quickbooks.create_or_find_customer"), false);
});

/* ── the catalog's new fields ────────────────────────────────────────── */

test("normalizeCatalog keeps an app group (even one with no rows) with its state, and each app row's available flag and reason", () => {
  assert.deepEqual(CATALOG.filter(isAppConnector).map((c) => [c.connector_key, c.app.status, c.app.connection.state, c.steps.length]), [
    ["quickbooks", "live", "connected", 5], ["gusto", "not_set_up", "not_set_up", 1], ["xero", "coming", "coming", 0],
  ]);
  const idx = catalogIndex(CATALOG);
  assert.deepEqual([idx.get("quickbooks.read_report").available, idx.get("quickbooks.read_report").unavailable_reason], [false, "Not set up yet: IDA can't read QuickBooks reports yet."]);
  assert.equal(idx.get("quickbooks.create_or_find_customer").available, true);
  assert.equal(idx.get("oliver.send_message").available, undefined, "an IDA step carries no such flag");
  assert.equal(CATALOG.find((c) => c.connector_key === "oliver").app, undefined);
  // A group that says it is an app but is not shaped like one is not an app.
  assert.equal(normalizeCatalog({ data: [{ connector_key: "x", display_name: "X", app: "yes", steps: [{ step_key: "x.a", kind: "action" }] }] })[0].app, undefined);
});

/* ── the chips ───────────────────────────────────────────────────────── */

test("the chip row is the mockup's: All | IDA products | Connected apps | Custom", () => {
  assert.deepEqual(LIBRARY_CHIPS.map((c) => c.label), ["All", "IDA products", "Connected apps", "Custom"]);
  assert.deepEqual(LIBRARY_CHIPS.map((c) => c.key), ["all", "ida", "apps", "custom"]);
});

test("each chip narrows the list: IDA products are IDA's own steps, Custom the webhook steps, Connected apps the outside apps", () => {
  const keys = (chip) => catalogForChip(CATALOG, chip).map((c) => c.connector_key);
  assert.deepEqual(keys("all"), ["oliver", "global", "custom", "quickbooks", "gusto", "xero"]);
  assert.deepEqual(keys("ida"), ["oliver", "global"]);
  assert.deepEqual(keys("custom"), ["custom"]);
  assert.deepEqual(keys("apps"), ["quickbooks", "gusto", "xero"]);
});

/* ── the app groups ──────────────────────────────────────────────────── */

test("each app is a group row: its lettermark logo, its name, and its state on the right", () => {
  const groups = appGroups(CATALOG, "");
  assert.deepEqual(groups.map((g) => [g.key, g.name, g.logo.text, g.logo.bg, g.state]), [
    ["quickbooks", "QuickBooks Online", "qb", "#2CA01C", "Smith Plumbing LLC"],
    ["gusto", "Gusto", "G", "#F45D48", "Not set up yet"],
    ["xero", "Xero", "X", "#13B5EA", "Coming Q2 2027"],
  ]);
  assert.deepEqual(appLogo("an_app_nobody_listed"), { text: "A", bg: "#475569" });
});

test("the rows are worded exactly as the mockup words them, starts first said as Starts:, each tagged start or step", () => {
  const rows = (key) => appGroups(CATALOG, "").find((g) => g.key === key).rows.map((r) => [r.words, r.tag]);
  assert.deepEqual(rows("quickbooks"), [
    ["Starts: An invoice is paid in QuickBooks", "start"],
    ["Starts: A customer is added in QuickBooks", "start"],
    ["Create or find a customer in QuickBooks", "step"],
    ["Send an invoice to QuickBooks", "step"],
    ["Read a report from QuickBooks", "step"],
  ]);
  assert.deepEqual(rows("gusto"), [["Starts: A payroll run is processed", "start"]]);
  assert.deepEqual(rows("xero"), [], "Xero is coming: a group row and nothing to pick");
  assert.deepEqual(appRowWords({ kind: "start", display_name: "X" }), { words: "Starts: X", tag: "start" });
});

test("the state on the right: the connected account's name, Not set up yet, Coming Q2 2027; and the states the mockup did not draw say what they are", () => {
  const app = (connection, extra = {}) => ({ key: "quickbooks", short_name: "QuickBooks", status: "live", status_words: null, reason: null, connection, ...extra });
  assert.equal(appStateWords(app({ state: "connected", account_name: "Smith Plumbing LLC" })), "Smith Plumbing LLC");
  assert.equal(appStateWords(app({ state: "connected", account_name: null })), "Connected");
  assert.equal(appStateWords(app({ state: "not_set_up", account_name: null })), "Not set up yet");
  assert.equal(appStateWords(app({ state: "coming", account_name: null }, { status: "coming", status_words: "Coming Q2 2027" })), "Coming Q2 2027");
  assert.equal(appStateWords(app({ state: "not_connected", account_name: null })), "Not connected");
  assert.equal(appStateWords(app({ state: "needs_reconnect", account_name: "Company 1" })), "Needs reconnect");
  assert.equal(appStateWords(app({ state: "unknown", account_name: null })), "Could not check");
});

test("MUTATION guard A2: Not set up yet rows cannot be picked, with the reason; a live app's ready steps can, connected or not", () => {
  const by = (key) => new Map(appGroups(CATALOG, "").find((g) => g.key === key).rows.map((r) => [r.step.step_key, r]));
  const qb = by("quickbooks");
  assert.deepEqual([qb.get("quickbooks.create_or_find_customer").pickable, qb.get("quickbooks.create_or_find_customer").why], [true, null]);
  assert.equal(qb.get("quickbooks.send_invoice").pickable, true);
  assert.deepEqual([qb.get("quickbooks.read_report").pickable, qb.get("quickbooks.read_report").why], [false, "Not set up yet: IDA can't read QuickBooks reports yet."]);
  assert.equal(qb.get("quickbooks.start_invoice_paid").pickable, false);
  assert.deepEqual([by("gusto").get("gusto.start_payroll_processed").pickable, by("gusto").get("gusto.start_payroll_processed").why], [false, "Not set up yet: IDA is waiting on Gusto's approval."]);
  // Today's reality: QuickBooks itself is not set up yet. The step can still be put in a workflow (it shows Connect QuickBooks).
  const today = normalizeCatalog(serverCatalog({ qb: { state: "not_set_up", account_name: null } }));
  assert.equal(appGroups(today, "").find((g) => g.key === "quickbooks").rows.find((r) => r.step.step_key === "quickbooks.create_or_find_customer").pickable, true);
  // A row with no word from the catalog about being available is not pickable.
  assert.equal(appRowPickable({ status: "live" }, { step_key: "quickbooks.x" }), false);
  assert.equal(appRowPickable({ status: "not_set_up" }, { step_key: "gusto.x", available: true }), false, "an app that is not live offers nothing to pick");
});

test("search narrows the apps: by the app's name (all its rows stay) or by a row's words", () => {
  assert.deepEqual(appGroups(CATALOG, "quickbooks").map((g) => [g.key, g.rows.length]), [["quickbooks", 5]]);
  assert.deepEqual(appGroups(CATALOG, "payroll").map((g) => [g.key, g.rows.length]), [["gusto", 1]]);
  assert.deepEqual(appGroups(CATALOG, "report").map((g) => [g.key, g.rows.map((r) => r.words)]), [["quickbooks", ["Read a report from QuickBooks"]]]);
  assert.deepEqual(appGroups(CATALOG, "xero").map((g) => g.key), ["xero"]);
  assert.deepEqual(appGroups(CATALOG, "zzz"), []);
  assert.deepEqual(appGroups(withoutConnectedApps(CATALOG), ""), [], "no apps in the catalog: no groups");
});

/* ── the Connection row on a step ────────────────────────────────────── */

test("a step that needs a connection shows Connection: QuickBooks (<company>) with Change", () => {
  const row = connectionRow(CATALOG.find((c) => c.connector_key === "quickbooks").app);
  assert.deepEqual(row, { kind: "connected", label: "Connection", words: "QuickBooks (Smith Plumbing LLC)", change: "Change", to: "/app/services/argus/integrations/quickbooks" });
});

test("with no connection the row is Connect QuickBooks in its place; disabled with the reason while QuickBooks is not set up yet", () => {
  const app = (state, account_name = null) => ({ key: "quickbooks", short_name: "QuickBooks", status: "live", status_words: null, reason: null, connection: { state, account_name } });
  const none = connectionRow(app("not_connected"));
  assert.deepEqual([none.kind, none.button, none.disabled, none.to], ["connect", "Connect QuickBooks", false, "/app/services/argus/integrations/quickbooks"]);
  assert.equal(none.note, "Connect QuickBooks before you turn this workflow on.");
  const today = connectionRow(app("not_set_up"));
  assert.deepEqual([today.kind, today.button, today.disabled], ["connect", "Connect QuickBooks", true]);
  assert.match(today.note, /QuickBooks can't be connected yet/);
  const again = connectionRow(app("needs_reconnect", "Company 1"));
  assert.deepEqual([again.kind, again.button, again.disabled], ["connect", "Reconnect QuickBooks", false]);
  const unknown = connectionRow(app("unknown"));
  assert.deepEqual([unknown.kind, unknown.button, unknown.disabled], ["connect", "Connect QuickBooks", false]);
  assert.match(unknown.note, /could not check your QuickBooks connection/);
  assert.equal(connectionRow(undefined), null, "a step of IDA's own has no Connection row");
  assert.equal(TURN_ON_WORDS("QuickBooks"), "Connect QuickBooks before you turn this workflow on.");
});

test("the step says what it produces the way the mockup does: Outputs: QuickBooks customer ID, Found or created", () => {
  const idx = catalogIndex(CATALOG);
  assert.equal(outputsLine(idx.get("quickbooks.create_or_find_customer")), "Outputs: QuickBooks customer ID, Found or created");
  assert.equal(outputsLine(idx.get("quickbooks.send_invoice")), null);
  assert.equal(outputsLine(undefined), null);
});

/* ── the builder's wiring, from the source ───────────────────────────── */

test("the picker keeps its pane: the chips sit under the search box and slide sideways on a phone; the apps list is inside the same list", () => {
  const builder = stripComments(read("src/components/flows/FlowBuilderModal.tsx"));
  assert.match(builder, /data-library-chips/, "the chip row");
  assert.match(builder, /overflow-x-auto[^"]*whitespace-nowrap|whitespace-nowrap[^"]*overflow-x-auto/, "one row that slides sideways, never a second line");
  assert.match(builder, /apps && \(/, "drawn only when the catalog was asked for apps");
  assert.equal((builder.match(/data-flow-library=/g) || []).length, 1, "one left pane, as before");
});

test("words on this screen: no dashes, business never the internal word, no supplier of IDA's named", () => {
  const src = stripComments(read("src/lib/flowConnectedApps.ts"));
  const strings = [...src.matchAll(/"([^"\n]*)"|`([^`\n]*)`/g)].map((m) => m[1] ?? m[2]).join("\n");
  assert.ok(!/[–—]/.test(strings), "no em or en dashes");
  assert.ok(!/tenant/i.test(strings));
  assert.ok(!/anthropic|openai|azure|twilio|sendgrid|hostinger/i.test(strings));
});
