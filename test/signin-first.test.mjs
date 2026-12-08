// test/signin-first.test.mjs - after paying for ARION, the sign-in comes first
// (Brandon, 6 Nov 2026: "it should be payment send the verify your account then
// it should wait until the account is verified before proceeding"; approved
// mockup "Account first", screen 1 "Paid: create your sign-in").
//
// esbuild bundles the real SignInFirst; React draws it into jsdom with a fake
// check (is the sign-in made) and the checkout's email and plan. The test reads
// the words, presses Create my sign-in, and lets the check say yes.
//
//   A  not signed up: screen 1's words, the email used at checkout, the quiet
//      line; the website setup is not drawn
//   B  Create my sign-in opens the sign-up link the payment email carries
//   C  the page asks every few seconds and moves on to step A by itself
//   D  focus asks again at once
//   E  already signed up: straight to the setup, screen 1 never drawn
//   F  a failed check is never a yes
//   G  the helpers: the link, the way back (only ever the setup page), the paid line
//   H  the wiring: the after-payment page wraps the setup in SignInFirst;
//      AppGate goes back to the setup after the session check
//
// Mutations run by hand (6 Nov 2026), each turned this file red, then restored:
//   P1 SignInFirst draws the children before the check says yes        -> A1
//   P2 a failed check counts as made                                    -> F1
//   P3 no interval (only the first check)                               -> C1
//   P4 no focus listener                                                -> D1
//   P5 signInLinkFor without return_to                                  -> B1, G1
//   P6 setupReturnFrom accepts any path                                 -> G2
//   P7 OnboardingFlow draws WebsiteBuildWizard outside SignInFirst      -> H1
//   P8 AppGate without the way back                                     -> H2
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";

import { signInLinkFor, setupReturnFrom, setupReturnPath, paidLine } from "../src/arion/build/signInLink.ts";

const ROOT = new URL("../", import.meta.url);
const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/pricing/onboarding?session_id=cs_live_abc" });
const hadWindow = globalThis.window !== undefined;
for (const k of ["window", "document", "navigator", "HTMLElement", "Node", "Event", "MouseEvent"]) {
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
        import { SignInFirst } from "./src/arion/build/SignInFirst.tsx";
        export { act };
        export function mount(props) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(SignInFirst, props, createElement("div", { "data-testid": "the-setup" }, "Tell us about your business"))); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": "{}" },
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "signin-first-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => { if (!hadWindow) dom.window.close(); globalThis.MessageChannel = NodeMessageChannel; });

const tick = () => new Promise((r) => setTimeout(r, 0));
async function settle(n = 8) { await ui.act(async () => { for (let i = 0; i < n; i += 1) await tick(); }); }
async function waitMs(ms) { await ui.act(async () => { await new Promise((r) => setTimeout(r, ms)); for (let i = 0; i < 4; i += 1) await tick(); }); }
function text(el) {
  if (!el) return "";
  const walk = el.ownerDocument.createTreeWalker(el, 4);
  const parts = [];
  while (walk.nextNode()) parts.push(walk.currentNode.nodeValue);
  return parts.join(" ").replace(/\s+/g, " ").trim();
}
const $ = (host, id) => host.querySelector(`[data-testid="${id}"]`);

const WHO = { email: "owner+games@gmail.com", planName: "Business" };
async function open({ answers = [false], everyMs = 60_000, who = WHO } = {}) {
  const rec = { checks: 0, went: [], verified: 0 };
  const queue = [...answers];
  const check = async () => {
    rec.checks += 1;
    const a = queue.length > 1 ? queue.shift() : queue[0];
    if (a instanceof Error) throw a;
    return a;
  };
  const view = ui.mount({ sessionId: "cs_live_abc", check, info: async () => who, everyMs, go: (h) => rec.went.push(h), onVerified: () => { rec.verified += 1; } });
  await settle();
  return { ...view, rec };
}

describe("A: not signed up yet", () => {
  test("A1 screen 1's words, the email used at checkout and the quiet line; the setup is not drawn", async () => {
    const { host, rec, unmount } = await open();
    try {
      assert.ok($(host, "signin-first"), "screen 1 is on the screen");
      assert.equal($(host, "the-setup"), null, "the website setup waits for the sign-in");
      assert.equal(text($(host, "signin-paid")), "✓ Payment received: ARION Business");
      assert.equal(text(host.querySelector("h1")), "First, create your sign-in");
      assert.match(text(host), /This is how you get back to your website and your portal any time\. It takes a minute: we send a code to your email, then you pick a password\./);
      assert.match(text(host), /Your email owner\+games@gmail\.com/);
      assert.equal(text($(host, "signin-create")), "Create my sign-in");
      assert.equal($(host, "signin-note").textContent, "We also emailed this link to owner+games@gmail.com. This page moves on by itself once your sign-in is made.");
      assert.doesNotMatch(text(host), /—|tenant/i, "no em dash, never tenant");
      assert.equal(rec.verified, 0);
    } finally { unmount(); }
  });
});

