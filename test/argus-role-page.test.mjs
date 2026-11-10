// test/argus-role-page.test.mjs — a role's page: its banner card and its
// Schedule (SCOPE_ARGUS_NAVIGATION_2026-10-31 v2, approved 31 Oct 2026: "yes,
// build it"). Brandon: "I'd suggest we also bring in the settings and allow
// them to add the process document, or answer a few questions, as well as
// turning on the ask me or automatic or off ... just like a top banner card.
// Then the plan next month, that can be like the schedule, similar to what we
// did for the newsletter studio scheduler ... Like create weekly on Monday's or
// monthly the last x day of the month."
//
//   1. How it works: Off | Ask me first | Automatic is the role's existing
//      switch and mode, one write (PUT /me/team/jobs/:role), with today's rules
//      (Automatic needs the plan, a role that always asks never shows it, no
//      switch-on the plan refuses)
//   2. the Schedule: each choice saves the role's own settings; a role's
//      existing run_day / run_time opens as weekly on that day and time,
//      unchanged; Only when I ask clears the parts it does not use
//   3. When it writes: the schedule, the next run and what it writes; a role on
//      an event says what starts it
//   4. the page: the banner above six tabs, each part of the old page in its tab
//
// MUTATIONS RUN (edit -> this file -> restore):
//   M1 roleBanner howPatch: Ask me first from Off sends no enabled   -> 1 "Off -> Ask me first switches it on" RED
//   M2 roleSchedule formFromJob: ignore run_day                      -> 2 "an existing run_day / run_time opens unchanged" RED
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { howItWorks, howPatch, setupLine, BANNER_WORDS } from "../src/lib/roleBanner.ts";
import {
  formFromJob, scheduleVars, changedVars, formWords, whenItWrites, writesWords, nextRunWords, SCHEDULE_WORDS, SCHEDULED_ROLES, SCHEDULE_VAR_KEYS,
} from "../src/lib/roleSchedule.ts";
import { TEAM_PATHS } from "../src/lib/team.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const page = read("src/pages/argus/ArgusAgentPage.tsx");
const banner = read("src/components/argus/team/RoleBanner.tsx");
const windowSrc = read("src/components/argus/team/RoleSchedule.tsx");
const useTeam = read("src/hooks/useTeam.ts");

/** A live team-home role, as platform-api's JobView carries it. */
const job = (over = {}) => ({
  job_key: "arion.blog", employee_key: "arion", display_name: "Blog Posts", description_plain: "", state: "live", runner_kind: "agent",
  setting_home: "team", trigger_words: "Every Monday at 6:00 AM", mode_rule: "either", lock_words: null, hire_required: false, sends_to_customer: true,
  enabled: true, mode: "review", mode_set_by: null, mode_set_at: null, vars: { run_day: "mon", run_time: "06:00", posts_per_week: 1 }, var_defs: {},
  available: { ok: true, decided: true }, automatic: { ok: true, decided: true }, on_team: true, door: null, playbook: null, waiting_for_brief: [],
  ...over,
});

