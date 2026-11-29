// test/agency-platform-screens.test.mjs — the agency platform screens
// (knowledge-base/walks/MOCKUP_AGENCY_PLATFORM_2026-11-10.html, built 16 Nov 2026, behind
// VITE_AGENCY_PLATFORM, off by default):
//   screen 2  Create your agency          pages/agency/AgencyStartPage.tsx at /agency/start
//   screen 3  Clients (agency workspace)  RequireAgencyWorkspaceRoute, AppShell's menu, useOliverApi
//   screen 4  who can open which client   components/agency/AgencyClientAccessCard.tsx on Team Members
//   screen 5  Your brand                  pages/settings/AgencyBrandPage.tsx at /app/settings/brand
//   question 10  the client's own agency brand after sign-in (useBusinessBrand, HeaderBar, footer line)
//   Founder > Agencies (approve, plan, wholesale table as settings: no number typed in the code)
//   Gate B: How To agency-platform, Tour and Self Guided steps in the Consulting journey.
// Run with --import ./scripts/test-ts-loader.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const ROOT = new URL("../", import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, ROOT), "utf8").replace(/\r\n/g, "\n");

const W = await import("../src/lib/agencyWorkspace.ts");
const { agencyPlatformFlag } = await import("../src/config/featureFlags.ts");

const AG = "aaaaaaaa-0000-4000-8000-000000000001";
const base = { enabled: true, isFounder: false, agencyGrant: AG.toUpperCase(), activeTenantId: AG, actingAsClient: false };

test("the switch: off unless VITE_AGENCY_PLATFORM is 1 / true / on / yes", () => {
  assert.equal(agencyPlatformFlag(undefined), false);
  assert.equal(agencyPlatformFlag({}), false);
  assert.equal(agencyPlatformFlag({ VITE_AGENCY_PLATFORM: "0" }), false);
  for (const v of ["1", "true", "ON", "yes"]) assert.equal(agencyPlatformFlag({ VITE_AGENCY_PLATFORM: v }), true, v);
});

test("agency workspace: only a person in their OWN agency with the switch on; the founder keeps the founder path", () => {
  assert.equal(W.agencyWorkspaceTenant(base), AG);
  assert.equal(W.agencyWorkspaceTenant({ ...base, enabled: false }), null, "switch off");
  assert.equal(W.agencyWorkspaceTenant({ ...base, activeTenantId: "bbbbbbbb-0000-4000-8000-000000000002" }), null, "working in another business");
  assert.equal(W.agencyWorkspaceTenant({ ...base, agencyGrant: null }), null, "a client's person");
  assert.equal(W.agencyWorkspaceTenant({ ...base, actingAsClient: true }), null, "inside a client's portal");
  assert.equal(W.agencyWorkspaceTenant({ ...base, isFounder: true }), null, "the founder answers through isFounder");
  assert.equal(W.canOpenAgencyWorkspace({ ...base, isFounder: true, enabled: false, agencyGrant: null }), true, "the founder unchanged, switch or not");
  assert.equal(W.canOpenAgencyWorkspace({ ...base, isFounder: true, actingAsClient: true }), false);
  assert.equal(W.canOpenAgencyWorkspace({ ...base, enabled: false }), false);
});

test("words: All clients / names / No clients yet; fees and percents never invented", () => {
  const clients = [{ id: "A", name: "Lakeview Dental" }, { id: "B", name: "Hill Country Roofing" }];
  assert.equal(W.clientsLabel(["a", "b"], clients), "All clients");
  assert.equal(W.clientsLabel(["A"], clients), "Lakeview Dental");
  assert.equal(W.clientsLabel([], clients), "No clients yet");
  assert.equal(W.feeWords(null), "Not set");
  assert.equal(W.feeWords(undefined), "Not set");
  assert.equal(W.feeWords(19900), "$199.00 a month");
  assert.equal(W.feeWords(0), "$0.00 a month");
  assert.equal(W.percentWords(null), "Not set");
  assert.equal(W.percentWords(1250), "12.5%");
  assert.equal(W.percentWords(2000), "20%");
  assert.equal(W.dollarsToCents(""), null);
  assert.equal(W.dollarsToCents("$199"), 19900);
  assert.ok(Number.isNaN(W.dollarsToCents("lots")));
  assert.equal(W.percentToBps("12.5%"), 1250);
  assert.ok(Number.isNaN(W.percentToBps("120")));
  assert.equal(W.agencyStatusWords("pending"), "Waiting for IDA to approve it");
});

test("footer line: only under an agency brand; Powered by follows the agency's setting", () => {
  assert.equal(W.agencyFooterLine(null), null);
  assert.equal(W.agencyFooterLine({ source: "platform", supportEmail: "x@y.z", poweredBy: "IDA" }), null);
  assert.equal(W.agencyFooterLine({ source: "agency", supportEmail: "help@northside.example", poweredBy: "IDA" }), "Help: help@northside.example · Powered by IDA");
  assert.equal(W.agencyFooterLine({ source: "agency", supportEmail: "help@northside.example", poweredBy: null }), "Help: help@northside.example");
});

