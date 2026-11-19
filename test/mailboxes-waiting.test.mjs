// test/mailboxes-waiting.test.mjs - cold sender rows on Platform Admin > Mailboxes waiting
// (pages/admin/MailboxesWaitingPage.tsx), state M of Brandon's approved mockup
// knowledge-base/walks/MOCKUP_COLD_SENDER_CARD_2026-11-17.html; scope
// SCOPE_COLD_SENDER_DO_IT_IN_THE_PORTAL_2026-11-17 section 8.
//
// Before: a cold sending domain waiting for email to be turned on in Hostinger was told to nobody (IA's
// own sat 15 days); the page listed business mailboxes only, with no "Waiting since".
//   - the cold row: the business, the domain in bold with "Cold sender: 3 mailboxes (Authority)",
//     Waiting since with how long and the ticket, the one step, and "Done, check now"
//   - "Done, check now" calls the cold check for THAT row (never the business-mailbox retry) and says
//     "Checked 1:50 PM: no email on the domain yet."; a finished domain leaves the list
//   - business mailbox rows keep Try again, and gain Waiting since
// The screen runs in React (jsdom) on a fake arion-api. The business-mailbox rows' own behaviour is in
// test/business-mailboxes-screens.test.mjs (M9).
//
// RED on review/1117 14101d4b: no Waiting since column, no cold row, no Done, check now, no coldCheck.
// MUTATION-CHECKED when written (each turned this file red, then was put back):
//   - Done, check now calling the mailbox retry                    "Done, check now"
//   - a cold row given Try again                                   "mockup M"
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM, VirtualConsole } from "jsdom";

const ROOT = new URL("../", import.meta.url);
const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");
const read = (rel) => fs.readFileSync(new URL(rel, ROOT), "utf8").replace(/\r\n/g, "\n");

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app/admin/mailboxes-waiting", virtualConsole: new VirtualConsole() });
const SET = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "Node", "Event", "MouseEvent", "localStorage", "sessionStorage", "getComputedStyle", "location", "history"];
const saved = {};
let NodeMessageChannel;
let ui;
before(async () => {
  for (const k of SET) { saved[k] = globalThis[k]; Object.defineProperty(globalThis, k, { value: k === "window" ? dom.window : dom.window[k], configurable: true, writable: true }); }
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  NodeMessageChannel = globalThis.MessageChannel;
  globalThis.MessageChannel = class {
    constructor() {
      const port1 = { onmessage: null, close() {} };
      this.port1 = port1;
      this.port2 = { postMessage: (data) => setImmediate(() => port1.onmessage?.({ data })), close() {} };
    }
  };
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { MemoryRouter } from "react-router-dom";
        import { MailboxesWaitingScreen } from "./src/pages/admin/MailboxesWaitingPage.tsx";
        export * as lib from "./src/lib/mailboxesApi.ts";
        export { act };
        export function mount(api, now) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(MemoryRouter, null, createElement(MailboxesWaitingScreen, { api, now }))); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": JSON.stringify({ VITE_ARION_API_BASE_URL: "http://arion.test" }) },
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mailboxes-waiting-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => {
  dom.window.close();
  globalThis.MessageChannel = NodeMessageChannel;
  for (const k of SET) Object.defineProperty(globalThis, k, { value: saved[k], configurable: true, writable: true });
});

const settle = async (n = 10) => { for (let i = 0; i < n; i++) await ui.act(async () => { await new Promise((r) => setTimeout(r, 0)); }); };
const click = async (el) => { assert.ok(el, "the control is on the screen"); await ui.act(async () => { el.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })); }); await settle(); };
const byText = (root, sel, re) => [...root.querySelectorAll(sel)].find((e) => re.test(e.textContent));
const tid = (root, id) => root.querySelector(`[data-testid="${id}"]`);

// The reader's clock: local time, so the words are the same on any machine.
const at = (y, mo, d, h = 0, mi = 0) => new Date(y, mo - 1, d, h, mi);
const iso = (...a) => at(...a).toISOString();
const NOW = () => at(2026, 11, 17, 13, 50);

