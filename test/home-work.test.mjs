// Home build step 3 (HOME_TEAM): Work's chips and Scheduled's rows (lib/homeTabs.ts, lib/homeWork.ts), and Home's own
// address word (?home=, an older ?tab= still read). Mockup approved by Brandon 12 Dec 2026.
import test from "node:test";
import assert from "node:assert/strict";
import { homeTabOf, workChipFrom, WORK_CHIPS } from "../src/lib/homeTabs.ts";
import { scheduledRows } from "../src/lib/homeWork.ts";

const q = (s) => new URLSearchParams(s);
const job = (over) => ({
  job_key: "arion.social", employee_key: "arion", display_name: "Social Media", description_plain: "Writes posts.",
  state: "live", enabled: false, mode: "review", on_team: true, trigger_words: "", vars: {}, problem: null,
  schedule: { repeat: "weekly", day: "mon", time: "06:30", nth: null, month_day: null, words: "Every Monday at 6:30 AM", writes: "posts", next_run_at: "2026-12-14T12:30:00Z", zone: "America/Chicago" },
  ...over,
});

test("work chips: default, unknown and each", () => {
  assert.equal(workChipFrom(null), "needs");
  assert.equal(workChipFrom("nope"), "needs");
  for (const c of WORK_CHIPS) assert.equal(workChipFrom(c.id), c.id);
  assert.deepEqual(WORK_CHIPS.map((c) => c.label), ["Needs your OK", "Scheduled", "Done"]);
});

test("Home's tab is ?home=; the plan's own ?tab= never moves Home", () => {
  assert.equal(homeTabOf(q("home=plan&tab=strategy")), "plan");
  assert.equal(homeTabOf(q("home=work&chip=done")), "work");
  assert.equal(homeTabOf(q("tab=work")), "work");
  assert.equal(homeTabOf(q("tab=strategy")), "overview");
  assert.equal(homeTabOf(q("")), "overview");
  assert.equal(homeTabOf(q("home=bogus&tab=work")), "overview");
});

test("scheduled rows: only live roles on the team, on before off, then by name", () => {
  const rows = scheduledRows([
    job({ job_key: "a", display_name: "Zeta", enabled: false }),
    job({ job_key: "b", display_name: "Beta", enabled: true }),
    job({ job_key: "c", display_name: "Alpha", enabled: false }),
    job({ job_key: "d", display_name: "Off team", on_team: false }),
    job({ job_key: "e", display_name: "Planned", state: "planned" }),
    job({ job_key: "f", display_name: "Unknown", employee_key: "nobody" }),
  ]);
  assert.deepEqual(rows.map((r) => r.job.job_key), ["b", "c", "a"]);
  assert.equal(rows[0].enabled, true);
  assert.equal(rows[0].agent, "arion");
});

test("scheduled rows: mode words, and no next run while off", () => {
  const [auto] = scheduledRows([job({ enabled: true, mode: "automatic" })]);
  assert.equal(auto.modeWords, "Does it on its own");
  assert.equal(auto.schedule, "Every Monday at 6:30 AM");
  assert.ok(auto.next && /Dec 14/.test(auto.next));
  const [off] = scheduledRows([job({ enabled: false })]);
  assert.equal(off.modeWords, "Asks you first");
  assert.equal(off.next, null);
});