test("routes: /agency/start public; agency workspace pages behind RequireAgencyWorkspaceRoute; Document Library founder only; Agencies founder only", () => {
  const app = read("src/App.tsx");
  assert.match(app, /<Route path="\/agency\/start" element={<AgencyStartPage \/>} \/>/);
  assert.match(app, /<Route path="admin\/consulting" element={<RequireAgencyWorkspaceRoute \/>}>/);
  assert.match(app, /<Route path="document-library" element={<RequireFounderRoute \/>}>/);
  assert.match(app, /<Route path="admin\/agencies" element={<RequireFounderRoute \/>}>/);
  assert.match(app, /<Route path="settings\/brand" element=/);
  const guard = read("src/app/RequireAgencyWorkspaceRoute.tsx");
  assert.match(guard, /if \(!canOpen\) return <Navigate to="\/app\/overview" replace \/>;/);
});

test("founder endpoints: an agency person is sent for their OWN agency, never the token's directory id; the founder unchanged", () => {
  const src = read("src/hooks/useOliverApi.ts");
  assert.match(src, /const founderScope: string \| null = isFounder \? BYPASS_TENANT_OVERRIDE : agencyTenantId;/);
  assert.match(src, /return oliverGet<T>\(instance, account, path, founderScope\);/);
  assert.match(src, /return oliverPost<T>\(instance, account, path, body, founderScope\);/);
  assert.match(src, /putFounder[\s\S]*?if \(!isFounder\)/, "the Agencies page's PUTs stay founder only");
});

