// test/business-switch-hooks-1210.test.mjs: after an IN-APP business switch (AppGate switches without a
// reload) the hooks never show or hand on the PREVIOUS business's data (code sweep 1210 S10):
//   src/lib/businessContact.ts  useBusinessContact (phone, address, hours), useBusinessTagline
//   src/lib/agencyName.ts       useAgencyName
//   src/pages/forge/useForge.ts useOrgMembers, useForgeLookups (never read again after a switch), useForgeAccessState
//   src/builder/adapters/mybrand/pickerList.ts + StudioBuilder.tsx  the catalogue and reviews pickers
// On origin/main 8eb24646: the contact, tagline and agency kept business A's value until B's read answered,
// and HESTIA members and lookups kept A's for good. Each hook is rendered for real (React + JSDOM, the
// pattern of agency-name-from-data.test.mjs); the APIs are stubs answering per business, held open on
// purpose so the moment right after the switch can be looked at.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";

const ROOT = new URL("../", import.meta.url);
const A = "aaaaaaaa-1111-4111-8111-111111111111";
const B = "bbbbbbbb-2222-4222-8222-222222222222";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app" });
for (const k of ["window", "document", "navigator", "HTMLElement", "Node", "Event", "MouseEvent", "sessionStorage", "localStorage"]) {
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

/** Per business, an answer the test releases when it wants. */
function gate() { let release; const p = new Promise((r) => { release = r; }); return { p, release }; }
const world = { tid: A, gates: {} };
globalThis.__switchWorld = world;
function answers(tid) {
  return world.gates[tid] ||= {
    profile: gate(), agency: gate(), members: gate(), lookups: gate(), access: gate(),
  };
}
globalThis.__answers = answers;

let ui;
before(async () => {
  const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");
  const stubs = {
    name: "switch-stubs",
    setup(b) {
      b.onResolve({ filter: /app\/AppState$/ }, () => ({ path: "appstate", namespace: "stub" }));
      b.onResolve({ filter: /auth\/useAccessToken$/ }, () => ({ path: "token", namespace: "stub" }));
      b.onResolve({ filter: /\/platformApi$/ }, () => ({ path: "platformapi", namespace: "stub" }));
      b.onResolve({ filter: /lib\/forgeApi$/ }, () => ({ path: "forgeapi", namespace: "stub" }));
      b.onResolve({ filter: /\/forgeSoftware$/ }, () => ({ path: "forgesoftware", namespace: "stub" }));
      b.onLoad({ filter: /^appstate$/, namespace: "stub" }, () => ({ loader: "js", contents: `
        export function useAppState() { return { activeTenantId: globalThis.__switchWorld.tid }; }` }));
      b.onLoad({ filter: /^token$/, namespace: "stub" }, () => ({ loader: "js", contents: `
        const getToken = async () => ({ accessToken: "t" }); const activeAccount = { username: "u" };
        export function useAccessToken() { return { getToken, activeAccount }; }` }));
      b.onLoad({ filter: /^platformapi$/, namespace: "stub" }, () => ({ loader: "js", contents: `
        export function getBusinessProfile({ tenantId }) { return globalThis.__answers(tenantId).profile.p; }
        export function getServingAgency({ tenantId }) { return globalThis.__answers(tenantId).agency.p; }` }));
      b.onLoad({ filter: /^forgeapi$/, namespace: "stub" }, () => ({ loader: "js", contents: `
        export class ForgeApiError extends Error { constructor(status, message) { super(message); this.status = status; } }
        export function listOrgMembers(p) { return globalThis.__answers(p.tenantId).members.p; }
        export function getLookups(p) { return globalThis.__answers(p.tenantId).lookups.p; }
        export function getMyAccess(p) { return globalThis.__answers(p.tenantId).access.p; }` }));
      b.onLoad({ filter: /^forgesoftware$/, namespace: "stub" }, () => ({ loader: "js", contents: `export const accessEnabled = true;` }));
    },
  };
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { useBusinessContact, useBusinessTagline } from "./src/lib/businessContact.ts";
        import { useAgencyName } from "./src/lib/agencyName.ts";
        import { useOrgMembers, useForgeLookups, useForgeAccessState } from "./src/pages/forge/useForge.ts";
        export { act };
        export const seen = { current: null };
        function Probe() {
          seen.current = {
            contact: useBusinessContact(),
            tagline: useBusinessTagline(),
            agency: useAgencyName(),
            members: useOrgMembers(),
            lookups: useForgeLookups(),
            access: useForgeAccessState(),
          };
          return null;
        }
        export async function mount() {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          let n = 0;
          const render = () => act(async () => { root.render(createElement(Probe, { n: n++ })); });
          await render();
          return { render, unmount: () => act(() => root.unmount()) };
        }`,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: {
      "process.env.NODE_ENV": '"development"',
      "import.meta.env": '{"VITE_PLATFORM_API_BASE_URL":"http://platform.test","VITE_FORGE_API_BASE_URL":"http://forge.test"}',
    },
    plugins: [stubs],
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "switch-hooks-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => { dom.window.close(); globalThis.MessageChannel = NodeMessageChannel; });

const flush = () => ui.act(async () => { await new Promise((r) => setImmediate(r)); });

test("switching from A to B: nothing of A's is shown while B's answers are out, and B's land when they come", async () => {
  world.tid = A;
  const m = await ui.mount();
  const a = answers(A);
  a.profile.release({ borrowed: { basics: { value: { primaryContactPhone: "555-0100", addressLine1: "1 A Street", city: "Aville" } } }, profile: { tagline: "A's tagline" } });
  a.agency.release({ name: "Agency of A" });
  a.members.release([{ user_id: "m-a", display_name: "Member of A" }]);
  a.lookups.release({ county: [{ code: "A-COUNTY" }] });
  a.access.release({ role: "a-role" });
  await flush(); await flush();
  let s = ui.seen.current;
  assert.equal(s.contact.phone, "555-0100");
  assert.equal(s.tagline, "A's tagline");
  assert.equal(s.agency, "Agency of A");
  assert.deepEqual(s.members.members.map((x) => x.display_name), ["Member of A"]);
  assert.ok(s.lookups.lookups.county);
  assert.equal(s.access.access.role, "a-role");

  // The in-app switch: same tab, no reload. B's reads are still out.
  world.tid = B;
  await m.render(); await flush();
  s = ui.seen.current;
  assert.equal(s.contact.phone, null, "A's phone is not shown for B");
  assert.equal(s.contact.address, null, "A's address is not shown for B");
  assert.equal(s.tagline, null, "A's tagline is not shown for B");
  assert.equal(s.agency, null, "A's agency is not shown for B");
  assert.deepEqual(s.members.members, [], "A's people are not offered for B");
  assert.equal(s.members.loaded, false);
  assert.deepEqual(s.lookups.lookups, {}, "A's lookups are not used for B");
  assert.equal(s.access.access, null, "A's access is not used for B");
  assert.equal(s.access.settled, false, "B's access is not in yet");

  const b = answers(B);
  b.profile.release({ borrowed: { basics: { value: { primaryContactPhone: "555-0200" } } }, profile: { tagline: "B's tagline" } });
  b.agency.release({ name: "Agency of B" });
  b.members.release([{ user_id: "m-b", display_name: "Member of B" }]);
  b.lookups.release({ county: [{ code: "B-COUNTY" }] });
  b.access.release({ role: "b-role" });
  await flush(); await flush();
  s = ui.seen.current;
  assert.equal(s.contact.phone, "555-0200");
  assert.equal(s.tagline, "B's tagline");
  assert.equal(s.agency, "Agency of B");
  assert.deepEqual(s.members.members.map((x) => x.display_name), ["Member of B"], "B's people are read after the switch");
  assert.equal(s.lookups.lookups.county[0].code, "B-COUNTY", "B's lookups are read after the switch");
  assert.equal(s.access.access.role, "b-role");
  await m.unmount();
});
