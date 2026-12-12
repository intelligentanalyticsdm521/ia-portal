// Command Center load review (15 Nov 2026, production, one business): about 20 API calls per
// load, median 2.5 s, the services database at 100% DTU during each load. The owner keeps the
// database as it is, so the page asks less: these tests pin each change.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { setupCalls } from "../src/components/command/setupCalls.ts";

const T = "A0000001-0000-0000-0000-000000000001";
const read = (rel) => readFileSync(new URL(`../src/${rel}`, import.meta.url), "utf8");

function recorder() {
  const calls = [];
  const rec = (kind) => (path, body) => { calls.push({ kind, path, body }); return Promise.resolve(null); };
  return { calls, api: { get: rec("get"), post: rec("post"), getFounder: rec("getFounder"), postFounder: rec("postFounder") } };
}

test("Finish setup card: status() asks for the card view (founder and owner); load() is unchanged", async () => {
  const f = recorder();
  await setupCalls(f.api, true, T).status();
  await setupCalls(f.api, true, T).load();
  assert.deepEqual(f.calls.map((c) => `${c.kind} ${c.path}`), [
    `getFounder /admin/onboard-client/onboarding-progress?tenant_id=${T}&view=card`,
    `getFounder /admin/onboard-client/onboarding-progress?tenant_id=${T}`,
  ]);
  const o = recorder();
  await setupCalls(o.api, false, T).status();
  await setupCalls(o.api, false, T).load();
  assert.deepEqual(o.calls.map((c) => `${c.kind} ${c.path}`), [
    "get /setup/onboarding-progress?view=card",
    "get /setup/onboarding-progress",
  ]);
});

import {
  probeNeeded,
  sparkSignalsFromInputs,
  oliverSignalsFromInputs,
  arionDoneAcrossSites,
  applyDoneSteps,
} from "../src/components/command/getStartedModel.ts";

test("Get started: a product whose steps are all remembered done is not probed", () => {
  const keys = ["spark.contacts", "spark.leads", "spark.campaign", "spark.segment"];
  assert.equal(probeNeeded(keys, keys), false);
  assert.equal(probeNeeded(keys, ["spark.contacts", "spark.leads", "spark.campaign"]), true);
  assert.equal(probeNeeded(keys, null), true);
  // and skipping it changes nothing on screen: remembered steps tick whatever the probe says
  const unprobed = keys.map((key) => ({ key, product: "SPARK", label: key, description: "", route: "/", completed: false }));
  assert.ok(applyDoneSteps(unprobed, keys).every((s) => s.completed));
});

test("Get started: the inputs-bundle fallback applies the rules the card always applied", () => {
  assert.deepEqual(sparkSignalsFromInputs({ contact_totals: { active: 3 }, lead_funnel: [{ status: "new", n: 1 }], campaign_recent: { sends: 2, sent: 0 }, segments: [] }),
    { contacts: true, leads: true, campaign: false, segment: false });
  assert.deepEqual(sparkSignalsFromInputs(null), { contacts: false, leads: false, campaign: false, segment: false });
  assert.deepEqual(oliverSignalsFromInputs({ job_status: [{ status: "open", n: 0 }, { status: "done", n: 2 }], revenue_recent: { invoices: 0 }, quote_funnel: { total: 1 }, crew: { workers_with_assignments: 0 } }),
    { job: true, invoice: false, quote: true, crew: false });
});

test("Get started: ARION's light answer reads through the same across-sites rule", () => {
  const sites = [
    { siteId: "a", integrations: { googleAnalytics: false, googleSearchConsole: true, googleBusinessProfile: false }, serviceArea: null },
    { siteId: "b", integrations: { googleAnalytics: true, googleSearchConsole: false, googleBusinessProfile: false }, serviceArea: { state: "CO" } },
  ];
  assert.deepEqual(arionDoneAcrossSites(sites), { ga4: true, gsc: true, gbp: false, serviceArea: true });
});

test("Get started card: no probe while hidden or before this business's answers are in; light routes first", () => {
  const src = read("components/command/GetStartedCard.tsx");
  assert.match(src, /if \(!activeTenantId \|\| !prefsSettled \|\| hiddenNow\) return;/);
  assert.match(src, /if \(probeNeeded\(ARION_KEYS, done\)\)/);
  assert.match(src, /const askSpark = hasSpark && spark\.ready && probeNeeded\(SPARK_KEYS, done\);/);
  assert.match(src, /const askOliver = hasOliver && spark\.ready && probeNeeded\(OLIVER_KEYS, done\);/);
  assert.match(src, /const light = await getArionSetupSignals\(call\)\.catch\(\(\) => null\);/);
  // one LUMEN call for SPARK and OLIVER together
  assert.equal((src.match(/ia-insights\/setup-signals\?products=/g) || []).length, 1);
  // the remembered list is read through a ref: remembering a step never re-runs the probes
  assert.match(src, /\}, \[activeTenantId, hasArion, hasSpark, hasOliver, spark\.ready, prefsSettled, hiddenNow\]\);/);
  // the step keys never change (they are stored per business)
  for (const k of ["arion.ga4", "arion.gsc", "arion.serviceArea", "spark.contacts", "spark.leads", "spark.campaign", "spark.segment", "oliver.job", "oliver.invoice", "oliver.quote", "oliver.crew"]) {
    assert.match(src, new RegExp(`key: "${k.replace(".", "\\.")}"`));
  }
});

test("Business clock: AppShell's time-zone read asks the timezone view, not the full profile", () => {
  const hook = read("hooks/useBusinessTimeZone.ts");
  assert.match(hook, /await getBusinessTimeZone\(\{/);
  assert.doesNotMatch(hook, /getBusinessProfile\(/);
  assert.match(hook, /res\.profile\?\.timeZone \|\| res\.timeZoneFromAddress\?\.zone \|\| null/);
  const api = read("lib/platformApi.ts");
  assert.match(api, /'\/me\/business-profile\?view=timezone'/);
});

test("Dashboard figures: the five calls run side by side, each with its own failure handling", () => {
  const src = read("pages/command/CommandDashboard.tsx");
  const load = src.slice(src.indexOf("const load = useCallback(async () => {"), src.indexOf("useEffect(() => { load(); }, [load]);"));
  assert.match(load, /await Promise\.all\(jobs\);/);
  assert.equal((load.match(/jobs\.push\(\(async \(\) => \{/g) || []).length, 5);
  for (const p of ["/dashboard/today", "/dashboard/stats", "/overview/billing", "/api/v1/nps/summary?days=30", "/api/v1/insights/growth-velocity?days=30"]) {
    assert.ok(load.includes(`"${p}"`), p);
  }
  assert.match(load, /setOliverFailed\(true\)/);
});

test("Finish setup card reads the card view; the wizard still reads the full answer", () => {
  const card = read("components/command/UnifiedSetupCard.tsx");
  assert.match(card, /activeTenantId\)\.status<OnboardingProgress \| null>\(\)/);
  assert.doesNotMatch(card, /\)\.load</);
  const wizard = read("components/consulting/OnboardingWizardModal.tsx");
  assert.match(wizard, /setup\.load</);
});
