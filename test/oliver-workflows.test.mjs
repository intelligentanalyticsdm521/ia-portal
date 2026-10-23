// OLIVER -> Workflow & Automations -> Workflows, and what is left of the
// phase-2 fix round's Portal checks.
//
// Flow phase 3 (15 Oct 2026): OLIVER's rules and the quote follow-up and
// overdue invoice reminders are each the business's own system flow on the one
// engine (oliver-api lib/systemFlows.js; platform-api templates oliver_*). The
// Rules and Message templates tabs (and lib/oliverRules.ts, the rule engine
// they drove and oliver-api's rule routes) are DELETED: OLIVER Workflows is the
// one list, Switch on / off is each flow's switch, History is its runs, and a
// message step's form is its wording. ARGUS -> Your team's review-ask door reads
// and writes its flow through platform-api /me/flows/by-source.
//
// Kept from the phase-2 fix round (verdict minors): no screen calls the deleted
// /api/v1/workflow-triggers; the flow screens' colors live on tokens in
// src/config/productTheme.ts; a locked template names the plan it needs; the
// qualify_trigger setting says what it does.
//
// MUTATIONS RUN (edit -> npm test -> restore), one per guard:
//   P1 OliverWorkflowsPage: put a role="tablist" back           -> "one list, no tabs" RED
//   P2 doors.ts doorWrite: PATCH /automations/rules again        -> argus-team-lib "the review ask switches its flow" RED
//   M4 templateNeeds: drop the locked[].needs fallback           -> "a locked template names the plan it needs" RED
//   M5 FlowsList: put back text-rose-700 on the template error   -> "no palette color outside productTheme" RED
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { screenWords } from "./helpers/screenWords.mjs";
import { normalizeTemplates, templateNeeds } from "../src/lib/flowDefinition.ts";
import { TONE } from "../src/config/productTheme.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const tick = (s) => s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");

// 23 Oct 2026 (Brandon: "Nothing is 'on it's own'"): OLIVER's Workflows page and
// menu row are gone; OLIVER's workflows are ARGUS -> Workflows ?tag=oliver, the
// one list, linked from the OLIVER Dashboard (flows/productWorkflowsLinks).
const PAGE = "src/components/flows/ProductWorkflowsLink.tsx";

// -- M2: the rule library's screen ---------------------------------------------------

const rule = (key, category, extra = {}) => ({ key, name: key, category, trigger_event: "booking.confirmed", action_type: "send_email_customer", is_enabled: true, ...extra });

test("OLIVER's workflows are one list, no tabs: ARGUS -> Workflows ?tag=oliver; the rules and chasers are flows in it (P1)", () => {
  assert.equal(existsSync(path.join(ROOT, "src/pages/oliver/OliverWorkflowsPage.tsx")), false, "no OLIVER Workflows page of its own");
  const links = tick(read("src/components/flows/productWorkflowsLinks.ts"));
  assert.match(links, /route: "\/app\/services\/argus_workflows\?tag=oliver"/);
  assert.match(links, /oliver_automations: "argus_workflows\?tag=oliver"/, "the old address redirects there");
  const argus = tick(read("src/pages/argus/ArgusWorkflowsPage.tsx"));
  assert.match(argus, /<FlowsList key=\{productFilter\}[^>]*tag=\{productFilter\} newTags=\{\[productFilter\]\}/);
  assert.equal(/OliverRulesTab|OliverMessageTemplatesTab|automations\/rules|automations\/templates/.test(argus), false);
  for (const gone of [
    "src/components/oliver/automations/OliverRulesTab.tsx",
    "src/components/oliver/automations/OliverMessageTemplatesTab.tsx",
    "src/lib/oliverRules.ts",
    "src/pages/oliver/OliverAutomationsPage.tsx",
  ]) assert.equal(existsSync(path.join(ROOT, gone)), false, `${gone} is deleted`);
});