describe("B: Create my sign-in", () => {
  test("B1 opens the sign-up with the email filled in, coming back to this setup", async () => {
    const { host, rec, unmount } = await open();
    try {
      await ui.act(async () => { $(host, "signin-create").dispatchEvent(new window.MouseEvent("click", { bubbles: true })); await tick(); });
      assert.deepEqual(rec.went, ["/app?welcome=1&prefill_email=owner%2Bgames%40gmail.com&return_to=%2Fpricing%2Fonboarding%3Fsession_id%3Dcs_live_abc"]);
    } finally { unmount(); }
  });
  test("B2 the button waits for the email (the payment is still landing)", async () => {
    let resolveWho;
    const view = ui.mount({ sessionId: "cs_live_abc", check: async () => false, info: () => new Promise((r) => { resolveWho = r; }), everyMs: 60_000, go: () => assert.fail("no link without the email") });
    try {
      await settle();
      assert.equal($(view.host, "signin-create").disabled, true);
      assert.equal($(view.host, "signin-note"), null);
      await ui.act(async () => { resolveWho(WHO); await tick(); await tick(); });
      assert.equal($(view.host, "signin-create").disabled, false);
    } finally { view.unmount(); }
  });
});

describe("C: it moves on by itself", () => {
  test("C1 asks every few seconds; when the sign-in is made, step A shows without a click", async () => {
    const { host, rec, unmount } = await open({ answers: [false, false, true], everyMs: 80 });
    try {
      assert.ok($(host, "signin-first"));
      for (let t = 0; t < 60 && !$(host, "the-setup"); t += 1) await waitMs(50);
      assert.ok(rec.checks >= 3, `asked ${rec.checks} times`);
      assert.equal($(host, "signin-first"), null, "screen 1 is gone");
      assert.equal(text($(host, "the-setup")), "Tell us about your business");
      assert.equal(rec.verified, 1, "told once");
      const n = rec.checks;
      await waitMs(200);
      assert.equal(rec.checks, n, "no more asking once the sign-in is made");
    } finally { unmount(); }
  });
});

describe("D: focus", () => {
  test("D1 coming back to the window asks again at once", async () => {
    const { host, rec, unmount } = await open({ answers: [false, true] });
    try {
      assert.equal(rec.checks, 1);
      assert.ok($(host, "signin-first"));
      await ui.act(async () => { window.dispatchEvent(new window.Event("focus")); for (let i = 0; i < 6; i += 1) await tick(); });
      assert.equal(rec.checks, 2);
      assert.ok($(host, "the-setup"), "moved on");
    } finally { unmount(); }
  });
});

describe("E: already signed up", () => {
  test("E1 straight to the setup; screen 1 is never drawn", async () => {
    const { host, rec, unmount } = await open({ answers: [true] });
    try {
      assert.ok($(host, "the-setup"));
      assert.equal($(host, "signin-first"), null);
      assert.equal(rec.verified, 1);
    } finally { unmount(); }
  });
});

describe("F: a failed check", () => {
  test("F1 an error or anything but true is never a yes", async () => {
    for (const answers of [[new Error("The website builder could not be reached. Try again.")], ["yes"], [1], [undefined]]) {
      const { host, unmount } = await open({ answers });
      try {
        assert.ok($(host, "signin-first"), String(answers[0]));
        assert.equal($(host, "the-setup"), null, String(answers[0]));
      } finally { unmount(); }
    }
  });
});

