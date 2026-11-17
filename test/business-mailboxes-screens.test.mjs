// test/business-mailboxes-screens.test.mjs - the business mailbox screens, built 16 Nov 2026 to
// knowledge-base/walks/MOCKUP_BUSINESS_MAILBOXES_2026-11-10.html on its Recommended answers (item 7.7):
//   screens 1-3  Digital Presence (ARION) > Hosting > Mailboxes (arion/pages/hosting/HostingMailboxes.tsx):
//                the list, Add mailbox, the password once, the refusals linked to Plan & Pricing > Add-ons
//                (the add-on purchase flow, item 3.8), the Email records card and Switch my mail here
//   screen 4     Platform admin > Mailboxes waiting (pages/admin/MailboxesWaitingPage.tsx), founder only
//   question 5   Recommended: the IT add-on line is dropped
// The screens run in React (jsdom) on a fake arion-api; the menu, route and help wiring are read from source.
// Mutation-checked when written (each turned this file red, then was put back): see the list at the end.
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

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/app/services/arion_mailboxes", virtualConsole: new VirtualConsole() });
const SET = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "Node", "Event", "MouseEvent", "localStorage", "sessionStorage", "getComputedStyle", "location", "history"];
const saved = {};
for (const k of SET) { saved[k] = globalThis[k]; globalThis[k] = k === "window" ? dom.window : dom.window[k]; }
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
        import { MailboxesScreen } from "./src/arion/pages/hosting/HostingMailboxes.tsx";
        import { MailboxesWaitingScreen } from "./src/pages/admin/MailboxesWaitingPage.tsx";
        export * as lib from "./src/lib/mailboxesApi.ts";
        export { act };
        function mountOf(el) {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(MemoryRouter, null, el)); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
        export const mount = (api, comingSoon = false) => mountOf(createElement(MailboxesScreen, { api, comingSoon }));
        export const mountWaiting = (api) => mountOf(createElement(MailboxesWaitingScreen, { api }));
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": JSON.stringify({ VITE_ARION_API_BASE_URL: "http://arion.test" }) },
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mailboxes-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => {
  dom.window.close();
  globalThis.MessageChannel = NodeMessageChannel;
  for (const k of SET) globalThis[k] = saved[k];
});

const settle = async (n = 10) => { for (let i = 0; i < n; i++) await ui.act(async () => { await new Promise((r) => setTimeout(r, 0)); }); };
const click = async (el) => { assert.ok(el, "the control is on the screen"); await ui.act(async () => { el.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })); }); await settle(); };
const byText = (root, sel, re) => [...root.querySelectorAll(sel)].find((e) => re.test(e.textContent));
const tid = (root, id) => root.querySelector(`[data-testid="${id}"]`);
async function setValue(el, value) {
  await ui.act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value").set.call(el, value);
    el.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  });
  await settle();
}

const ALLOW = (o = {}) => ({ known: true, tier: "pro", domain_right: true, included: 3, with_domain: 0, extras: 0, total: 3, used: 2, left: 1, extra_price_cents: 500, domain_addon_price_cents: 999, ...o });
const ROWS = [
  { kind: "MX", type: "MX", name: "@", value: "5 mx1.hostinger.com, 10 mx2.hostinger.com", status: "waiting_ok" },
  { kind: "TXT (SPF)", type: "TXT", name: "@", value: "v=spf1 include:_spf.google.com include:_spf.mail.hostinger.com ~all", status: "to_update" },
  { kind: "CNAME (DKIM)", type: "CNAME", name: "hostingermail-a._domainkey", value: "hostingermail-a.dkim.mail.hostinger.com", status: "to_add" },
  { kind: "TXT (DMARC)", type: "TXT", name: "_dmarc", value: "v=DMARC1; p=quarantine", status: "kept" },
];
const ANSWER = (o = {}) => ({
  domain: "acmeplumbing.com",
  allowance: ALLOW(),
  limits: { storage_gb: 10, sends_per_day: 1000, sentence: "Each mailbox holds 10 GB and sends up to 1,000 emails a day.", plan_name: "Starter", source: "settings" },
  mailboxes: [
    { id: 1, address: "info@acmeplumbing.com", display_name: null, status: "active", paid_by: "included", storage_gb: 10, sends_per_day: 1000, next_step: null, stubbed: false, created_at: "2026-11-16T10:00:00Z" },
    { id: 2, address: "sales@acmeplumbing.com", display_name: null, status: "needs_mail_order", paid_by: "included", storage_gb: null, sends_per_day: null, next_step: "IDA is setting up email for your domain.", stubbed: false, created_at: "2026-11-16T10:05:00Z" },
  ],
  order_state: "active",
  dns: { rows: ROWS, managed_by_ida: true, mail_elsewhere: "Mail for acmeplumbing.com goes somewhere else today (aspmx.l.google.com). Switching it to these mailboxes moves all of that mail here; nothing is changed until you say so.", ready: false },
  provider: "hostinger",
  writes: "live",
  ...o,
});
class Refused extends Error { constructor(message, code) { super(message); this.code = code; } }

