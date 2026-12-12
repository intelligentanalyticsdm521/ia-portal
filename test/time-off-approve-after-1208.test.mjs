// test/time-off-approve-after-1208.test.mjs - 8 Dec 2026 (Codex answer-time-off-request ease 3): the Approve window showed
// no preview of who keeps a job moved to another day, or its time. Under each pick: "Then: <who>, <day> at <time>".
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const page = fs.readFileSync(new URL("../src/pages/oliver/OliverTimeOffRequestsPage.tsx", import.meta.url), "utf8");
const lib = fs.readFileSync(new URL("../src/lib/stellaPayrollTimeOff.ts", import.meta.url), "utf8");

test("each move option can carry what the job looks like after it", () => {
  assert.match(lib, /options: Array<\{ key: string; label: string; after\?: string \}>/);
});
test("the Approve window shows the picked option's after line under the job", () => {
  assert.match(page, /data-time-off-after=\{m\.job_id\}>Then: \{m\.options\.find\(\(o\) => o\.key === \(picks\[m\.job_id\] \|\| m\.pick\)\)\?\.after\}/);
});
