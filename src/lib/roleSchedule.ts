// roleSchedule — a role's Schedule window and its banner line, the Portal's
// side (SCOPE_ARGUS_NAVIGATION_2026-10-31 v2, approved 31 Oct 2026: "yes,
// build it"; modeled on Newsletter Studio's design/ui/NewsletterSchedule.tsx).
//
// Brandon, 31 Oct 2026: "the plan next month, that can be like the schedule,
// similar to what we did for the newsletter studio scheduler, but for when the
// agent is triggered to do create content or do it's job. Like create weekly
// on Monday's or monthly the last x day of the month."
//
// The schedule is the role's own settings on platform-api (PUT
// /me/team/jobs/:role { vars }), beside its day and time: schedule_repeat
// (ask | weekly | biweekly | monthly_weekday | monthly_day), run_day,
// run_time, schedule_nth, schedule_month_day (platform-api
// lib/team/roleSchedule.js). platform-api writes it onto the role's flow, which
// is the trigger. A role with no schedule saved is weekly on its own day and
// time: what it runs on today. Nothing is set for the owner
// (feedback_never_set_agent_cadence): the window opens on what the role has.
//
// PURE: no React, no MSAL, no import.meta, so test/argus-role-page.test.mjs
// imports it directly.
import type { JobView } from "./team";

export type Repeat = "ask" | "weekly" | "biweekly" | "monthly";
export type MonthlyKind = "nth_weekday" | "day";
export type Nth = "1" | "2" | "3" | "4" | "last";

export interface ScheduleForm {
  repeat: Repeat;
  monthlyKind: MonthlyKind;
  /** sun ... sat */
  day: string;
  nth: Nth;
  monthDay: number;
  /** "HH:MM", the business's clock */
  time: string;
}

export const DAY_KEYS = Object.freeze(["sun", "mon", "tue", "wed", "thu", "fri", "sat"]);
export const DAY_WORDS: Readonly<Record<string, string>> = Object.freeze({
  sun: "Sunday", mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday",
});
export const NTH_CHOICES: ReadonlyArray<{ value: Nth; label: string }> = Object.freeze([
  { value: "1", label: "first" }, { value: "2", label: "second" }, { value: "3", label: "third" },
  { value: "4", label: "fourth" }, { value: "last", label: "last" },
] as Array<{ value: Nth; label: string }>);
/** The engine reads the calendar in the business's zone; day 28 at most, so every month has it. */
export const MONTH_DAY_MAX = 28;

/** The window's words (the v2 mockup's). */
export const SCHEDULE_WORDS = Object.freeze({
  title: "Schedule",
  ask: "Only when I ask",
  askHint: "In AI Projects and Chat, or with Write now.",
  weekly: "Weekly",
  biweekly: "Every other week",
  monthly: "Monthly",
  note: "What it writes lands in Needs you. Each post goes out at its own time from the Playbook.",
  cancel: "Cancel",
  save: "Save schedule",
  saving: "Saving…",
  badDay: `Pick a day of the month from 1 to ${MONTH_DAY_MAX}.`,
  badTime: "Pick a time.",
});

/** The roles whose job is on a clock (platform-api ROLE_FLOWS[].schedule). */
export const SCHEDULED_ROLES: ReadonlySet<string> = new Set(["arion.blog", "arion.social", "arion.seo", "spark.bulk"]);
/** The role's own defaults when nothing is saved (platform-api ROLE_FLOWS[].schedule). */
const DEFAULTS: Readonly<Record<string, { day: string; time: string }>> = Object.freeze({
  "arion.blog": { day: "mon", time: "06:00" },
  "arion.social": { day: "mon", time: "06:30" },
  "arion.seo": { day: "tue", time: "06:00" },
  "spark.bulk": { day: "mon", time: "07:40" },
});

