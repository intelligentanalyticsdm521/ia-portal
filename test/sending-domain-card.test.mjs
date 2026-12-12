// The "Sending domain" card (Settings -> SPARK -> Senders; Brandon 27 Oct 2026,
// SCOPE_LEADGEN_SENDING_DOMAINS_AND_MAILBOXES): the words it shows, and that the
// Senders page carries it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dollars, priceLine, dayLabel, freeEmailLine, headline, mailboxLine, mailboxPausedWords, refusalBody, refusalMessage, RAMP_SENTENCE, NAMES_HEADING } from "../src/lib/sendingDomain.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(ROOT, p), "utf8");

test("prices: first year and renewal in dollars", () => {
  assert.equal(dollars(1499), "$14.99");
  assert.equal(priceLine({ first_year_cents: 1499, renewal_cents: 1799 }), "$14.99 the first year, then $17.99 a year");
  assert.equal(priceLine({ first_year_cents: 899, renewal_cents: 899 }), "$8.99 a year");
  assert.equal(priceLine(null), "");
});

test("the free email: 100 mailboxes, free until the date as written", () => {
  assert.equal(dayLabel("2028-08-23"), "Aug 23, 2028");
  assert.equal(dayLabel("2028-08-23T18:18:50Z"), "Aug 23, 2028");
  assert.equal(freeEmailLine({ mailboxes: 100, free_until: "2028-08-23" }), "Email is free: up to 100 mailboxes on this domain, free until Aug 23, 2028.");
  assert.equal(freeEmailLine({ mailboxes: 100, free_until: null }), "Email is free: up to 100 mailboxes on this domain.");
});

test("each mailbox's day: warming up, then the plain count", () => {
  assert.equal(mailboxLine({ address: "a@x.net", cap_today: 25, sent_today: 3, sending_day: 2, ramping: true }), "Day 2 of warming up: 3 of 25 sent today");
  assert.equal(mailboxLine({ address: "a@x.net", cap_today: 50, sent_today: 8, sending_day: 9, ramping: false }), "8 of 50 sent today");
  assert.match(RAMP_SENTENCE, /20 cold emails on its first day, then 5 more each day, up to 50/);
});

// 19 Nov 2026 (found clicking review/1117, Settings > SPARK > Senders, Summit): team@ was paused for
// bounces, but the card read the ramp first and listed it as "Day 1 of warming up: 0 of 20 sent today".
test("a paused mailbox says Paused, why, and what to do; never its ramp day", () => {
  const team = { address: "team@summitlawn-mail.example", cap_today: 20, sent_today: 0, left_today: 0, sending_day: 1, ramping: true, status: "paused",
    paused_reason: "bounces", paused_detail: "3.1% of this week's emails bounced (dev fixture)" };
  assert.equal(mailboxLine(team), "Paused");
  assert.equal(mailboxPausedWords(team),
    "Paused. 3.1% of this week's emails bounced (dev fixture). It sends nothing while paused; nothing is lost. Remove the addresses that bounce from your leads; our team turns it back on once the list is clean.");
  assert.doesNotMatch(mailboxPausedWords(team), /warming up|sent today/);
  assert.equal(mailboxPausedWords({ ...team, paused_detail: "4% of the last 7 days' emails bounced (4 of 100), and the limit is 2%." }).split("limit is 2%.").length, 2, "one full stop, never two");
  assert.match(mailboxPausedWords({ ...team, paused_detail: null }), /^Paused\. Too many of its emails bounced\. /);
  assert.match(mailboxPausedWords({ ...team, paused_reason: "blocklisted", paused_detail: "Spamhaus DBL" }), /^Paused\. Its sending domain is on a blocklist \(Spamhaus DBL\)\. .* Our team checks it and turns it back on\.$/);
  assert.match(mailboxPausedWords({ ...team, paused_reason: "host_refused", paused_detail: "550 rejected" }), /^Paused\. The mail host refused a send: 550 rejected\. /);
  assert.match(mailboxPausedWords({ ...team, paused_reason: null, paused_detail: null }), /^Paused\. It sends nothing while paused; nothing is lost\. Our team checks it and turns it back on\.$/, "an older server without the reason");
  const sending = { address: "avery@summitlawn-mail.example", cap_today: 20, sent_today: 0, sending_day: 1, ramping: true, status: "active" };
  assert.equal(mailboxLine(sending), "Day 1 of warming up: 0 of 20 sent today");
  assert.equal(mailboxPausedWords(sending), null);
  assert.equal(mailboxLine({ ...sending, status: "retired" }), "No longer sending");
  assert.equal(mailboxPausedWords({ ...sending, status: "retired" }), null);
  const card = read("src/components/spark/SendingDomainCard.tsx");
  assert.match(card, /const paused = mailboxPausedWords\(m\);[^]*\{paused && <p[^>]*data-mailbox-paused>\{paused\}<\/p>\}/);
});

