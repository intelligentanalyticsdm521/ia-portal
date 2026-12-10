// test/studio-picker-switch-1210.test.mjs: the design picker's catalogue and reviews are kept with the
// business they were read for (code sweep 1210 S10). On origin/main 8eb24646 StudioBuilder kept the
// first business's list after an in-app switch (`if (!pickingProduct || catalogue) return`), so a
// review of business A could be placed on business B's poster. pickerList.ts does not exist there.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";

const ROOT = new URL("../", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, ROOT), "utf8");

test("StudioBuilder reads both picker lists through usePickerList, keyed by the active business", () => {
  const src = read("src/builder/adapters/mybrand/StudioBuilder.tsx");
  assert.match(src, /const catalogue = usePickerList<CatalogueRow>\(pickingProduct, activeTenantId,/);
  assert.match(src, /const reviews = usePickerList<ReviewRow>\(pickingReview, activeTenantId,/);
  assert.doesNotMatch(src, /if \(!pickingProduct \|\| catalogue\) return/);
  assert.doesNotMatch(src, /if \(!pickingReview \|\| reviews\) return/);
});

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app" });
for (const k of ["window", "document", "navigator", "HTMLElement", "Node", "Event"]) {
  if (globalThis[k] === undefined) globalThis[k] = k === "window" ? dom.window : dom.window[k];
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

let ui;
before(async () => {
  const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { usePickerList } from "./src/builder/adapters/mybrand/pickerList.ts";
        export { act };
        export const seen = { current: undefined, reads: [] };
        function Probe({ open, tid }) {
          seen.current = usePickerList(open, tid, () => { seen.reads.push(tid); return Promise.resolve([{ id: "review of " + tid }]); });
          return null;
        }
        export async function mount() {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          const render = (props) => act(async () => { root.render(createElement(Probe, props)); });
          return { render, unmount: () => act(() => root.unmount()) };
        }`,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": "{}" },
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "picker-switch-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => { dom.window.close(); globalThis.MessageChannel = NodeMessageChannel; });

const flush = () => ui.act(async () => { await new Promise((r) => setImmediate(r)); });

test("nothing is read until the picker opens; after a switch the list is the new business's", async () => {
  const m = await ui.mount();
  await m.render({ open: false, tid: "A" }); await flush();
  assert.equal(ui.seen.current, null);
  assert.deepEqual(ui.seen.reads, []);
  await m.render({ open: true, tid: "A" }); await flush();
  assert.deepEqual(ui.seen.current, [{ id: "review of A" }]);
  await m.render({ open: true, tid: "B" });
  assert.notDeepEqual(ui.seen.current, [{ id: "review of A" }], "A's list is never offered for B");
  await flush();
  assert.deepEqual(ui.seen.current, [{ id: "review of B" }]);
  assert.deepEqual(ui.seen.reads, ["A", "B"]);
  await m.unmount();
});