const STEP = "Turn email on for this domain in IA's Hostinger account: claim its free email (or Starter Business Email with 3 mailboxes). Create no mailboxes. Then press Done, check now.";
const COLD = () => ({ kind: "cold_sender", id: "cold-2", business_id: "t-ia", business: "Intelligent Analytics", address: "intelligentanalyticsdm.net", label: "Cold sender: 3 mailboxes (Authority)", status: "needs_mail_order", step: STEP, detail: "No mail order on the domain yet", created_at: iso(2026, 11, 13, 11, 23), last_checked_at: null, stuck: true, ticket_ref: "7F3A2C1B" });
const BOX = () => ({ id: 7, business_id: "t1", business: "Acme Plumbing", address: "sales@acmeplumbing.com", status: "needs_mail_order", step: "Buy Hostinger Email (Business Starter) for this domain in IA's Hostinger account (hPanel) and finish its setup, then press Try again.", detail: null, created_at: iso(2026, 11, 17, 9, 5) });

test("mockup M: the cold sender row, column by column, beside a business mailbox row", async () => {
  const api = { waiting: async () => [COLD(), BOX()], staffRetry: async () => ({ ok: true, status: "needs_mail_order" }), coldCheck: async () => ({}) };
  const { host, unmount } = ui.mount(api, NOW);
  await settle();
  assert.match(host.querySelector("h1").textContent, /^Mailboxes waiting$/);
  assert.match(host.textContent, /IDA staff: mailboxes waiting for a Hostinger step\./);
  const heads = [...tid(host, "mailboxes-waiting-table").querySelectorAll("th")].map((t) => t.textContent);
  assert.match(heads.join(" / "), /^Business \/ Mailbox \/ Waiting since \/ What (IA|IDA) does in hPanel \/ $/);
  const cold = [...host.querySelectorAll('[data-testid="cold-sender-waiting-row"]')];
  assert.equal(cold.length, 1);
  const cells = [...cold[0].querySelectorAll("td")];
  assert.equal(cells[0].textContent, "Intelligent Analytics");
  assert.equal(cells[1].querySelector("b").textContent, "intelligentanalyticsdm.net", "the domain in bold");
  assert.equal(cells[1].textContent, "intelligentanalyticsdm.netCold sender: 3 mailboxes (Authority)");
  assert.equal(cells[2].textContent, "Nov 13, 11:23 AM4 days. Ticket #7F3A2C1B");
  assert.match(cells[2].querySelector("div").className, /text-amber-800/, "past the limit reads amber");
  assert.equal(cells[3].textContent, STEP);
  assert.deepEqual([...cells[4].querySelectorAll("button")].map((b) => b.textContent), ["Done, check now"]);
  // the business mailbox row keeps Try again and gains Waiting since
  const box = host.querySelector('[data-testid="mailbox-waiting-row"]');
  const bc = [...box.querySelectorAll("td")];
  assert.equal(bc[1].textContent, "sales@acmeplumbing.com");
  assert.equal(bc[2].textContent, "Nov 17, 9:05 AM4 hours");
  assert.deepEqual([...bc[4].querySelectorAll("button")].map((b) => b.textContent), ["Try again"]);
  unmount();
});

