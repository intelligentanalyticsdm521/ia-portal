// Production defect 22 Oct 2026: the ARION "Plugins" page
// (/app/services/arion_website_updates) crashed with "Minified React error
// #310 - rendered more hooks than during the previous render".
// WebsiteUpdates called useState (the confirm dialog's ask) BELOW its two early
// returns (`loading` -> <Loading/>, no site -> "No site selected."), so the
// first render that got past them ran one more hook than the renders before.
//
// This renders the real page (esbuild bundle, jsdom) and moves the ARION
// context through loading -> site selected -> no site -> site, the way the
// site picker and the context's own load do on production.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";

const ROOT = new URL("../", import.meta.url);
const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app" });
const SET = [];
for (const k of ["window", "document", "navigator", "HTMLElement", "Node", "Event", "MouseEvent"]) {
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

const api = new Proxy({}, { get: () => async () => ({ data: null }) });
const ctx = { selectedSite: null, activeSiteId: null, arionApi: api, loading: true };
globalThis.__arionCtx = ctx;

const stubs = {
  name: "stub-arion",
  setup(b) {
    b.onResolve({ filter: /useArionContext$/ }, () => ({ path: "ctx", namespace: "stub" }));
    b.onResolve({ filter: /useArionData$/ }, () => ({ path: "data", namespace: "stub" }));
    b.onResolve({ filter: /useArionInsightsPayload$/ }, () => ({ path: "ins", namespace: "stub" }));
    b.onResolve({ filter: /insights\/ReportButton$/ }, () => ({ path: "rb", namespace: "stub" }));
    b.onLoad({ filter: /^ctx$/, namespace: "stub" }, () => ({ contents: `export function useArionContext() { return globalThis.__arionCtx; }`, loader: "js" }));
    b.onLoad({ filter: /^data$/, namespace: "stub" }, () => ({ contents: `export function useArionData() { return { data: null, loading: false }; }`, loader: "js" }));
    b.onLoad({ filter: /^ins$/, namespace: "stub" }, () => ({ contents: `export function useArionInsightsPayload() { return null; }`, loader: "js" }));
    b.onLoad({ filter: /^rb$/, namespace: "stub" }, () => ({ contents: `export function ReportButton() { return null; }`, loader: "js" }));
  },
};

let ui;
before(async () => {
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act, Component } from "react";
        import { createRoot } from "react-dom/client";
        import { WebsiteUpdates } from "./src/arion/pages/website/WebsiteUpdates.tsx";
        export { act };
        export function mount() {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          const errors = [];
          class Catch extends Component {
            constructor(p) { super(p); this.state = { e: null }; }
            static getDerivedStateFromError(e) { return { e }; }
            componentDidCatch(e) { errors.push(String(e && e.message)); }
            render() { return this.state.e ? createElement("div", null, "CRASHED") : this.props.children; }
          }
          const draw = () => act(() => { root.render(createElement(Catch, null, createElement(WebsiteUpdates))); });
          draw();
          return { host, errors, draw, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": "{}" },
    plugins: [stubs],
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "website-updates-hooks-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

after(() => {
  dom.window.close();
  globalThis.MessageChannel = NodeMessageChannel;
  for (const k of SET) delete globalThis[k];
});

const quiet = async (fn) => { const e = console.error; console.error = () => {}; try { return await fn(); } finally { console.error = e; } };

test("Plugins page: loading -> site selected renders without a hooks-count error", () => quiet(() => {
  Object.assign(ctx, { loading: true, selectedSite: null, activeSiteId: null });
  const m = ui.mount();
  Object.assign(ctx, { loading: false, selectedSite: { id: "s1", name: "Site" }, activeSiteId: "s1" });
  m.draw();
  assert.deepEqual(m.errors, []);
  assert.ok(!m.host.textContent.includes("CRASHED"), "the page is still on screen");
  assert.ok(m.host.textContent.includes("Plugins, Themes & Core"), "the plugin inventory is drawn");
  m.unmount();
}));

test("Plugins page: site -> no site -> site stays up", () => quiet(() => {
  Object.assign(ctx, { loading: false, selectedSite: { id: "s1", name: "Site" }, activeSiteId: "s1" });
  const m = ui.mount();
  ctx.selectedSite = null; m.draw();
  assert.ok(m.host.textContent.includes("No site selected"));
  ctx.selectedSite = { id: "s1", name: "Site" }; m.draw();
  assert.deepEqual(m.errors, []);
  assert.ok(m.host.textContent.includes("Plugins, Themes & Core"));
  m.unmount();
}));
