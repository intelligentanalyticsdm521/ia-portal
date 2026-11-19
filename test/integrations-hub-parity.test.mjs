// Gate D (WORK_PROCESS section 9): the Integrations hub replaces the five-card ARGUS > Connections >
// Integrations page (src/pages/argus/ArgusConnectionsPage.tsx + lib/argusSettings CONNECTIONS_*). The old
// screen's feature list is READ FROM ITS CODE below; every row is "port" (approved mockup's Gate D table,
// Brandon 19 Nov 2026) or "later" (Q1 2027, named, not dropped). This test fails while any port row is
// missing from the hub, and fails when the old screen grows a feature this list does not know. It blocks the
// switch and the retire; retiring the old file needs Brandon's Pass after he walks both.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { CONNECTIONS_CARDS, CONNECTIONS_TITLE, CONNECTIONS_INTRO } from "../src/lib/argusSettings.ts";
import { APPS, HUB, tileView, gustoLive } from "../src/lib/integrationsHub.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
const OLD = code(read("src/pages/argus/ArgusConnectionsPage.tsx"));
const HUB_PAGE = code(read("src/pages/argus/IntegrationsHubPage.tsx"));
const appTo = (to) => APPS.filter((a) => a.to === to);

/** The old page's features, from its code: each card of CONNECTIONS_CARDS, then what the page itself draws. */
function oldFeatures() {
  const rows = CONNECTIONS_CARDS.map((c) => ({ id: `card:${c.label}`, what: `Card "${c.label}"${c.to ? ` (opens ${c.to})` : " (Coming, no link)"}${c.badge ? `, ${c.badge} badge` : ""}` }));
  if (OLD.includes("{CONNECTIONS_TITLE}")) rows.push({ id: "title", what: `Title "${CONNECTIONS_TITLE}"` });
  if (OLD.includes("{CONNECTIONS_INTRO}")) rows.push({ id: "intro", what: `Intro "${CONNECTIONS_INTRO}"` });
  if (/c\.badge &&/.test(OLD)) rows.push({ id: "badge", what: "A card's badge (Payroll: NEW)" });
  if (/\/ledger\/payroll\/overview/.test(OLD) && /cardStateWords/.test(OLD)) rows.push({ id: "payroll-state", what: "Payroll state line read live from STELLA (Connected: Gusto / amber Needs reconnect)" });
  if (/grid gap-3 sm:grid-cols-2 lg:grid-cols-3/.test(OLD)) rows.push({ id: "grid", what: "Grid 1 / 2 / 3 columns" });
  if (/<Link to=\{c\.to\}/.test(OLD)) rows.push({ id: "card-links", what: "Each card's title opens its page" });
  return rows;
}

