// Home build step 3 (HOME_TEAM): Work's chips and Scheduled's rows (lib/homeTabs.ts, lib/homeWork.ts), and Home's own
// address word (?home=, an older ?tab= still read). Mockup approved by Brandon 12 Dec 2026.
import test from "node:test";
import assert from "node:assert/strict";
import { homeTabOf, workChipFrom, WORK_CHIPS } from "../src/lib/homeTabs.ts";
import { scheduledRows, isDoneWork, doneWorkRows, doneWorkMatches, doneWhen, DONE_PATHS } from "../src/lib/homeWork.ts";
import { readFileSync } from "node:fs";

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

// ── Done = the team's work history (UAT job walk 14 Dec 2026, D-HOME-DONE-NOT-WORK-HISTORY) ──────────────────────
const act = (over) => ({
  agent: "campaign_agent", agent_label: "Campaigns & win-backs", product: "spark", kind: "proposal", id: "A8B1", summary: "A campaign",
  detail: { subject: "Thinking ahead to spring cleanup season" }, status: "approved",
  status_label: "Approved — draft campaign created, still yours to send", hold_note: null,
  proposed_at: "2026-12-14T12:00:17Z", decided_at: "2026-12-14T12:03:00Z", cost_units: null, cost_note: "", can_decide: false,
  attribution: "", links: [{ label: "Open the draft campaign", href: "/app/services/spark_campaigns?campaign=2788&open=1" }],
  job_key: "spark.bulk", ...over,
});

test("Done keeps only decided proposals: approved and said no; waiting drafts and notes are not Done", () => {
  assert.equal(isDoneWork(act()), true);
  assert.equal(isDoneWork(act({ status: "declined" })), true);
  assert.equal(isDoneWork(act({ status: "proposed" })), false);
  assert.equal(isDoneWork(act({ kind: "note" })), false);
  assert.equal(isDoneWork(act({ status: "stopped" })), false);
});

test("Done reads every product WITHOUT ?waiting=1 (decided rows included)", () => {
  for (const path of Object.values(DONE_PATHS)) assert.doesNotMatch(path, /waiting=1/);
  assert.equal(DONE_PATHS.spark, "/api/v1/agents/activity?limit=50");
});

test("the campaign approved on the walk shows in Done: SPARK, approved, its subject and Open the draft campaign; newest decision first", () => {
  const { rows, failures } = doneWorkRows([
    { source: "spark", rows: [act({ id: "old", decided_at: "2026-12-01T00:00:00Z" }), act(), act({ id: "w", status: "proposed" })], failed: false },
    { source: "oliver", rows: null, failed: true },
    { source: "arion", rows: [], failed: false },
  ]);
  assert.deepEqual(rows.map((r) => r.key), ["spark:A8B1", "spark:old"]);
  assert.equal(rows[0].agent, "spark");
  assert.equal(rows[0].subject, "Thinking ahead to spring cleanup season");
  assert.equal(rows[0].link.label, "Open the draft campaign");
  assert.deepEqual(failures, ["We couldn't load OLIVER's past work. Try again."]);
});

test("the Responder's approved reply is OLIVER's in Done, as in Needs your OK", () => {
  const { rows } = doneWorkRows([{ source: "spark", rows: [act({ id: "r1", agent: "responder", job_key: "spark.inquiry_reply" })], failed: false }]);
  assert.equal(rows[0].agent, "oliver");
});

test("search past work: every word must match title, subject, status or manager", () => {
  const [row] = doneWorkRows([{ source: "spark", rows: [act()], failed: false }]).rows;
  assert.equal(doneWorkMatches(row, ""), true);
  assert.equal(doneWorkMatches(row, "spring campaign"), true);
  assert.equal(doneWorkMatches(row, "SPARK approved"), true);
  assert.equal(doneWorkMatches(row, "invoice"), false);
  assert.equal(doneWhen(null), null);
  assert.equal(doneWhen("not a date"), null);
});

test("Work > Done shows the team's work above the chat documents, with a search box", () => {
  const src = readFileSync(new URL("../src/components/home/WorkTab.tsx", import.meta.url), "utf8");
  assert.match(src, /<DoneWorkCard \/>\s*<div className="iadm-card md:h-\[70vh\] md:min-h-0" data-home-work-done>/);
  assert.match(src, /data-home-work-done-search/);
  assert.match(src, /useDoneWork\(\)/);
  assert.doesNotMatch(src, /line: "Documents from all your chats\."/);
});
