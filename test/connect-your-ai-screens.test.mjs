// test/connect-your-ai-screens.test.mjs - Settings > IDA > Connect your AI and its consent page
// (16 Nov 2026, knowledge-base/walks/MOCKUP_CONNECT_YOUR_AI_2026-11-10.html; PLAN_IDA_WORK row 2.6),
// RENDERED with esbuild + jsdom and clicked; the servers are faked.
//
//   1  the page (step 1): the address from the server with Copy, the three apps' steps, Connected apps
//      (App, Person, Can, Connected, Last used, Disconnect), the 15-minute line, the rules link; off says so
//   2  Disconnect sends DELETE for that row and reads the list again; a failure says so and keeps the row
//   3  the consent page (step 2): "<app> wants to connect to <platform>", Business, the lines, Allow /
//      Look only / Cancel send the right body and follow ONLY the app's https return address; a read-only
//      person gets Look only; admins-only and a switched-off business get Cancel only; an unknown app is refused
//   4  the switch: the menu row is connectAi (hidden unless LUMEN says on); the page's tab; the route
//   5  the card in the app's chat (step 4): "Asked by Claude for ..." on the permission card; a link
//      ?conversation= opens that chat, named as the server named it
//   6  Gate B: the How To, the Tour and Self Guided stops, the help index
//
// Mutation checks (run by hand, 16 Nov 2026): each guard below was broken and its test went red.
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";

const ROOT = new URL("../", import.meta.url);
const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");
const read = (rel) => fs.readFileSync(new URL(rel, ROOT), "utf8").replace(/\r\n/g, "\n");

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app/overview" });
for (const k of ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLSelectElement", "Node", "Event", "MouseEvent", "localStorage", "sessionStorage", "getComputedStyle"]) {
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

const BIZ_A = "aaaaaaaa-0000-4000-8000-000000000001";
const BIZ_B = "bbbbbbbb-0000-4000-8000-000000000002";
const G1 = "11111111-0000-4000-8000-000000000001";
const G2 = "22222222-0000-4000-8000-000000000002";

// The signed-in pieces of the consent page, stubbed; the page and its words are the real code.
const STUBS = {
  // A new account object every render, as a careless hook might give: the page must not loop on it.
  "auth/useAccessToken": "export function useActiveAccount() { return { homeAccountId: 'me' }; } export function useAccessToken() { return { getToken: async () => ({ accessToken: 'tok' }) }; }",
  "app/AppState": "export function useAppState() { return globalThis.__APP; }",
  "lib/sparkApi": "export function sparkGet(m, a, p, t) { return globalThis.__LUMEN(p, t); } export function sparkDelete() { return Promise.resolve(null); } export function sparkDownload() { return Promise.resolve(null); } export function sparkPatch() { return Promise.resolve(null); } export function sparkPost() { return Promise.resolve(null); } export function sparkPut() { return Promise.resolve(null); }",
  "lib/platformApi": `
    export class PlatformApiError extends Error { constructor(m, s, b) { super(m); this.status = s; this.body = b; } }
    export function getMcpClient(p) { return globalThis.__PLATFORM('client', p); }
    export function getMeAccess(p) { return globalThis.__PLATFORM('access', p); }
    export function postMcpConsent(p) { return globalThis.__PLATFORM('consent', p); }
    export function getConnectedAi(p) { return globalThis.__PLATFORM('list', p); }
    export function deleteConnectedAi(p) { return globalThis.__PLATFORM('delete', p); }
    export function getConnectAiPolicy(p) { return globalThis.__PLATFORM('policy', p); }
    export function putConnectAiPolicy(p) { return globalThis.__PLATFORM('setPolicy', p); }
    // review/1117: the page's cards reach more of platformApi (Needs you, agent knowledge, team); never called here.
    export function deleteProjectDocument() { return Promise.resolve(null); }
    export function getAgentSetupQuestions() { return Promise.resolve(null); }
    export function getArgusChats() { return Promise.resolve(null); }
    export function getArgusStorage() { return Promise.resolve(null); }
    export function getBusinessProfile() { return Promise.resolve(null); }
    export function getProjectDocuments() { return Promise.resolve(null); }
    export function getRoleChanges() { return Promise.resolve(null); }
    export function getRoleKnowledge() { return Promise.resolve(null); }
    export function getTeam() { return Promise.resolve(null); }
    export function getTeamEmployee() { return Promise.resolve(null); }
    export function getTeamJobChanges() { return Promise.resolve(null); }
    export function getTeamJobs() { return Promise.resolve(null); }
    export function getTeamJobsOn() { return Promise.resolve(null); }
    export function postAgentSetupConfirm() { return Promise.resolve(null); }
    export function postKnowledgeDecision() { return Promise.resolve(null); }
    export function postProjectDocument() { return Promise.resolve(null); }
    export function postRoleUndo() { return Promise.resolve(null); }
    export function putArgusChats() { return Promise.resolve(null); }
    export function putRolePlaybook() { return Promise.resolve(null); }
    export function putTeamJob() { return Promise.resolve(null); }`,
};

let ui;
before(async () => {
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { MemoryRouter } from "react-router-dom";
        import { ConnectYourAiView } from "./src/pages/ida/ConnectYourAiView.tsx";
        import { ConnectYourAiAuthorizePage, offeredAnswers, consentNav } from "./src/pages/connectYourAi/ConnectYourAiAuthorizePage.tsx";
        import { PermissionCard } from "./src/components/argus/do/ArgusDoParts.tsx";
        import { readPermissionRequest } from "./src/lib/argusDo.ts";
        import { ConnectYourAiIntegration } from "./src/pages/argus/ArgusConnectYourAiPage.tsx";
        import { PlatformApiError } from "./src/lib/platformApi.ts";
        export { act, offeredAnswers, readPermissionRequest, PlatformApiError, consentNav };
        export function mount(node, at = "/app/overview") {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(MemoryRouter, { initialEntries: [at] }, node)); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
        export const view = (p) => createElement(ConnectYourAiView, p);
        export const consent = () => createElement(ConnectYourAiAuthorizePage);
        export const card = (p) => createElement(PermissionCard, p);
        export const integration = (p) => createElement(ConnectYourAiIntegration, p);
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: process.env.DEBUG_BUILD ? "error" : "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": "{}" },
    plugins: [{
      name: "stub-signed-in",
      setup(b) {
        b.onResolve({ filter: /^@azure\/msal-react$/ }, () => ({ path: "msal", namespace: "stubmsal" }));
        b.onLoad({ filter: /.*/, namespace: "stubmsal" }, () => ({ contents: "export function useMsal() { return { instance: {} }; }", loader: "js" })); // a new object each render: nothing may loop on it
        b.onResolve({ filter: /^\./ }, (args) => {
          if (args.namespace === "stub") return undefined;
          const abs = path.resolve(args.resolveDir, args.path).replace(/\\/g, "/").replace(/\.(tsx?|js)$/, "");
          for (const k of Object.keys(STUBS)) {
            if (!abs.endsWith(`/src/${k}`)) continue;
            // 22 Nov 2026 (D-TESTS-RED-ON-MAIN-1122): the stub keeps the real module's other exports ("export *"; a local export of the same name wins),
            // as test/helpers/domBundle.mjs does. Replacing the whole module broke the bundle each time the page reached a hook that imports another
            // name from it (useAgentKnowledge, useSparkApi), and nothing here calls those names.
            const real = [".ts", ".tsx"].map((x) => abs + x).find((f) => fs.existsSync(f));
            return { path: real, namespace: "stub", pluginData: k };
          }
          return undefined;
        });
        b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: `export * from ${JSON.stringify(a.path)};
${STUBS[a.pluginData]}`, loader: "js", resolveDir: path.dirname(a.path) }));
      },
    }],
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "connect-ai-render-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => { dom.window.close(); globalThis.MessageChannel = NodeMessageChannel; });

