// Connected apps in the workflow builder, DRAWN and clicked (mockup screen 7,
// walks/MOCKUP_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16.html; built 25 Nov 2026).
//
// esbuild bundles the real FlowBuilderModal twice, with the API hooks replaced by recorders
// (no network): once as a PRODUCTION build with nothing set (the switch is off) and once as a dev
// build (on). React draws each into jsdom; the test clicks like an owner.
//
//   OFF  the picker is exactly today's: no chip row, no app group, no app row, even when the
//        server sends the apps anyway; the builder asks for the catalog without apps
//   ON   the chip row All | IDA products | Connected apps | Custom; under Connected apps each app
//        is a group row (logo, name, state) with its starts and steps worded as the mockup words
//        them; a Not set up yet row cannot be picked; Create or find a customer goes on the canvas
//        with the app's logo, its form (Display name, Email, Memo, each with Dynamic content), its
//        Connection row with Change, and its outputs; with no connection the row is Connect
//        QuickBooks (disabled with the reason while QuickBooks is not set up yet)
//
// MUTATIONS RUN (edit -> this file -> restore):
//   B1 FlowBuilderModal: setCatalog(c.value) without withoutConnectedApps when the switch is off -> OFF "a workflow that somehow has a QuickBooks step" RED
//      (the picker itself stays clean under B1: StepsLibrary leaves app rows out of the tiles and draws the apps only when asked)
//   B2 StepsLibrary: drop `!r.pickable ||` from the app row's disabled                          -> ON "cannot be picked" RED
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { installDom, bundleForDom, MOUNT_SOURCE } from "./helpers/domBundle.mjs";
import { normalizeCatalog, parseDefinition } from "../src/lib/flowDefinition.ts";
import { serverCatalog } from "./helpers/connectedAppsCatalog.mjs";

const dom = installDom();
for (const k of ["HTMLInputElement", "HTMLSelectElement", "HTMLTextAreaElement"]) if (globalThis[k] === undefined) globalThis[k] = dom.window[k];

const api = { calls: [], flow: null, catalog: [] };
globalThis.__appsFlowApi = api;

const HOOKS = {
  "hooks/useFlows": `
    const rec = (name, fn) => async (...args) => { const a = globalThis.__appsFlowApi; a.calls.push({ name, args }); return fn(a, ...args); };
    const fns = {
      ready: true,
      params: async () => ({ baseUrl: "http://platform.test", bearerToken: "t", tenantId: "b1" }),
      get: rec("get", (a) => a.flow),
      catalog: rec("catalog", (a) => a.catalog),
      list: rec("list", () => []),
      save: rec("save", (a, id, patch) => ({ ...a.flow, ...patch })),
      validate: rec("validate", () => ({ errors: [], warnings: [] })),
      activate: rec("activate", (a) => ({ ...a.flow, status: "active" })),
      pause: rec("pause", (a) => a.flow),
      runs: rec("runs", () => []),
      approvals: rec("approvals", () => []),
      connections: rec("connections", () => []),
      enroll: rec("enroll", () => ({ entered: 0, skipped: {} })),
      retry: rec("retry", () => undefined),
      decide: rec("decide", () => undefined),
    };
    export function useFlowsApi() { return fns; }`,
  "hooks/useSparkApi": `
    const get = async () => ({ data: [] });
    const fns = { ready: true, get, post: get, put: get, patch: get, del: get };
    export function useSparkApi() { return fns; }`,
  "hooks/useStellaApi": `const fns = { ready: true, getFull: async () => ({ data: [] }) }; export function useStellaApi() { return fns; }`,
  "lib/platformApi": `
    export class PlatformApiError extends Error { constructor(m, s, body) { super(m); this.status = s; this.body = body; } }
    export async function getBusinessProfile() { return { profile: { timeZone: "America/Chicago" } }; }`,
};
const ENTRY = `
  ${MOUNT_SOURCE}
  import { FlowBuilderModal } from "./src/components/flows/FlowBuilderModal.tsx";
  export function mount(props) { return mountNode(createElement(FlowBuilderModal, props)); }
`;

