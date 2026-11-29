// D-ARION-CONNECT-GSC-GOES-HOME (17 Nov 2026): on Digital Presence > Dashboard
// the "Connect Google Search Console" hint's button went to
// /app/services/arion_onboarding, a key ServiceRouter answers with a redirect
// to Home (the Get Started page was removed 17 Jun 2026). Every setup hint's
// button, and the consultant's per-product "setup" landing, must open a route
// that renders a page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const overview = read("src/pages/arion/ArionOverviewPage.tsx");
const workspace = read("src/pages/consulting/ConsultingTenantWorkspacePage.tsx");
const router = read("src/pages/ServiceRouter.tsx");
const catalog = read("src/config/serviceCatalog.ts");
const app = read("src/App.tsx");

/** Components ServiceRouter defines as nothing but a redirect, e.g. `const X = () => <Navigate to="/app" replace />`. */
const REDIRECT_ONLY = new Set([...router.matchAll(/const (\w+) = \(\) => <Navigate to=/g)].map((m) => m[1]));

/** Why `to` is not a page an owner lands on, or null when it is one. */
function deadReason(to) {
  const path = to.split(/[?#]/)[0];
  const svc = /^\/app\/services\/([a-z0-9_]+)$/.exec(path);
  if (svc) {
    const key = svc[1];
    if (!new RegExp(`\\{ key: '${key}',[^\\n]*route: '/app/services/${key}'`).test(catalog)) return `${key} is not in the service catalog`;
    const c = new RegExp(`case '${key}':([^\\n]*)`).exec(router);
    // A few keys are rendered by an `if (service.key === '...')` block instead of a switch case.
    if (!c) return new RegExp(`if \\([^\\n]*service\\.key === '${key}'[^\\n]*\\) \\{\\n\\s+return \\(\\n\\s+<PageErrorBoundary`).test(router) ? null : `ServiceRouter has no case for ${key}`;
    if (/return <Navigate /.test(c[1])) return `ServiceRouter redirects ${key} elsewhere`;
    const el = /= <(\w+)/.exec(c[1]);
    if (el && REDIRECT_ONLY.has(el[1])) return `ServiceRouter renders ${key} as ${el[1]}, which only redirects`;
    return null;
  }
  const rel = /^\/app\/(.+)$/.exec(path);
  if (!rel) return `${to} is not a portal address`;
  const route = new RegExp(`<Route path="${rel[1]}" element=\\{<(\\w+)`).exec(app);
  if (!route) return `App.tsx has no route for ${path}`;
  if (route[1] === "Navigate") return `App.tsx redirects ${path} elsewhere`;
  return null;
}

function setupHintDestinations() {
  // RR-a4.2 (28 Nov 2026): the hints are one list the Connections tab draws (<SetupHints hints={hints} />).
  const start = overview.indexOf("const hints: SetupHint[] = [");
  assert.ok(start > 0, "the Dashboard has its setup hints");
  assert.ok(overview.includes("<SetupHints hints={hints}"), "the Connections tab draws them");
  const end = overview.indexOf("\n  ];\n", start);
  assert.ok(end > start, "the setup hints list closes");
  const block = overview.slice(start, end);
  return [...block.matchAll(/id: "([a-z_]+)"[\s\S]*?cta: \{ label: "([^"]+)", to: "([^"]+)" \}/g)]
    .map((m) => ({ id: m[1], label: m[2], to: m[3] }));
}

test("the Dashboard still has its five setup hints, each with a button", () => {
  const hints = setupHintDestinations();
  assert.deepEqual(hints.map((h) => h.id), [
    "arion_gsc_not_connected", "arion_gbp_not_connected", "arion_apple_not_claimed", "arion_no_seo", "arion_install_plugin",
  ]);
});

test("every setup hint's button opens a page that renders", () => {
  for (const h of setupHintDestinations()) {
    assert.equal(deadReason(h.to), null, `"${h.label}" (${h.id}) goes to ${h.to}`);
  }
});

test("Connect Google Search Console opens Connected Accounts, where the Search Console card is", () => {
  const gsc = setupHintDestinations().find((h) => h.id === "arion_gsc_not_connected");
  assert.equal(gsc.to, "/app/settings/integrations");
  // The page that route renders lists Google Search Console among its cards.
  const settings = read("src/pages/settings/TenantSettings.tsx");
  assert.match(settings, /key: 'gsc', name: 'Google Search Console'/);
  assert.match(read("src/pages/settings/SettingsRoutes.tsx"), /export function IntegrationsSettingsPage\(\)[\s\S]{0,300}<ConnectedAccountsTab \/>/);
});

test("the consultant's per-product setup landings all open a page that renders", () => {
  const start = workspace.indexOf("const PRODUCT_SETUP_ROUTE");
  assert.ok(start > 0, "the workspace has its setup landings");
  const block = workspace.slice(start, workspace.indexOf("};", start));
  const routes = [...block.matchAll(/(\w+):\s+"([^"]+)"/g)].map((m) => ({ product: m[1], to: m[2] }));
  assert.equal(routes.length, 5);
  for (const r of routes) assert.equal(deadReason(r.to), null, `${r.product} setup goes to ${r.to}`);
});

test("mutation check: dead, made-up and redirected destinations are all caught", () => {
  assert.match(deadReason("/app/services/arion_onboarding"), /only redirects/);
  assert.match(deadReason("/app/services/arion_made_up_page"), /not in the service catalog/);
  assert.match(deadReason("/app/services/arion_seo_opportunities"), /redirects|not in the service catalog/);
  assert.match(deadReason("/app/settings/made-up"), /no route/);
  assert.match(deadReason("https://example.com/x"), /not a portal address/);
  assert.equal(deadReason("/app/services/arion_business_listings?tab=apple"), null);
});
