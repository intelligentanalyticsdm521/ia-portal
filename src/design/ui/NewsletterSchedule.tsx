/**
 * design/ui/NewsletterSchedule.tsx — Newsletter Studio's two header windows,
 * as Brandon approved them on 28 Oct 2026 (knowledge-base
 * scopes-and-research/SCOPE_NEWSLETTER_SCHEDULER_2026-10-28.md):
 *
 *   NewsletterSettingsWindow  Where it goes (Email only | Website only | Both),
 *                             the Email list (default the list named
 *                             "Newsletter"), On your website: Category and Tag
 *                             (default "Newsletter"), and the Reminders when
 *                             nothing is published (default 48 hours before).
 *   NewsletterScheduleWindow  None (send manually) | Weekly | Every other week
 *                             | Monthly | Custom, and the Website post / Email
 *                             times in the business's own clock. Which time
 *                             shows follows Where it goes.
 *
 * LUMEN checks and keeps both (PUT /newsletter-settings, PUT /newsletter-schedule).
 */
import { useState } from "react";
import { IadmModal, IadmButton } from "../../components/IadmModal";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import {
  DAY_NAMES, DELIVERY_WORDS, MODE_WORDS, MONTH_WEEKS, isNewsletterList, postsWeb, sendsEmail,
  type Delivery, type MonthWeek, type MonthlyKind, type NewsletterSettings, type ScheduleMode,
} from "../../lib/newsletterSchedule";

const field = "mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm";
const label = "block text-xs font-semibold text-slate-600";

interface ListRow { id: number; name: string }

export interface SettingsBody {
  delivery: Delivery; recipient_list_id: number | null; web_category: string; web_tag: string; reminder_hours: number[];
}

