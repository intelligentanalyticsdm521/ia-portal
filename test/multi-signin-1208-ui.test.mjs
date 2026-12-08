// Several sign-ins (approved mockup MOCKUP_MULTI_SIGNIN_2026-12-08): the three screens drawn for real.
// esbuild bundles AccountMenu, SignInLinkScreen and SignInFirst; React draws them into jsdom; the test reads the
// mockup's words and presses the buttons (callbacks recorded, nothing leaves the page).
//   1  Account menu: Signed in as, Switch sign-in rows (email + business), Add another sign-in,
//      Sign out of this sign-in, Sign out of all; each row calls its own action
//   2  Link for another email: create / sign in / welcome back, Continue and Stay
//   3  Setup page: signed in as someone else shows the plain line and "Create sign-in for Y";
//      nobody signed in keeps the old words; "Already have one? Sign in instead" in both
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

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app/overview" });
const hadWindow = globalThis.window !== undefined;
for (const k of ["window", "document", "navigator", "HTMLElement", "Node", "Event", "MouseEvent", "KeyboardEvent"]) {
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
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { MemoryRouter } from "react-router-dom";
        import { AccountMenu } from "./src/components/AccountMenu.tsx";
        import { SignInLinkScreen } from "./src/app/SignInLinkScreen.tsx";
        import { SignInFirst } from "./src/arion/build/SignInFirst.tsx";
        export { act };
        function mountEl(el) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(el); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
        export const mountMenu = (props) => mountEl(createElement(MemoryRouter, null, createElement(AccountMenu, props)));
        export const mountLink = (props) => mountEl(createElement(SignInLinkScreen, props));
        export const mountFirst = (props) => mountEl(createElement(SignInFirst, props, createElement("div", null, "setup")));
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": "{}" },
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "multi-signin-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => { if (!hadWindow) dom.window.close(); globalThis.MessageChannel = NodeMessageChannel; });

const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle(n = 8) { await ui.act(async () => { for (let i = 0; i < n; i += 1) await tick(); }); }
function text(el) {
  if (!el) return "";
  const walk = el.ownerDocument.createTreeWalker(el, 4);
  const parts = [];
  while (walk.nextNode()) parts.push(walk.currentNode.nodeValue);
  return parts.join(" ").replace(/\s+/g, " ").replace(/ ([.,?])/g, "$1").trim();
}
function press(el) { ui.act(() => { el.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true })); }); }

function menu(overrides = {}) {
  const rec = { switched: [], added: 0, outThis: 0, outAll: 0 };
  const view = ui.mountMenu({
    userLabel: "Owner One",
    userEmail: "owner+one@example.com",
    onSignOut: () => { rec.outThis += 1; },
    signIns: {
      email: "owner+one@example.com",
      others: [
        { id: "b", email: "owner+two@example.com", business: "Your Business Two" },
        { id: "c", email: "owner+three@example.com" },
      ],
      onSwitch: (id) => rec.switched.push(id),
      onAdd: () => { rec.added += 1; },
      onSignOutAll: () => { rec.outAll += 1; },
      ...overrides,
    },
  });
  const open = () => press(view.host.querySelector('[data-tour="account-menu"]'));
  return { view, rec, open };
}

test("1 the account menu: who is signed in, the other sign-ins, add, and the two sign-outs", () => {
  const { view, rec, open } = menu();
  open();
  const m = view.host.querySelector('[role="menu"]');
  assert.ok(m, "the menu opens");
  assert.match(text(m.querySelector('[data-testid="signed-in-as"]')), /^Signed in as owner\+one@example\.com$/);
  const sw = m.querySelector('[data-tour="account-signins"]');
  assert.match(text(sw), /^Switch sign-in owner\+two@example\.com Your Business Two Switch owner\+three@example\.com Switch Add another sign-in Opens Microsoft sign-in, asks which account \+$/);
  assert.match(text(m.querySelector('[data-tour="account-signout"]')), /Sign out of this sign-in owner\+one@example\.com only\. Others stay\. Sign out of all Removes every sign-in from this browser/);
  assert.match(text(m), /Account Settings/, "the rest of the menu is still there");
  press(m.querySelector('[data-signin-switch="owner+two@example.com"]'));
  assert.deepEqual(rec.switched, ["b"]);
  assert.equal(view.host.querySelector('[role="menu"]'), null, "the menu closes");
  open(); press(view.host.querySelector('[data-signin-add="1"]'));
  open(); press(view.host.querySelector('[data-signout="this"]'));
  open(); press(view.host.querySelector('[data-signout="all"]'));
  assert.deepEqual([rec.added, rec.outThis, rec.outAll], [1, 1, 1]);
  view.unmount();
});

