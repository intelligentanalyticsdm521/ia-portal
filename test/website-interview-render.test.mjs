// test/website-interview-render.test.mjs - the website setup with ARGUS on the
// side, RENDERED and clicked (scope SCOPE_AI_WEBSITE_INTERVIEW_2026-11-06,
// approved 6 Nov 2026; mockup tabs 2 to 5).
//
// esbuild bundles the real WebsiteBuildWizard (with ArgusInterviewPanel);
// React draws it into jsdom with a recorded BuildApi whose interview answers
// are scripted (the model call is faked: this is the screens half). The test
// presses Next, the quick picks, Send, Skip, Looks right, ticks the Shop, fills
// a product and presses Build, then reads what the screen says and what was sent.
//
//   A  step A's Next opens ARGUS on the side: one question, quick picks, free
//      text, Send, "Question n of about 6", "Skip the rest and build with what
//      you have"; a shop question below Pro carries "Comes with ARION Pro" + See Pro
//   B  done is "Here's what I learned" (lines + services), Change something
//      asks what to change, Looks right closes the panel and goes on to Brand
//   C  it never blocks: a failed interview says so plainly and Continue
//      without questions goes on (and the build is sent no interview)
//   D  Pages: the Shop locked below Pro (prefill), ticked by the interview on
//      Pro, the products form; the read-back above Build my website; Build
//      sends the summary, the conversation and the products in cents
//   E  the draft keeps the conversation and the products
//   F  Update my whole site: from a built website, the website stays at its
//      address, the replace-and-keep sentence, Build the new version, mode update
//   G  on a phone the panel fills the screen
//
// Mutations run by hand (6 Nov 2026), each turned this file red, then restored:
//   R1 Next on step A goes straight to Brand (no openArgus)           -> A1
//   R2 the upsell line not drawn                                      -> A2
//   R3 Looks right leaves the panel open                              -> B1
//   R4 a failed call shows nothing (no Continue without questions)    -> C1
//   R5 start() leaves out inputs.shop                                 -> D2
//   R6 the read-back card removed from the last step                  -> D2
//   R7 the draft leaves out interview and products                    -> E1
//   R8 update mode shows Ready for the built website                  -> F1
//   R9 the replace note removed                                       -> F1
//   R10 the panel without inset-0 (not full screen on a phone)         -> G1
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

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/pricing/onboarding" });
for (const k of ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLTextAreaElement", "HTMLSelectElement", "Node", "Event", "MouseEvent", "KeyboardEvent", "localStorage"]) {
  if (globalThis[k] === undefined) globalThis[k] = k === "window" ? dom.window : dom.window[k];
}
dom.window.scrollTo = () => {};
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
        import { WebsiteBuildWizard } from "./src/arion/build/WebsiteBuildWizard.tsx";
        export { act };
        export function mount(props) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(WebsiteBuildWizard, props)); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": "{}" },
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "website-interview-render-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => { dom.window.close(); globalThis.MessageChannel = NodeMessageChannel; });

// ── an owner's hands ────────────────────────────────────────────────────────
const tick = () => new Promise((r) => setTimeout(r, 0));
const ticks = async (n = 8) => { for (let i = 0; i < n; i += 1) await tick(); };
async function settle() { await ui.act(async () => { await ticks(); }); }
async function click(el) { assert.ok(el, "the button is on the screen"); await ui.act(async () => { el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); await ticks(); }); }
async function type(el, value) {
  const proto = el.tagName === "TEXTAREA" ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
  await ui.act(async () => { Object.getOwnPropertyDescriptor(proto, "value").set.call(el, value); el.dispatchEvent(new window.Event("input", { bubbles: true })); await ticks(2); });
}
function text(el) {
  if (!el) return "";
  const walk = el.ownerDocument.createTreeWalker(el, 4);
  const parts = [];
  while (walk.nextNode()) parts.push(walk.currentNode.nodeValue);
  return parts.join(" ").replace(/\s+/g, " ").trim();
}
const $ = (host, id) => host.querySelector(`[data-testid="${id}"]`);
const button = (el, words) => [...el.querySelectorAll("button")].find((b) => text(b) === words);
const wait = () => new Promise((r) => setTimeout(r, 450));

