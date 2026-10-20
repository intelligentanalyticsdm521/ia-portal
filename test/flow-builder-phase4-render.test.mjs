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
//      before a job's start", and changing 065's fields on the right (which
//      date, before or after, the days) changes it; the days input carries
//      0 to 365 and 400 days is refused before Check reaches the server;
//   K  "notify me" shows email / text / push boxes and a tick is saved as a list;
//   S  "start another workflow" lists only the other switched-on workflows,
//      "run a chat playbook" lists the chat workflows, "field equals" offers the
//      catalog's fields and a typed name, review stars is a number from 1 to 5
//      (0 stars is refused on the screen and Check never sends it), "inside
//      business hours" has nothing to set;
//   L  a row the catalog says cannot be added now (coming soon, inactive) is
//      not in the library, while a card already using it still reads in words;
//   N  the workflow and playbook lists load only when the catalog has such a field.
//
// MUTATIONS RUN (edit -> node --test this file -> restore; all RED, 15 Oct 2026), one per guard:
//   R1 FlowBuilderModal: remove onClick={onCanvasBackground} from data-flow-background="inner"  -> C "the gray background" RED
//   R2 onCanvasBackground: closePanel() without the isBackgroundClick check                     -> C "a card keeps its click" RED (and R, K, S: every click inside the canvas closed the pane)
//   R3 the flow lookup effect: drop the needsField("flow") condition                            -> N RED
//   R4 FieldInput: flow picker uses lookups.flows unfiltered (no flowChoices)                   -> S "only the other switched-on" RED
//   R5 ChannelsInput: onChange with only the clicked channel (drop the ...on)                   -> K RED
//   R6 runCheck: drop the stopOnFieldProblems line                                              -> S "Check never sends 0 stars" RED
//   R7 FieldInput: number input without max={field.max}                                         -> R "the days carry 0 to 365" RED
//   R8 StepsLibrary: drop the catalogOffers filter                                              -> L RED
//   (20 Oct 2026, P: the + turns the LEFT pane to "What do you want to do?"; all RED here and in flow-builder-panes)
//   P1 openPicker without setPicker(true) -> P RED;  P2 hideTriggers={false} -> P "no trigger tiles" RED
//   P3 addStep keeps pick mode -> P "back to Steps" RED;  P4 backToSteps keeps pick mode -> P "Back returns" RED
//   P5 the + after the Trigger card always drawn -> P "no + until a trigger" RED;  P6 mode="steps" always -> P RED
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
// A date on a record as platform-api 065 renders its form (lib/flows/catalogPhase4.js recordDateFields).
const DATE_FORM_065 = [
  { key: "date_field", label: "Which date", type: "select", required: true, options: [{ value: "job_start", label: "A job's start" }, { value: "booking_start", label: "A booking's start" }, { value: "invoice_due", label: "An invoice's due date" }] },
  { key: "direction", label: "Before or after", type: "select", required: true, options: [{ value: "before", label: "Before the date" }, { value: "after", label: "After the date" }] },
  { key: "days", label: "How many days (0 = on the day)", type: "days", required: true, max: 365 },
  { key: "time", label: "Time", type: "time", required: true },
];
function phase4Catalog({ withPickers = true, playbookAvailability = null } = {}) {
  const globalSteps = [
    { step_key: "global.notify_me", kind: "action", display_name: "Notify me", description: "Tells you.", category: "message",
      form_json: F([{ key: "channels", label: "How you hear about it", type: "channels", required: true }, { key: "message", label: "Message", type: "text" }]) },
    { step_key: "global.inside_hours", kind: "split", display_name: "Inside business hours", description: "Yes inside your saved hours.", category: "condition",
      form_json: "[]", outcomes_json: F(["yes", "no"]) },
    { step_key: "global.split_field_equals", kind: "split", display_name: "Field equals", description: "Splits on a field.", category: "condition",
      form_json: F([{ key: "field", label: "Field", type: "field", options: ["lifecycle_stage", "source"] }, { key: "equals", label: "Equals", type: "text" }]), outcomes_json: F(["yes", "no"]) },
    { step_key: "oliver.review_stars", connector_key: "oliver", kind: "split", display_name: "Left a review of at least", description: "Yes on enough stars.", category: "condition",
      form_json: F([{ key: "gte", label: "Stars at least (1 to 5)", type: "number", required: true, max: 5 }]), outcomes_json: F(["yes", "no"]) },
    { step_key: "global.end", kind: "end", display_name: "End", form_json: "[]" },
  ];
  if (withPickers) {
    globalSteps.push(
      { step_key: "global.start_workflow", kind: "action", display_name: "Start another workflow", description: "Enters them.", category: "control",
        form_json: F([{ key: "flow_id", label: "Workflow", type: "flow", required: true }]) },
      { step_key: "spark.run_playbook", connector_key: "spark", kind: "action", display_name: "Run a chat playbook", description: "Runs it.", category: "agent",
        form_json: F([{ key: "playbook_id", label: "Chat playbook", type: "playbook", required: true }]), ...(playbookAvailability ? { availability: playbookAvailability } : {}) },
    );
  }
  return normalizeCatalog({ data: [
    { connector_key: "oliver", product_key: "oliver", display_name: "OLIVER", sort: 20, steps: [
      { step_key: "oliver.start_record_date", kind: "start", display_name: "A date on a record", description: "Days before or after a date.", category: "trigger",
        form_json: F(DATE_FORM_065) },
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
  { id: "n3", step_key: "global.inside_hours", config: {}, outcomes: { yes: "n4", no: null } },
  { id: "n4", step_key: "global.split_field_equals", config: { field: "lifecycle_stage", equals: "customer" }, outcomes: { yes: "n5", no: null } },
  { id: "n5", step_key: "oliver.review_stars", config: { gte: 4 }, outcomes: { yes: null, no: null } },
];

// The rows as platform-api's migration 065 carries them (oliver.read_field here without its options: a typed name).
function catalog065() {
  const dateForm = DATE_FORM_065;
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

const button = (host, words) => [...host.querySelectorAll("button")].find((b) => text(b) === words);

test("R: the Trigger card reads the date on a record, 065's fields on the right change it, and the days carry 0 to 365", async () => {
  const m = await open();
  const { host } = m;
  try {
    assert.equal(text(host.querySelector("[data-flow-trigger-words]")), "When this runs: 3 days before a job's start");
    await click(host.querySelector("[data-flow-trigger]"));
    const panel = host.querySelector("[data-flow-start-panel]");
    assert.equal(panel.querySelector('[data-flow-field="record_date"]'), null, "no composite picker: 065 sends plain fields");
    const [whichDate, side] = [...panel.querySelectorAll("select")];
    assert.deepEqual(optionWords(whichDate), ["Pick one", "A job's start", "A booking's start", "An invoice's due date"]);
    const days = panel.querySelector('[data-flow-field="days"] input[type="number"]');
    assert.equal(days.getAttribute("min"), "0");
    assert.equal(days.getAttribute("max"), "365", "the days carry the catalog's max");
    await type(days, "5");
    await pick(side, "after");
    await pick(whichDate, "invoice_due");
    assert.equal(text(host.querySelector("[data-flow-trigger-words]")), "When this runs: 5 days after an invoice's due date");

    // 400 days: the form says so in a plain sentence, and Check stops before the server.
    await type(days, "400");
    assert.equal(text(panel.querySelector("[data-flow-field-problem]")), "How many days (0 = on the day): pick a number from 0 to 365.");
    const before = api.calls.length;
    await click(button(host, "Check"));
    assert.ok(!api.calls.slice(before).some((c) => c.name === "validate" || c.name === "save"), "nothing sent: Check stopped on the screen");
    assert.match(text(host.querySelector("[data-flow-check]")), /Trigger: How many days \(0 = on the day\): pick a number from 0 to 365\./);
    await type(days, "5");
    assert.equal(panel.querySelector("[data-flow-field-problem]"), null);

    // Save sends what the screen says.
    await click(button(host, "Save"));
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

test("S: the pickers: only the other switched-on workflows, the chat playbooks, the fields; stars 1 to 5; business hours has nothing to set", async () => {
  const m = await open();
  const { host } = m;
  try {
    // Start another workflow
    await click(host.querySelector('[data-flow-node="n2"]'));
    const flowSel = host.querySelector('[data-flow-field="flow"] select');
    assert.deepEqual(optionWords(flowSel), ["Pick a workflow", "Win back"], "only the other switched-on workflows, never this one");
    await pick(flowSel, "FLOW-WIN");
    assert.match(text(host.querySelector('[data-flow-node="n2"]')), /Puts them into "Win back"/);

    // Inside business hours: 065 has no form (the engine reads the saved hours)
    await click(host.querySelector('[data-flow-node="n3"]'));
    assert.equal(host.querySelector('[data-flow-field="hours"]'), null, "no hours picker");
    assert.equal(host.querySelector('[data-flow-step-panel="n3"] input'), null, "nothing to set");
    assert.match(text(host.querySelector('[data-flow-node="n3"]')), /Is it inside your business hours\?/);

    // Field equals: the catalog's fields, and a typed one
    await click(host.querySelector('[data-flow-node="n4"]'));
    const fieldSel = host.querySelector('[data-flow-field="field"] select');
    assert.deepEqual(optionWords(fieldSel), ["Pick a field", "Lifecycle stage", "Source", "Another field (type its name)"]);
    await pick(fieldSel, "__other");
    const typed = host.querySelector('[data-flow-field="field"] input');
    assert.ok(typed, "a typed field name when the list has not got it");
    await type(typed, "company_size");
    assert.match(text(host.querySelector('[data-flow-node="n4"]')), /Is company size "customer"\?/);

    // Review stars: a number from 1 to 5; 0 is refused on the screen and Check never sends it
    await click(host.querySelector('[data-flow-node="n5"]'));
    assert.equal(host.querySelector('[data-flow-field="stars"]'), null, "no stars picker");
    const stars = host.querySelector('[data-flow-step-panel="n5"] [data-flow-field="number"] input[type="number"]');
    assert.equal(stars.value, "4");
    assert.equal(stars.getAttribute("min"), "1");
    assert.equal(stars.getAttribute("max"), "5");
    await type(stars, "0");
    assert.equal(text(host.querySelector('[data-flow-step-panel="n5"] [data-flow-field-problem]')), "Stars at least (1 to 5): pick a number from 1 to 5.");
    let before = api.calls.length;
    await click(button(host, "Check"));
    assert.ok(!api.calls.slice(before).some((c) => c.name === "validate" || c.name === "save"), "Check never sends 0 stars");
    assert.match(text(host.querySelector("[data-flow-check]")), /Left a review of at least \(step 5\): Stars at least \(1 to 5\): pick a number from 1 to 5\./);
    await click(button(host, "Switch on"));
    assert.ok(!api.calls.slice(before).some((c) => c.name === "activate"), "Switch on stops there too");
    await type(stars, "4");
    before = api.calls.length;
    await click(button(host, "Check"));
    assert.ok(api.calls.slice(before).some((c) => c.name === "validate"), "4 stars: Check asks the server");

    // Run a chat playbook, added from the library at the + after the last card
    await click(host.querySelector('[data-library-step="spark.run_playbook"]'));
    const pb = host.querySelector('[data-flow-field="playbook"] select');
    assert.ok(pb, "the new step's form is on the right");
    assert.deepEqual(optionWords(pb), ["Pick a chat playbook", "Book a visit", "After hours (switched off)"]);
  } finally { m.unmount(); }
});

test("L: a row the catalog says is coming soon is not in the library; a card already using it still reads in words", async () => {
  const m = await open({
    catalog: phase4Catalog({ playbookAvailability: "coming_soon" }),
    nodes: [...NODES.slice(0, 4), { ...NODES[4], outcomes: { yes: "n6", no: null } }, { id: "n6", step_key: "spark.run_playbook", config: { playbook_id: "PB1" }, next: null }],
  });
  const { host } = m;
  try {
    assert.equal(host.querySelector('[data-library-step="spark.run_playbook"]'), null, "not offered");
    assert.ok(host.querySelector('[data-library-step="global.notify_me"]'), "the rows that can be added are");
    assert.ok(host.querySelector('[data-library-step="global.start_workflow"]'));
    assert.match(text(host.querySelector('[data-flow-node="n6"]')), /Runs the chat playbook "Book a visit"/, "the card on the canvas still reads in words");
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
    assert.deepEqual(optionWords(sparkField), ["Pick a field", "Lifecycle status", "Where they came from", "First name", "Last name", "Company", "Job title", "Lead tier", "Unsubscribed from email", "Is an OLIVER customer", "Another field (type its name)"]);
    await pick(sparkField, "lifecycle_stage");
    await type(host.querySelector('[data-flow-step-panel="n1"] input.spark-field-input'), "customer");
    assert.match(text(host.querySelector('[data-flow-node="n1"]')), /Is lifecycle status "customer"\?/);

    await click(host.querySelector('[data-flow-node="n2"]'));
    assert.equal(host.querySelector('[data-flow-field="field"] select'), null, "OLIVER lists no fields here: a typed name");
    assert.ok(host.querySelector('[data-flow-field="field"] input[placeholder="Type the field\'s name"]'));

    await click(host.querySelector('[data-flow-node="n3"]'));
    assert.deepEqual(optionWords(host.querySelector('[data-flow-field="flow"] select')), ["Pick a workflow", "Win back"]);
  } finally { m.unmount(); }
});

// -- P: the + turns the LEFT pane into "What do you want to do?" (Brandon, 20 Oct 2026: "Two panes aren't needed") --

const libraryMode = (host) => host.querySelector("[data-flow-library]")?.getAttribute("data-flow-library");

test("P: a + turns the left pane to What do you want to do? (no trigger tiles), the pick lands at that + and the left returns to Steps", async () => {
  const m = await open();
  const { host } = m;
  try {
    assert.equal(libraryMode(host), "steps");
    assert.equal(text(host.querySelector("[data-flow-library-title]")), "Steps");
    assert.ok(host.querySelector('[data-library-step="oliver.start_record_date"]'), "the Steps pane has the Triggers group");
    assert.equal(host.querySelectorAll("[data-flow-library]").length, 1, "one left pane, never a second column");

    const plus = [...host.querySelectorAll("[data-flow-plus]")].find((b) => /^Add a step for/.test(b.getAttribute("aria-label")));
    await click(plus);
    assert.equal(libraryMode(host), "pick", "the + switches the left pane");
    assert.equal(text(host.querySelector("[data-flow-library-title]")), "What do you want to do?");
    assert.match(text(host.querySelector("[data-flow-library-where]")), /^The next step goes after Inside business hours, for /);
    assert.equal(host.querySelector('[data-library-step="oliver.start_record_date"]'), null, "the flow has a trigger: no trigger tiles");
    assert.equal(host.querySelectorAll("[data-flow-library]").length, 1);

    const before = host.querySelectorAll('[data-step-key="global.notify_me"]').length;
    await click(host.querySelector('[data-library-step="global.notify_me"]'));
    assert.equal(host.querySelectorAll('[data-step-key="global.notify_me"]').length, before + 1, "the pick is on the canvas");
    assert.equal(libraryMode(host), "steps", "the left pane is back to Steps");
    assert.equal(panelKind(host), "step", "the new step is selected on the right");
    const newId = [...host.querySelectorAll('[data-step-key="global.notify_me"]')].map((b) => b.getAttribute("data-flow-node")).find((id) => id !== "n1");
    assert.ok(host.querySelector(`[data-flow-step-panel="${newId}"]`), "its form is on the right");

    // Back to Steps drops the pending +; a card and the canvas do too.
    await click(plus.isConnected ? plus : host.querySelector('[data-flow-plus="sm"]'));
    assert.equal(libraryMode(host), "pick");
    await click(host.querySelector("[data-flow-library-back]"));
    assert.equal(libraryMode(host), "steps", "Back returns to Steps");
    assert.equal(host.querySelector('[data-flow-plus-active="1"]'), null, "and the pending + is cleared");
    await click(host.querySelector('[data-flow-plus="sm"]'));
    await click(host.querySelector('[data-flow-node="n1"]'));
    assert.equal(libraryMode(host), "steps", "selecting a card returns to Steps");
    await click(host.querySelector('[data-flow-plus="sm"]'));
    await click(host.querySelector('[data-flow-background="inner"]'));
    assert.equal(libraryMode(host), "steps", "the canvas background returns to Steps");
  } finally { m.unmount(); }
});

test("P: a new journey with no trigger draws no + after the Trigger card; the card says Pick a trigger on the left", async () => {
  const m = await open({ nodes: [], start: { step_key: "spark.start_none_yet", config: {} } });
  const { host } = m;
  try {
    assert.equal(host.querySelectorAll("[data-flow-plus]").length, 0, "no + until a trigger is picked");
    assert.equal(text(host.querySelector("[data-flow-trigger-words]")), "Pick a trigger on the left");
    assert.equal(libraryMode(host), "steps");
    await click(host.querySelector('[data-library-step="oliver.start_record_date"]'));
    assert.equal(host.querySelectorAll("[data-flow-plus]").length, 1, "with a trigger, the + after it is drawn");
  } finally { m.unmount(); }
});
