// Process-flow phase 2 fix round (15 Oct 2026), the Portal. The skeptic's
// verdict (run-briefs/phase2-results-and-verdict-2026-10-15.json):
//   M2  OLIVER's rule library still runs on oliver-api's rule runner, so its
//       switches, runs, Test fire and message editor come back as two tabs on
//       OLIVER -> Workflow & Automations -> Workflows: Rules and Message
//       templates (Workflows stays first).
//   minors: SparkSmokeTestPage / SparkApiReferencePage no longer call or list
//       /api/v1/workflow-triggers; the flow screens' amber / rose / emerald /
//       red classes live on tokens in src/config/productTheme.ts; a locked
//       template shows the plan it needs (needs, plan_needed or locked[].needs);
//       the qualify_trigger setting says what it does.
// Executed where the decision is pure (lib/oliverRules.ts,
// lib/flowDefinition.ts); source-pinned where it is a React screen.
//
// MUTATIONS RUN (edit -> npm test -> restore), one per guard:
//   M1 groupRules: drop the loop that keeps unknown groups          -> "a rule in a group this screen does not know is kept" RED
//   M2 ruleLock: lock when in_plan !== true (undecided locks)       -> "only a decided not-in-plan locks" RED
//   M3 canSwitch: always true                                       -> "a locked rule switches off, never on" RED
//   M4 templateNeeds: drop the locked[].needs fallback              -> "a locked template names the plan it needs" RED
//   M5 FlowsList: put back text-rose-700 on the template error      -> "no palette color outside productTheme" RED
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { screenWords } from "./helpers/screenWords.mjs";
import {
  groupRules, ruleLock, canSwitch, listFrom, eventWords, actionWords, runStatusWords, runDetailWords,
  ruleNameFor, templateName, channelWords, RULE_CATEGORIES,
} from "../src/lib/oliverRules.ts";
import { normalizeTemplates, templateNeeds } from "../src/lib/flowDefinition.ts";
import { TONE, SWITCH_TONE, OLIVER_TAB } from "../src/config/productTheme.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const tick = (s) => s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");

const PAGE = "src/pages/oliver/OliverWorkflowsPage.tsx";
const RULES = "src/components/oliver/automations/OliverRulesTab.tsx";
const MESSAGES = "src/components/oliver/automations/OliverMessageTemplatesTab.tsx";

// -- M2: the rule library's screen ---------------------------------------------------

const rule = (key, category, extra = {}) => ({ key, name: key, category, trigger_event: "booking.confirmed", action_type: "send_email_customer", is_enabled: true, ...extra });

test("rules are grouped in the order a business reads them (known groups first)", () => {
  const g = groupRules([rule("a", "lifecycle"), rule("b", "customer_comms"), rule("c", "billing"), rule("d", "customer_comms")]);
  assert.deepEqual(g.map((x) => x.key), ["customer_comms", "billing", "lifecycle"]);
  assert.deepEqual(g[0].rules.map((r) => r.key), ["b", "d"]);
  assert.equal(g[0].label, "Customer messages");
  assert.deepEqual(RULE_CATEGORIES.map((c) => c.key), ["customer_comms", "billing", "orchestration", "lifecycle"]);
});

test("a rule in a group this screen does not know is kept, under its own name (M1)", () => {
  const g = groupRules([rule("a", "customer_comms"), rule("x", "field_service"), rule("y", "")]);
  assert.deepEqual(g.map((x) => x.key), ["customer_comms", "field_service", "other"]);
  assert.equal(g[1].label, "Field service");
  assert.equal(g.flatMap((x) => x.rules).length, 3, "the deleted page dropped rules outside its four groups");
});

test("only a decided not-in-plan locks; the words name the catalog's needs (M2)", () => {
  assert.deepEqual(ruleLock({ in_plan: false, needs: "OLIVER Pro" }), { locked: true, needs: "OLIVER Pro" });
  assert.deepEqual(ruleLock({ in_plan: false, needs: "  " }), { locked: true, needs: "a higher plan" });
  assert.equal(ruleLock({ in_plan: null, needs: null }).locked, false, "undecided is not a refusal");
  assert.equal(ruleLock({ in_plan: true }).locked, false);
  assert.equal(ruleLock({}).locked, false);
});