// ── the website builder's answers, recorded ─────────────────────────────────
const CHOICES = [
  { id: "home", title: "Home", ticked: true, required: true },
  { id: "services", title: "Services", ticked: true, perService: true },
  { id: "about", title: "About", ticked: true },
  { id: "contact", title: "Contact", ticked: true, required: true },
  { id: "reviews", title: "Reviews", ticked: false },
  { id: "shop", title: "Shop", ticked: false },
];
const LOOK = (id) => ({ id, name: id, blurb: "", theme: { skin: "x", scheme: "light", preset: "simple" }, colors: { primary: "#14532D", secondary: null, accent: null }, accents: [] });
let siteN = 0;
function prefill({ tier = "pro", shopLocked = false, latestBuild = null, domain = "" } = {}) {
  siteN += 1;
  return {
    site: { siteId: `00000000-0000-4000-8000-${String(siteN).padStart(12, "0")}`, tier, siteType: "static", domain },
    business: { name: "IA Game Lab", kind: "retail", industry: "Board games", description: "", tagline: "", targetAudience: "Board game lovers", brandVoice: "", services: ["Board Game Retail", "Custom Board Game Software"], serviceArea: null, differentiators: "", licenses: "", reviewsUrl: "", social: [], team: [], phone: "(712) 249-7509", email: "owner@example.com", websiteUrl: "", address: { line1: "100 Main St", city: "Urbandale", state: "IA", postal: "50322" }, hours: null, contactFirstName: "Brandon", contactLastName: "Owner" },
    brand: { colors: { primary: "#14532D", secondary: null, accent: null }, fonts: { heading: "Inter", body: "Inter" }, logoUrl: null, hasBrand: true, suggested: { colors: { primary: "#14532D", secondary: null, accent: null }, fonts: { heading: "Inter", body: "Inter" }, because: "retail" } },
    readProblems: [], looks: ["classic", "bold", "modern", "minimal"].map(LOOK), suggestedLook: "classic",
    pages: CHOICES.map((c) => (c.id === "shop" ? { ...c, locked: shopLocked, upgrade: shopLocked ? { plan: "pro", text: "An online shop comes with ARION Pro: products, prices, photos and checkout." } : null } : c)),
    address: { label: "iagamelab", freeDomain: "", domainRule: "Included with your plan." },
    latestBuild, path: "self_serve",
  };
}
const SUMMARY = { lines: ["Tracks scores and house rules for games like Gloomhaven"], services: [{ name: "Custom Board Game Software", details: "a download, and custom versions for groups" }], shop: { wanted: true, allowed: true }, notes: "" };
const QUESTION = (text, o = {}) => ({ turn: { kind: "question", text, choices: [], topic: "other", ...o }, asked: 0, max: 6 });
const DONE = (summary = SUMMARY, reason = "enough") => ({ turn: { kind: "done", reason, summary }, asked: 3, max: 6 });
const BUILD = { buildId: "b-1", siteId: "s", status: "queued", path: "self_serve", siteType: "static", look: "classic", steps: [{ id: "write", label: "Writing your pages", state: "working" }], result: null, error: null, previewUrl: null, previewPublishedAt: null, sentToClientAt: null, tourSeenAt: null };

