// test/ida-website-changes.test.mjs - PLAN_IDA_WORK 7.6: changing a Website Studio website by asking IDA,
// the Portal half (lib/idaWebsiteChanges.ts, components/argus/do/WebsiteChangeCard.tsx, the store's publish
// after Approve and Undo, Settings > IDA's Publish website changes line).
// The card is RENDERED (esbuild + jsdom) and every button pressed; the mockup's words are read from the mockup.
//
// MUTATIONS (each turned this file red, then was restored; 16 Nov 2026):
//   1. readWebsiteCard taking any preview address                  -> "a card's preview is only ever a Portal page"
//   2. the store publishing for a conversation read back           -> "a conversation read again never publishes"
//   3. idaBlocks letting a serverSwitch line live without the server -> "Publish website changes is Coming until the server says live"
//   4. the card's No sending allow_once                            -> "the change card: every button sends its own answer"
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import "./helpers/closeMessageChannels.mjs";
import {
  readWebsiteCard, readWebsitePublish, WEBSITE_CARD_WORDS as W, websiteButtons, newPageWords, pageLine,
  setWebsitePublisher, publishWebsite, readWebsiteChangeView, websiteChangePath,
} from "../src/lib/idaWebsiteChanges.ts";
import { readPart, readPermissionRequest, readUndo, createArgusDoApi } from "../src/lib/argusDo.ts";
import { createDoStore } from "../src/lib/argusDoStore.ts";
import { idaBlocks, registryLines } from "../src/lib/idaSettings.ts";

const ROOT = new URL("../", import.meta.url);
const P1 = "5b1e0c2a-0d7e-5f00-8a00-000000000001";
const SITE = "d0000001-0000-4000-8000-000000000001";
const CARD = {
  proposalId: P1, siteId: SITE, pageId: "contact", pageTitle: "Contact", newPage: false,
  diff: [{ where: "Contact page", label: "Text", before: "Open Monday to Friday, 8 to 5", after: "Open Monday to Saturday, 7 to 5" }],
  parts: [], menu: null, preview: `/app/services/arion_website_pages?siteId=${SITE}&idaChange=${P1}`,
};
const REQUEST = { id: "req-1", kind: "website.publish", tool: "publish_website_change", title: W.changeTitle("Contact"), bullets: [], previews: [], usageText: "", undoText: "", alwaysLabel: null, limit: null, website: CARD };

/* ── the mockup's words ───────────────────────────────────────────────────── */

const MOCKUP = path.join(process.env.USERPROFILE || "", "OneDrive", "Desktop", "Claude Code Session Sync", "knowledge-base", "walks", "MOCKUP_WEBSITE_CHANGES_BY_ARGUS_2026-11-10.html");
test("the card's words are the mockup's", { skip: fs.existsSync(MOCKUP) ? false : "the mockup is not on this machine" }, () => {
  const html = fs.readFileSync(MOCKUP, "utf8");
  for (const w of [W.approve, W.approvePage, W.preview, W.change, W.no, W.keep, W.usage, W.nothingYet, "Here is the change for the Contact page", "A new page, Gutter Cleaning, is ready to look at"]) {
    assert.ok(html.includes(`>${w}<`) || html.includes(w), w);
  }
  assert.equal(W.changeTitle("Contact"), "Here is the change for the Contact page");
  assert.equal(W.pageTitle("Gutter Cleaning"), "A new page, Gutter Cleaning, is ready to look at");
});

