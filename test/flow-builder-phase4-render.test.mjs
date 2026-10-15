// The journey builder, RENDERED and clicked (process-flow phase 4, the
// Portal's part; SCOPE_PROCESS_FLOW_PLATFORM_2026-10-13 section 7.2).
//
// esbuild bundles the real FlowBuilderModal with platform-api's /me/flows hook,
// SPARK's and STELLA's API hooks and the business profile call replaced by
// recorders (stubbed HTTP, no network); React draws it into jsdom; the test
// clicks like an owner and reads what the screen says and what Save sends.
//
// What this file proves:
//   C  a click on the empty canvas (the gray background) closes the selected
//      card or the Trigger so the journey's own settings show again; a click
//      on a card (even on the words inside it), on a + or on the Trigger card
//      keeps its own job and never closes anything (target === currentTarget);
//   R  the Trigger card for a date on a record reads "When this runs: 3 days
//      before a job's start", and changing the days on the right changes it;
//   K  "notify me" shows email / text / push boxes and a tick is saved as a list;
//   S  "start another workflow" lists only the other switched-on workflows,
//      "run a chat playbook" lists the chat workflows, "field equals" offers the
//      catalog's fields and a typed name, "review stars" 1 to 5, "inside
//      business hours" the hours and days;
//   N  the workflow and playbook lists load only when the catalog has such a field.
//
// MUTATIONS RUN (edit -> node --test this file -> restore; all RED, 15 Oct 2026), one per guard:
//   R1 FlowBuilderModal: remove onClick={onCanvasBackground} from data-flow-background="inner"  -> C "the gray background" RED
//   R2 onCanvasBackground: closePanel() without the isBackgroundClick check                     -> C "a card keeps its click" RED (and R, K, S: every click inside the canvas closed the pane)
//   R3 the flow lookup effect: drop the needsField("flow") condition                            -> N RED
//   R4 FieldInput: flow picker uses lookups.flows unfiltered (no flowChoices)                   -> S "only the other switched-on" RED
//   R5 ChannelsInput: onChange with only the clicked channel (drop the ...on)                   -> K RED
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import { normalizeCatalog, parseDefinition } from "../src/lib/flowDefinition.ts";

const ROOT = new URL("../", import.meta.url);
const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");

