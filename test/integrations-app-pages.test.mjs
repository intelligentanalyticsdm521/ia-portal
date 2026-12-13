// The three LATER items of the approved Integrations redesign (scope SCOPE_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16,
// APPROVED 19 Nov 2026; mockup walks/MOCKUP_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16.html screens 2, 4, 5, 8),
// all behind ONE switch, VITE_INTEGRATIONS_APP_PAGES (on in dev, OFF in a production build unless set on):
//   1. a page per app (one template) for what Settings > Connected Accounts holds;
//   2. QuickBooks two-mode connect and the Mode row;
//   3. health in the hub: last check, plain reasons, Reconnect straight to the app's sign-in.
// Gate D for item 1 is test/integrations-app-pages-parity.test.mjs.
//
// MUTATION-TESTED 25 Nov 2026 (each break made, the named test failed, reverted):
//   * routedApps ignores the switch (always the new pages)   -> "switch OFF: nothing changes" fails
//   * plainReason lets a provider code through                -> "every reason is one plain sentence" fails
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  HUB, APPS, APP_PAGES, APP_PAGE, APP_PAGE_ROUTE, APP_PAGE_KEYS, PANES, QBO_MODE, RECONNECT_WORDS,
  hasAppPage, routedApps, pageContentFor, qboModeLabel, lastCheckWords, plainReason, reconnectPlan,
  socialLive, qboLive, gustoLive, connectedRows, stripCounts, tileView,
} from "../src/lib/integrationsHub.ts";
import { integrationsAppPagesFlag } from "../src/config/featureFlags.ts";
import { ACCOUNT_STEP } from "../src/lib/socialConnectAccount.ts";
import { MOVE_ROUTES } from "../src/pages/stella/accounting/moveQboWords.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const code = (src) => src.replace(/\{\/\*[\s\S]*?\*\/\}/g, " ").replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
const TEMPLATE = code(read("src/pages/argus/ConnectorPage.tsx"));
const APP_PAGE_SRC = code(read("src/pages/argus/IntegrationAppPage.tsx"));
const APP_PAGES_SRC = code(read("src/pages/argus/integrationAppPages.tsx"));
const HUB_PAGE = code(read("src/pages/argus/IntegrationsHubPage.tsx"));
const CSS = read("src/pages/argus/hubStyles.ts");
const NEW_PAGE_KEYS = ["ga4", "search_console", "bing", "gbp", "stripe", "lead_intake"];

// ── the switch ───────────────────────────────────────────────────────────────────────────────────
test("the switch: on in dev, OFF in a production build unless set on", () => {
  assert.equal(integrationsAppPagesFlag({}), true, "dev server and the test runner");
  assert.equal(integrationsAppPagesFlag({ PROD: true }), false, "a production build with nothing set");
  assert.equal(integrationsAppPagesFlag({ PROD: true, VITE_INTEGRATIONS_APP_PAGES: "off" }), false);
  assert.equal(integrationsAppPagesFlag({ PROD: true, VITE_INTEGRATIONS_APP_PAGES: "on" }), true);
  assert.equal(integrationsAppPagesFlag({ VITE_INTEGRATIONS_APP_PAGES: "off" }), false, "dev can switch it off to compare");
  assert.match(read(".env.production"), /^VITE_INTEGRATIONS_APP_PAGES=off$/m);
  assert.match(read("src/config/featureFlags.ts"), /export const INTEGRATIONS_APP_PAGES: boolean = integrationsAppPagesFlag\(viteEnv\);/);
});