test("the buttons, in the mockup's order", () => {
  assert.deepEqual(websiteButtons({ newPage: false }).map((b) => [b.label, b.choice]), [["Approve", "allow_once"], ["Preview the page", null], ["Change it", null], ["No", "no"]]);
  assert.deepEqual(websiteButtons({ newPage: true }).map((b) => [b.label, b.choice]), [["Approve and publish", "allow_once"], ["Preview the page", null], ["Keep as a draft", "no"]]);
  assert.equal(pageLine(["What we do", "Prices", "Quote form"]), "Three sections: what we do, prices, and quote form.");
  assert.deepEqual(newPageWords({ parts: ["Intro", "What we do", "Prices", "Quote form"], menu: { label: "Main", href: "/gutter-cleaning/" } }), ["Three sections: what we do, prices, and quote form.", "It goes at the end of your main menu."]);
  for (const v of Object.values(W)) {
    const s = typeof v === "function" ? v("x", 1) : v;
    assert.doesNotMatch(String(s), /[\u2013\u2014]|tenant|credits/i, String(s));
  }
});

/* ── reading LUMEN's answers ──────────────────────────────────────────────── */

test("a card's preview is only ever a Portal page; a bad proposal id is no card", () => {
  assert.equal(readWebsiteCard({ ...CARD, preview: "https://evil.example/x" }).preview, null);
  assert.equal(readWebsiteCard({ ...CARD, preview: "//evil.example/x" }).preview, null);
  assert.equal(readWebsiteCard({ ...CARD, proposalId: "nope" }), null);
  const r = readPermissionRequest({ ...REQUEST, website: CARD });
  assert.equal(r.website.diff[0].after, "Open Monday to Saturday, 7 to 5");
  assert.equal(readPermissionRequest({ ...REQUEST, website: undefined }).website, undefined, "an ordinary card has none");
});

test("publish rides on a done card that worked and on an Undo, never on a failure", () => {
  assert.deepEqual(readPart({ type: "done", summary: "Saved.", links: [], undo: null, ok: true, publish: { siteId: SITE } }).publish, { siteId: SITE, env: "production" });
  assert.equal(readPart({ type: "done", summary: "No.", links: [], undo: null, ok: false, publish: { siteId: SITE } }).publish, undefined);
  assert.deepEqual(readUndo({ data: { ok: true, summary: "Back.", publish: { siteId: SITE } } }).publish, { siteId: SITE, env: "production" });
  assert.equal(readUndo({ data: { ok: false, summary: "x", publish: { siteId: SITE } } }).publish, undefined);
  assert.equal(readWebsitePublish({ siteId: "not-a-site" }), null);
  assert.equal(websiteChangePath(P1), `/api/v1/argus/do/website/changes/${P1}`);
  assert.equal(readWebsiteChangeView({ data: { proposalId: P1, pageId: "contact", design: { pages: [] } } }).pageId, "contact");
});

/* ── the publish after Approve and Undo ───────────────────────────────────── */

function fakeTransport(answers) {
  const sent = [];
  return {
    sent,
    get: async (p) => { sent.push(["GET", p]); return answers[p] ?? { data: {} }; },
    post: async (p, b) => { sent.push(["POST", p, b]); return answers[p] ?? { data: {} }; },
    put: async (p, b) => { sent.push(["PUT", p, b]); return { data: {} }; },
  };
}

test("Approve publishes once, with the Portal's own publisher, and says so in the chat", async () => {
  const published = [];
  const off = setWebsitePublisher(async (p) => { published.push(p); return { ok: true, version: 7 }; });
  try {
    const t = fakeTransport({
      "/api/v1/argus/do/permissions/req-1": { data: { conversationId: "c1", turn: { parts: [{ type: "done", summary: "Saved.", links: [], undo: { actionId: "a1" }, ok: true, publish: { siteId: SITE } }] } } },
      "/api/v1/argus/do/actions/a1/undo": { data: { ok: true, summary: "Put the earlier words back.", publish: { siteId: SITE } } },
    });
    const api = createArgusDoApi(t);
    const store = createDoStore("c1");
    await store.answer(api, "req-1", "allow_once");
    await new Promise((r) => setImmediate(r));
    assert.deepEqual(published, [{ siteId: SITE, env: "production" }]);
    assert.ok(store.get().entries.some((e) => e.from === "help" && /version 7 is live/.test(e.message.text)));
    await store.undo(api, "a1");
    await new Promise((r) => setImmediate(r));
    assert.equal(published.length, 2, "Undo publishes the earlier words");
  } finally { off(); }
});