function fakeApi(pre, interviewAnswers) {
  const rec = { interview: [], start: [] };
  const answers = [...interviewAnswers];
  const api = {
    prefill: async () => pre,
    looks: async () => ({ looks: pre.looks }),
    freeAddress: async () => ({ label: "", available: false, problem: null }),
    checkDomains: async () => ({ results: [] }),
    buyDomain: async () => { throw new Error("not in this test"); },
    interview: async (body) => {
      rec.interview.push(JSON.parse(JSON.stringify(body)));
      const a = answers.shift();
      if (a instanceof Error) throw a;
      return a;
    },
    start: async (inputs) => { rec.start.push(JSON.parse(JSON.stringify(inputs))); return { build: BUILD }; },
    status: async () => ({ build: BUILD }),
    design: async () => ({ design: null, hash: "" }),
    publishPreview: async () => { throw new Error("not in this test"); },
    tourSeen: async () => ({ build: BUILD }),
    sentToClient: async () => ({ build: BUILD }),
    // 9 Dec 2026: the Brand step asks for the Brand kit offer (api.brandKit) when it opens. This test is about the
    // interview, so the offer is unavailable here, which is the same path the screen takes when the offer cannot load.
    brandKit: async () => { throw new Error("not in this test"); },
    brandKitCheckout: async () => { throw new Error("not in this test"); },
  };
  return { api, rec };
}
async function open(pre, answers, props = {}) {
  const f = fakeApi(pre, answers);
  const view = ui.mount({ api: f.api, path: "self_serve", onOpenPortal: () => {}, seeProHref: "/pricing", ...props });
  await settle();
  return { ...view, ...f };
}
const panel = (host) => $(host, "build-argus");
const stepOf = (host) => host.querySelector('[data-testid^="build-step-"]')?.getAttribute("data-testid");

describe("A: step A's Next opens IDA on the side", () => {
  test("A1 one question with quick picks, free text, Send, the meter and Skip; the call carries the business", async () => {
    const { host, rec, unmount } = await open(prefill(), [
      QUESTION("You sell board games and make custom board game software. What is the software, in a sentence or two?", { topic: "service", service: "Custom Board Game Software", choices: ["Help me answer", "Skip"] }),
      QUESTION("How do people get it?", { choices: ["Download it", "Built for them, custom", "Both"] }),
      QUESTION("For board game retail: do you want to sell games on your website?", { topic: "shop", choices: ["Yes, an online shop", "No, people visit or call"] }),
    ]);
    assert.equal(stepOf(host), "build-step-business");
    assert.equal(panel(host), null, "ARGUS is not open before Next");
    await click($(host, "build-next"));
    const p = panel(host);
    assert.ok(p, "Next opens ARGUS");
    assert.equal(stepOf(host), "build-step-business", "the steps wait for ARGUS");
    assert.equal(rec.interview.length, 1);
    assert.equal(rec.interview[0].business.name, "IA Game Lab");
    assert.deepEqual(rec.interview[0].business.services, ["Board Game Retail", "Custom Board Game Software"]);
    assert.deepEqual(rec.interview[0].messages, []);
    assert.ok(rec.interview[0].pages.includes("home"));
    assert.match(text(p), /^Ask IDA/);
    assert.match(text($(host, "build-argus-meter")), /^Question 1 of about 6 Skip the rest and build with what you have$/);
    assert.match(text(p), /What is the software, in a sentence or two\?/);
    assert.deepEqual([...p.querySelectorAll("[data-argus-chip]")].map(text), ["Help me answer", "Skip"]);
    assert.ok($(host, "build-argus-input"));
    assert.equal(text($(host, "build-argus-send")), "Send");
    assert.equal(p.getAttribute("style").includes("border-color"), true, "the ARGUS color border");

    // free text and Send
    await type($(host, "build-argus-input"), "An app that tracks scores and house rules.");
    await click($(host, "build-argus-send"));
    assert.deepEqual(rec.interview[1].messages, [
      { from: "argus", text: "You sell board games and make custom board game software. What is the software, in a sentence or two?" },
      { from: "owner", text: "An app that tracks scores and house rules." },
    ]);
    // a quick pick is an answer
    await click(button(panel(host), "Both"));
    assert.deepEqual(rec.interview[2].messages.at(-1), { from: "owner", text: "Both" });
    assert.equal([...panel(host).querySelectorAll("[data-argus-owner]")].map(text).join("|"), "An app that tracks scores and house rules.|Both");
    unmount();
  });

  test("A2 a shop question below Pro carries the lock line Comes with ARION Pro and See Pro", async () => {
    const { host, unmount } = await open(prefill({ tier: "standard", shopLocked: true }), [
      QUESTION("For board game retail: do you want to sell games on your website?", { topic: "shop", choices: ["Yes, an online shop"], upsell: { feature: "shop", plan: "pro", text: "An online shop comes with ARION Pro: products, prices, photos and checkout." } }),
    ]);
    await click($(host, "build-next"));
    const up = $(host, "build-argus-upsell");
    assert.ok(up, "the lock line is drawn");
    assert.match(text(up), /^Comes with ARION Pro An online shop comes with ARION Pro: products, prices, photos and checkout\. See Pro$/);
    assert.equal($(host, "build-argus-see-pro").getAttribute("href"), "/pricing");
    unmount();
  });
});

