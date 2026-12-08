// test/stella-free.test.mjs - STELLA Free in the Portal (Brandon approved the mockup 12 Nov 2026:
// "3&4 are approved", 3 = STELLA Free; knowledge-base/scopes-and-research/SCOPE_STELLA_FREE_2026-11-13.md,
// mockup walks/MOCKUP_STELLA_FREE_2026-11-13.html, artifact JzZmRycwaMyhhRcKzd3zhu).
//
//   P  the pure words and amounts (lib/stellaPlans.ts, signupCart, tierLabels)
//   S  the sign-up STELLA step, rendered in React (jsdom) at /pricing?platform=stella with only fetch
//      faked (as test/spark-plans-picker.test.mjs), and clicked: Free first, STELLA's own words (never
//      the OLIVER Payments pitch or See fees), Start STELLA Free with no card, a paid plan's total
//   C  Plan & Pricing > Your products > STELLA (the three card states, the em dash gone)
//   L  the locks: Accounting's Journal Entries and Audit Log tabs, Transactions > Recurring, the Bank
//      page's Free panel and the Stripe card's lock line, the Dashboard and Overview lock lines, the
//      Free setup step, Reports opening in place when Insights is locked
//   W  every new string: no em dash, never "tenant" or "credits"
//
// Mutation-checked (13 Nov 2026): putting the Payments pitch back on the STELLA Free card turns S1
// red; sending STELLA Free as plan "standard" turns S2 red; dropping the PlanWall from the Journal tab
// turns L1 red; a Free setup step that still says "Connect your bank and card" turns L4 red; letting
// the locked Stripe card call the API turns L3 red. Red on the base (feat/spark-plans-1112 5f0a201e):
// lib/stellaPlans.ts and the STELLA picker do not exist there, the step drew the old four cards with
// "Every STELLA plan includes ... today" and the card text had an em dash.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM, VirtualConsole } from "jsdom";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import {
  stellaPlanTotal, stellaCardPrice, stellaFreeBankLine, stellaMoveToFreeConfirm, stellaMovedSentence, stellaPickWords,
  stellaBanksConnected, stellaLockLine, STELLA_CARD_DESC, STELLA_FREE_BUTTON, STELLA_FREE_NOTE, STELLA_SIGNUP_SUB,
} from "../src/lib/stellaPlans.ts";
import { isFreeCartItem, isFreePlanItem, bundleDiscountPercent } from "../src/lib/signupCart.ts";
import { tierDisplayName, planDisplayName } from "../src/lib/tierLabels.ts";
import { stellaSetupSteps } from "../src/pages/stella/stellaSetupSteps.ts";
import { stellaNeedsYou, needsSummary } from "../src/pages/stella/stellaDashboard.ts";
import { SERVICE_CATALOG } from "../src/config/serviceCatalog.ts";

const ROOT = new URL("../", import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, ROOT), "utf8").replace(/\r\n/g, "\n");
const esbuild = createRequire(new URL("package.json", ROOT))("esbuild");
const EM = String.fromCharCode(0x2014);