// 17 Nov 2026: the one sentence per status (statusLabel) is replaced by the five steps; every
// state's words are pinned in test/sending-domain-status-words.test.mjs.
test("every setup state has a headline; none says tenant or names the mail host", () => {
  for (const state of ["setting_up", "retrying", "waiting_team", "stuck", "waiting_names", "waiting_owner", "ready", "stopped"]) {
    const h = headline({ current: 3, state, stuck: state === "stuck", stopped: state === "stopped", names_pending: false, steps: [1, 2, 3, 4, 5].map((n) => ({ n, key: "x", state: "todo", since: "2026-11-13T17:23:00Z", waiting_on: "team" })) });
    assert.ok(h.text.length > 0, state);
    assert.doesNotMatch(h.text, /tenant|hostinger|hpanel/i);
  }
});

test("a refusal shows the server's sentence; a pick that changed carries the new pick", () => {
  const e = new Error('SPARK API 409: {"ok":false,"pick_changed":true,"quote":{"domain":"tryacme.net","first_year_cents":1499,"renewal_cents":1799},"message":"tryacme.net is the new pick. Nothing was bought."}');
  assert.equal(refusalBody(e).quote.domain, "tryacme.net");
  assert.equal(refusalMessage(e), "tryacme.net is the new pick. Nothing was bought.");
  assert.match(refusalMessage(new Error("network down")), /Nothing was bought/);
});

test("the Senders page carries the card, and the card says what it buys and never says tenant", () => {
  const page = read("src/pages/spark/SparkSenderDomainsPage.tsx");
  assert.match(page, /import \{ SendingDomainCard \} from "\.\.\/\.\.\/components\/spark\/SendingDomainCard";/);
  // PBP-46 (28 Nov 2026): the card also tells the header what it read.
  assert.match(page, /<SendingDomainCard onState=\{setColdState\} \/>/);
  const card = read("src/components/spark/SendingDomainCard.tsx");
  assert.match(card, /"\/api\/v1\/sending-domain"/);
  assert.match(card, /"\/api\/v1\/sending-domain\/quote"/);
  assert.match(card, /"\/api\/v1\/sending-domain\/confirm", \{ domain: quote\.quote\.domain, \.\.\.namesBody \}/, "OK sets up exactly the domain on screen, with the mailbox names on screen");
  assert.match(card, /"\/api\/v1\/sending-domain\/search"/);
  assert.match(card, /"\/api\/v1\/sending-domain\/choose"/);
  assert.match(card, /Pick your own sending domain/);
  assert.match(card, /OK, set up/);
  // 28 Oct 2026 approved mockup: Cold Emails; no prices; the mailbox names can be changed.
  assert.match(card, /Sending domain for Cold Emails/);
  assert.doesNotMatch(card, /priceLine\(|freeEmailLine\(|first year|19\.99/);
  assert.match(NAMES_HEADING, /change any of them/);
  assert.match(card, /\{NAMES_HEADING\}/);
  assert.doesNotMatch(card.replace(/\/\/.*$/gm, ""), /tenant/i);
});

// 27 Oct 2026, first click on production: the card called "/sending-domain"
// (no /api/v1), LUMEN never answered, and the card said "We couldn't load your
// sending domain just now". Every call goes to LUMEN's /api/v1 mount.
test("no call to the sending-domain routes leaves out /api/v1", () => {
  const card = read("src/components/spark/SendingDomainCard.tsx");
  assert.doesNotMatch(card, /\("\/sending-domain/);
});

/* ── 17 Nov 2026: the card on screen, state by state ─────────────────────────
 * Brandon's approved mockup (knowledge-base/walks/MOCKUP_COLD_SENDER_CARD_2026-11-17.html, A to L) and
 * his caveat ("approved as long as you can keep it as the select the mailbox names"). The card runs in
 * React (jsdom) on a fake SPARK API; every button is pressed and what it sends is read.
 *
 * RED on review/1117 14101d4b: SendingDomainCardView does not exist; a domain being set up showed one
 * line ("Success! ... 48 hours") and no button; an unreadable status showed only the heading; a failed
 * row offered to set up a second domain.
 *
 * MUTATION-CHECKED when written (each turned this file red, then was put back):
 *   - the retry button sending a domain in its body                         "Check again now sends nothing that could buy"
 *   - the quote box shown while a domain row exists                         "a stopped setup never shows OK, set up"
 *   - the names form hidden for an automatic setup                          "the owner's caveat"
 *   - the unknown-status notice removed                                     "J"
 */
import { before, after } from "node:test";
import fs from "node:fs";
import os from "node:os";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { JSDOM, VirtualConsole } from "jsdom";

const esbuild = createRequire(path.join(ROOT, "package.json"))("esbuild");
const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app/services/spark_senders", virtualConsole: new VirtualConsole() });
const SET = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "Node", "Event", "MouseEvent", "CustomEvent", "localStorage", "sessionStorage", "getComputedStyle", "location", "history"];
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
        import { SendingDomainCardView } from "./src/components/spark/SendingDomainCard.tsx";
        export { act };
        export function mount(api, now) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(MemoryRouter, null, createElement(SendingDomainCardView, { api, now }))); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: ROOT, loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": JSON.stringify({ VITE_SPARK_API_BASE_URL: "http://spark.test" }) },
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cold-card-"));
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
const tour = (root, id) => root.querySelector(`[data-tour="${id}"]`);
const button = (root, re) => [...root.querySelectorAll("button, a")].find((e) => re.test(e.textContent.trim()));
const labels = (root) => [...root.querySelectorAll("button, a")].map((e) => e.textContent.trim());
async function setValue(el, value) {
  await ui.act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value").set.call(el, value);
    el.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  });
  await settle();
}

