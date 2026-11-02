// 1 Nov 2026 (click pass on production): the website builder's Page templates
// window said '"Save as template" in the top bar', but the website mode has no
// such button. The words name the button only when the mode offers it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/design/ui/DesignBuilder.tsx", import.meta.url), "utf8");

test("the templates window is told whether this mode can save a template", () => {
  // 2 Nov 2026: the mode's own Save as template, or the account's (Canvas Studio, Media Studio).
  assert.match(src, /canSave=\{!!saveTemplateFn\}/);
});

test("the top-bar sentence shows only when the mode can save", () => {
  const i = src.indexOf("function TemplatesDialog");
  const body = src.slice(i, i + 2500);
  const line = body.split("\n").find((l) => l.includes('in the top bar keeps this design'));
  assert.ok(line, "the sentence exists for modes that save");
  assert.match(line, /canSave \?/);
});
