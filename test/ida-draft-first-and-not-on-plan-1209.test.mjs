// J3 + J4 (owner decisions 9 Dec 2026), the Portal's half, READ and then RENDERED and clicked.
//   J3 "Yes, draft first": the draft card for a customer added with the name only says "Customer details needed", has NO Review
//      and send, and Finish the customer is its button; the form it opens sends every box it has (email, phone, address).
//   J4 "Leave it off, ask": a chat draft with unplaced: true is written WITHOUT a plan day (place false), shows "Not on your
//      plan yet" and a button "Put it on Thu Dec 17"; pressing it moves the row to that day (PATCH planned_at).
// Each goes red when its fix is reverted. esbuild bundles the real components; React draws them into jsdom.
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import { readPart } from "../src/lib/argusDo.ts";
import { putItOnWords } from "../src/lib/contentState.ts";

const ROOT = new URL("../", import.meta.url);
const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");

const DRAFT = { id: "j.9", job: "proposal", kind: "draft", lead: "Your draft is ready: Proposal PROP-00099 for Jane Example.", lines: [{ label: "Spring Cleanup", amount: "$240.00" }], suggestion: null, totals: [{ label: "Total", amount: "$240.00" }],
  detailsNeeded: "Customer details needed", note: "Customer details needed: an email and a service address for Jane Example. Send is off until they're added. Press Finish the customer to add them.", finish: "Finish the customer",
  open: { label: "Open in the proposal builder", href: "/app/services/oliver_quotes?edit=x" }, usage: "Saved as a draft." };
const FORM = { id: "j.10", job: "proposal", kind: "customer_form", lead: "Finish Jane Example", fields: [{ key: "email", label: "Email", value: "" }, { key: "phone", label: "Phone (optional)", value: "" }, { key: "address", label: "Service address", value: "" }], add: "Finish the customer", notNow: "Not now", problem: null };

describe("reading (lib/argusDo.ts, lib/contentState.ts)", () => {
  test("J3 the draft card keeps Customer details needed and Finish the customer; a normal draft has neither", () => {
    const c = readPart({ type: "card", card: DRAFT }).card;
    assert.equal(c.detailsNeeded, "Customer details needed");
    assert.equal(c.words.finish, "Finish the customer");
    assert.equal(c.words.review, undefined);
    const plain = readPart({ type: "card", card: { ...DRAFT, detailsNeeded: undefined, note: undefined, finish: undefined, review: "Review and send" } }).card;
    assert.equal(plain.detailsNeeded, null);
    assert.equal(plain.words.review, "Review and send");
  });
  test("J4 unplaced rides on a draft card that has its Put it on day; never on another action or without the day", () => {
    const base = { type: "content_action", id: "x", month: "2026-12", action: "draft", items: [], refs: [], topic: "Aerating", ownerInput: true };
    assert.equal(readPart({ ...base, date: "2026-12-17", unplaced: true }).unplaced, true);
    assert.equal(readPart({ ...base, date: "2026-12-17" }).unplaced, undefined);
    assert.equal(readPart({ ...base, unplaced: true }).unplaced, undefined, "no day, no button, so it is not an unplaced card");
    assert.equal(readPart({ ...base, action: "add", date: "2026-12-17", unplaced: true }).unplaced, undefined);
  });
  test("J4 the button says the day the way the owner wrote it", () => {
    assert.equal(putItOnWords("2026-12-17"), "Put it on Thu Dec 17");
    assert.equal(putItOnWords(null), "Put it on the plan");
  });
});

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app/overview" });
for (const k of ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLTextAreaElement", "Node", "Event", "MouseEvent", "localStorage", "getComputedStyle"]) {
  if (globalThis[k] === undefined) globalThis[k] = k === "window" ? dom.window : dom.window[k];
}
dom.window.scrollTo = () => {};
dom.window.HTMLElement.prototype.scrollIntoView = () => {};
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const NodeMessageChannel = globalThis.MessageChannel;
globalThis.MessageChannel = class {
  constructor() { const port1 = { onmessage: null, close() {} }; this.port1 = port1; this.port2 = { postMessage: (data) => setImmediate(() => port1.onmessage?.({ data })), close() {} }; }
};

const STUBS = {
  "hooks/useAgentKnowledge": "export function useAgentKnowledge() { return globalThis.__AK; }",
  "hooks/usePreviewSources": "export function usePreviewSources() { return { sources: {}, ready: true }; }",
};