// The catalog as oliver-api serves it (STELLA Free first; prices live in Stripe).
const env = (m, y) => ({ monthly_usd: m, annual_usd: y, annual_per_month_usd: y == null ? null : Math.round(y / 12 * 100) / 100, annual_savings_pct: 10 });
const STELLA_CATALOG = {
  product: "stella",
  plans: [
    {
      key: "lite", name: "Free", free: true, product: "stella", pricing: env(0, 0), monthly_usd: 0,
      description: "Real books for a small business. Bring your bank data in by importing a statement.",
      features: ["Import bank and card statements (CSV, OFX, PDF)", "Inbox that learns your categories", "Transactions, chart of accounts, vendors with W-9",
        "Receipts, mileage, bills, personal card tracking", "P&L, Balance Sheet, Cash Flow, Sales Tax, 1099", "Accountant pack, Excel and CSV export"],
      not_included: ["Automatic bank sync: $9.99 a month add-on, after sign-up"],
    },
    {
      key: "standard", name: "Standard", product: "stella", pricing: env(49.99, 539.89), monthly_usd: 49.99,
      description: "Books that keep themselves up to date, next to your jobs.", lead: "Everything in Free, plus",
      features: ["Automatic bank and card sync", "Paid OLIVER invoices and Stripe payouts land by themselves", "Recurring and journal entries, period close",
        "Assets and budgets", "Unit Economics: margin per job and customer", "Custom reports, dashboards, scheduled reports", "Insights Trends"],
    },
    {
      key: "pro", name: "Pro", product: "stella", pricing: env(99.99, 1079.89), monthly_usd: 99.99,
      description: "Deeper reporting and a place for every document.", lead: "Everything in Standard, plus",
      features: ["Document Library", "Insights Intelligence"], coming_soon: ["More bank logins", "AI bookkeeper agent, $10 a month"],
    },
    {
      key: "business", name: "Business", product: "stella", pricing: env(199.99, 2159.89), monthly_usd: 199.99,
      description: "For a business with a bookkeeper and more than one location.", lead: "Everything in Pro, plus",
      features: [], coming_soon: ["AI bookkeeper agent included", "More than one business in one login", "Period-close lockdown"],
    },
  ],
};

/* ── P: the pure parts ───────────────────────────────────────────────────── */

test("P1 the total box: STELLA Free $0 each month and year; a paid plan's monthly and yearly amounts with the yearly note", () => {
  const free = stellaPlanTotal(STELLA_CATALOG.plans, "lite", "monthly");
  assert.deepEqual([free.label, free.free, free.amount, free.cycleWords], ["STELLA Free", true, 0, "Each month"]);
  assert.equal(stellaPlanTotal(STELLA_CATALOG.plans, "lite", "annual").cycleWords, "Each year");
  const pro = stellaPlanTotal(STELLA_CATALOG.plans, "pro", "monthly");
  assert.deepEqual([pro.label, pro.amount, pro.yearlyNote], ["STELLA Pro", 99.99, null]);
  const proY = stellaPlanTotal(STELLA_CATALOG.plans, "pro", "annual");
  assert.equal(proY.amount, 1079.89);
  assert.equal(proY.yearlyNote, "That is $89.99 a month. Monthly would be $99.99 a month.");
  assert.deepEqual(stellaCardPrice(STELLA_CATALOG.plans[0], "annual"), { amount: "$0", per: " forever, no card", billed: "" });
  assert.deepEqual(stellaCardPrice(STELLA_CATALOG.plans[1], "annual"), { amount: "$44.99", per: " a month", billed: "billed yearly, $539.89 a year" });
});

test("P2 the cart: STELLA Free is a free plan (no card, no bundle discount) named STELLA Free", () => {
  assert.equal(isFreeCartItem({ product: "stella", plan: "lite" }), true);
  assert.equal(isFreePlanItem({ product: "stella", plan: "lite" }), true);
  assert.equal(isFreeCartItem({ product: "stella", plan: "standard" }), false);
  assert.equal(bundleDiscountPercent([{ product: "stella", plan: "lite" }, { product: "oliver", plan: "pro" }]), 0);
  assert.equal(bundleDiscountPercent([{ product: "stella", plan: "standard" }, { product: "oliver", plan: "pro" }]), 5);
  assert.equal(tierDisplayName("stella", "lite"), "Free");
  assert.equal(planDisplayName("stella", "lite"), "STELLA Free");
  assert.equal(planDisplayName("stella", "pro"), "STELLA Pro");
  assert.equal(tierDisplayName("oliver", "lite"), "Free", "OLIVER Free (20 Nov 2026, was Payments)");
  assert.equal(tierDisplayName("arion", "lite"), "Lite");
});