const at = (y, mo, d, h = 0, mi = 0) => new Date(y, mo - 1, d, h, mi);
const iso = (...a) => at(...a).toISOString();
const CLOCK = () => at(2026, 11, 17, 15, 4);
const ACME = ["dana", "dana.reyes", "dreyes"].map((l) => `${l}@acmeplumbing.net`);
const stepOf = (n, key, state, over = {}) => ({ n, key, state, waiting_on: null, since: null, done_at: null, ...over });
function setupOf({ state, current, steps = {}, made = [], ...over }) {
  const s = [
    stepOf(1, "domain", "todo"), stepOf(2, "records", "todo"), stepOf(3, "email", "todo"),
    stepOf(4, "mailboxes", "todo", { planned: 3, made: made.length, addresses: ACME.map((a) => ({ address: a, made: made.includes(a) })) }),
    stepOf(5, "replies", "todo", { reply_to: "dana@acmeplumbing.com", confirmed: 0, total: 0 }),
  ];
  for (const [n, patch] of Object.entries(steps)) Object.assign(s[n - 1], patch);
  return { current, state, stuck: state === "stuck", stopped: state === "stopped", names_pending: false, planned_names: ["dana", "dana.reyes", "dreyes"], auto_setup: false, last_checked_at: null, ticket: null, ticket_pending: false, steps: s, ...over };
}
const DONE12 = { 1: { state: "done", done_at: iso(2026, 11, 17, 14, 14) }, 2: { state: "done", done_at: iso(2026, 11, 17, 14, 14) } };
const BASE = { ok: true, has_leads: true, plan_label: "Authority", mailbox_count: 3, business_domain: "acmeplumbing.com", domain: null, mailboxes: [], send_capacity: null, setup: null, reply_to: "dana@acmeplumbing.com", status_unknown: false, pick_own: { monthly_cents: 500, active: false }, message: null };
const withSetup = (setup, extra = {}) => ({ ...BASE, domain: { domain: "acmeplumbing.net", status: "needs_mail_order" }, setup, ...extra });
class Refused extends Error {}
const refuse = (status, body) => new Refused(`SPARK API ${status}: ${JSON.stringify(body)}`);

/** A fake SPARK API: `states` are served in turn by GET (the last one repeats); POSTs are recorded. */
function fakeApi(states, posts = {}) {
  const calls = [];
  let i = 0;
  return {
    calls, ready: true,
    get: async (p) => { calls.push(["GET", p]); const s = states[Math.min(i, states.length - 1)]; i += 1; if (s instanceof Error) throw s; return s; },
    post: async (p, body) => { calls.push(["POST", p, body]); const h = posts[p]; if (!h) throw new Error(`unexpected POST ${p}`); return h(body); },
  };
}
const posted = (api, p) => api.calls.filter((c) => c[0] === "POST" && c[1] === p);

test("D on screen: heading, plan line, the first paragraph, the five steps with their marks, who it waits on, Check again now and Last checked", async () => {
  const setup = setupOf({ state: "waiting_team", current: 3, last_checked_at: iso(2026, 11, 17, 15, 4), steps: { ...DONE12, 3: { state: "waiting", waiting_on: "team", since: iso(2026, 11, 17, 14, 14) } } });
  const { host, unmount } = ui.mount(fakeApi([withSetup(setup)]), CLOCK);
  await settle();
  assert.match(host.querySelector("h2").textContent, /^Sending domain for Cold Emails$/);
  assert.match(host.textContent, /Authority plan: 3 sending mailboxes/);
  assert.match(host.textContent, /Your cold emails go out from a separate domain and its own mailboxes, never from your everyday\s+address\. Replies come to your inbox\./);
  assert.equal(tour(host, "sending-domain-headline").textContent, "Setting up: step 3 of 5. Waiting on our team, not on you.");
  const rows = [...tour(host, "sending-domain-steps").querySelectorAll("li")];
  assert.deepEqual(rows.map((r) => r.getAttribute("data-mark")), ["done", "done", "wait", "todo", "todo"]);
  assert.deepEqual(rows.map((r) => r.querySelector("svg").getAttribute("aria-label")), ["Done", "Done", "Waiting", "Not started", "Not started"]);
  assert.match(rows[2].textContent, /^Email turned on for the domainWaiting on our teamOur team turns email on for your domain by hand\. Started Nov 17, 2:14 PM\. Usually done within 1 business day\.$/);
  assert.match(rows[4].textContent, /^Replies forwarded to dana@acmeplumbing\.com$/);
  assert.deepEqual(labels(host), ["Check again now"], "no OK, set up, no Pick your own, no second domain while one exists");
  assert.equal(tour(host, "sending-domain-quote"), null);
  assert.match(host.textContent, /Last checked 3:04 PM: still waiting on our team\./);
  assert.doesNotMatch(host.textContent, /Success!|48 hours/);
  unmount();
});

