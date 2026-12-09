// help-nps-words (Codex rel-help r2, 9 Dec 2026): Help > search NPS > Customer Success > Read it must state the
// good-score range, not only what NPS measures.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
test("the Customer Success NPS help says what range is good", () => {
  const src = readFileSync(new URL("../src/journeys/content/sparkPages.ts", import.meta.url), "utf8");
  const body = /spark_nps:\s*\{\s*body:\s*"([^"]+)"/.exec(src)?.[1] || "";
  assert.match(body, /-100 to 100/, "names the scale");
  assert.match(body, /above 0 is good/, "names the good threshold");
  assert.match(body, /above 50 is excellent/);
});
