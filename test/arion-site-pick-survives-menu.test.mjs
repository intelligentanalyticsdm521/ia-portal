// test/arion-site-pick-survives-menu.test.mjs: DEFECT 11 Nov 2026 (getida.ai build).
// Picking a second site (getida.ai) in the site picker on the ARION Dashboard, then clicking
// Website in the ARION menu, reopened the FIRST site. The Dashboard's hook (useArionSites) kept
// the pick in the address only; the menu's links carry no ?siteId, and the Website pages
// (useArionContext) read the pick kept per business in this browser, which the Dashboard never
// wrote. Now useArionSites IS useArionContext's selection.
//
// The real hooks run in React (jsdom); only sign-in, the business and the site list are faked.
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

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app/services/arion_dashboard" });
for (const k of ["window", "document", "navigator", "HTMLElement", "HTMLSelectElement", "Node", "Event", "MouseEvent", "localStorage", "getComputedStyle"]) {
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

const FIRST = "1A1A1A1A-0000-0000-0000-00000000A1E0";
const GETIDA = "2B2B2B2B-0000-0000-0000-0000000001DA";
const BIZ = "biz-getida-test";

const STUBS = {
  "app/AppState": `export function useAppState() { return { activeTenantId: ${JSON.stringify(BIZ)} }; }`,
  "auth/useAccessToken": "export function useAccessToken() { return { getToken: globalThis.__getToken }; }",
  "lib/arionApi": "export async function listArionSites() { return { tenant: { tenantId: 'biz' }, sites: globalThis.__SITES }; }",
};

let ui;
before(async () => {
  globalThis.__getToken = async () => ({ accessToken: "t" });
  globalThis.__SITES = [
    { siteId: FIRST, tenantId: BIZ, wpUrl: "https://ia-poc-fixture.example", status: "active", primaryDomain: "ia-poc-fixture.example" },
    { siteId: GETIDA, tenantId: BIZ, wpUrl: "https://getida.ai", status: "active", primaryDomain: "getida.ai" },
  ];
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { MemoryRouter, Routes, Route, Link, useLocation } from "react-router-dom";
        import { useArionSites } from "./src/pages/arion/useArionSites.ts";
        import { useArionContext } from "./src/arion/useArionContext.ts";
        export { act };
        function Where() { const l = useLocation(); return createElement("output", { "data-where": l.pathname + l.search }); }
        // The ARION Dashboard's picker (ArionOverviewPage's hook) ...
        function Dashboard() {
          const { sites, selectedSiteId, setSelectedSiteId } = useArionSites();
          return createElement("select", { "data-picker": "dashboard", value: selectedSiteId || "", onChange: (e) => setSelectedSiteId(e.target.value) },
            sites.map((s) => createElement("option", { key: s.siteId, value: s.siteId }, s.primaryDomain)));
        }
        // ... and a Website page (WebsiteOverview and the rest read useArionContext).
        function Website() { const { activeSiteId } = useArionContext(); return createElement("p", { "data-website-site": activeSiteId || "" }); }
        export function mount(at) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(MemoryRouter, { initialEntries: [at] },
            createElement(Where),
            // The ARION menu's Website row: a NavLink to the route, no ?siteId (SubNav ARION_NAV).
            createElement(Link, { to: "/app/services/arion_website_overview", "data-menu": "website" }, "Website"),
            createElement(Link, { to: "/app/services/arion_dashboard", "data-menu": "dashboard" }, "Dashboard"),
            createElement(Routes, null,
              createElement(Route, { path: "/app/services/arion_dashboard", element: createElement(Dashboard) }),
              createElement(Route, { path: "/app/services/arion_website_overview", element: createElement(Website) }))
          )); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": JSON.stringify({ VITE_ARION_API_BASE_URL: "http://arion.test" }) },
    plugins: [{
      name: "stub-signed-in-hooks",
      setup(b) {
        b.onResolve({ filter: /^\./ }, (args) => {
          if (args.namespace === "stub") return undefined;
          const abs = path.resolve(args.resolveDir, args.path).replace(/\\/g, "/").replace(/\.(tsx?|js)$/, "");
          for (const k of Object.keys(STUBS)) {
            if (!abs.endsWith(`/src/${k}`)) continue;
            const real = [".ts", ".tsx"].map((x) => abs + x).find((f) => fs.existsSync(f));
            return { path: real, namespace: "stub", pluginData: k };
          }
          return undefined;
        });
        b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: `export * from ${JSON.stringify(a.path)};\n${STUBS[a.pluginData]}`, loader: "js", resolveDir: path.dirname(a.path) }));
      },
    }],
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "arion-site-pick-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => { dom.window.close(); globalThis.MessageChannel = NodeMessageChannel; });

const settle = async () => { for (let i = 0; i < 6; i++) await ui.act(async () => { await new Promise((r) => setTimeout(r, 0)); }); };
const where = (host) => host.querySelector("[data-where]").getAttribute("data-where");
const click = async (el) => { await ui.act(async () => { el.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })); }); await settle(); };

test("pick the other site on the Dashboard, click Website in the ARION menu: Website opens the picked site, not the primary one", async () => {
  localStorage.clear();
  const { host, unmount } = mount("/app/services/arion_dashboard");
  try {
    await settle();
    const picker = host.querySelector("[data-picker=dashboard]");
    // 7 Dec 2026: a site is picked to start with = the business primary (live, connected, a domain a visitor reaches), not the first in the list.
    assert.equal(picker.value, GETIDA, "the primary site is picked to start with");
    await ui.act(async () => {
      const set = Object.getOwnPropertyDescriptor(dom.window.HTMLSelectElement.prototype, "value").set;
      set.call(picker, FIRST);
      picker.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
    });
    await settle();
    assert.match(where(host), new RegExp(`siteId=${FIRST}`), "the address carries the pick");

    await click(host.querySelector("[data-menu=website]"));
    assert.equal(host.querySelector("[data-website-site]").getAttribute("data-website-site"), FIRST, "Website shows the picked site, not the primary");
    assert.match(where(host), new RegExp(`/app/services/arion_website_overview\\?siteId=${FIRST}`), "and the address says so");

    // And back to the Dashboard from the menu: still the picked site.
    await click(host.querySelector("[data-menu=dashboard]"));
    assert.equal(host.querySelector("[data-picker=dashboard]").value, FIRST);
  } finally { unmount(); }
});

const mount = (at) => ui.mount(at);
