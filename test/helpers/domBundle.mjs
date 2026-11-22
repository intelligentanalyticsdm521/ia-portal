// test/helpers/domBundle.mjs - bundle REAL Portal components with esbuild and load them into jsdom
// (the pattern of test/newsletter-newpost-stays-open.test.mjs, shared by the 17 Nov 2026 walk-defect tests).
//
//   const ui = await bundleForDom({ entry, stubs, replace, env });
//
// entry    the bundle's source (tsx), resolved from the repo root ("./src/...").
// stubs    { "hooks/useX": "export function useX() {...}" }: the real module's other exports stay
//          ("export *"), and a local export of the same name wins over the star export.
// replace  { "hooks/useY": "..." }: the whole module is this text.
// env      what import.meta.env holds.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import "./closeMessageChannels.mjs";

const ROOT = new URL("../../", import.meta.url);
const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");

/** One jsdom window as the globals React reads. Call once per test file, before bundleForDom. */
export function installDom(url = "http://localhost/app") {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url, pretendToBeVisual: true });
  for (const k of ["window", "document", "navigator", "HTMLElement", "Node", "Event", "KeyboardEvent", "MouseEvent", "localStorage", "getComputedStyle"]) {
    if (globalThis[k] === undefined) globalThis[k] = k === "window" ? dom.window : dom.window[k];
  }
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  return dom;
}

export async function bundleForDom({ entry, stubs = {}, replace = {}, env = {} }) {
  const built = await esbuild.build({
    stdin: { contents: entry, resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx" },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false,
    logLevel: process.env.DEBUG_BUILD ? "error" : "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": JSON.stringify(env) },
    plugins: [{
      name: "stub-modules",
      setup(b) {
        b.onResolve({ filter: /^\./ }, (args) => {
          if (args.namespace === "stub") return undefined;
          const abs = path.resolve(args.resolveDir, args.path).replace(/\\/g, "/").replace(/\.(tsx?|js)$/, "");
          for (const k of [...Object.keys(stubs), ...Object.keys(replace)]) {
            if (!abs.endsWith(`/src/${k}`)) continue;
            const real = [".ts", ".tsx"].map((x) => abs + x).find((f) => fs.existsSync(f));
            return { path: real, namespace: "stub", pluginData: k };
          }
          return undefined;
        });
        b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({
          contents: replace[a.pluginData] ?? `export * from ${JSON.stringify(a.path)};\n${stubs[a.pluginData]}`,
          loader: "js", resolveDir: path.dirname(a.path),
        }));
      },
    }],
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dom-bundle-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { return await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

/** The usual mount: createRoot inside act, and an unmount that removes the host. Put in the entry. */
export const MOUNT_SOURCE = `
  import { createElement, act } from "react";
  import { createRoot } from "react-dom/client";
  export { act, createElement };
  export function mountNode(node) {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    act(() => { root.render(node); });
    return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
  }
`;