test("P3 Plan & Pricing sentences from the mockup, row for row", () => {
  assert.equal(STELLA_CARD_DESC, "Ledger and reporting: books and reports");
  assert.equal(stellaFreeBankLine(214), "Bank data: statement import. 214 lines imported this month.");
  assert.equal(stellaFreeBankLine(1), "Bank data: statement import. 1 line imported this month.");
  assert.equal(stellaFreeBankLine(null), "Bank data: statement import.");
  assert.equal(stellaPickWords("Standard", 49.99), "STELLA Standard, $49.99 a month");
  assert.equal(stellaPickWords("Free", 0), null, "Free is never a checkout button");
  assert.equal(stellaBanksConnected(2), "2 banks connected.");
  assert.equal(stellaMoveToFreeConfirm("December 3, 2026", 2),
    "Moves to Free on December 3, 2026. Your books, reports and files stay. Your 2 bank connections disconnect then, unless you add bank sync for $9.99 a month.");
  assert.equal(stellaMoveToFreeConfirm("December 3, 2026", 0), "Moves to Free on December 3, 2026. Your books, reports and files stay.");
  assert.equal(stellaMovedSentence("December 3, 2026"), "STELLA moves to Free on December 3, 2026. Until then nothing changes.");
  assert.equal(stellaLockLine("Recurring entries", "STELLA Standard"), "Recurring entries comes with STELLA Standard.");
});

/* ── C: Plan & Pricing > STELLA ──────────────────────────────────────────── */

test("C1 the STELLA card: its own three states, See paid plans with the add-on, Move to STELLA Free; no em dash in its text", () => {
  const hub = read("src/pages/settings/TenantSettings.tsx");
  assert.match(hub, /<StellaPlanCardDetails/);
  assert.match(hub, /desc: STELLA_CARD_DESC/);
  assert.doesNotMatch(hub, /Ledger & reporting —/, "the dash the scope found is gone");
  const card = read("src/components/billing/StellaPlanCardDetails.tsx");
  for (const k of ["STELLA_SEE_PAID_PLANS", "STELLA_KEEP_FREE_ADD", "<StellaBankSyncAddon", "STELLA_MOVE_TO_FREE", "STELLA_YES_MOVE", "STELLA_START_FREE", "STELLA_SEE_PLANS", "STELLA_SEE_OTHER_PLANS", "STELLA_NONE_SENTENCE"]) {
    assert.ok(card.includes(k), `the card draws ${k}`);
  }
  assert.match(card, /product: "stella", billing_cycle: "monthly", plan: "lite"/, "Move to / Start STELLA Free is plan lite (no checkout)");
  const addon = read("src/components/stella/StellaBankSyncAddon.tsx");
  assert.match(addon, /data-bank-sync-addon="coming_soon"/);
  assert.match(addon, /stella_bank_sync_addon/);
});

/* ── L: the locks ────────────────────────────────────────────────────────── */

test("L1 Accounting walls Journal Entries and Audit Log on their own keys and opens on Opening Balances; Transactions > Recurring walls on stella_recurring", () => {
  const acc = read("src/pages/stella/accounting/AccountingPage.tsx");
  assert.match(acc, /journal: "stella_journal_entries"/);
  assert.match(acc, /audit: "stella_audit_log"/);
  assert.match(acc, /<PlanWall serviceKey=\{ACCOUNTING_TAB_FEATURES\.journal\}><JournalTab \/><\/PlanWall>/);
  assert.match(acc, /<PlanWall serviceKey=\{ACCOUNTING_TAB_FEATURES\.audit\}><AuditTab \/><\/PlanWall>/);
  assert.match(acc, /t === "journal" \? "opening" : t/);
  const txn = read("src/pages/stella/StellaTransactionsPage.tsx");
  assert.match(txn, /<PlanWall serviceKey="stella_recurring"><RecurringTab \/><\/PlanWall>/);
  // PlanWall draws nothing for a key it cannot name: each new key has its catalog entry.
  for (const k of ["stella_journal_entries", "stella_audit_log", "stella_recurring"]) {
    const s = SERVICE_CATALOG.find((x) => x.key === k);
    assert.ok(s && s.displayName && s.description, `${k} has a name and a sentence for the lock card`);
  }
  const keys = JSON.parse(read("test/fixtures/feature-keys.json")).keys;
  for (const k of ["stella_bank_sync", "stella_bank_sync_addon", "stella_oliver_income", "stella_stripe_money", "stella_recurring", "stella_journal_entries", "stella_audit_log"]) {
    assert.ok(keys.includes(k), `${k} is in the catalog key list`);
  }
});

