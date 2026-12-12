// 26 Nov 2026 pre-walk: a green notice from the Requests tab ("You won't hear about Mailchimp") stayed above
// the Browse tiles after switching tabs. Switching tabs clears it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("../src/pages/argus/IntegrationsHubPage.tsx", import.meta.url), "utf8");
test("setTab clears the notice", () => {
  const line = src.split(/\r?\n/).find((l) => l.includes("const setTab = (t: Tab)"));
  assert.ok(line, "setTab exists");
  assert.match(line, /setNotice\(null\)/);
});