test("no screen calls oliver-api's deleted rule routes", () => {
  const walk = (dir) => readdirSync(path.join(ROOT, dir), { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
  const hits = walk("src").filter((f) => /\.(ts|tsx)$/.test(f))
    .filter((f) => /["'`]\/automations\/(rules|templates|runs)\b/.test(tick(read(f))));
  assert.deepEqual(hits, []);
});

test("the page guide says the ready-made ones are flows here", () => {
  const guide = read("src/journeys/content/oliverPages.ts");
  // The Dashboard's "Workflows for your office" step (23 Oct 2026).
  const body = guide.slice(guide.indexOf("oliver_dashboard: {"), guide.indexOf("oliver_contacts: {"));
  assert.match(body, /quote follow-up, the overdue invoice reminders/);
  assert.equal(/Rules: |Message templates: |Test fire/.test(body), false);
});

// -- minors -----------------------------------------------------------------------------

test("no screen calls or lists the deleted /api/v1/workflow-triggers", () => {
  for (const f of ["src/pages/spark/SparkSmokeTestPage.tsx", "src/pages/spark/SparkApiReferencePage.tsx"]) {
    assert.equal(/workflow-triggers/.test(read(f)), false, `${f} still has /api/v1/workflow-triggers`);
  }
});

test("no palette color outside productTheme on the flow screens (M5)", () => {
  const files = [
    "src/components/flows/FlowsList.tsx", "src/components/flows/FlowsActivity.tsx", "src/components/flows/FlowBuilderModal.tsx",
    PAGE,
  ];
  for (const f of files) {
    const hit = tick(read(f)).match(/\b(?:bg|text|ring|border|stroke)-(?:amber|rose|emerald|red|sky)-\d+/);
    assert.equal(hit, null, `${f} names ${hit?.[0]} itself; use TONE from productTheme`);
  }
  assert.match(read("src/pages/spark/SparkWebhooksPage.tsx"), /\$\{TONE\.bad\.box\} \$\{TONE\.bad\.border\}`\}>\{flowError\.text\}/, "Use in a flow's error uses the token");
  assert.equal(TONE.ok.pill, "bg-emerald-100 text-emerald-800");
  assert.equal(TONE.warn.text, "text-amber-700");
  assert.equal(TONE.bad.box, "bg-rose-50 text-rose-800");
});

test("a locked template names the plan it needs: needs, plan_needed or the first locked step (M4)", () => {
  assert.equal(templateNeeds({ needs: "OLIVER Pro" }), "OLIVER Pro");
  assert.equal(templateNeeds({ plan_needed: "SPARK Business" }), "SPARK Business");
  assert.equal(templateNeeds({ allowed: false, locked: [{ node_id: "n1", message: "x" }, { node_id: "n2", needs: "OLIVER Pro" }] }), "OLIVER Pro");
  assert.equal(templateNeeds({ needs: " ", locked: [] }), null);
  assert.equal(templateNeeds({}), null);
  const [t] = normalizeTemplates({ data: [{ template_key: "oliver.booked_means_prospect", name: "Booking confirmed", tags: ["oliver"], allowed: false, locked: [{ node_id: "start", message: "Not in your plan", needs: "OLIVER Pro" }] }] });
  assert.equal(t.allowed, false);
  assert.equal(t.needs, "OLIVER Pro", "platform-api sends needs inside locked[] only");
  assert.match(tick(read("src/components/flows/FlowsList.tsx")), /Needs \{t\.needs \|\| "a higher plan"\}/);
});

test("the qualify_trigger setting says what it does, on SPARK -> Settings -> Customer lifecycle and in the onboarding wizard", () => {
  // 20 Oct 2026: on the Customer lifecycle page it is one switch ("A booking is confirmed"), so its sentence says on and off.
  for (const [f, S] of [
    ["src/pages/spark/SparkCustomerLifecyclePage.tsx", "Switching this on creates and switches on the 'Booking confirmed: the person becomes a prospect' journey; switching it off pauses it."],
    ["src/components/consulting/OnboardingWizardModal.tsx", "This creates and switches on the 'Booking confirmed: the person becomes a prospect' journey; Manual pauses it."],
  ]) {
    const src = read(f);
    assert.ok(src.includes(S), `${f} is missing the sentence`);
    assert.match(src, /name="qualify_trigger"/, `${f} keeps the setting`);
    assert.ok(src.indexOf(S) > src.indexOf('name="qualify_trigger"'), "the sentence sits under the choices");
  }
});

test("no screen calls or lists LUMEN's deleted legacy journey API (/api/v1/automations, /api/v1/automation-steps)", () => {
  for (const f of ["src/pages/spark/SparkSmokeTestPage.tsx", "src/pages/spark/SparkApiReferencePage.tsx"]) {
    assert.equal(/\/api\/v1\/automation(s|-steps)\b/.test(read(f)), false, `${f} still names the deleted legacy journey API`);
  }
});