describe("B: Here's what I learned", () => {
  test("B1 Skip asks for done now; the summary shows; Change something asks; Looks right goes on to Brand", async () => {
    const { host, rec, unmount } = await open(prefill(), [
      QUESTION("What makes you different?"),
      DONE(SUMMARY, "owner_skipped"),
      DONE({ ...SUMMARY, lines: ["Built by a board game nerd"] }),
    ]);
    await click($(host, "build-next"));
    await click($(host, "build-argus-skip"));
    assert.equal(rec.interview[1].skip, true, "Skip the rest is sent as skip");
    const learned = $(host, "build-argus-learned");
    assert.ok(learned);
    assert.match(text(learned), /^Here's what I learned You skipped the rest, so I build with what you told me\. Tracks scores and house rules for games like Gloomhaven Your services Custom Board Game Software : a download, and custom versions for groups Change something Looks right$/);
    assert.equal($(host, "build-argus-meter"), null, "no meter once done");

    await click($(host, "build-argus-change"));
    assert.match(text(panel(host)), /What should I change\?/);
    await type($(host, "build-argus-input"), "Say it was built by a board game nerd.");
    await click($(host, "build-argus-send"));
    assert.deepEqual(rec.interview[2].messages.slice(-2), [{ from: "argus", text: "What should I change?" }, { from: "owner", text: "Say it was built by a board game nerd." }]);
    assert.match(text($(host, "build-argus-learned")), /Built by a board game nerd/);

    await click($(host, "build-argus-looks-right"));
    assert.equal(panel(host), null, "Looks right closes ARGUS");
    assert.equal(stepOf(host), "build-step-brand", "and the steps go on to Brand");
    unmount();
  });

  test("B2 back on step A, Next shows what ARGUS learned again without asking again", async () => {
    const { host, rec, unmount } = await open(prefill(), [DONE()]);
    await click($(host, "build-next"));
    await click($(host, "build-argus-looks-right"));
    await click(button(host, "Back"));
    await click($(host, "build-next"));
    assert.ok($(host, "build-argus-learned"));
    assert.equal(rec.interview.length, 1, "no second call");
    unmount();
  });
});

describe("C: it never blocks", () => {
  test("C1 a failed interview says so plainly; Continue without questions goes on, and the build gets no interview", async () => {
    const { host, rec, unmount } = await open(prefill({ tier: "lite", shopLocked: true }), [new Error("The website builder could not be reached. Try again.")]);
    await click($(host, "build-next"));
    const f = $(host, "build-argus-failed");
    assert.ok(f, "a plain message");
    assert.match(text(f), /^IDA could not ask its questions right now\. Your website can still be built from what you typed\. Try again Continue without questions$/);
    await click($(host, "build-argus-continue"));
    assert.equal(panel(host), null);
    assert.equal(stepOf(host), "build-step-brand");
    await click($(host, "build-next")); // brand -> look
    await click($(host, "build-next")); // look -> pages
    await click($(host, "build-next")); // pages -> address
    assert.equal(stepOf(host), "build-step-address");
    // 8 Dec 2026 hotfix (D-FREESITE-ADDRESS-STEP-BUY-ONLY): a free ('lite') website shows its free address and goes on.
    assert.ok($(host, "build-free-address"), "the free address is shown");
    await click($(host, "build-start"));
    assert.equal(rec.start.length, 1, "the build starts");
    assert.equal(rec.start[0].interview, undefined, "no interview without a summary");
    assert.equal(rec.start[0].shop, undefined);
    unmount();
  });

  test("C2 closing IDA keeps step A; Next opens it on the same conversation", async () => {
    const { host, rec, unmount } = await open(prefill(), [QUESTION("Who are your customers?")]);
    await click($(host, "build-next"));
    await click(host.querySelector('[aria-label="Close IDA"]'));
    assert.equal(panel(host), null);
    assert.equal(stepOf(host), "build-step-business");
    await click($(host, "build-next"));
    assert.match(text(panel(host)), /Who are your customers\?/);
    assert.equal(rec.interview.length, 1, "the question on screen is not asked again");
    unmount();
  });
});

describe("D: Pages, the Shop and the read-back", () => {
  test("D1 below Pro the Shop is locked: Comes with ARION Pro and See Pro, and it cannot be ticked", async () => {
    const { host, unmount } = await open(prefill({ tier: "standard", shopLocked: true }), [DONE({ ...SUMMARY, shop: { wanted: true, allowed: false } })]);
    await click($(host, "build-next"));
    await click($(host, "build-argus-looks-right"));
    await click($(host, "build-next"));
    await click($(host, "build-next"));
    assert.equal(stepOf(host), "build-step-pages");
    const box = $(host, "build-page-shop");
    assert.equal(box.disabled, true);
    assert.equal(box.checked, false, "wanted but not on the plan is not ticked");
    assert.match(text($(host, "build-shop-locked")), /^Comes with ARION Pro An online shop comes with ARION Pro: products, prices, photos and checkout\. See Pro$/);
    assert.equal($(host, "build-shop-see-pro").getAttribute("href"), "/pricing");
    assert.equal($(host, "build-shop-products"), null);
    unmount();
  });

  test("D2 on Pro the interview ticks the Shop; the products form; the read-back; Build sends the summary, the conversation and the products", async () => {
    const pre = prefill({ tier: "pro" });
    const { host, rec, unmount } = await open(pre, [QUESTION("Do you want to sell games on your website?", { topic: "shop", choices: ["Yes, an online shop"] }), DONE()]);
    await click($(host, "build-next"));
    await click(button(panel(host), "Yes, an online shop"));
    await click($(host, "build-argus-looks-right"));
    await click($(host, "build-next"));
    await click($(host, "build-next"));
    assert.equal($(host, "build-page-shop").checked, true, "wanted and on the plan ticks Shop");
    assert.equal(host.querySelectorAll("[data-product-row]").length, 1, "the form starts with one empty product");
    assert.match(text($(host, "build-shop-products")), /^Your shop products Add what you sell\./);
    assert.match(text($(host, "build-shop-products")), /paste the address of each photo/, "no upload at signup: a photo address, said so");
    await type($(host, "build-product-name-0"), "Gloomhaven");
    await type($(host, "build-product-price-0"), "abc");
    await click($(host, "build-next"));
    assert.equal(stepOf(host), "build-step-pages", "a bad price stops Next");
    assert.match(text(host.querySelector('[role="alert"]')), /Gloomhaven: type a price like 9\.99\./);
    await type($(host, "build-product-price-0"), "$140");
    await type($(host, "build-product-description-0"), "Co-op campaign, 1 to 4 players");
    await type($(host, "build-product-photo-0"), "https://cdn.example.com/gloomhaven.png");
    await click($(host, "build-next"));
    assert.equal(stepOf(host), "build-step-address");

    const rb = $(host, "build-readback");
    assert.ok(rb, "the read-back is on the last step");
    assert.match(text(rb), /^Here's the website I'll build/);
    assert.deepEqual([...$(host, "build-readback-pages").querySelectorAll("li")].map(text), [
      "Home", "Services", "Board Game Retail", "Custom Board Game Software: a download, and custom versions for groups", "About",
      "Contact (with a form connected to your Intelligent Analytics CRM)", "Shop (1 product)",
    ]);
    assert.deepEqual([...$(host, "build-readback-about").querySelectorAll("li")].map(text), ["Tracks scores and house rules for games like Gloomhaven", "No reviews until you have real ones"]);
    // the read-back sits above Build my website
    const start = $(host, "build-start");
    assert.equal(text(start), "Build my website");
    assert.ok(rb.compareDocumentPosition(start) & window.Node.DOCUMENT_POSITION_FOLLOWING);
    assert.equal($(host, "build-replace-note"), null, "a first build replaces nothing");

    // Bring a domain I own, then Build.
    const radios = [...host.querySelectorAll('input[type="radio"]')];
    await click(radios[radios.length - 1]);
    await type(host.querySelector('input[placeholder="yourbusiness.com"]'), "iagamelab.com");
    await click($(host, "build-start"));
    assert.equal(rec.start.length, 1);
    const sent = rec.start[0];
    assert.deepEqual(sent.interview.summary, SUMMARY);
    assert.deepEqual(sent.interview.messages, [{ from: "argus", text: "Do you want to sell games on your website?" }, { from: "owner", text: "Yes, an online shop" }]);
    assert.deepEqual(sent.shop, { products: [{ name: "Gloomhaven", priceCents: 14000, description: "Co-op campaign, 1 to 4 players", imageUrl: "https://cdn.example.com/gloomhaven.png" }] });
    assert.ok(sent.pages.includes("shop"));
    assert.equal(sent.mode, undefined, "a first build is not an update");
    unmount();
  });
});

describe("E: the draft", () => {
  test("E1 the conversation, what ARGUS learned and the products are kept in this browser", async () => {
    const pre = prefill({ tier: "pro" });
    const { host, unmount } = await open(pre, [DONE()]);
    await click($(host, "build-next"));
    await click($(host, "build-argus-looks-right"));
    await click($(host, "build-next"));
    await click($(host, "build-next"));
    await type($(host, "build-product-name-0"), "Score tracker");
    await ui.act(async () => { await wait(); });
    const saved = JSON.parse(window.localStorage.getItem(`ia.websiteBuild.draft.${pre.site.siteId}`));
    assert.equal(saved.interview.status, "done");
    assert.deepEqual(saved.interview.summary, SUMMARY);
    assert.equal(saved.products[0].name, "Score tracker");
    unmount();

    // A refresh: the same website opens on Pages with the products and the summary.
    const again = await open(pre, []);
    assert.equal(stepOf(again.host), "build-step-pages");
    assert.equal($(again.host, "build-product-name-0").value, "Score tracker");
    again.unmount();
  });
});

describe("F: Update my whole site with AI", () => {
  test("F1 from a built website: the steps (not Ready), the website stays at its address, the replace-and-keep sentence, mode update", async () => {
    const ready = { ...BUILD, status: "ready", previewPublishedAt: "2026-11-06T20:00:00Z", previewUrl: "https://iagamelab.com/" };
    const pre = prefill({ tier: "pro", latestBuild: ready, domain: "iagamelab.com" });
    const { host, rec, unmount } = await open(pre, [DONE()], { mode: "update", openLabel: "Back to Overview" });
    assert.equal($(host, "build-ready"), null, "Update starts the steps, not the Ready screen of the last build");
    assert.equal(stepOf(host), "build-step-business");
    assert.equal(host.querySelector('[data-testid="build-name"]').value, "IA Game Lab", "filled in from the Business Profile");
    await click($(host, "build-next"));
    await click($(host, "build-argus-looks-right"));
    await click($(host, "build-next"));
    await click($(host, "build-next"));
    await click($(host, "build-next"));
    assert.equal(stepOf(host), "build-step-address");
    assert.match(text(host), /Check and build/);
    assert.equal(text($(host, "build-keeps-address")), "Your website stays at iagamelab.com , as a fast website .");
    assert.equal($(host, "build-type-static"), null, "no type or address to pick");
    assert.equal(text($(host, "build-replace-note")), "This replaces your website's pages with a new version. The version you have now is kept: you can put it back any time from Versions in Website Studio.");
    assert.ok($(host, "build-readback"));
    assert.equal(text($(host, "build-start")), "Build the new version");
    await click($(host, "build-start"));
    assert.equal(rec.start.length, 1);
    assert.equal(rec.start[0].mode, "update");
    assert.deepEqual(rec.start[0].address, { kind: "buy", label: "iagamelab", domain: "iagamelab.com" });
    assert.deepEqual(rec.start[0].interview.summary, SUMMARY);
    assert.ok($(host, "build-building"), "the build's progress shows");
    unmount();
  });
});

describe("F2: a website already live at its own domain", () => {
  test("F2 the first-build steps keep its domain and say the new version replaces the pages", async () => {
    const pre = prefill({ tier: "pro", domain: "iagamelab.com" });
    pre.site.connectedDomain = "iagamelab.com";
    pre.pages = pre.pages.map((c) => (c.id === "shop" ? { ...c, locked: true, upgrade: { plan: "pro", text: "Comes with ARION Pro. Move up to Pro to sell your products on your website." } } : c));
    const { host, rec, unmount } = await open(pre, [DONE({ ...SUMMARY, shop: null })]);
    await click($(host, "build-next"));
    await click($(host, "build-argus-looks-right"));
    await click($(host, "build-next"));
    await click($(host, "build-next"));
    assert.equal(text($(host, "build-shop-locked")), "Comes with ARION Pro Move up to Pro to sell your products on your website. See Pro", "said once");
    await click($(host, "build-next"));
    assert.equal(text($(host, "build-keeps-address")), "Your website stays at iagamelab.com , as a fast website .");
    assert.ok($(host, "build-replace-note"));
    await click($(host, "build-start"));
    assert.deepEqual(rec.start[0].address, { kind: "buy", label: "iagamelab", domain: "iagamelab.com" });
    assert.equal(rec.start[0].mode, undefined);
    unmount();
  });
});

describe("G: on a phone", () => {
  test("G1 the panel fills the screen below the small breakpoint and sits on the right above it", async () => {
    const { host, unmount } = await open(prefill(), [QUESTION("Who are your customers?")]);
    await click($(host, "build-next"));
    const cls = panel(host).className.split(/\s+/);
    for (const c of ["fixed", "inset-0", "sm:inset-auto", "sm:right-5", "sm:w-[400px]"]) assert.ok(cls.includes(c), c);
    unmount();
  });
});

test("the words on these screens: American spelling, no em dashes, never the word tenant", () => {
  for (const f of ["src/arion/build/ArgusInterviewPanel.tsx", "src/arion/build/buildInterview.ts", "src/arion/build/WebsiteAiUpdate.tsx"]) {
    const src = fs.readFileSync(new URL(f, ROOT), "utf8");
    const strings = [...src.matchAll(/(['"`])((?:(?!\1)[^\\\n]|\\.)*)\1/g)].map((m) => m[2]).join("\n") + [...src.matchAll(/>([^<>{}]+)</g)].map((m) => m[1]).join("\n");
    assert.doesNotMatch(strings, /—/, `${f}: no em dashes in UI text`);
    assert.doesNotMatch(strings, /\btenant\b/i, `${f}: never the word tenant`);
    assert.doesNotMatch(strings, /colour|catalogue|organis|favourite/i, `${f}: American spelling`);
  }
});