function fakeApi(answer = ANSWER(), extra = {}) {
  const calls = [];
  return {
    calls,
    list: async () => { calls.push(["list"]); return answer; },
    make: async (b) => { calls.push(["make", b]); return { ok: true, status: "active", mailbox: { id: 3, address: `${b.localPart}@${b.domain}`, status: "active", paid_by: "included" }, password: "Cs8fK2pQx7LmN0aZrT7!q", password_note: "Shown once. Write it down now: IDA does not keep it. You can set a new one at any time." }; },
    newPassword: async (id) => { calls.push(["password", id]); return { ok: true, password: "CsNEWpassword00007!q", password_note: "Shown once. Write it down now: IDA does not keep it." }; },
    remove: async (id) => { calls.push(["remove", id]); return { ok: true, status: "removed" }; },
    switchMail: async () => { calls.push(["switch"]); return { ok: true, written: 4 }; },
    ...extra,
  };
}

/* ── screen 1: the list ─────────────────────────────────────────────────── */

test("M1 the list is the mockup's: heading, used line, Add mailbox, columns, Ready and IDA is setting this up", async () => {
  const api = fakeApi();
  const { host, unmount } = ui.mount(api);
  await settle();
  assert.match(host.textContent, /Mailboxes on acmeplumbing\.com/);
  assert.equal(tid(host, "mailboxes-used").textContent, "2 of 3 used (ARION Pro)");
  assert.ok(tid(host, "mailboxes-add"));
  const heads = [...tid(host, "mailboxes-table").querySelectorAll("th")].map((t) => t.textContent);
  assert.deepEqual(heads, ["Mailbox", "Status", "Included", ""]);
  const rows = [...host.querySelectorAll('[data-testid="mailbox-row"]')];
  assert.equal(rows.length, 2);
  assert.match(rows[0].textContent, /info@acmeplumbing\.com.*Ready.*In your plan.*New password.*Remove/);
  assert.match(rows[1].textContent, /sales@acmeplumbing\.com.*IDA is setting this up.*In your plan/);
  assert.equal(rows[1].querySelector("button"), null, "a mailbox IDA is setting up has no buttons (the mockup)");
  assert.equal(tid(host, "mailboxes-limits").textContent, "Each mailbox holds 10 GB and sends up to 1,000 emails a day.");
  assert.match(host.textContent, /incoming imap\.hostinger\.com \(port 993\), outgoing smtp\.hostinger\.com \(port 465\)/);
  unmount();
});

test("M2 question 5 (Recommended): no IT add-on line or link anywhere on the screens", () => {
  for (const f of ["src/arion/pages/hosting/HostingMailboxes.tsx", "src/lib/mailboxesApi.ts", "src/help/howto/business-mailboxes.ts"]) {
    assert.doesNotMatch(read(f).split("\n").filter((l) => !/^\s*(\/\/|\*)/.test(l)).join("\n"), /IT add-on|See the IT add-on|IT Solutions/, f);
  }
});

/* ── screen 2: Add mailbox ──────────────────────────────────────────────── */

test("M3 Add mailbox: name @domain, Name people see, Make mailbox sends the domain; the password shows once with Copy", async () => {
  const api = fakeApi();
  const { host, unmount } = ui.mount(api);
  await settle();
  await click(tid(host, "mailboxes-add"));
  const form = tid(host, "mailbox-form");
  assert.match(form.textContent, /Mailbox name.*@acmeplumbing\.com.*Name people see \(optional\)/);
  assert.equal(tid(host, "mailbox-make").disabled, true, "nothing to make without a name");
  await setValue(tid(host, "mailbox-name"), "office");
  await setValue(tid(host, "mailbox-shown"), "Acme Plumbing Office");
  await click(tid(host, "mailbox-make"));
  assert.deepEqual(api.calls.find((c) => c[0] === "make")[1], { domain: "acmeplumbing.com", localPart: "office", displayName: "Acme Plumbing Office" });
  const n = tid(host, "mailbox-notice");
  assert.match(n.textContent, /office@acmeplumbing\.com is ready\./);
  assert.equal(tid(host, "mailbox-password").textContent, "Cs8fK2pQx7LmN0aZrT7!q");
  assert.match(n.textContent, /Shown once\. Write it down now: IDA does not keep it\. You can set a new one at any time\./);
  assert.ok(byText(n, "button", /^Copy$/));
  assert.equal(tid(host, "mailbox-form"), null, "the form closes");
  unmount();
});