let ui;
before(async () => {
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { MemoryRouter } from "react-router-dom";
        import { PlaybookCardView } from "./src/components/argus/do/ArgusDoCards.tsx";
        import { ContentActionCard } from "./src/components/argus/knowledge/ContentActionCard.tsx";
        export { act };
        export function mountCard(props) {
          const host = document.createElement("div"); document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(MemoryRouter, { initialEntries: ["/app/overview"] }, createElement(PlaybookCardView, props))); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
        export function mountContent(props) {
          const host = document.createElement("div"); document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(MemoryRouter, { initialEntries: ["/app/overview"] }, createElement(ContentActionCard, props))); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": "{}" },
    plugins: [{
      name: "stubs",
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
        b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: STUBS[a.pluginData], loader: "js", resolveDir: path.dirname(a.path) }));
      },
    }],
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ida-j34-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => { dom.window.close(); globalThis.MessageChannel = NodeMessageChannel; });

const tick = () => new Promise((r) => setTimeout(r, 0));
const ticks = async (n = 10) => { for (let i = 0; i < n; i += 1) await tick(); };
async function click(el) { assert.ok(el, "the button is on the screen"); await ui.act(async () => { el.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); await ticks(); }); }
async function type(el, value) {
  assert.ok(el, "the field is on the screen");
  await ui.act(async () => { Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set.call(el, value); el.dispatchEvent(new window.Event("input", { bubbles: true })); await ticks(2); });
}
const q = (host, sel) => host.querySelector(sel);

