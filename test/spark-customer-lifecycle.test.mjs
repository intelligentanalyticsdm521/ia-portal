// SPARK -> Settings -> Customer lifecycle, and the journey pieces of the
// customer lifecycle rework (Brandon, 20 Oct 2026):
//
//   "the default should be Lead > Prospect > Customer > Past Customer >
//   Re-engaged Customer ... Call them basic, moderate, advanced." And: "there
//   is no path to actually set the customer lifecycle".
//
// Held here: the words (lib/lifecycleStages.ts, the same ladders as LUMEN's
// one stage writer), the page (its rules under each stage, the day count, Save
// applies from now on), the menu row, the toggle field, Run now, and the
// approval card's people with "Not this one".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stripComments, screenWords } from "./helpers/screenWords.mjs";
import {
  PRESETS, PRESET_LABELS, PRESET_STAGES, STAGE_LABELS, stageLabel, presetOf, presetLabel, stageRules, RULE_KEYS,
} from "../src/lib/lifecycleStages.ts";
import { readSettings, keptOff } from "../src/lib/lifecycleStages.ts";
import { toFormValue, fromFormValue, perRunWords, isClockTrigger, endReasonWords, flowNeedsYou } from "../src/lib/flowDefinition.ts";
import { approvalPersonWords } from "../src/lib/flowsApi.ts";
import { SERVICE_CATALOG } from "../src/config/serviceCatalog.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const code = (rel) => stripComments(read(rel));

/* ── the words ──────────────────────────────────────────────────────────── */

test("MUTATION guard: Basic, Moderate, Advanced and the stage words Brandon named; every older stored name reads as the one it means", () => {
  assert.deepEqual(PRESETS.map((p) => PRESET_LABELS[p]), ["Basic", "Moderate", "Advanced"]);
  assert.deepEqual(PRESET_STAGES.basic.map(stageLabel), ["Lead", "Prospect", "Customer", "Past customer", "Re-engaged customer"]);
  assert.deepEqual(PRESET_STAGES.moderate.map(stageLabel), ["Lead", "Prospect", "Qualified prospect", "Proposal sent", "Customer", "Past customer", "Re-engaged customer"]);
  assert.equal(PRESET_STAGES.advanced.length, 11);
  for (const [raw, want] of [["simple", "basic"], ["simplified", "basic"], ["basic", "basic"], [null, "basic"], ["moderate", "moderate"], ["detailed", "advanced"], ["advanced", "advanced"]]) {
    assert.equal(presetOf(raw), want, String(raw));
  }
  assert.equal(presetLabel("simplified"), "Basic");
  assert.equal(stageLabel("repeat_customer"), "Re-engaged customer");
  assert.equal(stageLabel(null), "No lifecycle status yet");
  assert.equal(Object.keys(STAGE_LABELS).length, 11);
});

test("the ladders are LUMEN's one stage writer's (read from the sibling checkout when it is there)", (t) => {
  const lumen = path.resolve(ROOT, "..", "LUMEN-API-septa", "src", "lib", "lifecycleTransitions.js");
  if (!existsSync(lumen)) { t.skip("LUMEN-API-septa is not beside this checkout"); return; }
  const text = readFileSync(lumen, "utf8");
  const ladder = (p) => JSON.parse(`[${new RegExp(`${p}:\\s+Object\\.freeze\\(\\[([^\\]]+)\\]\\)`).exec(text)[1]}]`);
  assert.deepEqual(ladder("basic"), PRESET_STAGES.basic);
  assert.deepEqual(ladder("moderate"), PRESET_STAGES.moderate);
  for (const k of RULE_KEYS) assert.ok(text.includes(`"${k}"`), `LUMEN knows the rule ${k}`);
});

test("MUTATION guard: under each stage, the rules that put someone there: an inquiry makes a Prospect, accepted or started makes a Customer, the day count makes a Past customer", () => {
  const basic = Object.fromEntries(stageRules("basic").map((s) => [s.stage, s.lines]));
  assert.deepEqual(Object.keys(basic), PRESET_STAGES.basic);
  assert.match(basic.lead[0].text, /business card|typed in/);
  assert.match(basic.lead[0].text, /They wait in your Lead Inbox until you move them to your contacts/);
  assert.equal(basic.lead[0].rule, undefined, "a Lead is the definition, not a switch");
  assert.deepEqual(basic.prospect.map((l) => l.rule || (l.booking ? "booking" : null)), ["inquiry_prospect", "booked", "booking"]);
  assert.match(basic.prospect[0].text, /A website form, inquiry, website chat or intake comes in: Prospect, in your Lead Inbox/);
  assert.equal(basic.active_customer[0].rule, "accepted_customer");
  assert.match(basic.active_customer[0].text, /A quote or proposal is accepted, or a subscription or job starts: Customer/);
  assert.deepEqual([basic.past_customer[0].rule, basic.past_customer[0].days], ["past_customer_sweep", true]);
  assert.equal(basic.repeat_customer[0].rule, "reengaged");
  const moderate = Object.fromEntries(stageRules("moderate").map((s) => [s.stage, s.lines]));
  assert.deepEqual(moderate.prospect.map((l) => l.rule), ["inquiry_prospect"], "on Moderate a booking makes a Qualified prospect");
  assert.deepEqual(moderate.qualified_prospect.filter((l) => l.rule || l.booking).map((l) => l.rule || "booking"), ["booked", "booking"]);
  assert.equal(moderate.proposal_sent[0].rule, "proposal_sent");
  const advanced = Object.fromEntries(stageRules("advanced").map((s) => [s.stage, s.lines]));
  assert.equal(advanced.negotiation[0].rule, "negotiation");
  assert.equal(advanced.proposal_lapsed[0].rule, "proposal_lapsed");
  for (const p of PRESETS) for (const s of stageRules(p)) assert.ok(s.lines.length > 0, `${p}: ${s.stage} says what puts someone there`);
});