test("M4 a full plan: refused at Add mailbox in the server's words, linked to Plan & Pricing > Add-ons", async () => {
  const api = fakeApi(ANSWER({ allowance: ALLOW({ used: 3, left: 0 }) }));
  const { host, unmount } = ui.mount(api);
  await settle();
  await click(tid(host, "mailboxes-add"));
  assert.equal(tid(host, "mailbox-form"), null, "no form to fill when nothing can be made");
  assert.match(tid(host, "mailbox-error").textContent, /^Your plan has 3 mailboxes and all are in use\. Add another for \$5\.00 a month\. Add a mailbox$/);
  assert.equal(tid(host, "mailbox-buy-link").getAttribute("href"), "/app/settings/plan-pricing#addons");
  unmount();
});

test("M5 a refusal from arion-api shows its sentence and the right link (own domain)", async () => {
  const api = fakeApi(ANSWER(), { make: async () => { throw new Refused("A business mailbox needs your own domain. Add your own domain ($9.99 a month); it comes with your first mailbox.", "needs_own_domain"); } });
  const { host, unmount } = ui.mount(api);
  await settle();
  await click(tid(host, "mailboxes-add"));
  await setValue(tid(host, "mailbox-name"), "office");
  await click(tid(host, "mailbox-make"));
  assert.match(tid(host, "mailbox-error").textContent, /needs your own domain.*Add your own domain$/);
  assert.equal(tid(host, "mailbox-buy-link").textContent, "Add your own domain");
  assert.equal(tid(host, "mailbox-buy-link").getAttribute("href"), "/app/settings/plan-pricing#addons");
  unmount();
});

test("M6 a mailbox that waits on IDA says so instead of a password; New password and Remove call the API", async () => {
  const api = fakeApi(ANSWER(), { make: async () => ({ ok: true, status: "needs_mail_order", mailbox: { id: 4, address: "x@acmeplumbing.com" }, next_step: "IDA is setting up email for your domain. Your mailbox is ready as soon as that is done; you do not need to do anything." }) });
  const { host, unmount } = ui.mount(api);
  await settle();
  await click(tid(host, "mailboxes-add"));
  await setValue(tid(host, "mailbox-name"), "x");
  await click(tid(host, "mailbox-make"));
  assert.match(tid(host, "mailbox-notice").textContent, /IDA is setting up email for your domain/);
  assert.equal(tid(host, "mailbox-password"), null);
  await click(tid(host, "mailbox-new-password"));
  assert.deepEqual(api.calls.find((c) => c[0] === "password"), ["password", 1]);
  assert.match(tid(host, "mailbox-notice").textContent, /A new password for info@acmeplumbing\.com\./);
  dom.window.confirm = () => true;
  await click(tid(host, "mailbox-remove"));
  assert.deepEqual(api.calls.find((c) => c[0] === "remove"), ["remove", 1]);
  unmount();
});

/* ── screen 3: Email records ────────────────────────────────────────────── */

test("M7 Email records: the mockup's statuses, mail elsewhere waits for Switch my mail here", async () => {
  const api = fakeApi();
  const { host, unmount } = ui.mount(api);
  await settle();
  assert.match(host.textContent, /Email records for acmeplumbing\.com/);
  const rec = [...tid(host, "mailbox-records").querySelectorAll("tbody tr")].map((tr) => [...tr.querySelectorAll("td")].map((td) => td.textContent));
  assert.deepEqual(rec.map((r) => [r[0], r[3]]), [["MX", "Waiting for your OK"], ["TXT (SPF)", "To update"], ["CNAME (DKIM)", "To add"], ["TXT (DMARC)", "Yours, kept"]]);
  assert.match(tid(host, "mail-elsewhere").textContent, /goes somewhere else today \(aspmx\.l\.google\.com\)/);
  assert.match(host.textContent, /Where IDA looks after your domain, IDA adds these for you\. Otherwise, add them where your domain is managed\./);
  assert.equal(api.calls.some((c) => c[0] === "switch"), false, "nothing moves until the owner says so");
  await click(tid(host, "switch-mail"));
  assert.equal(api.calls.filter((c) => c[0] === "switch").length, 1);
  unmount();
});