test("a conversation read again never publishes", async () => {
  const published = [];
  const off = setWebsitePublisher(async (p) => { published.push(p); return { ok: true, version: 1 }; });
  try {
    const t = fakeTransport({
      "/api/v1/argus/do/conversations/c9": { data: { conversationId: "c9", turns: [{ id: 1, from: "argus", parts: [{ type: "done", summary: "Saved.", links: [], undo: null, ok: true, publish: { siteId: SITE } }] }], decisions: {}, cards: {} } },
    });
    const store = createDoStore("c9");
    await store.load(createArgusDoApi(t));
    await new Promise((r) => setImmediate(r));
    assert.equal(published.length, 0);
  } finally { off(); }
});

test("a publish that fails says so, and that the change is saved in Website Studio", async () => {
  const off = setWebsitePublisher(async () => ({ ok: false, why: "the host did not answer." }));
  try {
    const r = await publishWebsite({ siteId: SITE, env: "production" });
    assert.equal(r.ok, false);
    assert.match(r.words, /saved in Website Studio but it did not publish: the host did not answer\. Press Publish in Website Studio/);
  } finally { off(); }
  assert.equal(await publishWebsite({ siteId: SITE, env: "production" }), null, "nobody to publish: nothing said");
});

/* ── Settings > IDA > What IDA may do ─────────────────────────────────────── */

test("Publish website changes is Coming until the server says live, and never offers Always", () => {
  const line = (rules) => idaBlocks(rules).flatMap((b) => b.areas.flatMap((a) => a.lines)).find((l) => l.kind === "website.publish");
  assert.equal(line([]).live, false, "no server answer: Coming");
  assert.equal(line([{ kind: "website.publish", label: "Publish website changes", mode: "ask", live: false }]).live, false);
  const on = line([{ kind: "website.publish", label: "Publish website changes (you approve each one)", mode: "ask", live: true, noAlways: true }]);
  assert.equal(on.live, true);
  assert.equal(on.noAlways, true);
  assert.equal(on.label, "Publish website changes (you approve each one)");
  assert.equal(registryLines().find((l) => l.kind === "website.publish").live, false, "the Portal's own copy stays Coming (LUMEN's default)");
  // other Coming lines still can't be made live by the server
  assert.equal(idaBlocks([{ kind: "arion.social_reply", label: "x", mode: "ask", live: true }]).flatMap((b) => b.areas.flatMap((a) => a.lines)).find((l) => l.kind === "arion.social_reply").live, false);
});

/* ── the card, rendered and pressed ───────────────────────────────────────── */

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app/overview" });
for (const k of ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLTextAreaElement", "HTMLIFrameElement", "Node", "Event", "MouseEvent", "KeyboardEvent", "getComputedStyle"]) {
  if (globalThis[k] === undefined) globalThis[k] = k === "window" ? dom.window : dom.window[k];
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let ui;
before(async () => {
  const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { WebsiteChangeCard } from "./src/components/argus/do/WebsiteChangeCard.tsx";
        export { act };
        export function mount(props) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(WebsiteChangeCard, props)); });
          return { host, rerender: (p) => act(() => root.render(createElement(WebsiteChangeCard, p))), unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": "{}" },
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ida-website-card-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => dom.window.close());

const click = async (el) => { await ui.act(async () => { el.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true })); }); };
const buttons = (host) => [...host.querySelectorAll("button")];
const byText = (host, t) => buttons(host).find((b) => b.textContent.trim() === t);

