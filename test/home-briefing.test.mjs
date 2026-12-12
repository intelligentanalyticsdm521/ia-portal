import test from "node:test";
import assert from "node:assert/strict";
import {
  clockOf,
  managerLines,
  standingWork,
  todayEvents,
} from "../src/lib/homeBriefing.ts";

function job(overrides = {}) {
  return {
    job_key: "role",
    employee_key: "arion",
    display_name: "A role",
    enabled: false,
    state: "live",
    on_team: true,
    trigger_words: "When needed.",
    vars: {},
    schedule: null,
    problem: null,
    ...overrides,
  };
}

test("todayEvents filters to local today, sorts by start, and reports the remaining count", () => {
  const now = new Date(2026, 11, 12, 12);
  const result = todayEvents([
    { id: "late", start: new Date(2026, 11, 12, 15).toISOString() },
    { id: "yesterday", start: new Date(2026, 11, 11, 23).toISOString() },
    { id: "early", start: new Date(2026, 11, 12, 9).toISOString() },
    { id: "tomorrow", start: new Date(2026, 11, 13, 1).toISOString() },
    { id: "middle", start: new Date(2026, 11, 12, 11).toISOString() },
  ], now, 2);

  assert.deepEqual(result.shown.map(event => event.id), ["early", "middle"]);
  assert.equal(result.more, 1);
});

test("clockOf formats time with an en-US clock", () => {
  assert.match(clockOf("2026-12-12T09:00:00"), /^9:00 (AM|PM)$/);
});

test("managerLines counts roles, flags problems, reports off status, skips unknown agents, and uses manager order", () => {
  const rows = managerLines([
    job({ job_key: "argus", employee_key: "argus", enabled: true, next_run_at: "2026-12-13T09:00:00Z" }),
    job({ job_key: "oliver", employee_key: "oliver", enabled: true, problem: "Needs a setting." }),
    job({ job_key: "spark", employee_key: "spark", enabled: false }),
    job({ job_key: "arion", employee_key: "arion", enabled: true }),
    job({ job_key: "unknown", employee_key: "unknown", enabled: true }),
    job({ job_key: "off-team", employee_key: "stella", on_team: false, enabled: true }),
  ]);

  assert.deepEqual(rows.map(row => row.agent), ["arion", "spark", "oliver", "argus"]);
  assert.equal(rows[0].total, 1);
  assert.equal(rows[0].enabled, 1);
  assert.equal(rows[0].status, "Working");
  assert.equal(rows[1].status, "Off");
  assert.equal(rows[2].status, "Check");
  assert.equal(rows[2].line, "Needs a setting.");
});

test("standingWork includes only enabled live jobs and sorts by next run then name", () => {
  const rows = standingWork([
    job({ job_key: "later", display_name: "Later", enabled: true, schedule: { next_run_at: "2026-12-20T09:00:00Z" } }),
    job({ job_key: "off", display_name: "Off", enabled: false }),
    job({ job_key: "planned", display_name: "Planned", enabled: true, state: "planned" }),
    job({ job_key: "soon", display_name: "Soon", enabled: true, schedule: { next_run_at: "2026-12-13T09:00:00Z" } }),
    job({ job_key: "no-date-b", display_name: "Beta", enabled: true }),
    job({ job_key: "no-date-a", display_name: "Alpha", enabled: true }),
  ]);

  assert.deepEqual(rows.map(row => row.job.display_name), ["Soon", "Later", "Alpha", "Beta"]);
});
