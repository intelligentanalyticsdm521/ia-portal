// test/website-part-name-needed.test.mjs — Brand & Layout > Headers & footers
// > + New > New header (or footer): "Next: choose a template" with an empty
// Name did nothing and said nothing (6 Nov 2026, found clicking the dev copy:
// the button was disabled, so the click was silent). Now it says why under the
// Name box, "Give it a name first. Only you see it.", and puts the cursor in
// the Name box; Save on Where it shows does the same. Fails on 5a6f4760.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { partNameProblem, PART_NAME_NEEDED } from "../src/design/siteParts.ts";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");

test("an empty name says why in plain words; a name says nothing", () => {
  assert.equal(PART_NAME_NEEDED, "Give it a name first. Only you see it.");
  assert.equal(partNameProblem(""), PART_NAME_NEEDED);
  assert.equal(partNameProblem("   "), PART_NAME_NEEDED);
  assert.equal(partNameProblem("Landing header"), null);
});

test("Next and Save are pressable with no name, and then say why under the Name box and focus it (header and footer share the screen)", () => {
  const h = read("src/arion/sites/HeadersFooters.tsx");
  assert.match(h, /data-testid="part-setup-next" onClick=\{\(\) => \{ if \(named\(d\.name\)\) setStep\(\{ at: 'template', draft: d \}\); \}\}>Next: choose a template<\/button>/);
  assert.doesNotMatch(h, /data-testid="part-setup-next" disabled=/, "never a silent disabled button");
  assert.match(h, /data-testid="part-rules-save" disabled=\{busy\} onClick=\{\(\) => \{ if \(named\(d\.name\)\) saveRules\(d\); \}\}>/);
  assert.match(h, /const why = partNameProblem\(name\);\n\s*setNameError\(why\);\n\s*if \(why\) nameRef\.current\?\.focus\(\);/);
  assert.match(h, /<input ref=\{nameRef\} data-testid="part-name"/);
  assert.match(h, /role="alert" data-testid="part-name-error"[^>]*>\{nameError\}<\/span>/);
  assert.match(h, /aria-invalid=\{nameError \? true : undefined\}/);
});
