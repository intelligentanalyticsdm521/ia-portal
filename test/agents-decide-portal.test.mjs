// test/agents-decide-portal.test.mjs - Approve and Skip on a run held at an
// agent's decision step (agents phase B fix round; platform-api
// POST /me/flows/:id/runs/:runId/decide, FLOW_ENGINE_API "Agents phase B").
//
//   EXECUTED: lib/flowsApi.ts decideRun over a stubbed fetch (the route, the
//   body, the answer; a refusal comes back with the server's sentence; a 5xx
//   throws) and runDecisionWords; lib/flowDefinition.ts heldAtDecision and
//   flowNeedsYou's decision mark.
//   SOURCE-PINNED (React): the card's Approve and Skip in ARGUS -> Workflows ->
//   Needs you and the agent page's Needs you (one component, FlowsNeedsYou),
//   and in the flow's History (FlowBuilderModal HistoryPanel); both show the
//   refusal sentence.
//
// MUTATIONS (each made by hand, the named test red, the file restored):
//   D1 heldAtDecision: drop the decision-step check         -> "heldAtDecision" RED
//   D2 flowNeedsYou: never marks decision                    -> "flowNeedsYou marks" RED
//   D3 decideRun: refusals thrown instead of returned        -> "a refusal" RED
//   D4 decideRun: posts to the approvals route               -> "decideRun posts" RED
//   D5 FlowsNeedsYou: Approve/Skip shown on every draft card -> "Needs you card" RED
//   D6 HistoryPanel: Approve/Skip not gated on heldAtDecision -> "History" RED
//   D7 FlowsNeedsYou: refusal sentence dropped               -> "Needs you card" RED
//   D8 HistoryPanel: refusal sentence dropped                -> "History" RED
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { stripComments } from "./helpers/screenWords.mjs";
import { decideRun, runDecisionWords } from "../src/lib/flowsApi.ts";
import { heldAtDecision, flowNeedsYou, ROLE_DECISION_STEP } from "../src/lib/flowDefinition.ts";

const ROOT = process.cwd();
const raw = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const read = (rel) => stripComments(raw(rel));

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });
const P = { baseUrl: "https://api.example.test/", bearerToken: "t0k", tenantId: "biz-1" };
function stub(answer, status = 200) {
  const calls = [];
  globalThis.fetch = async (url, init) => { calls.push({ url, init }); return { ok: status < 400, status, text: async () => (answer == null ? "" : JSON.stringify(answer)) }; };
  return calls;
}

test("decideRun posts the owner's answer to the decide route, signed in as the business, and reads the answer", async () => {
  let calls = stub({ ok: true, flow_run_id: "r 1", decision: "approved", already_decided: false, resumed: true });
  const a = await decideRun(P, "f/1", "r 1", "approve");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.example.test/me/flows/f%2F1/runs/r%201/decide");
  assert.equal(calls[0].init.method, "POST");
  assert.deepEqual(JSON.parse(calls[0].init.body), { decision: "approve" });
  assert.equal(calls[0].init.headers.Authorization, "Bearer t0k");
  assert.equal(calls[0].init.headers["x-tenant-key"], "biz-1");
  assert.deepEqual(a, { ok: true, decision: "approved", alreadyDecided: false, resumed: true });
  assert.equal(runDecisionWords(a, "ARION's Blog Posts"), "Approved. ARION's Blog Posts moves on now.");

  calls = stub({ ok: true, decision: "approved", already_decided: true, resumed: false });
  const again = await decideRun(P, "f1", "r1", "skip");
  assert.deepEqual(JSON.parse(calls[0].init.body), { decision: "skip" });
  assert.equal(again.alreadyDecided, true);
  assert.equal(runDecisionWords(again, "The workflow"), "That was already answered, and the first answer stands. The workflow goes on with it.");

  stub({ ok: true, decision: "skipped", already_decided: false, resumed: true });
  const skipped = await decideRun(P, "f1", "r1", "skip");
  assert.equal(runDecisionWords(skipped, "SPARK's Bulk Marketing"), "Skipped. SPARK's Bulk Marketing does nothing more with it.");
});

test("a refusal comes back with the server's own sentence (the run is not held); a server failure throws", async () => {
  for (const [status, message] of [
    [409, "The run is done, not waiting on your answer."],
    [409, "The run is not waiting on an agent's decision."],
    [404, "That run was not found."],
    [403, "Only the owner or an admin can do that."],
    [400, "Send decision: \"approve\" or \"skip\"."],
  ]) {
    stub({ error: message, message }, status);
    const a = await decideRun(P, "f1", "r1", "approve");
    assert.deepEqual(a, { ok: false, status, sentence: message });
    assert.equal(runDecisionWords(a, "Any"), message, "the card says the server's sentence");
  }
  stub({ error: "boom" }, 500);
  await assert.rejects(() => decideRun(P, "f1", "r1", "approve"), (e) => e.status === 500);
});