/** What a run writes, by role and schedule ("the next week's blog posts"). */
export function writesWords(roleKey: string, repeat: Repeat): string | null {
  if (repeat === "ask") return null;
  const monthly = repeat === "monthly";
  switch (roleKey) {
    case "arion.blog": return monthly ? "next month's blog posts" : "the next week's blog posts";
    case "arion.social": return monthly ? "next month's social posts" : "the next week's social posts";
    case "arion.seo": return "a look at your search reports, with suggested changes";
    case "spark.bulk": return "a win-back email for customers who have gone quiet";
    default: return null;
  }
}

const isTime = (v: unknown): v is string => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

/** The schedule a role runs on, from its view (the server's schedule, else its settings, else its defaults). */
export function formFromJob(job: Pick<JobView, "job_key" | "vars"> & { schedule?: ServerSchedule | null }): ScheduleForm | null {
  const role = job.job_key;
  if (!SCHEDULED_ROLES.has(role)) return null;
  const v = (job.vars || {}) as Record<string, unknown>;
  const s = job.schedule || null;
  const raw = String(s?.repeat ?? v.schedule_repeat ?? "weekly");
  const repeat: Repeat = raw === "ask" ? "ask" : raw === "biweekly" ? "biweekly" : raw.startsWith("monthly") ? "monthly" : "weekly";
  const day = String(s?.day ?? v.run_day ?? DEFAULTS[role]?.day ?? "mon").slice(0, 3).toLowerCase();
  const time = String(s?.time ?? v.run_time ?? DEFAULTS[role]?.time ?? "06:00");
  const nth = String(s?.nth ?? v.schedule_nth ?? "1");
  const md = Number(s?.month_day ?? v.schedule_month_day ?? 1);
  return {
    repeat,
    monthlyKind: raw === "monthly_day" ? "day" : "nth_weekday",
    day: DAY_KEYS.includes(day) ? day : "mon",
    nth: (NTH_CHOICES.some((c) => c.value === nth) ? nth : "1") as Nth,
    monthDay: Number.isInteger(md) && md >= 1 && md <= MONTH_DAY_MAX ? md : 1,
    time: isTime(time) ? time : "06:00",
  };
}

/**
 * The settings the Save sends (PUT /me/team/jobs/:role { vars }), or the
 * sentence that says what to fix. Settings a choice does not use are cleared
 * (null), so a monthly role set back to weekly carries no stale week of the month.
 */
export function scheduleVars(form: ScheduleForm): { ok: true; vars: Record<string, unknown> } | { ok: false; words: string } {
  if (form.repeat === "ask") return { ok: true, vars: { schedule_repeat: "ask", schedule_nth: null, schedule_month_day: null } };
  if (!isTime(form.time)) return { ok: false, words: SCHEDULE_WORDS.badTime };
  if (form.repeat === "weekly" || form.repeat === "biweekly") {
    return { ok: true, vars: { schedule_repeat: form.repeat, run_day: form.day, run_time: form.time, schedule_nth: null, schedule_month_day: null } };
  }
  if (form.monthlyKind === "day") {
    if (!(Number.isInteger(form.monthDay) && form.monthDay >= 1 && form.monthDay <= MONTH_DAY_MAX)) return { ok: false, words: SCHEDULE_WORDS.badDay };
    return { ok: true, vars: { schedule_repeat: "monthly_day", schedule_month_day: form.monthDay, run_time: form.time, schedule_nth: null } };
  }
  return { ok: true, vars: { schedule_repeat: "monthly_weekday", schedule_nth: form.nth, run_day: form.day, run_time: form.time, schedule_month_day: null } };
}

/** Only what changed is sent (the one writer refuses a save that changes nothing). */
export function changedVars(next: Record<string, unknown>, current: Record<string, unknown> | null | undefined): Record<string, unknown> {
  const cur = current || {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(next)) {
    const was = cur[k] ?? null;
    if (JSON.stringify(was) !== JSON.stringify(v ?? null)) out[k] = v;
  }
  return out;
}