let off;
let on;
before(async () => {
  // A production build with nothing set: what production runs unless someone sets the switch to on.
  off = await bundleForDom({ entry: ENTRY, replace: HOOKS, env: { PROD: true } });
  on = await bundleForDom({ entry: ENTRY, replace: HOOKS, env: {} });
});
after(() => { dom.window.close(); });

const tick = () => new Promise((r) => setTimeout(r, 0));
const ticks = async () => { for (let i = 0; i < 8; i += 1) await tick(); };
function text(el) {
  if (!el) return "";
  const walk = el.ownerDocument.createTreeWalker(el, 4);
  const parts = [];
  while (walk.nextNode()) parts.push(walk.currentNode.nodeValue);
  return parts.join(" ").replace(/\s+/g, " ").trim();
}

function flowOf(nodes = [{ id: "n1", step_key: "oliver.send_message", config: {}, next: null }]) {
  return {
    flow_id: "FLOW-1", name: "New customer follow up", tags: ["argus"], status: "paused", published_version: null, updated_at: null,
    runs_active: 0, runs_done: 0, approval_required: false, reentry: "once", published_definition: null,
    definition: parseDefinition({ version: 1, start: { step_key: "oliver.start_customer_added", config: {} }, nodes, entry: nodes[0]?.id ?? null, exit_tags: [], goal: null }),
  };
}

async function open(ui, { catalog = normalizeCatalog(serverCatalog()), nodes } = {}) {
  api.calls = [];
  api.catalog = catalog;
  api.flow = flowOf(nodes);
  let m;
  await ui.act(async () => { m = ui.mount({ open: true, flowId: "FLOW-1", onClose: () => {}, noun: "workflow" }); await ticks(); });
  await ui.act(async () => { await ticks(); });
  const click = async (el) => { assert.ok(el, "the thing to click is on the screen"); await ui.act(async () => { el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); await ticks(); }); };
  const type = async (input, value) => {
    const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    await ui.act(async () => { set.call(input, value); input.dispatchEvent(new window.Event("input", { bubbles: true })); await ticks(); });
  };
  return { ...m, click, type, lib: () => m.host.querySelector("[data-flow-library]") };
}
const stepKeys = (host) => [...host.querySelectorAll("[data-library-step]")].map((b) => b.getAttribute("data-library-step"));
const catalogAsks = () => api.calls.filter((c) => c.name === "catalog").map((c) => c.args);

/* ── OFF: exactly today's picker ──────────────────────────────────────── */

test("OFF (a production build, nothing set): no chip row, no app group, no app row, even when the server sends the apps anyway", async () => {
  const withApps = await open(off);
  let html;
  try {
    assert.ok(withApps.lib(), "the picker is there");
    assert.equal(withApps.host.querySelector("[data-library-chips]"), null, "no chip row");
    assert.equal(withApps.host.querySelector("[data-library-app]"), null, "no app group");
    assert.ok(!stepKeys(withApps.host).some((k) => /^(quickbooks|gusto|xero)\./.test(k)), "no app row");
    assert.ok(!/QuickBooks|Gusto|Xero|Connected apps/.test(text(withApps.host)), "not a word about an outside app anywhere on the screen");
    assert.deepEqual(stepKeys(withApps.host), ["oliver.start_customer_added", "oliver.send_message", "global.wait", "custom.call_webhook"], "today's tiles, in today's groups");
    assert.deepEqual(catalogAsks(), [[{ apps: false }]], "the builder asked for the catalog without apps");
    html = withApps.lib().innerHTML;
  } finally { withApps.unmount(); }
  // The same screen as with a catalog that never had an app in it: exactly today's picker.
  const plain = await open(off, { catalog: normalizeCatalog({ data: serverCatalog().data.filter((g) => !g.app) }) });
  try {
    assert.equal(plain.lib().innerHTML, html, "the picker is the same, mark for mark");
  } finally { plain.unmount(); }
});

