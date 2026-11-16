// 16 Nov 2026, D-SPARK-CONTACT-SAVE-REFUSAL. A refused "Save contact" used to set the
// PAGE error, which replaces the whole contacts list with "Something went wrong loading
// this part of the page". It now shows the server's own sentence inside the New contact window.
//
// MUTATIONS (each made, red here, restored):
//   M1 handleAdd's catch goes back to setError(err)       -> "stays off the page error" red
//   M2 the window no longer renders addError               -> "shows the refusal in the window" red
//   M3 Cancel stops clearing the refusal                   -> "cleared when the window closes" red
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/pages/spark/SparkContactsPage.tsx", import.meta.url), "utf8");
const add = src.slice(src.indexOf("async function handleAdd()"), src.indexOf("/** Read the chosen file"));

test("a refused save stays off the page error, so the list stays", () => {
  // 3.9 (16 Nov 2026): a plan limit shows the sentence and the way up in the window (setAddLimit); anything else the API's words.
  assert.match(add, /catch \(err\) \{\s*const lim = planLimitFromError\(err\);\s*if \(lim\) setAddLimit\(lim\); else setAddError\(apiErrorMessage\(err\)\);/);
  assert.doesNotMatch(add, /setError\(/);
});

test("the New contact window shows the refusal in the server's words", () => {
  assert.match(src, /\{addError && \(\s*<div role="alert" data-testid="new-contact-error"/);
  assert.match(src, /import \{ apiErrorMessage \} from "\.\.\/\.\.\/lib\/apiErrorMessage"/);
});

test("the refusal is cleared on a new save and when the window closes", () => {
  assert.match(add, /setSaving\(true\);\s*setAddError\(null\);/);
  assert.match(src, /onClose=\{\(\) => \{ setDrawer\(null\); setAddError\(null\); \}\}/);
  assert.match(src, /onClick=\{\(\) => \{ setDrawer\(null\); setAddError\(null\); \}\} className="spark-btn spark-btn-secondary">Cancel/);
});
