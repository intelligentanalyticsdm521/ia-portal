// test/newsletter-newpost-stays-open.test.mjs - D-NEWSLETTER-NEWPOST-LANDS-ON-LIST
// (found clicking on DEV 17 Nov 2026): CRM & Marketing > Outreach > Newsletter
// Studio > + New post opened Website > Posts with ?newpost=newsletter&landing=...,
// PostsHub read those, took them out of the address and opened Set up the post,
// and the page then showed the Posts LIST.
//
// Cause: useArionContext reads the sites again whenever the address's query
// changes (its refresh depends on searchParams) and sets loading; WebsitePosts
// returned <Loading/> while loading, so the PostsHub that had opened Set up the
// post was unmounted and a fresh one (no newpost in the address any more) showed
// the list.
//
// esbuild bundles the REAL WebsitePosts, useArionContext and useOnPlatform; the
// sign-in, the site list call and site ops are stubbed, and PostsHub is a small
// stand-in that does what the real one does with newpost (take it out of the
// address, open the setup) and counts its mounts.
//
// MUTATION-TESTED: WebsitePosts back to `if (loading) return <Loading />;`
// -> red ("Set up the post stays open"), restored -> green.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import "./helpers/closeMessageChannels.mjs";

const ROOT = new URL("../", import.meta.url);
const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app/services/arion_website_posts" });
for (const k of ["window", "document", "navigator", "HTMLElement", "Node", "Event", "MouseEvent", "localStorage", "getComputedStyle"]) {
  if (globalThis[k] === undefined) globalThis[k] = k === "window" ? dom.window : dom.window[k];
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const SITE = "559358DB-0000-4000-8000-000000000001";
const LANDING = "9EB4DB96-0000-4000-8000-000000000002";

// "export *" keeps the real module's other exports; a REPLACE stub is the whole module.
const STUBS = {
  "lib/arionApi": "export async function listArionSites() { globalThis.__READS = (globalThis.__READS || 0) + 1; await new Promise((r) => setTimeout(r, 5)); return { sites: globalThis.__SITES }; }",
  "arion/sites/siteOpsApi": "const ops = { getDesign: async () => null }; export function useSiteOps() { return ops; }",
};
const REPLACE = {
  "app/AppState": "export function useAppState() { return { activeTenantId: globalThis.__TENANT || 'biz-1' }; }",
  "auth/useAccessToken": "const getToken = async () => ({ accessToken: 't' }); export function useAccessToken() { return { getToken }; }",
  "lib/viewAsTenant": "export function getViewAsTenantId() { return null; }",
  "arion/pages/website/WebsitePages": "export function WebsitePages() { return null; }",
  "arion/sites/PostsHub": `
    import { createElement, useEffect, useState } from "react";
    import { useSearchParams } from "react-router-dom";
    export function PostsHub({ siteId }) {
      const [params, setParams] = useSearchParams();
      const [setup, setSetup] = useState(false);
      useEffect(() => { globalThis.__MOUNTS = (globalThis.__MOUNTS || 0) + 1; }, []);
      useEffect(() => {
        if (params.get("newpost") !== "newsletter") return;
        const next = new URLSearchParams(params); next.delete("newpost"); next.delete("landing");
        setParams(next, { replace: true });
        setSetup(true);
      }, [params, setParams]);
      return createElement("div", { "data-hub": siteId }, setup ? "SET UP THE POST" : "POSTS LIST");
    }`,
};

let ui;
before(async () => {
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { MemoryRouter, useLocation } from "react-router-dom";
        import { WebsitePosts } from "./src/arion/pages/website/WebsitePosts.tsx";
        export { act };
        function Where() { const l = useLocation(); return createElement("output", { "data-where": l.pathname + l.search }); }
        export function mount(at) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(MemoryRouter, { initialEntries: [at] }, createElement(Where), createElement(WebsitePosts))); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: process.env.DEBUG_BUILD ? "error" : "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": '{"VITE_ARION_API_BASE_URL":"http://arion.test"}' },
    plugins: [{
      name: "stub-signed-in-hooks",
      setup(b) {
        b.onResolve({ filter: /^\./ }, (args) => {
          if (args.namespace === "stub") return undefined;
          const abs = path.resolve(args.resolveDir, args.path).replace(/\\/g, "/").replace(/\.(tsx?|js)$/, "");
          for (const k of [...Object.keys(STUBS), ...Object.keys(REPLACE)]) {
            if (!abs.endsWith(`/src/${k}`)) continue;
            const real = [".ts", ".tsx"].map((x) => abs + x).find((f) => fs.existsSync(f));
            return { path: real, namespace: "stub", pluginData: k };
          }
          return undefined;
        });
        b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({
          contents: REPLACE[a.pluginData] ?? `export * from ${JSON.stringify(a.path)};\n${STUBS[a.pluginData]}`,
          loader: "js", resolveDir: path.dirname(a.path),
        }));
      },
    }],
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "newsletter-newpost-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => { dom.window.close(); });

const settle = async () => { for (let i = 0; i < 12; i += 1) await ui.act(async () => { await new Promise((r) => setTimeout(r, 10)); }); };

test("Newsletter Studio > + New post: Set up the post stays open after newpost leaves the address", async () => {
  globalThis.__SITES = [{ siteId: SITE, platform: "static", primaryDomain: "summit.example" }];
  globalThis.__MOUNTS = 0; globalThis.__READS = 0;
  const v = ui.mount(`/app/services/arion_website_posts?siteId=${SITE}&newpost=newsletter&landing=${LANDING}`);
  await settle();
  const where = v.host.querySelector("output").getAttribute("data-where");
  assert.equal(where, `/app/services/arion_website_posts?siteId=${SITE}`, "newpost and landing are taken out of the address");
  // r9 (9 Dec 2026): the address change no longer reads the site list again (that re-read was the trigger of this bug); one read, and the setup still stays open.
  assert.equal(globalThis.__READS, 1, "the address change does not read the sites again");
  assert.equal(v.host.querySelector("[data-hub]")?.textContent, "SET UP THE POST", "Set up the post stays open (not the Posts list)");
  assert.equal(globalThis.__MOUNTS, 1, "the Posts page that opened the setup is the one still showing");
  v.unmount();
});

test("the normal Posts page: Loading first, then the list (unchanged)", async () => {
  globalThis.__SITES = [{ siteId: SITE, platform: "static", primaryDomain: "summit.example" }];
  globalThis.__MOUNTS = 0; globalThis.__TENANT = "biz-2"; // its own business: the 8 s reuse of a recent site list is per business
  const v = ui.mount(`/app/services/arion_website_posts?siteId=${SITE}`);
  await ui.act(async () => {});
  assert.match(v.host.textContent, /Loading/, "the first read of the sites shows Loading");
  await settle();
  assert.equal(v.host.querySelector("[data-hub]")?.textContent, "POSTS LIST");
  assert.equal(globalThis.__MOUNTS, 1);
  v.unmount();
});