test("a locked rule switches off, never on (M3)", () => {
  assert.equal(canSwitch({ in_plan: false, needs: "OLIVER Pro" }, true), false);
  assert.equal(canSwitch({ in_plan: false, needs: "OLIVER Pro" }, false), true);
  assert.equal(canSwitch({ in_plan: true }, true), true);
  assert.equal(canSwitch({ in_plan: null }, true), true);
});

test("lists are read bare or wrapped; codes read as words", () => {
  assert.deepEqual(listFrom([1, 2]), [1, 2]);
  assert.deepEqual(listFrom({ data: [3] }), [3]);
  assert.deepEqual(listFrom(null), []);
  assert.deepEqual(listFrom({ rows: [1] }), []);
  assert.equal(eventWords("booking.confirmed"), "Booking confirmed");
  assert.equal(actionWords("send_email_customer"), "Sends an email");
  assert.equal(actionWords("send_sms_customer"), "Sends a text");
  assert.equal(actionWords("assign_crew"), "Assign crew");
  assert.equal(runStatusWords("success"), "Done");
  assert.equal(runStatusWords("failed"), "Failed");
  assert.equal(runStatusWords("skipped"), "Skipped");
  assert.equal(runDetailWords({ run_id: "1", rule_key: "k", trigger_event: "invoice.paid", entity_type: "invoice", status: "skipped", skip_reason: "no_email", fired_at: "" }), "Invoice paid · Invoice · skipped: No email");
  assert.equal(ruleNameFor([rule("booking_confirm", "x", { name: "Booking confirmation" })], "booking_confirm"), "Booking confirmation");
  assert.equal(ruleNameFor([], "review_request"), "Review request");
  assert.equal(templateName("invoice_sent"), "Invoice sent");
  assert.equal(channelWords("sms"), "Text");
});

