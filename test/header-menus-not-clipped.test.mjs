// test/header-menus-not-clipped.test.mjs: DEFECT 11 Nov 2026 (Ask IDA bubble walk on dev).
// Header > "Acting as" opened the founder's business list, but the list could not be seen or
// clicked: HeaderBar puts the picker in a wrapper that clips (`overflow-hidden`, so the button
// truncates on a tablet), and the list was an `absolute` child of that wrapper, so the wrapper
// clipped it and a click landed on the page behind it. The local-dev business list sat in the
// same wrapper. Now both lists are drawn in document.body at a fixed spot under their button
// (components/AnchoredMenu.tsx).
//
// The real pickers run in React (jsdom) inside the real wrapper class read from HeaderBar.tsx;
// only sign-in, the business list and the dev env are faked. jsdom has no layout, so "not
// clipped" is proved the way the browser decides it: the open list is not inside any element
// with overflow-hidden, it is fixed-positioned from the button's place, and a click inside it
// keeps it open and picks the business.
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
const read = (p) => fs.readFileSync(new URL(p, ROOT), "utf8");

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app/overview" });
const SET = ["window", "document", "navigator", "HTMLElement", "Node", "Event", "MouseEvent", "KeyboardEvent", "localStorage", "sessionStorage", "getComputedStyle"];
const saved = {};
for (const k of SET) { saved[k] = globalThis[k]; globalThis[k] = k === "window" ? dom.window : dom.window[k]; }
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const NodeMessageChannel = globalThis.MessageChannel;
globalThis.MessageChannel = class {
  constructor() {
    const port1 = { onmessage: null, close() {} };
    this.port1 = port1;
    this.port2 = { postMessage: (data) => setImmediate(() => port1.onmessage?.({ data })), close() {} };
  }
};

// The wrapper HeaderBar draws round the founder picker (and the dev picker), read from the source
// so the test follows the header if its classes change.
const HEADER = read("src/components/HeaderBar.tsx");
const WRAP = HEADER.match(/<div className="([^"]*overflow-hidden[^"]*)">\s*<FounderTenantPicker \/>/);
const DEV_WRAP = HEADER.match(/<div className="([^"]*)">\s*<DevBusinessPicker \/>/);

const STUBS = {
  "app/AppState": `export function useAppState() { return { activeTenantId: "t-home", active: { tenant: { tenantName: "Home Co" } }, setActive: () => {}, setActiveTenantId: () => {} }; }`,
  "auth/useAccessToken": "export function useAccessToken() { return { activeAccount: { homeAccountId: 'a' }, getToken: async () => ({ accessToken: 't' }) }; }",
  "lib/founderApi": `export async function listFounderTenants() { return { tenants: [
      { tenant_id: "t-home", name: "Home Co", primary_contact_email: "home@example.com", status: "active" },
      { tenant_id: "t-summit", name: "Summit Lawn", primary_contact_email: "summit@example.com", status: "active" } ] }; }
    export async function actAsTenant() { globalThis.__picked = (globalThis.__picked || 0) + 1; }
    export async function emergencyActAs() { return {}; }`,
  "lib/platformApi": "export async function selectTenant() { return {}; }",
};

let ui;
before(async () => {
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { FounderTenantPicker } from "./src/components/FounderTenantPicker.tsx";
        import { DevBusinessPicker } from "./src/components/DevBusinessPicker.tsx";
        import { anchoredMenuStyle } from "./src/components/AnchoredMenu.tsx";
        export { act, anchoredMenuStyle };
        export function mount(which, wrapClass) {
          const host = document.createElement("div");
          host.className = "iadm-header";
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement("div", { className: wrapClass, "data-wrap": "" },
            createElement(which === "dev" ? DevBusinessPicker : FounderTenantPicker))); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": JSON.stringify({ VITE_DEV_AUTH: "1", VITE_DEV_TENANT: "a0000001-0000-0000-0000-000000000001", DEV: true }) },
    plugins: [{
      name: "stub-signed-in",
      setup(b) {
        b.onResolve({ filter: /^@azure\/msal-react$/ }, () => ({ path: "msal-react", namespace: "bare-stub" }));
        b.onLoad({ filter: /.*/, namespace: "bare-stub" }, () => ({ contents: "export function useMsal() { return { instance: {} }; }", loader: "js" }));
        b.onResolve({ filter: /^\./ }, (args) => {
          if (args.namespace === "stub") return undefined;
          const abs = path.resolve(args.resolveDir, args.path).replace(/\\/g, "/").replace(/\.(tsx?|js)$/, "");
          for (const k of Object.keys(STUBS)) {
            if (!abs.endsWith(`/src/${k}`)) continue;
            return { path: abs, namespace: "stub", pluginData: k };
          }
          return undefined;
        });
        b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: STUBS[a.pluginData], loader: "js" }));
      },
    }],
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "header-menus-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => {
  dom.window.close();
  globalThis.MessageChannel = NodeMessageChannel;
  for (const k of SET) globalThis[k] = saved[k];
});