test("switch OFF: nothing changes (the hub opens the screens it opens today; only QuickBooks has a page)", () => {
  assert.deepEqual(routedApps(false).map((a) => [a.key, a.to]), APPS.map((a) => [a.key, a.to]), "every tile and row goes where it goes today");
  for (const k of NEW_PAGE_KEYS) {
    assert.equal(hasAppPage(k, false), false, k);
    assert.equal(pageContentFor(k, false), undefined, `${k}: no page, the route sends you to the old screen`);
  }
  assert.equal(hasAppPage("quickbooks", false), true);
  assert.deepEqual(pageContentFor("quickbooks", false), APP_PAGES.quickbooks);
  // The pages read the switch, and each new thing sits behind it.
  assert.match(HUB_PAGE, /const CATALOG = routedApps\(INTEGRATIONS_APP_PAGES\);/);
  assert.match(APP_PAGE_SRC, /const content = pageContentFor\(key, INTEGRATIONS_APP_PAGES\);/);
  assert.match(APP_PAGE_SRC, /if \(!content\) return <Navigate to=\{app\.to\} replace \/>;/);
  assert.match(APP_PAGE_SRC, /if \(INTEGRATIONS_APP_PAGES\) \{ setModeWindow\("connect"\); return; \}/, "off: Connect goes straight to QuickBooks, as today");
  assert.match(APP_PAGE_SRC, /\{INTEGRATIONS_APP_PAGES && connected && \(\s*<div className="ih-kv" data-app-mode>/, "off: no Mode row");
  assert.match(APP_PAGE_SRC, /panes=\{INTEGRATIONS_APP_PAGES\}/, "off: no pane tabs");
  assert.match(HUB_PAGE, /INTEGRATIONS_APP_PAGES \? lastCheckWords\(checkedAt\) : checkedAt \? checkedAt\.toLocaleTimeString\("en-US", \{ hour: "numeric", minute: "2-digit" \}\) : "\.\.\."/, "off: the last check cell as today");
  assert.match(HUB_PAGE, /const plan = reconnectPlan\(row, INTEGRATIONS_APP_PAGES\);/);
  assert.match(HUB_PAGE, /socialLive\(c, \{ strict: INTEGRATIONS_APP_PAGES \}\)/);
  // Off: Reconnect does what it does today (calendars straight to the provider, everything else its screen).
  const row = (key, state) => ({ app: APPS.find((a) => a.key === key), name: key, state, group: "needs_you" });
  assert.deepEqual(reconnectPlan(row("ms_calendar", { state: "needs_reconnect", reconnectProvider: "microsoft365" }), false), { kind: "calendar", provider: "microsoft365" });
  for (const k of ["linkedin", "quickbooks", "ga4", "stripe", "banks", "gusto"]) assert.deepEqual(reconnectPlan(row(k, { state: "needs_reconnect" }), false), { kind: "page", to: APPS.find((a) => a.key === k).to }, k);
  // Off: a social connection reads as it does today.
  assert.equal(socialLive([{ platform: "facebook", status: "revoked", display_name: "Smith" }]).facebook.state, "needs_reconnect");
  assert.equal(socialLive([{ platform: "facebook", status: "expired", display_name: "Smith" }]).facebook.why, "This account's access ran out or was removed. Reconnect it in Social Channels.");
});

// ── 1. a page per app ────────────────────────────────────────────────────────────────────────────
test("switch ON: the six apps of Connected Accounts open their own page, from tiles and Connected rows", () => {
  assert.deepEqual([...APP_PAGE_KEYS], ["quickbooks", ...NEW_PAGE_KEYS]);
  const on = routedApps(true);
  for (const k of NEW_PAGE_KEYS) {
    assert.equal(on.find((a) => a.key === k).to, APP_PAGE_ROUTE(k), k);
    assert.equal(hasAppPage(k, true), true);
    assert.ok(pageContentFor(k, true), k);
  }
  // Everything else still goes where it went.
  for (const a of APPS.filter((x) => !APP_PAGE_KEYS.includes(x.key))) assert.equal(on.find((x) => x.key === a.key).to, a.to, a.key);
  const rows = connectedRows({ bing: { state: "connected" }, stripe: { state: "connected" } }, on);
  assert.deepEqual(rows.map((r) => r.app.to), [APP_PAGE_ROUTE("stripe"), APP_PAGE_ROUTE("bing")]);
  assert.match(HUB_PAGE, /connectedRows\(live, CATALOG\)/);
  assert.match(HUB_PAGE, /searchApps\(query, CATALOG\)/);
  assert.match(APP_PAGES_SRC, /export function ConnectorAppPage\(/);
  for (const [k, comp] of [["ga4", "GooglePage"], ["search_console", "GooglePage"], ["bing", "BingPage"], ["gbp", "GbpPage"], ["stripe", "StripePage"], ["lead_intake", "LeadIntakePage"]]) {
    assert.match(APP_PAGES_SRC, new RegExp(`case "${k}": return <${comp}\\b`), `${k} draws ${comp}`);
  }
});

test("one template, the parts in the scope's order (3.2): reads, writes, never, used by, plan, connection, attention, activity, settings", () => {
  const order = ["APP_PAGE.reads", "APP_PAGE.writes", "APP_PAGE.never", "APP_PAGE.usedBy", "APP_PAGE.plan", "APP_PAGE.connection", "APP_PAGE.attention", "APP_PAGE.activity", "APP_PAGE.settings"].map((k) => TEMPLATE.indexOf(`{${k}}`));
  assert.ok(order.every((i) => i > 0), `every part is on the template: ${order}`);
  assert.deepEqual([...order].sort((a, b) => a - b), order, "in the mockup's order");
  assert.ok(TEMPLATE.indexOf("data-tour=\"integration-app-head\"") < order[0], "the header comes first");
  // Every page is drawn by the template, QuickBooks included.
  assert.match(APP_PAGE_SRC, /<ConnectorPage\b/);
  assert.equal((APP_PAGES_SRC.match(/<ConnectorPage\b/g) || []).length, 5, "Google (Analytics and Search Console), Bing, Google Business Profile, Stripe, Lead intake");
  assert.doesNotMatch(APP_PAGES_SRC, /className="ih-head"/, "no page draws its own header");
});

test("every page says what IDA reads, writes and never touches, who uses it and which plan has it", () => {
  for (const k of APP_PAGE_KEYS) {
    const c = APP_PAGES[k];
    for (const part of ["reads", "writes", "never", "usedBy", "plan"]) assert.ok(c[part].length >= 1, `${k}.${part}`);
    const words = [...c.reads, ...c.writes, ...c.never, ...c.usedBy.flatMap((r) => [r.label, r.value]), ...c.plan.flatMap((r) => [r.label, r.value]), c.activityNone || ""].join(" | ");
    assert.doesNotMatch(words, /\btenant\b/i, `${k}: says business, never the internal word`);
    assert.doesNotMatch(words, /[–—]/, `${k}: no long dashes`);
    assert.doesNotMatch(words, /\b(colour|organis|authoris|cancelled|centre)\b/i, `${k}: American spelling`);
    assert.doesNotMatch(words, /\b(OAuth|API|token|scope|endpoint|webhook|Hostinger|Azure|Plaid)\b/, `${k}: no system talk, no supplier names`);
  }
  for (const k of NEW_PAGE_KEYS) assert.ok(APP_PAGES[k].activityNone, `${k}: the Activity part says what it holds today`);
});

test("phone width: the parts become panes, summary first, one at a time; nothing scrolls sideways or overlaps", () => {
  assert.deepEqual(PANES.map((p) => p.label), ["Connection", "What IDA does", "Used by", "Activity", "Settings"]);
  assert.equal(PANES[0].key, "connection", "summary first");
  assert.match(TEMPLATE, /const \[pane, setPane\] = useState<PaneKey>\("connection"\);/);
  assert.match(TEMPLATE, /\{panes && \(\s*<div className="ih-tabs ih-panes" role="tablist"/);
  assert.match(TEMPLATE, /PANES\.filter\(\(p\) => p\.key !== "settings" \|\| settings\)/, "no empty Settings pane");
  assert.match(CSS, /@media \(max-width:640px\)\{[^}]*\}?.*\.ih-paned \[data-pane\]:not\(\.on\)\{display:none\}/s, "one pane at a time on a phone");
  assert.match(CSS, /\.ih-panes\{display:none\}/, "desktop shows every part, as the mockup does");
  assert.doesNotMatch(CSS, /position:sticky/, "nothing pinned over the page");
  assert.match(CSS, /\.ih-wrap\{overflow-wrap:anywhere/, "long addresses and keys wrap at 390 px");
});

// ── 2. QuickBooks two-mode connect ───────────────────────────────────────────────────────────────
test("QuickBooks: the two-mode window says the mockup's words exactly (screen 5)", () => {
  assert.equal(QBO_MODE.title, "How do you use QuickBooks?");
  assert.equal(QBO_MODE.keeps.label, "QuickBooks keeps my books");
  assert.equal(QBO_MODE.keeps.body, "OLIVER sends your customers, invoices and payments to QuickBooks. Ask IDA can read your reports. STELLA's books stay off so nothing is booked twice.");
  assert.equal(QBO_MODE.moving.label, "I'm moving my books to STELLA");
  assert.equal(QBO_MODE.moving.body, "IDA copies your chart of accounts, customers, vendors, items, open invoices and bills, and your balances on a date you pick. Then you can disconnect.");
  assert.equal(QBO_MODE.cancel, "Cancel");
  assert.equal(QBO_MODE.continue, "Continue to QuickBooks");
  assert.equal(QBO_MODE.next, "Next you sign in to Intuit and pick your company. IDA asks for your accounting data only.");
  assert.equal(APP_PAGE.notSetUpBanner, "IDA is finishing its approval with Intuit, so QuickBooks can't be connected yet. Nothing is wrong with your QuickBooks. Want to hear when it's ready?");
  for (const k of ["QBO_MODE.title", "QBO_MODE.keeps.label", "QBO_MODE.keeps.body", "QBO_MODE.moving.label", "QBO_MODE.moving.body", "QBO_MODE.cancel", "QBO_MODE.next"]) assert.ok(APP_PAGE_SRC.includes(`{${k}}`), k);
  assert.match(APP_PAGE_SRC, /type="radio" name="qbo-mode"/, "two radio choices");
  assert.match(APP_PAGE_SRC, /useState<BooksMode>\(current \|\| "keeps_books"\)/, "QuickBooks keeps my books is picked first, as the mockup shows");
});

test("QuickBooks: Not set up yet (today) keeps Connect greyed out with the plain reason and Tell me; configured opens the window", () => {
  assert.match(APP_PAGE_SRC, /disabled=\{live\.state === "not_set_up" \|\| busy === "connect"\}[\s\S]{0,120}data-app-connect>\{APP_PAGE\.connectQuickBooks\}/);
  assert.match(APP_PAGE_SRC, /live\.state === "not_set_up" && <div className="ih-banner plain">\{APP_PAGE\.notSetUpBanner\}<\/div>/);
  assert.match(APP_PAGE_SRC, /data-app-tell>\{HUB\.tellMe\}/);
  // 26 Nov 2026 (clicked on the review stack with QuickBooks set up): Tell me when it's ready belongs to
  // Not set up yet only (mockup screen 4); a QuickBooks that can connect shows Connect alone.
  assert.match(APP_PAGE_SRC, /live\.state === "not_set_up" && \(asked \? <Pill text=\{HUB\.youAsked\}/, "Tell me only while QuickBooks is not set up");
  assert.equal(qboLive({ configured: false, connected: false }).state, "not_set_up");
  assert.equal(qboLive({ configured: true, connected: false }).state, "not_connected", "the oliver API reports QuickBooks as set up: Connect is live");
});

test("QuickBooks: Continue sends the chosen mode with the connect; moving to STELLA opens Move from QuickBooks instead", () => {
  assert.match(APP_PAGE_SRC, /oliver\.post<\{ auth_url: string \}>\("\/accounting\/qbo\/connect", \{ mode: "keeps_books", from: "integrations" \}\)/);
  assert.match(APP_PAGE_SRC, /if \(mode === "moving_to_stella"\) \{ navigate\(hasStella \? MOVE_ROUTES\.stella : MOVE_ROUTES\.oliver\); return; \}/, "the move has its own read-only connection; no sending connection is made");
  assert.equal(MOVE_ROUTES.stella, "/app/services/stella_ledger_accounting?tab=move");
  assert.match(APP_PAGE_SRC, /oliver\.put\("\/accounting\/qbo\/mode", \{ mode \}\)/, "Change saves the mode on the connection");
  assert.match(APP_PAGE_SRC, /<span>\{QBO_MODE\.modeRow\}<\/span><b>\{qboModeLabel\(status\?\.mode\)\} · <button type="button" className="ih-lnk".{0,120}data-app-mode-change>\{QBO_MODE\.change\}<\/button><\/b>/, "the Mode row with Change (screen 4)");
  assert.equal(QBO_MODE.modeRow, "Mode"); assert.equal(QBO_MODE.change, "Change");
  assert.equal(qboModeLabel("keeps_books"), "QuickBooks keeps my books");
  assert.equal(qboModeLabel("moving_to_stella"), "Moving to STELLA");
  assert.equal(qboModeLabel(null), "QuickBooks keeps my books", "a connection made before the choice sends to QuickBooks, which is this mode");
  assert.match(APP_PAGE_SRC, /params\.get\("qbo"\)/, "back from Intuit: the page says what happened");
});

// ── 3. health in the hub ─────────────────────────────────────────────────────────────────────────
test("the strip's last check cell reads like the mockup: Today 11:45 AM", () => {
  const now = new Date(2026, 10, 25, 14, 0);
  assert.equal(lastCheckWords(new Date(2026, 10, 25, 11, 45), now), "Today 11:45 AM");
  assert.equal(lastCheckWords(new Date(2026, 10, 24, 18, 5), now), "Nov 24 6:05 PM");
  assert.equal(lastCheckWords(null, now), "Checking...");
  assert.equal(HUB.stripLastCheck, "last check");
});

test("every reason is one plain sentence from the words file, never the app's own code", () => {
  const fallback = "QuickBooks stopped accepting IDA's access. Reconnect to keep sending.";
  assert.equal(plainReason("The QuickBooks connection expired. Press Connect QuickBooks to sign in again.", fallback), "The QuickBooks connection expired. Press Connect QuickBooks to sign in again.");
  for (const raw of ["invalid_grant", "AADSTS70008: The refresh token has expired", "401 Unauthorized", "ITEM_LOGIN_REQUIRED", "Error: token expired", "{\"error\":\"x\"}", "https://graph.microsoft.com/v1.0 failed", "token_expired", "", null, undefined, "Request failed with status code 400"]) {
    assert.equal(plainReason(raw, fallback), fallback, String(raw));
  }
  assert.equal(qboLive({ connected: true, status: "needs_reconnect", last_error: "invalid_grant" }).why, RECONNECT_WORDS.quickbooks);
  assert.equal(gustoLive({ connections: [{ provider: "gusto", configured: true, state: "needs_reconnect", last_error: "401 Unauthorized" }] }).why, RECONNECT_WORDS.gusto);
  for (const s of [RECONNECT_WORDS.quickbooks, RECONNECT_WORDS.gusto, RECONNECT_WORDS.social("LinkedIn", null), RECONNECT_WORDS.social("Facebook", "Nov 14")]) {
    assert.match(s, /^[A-Z][^_{}<>]+\.$/, s);
    assert.doesNotMatch(s, /[–—]|\btenant\b|\btoken\b|OAuth/i, s);
  }
});

test("social connections: LUMEN's rule read from the list the Portal already has (expired = needs reconnect; your own Disconnect is not a break)", () => {
  const strict = { strict: true };
  const li = socialLive([{ platform: "linkedin", status: "expired", display_name: "Smith Plumbing", last_refreshed_at: "2026-11-14T15:00:00Z", last_refresh_error: "invalid_grant: token revoked" }], strict).linkedin;
  assert.equal(li.state, "needs_reconnect");
  assert.match(li.why, /^LinkedIn stopped accepting IDA's access after Nov 14 /);
  assert.match(li.why, /Posts to LinkedIn will not go out until you reconnect\.$/);
  assert.doesNotMatch(li.why, /invalid_grant|token/);
  assert.equal(li.detail, "Smith Plumbing · My Brand");
  assert.equal(socialLive([{ platform: "facebook", status: "revoked", display_name: "Smith" }], strict).facebook.state, "not_connected", "a Disconnect the owner pressed is not amber");
  assert.equal(socialLive([{ platform: "facebook", status: "expired", display_name: "Old" }, { platform: "facebook", status: "active", display_name: "Smith" }], strict).facebook.state, "connected", "connected again: nothing to reconnect");
  assert.match(HUB_PAGE, /readSocial\(\)\.then\(\(c\) => put\(socialLive\(c, \{ strict: INTEGRATIONS_APP_PAGES \}\)\)\)/, "the same GET /api/v1/social-oauth/connections, no new address");
  const hook = read("src/hooks/useSocialConnectionsReader.ts");
  assert.match(hook, /\/api\/v1\/social-oauth\/connections/);
});

test("Reconnect goes straight to the app's own sign-in, with Use a different account under it (screen 2)", () => {
  const row = (key, state = { state: "needs_reconnect" }) => ({ app: routedApps(true).find((a) => a.key === key), name: key, state, group: "needs_you" });
  assert.deepEqual(reconnectPlan(row("ms_calendar", { state: "needs_reconnect", reconnectProvider: "microsoft365" }), true), { kind: "calendar", provider: "microsoft365" });
  assert.deepEqual(reconnectPlan(row("google_calendar", { state: "needs_reconnect", reconnectProvider: "google" }), true), { kind: "calendar", provider: "google" });
  for (const n of ["linkedin", "facebook", "instagram"]) assert.deepEqual(reconnectPlan(row(n), true), { kind: "social", platform: n });
  assert.deepEqual(reconnectPlan(row("quickbooks"), true), { kind: "quickbooks" });
  assert.deepEqual(reconnectPlan(row("ga4"), true), { kind: "google" });
  assert.deepEqual(reconnectPlan(row("search_console"), true), { kind: "google" });
  assert.deepEqual(reconnectPlan(row("stripe"), true), { kind: "stripe" });
  // A bank signs in again inside its own window on the bank page; payroll on the Payroll page.
  assert.deepEqual(reconnectPlan(row("banks"), true), { kind: "page", to: "/app/services/stella_settings_bank" });
  assert.deepEqual(reconnectPlan(row("gusto"), true), { kind: "page", to: "/app/services/argus/payroll" });
  // The addresses are the ones each product's own screen uses.
  // Social: both screens open the window through ONE helper that asks platform-api for the signed start
  // link (D-PLATFORM-SOCIAL-START-OPEN); the bare ?tenantId= address is refused by platform-api (13 Dec 2026).
  assert.match(read("src/pages/myBrand/SocialChannelsPage.tsx"), /socialStartAddress\(platformHost, platform,/, "Social Channels uses the shared start");
  assert.match(HUB_PAGE, /socialStartAddress\(platformHost, platform, tenantId, headers\)/, "Reconnect uses the same start");
  assert.match(HUB_PAGE, /if \(attempt === socialAttempt\.current\) popup\.location\.replace\(address\)/, "only the latest Reconnect click moves the shared window");
  assert.match(HUB_PAGE, /if \(attempt !== socialAttempt\.current\) return;\s*popup\.close\(\)/, "an older click's error never closes the newer window");
  assert.match(HUB_PAGE, /^const socialAttempt = \{ current: 0 \};/m, "the click counter outlives the page, so leaving and coming back cannot reset it");
  assert.doesNotMatch(HUB_PAGE, /social-oauth\/\$\{platform\}\/start\?tenantId/, "Reconnect never opens the bare start address");
  assert.match(HUB_PAGE, /\/booking\/calendar\/\$\{provider\}\/connect/);
  assert.match(HUB_PAGE, /oliver\.post<\{ auth_url: string \}>\("\/accounting\/qbo\/connect", \{ from: "integrations" \}\)/);
  assert.match(HUB_PAGE, /oliver\.post<\{ onboardingUrl: string \}>\("\/settings\/stripe\/connect"\)/);
  assert.match(HUB_PAGE, /connectGoogle\(\{ \.\.\.googleSite, setupMode: "ARION_AUTO_SETUP", returnUrl: /);
  // Under the button: Use a different <provider> account.
  assert.equal(HUB.differentAccount("Microsoft"), "Use a different Microsoft account");
  assert.equal(HUB.differentAccount(APPS.find((a) => a.key === "instagram").provider), ACCOUNT_STEP.instagram.switchLabel);
  assert.equal(HUB.differentAccount(APPS.find((a) => a.key === "linkedin").provider), ACCOUNT_STEP.linkedin.switchLabel);
  assert.match(HUB_PAGE, /data-hub-different=\{r\.app\.key\}>\{HUB\.differentAccount\(r\.app\.provider\)\}/);
  assert.match(HUB_PAGE, /accountStepFor\(plan\.platform\)/, "a social app's own way to use another account (its sign-out, then Connect)");
});

test("the amber row and the phone banner (screens 2 and 8)", () => {
  const live = {
    ms_calendar: { state: "needs_reconnect", detail: "sam@smithplumbing.com · OLIVER Booking", why: "Microsoft stopped accepting IDA's access.", reconnectProvider: "microsoft365" },
    quickbooks: { state: "connected", detail: "Company 1" },
  };
  const rows = connectedRows(live, routedApps(true));
  assert.equal(rows[0].group, "needs_you", "the amber row is first");
  assert.deepEqual(stripCounts(rows), { connected: 2, needsYou: 1, waiting: 0 });
  assert.equal(tileView(APPS.find((a) => a.key === "ms_calendar"), live, new Set()).pill.text, "Needs reconnect");
  assert.equal(HUB.phoneBanner("Microsoft 365 calendar"), "Microsoft 365 calendar needs reconnecting.");
  assert.match(HUB_PAGE, /<div className="ih-banner warn ih-phone-only" data-hub-phone-banner>\s*<b>\{HUB\.phoneBanner\(needsYou\[0\]\.name\)\}<\/b>\{" "\}\s*<button type="button" className="ih-lnk" onClick=\{\(\) => void reconnect\(needsYou\[0\]\)\}>\{HUB\.reconnect\}<\/button>/);
  assert.match(HUB_PAGE, /r\.group === "needs_you" && r\.state\.why && <div className="why">\{r\.state\.why\}<\/div>/);
  assert.match(CSS, /\.ih-phone-only\{display:none\}/);
});

// ── Gate B: tutorials in the same change ─────────────────────────────────────────────────────────
test("Gate B: a How To section for every new screen, taught only when the build has it; the Tour says the same", async () => {
  const { TOPIC } = await import("../src/help/howto/integrations-hub.ts");
  const headings = TOPIC.sections.map((s) => s.heading);
  for (const h of ["The Google Analytics page", "The Search Console page", "The Bing Webmaster Tools page", "The Google Business Profile page", "The Stripe page", "The Lead intake address page", "The QuickBooks connect window: how you use QuickBooks"]) {
    assert.ok(headings.includes(h), h);
    const s = TOPIC.sections.find((x) => x.heading === h);
    assert.ok(s.steps.length >= 4, `${h}: real steps`);
    assert.match(s.steps[0], /^Open Automations & Integrations → Connections → Integrations/, `${h}: starts from the real path`);
    assert.ok(s.asks.some((a) => a.startsWith("i'm having problems")), `${h}: a problem phrasing`);
    assert.doesNotMatch(s.steps.join(" "), /\btenant\b|[–—]/i);
  }
  // The exact button words the steps teach are the words on the screens.
  const words = TOPIC.sections.flatMap((s) => s.steps).join(" ");
  for (const w of ["Change property", "Save selections", "Use a different Google account", "Exclude my current network", "Connecting: verifying ownership...", "Advanced: use my own Bing account", "Verify & Connect", "Select Business", "Continue setup", "Manage", "Rotate key", QBO_MODE.title, QBO_MODE.keeps.label, QBO_MODE.moving.label, QBO_MODE.continue, QBO_MODE.change]) assert.ok(words.includes(w), w);
  assert.equal(headings[headings.length - 1], "Troubleshooting: when a connection or a request does not work");
  assert.match(TOPIC.sections[TOPIC.sections.length - 1].steps.at(-1), /send the support ticket\.$/);
  const howto = read("src/help/howto/integrations-hub.ts");
  assert.match(howto, /const ON = INTEGRATIONS_APP_PAGES;/);
  assert.match(howto, /\.\.\.\(ON \? APP_PAGE_SECTIONS : \[\]\),/, "switch off: the How To teaches the screens of today");
  const tour = read("src/journeys/content/argusPages.ts");
  assert.match(tour, /body: INTEGRATIONS_APP_PAGES\s+\? "Each tile has the app's logo/);
  assert.match(tour, /Reconnect opens that app's own sign-in straight away, and Use a different account under it/);
});

test("no screen text says tenant, and the new pages keep the hub's look", () => {
  for (const src of [TEMPLATE, APP_PAGE_SRC, APP_PAGES_SRC, HUB_PAGE]) assert.doesNotMatch(src, />[^<{]*\btenant\b/i);
  for (const src of [TEMPLATE, APP_PAGES_SRC]) assert.doesNotMatch(src, /[–—]/, "no long dashes");
});

// 26 Nov 2026 (clicked on the review stack): a tile far down the hub (Google Analytics) opened its page
// scrolled 299 px down, title and Connect off screen: the shell keeps its scroll between pages.
test("an app page opens at its top, whatever the hub was scrolled to", () => {
  assert.match(TEMPLATE, /const top = useRef<HTMLDivElement>\(null\);/);
  assert.match(TEMPLATE, /useEffect\(\(\) => \{ top\.current\?\.scrollIntoView\(\{ block: "start" \}\); \}, \[app\.key\]\);/);
  assert.match(TEMPLATE, /data-integration-app=\{app\.key\} ref=\{top\}/);
});

test("socialStartAddress: the signed start link, the owner's words on a refusal, the old address only from an old platform-api (404)", async () => {
  const { socialStartAddress } = await import("../src/lib/socialConnect.ts");
  const answer = (status, body) => async (url, init) => { answer.last = { url, init }; return { status, ok: status < 300, json: async () => body }; };
  let f = answer(200, { data: { path: "/api/v1/social-oauth/linkedin/start?ticket=abc" } });
  assert.equal(await socialStartAddress("https://p.example", "linkedin", "T 1", { Authorization: "Bearer x" }, f), "https://p.example/api/v1/social-oauth/linkedin/start?ticket=abc");
  assert.equal(answer.last.url, "https://p.example/api/v1/social-oauth/linkedin/start-link");
  assert.equal(answer.last.init.method, "POST");
  f = answer(403, {});
  await assert.rejects(socialStartAddress("https://p.example", "facebook", "T", {}, f), /not a member of this business/);
  f = answer(200, { data: { path: "https://evil.example/x" } });
  await assert.rejects(socialStartAddress("https://p.example", "facebook", "T", {}, f), /could not start/);
  f = answer(404, {});
  assert.equal(await socialStartAddress("https://p.example", "instagram", "T 1", {}, f), "https://p.example/api/v1/social-oauth/instagram/start?tenantId=T%201");
});