const tick = () => new Promise((r) => setTimeout(r, 0));
const ticks = async (n = 12) => { for (let i = 0; i < n; i += 1) await ui.act(async () => { await tick(); }); };
const click = async (el) => { await ui.act(async () => { el.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true })); }); await ticks(); };
const text = (el) => el.textContent.replace(/\s+/g, " ").trim();
const cells = (row) => [...row.querySelectorAll("td")].map((td) => td.textContent.trim());

function fakeApi(rows, { failDelete = false, policy = null, failPolicy = false } = {}) {
  const calls = [];
  let list = rows.slice();
  let pol = policy;
  const api = {
    ready: true,
    list: async () => { calls.push(["list"]); return list.slice(); },
    disconnect: async (id) => { calls.push(["delete", id]); if (failDelete) throw new Error("nope"); list = list.filter((r) => r.id !== id); },
  };
  if (policy) {
    api.policy = async () => { calls.push(["policy"]); return { ...pol }; };
    api.setPolicy = async (who) => { calls.push(["setPolicy", who]); if (failPolicy) throw new Error("nope"); pol = { ...pol, whoMayConnect: who }; return { ...pol }; };
  }
  return { calls, api };
}
const ROWS = [
  { id: G1, app: "Claude", person: "owner@yourbusiness.com", can: "Look and do work", connectedAt: "2026-11-10T15:00:00Z", lastUsedAt: "2026-11-16T15:14:00Z", canDisconnect: true },
  { id: G2, app: "ChatGPT", person: "crew@yourbusiness.com", can: "Look only", connectedAt: "2026-11-12T15:00:00Z", lastUsedAt: null, canDisconnect: true },
];
const ON = { enabled: true, connectorUrl: "https://mcp.getida.ai", rollout: true, reason: null };
// Each app's CURRENT steps (re-read 8 Dec 2026 from claude.com/docs/connectors/custom/add-unlisted,
// developers.openai.com/apps-sdk/deploy/connect-chatgpt and docs.grok.com/grok/connectors).
const APPS = [
  ["Claude", "Customize > Connectors", "Add > Add custom connector", "Paste the address (and a name if asked), then Continue", "Keep the sign-in settings marked Detected, then Add", "If it shows Connect, press it and sign in", "Works on every Claude plan; the Free plan allows one custom connector. On a Team or Enterprise plan, an Owner adds it first under Organization settings > Connectors."],
  ["ChatGPT", "Plugins > the + button > Add custom MCP server", "Give it a name and a short description", "Under Connection, paste the address", "Set up the sign-in, press I understand and want to continue, then Create as a plugin", "Check the IDA tools it found", "Your ChatGPT account or workspace settings must allow custom MCP servers."],
  ["Grok", "grok.com/connectors", "New Connector > Custom", "Paste the address, and sign in if Grok asks", "On Grok Business or Enterprise, an admin adds it first."],
];
const appCards = (h) => [...h.querySelectorAll("[data-connect-ai-app]")].map((c) => [c.querySelector("h3").textContent, ...[...c.querySelectorAll("li")].map((l) => l.textContent), c.querySelector("[data-connect-ai-app-note]").textContent]);

