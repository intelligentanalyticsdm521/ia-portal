// The builder's step catalog is the engine's list, no more and no less.
//
// Reads LUMEN-API's automationRuntime.js BY PATH (the sibling worktree) and
// compares the catalog with CANONICAL_STEP_TYPES and EXECUTABLE_STEP_TYPES.
// A step the engine does not run must never be offered; a step the engine runs
// must have a card. When the LUMEN checkout is not beside this one the test
// says so and skips rather than passing on nothing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  STEP_CATALOG, CANONICAL_OF, catalogEntry, isForkStep, catalogByGroup, STEP_GROUPS,
  stepSummary, readConfigKey, writeConfigKey, parseStepConfig, toCanonical, missingRequired,
} from "../src/components/spark/journeyFlow/stepCatalog.ts";
import { PRODUCT_COLORS, IA_ACCENT } from "../src/config/productTheme.ts";

const LUMEN = path.resolve(process.cwd(), "..", "LUMEN-API-septa", "src", "lib", "automationRuntime.js");
// The step cases read their settings in three files since LUMEN a9e5bc9: the
// runtime, the journey email sender and the contact writers. Join them.
const LUMEN_LIB = path.dirname(LUMEN);
const LUMEN_STEP_FILES = ["automationRuntime.js", "journeyEmail.js", "contactWriters.js"].map((f) => path.join(LUMEN_LIB, f));
function readStepSources() {
  return LUMEN_STEP_FILES.filter((f) => existsSync(f)).map((f) => readFileSync(f, "utf8")).join(String.fromCharCode(10));
}

function frozenList(src, name) {
  const m = src.match(new RegExp("const " + name + " = Object\\.freeze\\(\\[([\\s\\S]*?)\\]\\)"));
  assert.ok(m, `${name} not found in automationRuntime.js`);
  return [...m[1].matchAll(/"([a-z_]+)"/g)].map((x) => x[1]);
}

test("every catalog type is a canonical engine step, and every canonical engine step has a card", { skip: !existsSync(LUMEN) && `LUMEN not found at ${LUMEN}` }, () => {
  const src = readFileSync(LUMEN, "utf8");
  const canonical = frozenList(src, "CANONICAL_STEP_TYPES");
  assert.ok(canonical.length >= 12, "read the real list");
  const catalog = STEP_CATALOG.map((e) => e.type);
  assert.deepEqual([...catalog].sort(), [...canonical].sort());
});

test("the engine's executable list is the catalog plus the aliases the catalog resolves", { skip: !existsSync(LUMEN) && `LUMEN not found at ${LUMEN}` }, () => {
  const src = readFileSync(LUMEN, "utf8");
  const aliasBlock = src.match(/const STEP_ALIASES = Object\.freeze\(\{([\s\S]*?)\}\)/);
  assert.ok(aliasBlock, "STEP_ALIASES not found");
  const aliases = Object.fromEntries([...aliasBlock[1].matchAll(/([a-z_]+):\s*"([a-z_]+)"/g)].map((m) => [m[1], m[2]]));
  assert.deepEqual(CANONICAL_OF, aliases, "the builder resolves exactly the engine's aliases");
  const executable = new Set([...frozenList(src, "CANONICAL_STEP_TYPES"), ...Object.keys(aliases)]);
  const known = new Set([...STEP_CATALOG.map((e) => e.type), ...Object.keys(CANONICAL_OF)]);
  assert.deepEqual([...known].sort(), [...executable].sort());
  for (const t of executable) assert.ok(catalogEntry(t), `${t} has a card`);
});

test("each field key is one the engine's case for that step reads", { skip: !existsSync(LUMEN) && `LUMEN not found at ${LUMEN}` }, () => {
  const src = readStepSources();
  for (const e of STEP_CATALOG) {
    for (const f of e.fields) {
      const leaf = f.key.split(".").pop();
      // wait's keys are read by addWait; the rest inside their own case.
      assert.ok(new RegExp("(cfg|when)\\." + leaf + "\\b").test(src), `${e.type}.${f.key} is read by the engine`);
    }
  }
  // The keys most easily got wrong, pinned exactly.
  assert.match(src, /cfg\.tag_name/);
  assert.match(src, /cfg\.gte/);
  assert.match(src, /cfg\.body_html/);
  assert.match(src, /when\.contact_field/);
  assert.equal(catalogEntry("tag").fields[0].key, "tag_name");
  assert.equal(catalogEntry("branch_score").fields[0].key, "gte");
});

test("colors: SPARK for SPARK steps, OLIVER for the call task, the IA accent for neutral steps", () => {
  for (const e of STEP_CATALOG) {
    const want = e.product === "ia" ? IA_ACCENT : PRODUCT_COLORS[e.product];
    assert.equal(e.color, want, e.type);
  }
  assert.equal(catalogEntry("crm_task_create").product, "oliver");
  for (const t of ["wait", "goal", "end", "branch_score", "branch_email_opened"]) assert.equal(catalogEntry(t).product, "ia", t);
});