test("OFF: a workflow that somehow has a QuickBooks step shows it as a step that is not in the list any more, never as a working one", async () => {
  const m = await open(off, { nodes: [{ id: "n1", step_key: "quickbooks.create_or_find_customer", config: { display_name: "x" }, next: null }] });
  try {
    await m.click(m.host.querySelector('[data-flow-node="n1"]'));
    assert.match(text(m.host.querySelector('[data-flow-step-panel="n1"]')), /not in the list of steps any more/);
    assert.equal(m.host.querySelector("[data-flow-connection]"), null);
  } finally { m.unmount(); }
});

/* ── ON: the mockup ───────────────────────────────────────────────────── */

test("ON: the chip row is All | IDA products | Connected apps | Custom, in one row that slides; All lists IDA's groups and then the apps", async () => {
  const m = await open(on);
  try {
    const chips = [...m.host.querySelectorAll("[data-library-chip]")];
    assert.deepEqual(chips.map((c) => text(c)), ["All", "IDA products", "Connected apps", "Custom"]);
    assert.equal(chips.find((c) => c.getAttribute("aria-selected") === "true").getAttribute("data-library-chip"), "all");
    assert.match(m.host.querySelector("[data-library-chips]").className, /overflow-x-auto/);
    assert.match(m.host.querySelector("[data-library-chips]").className, /whitespace-nowrap/);
    assert.deepEqual(catalogAsks(), [[{ apps: true }]], "the builder asked for the apps");
    assert.deepEqual(stepKeys(m.host).slice(0, 4), ["oliver.start_customer_added", "oliver.send_message", "global.wait", "custom.call_webhook"], "IDA's tiles first, as before");
    assert.deepEqual([...m.host.querySelectorAll("[data-library-app]")].map((g) => g.getAttribute("data-library-app")), ["quickbooks", "gusto", "xero"]);
    assert.equal(m.host.querySelectorAll("[data-flow-library]").length, 1, "one left pane, never a second column");
  } finally { m.unmount(); }
});

test("ON, Connected apps: each app is a group row with its logo, name and state, then its starts and steps exactly as the mockup words them", async () => {
  const m = await open(on);
  try {
    await m.click(m.host.querySelector('[data-library-chip="apps"]'));
    assert.equal(m.host.querySelector('[data-library-step="oliver.send_message"]'), null, "IDA's tiles are not in this view");
    const group = (key) => m.host.querySelector(`[data-library-app="${key}"]`);
    const head = (key) => [group(key).querySelector("[data-app-logo]").textContent, group(key).querySelector("b").textContent, text(group(key).querySelector("[data-library-app-state]"))];
    assert.deepEqual(head("quickbooks"), ["qb", "QuickBooks Online", "Smith Plumbing LLC"]);
    assert.deepEqual(head("gusto"), ["G", "Gusto", "Not set up yet"]);
    assert.deepEqual(head("xero"), ["X", "Xero", "Coming Q2 2027"]);
    const rows = (key) => [...group(key).querySelectorAll("[data-app-row]")].map((r) => [r.querySelector("span span").textContent, text(r.querySelector("[data-app-row-tag]"))]);
    assert.deepEqual(rows("quickbooks"), [
      ["Starts: An invoice is paid in QuickBooks", "start"],
      ["Starts: A customer is added in QuickBooks", "start"],
      ["Create or find a customer in QuickBooks", "step"],
      ["Send an invoice to QuickBooks", "step"],
      ["Read a report from QuickBooks", "step"],
    ]);
    assert.deepEqual(rows("gusto"), [["Starts: A payroll run is processed", "start"]]);
    assert.deepEqual(rows("xero"), []);
  } finally { m.unmount(); }
});