// -- a browser -------------------------------------------------------------------
const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app" });
const SET = [];
for (const k of ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLSelectElement", "Node", "Event", "MouseEvent", "KeyboardEvent"]) {
  if (globalThis[k] === undefined) { globalThis[k] = k === "window" ? dom.window : dom.window[k]; SET.push(k); }
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const NodeMessageChannel = globalThis.MessageChannel;
globalThis.MessageChannel = class {
  constructor() {
    const port1 = { onmessage: null, close() {} };
    this.port1 = port1;
    this.port2 = { postMessage: (data) => setImmediate(() => port1.onmessage?.({ data })), close() {} };
  }
};
try { dom.window.localStorage.clear(); } catch { /* none */ }

// -- the APIs, recorded --------------------------------------------------------------
const api = { calls: [], flow: null, catalog: [], flows: [], playbooks: [] };
globalThis.__flowApi = api;

const stubs = {
  name: "stub-flow-apis",
  setup(b) {
    b.onResolve({ filter: /hooks\/useFlows$/ }, () => ({ path: "useFlows", namespace: "stub" }));
    b.onResolve({ filter: /hooks\/useSparkApi$/ }, () => ({ path: "useSparkApi", namespace: "stub" }));
    b.onResolve({ filter: /hooks\/useStellaApi$/ }, () => ({ path: "useStellaApi", namespace: "stub" }));
    b.onResolve({ filter: /lib\/platformApi$/ }, () => ({ path: "platformApi", namespace: "stub" }));
    b.onLoad({ filter: /^useFlows$/, namespace: "stub" }, () => ({
      contents: `
        const rec = (name, fn) => async (...args) => { const a = globalThis.__flowApi; a.calls.push({ name, args }); return fn(a, ...args); };
        const fns = {
          ready: true,
          params: async () => ({ baseUrl: "http://platform.test", bearerToken: "t", tenantId: "b1" }),
          get: rec("get", (a) => a.flow),
          catalog: rec("catalog", (a) => a.catalog),
          list: rec("list", (a) => a.flows),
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
      loader: "js",
    }));
    b.onLoad({ filter: /^useSparkApi$/, namespace: "stub" }, () => ({
      contents: `
        const get = async (path) => {
          const a = globalThis.__flowApi; a.calls.push({ name: "spark.get", args: [path] });
          if (path === "/api/v1/chat/playbooks") return { data: a.playbooks };
          if (path === "/api/v1/lists") return { data: [{ id: 4, name: "Spring list" }] };
          return { data: [] };
        };
        const fns = { ready: true, get, post: get, put: get, patch: get, del: get };
        export function useSparkApi() { return fns; }`,
      loader: "js",
    }));
    b.onLoad({ filter: /^useStellaApi$/, namespace: "stub" }, () => ({
      contents: `const fns = { ready: true, getFull: async () => ({ data: [] }) }; export function useStellaApi() { return fns; }`,
      loader: "js",
    }));
    b.onLoad({ filter: /^platformApi$/, namespace: "stub" }, () => ({
      contents: `
        export class PlatformApiError extends Error { constructor(m, s, body) { super(m); this.status = s; this.body = body; } }
        export async function getBusinessProfile() { return { profile: { timeZone: "America/Chicago" } }; }`,
      loader: "js",
    }));
  },
};

let ui;
before(async () => {
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { FlowBuilderModal } from "./src/components/flows/FlowBuilderModal.tsx";
        export { act };
        export function mount(props) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(FlowBuilderModal, props)); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": "{}" },
    plugins: [stubs],
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "flow-builder-render-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

after(() => {
  dom.window.close();
  globalThis.MessageChannel = NodeMessageChannel;
  for (const k of SET) delete globalThis[k];
});

// -- an owner's hands ------------------------------------------------------------------
const tick = () => new Promise((r) => setTimeout(r, 0));
const ticks = async () => { for (let i = 0; i < 8; i += 1) await tick(); };
async function click(el) { assert.ok(el, "the thing to click is on the screen"); await ui.act(async () => { el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); await ticks(); }); }
async function type(input, value) {
  const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
  await ui.act(async () => { set.call(input, value); input.dispatchEvent(new window.Event("input", { bubbles: true })); await ticks(); });
}
async function pick(select, value) {
  const set = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, "value").set;
  await ui.act(async () => { set.call(select, value); select.dispatchEvent(new window.Event("change", { bubbles: true })); await ticks(); });
}
function text(el) {
  if (!el) return "";
  const walk = el.ownerDocument.createTreeWalker(el, 4);
  const parts = [];
  while (walk.nextNode()) parts.push(walk.currentNode.nodeValue);
  return parts.join(" ").replace(/\s+/g, " ").trim();
}
const panelKind = (host) => host.querySelector("[data-flow-panel]")?.getAttribute("data-flow-panel");
const optionWords = (select) => [...select.querySelectorAll("option")].map((o) => o.textContent);

// -- the business's builder -------------------------------------------------------------
const F = (fields) => JSON.stringify(fields);
function phase4Catalog({ withPickers = true } = {}) {
  const globalSteps = [
    { step_key: "global.notify_me", kind: "action", display_name: "Notify me", description: "Tells you.", category: "message",
      form_json: F([{ key: "channels", label: "How you hear about it", type: "channels", required: true }, { key: "message", label: "Message", type: "text" }]) },
    { step_key: "global.split_business_hours", kind: "split", display_name: "Inside business hours?", description: "Splits on the time.", category: "condition",
      form_json: F([{ key: "hours", label: "Your hours", type: "hours" }]), outcomes_json: F(["yes", "no"]) },
    { step_key: "global.split_field_equals", kind: "split", display_name: "Field equals", description: "Splits on a field.", category: "condition",
      form_json: F([{ key: "field", label: "Field", type: "field", options: ["lifecycle_stage", "source"] }, { key: "equals", label: "Equals", type: "text" }]), outcomes_json: F(["yes", "no"]) },
    { step_key: "global.split_review_stars", kind: "split", display_name: "Review stars", description: "Splits on stars.", category: "condition",
      form_json: F([{ key: "stars", label: "At least", type: "stars" }]), outcomes_json: F(["yes", "no"]) },
    { step_key: "global.end", kind: "end", display_name: "End", form_json: "[]" },
  ];
  if (withPickers) {
    globalSteps.push(
      { step_key: "global.start_workflow", kind: "action", display_name: "Start another workflow", description: "Enters them.", category: "control",
        form_json: F([{ key: "flow_id", label: "Workflow", type: "flow", required: true }]) },
      { step_key: "argus.run_chat_playbook", connector_key: "global", kind: "action", display_name: "Run a chat playbook", description: "Runs it.", category: "agent",
        form_json: F([{ key: "playbook_id", label: "Chat playbook", type: "playbook", required: true }]) },
    );
  }
  return normalizeCatalog({ data: [
    { connector_key: "oliver", product_key: "oliver", display_name: "OLIVER", sort: 20, steps: [
      { step_key: "oliver.start_record_date", kind: "start", display_name: "A date on a record", description: "Days before or after a date.", category: "trigger",
        form_json: F([{ key: "date_field", label: "Which date", type: "record_date", required: true }]) },
    ] },
    { connector_key: "global", display_name: "Global", sort: 90, steps: globalSteps },
  ] });
}

function phase4Flow(nodes) {
  return {
    flow_id: "FLOW-SELF", name: "Leads Marketing", tags: ["spark"], status: "paused", published_version: null, updated_at: null,
    runs_active: 0, runs_done: 0, approval_required: false, reentry: "once", published_definition: null,
    definition: parseDefinition({
      version: 1,
      start: { step_key: "oliver.start_record_date", config: { date_field: "job_start", days: 3, direction: "before" } },
      nodes, entry: nodes.length ? nodes[0].id : null, exit_tags: [], goal: null,
    }),
  };
}

const NODES = [
  { id: "n1", step_key: "global.notify_me", config: { channels: ["email"], message: "Job soon" }, next: "n2" },
  { id: "n2", step_key: "global.start_workflow", config: { flow_id: "" }, next: "n3" },
  { id: "n3", step_key: "global.split_business_hours", config: {}, outcomes: { yes: "n4", no: null } },
  { id: "n4", step_key: "global.split_field_equals", config: { field: "lifecycle_stage", equals: "customer" }, outcomes: { yes: "n5", no: null } },
  { id: "n5", step_key: "global.split_review_stars", config: { stars: 4 }, outcomes: { yes: null, no: null } },
];

// The rows as platform-api's migration 065 (in progress, 15 Oct 2026) carries them.
function catalog065() {
  const dateForm = [
    { key: "date_field", label: "Which date", type: "select", required: true, options: [{ value: "job_start", label: "A job's start" }, { value: "booking_start", label: "A booking's start" }, { value: "invoice_due", label: "An invoice's due date" }] },
    { key: "direction", label: "Before or after", type: "select", required: true, options: [{ value: "before", label: "Before the date" }, { value: "after", label: "After the date" }] },
    { key: "days", label: "How many days (0 = on the day)", type: "days", required: true },
    { key: "time", label: "Time", type: "time", required: true },
  ];
  return normalizeCatalog({ data: [
    { connector_key: "spark", product_key: "spark", display_name: "SPARK", sort: 10, steps: [
      { step_key: "spark.read_field", kind: "split", display_name: "Field equals", category: "condition", outcomes_json: F(["yes", "no"]),
        form_json: F([{ key: "field", label: "Field", type: "field", required: true }, { key: "equals", label: "Equals", type: "text", required: true }]) },
    ] },
    { connector_key: "oliver", product_key: "oliver", display_name: "OLIVER", sort: 20, steps: [
      { step_key: "oliver.start_record_date", kind: "start", display_name: "A date on a record", category: "trigger", form_json: F(dateForm) },
      { step_key: "oliver.read_field", kind: "split", display_name: "OLIVER field equals", category: "condition", outcomes_json: F(["yes", "no"]),
        form_json: F([{ key: "field", label: "Field", type: "field", required: true }, { key: "equals", label: "Equals", type: "text", required: true }]) },
    ] },
    { connector_key: "global", display_name: "Global", sort: 90, steps: [
      { step_key: "global.start_flow", kind: "action", display_name: "Start another workflow", category: "control", form_json: F([{ key: "flow_id", label: "Workflow", type: "flow", required: true }]) },
    ] },
  ] });
}

async function open({ withPickers = true, nodes = NODES, catalog = null, start = null } = {}) {
  api.calls = [];
  api.catalog = catalog || phase4Catalog({ withPickers });
  api.flow = phase4Flow(nodes);
  if (start) api.flow.definition.start = start;
  api.flows = [
    { flow_id: "flow-self", name: "Leads Marketing", status: "active", tags: ["spark"] },
    { flow_id: "FLOW-WIN", name: "Win back", status: "active", tags: ["spark"] },
    { flow_id: "FLOW-OFF", name: "Paused one", status: "paused", tags: ["spark"] },
  ];
  api.playbooks = [{ playbook_id: "PB1", name: "Book a visit", status: "live", site_label: null }, { playbook_id: "PB2", name: "After hours", status: "off", site_label: null }];
  let m;
  await ui.act(async () => { m = ui.mount({ open: true, flowId: "FLOW-SELF", onClose: () => {}, noun: "journey" }); await ticks(); });
  await ui.act(async () => { await ticks(); });
  return m;
}

test("C: a click on the empty canvas closes the selection; a card, a + and the Trigger card keep their clicks", async () => {
  const m = await open();
  const { host } = m;
  try {
    assert.equal(panelKind(host), "idle", "nothing selected: the journey's own settings");
    assert.match(text(host.querySelector("[data-flow-settings]")), /Build the journey/);

    // Select a card, then click the gray background (the inner layer the cards sit on).
    await click(host.querySelector('[data-flow-node="n1"]'));
    assert.equal(panelKind(host), "step");
    await click(host.querySelector('[data-flow-background="inner"]'));
    assert.equal(panelKind(host), "idle", "the gray background closes the selection");
    assert.match(text(host.querySelector("[data-flow-settings]")), /Build the journey/, "the journey's own settings show again");

    // The words inside a card: still the card's click (the background sees target !== currentTarget).
    const words = host.querySelector('[data-flow-node="n1"] span span');
    await click(words);
    assert.equal(panelKind(host), "step", "a card keeps its click");
    assert.ok(host.querySelector('[data-flow-step-panel="n1"]'));

    // A + keeps its job (marks where the next step goes) and closes nothing.
    await click(host.querySelector('[data-flow-plus="sm"]'));
    assert.equal(panelKind(host), "step", "a + closes nothing");
    assert.ok(host.querySelector('[data-flow-plus-active="1"]'), "the + clicked last is filled in");

    // A line takes its own click and closes nothing.
    await click(host.querySelector("[data-flow-line]"));
    assert.equal(panelKind(host), "step", "a line closes nothing");

    // The canvas wrapper itself and the outer layer close it too.
    await click(host.querySelector("[data-flow-canvas]"));
    assert.equal(panelKind(host), "idle");
    assert.equal(host.querySelector('[data-flow-plus-active="1"]'), null, "the + choice is cleared with the selection");

    await click(host.querySelector("[data-flow-trigger]"));
    assert.equal(panelKind(host), "start", "the Trigger card keeps its click");
    await click(host.querySelector('[data-flow-background="outer"]'));
    assert.equal(panelKind(host), "idle");
  } finally { m.unmount(); }
});

test("R: the Trigger card reads the date on a record, and the days on the right change it", async () => {
  const m = await open();
  const { host } = m;
  try {
    assert.equal(text(host.querySelector("[data-flow-trigger-words]")), "When this runs: 3 days before a job's start");
    await click(host.querySelector("[data-flow-trigger]"));
    const field = host.querySelector('[data-flow-start-panel] [data-flow-field="record_date"]');
    assert.ok(field, "the record-date picker");
    assert.deepEqual(optionWords(field.querySelector("select")), ["Pick a date", "A job's start", "A booking's start", "An invoice's due date"]);
    await type(field.querySelector('input[aria-label="How many days"]'), "5");
    await pick(field.querySelector('select[aria-label="Before or after"]'), "after");
    await pick(field.querySelector("select"), "invoice_due");
    assert.equal(text(host.querySelector("[data-flow-trigger-words]")), "When this runs: 5 days after an invoice's due date");
    assert.match(text(field), /5 days after an invoice's due date\./);

    // Save sends what the screen says.
    await click([...host.querySelectorAll("button")].find((b) => text(b) === "Save"));
    const save = api.calls.filter((c) => c.name === "save").pop();
    assert.ok(save, "Save was sent");
    assert.deepEqual(save.args[1].definition.start, { step_key: "oliver.start_record_date", config: { date_field: "invoice_due", days: 5, direction: "after" } });
  } finally { m.unmount(); }
});

test("K: notify me shows email, text and push, and a tick is saved as a list", async () => {
  const m = await open();
  const { host } = m;
  try {
    assert.match(text(host.querySelector('[data-flow-node="n1"]')), /Tells you by email: "Job soon"/);
    await click(host.querySelector('[data-flow-node="n1"]'));
    const boxes = [...host.querySelectorAll('[data-flow-field="channels"] input[type="checkbox"]')];
    assert.deepEqual(boxes.map((b) => b.getAttribute("data-channel")), ["email", "text", "push"]);
    assert.deepEqual(boxes.map((b) => b.checked), [true, false, false]);
    await click(boxes[2]);
    assert.match(text(host.querySelector('[data-flow-node="n1"]')), /Tells you by email and push notification: "Job soon"/);
    await click([...host.querySelectorAll("button")].find((b) => text(b) === "Save"));
    const save = api.calls.filter((c) => c.name === "save").pop();
    assert.deepEqual(save.args[1].definition.nodes.find((n) => n.id === "n1").config.channels, ["email", "push"]);
  } finally { m.unmount(); }
});

test("S: the pickers: only the other switched-on workflows, the chat playbooks, the fields, the stars, the hours", async () => {
  const m = await open();
  const { host } = m;
  try {
    // Start another workflow
    await click(host.querySelector('[data-flow-node="n2"]'));
    const flowSel = host.querySelector('[data-flow-field="flow"] select');
    assert.deepEqual(optionWords(flowSel), ["Pick a workflow", "Win back"], "only the other switched-on workflows, never this one");
    await pick(flowSel, "FLOW-WIN");
    assert.match(text(host.querySelector('[data-flow-node="n2"]')), /Puts them into "Win back"/);

    // Inside business hours
    await click(host.querySelector('[data-flow-node="n3"]'));
    const hours = host.querySelector('[data-flow-field="hours"]');
    assert.ok(hours);
    assert.match(text(hours), /Monday to Friday, 9:00 AM to 5:00 PM/);
    await click(hours.querySelector('input[data-weekday="6"]'));
    assert.match(text(host.querySelector('[data-flow-node="n3"]')), /Is it Monday to Saturday, 9:00 AM to 5:00 PM\?/);

    // Field equals: the catalog's fields, and a typed one
    await click(host.querySelector('[data-flow-node="n4"]'));
    const fieldSel = host.querySelector('[data-flow-field="field"] select');
    assert.deepEqual(optionWords(fieldSel), ["Pick a field", "Lifecycle stage", "Source", "Another field (type its name)"]);
    await pick(fieldSel, "__other");
    const typed = host.querySelector('[data-flow-field="field"] input');
    assert.ok(typed, "a typed field name when the list has not got it");
    await type(typed, "company_size");
    assert.match(text(host.querySelector('[data-flow-node="n4"]')), /Is company size "customer"\?/);

    // Review stars
    await click(host.querySelector('[data-flow-node="n5"]'));
    const stars = host.querySelector('[data-flow-field="stars"] select');
    assert.deepEqual(optionWords(stars), ["Pick the stars", "1 star or more", "2 stars or more", "3 stars or more", "4 stars or more", "5 stars"]);
    assert.equal(stars.value, "4");

    // Run a chat playbook, added from the library at the + after the last card
    await click(host.querySelector('[data-library-step="argus.run_chat_playbook"]'));
    const pb = host.querySelector('[data-flow-field="playbook"] select');
    assert.ok(pb, "the new step's form is on the right");
    assert.deepEqual(optionWords(pb), ["Pick a chat playbook", "Book a visit", "After hours (switched off)"]);
  } finally { m.unmount(); }
});

test("N: the workflow and playbook lists load only when the catalog has such a field", async () => {
  let m = await open({ withPickers: true });
  try {
    assert.ok(api.calls.some((c) => c.name === "list"), "GET /me/flows for the workflow picker");
    assert.ok(api.calls.some((c) => c.name === "spark.get" && c.args[0] === "/api/v1/chat/playbooks"), "the chat workflows for the playbook picker");
  } finally { m.unmount(); }
  m = await open({ withPickers: false, nodes: NODES.filter((n) => n.id !== "n2") .map((n) => (n.id === "n1" ? { ...n, next: "n3" } : n)) });
  try {
    assert.ok(!api.calls.some((c) => c.name === "list"), "no workflow list without a workflow picker");
    assert.ok(!api.calls.some((c) => c.name === "spark.get" && c.args[0] === "/api/v1/chat/playbooks"), "no playbook list without a playbook picker");
  } finally { m.unmount(); }
});

test("R, S: the rows as migration 065 carries them: the date trigger with its time, SPARK's fields, OLIVER's typed field", async () => {
  const m = await open({
    catalog: catalog065(),
    start: { step_key: "oliver.start_record_date", config: { date_field: "job_start", direction: "before", days: 3, time: "09:00" } },
    nodes: [
      { id: "n1", step_key: "spark.read_field", config: { field: "", equals: "" }, outcomes: { yes: "n2", no: null } },
      { id: "n2", step_key: "oliver.read_field", config: { field: "", equals: "" }, outcomes: { yes: "n3", no: null } },
      { id: "n3", step_key: "global.start_flow", config: { flow_id: "" }, next: null },
    ],
  });
  const { host } = m;
  try {
    assert.equal(text(host.querySelector("[data-flow-trigger-words]")), "When this runs: 3 days before a job's start at 9:00 AM");
    await click(host.querySelector("[data-flow-trigger]"));
    const panel = host.querySelector("[data-flow-start-panel]");
    await type(panel.querySelector('input[type="number"]'), "1");
    const [whichDate, side] = [...panel.querySelectorAll("select")];
    await pick(side, "after");
    await pick(whichDate, "booking_start");
    assert.equal(text(host.querySelector("[data-flow-trigger-words]")), "When this runs: 1 day after a booking's start at 9:00 AM");

    await click(host.querySelector('[data-flow-node="n1"]'));
    const sparkField = host.querySelector('[data-flow-field="field"] select');
    assert.deepEqual(optionWords(sparkField), ["Pick a field", "Stage", "Where they came from", "First name", "Last name", "Company", "Job title", "Lead tier", "Unsubscribed from email", "Is an OLIVER customer", "Another field (type its name)"]);
    await pick(sparkField, "lifecycle_stage");
    await type(host.querySelector('[data-flow-step-panel="n1"] input.spark-field-input'), "customer");
    assert.match(text(host.querySelector('[data-flow-node="n1"]')), /Is stage "customer"\?/);

    await click(host.querySelector('[data-flow-node="n2"]'));
    assert.equal(host.querySelector('[data-flow-field="field"] select'), null, "OLIVER lists no fields here: a typed name");
    assert.ok(host.querySelector('[data-flow-field="field"] input[placeholder="Type the field\'s name"]'));

    await click(host.querySelector('[data-flow-node="n3"]'));
    assert.deepEqual(optionWords(host.querySelector('[data-flow-field="flow"] select')), ["Pick a workflow", "Win back"]);
  } finally { m.unmount(); }
});
