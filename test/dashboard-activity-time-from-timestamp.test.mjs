// Dashboard > Recent activity showed a dash for every row's time: the API (GET /dashboard/activity) returns the
// column as `timestamp`, the page read `created_at`. The row now reads `timestamp`, falling back to `created_at`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const SRC = readFileSync(new URL("../src/pages/oliver/OliverDashboardPage.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("the activity event type declares the API's timestamp field", () => {
  const m = SRC.match(/interface ActivityEvent \{[^}]*\}/);
  assert.ok(m, "ActivityEvent interface present");
  assert.match(m[0], /timestamp\??:\s*string/);
});
test("the activity row renders its time from timestamp, falling back to created_at", () => {
  assert.match(SRC, /fmtRelative\(e\.timestamp \?\? e\.created_at\)/);
  assert.doesNotMatch(SRC, /fmtRelative\(e\.created_at\)/);
});
