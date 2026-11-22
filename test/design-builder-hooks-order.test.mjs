// D-STUDIO-TEMPLATE-PICK-CRASH (readiness audit, 22 Nov 2026): SPARK > Sales >
// Deals > a deal > Make a proposal > Simple proposal > Load template crashed the
// page ("Rendered more hooks than during the previous render."). DesignBuilderEditor
// returned the start screen while no design was picked, and a useState (the MP4/GIF
// button's busy flag, added 16 Nov) sat BELOW that return, so the first render with
// a design called one more hook than the one before it. Every studio that opens on
// the template picker (proposals, newsletters, Canvas, a new website page) hit it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/design/ui/DesignBuilder.tsx", import.meta.url), "utf8");

test("no hook in DesignBuilderEditor runs after the start-screen return", () => {
  const lines = src.split(/\r?\n/);
  const start = lines.findIndex((l) => /^function DesignBuilderEditor\b|^export function DesignBuilderEditor\b/.test(l));
  assert.ok(start >= 0, "DesignBuilderEditor not found");
  const ret = lines.findIndex((l, i) => i > start && /^  if \(!site\) \{/.test(l));
  assert.ok(ret > start, "the start-screen return moved; re-check this guard");
  // The editor's body ends at the next top-level function.
  let end = lines.findIndex((l, i) => i > ret && /^(export )?function /.test(l));
  if (end < 0) end = lines.length;
  const late = lines.slice(ret, end)
    .map((l, i) => ({ n: ret + i + 1, l }))
    .filter(({ l }) => /^  (const|let) .*=\s*use(State|Effect|Memo|Callback|Ref|Context|Reducer|LayoutEffect)\(/.test(l) || /^  use(Effect|LayoutEffect)\(/.test(l));
  assert.deepEqual(late, [], "a hook below `if (!site) return` changes the hook count when a template is picked");
});
