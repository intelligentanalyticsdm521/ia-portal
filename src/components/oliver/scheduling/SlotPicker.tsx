// SlotPicker — the ONE scheduling picker for every place an owner picks a time
// for work (7 Dec 2026): Schedule job, Reschedule, New job's time, Add job from
// the calendar (it opens New job with the time picked), and an accepted quote's
// "Schedule it".
//
// Brandon, 7 Dec 2026: "the scheduler should show the calendar even if it's a
// weekly calendar and then you can switch it, then you pick a date and the
// available times show up, just like on book.getida.ai. One UI for all the
// shared pieces."
//
// Copied from the customers' booking page (oliver-ops src/booking/BookingPage.tsx
// and components/Calendar.tsx): the calendar card, a date, then "Available
// times, <day>" as a grid of buttons. The owner's version opens on the week
// (each day says how many times are open), with Week | Month to switch to the
// booking page's month grid. Times come from GET /schedule/slots, the same
// engine and rules as the booking page (business hours, one job per slot,
// existing jobs taken out).
//
// Gate D (WORK_PROCESS section 9): the screens this replaced and every feature
// they had are listed in test/shared-scheduling-picker-1207.test.mjs, which
// fails while one is missing.
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Clock, Info } from "lucide-react";
import { useOliverApi } from "../../../hooks/useOliverApi";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import {
  type PickerSlot, type PickerView, PICKER_DURATIONS, durationLabel, ymd, sameDay, stripTime,
  weekStartOf, weekDays, monthGrid, stepCursor, cursorLabel, openTimes, pickedLabel, localInput,
} from "../../../lib/oliver/slotPicker";

interface SlotsResp {
  date: string;
  duration_minutes: number;
  using_default_hours: boolean;
  slots: PickerSlot[];
}

export interface PickedTime { startUtc: string; endUtc: string }

export interface SlotPickerProps {
  /** Minutes the work takes; the open times are the starts that fit it. */
  duration: number;
  onDuration: (m: number) => void;
  /** Shown beside How long (e.g. "Suggested from what was quoted."). */
  durationNote?: string | null;
  value: PickedTime | null;
  onChange: (t: PickedTime | null) => void;
  /** The day the calendar opens on (default: the picked time's day, else today). */
  initialDay?: Date | null;
  /** Offer "Type a time instead" (New job: any time, even outside your hours). */
  allowTypedTime?: boolean;
  /** Offer "No time yet" (New job: a job can wait for a day). */
  allowNone?: boolean;
  disabled?: boolean;
  /** Ask for How long? (the recurring first visit has no length here). */
  showDuration?: boolean;
}