/* ── the page ──────────────────────────────────────────────────────────── */

test("the page reads the settings safely (every rule on unless off, 180 days) and counts who keeps a stage the ladder does not show", () => {
  const s = readSettings({ data: { preset: "simplified", past_customer_days: 120, rules: { booked: false }, counts: { lead: 3, qualified_prospect: 2 }, kept_off_ladder: 2 } });
  assert.equal(s.preset, "basic");
  assert.equal(s.past_customer_days, 120);
  assert.equal(s.rules.booked, false);
  assert.ok(RULE_KEYS.filter((k) => k !== "booked").every((k) => s.rules[k] === true));
  assert.equal(readSettings({}).past_customer_days, 180);
  assert.equal(keptOff("basic", { lead: 3, qualified_prospect: 2, proposal_sent: 1 }), 3);
  assert.equal(keptOff("moderate", { lead: 3, qualified_prospect: 2, proposal_sent: 1 }), 0);
});

test("MUTATION guard: Save writes LUMEN's settings (preset, days, rules) and OLIVER's two only when they changed; it says nobody is moved", () => {
  const src = code("src/pages/spark/SparkCustomerLifecyclePage.tsx");
  assert.match(src, /spark\.put<unknown>\("\/api\/v1\/lifecycle\/settings", \{\s*preset: draft\.preset, past_customer_days: draft\.past_customer_days, rules: draft\.rules,\s*\}\)/);
  assert.match(src, /if \(oliverDraft && JSON\.stringify\(oliverDraft\) !== JSON\.stringify\(oliverSaved\)\) \{\s*const o = await oliverPatch/);
  assert.match(src, /name="qualify_trigger"/);
  assert.match(src, /Saving applies from now on\. Nobody already on a lifecycle status is moved./);
  assert.match(src, /disabled=\{!dirty \|\| saving \|\| !!daysProblem\}/);
  const words = screenWords(read("src/pages/spark/SparkCustomerLifecyclePage.tsx")).join(" | ");
  assert.doesNotMatch(words, /\btenant\b/i);
  assert.doesNotMatch(words, /\bpreset\b/i, "the screen says Basic / Moderate / Advanced, never preset");
  assert.doesNotMatch(words, /active_customer|repeat_customer|Repeat Customer|Active Customer/);
});

test("the page is on the menu under Settings, SPARK, gated by its catalog key like the other SPARK settings; the old address opens it", () => {
  const nav = read("src/components/SubNav.tsx");
  const spark = nav.slice(nav.indexOf('sectionId: "settings_spark"'), nav.indexOf('sectionId: "settings_stella"'));
  assert.ok(spark.includes('{ key: "spark_customer_lifecycle", label: "Customer lifecycle", route: "/app/services/spark_customer_lifecycle" }'));
  assert.match(nav, /path\.includes\("\/spark_customer_lifecycle"\) \|\|/);
  const row = SERVICE_CATALOG.find((s) => s.key === "spark_customer_lifecycle");
  assert.equal(row?.route, "/app/services/spark_customer_lifecycle");
  const keys = JSON.parse(read("test/fixtures/feature-keys.json")).keys;
  assert.ok(keys.includes("spark_customer_lifecycle"), "a catalog key");
  assert.match(read("src/pages/ServiceRouter.tsx"), /case 'spark_customer_lifecycle': sparkPage = <SparkCustomerLifecyclePage \/>; break;/);
  assert.ok(read("src/App.tsx").includes('<Route path="spark/lifecycle" element={<Navigate to="/app/services/spark_customer_lifecycle" replace />} />'));
  assert.equal(existsSync(path.join(ROOT, "src/pages/spark/SparkLifecyclePage.tsx")), false, "the old page is deleted, not left beside it");
});

test("the contact card and the board say the stage words, never a code or 'preset'", () => {
  const modal = code("src/components/spark/SparkContactModal.tsx");
  assert.match(modal, /<option key=\{s\} value=\{s\}>\{stageLabel\(s\)\}<\/option>/);
  assert.doesNotMatch(modal, /preset: \{lifecyclePreset\.preset\}/);
  assert.match(code("src/components/spark/SparkLifecycleKanban.tsx"), /const STAGE_LABELS: Record<string, string> = \{ \.\.\.LIFECYCLE_LABELS, _other: "Other" \};/);
});

/* ── the journey pieces ─────────────────────────────────────────────────── */

test("MUTATION guard: a toggle field stores true or false; the Trigger card says when Lead Inbox leads come in too", () => {
  const f = { key: "include_inbox_leads", label: "x", type: "toggle" };
  assert.equal(toFormValue(f, true), "true");
  assert.equal(toFormValue(f, false), "");
  assert.equal(toFormValue(f, undefined), "");
  assert.equal(fromFormValue(f, "true"), true);
  assert.equal(fromFormValue(f, ""), false);
  assert.equal(perRunWords({ rule: "new_leads_days", include_inbox_leads: true }), " · Lead Inbox leads too");
  assert.equal(perRunWords({ rule: "new_leads_days", include_inbox_leads: true, max_per_run: 10 }), " · up to 10 people each run, highest score first · Lead Inbox leads too", "27 Oct 2026: Who goes first follows the limit");
  assert.equal(perRunWords({ rule: "on_list", include_inbox_leads: true }), "", "only on New leads");
  const builder = code("src/components/flows/FlowBuilderModal.tsx");
  assert.match(builder, /if \(field\.type === "toggle"\) \{/);
  assert.match(builder, /<input type="checkbox" className="mt-0\.5" checked=\{value === "true"\} onChange=\{\(e\) => onChange\(e\.target\.checked \? "true" : ""\)\} \/>/);
});

test("MUTATION guard: Run now is on a clock Trigger card only, runs the switched-on version, and shows what happened", () => {
  assert.equal(isClockTrigger("spark.start_schedule"), true);
  assert.equal(isClockTrigger("spark.start_daily"), true);
  assert.equal(isClockTrigger("spark.start_event"), false);
  assert.equal(isClockTrigger("spark.start_manual"), false);
  const builder = code("src/components/flows/FlowBuilderModal.tsx");
  const panel = builder.slice(builder.indexOf("function TriggerPanel("), builder.indexOf("function StepForm("));
  assert.match(panel, /const clock = isClockTrigger\(def\.start\.step_key\);/);
  assert.match(panel, /\{clock && \(/);
  assert.match(panel, /disabled=\{!flowId \|\| !isActive \|\| running\}/);
  assert.match(panel, /const a = await flows\.runNow\(flowId\);/);
  assert.match(panel, /Run now runs the switched-on version, not the changes on the canvas\./);
  assert.match(read("src/lib/flowsApi.ts"), /`\/me\/flows\/\$\{encodeURIComponent\(flowId\)\}\/run-now`, \{ method: "POST", body: \{\} \}/);
});

test("MUTATION guard: an approval card lists its people (name, business) and Not this one takes one off before Send them", () => {
  assert.equal(approvalPersonWords({ first_name: "Pat", last_name: "Lee", name: "Pat Lee", company: "Harbor Plumbing" }), "Pat Lee, Harbor Plumbing");
  assert.equal(approvalPersonWords({ first_name: null, last_name: null, name: null, company: "Harbor Plumbing" }), "Harbor Plumbing");
  assert.equal(approvalPersonWords({ first_name: null, last_name: null, name: "pat@example.test", company: null }), "pat@example.test");
  assert.equal(approvalPersonWords({ first_name: null, last_name: null, name: null, company: null }), "Someone");
  const people = [{ flow_run_id: "r1", contact_id: 12, name: "Pat Lee", first_name: "Pat", last_name: "Lee", company: null }];
  const items = flowNeedsYou([{ flow: { flow_id: "f", name: "Weekly", tags: [] }, approvals: [{ flow_approval_id: "a1", send_day: "2026-10-20", status: "pending", held_runs: 1, people }], heldRuns: [] }], () => "");
  assert.deepEqual(items[0].people, people);
  const builder = code("src/components/flows/FlowBuilderModal.tsx");
  assert.match(builder, /export function ApprovalPeople\(/);
  assert.match(builder, /data-flow-not-this-one>Not this one<\/button>/);
  assert.match(builder, /<ApprovalPeople people=\{a\.people\} busy=\{busy\} onSkip=\{\(runId, who\) => void skipPerson\(a, runId, who\)\} \/>/);
  const activity = code("src/components/flows/FlowsActivity.tsx");
  assert.match(activity, /<ApprovalPeople people=\{it\.people\} busy=\{busy\} onSkip=\{\(runId, who\) => void skipPerson\(it, runId, who\)\} \/>/);
  assert.match(activity, /await flows\.skipPerson\(it\.flow\.flow_id, it\.approval_id, runId\);/);
  assert.match(read("src/lib/flowsApi.ts"), /\/approvals\/\$\{encodeURIComponent\(approvalId\)\}\/runs\/\$\{encodeURIComponent\(runId\)\}\/skip`/);
  assert.equal(endReasonWords("skipped by you"), "You took them off the approval card, so nothing was sent.");
  assert.equal(endReasonWords("left: the lead was dismissed"), "They left: the lead was dismissed from your Lead Inbox.");
});
