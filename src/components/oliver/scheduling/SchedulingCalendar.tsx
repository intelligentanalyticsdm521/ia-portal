// SchedulingCalendar.tsx: the ONE scheduling calendar and its Available times
// grid (7 Dec 2026), the same component on every screen where a time for work
// is picked, by the owner (the Portal) or by the customer (book.getida.ai and
// the customer app).
//
// SHARED FILE. Byte-identical copies live in the Portal
// (src/components/oliver/scheduling/), the booking site (oliver-ops
// src/booking/components/scheduling/) and the customer app
// (oliver-customer-portal src/components/scheduling/). The Portal copy is the
// source: change it there, run the Portal's
// `node scripts/sync-scheduling-calendar.mjs <repo>`, and update
// SCHEDULING_CALENDAR_SHA256 in every repo's scheduling-calendar test.
// It imports only React and ./calendarLib, and uses only plain Tailwind classes
// plus the app's colour (the `primary` prop), so it builds in all three apps.
//
// The shape (Brandon, 7 Dec 2026, "just like on book.getida.ai"): the calendar
// card opens on the WEEK, each day saying how many times are open, with
// Week | Month to switch to the booking page's month grid; pick a date, and
// "Available times, <day>" shows the times as a grid of buttons.
import { useState, type ReactNode } from "react";
import {
  type CalendarView, type DayCount, canStep, countWord, cursorFor, cursorLabel, inRange,
  monthGrid, sameDay, stepCursor, stepDay, stripTime, visibleDays, weekDays, ymd,
} from "./calendarLib";

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DEFAULT_PRIMARY = "#1A7DB5";

export interface CalendarState {
  view: CalendarView;
  cursor: Date;
  day: Date;
  /** The days on screen (the week's seven, or the month's own days): load their counts. */
  visible: Date[];
  setDay: (d: Date) => void;
  setView: (v: CalendarView) => void;
  step: (dir: 1 | -1) => void;
}

/** The calendar's state: which view, where it sits, which day is picked. */
export function useSchedulingCalendar(opts: {
  /** The day it opens on (default today, moved inside the allowed days). */
  initialDay?: Date | null;
  initialView?: CalendarView;
  minDay?: Date | null;
  maxDay?: Date | null;
} = {}): CalendarState {
  const clamp = (d: Date) => {
    const s = stripTime(d);
    if (opts.minDay && !inRange(s, opts.minDay, null)) return stripTime(opts.minDay);
    if (opts.maxDay && !inRange(s, null, opts.maxDay)) return stripTime(opts.maxDay);
    return s;
  };
  const [view, setViewState] = useState<CalendarView>(opts.initialView || "week");
  const [day, setDayState] = useState<Date>(() => clamp(opts.initialDay || new Date()));
  const [cursor, setCursor] = useState<Date>(() => cursorFor(clamp(opts.initialDay || new Date()), opts.initialView || "week"));
  return {
    view, cursor, day,
    visible: visibleDays(cursor, view),
    setDay: (d) => {
      const s = stripTime(d);
      setDayState(s);
      // A day picked from outside the view (the page jumping to the first open
      // day) brings the calendar with it.
      if (!visibleDays(cursor, view).some((v) => sameDay(v, s))) setCursor(cursorFor(s, view));
    },
    setView: (v) => { setViewState(v); setCursor(cursorFor(day, v)); },
    step: (dir) => setCursor((c) => stepCursor(c, view, dir)),
  };
}

export interface SchedulingCalendarProps {
  cal: CalendarState;
  /** How many times each day has open (week view). Omit for a date-only calendar. */
  countOf?: (d: Date) => DayCount;
  /** Called after a day is picked (e.g. to clear a time picked on another day). */
  onPickDay?: (d: Date) => void;
  minDay?: Date | null;
  maxDay?: Date | null;
  disabled?: boolean;
  /** The app's colour for the picked day (the booking page's brand colour). */
  primary?: string;
  /** Text on that colour. */
  onPrimary?: string;
  /** Today, when the app's today is not the device's (a business in another zone). */
  today?: Date;
  /** No day is marked picked (an optional date nobody has picked yet). */
  noSelection?: boolean;
}

