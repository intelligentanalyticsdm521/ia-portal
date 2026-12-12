// ARGUS > Connections > Integrations, the hub (approved by Brandon 19 Nov 2026:
// walks/MOCKUP_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16.html; "This is not the UI we designed with the logos and
// full integrations list that we talked about. Anything we don't have set up for integrations needs a coming
// soon."). The catalog, search, tiles, Connected rows, Requests words and the screens, row for row.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  HUB, APPS, CATEGORIES, APP_PAGES, APP_PAGE, appByKey, searchApps, categoryChips, groupByCategory, tileView, stateFor,
  connectedRows, stripCounts, requestStatus, notifyStatusWords, appKeyOf, askedKeys, askedLine,
  qboLive, stripeLive, calendarLive, banksLive, gustoLive, socialLive, googleLive, bingLive, leadIntakeLive, customLive,
} from "../src/lib/integrationsHub.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
const HUB_PAGE = code(read("src/pages/argus/IntegrationsHubPage.tsx"));
const APP_PAGE_SRC = code(read("src/pages/argus/IntegrationAppPage.tsx"));
// 25 Nov 2026: the six parts moved, unchanged, into the one template every app page uses (ConnectorPage).
const TEMPLATE_SRC = code(read("src/pages/argus/ConnectorPage.tsx"));
const NONE = new Set();

test("screen 1: every category chip of the mockup, in its order", () => {
  assert.deepEqual(CATEGORIES.map((c) => c.label), [
    "Accounting", "Payroll", "Payments", "Banking", "Calendar", "Email", "Social", "Ads", "Reviews and local",
    "Website analytics", "Leads", "Field service", "E-commerce", "Storage", "CRM import", "AI assistants", "Custom",
  ]);
  const chips = categoryChips();
  assert.equal(chips[0].label, "All");
  assert.equal(chips[0].count, APPS.length, "All counts every app");
  assert.equal(chips.slice(1).reduce((n, c) => n + c.count, 0), APPS.length, "the chips add up to All");
  for (const c of CATEGORIES) assert.ok(APPS.some((a) => a.category === c.key), `${c.label} has an app`);
});