test("M8 no own domain yet: Domain & DNS, or Add your own domain when the plan needs one; dry run and coming soon say so", async () => {
  let s = ui.mount(fakeApi(ANSWER({ domain: null, dns: null, mailboxes: [] })));
  await settle();
  assert.match(tid(s.host, "mailbox-no-domain").textContent, /Connect your domain to your website first on Domain & DNS/);
  s.unmount();
  s = ui.mount(fakeApi(ANSWER({ domain: null, dns: null, mailboxes: [], allowance: ALLOW({ tier: "lite", domain_right: false, total: 0, used: 0 }) })));
  await settle();
  assert.equal(tid(s.host, "mailbox-buy-link").textContent, "Add your own domain");
  s.unmount();
  s = ui.mount(fakeApi(ANSWER({ writes: "dry_run" })), true);
  await settle();
  assert.match(tid(s.host, "mailboxes-writes-note").textContent, /switched off for now/);
  assert.match(s.host.textContent, /Business mailboxes: Coming Soon/);
  s.unmount();
});

/* ── screen 4: IDA staff ────────────────────────────────────────────────── */

test("M9 Mailboxes waiting: Business, Mailbox, What IA does in hPanel, Try again; a finished one leaves the list", async () => {
  let rows = [
    { id: 7, business_id: "t1", business: "Acme Plumbing", address: "sales@acmeplumbing.com", status: "needs_mail_order", step: "Buy Hostinger Email (Business Starter) for this domain in IA's Hostinger account (hPanel) and finish its setup, then press Try again.", created_at: "" },
    { id: 8, business_id: "t2", business: "Summit Lawn Care", address: "info@summitlawn.com", status: "needs_more_seats", step: "Every seat in this domain's Hostinger Email order is used: add a seat in IA's hPanel, then press Try again.", created_at: "" },
  ];
  const calls = [];
  const api = {
    waiting: async () => rows,
    staffRetry: async (id) => { calls.push(id); if (id === 7) { rows = rows.filter((r) => r.id !== 7); return { ok: true, status: "active", note: "The mailbox is ready. Its owner sets its password with New password on their Mailboxes page." }; } return { ok: true, status: "needs_more_seats" }; },
  };
  const { host, unmount } = ui.mountWaiting(api);
  await settle();
  const heads = [...tid(host, "mailboxes-waiting-table").querySelectorAll("th")].map((t) => t.textContent);
  // 17 Nov 2026: Waiting since joined the columns (state M of MOCKUP_COLD_SENDER_CARD_2026-11-17; test/mailboxes-waiting.test.mjs).
  assert.match(heads.join(" / "), /^Business \/ Mailbox \/ Waiting since \/ What (IA|IDA) does in hPanel \/ $/);
  let trs = [...host.querySelectorAll('[data-testid="mailbox-waiting-row"]')];
  assert.match(trs[0].textContent, /Acme Plumbing.*sales@acmeplumbing\.com.*Buy Hostinger Email \(Business Starter\).*Try again/);
  await click(byText(trs[1], "button", /Try again/));
  assert.match(trs[1].textContent, /Still waiting: the step in hPanel is not done yet\./);
  await click(byText(trs[0], "button", /Try again/));
  trs = [...host.querySelectorAll('[data-testid="mailbox-waiting-row"]')];
  assert.equal(trs.length, 1);
  assert.match(tid(host, "mailboxes-waiting-done").textContent, /sales@acmeplumbing\.com: The mailbox is ready\. Its owner sets its password/);
  assert.doesNotMatch(host.textContent, /Cs[A-Za-z0-9]{18}7!q/, "staff never see a password");
  unmount();
});

/* ── the wiring ─────────────────────────────────────────────────────────── */