test("menu: an agency person gets Clients, Work, Projects, then Onboard client, Your team, Your brand; the founder's menu unchanged", () => {
  const shell = read("src/components/AppShell.tsx");
  assert.match(shell, /if \(agencyWorkspace && !isFounder\) \{/);
  assert.match(shell, /AGENCY_WORKSPACE_KEYS\.has\(i\.key\)/);
  assert.match(shell, /if \(key === "consulting" && agencyWorkspace && !effectiveIsFounder\) \{ navigate\(AGENCY_HOME_ROUTE\); return; \}/);
  assert.equal(W.AGENCY_HOME_ROUTE, "/app/admin/consulting/clients");
  assert.deepEqual([...W.AGENCY_WORKSPACE_KEYS].sort(), ["consulting_onboard_client", "consulting_projects", "consulting_tickets", "consulting_workspace"]);
  assert.deepEqual(W.AGENCY_EXTRA_NAV.map((i) => i.label), ["Onboard client", "Your team", "Your brand"]);
  assert.ok(!W.AGENCY_WORKSPACE_KEYS.has("consulting_documents"), "the Document Library stays the founder's");
});

test("sign-up return and opening a client: only with the switch on", () => {
  const gate = read("src/app/AppGate.tsx");
  assert.match(gate, /if \(!tenants\.length && AGENCY_PLATFORM_ENABLED && wantsAgencyStart\(\)\) \{/);
  assert.match(gate, /const isAgencyPerson = AGENCY_PLATFORM_ENABLED && !!v\.user\?\.agencyGrant;/);
  assert.match(gate, /const isConsultantWorkspace = !!\(consultantTargetTid && \(isFounder \|\| isAgencyPerson\)\);/);
});

test("screen 2 Create your agency: the mockup's rows; owner from the sign-in; terms version from the server", () => {
  const s = read("src/pages/agency/AgencyStartPage.tsx");
  for (const words of ["Create your agency", "Agency name", "Owner", "(you, from your sign-in)", "I accept the{' '}", "partner terms", "for my agency.", "Create agency", "Next: add your first client, invite your team, and set your brand."]) {
    assert.ok(s.includes(words), words);
  }
  assert.match(s, /terms_version: status\.terms_version/);
  assert.doesNotMatch(s, /owner_email:/, "the page never sends an owner email");
  assert.match(s, /AGENCY_PLATFORM_ENABLED \?/, "off: the page says sign-up isn't open");
});

test("screen 4: the card shows only in an agency person's own agency, below the team list (nothing of Team Members dropped)", () => {
  const card = read("src/components/agency/AgencyClientAccessCard.tsx");
  assert.match(card, /if \(!agencyTenantId\) return null;/);
  for (const words of ["Person", "Role", "Clients they can open", "All clients", "Change", "Save"]) assert.ok(card.includes(words), words);
  assert.match(card, /put\(`\/agency\/team\/\$\{encodeURIComponent\(userId\)\}\/clients`, \{ client_ids: \[\.\.\.picked\] \}\)/);
  const routes = read("src/pages/settings/SettingsRoutes.tsx");
  const team = routes.slice(routes.indexOf("export function TeamMembersSettingsPage"));
  assert.ok(team.indexOf("<TeamTab />") < team.indexOf("<AgencyClientAccessCard />"), "the existing team list stays first");
});

test("screen 5 Your brand: the mockup's rows, the DNS record, the sender sentence, the preview footer", () => {
  const s = read("src/pages/settings/AgencyBrandPage.tsx");
  for (const words of ["Your brand", "Name your clients see", "Logo (light and dark backgrounds), icon", "Colors", "Portal address", "Add this DNS record to verify", "Email sender", "Domain not verified yet. Until the domain is verified, mail goes out as", "Support contact", "Save", "What your clients see"]) {
    assert.ok(s.includes(words), words);
  }
  assert.match(s, /purpose: 'agency_brand'/, "uploads never replace the agency's own business logo");
  assert.match(s, /'\/agency\/house-rules\/show_powered_by'/, "Powered by is the one setting (question 12)");
});

test("question 10: the top bar and the footer follow the business's own agency brand, only with the switch on", () => {
  const hook = read("src/hooks/useBusinessBrand.ts");
  assert.match(hook, /if \(!AGENCY_PLATFORM_ENABLED \|\| !activeTenantId \|\| !activeAccount\) \{ setBrand\(null\); return; \}/);
  assert.match(hook, /r\?\.data\?\.source === 'agency' \? r\.data : null/);
  assert.match(read("src/components/HeaderBar.tsx"), /agencyBrand\?\.logoHorizontalOnDark\s*\? <img src=\{agencyBrand\.logoHorizontalOnDark\}/);
  assert.match(read("src/components/HeaderBar.tsx"), /style=\{agencyBrand\?\.colors\.primary \? \{ background: agencyBrand\.colors\.primary \} : undefined\}/);
  assert.match(read("src/components/AppShell.tsx"), /<AgencyFooterLine \/>/);
});

test("Founder > Agencies: no fee or percent typed in the code; every number comes from the wholesale table", () => {
  const s = read("src/pages/admin/AgenciesPage.tsx");
  const code = s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(code, /\$\s?\d/, "no dollar amount");
  assert.doesNotMatch(code, /\b\d+(\.\d+)?\s?%/, "no percent");
  assert.doesNotMatch(code, /\b(199|19900|2000|2500|3000|3500|1250)\b/, "none of the decided numbers typed in");
  assert.match(code, /getFounder<Wholesale>\('\/platform\/wholesale'\)/);
  assert.match(code, /\/platform\/agencies\/\$\{encodeURIComponent\(a\.id\)\}\/approve/);
  assert.match(read("src/pages/PlatformAdminPage.tsx"), /\{AGENCY_PLATFORM_ENABLED && \(\s*<Link\s*to="\/app\/admin\/agencies"/);
});

test("words on the new screens: no 'tenant', no 'credits', no em or en dashes, no vendor names", () => {
  for (const f of ["src/pages/agency/AgencyStartPage.tsx", "src/pages/settings/AgencyBrandPage.tsx", "src/components/agency/AgencyClientAccessCard.tsx",
    "src/components/agency/AgencyFooterLine.tsx", "src/pages/admin/AgenciesPage.tsx", "src/lib/agencyWorkspace.ts",
    "src/help/howto/agency-platform.ts", "src/journeys/content/agencyPlatform.ts"]) {
    const s = read(f);
    const code = s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\{\/\*[\s\S]*?\*\/\}/g, "");
    const shown = [...code.matchAll(/(["'`>])([^"'`<>{}]*[A-Za-z][^"'`<>{}]*)\1?/g)].map((m) => m[2]).join("\n");
    assert.doesNotMatch(s, /[–—]/, `${f}: no em or en dash`);
    assert.doesNotMatch(shown.replace(/tenantId|activeTenantId|agencyTenantId|tenantFullName|tenantName|TenantId/g, ""), /\btenants?\b/i, `${f}: no "tenant"`);
    assert.doesNotMatch(shown, /\bcredits?\b/i, `${f}: no "credits"`);
    assert.doesNotMatch(shown, /\b(Microsoft Entra|Azure|Stripe|OpenAI|Anthropic|Claude)\b/, `${f}: no vendor names`);
  }
});

test("Gate B: the How To, the Tour and the Self Guided are registered and point at real steps", async () => {
  const { TOPIC } = await import("../src/help/howto/agency-platform.ts");
  const { AGENCY_PLATFORM_STEPS } = await import("../src/journeys/content/agencyPlatform.ts");
  const ids = new Set(AGENCY_PLATFORM_STEPS.map((s) => s.id));
  for (const id of TOPIC.tour) assert.ok(ids.has(id), id);
  for (const id of TOPIC.selfGuided) assert.ok(AGENCY_PLATFORM_STEPS.find((s) => s.id === id)?.doIt?.length, `${id} has practice steps`);
  assert.match(read("src/help/topics.ts"), /teamRolesAgency, agencyPlatform,/);
  // PBP-38 + PBP6-5 (29 Nov 2026): the agency stops carry the agency audience (forAgency).
  assert.match(read("src/journeys/consultingJourney.ts"), /\.\.\.AGENCY_PLATFORM_STEPS\.map\(forAgency\)\]/);
  assert.match(read("src/help/helpIndex.json"), /"agency-platform"/);
});