test("the change card: as the mockup draws it, and every button sends its own answer", async () => {
  const chosen = [];
  const m = ui.mount({ request: REQUEST, onChoose: (...a) => chosen.push(a), loadPreview: async () => null });
  try {
    const text = m.host.textContent;
    assert.match(text, /Here is the change for the Contact page/);
    assert.equal(m.host.querySelector("[data-diff-before]").textContent.replace("Before: ", ""), "Open Monday to Friday, 8 to 5");
    assert.equal(m.host.querySelector("[data-diff-after]").textContent.replace("After: ", ""), "Open Monday to Saturday, 7 to 5");
    assert.match(text, /Uses a little of your AI usage this month\./);
    assert.deepEqual(buttons(m.host).map((b) => b.textContent.trim()), ["Approve", "Preview the page", "Change it", "No"]);
    await click(byText(m.host, "Approve"));
    await click(byText(m.host, "No"));
    await click(byText(m.host, "Change it"));
    const box = m.host.querySelector("textarea");
    await ui.act(async () => {
      const set = Object.getOwnPropertyDescriptor(dom.window.HTMLTextAreaElement.prototype, "value").set;
      set.call(box, "Say 7am instead of 7");
      box.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    });
    await click(byText(m.host, "Send the change"));
    assert.deepEqual(chosen, [["req-1", "allow_once"], ["req-1", "no"], ["req-1", "no", "Say 7am instead of 7"]]);
    m.rerender({ request: REQUEST, onChoose: () => {}, answered: { choice: "allow_once", change: null, sending: false } });
    assert.match(m.host.textContent, /Approved\. IDA is putting the change on your website\./);
    assert.equal(byText(m.host, "Approve"), undefined, "answered: no buttons");
  } finally { m.unmount(); }
});

test("the new-page card: Approve and publish, Preview the page, Keep as a draft", async () => {
  const chosen = [];
  const page = { ...REQUEST, website: { ...CARD, newPage: true, pageTitle: "Gutter Cleaning", parts: ["Intro", "What we do", "Prices", "Quote form"], diff: [], menu: { label: "Main", href: "/gutter-cleaning/" } } };
  const m = ui.mount({ request: page, onChoose: (...a) => chosen.push(a), loadPreview: async () => null });
  try {
    assert.match(m.host.textContent, /A new page, Gutter Cleaning, is ready to look at/);
    assert.match(m.host.textContent, /Nothing is on your site until you approve it\./);
    assert.deepEqual(buttons(m.host).map((b) => b.textContent.trim()), ["Approve and publish", "Preview the page", "Keep as a draft"]);
    await click(byText(m.host, "Keep as a draft"));
    assert.deepEqual(chosen, [["req-1", "no"]]);
  } finally { m.unmount(); }
});

test("Preview the page draws the page with the change, from the design that would go live", async () => {
  const design = {
    schema: "ia-design-site", version: 1, id: "s", name: "Acme", theme: { skin: "signal", scheme: "light", preset: "simple" }, header: [], footer: [],
    pages: [
      { schema: "ia-design", version: 1, mode: "website", id: "home", title: "Home", theme: { skin: "signal", scheme: "light", preset: "simple" }, sections: [] },
      { schema: "ia-design", version: 1, mode: "website", id: "contact", title: "Contact", meta: { slug: "contact" }, theme: { skin: "signal", scheme: "light", preset: "simple" }, sections: [{ id: "s1", columns: [{ id: "c1", widgets: [{ id: "t", type: "text", content: { body: "<p>Open Monday to Saturday, 7 to 5</p>" } }] }] }] },
    ],
  };
  const asked = [];
  const m = ui.mount({ request: REQUEST, onChoose: () => {}, loadPreview: async (id) => { asked.push(id); return { proposalId: id, pageId: "contact", pageTitle: "Contact", newPage: false, status: "proposed", design, conflict: null }; } });
  try {
    await click(byText(m.host, "Preview the page"));
    await ui.act(async () => { await new Promise((r) => setTimeout(r, 5)); });
    assert.deepEqual(asked, [P1]);
    const frame = document.querySelector("[data-website-preview-frame]");
    assert.ok(frame, "the preview frame");
    assert.equal(frame.getAttribute("sandbox"), "", "sandboxed, no scripts");
    assert.match(frame.getAttribute("srcdoc"), /Open Monday to Saturday, 7 to 5/);
  } finally { m.unmount(); }
});
