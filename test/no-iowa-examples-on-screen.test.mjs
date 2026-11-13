// Brandon, 13 Nov 2026: "we want to sell this nation wide." Example text a business reads on a screen
// (placeholders, hints, empty-state lines) names no real Iowa town; the platform is sold everywhere.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const IOWA = /\b(Ankeny|Des Moines|Urbandale|Altoona|Polk County|Merle Hay|West Des Moines)\b/;
function* tsx(dir) {
  for (const n of readdirSync(dir)) {
    const p = path.join(dir, n);
    if (statSync(p).isDirectory()) yield* tsx(p);
    else if (p.endsWith(".tsx")) yield p;
  }
}
test("no placeholder, hint or empty-state example names an Iowa town", () => {
  const bad = [];
  for (const f of tsx(path.join(process.cwd(), "src"))) {
    readFileSync(f, "utf8").split(/\r?\n/).forEach((line, i) => {
      if (/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(line)) return;
      if (/(placeholder|hint)=/.test(line) && IOWA.test(line)) bad.push(`${f}:${i + 1}`);
      if (/Nothing yet\. Write your rules/.test(line) && IOWA.test(line)) bad.push(`${f}:${i + 1}`);
    });
  }
  assert.deepEqual(bad, []);
});
