// 9 Dec 2026 - Codex r7 content-plan-pieces: Needs you said ARION was planning December 2026 and "Open the Blog Posts plan"
// opened January 2027 with "Nothing is planned for January 2027 yet", because the Plan tab always opened on next month.
// The link now names its month (?month=YYYY-MM, arion-api planMonthDoor) and the tab opens on it.
// MUTATION-CHECKED: the panel back on nextMonth() -> the wiring test goes red.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { planMonthFromSearch, nextMonth } from "../src/lib/agentKnowledge.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const NOW = new Date(2026, 11, 9); // 9 Dec 2026

test("the Plan tab opens on the month the link names", () => {
  assert.equal(planMonthFromSearch("?role=arion.blog&tab=plan&month=2026-12", NOW), "2026-12");
  assert.equal(planMonthFromSearch("?month=2027-02&tab=plan", NOW), "2027-02");
});

test("no month, a past month or a month that is not one opens next month, as before", () => {
  assert.equal(planMonthFromSearch("?role=arion.blog&tab=plan", NOW), nextMonth(NOW));
  assert.equal(planMonthFromSearch("?tab=plan&month=2026-11", NOW), nextMonth(NOW));
  assert.equal(planMonthFromSearch("?tab=plan&month=2026-13", NOW), nextMonth(NOW));
  assert.equal(planMonthFromSearch("?tab=plan&month=december", NOW), nextMonth(NOW));
  assert.equal(planMonthFromSearch("", NOW), "2027-01");
});

test("the Plan tab reads the month from its address", () => {
  const src = fs.readFileSync(path.join(ROOT, "src/components/argus/knowledge/ContentPlanPanel.tsx"), "utf8");
  assert.match(src, /planMonthFromSearch\(typeof window/);
  assert.doesNotMatch(src, /useRef\(nextMonth\(\)\)/);
});