test("Check again now sends nothing that could buy, reads the card again, and shows what moved", async () => {
  const before = setupOf({ state: "waiting_team", current: 3, last_checked_at: iso(2026, 11, 17, 15, 0), steps: { ...DONE12, 3: { state: "waiting", waiting_on: "team", since: iso(2026, 11, 17, 14, 14) } } });
  const after = setupOf({ state: "setting_up", current: 4, made: [ACME[0]], last_checked_at: iso(2026, 11, 17, 15, 4), steps: { ...DONE12, 3: { state: "done", done_at: iso(2026, 11, 17, 15, 4) }, 4: { state: "working", waiting_on: "us" } } });
  const api = fakeApi([withSetup(before), withSetup(after)], { "/api/v1/sending-domain/retry": async () => ({ ok: true, advanced: true, message: null }) });
  const { host, unmount } = ui.mount(api, CLOCK);
  await settle();
  await click(button(host, /^Check again now$/));
  assert.deepEqual(posted(api, "/api/v1/sending-domain/retry"), [["POST", "/api/v1/sending-domain/retry", {}]], "an empty body: no domain, no confirm");
  assert.equal(api.calls.filter((c) => c[0] === "GET").length, 2, "the card reads itself again");
  assert.equal(tour(host, "sending-domain-headline").textContent, "Setting up: step 4 of 5");
  assert.match(tour(host, "sending-domain-steps").textContent, /Sending mailboxes made: 1 of 3dana@ made\. dana\.reyes@ and dreyes@ are being made now\./);
  assert.match(host.textContent, /Last checked 3:04 PM/);
  unmount();
  // pressed twice inside a minute: the server's sentence, nothing else changes
  const soon = fakeApi([withSetup(before)], { "/api/v1/sending-domain/retry": async () => { throw refuse(429, { ok: false, message: "We just checked. Try again in a minute." }); } });
  const m = ui.mount(soon, CLOCK);
  await settle();
  await click(button(m.host, /^Check again now$/));
  assert.match(m.host.textContent, /We just checked\. Try again in a minute\./);
  assert.equal(soon.calls.filter((c) => c[0] === "GET").length, 1);
  m.unmount();
});

// 19 Nov 2026 (D-COLD-JOURNEY-STALE-AFTER-CHECK): the card tells the page when a read says something new, so the
// Lead Journey box under it follows; never on the first read, never when nothing moved.
test("the card tells the page its domain changed only when a check moved it on", async () => {
  const seen = [];
  const hear = () => seen.push(1);
  window.addEventListener("spark:sending-domain-changed", hear);
  const before = setupOf({ state: "waiting_team", current: 3, last_checked_at: iso(2026, 11, 17, 15, 0), steps: { ...DONE12, 3: { state: "waiting", waiting_on: "team", since: iso(2026, 11, 17, 14, 14) } } });
  const after = setupOf({ state: "setting_up", current: 4, made: [ACME[0]], last_checked_at: iso(2026, 11, 17, 15, 4), steps: { ...DONE12, 3: { state: "done", done_at: iso(2026, 11, 17, 15, 4) }, 4: { state: "working", waiting_on: "us" } } });
  const same = fakeApi([withSetup(before), withSetup(before)], { "/api/v1/sending-domain/retry": async () => ({ ok: true, advanced: false, message: null }) });
  const a = ui.mount(same, CLOCK);
  await settle();
  assert.equal(seen.length, 0, "not on the first read");
  await click(button(a.host, /^Check again now$/));
  assert.equal(seen.length, 0, "nothing moved: nothing said");
  a.unmount();
  const moved = fakeApi([withSetup(before), withSetup(after)], { "/api/v1/sending-domain/retry": async () => ({ ok: true, advanced: true, message: null }) });
  const b = ui.mount(moved, CLOCK);
  await settle();
  await click(button(b.host, /^Check again now$/));
  assert.equal(seen.length, 1, "it moved: the page is told once");
  b.unmount();
  window.removeEventListener("spark:sending-domain-changed", hear);
});

test("C on screen: a problem step, the amber headline, Try again now", async () => {
  const setup = setupOf({ state: "retrying", current: 2, last_checked_at: iso(2026, 11, 17, 14, 34), steps: { 1: DONE12[1], 2: { state: "problem", waiting_on: "us", retrying: true, tries: 3, since: iso(2026, 11, 17, 14, 14), limit_at: iso(2026, 11, 17, 16, 14) } } });
  const api = fakeApi([withSetup(setup)], { "/api/v1/sending-domain/retry": async () => ({ ok: true, advanced: false, message: null }) });
  const { host, unmount } = ui.mount(api, CLOCK);
  await settle();
  const h = tour(host, "sending-domain-headline");
  assert.equal(h.textContent, "Step 2 of 5 didn't work yet. We're retrying.");
  assert.match(h.className, /text-amber-800/);
  assert.equal(tour(host, "sending-domain-steps").querySelectorAll("li")[1].getAttribute("data-mark"), "prob");
  assert.deepEqual(labels(host), ["Try again now"]);
  assert.match(host.textContent, /Last tried 2:34 PM/);
  await click(button(host, /^Try again now$/));
  assert.equal(posted(api, "/api/v1/sending-domain/retry").length, 1);
  unmount();
});