const settle = async () => { for (let i = 0; i < 6; i++) await ui.act(async () => { await new Promise((r) => setTimeout(r, 0)); }); };
const fire = async (el, type) => {
  await ui.act(async () => { el.dispatchEvent(new dom.window.MouseEvent(type, { bubbles: true, cancelable: true, button: 0 })); });
  await settle();
};
const clippedBy = (el) => {
  for (let n = el.parentElement; n; n = n.parentElement) if (/(^|\s)overflow-hidden(\s|$)/.test(n.className || "")) return n;
  return null;
};
// The button sits at the top right of a 1366 x 820 window (Brandon's pane size when it failed).
function placeButton(host) {
  const pill = host.querySelector("[aria-haspopup=listbox]").parentElement;
  pill.getBoundingClientRect = () => ({ top: 12, bottom: 44, left: 1100, right: 1300, width: 200, height: 32, x: 1100, y: 12 });
  dom.window.innerWidth = 1366; dom.window.innerHeight = 820;
}

test("HeaderBar still wraps the pickers in a clipping wrapper (what made the lists vanish)", () => {
  assert.ok(WRAP, "HeaderBar draws <FounderTenantPicker /> inside an overflow-hidden wrapper");
  assert.ok(DEV_WRAP, "HeaderBar draws <DevBusinessPicker /> inside a wrapper");
});

test("Acting as: the founder's business list opens outside the clipping wrapper, under the button, and a business can be clicked", async () => {
  globalThis.__picked = 0;
  const { host, unmount } = ui.mount("founder", WRAP[1]);
  try {
    placeButton(host);
    await fire(host.querySelector("[aria-haspopup=listbox]"), "click");
    const list = document.querySelector("[role=listbox]");
    assert.ok(list, "the list opens");
    assert.equal(clippedBy(list), null, "no overflow-hidden ancestor clips the list");
    assert.equal(host.contains(list), false, "the list is drawn outside the header wrapper");
    assert.equal(list.style.position, "fixed");
    assert.equal(list.style.top, "52px", "just under the button (bottom 44 + 8)");
    assert.equal(list.style.right, "66px", "right edges lined up (1366 - 1300)");

    await settle();
    const summit = [...list.querySelectorAll("button")].find((b) => /Summit Lawn/.test(b.textContent));
    assert.ok(summit, "the businesses are listed");
    await fire(summit, "mousedown"); // the outside-click guard must not close the list
    assert.ok(document.querySelector("[role=listbox]"), "a press inside the list keeps it open");
    // (the hard navigation after the pick is a jsdom "not implemented" no-op; not part of this check)
    await fire(summit, "click");
    assert.equal(globalThis.__picked, 1, "clicking a business in the list picks it");
  } finally { unmount(); }
});

test("a press outside the list still closes it", async () => {
  const { host, unmount } = ui.mount("founder", WRAP[1]);
  try {
    placeButton(host);
    await fire(host.querySelector("[aria-haspopup=listbox]"), "click");
    assert.ok(document.querySelector("[role=listbox]"));
    await fire(document.body, "mousedown");
    assert.equal(document.querySelector("[role=listbox]"), null);
  } finally { unmount(); }
});

test("local dev: the dev business list opens outside the clipping wrapper too", async () => {
  const { host, unmount } = ui.mount("dev", DEV_WRAP[1]);
  try {
    placeButton(host);
    await fire(host.querySelector("[aria-haspopup=listbox]"), "click");
    const list = document.querySelector("[role=listbox][aria-label='Dev business']");
    assert.ok(list, "the dev list opens");
    assert.equal(clippedBy(list), null);
    assert.equal(host.contains(list), false);
    assert.equal(list.style.position, "fixed");
  } finally { unmount(); }
});

test("the list stays inside the window: right edge kept 8px in, height capped to the room below", () => {
  const s = ui.anchoredMenuStyle({ bottom: 44, right: 1366 }, { width: 1366, height: 820 });
  assert.equal(s.right, 8);
  assert.equal(s.top, 52);
  assert.equal(s.maxHeight, 820 - 52 - 8);
  assert.equal(ui.anchoredMenuStyle({ bottom: 700, right: 600 }, { width: 800, height: 760 }).maxHeight, 160, "never shorter than 160px");
});
