// RoleScheduleWindow — a role's Schedule (SCOPE_ARGUS_NAVIGATION_2026-10-31 v2,
// approved 31 Oct 2026: "yes, build it"), modeled on Newsletter Studio's
// design/ui/NewsletterSchedule.tsx.
//
//   Only when I ask    (AI Projects and Chat, or Write now)
//   Weekly             every <day>: writes the next week's posts
//   Every other week   <day>
//   Monthly            the <first..last> <weekday>, or day N of the month:
//                      writes next month's posts
//   At <time>          your time
//   "What it writes lands in Needs you. Each post goes out at its own time from the Playbook."
//   Cancel / Save schedule
//
// Save writes the role's own settings (PUT /me/team/jobs/:role { vars }, the
// one writer; lib/roleSchedule.ts scheduleVars), and platform-api puts the
// schedule on the role's flow: the saved schedule is what starts it. It opens
// on the schedule the role has (nothing is chosen for the owner).
import { useState } from "react";
import { IadmModal, IadmButton } from "../../IadmModal";
import { useJobWriter } from "../../../hooks/useTeam";
import {
  DAY_KEYS, DAY_WORDS, MONTH_DAY_MAX, NTH_CHOICES, SCHEDULE_WORDS, changedVars, formFromJob, scheduleVars, writesWords,
  type MonthlyKind, type Nth, type Repeat, type ScheduleForm,
} from "../../../lib/roleSchedule";
import type { JobView } from "../../../lib/team";

export function RoleScheduleWindow({ job, roleName, zone, onSaved, onClose }: {
  job: JobView;
  roleName: string;
  /** The business's time zone, when the server said it. */
  zone?: string | null;
  onSaved: (job: JobView, words: string) => void;
  onClose: () => void;
}) {
  const writer = useJobWriter();
  const start = formFromJob(job);
  const [form, setForm] = useState<ScheduleForm>(start || { repeat: "weekly", monthlyKind: "nth_weekday", day: "mon", nth: "1", monthDay: 1, time: "06:00" });
  const [monthDayText, setMonthDayText] = useState(String(form.monthDay));
  const [error, setError] = useState<string | null>(null);
  const busy = writer.busy === job.job_key;
  const set = (patch: Partial<ScheduleForm>) => setForm((f) => ({ ...f, ...patch }));

  const save = async () => {
    const checked = scheduleVars({ ...form, monthDay: Number(monthDayText) });
    if (!checked.ok) { setError(checked.words); return; }
    const vars = changedVars(checked.vars, job.vars as Record<string, unknown>);
    if (!Object.keys(vars).length) { onClose(); return; }
    setError(null);
    const out = await writer.write(job, { vars });
    if (out.ok) onSaved(out.job, out.words);
    else setError(out.words);
  };

  const daySelect = (
    <select className="rounded border border-slate-300 px-2 py-1 text-sm" value={form.day} onChange={(e) => set({ day: e.target.value })} aria-label="Day of the week" data-schedule-day>
      {DAY_KEYS.map((d) => <option key={d} value={d}>{DAY_WORDS[d]}</option>)}
    </select>
  );
  const radio = (r: Repeat, label: string) => (
    <label className="flex items-center gap-2 text-sm font-semibold text-slate-800">
      <input type="radio" name="role-schedule" checked={form.repeat === r} onChange={() => set({ repeat: r })} data-schedule-repeat={r} /> {label}
    </label>
  );
  const writes = (r: Repeat) => writesWords(job.job_key, r);

  return (
    <IadmModal open onClose={onClose} product="argus" eyebrow={`ARGUS · Agents · ${roleName}`} title={SCHEDULE_WORDS.title} size="md" z={60}
      footer={<>
        <IadmButton variant="ghost" onClick={onClose}>{SCHEDULE_WORDS.cancel}</IadmButton>
        <IadmButton variant="accent" product="argus" onClick={() => { void save(); }} disabled={busy}>{busy ? SCHEDULE_WORDS.saving : SCHEDULE_WORDS.save}</IadmButton>
      </>}>
      <div className="space-y-3 p-5 text-sm" data-role-schedule={job.job_key}>
        {radio("ask", SCHEDULE_WORDS.ask)}
        {form.repeat === "ask" && <p className="ml-6 text-xs text-slate-600">{SCHEDULE_WORDS.askHint}</p>}

        {radio("weekly", SCHEDULE_WORDS.weekly)}
        {form.repeat === "weekly" && (
          <div className="ml-6 flex flex-wrap items-center gap-2 text-xs text-slate-700">
            Every {daySelect}{writes("weekly") ? <span>writes {writes("weekly")}</span> : null}
          </div>
        )}

        {radio("biweekly", SCHEDULE_WORDS.biweekly)}
        {form.repeat === "biweekly" && (
          <div className="ml-6 flex flex-wrap items-center gap-2 text-xs text-slate-700">
            Every other {daySelect}{writes("biweekly") ? <span>writes {writes("biweekly")}</span> : null}
          </div>
        )}

        {radio("monthly", SCHEDULE_WORDS.monthly)}
        {form.repeat === "monthly" && (
          <div className="ml-6 space-y-1.5 text-xs text-slate-700">
            <label className="flex flex-wrap items-center gap-2">
              <input type="radio" name="role-schedule-monthly" checked={form.monthlyKind === "nth_weekday"} onChange={() => set({ monthlyKind: "nth_weekday" as MonthlyKind })} data-schedule-monthly="nth_weekday" /> The
              <select className="rounded border border-slate-300 px-2 py-1 text-sm" value={form.nth} onChange={(e) => set({ nth: e.target.value as Nth })} aria-label="Which week" data-schedule-nth>
                {NTH_CHOICES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
              {daySelect}
            </label>
            <label className="flex flex-wrap items-center gap-2">
              <input type="radio" name="role-schedule-monthly" checked={form.monthlyKind === "day"} onChange={() => set({ monthlyKind: "day" as MonthlyKind })} data-schedule-monthly="day" /> On day
              <input type="number" min={1} max={MONTH_DAY_MAX} className="w-16 rounded border border-slate-300 px-2 py-1 text-sm" value={monthDayText} onChange={(e) => setMonthDayText(e.target.value)} aria-label="Day of the month" data-schedule-month-day /> of the month
            </label>
            {writes("monthly") && <p>Writes {writes("monthly")}.</p>}
          </div>
        )}

        {form.repeat !== "ask" && (
          <div className="space-y-2 border-t border-slate-100 pt-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">At
              <input type="time" className="rounded border border-slate-300 px-2 py-1 text-sm" value={form.time} onChange={(e) => set({ time: e.target.value })} data-schedule-time />
              <span className="font-normal text-slate-500">your time{zone ? ` (${zone.replace(/_/g, " ")})` : ""}</span>
            </label>
          </div>
        )}

        <p className="text-xs text-slate-500">{SCHEDULE_WORDS.note}</p>
        {error && <div role="alert" className="rounded border border-red-200 bg-red-50 p-2 text-xs text-red-800">{error}</div>}
      </div>
    </IadmModal>
  );
}

export default RoleScheduleWindow;