export function SchedulingCalendar({
  cal, countOf, onPickDay, minDay, maxDay, disabled, primary = DEFAULT_PRIMARY, onPrimary = "#FFFFFF", today: todayIn,
  noSelection,
}: SchedulingCalendarProps) {
  const today = stripTime(todayIn || new Date());
  const pick = (d: Date) => { cal.setDay(d); onPickDay?.(d); };
  // The arrows take the picked day with them, so "Available times" is always for a day on screen
  // (D-CODEX-PICKER-NEXT-WEEK-KEEPS-DAY, 7 Dec 2026). A calendar with nothing picked only moves.
  const stepBy = (dir: 1 | -1) => {
    cal.step(dir);
    if (noSelection) return;
    const next = stepDay(cal.day, cal.view, dir, minDay, maxDay);
    if (next) pick(next);
  };
  // Today, or the nearest day that can be picked.
  const todayPick = minDay && !inRange(today, minDay, null) ? stripTime(minDay) : maxDay && !inRange(today, null, maxDay) ? stripTime(maxDay) : today;
  const dayName = (d: Date) => d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const navBtn = "flex h-11 w-11 items-center justify-center rounded-md text-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30";

  return (
    <div className="rounded-xl border-2 border-slate-200 bg-white p-3 sm:p-4" data-scheduling-calendar data-view={cal.view}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => stepBy(-1)} className={navBtn}
            aria-label={cal.view === "week" ? "Previous week" : "Previous month"}
            disabled={disabled || !canStep(cal.cursor, cal.view, -1, minDay, maxDay)}>
            &#8249;
          </button>
          <div className="min-w-[9rem] text-center text-sm font-semibold text-slate-900" aria-live="polite" data-scheduling-calendar-label>
            {cursorLabel(cal.cursor, cal.view)}
          </div>
          <button type="button" onClick={() => stepBy(1)} className={navBtn}
            aria-label={cal.view === "week" ? "Next week" : "Next month"}
            disabled={disabled || !canStep(cal.cursor, cal.view, 1, minDay, maxDay)}>
            &#8250;
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => pick(todayPick)} disabled={disabled}
            className="min-h-[36px] rounded-md border border-slate-300 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
            Today
          </button>
          <div role="tablist" aria-label="Calendar view" className="inline-flex rounded-md bg-slate-100 p-0.5 text-xs">
            {(["week", "month"] as const).map((v) => (
              <button key={v} type="button" role="tab" aria-selected={cal.view === v} onClick={() => cal.setView(v)}
                data-scheduling-calendar-view={v}
                className={`min-h-[32px] rounded px-3 font-semibold ${cal.view === v ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>
                {v === "week" ? "Week" : "Month"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mb-1 grid grid-cols-7 gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
        {DOW.map((d) => <div key={d} className="py-1 text-center">{d}</div>)}
      </div>

      {cal.view === "week" ? (
        <div className="grid grid-cols-7 gap-1" data-scheduling-calendar-week>
          {weekDays(cal.cursor).map((d) => {
            const allowed = inRange(d, minDay, maxDay);
            const c = allowed && countOf ? countOf(d) : null;
            const selected = !noSelection && sameDay(d, cal.day);
            const isToday = sameDay(d, today);
            return (
              <button key={ymd(d)} type="button" onClick={() => pick(d)} disabled={disabled || !allowed}
                aria-pressed={selected}
                aria-label={`${dayName(d)}${typeof c === "number" ? `, ${c} open` : ""}`}
                className={`flex min-h-[3.5rem] min-w-0 flex-col items-center justify-center rounded-md text-sm font-medium transition ${
                  selected ? "" : !allowed ? "cursor-not-allowed text-slate-300" : "text-slate-900 hover:bg-slate-100"}`}
                style={selected ? { background: primary, color: onPrimary } : isToday ? { boxShadow: `inset 0 0 0 1px ${primary}` } : undefined}>
                <span>{d.getDate()}</span>
                {countOf && allowed && (
                  <span className={`text-[10px] font-normal ${selected ? "opacity-90" : typeof c === "number" && c > 0 ? "text-slate-500" : "text-slate-400"}`}
                    data-scheduling-calendar-count>
                    {countWord(c)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-1" data-scheduling-calendar-month>
          {monthGrid(cal.cursor).map((d, i) => {
            const inMonth = d.getMonth() === cal.cursor.getMonth();
            const allowed = inMonth && inRange(d, minDay, maxDay);
            const selected = inMonth && !noSelection && sameDay(d, cal.day);
            const isToday = inMonth && sameDay(d, today);
            return (
              <button key={i} type="button" disabled={disabled || !allowed} onClick={() => pick(d)}
                aria-pressed={selected}
                aria-label={dayName(d)}
                className={`h-11 min-w-0 rounded-md text-sm font-medium transition ${
                  selected ? "" : !inMonth ? "cursor-default text-transparent" : !allowed ? "cursor-not-allowed text-slate-300"
                    : d < today ? "text-slate-400 hover:bg-slate-100" : "text-slate-900 hover:bg-slate-100"}`}
                style={selected ? { background: primary, color: onPrimary } : isToday ? { boxShadow: `inset 0 0 0 1px ${primary}` } : undefined}>
                {d.getDate()}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export interface TimeChoice {
  key: string;
  label: string;
  /** Picked. */
  on?: boolean;
  /** Shown struck through and not pickable (the booking page shows taken times). */
  taken?: boolean;
}

export interface TimesGridProps {
  /** "Available times, Wednesday, December 9" and anything after it. */
  heading: ReactNode;
  /** A line under the heading (whose clock the times are in). */
  sub?: ReactNode;
  state: "loading" | "error" | "ready";
  loadingText?: ReactNode;
  errorText?: ReactNode;
  /** When no time is open on the day. */
  emptyText: ReactNode;
  times?: TimeChoice[];
  /** Times in labelled groups (Morning, Afternoon) instead of one grid. */
  groups?: { key: string; label: string; times: TimeChoice[] }[];
  onPick: (key: string) => void;
  disabled?: boolean;
  primary?: string;
  onPrimary?: string;
}

export function TimesGrid({
  heading, sub, state, loadingText = "Loading times…", errorText = "Couldn't load this day.", emptyText,
  times, groups, onPick, disabled, primary = DEFAULT_PRIMARY, onPrimary = "#FFFFFF",
}: TimesGridProps) {
  const all = groups ? groups.flatMap((g) => g.times) : times || [];
  const grid = (list: TimeChoice[]) => (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {list.map((t) => (
        <button key={t.key} type="button" disabled={disabled || t.taken} aria-pressed={!!t.on}
          onClick={() => onPick(t.key)}
          className={`min-h-[44px] min-w-0 rounded-md border px-2 py-2 text-sm font-medium transition ${
            t.on ? "" : t.taken ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400 line-through"
              : "border-slate-200 bg-white text-slate-900 hover:shadow-sm"}`}
          style={t.on ? { background: primary, borderColor: primary, color: onPrimary } : undefined}>
          {t.label}
        </button>
      ))}
    </div>
  );
  return (
    <div data-scheduling-times>
      <h3 className="mb-1 text-sm font-semibold text-slate-700">{heading}</h3>
      {sub ? <div className="mb-2 text-xs text-slate-500">{sub}</div> : <div className="mb-2" />}
      {state === "loading" ? (
        <p className="text-sm text-slate-500">{loadingText}</p>
      ) : state === "error" ? (
        <div className="text-sm text-red-700">{errorText}</div>
      ) : !all.some((t) => !t.taken) ? (
        <div className="text-sm text-slate-500">{emptyText}</div>
      ) : groups ? (
        <div className="space-y-3">
          {groups.filter((g) => g.times.length).map((g) => (
            <div key={g.key}>
              <p className="mb-1.5 text-xs font-medium uppercase tracking-wider text-slate-500">{g.label}</p>
              {grid(g.times)}
            </div>
          ))}
        </div>
      ) : grid(all)}
    </div>
  );
}
