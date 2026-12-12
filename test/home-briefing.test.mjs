// Home > Overview's briefing words (lib/homeBriefing.ts, HOME_TEAM). Rewritten by Claude 12 Dec 2026.
// Run: node --import ./scripts/test-ts-loader.mjs --test test/home-briefing.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";

const { localYmd, todayEvents, clockOf, managerLines, standingWork } = await import("../src/lib/homeBriefing.ts");

/** A team role as GET /me/team/jobs gives it, with only what the briefing reads. */
const role = (over = {}) => ({
  job_key: "role", employee_key: "arion", display_name: "A role", enabled: false, state: "live", on_team: true,
  trigger_words: "When needed.", vars: {}, schedule: null, problem: null, ...over,
});

test("today is the owner's local day", () => {
  assert.equal(localYmd(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
  assert.equal(localYmd(new Date(2026, 11, 12, 0, 0)), "2026-12-12");
});

test("Today: only today's events, earliest first, the first few and a count of the rest", () => {
  const now = new Date(2026, 11, 12, 12);
  const at = (d, h) => new Date(2026, 11, d, h).toISOString();
  const { shown, more } = todayEvents([
    { id: "3pm", start: at(12, 15) }, { id: "yesterday", start: at(11, 23) }, { id: "9am", start: at(12, 9) },
    { id: "tomorrow", start: at(13, 1) }, { id: "11am", start: at(12, 11) }, { id: "unreadable", start: "not a date" },
  ], now, 2);
  assert.deepEqual(shown.map((e) => e.id), ["9am", "11am"]);
  assert.equal(more, 1);
  assert.deepEqual(todayEvents([], now, 4), { shown: [], more: 0 });
});

test("a clock time in words, and nothing for a time that cannot be read", () => {
  assert.match(clockOf("2026-12-12T09:00:00"), /^9:00\s?(AM|PM)$/);
  assert.equal(clockOf("never"), "");
});

test("Team briefing: one row per manager in the managers' order, Working / Check / Off", () => {
  const rows = managerLines([
    role({ job_key: "argus.a", employee_key: "argus", enabled: true, next_run_at: "2026-12-13T09:00:00Z" }),
    role({ job_key: "oliver.a", employee_key: "oliver", enabled: true, problem: "Needs a setting." }),
    role({ job_key: "spark.a", employee_key: "spark" }),
    role({ job_key: "arion.a", employee_key: "arion", enabled: true }),
    role({ job_key: "arion.b", employee_key: "arion" }),
    role({ job_key: "x.a", employee_key: "nobody", enabled: true }),
    role({ job_key: "stella.a", employee_key: "stella", enabled: true, on_team: false }),
  ]);
  assert.deepEqual(rows.map((r) => [r.agent, r.status]), [["arion", "Working"], ["spark", "Off"], ["oliver", "Check"], ["argus", "Working"]]);
  assert.equal(rows[0].line, "1 of 2 roles switched on");
  assert.equal(rows[1].line, "0 of 1 role switched on");
  assert.equal(rows[2].line, "Needs a setting.");
  assert.match(rows[3].line, /^1 of 1 role switched on · Next run /);
});

test("IDA is doing for you: switched-on built roles, soonest run first, then by name", () => {
  const rows = standingWork([
    role({ job_key: "later", display_name: "Later", enabled: true, schedule: { next_run_at: "2026-12-20T09:00:00Z" } }),
    role({ job_key: "off", display_name: "Off" }),
    role({ job_key: "planned", display_name: "Planned", enabled: true, state: "planned" }),
    role({ job_key: "soon", display_name: "Soon", enabled: true, schedule: { next_run_at: "2026-12-13T09:00:00Z" } }),
    role({ job_key: "b", display_name: "Beta", enabled: true }),
    role({ job_key: "a", display_name: "Alpha", enabled: true }),
    role({ job_key: "ghost", display_name: "Ghost", enabled: true, employee_key: "nobody" }),
  ]);
  assert.deepEqual(rows.map((r) => r.job.display_name), ["Soon", "Later", "Alpha", "Beta"]);
  assert.ok(rows.every((r) => typeof r.schedule === "string" && !("at" in r)));
});