describe("1. How it works: Off | Ask me first | Automatic", () => {
  test("the three choices, the current one from the role's switch and mode", () => {
    assert.deepEqual(howItWorks(job()).choices.map((c) => c.label), ["Off", "Ask me first", "Automatic"]);
    assert.equal(howItWorks(job()).current, "ask");
    assert.equal(howItWorks(job({ mode: "automatic" })).current, "automatic");
    assert.equal(howItWorks(job({ enabled: false, mode: "automatic" })).current, "off");
  });

  test("MUTATION guard (M1): each choice is one write of the role's own switch and mode", () => {
    assert.deepEqual(howPatch(job(), "off"), { enabled: false }, "Off leaves the mode as it is");
    assert.deepEqual(howPatch(job({ enabled: false }), "ask"), { enabled: true }, "Off -> Ask me first switches it on");
    assert.deepEqual(howPatch(job({ enabled: false, mode: "automatic" }), "ask"), { enabled: true, mode: "review" });
    assert.deepEqual(howPatch(job({ enabled: false }), "automatic"), { enabled: true, mode: "automatic" }, "in one save");
    assert.deepEqual(howPatch(job(), "automatic"), { mode: "automatic" });
    assert.equal(howPatch(job(), "ask"), null, "already that way: nothing is sent");
    assert.equal(howPatch(job({ enabled: false }), "off"), null);
  });

  test("the banner sends it through the existing writer, PUT /me/team/jobs/:role, and shows what the server answered", () => {
    assert.match(banner, /const patch = howPatch\(job, choice\);\s*if \(!patch\) return;/);
    assert.match(banner, /const out = await writer\.write\(job, patch\);\s*if \(out\.ok\) \{ p\.onChanged\(out\.job\); p\.onNotice\(out\.words\); \}\s*else setRefusal\(out\.words\);/);
    assert.match(banner, /const writer = useJobWriter\(\);/);
    assert.match(useTeam, /const next = await team\.putJob\(job\.job_key, patch\);/);
    assert.equal(TEAM_PATHS.job("arion.blog"), "/me/team/jobs/arion.blog");
  });

  test("Automatic needs the plan; a role that always asks never shows it; a switch-on the plan refuses is not offered", () => {
    const needsBusiness = howItWorks(job(), false).choices.find((c) => c.value === "automatic");
    assert.equal(needsBusiness.disabled, true);
    assert.equal(needsBusiness.why, "Needs the Business plan");
    assert.equal(howItWorks(job({ mode_rule: "always_asks" })).choices.some((c) => c.value === "automatic"), false, "M19");
    const refused = howItWorks(job({ enabled: false, available: { ok: false, decided: true, words: "Blog Posts works on ARION. Add ARION to your plan to switch it on." } }));
    assert.equal(refused.choices.find((c) => c.value === "ask").disabled, true);
    assert.match(refused.gateLine.words, /Add ARION to your plan/);
    assert.equal(howItWorks(job({ setting_home: "door" })).control, "door", "a role switched where it lives keeps its own switch");
    assert.equal(howItWorks(job({ state: "planned" })).lockLine, "Not built yet");
  });

  test("How it learns: the two ways in, and where the Playbook came from", () => {
    assert.equal(BANNER_WORDS.addDocument, "Add your process document");
    assert.equal(BANNER_WORDS.answerQuestions, "Answer a few questions");
    assert.match(banner, /onClick=\{\(\) => p\.onSetup!\("document"\)\}[\s\S]*onClick=\{\(\) => p\.onSetup!\("interview"\)\}/);
    assert.equal(setupLine({ version: 4, source: "document", created_at: "2026-10-28T15:00:00Z" }), "Playbook version 4, from your document, Oct 28, 2026");
    assert.equal(setupLine(null), null);
  });
});