test("L2 Bank and card accounts on Free: the add-on offer and Import a statement replace Connect; the Stripe card gets the lock", () => {
  const bank = read("src/pages/stella/StellaBankPage.tsx");
  assert.match(bank, /gate\.locked\("stella_bank_sync"\)/);
  assert.match(bank, /gate\.locked\("stella_stripe_money"\)/);
  assert.match(bank, /syncLocked \? null : status && !configured/, "no Connect button on Free");
  assert.match(bank, /<StripeMoneyCard locked=\{stripeLocked\} \/>/);
  assert.match(bank, /STELLA_BANK_FREE_SENTENCE/);
  assert.match(bank, /STELLA_IMPORT_STATEMENT/);
  assert.match(bank, /<StellaBankSyncAddon \/>/);
});

test("L3 the locked Stripe card is one lock line and never reads the Stripe money API", async () => {
  const src = read("src/pages/stella/StripeMoneyCard.tsx");
  const locked = src.slice(src.indexOf("function StripeMoneyLocked"), src.indexOf("function StripeMoneyOpen"));
  assert.ok(locked.length > 0);
  assert.doesNotMatch(locked, /useStellaApi|"\/ledger\/stripe-money/, "no API in the locked card");
  const { code } = await esbuild.transform(src, { loader: "tsx", jsx: "automatic" });
  assert.match(code, /if \(locked\) return/);
  const { STELLA_STRIPE_LOCK_LINE, STELLA_STRIPE_LOCK_TITLE } = await import("../src/lib/stellaPlans.ts");
  assert.equal(STELLA_STRIPE_LOCK_TITLE, "Stripe: fees and payouts");
  assert.equal(STELLA_STRIPE_LOCK_LINE, "Gross, fees and net from your Stripe payouts, booked by themselves. Comes with STELLA Standard.");
});

test("L4 Finish setting up on STELLA Free starts with Import a statement (no connected-card step); paid is unchanged", () => {
  const base = { plaidStatus: { configured: true, itemCount: 0 }, plaidItems: [], coa: [], taxRates: [], bookedCount: 0, accountantPackDownloaded: false };
  const paid = stellaSetupSteps(base);
  assert.equal(paid.length, 6);
  assert.equal(paid[0].label, "Connect your bank and card");
  const free = stellaSetupSteps({ ...base, bankSyncLocked: true });
  assert.equal(free[0].label, "Import a statement");
  assert.match(free[0].detail, /\+ Record > Import a statement/);
  assert.equal(free[0].done, false);
  assert.ok(!free.some((s) => s.key === "personal_card"));
  assert.equal(free.length, 5);
  assert.equal(stellaSetupSteps({ ...base, bankSyncLocked: true, plaidStatus: { configured: true, itemCount: 0, importedThisMonth: 12 } })[0].done, true);
  // A Free business that still holds a connection (moved down, not yet swept) keeps the bank steps.
  assert.equal(stellaSetupSteps({ ...base, bankSyncLocked: true, plaidStatus: { configured: true, itemCount: 1 } })[0].label, "Connect your bank and card");
});

test("L5 the Dashboard's Month-end close tile on Free is one lock line, never 'isn't closed yet'; Overview's recurring card is one lock line", async () => {
  const tiles = stellaNeedsYou({ overview: { inboxCount: 0 }, apAging: { bills: [] }, periods: [], lastMonthCount: 4, today: "2026-11-13", closeLockedNeeds: "STELLA Standard" });
  const close = tiles.find((t) => t.key === "close");
  assert.equal(close.state, "locked");
  assert.equal(close.headline, "Comes with STELLA Standard");
  assert.equal(needsSummary(tiles), "Nothing is waiting on you right now.");
  const open = stellaNeedsYou({ overview: { inboxCount: 0 }, apAging: { bills: [] }, periods: [], lastMonthCount: 4, today: "2026-11-13" });
  assert.equal(open.find((t) => t.key === "close").state, "needs_you");
  const { StellaOverviewView } = await import("../src/pages/stella/StellaOverviewView.tsx");
  const ov = { month: "2026-11", income: 0, expenses: 0, net: 0, owedToYou: 0, inboxCount: 0, accounts: [], upcomingRecurring: [], expensesByAccount: [], cashflow: [] };
  const html = renderToStaticMarkup(h(MemoryRouter, null, h(StellaOverviewView, { ov, month: "2026-11", isCurrentMonth: true, plaidItems: [], recurringLockedNeeds: "STELLA Standard", bankSyncLocked: true })));
  assert.match(html, /data-recurring-locked/);
  assert.match(html, /Recurring entries comes with STELLA Standard\./);
  assert.match(html, /On STELLA Free, bring your bank lines in with \+ Record &gt; Import a statement/);
  const plain = renderToStaticMarkup(h(MemoryRouter, null, h(StellaOverviewView, { ov, month: "2026-11", isCurrentMonth: true, plaidItems: [] })));
  assert.doesNotMatch(plain, /data-recurring-locked/);
  assert.match(read("src/pages/stella/StellaDashboardView.tsx"), /locked: \{ color/);
});

// 16 Nov 2026: Reports is STELLA Insights' full table on its own (Free) key, so every report opens right
// there on Free: the list on the left is the reports themselves, never a link to a locked area page.
test("L6 Reports on Free: every report opens in place when the Insights areas are locked", async () => {
  assert.match(read("src/pages/ServiceRouter.tsx"), /case 'stella_ledger_reports': stellaPage = <StellaIAInsights \/>;/);
  const BI = await import("../src/analytics/insightsBI.ts");
  const a = BI.parseBIAddress("stella_ledger_reports", "?report=stella_balance_sheet");
  assert.equal(a.view, "catalogue");
  assert.ok(BI.biHref(a).startsWith("/app/services/stella_ledger_reports"), "a report stays on the Free key");
});

/* ── W: words ────────────────────────────────────────────────────────────── */

test("W1 every new STELLA Free string: no em dash, never 'tenant' or 'credits'", async () => {
  const files = [
    "src/lib/stellaPlans.ts", "src/components/stella/StellaPlanPicker.tsx", "src/components/stella/StellaBankSyncAddon.tsx",
    "src/components/billing/StellaPlanCardDetails.tsx",
  ];
  for (const f of files) {
    const { code } = await esbuild.transform(read(f), { loader: "tsx", jsx: "automatic", charset: "utf8", legalComments: "none" });
    const strings = (code.match(/"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`|'(?:[^'\\]|\\.)*'/g) || []).join("\n");
    assert.ok(!strings.includes(EM), `${f} draws an em dash`);
    assert.doesNotMatch(strings, /\btenant\b|\bcredits\b/i, `${f} says tenant or credits`);
  }
  for (const p of STELLA_CATALOG.plans) for (const s of [p.description, ...(p.features || []), ...(p.coming_soon || []), ...(p.not_included || [])]) assert.ok(!s.includes(EM), s);
});

/* ── S: the sign-up STELLA step, rendered and clicked ────────────────────── */

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/pricing", virtualConsole: new VirtualConsole() });
const SET = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "Node", "Event", "MouseEvent", "KeyboardEvent", "localStorage", "sessionStorage", "getComputedStyle", "location", "history"];
const saved = {};
let ui;
const posts = [];
const NodeMessageChannel = globalThis.MessageChannel;
before(async () => {
  for (const k of SET) { saved[k] = globalThis[k]; globalThis[k] = k === "window" ? dom.window : dom.window[k]; }
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.MessageChannel = class {
    constructor() {
      const port1 = { onmessage: null, close() {} };
      this.port1 = port1;
      this.port2 = { postMessage: (data) => setImmediate(() => port1.onmessage?.({ data })), close() {} };
    }
  };
  globalThis.fetch = dom.window.fetch = async (url, init = {}) => {
    const u = new URL(String(url), "http://localhost");
    let data = {};
    if (u.pathname.endsWith("/signup/catalog")) data = u.searchParams.get("product") === "stella" ? STELLA_CATALOG : { plans: [] };
    else if (u.pathname.endsWith("/onboarding/checkout/catalog")) data = { plans: [] };
    else if (u.pathname.endsWith("/signup/checkout-cart")) {
      posts.push(JSON.parse(init.body));
      data = { session_id: "free_test", checkout_url: "/pricing/onboarding?session_id=free_test", free: true, cart: [] };
    }
    return { ok: true, status: 200, json: async () => ({ data }) };
  };
  const built = await esbuild.build({
    stdin: {
      contents: `
        import { createElement, act } from "react";
        import { createRoot } from "react-dom/client";
        import { SignupPage } from "./src/pages/signup/SignupPage.tsx";
        export { act };
        export function mount() {
          const host = document.createElement("div");
          document.body.appendChild(host);
          const root = createRoot(host);
          act(() => { root.render(createElement(SignupPage)); });
          return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
        }
      `,
      resolveDir: fileURLToPath(ROOT), loader: "tsx", sourcefile: "entry.tsx",
    },
    bundle: true, format: "esm", platform: "browser", jsx: "automatic", write: false, logLevel: "silent",
    define: { "process.env.NODE_ENV": '"development"', "import.meta.env": JSON.stringify({ VITE_ARION_API_BASE_URL: "http://arion.test", VITE_OLIVER_API_BASE: "http://oliver.test" }) },
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "stella-step-"));
  const file = path.join(dir, "bundle.mjs");
  fs.writeFileSync(file, built.outputFiles[0].text);
  try { ui = await import(pathToFileURL(file).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
after(() => {
  dom.window.close();
  globalThis.MessageChannel = NodeMessageChannel;
  for (const k of SET) globalThis[k] = saved[k];
});

const settle = async () => { for (let i = 0; i < 8; i++) await ui.act(async () => { await new Promise((r) => setTimeout(r, 0)); }); };
const click = async (el) => { assert.ok(el, "the thing to click is on the screen"); await ui.act(async () => { el.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })); }); await settle(); };
const byText = (root, sel, re) => [...root.querySelectorAll(sel)].find((e) => re.test(e.textContent));
const go = (url) => { dom.window.history.replaceState(null, "", url); sessionStorage.clear(); localStorage.clear(); };
const total = (host) => host.querySelector("[data-stella-total-amount]").textContent;
async function typeInto(input, value) {
  await ui.act(async () => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value").set.call(input, value);
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  });
  await settle();
}

test("S1 the STELLA step: Free first with STELLA's own words (no Payments pitch, no See fees), opens on Free, $0 total, Start STELLA Free", async () => {
  go("/pricing?platform=stella");
  const { host, unmount } = ui.mount();
  try {
    await settle();
    const step = host.querySelector("[data-stella-step]");
    assert.ok(step, "the STELLA step is drawn");
    assert.match(host.textContent, /Keep your books next to your jobs with STELLA/);
    assert.match(host.textContent, new RegExp(STELLA_SIGNUP_SUB.replace(/\./g, "\\.")));
    const cards = [...step.querySelectorAll("[data-stella-plan]")];
    assert.deepEqual(cards.map((c) => c.getAttribute("data-stella-plan")), ["lite", "standard", "pro", "business"], "Free first");
    assert.equal(cards[0].getAttribute("aria-pressed"), "true", "opens on Free");
    assert.match(cards[0].textContent, /\$0 forever, no card/);
    assert.match(cards[0].textContent, /Real books for a small business\./);
    assert.match(cards[0].textContent, /Automatic bank sync: \$9\.99 a month add-on, after sign-up/);
    assert.doesNotMatch(host.textContent, /See fees|Fees apply on payments received|OLIVER Payments is free|OLIVER Free has no monthly price/);
    assert.equal(host.querySelector("[data-payments-pitch]"), null);
    assert.equal(host.querySelector("[data-see-fees]"), null);
    assert.doesNotMatch(host.textContent, /Every STELLA plan includes/);
    assert.match(cards[1].textContent, /Everything in Free, plus/);
    assert.match(cards[2].textContent, /More bank logins\s*Coming soon/);
    assert.equal(total(host), "$0");
    assert.match(host.querySelector("[data-stella-total]").textContent, /STELLA Free\$0Each month\$0/);
    assert.ok(byText(host, "button", new RegExp(`^${STELLA_FREE_BUTTON}$`)), "the button says Start STELLA Free");
    assert.match(host.textContent, new RegExp(STELLA_FREE_NOTE.replace(/\./g, "\\.")));
    assert.ok(!host.textContent.includes(EM), "no em dash on the step");
  } finally { unmount(); }
});

test("S2 Start STELLA Free sends STELLA as plan lite through the free path (no card step)", async () => {
  go("/pricing?platform=stella");
  posts.length = 0;
  const { host, unmount } = ui.mount();
  try {
    await settle();
    await typeInto(host.querySelector("input[type=email]"), "owner@example.com");
    await click(byText(host, "button", /^Start STELLA Free$/));
    assert.equal(posts.length, 1, "one sign-up call");
    assert.deepEqual(posts[0].items, [{ product: "stella", plan: "lite" }]);
  } finally { unmount(); }
});

test("S3 a paid plan: Pro's total monthly and yearly with the note, Continue to payment; the cart line reads STELLA Free for Free", async () => {
  go("/pricing?platform=stella");
  const { host, unmount } = ui.mount();
  try {
    await settle();
    const step = host.querySelector("[data-stella-step]");
    await click(step.querySelector("[data-stella-plan=pro]"));
    assert.equal(total(host), "$99.99");
    assert.ok(byText(host, "button", /^Continue to payment$/));
    await click(step.querySelector("[data-cycle=annual]"));
    assert.equal(total(host), "$1,079.89");
    assert.match(step.textContent, /That is \$89\.99 a month\. Monthly would be \$99\.99 a month\./);
    assert.match(step.querySelector("[data-plan-billed=standard]").textContent, /billed yearly, \$539\.89 a year/);
    await click(step.querySelector("[data-stella-plan=lite]"));
    assert.equal(total(host), "$0");
    assert.match(host.textContent, /STELLA Free/, "the cart line");
    await click(byText(host, "button", /\+ Add another product/));
    assert.match(host.textContent, /STELLA Free/, "the cart banner names STELLA Free");
    // 8 Dec 2026: the platform list is the job picker; STELLA's pane says Free and No card needed.
    await click(host.querySelector("[data-job-pill=stella]"));
    const stellaCard = [...host.querySelectorAll("[data-free-plan]")].find((e) => /No card needed/.test(e.textContent));
    assert.ok(stellaCard, "the STELLA pane on the job picker says Free. No card needed.");
  } finally { unmount(); }
});
