// test/phone-stop-editors.test.mjs - phone stops for the hands-on editors
// (9 Nov 2026, SCOPE_ARGUS_RUNS_THE_BUSINESS section 5, approved mockup "Phone,
// tablet and computer": "Do it by talking on a phone; edit by hand on a tablet or
// computer"; decision 2: the phone Design Builder layout is withdrawn on phones,
// tablets keep it).
//
// esbuild bundles the real editors' doors; React draws them into jsdom at a
// phone's width (390) and a tablet's (800). The servers are faked (every API hook
// is a recorder; nothing reaches a real server, and no mail is sent: the "Email
// me the link" call is recorded, never delivered).
//
//   A  pure: the words (title, the reason per editor, the two buttons), the path
//      that is emailed (this Portal only), the Design Studio nouns
//   B  at 390 each editor shows the stop with its title and its noun, Back closes
//      it, the editor never mounts and never says it owns the screen (so the Ask
//      ARGUS bubble stays): Website Studio, Email Studio, Newsletter Studio,
//      Document Studio, a canvas studio, Website Studio on a WordPress page,
//      Template Studio, the proposal (Document Studio), the Workflow Builder, FORGE's grid,
//      a FORGE report table
//   C  at 800 (a tablet) no editor shows the stop
//   D  the buttons: Email me the link posts the path and the title to LUMEN and
//      says Sent; a failure shows the link to copy; Or ask IDA to change it opens
//      the bubble on a new chat (lib/askArgusOpen.ts)
//
// Mutation-checked by hand (9 Nov 2026, the report lists each): the gate's phone
// test inverted turns B and C red; the email body's path dropped turns D1 red;
// openAskArgus's newChat dropped turns D3 red.
import { test, describe, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";

import {
  STOP_TITLE, EMAIL_ME_LABEL, ASK_ARGUS_LABEL, SENT_WORDS, NOT_SENT_WORDS, EMAIL_LINK_PATH, stopWhy, linkPathOf, fullLink, emailLinkBody,
} from "../src/lib/phoneStop.ts";

const ROOT = new URL("../", import.meta.url);
const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");
const read = (rel) => fs.readFileSync(new URL(rel, ROOT), "utf8").replace(/\r\n/g, "\n");

describe("A. the words and the link, pure", () => {
  test("A1 the mockup's words, the reason per editor", () => {
    assert.equal(STOP_TITLE, "Open this on a tablet or computer");
    assert.equal(stopWhy("page"), "Editing a page by hand needs a bigger screen.");
    assert.equal(EMAIL_ME_LABEL, "Email me the link");
    assert.equal(ASK_ARGUS_LABEL, "Or ask IDA to change it");
    for (const n of ["email", "newsletter", "document", "design", "workflow", "proposal", "table", "report"]) {
      const w = stopWhy(n);
      assert.match(w, /bigger screen\.$/, n);
      assert.doesNotMatch(w, /—|tenant|credit/i);
    }
    assert.match(stopWhy("newsletter"), /newsletter/);
    assert.match(stopWhy("workflow"), /workflow/);
  });
  test("A2 only this Portal's path is emailed, never another site", () => {
    assert.equal(linkPathOf({ pathname: "/app/services/arion_website", search: "?page=home" }), "/app/services/arion_website?page=home");
    assert.equal(linkPathOf({ pathname: "//evil.example/x", search: "" }), "/");
    assert.equal(linkPathOf({ pathname: "https://evil.example", search: "" }), "/");
    assert.equal(fullLink("https://portal.example.com/", "/app"), "https://portal.example.com/app");
    assert.deepEqual(emailLinkBody("/app", "Website Studio"), { path: "/app", title: "Website Studio" });
    assert.equal(emailLinkBody("/app", "x".repeat(300)).title.length, 120);
  });
});

// ── the screens ─────────────────────────────────────────────────────────────
const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app/services/arion_website?page=home" });
for (const k of ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLTextAreaElement", "HTMLSelectElement", "HTMLCanvasElement", "Node", "Event", "MouseEvent", "KeyboardEvent", "localStorage", "getComputedStyle", "CustomEvent", "Image"]) {
  if (globalThis[k] === undefined) globalThis[k] = k === "window" ? dom.window : dom.window[k];
}
// Node has its own CustomEvent; the page's window only takes its own.
const NodeCustomEvent = globalThis.CustomEvent;
globalThis.CustomEvent = dom.window.CustomEvent;
dom.window.scrollTo = () => {};
dom.window.HTMLElement.prototype.scrollIntoView = () => {};
dom.window.matchMedia = dom.window.matchMedia || ((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const NodeMessageChannel = globalThis.MessageChannel;
globalThis.MessageChannel = class {
  constructor() {
    const port1 = { onmessage: null, close() {} };
    this.port1 = port1;
    this.port2 = { postMessage: (data) => setImmediate(() => port1.onmessage?.({ data })), close() {} };
  }
};
const setWidth = (w) => { Object.defineProperty(dom.window, "innerWidth", { value: w, configurable: true }); Object.defineProperty(dom.window, "innerHeight", { value: 900, configurable: true }); };

// Every API hook a door could reach is a recorder that answers nothing; the editors never get far on a phone.
const REC = "const rec = (m) => (p, b) => { (globalThis.__CALLS ||= []).push({ m, p, b }); const f = globalThis.__POST; return m === 'post' && f ? f(p, b) : Promise.resolve({ data: [] }); };";
const API = `${REC} const api = { ready: true, get: rec('get'), post: rec('post'), put: rec('put'), patch: rec('patch'), del: rec('del'), delete: rec('del'), getFull: rec('get') };`;
const STUBS = {
  "hooks/useSparkApi": `${API} export function useSparkApi() { return api; }`,
  "hooks/useLumenApi": `${API} export function useLumenApi() { return api; }`,
  "hooks/useOliverApi": `${API} export function useOliverApi() { return api; } export function isTierGateError() { return false; }`,
  "hooks/useStellaApi": `${API} export function useStellaApi() { return api; }`,
  "hooks/useFlows": `${API} const flows = { ...api, list: async () => [], catalog: async () => [], params: async () => ({}) }; export function useFlowsApi() { return flows; }`,
  "hooks/useProductAccess": "export function useProductAccess() { return { payload: null, isLockedOnRail: () => null }; }",
  "lib/tenantContext": "export function useEffectiveTenantId() { return 'biz-1'; }",
  "app/AppState": "export function useAppState() { return { active: null, activeTenantId: 'biz-1', ownedProducts: new Set() }; }",
};

let ui;
before(async () => {
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act, Component } from "react";
        import { createRoot } from "react-dom/client";
        import { MemoryRouter } from "react-router-dom";
        import { DesignBuilder } from "./src/design/ui/DesignBuilder.tsx";
        import { WebsitePageStudio } from "./src/arion/sites/WebsitePageStudio.tsx";
        import { StudioBuilder } from "./src/builder/adapters/mybrand/StudioBuilder.tsx";
        import { ProposalStudio } from "./src/builder/proposal/ProposalStudio.tsx";
        import { FlowBuilderModal } from "./src/components/flows/FlowBuilderModal.tsx";
        import { ForgeEntityPage } from "./src/pages/forge/ForgeEntityPage.tsx";
        import { PhoneGate, PhoneStop } from "./src/components/mobile/PhoneStop.tsx";
        import { builderIsOpen } from "./src/builder/builderOpen.ts";
        import { onAskArgusOpen } from "./src/lib/askArgusOpen.ts";
        export { act, builderIsOpen, onAskArgusOpen };
        // An editor that cannot finish drawing in jsdom still proves the gate let it through.
        class Catch extends Component { constructor(p) { super(p); this.state = { err: null }; } static getDerivedStateFromError(err) { return { err }; } render() { return this.state.err ? createElement("output", { "data-editor-threw": String(this.state.err && this.state.err.message || this.state.err) }) : this.props.children; } }
        const site = { schema: "ia-design-site", version: 1, id: "s1", name: "Summit Lawn", theme: { id: "kit" }, header: [], footer: [], pages: [{ schema: "ia-design", version: 1, mode: "website", id: "p1", title: "Home page", sections: [] }] };
        const kit = { colors: {}, fonts: {} };
        const api = { get: async () => ({ data: [] }), post: async () => ({ data: {} }), patch: async () => ({ data: {} }) };
        export const DOORS = {
          website: (p) => createElement(DesignBuilder, { mode: "website", kit, storageKey: "t:web", starter: () => site, blank: () => site, initial: site, onClose: p.onClose }),
          email: (p) => createElement(DesignBuilder, { mode: "email", kit, storageKey: "t:email", starter: () => site, blank: () => site, studioName: "Email Studio", onClose: p.onClose }),
          newsletter: (p) => createElement(DesignBuilder, { mode: "email", kit, storageKey: "t:nl", starter: () => site, blank: () => site, studioName: "Newsletter Studio", onClose: p.onClose }),
          document: (p) => createElement(DesignBuilder, { mode: "document", kit, storageKey: "t:doc", starter: () => site, blank: () => site, onClose: p.onClose }),
          canvas: (p) => createElement(DesignBuilder, { mode: "designhub", kit, storageKey: "t:canvas", starter: () => site, blank: () => site, onClose: p.onClose }),
          wordpress: (p) => createElement(WebsitePageStudio, { pageId: 1, api: {}, onClose: p.onClose }),
          template: (p) => createElement(StudioBuilder, { open: true, onClose: p.onClose, designId: null }),
          proposal: (p) => createElement(ProposalStudio, { api, proposalId: "pr-1", onClose: p.onClose, onSaved: () => {} }),
          workflow: (p) => createElement(FlowBuilderModal, { open: true, flowId: null, onClose: p.onClose }),
          forge: () => createElement(ForgeEntityPage, { entity: "clients" }),
          gate: () => createElement(PhoneGate, { stop: { title: "Thing", noun: "page" } }, createElement("p", { "data-the-editor": "" }, "the editor")),
          stop: () => createElement(PhoneStop, { title: "Website Studio", subtitle: "Home page", noun: "page" }),
        };
        export function mount(name, props = {}) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(MemoryRouter, { initialEntries: ["/app/services/arion_website?page=home"] }, createElement(Catch, null, DOORS[name](props)))); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: process.env.DEBUG_BUILD ? "error" : "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": "{}" },
    loader: { ".css": "empty", ".woff": "empty", ".woff2": "empty", ".svg": "text", ".png": "empty" },
    plugins: [{
      name: "stub-api-hooks",
      setup(b) {
        b.onResolve({ filter: /^@fontsource\// }, () => ({ path: "font", namespace: "empty" }));
        b.onLoad({ filter: /.*/, namespace: "empty" }, () => ({ contents: "", loader: "js" }));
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "phone-stop-editors-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => { m?.unmount(); m = null; dom.window.close(); globalThis.MessageChannel = NodeMessageChannel; globalThis.CustomEvent = NodeCustomEvent; });

const tick = () => new Promise((r) => setTimeout(r, 0));
const ticks = async (n = 8) => { for (let i = 0; i < n; i += 1) await tick(); };
async function settle() { await ui.act(async () => { await ticks(); }); }
async function click(el) { assert.ok(el, "the button is on the screen"); await ui.act(async () => { el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); await ticks(); }); }
function text(el) {
  if (!el) return "";
  const walk = el.ownerDocument.createTreeWalker(el, 4);
  const parts = [];
  while (walk.nextNode()) parts.push(walk.currentNode.nodeValue);
  return parts.join(" ").replace(/\s+/g, " ").trim();
}
const stopOf = () => document.querySelector("[data-phone-stop]");

let m;
beforeEach(() => {
  m?.unmount();
  m = null;
  globalThis.__CALLS = [];
  globalThis.__POST = null;
  document.body.querySelectorAll("[data-phone-stop]").forEach((x) => x.remove());
});

const EDITORS = [
  ["website", "Website Studio", "page"],
  ["email", "Email Studio", "email"],
  ["newsletter", "Newsletter Studio", "newsletter"],
  ["document", "Document Studio", "document"],
  ["canvas", "Canvas Studio", "design"],
  ["wordpress", "Website Studio", "page"],
  ["template", "Template Studio", "design"],
  ["proposal", "Document Studio", "proposal"],
  ["workflow", "Workflow Builder", "workflow"],
  ["forge", "Clients", "table"],
];

describe("B. at 390 wide (a phone) each editor shows the stop instead", () => {
  for (const [name, title, noun] of EDITORS) {
    test(`B ${name}: "${title}", ${stopWhy(noun)}`, async () => {
      setWidth(390);
      let closed = 0;
      m = ui.mount(name, { onClose: () => { closed += 1; } });
      await settle();
      const s = stopOf();
      assert.ok(s, "the stop is on the screen");
      assert.equal(s.getAttribute("data-phone-stop"), noun);
      const words = text(s);
      assert.ok(words.startsWith(title) || words.includes(` ${title} `) || words.includes(title), `its title: ${words}`);
      assert.match(words, /Open this on a tablet or computer/);
      assert.equal(text(s.querySelector("[data-phone-stop-why]")), stopWhy(noun));
      assert.equal(text(s.querySelector("[data-phone-stop-email]")), "Email me the link");
      assert.equal(text(s.querySelector("[data-phone-stop-ask]")), "Or ask IDA to change it");
      assert.equal(document.querySelector('[data-testid="design-builder"], [data-builder-canvas], [data-editor-threw]'), null, "the editor never mounts on a phone");
      assert.equal(ui.builderIsOpen(), false, "it never says it owns the screen, so the Ask ARGUS bubble stays");
      if (name !== "forge") {
        await click(s.querySelector("[data-phone-stop-back]"));
        assert.equal(closed, 1, "Back closes it");
      }
    });
  }
  test("B the website stop says the page it is about (mockup: Website Studio / Home page)", async () => {
    setWidth(390);
    m = ui.mount("website", { onClose: () => {} });
    await settle();
    assert.match(text(stopOf()), /^Back Website Studio Home page Open this on a tablet or computer Editing a page by hand needs a bigger screen\. Email me the link Or ask IDA to change it$/);
  });
});

describe("C. at 800 wide (a tablet) nothing is stopped", () => {
  for (const [name] of EDITORS) {
    test(`C ${name}: no stop; the editor is let through`, async () => {
      setWidth(800);
      m = ui.mount(name, { onClose: () => {} });
      await settle();
      assert.equal(stopOf(), null);
      if (process.env.DEBUG_STOP) console.log(name, JSON.stringify(m.host.innerHTML.slice(0, 300)), document.body.children.length, ui.builderIsOpen());
      assert.ok(m.host.textContent.length > 0 || ui.builderIsOpen() || document.body.querySelector('[role="dialog"]') || m.host.querySelector("[data-editor-threw]"), "the editor drew something (or tried to)");
    });
  }
  test("C the gate itself: the child at 800 and at 1280, the stop at 767 and below", async () => {
    for (const [w, stop] of [[767, true], [390, true], [768, false], [1280, false]]) {
      setWidth(w);
      m = ui.mount("gate");
      await settle();
      assert.equal(!!stopOf(), stop, `${w}px`);
      assert.equal(!!m.host.querySelector("[data-the-editor]"), !stop, `${w}px`);
      m.unmount();
      m = null;
    }
  });
});

describe("D. the two buttons", () => {
  test("D1 Email me the link sends this screen's path and the title to LUMEN, then says Sent", async () => {
    setWidth(390);
    globalThis.__POST = async () => ({ data: { sent: true } });
    m = ui.mount("stop");
    await settle();
    await click(stopOf().querySelector("[data-phone-stop-email]"));
    const post = globalThis.__CALLS.find((c) => c.m === "post");
    assert.equal(post.p, EMAIL_LINK_PATH);
    assert.deepEqual(post.b, { path: "/app/services/arion_website?page=home", title: "Website Studio" });
    assert.equal(text(stopOf().querySelector("[data-phone-stop-sent]")), SENT_WORDS);
    assert.equal(stopOf().querySelector("[data-phone-stop-email]").disabled, true, "sent once");
  });
  test("D2 a failed send shows the link to copy, never a raw error", async () => {
    setWidth(390);
    globalThis.__POST = async () => { throw new Error("SPARK API 500: <html>boom</html>"); };
    m = ui.mount("stop");
    await settle();
    await click(stopOf().querySelector("[data-phone-stop-email]"));
    const failed = stopOf().querySelector("[data-phone-stop-failed]");
    assert.match(text(failed), new RegExp(`^${NOT_SENT_WORDS.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
    assert.equal(failed.querySelector("[data-phone-stop-link]").value, "http://localhost/app/services/arion_website?page=home");
    assert.doesNotMatch(text(stopOf()), /boom|500/);
  });
  test("D3 Or ask IDA to change it opens the Ask IDA chat on a new chat", async () => {
    setWidth(390);
    const seen = [];
    const off = ui.onAskArgusOpen((o) => seen.push(o));
    m = ui.mount("stop");
    await settle();
    await click(stopOf().querySelector("[data-phone-stop-ask]"));
    off();
    assert.deepEqual(seen, [{ newChat: true }]);
    const bot = read("src/components/argus/ArgusChatbot.tsx");
    assert.match(bot, /useEffect\(\(\) => onAskArgusOpen\(\(o\) => \{\s*setOpened\(true\);\s*if \(chatSize\.get\(\) === "closed"\) chatSize\.set\(opens\);\s*if \(o\.newChat\) setNewChatAsk\(\(n\) => n \+ 1\);/);
  });
});

describe("E. where the stops are wired", () => {
  test("E1 every door goes through the phone check before the editor", () => {
    assert.match(read("src/design/ui/DesignBuilder.tsx"), /export function DesignBuilder\(props: DesignBuilderProps\) \{[\s\S]*?<PhoneGate stop=\{[\s\S]*?<DesignBuilderEditor \{\.\.\.props\} \/>/);
    // 11 Nov 2026: BuilderShell is deleted; a WordPress page opens in Website Studio, which stops first.
    assert.match(read("src/arion/sites/WebsitePageStudio.tsx"), /if \(isPhone\) return <PhoneStop title="Website Studio" noun="page"/);
    assert.match(read("src/builder/proposal/ProposalStudio.tsx"), /if \(isPhone\) \{\s*return <PhoneStop title="Document Studio" subtitle=\{[^\n]*\} noun="proposal" onBack=\{props\.onClose\} \/>;\s*\}\s*return <ProposalDocument \{\.\.\.props\} \/>;/);
    assert.match(read("src/components/flows/FlowBuilderModal.tsx"), /if \(props\.open && isPhone\) return <PhoneStop title="Workflow Builder"/);
    assert.match(read("src/builder/adapters/mybrand/StudioBuilder.tsx"), /if \(p\.open && isPhone\) return <PhoneStop title="Template Studio"/);
    assert.match(read("src/pages/forge/ForgeReportsPage.tsx"), /\) : isPhone \? \(\s*<PhoneStop variant="inline" title=\{activeReport\?\.title \|\| 'Report'\} noun="report" \/>/);
  });
  test("E2 the proposal's reading and its customer link stay on phones (only the builder is stopped)", () => {
    const page = read("src/pages/oliver/OliverProposalsPage.tsx");
    assert.doesNotMatch(page, /PhoneStop|useIsPhone/, "the list and the detail are not stopped");
  });
});