describe("2. the Schedule", () => {
  test("MUTATION guard (M2): an existing run_day / run_time opens unchanged, as weekly on that day and time", () => {
    const f = formFromJob(job({ job_key: "arion.social", vars: { run_day: "sun", run_time: "19:00" } }));
    assert.deepEqual({ repeat: f.repeat, day: f.day, time: f.time }, { repeat: "weekly", day: "sun", time: "19:00" });
    assert.equal(formWords(f), "Every Sunday at 7:00 PM");
    // Saving it as it opened changes nothing (the one writer would refuse "already set").
    const v = scheduleVars(f);
    assert.ok(v.ok);
    assert.deepEqual(changedVars(v.vars, { run_day: "sun", run_time: "19:00" }), { schedule_repeat: "weekly" });
    // A role with nothing saved opens on its own defaults (platform-api ROLE_FLOWS).
    assert.deepEqual((({ repeat, day, time }) => ({ repeat, day, time }))(formFromJob(job({ job_key: "spark.bulk", vars: {} }))), { repeat: "weekly", day: "mon", time: "07:40" });
    assert.equal(formFromJob(job({ job_key: "arion.reviews" })), null, "a role on an event has no Schedule");
  });

  test("each choice saves the role's own settings, and clears the parts it does not use", () => {
    const base = { monthlyKind: "nth_weekday", day: "fri", nth: "last", monthDay: 15, time: "09:30" };
    assert.deepEqual(scheduleVars({ ...base, repeat: "ask" }).vars, { schedule_repeat: "ask", schedule_nth: null, schedule_month_day: null });
    assert.deepEqual(scheduleVars({ ...base, repeat: "weekly" }).vars, { schedule_repeat: "weekly", run_day: "fri", run_time: "09:30", schedule_nth: null, schedule_month_day: null });
    assert.deepEqual(scheduleVars({ ...base, repeat: "biweekly" }).vars, { schedule_repeat: "biweekly", run_day: "fri", run_time: "09:30", schedule_nth: null, schedule_month_day: null });
    assert.deepEqual(scheduleVars({ ...base, repeat: "monthly" }).vars, { schedule_repeat: "monthly_weekday", schedule_nth: "last", run_day: "fri", run_time: "09:30", schedule_month_day: null });
    assert.deepEqual(scheduleVars({ ...base, repeat: "monthly", monthlyKind: "day" }).vars, { schedule_repeat: "monthly_day", schedule_month_day: 15, run_time: "09:30", schedule_nth: null });
    assert.equal(scheduleVars({ ...base, repeat: "monthly", monthlyKind: "day", monthDay: 31 }).ok, false, "day 31 is not every month's");
    assert.equal(scheduleVars({ ...base, repeat: "monthly", monthlyKind: "day", monthDay: 31 }).words, "Pick a day of the month from 1 to 28.");
    assert.equal(scheduleVars({ ...base, repeat: "weekly", time: "" }).ok, false);
  });

  test("a saved monthly schedule opens as it was saved", () => {
    const f = formFromJob(job({ vars: { run_day: "fri", run_time: "09:30", schedule_repeat: "monthly_weekday", schedule_nth: "last" } }));
    assert.equal(formWords(f), "The last Friday of each month at 9:30 AM");
    const d = formFromJob(job({ vars: { run_time: "07:00", schedule_repeat: "monthly_day", schedule_month_day: 1 } }));
    assert.equal(formWords(d), "On the 1st of each month at 7:00 AM");
    assert.equal(formWords(formFromJob(job({ vars: { schedule_repeat: "ask" } }))), "Only when you ask");
  });

  test("the window is the mockup's: Only when I ask, Weekly, Every other week, Monthly, At <time> your time, the note, Cancel / Save schedule", () => {
    assert.equal(SCHEDULE_WORDS.ask, "Only when I ask");
    assert.equal(SCHEDULE_WORDS.askHint, "In AI Projects and Chat, or with Write now.");
    assert.equal(SCHEDULE_WORDS.note, "What it writes lands in Needs you. Each post goes out at its own time from the Playbook.");
    assert.equal(SCHEDULE_WORDS.save, "Save schedule");
    for (const r of ["ask", "weekly", "biweekly", "monthly"]) assert.match(windowSrc, new RegExp(`radio\\("${r}"`), r);
    assert.match(windowSrc, /data-schedule-monthly="nth_weekday"[\s\S]*data-schedule-monthly="day"/);
    assert.match(windowSrc, /your time\{zone \?/);
    // Save is one write of the role's settings, only what changed.
    assert.match(windowSrc, /const vars = changedVars\(checked\.vars, job\.vars as Record<string, unknown>\);/);
    assert.match(windowSrc, /const out = await writer\.write\(job, \{ vars \}\);/);
    assert.equal(writesWords("arion.blog", "weekly"), "the next week's blog posts");
    assert.equal(writesWords("arion.blog", "monthly"), "next month's blog posts");
  });

  test("the Schedule is offered on a scheduled role switched by the platform; the Settings tab leaves its parts to it", () => {
    assert.deepEqual([...SCHEDULED_ROLES].sort(), ["arion.blog", "arion.seo", "arion.social", "spark.bulk"]);
    assert.match(page, /const canSchedule = !!job && SCHEDULED_ROLES\.has\(job\.job_key\) && job\.state === "live" && st\?\.control === "switch";/);
    assert.match(page, /onSchedule=\{canSchedule \? \(\) => setScheduleOpen\(true\) : null\}/);
    for (const k of ["run_day", "run_time", "schedule_repeat", "schedule_nth", "schedule_month_day"]) assert.ok(SCHEDULE_VAR_KEYS.has(k), k);
  });
});

describe("3. When it writes", () => {
  test("a scheduled role: the server's words, the next run on the business's clock, what it writes", () => {
    const w = whenItWrites(job({ schedule: { repeat: "weekly", day: "mon", time: "06:00", nth: null, month_day: null, words: "Every Monday at 6:00 AM", writes: "the next week's blog posts", next_run_at: "2026-11-02T12:00:00.000Z", zone: "America/Chicago" } }), "arion.blog");
    assert.deepEqual(w, { scheduled: true, schedule: "Every Monday at 6:00 AM", next: "Mon, Nov 2 at 6:00 AM", writes: "the next week's blog posts" });
    assert.equal(whenItWrites(job({ enabled: false }), "arion.blog").next, null, "off: no next run");
    assert.equal(nextRunWords(null), null);
  });

  test("a role on an event says what starts it", () => {
    assert.equal(whenItWrites(job({ job_key: "arion.reviews", trigger_words: "" }), "arion.reviews").schedule, "When a new Google review comes in, it writes the reply.");
    assert.equal(whenItWrites(job({ job_key: "oliver.outreach", trigger_words: "When a quote or invoice is sent" }), "oliver.outreach").schedule, "When a quote or invoice is sent");
    assert.equal(whenItWrites(null, "argus.research").schedule, "When you ask in AI Projects and Chat.");
    assert.equal(whenItWrites(null, "arion.sem").schedule, "Coming soon.", "a role with no job yet");
    assert.deepEqual(whenItWrites(job({ job_key: "arion.seo", state: "planned" }), "arion.seo"), { scheduled: false, schedule: "Not built yet.", next: null, writes: null }, "never a schedule it does not run on");
  });
});

describe("4. the page", () => {
  test("the banner card sits above six tabs; each part of the old page has its tab", () => {
    assert.ok(page.indexOf("<RoleBanner") < page.indexOf('role="tablist"'));
    assert.match(page, /tab === "plan"[\s\S]*<ContentPlanPanel/);
    assert.match(page, /tab === "playbook"[\s\S]*<RoleSteps job=\{job\} \/>/);
    assert.match(page, /tab === "settings"[\s\S]*<RoleSettingsPanel/);
    assert.match(page, /<RoleScheduleWindow\s+job=\{job\}/);
    assert.match(page, /runLabel=\{WRITES\.has\(roleKey\) \? BANNER_WORDS\.writeNow : BANNER_WORDS\.runNow\}/);
  });

  test("words: no 'tenant', no italic headings, sentence case on the banner", () => {
    const code = [page, banner, windowSrc].join("\n").split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
    assert.equal(/\btenant\b/i.test(code.replace(/tenantId|tenant_id|Tenant[A-Z]\w*/g, "")), false);
    assert.equal(/\bitalic\b/.test(code), false);
    for (const w of [BANNER_WORDS.how, BANNER_WORDS.learns, BANNER_WORDS.when]) assert.match(w, /^[A-Z][a-z ]+$/, w);
  });
});