describe("1. the page, as the mockup's step 1", () => {
  test("address with Copy, three apps' steps, Connected apps, the 15-minute line, the rules link", async () => {
    const { api } = fakeApi(ROWS);
    const copied = [];
    const m = ui.mount(ui.view({ sw: ON, api, platformName: "IDA", copy: async (t) => { copied.push(t); }, now: new Date("2026-11-16T18:00:00Z") }));
    await ticks();
    const h = m.host;
    assert.equal(h.querySelector("[data-connect-ai-url]").textContent, "https://mcp.getida.ai");
    assert.match(text(h.querySelector("[data-connect-ai-address]")), /Your connector address.*Paste it into your AI app\. You sign in with your IDA account and pick this business\. Your AI only ever sees this business\./);
    await click(h.querySelector("[data-connect-ai-copy]"));
    assert.deepEqual(copied, ["https://mcp.getida.ai"]);
    assert.equal(h.querySelector("[data-connect-ai-copy]").textContent, "Copied");
    assert.equal(text(h.querySelector("[data-connect-ai-usage]")), "Each time your AI app asks IDA for something, it uses this business's IDA usage: 1 unit to look something up, 1 unit for work IDA handles, and work IDA writes with AI also uses that AI's usage. If your AI app answers on its own without asking IDA, nothing is used. Usage rates may apply.");
    assert.equal(h.querySelector("[data-connect-ai-looks-only]"), null, "IDA does work here: no look-only line");
    assert.deepEqual(appCards(h), APPS);
    const heads = [...h.querySelectorAll("[data-connect-ai-connected] th")].map((t) => t.textContent);
    assert.deepEqual(heads.slice(0, 5), ["App", "Person", "Can", "Connected", "Last used"]);
    const r1 = h.querySelector(`[data-connect-ai-row="${G1}"]`);
    const c1 = cells(r1);
    assert.deepEqual(c1.slice(0, 4), ["Claude", "owner@yourbusiness.com", "Look and do work", "Nov 10"]);
    assert.match(c1[4], /^Today \d{1,2}:\d{2} (am|pm)$/);
    assert.equal(c1[5], "Disconnect");
    assert.deepEqual(cells(h.querySelector(`[data-connect-ai-row="${G2}"]`)), ["ChatGPT", "crew@yourbusiness.com", "Look only", "Nov 12", "Not yet", "Disconnect"]);
    assert.match(text(h.querySelector("[data-connect-ai-connected]")), /Disconnect stops the app within 15 minutes\./);
    const rules = h.querySelector("[data-connect-ai-rules]");
    assert.equal(rules.querySelector("h3").textContent, "What your AI may do");
    assert.equal(text(rules.querySelector("p")), "The same rules as IDA: Settings > IDA > What IDA may do. Sending invoices, reminders and campaigns waits for your OK unless you set Always with a limit. Refunds: never.");
    assert.equal(h.querySelector("[data-connect-ai-rules-link]").getAttribute("href"), "/app/services/argus_settings?view=ida&tab=do");
    m.unmount();
  });
  test("switched off: it says so and reads nothing; no address set: it says nothing can connect", async () => {
    const off = fakeApi(ROWS);
    const m = ui.mount(ui.view({ sw: { enabled: false, connectorUrl: null, rollout: false, reason: "off" }, api: off.api, platformName: "IDA" }));
    await ticks();
    assert.equal(text(m.host), "Connect your AI is not switched on for this business yet.");
    assert.equal(off.calls.length, 0, "nothing read while the switch is off");
    m.unmount();
    const none = fakeApi([]);
    const m2 = ui.mount(ui.view({ sw: { enabled: true, connectorUrl: null, rollout: true, reason: null }, api: none.api, platformName: "IDA" }));
    await ticks();
    assert.ok(m2.host.querySelector("[data-connect-ai-no-url]"));
    assert.equal(m2.host.querySelector("[data-connect-ai-copy]"), null);
    assert.equal(text(m2.host.querySelector("[data-connect-ai-none]")), "No AI app is connected to this business yet.");
    m2.unmount();
  });
});

