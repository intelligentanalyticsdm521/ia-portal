// test/agents-phaseB-fixround5-portal.test.mjs - the Portal's part of phase B
// fix round 5 (MASTER_DEFECT_REGISTER 2026-10-16 04:36Z and 05:50Z, the dev
// clicks on ARION -> History):
//
//   (e) the engine-run lines under an agent's History ("ARION's steps") and
//       the Needs you card never print a raw person key. A business-level run
//       (person_key "business:<id>", a role's weekly run) shows the business's
//       name when the list API gives it, else only the workflow's name, the
//       step and the state. The builder's run list says "Your business".
//   (d) the Workflows tour says "Ask me first", never "Send me first".
//
//   EXECUTED (pure): lib/flowDefinition.ts runSubjectWords, normalizeRuns,
//   flowNeedsYou. SOURCE-PINNED (React): FlowsActivity and FlowBuilderModal
//   use runSubjectWords and keep no raw person_key fallback.
//
// MUTATIONS: node scripts/dev/argus-team-mutation-check.mjs (P30, P31 must say RED).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

import { runSubjectWords, normalizeRuns, flowNeedsYou } from "../src/lib/flowDefinition.ts";
import { ARGUS_PAGES } from "../src/journeys/content/argusPages.ts";

const ROOT = process.cwd();
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const BIZ = "business:a0000001-0000-0000-0000-000000000001";
const FLOW = { flow_id: "f1", name: "ARION's Blog Posts", tags: ["argus", "agent:arion"] };

test("MUTATION guard: a business-level run never shows its raw key; it names the business when the list gives it, else nothing", () => {
  assert.equal(runSubjectWords({ person_key: BIZ, person_name: null }), null);
  assert.equal(runSubjectWords({ person_key: BIZ, person_name: null, business_name: null }), null);
  assert.equal(runSubjectWords({ person_key: BIZ, person_name: null, business_name: "Green Lawns" }), "Green Lawns");
  assert.equal(runSubjectWords({ person_key: "BUSINESS:abc", person_name: null }), null);
});

test("a person keeps their name, an unnamed contact reads A contact (never its id), and the name wins over the key", () => {
  assert.equal(runSubjectWords({ person_key: "contact:12", person_name: "Dana Ruiz" }), "Dana Ruiz");
  assert.equal(runSubjectWords({ person_key: "contact:12", person_name: null }), "A contact");
  assert.equal(runSubjectWords({ person_key: "", person_name: null }), null);
});

test("normalizeRuns keeps the business name the list API sends", () => {
  const [run] = normalizeRuns({ data: [{ flow_run_id: "r1", person_key: BIZ, business_name: "Green Lawns", status: "held", steps: [] }] });
  assert.equal(run.business_name, "Green Lawns");
  assert.equal(runSubjectWords(run), "Green Lawns");
  const [bare] = normalizeRuns({ data: [{ flow_run_id: "r2", person_key: BIZ, status: "held", steps: [] }] });
  assert.equal(bare.business_name, null);
  assert.equal(runSubjectWords(bare), null);
});

test("MUTATION guard: the Needs you card for a business-level run carries no raw key", () => {
  const items = flowNeedsYou([{ flow: FLOW, approvals: [], heldRuns: [
    { flow_run_id: "r1", person_key: BIZ, person_name: null, status: "held", current_node_id: "n1", entered_at: "2026-10-16T05:50:09Z", ended_at: null, end_reason: null,
      steps: [{ node_id: "n1", step_key: "argus.agent", status: "held", outcome: "drafted", sentence: "Waiting for you to approve ARION's draft (Needs you).", started_at: "2026-10-16T05:50:30Z", attempt: 1 }] },
  ] }], () => "Ask ARION to write the blog post");
  assert.equal(items.length, 1);
  assert.equal(items[0].person, null);
  assert.equal(JSON.stringify(items).includes("business:"), false);
});

test("History and the builder's run list read the subject through runSubjectWords; no raw person_key reaches the screen", () => {
  const activity = read("src/components/flows/FlowsActivity.tsx");
  assert.match(activity, /const person = runSubjectWords\(r\);/);
  assert.match(activity, /\{person\s*\? <><span className="font-semibold text-slate-900">\{person\}<\/span><span className="text-slate-500"> in \{r\.flow\.name\}<\/span><\/>\s*: <span className="font-semibold text-slate-900">\{r\.flow\.name\}<\/span>\}/);
  assert.match(activity, /\{it\.person \|\| it\.flow\.name\} is waiting on \{it\.step\}/);
  assert.equal(/: r\.person_key\)/.test(activity), false, "the old raw-key fallback is gone");
  const builder = read("src/components/flows/FlowBuilderModal.tsx");
  assert.match(builder, /\{runSubjectWords\(r\) \|\| "Your business"\}/);
  assert.equal(/: r\.person_key;/.test(builder), false);
  assert.equal(/function personWords/.test(builder), false, "replace means delete");
});

test("the Workflows tour says Ask me first", () => {
  const body = ARGUS_PAGES.argus_workflows.body;
  assert.match(body, /Choose Automatic, or Ask me first to check anything before it goes to a customer\./);
  assert.equal(/Send me first/.test(body), false);
});