const step = (o) => ({ node_id: "n2", step_key: ROLE_DECISION_STEP, status: "held", outcome: "needs_you", sentence: "Ask me first: ARION's Blog Posts waits for your answer in Needs you.", started_at: "2026-10-16T06:00:00Z", attempt: 1, ...o });
const run = (o) => ({ flow_run_id: "r1", person_key: "business:x", person_name: null, status: "held", current_node_id: "n2", entered_at: "2026-10-16T06:00:00Z", ended_at: null, end_reason: null, steps: [step({ node_id: "n1", step_key: "arion.role_blog", status: "ok", outcome: "drafted" }), step()], ...o });

test("heldAtDecision: only a held run whose last step is the agent's decision step, held, at the run's node", () => {
  assert.equal(ROLE_DECISION_STEP, "argus.role_decision");
  assert.equal(heldAtDecision(run()), true);
  assert.equal(heldAtDecision(run({ status: "active" })), false, "not held");
  assert.equal(heldAtDecision(run({ status: "done" })), false);
  assert.equal(heldAtDecision(run({ steps: [step({ step_key: "argus.ask_marketer" })] })), false, "a product's own hold is not this answer");
  assert.equal(heldAtDecision(run({ steps: [step({ status: "ok", outcome: "approved" })] })), false, "already decided");
  assert.equal(heldAtDecision(run({ current_node_id: "n3" })), false, "the run moved past it");
  assert.equal(heldAtDecision(run({ steps: [] })), false);
});

test("flowNeedsYou marks a run held at an agent's decision (Approve / Skip), and only that one", () => {
  const FLOW = { flow_id: "f1", name: "ARION's Blog Posts", tags: ["arion", "agent"] };
  const items = flowNeedsYou([{ flow: FLOW, approvals: [], heldRuns: [
    run({ flow_run_id: "d1" }),
    run({ flow_run_id: "m1", current_node_id: "n1", steps: [step({ node_id: "n1", step_key: "argus.ask_marketer", outcome: "drafted" })] }),
  ] }], () => "Ask me first, or go ahead");
  assert.equal(items.length, 2);
  assert.equal(items[0].kind, "draft");
  assert.equal(items[0].run_id, "d1");
  assert.equal(items[0].decision, true);
  assert.equal("decision" in items[1], false, "a product's own draft hold is approved in the product's list");
});

test("Needs you card (ARGUS -> Workflows -> Needs you and the agent page's Needs you): Approve and Skip on a decision card, the refusal sentence shown", () => {
  const src = read("src/components/flows/FlowsActivity.tsx");
  assert.match(src, /import \{ runDecisionWords \} from "\.\.\/\.\.\/lib\/flowsApi";/);
  assert.match(src, /async function decideRun\(it: Extract<FlowNeedsYouItem, \{ kind: "draft" \}>, d: "approve" \| "skip"\) \{/);
  assert.match(src, /const a = await flows\.decideRun\(it\.flow\.flow_id, it\.run_id, d\);\n\s*if \(a\.ok\) setNotice\(runDecisionWords\(a, it\.flow\.name\)\); else setError\(runDecisionWords\(a, it\.flow\.name\)\);/);
  assert.match(src, /\{it\.decision && \(\n\s*<>\n\s*<button type="button" disabled=\{busy === it\.run_id\} onClick=\{\(\) => void decideRun\(it, "approve"\)\}[^>]*>Approve<\/button>\n\s*<button type="button" disabled=\{busy === it\.run_id\} onClick=\{\(\) => void decideRun\(it, "skip"\)\}[^>]*>Skip<\/button>/);
  const agentPage = read("src/pages/argus/ArgusAgentPage.tsx");
  const workflows = read("src/pages/argus/ArgusWorkflowsPage.tsx");
  assert.match(agentPage, /<FlowsNeedsYou\b/, "the agent page's Needs you is the same component");
  assert.match(workflows, /<FlowsNeedsYou onCount=\{setFlowNeeds\} \/>/);
});

test("the flow's History (FlowBuilderModal): a run held at the decision shows Approve and Skip; the refusal sentence shown", () => {
  // Read as written: a "/*" inside one of this file's strings makes stripComments eat code.
  const src = raw("src/components/flows/FlowBuilderModal.tsx");
  assert.match(src, /import \{ groupLock, connectionValue, heldAtDecision \} from "\.\.\/\.\.\/lib\/flowDefinition";/);
  assert.match(src, /const a = await flows\.decideRun\(flowId, runId, d\);\n\s*if \(a\.ok\) setNotice\(runDecisionWords\(a, "The workflow"\)\); else setError\(runDecisionWords\(a, "The workflow"\)\);/);
  assert.match(src, /\{heldAtDecision\(r\) && \(\n\s*<div className="mt-1 flex gap-2">\n\s*<button type="button" disabled=\{busy === r\.flow_run_id\} onClick=\{\(\) => void decideRun\(r\.flow_run_id, "approve"\)\}[^>]*>Approve<\/button>\n\s*<button type="button" disabled=\{busy === r\.flow_run_id\} onClick=\{\(\) => void decideRun\(r\.flow_run_id, "skip"\)\}[^>]*>Skip<\/button>/);
  const hook = read("src/hooks/useFlows.ts");
  assert.match(hook, /const decideRun = useCallback\(async \(id: string, runId: string, d: "approve" \| "skip"\) => api\.decideRun\(await params\(\), id, runId, d\), \[params\]\);/);
});