describe("2. Disconnect", () => {
  test("sends DELETE for that row and reads the list again", async () => {
    const f = fakeApi(ROWS);
    const m = ui.mount(ui.view({ sw: ON, api: f.api, platformName: "IDA" }));
    await ticks();
    await click(m.host.querySelector(`[data-connect-ai-disconnect="${G1}"]`));
    assert.deepEqual(f.calls, [["list"], ["delete", G1], ["list"]]);
    assert.equal(m.host.querySelector(`[data-connect-ai-row="${G1}"]`), null);
    assert.ok(m.host.querySelector(`[data-connect-ai-row="${G2}"]`));
    m.unmount();
  });
  test("a refused Disconnect says so and keeps the row", async () => {
    const f = fakeApi(ROWS, { failDelete: true });
    const m = ui.mount(ui.view({ sw: ON, api: f.api, platformName: "IDA" }));
    await ticks();
    await click(m.host.querySelector(`[data-connect-ai-disconnect="${G1}"]`));
    assert.equal(text(m.host.querySelector("[data-connect-ai-notice]")), "That app could not be disconnected just now. Nothing changed.");
    assert.ok(m.host.querySelector(`[data-connect-ai-row="${G1}"]`));
    m.unmount();
  });
});

describe("3. the consent page, as the mockup's step 2", () => {
  const AUTH = `/connect-your-ai/authorize?response_type=code&client_id=mcp_abcdefghijklmnop&redirect_uri=${encodeURIComponent("https://claude.ai/api/mcp/auth_callback")}&code_challenge=${"c".repeat(43)}&code_challenge_method=S256&state=st&resource=${encodeURIComponent("https://api.example.com/mcp")}`;
  function world({ role = "admin", who = "members", on = true, client = { name: "Claude" }, redirectTo = "https://claude.ai/api/mcp/auth_callback?code=x&state=st" } = {}) {
    const calls = [];
    globalThis.__APP = { bootstrap: { tenants: [{ tenantId: BIZ_A, tenantName: "Summit", tenantFullName: "Summit Lawn & Snow" }, { tenantId: BIZ_B, tenantName: "Other", tenantFullName: "Other Co" }] }, activeTenantId: BIZ_A };
    globalThis.__LUMEN = async (p, t) => {
      calls.push(["switch", p, t]);
      const v = typeof on === "function" ? on(t) : on;
      return { data: v === "plan" ? { enabled: false, rollout: true, reason: "plan", connectorUrl: null } : { enabled: v, rollout: v, reason: v ? null : "off", connectorUrl: null } };
    };
    globalThis.__PLATFORM = async (what, p) => {
      calls.push([what, p.tenantId, p.body || p.clientId || null]);
      if (what === "client") { if (client instanceof Error) throw client; return { returnsTo: "claude.ai", ...client, whoMayConnect: who }; }
      if (what === "access") return { role: typeof role === "function" ? role(p.tenantId) : role };
      if (what === "consent") return { redirectTo };
      throw new Error(what);
    };
    const went = [];
    ui.consentNav.go = (u) => went.push(u);
    return { calls, went };
  }
  const buttons = (h) => [...h.querySelectorAll("[data-connect-ai-answer]")].map((b) => b.getAttribute("data-connect-ai-answer"));

  test("Claude wants to connect: the business, the lines, Allow sends what the app asked and follows its return address", async () => {
    const w = world();
    const m = ui.mount(ui.consent(), AUTH);
    await ticks();
    const h = m.host;
    assert.equal(h.querySelector("h1").textContent, "Claude wants to connect to Intelligent Analytics");
    assert.equal(h.querySelector("[data-connect-ai-business]").value, BIZ_A);
    const words = [...h.querySelectorAll("p, li")].map((e) => e.textContent);
    assert.deepEqual(words.slice(0, 6), [
      "Claude will be able to:",
      "Look at this business's customers, invoices, inquiries, books and numbers",
      "Ask to do work (send reminders, draft invoices and campaigns). Anything that sends or charges follows your rules in What IDA may do.",
      "It will never see any other business. You can disconnect it any time in Settings > IDA > Connect your AI.",
      "Usage rates may apply.",
      "You go back to claude.ai after you answer.",
    ]);
    assert.deepEqual(buttons(h), ["allow", "look", "cancel"]);
    await click(h.querySelector('[data-connect-ai-answer="allow"]'));
    const sent = w.calls.find((c) => c[0] === "consent");
    assert.equal(sent[1], BIZ_A, "the picked business is the one sent");
    assert.equal(sent[2].decision, "allow");
    assert.equal(sent[2].scope, "");
    assert.equal(sent[2].client_id, "mcp_abcdefghijklmnop");
    assert.equal(sent[2].code_challenge_method, "S256");
    assert.deepEqual(w.went, ["https://claude.ai/api/mcp/auth_callback?code=x&state=st"]);
    m.unmount();
  });
  test("Look only asks for business.read; Cancel says no; another business is the one sent", async () => {
    const w = world();
    const m = ui.mount(ui.consent(), AUTH);
    await ticks();
    await click(m.host.querySelector('[data-connect-ai-answer="look"]'));
    assert.equal(w.calls.find((c) => c[0] === "consent")[2].scope, "business.read");
    m.unmount();
    const w2 = world();
    const m2 = ui.mount(ui.consent(), AUTH);
    await ticks();
    const sel = m2.host.querySelector("[data-connect-ai-business]");
    await ui.act(async () => { sel.value = BIZ_B; sel.dispatchEvent(new dom.window.Event("change", { bubbles: true })); });
    await ticks();
    await click(m2.host.querySelector('[data-connect-ai-answer="cancel"]'));
    const c = w2.calls.find((x) => x[0] === "consent");
    assert.equal(c[1], BIZ_B);
    assert.equal(c[2].decision, "deny");
    m2.unmount();
  });
  test("only the app's https (or loopback) return address is followed, never javascript:", async () => {
    const w = world({ redirectTo: "javascript:alert(1)" });
    const m = ui.mount(ui.consent(), AUTH);
    await ticks();
    await click(m.host.querySelector('[data-connect-ai-answer="allow"]'));
    assert.deepEqual(w.went, []);
    assert.match(text(m.host), /That did not go through\. Nothing was connected\./);
    m.unmount();
  });
  test("a read-only person gets Look only; admins only: a member gets Cancel only; switched off: Cancel only", async () => {
    world({ role: "read_only" });
    let m = ui.mount(ui.consent(), AUTH);
    await ticks();
    assert.deepEqual(buttons(m.host), ["look", "cancel"]);
    assert.equal(text(m.host.querySelector("[data-connect-ai-note]")), "Your account in this business can only look, so the app can only look.");
    m.unmount();
    world({ role: "user", who: "admins" });
    m = ui.mount(ui.consent(), AUTH);
    await ticks();
    assert.deepEqual(buttons(m.host), ["cancel"]);
    assert.equal(text(m.host.querySelector("[data-connect-ai-note]")), "Only an admin of this business can connect an AI app.");
    m.unmount();
    world({ on: false });
    m = ui.mount(ui.consent(), AUTH);
    await ticks();
    assert.deepEqual(buttons(m.host), ["cancel"]);
    assert.equal(text(m.host.querySelector("[data-connect-ai-note]")), "Connect your AI is not switched on for this business yet.");
    m.unmount();
    assert.deepEqual(ui.offeredAnswers({ role: null, whoMayConnect: "members", on: true }), ["look", "cancel"], "an unread role only looks");
    // The business's setting not read yet: admins only (fail closed, as on the server).
    assert.deepEqual(ui.offeredAnswers({ role: "user", whoMayConnect: null, on: true }), ["cancel"]);
    assert.deepEqual(ui.offeredAnswers({ role: "admin", whoMayConnect: null, on: true }), ["allow", "look", "cancel"]);
    // No IDA usage plan: Cancel only, and the page says what the plan needs.
    world({ on: "plan" });
    m = ui.mount(ui.consent(), AUTH);
    await ticks();
    assert.deepEqual(buttons(m.host), ["cancel"]);
    assert.equal(text(m.host.querySelector("[data-connect-ai-note]")), "Connect your AI needs a plan. Every plan can connect. Pick a plan for this business under Settings > Plan & Pricing.");
    m.unmount();
  });
  test("an unknown app or return address is refused before anything is offered; no request says where to start", async () => {
    world({ client: new ui.PlatformApiError("bad", 400, { error: "invalid_client" }) });
    let m = ui.mount(ui.consent(), AUTH);
    await ticks();
    assert.equal(text(m.host.querySelector("[data-connect-ai-bad]")), "This connection request can't be answered: the app or its return address is not one we know. Start again from your AI app.");
    assert.equal(m.host.querySelector("[data-connect-ai-answer]"), null);
    m.unmount();
    const w = world();
    m = ui.mount(ui.consent(), "/connect-your-ai/authorize");
    await ticks();
    assert.match(text(m.host), /There is no connection request here\. Start from your AI app/);
    assert.equal(m.host.querySelector("[data-connect-ai-answer]"), null);
    assert.equal(w.calls.filter((c) => c[0] === "consent").length, 0);
    m.unmount();
  });
});

