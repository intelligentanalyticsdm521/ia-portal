// test/argus-card-included-badge.test.mjs - D-ARGUS-CARD-NOT-SUBSCRIBED-WHEN-INCLUDED (walk 17 Nov 2026):
// Account menu > Business settings > Plan & Pricing > Your products > ARGUS card showed the badge NOT
// SUBSCRIBED beside "ARGUS Business, included with your SPARK Business plan."
//
// The line comes from argusLevel(...).via (lib/argusPlans.ts, a Pro or Business plan on another product);
// the badge read only an "argus" subscription row. Fix: argusCardLevel (the card's own level, from the same
// live rows) decides both, and when it says included the badge says Included in the Active badge's style.
//
// esbuild bundles the REAL SubscriptionBillingTab (TenantSettings.tsx) and ArgusPlanCardDetails; the sign-in,
// the billing read and the other products' own card parts are stubbed.
//
// MUTATION-TESTED: `argusIncluded ? INCLUDED_BADGE : BADGE[state]` back to `BADGE[state]` -> red (badge
// "Not subscribed"), restored -> green.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { installDom, bundleForDom, MOUNT_SOURCE } from "./helpers/domBundle.mjs";

const dom = installDom("http://localhost/app/settings/plan-pricing");
const live = (product, tier, extra = {}) => ({ product, tier, status: "active", monthly_usd: 99, current_period_end: "2026-12-17T00:00:00Z", cancel_at_period_end: false, ...extra });

const nothing = (names) => names.map((n) => `export function ${n}() { return null; }`).join("\n");
let ui;
before(async () => {
  ui = await bundleForDom({
    entry: `${MOUNT_SOURCE}
      import { MemoryRouter } from "react-router-dom";
      import { SubscriptionBillingTab } from "./src/pages/settings/TenantSettings.tsx";
      export function page() { return createElement(MemoryRouter, { initialEntries: ["/app/settings/plan-pricing"] }, createElement(SubscriptionBillingTab)); }
    `,
    stubs: {
      "app/AppState": "export function useAppState() { return { activeTenantId: 'biz-1', ownedProducts: new Set(), bootstrap: null }; }",
      "auth/useAccessToken": "const getToken = async () => ({ accessToken: 't' }); export function useAccessToken() { return { getToken }; }",
      "hooks/useBillingViewer": "export function useBillingViewer() { return 'admin'; } export default useBillingViewer;",
      "lib/billingApi": "export async function fetchSubscriptionsShared() { return globalThis.__SUBS; }",
      "components/billing/SparkPlanCardDetails": nothing(["SparkPlanCardDetails"]),
      "components/billing/StellaPlanCardDetails": nothing(["StellaPlanCardDetails"]),
      "components/billing/UsageAndSalesAddOns": nothing(["UsageAndSalesAddOns"]),
      "components/billing/CatalogPlanPicker": nothing(["CatalogPlanPicker"]),
      "components/ProductPlanStatus": nothing(["ProductPlanStatus"]),
      "components/SubscriptionHistoryList": nothing(["SubscriptionHistoryList"]),
      "pages/settings/PaymentsPayoutsCard": nothing(["PaymentsPayoutsCard"]),
    },
  });
});
after(() => { dom.window.close(); });

const settle = async () => { for (let i = 0; i < 10; i += 1) await ui.act(async () => { await new Promise((r) => setTimeout(r, 5)); }); };
const argusCard = (host) => host.querySelector('[data-plan-card="argus"]');
const badgeOf = (card) => card.querySelector("span.rounded-full.uppercase");
const activeBadgeCls = (host) => badgeOf(host.querySelector('[data-plan-card="spark"]')).getAttribute("class");

test("SPARK Business, no ARGUS row: the ARGUS card says included and its badge says Included", async () => {
  globalThis.__SUBS = { owner: false, subscriptions: [live("spark", "business")], history: [] };
  const v = ui.mountNode(ui.page());
  await settle();
  const card = argusCard(v.host);
  assert.ok(card, "the ARGUS card is on Plan & Pricing");
  assert.equal(card.querySelector("[data-argus-current]")?.textContent, "ARGUS Business, included with your SPARK Business plan.");
  const badge = badgeOf(card);
  assert.equal(badge?.textContent, "Included", "the badge says Included, never Not subscribed");
  assert.equal(badge.getAttribute("class"), activeBadgeCls(v.host), "the existing Active badge style");
  v.unmount();
});

test("nothing includes ARGUS (SPARK Standard): the card says ARGUS Free and the badge is unchanged", async () => {
  globalThis.__SUBS = { owner: false, subscriptions: [live("spark", "standard")], history: [] };
  const v = ui.mountNode(ui.page());
  await settle();
  const card = argusCard(v.host);
  assert.equal(card.querySelector("[data-argus-current]")?.textContent, "ARGUS Free, with every IDA account.");
  assert.equal(badgeOf(card)?.textContent, "Not subscribed");
  v.unmount();
});

test("a canceled SPARK Business row includes nothing (the card's own rule, one fact for line and badge)", async () => {
  globalThis.__SUBS = { owner: false, subscriptions: [live("spark", "business", { status: "canceled" })], history: [] };
  const v = ui.mountNode(ui.page());
  await settle();
  const card = argusCard(v.host);
  assert.doesNotMatch(card.querySelector("[data-argus-current]")?.textContent || "", /included with/);
  assert.notEqual(badgeOf(card)?.textContent, "Included");
  v.unmount();
});