const BRAND = "#1A7DB5";
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function SlotPicker({
  duration, onDuration, durationNote, value, onChange, initialDay, allowTypedTime, allowNone,
  disabled, showDuration = true,
}: SlotPickerProps) {
  const { get } = useOliverApi();
  const today = useMemo(() => stripTime(new Date()), []);
  const firstDay = useMemo(
    () => stripTime(initialDay || (value ? new Date(value.startUtc) : new Date())),
    // Only the first render decides where the calendar opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [view, setView] = useState<PickerView>("week");
  const [cursor, setCursor] = useState<Date>(() => weekStartOf(firstDay));
  const [day, setDay] = useState<Date>(firstDay);
  const [cache, setCache] = useState<Record<string, SlotsResp | "error">>({});
  const [loadingDays, setLoadingDays] = useState<Set<string>>(new Set());
  const [typed, setTyped] = useState(false);
  const [typedStart, setTypedStart] = useState(() => (value ? localInput(value.startUtc) : ""));
  const [typedEnd, setTypedEnd] = useState(() => (value ? localInput(value.endUtc) : ""));

  const key = (d: Date) => `${ymd(d)}|${duration}`;

  const loadDays = useCallback(async (days: Date[]) => {
    const want = days.filter((d) => !(key(d) in cache));
    if (!want.length) return;
    setLoadingDays((s) => { const n = new Set(s); want.forEach((d) => n.add(key(d))); return n; });
    const got = await Promise.all(want.map(async (d) => {
      // The browser's own offset for that day: the person scheduling sits in
      // the business (the booking engine's legacy path, lib/internalAvailability).
      const tz = new Date(`${ymd(d)}T12:00:00`).getTimezoneOffset();
      try {
        return [key(d), await get<SlotsResp>(`/schedule/slots?date=${ymd(d)}&duration_minutes=${duration}&tz_offset=${tz}`)] as const;
      } catch (e) {
        void apiErrorMessage(e);
        return [key(d), "error" as const] as const;
      }
    }));
    setCache((c) => { const n = { ...c }; for (const [k, v] of got) n[k] = v; return n; });
    setLoadingDays((s) => { const n = new Set(s); want.forEach((d) => n.delete(key(d))); return n; });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [get, duration, cache]);

  // The week shows each day's count, so the whole week loads; the month grid
  // (like the booking page) loads only the day that is picked.
  useEffect(() => {
    if (view === "week") void loadDays(weekDays(cursor));
    else void loadDays([day]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, cursor, day, duration]);

  const dayResp = cache[key(day)];
  const times = dayResp && dayResp !== "error" ? openTimes(dayResp.slots) : [];
  const dayLoading = loadingDays.has(key(day)) || dayResp === undefined;
  const usingDefaults = Object.values(cache).some((r) => r !== "error" && r.using_default_hours);
  const weekFailed = view === "week" && weekDays(cursor).every((d) => cache[key(d)] === "error");

  function pickDay(d: Date) {
    setDay(stripTime(d));
  }
  function switchView(v: PickerView) {
    setView(v);
    setCursor(v === "week" ? weekStartOf(day) : new Date(day.getFullYear(), day.getMonth(), 1));
  }
  function goToday() {
    setDay(today);
    setCursor(view === "week" ? weekStartOf(today) : new Date(today.getFullYear(), today.getMonth(), 1));
  }
  function applyTyped(s: string, e: string) {
    setTypedStart(s); setTypedEnd(e);
    if (!s) { onChange(null); return; }
    const start = new Date(s);
    const end = e ? new Date(e) : new Date(start.getTime() + duration * 60000);
    onChange({ startUtc: start.toISOString(), endUtc: end.toISOString() });
  }

  return (
    <div className="grid gap-3" data-slot-picker>
      {showDuration && (
        <div className="flex flex-wrap items-center gap-2">
          <Clock className="h-3.5 w-3.5 text-slate-500" />
          <label htmlFor="slot-picker-duration" className="text-xs font-semibold text-slate-900">How long will it take?</label>
          <select
            id="slot-picker-duration"
            value={duration}
            disabled={disabled}
            onChange={(e) => { onDuration(Number(e.target.value)); if (!typed) onChange(null); }}
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
            data-slot-picker-duration
          >
            {PICKER_DURATIONS.map((m) => <option key={m} value={m}>{durationLabel(m)}</option>)}
          </select>
          {durationNote ? <span className="text-[11px] text-slate-500">{durationNote}</span> : null}
        </div>
      )}

      {!typed && (
        <>
          {/* The calendar card: the booking page's, opening on the week. */}
          <div className="rounded-xl border-2 border-slate-200 bg-white p-3 sm:p-4" data-slot-picker-calendar>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => setCursor((c) => stepCursor(c, view, -1))}
                  aria-label={view === "week" ? "Previous week" : "Previous month"}
                  className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100" disabled={disabled}>
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="min-w-[9rem] text-center text-sm font-semibold text-slate-900" data-slot-picker-label>
                  {cursorLabel(cursor, view)}
                </div>
                <button type="button" onClick={() => setCursor((c) => stepCursor(c, view, 1))}
                  aria-label={view === "week" ? "Next week" : "Next month"}
                  className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100" disabled={disabled}>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={goToday} className="rounded-md border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50" disabled={disabled}>
                  Today
                </button>
                <div role="tablist" aria-label="Calendar view" className="inline-flex rounded-md bg-slate-100 p-0.5 text-[11px]">
                  {(["week", "month"] as const).map((v) => (
                    <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => switchView(v)}
                      data-slot-picker-view={v}
                      className={`rounded px-2.5 py-1 font-semibold ${view === v ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>
                      {v === "week" ? "Week" : "Month"}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mb-1 grid grid-cols-7 gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              {DOW.map((d) => <div key={d} className="py-1 text-center">{d}</div>)}
            </div>

            {view === "week" ? (
              <div className="grid grid-cols-7 gap-1" data-slot-picker-week>
                {weekDays(cursor).map((d) => {
                  const r = cache[key(d)];
                  const n = r && r !== "error" ? openTimes(r.slots).length : null;
                  const selected = sameDay(d, day);
                  const isToday = sameDay(d, today);
                  return (
                    <button key={ymd(d)} type="button" onClick={() => pickDay(d)} disabled={disabled}
                      aria-pressed={selected}
                      aria-label={`${d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}${n === null ? "" : `, ${n} open`}`}
                      className={`flex min-h-[3.5rem] flex-col items-center justify-center rounded-md text-sm font-medium transition ${
                        selected ? "text-white" : "text-slate-900 hover:bg-slate-100"} ${isToday && !selected ? "ring-1 ring-[#1A7DB5]" : ""}`}
                      style={selected ? { background: BRAND } : undefined}>
                      <span>{d.getDate()}</span>
                      <span className={`text-[10px] font-normal ${selected ? "text-white/90" : n ? "text-slate-500" : "text-slate-400"}`}>
                        {r === undefined ? "…" : r === "error" ? "?" : n ? `${n} open` : "full"}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-7 gap-1" data-slot-picker-month>
                {monthGrid(cursor).map((d, i) => {
                  const inMonth = d.getMonth() === cursor.getMonth();
                  const selected = sameDay(d, day);
                  const isToday = sameDay(d, today);
                  return (
                    <button key={i} type="button" disabled={disabled || !inMonth} onClick={() => pickDay(d)}
                      aria-pressed={selected}
                      aria-label={d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
                      className={`aspect-square rounded-md text-sm font-medium transition ${
                        selected ? "text-white" : !inMonth ? "cursor-not-allowed text-slate-300" : d < today ? "text-slate-400 hover:bg-slate-100" : "text-slate-900 hover:bg-slate-100"
                      } ${isToday && !selected ? "ring-1 ring-[#1A7DB5]" : ""}`}
                      style={selected ? { background: BRAND } : undefined}>
                      {d.getDate()}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {usingDefaults && (
            <div className="flex items-start gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-2 text-[11px] text-blue-900">
              <Info className="mt-px h-3.5 w-3.5 shrink-0" />
              <span>
                Showing <b>Monday–Friday, 8am–5pm</b> because your business hours aren't set yet.
                Set them in Business Setup and this will follow your real week.
              </span>
            </div>
          )}
          {weekFailed && (
            <div className="rounded-md border border-red-200 bg-red-50 px-2.5 py-2 text-xs text-red-800">
              Couldn't load your availability. Try again in a moment.
            </div>
          )}

          {/* Available times: the booking page's grid of buttons. */}
          <div data-slot-picker-times>
            <h3 className="mb-2 text-sm font-semibold text-slate-700">
              Available times, {day.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
              {sameDay(day, today) && <span className="ml-1.5 text-[11px] font-normal text-[#1A7DB5]">today</span>}
            </h3>
            {dayLoading ? (
              <p className="text-xs text-slate-500">Loading times…</p>
            ) : dayResp === "error" ? (
              <p className="text-xs text-red-700">Couldn't load this day.</p>
            ) : times.length === 0 ? (
              <p className="text-xs text-slate-500">Fully booked or outside your hours. Pick another day.</p>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
                {times.map((s) => {
                  const on = value?.startUtc === s.startUtc;
                  return (
                    <button key={s.startUtc} type="button" disabled={disabled}
                      aria-pressed={on}
                      onClick={() => onChange(on ? null : { startUtc: s.startUtc, endUtc: s.endUtc })}
                      className={`rounded-md border px-2 py-2 text-sm font-medium transition ${
                        on ? "border-[#1A7DB5] text-white" : "border-slate-200 bg-white text-slate-900 hover:border-[#1A7DB5] hover:shadow-sm"}`}
                      style={on ? { background: BRAND } : undefined}>
                      {new Date(s.startUtc).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {typed && (
        <div className="grid gap-2 sm:grid-cols-2" data-slot-picker-typed>
          <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Start
            <input type="datetime-local" value={typedStart} disabled={disabled}
              onChange={(e) => applyTyped(e.target.value, typedEnd)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs font-normal normal-case text-slate-900" />
          </label>
          <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            End
            <input type="datetime-local" value={typedEnd} disabled={disabled}
              onChange={(e) => applyTyped(typedStart, e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs font-normal normal-case text-slate-900" />
          </label>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" data-slot-picker-picked>
        {value ? (
          <span className="font-semibold text-slate-900">Picked: {pickedLabel(value.startUtc, value.endUtc)}</span>
        ) : (
          <span className="text-slate-500">{allowNone ? "No time yet: pick one, or leave it for later." : "Pick a day, then a time."}</span>
        )}
        {value && allowNone && (
          <button type="button" className="text-[#1A7DB5] underline" onClick={() => { onChange(null); setTypedStart(""); setTypedEnd(""); }} disabled={disabled}>
            No time yet
          </button>
        )}
        {allowTypedTime && (
          <button type="button" className="ml-auto text-[#1A7DB5] underline" data-slot-picker-typed-toggle
            onClick={() => {
              const next = !typed;
              setTyped(next);
              if (next && value) { setTypedStart(localInput(value.startUtc)); setTypedEnd(localInput(value.endUtc)); }
            }}
            disabled={disabled}>
            {typed ? "Pick from open times" : "Type a time instead"}
          </button>
        )}
      </div>
    </div>
  );
}
