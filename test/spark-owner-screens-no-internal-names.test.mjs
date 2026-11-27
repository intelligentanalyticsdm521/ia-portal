// test/spark-owner-screens-no-internal-names.test.mjs - D-DEVELOPER-WORDS-ON-OWNER-SCREENS (page-by-page
// pre-walk, third pass): CRM & Marketing > Journeys > Tasks > New task showed "task_call", "F-CS.3" and
// "lumen.spark_task description (NVARCHAR 500)"; Settings > SPARK > Service Category showed "Saves to
// lumen.tenant_settings · key service_category" and "arion.ia_insights_benchmark".
// Fix: the words on screen are plain sentences. Only text a person reads is checked (comments are skipped).
// MUTATION-TESTED: the old Description hint put back -> test 1 red; restored -> green.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r/g, "");
const noComments = (s) => s.replace(/\{\/\*[\s\S]*?\*\/\}/g, "").split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l)).join("\n");
const BAD = /task_call|F-CS\.\d|F-C\d|lumen\.\w+|arion\.\w+|NVARCHAR|tenant_settings|service_category|Custom task_id/;

test("New task window and the step editor's task picker say no internal names", () => {
  const modal = noComments(read("src/components/spark/SparkTaskEditorModal.tsx"));
  // A line that only uses the code value "task_call" (a string in code) is not a sentence a person reads.
  const read1 = modal.split(String.fromCharCode(10)).filter((l) => !/"task_call"/.test(l)).join(String.fromCharCode(10));
  assert.doesNotMatch(read1, /task_call|F-CS\.\d|lumen\.\w+|NVARCHAR/, "no internal name in a sentence a person reads");
  assert.match(modal, /Up to 500 characters\. Shown in the Call task list/);
  const step = noComments(read("src/components/spark/sparkStepEditor.tsx"));
  assert.doesNotMatch(step, /Custom task_id|lumen\.spark_task|IL admin/);
  assert.match(step, /A task by its number/);
});
test("Service Category shows no table or key names", () => {
  const src = noComments(read("src/pages/spark/SparkServiceCategoryPage.tsx"));
  assert.doesNotMatch(src, /lumen\.tenant_settings|ia_insights_benchmark|key <code|service_category<\/code>/);
  assert.match(src, /Saved for your whole business\./);
});