test("OLIVER -> Workflow & Automations -> Workflows has three tabs, Workflows first, then Rules and Message templates", () => {
  const page = tick(read(PAGE));
  assert.match(page, /\{ key: "workflows", label: "Workflows" \},\s*\{ key: "rules", label: "Rules" \},\s*\{ key: "messages", label: "Message templates" \}/);
  assert.match(page, /return v === "rules" \|\| v === "messages" \? v : "workflows";/, "anything else opens Workflows");
  assert.match(page, /\{tab === "workflows" && \(\s*<FlowsList tag="oliver"/);
  assert.match(page, /\{tab === "rules" && <OliverRulesTab \/>\}/);
  assert.match(page, /\{tab === "messages" && <OliverMessageTemplatesTab \/>\}/);
  assert.match(page, /role="tablist"/);
  assert.match(page, /OLIVER_TAB\.on : OLIVER_TAB\.off/, "the tab look comes from productTheme");
  assert.equal(existsSync(path.join(ROOT, "src/pages/oliver/OliverAutomationsPage.tsx")), false, "reused as components, not brought back as a page");
  assert.equal(/were rows nothing ran/.test(read(PAGE)), false, "the comment no longer says the switches were dead");
});

test("Rules: the switches, Test fire and recent runs call oliver-api's rule routes", () => {
  const src = tick(read(RULES));
  assert.match(src, /get<unknown>\("\/automations\/rules"\)/);
  assert.match(src, /patch\(`\/automations\/rules\/\$\{encodeURIComponent\(rule\.key\)\}`, \{ is_enabled: next \}\)/);
  assert.match(src, /post\(`\/automations\/rules\/\$\{encodeURIComponent\(rule\.key\)\}\/test-fire`, \{ payload: TEST_FIRE_SAMPLE \}\)/);
  assert.match(src, /get<unknown>\("\/automations\/runs\?limit=100"\)/);
  assert.match(src, /if \(!canSwitch\(rule, next\)\) return;/, "the switch refuses a locked rule before it calls");
  assert.match(src, /setRules\(\(rows\) => rows\.map\(\(r\) => \(r\.key === rule\.key \? \{ \.\.\.r, is_enabled: !next \} : r\)\)\);/, "a refused switch flips back");
  assert.match(src, /role="switch" aria-checked=\{on\}/);
  assert.match(src, /Needs \{lock\.needs\}/);
});

test("Message templates: the editor saves and puts back through oliver-api's template routes, with an on-page confirm", () => {
  const src = tick(read(MESSAGES));
  assert.match(src, /get<unknown>\("\/automations\/templates"\)/);
  assert.match(src, /patch\(`\/automations\/templates\/\$\{encodeURIComponent\(t\.key\)\}\/\$\{encodeURIComponent\(t\.channel\)\}`, \{ subject, body \}\)/);
  assert.match(src, /del\(`\/automations\/templates\/\$\{encodeURIComponent\(t\.key\)\}\/\$\{encodeURIComponent\(t\.channel\)\}`\)/);
  assert.match(src, /Put back the standard message\? Your wording is removed\./);
  assert.match(src, /onSave\(tpl\.channel === "email" \? draftSubject : null, draftBody\)/, "only an email has a subject");
});

test("the two tabs use plain words, no browser pop-ups and no color outside productTheme", () => {
  for (const f of [PAGE, RULES, MESSAGES, "src/lib/oliverRules.ts"]) {
    const src = tick(read(f));
    assert.equal(/\b(alert|confirm|prompt)\(/.test(src.replace(/role="alert"/g, "")), false, `${f} opens a browser pop-up`);
    assert.equal(/#[0-9a-fA-F]{3,6}\b/.test(src), false, `${f} has a hex color`);
    const words = screenWords(read(f)).join(" | ");
    for (const bad of [/\btenant\b/i, /\bJSON\b/, /\bpayload\b/i, /\bundefined\b/]) assert.equal(bad.test(words), false, `${bad} on screen in ${f}`);
    assert.equal(/enquir|colour|optimis|customis/i.test(words), false);
  }
});

test("the page guide says what each tab is for", () => {
  const guide = read("src/journeys/content/oliverPages.ts");
  const body = guide.slice(guide.indexOf("oliver_automations: {"), guide.indexOf("oliver_addons: {"));
  assert.match(body, /Rules: /);
  assert.match(body, /Message templates: /);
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
    RULES, MESSAGES, PAGE,
  ];
  for (const f of files) {
    const hit = tick(read(f)).match(/\b(?:bg|text|ring|border|stroke)-(?:amber|rose|emerald|red|sky)-\d+/);
    assert.equal(hit, null, `${f} names ${hit?.[0]} itself; use TONE from productTheme`);
  }
  assert.match(read("src/pages/spark/SparkWebhooksPage.tsx"), /\$\{TONE\.bad\.box\} \$\{TONE\.bad\.border\}`\}>\{flowError\.text\}/, "Use in a flow's error uses the token");
  assert.equal(TONE.ok.pill, "bg-emerald-100 text-emerald-800");
  assert.equal(TONE.warn.text, "text-amber-700");
  assert.equal(TONE.bad.box, "bg-rose-50 text-rose-800");
  assert.equal(SWITCH_TONE.on, "bg-emerald-500");
  assert.match(OLIVER_TAB.on, /bg-oliver-teal/);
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

test("the qualify_trigger setting says what it does, on SPARK Lifecycle and in the onboarding wizard", () => {
  const S = "This creates and switches on the 'Booking confirmed: the person becomes a prospect' journey; Manual pauses it.";
  for (const f of ["src/pages/spark/SparkLifecyclePage.tsx", "src/components/consulting/OnboardingWizardModal.tsx"]) {
    const src = read(f);
    assert.ok(src.includes(S), `${f} is missing the sentence`);
    assert.match(src, /name="qualify_trigger"/, `${f} keeps the setting`);
    assert.ok(src.indexOf(S) > src.indexOf('name="qualify_trigger"'), "the sentence sits under the choices");
  }
});