test("E on screen: taking longer than it should, the ticket's number, Check again now and See the ticket", async () => {
  const setup = setupOf({
    state: "stuck", current: 3, last_checked_at: iso(2026, 11, 17, 13, 50), ticket: { id: "7F3A2C1B-0000-4000-8000-000000000001", ref: "7F3A2C1B", opened_at: iso(2026, 11, 14, 11, 23), step: 3 },
    steps: { 1: { state: "done", done_at: iso(2026, 11, 2, 9, 45) }, 2: { state: "done", done_at: iso(2026, 11, 2, 9, 46) }, 3: { state: "problem", waiting_on: "team", since: iso(2026, 11, 13, 11, 23) } },
  });
  const { host, unmount } = ui.mount(fakeApi([withSetup(setup)]), CLOCK);
  await settle();
  const note = tour(host, "sending-domain-note");
  assert.equal(note.textContent, "This is taking longer than it should. We opened support ticket #7F3A2C1B for you on Nov 14 at 11:23 AM. You don't need to do anything.");
  assert.equal(note.querySelector("b").textContent.trim(), "This is taking longer than it should.");
  assert.equal(tour(host, "sending-domain-headline").textContent, "Step 3 of 5: waiting on our team for 4 days");
  assert.deepEqual(labels(host), ["Check again now", "See the ticket"]);
  assert.equal(tour(host, "sending-domain-ticket").getAttribute("href"), "/app/consulting/requests");
  assert.match(button(host, /^Check again now$/).className, /bg-\[#EF6C33\]/, "Check again now is the main button here");
  unmount();
});

test("the owner's caveat on screen: an automatic setup shows the suggested names, each editable, and ONE confirm sends exactly the names typed", async () => {
  const pending = setupOf({ state: "setting_up", current: 1, auto_setup: true, names_pending: true, steps: { 1: { state: "working", waiting_on: "us" } } });
  const confirmed = setupOf({ state: "setting_up", current: 1, auto_setup: true, names_pending: false, steps: { 1: { state: "working", waiting_on: "us" } } });
  confirmed.steps[3].addresses = ["dana", "sales", "dreyes"].map((l) => ({ address: `${l}@acmeplumbing.net`, made: false }));
  const api = fakeApi([withSetup(pending), withSetup(confirmed)], { "/api/v1/sending-domain/mailbox-names": async () => ({ ok: true }) });
  const { host, unmount } = ui.mount(api, CLOCK);
  await settle();
  assert.equal(tour(host, "sending-domain-note").textContent, "Your Leads plan includes this. We're setting it up for you. One thing for you: confirm your sending mailbox names.");
  const form = tour(host, "sending-domain-names");
  assert.match(form.textContent, /Your sending mailboxes \(change any of them\)/);
  const inputs = [...form.querySelectorAll("input")];
  assert.deepEqual(inputs.map((i) => i.value), ["dana", "dana.reyes", "dreyes"], "prefilled with the suggestions");
  assert.deepEqual(inputs.map((i) => i.getAttribute("aria-label")), ["Sending mailbox 1", "Sending mailbox 2", "Sending mailbox 3"]);
  assert.equal([...form.querySelectorAll("span")].filter((s) => s.textContent === "@acmeplumbing.net").length, 3);
  assert.equal(posted(api, "/api/v1/sending-domain/mailbox-names").length, 0, "nothing is sent until the owner confirms");
  await setValue(inputs[1], "Sales!");
  assert.equal(form.querySelectorAll("input")[1].value, "Sales", "only letters, numbers, dots, dashes and underscores can be typed");
  await click(button(form, /^OK, use these names$/));
  assert.deepEqual(posted(api, "/api/v1/sending-domain/mailbox-names"), [["POST", "/api/v1/sending-domain/mailbox-names", { mailbox_names: ["dana", "sales", "dreyes"] }]]);
  assert.equal(tour(host, "sending-domain-names"), null, "confirmed: the form is gone");
  assert.equal(tour(host, "sending-domain-note").textContent, "Your Leads plan includes this. We're setting it up for you; there is nothing to press.");
  assert.match(tour(host, "sending-domain-steps").textContent, /dana@, sales@, dreyes@/);
  unmount();
  // an empty name cannot be confirmed; a refusal shows the server's sentence and keeps the form
  const bad = fakeApi([withSetup(pending)], { "/api/v1/sending-domain/mailbox-names": async () => { throw refuse(400, { ok: false, message: "Mailbox names are letters, numbers, dots or dashes (40 at most), 3 of them, each different." }); } });
  const m = ui.mount(bad, CLOCK);
  await settle();
  const f2 = tour(m.host, "sending-domain-names");
  await setValue(f2.querySelectorAll("input")[0], "");
  assert.equal(button(f2, /^OK, use these names$/).disabled, true);
  await setValue(f2.querySelectorAll("input")[0], "dreyes");
  await click(button(f2, /^OK, use these names$/));
  assert.match(tour(m.host, "sending-domain-names").textContent, /each different\./);
  m.unmount();
});

test("G on screen: ready to send, the two rows, Send them again, and each mailbox's day in its own box", async () => {
  const setup = setupOf({ state: "waiting_owner", current: 5, made: ACME, steps: { ...DONE12, 3: { state: "done" }, 4: { state: "done", done_at: iso(2026, 11, 17, 14, 42) }, 5: { state: "waiting", waiting_on: "you", confirmed: 0, total: 3, sent_at: iso(2026, 11, 17, 14, 42) } } });
  const boxes = ACME.map((a) => ({ address: a, cap_today: 20, sent_today: 0, sending_day: 1, ramping: true, status: "active" }));
  const api = fakeApi([withSetup(setup, { domain: { domain: "acmeplumbing.net", status: "active" }, mailboxes: boxes, send_capacity: 60 })], {
    "/api/v1/sending-domain/resend-confirmation": async () => ({ ok: true, sent: 3, message: "Sent 3 confirmation emails to dana@acmeplumbing.com." }),
  });
  const { host, unmount } = ui.mount(api, CLOCK);
  await settle();
  const h = tour(host, "sending-domain-headline");
  assert.equal(h.textContent, "Ready to send. One thing left for you.");
  assert.match(h.className, /text-emerald-700/);
  const rows = [...tour(host, "sending-domain-steps").querySelectorAll("li")];
  assert.equal(rows.length, 2);
  assert.match(rows[0].textContent, /^Domain, email records, email and 3 mailboxesDone Nov 17, 2:42 PM$/);
  assert.match(rows[1].textContent, /^Replies forwarded to dana@acmeplumbing\.comWaiting on youWe sent 3 confirmation emails to dana@acmeplumbing\.com on Nov 17 at 2:42 PM, one for each mailbox\. Click the link in each so replies reach you\. Until then replies stay in the sending mailbox\. Confirmed so far: 0 of 3\.$/);
  assert.deepEqual(labels(host), ["Send them again", "Check again now"]);
  const days = tour(host, "sending-domain-mailbox-days");
  assert.match(days.textContent, /^Sends left today across your mailboxes: 60\./);
  assert.equal(days.querySelectorAll("[data-mailbox]").length, 3);
  assert.match(days.textContent, /dana@acmeplumbing\.netDay 1 of warming up: 0 of 20 sent today/);
  await click(button(host, /^Send them again$/));
  assert.deepEqual(posted(api, "/api/v1/sending-domain/resend-confirmation"), [["POST", "/api/v1/sending-domain/resend-confirmation", {}]]);
  assert.match(host.textContent, /Sent 3 confirmation emails to dana@acmeplumbing\.com\./);
  unmount();
  // 19 Nov 2026 (found clicking): after Send them again the step still said "We sent ... on <the first time>". The card
  // now reads itself again after a send that went out, so the step says when they were really sent. RED before.
  const resent = setupOf({ state: "waiting_owner", current: 5, made: ACME, steps: { ...DONE12, 3: { state: "done" }, 4: { state: "done", done_at: iso(2026, 11, 17, 14, 42) }, 5: { state: "waiting", waiting_on: "you", confirmed: 0, total: 3, sent_at: iso(2026, 11, 17, 15, 30) } } });
  const api2 = fakeApi([withSetup(setup, { domain: { domain: "acmeplumbing.net", status: "active" }, mailboxes: boxes, send_capacity: 60 }), withSetup(resent, { domain: { domain: "acmeplumbing.net", status: "active" }, mailboxes: boxes, send_capacity: 60 })], {
    "/api/v1/sending-domain/resend-confirmation": async () => ({ ok: true, sent: 3, message: "Sent 3 confirmation emails to dana@acmeplumbing.com." }),
  });
  const m2 = ui.mount(api2, CLOCK);
  await settle();
  await click(button(m2.host, /^Send them again$/));
  assert.equal(api2.calls.filter((c) => c[0] === "GET").length, 2, "the card reads itself again after a send");
  assert.match(tour(m2.host, "sending-domain-steps").textContent, /We sent 3 confirmation emails to dana@acmeplumbing\.com on Nov 17 at 3:30 PM/);
  assert.match(m2.host.textContent, /Sent 3 confirmation emails to dana@acmeplumbing\.com\./, "the answer stays on screen after the read");
  m2.unmount();
});

test("H on screen: Ready to send, one line, each mailbox's day in the same box; no steps and no buttons", async () => {
  const setup = setupOf({ state: "ready", current: null, made: ACME, steps: { ...DONE12, 3: { state: "done" }, 4: { state: "done", done_at: iso(2026, 11, 16, 14, 42) }, 5: { state: "done" } } });
  const boxes = ACME.map((a) => ({ address: a, cap_today: 25, sent_today: 3, sending_day: 2, ramping: true, status: "active" }));
  const { host, unmount } = ui.mount(fakeApi([withSetup(setup, { domain: { domain: "acmeplumbing.net", status: "active" }, mailboxes: boxes, send_capacity: 68 })]), CLOCK);
  await settle();
  assert.equal(tour(host, "sending-domain-headline").textContent, "Ready to send");
  const box = tour(host, "sending-domain-ready");
  assert.match(box.textContent, /Set up Nov 16\. Replies go to dana@acmeplumbing\.com\. Sends left today across your mailboxes: 68\./);
  assert.equal(box.querySelectorAll("[data-mailbox]").length, 3, "in the same box");
  assert.match(box.textContent, /Day 2 of warming up: 3 of 25 sent today/);
  assert.equal(tour(host, "sending-domain-steps"), null);
  assert.equal(tour(host, "sending-domain-mailbox-days"), null);
  assert.deepEqual(labels(host), []);
  unmount();
});

test("I on screen: a stopped setup never shows OK, set up or Pick your own; the red note, where it stopped, See the ticket", async () => {
  const setup = setupOf({ state: "stopped", current: 3, stopped_at: iso(2026, 11, 16, 10, 0), ticket: { id: "x", ref: "7F3A2C1B", opened_at: iso(2026, 11, 2, 14, 14), step: 3 }, steps: { ...DONE12, 3: { state: "stopped" } } });
  const api = fakeApi([withSetup(setup, { domain: { domain: "acmeplumbing.net", status: "failed" } })], {});
  const { host, unmount } = ui.mount(api, CLOCK);
  await settle();
  const note = tour(host, "sending-domain-note");
  assert.equal(note.textContent, "Setup stopped. We could not finish acmeplumbing.net. Support ticket #7F3A2C1B is open and our team will contact you. Nothing more was charged.");
  assert.match(note.className, /border-red-200/);
  const h = tour(host, "sending-domain-headline");
  assert.equal(h.textContent, "Stopped at step 3 of 5 on Nov 16");
  assert.match(h.className, /text-red-700/);
  assert.deepEqual(labels(host), ["See the ticket"]);
  assert.equal(tour(host, "sending-domain-ok"), null);
  assert.equal(tour(host, "sending-domain-quote"), null, "the We'll set up box is not there at all");
  assert.equal(tour(host, "sending-domain-pick"), null);
  assert.equal(api.calls.filter((c) => c[0] === "POST").length, 0, "no quote is even asked for");
  unmount();
});

test("J on screen: a status that cannot be read says so, with Check again; nothing else is offered", async () => {
  const api = fakeApi([{ ...BASE, status_unknown: true }, withSetup(setupOf({ state: "setting_up", current: 1, steps: { 1: { state: "working", waiting_on: "us" } } }))], {});
  const { host, unmount } = ui.mount(api, CLOCK);
  await settle();
  assert.equal(tour(host, "sending-domain-unknown").textContent, "We can't read your sending domain's status right now. Nothing is lost and nothing was bought. Try again in a minute.");
  assert.deepEqual(labels(host), ["Check again"]);
  assert.equal(api.calls.filter((c) => c[0] === "POST").length, 0, "no quote, so nothing could be set up twice");
  await click(button(host, /^Check again$/));
  assert.equal(tour(host, "sending-domain-unknown"), null);
  assert.equal(tour(host, "sending-domain-headline").textContent, "Setting up: step 1 of 5");
  unmount();
});

const QUOTE = { ok: true, quote: { domain: "acmeplumbing.net", first_year_cents: 1499, renewal_cents: 1799 }, domain: "acmeplumbing.net", mailboxes: ACME, free_email: null, message: null };

test("L on screen (unchanged): We'll set up, the names, OK, set up <domain>, Pick your own; OK sends the domain and the names", async () => {
  const done = withSetup(setupOf({ state: "waiting_team", current: 3, steps: { ...DONE12, 3: { state: "waiting", waiting_on: "team", since: iso(2026, 11, 17, 15, 0) } } }));
  const api = fakeApi([BASE, done], {
    "/api/v1/sending-domain/quote": async () => QUOTE,
    "/api/v1/sending-domain/confirm": async () => ({ ok: true, domain: "acmeplumbing.net", status: "needs_mail_order", message: null }),
  });
  const { host, unmount } = ui.mount(api, CLOCK);
  await settle();
  assert.match(host.textContent, /We'll set upacmeplumbing\.netYour sending mailboxes \(change any of them\)/);
  assert.deepEqual([...host.querySelectorAll("input")].map((i) => i.value), ["dana", "dana.reyes", "dreyes"]);
  assert.deepEqual(labels(host), ["OK, set up acmeplumbing.net", "Pick your own sending domain"]);
  await click(button(host, /^OK, set up acmeplumbing\.net$/));
  assert.deepEqual(posted(api, "/api/v1/sending-domain/confirm"), [["POST", "/api/v1/sending-domain/confirm", { domain: "acmeplumbing.net", mailbox_names: ["dana", "dana.reyes", "dreyes"] }]]);
  assert.equal(tour(host, "sending-domain-headline").textContent, "Setting up: step 3 of 5. Waiting on our team, not on you.", "straight to the steps: no vague 'is yours' line");
  assert.doesNotMatch(host.textContent, /is yours/);
  unmount();
});

test("K on screen: our side could not start it: the ticket's number under the domain and Try again; an owner's refusal keeps Look again", async () => {
  let n = 0;
  const api = fakeApi([BASE], {
    "/api/v1/sending-domain/quote": async () => QUOTE,
    "/api/v1/sending-domain/confirm": async () => { n += 1; throw refuse(409, { ok: false, our_side: true, ticket_ref: "91C0D2AA", message: "We couldn't finish this on our side, so nothing was bought. We opened support ticket #91C0D2AA so our team fixes it. You can try again." }); },
  });
  const { host, unmount } = ui.mount(api, CLOCK);
  await settle();
  await click(button(host, /^OK, set up acmeplumbing\.net$/));
  assert.equal(tour(host, "sending-domain-our-side").textContent, "We couldn't finish this on our side, so nothing was bought. We opened support ticket #91C0D2AA so our team fixes it. You can try again.");
  assert.match(host.textContent, /We'll set upacmeplumbing\.net/);
  assert.deepEqual(labels(host), ["Try again", "Pick your own sending domain"]);
  assert.equal(host.querySelectorAll("input").length, 0, "the mockup's K shows the notice and Try again only");
  await click(button(host, /^Try again$/));
  assert.equal(n, 2, "Try again presses the same OK");
  assert.deepEqual(posted(api, "/api/v1/sending-domain/confirm")[1][2], { domain: "acmeplumbing.net", mailbox_names: ["dana", "dana.reyes", "dreyes"] }, "with the names the owner had");
  unmount();
  const cap = fakeApi([BASE], {
    "/api/v1/sending-domain/quote": async () => QUOTE,
    "/api/v1/sending-domain/confirm": async () => { throw refuse(409, { ok: false, our_side: false, message: "acmeplumbing.net is over $19.99 a year." }); },
  });
  const m = ui.mount(cap, CLOCK);
  await settle();
  await click(button(m.host, /^OK, set up acmeplumbing\.net$/));
  assert.match(m.host.textContent, /acmeplumbing\.net is over \$19\.99 a year\./);
  assert.ok(button(m.host, /^Look again$/));
  assert.equal(button(m.host, /^Try again$/), undefined);
  m.unmount();
});

test("no Leads, and no website: the card says so and offers nothing to press (unchanged)", async () => {
  const none = ui.mount(fakeApi([{ ...BASE, has_leads: false, plan_label: null, mailbox_count: 0, message: "A sending domain comes with SPARK Leads. Add Leads on Plan & Pricing to get one." }]), CLOCK);
  await settle();
  assert.match(none.host.textContent, /A sending domain comes with SPARK Leads\. Add Leads on Plan & Pricing to get one\./);
  assert.deepEqual(labels(none.host), []);
  none.unmount();
  const site = ui.mount(fakeApi([{ ...BASE, business_domain: null, message: "Add your website on Settings -> Your business first. Your sending domain is made from its name." }]), CLOCK);
  await settle();
  assert.match(site.host.textContent, /Add your website on Settings -> Your business first\./);
  assert.equal(tour(site.host, "sending-domain-ok"), null);
  site.unmount();
});

test("the card's wiring: the new doors under /api/v1, the tour hooks the walkthrough points at, and the purchase trigger on the SPARK plan page", () => {
  const card = read("src/components/spark/SendingDomainCard.tsx");
  for (const p of ["retry", "mailbox-names", "resend-confirmation"]) assert.match(card, new RegExp(`"/api/v1/sending-domain/${p}"`));
  assert.match(card, /"\/api\/v1\/sending-domain\/retry", \{\}\)/, "the retry never carries a domain");
  for (const hook of ["sending-domain-card", "sending-domain-ready", "sending-domain-steps", "sending-domain-retry", "sending-domain-mailboxes", "sending-domain-ok", "sending-domain-pick", "sending-domain-names"]) assert.match(card, new RegExp(`data-tour="${hook}"|"${hook}"`), hook);
  const journey = read("src/journeys/leadgenSetupJourney.ts");
  assert.match(journey, /\[data-tour="sending-domain-steps"\]/);
  assert.match(journey, /\[data-tour="sending-domain-retry"\]/);
  assert.match(journey, /it never buys anything/);
  const howto = read("src/help/howto/set-up-lead-gen.ts");
  assert.doesNotMatch(howto, /Success!|48 hours/);
  for (const words of ["Sending domain registered, Email records set, Email turned on for the domain, Sending mailboxes made", "Check again now", "Send them again", "OK, use these names", "Why is my sending domain still setting up?", "Leads sets this up for you"]) assert.ok(howto.includes(words), words);
  const usage = read("src/pages/spark/SparkUsagePage.tsx");
  assert.match(usage, /if \(!choice\.free && lgTierObj\?\.key\) \{\s*try \{ await post\("\/api\/v1\/sending-domain\/start", \{\}\); \}/, "a Leads package on a plan change that went through asks the server to start the setup");
  assert.ok(usage.indexOf('if (r.mode === "checkout" && r.url)') < usage.indexOf("/api/v1/sending-domain/start"), "never before the plan change is done");
});