test("ON: IDA products and Custom narrow the list and show no app; the search box narrows the apps too", async () => {
  const m = await open(on);
  try {
    await m.click(m.host.querySelector('[data-library-chip="ida"]'));
    assert.deepEqual(stepKeys(m.host), ["oliver.start_customer_added", "oliver.send_message", "global.wait"]);
    await m.click(m.host.querySelector('[data-library-chip="custom"]'));
    assert.deepEqual(stepKeys(m.host), ["custom.call_webhook"]);
    await m.click(m.host.querySelector('[data-library-chip="all"]'));
    await m.type(m.host.querySelector('input[type="search"]'), "quickbooks");
    assert.deepEqual([...m.host.querySelectorAll("[data-library-app]")].map((g) => g.getAttribute("data-library-app")), ["quickbooks"], "the mockup's search: quickbooks");
    assert.equal(m.host.querySelector('[data-library-step="oliver.send_message"]'), null);
    await m.type(m.host.querySelector('input[type="search"]'), "zzzz");
    assert.match(text(m.lib()), /No step matches "zzzz"\./);
  } finally { m.unmount(); }
});

test("ON: a Not set up yet row cannot be picked and says why; the ready steps can", async () => {
  const m = await open(on);
  try {
    await m.click(m.host.querySelector('[data-library-chip="apps"]'));
    const row = (k) => m.host.querySelector(`[data-library-step="${k}"]`);
    for (const k of ["quickbooks.start_invoice_paid", "quickbooks.start_customer_added", "quickbooks.read_report", "gusto.start_payroll_processed"]) {
      assert.equal(row(k).disabled, true, `${k} cannot be picked`);
      assert.match(text(row(k).querySelector("[data-app-row-why]")), /^Not set up yet: /, `${k} says why`);
    }
    assert.equal(row("quickbooks.create_or_find_customer").disabled, false);
    assert.equal(row("quickbooks.send_invoice").disabled, false);
    // A disabled row does nothing when pressed.
    const before = m.host.querySelectorAll("[data-flow-node]").length;
    await m.click(row("quickbooks.read_report"));
    assert.equal(m.host.querySelectorAll("[data-flow-node]").length, before);
  } finally { m.unmount(); }
});

test("ON: Create or find a customer in QuickBooks goes on the canvas with the app's logo, its form with dynamic content, its Connection row with Change, and its outputs", async () => {
  const m = await open(on);
  try {
    await m.click(m.host.querySelector('[data-library-chip="apps"]'));
    await m.click(m.host.querySelector('[data-library-step="quickbooks.create_or_find_customer"]'));
    const card = m.host.querySelector('[data-step-key="quickbooks.create_or_find_customer"]');
    assert.ok(card, "the step is on the canvas");
    assert.equal(card.querySelector("[data-app-logo]").textContent, "qb", "with QuickBooks' own mark");
    assert.equal(card.querySelector("[data-flow-badge]"), null, "and no product badge");
    assert.equal(m.host.querySelector("[data-flow-tag-offer]"), null, "an outside app has no Workflows menu of its own, so nothing offers to show the workflow under one");
    assert.ok(!/Also show this under/.test(text(m.host)));
    const panel = m.host.querySelector("[data-flow-step-panel]");
    assert.ok(panel, "its options opened on the right");
    assert.match(text(panel), /^qb Create or find a customer in QuickBooks/, "the panel's head carries QuickBooks' mark too");
    const conn = panel.querySelector('[data-flow-connection="connected"]');
    assert.equal(text(conn), "Connection QuickBooks (Smith Plumbing LLC) · Change");
    const change = conn.querySelector("[data-flow-connection-change]");
    assert.deepEqual([change.getAttribute("href"), change.getAttribute("target")], ["/app/services/argus/integrations/quickbooks", "_blank"], "Change opens QuickBooks' own page beside the builder");
    assert.equal(panel.querySelector("[data-flow-connect]"), null);
    const labels = [...panel.querySelectorAll(".spark-field-label")].map((l) => text(l));
    for (const want of ["Display name", "Email", "Memo"]) assert.ok(labels.some((l) => l.startsWith(want)), `${want} is asked`);
    assert.equal(panel.querySelectorAll("[data-flow-dynamic-open]").length, 3, "each field takes dynamic content from the steps above");
    assert.equal(text(panel.querySelector("[data-flow-outputs]")), "Outputs: QuickBooks customer ID, Found or created");
    const order = [...panel.querySelectorAll("[data-flow-outputs], [data-flow-goto]")].map((el) => (el.hasAttribute("data-flow-outputs") ? "outputs" : "goto"));
    assert.equal(order[0], "outputs", "Outputs sits under the step's fields, before What comes next");
  } finally { m.unmount(); }
});

