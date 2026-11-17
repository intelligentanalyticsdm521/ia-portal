// HESTIA client card (FORGE record modal, Overview): a long email ran over the Address column
// beside it (IDA videos, 13 Nov 2026). A grid item is as wide as its longest word unless it is
// min-w-0, so the email pushed past its column. Now each field is min-w-0 and its value is one
// line with an ellipsis, the whole value on hover (title) and on a tap (CardValue).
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
const read = (f) => fs.readFileSync(new URL(f, ROOT), "utf8");

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/" });
const set = [];
for (const k of ["window", "document", "navigator", "HTMLElement", "Node", "Event", "MouseEvent", "KeyboardEvent"]) {
  if (globalThis[k] === undefined) { globalThis[k] = k === "window" ? dom.window : dom.window[k]; set.push(k); }
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let ui;
before(async () => {
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { CardValue } from "./src/pages/forge/CardValue.tsx";
        export function mount(text) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(CardValue, { text })); });
          return { host, act, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"' },
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "forge-card-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => { for (const k of set) delete globalThis[k]; dom.window.close(); });

const LONG = "margaret.featherstonehaugh-wellington@longcountyhousingassistance.example.org";

test("a long value is one line with an ellipsis, the whole of it on hover, and wraps on a tap", () => {
  const m = ui.mount(LONG);
  const v = m.host.querySelector("[data-card-value]");
  assert.equal(v.textContent, LONG, "the whole value is there, never cut");
  assert.equal(v.getAttribute("title"), LONG, "hover shows the whole value");
  assert.match(v.className, /\btruncate\b/);
  m.act(() => { v.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true })); });
  assert.match(v.className, /\bbreak-all\b/, "a tap shows the whole value, wrapped");
  assert.doesNotMatch(v.className, /\btruncate\b/);
  assert.equal(v.getAttribute("aria-expanded"), "true");
  m.act(() => { v.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true })); });
  assert.match(v.className, /\btruncate\b/, "Enter (or a second tap) folds it back");
  m.unmount();
});

test("GUARD: every field on the record card can shrink to its column (min-w-0) and uses CardValue", () => {
  const src = read("src/pages/forge/ForgeRecordModal.tsx");
  assert.match(src, /<div key=\{f\.key\} className="min-w-0" data-card-field=\{f\.key\}[^>]*>/, "without min-w-0 a long email runs over the next column");
  assert.match(src, /<dd className="mt-0\.5 min-w-0 text-sm text-slate-800">/);
  assert.match(src, /: <CardValue text=\{cellValue\(row, f\)\} \/>\}/);
  assert.match(src, /title=\{cellValue\(row, f\)\} className="block truncate/, "a linked value truncates too, with its title");
});
