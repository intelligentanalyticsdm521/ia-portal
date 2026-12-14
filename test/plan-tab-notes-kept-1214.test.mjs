// test/plan-tab-notes-kept-1214.test.mjs - D-ARION-PLAN-NOTES-HIDDEN (voice phase 2 pass 10 Dec; fixed 14 Dec 2026).
// The Plan tab showed ARION's notes ("Planned from the standard set (version 1) ...") only from a Plan press on the tab
// itself (plan-tab-standard-set-note-1210), so a plan made from Ask IDA, or the tab opened again later, never showed them.
// arion-api now keeps them with the month (migration 191) and GET /arion/content-plan answers notes; the tab reads them.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readPlanNotes } from "../src/lib/contentPlanChat.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const NOTE = "Planned from the standard set (version 1), because you haven't set up your own way of working for this role yet.";

test("K1 the plan READ (GET /arion/content-plan) returns the month's kept notes, not only the propose answer", () => {
  const hook = read("src/hooks/useAgentKnowledge.ts");
  const planFn = /const plan = useCallback\(async \(roleKey: string, month: string[\s\S]*?\}, \[arion\]\);/.exec(hook);
  assert.ok(planFn, "the hook's plan read");
  assert.match(planFn[0], /getArionContentPlan\(/);
  assert.match(planFn[0], /notes: readPlanNotes\(body\)/);
  // The GET answer's shape (arion-api routes/arion/contentPlan.js): { data: { items, ..., early_note, notes } }.
  assert.deepEqual(readPlanNotes({ data: { items: [{ item_id: "x" }], early_note: null, notes: [NOTE] } }), [NOTE]);
  assert.deepEqual(readPlanNotes({ data: { items: [] } }), [], "an older arion-api without notes: none, never an error");
});

test("K2 the Plan tab shows the notes on every read (open, a run from Ask IDA landing), in the existing note style", () => {
  const panel = read("src/components/argus/knowledge/ContentPlanPanel.tsx");
  const readFn = /const read = useCallback\(async \(\) => \{[\s\S]*?\}, \[api, role, month\]\);/.exec(panel);
  assert.ok(readFn, "the panel's read");
  assert.match(readFn[0], /setPlanNotes\(r\.notes \|\| \[\]\);/);
  // Drawn where the Plan press's notes were drawn: the same muted sky line, under the plan's heading and intro.
  assert.match(panel, /\{planNotes\.map\(\(n, i\) => <p key=\{i\} className="rounded bg-sky-50 px-3 py-2 text-xs text-sky-900 ring-1 ring-sky-200" role="status" data-plan-standard-note>\{n\}<\/p>\)\}/);
  // The Plan press still shows its own answer's notes at once.
  assert.match(panel, /setPlanNotes\(r\.notes \|\| \[\]\);\n\s+\/\/ The answer is the list/);
});
