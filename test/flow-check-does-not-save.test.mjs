// 26 Nov 2026 pre-walk: pressing Check in the workflow builder saved the draft. Check only checks.
// The server already validates a definition sent with the request without storing it
// (platform routes/me/flows.js POST /:id/validate), so the builder sends the unsaved draft.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const modal = read("src/components/flows/FlowBuilderModal.tsx");
const api = read("src/lib/flowsApi.ts");
const hook = read("src/hooks/useFlows.ts");
const checkBody = () => modal.slice(modal.indexOf("async function runCheck()"), modal.indexOf("async function switchOn()"));

test("runCheck never saves the draft", () => {
  assert.ok(!/saveNow\(/.test(checkBody()), "runCheck must not call saveNow");
});
test("runCheck sends the unsaved draft to the server's validate", () => {
  assert.match(checkBody(), /flows\.validate\(flow\.flow_id,\s*def\)/);
});
test("validateFlow posts the definition in the body", () => {
  assert.match(api, /validateFlow\(params: FlowCallParams, flowId: string, definition\?: FlowDefinition\)/);
  assert.match(api, /\/validate`, \{ method: "POST", body: definition \? \{ definition \} : \{\} \}/);
  assert.match(hook, /validate = useCallback\(async \(id: string, definition\?: FlowDefinition\) => api\.validateFlow\(await params\(\), id, definition\)/);
});
test("the Check tooltip no longer says it saves", () => {
  assert.ok(!/Save, then check/.test(modal));
});