test("ON, today (QuickBooks is not set up yet): the app says Not set up yet, the step can still be placed, and Connect QuickBooks stands in the Connection row's place, disabled, with the reason", async () => {
  const m = await open(on, { catalog: normalizeCatalog(serverCatalog({ qb: { state: "not_set_up", account_name: null } })) });
  try {
    await m.click(m.host.querySelector('[data-library-chip="apps"]'));
    assert.equal(text(m.host.querySelector('[data-library-app="quickbooks"] [data-library-app-state]')), "Not set up yet");
    await m.click(m.host.querySelector('[data-library-step="quickbooks.create_or_find_customer"]'));
    const panel = m.host.querySelector("[data-flow-step-panel]");
    assert.equal(panel.querySelector('[data-flow-connection="connected"]'), null, "no Connection row");
    const connect = panel.querySelector("[data-flow-connect]");
    assert.equal(text(connect), "Connect QuickBooks");
    assert.equal(connect.disabled, true);
    assert.match(text(panel.querySelector("[data-flow-connect-note]")), /QuickBooks can't be connected yet.*cannot be turned on until QuickBooks is connected/);
    assert.equal(panel.querySelector("[data-flow-connect-recheck]"), null);
  } finally { m.unmount(); }
});

test("ON, not connected: Connect QuickBooks opens QuickBooks' page beside the builder; Check again reads the connection and the Connection row takes its place", async () => {
  const m = await open(on, { catalog: normalizeCatalog(serverCatalog({ qb: { state: "not_connected", account_name: null } })) });
  try {
    await m.click(m.host.querySelector('[data-library-chip="apps"]'));
    assert.equal(text(m.host.querySelector('[data-library-app="quickbooks"] [data-library-app-state]')), "Not connected");
    await m.click(m.host.querySelector('[data-library-step="quickbooks.create_or_find_customer"]'));
    const panel = () => m.host.querySelector("[data-flow-step-panel]");
    const connect = panel().querySelector("[data-flow-connect]");
    assert.deepEqual([text(connect), connect.tagName, connect.getAttribute("href"), connect.getAttribute("target")], ["Connect QuickBooks", "A", "/app/services/argus/integrations/quickbooks", "_blank"]);
    assert.equal(text(panel().querySelector("[data-flow-connect-note]")), "Connect QuickBooks before you turn this workflow on.");
    // The owner connects in the other tab, comes back and presses Check again.
    api.catalog = normalizeCatalog(serverCatalog({ qb: { state: "connected", account_name: "Smith Plumbing LLC" } }));
    await m.click(panel().querySelector("[data-flow-connect-recheck]"));
    assert.equal(text(panel().querySelector('[data-flow-connection="connected"]')), "Connection QuickBooks (Smith Plumbing LLC) · Change");
    assert.equal(panel().querySelector("[data-flow-connect]"), null);
    assert.deepEqual(catalogAsks().at(-1), [{ apps: true }]);
  } finally { m.unmount(); }
});