test("1b one sign-in: no Switch rows, Add another sign-in is there", () => {
  const { view, open } = menu({ others: [] });
  open();
  assert.equal(view.host.querySelectorAll("[data-signin-switch]").length, 0);
  assert.ok(view.host.querySelector('[data-signin-add="1"]'));
  view.unmount();
});

function link(kind, extra = {}) {
  const rec = { cont: 0, stay: 0 };
  const view = ui.mountLink({
    screen: { kind, email: "owner+two@example.com" },
    signedInEmail: "owner+one@example.com",
    onContinue: () => { rec.cont += 1; },
    onStay: () => { rec.stay += 1; },
    ...extra,
  });
  return { view, rec, $: (id) => view.host.querySelector(`[data-testid="${id}"]`) };
}

test("2 a link for a new email: You're signed in as X, Continue as Y, Stay as X", () => {
  const { view, rec, $ } = link("create");
  assert.match(text(view.host), /You're signed in as owner\+one@example\.com This link is for owner\+two@example\.com\. Continue as owner\+two@example\.com\?/);
  assert.equal(text($("link-continue")), "Continue as owner+two@example.com");
  assert.equal(text($("link-stay")), "Stay as owner+one@example.com");
  assert.match(text(view.host), /"Continue" opens Microsoft's create-account for owner\+two@example\.com\. owner\+one@example\.com stays in this browser\./);
  press($("link-continue")); press($("link-stay"));
  assert.deepEqual([rec.cont, rec.stay], [1, 1]);
  view.unmount();
});

test("2b the email already has a sign-in: Sign in as Y instead", () => {
  const { view, $ } = link("signin");
  assert.match(text(view.host), /owner\+two@example\.com already has a sign-in You're signed in as owner\+one@example\.com\. Sign in as owner\+two@example\.com instead\?/);
  assert.equal(text($("link-continue")), "Sign in as owner+two@example.com");
  assert.match(text(view.host), /No second account is created\. Microsoft's sign-in opens with the email filled in\./);
  view.unmount();
});

test("2c the same email as now: Welcome back, Continue only", () => {
  const { view, $ } = link("same", { businessName: "Your Business One" });
  assert.match(text(view.host), /Welcome back This link is for the sign-in you are already using\. Taking you to Your Business One\./);
  assert.equal($("link-stay"), null);
  view.unmount();
});

async function first(signedInAs) {
  const went = [];
  const view = ui.mountFirst({
    sessionId: "free_abc", check: async () => false, info: async () => ({ email: "owner+two@example.com", planName: "" }),
    everyMs: 60_000, go: (h) => went.push(h), signedInAs,
  });
  await settle();
  return { view, went, $: (id) => view.host.querySelector(`[data-testid="${id}"]`) };
}

test("3 setup page signed in as someone else: the plain line and Create sign-in for Y", async () => {
  const { view, went, $ } = await first("owner+one@example.com");
  assert.equal(text($("signin-someone-else")), "This browser is signed in as owner+one@example.com. That will stay as it is. This new sign-in is added next to it.");
  assert.equal(text($("signin-create")), "Create sign-in for owner+two@example.com");
  assert.equal(text($("signin-instead")), "Already have one? Sign in instead");
  press($("signin-create")); press($("signin-instead"));
  assert.match(went[0], /^\/app\?welcome=1&prefill_email=owner%2Btwo%40example\.com/);
  assert.match(went[1], /^\/app\?signin=1&prefill_email=owner%2Btwo%40example\.com/);
  view.unmount();
});

test("3b nobody signed in (or the same email): the old words, plus Sign in instead", async () => {
  for (const who of [undefined, "Owner+Two@example.com"]) {
    const { view, $ } = await first(who);
    assert.equal($("signin-someone-else"), null);
    assert.equal(text($("signin-create")), "Create my sign-in");
    assert.ok($("signin-instead"));
    view.unmount();
  }
});