/** "6:30 AM". */
export function clockWords(time: string): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time || "");
  if (!m) return time || "";
  const h = Number(m[1]);
  return `${((h + 11) % 12) + 1}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}

function ordinal(n: number): string {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  return `${n}${({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] || "th"}`;
}

/** The schedule in words, as the server says it (platform-api roleSchedule.scheduleWords). */
export function formWords(form: ScheduleForm): string {
  const day = DAY_WORDS[form.day] || "Monday";
  const at = clockWords(form.time);
  if (form.repeat === "ask") return "Only when you ask";
  if (form.repeat === "biweekly") return `Every other ${day} at ${at}`;
  if (form.repeat === "monthly") {
    if (form.monthlyKind === "day") return `On the ${ordinal(form.monthDay)} of each month at ${at}`;
    return `The ${NTH_CHOICES.find((c) => c.value === form.nth)?.label || "first"} ${day} of each month at ${at}`;
  }
  return `Every ${day} at ${at}`;
}

/** The server's schedule part of the JobView (platform-api lib/team/view.js). */
export interface ServerSchedule {
  repeat: string;
  day: string;
  time: string;
  nth: string | null;
  month_day: number | null;
  words?: string;
  writes?: string | null;
  next_run_at?: string | null;
  zone?: string | null;
}

/** "Mon, Nov 2 at 6:00 AM" in the business's zone. */
export function nextRunWords(iso: string | null | undefined, zone?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone: zone || undefined, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
      .format(d).replace(/, (\d{1,2}:\d{2})/, " at $1");
  } catch {
    return d.toLocaleString("en-US");
  }
}

/**
 * The banner's When it writes, in words: the schedule, the next run and what
 * it writes; for a role on an event, what starts it (the server's trigger
 * words, else the role's own).
 */
export interface WhenItWrites {
  scheduled: boolean;
  schedule: string;
  next: string | null;
  writes: string | null;
}

/** What starts a role that is not on a clock, when the server sends no words (platform-api ROLE_FLOWS starts). */
export const TRIGGER_WORDS: Readonly<Record<string, string>> = Object.freeze({
  "arion.reviews": "When a new Google review comes in, it writes the reply.",
  "oliver.outreach": "When a quote or invoice is sent, it writes the follow-up; after a job, the review ask.",
  "oliver.assistant": "When a new inquiry comes in, it writes the reply.",
  "oliver.scheduling": "When a job is made, it suggests who on your crew takes it.",
  "argus.research": "When you ask in AI Projects and Chat.",
});

export function whenItWrites(job: (Pick<JobView, "job_key" | "vars" | "trigger_words" | "enabled" | "state"> & { schedule?: ServerSchedule | null }) | null, roleKey: string): WhenItWrites {
  // A role with no job yet, or one not built yet, is said as such, never given a schedule it does not run on.
  if (!job) return { scheduled: false, schedule: TRIGGER_WORDS[roleKey] || "Coming soon.", next: null, writes: null };
  if (job.state !== "live") return { scheduled: false, schedule: "Not built yet.", next: null, writes: null };
  const form = formFromJob(job);
  if (!form) {
    const said = (job.trigger_words || "").trim();
    return { scheduled: false, schedule: said || TRIGGER_WORDS[roleKey] || "Not on a schedule.", next: null, writes: null };
  }
  const s = job.schedule || null;
  const on = job.enabled === true;
  return {
    scheduled: true,
    schedule: s?.words || formWords(form),
    next: on ? nextRunWords(s?.next_run_at, s?.zone) : null,
    writes: s?.writes ?? writesWords(roleKey, form.repeat),
  };
}

/** The role's settings the Settings tab leaves to the Schedule window. */
export const SCHEDULE_VAR_KEYS: ReadonlySet<string> = new Set(["run_day", "run_time", "schedule_repeat", "schedule_nth", "schedule_month_day"]);
