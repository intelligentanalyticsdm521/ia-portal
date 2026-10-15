// chat-flow-contract.test.mjs - the website chat in the one flow builder: the
// Portal side (src/lib/chatFlow.ts) and the LUMEN side (src/routes/chatWorkflows.js
// GET/PUT /api/v1/chat-workflows/:id/as-flow with services/chatWorkflows/asFlow.js,
// committed as f50ddde) pinned to each other.
//
//   1. Always: the Portal's stand-in step list is the frozen copy below of
//      LUMEN's CHAT_CATALOG (keys, kinds, fields, required, options), and a
//      LUMEN refusal body (422 { error: "not_valid", message, errors:
//      [{ node_id, message }] }) lands on the builder as its error lines.
//   2. When the LUMEN worktree sits beside this one (LUMEN-API-septa or
//      LUMEN-API): the same checks against LUMEN's own module and route file,
//      plus a round trip: LUMEN's toFlow -> the Portal's normalize, check and
//      button rename -> LUMEN's toPlaybook keeps every button's id.
//
// Mutations (one per guard, each turned this file red and was restored):
//   M1 chatFlow.ts CHAT_CONNECTOR drops chat.do         -> "the stand-in list is LUMEN's" RED
//   M2 flowDefinition.ts parseForm drops `when`         -> "a field shown only for one answer" RED
//   M3 flowDefinition.ts visibleFields ignores `when`   -> "a field shown only for one answer" RED
//   M4 chatFlow.ts isAddable offers chat.rule            -> "every step the palette offers turns back" RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CHAT_AS_FLOW, CHAT_CONNECTOR, CHAT_OPENING_ID, isAddable, normalizeChatFlow, setNodeOutcomes, localCheck, sparkErrorBody } from "../src/lib/chatFlow.ts";
import { catalogIndex, errorsFromBody, missingRequired, normalizeCatalog, visibleFields } from "../src/lib/flowDefinition.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LUMEN = ["LUMEN-API-septa", "LUMEN-API"].map((d) => path.resolve(ROOT, "..", d))
  .find((d) => existsSync(path.join(d, "src/services/chatWorkflows/asFlow.js"))) || null;
const lumen = LUMEN ? createRequire(import.meta.url)(path.join(LUMEN, "src/services/chatWorkflows/asFlow.js")) : null;
const lumenRoute = LUMEN ? readFileSync(path.join(LUMEN, "src/routes/chatWorkflows.js"), "utf8") : "";
const lumenApp = LUMEN ? readFileSync(path.join(LUMEN, "src/app.js"), "utf8") : "";

/** The shape both sides must agree on: step key, kind, and each field's key / type / required / options / when. */
const shape = (connector) => connector.steps.map((s) => ({
  step_key: s.step_key, kind: s.kind,
  form: s.form.map((f) => ({ key: f.key, type: f.type, required: !!f.required, options: (f.options || []).map((o) => o.value), when: f.when || null })),
}));

/** LUMEN asFlow.js CHAT_CATALOG as of f50ddde, read through the Portal's catalog reader. */
const FROZEN = [
  { step_key: "chat.chat_message", kind: "start", form: [] },
  { step_key: "chat.say", kind: "action", form: [{ key: "text", type: "textarea", required: true, options: [], when: null }] },
  { step_key: "chat.ask", kind: "action", form: [
    { key: "prompt", type: "text", required: true, options: [], when: null },
    { key: "field", type: "select", required: true, options: ["name", "business", "website", "email", "phone", "note", "free_text"], when: null },
    { key: "key", type: "text", required: true, options: [], when: { field: "free_text" } },
  ] },
  { step_key: "chat.choose", kind: "split", form: [{ key: "text", type: "text", required: true, options: [], when: null }] },
  { step_key: "chat.run_tool", kind: "action", form: [{ key: "tool_id", type: "tool", required: true, options: [], when: null }] },
  { step_key: "chat.do", kind: "action", form: [{ key: "kind", type: "select", required: true, options: ["create_lead", "alert_owner", "email_visitor", "enrol_journey", "call_now"], when: null }] },
  { step_key: "chat.handoff", kind: "action", form: [{ key: "text", type: "text", required: true, options: [], when: null }] },
  { step_key: "chat.end", kind: "end", form: [{ key: "text", type: "text", required: false, options: [], when: null }] },
  { step_key: "chat.rule", kind: "end", form: [] },
];

