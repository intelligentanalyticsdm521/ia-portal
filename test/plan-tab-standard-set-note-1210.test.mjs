// test/plan-tab-standard-set-note-1210.test.mjs - D-ARION-PLAN-STANDARD-NOTE-TAB-1210.
// ARION's propose answer carries notes ("Planned from the standard set ..."); the Plan tab threw them away. It now shows them.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readPlanNotes } from "../src/lib/contentPlanChat.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");

test("N1 readPlanNotes reads the notes of a propose answer, wrapped or not, and drops blanks", () => {
  const note = "Planned from the standard set (version 1), because you haven't set up your own way of working for this role yet.";
  assert.deepEqual(readPlanNotes({ data: { items: [], notes: [note, "  ", 4] } }), [note]);
  assert.deepEqual(readPlanNotes({ notes: [note] }), [note]);
  assert.deepEqual(readPlanNotes({ data: {} }), []);
  assert.deepEqual(readPlanNotes(null), []);
});

test("N2 the hook returns the notes and the Plan tab draws them", () => {
  assert.match(read("src/hooks/useAgentKnowledge.ts"), /notes: readPlanNotes\(body\)/);
  const panel = read("src/components/argus/knowledge/ContentPlanPanel.tsx");
  assert.match(panel, /setPlanNotes\(r\.notes/);
  assert.match(panel, /data-plan-standard-note/);
});