/** Each row's decision and the check that it is in the hub. */
const DECISIONS = {
  "card:Connected Accounts": { decision: "port", check: () => {
    // Connected tab + every app Connected Accounts holds, each opening it until the per-app pages (later).
    assert.ok(HUB_PAGE.includes('data-hub-tab={t}') && HUB.tabs.connected === "Connected");
    for (const k of ["ga4", "search_console", "bing", "stripe", "gbp", "lead_intake"]) assert.equal(APPS.find((a) => a.key === k)?.to, "/app/settings/integrations", k);
  } },
  "card:Webhook connections": { decision: "port", check: () => assert.equal(appTo("/app/services/flow_custom_steps")[0]?.category, "custom") },
  "card:Webhooks": { decision: "port", check: () => assert.equal(appTo("/app/services/argus/webhooks")[0]?.category, "custom") },
  "card:Payroll": { decision: "port", check: () => {
    assert.deepEqual(appTo("/app/services/argus/payroll").map((a) => a.key).slice(0, 2), ["gusto", "payroll_report"], "Gusto and Import a payroll report open the Payroll page");
  } },
  "card:QuickBooks, an outside website and more": { decision: "port", check: () => {
    assert.ok(APPS.some((a) => a.key === "quickbooks"));
    assert.ok(APPS.filter((a) => a.kind === "coming").every((a) => tileView(a, {}, new Set()).action.label === HUB.tellMe), "Coming tiles carry Tell me");
    assert.ok(APPS.some((a) => a.key === "webhook_conns"), "an outside website: a webhook connection");
  } },
  title: { decision: "port", check: () => { assert.equal(HUB.title, CONNECTIONS_TITLE); assert.ok(HUB_PAGE.includes("{HUB.title}")); } },
  intro: { decision: "port", check: () => assert.ok(HUB_PAGE.includes("{HUB.intro}"), "the hub header's intro (the mockup's new sentence)") },
  badge: { decision: "port", check: () => assert.match(HUB_PAGE, /const hl = app\.key === "quickbooks" \|\| app\.key === "gusto";/, "the new apps are ringed (the mockup's .tile.hl)") },
  "payroll-state": { decision: "port", check: () => {
    assert.match(HUB_PAGE, /stella\.get<PayrollOverview>\("\/ledger\/payroll\/overview"\)\.then\(\(o\) => put\(\{ gusto: gustoLive\(o\)/);
    assert.equal(gustoLive({ connections: [{ provider: "gusto", configured: true, state: "connected", company_name: "Smith" }] }).state, "connected");
    assert.equal(gustoLive({ connections: [{ provider: "gusto", configured: true, state: "needs_reconnect" }] }).state, "needs_reconnect");
  } },
  grid: { decision: "port", check: () => assert.match(read("src/pages/argus/hubStyles.ts"), /\.ih-tiles\{display:grid;grid-template-columns:repeat\(auto-fill/) },
  "card-links": { decision: "port", check: () => assert.ok(HUB_PAGE.includes("<Link to={app.to} className=\"ih-lnk\" data-hub-open={app.key}>")) },
};

test("the old screen's feature list comes from its code, and every row has a decision", () => {
  const rows = oldFeatures();
  assert.ok(rows.length >= 11, `read ${rows.length} features from the old page`);
  const unknown = rows.filter((r) => !DECISIONS[r.id]).map((r) => r.what);
  assert.deepEqual(unknown, [], "a feature of the old page with no port / drop / later decision");
  for (const d of Object.values(DECISIONS)) assert.ok(["port", "later"].includes(d.decision), "drop needs Brandon's own yes");
});

for (const r of oldFeatures()) {
  const d = DECISIONS[r.id];
  if (d?.decision === "port") test(`port: ${r.what}`, () => d.check());
}

// B. Settings > Connected Accounts & Integrations and D. the product cards: kept exactly as they are until the
// per-app pages are built (LATER, Q1 2027) and Brandon walks both; the hub links to them, nothing moves.
test("later rows stay where they are, so nothing is lost: Settings > Connected Accounts and the product cards", () => {
  assert.match(read("src/pages/settings/TenantSettings.tsx"), /export function ConnectedAccountsTab\(\)/);
  for (const card of ["GooglePropertyModal", "InternalTrafficCard", "GbpIntegrationCard", "OliverStripeConnectCard", "OliverLeadIntakeCard"]) assert.match(read("src/pages/settings/TenantSettings.tsx"), new RegExp(`function ${card}\\b`), card);
  assert.ok(existsSync(new URL("../src/pages/oliver/QuickBooksCard.tsx", import.meta.url)), "OLIVER > Settings QuickBooks card");
  assert.ok(existsSync(new URL("../src/pages/oliver/CalendarSyncCard.tsx", import.meta.url)), "OLIVER > Booking > Calendar sync");
  assert.ok(existsSync(new URL("../src/pages/myBrand/SocialChannelsPage.tsx", import.meta.url)), "My Brand > Social Channels");
  assert.ok(existsSync(new URL("../src/pages/stella/StellaBankPage.tsx", import.meta.url)), "STELLA > Bank and card accounts");
  assert.ok(existsSync(new URL("../src/pages/argus/ArgusPayrollPage.tsx", import.meta.url)), "the Payroll page");
  assert.ok(existsSync(new URL("../src/pages/argus/ArgusConnectionsPage.tsx", import.meta.url)), "the old page stays until Brandon's Pass after walking both");
});