test("only the two branch types fork; the palette groups cover every step", () => {
  assert.deepEqual(STEP_CATALOG.filter((e) => e.forks).map((e) => e.type).sort(), ["branch_email_opened", "branch_score"]);
  assert.equal(isForkStep("branch_score"), true);
  assert.equal(isForkStep("send_email"), false);
  assert.equal(isForkStep("nonsense"), false);
  const grouped = catalogByGroup();
  assert.deepEqual(grouped.map((g) => g.group), STEP_GROUPS);
  assert.equal(grouped.reduce((n, g) => n + g.entries.length, 0), STEP_CATALOG.length);
  for (const e of STEP_CATALOG) assert.equal(typeof e.icon === "function" || typeof e.icon === "object", true, `${e.type} has an icon`);
});

test("the card's one line reads the key setting", () => {
  assert.equal(stepSummary("wait", { days: 7 }), "7 days");
  assert.equal(stepSummary("wait", '{"hours":1,"minutes":30}'), "1 hour, 30 minutes");
  assert.equal(stepSummary("wait_n_days", { amount: 2, unit: "weeks" }), "2 weeks");
  assert.equal(stepSummary("tag", { tag_name: "VIP" }), "VIP");
  assert.equal(stepSummary("add_tag", { tag: "VIP" }), "VIP");
  assert.equal(stepSummary("send_email", { template_key: "marketing.welcome" }), "Template: marketing.welcome");
  assert.equal(stepSummary("branch_score", { gte: 70 }), "Score at least 70");
  assert.equal(stepSummary("goal", { when: { contact_field: "lifecycle_stage", equals: "customer" } }), "Stage is customer");
  assert.equal(stepSummary("crm_task_create", { title: "Call them", due_in_days: 2 }), "Call them, due in 2 days");
  assert.match(stepSummary("mystery", {}), /Unknown step/);
});

test("an alias step opens as the canonical step the engine runs", () => {
  assert.deepEqual(toCanonical("add_tag", { tag: "VIP" }), { stepType: "tag", config: { tag: "VIP", tag_name: "VIP" } });
  assert.deepEqual(toCanonical("move_stage", { stage: "customer" }), { stepType: "update_field", config: { stage: "customer", field: "lifecycle_stage", value: "customer" } });
  assert.deepEqual(toCanonical("wait_n_days", { amount: 2, unit: "weeks" }).config.days, 14);
  assert.deepEqual(toCanonical("wait_n_days", { amount: 3, unit: "hours" }).config.hours, 3);
  assert.equal(toCanonical("task_call", { task_id: 4 }).stepType, "subautomation_call");
  assert.equal(toCanonical("untag", {}).stepType, "remove_tag");
  assert.equal(toCanonical("send_email", {}).stepType, "send_email");
});

test("dotted config keys read and write nested values; empty removes", () => {
  const c = writeConfigKey({ name: "x" }, "when.equals", "customer");
  assert.deepEqual(c, { name: "x", when: { equals: "customer" } });
  assert.equal(readConfigKey(c, "when.equals"), "customer");
  assert.deepEqual(writeConfigKey(c, "name", ""), { when: { equals: "customer" } });
  assert.deepEqual(parseStepConfig("not json"), {});
  assert.deepEqual(parseStepConfig('{"a":1}'), { a: 1 });
});

test("required settings: every step that reads settings has a rule, and the rule reads like the engine", () => {
  const withRule = STEP_CATALOG.filter((e) => e.required).map((e) => e.type).sort();
  assert.deepEqual(withRule, ["crm_task_create", "goal", "remove_tag", "send_email", "send_sms", "subautomation_call", "tag", "update_field", "wait"]);
  for (const e of STEP_CATALOG) {
    if (!e.required) continue;
    for (const group of e.required.anyOf) assert.ok(group.length > 0, e.type);
    assert.match(e.required.message, /^needs .+\.$/, e.type);
  }
  assert.equal(missingRequired("send_email", {}), "needs a template, or both a subject and a message.");
  assert.equal(missingRequired("send_email", { subject: "Hi" }), "needs a template, or both a subject and a message.");
  assert.equal(missingRequired("send_email", { subject: "Hi", body_html: "Hello" }), null);
  assert.equal(missingRequired("send_email", { template_id: 7 }), null);
  assert.equal(missingRequired("send_sms", { message: "  " }), "needs a template or a message.");
  assert.equal(missingRequired("wait", { days: 0 }), "needs a number of days, hours or minutes above 0.");
  assert.equal(missingRequired("wait", { minutes: 5 }), null);
  assert.equal(missingRequired("wait_n_days", {}), null, "the engine turns an empty wait_n_days into 1 day");
  assert.equal(missingRequired("add_tag", { tag: "VIP" }), null, "an older add_tag { tag } is a tag");
  assert.equal(missingRequired("move_stage", {}), null, "move_stage always sets the stage field");
  assert.equal(missingRequired("goal", { when: { contact_field: "lifecycle_stage" } }), "needs a field and the value it should equal.");
  assert.equal(missingRequired("subautomation_call", '{"task_id":3}'), null);
  assert.equal(missingRequired("crm_task_create", { title: "" }), "needs the task written.");
  assert.equal(missingRequired("branch_score", {}), null);
  assert.equal(missingRequired("end", {}), null);
  assert.equal(missingRequired("mystery", {}), null, "an unknown step is its own error");
});