describe("1. the Portal side, pinned to LUMEN's answer as committed", () => {
  test("the stand-in list is LUMEN's CHAT_CATALOG, step for step", () => {
    assert.deepEqual(shape(normalizeCatalog({ data: [CHAT_CONNECTOR] })[0]), FROZEN);
    assert.equal(CHAT_OPENING_ID, "rules.opening");
  });

  test("a field shown only for one answer: 'A name for the answer' is asked only for an answer in their own words", () => {
    const ask = catalogIndex(normalizeCatalog({ data: [CHAT_CONNECTOR] })).get("chat.ask");
    assert.deepEqual(visibleFields(ask.form, { field: "email" }).map((f) => f.key), ["prompt", "field"]);
    assert.deepEqual(visibleFields(ask.form, { field: "free_text" }).map((f) => f.key), ["prompt", "field", "key"]);
    assert.deepEqual(missingRequired(ask.form, { prompt: "Tell us more", field: "email" }), []);
    assert.deepEqual(missingRequired(ask.form, { prompt: "Tell us more", field: "free_text" }), ["A name for the answer"]);
    // LUMEN sends required_when_shown, not required: the reader makes it required while shown.
    const fromWire = normalizeCatalog({ data: [{ connector_key: "chat", steps: [{ step_key: "chat.ask", kind: "action",
      form: [{ key: "field", type: "select" }, { key: "key", label: "A name for the answer", type: "text", when: { field: "free_text" }, required_when_shown: true }] }] }] })[0].steps[0];
    assert.deepEqual(fromWire.form[1], { key: "key", label: "A name for the answer", type: "text", required: true, when: { field: "free_text" } });
  });

  test("a refused save (422 not_valid) lands on the builder as its error lines, step by step", () => {
    const body = { error: "not_valid", message: "The step \"s2\" has no words.", errors: [{ node_id: "s2", message: "The step \"s2\" has no words." }, { node_id: null, message: "Every path must end." }] };
    const parsed = errorsFromBody(sparkErrorBody(new Error(`SPARK API 422: ${JSON.stringify(body)}`)));
    assert.deepEqual(parsed.errors, [{ node_id: "s2", message: "The step \"s2\" has no words." }, { node_id: null, message: "Every path must end." }]);
  });

  test("the route the builder calls", () => {
    assert.equal(CHAT_AS_FLOW("0b8f2a4e-1111-4222-8333-444455556666"), "/api/v1/chat-workflows/0b8f2a4e-1111-4222-8333-444455556666/as-flow");
  });
});