export function NewsletterSettingsWindow({ settings, lists, onSave, onClose }: {
  settings: NewsletterSettings;
  lists: ListRow[];
  onSave: (body: SettingsBody) => Promise<void>;
  onClose: () => void;
}) {
  const [delivery, setDelivery] = useState<Delivery>(settings.delivery);
  const [listId, setListId] = useState<string>(String(settings.recipient_list_id ?? lists.find(isNewsletterList)?.id ?? ""));
  const [category, setCategory] = useState(settings.web_category || "Newsletter");
  const [tag, setTag] = useState(settings.web_tag || "Newsletter");
  const [reminders, setReminders] = useState<string[]>(settings.reminder_hours.map(String));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    const hours = reminders.map((h) => Number(h));
    if (hours.some((h) => !Number.isInteger(h) || h < 1 || h > 720)) { setError("A reminder is a whole number of hours before the email, from 1 to 720."); return; }
    setBusy(true); setError(null);
    try {
      await onSave({ delivery, recipient_list_id: listId ? Number(listId) : null, web_category: category.trim() || "Newsletter", web_tag: tag.trim() || "Newsletter", reminder_hours: hours });
    } catch (e) { setError(apiErrorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <IadmModal open onClose={onClose} product="spark" eyebrow="SPARK · Newsletter Studio" title="Newsletter settings" size="md" z={60}
      footer={<>
        <IadmButton variant="ghost" onClick={onClose}>Cancel</IadmButton>
        <IadmButton variant="accent" product="spark" onClick={() => { void save(); }} disabled={busy}>{busy ? "Saving…" : "Save"}</IadmButton>
      </>}>
      <div className="space-y-4 p-5 text-sm" data-testid="newsletter-settings" data-tour="newsletter-settings-window">
        <div>
          <div className={label}>Where it goes</div>
          <div role="radiogroup" aria-label="Where it goes" className="mt-1 inline-flex overflow-hidden rounded border border-slate-300">
            {(["email", "website", "both"] as Delivery[]).map((d) => (
              <button key={d} type="button" role="radio" aria-checked={delivery === d} onClick={() => setDelivery(d)} data-testid={`newsletter-delivery-${d}`}
                className={`px-3 py-1.5 text-xs font-semibold ${delivery === d ? "bg-slate-900 text-white" : "bg-white text-slate-700 hover:bg-slate-50"}`}>
                {DELIVERY_WORDS[d]}
              </button>
            ))}
          </div>
        </div>
        <label className={label}>Email list
          <select className={field} value={listId} onChange={(e) => setListId(e.target.value)} data-testid="newsletter-settings-list">
            {!lists.length && <option value="">No lists yet</option>}
            {lists.length > 0 && !lists.some(isNewsletterList) && !listId && <option value="">Pick a list</option>}
            {lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>
        <fieldset>
          <legend className={label}>On your website</legend>
          <div className="mt-1 grid grid-cols-2 gap-2">
            <label className={label}>Category
              <input className={field} value={category} onChange={(e) => setCategory(e.target.value)} data-testid="newsletter-settings-category" />
            </label>
            <label className={label}>Tag
              <input className={field} value={tag} onChange={(e) => setTag(e.target.value)} data-testid="newsletter-settings-tag" />
            </label>
          </div>
          <p className="mt-1 text-xs text-slate-500">These go on every newsletter post.</p>
        </fieldset>
        <fieldset>
          <legend className={label}>Reminders when nothing is published before a scheduled send</legend>
          <ul className="mt-1 space-y-1.5">
            {reminders.map((h, i) => (
              <li key={i} className="flex items-center gap-2">
                <input type="number" min={1} max={720} step={1} className="w-20 rounded border border-slate-300 px-2 py-1 text-sm" value={h}
                  onChange={(e) => setReminders((cur) => cur.map((x, j) => (j === i ? e.target.value : x)))} aria-label="Hours before" data-testid="newsletter-reminder-hours" />
                <span className="text-xs text-slate-600">hours before</span>
                <button type="button" className="spark-btn spark-btn-sm spark-btn-ghost" onClick={() => setReminders((cur) => cur.filter((_, j) => j !== i))}>Remove</button>
              </li>
            ))}
          </ul>
          <button type="button" className="mt-1.5 spark-btn spark-btn-sm spark-btn-secondary" onClick={() => setReminders((cur) => [...cur, "48"])} data-testid="newsletter-reminder-add">+ Add a reminder</button>
        </fieldset>
        {error && <div role="alert" className="rounded border border-red-200 bg-red-50 p-2 text-xs text-red-800">{error}</div>}
      </div>
    </IadmModal>
  );
}

export interface ScheduleBody {
  schedule_mode: ScheduleMode; weekday: number; start_date: string | null; monthly_kind: MonthlyKind; month_week: MonthWeek;
  month_day: number; custom_days: number[]; web_time: string; email_time: string;
}

export function NewsletterScheduleWindow({ settings, onSave, onClose }: {
  settings: NewsletterSettings;
  onSave: (body: ScheduleBody) => Promise<void>;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<ScheduleMode>(settings.schedule_mode);
  const [weekday, setWeekday] = useState(settings.weekday);
  const [startDate, setStartDate] = useState(settings.start_date ?? "");
  const [monthlyKind, setMonthlyKind] = useState<MonthlyKind>(settings.monthly_kind);
  const [monthWeek, setMonthWeek] = useState<MonthWeek>(settings.month_week);
  const [monthDay, setMonthDay] = useState(String(settings.month_day));
  const [days, setDays] = useState<string[]>(settings.custom_days.length ? settings.custom_days.map(String) : ["1"]);
  const [webTime, setWebTime] = useState(settings.web_time);
  const [emailTime, setEmailTime] = useState(settings.email_time);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const weekdaySelect = (
    <select className="rounded border border-slate-300 px-2 py-1 text-sm" value={weekday} onChange={(e) => setWeekday(Number(e.target.value))} aria-label="Day of the week" data-testid="newsletter-schedule-weekday">
      {DAY_NAMES.map((d, i) => <option key={d} value={i}>{d}</option>)}
    </select>
  );

  const save = async () => {
    const custom = days.map(Number);
    if (mode === "custom" && (!custom.length || custom.some((d) => !Number.isInteger(d) || d < 1 || d > 31))) { setError("A day of the month is from 1 to 31."); return; }
    if (mode === "monthly" && monthlyKind === "day" && !(Number.isInteger(Number(monthDay)) && Number(monthDay) >= 1 && Number(monthDay) <= 31)) { setError("Pick a day of the month from 1 to 31."); return; }
    setBusy(true); setError(null);
    try {
      await onSave({
        schedule_mode: mode, weekday, start_date: (mode === "weekly" || mode === "biweekly") && startDate ? startDate : null,
        monthly_kind: monthlyKind, month_week: monthWeek, month_day: Number(monthDay) || 1, custom_days: custom.filter((d) => d >= 1 && d <= 31),
        web_time: webTime, email_time: emailTime,
      });
    } catch (e) { setError(apiErrorMessage(e)); } finally { setBusy(false); }
  };

  const radio = (m: ScheduleMode) => (
    <label className="flex items-center gap-2 text-sm font-semibold text-slate-800">
      <input type="radio" name="newsletter-schedule" checked={mode === m} onChange={() => setMode(m)} data-testid={`newsletter-schedule-${m}`} /> {MODE_WORDS[m]}
    </label>
  );

  return (
    <IadmModal open onClose={onClose} product="spark" eyebrow="SPARK · Newsletter Studio" title="Newsletter schedule" size="md" z={60}
      footer={<>
        <IadmButton variant="ghost" onClick={onClose}>Cancel</IadmButton>
        <IadmButton variant="accent" product="spark" onClick={() => { void save(); }} disabled={busy}>{busy ? "Saving…" : "Save"}</IadmButton>
      </>}>
      <div className="space-y-3 p-5 text-sm" data-testid="newsletter-schedule" data-tour="newsletter-schedule-window">
        {radio("none")}
        {radio("weekly")}
        {mode === "weekly" && (
          <div className="ml-6 flex flex-wrap items-center gap-2 text-xs text-slate-700">
            Every {weekdaySelect}, starting
            <input type="date" className="rounded border border-slate-300 px-2 py-1 text-sm" value={startDate} onChange={(e) => setStartDate(e.target.value)} aria-label="Start date" />
            <span className="text-slate-500">(empty: the week it is saved)</span>
          </div>
        )}
        {radio("biweekly")}
        {mode === "biweekly" && (
          <div className="ml-6 flex flex-wrap items-center gap-2 text-xs text-slate-700">
            Every other {weekdaySelect}, counting from
            <input type="date" className="rounded border border-slate-300 px-2 py-1 text-sm" value={startDate} onChange={(e) => setStartDate(e.target.value)} aria-label="Start date" />
            <span className="text-slate-500">(empty: the week it is saved)</span>
          </div>
        )}
        {radio("monthly")}
        {mode === "monthly" && (
          <div className="ml-6 space-y-1.5 text-xs text-slate-700">
            <label className="flex flex-wrap items-center gap-2">
              <input type="radio" name="newsletter-monthly" checked={monthlyKind === "nth_weekday"} onChange={() => setMonthlyKind("nth_weekday")} /> The
              <select className="rounded border border-slate-300 px-2 py-1 text-sm" value={monthWeek} onChange={(e) => setMonthWeek(e.target.value as MonthWeek)} aria-label="Which week">
                {MONTH_WEEKS.map((w) => <option key={w} value={w}>{w}</option>)}
              </select>
              {weekdaySelect}
            </label>
            <label className="flex flex-wrap items-center gap-2">
              <input type="radio" name="newsletter-monthly" checked={monthlyKind === "day"} onChange={() => setMonthlyKind("day")} /> Day
              <input type="number" min={1} max={31} className="w-16 rounded border border-slate-300 px-2 py-1 text-sm" value={monthDay} onChange={(e) => setMonthDay(e.target.value)} aria-label="Day of the month" /> of the month
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="newsletter-monthly" checked={monthlyKind === "last_day"} onChange={() => setMonthlyKind("last_day")} /> The last day of the month
            </label>
          </div>
        )}
        {radio("custom")}
        {mode === "custom" && (
          <div className="ml-6 space-y-1.5 text-xs text-slate-700">
            <div>Days of the month</div>
            {days.map((d, i) => (
              <div key={i} className="flex items-center gap-2">
                <input type="number" min={1} max={31} className="w-16 rounded border border-slate-300 px-2 py-1 text-sm" value={d}
                  onChange={(e) => setDays((cur) => cur.map((x, j) => (j === i ? e.target.value : x)))} aria-label="Day of the month" data-testid="newsletter-custom-day" />
                {days.length > 1 && <button type="button" className="spark-btn spark-btn-sm spark-btn-ghost" onClick={() => setDays((cur) => cur.filter((_, j) => j !== i))}>Remove</button>}
              </div>
            ))}
            <button type="button" className="spark-btn spark-btn-sm spark-btn-secondary" onClick={() => setDays((cur) => [...cur, "15"])} data-testid="newsletter-custom-add">+ Add a day</button>
          </div>
        )}
        {mode !== "none" && (
          <div className="space-y-2 border-t border-slate-100 pt-3">
            {postsWeb(settings.delivery) && (
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">Website post at
                <input type="time" className="rounded border border-slate-300 px-2 py-1 text-sm" value={webTime} onChange={(e) => setWebTime(e.target.value)} data-testid="newsletter-schedule-web-time" />
              </label>
            )}
            {sendsEmail(settings.delivery) && (
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">Email at
                <input type="time" className="rounded border border-slate-300 px-2 py-1 text-sm" value={emailTime} onChange={(e) => setEmailTime(e.target.value)} data-testid="newsletter-schedule-email-time" />
              </label>
            )}
            <p className="text-xs text-slate-500">Your business's own clock{settings.time_zone ? ` (${settings.time_zone.replace(/_/g, " ")})` : ""}. Each time, the oldest published issue that hasn't been sent goes.</p>
          </div>
        )}
        {error && <div role="alert" className="rounded border border-red-200 bg-red-50 p-2 text-xs text-red-800">{error}</div>}
      </div>
    </IadmModal>
  );
}