describe("4. the switch, the tab, the route", () => {
  test("the menu row is behind the switch (connectAi), filtered on LUMEN's answer; the page's tab draws the view", () => {
    const nav = read("src/components/SubNav.tsx");
    assert.match(nav, /\{ key: "argus_settings", id: "ida_connect", label: "Connect your AI", route: "\/app\/services\/argus_settings\?view=ida&tab=connect", connectAi: true \}/);
    assert.match(nav, /const connectAiOn = useConnectAiSwitch\(config === SETTINGS_NAV \? businessId : null\)\.rollout === true;/, "the row shows where it is rolled out; the page says what the plan needs");
    assert.match(nav, /\.filter\(\(it\) => !it\.connectAi \|\| connectAiOn\)/);
    const page = read("src/pages/ida/IdaSettingsPage.tsx");
    assert.match(page, /\{tab === "connect" && <ConnectYourAiPage businessId=\{businessId\} \/>\}/);
    const hook = read("src/hooks/useConnectYourAi.ts");
    assert.match(hook, /CONNECT_AI_SWITCH_PATH = "\/api\/v1\/argus\/connect-ai"/);
    assert.match(hook, /\.then\(readSwitch, \(\) => OFF\)/, "an unreadable switch is off");
    assert.match(hook, /const OFF: Known = Object\.freeze\(\{ enabled: false, connectorUrl: null, rollout: false, reason: "off", words: null, acts: false \}\)/);
  });
  test("the consent page is its own route inside the sign-in gate, and sign-in comes back to it", async () => {
    const lib = await import(pathToFileURL(fileURLToPath(new URL("src/lib/connectYourAi.ts", ROOT))).href);
    assert.equal(lib.pendingReturn("/connect-your-ai/authorize?client_id=x"), "/connect-your-ai/authorize?client_id=x");
    for (const bad of ["https://evil.example.com/connect-your-ai/authorize?x", "//evil.example.com", "/app/overview", "", null]) assert.equal(lib.pendingReturn(bad), null, String(bad));
    assert.match(read("src/App.tsx"), /if \(signedIn\) return;\s*try \{ sessionStorage\.setItem\(PENDING_KEY/, "kept only while signed out");
    const app = read("src/App.tsx");
    assert.match(app, /<Route path=\{AUTHORIZE_PATH\} element=\{<ConnectYourAiGate \/>\} \/>/);
    assert.match(app, /<AppGate>\s*<ConnectYourAiAuthorizePage \/>\s*<\/AppGate>/);
    assert.match(read("src/pages/AuthCallbackPage.tsx"), /<Navigate to=\{back \|\| "\/app\/overview"\} replace \/>/);
  });
});

describe("5. the card in the app's chat (step 4), and the link that opens it", () => {
  test("the permission card says who asked", async () => {
    const request = ui.readPermissionRequest({ id: "r1", kind: "send.invoice_reminder", tool: "send_invoice_reminders", title: "Send 3 payment reminders", bullets: ["#1042 to Ann Lee, $500, 12 days late"], previews: [], usageText: "", undoText: "This can't be undone once it is sent.", alwaysLabel: "Always allow: send payment reminders, up to 20 a day", limit: null, askedBy: "Asked by Claude for owner@yourbusiness.com." });
    assert.equal(request.askedBy, "Asked by Claude for owner@yourbusiness.com.");
    const m = ui.mount(ui.card({ request, onChoose: () => {} }));
    await ticks(2);
    assert.equal(text(m.host.querySelector("[data-do-usage]")), "Asked by Claude for owner@yourbusiness.com. This can't be undone once it is sent.");
    assert.deepEqual([...m.host.querySelectorAll("[data-do-choice]")].map((b) => b.textContent).filter((t) => t !== "Change something"), ["Allow once", "Always allow: send payment reminders, up to 20 a day", "No"]);
    m.unmount();
    assert.equal(ui.readPermissionRequest({ id: "r2", title: "x" }).askedBy, null, "IDA's own cards say nothing extra");
  });
  test("?conversation=<id> opens that chat, named as the server named it; a known chat is just opened", async () => {
    const chats = await import(pathToFileURL(fileURLToPath(new URL("src/lib/argusDoChats.ts", ROOT))).href);
    const CID = "cccccccc-0000-4000-8000-000000000003";
    assert.equal(chats.linkedConversationId(`?view=chats&conversation=${CID.toUpperCase()}`), CID);
    assert.equal(chats.linkedConversationId("?conversation=../../x"), null);
    let state = { chats: [], projects: [], deleted: [`chat_do_${CID}`] };
    let current = null;
    const session = { whenLoaded: async () => {}, get: () => ({ state }), update: (fn) => { state = fn(state); }, setCurrent: (id) => { current = id; } };
    const api = { conversation: async (id) => ({ conversationId: id, title: "Connected AI (Claude), Nov 16", turns: [{ from: "argus", parts: [], at: "2026-11-16T15:00:00Z" }], decisions: {}, cards: {} }) };
    assert.equal(await chats.openLinkedConversation({ conversationId: CID, api, session, now: () => "2026-11-16T16:00:00Z" }), true);
    assert.equal(state.chats.length, 1);
    assert.equal(state.chats[0].title, "Connected AI (Claude), Nov 16");
    assert.equal(state.chats[0].do_conversation_id, CID);
    assert.equal(current, state.chats[0].id);
    assert.deepEqual(state.deleted, [], "the link brought it back");
    current = null;
    let reads = 0;
    assert.equal(await chats.openLinkedConversation({ conversationId: CID, api: { conversation: async () => { reads += 1; throw new Error("x"); } }, session }), true);
    assert.equal(reads, 0, "a chat already in the list is opened without reading");
    assert.equal(current, state.chats[0].id);
    assert.equal(await chats.openLinkedConversation({ conversationId: "dddddddd-0000-4000-8000-000000000004", api: { conversation: async () => { throw new Error("404"); } }, session }), false, "one this person may not open changes nothing");
    assert.equal(state.chats.length, 1);
    assert.match(read("src/pages/argus/AskArgusPage.tsx"), /void openLinkedConversation\(\{ conversationId: cid, api: doApi, session \}\);/);
  });
});

describe("6. Gate B: How To, Tour, Self Guided, the help index", () => {
  test("the topic, its tour stop and its practice; no AI app's name in the help words", async () => {
    const topic = read("src/help/howto/connect-your-ai.ts");
    assert.match(topic, /tour: \["settings\.ida_connect"\]/);
    assert.match(topic, /selfGuided: \["settings\.ida_connect"\]/);
    assert.match(read("src/help/topics.ts"), /argusPermissions, connectYourAi,/);
    const pages = read("src/journeys/content/argusPages.ts");
    const at = pages.indexOf("  ida_connect: {");
    assert.ok(at > 0);
    const block = pages.slice(at, pages.indexOf("\n  },\n", at));
    for (const sel of ["connect-ai-address", "connect-ai-apps", "connect-ai-connected", "connect-ai-rules"]) assert.ok(block.includes(`[data-tour="${sel}"]`), sel);
    assert.match(block, /doIt: \[/);
    for (const w of [topic, block]) assert.doesNotMatch(w.replace(/^\s*\/\/.*$/gm, ""), /\b(Claude|ChatGPT|Grok|tenant)\b|[–—]/);
    const index = JSON.parse(read("src/help/helpIndex.json"));
    assert.ok(JSON.stringify(index).includes('"topic:connect-your-ai"'), "the help index was rebuilt");
  });
});

// 19 Nov 2026 (Connect your AI decisions onto review/1117, on top of IDA work by level): LUMEN answers reason "basic" with
// the by-level upgrade sentence for an IDA Basic business (Free, Standard); the page says it and reads nothing; the
// approved Integrations hub's Connect your AI tile opens the steps page (answer 5).
describe("7. by IDA level: IDA Basic is told the upgrade sentence; the hub tile opens the steps page", () => {
  const SENTENCE = "IDA Basic answers questions from your business's data. Writing and doing the work is IDA Advanced: add it for $29 a month, or move to a Pro plan, under Settings -> Plan & Pricing.";
  test("readSwitch: basic carries the server's words only when rolled out; an older answer has none", async () => {
    const { readSwitch, BASIC_WORDS } = await import("../src/lib/connectYourAi.ts");
    assert.deepEqual(readSwitch({ data: { enabled: false, rollout: true, reason: "basic", words: SENTENCE } }), { enabled: false, connectorUrl: null, rollout: true, reason: "basic", words: SENTENCE, acts: false });
    assert.equal(readSwitch({ data: { enabled: false, rollout: false, reason: "basic", words: SENTENCE } }).reason, "off", "not rolled out is off");
    assert.equal(readSwitch({ data: { enabled: false, rollout: true, reason: "plan", words: SENTENCE } }).words, null, "words only for basic");
    assert.equal(readSwitch({ data: { enabled: true, rollout: true, reason: null, connectorUrl: "https://mcp.getida.ai" } }).words, null);
    assert.match(BASIC_WORDS, /^IDA Basic answers questions/);
  });
  test("Settings > IDA > Connect your AI on IDA Basic: the sentence and Open Plan & Pricing, nothing read", async () => {
    const f = fakeApi(ROWS);
    const m = ui.mount(ui.view({ sw: { enabled: false, connectorUrl: null, rollout: true, reason: "basic", words: SENTENCE }, api: f.api, platformName: "IDA" }));
    await ticks();
    const box = m.host.querySelector("[data-connect-ai-plan]");
    assert.equal(box.getAttribute("data-connect-ai-plan-why"), "basic");
    assert.match(text(box), /Connect your AI needs a plan/);
    assert.ok(text(box).includes(SENTENCE));
    assert.equal(m.host.querySelector("[data-connect-ai-plan-link]").getAttribute("href"), "/app/settings/plan-pricing");
    assert.equal(m.host.querySelector("[data-connect-ai-url]"), null, "no address to paste");
    assert.equal(f.calls.length, 0, "the connected apps are not read");
    m.unmount();
  });
  test("ARGUS > Connections > Integrations > Connect your AI on IDA Basic: the sentence, then the three apps' steps", async () => {
    const m = ui.mount(ui.integration({ sw: { enabled: false, connectorUrl: null, rollout: true, reason: "basic", words: SENTENCE }, platformName: "IDA" }));
    await ticks();
    assert.ok(text(m.host.querySelector("[data-connect-ai-plan]")).includes(SENTENCE));
    assert.equal(m.host.querySelectorAll("[data-connect-ai-app]").length, 3);
    assert.ok(m.host.querySelector("[data-argus-connect-ai-manage]"), "rolled out: where to manage it");
    m.unmount();
  });
  test("the hub's Connect your AI tile opens the steps page; the page is a route below Integrations", async () => {
    const { appByKey } = await import("../src/lib/integrationsHub.ts");
    assert.equal(appByKey("connect_ai").to, "/app/services/argus/connect-your-ai");
    assert.match(read("src/App.tsx"), /path="services\/argus\/connect-your-ai"/);
  });
});

// 22 Nov 2026, Brandon's decisions (projects/PLAN_AI_SUBSCRIPTION_INTEGRATIONS_2026-11-22.md): every plan connects; LUMEN
// answers enabled (a plan) and acts (IDA does work there); IDA Basic connects to LOOK ONLY and the page says so under the
// address; every call to IDA uses the business's IDA usage; with no setting saved admins and members may connect.
describe("8. every plan connects; IDA Basic looks only; every call uses IDA usage (22 Nov 2026)", () => {
  const LOOKS = "On IDA Basic your AI app can look things up in this business. Doing work through IDA (sending, scheduling, writing) comes with IDA Advanced, under Settings > Plan & Pricing.";
  test("readSwitch: acts from the server; an older answer without acts means IDA works there; off never acts", async () => {
    const { readSwitch, LOOK_ONLY_PLAN_WORDS } = await import("../src/lib/connectYourAi.ts");
    assert.deepEqual(readSwitch({ data: { enabled: true, acts: false, rollout: true, reason: null, words: LOOKS, connectorUrl: "https://mcp.getida.ai" } }),
      { enabled: true, connectorUrl: "https://mcp.getida.ai", rollout: true, reason: null, words: LOOKS, acts: false });
    assert.equal(readSwitch({ data: { enabled: true, acts: false, rollout: true, connectorUrl: "https://mcp.getida.ai" } }).words, LOOK_ONLY_PLAN_WORDS, "no words from the server: ours");
    assert.equal(readSwitch({ data: { enabled: true, rollout: true, connectorUrl: "https://mcp.getida.ai" } }).acts, true, "an older answer");
    assert.equal(readSwitch({ data: { enabled: true, acts: true, rollout: true, connectorUrl: "https://mcp.getida.ai" } }).words, null);
    assert.equal(readSwitch({ data: { enabled: false, acts: true, rollout: true, reason: "plan" } }).acts, false, "off never acts");
    assert.equal(LOOK_ONLY_PLAN_WORDS, LOOKS);
  });
  test("Settings > IDA > Connect your AI on IDA Basic: the address and Copy, the look-only line, the connected apps", async () => {
    const f = fakeApi(ROWS);
    const m = ui.mount(ui.view({ sw: { enabled: true, acts: false, words: LOOKS, connectorUrl: "https://mcp.getida.ai", rollout: true, reason: null }, api: f.api, platformName: "IDA" }));
    await ticks();
    assert.equal(m.host.querySelector("[data-connect-ai-url]").textContent, "https://mcp.getida.ai", "every plan gets the address");
    assert.equal(text(m.host.querySelector("[data-connect-ai-looks-only]")), LOOKS);
    assert.equal(m.host.querySelector("[data-connect-ai-plan]"), null, "no plan box: it is connected");
    assert.equal(m.host.querySelectorAll("[data-connect-ai-app]").length, 3);
    assert.ok(f.calls.length >= 1, "the connected apps are read");
    m.unmount();
  });
  test("ARGUS > Connections > Integrations > Connect your AI on IDA Basic: the address and the look-only line", async () => {
    const m = ui.mount(ui.integration({ sw: { enabled: true, acts: false, words: LOOKS, connectorUrl: "https://mcp.getida.ai", rollout: true, reason: null }, platformName: "IDA" }));
    await ticks();
    assert.equal(text(m.host.querySelector("[data-connect-ai-looks-only]")), LOOKS);
    assert.match(text(m.host.querySelector("[data-connect-ai-usage]")), /^Each time your AI app asks IDA for something, it uses this business's IDA usage/);
    m.unmount();
  });
  test("Gate B: the How To, the Tour stop and the help index say every plan, every call uses usage, members by default", async () => {
    const howto = read("src/help/howto/connect-your-ai.ts");
    assert.match(howto, /title: "Use IDA inside your own AI app"/);
    assert.match(howto, /heading: "What each request to IDA uses"/);
    assert.match(howto, /Every plan can connect/);
    assert.match(howto, /If your AI app answers on its own without asking IDA, nothing is used/);
    assert.match(howto, /pick Admins and members \(the default\) or Only admins/);
    assert.doesNotMatch(howto, /Looking is free|Connect your AI is IDA Advanced|Only admins \(the default\)/, "the 16 and 19 Nov rules are gone");
    const tour = read("src/journeys/content/argusPages.ts");
    assert.match(tour, /Every plan can connect; on IDA Basic your app can look things up/);
    assert.doesNotMatch(tour, /Looking is free|Only admins by default/);
    assert.match(tour, /Admins and members by default/);
    const index = read("src/help/helpIndex.json");
    assert.match(index, /"Use IDA inside your own AI app"/);
    assert.match(index, /"does my ai app use my ida usage"/);
    assert.doesNotMatch(index, /connect your ai needs an ida usage plan/);
  });
});