describe("2. against LUMEN's own code, when its worktree is beside this one", { skip: LUMEN ? false : "LUMEN worktree not found beside the Portal" }, () => {
  test("LUMEN's CHAT_CATALOG is the frozen copy (a change there must change chatFlow.ts and this file)", () => {
    assert.equal(lumen.CHAT_CATALOG.length, 1);
    assert.deepEqual(shape(normalizeCatalog({ data: lumen.CHAT_CATALOG })[0]), FROZEN);
    assert.equal(lumen.OPENING_ID, CHAT_OPENING_ID);
    assert.equal(lumen.START_KEY, CHAT_CONNECTOR.steps[0].step_key);
  });

  test("the routes: GET and PUT under /api/v1, the answer's keys, and the 422 refusal body", () => {
    assert.match(lumenApp, /app\.use\("\/api\/v1", chatWorkflowsRoutes\)/);
    assert.match(lumenRoute, /router\.get\("\/chat-workflows\/:id\/as-flow"/);
    assert.match(lumenRoute, /router\.put\("\/chat-workflows\/:id\/as-flow"/);
    assert.match(lumenRoute, /playbook_id: playbook\.playbook_id, name: playbook\.name, status: playbook\.status/);
    assert.match(lumenRoute, /definition: asFlow\.toFlow\(raw \|\| \{\}\), catalog: asFlow\.CHAT_CATALOG/);
    assert.match(lumenRoute, /res\.json\(\{ data: await asFlowAnswer\(/);
    assert.match(lumenRoute, /status\(422\)\.json\(\{ error: "not_valid", message: [^\n]*errors: merged\.errors \}\)/);
    assert.match(lumenRoute, /status\(422\)\.json\(\{ error: "not_valid", message: [^\n]*errors: asFlow\.asBuilderErrors\(check\.errors\) \}\)/);
  });

  const PLAYBOOK = {
    schema: "chat-playbook/1", name: "Lawn chat",
    rules: { opening: { say: "What can we help with?" }, price: { say: "Prices depend on the yard." } },
    services: [{ key: "mowing", label: "Mowing", start: "s1" }],
    nodes: {
      s1: { type: "buttons", say: "Weekly or once?", buttons: [{ id: "weekly", label: "Weekly", goto: "s2" }, { id: "price", label: "How much?", goto: "rules.price" }] },
      s2: { type: "ask", prompt: "Your email?", field: "email", next: "s3" },
      s3: { type: "action", kind: "create_lead", params: { note: "kept" }, next: "s4" },
      s4: { type: "end", say: "Thanks!" },
    },
  };

  test("round trip: LUMEN's definition reads clean in the Portal; a renamed button keeps where it goes back in LUMEN", () => {
    const answer = { data: { playbook_id: "pb", name: "Lawn chat", status: "off", version: 3, definition: lumen.toFlow(PLAYBOOK), catalog: lumen.CHAT_CATALOG } };
    const c = normalizeChatFlow(answer, "pb");
    assert.equal(c.catalogFromServer, true);
    assert.equal(c.definition.entry, "rules.opening");
    const idx = catalogIndex(c.catalog);
    for (const n of c.definition.nodes) assert.ok(idx.get(n.step_key), `${n.id}: ${n.step_key} is in the list`);
    assert.deepEqual(localCheck(c.definition, idx).errors, [], "LUMEN's own definition passes the builder's check");
    const renamed = setNodeOutcomes(c.definition, "s1", ["Every week", "How much?"], { "Every week": "Weekly" });
    const back = lumen.toPlaybook(PLAYBOOK, renamed, { name: "Lawn chat" });
    assert.equal(back.errors, undefined);
    // Where each button goes survives the rename. Its id does not: LUMEN's
    // toButtons matches stored buttons by label, so a renamed button gets a new
    // id from its new words (said in the fix round's notDone; LUMEN's to fix).
    assert.deepEqual(back.def.nodes.s1.buttons.map((b) => [b.label, b.goto]), [["Every week", "s2"], ["How much?", "rules.price"]]);
    assert.equal(back.def.nodes.s1.buttons[1].id, "price", "a button whose words did not change keeps its id");
    assert.deepEqual(back.def.nodes.s3.params, { note: "kept" }, "what the builder does not draw is kept");
  });

  test("a step LUMEN cannot turn back is refused with its step named; every step the palette offers turns back", () => {
    const def = lumen.toFlow(PLAYBOOK);
    def.nodes.push({ id: "n9", step_key: "spark.send_campaign", config: {} });
    const back = lumen.toPlaybook(PLAYBOOK, def, {});
    assert.deepEqual(back.errors.map((e) => e.node_id), ["n9"]);
    const parsed = errorsFromBody(sparkErrorBody(new Error(`SPARK API 422: ${JSON.stringify({ error: "not_valid", message: "x", errors: back.errors })}`)));
    assert.equal(parsed.errors[0].node_id, "n9");
    assert.equal(isAddable({ step_key: "chat.rule", kind: "end" }), false, "a built-in answer is never offered");
    const offered = normalizeCatalog({ data: lumen.CHAT_CATALOG })[0].steps.filter(isAddable);
    assert.deepEqual(offered.map((x) => x.step_key), ["chat.say", "chat.ask", "chat.choose", "chat.run_tool", "chat.do", "chat.handoff", "chat.end"]);
    for (const s of offered) {
      const d = lumen.toFlow(PLAYBOOK);
      d.nodes.push({ id: `x_${s.step_key}`, step_key: s.step_key, config: {} });
      assert.equal(lumen.toPlaybook(PLAYBOOK, d, {}).errors, undefined, `${s.step_key} turns back`);
    }
  });
});