test("Done, check now: the cold check for THAT row, what it found under the button, and a finished domain leaves the list", async () => {
  let rows = [COLD(), BOX()];
  const calls = [];
  let answer = { ok: true, status: "needs_mail_order", step: 3, checked_at: iso(2026, 11, 17, 13, 50), message: "No email on the domain yet." };
  const api = {
    waiting: async () => rows,
    staffRetry: async (id) => { calls.push(["retry", id]); return { ok: true, status: "needs_mail_order" }; },
    coldCheck: async (id) => { calls.push(["cold", id]); if (answer.status === "active") rows = rows.filter((r) => r.kind !== "cold_sender"); return answer; },
  };
  const { host, unmount } = ui.mount(api, NOW);
  await settle();
  let cold = host.querySelector('[data-testid="cold-sender-waiting-row"]');
  await click(byText(cold, "button", /^Done, check now$/));
  assert.deepEqual(calls, [["cold", "cold-2"]], "the cold check, with the row's own id; never the mailbox retry");
  cold = host.querySelector('[data-testid="cold-sender-waiting-row"]');
  assert.match(cold.querySelectorAll("td")[4].textContent, /^Done, check nowChecked 1:50 PM: no email on the domain yet\.$/);
  // staff turned email on in Hostinger: the check makes the mailboxes and the row leaves
  answer = { ok: true, status: "active", step: null, checked_at: iso(2026, 11, 17, 14, 2), message: "Done: 3 mailboxes made. The domain is ready to send." };
  await click(byText(cold, "button", /^Done, check now$/));
  assert.equal(host.querySelector('[data-testid="cold-sender-waiting-row"]'), null);
  assert.equal(tid(host, "mailboxes-waiting-done").textContent, "intelligentanalyticsdm.net: Done: 3 mailboxes made. The domain is ready to send.");
  assert.equal(host.querySelectorAll('[data-testid="mailbox-waiting-row"]').length, 1, "the business mailbox is still waiting");
  unmount();
  // a refusal (the timer holds the lock) shows its sentence under the button
  const busy = { waiting: async () => [COLD()], staffRetry: async () => ({}), coldCheck: async () => { throw new Error("A check is running now. Try again in a minute."); } };
  const m = ui.mount(busy, NOW);
  await settle();
  await click(byText(m.host, "button", /^Done, check now$/));
  assert.match(m.host.textContent, /A check is running now\. Try again in a minute\./);
  m.unmount();
});

test("the words: waiting since, how long, the ticket; what the check said", () => {
  const { waitingSinceWords, coldCheckWords, isColdSender } = ui.lib;
  const now = NOW();
  assert.deepEqual(waitingSinceWords({ created_at: iso(2026, 11, 13, 11, 23), ticket_ref: "7F3A2C1B" }, now), { when: "Nov 13, 11:23 AM", note: "4 days. Ticket #7F3A2C1B" });
  assert.deepEqual(waitingSinceWords({ created_at: iso(2026, 11, 17, 13, 20) }, now), { when: "Nov 17, 1:20 PM", note: "" }, "under an hour: no count");
  assert.deepEqual(waitingSinceWords({ created_at: iso(2026, 11, 16, 12, 0) }, now), { when: "Nov 16, 12:00 PM", note: "1 day" });
  assert.deepEqual(waitingSinceWords({ created_at: "" }, now), { when: "", note: "" });
  assert.equal(coldCheckWords({ ok: true, status: "needs_mail_order", step: 3, checked_at: iso(2026, 11, 17, 13, 50), message: "No email on the domain yet." }, now), "Checked 1:50 PM: no email on the domain yet.");
  assert.equal(coldCheckWords(null, now), "");
  assert.equal(isColdSender({ kind: "cold_sender" }), true);
  assert.equal(isColdSender({}), false);
});

test("the wiring: the cold check goes to arion-api's staff door, and the page is still founder only", () => {
  const api = read("src/lib/mailboxesApi.ts");
  assert.match(api, /coldCheck: \(rowId: string\) => call<ColdCheckAnswer>\(`\/admin\/mailboxes\/cold\/\$\{encodeURIComponent\(rowId\)\}\/check`, \{ method: "POST" \}\)/);
  const app = read("src/App.tsx");
  assert.match(app, /<Route path="admin\/mailboxes-waiting" element=\{<RequireFounderRoute \/>\}>/);
  const page = read("src/pages/admin/MailboxesWaitingPage.tsx");
  assert.match(page, /Done, check now/);
  assert.doesNotMatch(page.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, ""), /password/i, "staff never see a password here");
});

// 19 Nov 2026 (found clicking Platform Admin on the spare stack): the Platform Admin tile still described only
// business mailboxes ("... then Try again"), while the page also lists cold sending domains with "Done, check now".
// RED before the tile words changed.
test("the Platform Admin tile names the cold sending domains and both buttons", () => {
  const src = read("src/pages/PlatformAdminPage.tsx");
  const tile = src.slice(src.indexOf('to="/app/admin/mailboxes-waiting"'), src.indexOf("</Link>", src.indexOf('to="/app/admin/mailboxes-waiting"')));
  assert.match(tile, /cold sending domains/);
  assert.match(tile, /Done, check now/);
  assert.match(tile, /Try again/);
});
