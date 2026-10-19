// The builder's part of the Power Automate model, phase 2 (ARGUS Process Flow
// rescope, 19 Oct 2026; SCOPE_ARGUS_PROCESS_FLOW_POWER_AUTOMATE_PARITY sections
// 2 and 3), RENDERED and clicked the way test/flow-builder-phase4-render.test.mjs
// does it (esbuild bundles the real FlowBuilderModal with the APIs recorded;
// React draws it into jsdom; the test clicks and types like an owner).
//
// What this file proves:
//   W  "A webhook receives a call" has "Paste a sample" on the trigger's panel;
//      a pasted sample lists the fields it makes, each with its type, the
//      Trigger card's Produces names them, and a Condition below offers them;
//      a paste that is not one object says so;
//   W  OLIVER's invoice trigger offers its fields with their types; a send's
//      Opened says "(arrives later)"; its Replied says "(not known yet)" and,
//      picked, shows the sentence why under the picker; a card's Produces is right.
//
// MUTATIONS RUN (edit -> node --test this file -> restore; all RED, 19 Oct 2026):
//   P1 FieldInput: drop the sample_json branch (a plain text box)         -> W "Paste a sample is on the trigger's panel" RED
//   P2 dynamicGroups: the trigger's catalog outputs only (no nodeOutputs)  -> W "order.total · number" RED
//   P3 outputOptionWords: drop the note words                             -> W "Replied · yes or no (not known yet)" RED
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
for (const k of ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLSelectElement", "HTMLTextAreaElement", "Node", "Event", "MouseEvent", "KeyboardEvent"]) {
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "flow-connector-outputs-render-"));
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
const PERSON = [{ key: "first_name", label: "First name", type: "text" }, { key: "email", label: "Email", type: "text" }];
const REPLY_NOTE = "Not known yet: replies to your emails land in your own inbox, which SPARK cannot see, so this stays no.";
// The rows as platform-api's migration 072 carries them (lib/flows/outputs.js, catalogPhase3.js).
function catalog072() {
  return normalizeCatalog({ data: [
    { connector_key: "custom", display_name: "Webhooks", sort: 80, steps: [
      { step_key: "custom.start_webhook", kind: "start", display_name: "A webhook receives a call", description: "Starts when another tool calls.", category: "trigger",
        form_json: F([
          { key: "connection_id", label: "Webhook", type: "webhook_in", required: true, match: "connection_id" },
          { key: "sample", label: "Paste a sample", type: "sample_json", required: false, flatten: true, help: "Paste what one call sends (the text that starts with { and ends with }). Its fields become values the steps below can use." },
        ]),
        outputs: [{ key: "received_at", label: "When the call came", type: "date" }, ...PERSON] },
    ] },
    { connector_key: "oliver", product_key: "oliver", display_name: "OLIVER", sort: 20, steps: [
      { step_key: "oliver.start_invoice_paid", kind: "start", display_name: "An invoice is paid", description: "When an invoice is paid.", category: "trigger", form_json: "[]",
        outputs: [{ key: "invoice_total", label: "Invoice total", type: "number" }, { key: "invoice_status", label: "Invoice status", type: "choice", choices: [{ value: "paid", label: "Paid" }] }, ...PERSON] },
    ] },
    { connector_key: "spark", product_key: "spark", display_name: "SPARK", sort: 10, steps: [
      { step_key: "spark.send_campaign", kind: "action", display_name: "Send a campaign", category: "message", form_json: "[]",
        outputs: [{ key: "sent", label: "Sent", type: "boolean" }, { key: "opened", label: "Opened", type: "boolean", pending: true }, { key: "replied", label: "Replied", type: "boolean", pending: true, note: REPLY_NOTE }] },
    ] },
    { connector_key: "global", display_name: "Global", sort: 90, steps: [
      { step_key: "global.condition", kind: "split", display_name: "Condition", category: "condition", form_json: F([{ key: "rules", label: "If", type: "condition", required: true }]), outcomes_json: F(["yes", "no"]) },
      { step_key: "global.end", kind: "end", display_name: "End", form_json: "[]" },
    ] },
  ] });
}

function flowWith(start, nodes) {
  return {
    flow_id: "FLOW-SELF", name: "Webhook in", tags: ["spark"], status: "paused", published_version: null, updated_at: null,
    runs_active: 0, runs_done: 0, approval_required: false, reentry: "once", published_definition: null,
    definition: parseDefinition({ version: 1, start, nodes, entry: nodes.length ? nodes[0].id : null, exit_tags: [], goal: null }),
  };
}