test("the full list (19 Nov: 'full integrations list'): every app the mockup names is a tile", () => {
  const names = APPS.map((a) => a.name);
  for (const n of [
    "QuickBooks Online", "Xero", "Import a file", "Gusto", "Import a payroll report", "ADP RUN", "Paychex Flex", "QuickBooks Payroll",
    "Rippling", "OnPay", "Square Payroll", "Stripe", "Square", "Banks and cards", "Microsoft 365 calendar", "Google Calendar", "Gmail", "Outlook",
    "LinkedIn", "Facebook", "Instagram", "TikTok", "YouTube", "Google Ads", "Meta Ads", "Google Business Profile", "Apple Business Connect",
    "Google Analytics", "Search Console", "Bing Webmaster Tools", "Lead intake address", "Google Ads lead forms", "Jobber", "Housecall Pro",
    "Shopify", "WooCommerce", "Google Drive", "OneDrive", "Dropbox", "HubSpot", "Import contacts", "Connect your AI", "Webhook connections", "Webhooks",
  ]) assert.ok(names.includes(n), n);
  assert.equal(new Set(APPS.map((a) => a.key)).size, APPS.length, "one key per app");
  for (const a of APPS) {
    assert.ok(a.key.length <= 16 && /^[a-z0-9]+(_[a-z0-9]+)*$/.test(a.key), `${a.key}: fits the request store's key`);
    assert.ok(a.logo.text && /^#[0-9A-F]{3,6}$/i.test(a.logo.bg), `${a.name}: a lettermark logo on its color`);
    assert.ok(a.sentence.length > 5, `${a.name}: one sentence`);
    assert.ok(a.to.startsWith("/app/"), `${a.name}: Open goes to a page`);
  }
});

test("no X anywhere (16 Nov rule), and IDA's own suppliers are never a tile", () => {
  for (const a of APPS) assert.doesNotMatch(`${a.key} ${a.name}`, /(^|\s)x(\s|$)|twitter/i, a.name);
  for (const supplier of ["Azure", "Twilio", "SendGrid", "Anthropic", "OpenAI", "Hostinger", "SE Ranking"]) assert.ok(!APPS.some((a) => a.name.includes(supplier)), supplier);
});

test("anything not set up says Coming (with its quarter), Import now, or Not set up yet, each with Tell me when it's ready", () => {
  const coming = APPS.filter((a) => a.kind === "coming");
  assert.ok(coming.length >= 15, "the plan is shown");
  for (const a of coming) {
    const v = tileView(a, {}, NONE);
    assert.equal(v.pill.text, "Coming");
    assert.equal(v.action.kind, "tell");
    assert.equal(v.action.label, "Tell me when it's ready");
    assert.match(v.used, a.quarter ? new RegExp(`^Coming ${a.quarter}`) : /^Coming soon/);
  }
  assert.equal(tileView(appByKey("xero"), {}, NONE).used, "Coming Q2 2027 · today: import a chart of accounts file", "Xero, word for word");
  for (const k of ["adp", "paychex", "qb_payroll", "rippling", "onpay", "square_payroll"]) {
    const v = tileView(appByKey(k), {}, NONE);
    assert.deepEqual([v.pill.text, v.action.label], ["Import now", "Tell me when it's ready"], k);
  }
  for (const k of ["quickbooks", "gusto", "google_ads"]) {
    const v = tileView(appByKey(k), {}, NONE);
    assert.deepEqual([v.pill.text, v.action.label], ["Not set up yet", "Why?"], k);
    assert.ok(v.why && v.why.length > 20, `${k}: Why? says why`);
  }
  assert.equal(tileView(appByKey("square"), {}, new Set(["square"])).asked, true, "You asked");
});

test("screen 1 tiles, word for word", () => {
  const qb = appByKey("quickbooks");
  assert.equal(qb.sentence, "Send OLIVER invoices and payments to QuickBooks, or move your books to STELLA.");
  assert.equal(tileView(qb, { quickbooks: { state: "connected" } }, NONE).used, "Used by OLIVER, STELLA, Ask IDA, Workflows");
  assert.deepEqual(tileView(qb, { quickbooks: { state: "connected" } }, NONE).pill, { text: "Connected", tone: "ok" });
  assert.equal(appByKey("gusto").sentence, "Each payroll run posts to STELLA so your books match your bank.");
  assert.deepEqual(tileView(appByKey("payroll_report"), {}, NONE).pill, { text: "Ready", tone: "ok" });
  assert.equal(tileView(appByKey("payroll_report"), {}, NONE).action.label, "Import");
  assert.deepEqual(tileView(appByKey("accounting_file"), {}, NONE).pill, { text: "Always on", tone: "grey" });
  assert.equal(appByKey("adp").sentence, "Import the Payroll Summary today; a direct connection when enough of you ask.");
  assert.equal(tileView(appByKey("adp"), {}, NONE, { adp: 12 }).used, "12 businesses asked");
  assert.equal(askedLine(0), null, "never 0 businesses asked");
  assert.equal(askedLine(1), "1 business asked");
  assert.deepEqual(tileView(appByKey("ms_calendar"), { ms_calendar: { state: "needs_reconnect" } }, NONE).action.label, "Fix");
  assert.equal(tileView(appByKey("webhook_conns"), customLive(2, 1), NONE).pill.text, "2 made");
  assert.equal(tileView(appByKey("webhooks"), customLive(2, 1), NONE).pill.text, "1 on");
  assert.equal(tileView(appByKey("webhooks"), {}, NONE).used, "Opens ARGUS > Connections > Webhooks");
  assert.equal(HUB.intro, "Connect the apps your business already uses. IDA reads and writes only what each page lists, and your agents and workflows can use them.");
  assert.equal(HUB.searchPlaceholder, "Search apps: QuickBooks, Gusto, Square, Google Calendar...");
});

test("search matches names, categories and plain asks; no match offers Ask for it", () => {
  const keys = (q) => searchApps(q).map((a) => a.key);
  assert.ok(keys("payroll").includes("gusto") && keys("payroll").includes("adp"));
  assert.ok(keys("my bank").includes("banks"));
  assert.ok(keys("taxes").includes("quickbooks"));
  assert.ok(keys("Gusto").includes("gusto"));
  assert.ok(keys("calendar").includes("google_calendar") && keys("calendar").includes("ms_calendar"));
  assert.equal(searchApps("Freshbooks Zzz").length, 0);
  assert.equal(HUB.noMatch("Freshbooks"), "No app called Freshbooks yet.");
  assert.equal(searchApps("").length, APPS.length);
  assert.ok(groupByCategory(searchApps("payroll")).some((g) => g.key === "payroll"), "the Payroll heading");
});

test("the readers: never a green tick over a dead connection", () => {
  assert.equal(qboLive(null), null);
  assert.equal(qboLive({ configured: false, connected: false }).state, "not_set_up");
  assert.equal(qboLive({ configured: true, connected: true, status: "needs_reconnect", last_error: "x" }).state, "needs_reconnect");
  assert.equal(qboLive({ configured: true, connected: true, status: "connected", needs_attention: 0 }).state, "connected");
  assert.deepEqual(stripeLive({ connected: true, readyToCharge: true, stripeAccountId: "acct_1234Q2" }).pill, "Ready to charge");
  assert.equal(stripeLive({ connected: true, readyToCharge: false }).state, "needs_reconnect");
  assert.equal(stripeLive({ connected: false }).state, "not_connected");
  const cal = calendarLive({ connections: [{ provider: "microsoft365", account_email: "sam@x.com", status: "needs_reconnect", last_refresh_error: null, last_refreshed_at: null, calendars: [], is_configured: true }], google_available: false });
  assert.equal(cal.ms_calendar.state, "needs_reconnect");
  assert.equal(cal.ms_calendar.reconnectProvider, "microsoft365", "Reconnect goes straight to Microsoft");
  assert.match(cal.ms_calendar.why, /Your booking page is not blocking your meetings until you reconnect\.$/);
  assert.equal(cal.google_calendar.state, "not_set_up");
  assert.equal(banksLive({ configured: true, itemCount: 1 }, [{ institution_name: "First Bank", status: "active" }]).state, "connected");
  assert.equal(banksLive({ configured: true, itemCount: 1 }, [{ institution_name: "First Bank", error_code: "ITEM_LOGIN_REQUIRED" }]).state, "needs_reconnect");
  assert.equal(gustoLive({ connections: [{ provider: "gusto", label: "Gusto", configured: false, state: "not_set_up", not_set_up_reason: null }] }).state, "not_set_up");
  assert.equal(gustoLive({ connections: [{ provider: "gusto", label: "Gusto", configured: true, state: "needs_reconnect" }] }).state, "needs_reconnect");
  const soc = socialLive([{ platform: "linkedin", status: "active", display_name: "Smith Plumbing" }, { platform: "facebook", status: "expired" }]);
  assert.equal(soc.linkedin.state, "connected");
  assert.equal(soc.facebook.state, "needs_reconnect");
  assert.equal(soc.instagram.state, "not_connected");
  const g = googleLive({ currentGa4PropertyId: "1", currentGa4PropertyName: "smithplumbing.com", currentGscSiteUrl: "sc-domain:smithplumbing.com" });
  assert.equal(g.ga4.state, "connected");
  assert.match(g.search_console.detail, /^smithplumbing\.com/);
  assert.equal(bingLive({ connected: true, siteUrl: "https://smithplumbing.com/" }).detail, "smithplumbing.com · ARION");
  assert.deepEqual(leadIntakeLive(true).pill, "On");
  assert.equal(leadIntakeLive(null), null);
});

test("screen 2: Connected lists needs you first, shares one Google row, waits on IDA only for apps it uses", () => {
  const live = {
    quickbooks: qboLive({ configured: true, connected: true, status: "connected" }),
    ms_calendar: { state: "needs_reconnect", why: "w", reconnectProvider: "microsoft365" },
    gusto: { state: "not_set_up", why: "IDA is waiting on Gusto's approval to connect." },
    ga4: { state: "connected", detail: "smithplumbing.com · ARION, Insights" },
    search_console: { state: "connected", detail: "smithplumbing.com" },
    stripe: stripeLive({ connected: true, readyToCharge: true }),
    google_ads: { state: "not_set_up" },
    ...customLive(2, 1),
  };
  const rows = connectedRows(live);
  assert.equal(rows[0].app.key, "ms_calendar", "needs you first");
  assert.equal(rows.at(-1).group, "waiting");
  assert.ok(rows.some((r) => r.name === "Google Analytics, Search Console"), "one Google sign-in, one row");
  assert.ok(!rows.some((r) => r.app.key === "search_console"));
  assert.ok(!rows.some((r) => r.app.category === "custom"), "the web addresses are not connections");
  assert.ok(rows.some((r) => r.app.key === "google_ads" && r.group === "waiting"));
  assert.ok(!connectedRows({}).length, "nothing read, nothing listed: the catalog alone never makes a row");
  assert.deepEqual(stripCounts(rows), { connected: 4, needsYou: 1, waiting: 2 });
  assert.equal(HUB.needsYou(1), "1 needs you");
  assert.equal(HUB.differentAccount("Microsoft"), "Use a different Microsoft account");
});

test("screen 3: Requests words, the plan's status, Stop telling me", () => {
  assert.deepEqual(requestStatus("jobber"), { text: "Planned: Q3 2027", tone: "soon" });
  assert.deepEqual(requestStatus("square"), { text: "Planned: Q2 2027", tone: "soon" });
  assert.deepEqual(requestStatus("freshbooks"), { text: "Asked", tone: "grey" });
  assert.equal(notifyStatusWords("xero"), "Coming Q2 2027");
  assert.equal(notifyStatusWords("adp"), "Import now");
  assert.deepEqual([...askedKeys({ asks: [{ key: "jobber" }], notify: [{ key: "xero" }] })].sort(), ["jobber", "xero"]);
  assert.equal(appKeyOf("Housecall Pro"), "housecall_pro", "the same key oliver-api stores (lib/integrationRequests appKeyOf)");
  assert.equal(appKeyOf("QuickBooks Payroll"), "quickbooks_payro", "clipped to 16, like the API");
  assert.equal(HUB.askWhich, "Which app?");
  assert.equal(HUB.askWhat, "What would you use it for? (optional)");
  assert.equal(HUB.askNotifyTo("sam@smithplumbing.com"), "An IDA notice and an email to sam@smithplumbing.com");
  assert.equal(HUB.stopTelling, "Stop telling me");
});

test("screen 4: the QuickBooks Online page, its six parts in the mockup's order and words", () => {
  const p = APP_PAGES.quickbooks;
  assert.deepEqual(p.never, ["Payroll, bank connections, your QuickBooks sign-in or password", "Deleting anything in QuickBooks"]);
  assert.deepEqual(p.usedBy.map((r) => r.label), ["OLIVER", "Ask IDA", "STELLA", "ARGUS workflows"]);
  assert.deepEqual(p.plan, [{ label: "Sending OLIVER invoices", value: "Included with OLIVER" }, { label: "Workflows and agents in QuickBooks", value: "ARGUS" }]);
  const order = ["APP_PAGE.reads", "APP_PAGE.writes", "APP_PAGE.never", "APP_PAGE.usedBy", "APP_PAGE.plan", "APP_PAGE.connection", "APP_PAGE.attention", "APP_PAGE.activity"].map((k) => TEMPLATE_SRC.indexOf(`{${k}}`));
  assert.ok(order.every((i, n) => i > 0 && (n === 0 || i > order[n - 1])), "Reads / Writes / Never, Used by, Your plan, Your connection, Needs attention, Activity");
  assert.equal(APP_PAGE.notSetUpBanner, "IDA is finishing its approval with Intuit, so QuickBooks can't be connected yet. Nothing is wrong with your QuickBooks. Want to hear when it's ready?");
  assert.match(APP_PAGE_SRC, /disabled=\{live\.state === "not_set_up" \|\| busy === "connect"\}[\s\S]{0,80}data-app-connect>\{APP_PAGE\.connectQuickBooks\}/, "Connect QuickBooks is greyed out until Intuit approves");
  assert.match(APP_PAGE_SRC, /data-app-tell>\{HUB\.tellMe\}/, "Tell me when it's ready on the page");
  assert.match(APP_PAGE_SRC, /\/accounting\/qbo\/needs-attention\/\$\{item\.queue_id\}\/retry/, "Try again uses OLIVER's route");
});

test("the screens: three tabs, search, chips, tiles with logos, Tell me, the Ask window, phone banner", () => {
  for (const s of ['data-hub-tab={t}', "data-hub-search", "data-hub-chip={c.key}", "data-hub-tile={app.key}", "<Logo app={app} />",
    "data-hub-tell={app.key}", "data-hub-why={app.key}", "data-hub-no-match", "data-hub-strip", "data-hub-connected-row={r.app.key}",
    "data-hub-reconnect={r.app.key}", "data-hub-requests", "data-hub-ask-modal", "data-hub-ask-send", "data-hub-stop={n.key}", "data-hub-phone-banner"]) {
    assert.ok(HUB_PAGE.includes(s), s);
  }
  assert.ok(HUB_PAGE.includes("data-hub-tell={app.key}>{v.action.label}</button>"), "the Tell me button says Tell me when it's ready");
  assert.match(HUB_PAGE, /\["connected", "requests"\]\.includes\(params\.get\("tab"\)/, "?tab=connected and ?tab=requests open those tabs");
  assert.match(HUB_PAGE, /oliver\.post<HubRequests>\("\/integrations\/notify", \{ key: app\.key, app: app\.name \}\)/);
  assert.match(HUB_PAGE, /oliver\.post<HubRequests>\("\/integrations\/ask", \{ app, note, notify \}\)/);
  assert.match(HUB_PAGE, /oliver\.del<HubRequests>\(`\/integrations\/notify\/\$\{encodeURIComponent\(key\)\}`\)/);
  assert.match(HUB_PAGE, /\/booking\/calendar\/\$\{provider\}\/connect/, "a calendar's Reconnect goes straight to the provider");
  assert.match(read("src/pages/ServiceRouter.tsx"), /if \(service\.key === 'forge_integrations'\) \{[\s\S]{0,200}<IntegrationsHubPage \/>/);
  assert.match(read("src/App.tsx"), /path="services\/argus\/integrations\/:app"/);
  // 19 Nov 2026 (Connect your AI decisions on review/1117): the Connect your AI steps page sits below Integrations too.
  assert.match(read("src/components/SubNav.tsx"), /activeRoutes: \["\/app\/services\/argus\/payroll", "\/app\/services\/argus\/integrations", "\/app\/services\/argus\/connect-your-ai"\]/);
});

test("words: plain American English, no em or en dashes, never the internal word for a business", () => {
  const words = JSON.stringify([HUB, APP_PAGE, APPS, APP_PAGES]);
  assert.doesNotMatch(words, /[–—]/);
  assert.doesNotMatch(words, /tenant/i);
  for (const src of [HUB_PAGE, APP_PAGE_SRC]) assert.doesNotMatch(src, />[^<{]*\btenant\b/i, "no screen text says tenant");
});

test("Gate B: the How To, the Tour and Self Guided stop teach the hub", async () => {
  const { topicById } = await import("../src/help/topics.ts");
  const t = topicById("integrations-hub");
  assert.ok(t, "the How To");
  assert.deepEqual(t.path, ["Automations & Integrations", "Connections", "Integrations"]);
  assert.deepEqual(t.tour, ["argus.forge_integrations"]);
  assert.deepEqual(t.selfGuided, ["argus.forge_integrations"]);
  assert.ok(t.sections.some((s) => /^Troubleshooting/.test(s.heading)), "a troubleshooting section");
  const { ALL_JOURNEYS } = await import("../src/journeys/index.ts");
  const stop = new Map(ALL_JOURNEYS.flatMap((j) => j.steps.map((s) => [s.id, s]))).get("argus.forge_integrations");
  assert.ok(stop.doIt.length >= 3, "Self Guided opens Connected and Requests");
  for (const sel of ['[data-tour="integrations-hub-tabs"]', '[data-tour="integrations-hub-chips"]', '[data-tour="integrations-hub-tile"]', '[data-tour="argus-payroll-card"]', '[data-tour="integrations-hub-ask"]']) {
    assert.ok(stop.onPage.some((s) => s.targetSelector === sel), sel);
    assert.ok(HUB_PAGE.includes(sel.replace(/^\[data-tour="|"\]$/g, "")), `${sel} is on the page`);
  }
  const index = JSON.parse(read("src/help/helpIndex.json"));
  assert.ok(JSON.stringify(index).includes("integrations-hub"), "the help index was rebuilt");
});