test("M10 menu, route, page title, staff route and tile, help: all point at the one page", () => {
  const nav = read("src/components/SubNav.tsx");
  const hosting = nav.slice(nav.indexOf('label: "Hosting"'), nav.indexOf('label: "Website Analytics"'));
  assert.match(hosting, /\{ key: "arion_mailboxes", label: "Mailboxes", route: "\/app\/services\/arion_mailboxes" \}/, "Digital Presence > Hosting > Mailboxes");
  assert.match(read("src/pages/ServiceRouter.tsx"), /case 'arion_mailboxes': arionPage = <HostingMailboxes status=\{status\} \/>; break;/);
  assert.match(read("src/arion/ArionPageWrapper.tsx"), /arion_mailboxes: \{ section: 'Hosting', page: 'Mailboxes' \}/);
  assert.match(read("src/config/serviceCatalog.ts"), /key: 'arion_mailboxes', displayName: 'Mailboxes'/);
  const keys = JSON.parse(read("test/fixtures/feature-keys.json"));
  assert.ok((Array.isArray(keys) ? keys : keys.keys).includes("arion_mailboxes"), "the menu key is the catalog's row");
  const app = read("src/App.tsx");
  assert.match(app, /<Route path="admin\/mailboxes-waiting" element=\{<RequireFounderRoute \/>\}>\s*<Route\s+index\s+element=\{\s*<Suspense fallback=\{<AdminRouteLoading \/>\}>\s*<MailboxesWaitingPageAdmin \/>/);
  assert.match(read("src/pages/PlatformAdminPage.tsx"), /to="\/app\/admin\/mailboxes-waiting"[\s\S]{0,400}Mailboxes waiting/);
  assert.match(read("src/journeys/content/arionPages.ts"), /arion_mailboxes: \{/);
  assert.match(read("src/help/topics.ts"), /businessMailboxes/);
  const idx = JSON.parse(read("src/help/helpIndex.json"));
  assert.ok(idx.entries.some((e) => e.id === "arion_mailboxes" && e.tourStep === "arion.arion_mailboxes"), "the help index was rebuilt");
});

test("M11 one purchase flow: the refusal links go to Plan & Pricing > Add-ons, never a checkout of their own", () => {
  assert.deepEqual(ui.lib.refusalLink("needs_extra_mailbox"), { label: "Add a mailbox", href: "/app/settings/plan-pricing#addons" });
  assert.deepEqual(ui.lib.refusalLink("needs_own_domain"), { label: "Add your own domain", href: "/app/settings/plan-pricing#addons" });
  assert.equal(ui.lib.refusalLink("taken"), null);
  const page = read("src/arion/pages/hosting/HostingMailboxes.tsx") + read("src/lib/mailboxesApi.ts");
  assert.doesNotMatch(page, /\/addons\/(quote|buy)|checkout|stripe/i, "no second purchase flow");
});

test("M12 words: the refusal mirrors arion-api's sentence; no dashes, tenant or credits on screen", () => {
  assert.equal(ui.lib.addRefusal(ALLOW({ used: 1, total: 1 })).message, "Your plan has 1 mailbox and all are in use. Add another for $5.00 a month.");
  assert.equal(ui.lib.addRefusal(ALLOW({ used: 2 })), null);
  assert.equal(ui.lib.addRefusal({ ...ALLOW(), known: false }), null, "an unread plan is left to the server");
  assert.equal(ui.lib.usedLine(ALLOW({ tier: "lite", used: 0, total: 1 })), "0 of 1 used (ARION Free)");
  assert.equal(ui.lib.includedWords({ paid_by: "extra" }, ALLOW()), "Extra, $5.00 a month");
  assert.equal(ui.lib.includedWords({ paid_by: "custom_domain" }, ALLOW()), "With your own domain");
  const err = ui.lib.mailboxErrorFrom(Object.assign(new Error("needs_extra_mailbox"), {}));
  assert.equal(err.message, "needs_extra_mailbox");
  for (const f of ["src/arion/pages/hosting/HostingMailboxes.tsx", "src/lib/mailboxesApi.ts", "src/pages/admin/MailboxesWaitingPage.tsx", "src/help/howto/business-mailboxes.ts"]) {
    const code = read(f).split("\n").filter((l) => !/^\s*(\/\/|\*)/.test(l)).join("\n");
    assert.doesNotMatch(code, /—|–|\btenant\b|credits/i, f);
  }
});

// MUTATIONS (16 Nov 2026, each made this file red, then was put back):
//   refusalLink("needs_extra_mailbox") href -> "/app/settings/plan-pricing"   M4, M11
//   addRefusal `a.used >= a.total` -> `a.used > a.total`                       M4, M12
//   a waiting row given New password / Remove (status check removed)            M1
//   the limits sentence given back "Need more space? Our IT add-on ..."         M2
//   Make mailbox without the domain in the body                                 M3
//   Switch my mail here called on load                                          M7