describe("G: the helpers", () => {
  test("G1 the sign-in link is the payment email's link (arion-api paymentWelcome), relative", () => {
    assert.equal(setupReturnPath("cs_live_abc"), "/pricing/onboarding?session_id=cs_live_abc");
    // The same string arion-api test/signin-at-payment.test.mjs asserts for its link.
    assert.equal(signInLinkFor("owner+games@gmail.com", "cs_live_abc"), "/app?welcome=1&prefill_email=owner%2Bgames%40gmail.com&return_to=%2Fpricing%2Fonboarding%3Fsession_id%3Dcs_live_abc");
  });
  test("G2 the way back is only ever the setup page on this site", () => {
    assert.equal(setupReturnFrom("?welcome=1&prefill_email=a%40b.co&return_to=%2Fpricing%2Fonboarding%3Fsession_id%3Dcs_live_abc"), "/pricing/onboarding?session_id=cs_live_abc");
    assert.equal(setupReturnFrom("?return_to=%2Fpricing%2Fonboarding%3Fsession_id%3Dfree_A1b-2"), "/pricing/onboarding?session_id=free_A1b-2");
    for (const bad of [
      "", "?welcome=1", "?return_to=", "?return_to=https%3A%2F%2Fevil.example%2Fpricing%2Fonboarding%3Fsession_id%3Dx",
      "?return_to=%2F%2Fevil.example%2Fpricing%2Fonboarding%3Fsession_id%3Dx", "?return_to=%2Fapp%2Foverview",
      "?return_to=%2Fpricing%2Fonboarding%3Fsession_id%3Dx%26next%3Dhttps%3A%2F%2Fevil.example", "?return_to=%2Fpricing%2Fonboarding",
      "?return_to=%2Fpricing%2Fonboarding%3Fsession_id%3D%3Cscript%3E", "?return_to=javascript%3Aalert(1)",
    ]) assert.equal(setupReturnFrom(bad), null, bad);
  });
  test("G3 the paid line names the plan the way people read it", () => {
    assert.equal(paidLine("Business"), "Payment received: ARION Business");
    assert.equal(paidLine("ARION Pro"), "Payment received: ARION Pro");
    assert.equal(paidLine(""), "Payment received");
    assert.equal(paidLine(null), "Payment received");
  });
});

describe("H: the wiring", () => {
  test("H1 the page after payment draws the website setup only inside SignInFirst, asking arion-api /onboarding/build/verified", () => {
    const src = fs.readFileSync(new URL("src/pages/signup/OnboardingFlow.tsx", ROOT), "utf8");
    const flow = src.slice(src.indexOf("function ArionWebsiteBuildFlow()"), src.indexOf("export function ArionOnboardingFlow()"));
    assert.match(flow, /<SignInFirst sessionId=\{sessionId\} check=\{check\} info=\{info\} onVerified=\{\(\) => setSignedUp\(true\)\}(?: signedInAs=\{signedInAs\})?>\s*<WebsiteBuildWizard api=\{api\}[^\n]*\/>\s*<\/SignInFirst>/);
    assert.equal(flow.match(/<WebsiteBuildWizard/g).length, 1, "no setup drawn outside the sign-in");
    assert.match(flow, /signInMade\(transport\)/);
    assert.match(flow, /fetchSessionInfo\(sessionId\)/);
    const api = fs.readFileSync(new URL("src/arion/build/buildApi.ts", ROOT), "utf8");
    assert.match(api, /export async function signInMade\(t: BuildTransport\)[\s\S]{0,200}t<\{ verified\?: unknown \}>\('\/verified'/);
    assert.match(api, /return r\?\.verified === true;/);
  });
  test("H2 AppGate goes back to the website setup after the session check (which claims the owner invitation), and only there", () => {
    const src = fs.readFileSync(new URL("src/app/AppGate.tsx", ROOT), "utf8");
    const read = src.indexOf("const backToSetup = setupReturnFrom(window.location.search);");
    const verify = src.indexOf("sessionVerify({", read);
    const select = src.indexOf("appState.setActive(selected);", verify);
    const back = src.indexOf("window.location.replace(backToSetup);", select);
    assert.ok(read > 0, "the way back is read");
    assert.ok(verify > read, "read before the first await, while the address is the one we came in on");
    assert.ok(select > verify && back > select, "only after the session check and the business are done");
    // 8 Dec 2026 (several sign-ins): the signin=1 link screen joined the welcome flow, so AppGate imports linkScreenFor too.
    assert.match(src, /import \{ setupReturnFrom, welcomeEmailForOther, accountEmail, linkScreenFor, withoutLinkParams \} from '\.\.\/arion\/build\/signInLink';/);
  });
});

describe("I: the How To", () => {
  test("I1 Help > Build or update your whole website with AI says the sign-in step in the screen's own words", async () => {
    const { TOPIC } = await import("../src/help/howto/ai-website-build.ts");
    const howto = JSON.stringify(TOPIC.sections);
    const screen = fs.readFileSync(new URL("src/arion/build/SignInFirst.tsx", ROOT), "utf8") + fs.readFileSync(new URL("src/arion/build/signInLink.ts", ROOT), "utf8");
    for (const w of ["Payment received", "First, create your sign-in", "Your email", "Create my sign-in"]) {
      assert.ok(howto.includes(w), `the How To says "${w}"`);
      assert.ok(screen.includes(w), `"${w}" is on the screen`);
    }
    assert.match(howto, /The website steps do not start until your sign-in is made/);
    assert.match(TOPIC.answer, /once it has created its sign-in/);
    assert.doesNotMatch(howto + TOPIC.answer, /—|tenant/i);
    const index = fs.readFileSync(new URL("src/help/helpIndex.json", ROOT), "utf8");
    assert.ok(index.includes("Steps: right after paying, create your sign-in") || index.includes("once it has created its sign-in"), "the help index was rebuilt");
  });
});