async function open(start, nodes) {
  api.calls = [];
  api.catalog = catalog072();
  api.flow = flowWith(start, nodes);
  api.flows = [];
  api.playbooks = [];
  let m;
  await ui.act(async () => { m = ui.mount({ open: true, flowId: "FLOW-SELF", onClose: () => {}, noun: "workflow" }); await ticks(); });
  await ui.act(async () => { await ticks(); });
  return m;
}
async function typeArea(area, value) {
  const set = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set;
  await ui.act(async () => { set.call(area, value); area.dispatchEvent(new window.Event("input", { bubbles: true })); await ticks(); });
}
const COND = (rules = []) => ({ id: "n1", step_key: "global.condition", config: { match: "any", rules }, outcomes: { yes: "n2", no: "n2" } });
const END = { id: "n2", step_key: "global.end", config: {} };

test("W: the webhook trigger's Paste a sample lists the fields it makes, each with its type; a Condition then offers them", async () => {
  const m = await open({ step_key: "custom.start_webhook", config: { connection_id: "C1" } }, [COND(), END]);
  const { host } = m;
  try {
    await click(host.querySelector("[data-flow-trigger]"));
    const panel = host.querySelector("[data-flow-start-panel]");
    const box = panel.querySelector('[data-flow-sample="sample"]');
    assert.ok(box, "Paste a sample is on the trigger's panel");
    assert.match(text(box), /Paste a sample/);
    assert.match(text(box), /Its fields become values the steps below can use/);
    assert.equal(box.querySelector("[data-flow-sample-fields]"), null, "nothing pasted: nothing listed");
    await typeArea(box.querySelector("textarea"), '{"name":"Dana","order":{"id":"A-7","total":120.5},"vip":true}');
    const listed = [...host.querySelectorAll('[data-flow-sample="sample"] [data-flow-sample-field]')].map((li) => text(li));
    assert.deepEqual(listed, ["name · words", "order.id · words", "order.total · number", "vip · yes or no"]);
    assert.match(host.querySelector("[data-flow-trigger]").getAttribute("data-flow-produces") || "", /^Produces: name, order\.id, order\.total, vip, When the call came/);
    await typeArea(host.querySelector('[data-flow-sample="sample"] textarea'), "not a sample");
    assert.ok(host.querySelector("[data-flow-sample-bad]"), "a paste that is not one object says so");
    await typeArea(host.querySelector('[data-flow-sample="sample"] textarea'), '{"order":{"total":120.5}}');

    // The Condition below offers the body's field, typed.
    await click(host.querySelector('[data-flow-node="n1"]'));
    await click(host.querySelector("[data-flow-add-rule]"));
    const picker = host.querySelector('[data-flow-condition-editor="n1"] [data-flow-value-picker="left"] select');
    assert.ok(picker, "the value picker is on the Condition");
    assert.ok(optionWords(picker).includes("order.total · number"), optionWords(picker).join(" | "));
  } finally { m.unmount(); }
});

test("W: OLIVER's invoice trigger offers its fields typed; a send's Opened arrives later and its Replied says plainly it is not known yet", async () => {
  const m = await open({ step_key: "oliver.start_invoice_paid", config: {} }, [
    { id: "n0", step_key: "spark.send_campaign", config: {}, next: "n1" }, { ...COND(), id: "n1" }, END,
  ]);
  const { host } = m;
  try {
    await click(host.querySelector('[data-flow-node="n1"]'));
    await click(host.querySelector("[data-flow-add-rule]"));
    const picker = host.querySelector('[data-flow-condition-editor="n1"] [data-flow-value-picker="left"] select');
    const words = optionWords(picker);
    for (const w of ["Invoice total · number", "Invoice status · one of a list", "First name · words", "Opened · yes or no (arrives later)", "Replied · yes or no (not known yet)"]) {
      assert.ok(words.includes(w), `${w} in ${words.join(" | ")}`);
    }
    await pick(picker, "n0|replied");
    assert.equal(text(host.querySelector("[data-flow-output-note]")), REPLY_NOTE, "the sentence under the value");
    assert.match(host.querySelector('[data-flow-node="n0"]').getAttribute("data-flow-produces") || "", /^Produces: Sent, Opened, Replied$/);
  } finally { m.unmount(); }
});