describe("rendered and clicked", () => {
  test("J3 the draft card: Customer details needed in words, Finish the customer is the button, there is no Review and send; the button sends {finish: true}", async () => {
    const sent = [];
    const card = readPart({ type: "card", card: DRAFT }).card;
    const m = ui.mountCard({ card, answered: null, busy: false, onAnswer: (id, a, w) => sent.push([id, a, w]) });
    assert.ok(q(m.host, "[data-card-details-needed]"), "the badge is on the card");
    assert.match(q(m.host, "[data-card-details-needed]").textContent, /Customer details needed.*an email and a service address for Jane Example\. Send is off/);
    assert.equal(q(m.host, "[data-card-review]"), null, "Send is off");
    await click(q(m.host, "[data-card-finish]"));
    assert.deepEqual(sent, [["j.9", { finish: true }, "Finish the customer"]]);
    m.unmount();
  });

  test("J3 a finished draft (no details needed) still has Review and send and no Finish button", () => {
    const card = readPart({ type: "card", card: { ...DRAFT, detailsNeeded: undefined, note: undefined, finish: undefined, review: "Review and send" } }).card;
    const m = ui.mountCard({ card, answered: null, busy: false, onAnswer: () => {} });
    assert.ok(q(m.host, "[data-card-review]"));
    assert.equal(q(m.host, "[data-card-finish]"), null);
    assert.equal(q(m.host, "[data-card-details-needed]"), null);
    m.unmount();
  });

  test("J3 the Finish form sends every box (email, phone, address), not only name, contact and address", async () => {
    const sent = [];
    const m = ui.mountCard({ card: readPart({ type: "card", card: FORM }).card, answered: null, busy: false, onAnswer: (id, a) => sent.push(a) });
    await type(q(m.host, '[data-card-field="email"]'), "jane@example.com");
    await type(q(m.host, '[data-card-field="address"]'), "9 Oak Ct");
    await ui.act(async () => { q(m.host, "[data-card-form]").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })); await ticks(); });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].email, "jane@example.com");
    assert.equal(sent[0].address, "9 Oak Ct");
    assert.equal(sent[0].phone, "");
    m.unmount();
  });

  /** The row ARION made, as the plan API reads it: no planned_at until Put it on moves it. */
  function arion() {
    const log = { piece: [], patch: [] };
    let row = { item_id: "c3333333-3333-4333-8333-333333333333", role_key: "arion.blog", plan_month: "2026-12", planned_at: null, content_type: "blog_post", label: null, topic: "Aerating in the fall", keyword: "k", status: "drafting", output_id: null, owner_input: true, questions: [], first_draft: null, draft_status: null, error: null };
    globalThis.__AK = {
      ready: true,
      plan: async () => ({ items: [row], timeZone: "America/Chicago" }),
      piece: async (topic, ownerInput, write, plannedAt, place = true, social) => { log.piece.push({ topic, write, plannedAt, place, social }); row = { ...row, planned_at: place ? plannedAt : null }; return { itemId: row.item_id, month: "2026-12", started: 1, held: [] }; },
      patchItem: async (id, patch) => { log.patch.push({ id, patch }); row = { ...row, planned_at: patch.planned_at }; return row; },
    };
    return log;
  }
  const CARD = { id: "ca-1", month: "2026-12", roles: ["arion.blog"], action: "draft", items: [], refs: [], change: null, date: "2026-12-17", answers: null, words: "Asking ARION for one blog post: Aerating in the fall", at: new Date().toISOString(), topic: "Aerating in the fall", ownerInput: true, unplaced: true };

  test("J4 an unplaced chat draft is asked for with place false (no day), says Not on your plan yet, and Put it on Thu Dec 17 moves it to that day", async () => {
    dom.window.localStorage.clear();
    const log = arion();
    let m;
    await ui.act(async () => { m = ui.mountContent(CARD); await ticks(20); });
    assert.equal(log.piece.length, 1);
    assert.equal(log.piece[0].place, false, "ARION is told not to put it on the plan");
    assert.match(m.host.textContent, /Not on your plan yet/);
    assert.doesNotMatch(m.host.textContent, /On your plan for/);
    const btn = q(m.host, "[data-content-put-on]");
    assert.equal(btn.textContent, "Put it on Thu Dec 17");
    await ui.act(async () => { btn.dispatchEvent(new window.MouseEvent("click", { bubbles: true })); await ticks(20); });
    assert.equal(log.patch.length, 1);
    assert.equal(log.patch[0].patch.planned_at, "2026-12-17T15:00:00.000Z");
    assert.equal(q(m.host, "[data-content-not-on-plan]"), null, "once it is on the plan the Not on your plan yet line is gone");
    assert.match(m.host.textContent, /On your plan for/);
    m.unmount();
  });

  test("J4 a draft whose day the owner named is placed as before: planned day sent, no Put it on button", async () => {
    dom.window.localStorage.clear();
    const log = arion();
    let m;
    await ui.act(async () => { m = ui.mountContent({ ...CARD, id: "ca-2", unplaced: undefined }); await ticks(20); });
    assert.equal(log.piece[0].place, true);
    assert.equal(log.piece[0].plannedAt, "2026-12-17T15:00:00.000Z");
    assert.equal(q(m.host, "[data-content-put-on]"), null);
    m.unmount();
  });
  // J3 (9 Dec 2026): a service that is not in the list is a line with no price; Send is off.
  test("J3 a draft with a Price needed line: the badge says so, the line shows Price needed, and there is no Review and send", () => {
    const card = readPart({ type: "card", card: { ...DRAFT, detailsNeeded: undefined, note: undefined, finish: undefined, lines: [{ label: "Lawn Mowing", amount: "Price needed" }], priceNeeded: "Price needed", priceNote: "Price needed: Lawn Mowing. Send is off until every line has a price. Open the proposal builder to price it." } }).card;
    assert.equal(card.priceNeeded, "Price needed");
    const m = ui.mountCard({ card, answered: null, busy: false, onAnswer: () => {} });
    assert.match(q(m.host, "[data-card-price-needed]").textContent, /Price needed.*Lawn Mowing.*Send is off/);
    assert.match(m.host.textContent, /Lawn Mowing[\s\S]*Price needed/);
    assert.equal(q(m.host, "[data-card-review]"), null, "Send is off");
    assert.ok(q(m.host, "[data-card-open]"), "the way to price it is on the card");
    m.unmount();
  });

  // J4 social (9 Dec 2026): the same Not on your plan yet rule for a social post asked for in the chat.
  test("J4 social: the card is read with its role, asks ARION for a SOCIAL post with place false, and Put it on works the same", async () => {
    dom.window.localStorage.clear();
    const part = readPart({ type: "content_action", id: "ca-s", month: "2026-12", roles: ["arion.social"], role: "arion.social", channels: ["Facebook"], action: "draft", items: [], refs: [], topic: "Holiday hours", ownerInput: false, date: "2026-12-17", unplaced: true, words: "Asking ARION for one social post: Holiday hours", at: new Date().toISOString() });
    assert.equal(part.role, "arion.social");
    assert.deepEqual(part.channels, ["facebook"]);
    assert.equal(readPart({ type: "content_action", id: "ca-b", month: "2026-12", roles: ["arion.blog"], role: "arion.social", action: "add", items: [], refs: [], topic: "x", date: "2026-12-17" }).role, undefined, "only a draft is a social piece");
    const log = arion();
    let m;
    await ui.act(async () => { m = ui.mountContent(part); await ticks(20); });
    assert.equal(log.piece.length, 1);
    assert.equal(log.piece[0].place, false);
    assert.deepEqual(log.piece[0].social, { role: "arion.social", channels: ["facebook"] });
    assert.match(m.host.textContent, /Not on your plan yet/);
    assert.equal(q(m.host, "[data-content-put-on]").textContent, "Put it on Thu Dec 17");
    m.unmount();
  });
});
